"""Runner byte-stream tests.

The runner must not depend on newline-terminated reads: BAAH may print a
prompt without a trailing newline, and its stdout may be UTF-16. Both cases
used to hang or garble the log because the reader used readline().

Each test drives a plain python child process, so no BAAH install is needed.
"""
from __future__ import annotations

import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from server.runner import Runner  # noqa: E402


def _run(code: str, timeout: float = 10.0) -> tuple[Runner, str]:
    tmp = Path(tempfile.mkdtemp())
    r = Runner(tmp, tmp / "logs")
    r.start("t", cmd=[sys.executable, "-u", "-c", code], cwd=str(tmp))
    try:
        t0 = time.time()
        while r.running() and time.time() - t0 < timeout:
            time.sleep(0.05)
        assert not r.running(), f"runner still running after {timeout}s (deadlock?)"
    finally:
        if r.running():
            r.stop()
    text = "\n".join(x["msg"] for x in r.logs(0)["items"])
    return r, text


def test_prompt_without_newline() -> None:
    """A prompt printed without newline must still be answered."""
    code = (
        "import sys\n"
        "sys.stdout.write('Press Enter to exit')\n"
        "sys.stdout.flush()\n"
        "sys.stdin.read(1)\n"
        "print('after press')\n"
    )
    r, text = _run(code, 8.0)
    assert r.status()["exit"] == 0, text
    assert "after press" in text, text
    assert "Press Enter to exit" in text, text


def test_utf16_stream_with_newlines() -> None:
    """UTF-16 output must decode as a stream, not line by line."""
    code = (
        "import sys\n"
        "out = sys.stdout.buffer\n"
        "out.write(b'\\xff\\xfe')\n"
        "out.write('你好\\n世界\\n'.encode('utf-16-le'))\n"
        "out.flush()\n"
    )
    r, text = _run(code, 8.0)
    assert r.status()["exit"] == 0, text
    assert "你好" in text, repr(text)
    assert "世界" in text, repr(text)


def test_partial_line_flushed_at_exit() -> None:
    r, text = _run("import sys; sys.stdout.write('progress 50%'); sys.stdout.flush()", 8.0)
    assert "progress 50%" in text, repr(text)


def test_many_lines_in_one_write() -> None:
    code = (
        "import sys\n"
        "sys.stdout.write(''.join('line %d\\n' % i for i in range(50)))\n"
        "sys.stdout.flush()\n"
    )
    r, text = _run(code, 8.0)
    assert all(f"line {i}" in text for i in range(50)), text[-500:]


def test_progress_detected_in_stream() -> None:
    """The 执行任务X marker still maps to a task name while reading by chunks."""
    tmp = Path(tempfile.mkdtemp())
    r = Runner(tmp, tmp / "logs", tasks=["咖啡馆"])
    code = (
        "import sys, time\n"
        "sys.stdout.write('执行任务InCafe\\n')\n"
        "sys.stdout.flush()\n"
        "time.sleep(0.6)\n"
    )
    r.start("t", cmd=[sys.executable, "-u", "-c", code], cwd=str(tmp))
    try:
        t0 = time.time()
        while time.time() - t0 < 6 and r.task_state.get("咖啡馆") != "running":
            time.sleep(0.05)
        assert r.task_state.get("咖啡馆") == "running", r.status()
    finally:
        t0 = time.time()
        while r.running() and time.time() - t0 < 10:
            time.sleep(0.05)
        if r.running():
            r.stop()


if __name__ == "__main__":
    test_prompt_without_newline()
    test_utf16_stream_with_newlines()
    test_partial_line_flushed_at_exit()
    test_many_lines_in_one_write()
    test_progress_detected_in_stream()
    print("runner byte-stream tests passed")
