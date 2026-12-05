"""Task progress parsing: simulates BAAH's 执行任务X log lines."""
from __future__ import annotations

import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from server.runner import Runner


def test_progress() -> None:
    tmp = Path(tempfile.mkdtemp())
    r = Runner(tmp, tmp / "logs")
    code = (
        "import time\n"
        "print('运行任务')\n"
        "time.sleep(.2)\n"
        "print('执行任务EnterGame')\n"
        "time.sleep(.3)\n"
        "print('执行任务InCafe')\n"
        "time.sleep(.3)\n"
        "print('done')\n"
    )
    r.start("t", cmd=[sys.executable, "-u", "-c", code], cwd=str(tmp), tasks=["登录游戏", "咖啡馆", "邮件"])
    t0 = time.time()
    while r.running() and time.time() - t0 < 8:
        time.sleep(0.1)
    time.sleep(0.2)
    st = r.status()
    states = {x["name"]: x["state"] for x in st["tasks"]}
    assert states["登录游戏"] == "done", states
    assert states["咖啡馆"] == "done", states
    assert states["邮件"] == "done", states


if __name__ == "__main__":
    test_progress()
    print("progress test passed")
