"""Small native Windows capability: the folder picker dialog."""
from __future__ import annotations

import os
import subprocess
from pathlib import Path

PS = r"""
Add-Type -AssemblyName System.Windows.Forms | Out-Null
[System.Windows.Forms.Application]::EnableVisualStyles()
$d = New-Object System.Windows.Forms.FolderBrowserDialog
$d.Description = '选择文件夹'
$d.ShowNewFolderButton = $true
if ($env:ARISDOCK_INITIAL) { $d.SelectedPath = $env:ARISDOCK_INITIAL }
$r = $d.ShowDialog()
if ($r -eq [System.Windows.Forms.DialogResult]::OK) { [Console]::Out.Write($d.SelectedPath) }
"""


def pick_directory(initial: str = "") -> str:
    """Open the system folder picker and return the chosen directory (empty string when cancelled)."""
    initial = (initial or "").strip()
    if os.name == "nt":
        env = os.environ.copy()
        env["ARISDOCK_INITIAL"] = initial
        try:
            r = subprocess.run(
                ["powershell", "-NoProfile", "-STA", "-WindowStyle", "Hidden", "-Command", PS],
                capture_output=True, text=True, timeout=300, env=env,
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            )
            out = (r.stdout or "").strip().strip('"')
            if out and Path(out).is_dir():
                return out
            if r.returncode != 0:
                raise RuntimeError((r.stderr or "").strip()[:200] or "对话框打开失败")
            return ""
        except Exception:
            pass
    raise RuntimeError("无法打开目录选择框：PowerShell 不可用")
