"""Download tests: Range resume, reconnect after a dropped connection,
and pause that survives a dropped connection.

A tiny local HTTP server stands in for GitHub / MirrorChyan, so no network
access is needed. The server can serve Range requests, ignore them, or close
the connection after a fixed number of bytes.
"""
from __future__ import annotations

import re
import sys
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from server import baah_install  # noqa: E402

BLOB = bytes(range(256)) * 40          # 10240 bytes, cheap to compare


def _serve(blob: bytes, mode: str = "range", drop_after: int | None = None,
           chunk: int = 4096, delay: float = 0.0):
    state = {"requests": [], "drop_after": drop_after}

    class H(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, *a):
            pass

        def do_GET(self):
            rng = self.headers.get("Range")
            start = 0
            if rng and mode == "range":
                m = re.match(r"bytes=(\d+)-", rng)
                if m:
                    start = int(m.group(1))
            state["requests"].append({"range": rng, "start": start})
            total = len(blob)
            if start:
                self.send_response(206)
                self.send_header("Content-Range", f"bytes {start}-{total - 1}/{total}")
            else:
                start = 0
                self.send_response(200)
            body = blob[start:]
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Connection", "close")
            self.end_headers()
            sent = 0
            try:
                while sent < len(body):
                    n = min(chunk, len(body) - sent)
                    limit = state["drop_after"]
                    if limit is not None:
                        n = min(n, limit - sent)
                        if n <= 0:
                            state["drop_after"] = None
                            self.close_connection = True
                            return
                    self.wfile.write(body[sent:sent + n])
                    self.wfile.flush()
                    sent += n
                    if delay:
                        time.sleep(delay)
            except Exception:
                self.close_connection = True

    httpd = ThreadingHTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{httpd.server_address[1]}/blob"
    return httpd, url, state


def _reset() -> None:
    baah_install._reset()
    baah_install._CTRL["pause"].clear()
    baah_install._CTRL["cancel"] = False


def _fast(monkeypatch: dict) -> dict:
    saved = {k: getattr(baah_install, k) for k in monkeypatch}
    for k, v in monkeypatch.items():
        setattr(baah_install, k, v)
    return saved


def _restore(saved: dict) -> None:
    for k, v in saved.items():
        setattr(baah_install, k, v)


def test_prefilled_partial_uses_range() -> None:
    _reset()
    tmp = Path(tempfile.mkdtemp())
    dest = tmp / "part.bin"
    dest.write_bytes(BLOB[:100])
    httpd, url, state = _serve(BLOB)
    try:
        baah_install._download(url, dest)
    finally:
        httpd.shutdown()
        httpd.server_close()
    assert dest.read_bytes() == BLOB, "resumed download is corrupt"
    assert state["requests"][0]["range"] == "bytes=100-", state["requests"]
    assert baah_install.status()["got"] == len(BLOB)


def test_range_ignored_restarts_from_zero() -> None:
    _reset()
    tmp = Path(tempfile.mkdtemp())
    dest = tmp / "part.bin"
    dest.write_bytes(BLOB[:100])
    httpd, url, state = _serve(BLOB, mode="plain")
    try:
        baah_install._download(url, dest)
    finally:
        httpd.shutdown()
        httpd.server_close()
    assert dest.read_bytes() == BLOB, "restart after ignored Range is corrupt"


def test_reconnect_after_dropped_connection() -> None:
    _reset()
    saved = _fast({"RECONNECT_DELAY": 0.05})
    tmp = Path(tempfile.mkdtemp())
    dest = tmp / "part.bin"
    httpd, url, state = _serve(BLOB, drop_after=500)
    try:
        baah_install._download(url, dest)
    finally:
        httpd.shutdown()
        httpd.server_close()
        _restore(saved)
    assert dest.read_bytes() == BLOB, "reconnected download is corrupt"
    assert len(state["requests"]) >= 2, state["requests"]
    assert state["requests"][1]["range"] == "bytes=500-", state["requests"]


def test_pause_drops_connection_and_resumes() -> None:
    _reset()
    saved = _fast({"PAUSE_DROP_AFTER": 0.25, "RECONNECT_DELAY": 0.05})
    baah_install.STATE["running"] = True      # pause()/resume() only act on a live job
    tmp = Path(tempfile.mkdtemp())
    dest = tmp / "part.bin"
    httpd, url, state = _serve(BLOB, chunk=128, delay=0.015)   # ~1.2s so pause lands mid-transfer
    result = {}

    def job():
        try:
            baah_install._download(url, dest)
            result["ok"] = True
        except Exception as e:  # pragma: no cover - reported below
            result["error"] = e

    t = threading.Thread(target=job, daemon=True)
    try:
        t.start()
        time.sleep(0.2)
        assert baah_install.pause()["ok"], "pause() refused"
        t0 = time.time()
        while time.time() - t0 < 5 and not baah_install.status()["suspended"]:
            time.sleep(0.02)
        assert baah_install.status()["suspended"], "pause never suspended the transfer"
        requests_before = len(state["requests"])
        baah_install.resume()
        t.join(15)
        assert not t.is_alive(), "download thread did not finish after resume"
        assert "error" not in result, result.get("error")
        assert len(state["requests"]) > requests_before, "no reconnect after resume"
        assert state["requests"][-1]["range"] is not None, state["requests"]
    finally:
        httpd.shutdown()
        httpd.server_close()
        _restore(saved)
        _reset()          # leave no running/paused state for the next test module
    assert dest.read_bytes() == BLOB, "resumed-after-pause download is corrupt"


if __name__ == "__main__":
    test_prefilled_partial_uses_range()
    test_range_ignored_restarts_from_zero()
    test_reconnect_after_dropped_connection()
    test_pause_drops_connection_and_resumes()
    print("download tests passed")
