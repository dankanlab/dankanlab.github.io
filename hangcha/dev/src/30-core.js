/* ───────── 화면 상태 ───────── */
var ui = { tab: 'board', sel: '', add: null, openItem: '', showDone: false, selStep: '', logFilter: 'all', modal: null, menu: false, pop: null, logAdd: { from: 'memo', text: '' }, showClosed: false };
var rendering = false, pendingRender = false, lastKey = 0, composing = false;
(function () { var s = lsGet('hc_ui', null); if (s) { ui.tab = s.tab === 'work' ? 'work' : 'board'; ui.sel = s.sel || ''; ui.sideTab = s.sideTab === 'notes' ? 'notes' : 'items'; ui.fold = s.fold && typeof s.fold === 'object' ? s.fold : {}; ui.coFold = s.coFold && typeof s.coFold === 'object' ? s.coFold : {}; ui.zoom = +s.zoom || 0; } })();
function saveUi() { lsSet('hc_ui', { tab: ui.tab, sel: ui.sel, sideTab: ui.sideTab, fold: ui.fold || {}, coFold: ui.coFold || {}, zoom: ui.zoom || 0 }); }
function typing() {
  var a = document.activeElement;
  if (!a || !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.type === 'checkbox') return false;
  return composing || Date.now() - lastKey < 20000;
}
var CLOCK = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#56606E" stroke-width="1.5" stroke-linecap="round" aria-hidden="true" style="flex:none"><circle cx="8" cy="8" r="6.25"></circle><path d="M8 4.5V8l2.25 1.5"></path></svg>';
var FROM = { cu: ['고객 → 우리', 'cu'], us: ['우리 → 고객', 'us'], 'in': ['내부', 'in'], memo: ['메모', 'memo'], sys: ['완료 표시', 'line'] };
function fromChip(f, short) { var x = FROM[f] || FROM.memo; return '<span class="chip ' + x[1] + '">' + (short && f === 'cu' ? '고객' : x[0]) + '</span>'; }
function whoChip(w) { return w === 'cu' ? '<span class="chip cu">고객</span>' : w === 'in' ? '<span class="chip in">내부</span>' : ''; }
function chipHtml(c) { return c ? '<span class="chip ' + c.cls + '">' + esc(c.label) + '</span>' : ''; }
function ddText(c) {
  if (c.kind === 'voy' && !isLot(c)) {
    var ls = lotsOfOrder(c).filter(function (x) { return !x.closed && stageState(x) !== 'end'; });
    if (lotsOfOrder(c).length) { if (!ls.length) return '모든 회차 끝'; var nx = ls[0]; var nr = parseRdd(nx.date); if (!nr) return '다음 ' + nx.name + ' 일정 확인 필요'; if (nr.month) return '다음 ' + nx.name + ' ' + nr.m + '월 중'; var nt = nr.t; var nd = dayDiff(nt, now()); return '다음 ' + nx.name + ' ' + (nd > 0 ? 'D-' + nd : nd === 0 ? 'D-day' : -nd + '일 지남'); }
  }
  if (isLot(c)) {
    if (dateClash(c)) return '반입이 출하보다 빠름';
    var rr = parseRdd(c.date); if (!rr) return '일정 확인 필요';
    var lt = rr.t, ld = dayDiff(lt, now());
    if (rr.month) return ld < 0 && stageState(c) !== 'end' ? rr.m + '월 지남' : '';
    return ld > 0 ? 'D-' + ld : ld === 0 ? 'D-day' : arrivedDone(c) ? '도착함' : -ld + '일 지남';
  }
  if (!c.date) return c.kind === 'voy' ? '일정 확인 필요' : '';
  var r0 = parseRdd(c.date); if (!r0) return ''; if (r0.month) return r0.m + '월 중';
  var t = r0.t;
  var n = dayDiff(t, now());
  return n > 0 ? 'D-' + n : n === 0 ? 'D-day' : '도착함';
}

/* ───────── 그리기 ───────── */
function render() {
  pendingRender = false;
  var root = document.getElementById('app');
  var a = document.activeElement, fk = a && a.getAttribute && a.getAttribute('data-fk'), val, s0, s1;
  if (fk) { val = a.value; try { s0 = a.selectionStart; s1 = a.selectionEnd; } catch (e) {} }
  var sc = {};
  [].forEach.call(root.querySelectorAll('[data-sc]'), function (el) { sc[el.getAttribute('data-sc')] = el.scrollTop; });
  if (ui.sel && !IX.cs[ui.sel]) ui.sel = '';
  if (ui.openItem && !IX.item[ui.openItem]) ui.openItem = '';
  applyZoom();
  var html = appHtml(); rendering = true;
  try { root.innerHTML = lastHtml = html; } finally { rendering = false; }
  [].forEach.call(root.querySelectorAll('[data-sc]'), function (el) { var k = el.getAttribute('data-sc'); if (sc[k]) el.scrollTop = sc[k]; });
  var want = ui.focus || fk; ui.focus = '';
  if (want) {
    var el = root.querySelector('[data-fk="' + want + '"]');
    if (el) {
      if (want === fk && val != null && !el.hasAttribute('data-m') && el.type !== 'checkbox' && el.tagName !== 'SELECT') el.value = val;
      el.focus();
      try { if (want === fk && s0 != null) el.setSelectionRange(s0, s1); else if (el.value != null && el.setSelectionRange) el.setSelectionRange(el.value.length, el.value.length); } catch (e) {}
    }
  }
  var late = 0; Object.keys(IX.item).forEach(function (k) { if (isLate(IX.item[k]) && !IX.cs[IX.item[k].caseId].closed) late++; });
  document.title = (late ? '(' + late + ') ' : '') + '승훈스 진행사항';
  drawLinks();
}
function appHtml() { return !mode ? loginHtml() : headerHtml() + barsHtml() + (ui.tab === 'work' ? workHtml() : boardHtml()) + (ui.menu ? menuHtml() : '') + (ui.pop ? popHtml() : '') + (ui.modal ? modalHtml() : ''); }
var lastHtml = '';
/* 시간이 흘러서 다시 그릴 때: 쓰는 중이면 미루고, 바뀐 게 없으면 화면을 건드리지 않음 */
function later() { if (typing()) pendingRender = true; else if (appHtml() !== lastHtml) render(); }

/* ───────── 머리줄 ───────── */
function syncHtml() {
  if (mode === 'local') return '<button class="sync off" data-a="menu" title="로그인하면 구글 드라이브에도 저장돼"><i></i>이 PC에만 저장</button>';
  var st = SY.state, cls = st === 'ok' ? '' : st === 'err' || st === 'auth' || st === 'noapi' ? 'err' : 'wait';
  var tx = st === 'ok' ? '저장됨 ' + fmtHM(SY.at) : st === 'busy' ? '저장 중' : st === 'auth' ? '구글 연결 끊김' : st === 'noapi' ? '드라이브 저장 꺼짐' : st === 'err' ? '저장 문제' : (syncInfo.dirty ? '저장 대기' : '확인 중');
  return '<button class="sync ' + cls + '" data-a="menu" title="' + esc(SY.msg || auth.email || '') + '"><i></i>' + tx + '</button>';
}
function paintSync() { var el = document.getElementById('sync'); if (el) el.innerHTML = syncHtml(); }
var LOGO = '<svg class="logo" viewBox="0 0 512 512" aria-hidden="true"><rect width="512" height="512" rx="112" fill="#2459D9"/><circle cx="150" cy="176" r="54" fill="#fff"/><circle cx="362" cy="336" r="54" fill="#fff" opacity=".9"/><path d="M204 176 C270 176 270 336 276 336" fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round"/><path d="M244 300 L284 336 L244 372" fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function headerHtml() {
  var n = new Date(now()), ex = meta().lastExport;
  return '<header class="hd"><button class="home" data-a="home" title="처음 화면으로" aria-label="승훈스 진행사항, 처음 화면으로">' + LOGO + '<h1>승훈스 진행사항</h1></button>' +
    '<div class="seg"><button class="' + (ui.tab === 'board' ? 'on' : '') + '" data-a="tab" data-v="board">전체 판</button><button class="' + (ui.tab === 'work' ? 'on' : '') + '" data-a="tab" data-v="work">건 작업판</button></div>' +
    '<span class="mut nw hdate">' + n.getFullYear() + '년 ' + (n.getMonth() + 1) + '월 ' + n.getDate() + '일 ' + WD[n.getDay()] + '요일 · ' + (n.getHours() < 12 ? '오전 ' : '오후 ') + ((n.getHours() + 11) % 12 + 1) + ':' + p2(n.getMinutes()) + '</span>' +
    '<div class="row sp" style="gap:10px"><span id="sync">' + syncHtml() + '</span>' +
    '<span class="mut s14 nw hexp">' + (ex ? '마지막 내보내기 ' + fmtMD(ex) : '내보낸 적 없음') + '</span>' +
    '<button class="btn hx" data-a="export">내보내기</button>' +
    '<button class="btn hx" data-a="tplEdit">단계 수정</button>' +
    '<button class="btn hx" data-a="coNew">업체 추가</button>' +
    '<button class="btn" data-a="caseNew">건 추가</button>' +
    '<button class="btn pri hx" data-a="mailOpen">메일 붙이기</button>' +
    zoomCtl() + '<button class="btn" data-a="menu" aria-label="더보기" style="padding:0 12px">더보기</button></div></header>';
}
function barsHtml() {
  var h = '';
  if (saveFail) h += '<div class="bar red"><strong>이 PC에 저장을 못 했어.</strong><span>브라우저 저장 공간이 꽉 찼거나 막혀 있어. 지금 바로 내보내기로 파일을 받아 둬.</span><button class="btn sp" data-a="export">내보내기</button></div>';
  if (mode === 'google' && SY.state === 'auth') h += '<div class="bar"><strong>구글 연결이 끊겼어.</strong><span>' + (auth.fail === 'scope' ? '드라이브 저장 권한이 빠져 있어. 다시 로그인할 때 체크해 줘.' : '쓰던 내용은 이 PC에 그대로 있어. 다시 로그인하면 드라이브에도 저장돼.') + '</span><button class="btn sp" data-a="relogin">다시 로그인</button></div>';
  if (mode === 'google' && SY.state === 'noapi') h += '<div class="bar"><strong>구글 드라이브 저장이 아직 꺼져 있어.</strong><span>구글 설정에서 Google Drive API를 켜야 해. 그때까지는 이 PC에만 저장돼.</span><button class="btn sp" data-a="syncRetry">다시 해보기</button></div>';
  if (mode === 'google' && SY.state === 'err') h += '<div class="bar red"><strong>' + esc(SY.msg) + '</strong><span>쓰던 내용은 이 PC에 그대로 있어.</span><button class="btn sp" data-a="syncRetry">다시 해보기</button></div>';
  return h;
}
function menuHtml() {
  return '<div class="menu" data-stop="1">' +
    (mode === 'google' ? '<div class="mi">' + esc(auth.email || '') + ' 로 로그인함</div>' : '<div class="mi">로그인 없이 이 PC에만 저장 중</div>') +
    (mode === 'local' ? '<button data-a="login">구글로 로그인해서 드라이브에도 저장</button>' : '') +
    '<button class="mob" data-a="coNew">업체 추가</button><button class="mob" data-a="mailOpen">메일 붙이기</button><button class="mob" data-a="tplEdit">단계 수정</button>' +
    '<button data-a="install">앱으로 설치 (주소창 없이 열기)</button>' +
    '<button data-a="companies">업체 관리</button>' +
    '<button data-a="import">파일에서 가져오기</button>' +
    '<button data-a="export">파일로 내보내기</button>' +
    '<button data-a="settings">설정 (항공 · 해운 걸리는 날, 메일 주소)</button>' +
    (mode === 'google' ? '<button data-a="syncRetry">지금 드라이브와 맞추기</button><button data-a="logout">로그아웃</button>' : '') +
    '<div class="mi"><a href="privacy.html" target="_blank" rel="noopener">개인정보 처리방침</a> · <a href="terms.html" target="_blank" rel="noopener">이용약관</a> · 문의 ' + esc(CFG.contact || '') + '<br>버전 ' + esc(CFG.build) + '</div></div>';
}
function loginHtml() {
  var err = ui.loginErr ? '<div class="chip red" style="height:auto;padding:8px 12px;white-space:normal;border-radius:8px">' + esc(ui.loginErr) + '</div>' : '';
  return '<div class="login"><div class="bx"><h1>승훈스 진행사항</h1>' +
    '<p class="mut">업체별 건마다 내 차례와 답 기다림을 한 화면에서 챙기는 판이야.</p>' + err +
    '<button class="btn pri" data-a="login">구글로 로그인</button>' +
    '<p class="tip">자료는 네 구글 드라이브의 숨은 앱 폴더와 이 브라우저에만 저장돼. 다른 서버로는 안 보내.</p>' +
    '<p class="tip">처음 로그인할 때 \'확인되지 않은 앱\' 화면이 나오면 고급 → 이동을 누르면 돼. 구글 심사를 안 받은 개인 앱이라 나오는 화면이야.</p>' +
    '<button class="btn" data-a="localMode">로그인 없이 이 PC에만 저장</button>' +
    '<p class="tip"><a href="privacy.html" target="_blank" rel="noopener">개인정보 처리방침</a> · <a href="terms.html" target="_blank" rel="noopener">이용약관</a> · 문의 ' + esc(CFG.contact || '') + '</p></div></div>';
}

/* ───────── 알림 띠 ───────── */
var toastTimer = 0;
function toast(msg, canUndo) {
  var el = document.getElementById('toast');
  el.innerHTML = '<div class="toast" role="status"><span>' + esc(msg) + '</span>' + (canUndo ? '<button data-a="undo">되돌리기</button>' : '') + '</div>';
  clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.innerHTML = ''; }, canUndo ? 7000 : 3500);
}

/* ───────── 누름·입력 처리 ───────── */
var ACT = {}, CHG = {}, ENT = {};
function closeFloat() { var had = ui.menu || ui.pop; ui.menu = false; ui.pop = null; return had; }
document.addEventListener('click', function (e) {
  var t = e.target;
  if (window.__lpAt && Date.now() - window.__lpAt < 450) { e.preventDefault(); e.stopPropagation(); return; }   // 길게 누른 뒤 따라오는 클릭은 무시
  if (ui.menu || ui.pop) { if (!t.closest('.menu,.pop') && !t.closest('[data-a="menu"],[data-a="stepPop"],[data-a="logPop"],[data-a="efOpen"],#toast')) { closeFloat(); render(); return; } }
  var wasEdit = false;
  if (ui.editItem && !t.closest('.tedit')) { ui.editItem = ''; wasEdit = true; if (!t.closest('[data-a]')) { render(); return; } }
  if (ui.linkFrom && !t.closest('.ln.ltgt,.lnew,.linkbar')) { e.preventDefault(); e.stopPropagation(); ui.linkFrom = ''; render(); return; }   // 연결 모드: 점 말고 다른 데 누르면 바로 끝
  var el = t.closest('[data-a]');
  if (!el) return;
  var fn = ACT[el.getAttribute('data-a')];
  if (fn) { if (el.tagName === 'A') e.preventDefault(); fn(el, e); }
  if (wasEdit && document.querySelector('.tedit')) render();
});
document.addEventListener('change', function (e) {
  var el = e.target.closest('[data-c]'); if (!el) return;
  var fn = CHG[el.getAttribute('data-c')]; if (fn) fn(el, e);
});
function setPath(path, v) { var p = path.split('.'), o = ui; for (var i = 0; i < p.length - 1; i++) { o = o[p[i]]; if (o == null) return; } o[p[p.length - 1]] = v; }
document.addEventListener('input', function (e) {
  lastKey = Date.now();
  var el = e.target, m = el.getAttribute && el.getAttribute('data-m');
  if (m) setPath(m, el.type === 'checkbox' ? el.checked : el.value);
  var oi = el.getAttribute && el.getAttribute('data-i'); if (oi && ACT[oi]) ACT[oi](el, e);
});
document.addEventListener('compositionstart', function () { composing = true; });
document.addEventListener('compositionend', function () { composing = false; });
document.addEventListener('keydown', function (e) {
  lastKey = Date.now();
  var el = e.target;
  if (e.key === 'Escape') {
    if (ui.editItem) { ui.editItem = ''; render(); return; }
    if (ui.linkFrom) { ui.linkFrom = ''; render(); return; }
    if (closeFloat()) { render(); return; }
    if (ui.modal) { if (ui.modal.type !== 'tpl' && ui.modal.type !== 'mail') { ui.modal = null; render(); } return; }
    if (ui.add) { ui.add = null; render(); return; }
    if (el && el.blur) el.blur();
    return;
  }
  // Ctrl+Z 되돌리기 · Ctrl+Y(또는 Ctrl+Shift+Z) 다시 하기. 글 쓰는 칸 안에서는 브라우저 기본(글자 되돌리기)
  var k = (e.key || '').toLowerCase();
  if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === 'z' || k === 'y') && mode && !ui.modal) {
    var tg = el && el.tagName;
    if (tg === 'INPUT' && el.type !== 'checkbox' || tg === 'TEXTAREA' || tg === 'SELECT') return;
    e.preventDefault();
    var isRedo = k === 'y' || e.shiftKey;
    if (isRedo ? redo() : undo()) { render(); toast(isRedo ? '다시 했어 (Ctrl+Y)' : '되돌렸어 (Ctrl+Z)'); }
    else toast(isRedo ? '다시 할 게 없어' : '되돌릴 게 없어');
    return;
  }
  if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && el.getAttribute) {
    var en = el.getAttribute('data-e');
    if (en && ENT[en]) { e.preventDefault(); ENT[en](el, e); }
  }
});
document.addEventListener('focusout', function () { if (pendingRender) setTimeout(function () { if (pendingRender && !typing()) render(); }, 50); });
/* 고르는 단추를 눌러도 쓰던 칸의 커서가 안 빠지게 */
document.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('[data-keep]')) e.preventDefault(); });

ACT.tab = function (el) { ui.tab = el.getAttribute('data-v'); ui.add = null; closeFloat(); saveUi(); render(); };
ACT.menu = function () { ui.pop = null; ui.menu = !ui.menu; render(); };
ACT.undo = function () { undo(); document.getElementById('toast').innerHTML = ''; render(); };
ACT.export = function () { closeFloat(); exportFile(); };
ACT.login = function () { if (!CFG.clientId) { ui.loginErr = '로그인 설정이 아직 없어.'; render(); return; } login(); };
ACT.relogin = function () { relogin(); };
ACT.localMode = function () { mode = 'local'; lsSet('hc_mode', mode); loadLocal(); render(); };
ACT.logout = function () { closeFloat(); ui.modal = { type: 'confirm', title: '로그아웃할까?', body: syncInfo.dirty ? '아직 드라이브에 못 올린 내용이 있어서 이 PC의 사본은 남겨 둘게. 다시 로그인하면 이어서 올라가.' : '이 PC에 있던 사본은 지워. 자료는 구글 드라이브에 그대로 있어서 다시 로그인하면 나와.', ok: '로그아웃', act: 'doLogout' }; render(); };
ACT.doLogout = function () { ui.modal = null; logout(); };
ACT.syncRetry = function () { closeFloat(); backoff = 0; auth.fail = auth.fail === 'scope' ? auth.fail : ''; if (SY.state === 'noapi' || SY.state === 'err') SY.state = 'wait'; lsSet('hc_silent_at', 0); syncNow(); render(); };
ACT.closeModal = function () { ui.modal = null; render(); };
ACT.ovClick = function (el, e) { if (e.target === el && ui.modal && ui.modal.type !== 'tpl' && ui.modal.type !== 'mail') { ui.modal = null; render(); } };
ACT.select = function (el) { selectCase(el.getAttribute('data-id')); };
function selectCase(id, keepItem, noDrawer) {
  ui.drawer = !noDrawer;
  if (ui.sel !== id) { ui.showDone = false; ui.selStep = ''; ui.logAdd.text = ''; if (!keepItem) ui.openItem = ''; }
  ui.sel = id; saveUi(); render();
}

/* 앱으로 설치: 크롬·엣지는 설치 창을 바로 띄우고, 안 되면 방법을 알려줌 */
var bip = null;
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); bip = e; });
ACT.install = function () {
  ui.menu = false; render();
  if (window.matchMedia && matchMedia('(display-mode: standalone)').matches) { toast('이미 앱으로 열려 있어'); return; }
  if (bip) { var e = bip; bip = null; e.prompt(); return; }
  var ua = navigator.userAgent;
  toast(/SamsungBrowser/i.test(ua) ? '아래 ≡ 메뉴 → 현재 페이지 추가 → 홈 화면' : /iPhone|iPad/i.test(ua) ? 'Safari 아래 공유 버튼(□↑) → 홈 화면에 추가' : /Android/i.test(ua) ? '크롬 오른쪽 위 ⋮ → 홈 화면에 추가 → 설치' : '크롬: 오른쪽 위 ⋮ → 전송, 저장, 공유 → 페이지를 앱으로 설치. 엣지: … → 앱 → 이 사이트를 앱으로 설치'); clearTimeout(toastTimer); toastTimer = setTimeout(function () { document.getElementById('toast').innerHTML = ''; }, 12000);
};

/* 이름(로고)을 누르면 처음 화면: 전체 판, 고른 건·펼친 칸·연결 모드·쓰기 칸 모두 닫음 */
ACT.home = function () {
  closeFloat(); ui.tab = 'board'; ui.sel = ''; ui.openItem = ''; ui.drawer = false; ui.add = null; ui.linkFrom = ''; ui.modal = null; ui.sideTab = 'items';
  saveUi(); render();
  var b = document.querySelector('[data-sc="board"]'); if (b) b.scrollTop = 0; window.scrollTo(0, 0);
};

/* 화면 배율: 0 = 자동(넓은 화면일수록 작게), 나머지는 고른 값 */
var ZOOMS = [1, 0.9, 0.8, 0.75, 0.67];
function autoZoom() { var w = window.innerWidth; return w >= 3000 ? 0.75 : w >= 2300 ? 0.8 : w >= 1800 ? 0.9 : 1; }
function curZoom() { return window.innerWidth <= 900 ? 1 : (ui.zoom || autoZoom()); }
function applyZoom() { var z = curZoom(), d = document.documentElement; if (String(d.style.zoom || '1') !== String(z)) d.style.zoom = z === 1 ? '' : z; window.ZM = z; }
function zoomCtl() {
  if (window.innerWidth <= 900) return '';
  var z = curZoom();
  return '<span class="zm" title="화면 배율 (작게 하면 한 화면에 더 많이 보임)"><button class="btn" data-a="zoomStep" data-d="1" aria-label="작게">−</button><button class="btn zv" data-a="zoomAuto" title="자동으로 되돌리기">' + Math.round(z * 100) + '%' + (ui.zoom ? '' : ' 자동') + '</button><button class="btn" data-a="zoomStep" data-d="-1" aria-label="크게">+</button></span>';
}
ACT.zoomStep = function (el) { var z = curZoom(), d = +el.getAttribute('data-d'), i = 0; ZOOMS.forEach(function (v, k) { if (Math.abs(v - z) < Math.abs(ZOOMS[i] - z)) i = k; }); i = Math.max(0, Math.min(ZOOMS.length - 1, i + d)); ui.zoom = ZOOMS[i]; saveUi(); applyZoom(); render(); };
ACT.zoomAuto = function () { ui.zoom = 0; saveUi(); applyZoom(); render(); };
window.addEventListener('resize', function () { applyZoom(); });
