/* ArisDock frontend: task card and field control rendering. */

function mkTask(name, on) {
  var fields = TASK_SCHEMA[name] ? JSON.parse(JSON.stringify(TASK_SCHEMA[name])) : [];
  fillValues(fields);
  return { name: name, icon: ICONS[name] || '•', on: on !== false, open: false, status: 'idle', fields: fields };
}
function fillValues(fields) {
  fields.forEach(function (f) {
    if (f.t === 'switch' || f.t === 'num') {
      var v = cfgv(f.k, f.def);
      f.val = f.t === 'switch' ? !!v : v;
    } else if (f.t === 'group') {
      fillValues(f.fields);
    } else if (f.t === 'days') {
      var arr = cfgv(f.k, null);
      if (Array.isArray(arr) && arr.length) f.days = JSON.parse(JSON.stringify(arr));
    }
  });
  return fields;
}
function buildPipes(raw) {
  var g = (raw && raw.TASK_ORDER_GROUP) || {};
  var arr = Array.isArray(g.ALL_PIPELINES) ? g.ALL_PIPELINES : [];
  if (!arr.length) arr = [{ TASK_PIPELINE: [], TASK_ONOFF: [] }];
  var pipes = arr.map(function (p, i) {
    var names = p.TASK_PIPELINE || [];
    var onoff = p.TASK_ONOFF || [];
    return { name: '流程 ' + (i + 1), tasks: names.map(function (n, j) { return mkTask(n, onoff[j]); }) };
  });
  app.active = Math.min(Math.max(0, (g.ACTIVATE_IND | 0) || 0), pipes.length - 1);
  return pipes;
}

/* ---------- Render: fields ---------- */
function fieldHTML(f) {
  if (f.t === 'switch') return '<div class="field"><span class="lab">' + esc(tr(f.label)) + (f.tip ? tip(tr(f.tip)) : '') + '</span><label class="sw"><input type="checkbox" data-k="' + f.k + '" ' + (f.val ? 'checked' : '') + '><i></i></label></div>';
  if (f.t === 'num') return '<div class="field"><span class="lab">' + esc(tr(f.label)) + (f.tip ? tip(tr(f.tip)) : '') + '</span><input class="num" type="number" data-k="' + f.k + '" value="' + f.val + '"' + (f.min != null ? ' min="' + f.min + '"' : '') + (f.max != null ? ' max="' + f.max + '"' : '') + '></div>';
  if (f.t === 'note') return '<p class="' + (f.t.split(' ')[1] === 'warn' ? 'note warn' : 'note') + '">' + esc(tr(f.text)) + '</p>';
  if (f.t === 'group') return '<div class="subgroup"><div class="subgroup-hd">' + esc(tr(f.title)) + '</div>' + f.fields.map(fieldHTML).join('') + '</div>';
  if (f.t === 'days') return daysHTML(f);
  if (f.t === 'shopgrid') return shopGridHTML(f);
  return '';
}
function daysHTML(f) {
  var h = '<div class="days">';
  f.days.forEach(function (rows, di) {
    h += '<div class="day-block"><div class="day-hd"><b>' + dayLabel(di + 1) + '</b><span>' +
      '<button class="btn ghost tiny" data-a="day:add" data-k="' + f.k + '">＋ ' + tr('添加关卡') + '</button>' +
      (f.days.length > 1 ? '<button class="btn ghost tiny" data-a="day:del" data-k="' + f.k + '" data-di="' + di + '">' + tr('删除这天') + '</button>' : '') +
      '</span></div>';
    h += '<table class="rows"><thead><tr><th style="width:38px">' + tr('启用') + '</th>';
    f.cols.forEach(function (c) { h += '<th>' + esc(tr(c.label)) + (c.tip ? tip(tr(c.tip)) : '') + '</th>'; });
    h += '<th style="width:34px"></th></tr></thead><tbody>';
    rows.forEach(function (r, ri) {
      h += '<tr><td><input type="checkbox" data-k="' + f.k + '" data-day="' + di + '" data-row="' + ri + '" data-on="' + f.cols.length + '" ' + (r[f.cols.length] ? 'checked' : '') + '></td>';
      for (var ci = 0; ci < f.cols.length; ci++) {
        h += '<td><input class="num" type="number" data-k="' + f.k + '" data-day="' + di + '" data-row="' + ri + '" data-col="' + ci + '" value="' + r[ci] + '"></td>';
      }
      h += '<td><button class="btn ghost tiny" data-a="row:del" data-k="' + f.k + '" data-di="' + di + '" data-ri="' + ri + '">✕</button></td></tr>';
    });
    h += '</tbody></table></div>';
  });
  h += '<button class="btn ghost tiny" data-a="day:new" data-k="' + f.k + '">＋ ' + tr('添加一天') + '</button></div>';
  return h;
}
function shopGridHTML(f) {
  var data = cfgv(f.k, null);
  var h = '<div class="subgroup"><div class="subgroup-hd">' + esc(tr(f.label)) +
    '<span style="margin-left:auto;display:flex;gap:6px">' +
    '<button class="btn tiny" data-a="shop:all" data-k="' + f.k + '" data-v="1">' + tr('全选') + '</button>' +
    '<button class="btn tiny ghost" data-a="shop:all" data-k="' + f.k + '" data-v="0">' + tr('全不选') + '</button></span></div>' +
    '<div class="shop-grid">';
  for (var r = 0; r < 6; r++) {
    h += '<div class="shop-row"><span class="rowlab">' + tr('行') + ' ' + (r + 1) + '</span>';
    for (var c = 0; c < 4; c++) {
      var cell = (Array.isArray(data) && Array.isArray(data[r]) && data[r][c]) || [c + 1, false];
      h += '<label class="shop-cell"><input type="checkbox" data-shop="' + f.k + '" data-r="' + r + '" data-c="' + c +
        '" data-col="' + cell[0] + '" ' + (cell[1] ? 'checked' : '') + '>' + tr('列') + ' ' + (c + 1) + '</label>';
    }
    h += '</div>';
  }
  return h + '</div></div>';
}
function updatePills(list) {
  Array.prototype.forEach.call(document.querySelectorAll('.task'), function (card) {
    var t = pipe().tasks[+card.dataset.i]; if (!t) return;
    var p = (list || []).filter(function (x) { return x.name === t.name; })[0];
    var s = p ? (p.state === 'running' ? 'run' : p.state === 'done' ? 'done' : 'idle') : 'idle';
    var pill = card.querySelector('.pill');
    if (pill) { pill.dataset.s = s; pill.textContent = statusText(s); }
    card.classList.toggle('run', s === 'run');
  });
}
function statusText(s) { return s === 'run' ? tr('执行中…') : s === 'done' ? tr('完成') : s === 'stop' ? tr('已中断') : tr('待执行'); }
function cardHTML(t, idx) {
  var has = t.fields && t.fields.length > 0;
  return '<div class="task ' + (t.on ? '' : 'off') + ' ' + (t.open ? 'open' : '') + ' ' + (t.status === 'run' ? 'run' : '') + '" data-i="' + idx + '" draggable="true">' +
    '<div class="task-hd"><span class="drag">⠿</span>' +
      '<label data-a="task:toggle" data-i="' + idx + '"><input type="checkbox" ' + (t.on ? 'checked' : '') + '></label>' +
      '<span class="task-ico">' + t.icon + '</span><span class="task-name">' + esc(tr(t.name)) + '</span>' +
      '<span class="pill" data-s="' + t.status + '">' + statusText(t.status) + '</span>' +
      (has ? '<span class="chevron">▶</span>' : '') + '</div>' +
    (has ? '<div class="task-body"><div class="task-body-in"><div class="task-body-pad">' + t.fields.map(fieldHTML).join('') + '</div></div></div>' : '') +
  '</div>';
}

var LIB = ['登录游戏','清momotalk','咖啡馆','课程表','社团','商店','购买体力','悬赏通缉','特殊任务','学园交流会','战术考试','战术大赛','困难关卡','普通关卡','活动关卡','总力战','大决战','每日任务','邮件','一键扫荡','制造','挑战任务','活动一览','战斗通行证','长期签到','自定义任务'];
function renderAddMenu() {
  var m = $('addMenu'); if (!m) return;
  m.innerHTML = LIB.map(function (n) { return '<button data-a="task:add" data-n="' + n + '">' + (ICONS[n] || '•') + ' ' + esc(tr(n)) + '</button>'; }).join('');
}

/* ---------- Render: home ---------- */
