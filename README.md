# ArisDock · 爱丽丝坞

> BAAH 的轻量配置与启动外壳。非官方项目，与 BAAH 开发组无隶属关系。

[ArisDock](https://github.com/mmccz/ArisDock) 把 BAAH 的"配置 + 启动 + 看日志"从一堆表单里拆出来：任务卡片式编辑、一键运行、实时日志、小工具、配置管理，全部在一个本地网页界面里完成。**不修改 BAAH 本体**，只读写 `BAAH_CONFIGS/*.json` 并调用 `BAAH.exe`。

![首页](docs/screenshots/home.png)

## 特性

- **任务卡片**：流程（TASK_ORDER_GROUP）按卡片展示，拖拽排序、勾选启停，配置内联在卡片里
- **字段对齐官方**：咖啡馆、课程表、悬赏、交流会、特殊任务、一键扫荡、商店 6×4 网格……文案与选项照 BAAH 官方 i18n
- **安全写回**：保存前自动备份 `.bak-时间戳`，深合并只改 UI 涉及的键，未知字段原样保留
- **真实运行**：`BAAH.exe <配置>.json` 无界面启动，stdout 实时进日志，停止杀进程树，自动处理 "Press Enter to exit"
- **逐任务进度**：解析 `执行任务X` 日志映射中文任务名，卡片状态实时变化
- **历史记录**：每次运行的日志落盘，界面里可回看
- **小工具**：截图 / 重启 ADB / 亮度 / OpenCV 图片识别测试 / 快速调用单任务
- **配置管理**：新建（默认日常 / 空白 / 复制）、复制、删除进回收站
- **独立更新**：ArisDock 走 GitHub Releases；BAAH 支持 Mirror酱（CDK）/ `BAAH_UPDATE.exe` / GitHub Releases
- **校验与隐私**：BAAH 目录必须含 `BAAH.exe`（半成品目录不会被当成 BAAH）；Mirror酱 CDK 用 Windows DPAPI 加密保存，界面不回显、不写日志
- **无 BAAH 也能启动**：先自动搜索已装的 BAAH；找不到时可用 Mirror酱（CDK）、GitHub 或官网下载，支持暂停/继续/取消与实时速度
- **中 / 英 / 日界面**：ArisDock 文案内置三语，BAAH 任务名与字段名复用 BAAH 自带的 `DATA/i18n` 词表
- **自定义强调色、原生目录选择**：配色除预设外可选任意颜色；路径输入旁有「浏览…」按钮
- **打包版无控制台窗口**：启动与 BAAH 子进程都不再弹黑框

## 截图

| 配置管理 | 小工具 |
| --- | --- |
| ![](docs/screenshots/home.png) | ![](docs/screenshots/tools.png) |

| 运行日志 + 进度 | 历史记录 |
| --- | --- |
| ![](docs/screenshots/running.png) | ![](docs/screenshots/history.png) |

| 首次安装 BAAH | 独立更新 |
| --- | --- |
| ![](docs/screenshots/setup.png) | ![](docs/screenshots/updates.png) |

## 快速开始

### 方式 A：下载发布包（推荐）

1. 到 Releases 下载 `ArisDock-windows.zip`，解压到**纯英文路径**（例如 `C:\ArisDock`）
2. 双击 `ArisDock.exe` —— 会直接打开一个独立窗口（WebView2），不经过浏览器标签页
3. 首次启动若没找到 BAAH：按引导选择 GitHub 自动下载，或手动指定已有 BAAH 目录
4. 进入配置 → 勾任务 → 开始任务

> 独立窗口依赖 .NET，**安装路径不能含中文**。放在中文路径下启动会弹提示并改用浏览器；
> 想用独立窗口请把文件夹移到 `C:\ArisDock` 这类纯英文路径。源码方式运行不受此限。

### 方式 B：源码运行

    py app.py            # 默认 8765，自动开浏览器
    py app.py --port 8765 --no-open
    py app.py --baah "E:/BAAH"

依赖：Python 3.10+；核心只用标准库。小工具里的图片识别需要：

    pip install -r requirements.txt

### BAAH 使用前提（很重要）

- 模拟器分辨率 **1280×720、240 DPI**，最好关闭网络桥接
- 游戏内：设置 → 游戏 → **技能动画** → 关
- 游戏内：设置 → 图像 → **战斗时上下黑边** → 关
- PC 端：BAAH 需管理员运行，关闭键盘按键 UI 提示，16:9 窗口化，长按 Esc 中断

## 数据放在哪

全部在程序目录（或 exe 同级）的 `data/`，便携、可整包迁移：

    data/settings.json       外壳设置（主题/强调色/语言/背景/BAHA 路径/更新仓库）
    data/background.bin      背景图
    data/logs/*.log          每次运行的日志
    data/screenshot.png      小工具截图
    data/config-trash/       删除的配置（不会直接销毁）

BAAH 自己的配置在 `BAAH_CONFIGS/`，外壳只碰这里的 `*.json`。

## 项目结构

    app.py                   入口：定位 BAAH、起本地服务、开浏览器
    server/
      http_app.py            本地 HTTP + JSON API（仅 127.0.0.1）
      native.py              Windows 原生目录选择对话框
      config_store.py        BAAH 配置读写：备份 / 深合并 / 原子替换
      runner.py              启动/停止 BAAH，日志解码与任务进度
      tools.py               ADB 截图 / 重启 / 亮度 / OpenCV 模板匹配
      baah_install.py        BAAH 下载 / Mirror酱 / 暂停续传 / 解压
      updates.py             ArisDock(GitHub) 与 BAAH(自带更新器 / Mirror酱) 更新通道
      settings_store.py      外壳设置
      paths.py               源码/打包通用路径
    web/                     前端（无框架、无构建；js/ 下按功能拆分）
    assets/icon.ico          应用图标（打包用）
    tests/                   配置/API/运行器/解压/商店网格等测试
    docs/                    截图与早期原型

## 测试

    py -X utf8 tests/test_config_store.py
    py -X utf8 tests/test_api.py
    py -X utf8 tests/test_runner.py
    py -X utf8 tests/test_runner_progress.py
    py -X utf8 tests/test_config_ops.py
    py -X utf8 tests/test_shop.py
    py -X utf8 tests/test_install.py
    py -X utf8 tests/check_roundtrip.py   # 用真实配置的副本验证保存只改预期键
    py -X utf8 tests/run_all.py           # 一次跑完（CI 用），依赖真实 BAAH 的用例会跳过

## 打包与发布

本地打包推荐直接跑 `build.bat`：构建产物会放到仓库**外面**的 `..\ArisDockBuild\`，
保持源码目录干净（`dist/`、`build/`、`*.spec` 不进仓库）。

手动等价命令：

    pip install pyinstaller pywebview
    python -m PyInstaller --noconfirm --clean --onedir --windowed --name ArisDock ^
      --icon assets\icon.ico ^
      --distpath ..\ArisDockBuild\dist --workpath ..\ArisDockBuild\build ^
      --add-data "web;web" ^
      --collect-all webview --collect-all clr_loader --collect-all pythonnet ^
      --exclude-module cv2 --exclude-module numpy --exclude-module tkinter --exclude-module PIL app.py

发布包默认是精简版：不含 OpenCV / numpy / tkinter，体积约 30 MB 级别；
「图片识别测试」会提示不可用。需要该功能时用 `set FULL=1` 再跑 `build.bat`，
或直接源码运行并 `pip install -r requirements.txt`。

产物在 `..\ArisDockBuild\dist\ArisDock\`。CI 见 `.github/workflows/build.yml`：手动触发或 push tag `v*` 构建 Windows 包，tag 时自动发 Release：

    git tag v0.1.0 && git push origin v0.1.0

## 已知限制 / 路线图

- 加速器截图模式未实现（需要 BAAH 的游戏窗口）
- 精简版发布包不含 OpenCV，图片识别测试不可用（可用 `set FULL=1` 自建完整包）
- 界面语言切换覆盖 ArisDock 自身文案；BAAH 字段的翻译取决于 BAAH `DATA/i18n` 是否收录该词条
- 支持 Windows；macOS/Linux 理论可跑源码，未测试

## 致谢与许可

- 内核：[BAAH / 碧蓝档案爱丽丝助手](https://github.com/BlueArchiveArisHelper/BAAH)（MIT）
- 交互参考：MaaEnd / MAA、ALAS
- 本项目：MIT，见 [LICENSE](LICENSE)
