"""Frontend smoke test: headless Edge/Chrome loads the real page and checks the five views and the zh/en/ja switch.

    python -X utf8 tests/smoke_frontend.py           # SKIP when no browser is available (exit code 0)
    python -X utf8 tests/smoke_frontend.py --strict  # a missing browser counts as failure (used by CI)

Does not need pytest and never touches a real BAAH: it creates BAAH.exe (an empty file) plus two default
configs in a temp directory, starts server.http_app.make_server on a random port, then pulls back the check
results that web/__smoke.html wrote out via the browser's --dump-dom. data/ is restored afterwards, leaving no trace.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from server import config_store  # noqa: E402
from server.http_app import make_server  # noqa: E402

_BROWSERS = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
]
_MARK = re.compile(r"SMOKE:([A-Za-z0-9%._~*'()!-]+)")


def find_browser() -> str | None:
    env = (os.environ.get("ARISDOCK_BROWSER") or "").strip()
    if env and Path(env).is_file():
        return env
    for p in _BROWSERS:
        if Path(p).is_file():
            return p
    for name in ("msedge", "chrome", "chromium", "google-chrome", "chrome.exe"):
        p = shutil.which(name)
        if p:
            return p
    return None


def _make_baah(root: Path) -> Path:
    baah = root / "BAAH"
    (baah / "BAAH_CONFIGS").mkdir(parents=True)
    (baah / "BAAH.exe").write_bytes(b"")  # inspect_install only recognizes this file name
    (baah / "DATA" / "CONFIGS").mkdir(parents=True)
    (baah / "DATA" / "CONFIGS" / "software_config.json").write_text(
        json.dumps({"NOWVERSION": "9.9.9"}), encoding="utf-8"
    )
    config_store.create_config(baah, "全套日常", "CN", "default", None)
    config_store.create_config(baah, "空白", "CN", "blank", None)
    return baah


def _snapshot_data() -> dict:
    data = ROOT / "data"
    snap: dict = {"existed": data.is_dir(), "files": {}}
    for name in ("settings.json",):
        p = data / name
        if p.is_file():
            snap["files"][name] = p.read_bytes()
    return snap


def _restore_data(snap: dict) -> None:
    data = ROOT / "data"
    if not snap["existed"]:
        shutil.rmtree(data, ignore_errors=True)
        return
    for name, blob in snap["files"].items():
        p = data / name
        if not p.is_file() or p.read_bytes() != blob:
            p.write_bytes(blob)
    if "settings.json" not in snap["files"]:
        (data / "settings.json").unlink(missing_ok=True)


def _dump_dom(browser: str, url: str, profile: Path, headless: str, budget: int) -> str:
    cmd = [
        browser, headless, "--disable-gpu", "--no-first-run", "--no-default-browser-check",
        "--disable-extensions", "--disable-sync", "--mute-audio", "--hide-scrollbars",
        f"--user-data-dir={profile}", f"--virtual-time-budget={budget}", "--dump-dom", url,
    ]
    try:
        proc = subprocess.run(cmd, capture_output=True, timeout=180)
    except subprocess.TimeoutExpired:
        return ""
    return proc.stdout.decode("utf-8", "replace")


def _parse(html: str) -> dict | None:
    m = _MARK.search(html)
    if not m:
        return None
    try:
        return json.loads(unquote(m.group(1)))
    except Exception:
        return None


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="ArisDock 前端冒烟（无头浏览器）")
    ap.add_argument("--strict", action="store_true", help="找不到浏览器时报失败（CI 用）")
    ap.add_argument("--budget", type=int, default=30000, help="虚拟时间预算（毫秒）")
    args = ap.parse_args(argv)

    browser = find_browser()
    if not browser:
        print("SKIP 未找到 Edge/Chrome，跳过前端冒烟（可用 ARISDOCK_BROWSER 指定）")
        return 1 if args.strict else 0

    tmp = Path(tempfile.mkdtemp(prefix="arisdock-smoke-"))
    snap = _snapshot_data()
    httpd = None
    try:
        baah = _make_baah(tmp)
        httpd = make_server(baah, 0)
        port = httpd.server_address[1]
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{port}/__smoke.html?run=1"

        payload = None
        raw = ""
        for headless in ("--headless=new", "--headless"):
            raw = _dump_dom(browser, url, tmp / "profile", headless, args.budget)
            payload = _parse(raw)
            if payload:
                break
        if not payload:
            m = re.search(r'id="smoke-result"[^>]*>(.*?)</pre>', raw, re.S)
            hint = re.sub(r"\s+", " ", m.group(1))[:400] if m else "(没有 #smoke-result)"
            print(f"FAIL 没能从 {browser} 取回冒烟结果（{len(raw)} 字节 DOM）")
            print("   #smoke-result:", hint)
            return 1

        for r in payload["results"]:
            if r["ok"]:
                print("PASS " + r["name"])
            else:
                print("FAIL " + r["name"] + " <- " + r["detail"])
        if payload.get("errors"):
            print("   JS 报错:", " | ".join(payload["errors"]))
        print()
        if payload["ok"]:
            print(f"smoke: {payload['total']}/{payload['total']} passed（{Path(browser).name}）")
            return 0
        print(f"smoke: {payload['failed']} of {payload['total']} failed")
        return 1
    finally:
        if httpd is not None:
            httpd.shutdown()
            httpd.server_close()
        _restore_data(snap)
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
