"""ArisDock 入口：定位 BAAH，起本地服务，打开浏览器。"""
from __future__ import annotations

import argparse
import sys
import threading
import webbrowser
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from server import config_store, settings_store
from server.http_app import serve


def main() -> None:
    ap = argparse.ArgumentParser(description="ArisDock — BAAH 的配置与启动外壳")
    ap.add_argument("--baah", default=None, help="BAAH 目录（含 BAAH_CONFIGS）")
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--no-open", action="store_true", help="不自动打开浏览器")
    args = ap.parse_args()

    saved = (settings_store.load().get("baah_path") or "").strip() or None
    if args.baah:
        baah = config_store.try_find_baah_dir(args.baah)
    elif saved:
        baah = config_store.try_find_baah_dir(saved) or config_store.try_find_baah_dir()
    else:
        baah = config_store.try_find_baah_dir()
    url = f"http://127.0.0.1:{args.port}/"
    print(f"ArisDock: {url}")
    if baah:
        print(f"BAAH: {baah}  version={config_store.read_version(baah)}")
    else:
        print("未找到 BAAH：启动后将进入安装引导（或稍后用 --baah 指定）")
    if not args.no_open:
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    serve(baah, args.port)


if __name__ == "__main__":
    main()
