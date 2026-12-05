"""Security tests: a config name must not escape BAAH_CONFIGS."""
from __future__ import annotations

import json
import sys
import tempfile
import threading
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from server import config_store
from server.http_app import make_server

BAD_NAMES = [
    "../secret",
    "..\\secret",
    "../../DATA/CONFIGS/software_config",
    "..\\..\\DATA\\CONFIGS\\software_config",
    "a/b",
    "a\\b",
]


def _mk_baah() -> Path:
    baah = Path(tempfile.mkdtemp()) / "BAAH"
    (baah / "BAAH_CONFIGS").mkdir(parents=True)
    (baah / "DATA" / "CONFIGS").mkdir(parents=True)
    (baah / "DATA" / "CONFIGS" / "software_config.json").write_text(
        json.dumps({"NOWVERSION": "9.9.9", "SECRET": "nope"}), encoding="utf-8"
    )
    (baah / "BAAH_CONFIGS" / "日常.json").write_text(
        json.dumps({"SERVER_TYPE": "CN"}, ensure_ascii=False), encoding="utf-8"
    )
    return baah


def test_store_rejects_traversal() -> None:
    baah = _mk_baah()
    for name in BAD_NAMES:
        for fn in (
            lambda n: config_store.config_path(baah, n),
            lambda n: config_store.read_config(baah, n),
            lambda n: config_store.summarize(baah, n),
            lambda n: config_store.save_patch(baah, n, {"A": 1}),
            lambda n: config_store.delete_config(baah, n, baah / "trash"),
        ):
            try:
                fn(name)
            except ValueError:
                pass
            else:
                raise AssertionError("should reject " + repr(name))
    assert json.loads((baah / "DATA" / "CONFIGS" / "software_config.json").read_text(encoding="utf-8"))["SECRET"] == "nope"
    assert not (baah / "trash").exists()


def _get(url: str):
    with urllib.request.urlopen(url, timeout=5) as r:
        return r.status, json.loads(r.read().decode("utf-8"))


def _post(url: str, obj: dict):
    body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=5) as r:
        return r.status, json.loads(r.read().decode("utf-8"))


def _status(url: str, obj: dict | None = None) -> int:
    try:
        code, _ = _get(url) if obj is None else _post(url, obj)
        return code
    except urllib.error.HTTPError as e:
        return e.code


def test_api_rejects_traversal() -> None:
    baah = _mk_baah()
    httpd = make_server(baah, 0)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        base = f"http://127.0.0.1:{port}"
        enc = urllib.parse.quote
        assert _status(base + "/api/config/" + enc("../DATA/CONFIGS/software_config", safe="")) == 400
        assert _status(base + "/api/config/" + enc("..\\..\\DATA\\CONFIGS\\software_config", safe="")) == 400
        assert _status(base + "/api/config/save", {"name": "../x", "patch": {"A": 1}}) == 400
        assert _status(base + "/api/config/delete", {"name": "../x"}) == 400
        assert _status(base + "/api/config/create", {"name": "../x", "template": "empty"}) == 400
        code, data = _get(base + "/api/config/" + enc("日常", safe=""))
        assert code == 200 and data["data"]["SERVER_TYPE"] == "CN"
        # A normal config can still be saved
        code, data = _post(base + "/api/config/save", {"name": "日常", "patch": {"SERVER_TYPE": "JP"}})
        assert code == 200 and data["ok"] is True and Path(data["backup"]).is_file()
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    test_store_rejects_traversal()
    test_api_rejects_traversal()
    print("security tests passed")
