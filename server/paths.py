"""路径：源码运行与 PyInstaller 打包运行都适用。

- 数据（settings/logs/screenshot/config-trash）放在 exe 同目录的 data/，便携
- web 资源：打包后从 sys._MEIPASS 取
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
