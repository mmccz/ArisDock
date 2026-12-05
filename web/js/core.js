/* ArisDock frontend: global state, DOM helpers, settings/theme, routing. */

/* ArisDock M1a — real BAAH config frontend (no framework) */
var app = {
  view: 'home', inConfig: false, configName: null, list: [], version: 'unknown', baah: '',
  raw: null, pipes: [], active: 0, conn: { ok: false },
  theme: 'light', accent: 'blue',
  tools: { brightness: 21, pcmode: false },
  settings: { theme: 'light', accent: 'blue', language: 'zh', background: 'none', background_opacity: 83, last_config: '' }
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

/* ---------- Build the view model ---------- */

/* ---------- Navigation ---------- */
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
    document.documentElement.lang = app.settings.language === 'zh' ? 'zh-CN' : app.settings.language;
    loadI18n();
  }).catch(function () {});
}
function applyAccent() {
  var c = app.accent || 'blue';
  if (!/^#[0-9a-fA-F]{6}$/.test(c)) {
    var a = ACCENTS.filter(function (x) { return x.id === c; })[0] || ACCENTS[0];
    c = a.c;
  }
  document.documentElement.style.setProperty('--accent', c);
}
function applyTheme() {
  var t = app.theme || 'light';
  if (t === 'system') {
    t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.dataset.theme = t;
}
function go(view) {
  if (view === 'home') app.inConfig = false;
  if (view === 'tools' && (!app.raw || !app.inConfig)) { toast(tr('先从首页进入一个配置')); view = app.baah ? 'home' : 'setup'; }
  app.view = view;
  ['home', 'edit', 'tools', 'settings', 'setup'].forEach(function (v) { $('view-' + v).classList.toggle('on', v === view); });
  $('actionbar').classList.toggle('on', view === 'edit');
  if (view === 'home') renderHome();
  if (view === 'edit') renderEdit();
  if (view === 'tools') renderTools();
  if (view === 'settings') renderSettings();
  if (view === 'setup') renderSetup();
  updateCrumb();
  updateChrome();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* Static text in the header and bottom bar; re-assigned after a language switch */
function applyChromeText() {
  var pairs = [
    ['[data-a="sel:all"]', '全选'],
    ['[data-a="sel:none"]', '全不选'],
    ['[data-a="sel:collapse"]', '全部折叠'],
    ['[data-a="save"]', '保存']
  ];
  pairs.forEach(function (p) {
    var el = document.querySelector(p[0]);
    if (el) el.textContent = tr(p[1]);
  });
  var add = document.querySelector('[data-a="menu:add"]');
  if (add) add.textContent = '＋ ' + tr('添加任务');
  var run = $('runBtn');
  if (run) run.textContent = (app.run && app.run.running) ? '■ ' + tr('停止') : '▶ ' + tr('开始任务');
  var titles = [
    ['[data-a="nav:tools"]', '小工具'],
    ['[data-a="nav:settings"]', '设置'],
    ['.brand', '返回首页']
  ];
  titles.forEach(function (t) {
    var el = document.querySelector(t[0]);
    if (el) el.title = tr(t[1]);
  });
}

/* Header icons: preparing BAAH is a separate flow; tools only appear once a config is open; settings are always available */
function updateChrome() {
  var setup = app.view === 'setup';
  document.body.classList.toggle('setup-mode', setup);
  var tools = document.querySelector('[data-a="nav:tools"]');
  if (tools) tools.classList.toggle('hidden', setup || !app.inConfig || !app.raw);
  var settings = document.querySelector('[data-a="nav:settings"]');
  if (settings) settings.classList.toggle('hidden', setup);
  var crumb = $('crumb');
  if (crumb) crumb.classList.toggle('hidden', setup);
  var brand = document.querySelector('.brand');
  if (brand) brand.classList.toggle('disabled', setup);
  applyChromeText();
}

/* ---------- Network and formatting ---------- */
function getJSON(url) {
  return fetch(url).then(function (r) { return r.json(); });
}
function postJSON(url, body) {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  }).then(function (r) { return r.json(); });
}
function verParts(s) {
  var m = String(s || '').match(/\d+(\.\d+)*/);
  return m ? m[0].split('.').map(Number) : [0];
}
function cmpVer(a, b) {
  var x = verParts(a), y = verParts(b);
  for (var i = 0; i < 3; i++) {
    var dx = x[i] || 0, dy = y[i] || 0;
    if (dx !== dy) return dx > dy ? 1 : -1;
  }
  return 0;
}
function fmtBytes(n) {
  n = Number(n) || 0;
  if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
  if (n >= 1024) return (n / 1024).toFixed(0) + ' KB';
  return n + ' B';
}
function fmtSpeed(n) {
  n = Number(n) || 0;
  return n > 0 ? (n / 1048576).toFixed(2) + ' MB/s' : '';
}
function deepMerge(dst, src) {
  Object.keys(src || {}).forEach(function (k) {
    var v = src[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && dst[k] && typeof dst[k] === 'object' && !Array.isArray(dst[k])) {
      deepMerge(dst[k], v);
    } else {
      dst[k] = v;
    }
  });
  return dst;
}

/* A language switch re-renders the page: first fold unsaved form edits back into the model so edits are not lost */
function syncConfigFromDom() {
  if (!app.raw || typeof collectPatch !== 'function') return;
  try {
    var patch = collectPatch();
    deepMerge(app.raw, patch);
    app.raw.TASK_ORDER_GROUP = {
      ALL_PIPELINES: app.pipes.map(function (p) {
        return {
          TASK_PIPELINE: p.tasks.map(function (t) { return t.name; }),
          TASK_ONOFF: p.tasks.map(function (t) { return !!t.on; })
        };
      }),
      ACTIVATE_IND: app.active
    };
    app.pipes = buildPipes(app.raw);
  } catch (e) { /* ignore when the form is incomplete */ }
}

function locateBaah(path) {
  return postJSON('/api/baah/locate', { path: path }).then(function (d) {
    if (d.error) { toast(tr('连接失败：') + errText(d)); return false; }
    app.baah = d.baah;
    app.version = d.version;
    var vtxt = d.version && d.version !== 'unknown' ? d.version : tr('版本未知（启动一次 BAAH 后自动识别）');
    toast(tr('BAAH 已连接') + '：' + vtxt);
    return loadList().then(function () { go('home'); return true; });
  });
}
function updateCrumb() {
  var parts = ['<button class="back" data-a="nav:home" style="margin:0">' + tr('首页') + '</button>'];
  if (app.view === 'edit') parts.push('<span>/</span><b>' + esc(app.configName) + '</b>');
  if (app.view === 'settings') {
    if (app.inConfig && app.configName) parts.push('<span>/</span><b>' + esc(app.configName) + '</b>');
    parts.push('<span>/</span><b>' + tr('设置') + '</b>');
  }
  if (app.view === 'tools') parts.push('<span>/</span><b>' + tr('小工具') + '</b>');
  if (app.view === 'setup') parts.push('<span>/</span><b>' + tr('准备 BAAH') + '</b>');
  $('crumb').innerHTML = parts.join(' ');
}

/* ---------- Logging ---------- */
var LOGS = [];
function writeLog(t, msg, cls) {
  LOGS.push({ t: t, msg: msg, cls: cls || '' });
  var el = $('log'); if (!el) return;
  var d = document.createElement('div'); d.className = 'ln';
  d.innerHTML = '<span class="t">' + t + '</span> ' + (cls ? '<span class="' + cls + '">' : '') + esc(msg) + (cls ? '</span>' : '');
  el.appendChild(d); el.scrollTop = el.scrollHeight;
}
function log(msg, cls) {
  var now = new Date();
  var t = [now.getHours(), now.getMinutes(), now.getSeconds()].map(function (n) { return String(n).padStart(2, '0'); }).join(':');
  writeLog(t, msg, cls);
}

/* ---------- Load / save ---------- */
