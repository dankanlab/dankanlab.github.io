/* ───────── 시작 ───────── */
function finishLogin(interactive) {
  return userinfo().then(function (u) {
    var changed = auth.sub && auth.sub !== u.sub;
    auth.sub = u.sub; auth.email = u.email || ''; saveAuth();
    var from = lsGet('hc_mode_from', ''); lsDel('hc_mode_from');
    if (interactive && from === 'local') lsSet('hc_adopt', 1);
    mode = 'google'; lsSet('hc_mode', mode);
    if (changed) { undoStack = []; ui.sel = ''; ui.openItem = ''; }
    loadLocal(); ui.busy = ''; render(); syncNow();
  });
}
function init() {
  if (window.top !== window.self) { document.getElementById('app').textContent = '이 화면은 다른 사이트 안에서는 열리지 않아.'; return; }
  var back = authReturn();
  if (back && back.access_token) {
    var silent = back.mark === 'none';
    auth.token = back.access_token; auth.exp = Date.now() + (Number(back.expires_in) || 3600) * 1000; auth.scope = back.scope || '';
    auth.fail = (' ' + auth.scope + ' ').indexOf(NEED_SCOPE + ' ') < 0 ? 'scope' : '';
    saveAuth();
    if (silent && auth.sub && mode === 'google') { loadLocal(); render(); finishLogin(false).catch(function () { syncNow(); }); }
    else {
      document.getElementById('app').innerHTML = '<div class="login"><div class="bx"><h1>항차 상황판</h1><p class="mut">로그인 확인 중…</p></div></div>';
      finishLogin(true).catch(function () { auth.token = ''; saveAuth(); ui.loginErr = '구글 계정을 확인하지 못했어. 인터넷을 확인하고 다시 눌러줘.'; if (mode !== 'google') mode = lsGet('hc_mode', ''); loadLocal(); render(); });
    }
  } else {
    if (back) {
      if (back.mark === 'none') { auth.fail = back.error || 'fail'; auth.token = ''; saveAuth(); }
      else { ui.loginErr = back.error === 'state' ? '로그인 확인 값이 안 맞았어. 다시 눌러줘.' : back.error === 'access_denied' ? '로그인을 취소했어.' : '로그인이 안 됐어 (' + back.error + ')'; if (mode === 'google' && !auth.sub) { mode = ''; lsSet('hc_mode', ''); } if (ui.loginErr && mode) { toast(ui.loginErr); } }
    }
    if (mode === 'google' && !auth.sub) { mode = ''; lsSet('hc_mode', ''); }
    loadLocal(); render();
    if (mode === 'google') syncNow();
  }
  setInterval(function () {
    if (!mode) return;
    if (!ui.modal) later();
    if (mode === 'google' && !document.hidden && (syncInfo.dirty || now() - lastPull > 3 * MIN) && !syncBusy && SY.state !== 'noapi' && SY.state !== 'err') syncNow();
  }, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && mode) { later(); if (mode === 'google' && now() - lastPull > MIN) syncNow(); } });
  window.addEventListener('online', function () { if (mode === 'google') { backoff = 0; syncNow(); } });
  window.addEventListener('storage', function (e) {
    if (e.key === 'hc_auth' || e.key === 'hc_mode') { location.reload(); return; }
    if (e.key === docKey() && e.newValue) { try { doc = normDoc(JSON.parse(e.newValue)); reindex(); undoStack = []; later(); } catch (x) {} }
  });
  if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js'); } catch (e) {} }
}
init();
