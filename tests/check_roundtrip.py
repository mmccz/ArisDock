"""Save once to a copy of a real config (the original is never touched) to verify only the given keys change.

Usage:
    py -X utf8 tests/check_roundtrip.py [BAAH directory]
The BAAH directory can also come from the ARISDOCK_BAAH env var; with neither, it is auto-detected and skipped when not found.
"""
from __future__ import annotations

import json
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from server import config_store

DEFAULT_NAME = "全套日常"


def main() -> int:
    explicit = sys.argv[1] if len(sys.argv) > 1 else None
    src = config_store.try_find_baah_dir(explicit)
    if not src:
        print("跳过：没有找到 BAAH（可用 --baah 参数或 ARISDOCK_BAAH 指定）")
        return 0
    names = config_store.list_configs(src)
    if not names:
        print(f"跳过：{src} 下没有配置")
        return 0
    name = DEFAULT_NAME if DEFAULT_NAME in names else names[0]

    root = Path(tempfile.mkdtemp()) / "BAAH"
    (root / "BAAH_CONFIGS").mkdir(parents=True)
    (root / "DATA" / "CONFIGS").mkdir(parents=True)
    shutil.copy2(src / "BAAH_CONFIGS" / f"{name}.json", root / "BAAH_CONFIGS" / f"{name}.json")
    sw = src / "DATA" / "CONFIGS" / "software_config.json"
    if sw.is_file():
        shutil.copy2(sw, root / "DATA" / "CONFIGS" / "software_config.json")

    before = json.loads((root / "BAAH_CONFIGS" / f"{name}.json").read_text(encoding="utf-8"))
    res = config_store.save_patch(root, name, {"TIME_AFTER_CLICK": 0.75})
    after = json.loads((root / "BAAH_CONFIGS" / f"{name}.json").read_text(encoding="utf-8"))

    assert after["TIME_AFTER_CLICK"] == 0.75
    diff = [k for k in set(before) | set(after) if before.get(k) != after.get(k)]
    print("changed keys:", diff)
    assert diff == ["TIME_AFTER_CLICK"], diff
    assert list(before.keys()) == list(after.keys()), "键顺序不应变化"
    assert Path(res["backup"]).is_file()
    print("backup:", Path(res["backup"]).name)
    print("keys:", len(after), "| 任务:", after["TASK_ORDER_GROUP"]["ALL_PIPELINES"][0]["TASK_PIPELINE"])
    print("roundtrip ok")
    return 0


if __name__ == "__main__":
    sys.exit(main())
