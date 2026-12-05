"""Unified test entry point: shared by local runs and CI.

    py -X utf8 tests/run_all.py

Each test file is a standalone script (assert + print); this runs them one by one and reports a summary.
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
    "test_download.py",
    "test_api.py",
    "test_errors.py",
    "test_security.py",
    "test_runner.py",
    "test_runner_progress.py",
    "test_runner_bytes.py",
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
