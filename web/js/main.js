/* ArisDock 前端：事件委托、拖拽排序、背景图、启动。 */

/* ---------- 事件 ---------- */
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-a]'); if (!b) return;
  var a = b.dataset.a;
  if (a === 'nav:home') { if (app.view === 'setup') { toast(tr('先完成 BAAH 准备')); return; } go('home'); }
  else if (a === 'nav:edit') { if (app.raw && app.inConfig) go('edit'); else toast(tr('先从首页进入一个配置')); }
  else if (a === 'nav:tools') go('tools');
  else if (a === 'nav:settings') go('settings');
  else if (a === 'cfg:open') openConfig(b.dataset.n);
  else if (a === 'cfg:browse') { window.open('/api/config/' + encodeURIComponent(b.dataset.n), '_blank'); }
  else if (a === 'modal:close') { hideModal(); }
  else if (a === 'cfg:new') {
    var srv = SERVER_LABELS.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('');
    var srcs = app.list.map(function (c) { return '<option>' + esc(c.name) + '</option>'; }).join('');
    showModal('<h3>' + tr('新建配置') + '</h3><div class="muted">会新建 BAAH_CONFIGS/名称.json</div>' +
      '<div class="row"><label>' + tr('名称') + '</label><input class="txt" id="newCfgName" style="max-width:240px" placeholder="例如：小号日常"></div>' +
      '<div class="row"><label>' + tr('区服') + '</label><select class="sel" id="newCfgServer" style="max-width:260px">' + srv + '</select></div>' +
      '<div class="row"><label>' + tr('模板') + '</label><select class="sel" id="newCfgTpl" style="max-width:260px">' +
        '<option value="default">' + tr('默认日常（13 个任务）') + '</option><option value="empty">' + tr('空白配置') + '</option><option value="copy">' + tr('复制现有配置') + '</option></select></div>' +
      '<div class="row"><label>' + tr('复制来源') + '</label><select class="sel" id="newCfgSrc" style="max-width:260px">' + srcs + '</select></div>' +
      '<div class="foot"><button class="btn" data-a="modal:close">' + tr('取消') + '</button><button class="btn primary" data-a="cfg:create">' + tr('创建') + '</button></div>');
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
    showModal('<h3>' + tr('复制配置') + '</h3><div class="muted">从「' + esc(b.dataset.n) + '」复制一份</div>' +
      '<div class="row"><label>' + tr('新名称') + '</label><input class="txt" id="copyCfgName" style="max-width:240px" value="' + esc(b.dataset.n + ' - 副本') + '"></div>' +
      '<div class="foot"><button class="btn" data-a="modal:close">取消</button><button class="btn primary" data-a="cfg:copy-go" data-n="' + esc(b.dataset.n) + '">' + tr('复制') + '</button></div>');
  }
  else if (a === 'cfg:copy-go') {
    var to = ($('copyCfgName') || {}).value || '';
    fetch('/api/config/copy', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from: b.dataset.n, to: to }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d.error) { toast('复制失败：' + d.error); return; } hideModal(); loadList(); toast('已复制为「' + d.config.name + '」'); });
  }
  else if (a === 'cfg:del') {
    showModal('<h3>' + tr('删除配置') + '</h3><div class="muted">' + tr('会移动到 ArisDock/data/config-trash，不会直接销毁。') + '</div>' +
      '<div class="row"><label>' + tr('配置') + '</label><b>' + esc(b.dataset.n) + '</b></div>' +
      '<div class="foot"><button class="btn" data-a="modal:close">取消</button><button class="btn danger-b" data-a="cfg:del-go" data-n="' + esc(b.dataset.n) + '">' + tr('删除') + '</button></div>');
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
  else if (a === 'theme') { app.theme = b.dataset.v || 'light'; applyTheme(); applyBackground(); saveSettings({ theme: app.theme }); renderSettings(); }
  else if (a === 'accent') { app.accent = b.dataset.v; applyAccent(); saveSettings({ accent: app.accent }); renderSettings(); }
  else if (a === 'accent:apply') {
    var ce = $('accentCustom');
    var hex = ce ? String(ce.value || '').trim() : '';
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) { toast('请选择颜色'); return; }
    app.accent = hex; applyAccent(); saveSettings({ accent: hex }); renderSettings();
  }
  else if (a === 'setup:browse-target') pickSetupDir('setupTarget');
  else if (a === 'setup:browse-path') pickSetupDir('setupPath');
  else if (a === 'setup:download-github') startSetupDownload('github');
  else if (a === 'setup:download-mirror') startSetupDownload('mirror');
  else if (a === 'setup:pause') postJSON('/api/baah/download/pause', {}).then(pollDownload);
  else if (a === 'setup:resume') postJSON('/api/baah/download/resume', {}).then(pollDownload);
  else if (a === 'setup:cancel') {
    var st = $('dlStatus'); if (st) st.textContent = '正在取消…';
    postJSON('/api/baah/download/cancel', {}).then(function () {
      pollDownload(); setTimeout(pollDownload, 300);
    });
  }
  else if (a === 'setup:use') locateBaah(b.dataset.p || '');
  else if (a === 'setup:locate') locateBaah((($('setupPath') || {}).value || ''));
  else if (a === 'setup:website') { window.open('https://baah.sanmusen.top/', '_blank'); }
  else if (a === 'setup:relocate') { var sp = $('setupPath'); if (sp) { sp.scrollIntoView({ block: 'center' }); sp.focus(); } }
  else if (a === 'update:check-arisdock') {
    var elA0 = $('arisdockUpdate'); if (elA0) elA0.textContent = tr('检查中…');
    getJSON('/api/update/arisdock').then(function (d) {
      var el = $('arisdockUpdate'); if (!el) return;
      if (d.error) { el.textContent = tr('检查失败：') + d.error; return; }
      var latest = d.latest || '?';
      if (d.has_update) {
        el.innerHTML = '<b style="color:var(--accent)">' + tr('发现新版本') + ' v' + esc(latest) + '</b> · ' + tr('当前') + ' v' + esc(d.current) +
          (d.url ? ' · <a href="' + esc(d.url) + '" target="_blank">' + tr('下载更新') + '</a>' : '');
      } else {
        el.innerHTML = '<span style="color:#16a34a">' + tr('已是最新') + '</span> · ' + tr('当前') + ' v' + esc(d.current);
      }
      var box = $('arisdockNotes'), body = $('arisdockNotesBody');
      if (box && body && d.notes) { body.textContent = d.notes; box.classList.remove('hidden'); }
    }).catch(function (e) { var el = $('arisdockUpdate'); if (el) el.textContent = tr('检查失败：') + e; });
  }
  else if (a === 'update:check-baah') {
    var elB0 = $('baahUpdate'); if (elB0) elB0.textContent = tr('检查中…');
    postJSON('/api/baah/mirror', { current: app.version && app.version !== 'unknown' ? app.version : '' }).then(function (d) {
      var el = $('baahUpdate'); if (!el) return;
      if (!d.ok) { el.textContent = tr('检查失败：') + (d.error || d.msg || '未知错误'); return; }
      var latest = String(d.latest || '').replace(/^BAAH/i, '');
      var cur = String(app.version || '').replace(/^BAAH/i, '');
      var has = cmpVer(latest, cur) > 0;
      el.innerHTML = (has ? '<b style="color:var(--accent)">' + tr('发现新版本') + ' ' + esc(latest) + '</b>'
                          : '<span style="color:#16a34a">' + tr('已是最新') + '</span>') +
        ' · ' + tr('当前') + ' ' + esc(cur || 'unknown') + ' · ' + tr('最新') + ' ' + esc(latest || '?') +
        (d.expired ? ' · ' + tr('CDK 到期') + ' ' + new Date(d.expired * 1000).toLocaleDateString() : '');
      var box = $('baahNotes'), body = $('baahNotesBody');
      if (box && body && d.release_note) { body.textContent = String(d.release_note).trim(); box.classList.remove('hidden'); }
    }).catch(function (e) { var el = $('baahUpdate'); if (el) el.textContent = tr('检查失败：') + e; });
  }
  else if (a === 'cdk:edit') {
    var row = $('cdkRow'); if (row) row.classList.remove('hidden');
    var inp = $('baahCdk'); if (inp) inp.focus();
  }
  else if (a === 'cdk:save') {
    var val = (($('baahCdk') || {}).value || '').trim();
    if (!val) { toast(tr('请输入 CDK')); return; }
    postJSON('/api/settings', { patch: { mirror_cdk: val } }).then(function (d) {
      if (d.error) { toast(tr('保存失败：') + d.error); return; }
      app.settings = Object.assign(app.settings, d.settings || {});
      renderSettings();
      toast(tr('CDK 已加密保存'));
    }).catch(function (e) { toast(tr('保存失败：') + e); });
  }
  else if (a === 'cdk:clear') {
    postJSON('/api/baah/cdk/clear', {}).then(function (d) {
      if (d.settings) app.settings = Object.assign(app.settings, d.settings);
      renderSettings();
      toast(tr('已清除 CDK'));
    }).catch(function (e) { toast(tr('清除失败：') + e); });
  }
  else if (a === 'update:mirror-baah') {
    if (!app.baah) { toast(tr('还没有连接 BAAH')); return; }
    if (!(app.settings && app.settings.mirror_cdk_set)) {
      toast(tr('先设置 Mirror酱 CDK'));
      var row2 = $('cdkRow'); if (row2) row2.classList.remove('hidden');
      return;
    }
    showModal('<h3>用 Mirror酱 更新 BAAH</h3><div class="muted">会下载最新完整包并覆盖到：<br>' + esc(app.baah) +
      '<br><br>请先关闭 BAAH。BAAH_CONFIGS 里的现有配置会保留，但建议你先备份。</div>' +
      '<div class="foot"><button class="btn" data-a="modal:close">' + tr('取消') + '</button>' +
      '<button class="btn primary" data-a="update:mirror-go">开始更新</button></div>');
  }
  else if (a === 'update:mirror-go') {
    hideModal();
    postJSON('/api/baah/download/mirror', { target: app.baah || '', current: app.version || '' })
      .then(function (d) {
        if (d.error) { toast(tr('更新失败：') + d.error); return; }
        toast(tr('开始下载更新…'));
        trackDownloadStatus($('baahUpdate'));
      }).catch(function (e) { toast(tr('更新失败：') + e); });
  }
  else if (a === 'update:updater') {
    postJSON('/api/baah/open', { target: 'updater' })
      .then(function (d) { toast(d.error ? (tr('打开失败：') + d.error) : tr('已启动 BAAH_UPDATE.exe')); });
  }
  else if (a === 'update:dir') {
    postJSON('/api/baah/open', { target: 'dir' })
      .then(function (d) { toast(d.error ? (tr('打开失败：') + d.error) : tr('已打开目录')); });
  }
  else if (a === 'settings:browse-baah') pickSetupDir('settingsBaahPath');
  else if (a === 'settings:locate-baah') locateBaah((($('settingsBaahPath') || {}).value || ''));
  else if (a === 'bg:pick') { var bf = $('bgFile'); if (bf) bf.click(); }
  else if (a === 'bg:clear') {
    postJSON('/api/background/clear', {}).then(function () {
      app.settings.background = 'none'; applyBackground(); renderSettings(); toast('已移除背景');
    });
  }
  else if (a.indexOf('lang:') === 0) setLang(a.split(':')[1]);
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
  else if (a === 'tool:pcmode') { toast('加速器截图模式需要 BAAH 的游戏窗口，暂未实现'); }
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
function hideMenu() { if ($('addMenu')) $('addMenu').classList.add('hidden'); }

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
