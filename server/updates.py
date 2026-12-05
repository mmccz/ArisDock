"""Two independent update channels:
- ArisDock: GitHub Releases (this project's repository)
- BAAH: delegated to BAAH's own updater (BAAH_UPDATE.exe / MirrorChyan); ArisDock only checks and links out
"""
from __future__ import annotations

import json
import re
import urllib.request
from pathlib import Path

from . import config_store, settings_store
from .version import VERSION

BAAH_REPO = "BlueArchiveArisHelper/BAAH"
DEFAULT_UPDATE_REPO = "mmccz/ArisDock"
GITHUB_LATEST = "https://api.github.com/repos/{repo}/releases/latest"


def _ver_tuple(s: str) -> tuple:
    nums = re.findall(r"\d+", str(s or ""))
    return tuple(int(n) for n in nums[:3]) or (0,)


def _get_json(url: str, timeout: float = 12.0):
    req = urllib.request.Request(url, headers={
        "User-Agent": "ArisDock",
        "Accept": "application/vnd.github+json",
    })
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def arisdock_check() -> dict:
    repo = (settings_store.load().get("update_repo") or "").strip() or DEFAULT_UPDATE_REPO
    base = {"current": VERSION, "repo": repo}
    if "/" not in repo:
        return {**base, "configured": False}
    try:
        d = _get_json(GITHUB_LATEST.format(repo=repo))
        tag = str(d.get("tag_name") or "").lstrip("v")
        return {
            **base,
            "configured": True,
            "latest": tag,
            "url": d.get("html_url"),
            "notes": (d.get("body") or "")[:3000],
            "has_update": bool(tag) and _ver_tuple(tag) > _ver_tuple(VERSION),
        }
    except Exception as e:
        return {**base, "configured": True, "error": str(e), "code": "UPDATE_CHECK_FAILED"}


def baah_check(baah_dir) -> dict:
    if not baah_dir:
        return {"found": False}
    d = Path(baah_dir)
    return {
        "found": True,
        "version": config_store.read_version(d),
        "updater": (d / "BAAH_UPDATE.exe").is_file(),
        "updater_path": str(d / "BAAH_UPDATE.exe"),
        "releases": f"https://github.com/{BAAH_REPO}/releases",
        "mirrorchy": "Mirror酱（CDK）由 BAAH 自带的 BAAH_UPDATE.exe 负责",
    }
