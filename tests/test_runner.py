"""Runner tests: a python subprocess simulates BAAH output and the Press Enter prompt."""
from __future__ import annotations

import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from server.runner import Runner


def _wait(runner, timeout=8.0):
    t0 = time.time()
    while runner.running() and time.time() - t0 < timeout:
        time.sleep(0.1)


def test_runner_prompt_and_logs() -> None:
    tmp = Path(tempfile.mkdtemp())
    r = Runner(tmp, tmp / "logs")
    code = "print('hello baah'); print('Press Enter to exit'); input()"
    r.start("t", cmd=[sys.executable, "-u", "-c", code], cwd=str(tmp))
    _wait(r)
    st = r.status()
    assert st["running"] is False
    assert st["exit"] == 0, st
    logs = r.logs(0)
    text = "\n".join(x["msg"] for x in logs["items"])
    assert "hello baah" in text, text
    assert "进程结束" in text
    assert Path(st["log"]).is_file()


def test_runner_stop() -> None:
    tmp = Path(tempfile.mkdtemp())
    r = Runner(tmp, tmp / "logs")
    r.start("t2", cmd=[sys.executable, "-u", "-c", "import time; print('running'); time.sleep(30)"], cwd=str(tmp))
    time.sleep(0.8)
    assert r.running()
    r.stop()
    _wait(r, 10)
    assert not r.running()


if __name__ == "__main__":
    test_runner_prompt_and_logs()
    test_runner_stop()
    print("runner tests passed")
