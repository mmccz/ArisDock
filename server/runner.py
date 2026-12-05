"""启动/停止 BAAH 进程，收集 stdout 日志。M1b。

BAAH.exe 支持无界面运行：`BAAH.exe 配置名.json`。
这里不 import BAAH，只起子进程；退出时若打印 "Press Enter to exit" 自动回车。
"""
from __future__ import annotations

import os
import re
import subprocess
import threading
import time
from pathlib import Path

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
            raise RuntimeError("已有任务在运行，先停止")
        if cmd is None:
            exe = self.baah / "BAAH.exe"
            if not exe.is_file():
                raise FileNotFoundError(f"找不到 {exe}")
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
        self._append("[ArisDock] 已启动 " + " ".join(cmd) + f" (pid {self.proc.pid})", "ac")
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
        self._append("[ArisDock] 已请求停止", "er")
        return {"ok": True, "pid": pid}

    def logs(self, since: int = 0, limit: int = 300) -> dict:
        with self.lock:
            total = len(self.lines)
            start = max(0, min(since, total))
            items = self.lines[start:start + limit]
        return {"items": items, "next": start + len(items), "total": total, **self.status()}

    # ---------- internal ----------
    def _decode(self, raw: bytes) -> str:
        if raw.startswith(b"\xff\xfe"):
            return raw.decode("utf-16-le", "replace")
        if raw.startswith(b"\xfe\xff"):
            return raw.decode("utf-16-be", "replace")
        if raw.startswith(b"\xef\xbb\xbf"):
            return raw.decode("utf-8-sig", "replace")
        if raw and raw.count(b"\x00") > len(raw) // 4:
            return raw.decode("utf-16-le", "replace")
        for enc in ("utf-8", "gbk"):
            try:
                return raw.decode(enc)
            except UnicodeDecodeError:
                continue
        return raw.decode("utf-8", "replace")

    def _append(self, text: str, cls: str = ""):
        item = {"t": time.strftime("%H:%M:%S"), "msg": text, "cls": cls}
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
            for raw in iter(self.proc.stdout.readline, b""):
                text = ANSI.sub("", self._decode(raw))
                parts = re.split(r"[\r\n]+", text)
                for line in parts:
                    line = line.replace("\ufeff", "").replace("\x00", "").rstrip()
                    if not line.strip():
                        continue
                    self._append(line)
                m = re.search(r"执行任务([A-Za-z0-9_]+)", text)
                if m:
                    name = TASK_CLASS.get(m.group(1))
                    if name and name in self.task_names:
                        for prev in list(self.task_state):
                            if self.task_state[prev] == "running":
                                self.task_state[prev] = "done"
                        self.task_state[name] = "running"
                if any(p in text for p in PROMPTS):
                    try:
                        assert self.proc.stdin is not None
                        self.proc.stdin.write(b"\n")
                        self.proc.stdin.flush()
                    except Exception:
                        pass
            rc = self.proc.wait()
        except Exception as e:
            self._append(f"[ArisDock] 读取日志出错: {e}", "er")
            rc = -1
        self.exit_code = rc
        if rc == 0:
            for k in self.task_state:
                self.task_state[k] = "done"
        self._append(f"[ArisDock] 进程结束，退出码 {rc}", "ok" if rc == 0 else "er")
        if getattr(self, "_cleanup", None):
            try:
                Path(self._cleanup).unlink(missing_ok=True)
                self._append("[ArisDock] 已清理临时配置", "ac")
            except Exception:
                pass
        if self._fh:
            try:
                self._fh.close()
            except Exception:
                pass
            self._fh = None
