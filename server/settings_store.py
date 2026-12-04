"""ArisDock 自己的设置（不写进 BAAH 配置）。

存放位置：ArisDock/data/settings.json（便携），背景图 ArisDock/data/background.bin。
只存外壳相关：主题、强调色、语言、背景、上次打开的配置。
"""
from __future__ import annotations

import base64
import json
import os
from pathlib import Path

from .paths import DATA_DIR as BASE
SETTINGS_FILE = BASE / "settings.json"
BG_FILE = BASE / "background.bin"

DEFAULTS = {
    "theme": "light",
    "accent": "blue",
    "language": "zh",
    "background": "none",
    "background_mime": "",
    "background_opacity": 83,
    "last_config": "",
    "baah_path": "",
    "update_repo": "",
}


def load() -> dict:
    data = dict(DEFAULTS)
    try:
        if SETTINGS_FILE.is_file():
            data.update(json.loads(SETTINGS_FILE.read_text(encoding="utf-8")))
    except Exception:
        pass
    return data


def save(patch: dict) -> dict:
    data = load()
    data.update(patch or {})
    BASE.mkdir(parents=True, exist_ok=True)
    tmp = SETTINGS_FILE.with_name("settings.json.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=4), encoding="utf-8")
    os.replace(tmp, SETTINGS_FILE)
    return data


def set_background(data_url: str) -> dict:
    head, _, b64 = data_url.partition(",")
    mime = "image/png"
    if head.startswith("data:"):
        mime = head[5:].split(";")[0] or mime
    raw = base64.b64decode(b64)
    BASE.mkdir(parents=True, exist_ok=True)
    BG_FILE.write_bytes(raw)
    save({"background": "background.bin", "background_mime": mime})
    return {"background": "background.bin", "mime": mime, "bytes": len(raw)}


def clear_background() -> dict:
    try:
        BG_FILE.unlink()
    except FileNotFoundError:
        pass
    return save({"background": "none", "background_mime": ""})


def background_file() -> Path | None:
    return BG_FILE if BG_FILE.is_file() else None
