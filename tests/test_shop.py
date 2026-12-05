"""Shop 6x4 grid save structure."""
from __future__ import annotations
import json, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from server import config_store

tmp = Path(tempfile.mkdtemp()) / "BAAH"
(tmp / "BAAH_CONFIGS").mkdir(parents=True)
(tmp / "DATA" / "CONFIGS").mkdir(parents=True)
(tmp / "DATA" / "CONFIGS" / "software_config.json").write_text('{"NOWVERSION":"2.5.16"}', encoding="utf-8")
(tmp / "BAAH_CONFIGS" / "t.json").write_text(json.dumps({"SERVER_TYPE": "CN"}), encoding="utf-8")

grid = [[[c + 1, c != 2] for c in range(4)] for _ in range(6)]
config_store.save_patch(tmp, "t", {"SHOP_NORMAL": grid, "SHOP_CONTEST": grid})
after = json.loads((tmp / "BAAH_CONFIGS" / "t.json").read_text(encoding="utf-8"))
assert after["SHOP_NORMAL"] == grid
assert after["SHOP_NORMAL"][0][0] == [1, True]
assert after["SHOP_NORMAL"][0][2] == [3, False]
print("shop test passed")
