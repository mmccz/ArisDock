"""BAAH configuration read/write layer for ArisDock.

Only reads and writes BAAH_CONFIGS/*.json; backs up before writing; unknown fields are kept as-is.
Does not import BAAH and does not depend on BAAH's Python environment.
"""
from __future__ import annotations

import json
import os
import re
import shutil
import time
from datetime import datetime
from pathlib import Path

from .errors import AppError, ConfigExistsError, ConfigNotFoundError, InvalidNameError

CONFIG_DIR_NAME = "BAAH_CONFIGS"


WIN_DRIVES = "CDEFGHIJKLMNOPQRSTUVWXYZ"


def inspect_install(p) -> dict:
    """Decide whether a directory is a usable BAAH: BAAH.exe is required, while BAAH_CONFIGS may be created later."""
    try:
        root = Path(p).expanduser().resolve()
    except OSError:
        return {"path": str(p), "ok": False, "has_exe": False, "has_configs": False,
                "version": "", "reason": "目录无法访问"}
    exe = (root / BAAH_EXE).is_file()
    configs = (root / CONFIG_DIR_NAME).is_dir()
    info = {"path": str(root), "ok": exe, "has_exe": exe, "has_configs": configs,
            "version": read_version(root) if exe else "",
            "reason": "" if exe else "缺少 BAAH.exe（可能没下载完）"}
    return info


def _looks_like_baah(p: Path) -> bool:
    return inspect_install(p)["ok"]


def _drive_roots() -> list[Path]:
    roots: list[Path] = []
    for letter in WIN_DRIVES:
        p = Path(f"{letter}:/")
        try:
            if p.is_dir():
                roots.append(p)
        except OSError:
            continue
    return roots


def candidate_dirs() -> list[Path]:
    """Every BAAH location worth trying: next to the program, common folders, each drive root and one level below.

    Drive letters are not hard-coded -- the user's BAAH may live anywhere on C:/D:/E:.
    """
    from .paths import APP_HOME

    cands: list[Path] = []

    def add(p) -> None:
        if not p:
            return
        try:
            q = Path(p)
        except (TypeError, ValueError):
            return
        if q not in cands:
            cands.append(q)

    add(APP_HOME / "BAAH")
    add(APP_HOME.parent / "BAAH")
    add(Path.cwd() / "BAAH")
    add(Path.cwd().parent / "BAAH")
    home = Path.home()
    add(home / "BAAH")
    for sub in ("Desktop", "Downloads", "Documents", "Games"):
        add(home / sub / "BAAH")
    for env_name in ("ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"):
        val = os.environ.get(env_name)
        if val:
            add(Path(val) / "BAAH")
    for root in _drive_roots():
        add(root / "BAAH")
        try:
            for sub in root.iterdir():
                try:
                    if sub.is_dir():
                        add(sub / "BAAH")
                except OSError:
                    continue
        except OSError:
            continue
    return cands


def search_baah_dirs(limit: int = 8) -> list[dict]:
    """Return the BAAH directories found (deduplicated, with versions); an empty list when none is found."""
    found: list[dict] = []
    seen: set[str] = set()
    for cand in candidate_dirs():
        try:
            rp = cand.expanduser().resolve()
        except OSError:
            continue
        key = str(rp).lower()
        if key in seen or not _looks_like_baah(rp):
            continue
        seen.add(key)
        info = inspect_install(rp)
        found.append(info)
        if len(found) >= limit:
            break
    return found


def find_baah_dir(explicit: str | None = None) -> Path:
    """Find a directory containing BAAH.exe, in the order --baah, ARISDOCK_BAAH, then automatic search."""
    if explicit:
        c = Path(explicit).expanduser()
        info = inspect_install(c)
        if info["ok"]:
            return Path(info["path"])
        raise FileNotFoundError(f"BAAH 目录无效：{info['reason']}（{c}）")
    env = os.environ.get("ARISDOCK_BAAH")
    if env and _looks_like_baah(Path(env)):
        return Path(env).expanduser().resolve()
    found = search_baah_dirs(1)
    if found:
        return Path(found[0]["path"])
    raise FileNotFoundError(
        "找不到可用的 BAAH（需要有 BAAH.exe）；用 --baah 或环境变量 ARISDOCK_BAAH 指定"
    )


def try_find_baah_dir(explicit: str | None = None) -> Path | None:
    try:
        return find_baah_dir(explicit)
    except FileNotFoundError:
        return None


def configs_dir(baah: Path) -> Path:
    return Path(baah) / CONFIG_DIR_NAME


def list_configs(baah: Path) -> list[str]:
    return sorted(p.stem for p in configs_dir(baah).glob("*.json") if p.is_file())


def _safe_config_path(baah: Path, name: str) -> Path:
    """Config names may only resolve under BAAH_CONFIGS, blocking traversal such as ../ and absolute paths."""
    name = (name or "").strip()
    if not name:
        raise AppError("MISSING_NAME", "缺少配置名")
    base = configs_dir(baah).resolve()
    p = (base / f"{name}.json").resolve()
    if p.parent != base:
        raise InvalidNameError(f"非法的配置名：{name}", name=name)
    return p


def config_path(baah: Path, name: str) -> Path:
    p = _safe_config_path(baah, name)
    if not p.is_file():
        raise ConfigNotFoundError(f"配置不存在：{name}", name=name)
    return p


def read_config(baah: Path, name: str) -> dict:
    with open(config_path(baah, name), encoding="utf-8") as f:
        return json.load(f)


def read_version(baah: Path) -> str:
    sw = Path(baah) / "DATA" / "CONFIGS" / "software_config.json"
    try:
        with open(sw, encoding="utf-8") as f:
            v = json.load(f).get("NOWVERSION")
        if v:
            return str(v)
    except Exception:
        pass
    pyv = Path(baah) / "modules" / "configs" / "myversion.py"
    try:
        for line in pyv.read_text(encoding="utf-8").splitlines():
            s = line.strip()
            if s.startswith("myversion"):
                return s.split("=", 1)[1].strip().strip("'\"")
    except Exception:
        pass
    return "unknown"


BAAH_EXE = "BAAH.exe"

DEFAULT_TASKS = ["登录游戏", "咖啡馆", "课程表", "社团", "每日免费奖励", "悬赏通缉",
                "学园交流会", "特殊任务", "战术大赛", "邮件", "一键扫荡", "清momotalk", "每日任务"]
NAME_RE = re.compile(r"^[0-9A-Za-z_\-\u4e00-\u9fff ]{1,40}$")


def validate_name(name: str) -> str:
    name = (name or "").strip()
    if not NAME_RE.match(name):
        raise InvalidNameError("名称只能包含中英文、数字、空格、-、_，长度 1-40")
    return name


def _write_new(path: Path, data: dict) -> None:
    tmp = path.with_name(path.name + ".tmp")
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(data, f, indent=4, ensure_ascii=False)
    os.replace(tmp, path)


def create_config(baah: Path, name: str, server: str = "CN", template: str = "default", source: str | None = None) -> dict:
    name = validate_name(name)
    path = configs_dir(baah) / f"{name}.json"
    if path.exists():
        raise ConfigExistsError(f"配置已存在：{name}", name=name)
    if template == "copy":
        if not source:
            raise AppError("MISSING_SOURCE", "缺少来源配置")
        data = read_config(baah, source)
    else:
        tasks = list(DEFAULT_TASKS) if template == "default" else []
        data = {
            "SERVER_TYPE": server or "CN",
            "ADB_PATH": "./tools/adb/adb.exe",
            "TARGET_IP_PATH": "127.0.0.1",
            "TARGET_PORT": 16384,
            "TASK_ORDER_GROUP": {
                "ALL_PIPELINES": [{"TASK_PIPELINE": tasks, "TASK_ONOFF": [True] * len(tasks)}],
                "ACTIVATE_IND": 0,
            },
        }
    _write_new(path, data)
    return summarize(baah, name)


def copy_config(baah: Path, source: str, name: str) -> dict:
    name = validate_name(name)
    path = configs_dir(baah) / f"{name}.json"
    if path.exists():
        raise ConfigExistsError(f"配置已存在：{name}", name=name)
    data = read_config(baah, source)
    _write_new(path, data)
    return summarize(baah, name)


def delete_config(baah: Path, name: str, trash_dir: Path) -> str:
    path = config_path(baah, name)
    trash_dir.mkdir(parents=True, exist_ok=True)
    stamp = time.strftime("%Y%m%d-%H%M%S")
    dest = trash_dir / f"{name}.{stamp}.json"
    shutil.move(str(path), str(dest))
    return str(dest)


def summarize(baah: Path, name: str) -> dict:
    data = read_config(baah, name)
    group = data.get("TASK_ORDER_GROUP") or {}
    pipes = group.get("ALL_PIPELINES") or []
    first = (pipes[0] if pipes else {}) or {}
    path = config_path(baah, name)
    return {
        "name": name,
        "server": data.get("SERVER_TYPE", ""),
        "pipelines": len(pipes),
        "tasks": len(first.get("TASK_PIPELINE") or []),
        "mtime": path.stat().st_mtime,
        "updated": datetime.fromtimestamp(path.stat().st_mtime).strftime("%m-%d %H:%M"),
    }


def backup_file(path: Path) -> Path:
    stamp = time.strftime("%Y%m%d-%H%M%S")
    bak = path.with_name(path.name + ".bak-" + stamp)
    n = 1
    while bak.exists():
        bak = path.with_name(path.name + ".bak-" + stamp + "-" + str(n))
        n += 1
    shutil.copy2(path, bak)
    return bak


def _merge(dst: dict, src: dict) -> None:
    for k, v in src.items():
        if isinstance(v, dict) and isinstance(dst.get(k), dict):
            _merge(dst[k], v)
        else:
            dst[k] = v


def save_patch(baah: Path, name: str, patch: dict) -> dict:
    """Read-modify-write: back up, deep-merge the patch, then replace atomically. Unknown fields are kept."""
    path = config_path(baah, name)
    data = read_config(baah, name)
    bak = backup_file(path)
    _merge(data, patch)
    tmp = path.with_name(path.name + ".tmp")
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(data, f, indent=4, ensure_ascii=False)
    os.replace(tmp, path)
    return {"path": str(path), "backup": str(bak)}
