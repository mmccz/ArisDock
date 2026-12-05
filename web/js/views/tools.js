/* ArisDock frontend: tools page. */

function renderTools() {
  var quick = ['清momotalk', '主线剧情', '主线剧情第二部', '短篇剧情', '支线剧情', '挑战任务', '普通推图', '困难推图', '推活动关卡剧情和推图', '活动一览'];
  $('view-tools').innerHTML = '<div class="view-title"><h2>' + tr('小工具') + '</h2><span class="chip">' + tr('与日常同级') + '</span><span class="spacer"></span>' +
      '<button class="btn" data-a="nav:edit">← ' + tr('返回配置列表') + '</button></div>' +
    '<div class="desc">' + tr('走 BAAH 的本机能力：截图 / ADB / 亮度；快速调用会建一个临时配置，只跑选中的任务。') + '</div>' +
    '<div class="card" style="margin-bottom:16px"><h3>' + tr('快速调用（只跑这一个任务）') + '</h3><div class="quick-grid">' +
      quick.map(function (n) { return '<button data-a="tool:task" data-n="' + n + '">' + esc(tr(n)) + '</button>'; }).join('') + '</div>' +
      '<div class="desc">' + tr('对应 BAAH 官方的快速调用：临时配置只含这一个任务，结束后自动删除。') + '</div></div>' +
    '<div class="card" style="margin-bottom:16px"><h3>' + tr('调试') + '</h3>' +
      '<div class="tool-row"><button class="btn" data-a="tool:shot">' + tr('截图') + '</button><button class="btn danger-b" data-a="tool:adb">' + tr('重启ADB服务') + '</button></div>' +
      '<div class="tool-row"><button class="btn" data-a="tool:bright">' + tr('查询亮度') + '</button><span class="muted" style="font-size:13px">' + tr('亮度') + '</span>' +
        '<input class="num" type="number" id="brightNum" value="' + app.tools.brightness + '"><button class="btn" data-a="tool:setbright">' + tr('设置亮度') + '</button></div>' +
      '<div class="tool-row"><button class="btn" data-a="tool:pcmode">' + (app.tools.pcmode ? tr('退出加速器截图模式') : tr('进入加速器截图模式')) + '</button></div></div>' +
    '<div class="card"><h3>' + tr('其他') + '</h3><div class="tool-row"><button class="btn" data-a="tool:open">' + tr('打开 BAAH 原界面') + '</button><button class="btn" data-a="tool:dir">' + tr('打开 BAAH 目录') + '</button></div></div>' +
    '<div class="card" id="toolOut" style="margin-top:16px"><h3>' + tr('输出') + '</h3><div class="desc">' + tr('截图结果会显示在这里。') + '</div></div>';
}
