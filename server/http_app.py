"""Local HTTP: static site + JSON API. Listens on 127.0.0.1 only."""
from __future__ import annotations

import json
import mimetypes
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

from . import baah_install, config_store, native, settings_store, tools as tool_mod, updates
from .errors import AppError
from .paths import DATA_DIR, LOGS_DIR, SHOT_PATH, WEB_DIR
from .runner import Runner
from .version import VERSION


def error_payload(e: Exception) -> tuple[dict, int]:
    """Map an exception to a coded JSON body plus an HTTP status."""
    if isinstance(e, AppError):
        return e.payload(), e.status
    if isinstance(e, FileNotFoundError):
        return {"error": str(e), "code": "NOT_FOUND"}, 404
    if isinstance(e, ValueError):
        return {"error": str(e), "code": "BAD_REQUEST"}, 400
    return {"error": str(e), "code": "INTERNAL"}, 500


class Handler(BaseHTTPRequestHandler):
    server_version = "ArisDock/0.1"
    baah_dir: Path
    runner: Runner

    def log_message(self, fmt, *args):  # keep quiet
        pass

    def _json(self, obj, code: int = 200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _fail(self, code: str, message: str, status: int = 400, **params):
        """Error body: stable code + zh text (+ params for the frontend)."""
        payload = {"error": message, "code": code}
        if params:
            payload["params"] = params
        return self._json(payload, status)

    def _file(self, path: Path):
        data = path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", mimetypes.guess_type(str(path))[0] or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        u = urlparse(self.path)
        try:
            if u.path == "/api/update/arisdock":
                return self._json(updates.arisdock_check())
            if u.path == "/api/update/baah":
                return self._json(updates.baah_check(self.baah_dir))
            if u.path == "/api/baah/latest":
                return self._json(baah_install.latest_assets())
            if u.path == "/api/baah/detect":
                saved = (settings_store.load().get("baah_path") or "").strip()
                configured = config_store.inspect_install(saved) if saved else {
                    "path": "", "ok": False, "reason": "未指定 BAAH 目录"
                }
                return self._json({
                    "candidates": config_store.search_baah_dirs(),
                    "configured": configured,
                    "suggested": str(Path.home() / "BAAH"),
                })
            if u.path == "/api/baah/i18n":
                q = parse_qs(u.query)
                lang = (q.get("lang") or ["en_US"])[0]
                base: dict = {}
                target: dict = {}
                if self.baah_dir:
                    i18n_dir = Path(self.baah_dir) / "DATA" / "i18n"

                    def _load(name: str) -> dict:
                        try:
                            return json.loads((i18n_dir / f"{name}.json").read_text(encoding="utf-8"))
                        except Exception:
                            return {}

                    base = _load("zh_CN")
                    target = _load(lang)
                return self._json({"lang": lang, "base": base, "target": target})
            if u.path == "/api/baah/channels":
                return self._json({"channels": baah_install.channels()})
            if u.path == "/api/baah/download/status":
                return self._json(baah_install.status())
            if u.path == "/api/screenshot":
                if not SHOT_PATH.is_file():
                    return self._fail("NO_SCREENSHOT", "还没有截图", 404)
                data = SHOT_PATH.read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", "image/png")
                self.send_header("Content-Length", str(len(data)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(data)
                return
            if u.path == "/api/history":
                logs = sorted(LOGS_DIR.glob("*.log"), key=lambda p: p.stat().st_mtime, reverse=True)[:50]
                items = [{"name": p.name, "size": p.stat().st_size,
                          "mtime": p.stat().st_mtime,
                          "time": __import__("time").strftime("%m-%d %H:%M", __import__("time").localtime(p.stat().st_mtime))}
                         for p in logs]
                return self._json({"items": items})
            if u.path == "/api/history/file":
                q = parse_qs(u.query)
                fname = (q.get("file") or [""])[0]
                p = (LOGS_DIR / fname).resolve()
                if p.parent != LOGS_DIR.resolve() or not p.is_file():
                    return self._fail("HISTORY_NOT_FOUND", "文件不存在", 404)
                data = p.read_text(encoding="utf-8", errors="replace")
                return self._json({"name": fname, "text": data[-200000:]})
            if u.path == "/api/run/status":
                return self._json(self.runner.status())
            if u.path == "/api/run/logs":
                q = parse_qs(u.query)
                since = int((q.get("since") or ["0"])[0] or 0)
                return self._json(self.runner.logs(since))
            if u.path == "/api/settings":
                return self._json(settings_store.load())
            if u.path == "/api/background":
                p = settings_store.background_file()
                if not p:
                    return self._fail("NO_BACKGROUND", "还没有设置背景图", 404)
                mime = settings_store.load().get("background_mime") or "image/png"
                data = p.read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", mime)
                self.send_header("Content-Length", str(len(data)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(data)
                return
            if u.path == "/api/configs":
                if not self.baah_dir:
                    return self._json({"found": False, "baah": None, "version": None, "configs": [], "app_version": VERSION})
                items = []
                for n in config_store.list_configs(self.baah_dir):
                    try:
                        items.append(config_store.summarize(self.baah_dir, n))
                    except Exception as e:
                        items.append({"name": n, "error": str(e), "code": getattr(e, "code", "INTERNAL")})
                return self._json({
                    "found": True,
                    "baah": str(self.baah_dir),
                    "version": config_store.read_version(self.baah_dir),
                    "configs": items,
                    "app_version": VERSION,
                })
            if u.path.startswith("/api/config/"):
                if not self.baah_dir:
                    return self._fail("NO_BAAH", "尚未配置 BAAH 目录", 400)
                name = unquote(u.path[len("/api/config/"):])
                return self._json({"name": name, "data": config_store.read_config(self.baah_dir, name)})
            if u.path.startswith("/api/"):
                return self._fail("NOT_FOUND", "接口不存在", 404)
            rel = unquote(u.path).lstrip("/") or "index.html"
            p = (WEB_DIR / rel).resolve()
            if p != WEB_DIR and WEB_DIR not in p.parents:
                return self._fail("FORBIDDEN", "禁止访问该路径", 403)
            if p.is_dir():
                p = p / "index.html"
            if not p.is_file():
                p = WEB_DIR / "index.html"
            return self._file(p)
        except Exception as e:
            payload, status = error_payload(e)
            return self._json(payload, status)

    def do_POST(self):
        u = urlparse(self.path)
        try:
            n = int(self.headers.get("Content-Length") or 0)
            req = json.loads(self.rfile.read(n) or b"{}")
            if u.path == "/api/config/create":
                server = (req.get("server") or "CN").strip()
                template = (req.get("template") or "default").strip()
                item = config_store.create_config(self.baah_dir, req.get("name") or "", server, template, req.get("source"))
                return self._json({"ok": True, "config": item})
            if u.path == "/api/config/copy":
                item = config_store.copy_config(self.baah_dir, req.get("from") or "", req.get("to") or "")
                return self._json({"ok": True, "config": item})
            if u.path == "/api/config/delete":
                dest = config_store.delete_config(self.baah_dir, req.get("name") or "", DATA_DIR / "config-trash")
                return self._json({"ok": True, "trash": dest})
            if u.path == "/api/tool/screenshot":
                if not self.baah_dir:
                    return self._fail("NO_BAAH", "尚未配置 BAAH 目录", 400)
                cfg = config_store.read_config(self.baah_dir, req.get("name") or "全套日常")
                info = tool_mod.screenshot(self.baah_dir, cfg, SHOT_PATH)
                return self._json({"ok": True, **info, "url": "/api/screenshot?v=" + str(int(info["bytes"]))})
            if u.path == "/api/tool/adb":
                cfg = config_store.read_config(self.baah_dir, req.get("name") or "全套日常")
                return self._json({"ok": True, **tool_mod.adb_restart(self.baah_dir, cfg)})
            if u.path == "/api/tool/brightness":
                cfg = config_store.read_config(self.baah_dir, req.get("name") or "全套日常")
                if req.get("set") is not None:
                    return self._json({"ok": True, **tool_mod.brightness_set(self.baah_dir, cfg, int(req["set"]))})
                return self._json({"ok": True, **tool_mod.brightness_get(self.baah_dir, cfg)})
            if u.path == "/api/baah/locate":
                p = baah_install.locate(req.get("path") or "")
                settings_store.save({"baah_path": str(p)})
                cls = type(self)
                cls.baah_dir = p
                cls.runner = Runner(p, LOGS_DIR)
                return self._json({"ok": True, "baah": str(p), "version": config_store.read_version(p)})
            if u.path == "/api/baah/download":
                return self._json({"ok": True, **baah_install.start_github_download(req.get("target") or "")})
            if u.path == "/api/baah/download/mirror":
                cdk = (req.get("cdk") or "").strip() or settings_store.get_cdk()
                return self._json({"ok": True, **baah_install.start_mirror_download(
                    req.get("target") or "", cdk, req.get("current") or "")})
            if u.path == "/api/baah/mirror":
                cdk = (req.get("cdk") or "").strip() or settings_store.get_cdk()
                cur = (req.get("current") or "").strip()
                return self._json(baah_install.mirror_latest(cdk, cur))
            if u.path == "/api/baah/cdk/clear":
                settings_store.clear_cdk()
                return self._json({"ok": True, "settings": settings_store.load()})
            if u.path == "/api/baah/download/pause":
                return self._json(baah_install.pause())
            if u.path == "/api/baah/download/resume":
                return self._json(baah_install.resume())
            if u.path == "/api/baah/download/cancel":
                return self._json(baah_install.cancel())
            if u.path == "/api/dialog/dir":
                return self._json({"ok": True, "path": native.pick_directory(req.get("initial") or "")})
            if u.path == "/api/baah/open":
                if not self.baah_dir:
                    return self._fail("NO_BAAH", "尚未配置 BAAH 目录", 400)
                what = (req.get("target") or "").strip()
                if what == "dir":
                    os.startfile(str(self.baah_dir))  # type: ignore[attr-defined]
                    return self._json({"ok": True})
                if what == "updater":
                    exe = Path(self.baah_dir) / "BAAH_UPDATE.exe"
                    if not exe.is_file():
                        return self._fail("NO_UPDATER", "没有找到 BAAH_UPDATE.exe", 404)
                    import subprocess
                    subprocess.Popen([str(exe)], cwd=str(self.baah_dir))
                    return self._json({"ok": True})
                return self._fail("UNKNOWN_TARGET", "未知目标", 400)
            if u.path == "/api/run":
                if not self.baah_dir:
                    return self._fail("NO_BAAH", "尚未配置 BAAH 目录", 409)
                name = (req.get("name") or "").strip()
                if not name:
                    return self._fail("MISSING_CONFIG_NAME", "缺少配置名", 400)
                tasks = []
                try:
                    raw = config_store.read_config(self.baah_dir, name)
                    g = (raw.get("TASK_ORDER_GROUP") or {})
                    pipes = g.get("ALL_PIPELINES") or []
                    idx = int(g.get("ACTIVATE_IND") or 0)
                    if 0 <= idx < len(pipes):
                        tasks = list(pipes[idx].get("TASK_PIPELINE") or [])
                except Exception:
                    tasks = []
                return self._json({"ok": True, **self.runner.start(name, tasks=tasks)})
            if u.path == "/api/run/single":
                if not self.baah_dir:
                    return self._fail("NO_BAAH", "尚未配置 BAAH 目录", 409)
                base = (req.get("name") or "").strip()
                task = (req.get("task") or "").strip()
                if not base or not task:
                    return self._fail("MISSING_CONFIG_OR_TASK", "缺少配置或任务名", 400)
                data = config_store.read_config(self.baah_dir, base)
                import copy as _copy, time as _time
                data = _copy.deepcopy(data)
                data["TASK_ORDER_GROUP"] = {"ALL_PIPELINES": [{"TASK_PIPELINE": [task], "TASK_ONOFF": [True]}], "ACTIVATE_IND": 0}
                for k in ("CLOSE_EMULATOR_FINISH", "CLOSE_GAME_FINISH", "CLOSE_BAAH_FINISH",
                          "CLOSE_EMULATOR_ERROR", "CLOSE_GAME_ERROR", "CLOSE_BAAH_ERROR", "DO_POST_ALL_TASK"):
                    data[k] = False
                stem = "_arisdock_single_" + _time.strftime("%H%M%S")
                tmp_path = config_store.configs_dir(self.baah_dir) / f"{stem}.json"
                tmp_path.write_text(json.dumps(data, ensure_ascii=False, indent=4), encoding="utf-8")
                try:
                    info = self.runner.start(stem, cleanup=tmp_path, tasks=[task])
                except Exception:
                    tmp_path.unlink(missing_ok=True)
                    raise
                return self._json({"ok": True, "single": task, **info})
            if u.path == "/api/run/stop":
                return self._json(self.runner.stop())
            if u.path == "/api/settings":
                return self._json({"ok": True, "settings": settings_store.save(req.get("patch") or {})})
            if u.path == "/api/background":
                return self._json({"ok": True, **settings_store.set_background(req.get("dataUrl") or "")})
            if u.path == "/api/background/clear":
                return self._json({"ok": True, "settings": settings_store.clear_background()})
            if u.path == "/api/config/save":
                if not self.baah_dir:
                    return self._fail("NO_BAAH", "尚未配置 BAAH 目录", 400)
                name = (req.get("name") or "").strip()
                patch = req.get("patch") or {}
                if not name:
                    return self._fail("MISSING_NAME", "缺少 name", 400)
                if not isinstance(patch, dict):
                    return self._fail("BAD_PATCH", "patch 必须是对象", 400)
                res = config_store.save_patch(self.baah_dir, name, patch)
                return self._json({"ok": True, **res})
            return self._fail("NOT_FOUND", "接口不存在", 404)
        except Exception as e:
            payload, status = error_payload(e)
            return self._json(payload, status)





def make_server(baah_dir, port: int = 8765) -> ThreadingHTTPServer:
    baah = Path(baah_dir) if baah_dir else None
    runner = Runner(baah or Path("."), LOGS_DIR)
    handler = type("BoundHandler", (Handler,), {"baah_dir": baah, "runner": runner})
    return ThreadingHTTPServer(("127.0.0.1", port), handler)


def serve(baah_dir, port: int = 8765):
    httpd = make_server(baah_dir, port)
    print(f"ArisDock server: http://127.0.0.1:{port}   BAAH: {baah_dir}")
    httpd.serve_forever()
