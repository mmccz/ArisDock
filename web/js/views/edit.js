/* ArisDock frontend: config edit page, log/history, save. */

function renderEdit() {
  var tabs = app.pipes.map(function (p, i) {
    return '<button class="pipe ' + (i === app.active ? 'on' : '') + '" data-a="pipe:sel" data-i="' + i + '"><span class="dot"></span>' + esc(p.name).replace('流程', tr('流程')) + '</button>';
  }).join('');
  var tasks = pipe().tasks.map(cardHTML).join('');
  $('view-edit').innerHTML =
    '<button class="back" data-a="nav:home">← ' + tr('返回配置列表') + '</button>' +
    '<div class="edit-head"><h2>' + esc(app.configName) + '</h2>' +
      '<span class="chip">' + esc(app.raw.SERVER_TYPE || '') + '</span>' +
      '<span class="chip">BAAH ' + esc(app.version) + '</span></div>' +
    '<div class="pipe-tabs">' + tabs +
      '<button class="pipe add" data-a="pipe:add" title="' + tr('添加流程') + '">＋</button>' +
      (app.pipes.length > 1 ? '<button class="btn tiny danger-b" data-a="pipe:del">' + tr('删除本流程') + '</button>' : '') +
      '<span class="muted" style="font-size:12px;margin-left:6px">' + tr('只有高亮的一条会被 BAAH 执行') + '（TASK_ORDER_GROUP.ACTIVATE_IND）</span></div>' +
    '<div class="edit-grid"><div class="tasks-pane">' + tasks + '</div>' +
      '<aside class="rail">' +
        '<div class="card conn-card"><h3><span class="dot" id="connDot"></span><span>' + tr('ADB 由 BAAH 连接') + '</span>' +
          '<span style="margin-left:auto"><span class="chip">' + tr('运行时检查') + '</span></span></h3>' +
          '<div class="hint" style="margin:0 0 4px">' + tr('区服') + '：' + esc(app.raw.SERVER_TYPE || '') + '</div>' +
          '<div class="hint" style="margin:0 0 4px">' + tr('模拟器') + '：' + esc((app.raw.TARGET_EMULATOR_PATH || '').split(/[\\/]/).pop() || '未设置') + '</div>' +
          '<div class="hint" style="margin:0 0 10px">ADB：' + esc(app.raw.TARGET_IP_PATH || '') + ':' + esc(app.raw.TARGET_PORT || '') + '</div>' +
          '<button class="btn tiny" data-a="nav:settings">' + tr('连接与模拟器') + '</button></div>' +
        '<div class="card logcard"><div class="log-head"><div class="log-tabs"><button class="on" data-a="logtab:run">' + tr('运行日志') + '</button><button data-a="logtab:hist">' + tr('历史记录') + '</button></div>' +
          '<span style="margin-left:auto;display:flex;gap:4px"><button class="btn tiny ghost" data-a="log:clear">' + tr('清空') + '</button><button class="btn tiny ghost" data-a="log:fold">' + tr('折叠') + '</button></span></div>' +
          '<div id="log"></div><div id="logHist" class="hidden"><div class="log-empty">' + tr('暂无历史记录') + '</div></div></div>' +
      '</aside></div>';
  renderAddMenu();
  log(logText({ code: 'CONFIG_LOADED',
    params: { name: app.configName, tasks: pipe().tasks.length, pipes: app.pipes.length },
    msg: '已读取 ' + app.configName + '.json（' + pipe().tasks.length + ' 个任务，' + app.pipes.length + ' 个流程）' }), 'ac');
  updateCount();
}

/* ---------- Render: settings ---------- */

function loadHistory() {
  var box = $('logHist'); if (!box) return;
  if ($('log')) $('log').classList.add('hidden');
  box.classList.remove('hidden');
  box.innerHTML = '<div class="desc" style="padding:8px 4px">' + tr('加载历史记录…') + '</div>';
  fetch('/api/history').then(function (r) { return r.json(); }).then(function (d) {
    var items = d.items || [];
    if (!items.length) { box.innerHTML = '<div class="log-empty">' + tr('暂无历史记录') + '</div>'; return; }
    box.innerHTML = '<div class="hist-list">' + items.map(function (it) {
      return '<button class="hist-item" data-a="history:open" data-n="' + esc(it.name) + '">' +
        '<span>' + esc(it.name) + '</span><span class="muted">' + esc(it.time) + ' · ' + Math.round(it.size / 1024) + ' KB</span></button>';
    }).join('') + '</div>';
  }).catch(function () { box.innerHTML = '<div class="log-empty">' + tr('读取失败') + '</div>'; });
}
function openHistoryFile(name) {
  var box = $('logHist'); if (!box) return;
  fetch('/api/history/file?file=' + encodeURIComponent(name)).then(function (r) { return r.json(); }).then(function (d) {
    if (d.error) { box.innerHTML = '<div class="log-empty">' + esc(errText(d)) + '</div>'; return; }
    box.innerHTML = '<div class="hist-head"><button class="btn tiny" data-a="history:back">← ' + tr('列表') + '</button><span class="muted">' + esc(d.name) + '</span></div>' +
      '<pre class="hist-pre">' + esc(d.text) + '</pre>';
  });
}

function collectPatch() {
  var patch = {};
  Array.prototype.forEach.call(document.querySelectorAll('[data-k]'), function (el) {
    if (!/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return;
    if (el.dataset.shop !== undefined) return;
    var k = el.dataset.k;
    if (el.type === 'radio' && !el.checked) return;
    if (el.dataset.day !== undefined) {
      var di = +el.dataset.day, ri = +el.dataset.row;
      var arr = patch[k] || (patch[k] = []);
      while (arr.length <= di) arr.push([]);
      var row = arr[di][ri] || (arr[di][ri] = []);
      if (el.dataset.on !== undefined) row[+el.dataset.on] = el.checked;
      else row[+el.dataset.col] = el.type === 'checkbox' ? el.checked : Number(el.value);
      return;
    }
    if (el.type === 'checkbox') patch[k] = el.checked;
    else if (el.type === 'number' || el.dataset.num) patch[k] = Number(el.value);
    else patch[k] = el.value;
  });
  ['SHOP_NORMAL', 'SHOP_CONTEST'].forEach(function (key) {
    var rows = [];
    for (var r = 0; r < 6; r++) {
      var row = [];
      for (var c = 0; c < 4; c++) {
        var el = document.querySelector('[data-shop="' + key + '"][data-r="' + r + '"][data-c="' + c + '"]');
        if (el) row.push([Number(el.dataset.col), !!el.checked]);
      }
      if (row.length) rows.push(row);
    }
    if (rows.length) patch[key] = rows;
  });
  return patch;
}
function save() {
  if (!app.configName) { toast(tr('没有打开的配置')); return; }
  var patch = collectPatch();
  patch.TASK_ORDER_GROUP = {
    ALL_PIPELINES: app.pipes.map(function (p) { return { TASK_PIPELINE: p.tasks.map(function (t) { return t.name; }), TASK_ONOFF: p.tasks.map(function (t) { return !!t.on; }) }; }),
    ACTIVATE_IND: app.active
  };
  fetch('/api/config/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: app.configName, patch: patch }) })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d.error) { toast(tr('保存失败：') + errText(d)); log('保存失败：' + errText(d), 'er'); return; }
      var bak = (d.backup || '').split(/[\\/]/).pop();
      toast(tr('已保存 · 备份') + ' ' + bak);
      log(logText({ code: 'CONFIG_SAVED', params: { name: app.configName, backup: bak },
        msg: '已保存 ' + app.configName + '.json（备份 ' + bak + '）' }), 'ok');
      return fetch('/api/config/' + encodeURIComponent(app.configName)).then(function (r) { return r.json(); }).then(function (x) {
        if (x.error) return;
        app.raw = x.data; app.pipes = buildPipes(x.data);
        if (app.view === 'edit') renderEdit(); else if (app.view === 'settings') renderSettings();
      });
    }).catch(function (e) { toast(tr('保存失败：') + e); });
}
