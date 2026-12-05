"""BAAH 缺失时的检测 / 下载 / 解压 / 更新。

渠道：
- github：GitHub Releases 完整包（自动下载并解压）
- mirror：Mirror酱（需要 CDK，官方 API 取最新版与下载地址）
- website：官方下载页（浏览器打开）

下载支持暂停/继续/取消，状态里带速度和进度，供安装页轮询。
"""
from __future__ import annotations

import json
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

from . import config_store

BAAH_REPO = "BlueArchiveArisHelper/BAAH"
RELEASE_API = f"https://api.github.com/repos/{BAAH_REPO}/releases/latest"
MIRROR_API = "https://mirrorchyan.com/api/resources/{rid}/latest"
MIRROR_RID = "BAAH"

CHANNELS = [
    {"id": "mirror", "name": "Mirror酱（CDK）", "auto": True,
     "desc": "有 CDK 时优先走 Mirror酱，国内速度更稳；首次安装也能直接用。"},
    {"id": "github", "name": "GitHub Releases", "auto": True,
     "desc": "自动下载完整包并解压（约 170 MB），需要能访问 GitHub。"},
    {"id": "website", "name": "官方下载页", "auto": False,
     "desc": "打开 BAAH 官网下载页，手动下载后解压，再回来指定目录。"},
]

STATE = {
    "running": False, "phase": "idle", "got": 0, "total": 0,
    "target": "", "error": "", "done": False, "baah": "",
    "speed": 0, "started": 0, "paused": False, "cancelled": False,
    "via": "", "message": "",
}

_CTRL = {"pause": threading.Event(), "cancel": False}
_RESP = {"resp": None}


class _Cancelled(Exception):
    pass


def _reset(**kw) -> None:
    STATE.update({
        "running": False, "phase": "idle", "got": 0, "total": 0,
        "target": "", "error": "", "done": False, "baah": "",
        "speed": 0, "started": 0, "paused": False, "cancelled": False,
        "via": "", "message": "",
    })
    STATE.update(kw)


def _json(url: str, timeout: float = 15.0) -> dict:
    req = urllib.request.Request(url, headers={
        "User-Agent": "ArisDock", "Accept": "application/json",
    })
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def inspect(path: str | Path) -> dict:
    return config_store.inspect_install(path)


def detect(path: str | Path) -> bool:
    try:
        return bool(inspect(path).get("ok"))
    except Exception:
        return False


def channels() -> list:
    return CHANNELS


def latest_assets() -> dict:
    d = _json(RELEASE_API)
    assets = [{"name": a.get("name"), "size": a.get("size"),
               "url": a.get("browser_download_url")} for a in d.get("assets") or []]
    full = next((a for a in assets if a["name"] and a["name"].endswith(".zip")
                 and "_update" not in a["name"]), None)
    return {"tag": d.get("tag_name"), "assets": assets, "full": full}


def mirror_latest(cdk: str = "", current_version: str = "") -> dict:
    """查询 Mirror酱 上 BAAH 的最新版本。不带 CDK 只返回版本信息。"""
    q = {
        "os": "win", "arch": "x64", "channel": "stable",
        "user_agent": "ArisDock",
    }
    if cdk:
        q["cdk"] = cdk.strip()
    if current_version:
        q["current_version"] = current_version.strip()
    url = MIRROR_API.format(rid=MIRROR_RID) + "?" + urllib.parse.urlencode(q)
    try:
        raw = _json(url, 20)
    except urllib.error.HTTPError as e:
        # Mirror酱 用 403 返回「CDK 不对」，body 里仍然是有用的 JSON
        try:
            raw = json.loads(e.read().decode("utf-8"))
        except Exception:
            return {"ok": False, "error": f"Mirror酱请求失败（HTTP {e.code}）"}
    except Exception as e:
        return {"ok": False, "error": f"Mirror酱请求失败：{e}"}
    code = raw.get("code")
    data = raw.get("data") or {}
    info = {
        "ok": code == 0,
        "code": code,
        "msg": raw.get("msg") or "",
        "latest": data.get("version_name") or "",
        "version_number": data.get("version_number"),
        "url": data.get("url") or "",
        "filesize": data.get("filesize") or 0,
        "sha256": data.get("sha256") or "",
        "update_type": data.get("update_type") or "",
        "release_note": data.get("release_note") or "",
        "expired": data.get("cdk_expired_time") or 0,
        "with_cdk": bool(cdk),
    }
    if not info["ok"]:
        info["error"] = info["msg"] or "Mirror酱返回错误"
    elif cdk and not info["url"]:
        info["error"] = "CDK 已通过，但没有拿到下载地址（可能已是最新版本）"
    return info


def _download(url: str, dest: Path, cdk: str = "") -> None:
    info = STATE
    info["phase"] = "download"
    info["got"] = 0
    info["paused"] = False
    info["speed"] = 0
    req = urllib.request.Request(url, headers={"User-Agent": "ArisDock"})
    try:
        resp = urllib.request.urlopen(req, timeout=30)
    except urllib.error.HTTPError as e:
        if cdk and e.code in (401, 403):
            sep = "&" if "?" in url else "?"
            req2 = urllib.request.Request(url + sep + urllib.parse.urlencode({"cdk": cdk}),
                                          headers={"User-Agent": "ArisDock"})
            resp = urllib.request.urlopen(req2, timeout=30)
        else:
            raise
    _RESP["resp"] = resp
    try:
        total = int(resp.headers.get("Content-Length") or 0)
        info["total"] = total
        got = 0
        last_t = time.time()
        last_bytes = 0
        with open(dest, "wb") as f:
            while True:
                if _CTRL["cancel"]:
                    raise _Cancelled()
                if _CTRL["pause"].is_set():
                    info["paused"] = True
                    info["speed"] = 0
                    time.sleep(0.15)
                    continue
                info["paused"] = False
                chunk = resp.read(1024 * 256)
                if not chunk:
                    break
                f.write(chunk)
                got += len(chunk)
                info["got"] = got
                now = time.time()
                if now - last_t >= 0.4:
                    info["speed"] = int((got - last_bytes) / (now - last_t))
                    last_t, last_bytes = now, got
            info["speed"] = 0
    finally:
        try:
            resp.close()
        except Exception:
            pass
        _RESP["resp"] = None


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


def _run_install(target: Path, resolve_url, via: str, cdk: str = "") -> None:
    start = time.time()
    tmp_zip = target / "_baah_download.zip"
    try:
        target.mkdir(parents=True, exist_ok=True)
        url, size = resolve_url()
        STATE.update({"running": True, "phase": "download", "got": 0, "total": size or 0,
                      "target": str(target), "error": "", "done": False, "baah": "",
                      "started": start, "speed": 0, "paused": False, "cancelled": False,
                      "via": via, "message": ""})
        _download(url, tmp_zip, cdk)
        STATE["phase"] = "extract"
        _extract(tmp_zip, target)
        info = inspect(target)
        if not info.get("ok"):
            raise RuntimeError("下载的压缩包里没有 BAAH.exe（可能是不完整包或增量包），请改用完整包或 BAAH_UPDATE.exe")
        tmp_zip.unlink(missing_ok=True)
        STATE.update({"phase": "done", "done": True, "running": False, "baah": str(target)})
    except _Cancelled:
        tmp_zip.unlink(missing_ok=True)
        STATE.update({"running": False, "phase": "cancelled", "error": "", "cancelled": True,
                      "done": False, "speed": 0, "paused": False})
    except Exception as e:
        tmp_zip.unlink(missing_ok=True)
        cancelled = _CTRL["cancel"]
        msg = str(e)
        msg = __import__("re").sub(r"cdk=[^&\s]+", "cdk=***", msg)
        STATE.update({"running": False, "phase": "cancelled" if cancelled else "error",
                      "cancelled": cancelled, "error": "" if cancelled else msg,
                      "speed": 0, "paused": False})


def start_github_download(target_dir: str) -> dict:
    if STATE["running"]:
        raise RuntimeError("已有下载在进行")
    target = Path(target_dir).expanduser()
    if not str(target_dir).strip():
        raise ValueError("请先选择安装目录")
    info = latest_assets()
    if not info.get("full"):
        raise RuntimeError("最新 Release 里没有找到完整包 zip")
    _CTRL["pause"].clear()
    _CTRL["cancel"] = False
    size = info["full"]["size"] or 0

    def resolve():
        return info["full"]["url"], size

    def job():
        _run_install(target, resolve, "github")

    threading.Thread(target=job, daemon=True).start()
    return {"ok": True, "tag": info.get("tag"), "size": size}


def start_mirror_download(target_dir: str, cdk: str, current_version: str = "") -> dict:
    if STATE["running"]:
        raise RuntimeError("已有下载在进行")
    target = Path(target_dir).expanduser()
    if not str(target_dir).strip():
        raise ValueError("请先选择安装目录")
    if not (cdk or "").strip():
        raise ValueError("Mirror酱下载需要 CDK")
    info = mirror_latest(cdk, current_version)
    if not info.get("ok"):
        raise RuntimeError(info.get("error") or "Mirror酱查询失败")
    if not info.get("url"):
        raise RuntimeError("没有拿到下载地址：可能已是最新版本，或 CDK 不对")
    if info.get("update_type") and info["update_type"] != "full":
        raise RuntimeError("Mirror酱只给了增量包，请用 BAAH_UPDATE.exe 更新")
    _CTRL["pause"].clear()
    _CTRL["cancel"] = False
    size = info.get("filesize") or 0

    def resolve():
        return info["url"], size

    def job():
        _run_install(target, resolve, "mirror", cdk)

    threading.Thread(target=job, daemon=True).start()
    return {"ok": True, "tag": info.get("latest"), "size": size,
            "expired": info.get("expired")}


def pause() -> dict:
    if not STATE["running"]:
        return {"ok": False, "error": "当前没有下载"}
    _CTRL["pause"].set()
    STATE["paused"] = True
    return {"ok": True, "paused": True}


def resume() -> dict:
    if not STATE["running"]:
        return {"ok": False, "error": "当前没有下载"}
    _CTRL["pause"].clear()
    STATE["paused"] = False
    return {"ok": True, "paused": False}


def cancel() -> dict:
    if not STATE["running"]:
        return {"ok": False, "error": "当前没有下载"}
    _CTRL["cancel"] = True
    _CTRL["pause"].clear()
    STATE["cancelled"] = True
    STATE["phase"] = "cancelling"
    resp = _RESP.get("resp")
    if resp is not None:
        try:
            resp.close()  # 让阻塞中的 read 立刻抛错退出
        except Exception:
            pass
    return {"ok": True, "cancelled": True}


def status() -> dict:
    return dict(STATE)


def locate(path: str) -> Path:
    info = inspect(path)
    if not info.get("ok"):
        raise FileNotFoundError(f"BAAH 目录无效：{info.get('reason')}（{info.get('path')}）")
    return Path(info["path"])
