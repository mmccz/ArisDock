/* ArisDock frontend: load config, start/stop, log polling. */

function loadList() {
  return getJSON('/api/configs').then(function (d) {
    if (d.error) { toast(tr('读取失败：') + errText(d)); return; }
    app.found = d.found !== false;
    app.list = d.configs || []; app.version = d.version; app.baah = d.baah; app.appVersion = d.app_version || '';
    if (!app.found) {
      // auto-search first; take it over if found, only fall through to the setup page otherwise
      if (!app._autoDetect) {
        app._autoDetect = true;
        return getJSON('/api/baah/detect').then(function (x) {
          app.detect = x.candidates || [];
          app.configured = x.configured || null;
          app.setupSuggested = x.suggested || '';
          app.setupTarget = (app.detect[0] && app.detect[0].path) ||
            (x.configured && x.configured.path) || x.suggested || '';
          if (app.detect.length) return locateBaah(app.detect[0].path);
          go('setup');
        }).catch(function () { go('setup'); });
      }
      go('setup');
      return;
    }
    renderHome();
  }).catch(function (e) { toast(tr('无法连接本地服务：') + e); });
}
function openConfig(name) {
  return fetch('/api/config/' + encodeURIComponent(name)).then(function (r) { return r.json(); }).then(function (d) {
    if (d.error) { toast('读取失败：' + errText(d)); return; }
    app.raw = d.data; app.configName = name; app.inConfig = true; app.pipes = buildPipes(d.data); LOGS = []; go('edit');
  });
}

function setRunButton(running) {
  var b = $('runBtn'); if (!b) return;
  b.textContent = running ? '■ ' + tr('停止') : '▶ ' + tr('开始任务');
  b.className = running ? 'btn stop' : 'btn primary';
}
function appendServerLine(t, msg, cls) { writeLog(t, msg, cls); }
function confirmRun() {
  if (!app.configName) { toast(tr('没有打开的配置')); return; }
  $('modalSlot').innerHTML = '<div class="modal"><h3>' + tr('启动 BAAH') + '</h3>' +
    '<div class="muted">将执行「' + esc(app.configName) + '.json」，会操作模拟器里的游戏。确认模拟器已启动并登录？</div>' +
    '<div class="foot"><button class="btn" data-a="run:cancel">' + tr('取消') + '</button>' +
    '<button class="btn primary" data-a="run:go">' + tr('启动') + '</button></div></div>';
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
      if (d.error) { toast(tr('启动失败：') + errText(d)); app.run.running = false; setRunButton(false); return; }
      appendServerLine('--:--:--', '[ArisDock] pid ' + d.pid, 'ac');
      pollRun();
    }).catch(function (e) { toast(tr('启动失败：') + e); app.run.running = false; setRunButton(false); });
}
function stopRun() {
  fetch('/api/run/stop', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
    .then(function () { toast(tr('已请求停止')); });
}
function pollRun() {
  if (!app.run || !app.run.running) return;
  fetch('/api/run/logs?since=' + app.run.since)
    .then(function (r) { return r.json(); })
    .then(function (d) {
      (d.items || []).forEach(function (it) { appendServerLine(it.t, logText(it), it.cls); });
      if (d.tasks) updatePills(d.tasks);
      if (typeof d.next === 'number') app.run.since = d.next;
      if (!d.running) {
        app.run.running = false;
        setRunButton(false);
        appendServerLine('--:--:--', logText({ code: 'RUN_EXIT', params: { rc: d.exit },
          msg: '[ArisDock] 执行结束（exit=' + d.exit + '）' }), d.exit === 0 ? 'ok' : 'er');
        toast(tr('执行结束'));
        return;
      }
      setTimeout(pollRun, 700);
    }).catch(function () { setTimeout(pollRun, 1200); });
}
function updateCount() { var n = pipe().tasks.filter(function (t) { return t.on; }).length; var c = $('countChip'); if (c) c.textContent = '已选 ' + n + ' / ' + pipe().tasks.length + ' 个任务'; }
