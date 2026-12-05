"""Create / copy / delete configs."""
from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from server import config_store


def _mk() -> Path:
    root = Path(tempfile.mkdtemp()) / "BAAH"
    (root / "BAAH_CONFIGS").mkdir(parents=True)
    (root / "DATA" / "CONFIGS").mkdir(parents=True)
    (root / "DATA" / "CONFIGS" / "software_config.json").write_text(json.dumps({"NOWVERSION": "2.5.16"}), encoding="utf-8")
    (root / "BAAH_CONFIGS" / "src.json").write_text(json.dumps({"SERVER_TYPE": "CN", "X": 1}, ensure_ascii=False), encoding="utf-8")
    return root


def test_ops() -> None:
    baah = _mk()
    c = config_store.create_config(baah, "新日常", "JP", "default")
    assert c["pipelines"] == 1 and c["tasks"] == 13
    data = json.loads((baah / "BAAH_CONFIGS" / "新日常.json").read_text(encoding="utf-8"))
    assert data["SERVER_TYPE"] == "JP"
    assert data["TASK_ORDER_GROUP"]["ALL_PIPELINES"][0]["TASK_PIPELINE"][0] == "登录游戏"

    e = config_store.create_config(baah, "空配置", "CN", "empty")
    assert e["tasks"] == 0

    cp = config_store.copy_config(baah, "src", "副本")
    assert cp["name"] == "副本"
    assert json.loads((baah / "BAAH_CONFIGS" / "副本.json").read_text(encoding="utf-8"))["X"] == 1

    trash = config_store.delete_config(baah, "副本", baah / "trash")
    assert Path(trash).is_file()
    assert "副本" not in config_store.list_configs(baah)

    for bad in ("../x", "a/b", ""):
        try:
            config_store.create_config(baah, bad, "CN", "empty")
        except ValueError:
            pass
        else:
            raise AssertionError("should reject " + repr(bad))


if __name__ == "__main__":
    test_ops()
    print("config ops tests passed")
