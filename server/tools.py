"""小工具：ADB 截图 / 重启 / 亮度 / 图片识别测试（真实执行）。"""
from __future__ import annotations

import subprocess
import time
from pathlib import Path

BAAH_PIC = {
    "JP": "./DATA/assets_jp", "GLOBAL": "./DATA/assets",
    "GLOBAL_EN": "./DATA/assets_global_en", "CN": "./DATA/assets_cn",
    "CN_BILI": "./DATA/assets_cn", "PC_STEAM": "./DATA/assets",
    "PC_STEAM_EN": "./DATA/assets_global_en", "PC_EXE_JP": "./DATA/assets_jp",
}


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


def assets_dir(baah, cfg) -> Path:
    rel = BAAH_PIC.get(str((cfg or {}).get("SERVER_TYPE") or "GLOBAL"), "./DATA/assets")
    return Path(baah) / rel.lstrip("./")


def match_template(baah, cfg, kind: str, name: str, shot_path: Path) -> dict:
    try:
        import cv2  # 延迟导入，启动更快
        import numpy as np
    except ImportError:
        raise RuntimeError("图片识别需要 OpenCV：当前发布版为精简版，请用源码运行或安装 opencv-python")

    screenshot(baah, cfg, shot_path)
    img = cv2.imread(str(shot_path))
    if img is None:
        raise RuntimeError("读取截图失败")
    folder = {"button": "BUTTON", "page": "PAGE", "popup": "POPUP"}.get(kind)
    if not folder:
        raise ValueError("kind 只能是 button/page/popup")
    tpl_path = assets_dir(baah, cfg) / folder / f"{name}.png"
    if not tpl_path.is_file():
        raise FileNotFoundError(f"素材不存在：{tpl_path}")
    tpl = cv2.imread(str(tpl_path))
    if tpl is None:
        raise RuntimeError("读取模板失败")
    res = cv2.matchTemplate(img, tpl, cv2.TM_CCOEFF_NORMED)
    _, maxv, _, maxloc = cv2.minMaxLoc(res)
    return {"ok": True, "score": round(float(maxv), 4), "x": int(maxloc[0]), "y": int(maxloc[1]),
            "w": int(tpl.shape[1]), "h": int(tpl.shape[0]), "template": str(tpl_path)}
