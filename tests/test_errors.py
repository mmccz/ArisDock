"""Error codes: every API failure carries a stable code plus the Chinese text.

The front end maps the code to English/Japanese, so codes are part of the
public contract and must not drift. The frontend table mirrors this list.

Error codes covered here:
  NO_BAAH, NOT_FOUND, NO_SCREENSHOT, CONFIG_NOT_FOUND, MISSING_NAME,
  BAD_PATCH, INVALID_NAME, CONFIG_EXISTS, UNKNOWN_TARGET, MISSING_TARGET,
  CDK_REQUIRED, NO_DOWNLOAD
"""
from __future__ import annotations

import json
import re
import sys
import tempfile
import threading
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from server import baah_install, config_store  # noqa: E402
from server.errors import (  # noqa: E402
    AppError,
    ConfigExistsError,
    ConfigNotFoundError,
    InvalidNameError,
)
from server.http_app import make_server  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]


def _mk_baah() -> Path:
    baah = Path(tempfile.mkdtemp()) / "BAAH"
    (baah / "BAAH_CONFIGS").mkdir(parents=True)
    (baah / "DATA" / "CONFIGS").mkdir(parents=True)
    (baah / "DATA" / "CONFIGS" / "software_config.json").write_text(
        json.dumps({"NOWVERSION": "9.9.9"}), encoding="utf-8"
    )
    (baah / "BAAH.exe").write_bytes(b"")
    (baah / "BAAH_CONFIGS" / "日常.json").write_text(
        json.dumps({"SERVER_TYPE": "CN", "TASK_ORDER_GROUP": {"ALL_PIPELINES": [], "ACTIVATE_IND": 0}},
                   ensure_ascii=False), encoding="utf-8"
    )
    return baah


def _call(base: str, method: str, path: str, body: dict | None = None):
    data = None if body is None else json.dumps(body, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(base + path, data=data, method=method,
                                 headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=8) as r:
            return r.status, json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode("utf-8"))


def _expect(base: str, method: str, path: str, status: int, code: str, body: dict | None = None) -> dict:
    got_status, payload = _call(base, method, path, body)
    assert got_status == status, f"{method} {path}: HTTP {got_status} != {status} ({payload})"
    assert payload.get("code") == code, f"{method} {path}: code {payload.get('code')!r} != {code!r}"
    assert payload.get("error"), f"{method} {path}: missing human-readable error"
    return payload


def test_error_codes_no_baah() -> None:
    httpd = make_server(None, 0)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        base = f"http://127.0.0.1:{port}"
        _expect(base, "GET", "/api/config/%E6%97%A5%E5%B8%B8", 400, "NO_BAAH")
        _expect(base, "POST", "/api/config/save", 400, "NO_BAAH", {"name": "x", "patch": {}})
        _expect(base, "POST", "/api/run", 409, "NO_BAAH", {"name": "x"})
        _expect(base, "POST", "/api/run/single", 409, "NO_BAAH", {"name": "x", "task": "y"})
        _expect(base, "GET", "/api/unknown/route", 404, "NOT_FOUND")
        _expect(base, "GET", "/api/screenshot", 404, "NO_SCREENSHOT")
        _expect(base, "POST", "/api/baah/open", 400, "NO_BAAH", {"target": "dir"})
    finally:
        httpd.shutdown()
        httpd.server_close()


def test_error_codes_with_baah() -> None:
    baah = _mk_baah()
    httpd = make_server(baah, 0)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        base = f"http://127.0.0.1:{port}"
        p = _expect(base, "GET", "/api/config/nope", 404, "CONFIG_NOT_FOUND")
        assert p["params"]["name"] == "nope", p

        _expect(base, "POST", "/api/config/save", 400, "MISSING_NAME", {"patch": {}})
        _expect(base, "POST", "/api/config/save", 400, "BAD_PATCH", {"name": "日常", "patch": "no"})

        p = _expect(base, "POST", "/api/config/save", 400, "INVALID_NAME", {"name": "../x", "patch": {}})
        assert p["params"]["name"] == "../x", p

        p = _expect(base, "POST", "/api/config/create", 409, "CONFIG_EXISTS",
                    {"name": "日常", "template": "blank"})
        assert p["params"]["name"] == "日常", p

        _expect(base, "POST", "/api/config/create", 400, "INVALID_NAME", {"name": "a/b"})
        _expect(base, "POST", "/api/baah/open", 400, "UNKNOWN_TARGET", {"target": "wat"})
        _expect(base, "POST", "/api/baah/download", 400, "MISSING_TARGET", {"target": ""})
        # target check comes before the CDK check; CDK_REQUIRED is unit-tested below
        _expect(base, "POST", "/api/baah/download/mirror", 400, "MISSING_TARGET",
                {"target": "", "cdk": "x"})
        _expect(base, "POST", "/api/baah/download/pause", 200, "NO_DOWNLOAD")
        _expect(base, "POST", "/api/baah/download/resume", 200, "NO_DOWNLOAD")
        _expect(base, "POST", "/api/baah/download/cancel", 200, "NO_DOWNLOAD")
    finally:
        httpd.shutdown()
        httpd.server_close()


def test_legacy_exception_types_kept() -> None:
    """Coded errors still subclass the builtin types old callers catch."""
    assert isinstance(InvalidNameError("bad"), ValueError)
    assert isinstance(ConfigExistsError("dup"), FileExistsError)
    assert isinstance(ConfigNotFoundError("gone"), FileNotFoundError)
    assert isinstance(ConfigExistsError("dup"), AppError)
    assert ConfigExistsError("dup", name="x").params == {"name": "x"}

    try:
        config_store.validate_name("../x")
    except ValueError:
        pass
    else:
        raise AssertionError("validate_name must raise a ValueError-compatible error")
    try:
        config_store.read_config(_mk_baah(), "nope")
    except FileNotFoundError as e:
        assert isinstance(e, AppError) and e.code == "CONFIG_NOT_FOUND"
    else:
        raise AssertionError("read_config must raise a FileNotFoundError-compatible error")


def test_download_errors_coded() -> None:
    for fn, args, code in (
        (baah_install.start_github_download, ("",), "MISSING_TARGET"),
        (baah_install.start_mirror_download, ("", "cdk"), "MISSING_TARGET"),
        (baah_install.start_mirror_download, ("C:/tmp", ""), "CDK_REQUIRED"),
    ):
        try:
            fn(*args)
        except AppError as e:
            assert e.code == code, f"{fn.__name__}: {e.code} != {code}"
        else:
            raise AssertionError(f"{fn.__name__}{args} should raise AppError")


def _codes_in(js: str, var: str) -> set:
    m = re.search(rf"var {var} = \{{(.*?)\n\}};", js, re.S)
    assert m, f"{var} not found in web/js/i18n.js"
    return set(re.findall(r"^\s*([A-Z][A-Z0-9_]+): \{", m.group(1), re.M))


def test_frontend_tables_cover_backend_codes() -> None:
    """Every code the server can emit must have an en/ja entry in the front end."""
    js = (ROOT / "web" / "js" / "i18n.js").read_text(encoding="utf-8")
    frontend = _codes_in(js, "ERR_TEXT") | _codes_in(js, "LOG_TEXT")
    backend: set = set()
    for p in (ROOT / "server").glob("*.py"):
        src = p.read_text(encoding="utf-8")
        backend |= set(re.findall(r'_fail\("([A-Z][A-Z0-9_]+)"', src))
        backend |= set(re.findall(r'AppError\("([A-Z][A-Z0-9_]+)"', src))
        backend |= set(re.findall(r'code: str = "([A-Z][A-Z0-9_]+)"', src))
        backend |= set(re.findall(r'"code": "([A-Z][A-Z0-9_]+)"', src))
        backend |= set(re.findall(r'code="([A-Z][A-Z0-9_]+)"', src))
    missing = backend - frontend
    assert not missing, f"codes without en/ja text: {sorted(missing)}"


if __name__ == "__main__":
    test_error_codes_no_baah()
    test_error_codes_with_baah()
    test_legacy_exception_types_kept()
    test_download_errors_coded()
    test_frontend_tables_cover_backend_codes()
    print("error code tests passed")
