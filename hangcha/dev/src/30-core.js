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
function svgIco(d, sz, sw) { return '<svg class="ico" width="' + (sz || 16) + '" height="' + (sz || 16) + '" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.5) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
var CLOCK = svgIco('<circle cx="8" cy="8" r="6.25"></circle><path d="M8 4.5V8l2.25 1.5"></path>');
var ICO = {
  plus: svgIco('<path d="M8 3.5v9M3.5 8h9"></path>', 14, 1.7),
  minus: svgIco('<path d="M3.5 8h9"></path>', 14, 1.7),
  x: svgIco('<path d="M4 4l8 8M12 4l-8 8"></path>', 14, 1.6),
  more: '<svg class="ico" width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="3" cy="8" r="1.4"></circle><circle cx="8" cy="8" r="1.4"></circle><circle cx="13" cy="8" r="1.4"></circle></svg>',
  note: svgIco('<path d="M10.8 2.7l2.5 2.5L6 12.5l-3.2.7.7-3.2z"></path>', 14),
  memo: svgIco('<path d="M3 4.5h10M3 8h10M3 11.5h6"></path>', 14, 1.6),
  sub: svgIco('<path d="M3.5 2.5v6.5h5"></path><path d="M11.5 6.5v5M9 9h5"></path>', 14, 1.6),
  mail: svgIco('<rect x="2" y="3.5" width="12" height="9" rx="1.5"></rect><path d="M2.5 4.5L8 8.8l5.5-4.3"></path>'),
  pmP: '<svg class="ico" width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M5 1.5v7M1.5 5h7"></path></svg>',
  pmM: '<svg class="ico" width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M1.5 5h7"></path></svg>'
};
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
  var fl = window.__flipPre || (window.__flip ? flipMeasure(root) : null); window.__flip = false; window.__flipPre = null;
  var html = appHtml(); rendering = true;
  try { root.innerHTML = lastHtml = html; } finally { rendering = false; }
  [].forEach.call(root.querySelectorAll('[data-sc]'), function (el) { var k = el.getAttribute('data-sc'); if (sc[k]) el.scrollTop = sc[k]; });
  [].forEach.call(root.querySelectorAll('textarea.autoh'), autoH);
  var want = (window.__noFocus ? '' : ui.focus) || fk; ui.focus = '';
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
  if (fl && flipPlay(root, fl)) setTimeout(drawLinks, 230);
}
/* 접기 · 펴기 · 옮기기 때 줄들이 순간 이동하지 않고 스르륵 (FLIP: 그리기 전 자리 → 새 자리로 0.2초) */
var FLIP_SEL = '.bd tbody tr[data-id], .bd .ln[data-id]';
function flipKey(el) { return (el.tagName === 'TR' ? (el.classList.contains('cohr') ? 'c' : 'r') : 'l') + el.getAttribute('data-id'); }
function flipMeasure(root) {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  var m = {}; [].forEach.call(root.querySelectorAll(FLIP_SEL), function (el) { m[flipKey(el)] = el.getBoundingClientRect().top; }); return m;
}
function flipPlay(root, fl) {
  var z = window.ZM || 1, moved = [], trDy = new Map(), vh = innerHeight;
  [].forEach.call(root.querySelectorAll(FLIP_SEL), function (el) {
    var top = el.getBoundingClientRect().top, k = flipKey(el), old = fl[k];
    if (old == null) { if (top < vh + 40 && top > -400) el.classList.add('flin'); return; }
    var dy = old - top, tr = el.tagName === 'TR' ? null : el.closest('tr');
    if (tr) dy -= trDy.get(tr) || 0; else trDy.set(el, dy);
    if (Math.abs(dy) < 1 || (top > vh + 40 && old > vh + 40)) return;
    el.style.transition = 'none'; el.style.transform = 'translateY(' + dy / z + 'px)'; moved.push(el);
  });
  if (!moved.length) return false;
  void document.body.offsetHeight;
  moved.forEach(function (el) {
    el.style.transition = 'transform .2s cubic-bezier(.2,.7,.2,1)'; el.style.transform = '';
    setTimeout(function () { el.style.transition = ''; }, 240);
  });
  return true;
}
/* 고치는 칸은 글 전체가 줄바꿈돼 한 번에 보이게: 글 길이만큼 높이를 늘림 (옆으로 스크롤 X) */
function autoH(el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 2 + 'px'; }
function oneLine(v) { return (v || '').replace(/\s*\n\s*/g, ' ').trim(); }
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
  var n = new Date(now());
  return '<header class="hd"><button class="home" data-a="home" title="처음 화면으로" aria-label="승훈스 진행사항, 처음 화면으로">' + LOGO + '<h1>승훈스 진행사항</h1></button>' +
    '<div class="seg"><button class="' + (ui.tab === 'board' ? 'on' : '') + '" data-a="tab" data-v="board">전체 판</button><button class="' + (ui.tab === 'work' ? 'on' : '') + '" data-a="tab" data-v="work">건 작업판</button></div>' +
    '<span class="hdate">' + n.getFullYear() + '년 ' + (n.getMonth() + 1) + '월 ' + n.getDate() + '일 ' + WD[n.getDay()] + '요일 · ' + (n.getHours() < 12 ? '오전 ' : '오후 ') + ((n.getHours() + 11) % 12 + 1) + ':' + p2(n.getMinutes()) + '</span>' +
    '<div class="hr"><span id="sync">' + syncHtml() + '</span>' +
    zoomCtl() + '<button class="btn" data-a="menu" aria-label="더보기" title="업체 추가 · 단계 수정 · 내보내기 · 설정">더보기</button></div></header>';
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
  var ex = meta().lastExport;
  return '<div class="menu" data-stop="1">' +
    (mode === 'google' ? '<div class="mi">' + esc(auth.email || '') + ' 로 로그인함</div>' : '<div class="mi">로그인 없이 이 PC에만 저장 중</div>') +
    (mode === 'local' ? '<button data-a="login">구글로 로그인해서 드라이브에도 저장</button>' : '') +
    '<hr><button data-a="mailOpen">메일 붙이기 <span class="mut">제목으로 건을 찾아 붙임</span></button>' +
    '<button data-a="caseNew">건 추가 <span class="mut">업체 골라서</span></button>' +
    '<button data-a="coNew">업체 추가</button>' +
    '<button data-a="people">사람 목록 <span class="mut">담당자 이름 · 부서</span></button>' +
    '<button data-a="companies">업체 관리 <span class="mut">이름 · 순서 · 메일 주소</span></button>' +
    '<button data-a="tplEdit">단계 수정 <span class="mut">단계 틀</span></button>' +
    '<button data-a="settings">설정 <span class="mut">항공 · 해운 걸리는 날</span></button>' +
    '<hr><button data-a="export">파일로 내보내기 <span class="mut">' + (ex ? '마지막 ' + fmtMD(ex) : '내보낸 적 없음') + '</span></button>' +
    '<button data-a="import">파일에서 가져오기</button>' +
    '<button data-a="install">앱으로 설치 <span class="mut">주소창 없이 열기</span></button>' +
    (mode === 'google' ? '<hr><button data-a="syncRetry">지금 드라이브와 맞추기</button><button data-a="logout">로그아웃</button>' : '') +
    '<hr><div class="mi"><a href="privacy.html" target="_blank" rel="noopener">개인정보 처리방침</a> · <a href="terms.html" target="_blank" rel="noopener">이용약관</a> · 문의 ' + esc(CFG.contact || '') + '<br>버전 ' + esc(CFG.build) + '</div></div>';
}
function loginHtml() {
  var err = ui.loginErr ? '<div class="chip red err">' + esc(ui.loginErr) + '</div>' : '';
  return '<div class="login"><div class="bx"><h1>' + LOGO + '승훈스 진행사항</h1>' +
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
  if (ui.menu || ui.pop) { if (!t.closest('.menu,.pop') && !t.closest('[data-a="menu"],[data-a="stepPop"],[data-a="logPop"],[data-a="efOpen"],[data-a="factOpen"],[data-a="newCaseOpen"],[data-a="coMemo"],#toast')) { closeFloat(); render(); return; } }
  var wasEdit = false;
  if (ui.waitPick && !t.closest('.lwait')) { ui.waitPick = ''; if (!t.closest('[data-a]')) { render(); return; } }
  if (ui.mailIt && !t.closest('.mbox,.lmail')) { ui.mailIt = ''; if (!t.closest('[data-a]')) { render(); return; } }
  if ((ui.pPick || ui.howPick) && !t.closest('.pbox,.pw')) { ui.pPick = ''; ui.howPick = ''; if (!t.closest('[data-a]')) { render(); return; } }
  if (ui.coAdd && !t.closest('.coadd2')) { var ci = document.querySelector('.coinp'); if (ci && ci.value.trim()) { ENT.coAddSave(ci); return; } ui.coAdd = false; if (!t.closest('[data-a]')) { render(); return; } }
  if (ui.editCase && !t.closest('.cedit')) { ui.editCase = ''; wasEdit = true; if (!t.closest('[data-a]')) { render(); return; } }
  if (ui.editItem && !t.closest('.tedit')) { ui.editItem = ''; wasEdit = true; if (!t.closest('[data-a]')) { render(); return; } }
  if (ui.linkFrom && !t.closest('.ln.ltgt,.lnew,.linkbar')) { e.preventDefault(); e.stopPropagation(); ui.linkFrom = ''; render(); return; }   // 연결 모드: 점 말고 다른 데 누르면 바로 끝
  var el = t.closest('[data-a]');
  if (!el) { if (blankHit(t)) clearSel(); return; }   // 빈 자리(판 안·밖 어디든) → 고른 줄 풀기
  if (el.tagName === 'TR' && el.getAttribute('data-a') === 'select') { if (blankHit(t, true)) clearSel(); return; }   // 줄의 빈 자리는 고르지 않고 풀기만 (고르기는 이름을 눌러서)
  var fn = ACT[el.getAttribute('data-a')];
  if (fn) { if (el.tagName === 'A') e.preventDefault(); fn(el, e); }
  if (wasEdit && document.querySelector('.tedit,.cedit')) render();   // 다른 곳을 누르면 고치던 칸은 그대로 확정되고 닫힘
});
document.addEventListener('change', function (e) {
  var el = e.target.closest('[data-c]'); if (!el) return;
  var fn = CHG[el.getAttribute('data-c')]; if (fn) fn(el, e);
});
function setPath(path, v) { var p = path.split('.'), o = ui; for (var i = 0; i < p.length - 1; i++) { o = o[p[i]]; if (o == null) return; } o[p[p.length - 1]] = v; }
document.addEventListener('input', function (e) {
  lastKey = Date.now();
  var el = e.target, m = el.getAttribute && el.getAttribute('data-m');
  if (el.classList && el.classList.contains('autoh')) autoH(el);
  if (m) setPath(m, el.type === 'checkbox' ? el.checked : el.value);
  var oi = el.getAttribute && el.getAttribute('data-i'); if (oi && ACT[oi]) ACT[oi](el, e);
});
/* 한글: 마지막 글자를 조합하는 중에 Enter를 치면 브라우저가 그 Enter를 '조합 확정'으로만 넘겨줘(keyCode 229).
 * 그래서 조합이 끝나는 순간에 저장을 대신 실행함. (사파리는 순서가 반대: 조합 끝 → Enter 229) */
/* 앱 전체 규칙: 입력칸에 쓰다가 다른 곳을 누르면(또는 Tab · 창 전환) 그대로 저장 = Enter와 같음. Esc만 취소.
 * 누르는 중에 바로 저장하면 화면이 다시 그려져 누른 단추가 사라지므로, 클릭이 끝난 다음에 저장함. 창(대화상자) 안 칸과 사람 찾기 칸은 제외 */
var pendingCommit = null, escAt = 0, ptrDown = false;
document.addEventListener('mousedown', function () { ptrDown = true; }, true);
document.addEventListener('mouseup', function () { ptrDown = false; setTimeout(commitPending, 0); }, true);
document.addEventListener('focusout', function (e) {
  var el = e.target;
  if (rendering || Date.now() - escAt < 300 || !el.matches || !el.matches('input[data-e],textarea[data-e]')) return;
  if (el.closest('.dlg,.pbox,.mbox') || !(el.value || '').trim()) return;
  var box = el.closest('.add,.pop'); if (box && e.relatedTarget && box.contains(e.relatedTarget)) return;
  pendingCommit = el;
  if (!ptrDown) setTimeout(commitPending, 0);
});
function commitPending() {
  var el = pendingCommit; pendingCommit = null; if (!el) return;
  if (document.contains(el) && document.activeElement === el) return;   // 다시 그 칸으로 돌아옴
  var en = el.getAttribute('data-e'), m = el.getAttribute('data-m'); if (!ENT[en]) return;
  if (m) setPath(m, el.value);
  window.__noFocus = true; try { ENT[en](el); } finally { window.__noFocus = false; ui.focus = ''; }
}
var imeEnter = null, imeTimer = 0, imeFire = 0, compEndAt = 0, entAt = 0;
function fireEnter(el, e) {
  if (!el || !document.contains(el)) return;
  var en = el.getAttribute('data-e'), m = el.getAttribute('data-m');
  if (!en || !ENT[en]) return;
  if (m) setPath(m, el.value);
  ENT[en](el, e);
}
document.addEventListener('compositionstart', function () { composing = true; });
document.addEventListener('compositionend', function (e) {
  composing = false; compEndAt = Date.now();
  var el = imeEnter; imeEnter = null; clearTimeout(imeTimer);
  if (el && el === e.target) imeFire = setTimeout(function () { entAt = Date.now(); fireEnter(el); }, 0);
});
document.addEventListener('keydown', function (e) {
  lastKey = Date.now();
  var el = e.target;
  if (e.key === 'Escape') {
    escAt = Date.now(); pendingCommit = null;
    if (ui.editItem) { ui.editItem = ''; render(); return; }
    if (ui.editCase) { ui.editCase = ''; render(); return; }
    if (ui.coAdd) { ui.coAdd = false; render(); return; }
    if (ui.pPick || ui.howPick) { ui.pPick = ''; ui.howPick = ''; render(); return; }
    if (ui.mailIt) { ui.mailIt = ''; render(); return; }
    if (ui.waitPick) { ui.waitPick = ''; render(); return; }
    if (ui.linkFrom) { ui.linkFrom = ''; render(); return; }
    if (closeFloat()) { render(); return; }
    if (ui.modal) { if (ui.modal.type !== 'tpl' && ui.modal.type !== 'mail') { ui.modal = null; render(); } return; }
    if (ui.add) { ui.add = null; render(); return; }
    if (ui.sel && !(el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) { ui.sel = ''; ui.openItem = ''; ui.drawer = false; saveUi(); render(); return; }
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
    if (isRedo ? redo() : undo()) { render(); var tt = document.getElementById('toast'); if (tt) tt.innerHTML = ''; }   // 사용자: 단축키 땐 아무 알림도 띄우지 말 것
    return;
  }
  var isEnter = e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter';
  if (!isEnter) { imeEnter = null; return; }
  if (!el.getAttribute || !el.getAttribute('data-e')) return;
  if (e.isComposing || e.keyCode === 229) {
    if (!e.isComposing && Date.now() - compEndAt < 120) { e.preventDefault(); compEndAt = 0; fireEnter(el, e); return; }   // 조합이 방금 끝난 뒤 온 Enter
    imeEnter = el; clearTimeout(imeTimer); imeTimer = setTimeout(function () { imeEnter = null; }, 700); return;   // 조합이 끝나면 compositionend 에서 저장
  }
  e.preventDefault(); clearTimeout(imeFire);   // 조합 끝 뒤에 진짜 Enter가 한 번 더 오는 브라우저: 이쪽에서 한 번만
  if (Date.now() - entAt < 120) return;   // 조합 확정으로 이미 저장한 바로 그 Enter
  fireEnter(el, e);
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
/* 빈 자리 = 단추·입력칸·글자 줄이 아닌 곳. 전체 판일 때만 (건 작업판은 고른 건을 보는 화면이라 안 풂) */
function blankHit(t, inRow) { return !!(ui.sel && ui.tab === 'board' && !ui.modal && !t.closest('input,textarea,select,a,button,label,.menu,.pop,.modal,#toast,#upd') && (inRow || !t.closest('[data-a]'))); }
function clearSel() { ui.sel = ''; ui.openItem = ''; ui.drawer = false; ui.add = null; saveUi(); render(); }
ACT.select = function (el) { var id = el.getAttribute('data-id'); if (ui.sel === id && !ui.editCase) { clearSel(); return; } selectCase(id); };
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
  return '<span class="zm" title="화면 배율 (작게 하면 한 화면에 더 많이 보임)"><button class="btn" data-a="zoomStep" data-d="1" aria-label="작게">' + ICO.minus + '</button><button class="btn zv" data-a="zoomAuto" title="자동으로 되돌리기">' + Math.round(z * 100) + '%' + (ui.zoom ? '' : ' 자동') + '</button><button class="btn" data-a="zoomStep" data-d="-1" aria-label="크게">' + ICO.plus + '</button></span>';
}
ACT.zoomStep = function (el) { var z = curZoom(), d = +el.getAttribute('data-d'), i = 0; ZOOMS.forEach(function (v, k) { if (Math.abs(v - z) < Math.abs(ZOOMS[i] - z)) i = k; }); i = Math.max(0, Math.min(ZOOMS.length - 1, i + d)); ui.zoom = ZOOMS[i]; saveUi(); applyZoom(); render(); };
ACT.zoomAuto = function () { ui.zoom = 0; saveUi(); applyZoom(); render(); };
/* 전체 판을 몇 단으로 나눌지: 넓은 화면(QHD · 4K)은 업체를 2~3단으로 나란히 놓아 한 화면에 더 많이 보이게 */
var COL_MIN = 1320;   // 한 단 = 건 칸 + 고객 답 · 내 차례 · 내부 답 세 칸
function boardCols() {
  var w = window.innerWidth; if (w <= 1700) return 1;
  var avail = w / curZoom() - 40;   // 오른쪽 창이 없어서 판이 화면 전체 폭을 씀
  return Math.max(1, Math.min(3, Math.floor(avail / COL_MIN)));
}
var lastCols = 0;
window.addEventListener('resize', function () { applyZoom(); if (mode && ui.tab === 'board' && boardCols() !== lastCols) { if (typing()) pendingRender = true; else render(); } });
