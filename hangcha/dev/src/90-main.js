/* ───────── 시작 ───────── */
function finishLogin(interactive) {
  return userinfo().then(function (u) {
    var changed = auth.sub && auth.sub !== u.sub;
    auth.sub = u.sub; auth.email = u.email || ''; saveAuth();
    var from = lsGet('hc_mode_from', ''); lsDel('hc_mode_from');
    if (interactive && from === 'local') lsSet('hc_adopt', 1);
    mode = 'google'; lsSet('hc_mode', mode);
    if (changed) { undoStack = []; redoStack = []; ui.sel = ''; ui.openItem = ''; }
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
      document.getElementById('app').innerHTML = '<div class="login"><div class="bx"><h1>승훈스 진행사항</h1><p class="mut">로그인 확인 중…</p></div></div>';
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
    if (e.key === docKey() && e.newValue) { try { doc = normDoc(JSON.parse(e.newValue)); reindex(); undoStack = []; redoStack = []; later(); } catch (x) {} }
  });
  if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js'); } catch (e) {} }
  // 새 빌드 확인: 깃허브가 옛 index.html 을 몇 분 붙잡아 두므로, 주소 뒤에 ?v=빌드 를 붙여 새 파일로 다시 엶
  if (/[?&]v=\d+/.test(location.search) && !location.hash) history.replaceState(null, '', location.pathname);
  // 새 빌드가 있으면 화면 전체를 막고 '업데이트' 버튼만 보여줌. 눌러야 넘어감
  function verGate(b) {
    if (document.getElementById('upd')) return;
    var d = document.createElement('div'); d.id = 'upd'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = '<div class="bx"><strong>새 버전이 나왔어</strong><span>업데이트해야 계속 쓸 수 있어. 써 둔 건 그대로 남아.</span><button class="btn pri" type="button">업데이트</button><span class="mut s14">지금 ' + CFG.build + ' → 새 ' + b + '</span></div>';
    document.body.appendChild(d);
    // 뒤 화면은 클릭·키보드·포커스 모두 잠금 (업데이트 말고는 아무것도 못 함)
    var app = document.getElementById('app'); try { persist(); } catch (e) {} if (app) { app.setAttribute('inert', ''); app.setAttribute('aria-hidden', 'true'); }
    window.__hcLocked = true;
    document.addEventListener('keydown', function (e) { if (!d.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); btn.focus(); } }, true);
    var btn = d.querySelector('button'); btn.focus();
    btn.onclick = function () { btn.disabled = true; btn.textContent = '여는 중…'; try { persist(); } catch (e) {} setTimeout(function () { location.replace(location.pathname + '?v=' + b); }, 300); };
  }
  function checkVer() {
    if (location.protocol !== 'https:' && location.hostname !== '127.0.0.1') return;
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (v) {
      if (v && v.build > CFG.build) verGate(v.build);
    }).catch(function () {});
  }
  checkVer(); setInterval(checkVer, 2 * MIN); window.addEventListener('focus', checkVer); window.addEventListener('pageshow', checkVer);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) checkVer(); });
}
init();
