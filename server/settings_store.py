"""ArisDock's own settings (never written into BAAH configs).

Location: ArisDock/data/settings.json (portable); the background image is ArisDock/data/background.bin.
Only shell-related state: theme, accent color, language, background, last opened config.

The MirrorChyan CDK is encrypted with Windows DPAPI and stored in mirror_cdk_enc; neither the API nor the frontend ever gets plaintext.
"""
from __future__ import annotations

import base64
import ctypes
import json
import os
from ctypes import wintypes
from pathlib import Path

from .paths import DATA_DIR as BASE

SETTINGS_FILE = BASE / "settings.json"
BG_FILE = BASE / "background.bin"

DEFAULTS = {
    "theme": "light",
    "accent": "blue",
    "language": "zh",
    "background": "none",
    "background_mime": "",
    "background_opacity": 83,
    "last_config": "",
    "baah_path": "",
    "update_repo": "",
    "mirror_cdk_enc": "",
}


class _DATA_BLOB(ctypes.Structure):
    _fields_ = [("cbData", wintypes.DWORD), ("pbData", ctypes.POINTER(ctypes.c_char))]


def _dpapi(data: bytes, protect: bool) -> bytes:
    if os.name != "nt":
        raise OSError("DPAPI 仅在 Windows 可用")
    buf = ctypes.create_string_buffer(data, len(data))
    blob_in = _DATA_BLOB(len(data), ctypes.cast(buf, ctypes.POINTER(ctypes.c_char)))
    blob_out = _DATA_BLOB()
    flags = 0x1  # CRYPTPROTECT_UI_FORBIDDEN
    fn = ctypes.windll.crypt32.CryptProtectData if protect else ctypes.windll.crypt32.CryptUnprotectData
    ok = fn(ctypes.byref(blob_in), None, None, None, None, flags, ctypes.byref(blob_out))
    if not ok:
        raise OSError("DPAPI 调用失败")
    try:
        return ctypes.string_at(blob_out.pbData, blob_out.cbData)
    finally:
        ctypes.windll.kernel32.LocalFree(blob_out.pbData)


def _encrypt(text: str) -> str:
    return base64.b64encode(_dpapi(text.encode("utf-8"), True)).decode("ascii")


def _decrypt(blob: str) -> str:
    return _dpapi(base64.b64decode(blob), False).decode("utf-8", "replace")


def _read_raw() -> dict:
    data = dict(DEFAULTS)
    try:
        if SETTINGS_FILE.is_file():
            data.update(json.loads(SETTINGS_FILE.read_text(encoding="utf-8")))
    except Exception:
        pass
    # Older versions stored the CDK in plaintext under mirror_cdk; migrate it to the encrypted field here
    plain = data.pop("mirror_cdk", None)
    if plain:
        try:
            data["mirror_cdk_enc"] = _encrypt(str(plain))
        except Exception:
            data["mirror_cdk_enc"] = ""
        _write_raw(data)
    return data


def _write_raw(data: dict) -> None:
    BASE.mkdir(parents=True, exist_ok=True)
    tmp = SETTINGS_FILE.with_name("settings.json.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=4), encoding="utf-8")
    os.replace(tmp, SETTINGS_FILE)


def load() -> dict:
    """Return the safe settings for the frontend/API: no plaintext CDK and no encrypted blob either."""
    data = _read_raw()
    enc = data.pop("mirror_cdk_enc", "")
    data["mirror_cdk_set"] = bool(enc)
    return data


def save(patch: dict) -> dict:
    patch = dict(patch or {})
    cdk = patch.pop("mirror_cdk", None)
    patch.pop("mirror_cdk_set", None)
    data = _read_raw()
    data.update(patch)
    if cdk is not None:
        cdk = str(cdk).strip()
        if cdk:
            data["mirror_cdk_enc"] = _encrypt(cdk)
        else:
            data["mirror_cdk_enc"] = ""
    data.pop("mirror_cdk", None)
    _write_raw(data)
    return load()


def get_cdk() -> str:
    enc = _read_raw().get("mirror_cdk_enc") or ""
    if not enc:
        return ""
    try:
        return _decrypt(enc)
    except Exception:
        return ""


def set_cdk(cdk: str) -> dict:
    return save({"mirror_cdk": cdk or ""})


def clear_cdk() -> dict:
    return save({"mirror_cdk": ""})


def set_background(data_url: str) -> dict:
    head, _, b64 = data_url.partition(",")
    mime = "image/png"
    if head.startswith("data:"):
        mime = head[5:].split(";")[0] or mime
    raw = base64.b64decode(b64)
    BASE.mkdir(parents=True, exist_ok=True)
    BG_FILE.write_bytes(raw)
    save({"background": "background.bin", "background_mime": mime})
    return {"background": "background.bin", "mime": mime, "bytes": len(raw)}


def clear_background() -> dict:
    try:
        BG_FILE.unlink()
    except FileNotFoundError:
        pass
    return save({"background": "none", "background_mime": ""})


def background_file() -> Path | None:
    return BG_FILE if BG_FILE.is_file() else None
