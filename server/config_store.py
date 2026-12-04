"""ArisDock 的 BAAH 配置读写层。

只读写 BAAH_CONFIGS/*.json；写前备份；未知字段原样保留。
不 import BAAH，不依赖 BAAH 的 Python 环境。
"""
from __future__ import annotations

import json
import os
import re
import shutil
import time
from datetime import datetime
from pathlib import Path

DEFAULT_BAAH = Path("E:/BAAH")
CONFIG_DIR_NAME = "BAAH_CONFIGS"


def find_baah_dir(explicit: str | None = None) -> Path:
    """按 --baah、ARISDOCK_BAAH、E:/BAAH、仓库同级 的顺序找含 BAAH_CONFIGS 的目录。"""
    cands: list[Path] = []
    if explicit:
        c = Path(explicit)
        if (c / CONFIG_DIR_NAME).is_dir():
            return c.resolve()
        raise FileNotFoundError(f"指定的 BAAH 目录无效（缺少 {CONFIG_DIR_NAME}）：{c}")
    env = os.environ.get("ARISDOCK_BAAH")
    if env:
        cands.append(Path(env))
    cands.append(DEFAULT_BAAH)
    from .paths import APP_HOME
    cands.append(APP_HOME / "BAAH")
    cands.append(Path(__file__).resolve().parents[2] / "BAAH")
    for c in cands:
        try:
            if (c / CONFIG_DIR_NAME).is_dir():
                return c.resolve()
        except OSError:
            continue
    raise FileNotFoundError(
        "找不到含 BAAH_CONFIGS 的 BAAH 目录；用 --baah 或环境变量 ARISDOCK_BAAH 指定"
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


def config_path(baah: Path, name: str) -> Path:
    p = configs_dir(baah) / f"{name}.json"
    if not p.is_file():
        raise FileNotFoundError(f"配置不存在：{name}")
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


DEFAULT_TASKS = ["登录游戏", "咖啡馆", "课程表", "社团", "每日免费奖励", "悬赏通缉",
                "学园交流会", "特殊任务", "战术大赛", "邮件", "一键扫荡", "清momotalk", "每日任务"]
NAME_RE = re.compile(r"^[0-9A-Za-z_\-\u4e00-\u9fff ]{1,40}$")


def validate_name(name: str) -> str:
    name = (name or "").strip()
    if not NAME_RE.match(name):
        raise ValueError("名称只能包含中英文、数字、空格、-、_，长度 1-40")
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
        raise FileExistsError(f"配置已存在：{name}")
    if template == "copy":
        if not source:
            raise ValueError("缺少来源配置")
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
        raise FileExistsError(f"配置已存在：{name}")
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
    """读-改-写：先备份，再深合并 patch，最后原子替换。未知字段保留。"""
    path = config_path(baah, name)
    data = read_config(baah, name)
    bak = backup_file(path)
    _merge(data, patch)
    tmp = path.with_name(path.name + ".tmp")
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(data, f, indent=4, ensure_ascii=False)
    os.replace(tmp, path)
    return {"path": str(path), "backup": str(bak)}
