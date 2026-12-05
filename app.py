"""ArisDock entry point: locate BAAH, start the local service, and open the standalone window (WebView2)."""
from __future__ import annotations

import argparse
import socket
import sys
import threading
import time
import webbrowser
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from server import config_store, settings_store
from server.http_app import make_server

TITLE = "ArisDock · 爱丽丝坞"


def say(msg: str) -> None:
    """When packaged as a console-less program stdout may be None, so degrade silently here."""
    try:
        if sys.stdout is not None:
            print(msg)
    except Exception:
        pass


def _free_port() -> int:
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


def _bind(baah, want_port: int | None):
    """Prefer 8765; fall back to a random port when it is already taken."""
    ports = [want_port] if want_port else [8765, 0]
    last = None
    for p in ports:
        try:
            return make_server(baah, p)
        except OSError as e:
            last = e
            continue
    raise SystemExit(f"无法监听本地端口：{last}")


def _shutdown(httpd) -> None:
    try:
        httpd.shutdown()
    except Exception:
        pass
    try:
        runner = getattr(httpd.RequestHandlerClass, "runner", None)
        if runner is not None and runner.running():
            runner.stop()
    except Exception:
        pass


def _block_forever() -> None:
    try:
        while True:
            time.sleep(3600)
    except KeyboardInterrupt:
        pass


def _warn_unicode_path() -> None:
    msg = (
        "ArisDock 的独立窗口依赖 .NET，安装路径不能包含中文。\n\n"
        "请把整个文件夹移到纯英文路径（例如 C:\\ArisDock）后再启动。\n"
        "本次将先用浏览器打开。"
    )
    try:
        import ctypes

        ctypes.windll.user32.MessageBoxW(0, msg, "ArisDock", 0x30)
    except Exception:
        say(msg)


def main() -> None:
    ap = argparse.ArgumentParser(description="ArisDock — BAAH 的配置与启动外壳")
    ap.add_argument("--baah", default=None, help="BAAH 目录（含 BAAH_CONFIGS）")
    ap.add_argument("--port", type=int, default=0, help="本地端口，默认自动（优先 8765）")
    ap.add_argument("--browser", action="store_true", help="用系统浏览器打开，而不是独立窗口")
    ap.add_argument("--no-open", action="store_true", help="只起服务，不打开任何界面")
    args = ap.parse_args()

    saved = (settings_store.load().get("baah_path") or "").strip() or None
    if args.baah:
        baah = config_store.try_find_baah_dir(args.baah)
    elif saved:
        baah = config_store.try_find_baah_dir(saved) or config_store.try_find_baah_dir()
    else:
        baah = config_store.try_find_baah_dir()
    if baah and saved != str(baah):
        settings_store.save({"baah_path": str(baah)})

    httpd = _bind(baah, args.port or None)
    port = httpd.server_address[1]
    url = f"http://127.0.0.1:{port}/"
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

    say(f"ArisDock: {url}")
    if baah:
        say(f"BAAH: {baah}  version={config_store.read_version(baah)}")
    else:
        say("未找到 BAAH：启动后将进入安装引导（或稍后用 --baah 指定）")

    if args.no_open:
        _block_forever()
        return

    if not args.browser:
        try:
            import webview

            window = webview.create_window(
                TITLE,
                url,
                width=1280,
                height=880,
                min_size=(1000, 680),
                background_color="#EEF3FB",
            )
            window.events.closing += lambda: (_shutdown(httpd), True)[1]
            webview.start(debug=False)
            _shutdown(httpd)
            return
        except Exception as e:
            import traceback

            say(f"[ArisDock] 独立窗口不可用：{e}")
            try:
                from server.paths import APP_HOME, DATA_DIR

                DATA_DIR.mkdir(parents=True, exist_ok=True)
                (DATA_DIR / "window-error.log").write_text(traceback.format_exc(), encoding="utf-8")
                if any(ord(c) > 127 for c in str(APP_HOME)):
                    _warn_unicode_path()
            except Exception:
                pass

    webbrowser.open(url)
    _block_forever()


if __name__ == "__main__":
    main()
