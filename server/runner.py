"""Start/stop the BAAH process and collect stdout logs. M1b.

BAAH.exe supports headless runs: `BAAH.exe <config name>.json`.
BAAH is never imported here, only launched as a subprocess; when it prints "Press Enter to exit", Enter is sent automatically.
"""
from __future__ import annotations

import codecs
import os
import re
import subprocess
import threading
import time
from pathlib import Path

from .errors import AppError

ANSI = re.compile(r"\x1b\[[0-9;?]*[A-Za-z]")
TASK_CLASS = {
    "EnterGame": "登录游戏", "Loginin": "登录游戏",
    "InMomotalk": "清momotalk", "InEventRecap": "活动一览",
    "Attendance": "长期签到", "InBattlePass": "战斗通行证",
    "InCafe": "咖啡馆", "InTimeTable": "课程表", "InClub": "社团",
    "InCraft": "制造", "InShop": "商店", "InFreeAward": "每日免费奖励",
    "BuyAP": "购买体力", "InWanted": "悬赏通缉", "InSpecial": "特殊任务",
    "InExchange": "学园交流会", "InExam": "战术考试", "InContest": "战术大赛",
    "NormalQuest": "普通关卡", "HardQuest": "困难关卡", "InQuest": "普通关卡",
    "PushQuest": "普通推图", "OneClickQuest": "一键扫荡",
    "InEvent": "活动关卡", "EventQuest": "活动关卡",
    "AutoAssault": "总力战", "AutoGrandAssault": "大决战",
    "SolveChallenge": "挑战任务", "AutoStory": "主线剧情",
    "UserTask": "自定义任务", "InFreeAward": "每日免费奖励",
}
PROMPTS = ("Press Enter", "回车退出")


class Runner:
    def __init__(self, baah_dir, logs_dir: Path | None = None, tasks: list[str] | None = None):
        self.baah = Path(baah_dir)
        self.logs_dir = Path(logs_dir) if logs_dir else self.baah / ".." / "ArisDock-data" / "logs"
        self.proc: subprocess.Popen | None = None
        self._cleanup: Path | None = None
        self.task_names: list[str] = list(tasks or [])
        self.task_state: dict[str, str] = {}
        self.lines: list[dict] = []
        self.lock = threading.Lock()
        self.started: float | None = None
        self.exit_code: int | None = None
        self.log_file: Path | None = None
        self._fh = None

    # ---------- public ----------
    def running(self) -> bool:
        return self.proc is not None and self.proc.poll() is None

    def status(self) -> dict:
        tasks = []
        for n in self.task_names:
            tasks.append({"name": n, "state": self.task_state.get(n, "pending")})
        return {
            "tasks": tasks,
            "running": self.running(),
            "pid": self.proc.pid if self.proc else None,
            "started": self.started,
            "exit": self.exit_code,
            "lines": len(self.lines),
            "log": str(self.log_file) if self.log_file else None,
        }

    def start(self, config_name: str, cmd: list[str] | None = None, cwd: str | None = None, cleanup: Path | None = None, tasks: list[str] | None = None) -> dict:
        if self.running():
            raise AppError("RUN_BUSY", "已有任务在运行，先停止", 409)
        if cmd is None:
            exe = self.baah / "BAAH.exe"
            if not exe.is_file():
                raise AppError("BAAH_EXE_MISSING", f"找不到 {exe}", 404, path=str(exe))
            name = config_name if config_name.endswith(".json") else config_name + ".json"
            cmd = [str(exe), name]
            cwd = str(self.baah)
        env = os.environ.copy()
        env["PYTHONIOENCODING"] = "utf-8"
        env["PYTHONUTF8"] = "1"
        self.logs_dir.mkdir(parents=True, exist_ok=True)
        stamp = time.strftime("%Y%m%d-%H%M%S")
        self._cleanup = cleanup
        self.log_file = self.logs_dir / f"{config_name}-{stamp}.log"
        self._fh = open(self.log_file, "w", encoding="utf-8", newline="\n")
        with self.lock:
            self.lines = []
            self.exit_code = None
            self.started = time.time()
            if tasks is not None:
                self.task_names = list(tasks)
            self.task_state = {n: "pending" for n in self.task_names}
        flags = getattr(subprocess, "CREATE_NO_WINDOW", 0) if os.name == "nt" else 0
        self.proc = subprocess.Popen(
            cmd, cwd=cwd, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT, env=env, bufsize=0, creationflags=flags,
        )
        threading.Thread(target=self._read_loop, daemon=True).start()
        self._append("[ArisDock] 已启动 " + " ".join(cmd) + f" (pid {self.proc.pid})", "ac",
                    code="RUN_START", params={"cmd": " ".join(cmd), "pid": self.proc.pid})
        return {"pid": self.proc.pid, "log": str(self.log_file)}

    def stop(self) -> dict:
        if not self.proc:
            return {"ok": False, "reason": "not running"}
        pid = self.proc.pid
        try:
            if os.name == "nt":
                subprocess.run(["taskkill", "/T", "/F", "/PID", str(pid)], capture_output=True)
            else:
                self.proc.terminate()
        except Exception:
            pass
        self._append("[ArisDock] 已请求停止", "er", code="RUN_STOP")
        return {"ok": True, "pid": pid}

    def logs(self, since: int = 0, limit: int = 300) -> dict:
        with self.lock:
            total = len(self.lines)
            start = max(0, min(since, total))
            items = self.lines[start:start + limit]
        return {"items": items, "next": start + len(items), "total": total, **self.status()}

    # ---------- internal ----------
    CHUNK = 4096

    @staticmethod
    def _pick_encoding(raw: bytes) -> str:
        """Guess the stdout encoding from the first bytes of the stream.

        BAAH is started with PYTHONIOENCODING=utf-8, so UTF-8 is the common
        case; the other branches keep older builds and redirected consoles
        working without re-decoding every line.
        """
        if raw[:2] == b"\xff\xfe":
            return "utf-16-le"
        if raw[:2] == b"\xfe\xff":
            return "utf-16-be"
        if raw[:3] == b"\xef\xbb\xbf":
            return "utf-8-sig"
        if raw and raw.count(b"\x00") > len(raw) // 4:
            even = raw[0::2].count(b"\x00")
            odd = raw[1::2].count(b"\x00")
            return "utf-16-le" if even >= odd else "utf-16-be"
        for enc in ("utf-8", "gbk"):
            try:
                codecs.getincrementaldecoder(enc)(errors="strict").decode(raw, final=False)
                return enc
            except UnicodeDecodeError:
                continue
        return "utf-8"

    @staticmethod
    def _split_lines(text: str) -> tuple[str, list[str]]:
        """Split on CR/LF, returning (unfinished tail, complete lines)."""
        parts = re.split(r"[\r\n]+", text)
        tail = parts.pop()
        return tail, [p for p in parts]

    def _emit(self, line: str) -> None:
        line = line.replace("\ufeff", "").replace("\x00", "").rstrip()
        if not line.strip():
            return
        self._append(line)
        m = re.search(r"执行任务([A-Za-z0-9_]+)", line)
        if m:
            name = TASK_CLASS.get(m.group(1))
            if name and name in self.task_names:
                for prev in list(self.task_state):
                    if self.task_state[prev] == "running":
                        self.task_state[prev] = "done"
                self.task_state[name] = "running"

    def _answer_prompt(self) -> None:
        """Press Enter on the child: BAAH waits for it before exiting."""
        try:
            assert self.proc is not None and self.proc.stdin is not None
            self.proc.stdin.write(b"\n")
            self.proc.stdin.flush()
        except Exception:
            pass

    def _append(self, text: str, cls: str = "", code: str = "", params: dict | None = None):
        item = {"t": time.strftime("%H:%M:%S"), "msg": text, "cls": cls}
        if code:
            item["code"] = code
            item["params"] = params or {}
        with self.lock:
            self.lines.append(item)
            if len(self.lines) > 5000:
                del self.lines[:1000]
        if self._fh:
            try:
                self._fh.write(f"{item['t']} {text}\n")
                self._fh.flush()
            except Exception:
                pass

    def _read_loop(self):
        try:
            assert self.proc is not None and self.proc.stdout is not None
            stream = self.proc.stdout
            decoder = None
            buf = ""
            while True:
                chunk = stream.read(self.CHUNK)
                if not chunk:
                    break
                if decoder is None:
                    decoder = codecs.getincrementaldecoder(self._pick_encoding(chunk))(errors="replace")
                text = ANSI.sub("", decoder.decode(chunk))
                buf += text
                buf, lines = self._split_lines(buf)
                for line in lines:
                    self._emit(line)
                if any(p in text for p in PROMPTS) or any(p in buf for p in PROMPTS):
                    self._answer_prompt()
                    if buf:
                        self._emit(buf)
                        buf = ""
            if decoder is not None:
                buf += ANSI.sub("", decoder.decode(b"", final=True))
                _, rest = self._split_lines(buf + "\n")
                for line in rest:
                    self._emit(line)
            rc = self.proc.wait()
        except Exception as e:
            self._append(f"[ArisDock] 读取日志出错: {e}", "er", code="RUN_READ_ERROR", params={"error": str(e)})
            rc = -1
        self.exit_code = rc
        if rc == 0:
            for k in self.task_state:
                self.task_state[k] = "done"
        self._append(f"[ArisDock] 进程结束，退出码 {rc}", "ok" if rc == 0 else "er",
                    code="RUN_EXIT", params={"rc": rc})
        if getattr(self, "_cleanup", None):
            try:
                Path(self._cleanup).unlink(missing_ok=True)
                self._append("[ArisDock] 已清理临时配置", "ac", code="RUN_CLEANUP")
            except Exception:
                pass
        if self._fh:
            try:
                self._fh.close()
            except Exception:
                pass
            self._fh = None
