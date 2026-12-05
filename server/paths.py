"""Paths: works both when running from source and when packaged with PyInstaller.

- Data (settings/logs/screenshot/config-trash) lives in data/ next to the exe, keeping it portable
- web assets: read from sys._MEIPASS once packaged
"""
from __future__ import annotations

import sys
from pathlib import Path

FROZEN = bool(getattr(sys, "frozen", False))
if FROZEN:
    APP_HOME = Path(sys.executable).resolve().parent
    RES_DIR = Path(getattr(sys, "_MEIPASS", str(APP_HOME)))
else:
    APP_HOME = Path(__file__).resolve().parent.parent
    RES_DIR = APP_HOME

DATA_DIR = APP_HOME / "data"
WEB_DIR = RES_DIR / "web"
LOGS_DIR = DATA_DIR / "logs"
SHOT_PATH = DATA_DIR / "screenshot.png"
