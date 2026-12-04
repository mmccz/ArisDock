/* ArisDock M1a — 真实 BAAH 配置前端（无框架） */
var app = {
  view: 'home', configName: null, list: [], version: 'unknown', baah: '',
  raw: null, pipes: [], active: 0, conn: { ok: false },
  theme: 'light', accent: 'blue',
  tools: { picType: 'button', picFile: 'BUTTON_COLLECT', brightness: 21, pcmode: false },
  settings: { theme: 'light', accent: 'blue', language: 'zh', background: 'none', background_opacity: 83, last_config: '' }
};

var ICONS = {
  '登录游戏':'🔑','咖啡馆':'☕','课程表':'🗓','社团':'🏫','每日免费奖励':'🎁','悬赏通缉':'🎯',
  '学园交流会':'🎓','特殊任务':'📖','战术大赛':'⚔️','邮件':'✉️','一键扫荡':'⚡','清momotalk':'💬',
  '每日任务':'✅','商店':'🛒','购买体力':'💎','总力战':'🏆','大决战':'🥇','战术考试':'📝',
  '活动关卡':'🎪','困难关卡':'🔴','普通关卡':'🔵','制造':'🧪','挑战任务':'🧩','战斗通行证':'🎫',
  '长期签到':'📅','活动一览':'📌','自定义任务':'🛠','登录':'🔑'
};

var SERVER_LABELS = [
  ['JP','日服（日语）'], ['GLOBAL','国际服(繁中)'], ['GLOBAL_EN','国际服(英文)'],
  ['CN','国服官服（简中）'], ['CN_BILI','国服B服（简中）'],
  ['PC_STEAM','STEAM (Windows)'], ['PC_STEAM_EN','STEAM_EN (Windows)'], ['PC_EXE_JP','日服（日语） (PC Windows)']
];

/* ---------- 字段模板（与官方页面逐项对应；值从 config 读取） ---------- */
var TASK_SCHEMA = {
  '登录游戏': [],
  '清momotalk': [],
  '社团': [],
  '每日免费奖励': [],
  '邮件': [],
  '每日任务': [],
  '战术大赛': [],
  '咖啡馆': [
    {t:'switch',k:'CAFE_COLLECT',label:'咖啡馆是否收集',def:true},
    {t:'switch',k:'CAFE_TOUCH',label:'咖啡馆是否摸头',def:true},
    {t:'switch',k:'CAFE_TOUCH_WAY_DIFF',label:'是否识别人物的位置点击',def:true},
    {t:'note',text:'如果你想要邀请特定/好感最低的学生，请收藏/排序想要邀请的学生并在咖啡馆邀请列表内设置筛选方式为收藏/好感度'},
    {t:'group',title:'咖啡馆 1',fields:[
      {t:'num',k:'CAFE1_INVITE_SEQ',label:'邀请学生序号（0 = 不邀请）',def:1,min:0,max:5,tip:'学生在 MomoTalk 邀请列表中的位置，从上往下计数。0 表示不邀请。'},
      {t:'switch',k:'CAFE1_BUY_INVITE_TICKET',label:'购买票券',def:false},
      {t:'num',k:'CAFE1_BUY_INVITE_SEQ',label:'随后邀请的学生序号',def:3,min:0,max:5}
    ]},
    {t:'group',title:'咖啡馆 2',fields:[
      {t:'num',k:'CAFE2_INVITE_SEQ',label:'邀请学生序号（0 = 不邀请）',def:2,min:0,max:5},
      {t:'switch',k:'CAFE2_BUY_INVITE_TICKET',label:'购买票券',def:false},
      {t:'num',k:'CAFE2_BUY_INVITE_SEQ',label:'随后邀请的学生序号',def:4,min:0,max:5}
    ]},
    {t:'switch',k:'CAFE_INVITE_SAME_NAME_DELAY',label:'咖啡馆邀请时如果同名学生已在场是否往后推延一位序号',def:true},
    {t:'switch',k:'CAFE_INVITE_SAME_NAME_DELAY_REVERSE',label:'反向',def:false},
    {t:'note warn',text:'请将咖啡馆视角拉到最高，把互动家具的开关关闭'}
  ],
  '课程表': [
    {t:'switch',k:'SMART_TIMETABLE',label:'是否开启智能识别课程表/日程，开启后会自动识别当前课程表/日程的房间权重',def:true,tip:'开启后，BAAH 会识别所有教室，并按下方权重选择最佳教室；关闭后，按你设置的固定教室列表执行。'},
    {t:'num',k:'TIMETABLE_WEIGHT_OF_REWARD',label:'奖励权重（偏向拿取更高质量的光盘奖励）',def:10},
    {t:'num',k:'TIMETABLE_WEIGHT_OF_HEART',label:'爱心权重（偏向获取更多学生的好感度）',def:20},
    {t:'num',k:'TIMETABLE_WEIGHT_OF_LOCK',label:'未解锁房间权重（偏向解锁更多房间）',def:10},
    {t:'note',text:'固定教室列表（TIMETABLE_TASK）按天设置，M1b 提供可视化编辑。'}
  ],
  '悬赏通缉': [
    {t:'days',k:'WANTED_HIGHEST_LEVEL',
      cols:[{label:'地区',tip:'按悬赏通缉/指名手配的地点选择界面排序：1 = 高架公路，2 = 沙漠铁道，3 = 教室。'},
            {label:'关卡',tip:'-1 = 当前可扫荡的最后一个关卡，-2 = 倒数第二个关卡。'},
            {label:'次数',tip:'每次执行时的扫荡次数。-1 = 最大次数（扫荡弹窗中的 MAX 按钮），0 = 跳过。'}],
      days:[[[1,-1,-1,true]]]},
    {t:'note',text:'一个月有30天，如果在这里定义了30天每天刷什么，那么每天都会刷取不同的东西。如果定义了3天，那每三天一轮按照这个来刷取。如果只定义1天，那么每天都按照那个刷。'}
  ],
  '学园交流会': [
    {t:'switch',k:'EXCHANGE_EVENT_STATUS',label:'仅在 2 倍/3 倍奖励活动期间执行',def:true},
    {t:'days',k:'EXCHANGE_HIGHEST_LEVEL',
      cols:[{label:'学院',tip:'按学园交流会的学园选择界面排序：1 = 三一，2 = 格黑娜，3 = 千年。'},
            {label:'关卡',tip:'-1 = 当前可扫荡的最后一个关卡，-2 = 倒数第二个关卡。'},
            {label:'次数',tip:'每次执行时的扫荡次数。-1 = 最大次数，0 = 跳过。'}],
      days:[[[1,-1,-1,true]]]}
  ],
  '特殊任务': [
    {t:'switch',k:'SPEICAL_EVENT_STATUS',label:'仅在 2 倍/3 倍奖励活动期间执行',def:false},
    {t:'days',k:'SPECIAL_HIGHTEST_LEVEL',
      cols:[{label:'委托',tip:'按特殊委托的委托选择界面排序：1 = 据点防御，2 = 物品回收。'},
            {label:'关卡',tip:'-1 = 当前可扫荡的最后一个关卡，-2 = 倒数第二个关卡。'},
            {label:'次数',tip:'每次执行时的扫荡次数。-1 = 最大次数，0 = 跳过。'}],
      days:[[[1,-1,-1,true]]]}
  ],
  '一键扫荡': [
    {t:'switch',k:'DO_ONE_CLICK_RAID_ONLY_DURING_EVENT',label:'是否只在多倍率活动开启状态下执行',def:false},
    {t:'switch',k:'DO_ONE_CLICK_RAID_ONLY_DURING_NORMAL_TRIPLE',label:'仅在多倍率活动期间执行（普通）',def:false},
    {t:'switch',k:'DO_ONE_CLICK_RAID_ONLY_DURING_HARD_TRIPLE',label:'仅在多倍率活动期间执行（困难）',def:false},
    {t:'days',k:'ONE_CLICK_RAID',
      cols:[{label:'任务',tip:'点击一键快速战斗后，刷第几页的扫荡预设（任务几）。'},
            {label:'次数',tip:'每次执行时的扫荡次数。-1 = 最大次数，0 = 跳过。'}],
      days:[[[1,-1,true]]]},
    {t:'note',text:'一键扫荡功能，需要先自己勾选设置扫荡关卡 并 手动扫荡一次保存勾选结果。这里任务几就是点击一键快速战斗后，刷第几页的一件扫荡预设'}
  ],
  '商店': [
    {t:'switch',k:'SHOP_NORMAL_SWITCH',label:'普通商店购买开关',def:true},
    {t:'num',k:'SHOP_NORMAL_REFRESH_TIME',label:'刷新次数（0～3）',def:0,min:0,max:3},
    {t:'switch',k:'SHOP_NORMAL_BUYALL',label:'普通商店购买所有',def:false},
    {t:'switch',k:'SHOP_CONTEST_SWITCH',label:'竞技场商店购买开关',def:true},
    {t:'num',k:'SHOP_CONTEST_REFRESH_TIME',label:'刷新次数（0～3）',def:0,min:0,max:3},
    {t:'switch',k:'SHOP_CONTEST_BUYALL',label:'竞技场商店购买所有',def:false},
    {t:'shopgrid',k:'SHOP_NORMAL',label:'普通商店'},
    {t:'shopgrid',k:'SHOP_CONTEST',label:'竞技场商店'},
    {t:'note',text:'行 = 商店右侧物品的行，列 = 那一行从左到右的 4 个物品；勾选即购买。与官方 6 行 × 4 列一致。'}
  ],
  '购买体力': [
    {t:'num',k:'BUY_AP_MAX_PRICE',label:'体力单价的最大值（包含）',def:30},
    {t:'num',k:'BUY_AP_ADD_TIMES',label:'购买体力组数',def:1,tip:'BAAH 会点击加号，选中此数量的体力包后一次性购买。2 表示 240 AP。'},
    {t:'note',text:'如果你在每日流程中添加了一个或多个购买体力流程，每次执行脚本时都会进行一次或多次如下规则的判断以抉择是否购买。'}
  ]
};

function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
function tip(s) { return ' <span class="tip" title="' + esc(s) + '">ⓘ</span>'; }
function $(id) { return document.getElementById(id); }
function showModal(html) { $('modalSlot').innerHTML = '<div class="modal">' + html + '</div>'; $('overlay').classList.add('on'); }
function hideModal() { $('overlay').classList.remove('on'); }
function activeConfigName() { return app.configName || (app.list[0] && app.list[0].name) || ''; }
function toast(msg) { var el = $('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(function () { el.classList.remove('show'); }, 2200); }
function pipe() { return app.pipes[app.active]; }
function cfgv(k, d) { var v = (app.raw || {})[k]; return v === undefined || v === null ? d : v; }

/* ---------- 构建视图模型 ---------- */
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
  app.pipes = arr.map(function (p, i) {
    var names = p.TASK_PIPELINE || [];
    var onoff = p.TASK_ONOFF || [];
    return { name: '流程 ' + (i + 1), tasks: names.map(function (n, j) { return mkTask(n, onoff[j]); }) };
  });
  app.active = Math.min(Math.max(0, (g.ACTIVATE_IND | 0) || 0), app.pipes.length - 1);
}

/* ---------- 渲染：字段 ---------- */
function fieldHTML(f) {
  if (f.t === 'switch') return '<div class="field"><span class="lab">' + f.label + (f.tip ? tip(f.tip) : '') + '</span><label class="sw"><input type="checkbox" data-k="' + f.k + '" ' + (f.val ? 'checked' : '') + '><i></i></label></div>';
  if (f.t === 'num') return '<div class="field"><span class="lab">' + f.label + (f.tip ? tip(f.tip) : '') + '</span><input class="num" type="number" data-k="' + f.k + '" value="' + f.val + '"' + (f.min != null ? ' min="' + f.min + '"' : '') + (f.max != null ? ' max="' + f.max + '"' : '') + '></div>';
  if (f.t === 'note') return '<p class="' + (f.t.split(' ')[1] === 'warn' ? 'note warn' : 'note') + '">' + f.text + '</p>';
  if (f.t === 'group') return '<div class="subgroup"><div class="subgroup-hd">' + f.title + '</div>' + f.fields.map(fieldHTML).join('') + '</div>';
  if (f.t === 'days') return daysHTML(f);
  if (f.t === 'shopgrid') return shopGridHTML(f);
  return '';
}
function daysHTML(f) {
  var h = '<div class="days">';
  f.days.forEach(function (rows, di) {
    h += '<div class="day-block"><div class="day-hd"><b>第 ' + (di + 1) + ' 天</b><span>' +
      '<button class="btn ghost tiny" data-a="day:add" data-k="' + f.k + '">＋ 添加关卡</button>' +
      (f.days.length > 1 ? '<button class="btn ghost tiny" data-a="day:del" data-k="' + f.k + '" data-di="' + di + '">删除这天</button>' : '') +
      '</span></div>';
    h += '<table class="rows"><thead><tr><th style="width:38px">启用</th>';
    f.cols.forEach(function (c) { h += '<th>' + c.label + (c.tip ? tip(c.tip) : '') + '</th>'; });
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
  h += '<button class="btn ghost tiny" data-a="day:new" data-k="' + f.k + '">＋ 添加一天</button></div>';
  return h;
}
function shopGridHTML(f) {
  var data = cfgv(f.k, null);
  var h = '<div class="subgroup"><div class="subgroup-hd">' + f.label +
    '<span style="margin-left:auto;display:flex;gap:6px">' +
    '<button class="btn tiny" data-a="shop:all" data-k="' + f.k + '" data-v="1">全选</button>' +
    '<button class="btn tiny ghost" data-a="shop:all" data-k="' + f.k + '" data-v="0">全不选</button></span></div>' +
    '<div class="shop-grid">';
  for (var r = 0; r < 6; r++) {
    h += '<div class="shop-row"><span class="rowlab">行 ' + (r + 1) + '</span>';
    for (var c = 0; c < 4; c++) {
      var cell = (Array.isArray(data) && Array.isArray(data[r]) && data[r][c]) || [c + 1, false];
      h += '<label class="shop-cell"><input type="checkbox" data-shop="' + f.k + '" data-r="' + r + '" data-c="' + c +
        '" data-col="' + cell[0] + '" ' + (cell[1] ? 'checked' : '') + '>列 ' + (c + 1) + '</label>';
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
function statusText(s) { return s === 'run' ? '执行中…' : s === 'done' ? '完成' : s === 'stop' ? '已中断' : '待执行'; }
function cardHTML(t, idx) {
  var has = t.fields && t.fields.length > 0;
  return '<div class="task ' + (t.on ? '' : 'off') + ' ' + (t.open ? 'open' : '') + ' ' + (t.status === 'run' ? 'run' : '') + '" data-i="' + idx + '" draggable="true">' +
    '<div class="task-hd"><span class="drag">⠿</span>' +
      '<label data-a="task:toggle" data-i="' + idx + '"><input type="checkbox" ' + (t.on ? 'checked' : '') + '></label>' +
      '<span class="task-ico">' + t.icon + '</span><span class="task-name">' + esc(t.name) + '</span>' +
      '<span class="pill" data-s="' + t.status + '">' + statusText(t.status) + '</span>' +
      (has ? '<span class="chevron">▶</span>' : '') + '</div>' +
    (has ? '<div class="task-body"><div class="task-body-in"><div class="task-body-pad">' + t.fields.map(fieldHTML).join('') + '</div></div></div>' : '') +
  '</div>';
}

var LIB = ['登录游戏','清momotalk','咖啡馆','课程表','社团','商店','购买体力','悬赏通缉','特殊任务','学园交流会','战术考试','战术大赛','困难关卡','普通关卡','活动关卡','总力战','大决战','每日任务','邮件','一键扫荡','制造','挑战任务','活动一览','战斗通行证','长期签到','自定义任务'];
function renderAddMenu() {
  var m = $('addMenu'); if (!m) return;
  m.innerHTML = LIB.map(function (n) { return '<button data-a="task:add" data-n="' + n + '">' + (ICONS[n] || '•') + ' ' + n + '</button>'; }).join('');
}

/* ---------- 渲染：首页 ---------- */
function renderHome() {
  var cards = app.list.map(function (c) {
    return '<div class="cfg"><h3>' + esc(c.name) + '</h3>' +
      '<div class="meta">' + esc(c.server || '?') + ' · ' + (c.pipelines || 0) + ' 个任务列表 · ' + (c.updated || '') + '</div>' +
      '<div class="ops"><button class="btn tiny primary" data-a="cfg:open" data-n="' + esc(c.name) + '">进入</button>' +
      '<button class="btn tiny" data-a="cfg:copy" data-n="' + esc(c.name) + '">复制</button>' +
      '<button class="btn tiny danger-b" data-a="cfg:del" data-n="' + esc(c.name) + '">删除</button>' +
      '<button class="btn tiny ghost" data-a="cfg:browse" data-n="' + esc(c.name) + '">查看 JSON</button></div></div>';
  }).join('');
  $('view-home').innerHTML =
    '<div class="home-wrap"><div class="home-main">' +
      '<div class="view-title"><h2>配置</h2><span class="chip">' + app.list.length + ' 个</span><div class="spacer"></div>' +
        '<span class="chip">BAAH ' + esc(app.version) + '</span>' +
        '<button class="btn primary" data-a="cfg:new">＋ 新建配置</button></div>' +
      '<div class="warn-box"><b>BAAH 使用前提（很重要，先看这里）</b>' +
        '<ul><li>模拟器分辨率请设置为 <b>1280×720、240 DPI</b>，最好关闭网络桥接功能</li>' +
        '<li>游戏内：设置 → 游戏 → <b>技能动画</b> → 关</li>' +
        '<li>游戏内：设置 → 图像 → <b>战斗时上下黑边</b> → 关</li>' +
        '<li>PC 端：BAAH 需以管理员运行，关闭键盘按键 UI 提示，16:9 窗口化运行，长按 Esc 中断脚本</li></ul></div>' +
      '<div class="cfg-grid">' + cards + '</div>' +
      '<div class="banner"><span>💡</span><div>可以新建 / 复制 / 删除配置；「开始任务」会真正启动 BAAH，请先确认模拟器已启动。</div></div>' +
    '</div>' +
    '<aside class="card about-card"><h3>关于</h3>' +
      '<p><b>ArisDock</b> 是 BAAH 的配置与启动外壳：读 <span class="muted">BAAH_CONFIGS/*.json</span>，写回前自动备份，未知字段原样保留。</p>' +
      '<p class="fine">BAAH 目录：' + esc(app.baah) + '</p>' +
      '<p class="fine">版本：' + esc(app.version) + ' · 非官方外壳</p>' +
      '<div class="links"><a href="https://github.com/BlueArchiveArisHelper/BAAH" target="_blank">BAAH 仓库</a></div></aside>' +
    '</div>';
}

/* ---------- 渲染：首次安装 ---------- */
function renderSetup() {
  var chans = [
    { id: 'github', name: 'GitHub Releases', desc: '自动下载完整包并解压（约 170 MB），需要能访问 GitHub。', a: 'setup:download', b: '下载并安装' },
    { id: 'mirror', name: 'Mirror酱（CDK）', desc: 'BAAH 自带更新器使用 Mirror酱；首次安装需要先有 BAAH。', a: 'setup:mirror', b: '怎么用' },
    { id: 'website', name: '官方下载页', desc: '打开官网下载页，手动下载后解压，再回来指定目录。', a: 'setup:website', b: '打开下载页' }
  ];
  $('view-setup').innerHTML =
    '<div class="view-title"><h2>准备 BAAH</h2><span class="chip">未检测到 BAAH</span>' +
      '<span class="spacer"></span><button class="btn" data-a="setup:relocate">手动指定已有目录</button></div>' +
    '<div class="warn-box"><b>ArisDock 只是外壳，需要 BAAH 本体</b><ul>' +
      '<li>BAAH 解压即用（BAAH.exe + _internal + BAAH_CONFIGS）</li>' +
      '<li>ArisDock 不会修改 BAAH，只读写配置并调用它</li>' +
      '<li>选一个下载渠道，或跳到「手动指定已有目录」</li></ul></div>' +
    '<div class="cfg-grid">' + chans.map(function (c) {
      return '<div class="cfg"><h3>' + c.name + '</h3><div class="meta">' + c.desc + '</div>' +
        '<div class="ops"><button class="btn tiny primary" data-a="' + c.a + '">' + c.b + '</button></div></div>';
    }).join('') + '</div>' +
    '<div class="card" style="margin-top:16px"><h3>下载到</h3>' +
      '<div class="field"><span class="lab">安装目录</span><input class="txt" id="setupTarget" value="D:/ArisDock/BAAH"></div>' +
      '<div class="field"><span class="lab">GitHub 自动安装</span><button class="btn primary" data-a="setup:download">开始下载</button></div>' +
      '<div style="height:6px;background:var(--soft2);border-radius:3px;margin:10px 0 6px;overflow:hidden">' +
        '<div id="dlFill" style="height:100%;width:0;background:var(--accent);transition:width .3s"></div></div>' +
      '<div class="hint" id="dlStatus">等待开始</div></div>' +
    '<div class="card" style="margin-top:16px"><h3>已经有 BAAH</h3>' +
      '<div class="field"><span class="lab">BAAH 目录（含 BAAH_CONFIGS）</span><input class="txt" id="setupPath" value="E:/BAAH"></div>' +
      '<div class="field"><span class="lab"></span><button class="btn" data-a="setup:locate">连接这个目录</button></div></div>';
}
function loadHistory() {
  var box = $('logHist'); if (!box) return;
  if ($('log')) $('log').classList.add('hidden');
  box.classList.remove('hidden');
  box.innerHTML = '<div class="desc" style="padding:8px 4px">加载历史记录…</div>';
  fetch('/api/history').then(function (r) { return r.json(); }).then(function (d) {
    var items = d.items || [];
    if (!items.length) { box.innerHTML = '<div class="log-empty">暂无历史记录</div>'; return; }
    box.innerHTML = '<div class="hist-list">' + items.map(function (it) {
      return '<button class="hist-item" data-a="history:open" data-n="' + esc(it.name) + '">' +
        '<span>' + esc(it.name) + '</span><span class="muted">' + esc(it.time) + ' · ' + Math.round(it.size / 1024) + ' KB</span></button>';
    }).join('') + '</div>';
  }).catch(function () { box.innerHTML = '<div class="log-empty">读取失败</div>'; });
}
function openHistoryFile(name) {
  var box = $('logHist'); if (!box) return;
  fetch('/api/history/file?file=' + encodeURIComponent(name)).then(function (r) { return r.json(); }).then(function (d) {
    if (d.error) { box.innerHTML = '<div class="log-empty">' + esc(d.error) + '</div>'; return; }
    box.innerHTML = '<div class="hist-head"><button class="btn tiny" data-a="history:back">← 列表</button><span class="muted">' + esc(d.name) + '</span></div>' +
      '<pre class="hist-pre">' + esc(d.text) + '</pre>';
  });
}
function pollDownload() {
  fetch('/api/baah/download/status').then(function (r) { return r.json(); }).then(function (s) {
    var fill = $('dlFill'), txt = $('dlStatus');
    if (!fill || !txt) return;
    var pct = s.total ? Math.min(100, Math.round(s.got / s.total * 100)) : 0;
    var mb = function (n) { return (n / 1048576).toFixed(1) + ' MB'; };
    fill.style.width = pct + '%';
    txt.textContent = s.phase === 'download'
      ? '下载中 ' + mb(s.got) + ' / ' + (s.total ? mb(s.total) : '?') + '（' + pct + '%）'
      : s.phase === 'extract' ? '解压中…'
      : s.phase === 'done' ? '完成：' + s.baah
      : s.phase === 'error' ? '失败：' + s.error : s.phase;
    if (s.running) { setTimeout(pollDownload, 700); return; }
    if (s.phase === 'done' && s.baah) {
      fetch('/api/baah/locate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: s.baah }) })
        .then(function (r) { return r.json(); })
        .then(function (d) { if (d.ok) { toast('BAAH 已就绪'); loadList(); } else toast('识别失败：' + d.error); });
    }
  }).catch(function () { setTimeout(pollDownload, 1200); });
}

/* ---------- 渲染：编辑 ---------- */
function renderEdit() {
  var tabs = app.pipes.map(function (p, i) {
    return '<button class="pipe ' + (i === app.active ? 'on' : '') + '" data-a="pipe:sel" data-i="' + i + '"><span class="dot"></span>' + esc(p.name) + '</button>';
  }).join('');
  var tasks = pipe().tasks.map(cardHTML).join('');
  $('view-edit').innerHTML =
    '<button class="back" data-a="nav:home">← 返回配置列表</button>' +
    '<div class="edit-head"><h2>' + esc(app.configName) + '</h2>' +
      '<span class="chip">' + esc(app.raw.SERVER_TYPE || '') + '</span>' +
      '<span class="chip">BAAH ' + esc(app.version) + '</span></div>' +
    '<div class="pipe-tabs">' + tabs +
      '<button class="pipe add" data-a="pipe:add" title="添加流程">＋</button>' +
      (app.pipes.length > 1 ? '<button class="btn tiny danger-b" data-a="pipe:del">删除本流程</button>' : '') +
      '<span class="muted" style="font-size:12px;margin-left:6px">只有高亮的一条会被 BAAH 执行（TASK_ORDER_GROUP.ACTIVATE_IND）</span></div>' +
    '<div class="edit-grid"><div class="tasks-pane">' + tasks + '</div>' +
      '<aside class="rail">' +
        '<div class="card conn-card"><h3><span class="dot" id="connDot"></span><span>ADB 由 BAAH 连接</span>' +
          '<span style="margin-left:auto"><span class="chip">运行时检查</span></span></h3>' +
          '<div class="hint" style="margin:0 0 4px">区服：' + esc(app.raw.SERVER_TYPE || '') + '</div>' +
          '<div class="hint" style="margin:0 0 4px">模拟器：' + esc((app.raw.TARGET_EMULATOR_PATH || '').split(/[\\/]/).pop() || '未设置') + '</div>' +
          '<div class="hint" style="margin:0 0 10px">ADB：' + esc(app.raw.TARGET_IP_PATH || '') + ':' + esc(app.raw.TARGET_PORT || '') + '</div>' +
          '<button class="btn tiny" data-a="nav:settings">连接与模拟器设置</button></div>' +
        '<div class="card logcard"><div class="log-head"><div class="log-tabs"><button class="on" data-a="logtab:run">运行日志</button><button data-a="logtab:hist">历史记录</button></div>' +
          '<span style="margin-left:auto;display:flex;gap:4px"><button class="btn tiny ghost" data-a="log:clear">清空</button><button class="btn tiny ghost" data-a="log:fold">折叠</button></span></div>' +
          '<div id="log"></div><div id="logHist" class="hidden"><div class="log-empty">暂无历史记录</div></div></div>' +
      '</aside></div>';
  renderAddMenu();
  log('已读取 ' + app.configName + '.json（' + pipe().tasks.length + ' 个任务，' + app.pipes.length + ' 个流程）', 'ac');
  updateCount();
}

/* ---------- 渲染：设置 ---------- */
function rowLabel(l, t) { return '<span class="lab">' + l + (t ? tip(t) : '') + '</span>'; }
function swRow(k, label, def) { return '<div class="field">' + rowLabel(label) + '<label class="sw"><input type="checkbox" data-k="' + k + '" ' + (cfgv(k, def) ? 'checked' : '') + '><i></i></label></div>'; }
function numRow(k, label, def, step, min, max) { return '<div class="field">' + rowLabel(label) + '<input class="num" type="number" data-k="' + k + '" value="' + cfgv(k, def) + '"' + (step ? ' step="' + step + '"' : '') + (min != null ? ' min="' + min + '"' : '') + (max != null ? ' max="' + max + '"' : '') + '></div>'; }
function txtRow(k, label, def, w) { return '<div class="field">' + rowLabel(label) + '<input class="txt" data-k="' + k + '" value="' + esc(cfgv(k, def)) + '"' + (w ? ' style="max-width:' + w + 'px"' : '') + '></div>'; }
function selRow(k, label, opts, num) { var cur = String(cfgv(k, '')); return '<div class="field">' + rowLabel(label) + '<select class="sel" data-k="' + k + '"' + (num ? ' data-num="1"' : '') + '>' + opts.map(function (o) { return '<option value="' + o[0] + '" ' + (String(o[0]) === cur ? 'selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>'; }
function radioRow(k, label, opts) { var cur = String(cfgv(k, '')); return '<div class="field" style="align-items:flex-start">' + rowLabel(label) + '<div class="radio-row" style="padding:0;justify-content:flex-end;max-width:70%">' + opts.map(function (o) { return '<label><input type="radio" name="r_' + k + '" data-k="' + k + '" value="' + o[0] + '" ' + (String(o[0]) === cur ? 'checked' : '') + '> ' + o[1] + '</label>'; }).join('') + '</div></div>'; }

function renderSettings() {
  var secA = '<div class="sec"><div class="sec-hd">语言</div><div class="lang-grid">' +
    ['系统', '简体中文', 'English', '日本語'].map(function (l) { return '<button class="' + (l === '简体中文' ? 'on' : '') + '" data-a="noop">' + l + '</button>'; }).join('') +
    '</div><div class="desc">界面语言将在 M2 接入 BAAH 的 DATA/i18n。</div></div>' +
    '<div class="sec"><div class="sec-hd">主题</div><div class="theme-grid">' +
    ['系统', '浅色', '深色'].map(function (x) { return '<button class="' + (x === (app.theme === 'dark' ? '深色' : '浅色') ? 'on' : '') + '" data-a="theme" data-v="' + x + '">' + x + '</button>'; }).join('') + '</div></div>' +
    '<div class="sec"><div class="sec-hd">强调色</div><div class="swatches">' + ACCENTS.map(function (a) { return '<button class="swatch ' + (a.id === app.accent ? 'on' : '') + '" data-a="accent" data-v="' + a.id + '"><i style="background:' + a.c + '"></i>' + a.name + '</button>'; }).join('') + '</div></div>' +
    '<div class="sec"><div class="sec-hd">背景图片</div>' +
      '<div class="field"><span class="lab">图片</span><span>' +
        '<button class="btn tiny" data-a="bg:pick">选择背景图片</button> ' +
        '<button class="btn tiny ghost" data-a="bg:clear">移除背景</button></span></div>' +
      '<div class="field"><span class="lab">背景不透明度</span><span style="display:flex;align-items:center;gap:10px">' +
        '<input type="range" min="20" max="100" id="bgOpacity" value="' + app.settings.background_opacity + '" style="width:200px;accent-color:var(--accent)">' +
        '<span class="chip" id="opCity">' + app.settings.background_opacity + '%</span></span></div>' +
      '<div class="desc">背景图存到 ArisDock/data/background.bin，不写进 BAAH 配置。</div></div>';
  var secConn = '<div class="sec"><div class="sec-hd">服务器配置</div>' + radioRow('SERVER_TYPE', '区服', SERVER_LABELS) + '</div>' +
    '<div class="sec"><div class="sec-hd">模拟器 / 游戏程序配置</div>' + txtRow('TARGET_EMULATOR_PATH', '模拟器路径', '') +
      numRow('WAIT_SEC_AFTER_EMULATOR_START', '启动模拟器/游戏程序后等待完全启动的时间(秒)', 30) +
      numRow('GAME_LOGIN_TIMEOUT', '登录游戏超时时间（秒）', 600) +
      numRow('MAX_RESTART_EMULATOR_TIMES', '登录超时后模拟器/游戏程序最多重启次数，0为不重启', 0) +
      swRow('BIG_UPDATE', '大版本更新时更新游戏包体（实验性功能）', false) +
      swRow('ADB_DISABLE_AUTO_DISCONNECT', '禁用ADB自动断开连接，适用于实体机/Shizuku/AVD', false) + '</div>' +
    '<div class="sec"><div class="sec-hd">连接（ADB）</div>' + txtRow('TARGET_IP_PATH', 'ADB IP', '127.0.0.1', 220) +
      numRow('TARGET_PORT', 'ADB端口', 16384) +
      swRow('ADB_DIRECT_USE_SERIAL_NUMBER', '直接使用序列号连接模拟器', false) +
      txtRow('ADB_SEIAL_NUMBER', '模拟器序列号，如emulator-5554', 'emulator-5554', 240) +
      txtRow('ADB_PATH', 'ADB路径', './tools/adb/adb.exe') + '</div>' +
    '<div class="sec"><div class="sec-hd">运行结束后</div>' +
      swRow('CLOSE_EMULATOR_FINISH', '运行结束后关闭模拟器/游戏程序', false) +
      swRow('CLOSE_EMULATOR_ERROR', '即使发生错误，也关闭', false) +
      swRow('CLOSE_GAME_FINISH', '运行结束后关闭模拟器内游戏', false) +
      swRow('CLOSE_BAAH_FINISH', '运行结束后关闭BAAH', false) + '</div>';
  var secNoti = '<div class="sec"><div class="sec-hd">通知</div>' +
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
  var secGen = '<div class="sec"><div class="sec-hd">其他设置</div>' +
      numRow('TIME_AFTER_CLICK', '点击后等待时间', 0.7, 0.1) +
      numRow('RUN_UNTIL_TRY_TIMES', '循环尝试次数', 9) +
      numRow('RUN_UNTIL_WAIT_TIME', '循环等待时间', 0.6, 0.1) +
      numRow('RESPOND_Y', '滑动触发距离', 40) +
      swRow('LOCK_SERVER_TO_RESPOND_Y', '与区服绑定(40)', true) +
      selRow('SCREENSHOT_METHOD', '截图模式', [['pipe', 'pipe'], ['png', 'png']], false) +
      swRow('ENABLE_169_COMPATIBILITY_MODE', '是否开启16:9通用画面比例兼容模式（实验性）', false) +
      txtRow('ARIA2_PATH', 'Aria2路径', './tools/aria2/aria2c.exe') + '</div>';
  var secAbout = '<div class="sec"><div class="sec-hd">ArisDock</div>' +
      '<p class="desc">BAAH 的轻量外壳：只读写配置文件并调用 BAAH 本体，不改 BAAH 一行代码。</p>' +
      '<div class="field"><span class="lab">BAAH 目录</span><span class="chip">' + esc(app.baah) + '</span></div>' +
      '<div class="field"><span class="lab">BAAH 版本</span><span><span class="chip accent">' + esc(app.version) + '</span> <span class="muted" style="font-size:12px">运行时读取</span></span></div>' +
      '<div class="field"><span class="lab">打开 BAAH 原界面</span><button class="btn tiny" data-a="tool:open">打开</button></div></div>' +
    '<div class="sec"><div class="sec-hd">关于 BAAH</div><p class="desc">碧蓝档案爱丽丝助手（BAAH），MIT 许可，支持国际服 / 日服 / 国服 / B服 / Steam / PC。</p>' +
      '<div class="links"><a href="https://github.com/BlueArchiveArisHelper/BAAH" target="_blank">GitHub</a>　<a href="https://baah.sanmusen.top/" target="_blank">官网</a></div></div>' +
    '<div class="sec"><div class="sec-hd">ArisDock 更新（GitHub）</div>' +
      '<div class="field"><span class="lab">当前版本</span><span class="chip">v' + esc(app.appVersion || '') + '</span></div>' +
      '<div class="field"><span class="lab">更新仓库（owner/repo）</span><input class="txt" id="updateRepo" value="' + esc(app.settings.update_repo || '') + '" placeholder="例如 yourname/ArisDock"></div>' +
      '<div class="field"><span class="lab"></span><span><button class="btn tiny" data-a="update:save-repo">保存仓库</button> ' +
        '<button class="btn tiny solid" data-a="update:check-arisdock">检查更新</button></span></div>' +
      '<div class="hint" id="arisdockUpdate">未检查。ArisDock 用 GitHub Releases 独立更新，不走 BAAH 的 Mirror酱。</div></div>' +
    '<div class="sec"><div class="sec-hd">BAAH 更新（BAAH 自带）</div>' +
      '<div class="field"><span class="lab">当前 BAAH</span><span class="chip">' + esc(app.version || '') + '</span></div>' +
      '<div class="desc">BAAH 走它自己的更新器（Mirror酱 / GitHub 补丁），ArisDock 不代替它更新，只提供入口。</div>' +
      '<div class="field"><span class="lab">打开 BAAH 更新器</span><button class="btn tiny" data-a="update:updater">BAAH_UPDATE.exe</button></div>' +
      '<div class="field"><span class="lab">打开 BAAH 目录</span><button class="btn tiny" data-a="update:dir">打开目录</button></div>' +
      '<div class="field"><span class="lab">Releases 页面</span><a class="btn tiny" href="https://github.com/BlueArchiveArisHelper/BAAH/releases" target="_blank">打开</a></div></div>';

  $('view-settings').innerHTML = '<div class="view-title"><h2>设置</h2><span class="chip">ArisDock</span>' +
    '<span class="spacer"></span><button class="btn primary" data-a="save">保存设置</button>' +
    '<button class="btn" data-a="nav:edit">← 返回当前配置 · ' + esc(app.configName || '') + '</button></div>' +
    '<div class="settings-wrap"><aside class="side-nav">' +
      '<div class="nav-group">全局（界面）</div>' +
      '<button data-a="set:jump" data-v="appearance"><span class="ic">🎨</span>外观</button>' +
      '<button data-a="set:jump" data-v="about"><span class="ic">ℹ️</span>关于</button>' +
      '<div class="nav-group">当前配置 · ' + esc(app.configName || '') + '</div>' +
      '<button data-a="set:jump" data-v="conn"><span class="ic">🔌</span>连接与模拟器</button>' +
      '<button data-a="set:jump" data-v="notify"><span class="ic">🔔</span>通知</button>' +
      '<button data-a="set:jump" data-v="general"><span class="ic">🧰</span>通用</button></aside>' +
    '<div class="settings-main">' +
      '<section id="sec-appearance"><h3 class="sec-title">外观 <span class="badge-scope">所有配置共用</span></h3>' + secA + '</section>' +
      '<section id="sec-conn"><h3 class="sec-title">连接与模拟器 <span class="badge-scope cur">当前配置</span></h3>' + secConn + '</section>' +
      '<section id="sec-notify"><h3 class="sec-title">通知 <span class="badge-scope cur">当前配置</span></h3>' + secNoti + '</section>' +
      '<section id="sec-general"><h3 class="sec-title">通用 <span class="badge-scope cur">当前配置</span></h3>' + secGen + '</section>' +
      '<section id="sec-about"><h3 class="sec-title">关于 <span class="badge-scope">全局</span></h3>' + secAbout + '</section>' +
    '</div></div>';
}

/* ---------- 工具页 ---------- */
function renderTools() {
  var quick = ['清momotalk', '主线剧情', '主线剧情第二部', '短篇剧情', '支线剧情', '挑战任务', '普通推图', '困难推图', '推活动关卡剧情和推图', '活动一览'];
  var files = { button: ['BUTTON_COLLECT', 'BUTTON_CONFIRMB', 'BUTTON_JUMP'], page: ['PAGE_HOME', 'PAGE_CAFE', 'PAGE_SHOP'], popup: ['POPUP_NOTICE', 'POPUP_TASK_INFO'] };
  var list = files[app.tools.picType] || files.button;
  $('view-tools').innerHTML = '<div class="view-title"><h2>小工具</h2><span class="chip">与日常同级</span><span class="spacer"></span>' +
      '<button class="btn" data-a="nav:edit">← 返回当前配置</button></div>' +
    '<div class="desc">走 BAAH 的本机能力：截图 / ADB / 亮度 / 图片识别测试；快速调用会建一个临时配置，只跑选中的任务。</div>' +
    '<div class="card" style="margin-bottom:16px"><h3>快速调用（只跑这一个任务）</h3><div class="quick-grid">' +
      quick.map(function (n) { return '<button data-a="tool:task" data-n="' + n + '">' + n + '</button>'; }).join('') + '</div>' +
      '<div class="desc">对应 BAAH 官方的快速调用：临时配置只含这一个任务，结束后自动删除。</div></div>' +
    '<div class="card" style="margin-bottom:16px"><h3>调试</h3>' +
      '<div class="tool-row"><button class="btn" data-a="tool:shot">截图</button><button class="btn danger-b" data-a="tool:adb">重启ADB服务</button></div>' +
      '<div class="tool-row"><span class="muted" style="font-size:13px">图片识别测试</span>' +
        '<select class="sel" id="picType">' + ['button', 'page', 'popup'].map(function (k) { return '<option value="' + k + '" ' + (app.tools.picType === k ? 'selected' : '') + '>' + k + '</option>'; }).join('') + '</select>' +
        '<select class="sel" id="picFile">' + list.map(function (n) { return '<option ' + (app.tools.picFile === n ? 'selected' : '') + '>' + n + '</option>'; }).join('') + '</select>' +
        '<button class="btn tiny solid" data-a="tool:go">GO!</button></div>' +
      '<div class="tool-row"><button class="btn" data-a="tool:bright">查询亮度</button><span class="muted" style="font-size:13px">亮度</span>' +
        '<input class="num" type="number" id="brightNum" value="' + app.tools.brightness + '"><button class="btn" data-a="tool:setbright">设置亮度</button></div>' +
      '<div class="tool-row"><button class="btn" data-a="tool:pcmode">' + (app.tools.pcmode ? '退出加速器截图模式' : '进入加速器截图模式') + '</button></div></div>' +
    '<div class="card"><h3>其他</h3><div class="tool-row"><button class="btn" data-a="tool:open">打开 BAAH 原界面</button><button class="btn" data-a="tool:dir">打开 BAAH 目录</button></div></div>' +
    '<div class="card" id="toolOut" style="margin-top:16px"><h3>输出</h3><div class="desc">截图 / 识别结果会显示在这里。</div></div>';
  if (app.tools.picFile) { var s = $('picFile'); }
}

/* ---------- 导航 ---------- */
var ACCENTS = [['green','宝石绿','#10b981'],['orange','熔岩橙','#f97316'],['metal','钛金属','#64748b'],['cyan','影青色','#14b8a6'],['pink','流金粉','#ec4899'],['purple','丹霞紫','#a855f7'],['blue','深海蓝','#2563eb'],['gray','寒武岩灰','#475569'],['pearl','珍珠白','#94a3b8']].map(function (a) { return { id: a[0], name: a[1], c: a[2] }; });

function saveSettings(patch) {
  app.settings = Object.assign({}, app.settings, patch || {});
  fetch('/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ patch: patch || {} }) }).catch(function () {});
}
function applyBackground() {
  var s = app.settings;
  if (s.background && s.background !== 'none') {
    var a = 1 - (Number(s.background_opacity) || 83) / 100;
    var shade = app.theme === 'dark' ? 'rgba(10,16,26,' + a + ')' : 'rgba(238,243,250,' + a + ')';
    document.body.style.backgroundImage = 'linear-gradient(' + shade + ',' + shade + '), url(/api/background?v=' + (s.background_ts || 0) + ')';
    document.body.style.backgroundSize = 'cover';
    document.body.style.backgroundPosition = 'center';
  } else {
    document.body.style.backgroundImage = '';
  }
}
function loadSettings() {
  return fetch('/api/settings').then(function (r) { return r.json(); }).then(function (d) {
    app.settings = Object.assign(app.settings, d || {});
    app.theme = app.settings.theme || 'light';
    app.accent = app.settings.accent || 'blue';
    applyTheme(); applyAccent(); applyBackground();
    Array.prototype.forEach.call(document.querySelectorAll('#langSeg button'), function (b) {
      b.classList.toggle('on', b.dataset.a === 'lang:' + app.settings.language);
    });
  }).catch(function () {});
}
function applyAccent() { var a = ACCENTS.filter(function (x) { return x.id === app.accent; })[0] || ACCENTS[6]; document.documentElement.style.setProperty('--accent', a.c); }
function applyTheme() { document.documentElement.dataset.theme = app.theme; }
function go(view) {
  app.view = view;
  ['home', 'edit', 'tools', 'settings', 'setup'].forEach(function (v) { $('view-' + v).classList.toggle('on', v === view); });
  $('actionbar').classList.toggle('on', view === 'edit');
  if (view === 'home') renderHome();
  if (view === 'edit') renderEdit();
  if (view === 'tools') renderTools();
  if (view === 'settings') renderSettings();
  if (view === 'setup') renderSetup();
  updateCrumb();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function updateCrumb() {
  var parts = ['<button class="back" data-a="nav:home" style="margin:0">首页</button>'];
  if (app.view === 'edit') parts.push('<span>/</span><b>' + esc(app.configName) + '</b>');
  if (app.view === 'settings') parts.push('<span>/</span><b>设置</b>');
  if (app.view === 'tools') parts.push('<span>/</span><b>小工具</b>');
  if (app.view === 'setup') parts.push('<span>/</span><b>准备 BAAH</b>');
  $('crumb').innerHTML = parts.join(' ');
}

/* ---------- 日志 ---------- */
var LOGS = [];
function log(msg, cls) {
  var now = new Date();
  var t = [now.getHours(), now.getMinutes(), now.getSeconds()].map(function (n) { return String(n).padStart(2, '0'); }).join(':');
  LOGS.push({ t: t, msg: msg, cls: cls || '' });
  var el = $('log'); if (!el) return;
  var d = document.createElement('div'); d.className = 'ln';
  d.innerHTML = '<span class="t">' + t + '</span> ' + (cls ? '<span class="' + cls + '">' : '') + esc(msg) + (cls ? '</span>' : '');
  el.appendChild(d); el.scrollTop = el.scrollHeight;
}

/* ---------- 读取 / 保存 ---------- */
function loadList() {
  return fetch('/api/configs').then(function (r) { return r.json(); }).then(function (d) {
    if (d.error) { toast('读取失败：' + d.error); return; }
    app.found = d.found !== false;
    app.list = d.configs || []; app.version = d.version; app.baah = d.baah; app.appVersion = d.app_version || '';
    if (!app.found) { go('setup'); return; }
    renderHome();
  }).catch(function (e) { toast('无法连接本地服务：' + e); });
}
function openConfig(name) {
  return fetch('/api/config/' + encodeURIComponent(name)).then(function (r) { return r.json(); }).then(function (d) {
    if (d.error) { toast('读取失败：' + d.error); return; }
    app.raw = d.data; app.configName = name; buildPipes(d.data); LOGS = []; go('edit');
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
  if (!app.configName) { toast('没有打开的配置'); return; }
  var patch = collectPatch();
  patch.TASK_ORDER_GROUP = {
    ALL_PIPELINES: app.pipes.map(function (p) { return { TASK_PIPELINE: p.tasks.map(function (t) { return t.name; }), TASK_ONOFF: p.tasks.map(function (t) { return !!t.on; }) }; }),
    ACTIVATE_IND: app.active
  };
  fetch('/api/config/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: app.configName, patch: patch }) })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d.error) { toast('保存失败：' + d.error); log('保存失败：' + d.error, 'er'); return; }
      var bak = (d.backup || '').split(/[\\/]/).pop();
      toast('已保存 · 备份 ' + bak);
      log('已保存 ' + app.configName + '.json（备份 ' + bak + '）', 'ok');
      return fetch('/api/config/' + encodeURIComponent(app.configName)).then(function (r) { return r.json(); }).then(function (x) {
        if (x.error) return;
        app.raw = x.data; buildPipes(x.data);
        if (app.view === 'edit') renderEdit(); else if (app.view === 'settings') renderSettings();
      });
    }).catch(function (e) { toast('保存失败：' + e); });
}

/* ---------- 事件 ---------- */
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-a]'); if (!b) return;
  var a = b.dataset.a;
  if (a === 'nav:home') go('home');
  else if (a === 'nav:edit') { if (app.raw) go('edit'); else toast('先从首页进入一个配置'); }
  else if (a === 'nav:tools') go('tools');
  else if (a === 'nav:settings') { if (!app.raw) { toast('先从首页进入一个配置'); return; } go('settings'); }
  else if (a === 'cfg:open') openConfig(b.dataset.n);
  else if (a === 'cfg:browse') { window.open('/api/config/' + encodeURIComponent(b.dataset.n), '_blank'); }
  else if (a === 'modal:close') { hideModal(); }
  else if (a === 'cfg:new') {
    var srv = SERVER_LABELS.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('');
    var srcs = app.list.map(function (c) { return '<option>' + esc(c.name) + '</option>'; }).join('');
    showModal('<h3>新建配置</h3><div class="muted">会新建 BAAH_CONFIGS/名称.json</div>' +
      '<div class="row"><label>名称</label><input class="txt" id="newCfgName" style="max-width:240px" placeholder="例如：小号日常"></div>' +
      '<div class="row"><label>区服</label><select class="sel" id="newCfgServer" style="max-width:260px">' + srv + '</select></div>' +
      '<div class="row"><label>模板</label><select class="sel" id="newCfgTpl" style="max-width:260px">' +
        '<option value="default">默认日常（13 个任务）</option><option value="empty">空白配置</option><option value="copy">复制现有配置</option></select></div>' +
      '<div class="row"><label>复制来源</label><select class="sel" id="newCfgSrc" style="max-width:260px">' + srcs + '</select></div>' +
      '<div class="foot"><button class="btn" data-a="modal:close">取消</button><button class="btn primary" data-a="cfg:create">创建</button></div>');
  }
  else if (a === 'cfg:create') {
    var name = ($('newCfgName') || {}).value || '';
    var server = ($('newCfgServer') || {}).value || 'CN';
    var tpl = ($('newCfgTpl') || {}).value || 'default';
    var src = ($('newCfgSrc') || {}).value || '';
    fetch('/api/config/create', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name, server: server, template: tpl, source: src }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d.error) { toast('创建失败：' + d.error); return; } hideModal(); loadList(); toast('已创建「' + d.config.name + '」'); });
  }
  else if (a === 'cfg:copy') {
    showModal('<h3>复制配置</h3><div class="muted">从「' + esc(b.dataset.n) + '」复制一份</div>' +
      '<div class="row"><label>新名称</label><input class="txt" id="copyCfgName" style="max-width:240px" value="' + esc(b.dataset.n + ' - 副本') + '"></div>' +
      '<div class="foot"><button class="btn" data-a="modal:close">取消</button><button class="btn primary" data-a="cfg:copy-go" data-n="' + esc(b.dataset.n) + '">复制</button></div>');
  }
  else if (a === 'cfg:copy-go') {
    var to = ($('copyCfgName') || {}).value || '';
    fetch('/api/config/copy', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from: b.dataset.n, to: to }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d.error) { toast('复制失败：' + d.error); return; } hideModal(); loadList(); toast('已复制为「' + d.config.name + '」'); });
  }
  else if (a === 'cfg:del') {
    showModal('<h3>删除配置</h3><div class="muted">会移动到 ArisDock/data/config-trash，不会直接销毁。</div>' +
      '<div class="row"><label>配置</label><b>' + esc(b.dataset.n) + '</b></div>' +
      '<div class="foot"><button class="btn" data-a="modal:close">取消</button><button class="btn danger-b" data-a="cfg:del-go" data-n="' + esc(b.dataset.n) + '">删除</button></div>');
  }
  else if (a === 'cfg:del-go') {
    fetch('/api/config/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: b.dataset.n }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d.error) { toast('删除失败：' + d.error); return; } hideModal(); loadList(); toast('已移入回收站'); });
  }
  else if (a === 'pipe:sel') { app.active = +b.dataset.i; renderEdit(); }
  else if (a === 'pipe:add') { app.pipes.push({ name: '流程 ' + (app.pipes.length + 1), tasks: [] }); app.active = app.pipes.length - 1; renderEdit(); }
  else if (a === 'pipe:del') { if (app.pipes.length > 1) { app.pipes.splice(app.active, 1); app.active = Math.max(0, app.active - 1); renderEdit(); } }
  else if (a === 'task:toggle') { }
  else if (a === 'sel:all') { pipe().tasks.forEach(function (t) { t.on = true; }); renderEdit(); }
  else if (a === 'sel:none') { pipe().tasks.forEach(function (t) { t.on = false; }); renderEdit(); }
  else if (a === 'sel:collapse') { var any = pipe().tasks.some(function (t) { return t.open; }); pipe().tasks.forEach(function (t) { t.open = !any; }); renderEdit(); }
  else if (a === 'menu:add') { e.stopPropagation(); $('addMenu').classList.toggle('hidden'); }
  else if (a === 'task:add') { pipe().tasks.push(mkTask(b.dataset.n, true)); hideMenu(); renderEdit(); }
  else if (a === 'save') save();
  else if (a === 'run') { if (app.run && app.run.running) stopRun(); else confirmRun(); }
  else if (a === 'run:cancel') { $('overlay').classList.remove('on'); }
  else if (a === 'run:go') { $('overlay').classList.remove('on'); startRun(); }
  else if (a === 'log:clear') { LOGS = []; var l = $('log'); if (l) l.innerHTML = ''; }
  else if (a === 'log:fold') { var lc = document.querySelector('.logcard'); if (lc) { lc.classList.toggle('folded'); b.textContent = lc.classList.contains('folded') ? '展开' : '折叠'; } }
  else if (a === 'shop:all') {
    var on = b.dataset.v === '1';
    Array.prototype.forEach.call(document.querySelectorAll('[data-shop="' + b.dataset.k + '"]'), function (x) { x.checked = on; });
  }
  else if (a === 'history:open') { openHistoryFile(b.dataset.n); }
  else if (a === 'history:back') { loadHistory(); }
  else if (a === 'logtab:run' || a === 'logtab:hist') {
    var isRunTab = (a === 'logtab:run');
    if (isRunTab) {
      if ($('log')) $('log').classList.remove('hidden');
      if ($('logHist')) $('logHist').classList.add('hidden');
    } else {
      loadHistory();
    }
    Array.prototype.forEach.call(document.querySelectorAll('.log-tabs button'), function (x) { x.classList.toggle('on', x === b); });
  }
  else if (a === 'conn:toggle') { app.conn.ok = !app.conn.ok; if ($('connDot')) $('connDot').classList.toggle('ok', app.conn.ok); if ($('connText')) $('connText').textContent = app.conn.ok ? '已连接 · 1280×720' : '未连接'; b.textContent = app.conn.ok ? '断开' : '连接模拟器'; }
  else if (a === 'row:add' || a === 'row:del' || a === 'day:new' || a === 'day:add' || a === 'day:del') {
    var card = b.closest('.task'); var k = b.dataset.k;
    var t = pipe().tasks[+card.dataset.i];
    var fd = (t.fields || []).filter(function (f) { return f.t === 'days' && f.k === k; })[0];
    if (fd) {
      var di = +b.dataset.di, ri = +b.dataset.ri;
      if (a === 'day:new' || a === 'day:add') fd.days.push(fd.days[di] ? JSON.parse(JSON.stringify(fd.days[di].slice(0, 1))) : [[1, -1, true]]);
      else if (a === 'day:del' && fd.days.length > 1) fd.days.splice(di, 1);
      else if (a === 'row:del') fd.days[di].splice(ri, 1);
      var open = t.open; renderEdit();
      var el = document.querySelector('.task[data-i="' + card.dataset.i + '"]');
      if (el && open) { /* 保持展开 */ el.classList.add('open'); var body = el.querySelector('.task-body'); if (body) body.style.display = ''; }
    }
  }
  else if (a === 'theme:toggle') { app.theme = app.theme === 'dark' ? 'light' : 'dark'; applyTheme(); applyBackground(); saveSettings({ theme: app.theme }); if (app.view === 'settings') renderSettings(); }
  else if (a === 'theme') { app.theme = b.dataset.v === '深色' ? 'dark' : (b.dataset.v === '浅色' ? 'light' : app.theme); applyTheme(); applyBackground(); saveSettings({ theme: app.theme }); renderSettings(); }
  else if (a === 'accent') { app.accent = b.dataset.v; applyAccent(); saveSettings({ accent: app.accent }); renderSettings(); }
  else if (a === 'setup:download') {
    var tgt = ($('setupTarget') || {}).value || 'D:/ArisDock/BAAH';
    fetch('/api/baah/download', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ target: tgt }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d.error) { toast('下载失败：' + d.error); return; } toast('开始下载 ' + (d.tag || '')); pollDownload(); });
  }
  else if (a === 'setup:locate') {
    var p = ($('setupPath') || {}).value || '';
    fetch('/api/baah/locate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: p }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d.error) { toast('连接失败：' + d.error); return; } toast('BAAH 已连接：' + d.version); loadList(); });
  }
  else if (a === 'setup:website') { window.open('https://baah.sanmusen.top/', '_blank'); }
  else if (a === 'setup:mirror') { toast('Mirror酱需要 CDK，先装好 BAAH 后用自带 BAAH_UPDATE.exe 更新'); }
  else if (a === 'setup:relocate') { var sp = $('setupPath'); if (sp) { sp.scrollIntoView({ block: 'center' }); sp.focus(); } }
  else if (a === 'update:save-repo') { var uv = ($('updateRepo') || {}).value || ''; saveSettings({ update_repo: uv }); toast('更新仓库已保存'); }
  else if (a === 'update:check-arisdock') {
    fetch('/api/update/arisdock').then(function (r) { return r.json(); }).then(function (d) {
      var el = $('arisdockUpdate'); if (!el) return;
      if (!d.configured) { el.textContent = '未配置更新仓库：先在上面填 owner/repo。'; return; }
      if (d.error) { el.textContent = '检查失败：' + d.error; return; }
      el.innerHTML = '当前 v' + esc(d.current) + ' · 最新 ' + esc(d.latest || '?') +
        (d.has_update ? ' · <b>有新版本</b>' : ' · 已是最新') +
        (d.url ? ' · <a href="' + d.url + '" target="_blank">打开 Release</a>' : '');
    });
  }
  else if (a === 'update:updater') {
    fetch('/api/baah/open', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ target: 'updater' }) })
      .then(function (r) { return r.json(); }).then(function (d) { toast(d.error ? ('打开失败：' + d.error) : '已启动 BAAH_UPDATE.exe'); });
  }
  else if (a === 'update:dir') {
    fetch('/api/baah/open', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ target: 'dir' }) })
      .then(function (r) { return r.json(); }).then(function (d) { toast(d.error ? ('打开失败：' + d.error) : '已打开目录'); });
  }
  else if (a === 'bg:pick') { var bf = $('bgFile'); if (bf) bf.click(); }
  else if (a === 'bg:clear') {
    fetch('/api/background/clear', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then(function () {
      app.settings.background = 'none'; applyBackground(); renderSettings(); toast('已移除背景');
    });
  }
  else if (a.indexOf('lang:') === 0) {
    app.settings.language = a.split(':')[1];
    saveSettings({ language: app.settings.language });
    Array.prototype.forEach.call(document.querySelectorAll('#langSeg button'), function (x) { x.classList.toggle('on', x === b); });
    toast('界面语言已保存（M2 接入 i18n）');
  }
  else if (a === 'noop') { toast('界面语言将在 M2 接入 BAAH i18n'); }
  else if (a === 'set:jump') { var sec = $('sec-' + b.dataset.v); if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else if (a === 'noti:preset') {
    var urls = { PushPlus: 'http://www.pushplus.plus/send?token=[token]&title=[title]&content=[content]&template=txt', ServerChan: 'https://sctapi.ftqq.com/[token].send?title=[title]&desp=[content]', Telegram: 'https://api.telegram.org/bot[token]/sendMessage?chat_id=[chat_id]&text=[content]' };
    var u = document.querySelector('[data-k="TARGET_HTTP_URL"]'); if (u) u.value = urls[b.dataset.v] || u.value;
    toast('已填入 ' + b.dataset.v);
  }
  else if (a === 'tool:shot') {
    var nm = activeConfigName(); if (!nm) { toast('先选择一个配置'); return; }
    toast('截图中…');
    fetch('/api/tool/screenshot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nm }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d.error) { toast('截图失败：' + d.error); return; }
        var box = $('toolOut');
        if (box) box.innerHTML = '<h3>截图（' + Math.round(d.bytes / 1024) + ' KB）</h3><img src="' + d.url + '" style="max-width:100%;border:1px solid var(--border);border-radius:8px">';
        toast('截图完成');
      });
  }
  else if (a === 'tool:adb') {
    var nm2 = activeConfigName(); if (!nm2) { toast('先选择一个配置'); return; }
    toast('重启 ADB 服务…');
    fetch('/api/tool/adb', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nm2 }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { toast(d.error ? ('失败：' + d.error) : 'ADB 已重启'); });
  }
  else if (a === 'tool:bright' || a === 'tool:setbright') {
    var nm3 = activeConfigName(); if (!nm3) { toast('先选择一个配置'); return; }
    var body = { name: nm3 };
    if (a === 'tool:setbright') body.set = Number(($('brightNum') || {}).value || 0);
    fetch('/api/tool/brightness', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
      .then(function (d) { toast(d.error ? ('失败：' + d.error) : (a === 'tool:bright' ? ('当前亮度 ' + d.value) : '亮度已设置')); });
  }
  else if (a === 'tool:go') {
    var nm4 = activeConfigName(); if (!nm4) { toast('先选择一个配置'); return; }
    var kind = ($('picType') || {}).value || app.tools.picType;
    var targetName = ($('picFile') || {}).value || app.tools.picFile;
    toast('识别测试中…');
    fetch('/api/tool/match', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nm4, kind: kind, target: targetName }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var box = $('toolOut'); if (!box) return;
        if (d.error) { box.innerHTML = '<h3>识别失败</h3><div class="desc">' + esc(d.error) + '</div>'; toast('识别失败'); return; }
        box.innerHTML = '<h3>识别结果</h3>' +
          '<div class="field"><span class="lab">匹配度</span><span class="chip ' + (d.score > 0.8 ? 'accent' : '') + '">' + (d.score * 100).toFixed(1) + '%</span></div>' +
          '<div class="field"><span class="lab">位置</span><span class="muted">x=' + d.x + ' y=' + d.y + ' w=' + d.w + ' h=' + d.h + '</span></div>' +
          '<div class="desc">' + esc(d.template) + '</div>' +
          '<img src="/api/screenshot?v=' + Date.now() + '" style="max-width:100%;border:1px solid var(--border);border-radius:8px">';
        toast('匹配度 ' + (d.score * 100).toFixed(1) + '%');
      });
  }
  else if (a === 'tool:pcmode') { toast('加速器截图模式需要 BAAH 的游戏窗口，M2 再接入'); }
  else if (a === 'tool:open') {
    fetch('/api/baah/open', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ target: 'dir' }) })
      .then(function () { toast('已打开 BAAH 目录'); });
  }
  else if (a === 'tool:dir') {
    fetch('/api/baah/open', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ target: 'dir' }) });
  }
  else if (a === 'tool:task') {
    var task = b.dataset.n || '';
    showModal('<h3>快速执行</h3><div class="muted">只跑「' + esc(task) + '」这一个任务：会新建临时配置，结束后自动删除。会操作游戏。</div>' +
      '<div class="foot"><button class="btn" data-a="modal:close">取消</button>' +
      '<button class="btn primary" data-a="quick:go" data-n="' + esc(task) + '">开始</button></div>');
  }
  else if (a === 'quick:go') {
    var tname = b.dataset.n || '';
    var cfgName = activeConfigName();
    if (!cfgName) { toast('先选择一个配置'); return; }
    hideModal();
    app.run = { running: true, since: 0 };
    setRunButton(true);
    LOGS = []; if ($('log')) $('log').innerHTML = '';
    fetch('/api/run/single', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: cfgName, task: tname }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d.error) { toast('启动失败：' + d.error); app.run.running = false; setRunButton(false); return; }
        appendServerLine('--:--:--', '[ArisDock] 快速执行 ' + tname + ' · pid ' + d.pid, 'ac');
        pollRun();
      }).catch(function (e) { toast('启动失败：' + e); app.run.running = false; setRunButton(false); });
  }
});

document.addEventListener('click', function (e) {
  if (e.target.closest('[data-a="task:toggle"]')) return;
  var hd = e.target.closest('.task-hd'); if (!hd) return;
  var card = hd.closest('.task'); var t = pipe().tasks[+card.dataset.i]; if (!t || !t.fields.length) return;
  t.open = !t.open; card.classList.toggle('open', t.open);
});
document.addEventListener('change', function (e) {
  var card = e.target.closest('.task'); if (!card) return;
  if (e.target.dataset.a === 'task:toggle') { }
  var t = pipe().tasks[+card.dataset.i];
  if (e.target.type === 'checkbox' && e.target.closest('.task-hd')) {
    t.on = e.target.checked; card.classList.toggle('off', !t.on); updateCount();
  }
  if (e.target.id === 'picType') { app.tools.picType = e.target.value; renderTools(); }
  if (e.target.id === 'picFile') app.tools.picFile = e.target.value;
  if (e.target.id === 'brightNum') app.tools.brightness = +e.target.value;
});
document.addEventListener('click', function (e) {
  if (e.target.closest('#addMenu')) return;
  if (e.target.closest('[data-a="menu:add"]')) return;
  hideMenu();
});
$('overlay').addEventListener('click', function (e) { if (e.target === $('overlay')) hideModal(); });
$('overlay').addEventListener('click', function (e) { if (e.target === $('overlay')) $('overlay').classList.remove('on'); });
function hideMenu() { if ($('addMenu')) $('addMenu').classList.add('hidden'); }
function setRunButton(running) {
  var b = $('runBtn'); if (!b) return;
  b.textContent = running ? '■ 停止' : '▶ 开始任务';
  b.className = running ? 'btn stop' : 'btn primary';
}
function appendServerLine(t, msg, cls) {
  LOGS.push({ t: t, msg: msg, cls: cls || '' });
  var el = $('log'); if (!el) return;
  var d = document.createElement('div'); d.className = 'ln';
  d.innerHTML = '<span class="t">' + t + '</span> ' + (cls ? '<span class="' + cls + '">' : '') + esc(msg) + (cls ? '</span>' : '');
  el.appendChild(d); el.scrollTop = el.scrollHeight;
}
function confirmRun() {
  if (!app.configName) { toast('没有打开的配置'); return; }
  $('modalSlot').innerHTML = '<div class="modal"><h3>启动 BAAH</h3>' +
    '<div class="muted">将执行「' + esc(app.configName) + '.json」，会操作模拟器里的游戏。确认模拟器已启动并登录？</div>' +
    '<div class="foot"><button class="btn" data-a="run:cancel">取消</button>' +
    '<button class="btn primary" data-a="run:go">启动</button></div></div>';
  $('overlay').classList.add('on');
}
function startRun() {
  if (!app.configName) { toast('没有打开的配置'); return; }
  app.run = { running: true, since: 0 };
  setRunButton(true);
  LOGS = []; if ($('log')) $('log').innerHTML = '';
  fetch('/api/run', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: app.configName }) })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d.error) { toast('启动失败：' + d.error); app.run.running = false; setRunButton(false); return; }
      appendServerLine('--:--:--', '[ArisDock] pid ' + d.pid, 'ac');
      pollRun();
    }).catch(function (e) { toast('启动失败：' + e); app.run.running = false; setRunButton(false); });
}
function stopRun() {
  fetch('/api/run/stop', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
    .then(function () { toast('已请求停止'); });
}
function pollRun() {
  if (!app.run || !app.run.running) return;
  fetch('/api/run/logs?since=' + app.run.since)
    .then(function (r) { return r.json(); })
    .then(function (d) {
      (d.items || []).forEach(function (it) { appendServerLine(it.t, it.msg, it.cls); });
      if (d.tasks) updatePills(d.tasks);
      if (typeof d.next === 'number') app.run.since = d.next;
      if (!d.running) {
        app.run.running = false;
        setRunButton(false);
        appendServerLine('--:--:--', '[ArisDock] 执行结束（exit=' + d.exit + '）', d.exit === 0 ? 'ok' : 'er');
        toast('执行结束');
        return;
      }
      setTimeout(pollRun, 700);
    }).catch(function () { setTimeout(pollRun, 1200); });
}
function updateCount() { var n = pipe().tasks.filter(function (t) { return t.on; }).length; var c = $('countChip'); if (c) c.textContent = '已选 ' + n + ' / ' + pipe().tasks.length + ' 个任务'; }

var dragEl = null;
document.addEventListener('dragstart', function (e) { var t = e.target.closest('.task'); if (t) { dragEl = t; t.style.opacity = '.4'; } });
document.addEventListener('dragend', function () { if (dragEl) { dragEl.style.opacity = ''; } dragEl = null; });
document.addEventListener('dragover', function (e) { if (!dragEl) return; var over = e.target.closest('.task'); if (!over || over === dragEl) return; e.preventDefault(); if (over.compareDocumentPosition(dragEl) & Node.DOCUMENT_POSITION_FOLLOWING) over.after(dragEl); else over.before(dragEl); });
document.addEventListener('drop', function (e) {
  if (!dragEl) return; e.preventDefault();
  var box = document.querySelector('.tasks-pane'); if (!box) return;
  var order = Array.prototype.map.call(box.children, function (el) { return +el.dataset.i; });
  var arr = pipe().tasks, out = [];
  order.forEach(function (i) { if (arr[i]) out.push(arr[i]); });
  if (out.length === arr.length) pipe().tasks = out;
  renderEdit();
});

/* 背景图上传 / 不透明度 */
document.addEventListener('change', function (e) {
  if (e.target.id !== 'bgFile') return;
  var file = e.target.files && e.target.files[0]; if (!file) return;
  var fr = new FileReader();
  fr.onload = function () {
    fetch('/api/background', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dataUrl: fr.result }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d.error) { toast('背景保存失败：' + d.error); return; }
        app.settings.background = 'background.bin';
        app.settings.background_ts = Date.now();
        applyBackground(); toast('背景已保存'); if (app.view === 'settings') renderSettings();
      });
  };
  fr.readAsDataURL(file);
});
document.addEventListener('input', function (e) {
  if (e.target.id !== 'bgOpacity') return;
  app.settings.background_opacity = Number(e.target.value);
  if ($('opCity')) $('opCity').textContent = app.settings.background_opacity + '%';
  applyBackground();
  clearTimeout(window.__bgT);
  window.__bgT = setTimeout(function () { saveSettings({ background_opacity: app.settings.background_opacity }); }, 400);
});

/* 启动 */
app.run = { running: false, since: 0 };
go('home');
loadSettings().then(loadList);
