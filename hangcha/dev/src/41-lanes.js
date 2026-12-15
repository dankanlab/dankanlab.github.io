/* ───────── 판: 왼쪽 고객사 목록 + (전체 | 업체 안) + 흐름 띠 ─────────
 * 화면은 둘: 전체(ui.co = '')와 업체 안(ui.co = 업체 id). 업체 안에서는 흐름이 처음부터(끝난 단계 포함) 보임.
 * 띠: 화살표로 이어진 줄들은 같은 가로 줄에 나란히 놓음. 그래서 화살표는 칸 사이 틈에서만 짧게 그려짐.
 * 건 하나 = .crow (왼쪽 이름 칸 .cs + 오른쪽 .lanes). .lanes는 3칸 격자이고, 칸(.cell)은 상자 없이(display:contents) 줄만 격자에 올림 */
var COLS = [['in', 'wait', 'in', '내부 회신 대기'], ['me', 'me', '', '내 차례'], ['cu', 'wait', 'cu', '고객 회신 대기']];

/* 줄마다 놓일 가로 줄 번호를 정함 */
function laneLayout(c, ci, full) {
  var open = { 'in': ci.inn, me: ci.me, cu: ci.cu }, doneBy = { 'in': ci.inDone, me: ci.meDone, cu: ci.cuDone };
  var keep = {}, lim = now() - 7 * DAY;
  if (full) {   // 업체 안: 열린 줄까지 온 길 전부
    var q = ci.inn.concat(ci.me, ci.cu), g = 0;
    while (q.length && g++ < 3000) predsOf(q.pop()).forEach(function (p) { if (showSide(p) === 'done' && !keep[p.id]) { keep[p.id] = 1; q.push(p); } });
  }
  ci.done.forEach(function (d) { if (liveKids(d).some(function (k) { return showSide(IX.item[k]) !== 'done'; })) keep[d.id] = 1; });   // 전체: 열린 줄 바로 앞 한 걸음만
  var rest = {}, shown = [];
  ['in', 'me', 'cu'].forEach(function (k) {
    rest[k] = doneBy[k].filter(function (d) { return !keep[d.id] && (d.doneAt || 0) > lim; }).slice(0, 8);   // 이어진 데 없는 끝난 줄: '끝난 것 n' 안
    var dOpen = ui.doneOpen && ui.doneOpen[c.id + ':' + k];
    shown = shown.concat(open[k], doneBy[k].filter(function (d) { return keep[d.id] || (dOpen && rest[k].indexOf(d) >= 0); }));
  });
  var S = {}; shown.forEach(function (x) { S[x.id] = x; });
  var units = shown.filter(function (x) { var p = parentOf2(x); return !(p && S[p.id]); });   // 하위 일은 윗줄과 한 덩어리
  var U = {}, par = {}, P = {};
  units.forEach(function (u) { U[u.id] = u; par[u.id] = u.id; });
  var find = function (a) { var n = 0; while (par[a] !== a && n++ < 500) a = par[a]; return a; };
  units.forEach(function (u) {
    P[u.id] = predsOf(u).filter(function (p) { return U[p.id] && p.id !== u.id; });
    P[u.id].forEach(function (p) { var a = find(u.id), b = find(p.id); if (a !== b) par[a] = b; });
  });
  var groups = {}, order = [];
  units.forEach(function (u) { var r = find(u.id); if (!groups[r]) { groups[r] = []; order.push(r); } groups[r].push(u); });
  var minC = function (g) { return Math.min.apply(null, g.map(function (u) { return u.c || 0; })); };
  var flows = order.map(function (r) { return groups[r]; }).filter(function (g) { return g.length > 1; }).sort(function (a, b) { return minC(a) - minC(b); });
  var row = {}, inBand = {}, bands = [], next = 1;
  flows.forEach(function (g) {
    var depth = {}, dep = function (u, n) {
      if (depth[u.id] != null) return depth[u.id];
      depth[u.id] = 0; if (n > 60) return 0;
      var m = 0; P[u.id].forEach(function (p) { m = Math.max(m, dep(p, n + 1) + 1); });
      return (depth[u.id] = m);
    };
    g.forEach(function (u) { dep(u, 0); });
    g.sort(function (a, b) { return depth[a.id] - depth[b.id] || (a.c || 0) - (b.c || 0); });
    var occ = {}, loc = {}, h = 0;
    g.forEach(function (u) {   // 앞 줄과 칸이 다르면 같은 가로 줄, 같으면(또는 자리가 찼으면) 아래 줄
      var k = colKey(u), r = 0;
      P[u.id].forEach(function (p) { if (loc[p.id] != null) r = Math.max(r, loc[p.id] + (colKey(p) === k ? 1 : 0)); });
      while (occ[r + k]) r++;
      occ[r + k] = 1; loc[u.id] = r; h = Math.max(h, r + 1);
    });
    g.forEach(function (u) { row[u.id] = next + loc[u.id]; inBand[u.id] = 1; });
    bands.push({ a: next, b: next + h, color: g.map(linkColor).filter(Boolean)[0] || '' });
    next += h;
  });
  var nL = 0;   // 이어진 데 없는 줄: 띠들 아래에 칸마다 차례로
  ['in', 'me', 'cu'].forEach(function (k) { var i = 0; units.forEach(function (u) { if (row[u.id] == null && colKey(u) === k) row[u.id] = next + i++; }); nL = Math.max(nL, i); });
  return { units: units, shown: shown, row: row, inBand: inBand, bands: bands, last: next + nL, rest: rest };
}
function lanesHtml(c, ci, full) {
  var L = laneLayout(c, ci, full), live = !c.closed, LF = ui.linkFrom && IX.item[ui.linkFrom];
  var h = '<div class="lanes" data-id="' + c.id + '">';
  L.bands.forEach(function (b) { h += '<div class="band" style="grid-row:' + b.a + ' / ' + b.b + (b.color ? ';--lc:' + b.color : '') + '" aria-hidden="true"></div>'; });
  COLS.forEach(function (d) {
    var col = d[0], side = d[1], name = d[3], WA = ' data-side="' + side + '" data-who="' + d[2] + '"';
    var adding = ui.add && ui.add.caseId === c.id && ui.add.side === side && (side === 'me' || (ui.add.who === 'in' ? 'in' : 'cu') === col);
    h += '<div class="cell c-' + col + '" data-a="addOpen" data-id="' + c.id + '"' + WA + '>';
    L.units.forEach(function (u) {
      if (colKey(u) !== col) return;
      var html = lineHtml(u, 'board');
      if (L.inBand[u.id]) html = html.replace(' data-dg="1"', '');   // 띠 안의 줄은 흐름 순서대로라 끌어서 순서를 못 바꿈
      if (!u.parent && !subFolded(u)) L.shown.forEach(function (y) { if (y.parent === u.id && parentOf2(y)) html += lineHtml(y, 'board'); });
      h += '<div class="lu' + (L.inBand[u.id] ? ' inb' : '') + '" style="grid-row:' + L.row[u.id] + '">' + html + '</div>';
    });
    var dk = c.id + ':' + col, dOpen = ui.doneOpen && ui.doneOpen[dk], rest = L.rest[col];
    h += '<div class="qrow' + (adding ? ' adding' : '') + '" style="grid-row:' + L.last + '">';
    if (adding) h += addBoxHtml();
    else if (live && !ui.linkFrom) h += '<input type="text" class="qline" data-a="noop" data-fk="ql-' + c.id + '-' + col + '" data-case="' + c.id + '"' + WA + ' data-e="qlineSave" placeholder="여기에 입력하고 Enter" aria-label="' + name + ' 바로 쓰기">';
    if (rest.length) h += '<button type="button" class="dmore" data-a="doneMore" data-k="' + dk + '">' + (dOpen ? '끝난 것 접기' : '끝난 것 ' + rest.length) + '</button>';
    if (LF && LF.caseId === c.id && side !== colOf(LF)) h += '<button class="lnew" data-a="linkNew"' + WA + '>+ 다음 ' + name + ' 쓰고 바로 잇기</button>';
    h += '</div></div>';
  });
  return h + '</div>';
}
/* 끌어 놓을 칸 찾기: 줄 위면 그 줄의 칸, 빈 자리면 가로 위치로 */
function cellAt(under, x) {
  if (!under || !under.closest) return null;
  var c = under.closest('.cell[data-side]'); if (c) return c;
  var g = under.closest('.lanes'); if (!g) { var row = under.closest('.bd .crow[data-id]'); g = row && row.querySelector('.lanes'); }
  if (!g) return null;
  var cells = g.querySelectorAll('.cell[data-side]'), r = g.getBoundingClientRect();
  if (window.innerWidth <= 900 || !r.width) return null;
  return cells[Math.max(0, Math.min(2, Math.floor((x - r.left) / (r.width / 3))))] || null;
}

function pmBtn(open, a, id, label) { var t = open ? label + ' 접기' : label + ' 펼치기'; return '<button type="button" class="pm" data-a="' + a + '" data-id="' + id + '" aria-expanded="' + open + '" title="' + t + '" aria-label="' + t + '">' + (open ? ICO.pmM : ICO.pmP) + '</button>'; }
function sumText(x) { return '<span class="fsum">내 차례 ' + x.me + ' · 내부 ' + x.inn + ' · 고객 ' + x.cu + '</span>'; }
function meCount(co) { var n = 0; casesOf(co.id, false).forEach(function (c) { n += caseItems(c.id).me.length; }); return n; }
function crowHtml(c, full) {
  var ci = caseItems(c.id), lot = isLot(c) && parentOf(c), kids = !isLot(c) ? lotsOfOrder(c) : [], voy = c.kind === 'voy', folded = isFolded(c), fs = folded ? sumOf([c].concat(kids)) : null;
  var nm = ui.editCase === c.id ? '<textarea rows="1" class="inp cedit autoh" data-fk="cedit" data-c="caseRename" data-e="caseRenameDone" data-case="' + c.id + '" placeholder="이름을 여기에 입력하고 Enter (예: PO 2412)" aria-label="건 이름">' + esc(c.name) + '</textarea>' : '<strong class="nm" title="' + esc(caseTitle(c)) + '">' + esc(c.name) + '</strong>';
  var tools = '';
  if (c.closed) tools = '<span class="ctools on"><button type="button" class="ctool" data-a="caseReopen" data-id="' + c.id + '">다시 열기</button></span>';
  else if (!folded) tools = '<span class="ctools">' +
    (lot ? '' : voy ? '<button type="button" class="ctool" data-a="lotAdd" data-id="' + c.id + '" title="납품 회차(1차 · 2차 …) 한 줄 더하기">' + ICO.plus + '회차</button>' : '<button type="button" class="ctool" data-a="newCaseOpen" data-parent="' + c.id + '" title="이 건 아래에 따로 챙길 줄 만들기">' + ICO.plus + '하위</button>') +
    '<button type="button" class="ctool" data-a="factOpen" data-case="' + c.id + '" title="메모: ETA · 품번 · 담당자 · END USER처럼 이 건에서 계속 볼 것">메모</button></span>';
  return '<div class="crow' + (ui.sel === c.id ? ' sel' : '') + (lot ? ' lotr' : '') + (folded ? ' cfold' : '') + (c.closed ? ' closed' : '') + '" data-a="select" data-id="' + c.id + '">' +
    '<div class="cs"><div class="c1">' + (kids.length || folded ? pmBtn(!folded, 'fold', c.id, voy ? '이 주문과 회차' : '이 건과 하위 건') : '') +
    (lot ? '<span class="kidtag">' + (lot.kind === 'voy' ? '회차' : '하위') + '</span>' : '') + nm + (folded ? '<span class="foldtag">접힘</span>' : '') + tools +
    (TOUCH || c.closed ? '' : '<button type="button" class="xdel" data-a="caseDelQuick" data-id="' + c.id + '" title="이 줄 지우기 (Ctrl+Z로 되돌리기)" aria-label="이 줄 지우기">' + ICO.x + '</button>') + '</div>' +
    (folded ? '' : euHtml(c) + factsBoardHtml(c, full)) + '</div>' +
    (fs ? '<div class="fsumw" data-a="fold" data-id="' + c.id + '">' + sumText(fs) + '</div>' : lanesHtml(c, ci, full)) + '</div>';
}
function coToolsHtml(co) {
  var memo = (co.memo || '').trim();
  return '<button type="button" class="coadd" data-a="newCaseOpen" data-co="' + co.id + '" title="' + esc(co.name) + '에 새 건 추가" aria-label="' + esc(co.name) + '에 새 건 추가">' + ICO.plus + '</button>' +
    '<button type="button" class="comemo' + (memo ? ' has' : '') + '" data-a="coMemo" data-id="' + co.id + '" title="' + esc(memo || '이 업체 메모') + '">메모' + (memo ? '<i class="nd"></i>' : '') + '</button>';
}
function coConHtml(co) {
  var ls = (co.contact || '').split('\n').filter(Boolean);
  return '<button type="button" class="cocon' + (ls.length ? '' : ' empty') + '" data-a="coEdit" data-id="' + co.id + '" title="업체 정보 고치기">' + (ls.length ? '<span class="tx">' + esc(ls.join('  ·  ')) + '</span>' : '+ 정식 이름 · 담당자') + '</button>';
}
function railHtml(cos) {
  var h = '<nav class="rail" aria-label="고객사"><button type="button" class="ri' + (ui.co ? '' : ' on') + '" data-a="goCo" data-id=""><span class="tx">전체</span></button><div class="rh">고객사</div>';
  cos.forEach(function (co) {
    var n = meCount(co), on = ui.co === co.id;
    h += '<button type="button" class="ri' + (on ? ' on' : '') + '" data-a="goCo" data-id="' + co.id + '" title="' + esc(co.name) + '"><span class="tx">' + esc(co.name) + '</span>' + (n ? '<span class="n" title="내 차례 ' + n + '">' + n + '</span>' : '') + '</button>';
    if (on) casesOf(co.id, false).forEach(function (c) { h += '<button type="button" class="ri k' + (isLot(c) ? ' k2' : '') + (ui.sel === c.id ? ' cur' : '') + '" data-a="goCase" data-id="' + c.id + '" title="' + esc(caseTitle(c)) + '"><span class="tx">' + esc(c.name) + '</span></button>'; });
  });
  return h + coAddHtml() + '</nav>';
}
/* 건 하나(와 그 아래 회차 · 하위 건) = 흰 카드 하나 */
function cardsHtml(arr, full) {
  var ids = {}, h = '', open = false; arr.forEach(function (c) { ids[c.id] = 1; });
  arr.forEach(function (c) {
    var p = parentOf(c);
    if (!(p && ids[p.id] && open)) { h += (open ? '</div>' : '') + '<div class="cgrp">'; open = true; }
    h += crowHtml(c, full);
  });
  return h + (open ? '</div>' : '');
}
function boardHtml() {
  var cos = companies(); if (ui.co && !IX.company[ui.co]) ui.co = '';
  var full = !!ui.co, list = full ? [IX.company[ui.co]] : cos, body = '', head;
  list.forEach(function (co) {
    var cs = casesOf(co.id, false), coOpen = full || !(ui.coFold && ui.coFold[co.id]);
    body += '<section class="cog" data-co="' + co.id + '">';
    if (!full) {
      var tot = coOpen ? null : sumOf(cs);
      body += '<div class="cohr' + (coOpen ? '' : ' cofold') + '" data-id="' + co.id + '">' + pmBtn(coOpen, 'coFold', co.id, '업체') +
        '<button type="button" class="coname" data-a="goCo" data-id="' + co.id + '" title="' + esc(co.name) + ' 안으로 들어가기"><strong>' + esc(co.name) + '</strong>' + ICO_GO + '</button>' +
        coToolsHtml(co) + (TOUCH ? '' : '<button type="button" class="xdel" data-a="coDelQuick" data-id="' + co.id + '" title="업체 지우기 (Ctrl+Z로 되돌리기)" aria-label="' + esc(co.name) + ' 지우기">' + ICO.x + '</button>') +
        (tot ? '<span class="foldtag">접힘</span>' + sumText(tot) : '') + '</div>';
    }
    if (coOpen) {
      var shown = cs.filter(function (c) { var p = parentOf(c); return !(p && !p.closed === !c.closed && p.companyId === co.id && isFolded(p) && ui.sel !== c.id); });
      body += cs.length ? cardsHtml(shown, full) : '<div class="cgrp none"><button type="button" class="addcase" data-a="newCaseOpen" data-co="' + co.id + '">' + ICO.plus + '건 추가</button></div>';
      if (full) {
        var closed = casesOf(co.id, true);
        if (closed.length) body += '<button type="button" class="closedb" data-a="toggleClosed" aria-expanded="' + !!ui.showClosed + '">끝난 건 ' + closed.length + '</button>' + (ui.showClosed ? cardsHtml(closed, full) : '');
      }
    }
    body += '</section>';
  });
  if (full) {
    var co = IX.company[ui.co];
    head = '<div class="bhead"><div class="bcrumb"><button type="button" class="lnk" data-a="goCo" data-id="">전체</button><span aria-hidden="true">›</span><span>' + esc(co.name) + '</span></div>' +
      '<div class="btitle"><h2 class="big">' + esc(co.name) + '</h2>' + coToolsHtml(co) + '</div>' +
      '<div class="binfo">' + (co.full ? '<span class="cofull">' + esc(co.full) + '</span>' : '') + coConHtml(co) + ((co.memo || '').trim() ? '<button type="button" class="comemot" data-a="coMemo" data-id="' + co.id + '" title="업체 메모 고치기">' + esc(co.memo.trim()) + '</button>' : '') + '</div></div>';
  } else head = '<div class="bhead"><div class="btitle"><h2 class="big">전체</h2></div></div>';
  if (!cos.length) body = '<div class="empty0"><strong>아직 업체와 건이 없어.</strong><span class="mut">건 추가로 업체와 첫 건을 만들거나, 받아 둔 파일이 있으면 가져와.</span><div class="row"><button class="btn pri" data-a="caseNew">건 추가</button><button class="btn" data-a="import">파일에서 가져오기</button></div></div>';
  var colh = cos.length ? '<div class="colh" aria-hidden="true"><div></div><div class="colg"><span class="c-in">' + ICO_L + '내부 회신 대기</span><span class="c-me">내 차례</span><span class="c-cu">고객 회신 대기' + ICO_R + '</span></div></div>' : '';
  var LF = ui.linkFrom && IX.item[ui.linkFrom];
  var banner = LF ? '<div class="linkbar"><span class="cdot on"></span><span class="tx"><b>' + esc(itemText(LF)) + '</b> 다음으로 이어질 줄의 점을 눌러.</span><button class="btn md pri" data-a="linkEnd">완료</button></div>' : '';
  lastCols = 1;
  return '<main class="main board' + (LF ? ' linking' : '') + (full ? ' inco' : '') + '">' + railHtml(cos) +
    '<section class="bpane"><div class="scroll bscroll bd" data-sc="board">' + head + banner + colh + body + '<div class="bend" aria-hidden="true"></div></div></section></main>';
}
var ICO_GO = '<svg class="cgo" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg>';
/* 업체 안으로 들어가기 / 전체로 나오기. 브라우저 · 폰의 뒤로 가기로도 나옴 (주소는 안 바꿈) */
ACT.goCo = function (el, e) {
  if (e) e.stopPropagation();
  var id = el.getAttribute('data-id') || ''; if (id && !IX.company[id]) id = '';
  if ((ui.co || '') === id) return;
  closeFloat(); ui.co = id; ui.sel = ''; ui.add = null; ui.editCase = ''; ui.editItem = ''; ui.linkFrom = '';
  try { if (id) history.pushState({ hcCo: id }, ''); else history.replaceState({ hcCo: '' }, ''); } catch (x) {}
  render();
  var b = document.querySelector('[data-sc="board"]'); if (b) b.scrollTop = 0;
};
window.addEventListener('popstate', function (e) {
  if (!mode) return;
  var id = (e.state && e.state.hcCo) || ''; ui.co = IX.company[id] ? id : '';
  closeFloat(); ui.sel = ''; ui.add = null; if (typing()) pendingRender = true; else render();
});
ACT.toggleClosed = function () { ui.showClosed = !ui.showClosed; render(); };
ACT.caseReopen = function (el, e) { if (e) e.stopPropagation(); var c = IX.cs[el.getAttribute('data-id')]; if (c) change(function () { c.closed = false; touch('cases', c); }, '다시 열었어: ' + c.name); };
