/* ArisDock frontend: config list page. */

function renderHome() {
  var cards = app.list.map(function (c) {
    return '<div class="cfg"><h3>' + esc(c.name) + '</h3>' +
      '<div class="meta">' + esc(c.server || '?') + ' · ' + (c.pipelines || 0) + ' ' + tr('个任务列表') + ' · ' + (c.updated || '') + '</div>' +
      '<div class="ops"><button class="btn tiny primary" data-a="cfg:open" data-n="' + esc(c.name) + '">' + tr('进入') + '</button>' +
      '<button class="btn tiny" data-a="cfg:copy" data-n="' + esc(c.name) + '">' + tr('复制') + '</button>' +
      '<button class="btn tiny danger-b" data-a="cfg:del" data-n="' + esc(c.name) + '">' + tr('删除') + '</button>' +
      '<button class="btn tiny ghost" data-a="cfg:browse" data-n="' + esc(c.name) + '">' + tr('查看 JSON') + '</button></div></div>';
  }).join('');
  $('view-home').innerHTML =
    '<div class="home-wrap"><div class="home-main">' +
      '<div class="view-title"><h2>' + tr('配置') + '</h2><span class="chip">' + app.list.length + ' ' + tr('个') + '</span><div class="spacer"></div>' +
        '<span class="chip">BAAH ' + esc(app.version) + '</span>' +
        '<button class="btn primary" data-a="cfg:new">＋ ' + tr('新建配置') + '</button></div>' +
      '<div class="warn-box"><b>' + tr('BAAH 使用前提（很重要，先看这里）') + '</b>' +
        '<ul><li>' + tr('模拟器分辨率请设置为 1280×720、240 DPI，最好关闭网络桥接功能') + '</li>' +
        '<li>' + tr('游戏内：设置 → 游戏 → 技能动画 → 关') + '</li>' +
        '<li>' + tr('游戏内：设置 → 图像 → 战斗时上下黑边 → 关') + '</li>' +
        '<li>' + tr('PC 端：BAAH 需以管理员运行，关闭键盘按键 UI 提示，16:9 窗口化运行，长按 Esc 中断脚本') + '</li></ul></div>' +
      '<div class="cfg-grid">' + cards + '</div>' +
      '<div class="banner"><span>💡</span><div>' + tr('可以新建 / 复制 / 删除配置；「开始任务」会真正启动 BAAH，请先确认模拟器已启动。') + '</div></div>' +
    '</div>' +
    '<aside class="card about-card"><h3>' + tr('关于') + '</h3>' +
      '<p>' + tr('ArisDock 是 BAAH 的配置与启动外壳：读 BAAH_CONFIGS/*.json，写回前自动备份，未知字段原样保留。') + '</p>' +
      '<p class="fine">' + tr('BAAH 目录') + '：' + esc(app.baah) + '</p>' +
      '<p class="fine">' + tr('版本') + '：' + (app.version === 'unknown' ? tr('版本未知（启动一次 BAAH 后自动识别）') : esc(app.version)) + ' · ' + tr('非官方外壳') + '</p>' +
      '<div class="links"><a href="https://github.com/BlueArchiveArisHelper/BAAH" target="_blank">' + tr('BAAH 仓库') + '</a></div></aside>' +
    '</div>';
}

/* ---------- Render: first-time install ---------- */
