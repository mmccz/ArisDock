"""M1a config layer tests: backup, unknown-field preservation, summary and version."""
from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from server import config_store


def _mk_baah(with_version: bool = True) -> Path:
    root = Path(tempfile.mkdtemp())
    baah = root / "BAAH"
    (baah / "BAAH_CONFIGS").mkdir(parents=True)
    if with_version:
        (baah / "DATA" / "CONFIGS").mkdir(parents=True)
        (baah / "DATA" / "CONFIGS" / "software_config.json").write_text(
            json.dumps({"NOWVERSION": "2.5.16"}), encoding="utf-8"
        )
    data = {
        "SERVER_TYPE": "CN",
        "UNKNOWN_KEY": {"keep": 1},
        "TASK_ORDER_GROUP": {
            "ALL_PIPELINES": [{"TASK_PIPELINE": ["咖啡馆"], "TASK_ONOFF": [True]}],
            "ACTIVATE_IND": 0,
        },
    }
    (baah / "BAAH_CONFIGS" / "t.json").write_text(
        json.dumps(data, ensure_ascii=False, indent=4), encoding="utf-8"
    )
    return baah


def test_roundtrip() -> None:
    baah = _mk_baah()
    assert config_store.list_configs(baah) == ["t"]
    s = config_store.summarize(baah, "t")
    assert s["server"] == "CN" and s["pipelines"] == 1 and s["tasks"] == 1
    assert config_store.read_version(baah) == "2.5.16"

    res = config_store.save_patch(baah, "t", {"SERVER_TYPE": "JP", "UNKNOWN_KEY": {"keep": 2}})
    after = json.loads((baah / "BAAH_CONFIGS" / "t.json").read_text(encoding="utf-8"))
    assert after["SERVER_TYPE"] == "JP"
    assert after["UNKNOWN_KEY"] == {"keep": 2}
    assert after["TASK_ORDER_GROUP"]["ALL_PIPELINES"][0]["TASK_PIPELINE"] == ["咖啡馆"]
    bak = Path(res["backup"])
    assert bak.is_file()
    assert json.loads(bak.read_text(encoding="utf-8"))["SERVER_TYPE"] == "CN"


def test_unknown_key_survives_unrelated_patch() -> None:
    baah = _mk_baah(with_version=False)
    config_store.save_patch(baah, "t", {"TASK_ORDER_GROUP": {"ACTIVATE_IND": 1}})
    after = json.loads((baah / "BAAH_CONFIGS" / "t.json").read_text(encoding="utf-8"))
    assert after["UNKNOWN_KEY"] == {"keep": 1}
    assert after["TASK_ORDER_GROUP"]["ACTIVATE_IND"] == 1
    assert config_store.read_version(baah) == "unknown"


if __name__ == "__main__":
    test_roundtrip()
    test_unknown_key_survives_unrelated_patch()
    print("all tests passed")
