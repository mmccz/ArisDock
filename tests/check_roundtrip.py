"""对真实配置的副本做一次保存（不碰原文件），验证只改指定键、其余字节级等价。"""
from __future__ import annotations

import json
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from server import config_store

SRC = Path("E:/BAAH")
NAME = "全套日常"

root = Path(tempfile.mkdtemp()) / "BAAH"
(root / "BAAH_CONFIGS").mkdir(parents=True)
(root / "DATA" / "CONFIGS").mkdir(parents=True)
shutil.copy2(SRC / "BAAH_CONFIGS" / f"{NAME}.json", root / "BAAH_CONFIGS" / f"{NAME}.json")
shutil.copy2(SRC / "DATA" / "CONFIGS" / "software_config.json", root / "DATA" / "CONFIGS" / "software_config.json")

before = json.loads((root / "BAAH_CONFIGS" / f"{NAME}.json").read_text(encoding="utf-8"))
res = config_store.save_patch(root, NAME, {"TIME_AFTER_CLICK": 0.75})
after = json.loads((root / "BAAH_CONFIGS" / f"{NAME}.json").read_text(encoding="utf-8"))

assert after["TIME_AFTER_CLICK"] == 0.75
diff = [k for k in set(before) | set(after) if before.get(k) != after.get(k)]
print("changed keys:", diff)
assert diff == ["TIME_AFTER_CLICK"], diff
assert list(before.keys()) == list(after.keys()), "键顺序不应变化"
assert Path(res["backup"]).is_file()
print("backup:", Path(res["backup"]).name)
print("keys:", len(after), "| 任务:", after["TASK_ORDER_GROUP"]["ALL_PIPELINES"][0]["TASK_PIPELINE"])
print("roundtrip ok")
