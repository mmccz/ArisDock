"""Small helpers: ADB screenshot / restart / brightness (actually executed)."""
from __future__ import annotations

import subprocess
from pathlib import Path

def _no_window() -> int:
    return 0x08000000 if hasattr(subprocess, "CREATE_NO_WINDOW") else 0


def adb_exe(baah, cfg) -> str:
    raw = (cfg or {}).get("ADB_PATH") or "./tools/adb/adb.exe"
    p = Path(raw)
    if not p.is_absolute():
        p = Path(baah) / raw.lstrip("./")
    return str(p) if p.is_file() else "adb"


def target(baah, cfg) -> list[str]:
    cfg = cfg or {}
    if cfg.get("ADB_DIRECT_USE_SERIAL_NUMBER"):
        return ["-s", str(cfg.get("ADB_SEIAL_NUMBER") or "emulator-5554")]
    ip = cfg.get("TARGET_IP_PATH") or "127.0.0.1"
    port = cfg.get("TARGET_PORT") or 5555
    return ["-s", f"{ip}:{port}"]


def _run(args: list[str], timeout: int = 30, binary: bool = False):
    return subprocess.run(
        args, capture_output=True, timeout=timeout,
        text=not binary, encoding=None if binary else "utf-8", errors=None if binary else "replace",
        creationflags=_no_window(),
    )


def connect(baah, cfg) -> str:
    if (cfg or {}).get("ADB_DIRECT_USE_SERIAL_NUMBER"):
        return "serial mode"
    ip = (cfg or {}).get("TARGET_IP_PATH") or "127.0.0.1"
    port = (cfg or {}).get("TARGET_PORT") or 5555
    addr = f"{ip}:{port}"
    r = _run([adb_exe(baah, cfg), "connect", addr], 15)
    return (r.stdout or r.stderr or "").strip() or "connect sent"


def adb_restart(baah, cfg) -> dict:
    exe = adb_exe(baah, cfg)
    out = []
    for cmd in (["kill-server"], ["start-server"]):
        r = _run([exe] + cmd, 20)
        out.append((r.stdout or r.stderr or "").strip())
    msg = connect(baah, cfg)
    return {"ok": True, "output": "\n".join([x for x in out if x]) + "\n" + msg}


def screenshot(baah, cfg, out_path: Path) -> dict:
    connect(baah, cfg)
    r = _run([adb_exe(baah, cfg)] + target(baah, cfg) + ["exec-out", "screencap", "-p"], 30, binary=True)
    data = r.stdout or b""
    if not data or data[:8] == b"adb: error":
        raise RuntimeError("截图失败：" + (data[:200].decode("utf-8", "replace") or (r.stderr or b"").decode("utf-8", "replace")))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(data)
    return {"ok": True, "bytes": len(data), "path": str(out_path)}


def _shell(baah, cfg, args: list[str]) -> str:
    connect(baah, cfg)
    r = _run([adb_exe(baah, cfg)] + target(baah, cfg) + ["shell"] + args, 15)
    out = (r.stdout or "").strip()
    err = (r.stderr or "").strip()
    if r.returncode != 0 or (not out and err):
        raise RuntimeError(err or out or "adb 命令失败（模拟器没连接？）")
    return out


def brightness_get(baah, cfg) -> dict:
    return {"ok": True, "value": _shell(baah, cfg, ["settings", "get", "system", "screen_brightness"])}


def brightness_set(baah, cfg, value: int) -> dict:
    return {"ok": True, "output": _shell(baah, cfg, ["settings", "put", "system", "screen_brightness", str(int(value))])}
