"""统一测试入口：本地与 CI 共用。

    py -X utf8 tests/run_all.py

每个测试文件都是独立脚本（assert + print），这里逐个跑并汇总。
"""
from __future__ import annotations

import contextlib
import io
import runpy
import sys
import traceback
from pathlib import Path

HERE = Path(__file__).resolve().parent
TESTS = [
    "test_config_store.py",
    "test_config_ops.py",
    "test_shop.py",
    "test_install.py",
    "test_api.py",
    "test_security.py",
    "test_runner.py",
    "test_runner_progress.py",
]


def main() -> int:
    failed: list[str] = []
    for name in TESTS:
        path = HERE / name
        if not path.is_file():
            failed.append(name)
            print(f"FAIL {name} (missing)")
            continue
        buf = io.StringIO()
        try:
            with contextlib.redirect_stdout(buf):
                runpy.run_path(str(path), run_name="__main__")
        except SystemExit as e:
            if e.code:
                failed.append(name)
                print(f"FAIL {name} (exit {e.code})")
                print(buf.getvalue()[-2000:])
            else:
                print(f"PASS {name}")
        except Exception:
            failed.append(name)
            print(f"FAIL {name}")
            traceback.print_exc()
            print(buf.getvalue()[-2000:])
        else:
            print(f"PASS {name}")
    print()
    print(f"{len(TESTS) - len(failed)}/{len(TESTS)} passed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
