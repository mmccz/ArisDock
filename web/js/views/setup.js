/* ArisDock frontend: first-time install / preparing BAAH. */

function renderSetup() {
  if (!app.detect) {
    app.detect = null;
    setTimeout(setupDetect, 0);
  }
  var found = app.detect || [];
  var searching = app.detect === null;
  var cdkSet = !!(app.settings && app.settings.mirror_cdk_set);
  var target = app.setupTarget || (found[0] && found[0].path) || (app.configured && app.configured.path) || app.setupSuggested || '';
  if (/^[A-Za-z]:[\\/]?$/.test(target)) target = target.charAt(0) + ':\\BAAH';
  var cfg = app.configured;
  var cfgWarn = '';
  if (cfg && cfg.path && !cfg.ok) {
    cfgWarn = '<div class="warn-box"><b>' + tr('当前设置的 BAAH 目录不可用') + '</b>' +
      '<div class="hint">' + esc(cfg.reason || '') + '：' + esc(cfg.path) +
      '。' + tr('可以重新选择目录，或直接下载到该目录补齐（下载会校验 BAAH.exe）。') + '</div></div>';
  }

  var foundHTML = '';
  if (searching) {
    foundHTML = '<div class="hint">' + tr('正在自动搜索已安装的 BAAH…') + '</div>';
  } else if (found.length) {
    foundHTML = '<div class="card" style="margin-bottom:16px"><h3>' + tr('已找到 BAAH') + '</h3>' +
      found.map(function (c) {
        return '<div class="field"><span class="lab">' + esc(c.path) + ' <span class="chip">' + esc(c.version) + '</span></span>' +
          '<span><button class="btn tiny primary" data-a="setup:use" data-p="' + esc(c.path) + '">' + tr('使用它') + '</button></span></div>';
      }).join('') + '</div>';
  } else {
    foundHTML = '<div class="warn-box"><b>' + tr('还没检测到 BAAH') + '</b><div class="hint">ArisDock 会先自动搜索常见位置；没有的话请用下面的方式安装或指定目录。</div></div>';
  }

  var chans = '<div class="cfg-grid">' +
    '<div class="cfg"><h3>Mirror酱（CDK）</h3><div class="meta">' + tr('有 CDK 时优先走 Mirror酱，国内下载更稳，首次安装也能直接用。') + '</div>' +
      '<div class="field" style="margin:10px 0 6px"><input class="txt" type="password" id="setupCdk" autocomplete="off" spellcheck="false" placeholder="' + (cdkSet ? '已保存 CDK（不显示）· 留空使用已保存的' : '粘贴 Mirror酱 CDK') + '" value=""></div>' +
      (cdkSet ? '<div class="hint">CDK 已加密保存在本机，不会显示，也不会写进日志。</div>' : '') +
      '<div class="ops"><button class="btn tiny primary" data-a="setup:download-mirror">' + tr('下载') + '</button>' +
      '<a class="btn tiny ghost" href="https://mirrorchyan.com/zh/get-key" target="_blank">' + tr('获取 CDK') + '</a></div></div>' +
    '<div class="cfg"><h3>GitHub Releases</h3><div class="meta">' + tr('自动下载完整包并解压（约 170 MB），需要能访问 GitHub。') + '</div>' +
      '<div class="ops" style="margin-top:10px"><button class="btn tiny primary" data-a="setup:download-github">' + tr('下载') + '</button>' +
      '<a class="btn tiny ghost" href="https://github.com/BlueArchiveArisHelper/BAAH/releases" target="_blank">Releases</a></div></div>' +
    '<div class="cfg"><h3>' + tr('官方下载页') + '</h3><div class="meta">' + tr('手动下载后解压，再回来指定目录。') + '</div>' +
      '<div class="ops" style="margin-top:10px"><button class="btn tiny primary" data-a="setup:website">' + tr('打开下载页') + '</button></div></div>' +
    '</div>';

  $('view-setup').innerHTML =
    '<div class="view-title"><h2>' + tr('准备 BAAH') + '</h2><span class="chip">ArisDock</span>' +
      '<span class="spacer"></span><button class="btn" data-a="setup:relocate">' + tr('手动指定已有目录') + '</button></div>' +
    foundHTML + cfgWarn +
    '<div class="card" style="margin-bottom:16px"><h3>' + tr('安装到') + '</h3>' +
      '<div class="field"><span class="lab">' + tr('安装目录') + '</span><span style="display:flex;gap:8px;flex:1;max-width:620px">' +
        '<input class="txt" id="setupTarget" style="flex:1" placeholder="' + tr('选择或输入安装目录') + '" value="' + esc(target) + '">' +
        '<button class="btn tiny" data-a="setup:browse-target">' + tr('浏览…') + '</button></span></div>' +
      '<div class="desc">' + tr('镜像与 GitHub 都会下载到这里；目录为空时新建。') + '</div>' +
      '<div class="field"><span class="lab">' + tr('进度') + '</span><span style="flex:1;max-width:620px">' +
        '<div style="height:8px;background:var(--soft2);border-radius:4px;overflow:hidden">' +
          '<div id="dlFill" style="height:100%;width:0;background:var(--accent);transition:width .25s"></div></div>' +
        '<div style="display:flex;justify-content:space-between;margin-top:6px"><span class="hint" id="dlStatus">' + tr('等待开始') + '</span>' +
        '<span class="hint" id="dlSpeed"></span></div>' +
        '<div id="dlControls" class="hidden" style="display:flex;gap:8px;margin-top:8px">' +
          '<button class="btn tiny" id="dlPause" data-a="setup:pause">' + tr('暂停') + '</button>' +
          '<button class="btn tiny hidden" id="dlResume" data-a="setup:resume">' + tr('继续') + '</button>' +
          '<button class="btn tiny danger-b" data-a="setup:cancel">' + tr('取消') + '</button>' +
        '</div></span></div>' +
    '</div>' +
    chans +
    '<div class="card" style="margin-top:16px"><h3>' + tr('已经有 BAAH') + '</h3>' +
      '<div class="field"><span class="lab">' + tr('BAAH 目录（需含 BAAH.exe）') + '</span><span style="display:flex;gap:8px;flex:1;max-width:620px">' +
        '<input class="txt" id="setupPath" style="flex:1" placeholder="' + tr('选择 BAAH 所在目录') + '" value="' + esc(app.baah || '') + '">' +
        '<button class="btn tiny" data-a="setup:browse-path">' + tr('浏览…') + '</button>' +
        '<button class="btn" data-a="setup:locate">' + tr('连接这个目录') + '</button></span></div></div>';
}

function setupDetect() {
  app.detect = null;
  return getJSON('/api/baah/detect').then(function (d) {
    app.detect = d.candidates || [];
    app.configured = d.configured || null;
    app.setupSuggested = d.suggested || '';
    if (!app.setupTarget) {
      app.setupTarget = (app.detect[0] && app.detect[0].path) ||
        (app.configured && app.configured.path) || app.setupSuggested || '';
    }
    if (app.view === 'setup') renderSetup();
  }).catch(function () {
    app.detect = [];
    if (app.view === 'setup') renderSetup();
  });
}

function pickSetupDir(inputId) {
  var el = $(inputId);
  var initial = el ? el.value : '';
  postJSON('/api/dialog/dir', { initial: initial }).then(function (d) {
    if (d.error) { toast(errText(d)); return; }
    if (d.path && el) el.value = d.path;
  }).catch(function (e) { toast(String(e)); });
}

function startSetupDownload(via) {
  var target = (($('setupTarget') || {}).value || '').trim();
  if (!target) { toast(tr('请先选择安装目录')); return; }
  var typed = (($('setupCdk') || {}).value || '').trim();
  var cdkSet = !!(app.settings && app.settings.mirror_cdk_set);
  if (via === 'mirror' && !typed && !cdkSet) { toast(tr('Mirror酱下载需要 CDK')); return; }
  app.setupTarget = target;
  var save = typed ? postJSON('/api/settings', { patch: { mirror_cdk: typed } }).then(function (d) {
    if (d.settings) app.settings = Object.assign(app.settings, d.settings);
  }) : Promise.resolve();
  save.then(function () {
    postJSON(via === 'mirror' ? '/api/baah/download/mirror' : '/api/baah/download',
      via === 'mirror' ? { target: target, cdk: typed } : { target: target })
      .then(function (d) {
        if (d.error) { toast(errText(d)); return; }
        var st = $('dlStatus');
        if (st) st.textContent = tr('下载中') + '…';
        pollDownload();
      }).catch(function (e) { toast(String(e)); });
  }).catch(function (e) { toast(tr('保存 CDK 失败：') + e); });
}

function pollDownload() {
  if (app.view !== 'setup' && !$('dlFill')) return;
  getJSON('/api/baah/download/status').then(function (s) {
    var fill = $('dlFill'), txt = $('dlStatus'), spd = $('dlSpeed'), ctl = $('dlControls');
    if (!fill || !txt) return;
    var pct = s.total ? Math.min(100, Math.round(s.got / s.total * 100)) : (s.phase === 'done' ? 100 : 0);
    fill.style.width = pct + '%';
    var line;
    if (s.phase === 'download' && s.paused) line = tr('已暂停') + ' ' + fmtBytes(s.got) + (s.total ? ' / ' + fmtBytes(s.total) : '');
    else if (s.phase === 'download') line = tr('下载中') + ' ' + fmtBytes(s.got) + (s.total ? ' / ' + fmtBytes(s.total) + '（' + pct + '%）' : '');
    else if (s.phase === 'extract') line = tr('解压中…');
    else if (s.phase === 'done') line = tr('完成：') + s.baah;
    else if (s.phase === 'error') line = tr('失败') + '：' + s.error;
    else if (s.phase === 'cancelling') line = tr('正在取消…');
    else if (s.phase === 'cancelled') line = tr('已取消');
    else line = tr('等待开始');
    txt.textContent = line;
    if (spd) spd.textContent = fmtSpeed(s.speed);
    if (ctl) ctl.classList.toggle('hidden', !s.running);
    var pb = $('dlPause'), rb = $('dlResume');
    if (pb) pb.classList.toggle('hidden', !!s.paused);
    if (rb) rb.classList.toggle('hidden', !s.paused);
    if (s.running) return setTimeout(pollDownload, s.phase === 'cancelling' ? 250 : 600);
    if (s.phase === 'done' && s.baah) {
      locateBaah(s.baah);
    }
  }).catch(function () { setTimeout(pollDownload, 1500); });
}


function trackDownloadStatus(el) {
  getJSON('/api/baah/download/status').then(function (s) {
    var line;
    if (s.phase === 'download') line = (s.paused ? tr('已暂停') : tr('下载中')) + ' ' + fmtBytes(s.got) + (s.total ? ' / ' + fmtBytes(s.total) : '') + (s.speed ? ' · ' + fmtSpeed(s.speed) : '');
    else if (s.phase === 'extract') line = tr('解压中…');
    else if (s.phase === 'done') line = tr('完成：') + s.baah;
    else if (s.phase === 'error') line = tr('失败') + '：' + s.error;
    else if (s.phase === 'cancelled') line = '已取消';
    else line = '等待开始';
    if (el) el.textContent = line;
    if (s.running) return setTimeout(function () { trackDownloadStatus(el); }, 800);
    if (s.phase === 'done') { toast(tr('BAAH 已更新')); loadList(); }
    else if (s.phase === 'error') toast(tr('更新失败：') + s.error);
  }).catch(function () { setTimeout(function () { trackDownloadStatus(el); }, 1500); });
}
