"""Detect / download / extract / update BAAH when it is missing.

Channels:
- github: full package from GitHub Releases (downloaded and extracted automatically)
- mirror: MirrorChyan (needs a CDK; the official API supplies the latest version and download URL)
- website: official download page (opened in the browser)

Downloads support pause/resume/cancel, and the status carries speed and progress for the install page to poll.
"""
from __future__ import annotations

import http.client
import json
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

from . import config_store
from .errors import AppError, InvalidBaahError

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
    "target": "", "error": "", "code": "", "done": False, "baah": "",
    "speed": 0, "started": 0, "paused": False, "suspended": False, "cancelled": False,
    "via": "", "message": "",
}

_CTRL = {"pause": threading.Event(), "cancel": False}
_RESP = {"resp": None}


class _Cancelled(Exception):
    pass


def _reset(**kw) -> None:
    STATE.update({
        "running": False, "phase": "idle", "got": 0, "total": 0,
        "target": "", "error": "", "code": "", "done": False, "baah": "",
        "speed": 0, "started": 0, "paused": False, "suspended": False, "cancelled": False,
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
    """Query the latest BAAH version on MirrorChyan. Without a CDK only version information is returned."""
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
        # MirrorChyan reports a wrong CDK as 403, but the body still carries useful JSON
        try:
            raw = json.loads(e.read().decode("utf-8"))
        except Exception:
            return {"ok": False, "error": f"Mirror酱请求失败（HTTP {e.code}）", "code": "MIRROR_FAILED"}
    except Exception as e:
        return {"ok": False, "error": f"Mirror酱请求失败：{e}", "code": "MIRROR_FAILED"}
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
        info["code"] = "MIRROR_FAILED"
    elif cdk and not info["url"]:
        info["error"] = "CDK 已通过，但没有拿到下载地址（可能已是最新版本）"
        info["code"] = "MIRROR_NO_URL"
    return info


CHUNK_SIZE = 256 * 1024
PAUSE_DROP_AFTER = 20.0    # hold a paused socket this long, then drop it and resume later
RECONNECT_TRIES = 3        # consecutive attempts without progress before giving up
RECONNECT_DELAY = 1.0      # base backoff in seconds, multiplied by the attempt number


class _PauseExpired(Exception):
    """Paused long enough that the socket should be dropped."""


class _Incomplete(Exception):
    """The server closed the body before Content-Length bytes arrived."""


def _wait_while_paused(info: dict) -> None:
    """Block while the user keeps the transfer paused (no socket open)."""
    if not _CTRL["pause"].is_set():
        info["suspended"] = False
        return
    info["suspended"] = True
    info["speed"] = 0
    while _CTRL["pause"].is_set():
        if _CTRL["cancel"]:
            raise _Cancelled()
        time.sleep(0.15)
    info["suspended"] = False


def _open_stream(url: str, cdk: str, offset: int):
    """Open the URL, asking for the remaining bytes when a partial file exists."""
    headers = {"User-Agent": "ArisDock"}
    if offset:
        headers["Range"] = f"bytes={offset}-"
    req = urllib.request.Request(url, headers=headers)
    try:
        return urllib.request.urlopen(req, timeout=30)
    except urllib.error.HTTPError as e:
        if cdk and e.code in (401, 403):
            sep = "&" if "?" in url else "?"
            url2 = url + sep + urllib.parse.urlencode({"cdk": cdk})
            return urllib.request.urlopen(urllib.request.Request(url2, headers=headers), timeout=30)
        raise


def _plan(resp, offset: int) -> tuple[int, str, int]:
    """Decide where to write: (start offset, file mode, total size)."""
    status = getattr(resp, "status", None) or resp.getcode()
    total = int(resp.headers.get("Content-Length") or 0)
    if offset and status == 206:
        m = re.search(r"/(\d+)\s*$", resp.headers.get("Content-Range") or "")
        if m:
            total = int(m.group(1))
        return offset, "ab", total
    # A range request was ignored (or this is a fresh start): rewrite the file.
    return 0, "wb", total


def _pump(resp, dest: Path, offset: int, mode: str, info: dict) -> int:
    """Copy the response body to disk, honouring pause/cancel. Returns bytes written."""
    written = 0 if mode == "wb" else offset
    with open(dest, mode) as f:
        last_t, last_bytes = time.time(), written
        paused_since = None
        while True:
            if _CTRL["cancel"]:
                raise _Cancelled()
            if _CTRL["pause"].is_set():
                info["paused"] = True
                info["speed"] = 0
                paused_since = paused_since or time.time()
                if time.time() - paused_since > PAUSE_DROP_AFTER:
                    raise _PauseExpired()
                time.sleep(0.15)
                continue
            info["paused"] = False
            paused_since = None
            chunk = resp.read(CHUNK_SIZE)
            if not chunk:
                break
            f.write(chunk)
            written += len(chunk)
            info["got"] = written
            now = time.time()
            if now - last_t >= 0.4:
                info["speed"] = int((written - last_bytes) / (now - last_t))
                last_t, last_bytes = now, written
    return written


def _download(url: str, dest: Path, cdk: str = "") -> None:
    """Download to dest, resuming partial files and reconnecting on drops.

    The partial file is the resume point: every attempt asks for
    "Range: bytes=<size>-", and a server that ignores the header makes the
    attempt restart from zero. A pause longer than PAUSE_DROP_AFTER closes the
    socket and blocks until resume(), so a paused transfer never dies with the
    connection.
    """
    info = STATE
    info.update({"phase": "download", "paused": False, "suspended": False,
                 "speed": 0, "code": "", "error": ""})
    attempts = 0
    while True:
        if _CTRL["cancel"]:
            raise _Cancelled()
        _wait_while_paused(info)
        offset = dest.stat().st_size if dest.exists() else 0
        info["got"] = offset
        try:
            resp = _open_stream(url, cdk, offset)
        except (urllib.error.URLError, OSError):
            if _CTRL["cancel"]:
                raise _Cancelled()
            attempts += 1
            if attempts > RECONNECT_TRIES:
                raise
            time.sleep(RECONNECT_DELAY * attempts)
            continue
        _RESP["resp"] = resp
        try:
            start, mode, total = _plan(resp, offset)
            if total:
                info["total"] = total
            written = _pump(resp, dest, start, mode, info)
            if total and written < total:
                raise _Incomplete(f"{written}/{total} bytes")
            info["speed"] = 0
            info["got"] = written
            return
        except _PauseExpired:
            info["suspended"] = True
            info["speed"] = 0
            attempts = 0
        except _Cancelled:
            raise
        except (urllib.error.URLError, OSError, http.client.HTTPException, _Incomplete):
            if _CTRL["cancel"]:
                raise _Cancelled()
            attempts += 1
            if attempts > RECONNECT_TRIES:
                raise
            info["speed"] = 0
            time.sleep(RECONNECT_DELAY * attempts)
        finally:
            _RESP["resp"] = None
            try:
                resp.close()
            except Exception:
                pass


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
                      "target": str(target), "error": "", "code": "", "done": False, "baah": "",
                      "started": start, "speed": 0, "paused": False, "cancelled": False,
                      "via": via, "message": ""})
        _download(url, tmp_zip, cdk)
        STATE["phase"] = "extract"
        _extract(tmp_zip, target)
        info = inspect(target)
        if not info.get("ok"):
            raise AppError("ZIP_INCOMPLETE", "下载的压缩包里没有 BAAH.exe（可能是不完整包或增量包），请改用完整包或 BAAH_UPDATE.exe", 502)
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
                      "code": "" if cancelled else getattr(e, "code", "DOWNLOAD_FAILED"),
                      "speed": 0, "paused": False})


def start_github_download(target_dir: str) -> dict:
    if STATE["running"]:
        raise AppError("DOWNLOAD_BUSY", "已有下载在进行", 409)
    target = Path(target_dir).expanduser()
    if not str(target_dir).strip():
        raise AppError("MISSING_TARGET", "请先选择安装目录")
    info = latest_assets()
    if not info.get("full"):
        raise AppError("NO_RELEASE_ZIP", "最新 Release 里没有找到完整包 zip", 502)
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
        raise AppError("DOWNLOAD_BUSY", "已有下载在进行", 409)
    target = Path(target_dir).expanduser()
    if not str(target_dir).strip():
        raise AppError("MISSING_TARGET", "请先选择安装目录")
    if not (cdk or "").strip():
        raise AppError("CDK_REQUIRED", "Mirror酱下载需要 CDK")
    info = mirror_latest(cdk, current_version)
    if not info.get("ok"):
        raise AppError("MIRROR_FAILED", info.get("error") or "Mirror酱查询失败")
    if not info.get("url"):
        raise AppError("MIRROR_NO_URL", "没有拿到下载地址：可能已是最新版本，或 CDK 不对")
    if info.get("update_type") and info["update_type"] != "full":
        raise AppError("MIRROR_PARTIAL_ONLY", "Mirror酱只给了增量包，请用 BAAH_UPDATE.exe 更新")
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
        return {"ok": False, "error": "当前没有下载", "code": "NO_DOWNLOAD"}
    _CTRL["pause"].set()
    STATE["paused"] = True
    return {"ok": True, "paused": True}


def resume() -> dict:
    if not STATE["running"]:
        return {"ok": False, "error": "当前没有下载", "code": "NO_DOWNLOAD"}
    _CTRL["pause"].clear()
    STATE["paused"] = False
    return {"ok": True, "paused": False}


def cancel() -> dict:
    if not STATE["running"]:
        return {"ok": False, "error": "当前没有下载", "code": "NO_DOWNLOAD"}
    _CTRL["cancel"] = True
    _CTRL["pause"].clear()
    STATE["cancelled"] = True
    STATE["phase"] = "cancelling"
    resp = _RESP.get("resp")
    if resp is not None:
        try:
            resp.close()  # let the blocked read raise and exit immediately
        except Exception:
            pass
    return {"ok": True, "cancelled": True}


def status() -> dict:
    return dict(STATE)


def locate(path: str) -> Path:
    info = inspect(path)
    if not info.get("ok"):
        raise InvalidBaahError(f"BAAH 目录无效：{info.get('reason')}（{info.get('path')}）", path=str(info.get('path') or ""))
    return Path(info["path"])
