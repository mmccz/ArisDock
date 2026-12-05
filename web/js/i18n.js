/* ArisDock frontend: UI text localization.
 *
 * tr('Chinese source text') first looks up the built-in table, then falls back to the DATA/i18n table shipped with BAAH
 * (reverse-looking up the key from the Chinese value, then taking the target language), so task and field names switch too.
 */
var UI_TEXT = {
  '首页': { en: 'Home', ja: 'ホーム' },
  '设置': { en: 'Settings', ja: '設定' },
  '小工具': { en: 'Tools', ja: 'ツール' },
  '准备 BAAH': { en: 'Set up BAAH', ja: 'BAAH の準備' },
  '配置': { en: 'Configs', ja: '設定ファイル' },
  '新建配置': { en: 'New config', ja: '新規作成' },
  '进入': { en: 'Open', ja: '開く' },
  '复制': { en: 'Copy', ja: 'コピー' },
  '删除': { en: 'Delete', ja: '削除' },
  '查看 JSON': { en: 'View JSON', ja: 'JSON を表示' },
  '关于': { en: 'About', ja: '情報' },
  '版本': { en: 'Version', ja: 'バージョン' },
  'BAAH 目录': { en: 'BAAH folder', ja: 'BAAH フォルダー' },
  '非官方外壳': { en: 'unofficial launcher', ja: '非公式ランチャー' },
  '全选': { en: 'Select all', ja: 'すべて選択' },
  '全不选': { en: 'Select none', ja: 'すべて解除' },
  '全部折叠': { en: 'Collapse all', ja: 'すべて閉じる' },
  '添加任务': { en: 'Add task', ja: 'タスクを追加' },
  '保存': { en: 'Save', ja: '保存' },
  '保存设置': { en: 'Save settings', ja: '設定を保存' },
  '开始任务': { en: 'Start', ja: '開始' },
  '停止': { en: 'Stop', ja: '停止' },
  '返回配置列表': { en: 'Back to configs', ja: '設定一覧に戻る' },
  '运行日志': { en: 'Logs', ja: 'ログ' },
  '历史记录': { en: 'History', ja: '履歴' },
  '清空': { en: 'Clear', ja: 'クリア' },
  '折叠': { en: 'Collapse', ja: '閉じる' },
  '展开': { en: 'Expand', ja: '開く' },
  '待执行': { en: 'Pending', ja: '待機' },
  '执行中…': { en: 'Running…', ja: '実行中…' },
  '完成': { en: 'Done', ja: '完了' },
  '已中断': { en: 'Stopped', ja: '中断' },
  '语言': { en: 'Language', ja: '言語' },
  '主题': { en: 'Theme', ja: 'テーマ' },
  '强调色': { en: 'Accent color', ja: 'アクセントカラー' },
  '背景图片': { en: 'Background', ja: '背景画像' },
  '选择背景图片': { en: 'Choose image', ja: '画像を選択' },
  '移除背景': { en: 'Remove', ja: '削除' },
  '背景不透明度': { en: 'Opacity', ja: '不透明度' },
  '外观': { en: 'Appearance', ja: '外観' },
  '连接与模拟器': { en: 'Connection', ja: '接続とエミュレーター' },
  '通知': { en: 'Notifications', ja: '通知' },
  '通用': { en: 'General', ja: '一般' },
  '服务器配置': { en: 'Server', ja: 'サーバー' },
  '区服': { en: 'Region', ja: 'サーバー' },
  '运行结束后': { en: 'After run', ja: '実行後' },
  '其他设置': { en: 'Other settings', ja: 'その他の設定' },
  '更新': { en: 'Updates', ja: '更新' },
  '检查更新': { en: 'Check for updates', ja: '更新を確認' },
  '当前版本': { en: 'Current version', ja: '現在のバージョン' },
  '已是最新': { en: 'Up to date', ja: '最新です' },
  '有新版本': { en: 'Update available', ja: '新しいバージョンあり' },
  '打开': { en: 'Open', ja: '開く' },
  '浏览…': { en: 'Browse…', ja: '参照…' },
  '连接这个目录': { en: 'Use this folder', ja: 'このフォルダーを使う' },
  '安装目录': { en: 'Install folder', ja: 'インストール先' },
  '下载': { en: 'Download', ja: 'ダウンロード' },
  '暂停': { en: 'Pause', ja: '一時停止' },
  '继续': { en: 'Resume', ja: '再開' },
  '取消': { en: 'Cancel', ja: 'キャンセル' },
  '删除本流程': { en: 'Delete pipeline', ja: 'このフローを削除' },
  '快速调用（只跑这一个任务）': { en: 'Quick run (single task)', ja: 'クイック実行（1 タスク）' },
  '调试': { en: 'Debug', ja: 'デバッグ' },
  '截图': { en: 'Screenshot', ja: 'スクリーンショット' },
  '重启ADB服务': { en: 'Restart ADB', ja: 'ADB を再起動' },
  '图片识别测试': { en: 'Template match test', ja: '画像認識テスト' },
  '查询亮度': { en: 'Get brightness', ja: '明るさを取得' },
  '设置亮度': { en: 'Set brightness', ja: '明るさを設定' },
  '其他': { en: 'Other', ja: 'その他' },
  '输出': { en: 'Output', ja: '出力' },
  '当前配置': { en: 'Current config', ja: '現在の設定' },
  '所有配置共用': { en: 'shared', ja: '共通' },
  '已找到 BAAH': { en: 'BAAH found', ja: 'BAAH を検出' },
  '使用它': { en: 'Use it', ja: 'これを使う' },
  '还没检测到 BAAH': { en: 'BAAH not found', ja: 'BAAH が見つかりません' },
  '下载速度': { en: 'Speed', ja: '速度' },
  '解压中…': { en: 'Extracting…', ja: '展開中…' },
  '下载中': { en: 'Downloading', ja: 'ダウンロード中' },
  '已暂停': { en: 'Paused', ja: '一時停止中' },
  '失败': { en: 'Failed', ja: '失敗' },
  '完成：': { en: 'Done: ', ja: '完了: ' },
  'BAAH 使用前提（很重要，先看这里）': { en: 'Before using BAAH (read first)', ja: 'BAAH を使う前に（必読）' },
  '模拟器分辨率请设置为 1280×720、240 DPI，最好关闭网络桥接功能': { en: 'Set the emulator to 1280×720, 240 DPI; disable network bridging if possible', ja: 'エミュレーターは 1280×720・240 DPI に設定し、ネットワークブリッジはオフ推奨' },
  '游戏内：设置 → 游戏 → 技能动画 → 关': { en: 'In game: Settings → Game → Skill animations → Off', ja: 'ゲーム内: 設定 → ゲーム → スキル演出 → オフ' },
  '游戏内：设置 → 图像 → 战斗时上下黑边 → 关': { en: 'In game: Settings → Graphics → Battle letterbox → Off', ja: 'ゲーム内: 設定 → 画像 → 戦闘時の上下黒帯 → オフ' },
  'PC 端：BAAH 需以管理员运行，关闭键盘按键 UI 提示，16:9 窗口化运行，长按 Esc 中断脚本': { en: 'PC: run BAAH as administrator, disable key UI hints, use 16:9 windowed mode; hold Esc to abort', ja: 'PC: BAAH は管理者として実行、キー UI ヒントを無効、16:9 ウィンドウで実行、Esc 長押しで中断' },
  '可以新建 / 复制 / 删除配置；「开始任务」会真正启动 BAAH，请先确认模拟器已启动。': { en: 'Create / copy / delete configs. “Start” launches BAAH for real — make sure the emulator is running.', ja: '設定の作成・複製・削除ができます。「開始」は実際に BAAH を起動します。エミュレーターを確認してください。' },
  '个': { en: 'configs', ja: '件' },
  '个任务列表': { en: 'pipelines', ja: 'フロー' },
  '流程': { en: 'Flow', ja: 'フロー' },
  '添加流程': { en: 'Add flow', ja: 'フローを追加' },
  '只有高亮的一条会被 BAAH 执行': { en: 'Only the highlighted flow is run by BAAH', ja: 'ハイライトされたフローのみ BAAH が実行します' },
  '模拟器': { en: 'Emulator', ja: 'エミュレーター' },
  '暂无历史记录': { en: 'No history yet', ja: '履歴はまだありません' },
  '加载历史记录…': { en: 'Loading history…', ja: '履歴を読み込み中…' },
  '列表': { en: 'List', ja: '一覧' },
  '添加关卡': { en: 'Add stage', ja: 'ステージを追加' },
  '删除这天': { en: 'Delete day', ja: 'この日を削除' },
  '启用': { en: 'On', ja: '有効' },
  '添加一天': { en: 'Add day', ja: '日を追加' },
  '行': { en: 'Row', ja: '行' },
  '列': { en: 'Col', ja: '列' },
  '自定义': { en: 'Custom', ja: 'カスタム' },
  '应用': { en: 'Apply', ja: '適用' },
  '跟随系统': { en: 'System', ja: 'システム' },
  '浅色': { en: 'Light', ja: 'ライト' },
  '深色': { en: 'Dark', ja: 'ダーク' },
  '与日常同级': { en: 'same level as daily', ja: 'デイリーと同等' },
  '走 BAAH 的本机能力：截图 / ADB / 亮度 / 图片识别测试；快速调用会建一个临时配置，只跑选中的任务。': { en: 'Uses BAAH local features: screenshot / ADB / brightness / template match. Quick run creates a temporary config with just that task.', ja: 'BAAH のローカル機能を使用: スクリーンショット / ADB / 明るさ / 画像認識。クイック実行は一時設定を作成し、そのタスクだけを実行します。' },
  '打开 BAAH 原界面': { en: 'Open BAAH UI', ja: 'BAAH 画面を開く' },
  '截图 / 识别结果会显示在这里。': { en: 'Screenshots and match results appear here.', ja: 'スクリーンショットや認識結果がここに表示されます。' },
  '请先选择安装目录': { en: 'Choose an install folder first', ja: '先にインストール先を選択してください' },
  'Mirror酱下载需要 CDK': { en: 'MirrorChyan download needs a CDK', ja: 'MirrorChyan のダウンロードには CDK が必要です' },
  '已取消': { en: 'Cancelled', ja: 'キャンセルしました' },
  'BAAH 已连接：': { en: 'BAAH connected: ', ja: 'BAAH に接続: ' },
  '连接失败：': { en: 'Connect failed: ', ja: '接続に失敗: ' },
  '先从首页进入一个配置': { en: 'Open a config first', ja: '先に設定を開いてください' },
  '等待开始': { en: 'Waiting', ja: '待機中' },
  '亮度': { en: 'Brightness', ja: '明るさ' },
  'BAAH 位置': { en: 'BAAH folder', ja: 'BAAH の場所' },
  'ArisDock 更新': { en: 'ArisDock updates', ja: 'ArisDock の更新' },
  'BAAH 更新': { en: 'BAAH updates', ja: 'BAAH の更新' },
  '更新渠道': { en: 'Channel', ja: '更新チャネル' },
  '其他方式': { en: 'Other ways', ja: 'その他の方法' },
  '用 Mirror酱 更新': { en: 'Update via MirrorChyan', ja: 'MirrorChyan で更新' },
  '获取 CDK': { en: 'Get CDK', ja: 'CDK を取得' },
  '请选择颜色': { en: 'Pick a color', ja: '色を選択してください' },
  '名称': { en: 'Name', ja: '名前' },
  '模板': { en: 'Template', ja: 'テンプレート' },
  '复制来源': { en: 'Copy from', ja: 'コピー元' },
  '创建': { en: 'Create', ja: '作成' },
  '新名称': { en: 'New name', ja: '新しい名前' },
  '默认日常（13 个任务）': { en: 'Default daily (13 tasks)', ja: '標準デイリー（13 タスク）' },
  '空白配置': { en: 'Blank config', ja: '空の設定' },
  '复制现有配置': { en: 'Copy existing config', ja: '既存の設定をコピー' },
  '启动': { en: 'Start', ja: '起動' },
  '启动 BAAH': { en: 'Start BAAH', ja: 'BAAH を起動' },
  '配置': { en: 'Configs', ja: '設定ファイル' },
  '会移动到 ArisDock/data/config-trash，不会直接销毁。': { en: 'Moved to ArisDock/data/config-trash instead of being deleted.', ja: 'ArisDock/data/config-trash に移動します（完全削除はしません）。' },
  '复制配置': { en: 'Copy config', ja: '設定をコピー' },
  '删除配置': { en: 'Delete config', ja: '設定を削除' },
  '当前设置的 BAAH 目录不可用': { en: 'The configured BAAH folder is not usable', ja: '設定中の BAAH フォルダーは使用できません' },
  '可以重新选择目录，或直接下载到该目录补齐（下载会校验 BAAH.exe）。': { en: 'Pick another folder, or download into it to complete the install (BAAH.exe is verified).', ja: '別のフォルダーを選ぶか、そのフォルダーへダウンロードして補完してください（BAAH.exe を検証します）。' },
  '正在自动搜索已安装的 BAAH…': { en: 'Searching for an existing BAAH…', ja: 'インストール済みの BAAH を検索中…' },
  '有 CDK 时优先走 Mirror酱，国内下载更稳，首次安装也能直接用。': { en: 'With a CDK, MirrorChyan is preferred; more reliable in China and works for first install.', ja: 'CDK があれば MirrorChyan を優先。中国国内で安定し、初回インストールにも使えます。' },
  '获取 CDK': { en: 'Get CDK', ja: 'CDK を取得' },
  '自动下载完整包并解压（约 170 MB），需要能访问 GitHub。': { en: 'Download the full package and extract (~170 MB); GitHub access required.', ja: '完全パッケージをダウンロードして展開（約 170 MB）。GitHub への接続が必要です。' },
  '官方下载页': { en: 'Official download page', ja: '公式ダウンロードページ' },
  '手动下载后解压，再回来指定目录。': { en: 'Download and extract manually, then point to the folder here.', ja: '手動でダウンロード・展開してから、ここでフォルダーを指定します。' },
  '打开下载页': { en: 'Open download page', ja: 'ダウンロードページを開く' },
  '手动指定已有目录': { en: 'Choose existing folder', ja: '既存フォルダーを指定' },
  '安装到': { en: 'Install to', ja: 'インストール先' },
  '选择或输入安装目录': { en: 'Choose or type an install folder', ja: 'インストール先を選択または入力' },
  '镜像与 GitHub 都会下载到这里；目录为空时新建。': { en: 'MirrorChyan and GitHub both download here; created if empty.', ja: 'MirrorChyan も GitHub もここにダウンロードします。空なら作成します。' },
  '进度': { en: 'Progress', ja: '進行状況' },
  '已经有 BAAH': { en: 'BAAH already installed', ja: 'BAAH が既にある場合' },
  'BAAH 目录（需含 BAAH.exe）': { en: 'BAAH folder (must contain BAAH.exe)', ja: 'BAAH フォルダー（BAAH.exe が必要）' },
  '选择 BAAH 所在目录': { en: 'Choose the BAAH folder', ja: 'BAAH のフォルダーを選択' },
  '保存 CDK 失败：': { en: 'Failed to save CDK: ', ja: 'CDK の保存に失敗: ' },
  '创建失败：': { en: 'Create failed: ', ja: '作成に失敗: ' },
  '复制失败：': { en: 'Copy failed: ', ja: 'コピーに失敗: ' },
  '删除失败：': { en: 'Delete failed: ', ja: '削除に失敗: ' },
  '截图失败：': { en: 'Screenshot failed: ', ja: 'スクリーンショットに失敗: ' },
  '背景保存失败：': { en: 'Failed to save background: ', ja: '背景の保存に失敗: ' },
  '失败：': { en: 'Failed: ', ja: '失敗: ' },
  '未知错误': { en: 'unknown error', ja: '不明なエラー' },
  '正在取消…': { en: 'Cancelling…', ja: 'キャンセル中…' },
  'BAAH 已更新': { en: 'BAAH updated', ja: 'BAAH を更新しました' },
  '更新失败：': { en: 'Update failed: ', ja: '更新に失敗: ' },
  '已保存 CDK（不显示）· 留空使用已保存的': { en: 'CDK saved (hidden) · leave empty to reuse it', ja: 'CDK 保存済み（非表示）· 空欄なら保存済みを使用' },
  '粘贴 Mirror酱 CDK': { en: 'Paste MirrorChyan CDK', ja: 'MirrorChyan CDK を貼り付け' },
  'CDK 已加密保存在本机，不会显示，也不会写进日志。': { en: 'CDK is encrypted locally; it is never displayed or logged.', ja: 'CDK は本機で暗号化保存され、表示もログ出力もされません。' },
  '界面文案会切换；任务名和字段名使用 BAAH 自带的翻译。': { en: 'UI text switches; task and field names use BAAH built-in translations.', ja: 'UI 文言を切り替えます。タスク名と項目名は BAAH 内蔵の翻訳を使用します。' },
  '背景图只保存在本机，不会写入 BAAH 配置。': { en: 'Background images stay local and are never written into BAAH configs.', ja: '背景画像は本機のみに保存され、BAAH の設定には書き込みません。' },
  'BAAH 所在目录（需含 BAAH.exe）': { en: 'BAAH folder (must contain BAAH.exe)', ja: 'BAAH のフォルダー（BAAH.exe が必要）' },
  '切换': { en: 'Switch', ja: '切替' },
  '打开 Releases': { en: 'Open Releases', ja: 'Releases を開く' },
  '未检查。': { en: 'Not checked yet.', ja: '未確認です。' },
  '更新日志': { en: 'Release notes', ja: '更新履歴' },
  '已保存（加密存储，不显示）': { en: 'Saved (encrypted, hidden)', ja: '保存済み（暗号化・非表示）' },
  '未设置': { en: 'Not set', ja: '未設定' },
  '更换': { en: 'Change', ja: '変更' },
  '新 CDK': { en: 'New CDK', ja: '新しい CDK' },
  '粘贴新的 CDK（保存后不再显示）': { en: 'Paste a new CDK (hidden after saving)', ja: '新しい CDK を貼り付け（保存後は非表示）' },
  '打开 BAAH 更新器': { en: 'Open BAAH updater', ja: 'BAAH アップデーターを開く' },
  '用 Mirror酱 更新前请先关闭 BAAH；覆盖不会删除 BAAH_CONFIGS 里的现有配置。CDK 只在本机加密保存，不会显示、不会进日志。': { en: 'Close BAAH before updating via MirrorChyan. Existing BAAH_CONFIGS are kept. The CDK is encrypted locally and never shown or logged.', ja: 'MirrorChyan で更新する前に BAAH を終了してください。BAAH_CONFIGS は保持されます。CDK は本機で暗号化され、表示もログ出力もされません。' },
  'BAAH 的轻量外壳：只读写配置文件并调用 BAAH 本体，不改 BAAH 一行代码。': { en: 'A lightweight shell for BAAH: reads/writes configs and launches BAAH, without modifying it.', ja: 'BAAH の軽量シェル。設定の読み書きと BAAH の起動のみを行い、BAAH 自体は変更しません。' },
  'ArisDock 仓库': { en: 'ArisDock repo', ja: 'ArisDock リポジトリ' },
  'BAAH 仓库': { en: 'BAAH repo', ja: 'BAAH リポジトリ' },
  'BAAH 官网': { en: 'BAAH website', ja: 'BAAH 公式サイト' },
  '模拟器 / 游戏程序配置': { en: 'Emulator / game', ja: 'エミュレーター / ゲーム' },
  '连接（ADB）': { en: 'Connection (ADB)', ja: '接続（ADB）' },
  '检查中…': { en: 'Checking…', ja: '確認中…' },
  '检查失败：': { en: 'Check failed: ', ja: '確認に失敗: ' },
  '发现新版本': { en: 'New version available', ja: '新しいバージョンがあります' },
  '已是最新': { en: 'Up to date', ja: '最新です' },
  '对应 BAAH 官方的快速调用：临时配置只含这一个任务，结束后自动删除。': { en: 'Same as BAAH quick run: a temporary config with just this task, deleted afterwards.', ja: 'BAAH 公式のクイック実行と同じ。このタスクだけの一時設定を作り、終了後に削除します。' },
  '当前发布版未内置 OpenCV，图片识别不可用；源码运行或完整版可以。': { en: 'This build does not include OpenCV, so template matching is unavailable. Use the full build or run from source.', ja: 'このビルドには OpenCV が含まれないため、画像認識は使用できません。完全版かソース実行をご利用ください。' },
  '退出加速器截图模式': { en: 'Exit accelerator screenshot mode', ja: 'アクセラレータ撮影モードを終了' },
  '进入加速器截图模式': { en: 'Enter accelerator screenshot mode', ja: 'アクセラレータ撮影モードに入る' },
  'ArisDock 是 BAAH 的配置与启动外壳：读 BAAH_CONFIGS/*.json，写回前自动备份，未知字段原样保留。': { en: 'ArisDock is a config and launcher shell for BAAH: reads BAAH_CONFIGS/*.json, backs up before writing, keeps unknown fields.', ja: 'ArisDock は BAAH の設定・起動シェルです。BAAH_CONFIGS/*.json を読み、書き込み前にバックアップし、未知の項目を保持します。' },
  'ADB 由 BAAH 连接': { en: 'ADB is managed by BAAH', ja: 'ADB は BAAH が接続' },
  '运行时检查': { en: 'checked at runtime', ja: '実行時に確認' },
  '暂无历史记录': { en: 'No history yet', ja: '履歴はまだありません' },
  '读取失败': { en: 'Read failed', ja: '読み込み失敗' },
  '已读取': { en: 'Loaded', ja: '読み込み完了' },
  '保存失败：': { en: 'Save failed: ', ja: '保存に失敗: ' },
  '已保存 · 备份': { en: 'Saved · backup', ja: '保存しました · バックアップ' },
  '没有打开的配置': { en: 'No config is open', ja: '設定が開かれていません' },
  '连接失败：': { en: 'Connect failed: ', ja: '接続に失敗: ' },
  '下载更新': { en: 'Download update', ja: '更新をダウンロード' },
  '当前': { en: 'current', ja: '現在' },
  '最新': { en: 'latest', ja: '最新' },
  'CDK 到期': { en: 'CDK expires', ja: 'CDK 有効期限' },
  '开始下载更新…': { en: 'Downloading update…', ja: '更新をダウンロード中…' },
  '先设置 Mirror酱 CDK': { en: 'Set a MirrorChyan CDK first', ja: '先に MirrorChyan CDK を設定してください' },
  '还没有连接 BAAH': { en: 'BAAH is not connected yet', ja: 'BAAH に未接続です' },
  '请输入 CDK': { en: 'Enter a CDK', ja: 'CDK を入力してください' },
  'CDK 已加密保存': { en: 'CDK saved (encrypted)', ja: 'CDK を暗号化して保存しました' },
  '已清除 CDK': { en: 'CDK cleared', ja: 'CDK を削除しました' },
  '清除失败：': { en: 'Clear failed: ', ja: '削除に失敗: ' },
  '打开失败：': { en: 'Open failed: ', ja: '開けませんでした: ' },
  '已启动 BAAH_UPDATE.exe': { en: 'BAAH_UPDATE.exe started', ja: 'BAAH_UPDATE.exe を起動しました' },
  '已打开目录': { en: 'Folder opened', ja: 'フォルダーを開きました' },
  '执行结束': { en: 'Run finished', ja: '実行終了' },
  '启动失败：': { en: 'Launch failed: ', ja: '起動に失敗: ' },
  '已请求停止': { en: 'Stop requested', ja: '停止を要求しました' },
  '读取失败：': { en: 'Load failed: ', ja: '読み込みに失敗: ' },
  '无法连接本地服务：': { en: 'Cannot reach local service: ', ja: 'ローカルサービスに接続できません: ' },
  '先完成 BAAH 准备': { en: 'Finish BAAH setup first', ja: '先に BAAH の準備を完了してください' },
  '先设置 Mirror酱 CDK，或直接使用 BAAH_UPDATE.exe': { en: 'Set a MirrorChyan CDK first, or use BAAH_UPDATE.exe', ja: '先に MirrorChyan CDK を設定するか、BAAH_UPDATE.exe を使用してください' },
  '天': { en: 'day', ja: '日' },
  '打开 BAAH 目录': { en: 'Open BAAH folder', ja: 'BAAH フォルダーを開く' },
  '清除': { en: 'Clear', ja: 'クリア' },
  '版本未知（启动一次 BAAH 后自动识别）': { en: 'unknown (detected after BAAH runs once)', ja: '不明（BAAH を一度起動すると自動認識）' },
  'BAAH 已连接': { en: 'BAAH connected', ja: 'BAAH に接続しました' },
  '走 BAAH 的本机能力：截图 / ADB / 亮度；快速调用会建一个临时配置，只跑选中的任务。': { en: 'Uses BAAH local features: screenshot / ADB / brightness. Quick run creates a temporary config with just that task.', ja: 'BAAH のローカル機能を使用: スクリーンショット / ADB / 明るさ。クイック実行は一時設定を作り、そのタスクだけを実行します。' },
  '截图结果会显示在这里。': { en: 'Screenshots appear here.', ja: 'スクリーンショットがここに表示されます。' }
};

/* Stable backend error codes -> English / Japanese. The zh text comes from
 * the backend message itself, so a code only needs an en/ja entry here.
 * tests/test_errors.py keeps these keys in sync with the server sources. */
var ERR_TEXT = {
  NO_BAAH: { en: 'BAAH folder is not configured', ja: 'BAAH フォルダーが未設定です' },
  NOT_FOUND: { en: 'Not found', ja: '見つかりません' },
  FORBIDDEN: { en: 'Access denied', ja: 'アクセスが拒否されました' },
  NO_SCREENSHOT: { en: 'No screenshot yet', ja: 'スクリーンショットがまだありません' },
  HISTORY_NOT_FOUND: { en: 'Log file not found', ja: 'ログファイルが見つかりません' },
  NO_BACKGROUND: { en: 'No background image set', ja: '背景画像が未設定です' },
  MISSING_NAME: { en: 'A name is required', ja: '名前を入力してください' },
  MISSING_CONFIG_NAME: { en: 'A config name is required', ja: '設定名を入力してください' },
  MISSING_CONFIG_OR_TASK: { en: 'Config and task names are required', ja: '設定名とタスク名が必要です' },
  MISSING_SOURCE: { en: 'A source config is required', ja: 'コピー元の設定が必要です' },
  BAD_PATCH: { en: 'patch must be an object', ja: 'patch はオブジェクトである必要があります' },
  INVALID_NAME: { en: 'Invalid name: {name}', ja: '名前が不正です: {name}' },
  CONFIG_EXISTS: { en: 'Config already exists: {name}', ja: '設定は既に存在します: {name}' },
  CONFIG_NOT_FOUND: { en: 'Config not found: {name}', ja: '設定が見つかりません: {name}' },
  UNKNOWN_TARGET: { en: 'Unknown target', ja: '不明なターゲットです' },
  NO_UPDATER: { en: 'BAAH_UPDATE.exe not found', ja: 'BAAH_UPDATE.exe が見つかりません' },
  MISSING_TARGET: { en: 'Choose an install folder first', ja: '先にインストール先を選択してください' },
  CDK_REQUIRED: { en: 'MirrorChyan download needs a CDK', ja: 'MirrorChyan のダウンロードには CDK が必要です' },
  DOWNLOAD_BUSY: { en: 'A download is already running', ja: '既にダウンロード中です' },
  NO_DOWNLOAD: { en: 'No download in progress', ja: 'ダウンロード中ではありません' },
  MIRROR_FAILED: { en: 'MirrorChyan request failed', ja: 'MirrorChyan のリクエストに失敗しました' },
  MIRROR_NO_URL: { en: 'No download URL (already latest, or wrong CDK)', ja: 'ダウンロード URL を取得できません（最新版か CDK が違います）' },
  MIRROR_PARTIAL_ONLY: { en: 'MirrorChyan only has a delta package; use BAAH_UPDATE.exe', ja: 'MirrorChyan は差分パッケージのみです。BAAH_UPDATE.exe を使用してください' },
  NO_RELEASE_ZIP: { en: 'No full package in the latest release', ja: '最新リリースに完全版パッケージがありません' },
  ZIP_INCOMPLETE: { en: 'The downloaded package has no BAAH.exe', ja: 'ダウンロードしたパッケージに BAAH.exe がありません' },
  DOWNLOAD_FAILED: { en: 'Download failed', ja: 'ダウンロードに失敗しました' },
  RUN_BUSY: { en: 'A task is already running; stop it first', ja: '既に実行中です。先に停止してください' },
  BAAH_EXE_MISSING: { en: 'BAAH.exe not found: {path}', ja: 'BAAH.exe が見つかりません: {path}' },
  BAAH_INVALID: { en: 'Not a valid BAAH folder', ja: '有効な BAAH フォルダーではありません' },
  BAD_REQUEST: { en: 'Bad request', ja: '不正なリクエストです' },
  INTERNAL: { en: 'Internal error', ja: '内部エラー' },
  UPDATE_CHECK_FAILED: { en: 'Update check failed', ja: '更新の確認に失敗しました' }
};

/* Log line templates. The backend keeps writing Chinese to the log file;
 * these templates only translate what the UI shows for en/ja. */
var LOG_TEXT = {
  RUN_START: { en: 'Started: {cmd} (pid {pid})', ja: '起動しました: {cmd} (pid {pid})' },
  RUN_STOP: { en: 'Stop requested', ja: '停止を要求しました' },
  RUN_EXIT: { en: 'Process finished, exit code {rc}', ja: 'プロセス終了、終了コード {rc}' },
  RUN_READ_ERROR: { en: 'Log read error: {error}', ja: 'ログ読み取りエラー: {error}' },
  RUN_CLEANUP: { en: 'Temporary config removed', ja: '一時設定を削除しました' },
  CONFIG_LOADED: { en: 'Loaded {name}.json ({tasks} tasks, {pipes} pipelines)', ja: '{name}.json を読み込みました（{tasks} タスク、{pipes} パイプライン）' },
  CONFIG_SAVED: { en: 'Saved {name}.json (backup {backup})', ja: '{name}.json を保存しました（バックアップ {backup}）' }
};

/* Fill {placeholders}; unknown keys stay visible instead of showing undefined. */
function fillParams(tpl, params) {
  return String(tpl).replace(/\{(\w+)\}/g, function (m, k) {
    return params && params[k] != null ? String(params[k]) : m;
  });
}

/* Localized text for an API error body: {error, code, params}. */
function errText(d) {
  d = d || {};
  var lang = (app.settings && app.settings.language) || 'zh';
  var hit = d.code && ERR_TEXT[d.code];
  if (hit && lang !== 'zh' && hit[lang]) return fillParams(hit[lang], d.params);
  return d.error || d.msg || '';
}

/* Localized text for one log line (backend item or a local one). */
function logText(it) {
  it = it || {};
  var lang = (app.settings && app.settings.language) || 'zh';
  var hit = it.code && LOG_TEXT[it.code];
  if (hit && lang !== 'zh' && hit[lang]) return fillParams(hit[lang], it.params);
  return it.msg || '';
}

var _baahZhToKey = null;
var _baahLang = {};

function dayLabel(n) {
  var lang = (app.settings && app.settings.language) || 'zh';
  if (lang === 'ja') return n + ' 日目';
  if (lang === 'en') return 'Day ' + n;
  return '第 ' + n + ' 天';
}
function tr(s) {
  if (s == null) return s;
  var lang = (app.settings && app.settings.language) || 'zh';
  if (lang === 'zh') return s;
  var hit = UI_TEXT[s];
  if (hit && hit[lang]) return hit[lang];
  if (_baahZhToKey) {
    var key = _baahZhToKey[s];
    if (key && _baahLang[key]) return _baahLang[key];
  }
  return s;
}

function _i18nCode(lang) {
  return lang === 'en' ? 'en_US' : lang === 'ja' ? 'jp_JP' : 'zh_CN';
}

function loadI18n() {
  var lang = (app.settings && app.settings.language) || 'zh';
  if (lang === 'zh') { _baahZhToKey = null; _baahLang = {}; return Promise.resolve(); }
  return fetch('/api/baah/i18n?lang=' + _i18nCode(lang)).then(function (r) { return r.json(); }).then(function (d) {
    var base = d.base || {};
    var target = d.target || {};
    var map = {};
    Object.keys(base).forEach(function (k) { if (base[k]) map[base[k]] = k; });
    _baahZhToKey = map;
    _baahLang = target;
  }).catch(function () {
    _baahZhToKey = null;
    _baahLang = {};
  });
}

function setLang(lang) {
  if (!lang) lang = 'zh';
  app.settings.language = lang;
  saveSettings({ language: lang });
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  Array.prototype.forEach.call(document.querySelectorAll('#langSeg button'), function (b) {
    b.classList.toggle('on', b.dataset.a === 'lang:' + lang);
  });
  if (app.view === 'edit' || app.view === 'settings') syncConfigFromDom();
  loadI18n().then(function () {
    updateChrome();
    var v = app.view;
    if (v === 'home') renderHome();
    else if (v === 'edit') renderEdit();
    else if (v === 'setup') renderSetup();
    else if (v === 'tools') renderTools();
    else if (v === 'settings') renderSettings();
  });
}
