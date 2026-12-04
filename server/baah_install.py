"""BAAH 缺失时的检测 / 下载 / 解压。

下载渠道：
- github：GitHub Releases 完整包（自动下载并解压）
- mirror：Mirror酱（需要 CDK，交由 BAAH 自带更新器，这里只给入口）
- website：官方下载页（浏览器打开）
"""
from __future__ import annotations

import json
import threading
import time
import urllib.request
import zipfile
from pathlib import Path

BAAH_REPO = "BlueArchiveArisHelper/BAAH"
RELEASE_API = f"https://api.github.com/repos/{BAAH_REPO}/releases/latest"

CHANNELS = [
    {"id": "github", "name": "GitHub Releases", "auto": True,
     "desc": "自动下载完整包并解压（约 170 MB）"},
    {"id": "mirror", "name": "Mirror酱（CDK）", "auto": False,
     "desc": "BAAH 自带的更新器使用 Mirror酱；首次安装需先有 BAAH 才能用"},
    {"id": "website", "name": "官方下载页", "auto": False,
     "desc": "打开 BAAH 官网下载页，手动下载后解压"},
]

STATE = {
    "running": False, "phase": "idle", "got": 0, "total": 0,
    "target": "", "error": "", "done": False, "baah": "",
    "speed": 0, "started": 0,
}


def _json(url: str, timeout: float = 12.0):
    req = urllib.request.Request(url, headers={"User-Agent": "ArisDock", "Accept": "application/vnd.github+json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def detect(path: str | Path) -> bool:
    try:
        p = Path(path)
        return (p / "BAAH_CONFIGS").is_dir()
    except Exception:
        return False


def channels() -> list:
    return CHANNELS


def latest_assets() -> dict:
    d = _json(RELEASE_API)
    assets = [{"name": a.get("name"), "size": a.get("size"), "url": a.get("browser_download_url")} for a in d.get("assets") or []]
    full = next((a for a in assets if a["name"] and a["name"].endswith(".zip") and "_update" not in a["name"]), None)
    return {"tag": d.get("tag_name"), "assets": assets, "full": full}


def _download(url: str, dest: Path):
    req = urllib.request.Request(url, headers={"User-Agent": "ArisDock"})
    with urllib.request.urlopen(req, timeout=30) as r, open(dest, "wb") as f:
        total = int(r.headers.get("Content-Length") or 0)
        STATE["total"] = total
        got = 0
        last = time.time()
        while True:
            chunk = r.read(1024 * 256)
            if not chunk:
                break
            f.write(chunk)
            got += len(chunk)
            STATE["got"] = got
            now = time.time()
            if now - last > 0.5:
                STATE["speed"] = got / max(0.1, now - STATE["started"])
                last = now


def _extract(zip_path: Path, target: Path) -> Path:
    target.mkdir(parents=True, exist_ok=True)
    tmp = target / "_extract_tmp"
    if tmp.exists():
        import shutil
        shutil.rmtree(tmp)
    tmp.mkdir()
    with zipfile.ZipFile(zip_path) as z:
        z.extractall(tmp)
    entries = list(tmp.iterdir())
    root = entries[0] if len(entries) == 1 and entries[0].is_dir() else tmp
    # 合并到 target
    import shutil
    for item in root.iterdir():
        dest = target / item.name
        if dest.exists() and dest.is_dir() and item.is_dir():
            for sub in item.rglob("*"):
                rel = sub.relative_to(item)
                dp = dest / rel
                if sub.is_dir():
                    dp.mkdir(parents=True, exist_ok=True)
                else:
                    dp.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(sub, dp)
        else:
            if dest.exists():
                if dest.is_dir():
                    shutil.rmtree(dest)
                else:
                    dest.unlink()
            if item.is_dir():
                shutil.move(str(item), str(dest))
            else:
                shutil.copy2(item, dest)
    shutil.rmtree(tmp, ignore_errors=True)
    return target


def start_github_download(target_dir: str) -> dict:
    if STATE["running"]:
        raise RuntimeError("已有下载在进行")
    target = Path(target_dir).expanduser()
    if not str(target):
        raise ValueError("请先选择安装目录")
    info = latest_assets()
    if not info.get("full"):
        raise RuntimeError("最新 Release 里没有找到完整包 zip")
    url = info["full"]["url"]
    def job():
        tmp_zip = target / "_baah_download.zip"
        try:
            STATE.update({"running": True, "phase": "download", "got": 0, "total": info["full"]["size"] or 0,
                          "target": str(target), "error": "", "done": False, "baah": "", "started": time.time()})
            target.mkdir(parents=True, exist_ok=True)
            _download(url, tmp_zip)
            STATE["phase"] = "extract"
            _extract(tmp_zip, target)
            tmp_zip.unlink(missing_ok=True)
            STATE.update({"phase": "done", "done": True, "running": False, "baah": str(target)})
        except Exception as e:
            STATE.update({"running": False, "phase": "error", "error": str(e)})
    threading.Thread(target=job, daemon=True).start()
    return {"ok": True, "tag": info.get("tag"), "size": info["full"]["size"]}


def status() -> dict:
    return dict(STATE)


def locate(path: str) -> Path:
    p = Path(path).expanduser().resolve()
    if not detect(p):
        raise FileNotFoundError(f"这个目录里没有 BAAH_CONFIGS：{p}")
    return p
