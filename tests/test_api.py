"""M1a API tests: static page, config read, save and backup."""
from __future__ import annotations

import json
import sys
import tempfile
import threading
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from server.http_app import make_server


def _mk_baah() -> Path:
    root = Path(tempfile.mkdtemp())
    baah = root / "BAAH"
    (baah / "BAAH_CONFIGS").mkdir(parents=True)
    (baah / "DATA" / "CONFIGS").mkdir(parents=True)
    (baah / "DATA" / "CONFIGS" / "software_config.json").write_text(json.dumps({"NOWVERSION": "2.5.16"}), encoding="utf-8")
    data = {
        "SERVER_TYPE": "CN",
        "UNKNOWN_KEY": {"keep": 1},
        "TIME_AFTER_CLICK": 0.7,
        "WANTED_HIGHEST_LEVEL": [[[1, -1, -1, True]]],
        "TASK_ORDER_GROUP": {"ALL_PIPELINES": [{"TASK_PIPELINE": ["咖啡馆"], "TASK_ONOFF": [True]}], "ACTIVATE_IND": 0},
    }
    (baah / "BAAH_CONFIGS" / "t.json").write_text(json.dumps(data, ensure_ascii=False, indent=4), encoding="utf-8")
    return baah


def _get(url: str):
    with urllib.request.urlopen(url, timeout=5) as r:
        return json.loads(r.read().decode("utf-8"))


def _post(url: str, obj: dict):
    body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=5) as r:
        return json.loads(r.read().decode("utf-8"))


def test_api() -> None:
    baah = _mk_baah()
    httpd = make_server(baah, 0)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    try:
        base = f"http://127.0.0.1:{port}"
        d = _get(base + "/api/configs")
        assert d["version"] == "2.5.16"
        assert [c["name"] for c in d["configs"]] == ["t"]

        c = _get(base + "/api/config/t")
        assert c["data"]["SERVER_TYPE"] == "CN"

        r = _post(base + "/api/config/save", {
            "name": "t",
            "patch": {"SERVER_TYPE": "JP", "TIME_AFTER_CLICK": 0.8, "NEW_KEY": "x"},
        })
        assert r["ok"] and Path(r["backup"]).is_file()

        after = json.loads((baah / "BAAH_CONFIGS" / "t.json").read_text(encoding="utf-8"))
        assert after["SERVER_TYPE"] == "JP"
        assert after["TIME_AFTER_CLICK"] == 0.8
        assert after["NEW_KEY"] == "x"
        assert after["UNKNOWN_KEY"] == {"keep": 1}
        assert after["WANTED_HIGHEST_LEVEL"] == [[[1, -1, -1, True]]]

        with urllib.request.urlopen(base + "/", timeout=5) as resp:
            html = resp.read().decode("utf-8")
        assert "ArisDock" in html and "js/main.js" in html
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    test_api()
    print("api tests passed")
