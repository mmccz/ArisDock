/* ArisDock frontend: settings page and form-row components. */

function rowLabel(l, t) { return '<span class="lab">' + tr(l) + (t ? tip(tr(t)) : '') + '</span>'; }
function swRow(k, label, def) { return '<div class="field">' + rowLabel(label) + '<label class="sw"><input type="checkbox" data-k="' + k + '" ' + (cfgv(k, def) ? 'checked' : '') + '><i></i></label></div>'; }
function numRow(k, label, def, step, min, max) { return '<div class="field">' + rowLabel(label) + '<input class="num" type="number" data-k="' + k + '" value="' + cfgv(k, def) + '"' + (step ? ' step="' + step + '"' : '') + (min != null ? ' min="' + min + '"' : '') + (max != null ? ' max="' + max + '"' : '') + '></div>'; }
function txtRow(k, label, def, w) { return '<div class="field">' + rowLabel(label) + '<input class="txt" data-k="' + k + '" value="' + esc(cfgv(k, def)) + '"' + (w ? ' style="max-width:' + w + 'px"' : '') + '></div>'; }
function selRow(k, label, opts, num) {
  var cur = String(cfgv(k, ''));
  return '<div class="field">' + rowLabel(label) + '<select class="sel" data-k="' + k + '"' + (num ? ' data-num="1"' : '') + '>' +
    opts.map(function (o) { return '<option value="' + o[0] + '" ' + (String(o[0]) === cur ? 'selected' : '') + '>' + esc(tr(o[1])) + '</option>'; }).join('') +
    '</select></div>';
}
function radioRow(k, label, opts) {
  var cur = String(cfgv(k, ''));
  return '<div class="field" style="align-items:flex-start">' + rowLabel(label) + '<div class="radio-row" style="padding:0;justify-content:flex-end;max-width:70%">' +
    opts.map(function (o) { return '<label><input type="radio" name="r_' + k + '" data-k="' + k + '" value="' + o[0] + '" ' + (String(o[0]) === cur ? 'checked' : '') + '> ' + esc(tr(o[1])) + '</label>'; }).join('') +
    '</div></div>';
}

function isHexColor(s) { return /^#[0-9a-fA-F]{6}$/.test(s || ''); }

function renderSettings() {
  var hasCfg = !!(app.inConfig && app.raw);
  var lang = app.settings.language || 'zh';

  var secA = '<div class="sec"><div class="sec-hd">' + tr('语言') + '</div><div class="lang-grid">' +
    [['zh', '简体中文'], ['en', 'English'], ['ja', '日本語']].map(function (l) {
      return '<button class="' + (lang === l[0] ? 'on' : '') + '" data-a="lang:' + l[0] + '">' + l[1] + '</button>';
    }).join('') +
    '</div><div class="desc">' + tr('界面文案会切换；任务名和字段名使用 BAAH 自带的翻译。') + '</div></div>' +
    '<div class="sec"><div class="sec-hd">' + tr('主题') + '</div><div class="theme-grid">' +
    [['light', '浅色'], ['dark', '深色'], ['system', '跟随系统']].map(function (x) {
      return '<button class="' + (x[0] === app.theme ? 'on' : '') + '" data-a="theme" data-v="' + x[0] + '">' + tr(x[1]) + '</button>';
    }).join('') + '</div></div>' +
    '<div class="sec"><div class="sec-hd">' + tr('强调色') + '</div><div class="swatches">' +
    ACCENTS.map(function (a) {
      return '<button class="swatch ' + (a.id === app.accent ? 'on' : '') + '" data-a="accent" data-v="' + a.id + '"><i style="background:' + a.c + '"></i>' + tr(a.name) + '</button>';
    }).join('') +
    '</div><div class="field" style="margin-top:10px"><span class="lab">' + tr('自定义') + '</span><span style="display:flex;gap:8px;align-items:center">' +
    '<input type="color" id="accentCustom" value="' + (isHexColor(app.accent) ? app.accent : '#2563eb') + '" style="width:44px;height:30px;border:1px solid var(--border);border-radius:8px;background:none">' +
    '<button class="btn tiny" data-a="accent:apply">' + tr('应用') + '</button></span></div></div>' +
    '<div class="sec"><div class="sec-hd">' + tr('背景图片') + '</div>' +
    '<div class="field"><span class="lab">' + tr('背景图片') + '</span><span><button class="btn tiny" data-a="bg:pick">' + tr('选择背景图片') + '</button> ' +
    '<button class="btn tiny ghost" data-a="bg:clear">' + tr('移除背景') + '</button></span></div>' +
    '<div class="field"><span class="lab">' + tr('背景不透明度') + '</span><span style="display:flex;align-items:center;gap:10px">' +
    '<input type="range" min="20" max="100" id="bgOpacity" value="' + app.settings.background_opacity + '" style="width:200px;accent-color:var(--accent)">' +
    '<span class="chip" id="opCity">' + app.settings.background_opacity + '%</span></span></div>' +
    '<div class="desc">' + tr('背景图只保存在本机，不会写入 BAAH 配置。') + '</div></div>';

  var cdkSet = !!(app.settings && app.settings.mirror_cdk_set);
  var secBaah = '<div class="sec"><div class="sec-hd">' + tr('BAAH 位置') + '</div>' +
    '<div class="field"><span class="lab">' + tr('BAAH 目录') + '</span><span style="display:flex;gap:8px;flex:1;max-width:620px">' +
    '<input class="txt" id="settingsBaahPath" style="flex:1" value="' + esc(app.baah || '') + '" placeholder="' + tr('BAAH 所在目录（需含 BAAH.exe）') + '">' +
    '<button class="btn tiny" data-a="settings:browse-baah">' + tr('浏览…') + '</button>' +
    '<button class="btn tiny" data-a="settings:locate-baah">' + tr('切换') + '</button></span></div>' +
    '<div class="field"><span class="lab">BAAH ' + tr('版本') + '</span><span><span class="chip accent">' + esc(app.version || 'unknown') + '</span> ' +
    '<button class="btn tiny ghost" data-a="update:dir">' + tr('打开') + '</button></span></div></div>' +
    '<div class="sec"><div class="sec-hd">' + tr('ArisDock 更新') + '</div>' +
    '<div class="field"><span class="lab">' + tr('当前版本') + '</span><span><span class="chip">v' + esc(app.appVersion || '') + '</span> ' +
    '<span class="muted" style="font-size:12px">GitHub Releases · <a href="https://github.com/mmccz/ArisDock/releases" target="_blank">mmccz/ArisDock</a></span></span></div>' +
    '<div class="field"><span class="lab"></span><span style="display:flex;gap:8px;flex-wrap:wrap">' +
    '<button class="btn tiny solid" data-a="update:check-arisdock">' + tr('检查更新') + '</button>' +
    '<a class="btn tiny" href="https://github.com/mmccz/ArisDock/releases" target="_blank">' + tr('打开 Releases') + '</a></span></div>' +
    '<div class="hint" id="arisdockUpdate">' + tr('未检查。') + '</div>' +
    '<details id="arisdockNotes" class="hidden" style="margin-top:8px"><summary class="hint">' + tr('更新日志') + '</summary><pre class="hist-pre" id="arisdockNotesBody"></pre></details></div>' +
    '<div class="sec"><div class="sec-hd">' + tr('BAAH 更新') + '</div>' +
    '<div class="field"><span class="lab">' + tr('当前版本') + '</span><span class="chip">' + esc(app.version || 'unknown') + '</span></div>' +
    '<div class="field"><span class="lab">Mirror酱 CDK</span><span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
    '<span class="chip ' + (cdkSet ? 'accent' : '') + '">' + (cdkSet ? tr('已保存（加密存储，不显示）') : tr('未设置')) + '</span>' +
    '<button class="btn tiny" data-a="cdk:edit">' + (cdkSet ? tr('更换') : tr('设置')) + '</button>' +
    (cdkSet ? '<button class="btn tiny ghost" data-a="cdk:clear">' + tr('清除') + '</button>' : '') +
    '<a class="btn tiny ghost" href="https://mirrorchyan.com/zh/get-key" target="_blank">' + tr('获取 CDK') + '</a></span></div>' +
    '<div class="field hidden" id="cdkRow"><span class="lab">' + tr('新 CDK') + '</span><span style="display:flex;gap:8px;flex:1;max-width:520px">' +
    '<input class="txt" type="password" id="baahCdk" style="flex:1" autocomplete="off" spellcheck="false" placeholder="' + tr('粘贴新的 CDK（保存后不再显示）') + '">' +
    '<button class="btn tiny solid" data-a="cdk:save">' + tr('保存') + '</button></span></div>' +
    '<div class="field"><span class="lab"></span><span style="display:flex;gap:8px;flex-wrap:wrap">' +
    '<button class="btn tiny solid" data-a="update:check-baah">' + tr('检查更新') + '</button>' +
    '<button class="btn tiny" data-a="update:mirror-baah">' + tr('用 Mirror酱 更新') + '</button></span></div>' +
    '<div class="hint" id="baahUpdate">' + tr('未检查。') + '</div>' +
    '<details id="baahNotes" class="hidden" style="margin-top:8px"><summary class="hint">' + tr('更新日志') + '</summary><pre class="hist-pre" id="baahNotesBody"></pre></details>' +
    '<div class="field" style="margin-top:8px"><span class="lab">' + tr('其他方式') + '</span><span style="display:flex;gap:8px;flex-wrap:wrap">' +
    '<button class="btn tiny" data-a="update:updater">' + tr('打开 BAAH 更新器') + '</button>' +
    '<a class="btn tiny" href="https://github.com/BlueArchiveArisHelper/BAAH/releases" target="_blank">GitHub Releases</a></span></div>' +
    '<div class="desc">' + tr('用 Mirror酱 更新前请先关闭 BAAH；覆盖不会删除 BAAH_CONFIGS 里的现有配置。CDK 只在本机加密保存，不会显示、不会进日志。') + '</div></div>';
  var secAbout = '<div class="sec"><div class="sec-hd">' + tr('关于') + '</div>' +
    '<p class="desc">' + tr('BAAH 的轻量外壳：只读写配置文件并调用 BAAH 本体，不改 BAAH 一行代码。') + '</p>' +
    '<div class="field"><span class="lab">ArisDock</span><span class="chip">v' + esc(app.appVersion || '') + '</span></div>' +
    '<div class="links"><a href="https://github.com/mmccz/ArisDock" target="_blank">' + tr('ArisDock 仓库') + '</a>　' +
    '<a href="https://github.com/BlueArchiveArisHelper/BAAH" target="_blank">' + tr('BAAH 仓库') + '</a>　' +
    '<a href="https://baah.sanmusen.top/" target="_blank">' + tr('BAAH 官网') + '</a></div></div>';

  var secConn = '<div class="sec"><div class="sec-hd">' + tr('服务器配置') + '</div>' + radioRow('SERVER_TYPE', '区服', SERVER_LABELS) + '</div>' +
    '<div class="sec"><div class="sec-hd">' + tr('模拟器 / 游戏程序配置') + '</div>' + txtRow('TARGET_EMULATOR_PATH', '模拟器路径', '') +
    numRow('WAIT_SEC_AFTER_EMULATOR_START', '启动模拟器/游戏程序后等待完全启动的时间(秒)', 30) +
    numRow('GAME_LOGIN_TIMEOUT', '登录游戏超时时间（秒）', 600) +
    numRow('MAX_RESTART_EMULATOR_TIMES', '登录超时后模拟器/游戏程序最多重启次数，0为不重启', 0) +
    swRow('BIG_UPDATE', '大版本更新时更新游戏包体（实验性功能）', false) +
    swRow('ADB_DISABLE_AUTO_DISCONNECT', '禁用ADB自动断开连接，适用于实体机/Shizuku/AVD', false) + '</div>' +
    '<div class="sec"><div class="sec-hd">' + tr('连接（ADB）') + '</div>' + txtRow('TARGET_IP_PATH', 'ADB IP', '127.0.0.1', 220) +
    numRow('TARGET_PORT', 'ADB端口', 16384) +
    swRow('ADB_DIRECT_USE_SERIAL_NUMBER', '直接使用序列号连接模拟器', false) +
    txtRow('ADB_SEIAL_NUMBER', '模拟器序列号，如emulator-5554', 'emulator-5554', 240) +
    txtRow('ADB_PATH', 'ADB路径', './tools/adb/adb.exe') + '</div>' +
    '<div class="sec"><div class="sec-hd">' + tr('运行结束后') + '</div>' +
    swRow('CLOSE_EMULATOR_FINISH', '运行结束后关闭模拟器/游戏程序', false) +
    swRow('CLOSE_EMULATOR_ERROR', '即使发生错误，也关闭', false) +
    swRow('CLOSE_GAME_FINISH', '运行结束后关闭模拟器内游戏', false) +
    swRow('CLOSE_BAAH_FINISH', '运行结束后关闭BAAH', false) + '</div>';

  var secNoti = '<div class="sec"><div class="sec-hd">' + tr('通知') + '</div>' +
    swRow('NOTI_WHEN_SUCCESS', '任务成功时是否发送通知', false) +
    swRow('NOTI_WHEN_ERROR', '发生错误时是否发送通知', false) +
    swRow('ENABLE_HTTP_NOTI', '是否启用API通知。自定义需注意关键字段格式', false) +
    selRow('WEB_NOTI_TYPE_GET_OR_POST', '请求方法', [[0, 'GET'], [1, 'POST']], true) +
    txtRow('TARGET_HTTP_TOKEN', 'API通知Token', '', 300) +
    txtRow('TARGET_HTTP_URL', 'API通知URL', '') +
    '<div class="preset-chips"><button class="preset" data-a="noti:preset" data-v="PushPlus">PushPlus <small>一键填入</small></button>' +
    '<button class="preset" data-a="noti:preset" data-v="ServerChan">ServerChan <small>一键填入</small></button>' +
    '<button class="preset" data-a="noti:preset" data-v="Telegram">Telegram Bot <small>一键填入</small></button></div>' +
    '<div class="desc">可用占位符：[token]、[title]、[content]；Telegram URL 还包含 [chat_id]。</div></div>';

  var secGen = '<div class="sec"><div class="sec-hd">' + tr('其他设置') + '</div>' +
    numRow('TIME_AFTER_CLICK', '点击后等待时间', 0.7, 0.1) +
    numRow('RUN_UNTIL_TRY_TIMES', '循环尝试次数', 9) +
    numRow('RUN_UNTIL_WAIT_TIME', '循环等待时间', 0.6, 0.1) +
    numRow('RESPOND_Y', '滑动触发距离', 40) +
    swRow('LOCK_SERVER_TO_RESPOND_Y', '与区服绑定(40)', true) +
    selRow('SCREENSHOT_METHOD', '截图模式', [['pipe', 'pipe'], ['png', 'png']], false) +
    swRow('ENABLE_169_COMPATIBILITY_MODE', '是否开启16:9通用画面比例兼容模式（实验性）', false) +
    txtRow('ARIA2_PATH', 'Aria2路径', './tools/aria2/aria2c.exe') + '</div>';

  var nav = '<div class="nav-group">全局</div>' +
    '<button data-a="set:jump" data-v="appearance"><span class="ic">🎨</span>' + tr('外观') + '</button>' +
    '<button data-a="set:jump" data-v="baah"><span class="ic">📦</span>BAAH 与更新</button>' +
    '<button data-a="set:jump" data-v="about"><span class="ic">ℹ️</span>' + tr('关于') + '</button>';
  if (hasCfg) {
    nav += '<div class="nav-group">' + tr('当前配置') + ' · ' + esc(app.configName) + '</div>' +
      '<button data-a="set:jump" data-v="conn"><span class="ic">🔌</span>' + tr('连接与模拟器') + '</button>' +
      '<button data-a="set:jump" data-v="notify"><span class="ic">🔔</span>' + tr('通知') + '</button>' +
      '<button data-a="set:jump" data-v="general"><span class="ic">🧰</span>' + tr('通用') + '</button>';
  }

  var body = '<section id="sec-appearance"><h3 class="sec-title">' + tr('外观') + ' <span class="badge-scope">' + tr('所有配置共用') + '</span></h3>' + secA + '</section>' +
    '<section id="sec-baah"><h3 class="sec-title">BAAH 与更新 <span class="badge-scope">全局</span></h3>' + secBaah + '</section>';
  if (hasCfg) {
    body += '<section id="sec-conn"><h3 class="sec-title">' + tr('连接与模拟器') + ' <span class="badge-scope cur">' + tr('当前配置') + '</span></h3>' + secConn + '</section>' +
      '<section id="sec-notify"><h3 class="sec-title">' + tr('通知') + ' <span class="badge-scope cur">' + tr('当前配置') + '</span></h3>' + secNoti + '</section>' +
      '<section id="sec-general"><h3 class="sec-title">' + tr('通用') + ' <span class="badge-scope cur">' + tr('当前配置') + '</span></h3>' + secGen + '</section>';
  } else {
    body += '<div class="card"><h3>' + tr('当前配置') + '</h3><div class="desc">还没有打开配置：这里只显示全局设置。先回首页进入一个配置，再来改连接 / 通知 / 通用。</div>' +
      '<div class="field"><span class="lab"></span><button class="btn" data-a="nav:home">' + tr('首页') + '</button></div></div>';
  }
  body += '<section id="sec-about"><h3 class="sec-title">' + tr('关于') + ' <span class="badge-scope">全局</span></h3>' + secAbout + '</section>';

  $('view-settings').innerHTML = '<div class="view-title"><h2>' + tr('设置') + '</h2><span class="chip">ArisDock</span>' +
    '<span class="spacer"></span>' +
    (hasCfg ? '<button class="btn primary" data-a="save">' + tr('保存设置') + '</button>' +
      '<button class="btn" data-a="nav:edit">← ' + tr('当前配置') + ' · ' + esc(app.configName || '') + '</button>' : '') +
    '</div><div class="settings-wrap"><aside class="side-nav">' + nav + '</aside>' +
    '<div class="settings-main">' + body + '</div></div>';
}
