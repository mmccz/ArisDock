"""安装器测试：zip 解压、探测目录。"""
from __future__ import annotations

import sys
import tempfile
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from server import baah_install


def test_extract_flat() -> None:
    tmp = Path(tempfile.mkdtemp())
    z = tmp / "a.zip"
    with zipfile.ZipFile(z, "w") as f:
        f.writestr("BAAH.exe", "x")
        f.writestr("_internal/a.dll", "y")
        f.writestr("BAAH_CONFIGS/example.json", "{}")
    target = tmp / "out"
    baah_install._extract(z, target)
    assert (target / "BAAH.exe").is_file()
    assert (target / "BAAH_CONFIGS" / "example.json").is_file()
    assert baah_install.detect(target) is True


def test_extract_single_folder() -> None:
    tmp = Path(tempfile.mkdtemp())
    z = tmp / "b.zip"
    with zipfile.ZipFile(z, "w") as f:
        f.writestr("BAAH2.5.16/BAAH.exe", "x")
        f.writestr("BAAH2.5.16/BAAH_CONFIGS/example.json", "{}")
    target = tmp / "out2"
    baah_install._extract(z, target)
    assert (target / "BAAH.exe").is_file()
    assert baah_install.detect(target) is True


if __name__ == "__main__":
    test_extract_flat()
    test_extract_single_folder()
    print("install tests passed")
