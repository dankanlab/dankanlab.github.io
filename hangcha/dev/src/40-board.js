/* ───────── 전체 판 (처음 E안) ───────── */
function caseBadge(c, ci) {
  var st = stageState(c), cur = curStep(c), late = ci.me.concat(ci.wait).some(isLate);
  if (st === 'doing') return '<span class="pn' + (late ? ' late' : '') + '">' + esc(cur.no) + '</span>';
  if (st === 'none') return '<span class="pn flat' + (late ? ' late' : '') + '">–</span>';
  if (st === 'end') return '<span class="pn end">✓</span>';
  return '<span class="pn none" aria-hidden="true"></span>';
}
function hasShipDates(c) { return isLot(c) || (c.kind === 'voy' && !lotsOfOrder(c).length); }
/* 전체 판에서 바로 눌러 고치는 칸: 대수 · 운송 · 출하 · 반입 */
function efsHtml(c) {
  if (c.kind !== 'voy' && !isLot(c)) return '';
  var B = function (k, label, cls, tip) { return '<button type="button" class="ef' + (cls ? ' ' + cls : '') + '" data-a="efOpen" data-case="' + c.id + '" data-k="' + k + '" title="' + tip + ' · 눌러서 바로 고치기">' + label + '</button>'; };
  var h = B('qty', c.qty ? (isLot(c) ? '' : '총 ') + esc(c.qty) + '대' : '대수 ?', c.qty ? '' : 'q', '대수');
  if (hasShipDates(c)) {
    h += B('mode', c.mode ? modeName(c.mode) : '운송 ?', c.mode ? '' : 'q', '운송 방식');
    h += B('ship', '출하 ' + (c.ship ? esc(rddLabel(c.ship, 1)) : '?'), (c.ship ? 'in' : 'q') + (dateClash(c) ? ' bad' : ''), '출하일 (우리)' + (c.shipAuto ? ' · 자동' : ''));
    h += B('date', '반입 ' + (c.date ? esc(rddLabel(c.date, 1)) : '?'), (c.date ? 'cu' : 'q') + (dateClash(c) ? ' bad' : ''), '반입일 (고객사)');
  }
  return '<span class="efs">' + h + '</span>';
}
ACT.efOpen = function (el, e) {
  if (e) e.stopPropagation();
  var r = el.getBoundingClientRect(), k = el.getAttribute('data-k'), cid = el.getAttribute('data-case');
  if (ui.pop && ui.pop.type === 'ef' && ui.pop.caseId === cid && ui.pop.k === k) { ui.pop = null; render(); return; }
  ui.menu = false;
  ui.pop = { type: 'ef', caseId: cid, k: k, x: Math.max(8, Math.min(r.left, window.innerWidth - 340)), y: Math.min(r.bottom + 6, window.innerHeight - 200) };
  ui.focus = k === 'qty' || k === 'name' ? 'efIn' : ''; render();
};
function efPopHtml(p) {
  var c = IX.cs[p.caseId]; if (!c) return '';
  var k = p.k, t = caseTitle(c), body;
  if (k === 'qty') body = '<div class="row" style="padding:4px 8px 8px"><input type="number" min="0" inputmode="numeric" class="inp" style="width:110px" data-fk="efIn" data-c="efQty" data-e="efDone" data-case="' + c.id + '" value="' + esc(c.qty || '') + '"><span class="mut">대</span></div>';
  else if (k === 'name') body = '<div class="row" style="padding:4px 8px 8px"><input type="text" class="inp" style="width:240px" data-fk="efIn" data-c="efName" data-e="efDone" data-case="' + c.id + '" value="' + esc(c.name) + '"></div>';
  else if (k === 'mode') body = '<div style="padding:4px 8px 8px">' + modeBtns(c.mode, 'data-case="' + c.id + '"') + leadHint(c.mode) + '</div>';
  else body = '<div style="padding:4px 8px 8px;width:320px">' + dateSelHtml(c[k], 'data-case="' + c.id + '" data-k="' + k + '"') + (k === 'ship' && c.shipAuto ? '<small class="mut">지금은 반입일에서 자동으로 계산한 값이야. 고르면 그 값으로 고정돼.</small>' : '') + (dateClash(c) ? '<small style="color:#A31D15">반입이 출하보다 빠르거나 같아.</small>' : '') + '</div>';
  var lab = { qty: '대수', name: '이름', mode: '운송 방식', ship: '출하일 (우리)', date: '반입일 (고객사)' }[k];
  return '<div class="pop efp" style="left:' + zx(p.x) + 'px;top:' + zx(p.y) + 'px"><div class="ph">' + esc(t) + ' · ' + lab + '</div>' + body + '</div>';
}
CHG.efQty = function (el) { var c = IX.cs[el.getAttribute('data-case')]; if (!c) return; var v = el.value.replace(/[^\d]/g, ''); if (v === (c.qty || '')) return; change(function () { c.qty = v; touch('cases', c); }, '대수를 바꿨어'); };
CHG.efName = function (el) { var c = IX.cs[el.getAttribute('data-case')]; if (!c) return; var v = el.value.trim(); if (!v || v === c.name) return; change(function () { c.name = v; touch('cases', c); }, '이름을 바꿨어'); };
ENT.efDone = function (el) { var f = CHG[el.getAttribute('data-c')]; if (f) f(el); ui.pop = null; render(); };
function caseSub(c, noDates) {
  var st = stageState(c), cur = curStep(c), a = [];
  if (c.kind === 'voy') { var ks = lotsOfOrder(c); if (ks.length) a.push((c.qty && !noDates ? c.qty + '대 · ' : '') + (ks.length > 1 ? ks.length + '번 나눠 납품' : '한 번에 납품')); else if (c.qty && !noDates) a.push(c.qty + '대'); }
  if (!noDates && hasShipDates(c)) { a.push((isLot(c) && c.qty ? c.qty + '대 · ' : '') + (c.mode ? modeName(c.mode) + ' · ' : '') + '출하 ' + (c.ship ? rddLabel(c.ship, 1) : '확인 필요') + ' · 반입 ' + (c.date ? rddLabel(c.date, 1) : '확인 필요')); }
  if (c.kind === 'past') a.push('지난 납품 건'); else if (c.kind === 'misc') a.push('종합'); else if (c.kind === 'new') a.push('신규 업체 준비');
  if (st === 'doing') a.push(cur.name); else if (st === 'unknown') a.push(isLot(c) ? '시작 전' : '단계 확인 필요'); else if (st === 'next') a.push('다음 단계 고르기'); else if (st === 'end') a.push('모든 단계 끝');
  var dd = ddText(c); if (dd && !(isLot(c) && dd === '일정 확인 필요')) a.push(dd);
  return a.join(' · ');
}
/* 주문 접기: 접으면 회차 줄이 숨고, 주문 줄에 회차들 숫자를 모아 보여줌 */
function isFolded(c) { return !!(ui.fold && ui.fold[c.id]); }
ACT.fold = function (el, e) { if (e) e.stopPropagation(); var id = el.getAttribute('data-id'); ui.fold = ui.fold || {}; if (ui.fold[id]) delete ui.fold[id]; else ui.fold[id] = 1; saveUi(); render(); };
ACT.coFold = function (el, e) { if (e) e.stopPropagation(); var id = el.getAttribute('data-id'); ui.coFold = ui.coFold || {}; if (ui.coFold[id]) delete ui.coFold[id]; else ui.coFold[id] = 1; saveUi(); render(); };
/* 접은 줄에 남길 숫자 */
function sumOf(cs) {
  var o = { me: 0, wait: 0, late: 0, soon: 0 }, n = now();
  cs.forEach(function (x) { if (x.closed) return; var ci = caseItems(x.id); o.me += ci.me.length; o.wait += ci.wait.length; ci.me.concat(ci.wait).forEach(function (it) { if (isLate(it)) o.late++; else if (it.due && (dayDiff(it.due, n) <= 0 || it.due - n < 3 * HOUR)) o.soon++; }); });
  return o;
}

/* ───────── 하위 일: it.parent = 부모 안건(내 차례, 한 단계만). 부모와 따로 끝냄 ───────── */
function parentOf2(it) { var p = it && it.parent && IX.item[it.parent]; return p && !p.del && p.caseId === it.caseId && !p.parent ? p : null; }
function subsOf(it) { return itemsOf(it.caseId).filter(function (x) { return x.parent === it.id && !x.del; }).sort(function (a, b) { return (a.c || 0) - (b.c || 0); }); }
function subFolded(it) { return !!(ui.subFold && ui.subFold[it.id]); }
/* 부모 바로 밑에 하위를 붙여서 순서 정리 */
function nestItems(list) {
  var ids = {}; list.forEach(function (x) { ids[x.id] = 1; });
  var out = [];
  list.forEach(function (x) {
    var p = parentOf2(x); if (p && ids[p.id]) return;   // 부모 밑에서 나옴
    out.push(x);
    if (!x.parent && !subFolded(x)) list.forEach(function (y) { if (y.parent === x.id && parentOf2(y)) out.push(y); });
  });
  return out;
}
ACT.subFold = function (el, e) { if (e) e.stopPropagation(); var id = el.getAttribute('data-id'); ui.subFold = ui.subFold || {}; if (ui.subFold[id]) delete ui.subFold[id]; else ui.subFold[id] = 1; render(); };
ACT.addSub = function (el, e) {
  if (e) e.stopPropagation();
  var it = IX.item[el.getAttribute('data-id')]; if (!it) return;
  if (ui.subFold) delete ui.subFold[it.id];
  ui.add = { caseId: it.caseId, side: 'me', ref: '', parent: it.id, text: '', who: '', until: '', after: '', afterText: '', noParse: false };
  ui.focus = 'add'; selectCase(it.caseId, true, true);
};
ACT.addNoParent = function () { if (ui.add) { ui.add.parent = ''; ui.focus = 'add'; render(); } };
ACT.unSub = function (el) { var it = IX.item[el.getAttribute('data-id')]; if (it) change(function () { it.parent = ''; touch('items', it); }, '하위에서 뺐어'); };
function lineHtml(it, where) {
  var s = showSide(it), late = isLate(it), open = ui.openItem === it.id && where === 'board';
  var isSub = !!parentOf2(it), subs = !it.parent && s !== 'wait' ? subsOf(it) : [], subOpen = subs.filter(function (x) { return showSide(x) !== 'done'; });
  var hideUrg = subs.length && subFolded(it) ? subOpen.some(isLate) ? 'late' : subOpen.some(function (x) { return x.due && (dayDiff(x.due, now()) <= 0 || x.due - now() < 3 * HOUR); }) ? 'soon' : '' : '';
  var chips = (s === 'wait' || isEsc(it) ? whoChip(it.who) : '') + chipHtml(dueChip(it));
  var txt = esc(itemText(it));
  var LF = ui.linkFrom && IX.item[ui.linkFrom], lkCls = LF ? (LF.id === it.id ? ' lsrc' : LF.caseId === it.caseId ? ' ltgt' + (linked(LF, it) ? ' lon' : '') : '') : '';
  var past = where === 'board' && (IX.kids[it.id] || []).some(function (k) { var x = IX.item[k]; return x && !x.del; });
  var lcc = linkColor(it), ht = lcc ? chainHeight(it) : 0;
  var h = '<div class="ln' + (lcc ? ' inch t' + (ht === 0 ? 3 : ht <= 2 ? 2 : 1) : '') + (isSub ? ' subl' : '') + (hideUrg ? ' ' + hideUrg : '') + (past ? ' cpast' : '') + (late ? ' late' : (s !== 'done' && it.due && (dayDiff(it.due, now()) <= 0 || it.due - now() < 3 * HOUR)) ? ' soon' : '') + (s === 'done' ? ' done' : '') + (open ? ' open' : '') + lkCls + '"' + (lcc ? ' style="--lc:' + lcc + '"' : '') + ' draggable="' + (s === 'done' || TOUCH ? 'false' : 'true') + '" data-a="itemOpen" data-id="' + it.id + '">';
  if (lkCls.indexOf('ltgt') >= 0) { var opp = colOf(LF) !== colOf(it); if (!opp) h = h.replace('class="ln', 'class="ln lsame'); h += '<span class="cdot' + (opp ? '' : ' sm') + '" aria-label="여기에 연결"></span>'; }
  if (s === 'wait') h += CLOCK;
  else h += '<input type="checkbox" data-c="itemDone" data-id="' + it.id + '"' + (s === 'done' ? ' checked' : '') + ' aria-label="' + (s === 'done' ? '다시 열기' : '끝으로 표시') + '">';
  var lc = linkColor(it);
  if (s === 'me') { var wk = (IX.kids[it.id] || []).filter(function (k) { return IX.item[k] && showSide(IX.item[k]) === 'wait'; }).length; if (wk) chips = '<span class="chip line">답 기다리는 중 ' + wk + '</span>' + chips; }
  if (subs.length) h += '<button type="button" class="chip line subc" data-a="subFold" data-id="' + it.id + '" title="' + (subFolded(it) ? '하위 펼치기' : '하위 접기') + '">' + (subFolded(it) ? '▸' : '▾') + ' ' + (subs.length - subOpen.length) + '/' + subs.length + '</button>';
  if (ui.editItem === it.id) h += '<input type="text" class="inp tedit" data-fk="tedit" data-c="itemRename" data-e="teditDone" data-id="' + it.id + '" value="' + esc(it.text) + '" aria-label="안건 고치기">';
  else h += '<span class="tx" title="' + txt + ' · 눌러서 바로 고치기">' + txt + '</span>' + chips;
  if (ui.editItem === it.id) return h + '</div>';
  h += '<span class="qa">' + (TOUCH ? '' : '<button class="qdel" data-a="itDelete" data-id="' + it.id + '" title="삭제 (Ctrl+Z로 되돌리기)" aria-label="삭제">−</button>') + '<button data-a="itemMore" data-id="' + it.id + '" title="기한 · 누구 답 · 기록 · 연결" aria-label="자세히">⋯</button>';
  if (s !== 'done') {
    if (isEsc(it)) h += '<button data-a="itReply" data-id="' + it.id + '">회신 필요</button><button data-a="itRetry" data-id="' + it.id + '">다시 기다림</button><button data-a="itDone" data-id="' + it.id + '">종료</button>';
    else if (s === 'wait') h += '<button data-a="itReply" data-id="' + it.id + '">회신 필요</button><button data-a="itDone" data-id="' + it.id + '">종료</button>';
    else h += (isSub || it.parent ? '' : '<button data-a="addSub" data-id="' + it.id + '" title="이 일의 한 조각을 밑에 붙여">+ 하위</button>') + '<button data-a="addReply" data-id="' + it.id + '" title="이 일에 대해 기다릴 답을 답 기다림 칸에 바로 써. 자동으로 이어져">+ 답 기다림</button>';
    h += '</span>';
  }
  return h + '</div>';
}
function pickRow(label, key, opts, val, act, id) {
  return '<div class="pick"><span class="pl">' + label + '</span>' + opts.map(function (o) {
    return '<button type="button" class="fl ' + (o[2] || '') + (val === o[0] ? ' on' : '') + '" data-keep="1" data-a="' + act + '" data-k="' + key + '" data-v="' + o[0] + '"' + (id ? ' data-id="' + id + '"' : '') + '>' + o[1] + '</button>';
  }).join('') + '</div>';
}
var WHO_OPTS = [['cu', '고객', 'cu'], ['in', '내부', 'in']];
var UNTIL_WAIT = [['1h', '1시간'], ['today', '오늘 안'], ['tomorrow', '내일'], ['3d', '3일'], ['', '없음']];
var UNTIL_ME = [['today', '오늘'], ['tomorrow', '내일'], ['3d', '3일'], ['', '없음']];
var AFTER_OPTS = [['mail', '재촉 메일'], ['call', '전화'], ['custom', '직접 쓰기']];
function addPreview() {
  var a = ui.add; if (!a || a.until || a.noParse) return a && a.noParse ? '<span class="hint">날짜로 안 읽고 글자 그대로 넣어.</span>' : '';
  var p = parseDue(a.text || ''); if (!p) return '';
  return '<button type="button" class="chip amber" data-keep="1" data-a="addNoParse" title="누르면 날짜로 안 읽어">' + esc(dueLabel(p.due, p.day)) + (a.side === 'wait' ? '까지' : '') + '로 잡힘 ✕</button>';
}
function addBoxHtml() {
  var a = ui.add, h = '<div class="add" data-a="noop">', par = a.ref && IX.item[a.ref];
  var pa = a.parent && IX.item[a.parent];
  if (pa) h += '<div class="row addref"><span class="tx">└ ' + esc(itemText(pa)) + '의 하위로</span><button type="button" class="lnk" data-keep="1" data-a="addNoParent">따로 쓰기</button></div>';
  if (par) h += '<div class="row addref"><i class="lk" style="background:' + (linkColor(par) || LINK_COLORS[0]) + '"></i><span class="tx">↳ ' + esc(itemText(par)) + '에 이어서</span><button type="button" class="lnk" data-keep="1" data-a="addNoRef" aria-label="잇지 않기">✕</button></div>';
  h += '<input type="text" data-fk="add" data-m="add.text" data-e="addSave" data-i="addPrev" value="' + esc(a.text) + '" placeholder="' + (a.side === 'wait' ? '기다리는 답을 쓰고 Enter' : '내가 할 일을 쓰고 Enter (예: 수주검토 회의 내일 10:30)') + '" aria-label="' + (a.side === 'wait' ? '답 기다리는 것 쓰기' : '내 차례 쓰기') + '">';
  if (a.side === 'wait') {
    h += pickRow('누구 답', 'who', WHO_OPTS, a.who, 'addPick') + pickRow('언제까지', 'until', UNTIL_WAIT, a.until, 'addPick') + pickRow('지나면', 'after', AFTER_OPTS, a.after, 'addPick');
    if (a.after === 'custom') h += '<input type="text" data-fk="addAfter" data-m="add.afterText" data-e="addSave" value="' + esc(a.afterText || '') + '" placeholder="기한이 지나면 할 일 (예: 팀장께 보고)" aria-label="지나면 할 일">';
  } else h += pickRow('언제까지', 'until', UNTIL_ME, a.until, 'addPick');
  return h + '<div class="row" style="min-height:22px"><span id="addPrev">' + addPreview() + '</span><span class="hint sp">Enter 저장 · Esc 닫기</span></div></div>';
}
function cellHtml(c, side, list, done, live) {
  var adding = ui.add && ui.add.caseId === c.id && ui.add.side === side;
  var lim = now() - 7 * DAY, recent = (done || []).filter(function (it) { return (it.doneAt || 0) > lim; }).slice(0, 8);
  var dk = c.id + ':' + side, dOpen = ui.doneOpen && ui.doneOpen[dk], more = recent.length - 1;
  if (!dOpen && more > 0) recent = recent.slice(0, 1);
  var h = '<td class="cell" data-a="addOpen" data-id="' + c.id + '" data-side="' + side + '"><div class="col">';
  h += list.length || recent.length ? nestItems(list.concat(recent)).map(function (it) { return lineHtml(it, 'board'); }).join('') : (adding || live ? '' : '<span class="none">없음</span>');
  if (more > 0) h += '<button type="button" class="dmore" data-a="doneMore" data-k="' + dk + '">' + (dOpen ? '끝난 것 접기 ▴' : '끝난 것 ' + more + '개 더 ▾') + '</button>';
  h += adding ? addBoxHtml() : '';
  if (live && !adding && !ui.linkFrom) h += '<input type="text" class="qline" data-a="noop" data-fk="ql-' + c.id + '-' + side + '" data-case="' + c.id + '" data-side="' + side + '" data-e="qlineSave" placeholder="+ ' + (side === 'wait' ? '기다리는 답' : '내 차례') + ' 쓰고 Enter" aria-label="' + (side === 'wait' ? '답 기다림 바로 쓰기' : '내 차례 바로 쓰기') + '">';
  var LF = ui.linkFrom && IX.item[ui.linkFrom];
  if (LF && LF.caseId === c.id && side !== colOf(LF)) h += '<button class="lnew" data-a="linkNew" data-side="' + side + '">+ 다음 ' + (side === 'wait' ? '답 기다림' : '내 차례') + ' 쓰고 바로 잇기</button>';
  return h + '</div>' + (adding || live ? '' : '<button class="cellplus" data-a="addOpen" data-id="' + c.id + '" data-side="' + side + '" aria-label="' + (side === 'wait' ? '답 기다리는 것 쓰기' : '내 차례 쓰기') + '" title="여기에 쓰기">+</button>') + '</td>';
}
function boardHtml() {
  var cos = companies(), rows = '', meN = 0, waitN = 0, dues = [];
  var pm = function (open, a, id, label) { return '<button type="button" class="pm" data-a="' + a + '" data-id="' + id + '" aria-expanded="' + open + '" title="' + (open ? label + ' 접기' : label + ' 펼치기') + '">' + (open ? '−' : '+') + '</button>'; };
  var sumChips = function (x) { return '<span class="fsum">' + (x.late ? '<span class="chip red">지남 ' + x.late + '</span>' : '') + (x.soon ? '<span class="chip amber">오늘 ' + x.soon + '</span>' : '') + '<span class="chip">내 차례 ' + x.me + '</span><span class="chip line">기다림 ' + x.wait + '</span></span>'; };
  cos.forEach(function (co) {
    var cs = casesOf(co.id, false), coOpen = !(ui.coFold && ui.coFold[co.id]);
    var nCase = cs.filter(function (c) { return !isLot(c); }).length, tot = sumOf(cs);
    rows += '<tr class="cohr' + (coOpen ? '' : ' cofold') + '" data-a="coFold" data-id="' + co.id + '"><th scope="rowgroup" colspan="5"><div class="cohw">' + pm(coOpen, 'coFold', co.id, '업체') + '<strong class="coname">' + esc(co.name) + '</strong><span class="mut s14 nw">건 ' + nCase + '</span>' + (coOpen ? '' : sumChips(tot)) + '<button class="coadd" data-a="caseNew" data-co="' + co.id + '" title="' + esc(co.name) + '에 주문 · 건 추가">+ 건 추가</button></div></th></tr>';
    if (!cs.length) { rows += '<tr data-a="caseNew" data-co="' + co.id + '"><td colspan="5"><span class="none">아직 건이 없어. + 건 추가로 주문이나 건을 넣어.</span></td></tr>'; return; }
    if (!coOpen) { meN += tot.me; waitN += tot.wait; return; }
    var shown = cs.filter(function (c) { var p = parentOf(c); return !(p && !p.closed === !c.closed && p.companyId === co.id && isFolded(p) && ui.sel !== c.id); });
    shown.forEach(function (c, i) {
      var ci = caseItems(c.id);
      var lot = isLot(c) && parentOf(c), kids = c.kind === 'voy' ? lotsOfOrder(c) : [], folded = isFolded(c), fs = folded ? sumOf([c].concat(kids)) : null;
      if (fs) { meN += fs.me; waitN += fs.wait; } else { meN += ci.me.length; waitN += ci.wait.length; }
      rows += '<tr class="' + (ui.sel === c.id ? 'sel ' : '') + (lot ? 'lotr ' : '') + (kids.length ? 'ordr ' : '') + (folded ? 'cfold ' : '') + (isDim(c, ci) && !(fs && (fs.me || fs.wait)) ? 'dim' : '') + '" data-a="select" data-id="' + c.id + '">' +
        '<td><span class="cs">' + (lot ? '<span class="lotbar" aria-hidden="true"></span>' : '') + pm(!folded, 'fold', c.id, kids.length ? '이 주문과 회차' : '이 건') + caseBadge(c, ci) + '<span style="min-width:0"><strong class="nm" title="' + esc(caseTitle(c)) + '">' + esc(c.name) + (kids.length ? ' <span class="mut s14" style="font-weight:400">· 회차 ' + kids.length + '</span>' : '') + '</strong><span class="sub">' + esc(caseSub(c, 1)) + '</span>' + (folded ? '' : efsHtml(c)) + '</span></span></td>' +
        (fs ? '<td colspan="2" class="cell" data-a="fold" data-id="' + c.id + '">' + sumChips(fs) + '</td>' : cellHtml(c, 'me', ci.me, ci.meDone, !isDim(c, ci)) + cellHtml(c, 'wait', ci.wait, ci.waitDone, !isDim(c, ci))) +
        '<td class="cnt" style="text-align:right;color:#56606E" data-a="showDone" data-id="' + c.id + '" title="끝난 안건">' + ci.done.length + '</td></tr>';
    });
  });
  var body;
  if (!cos.length) {
    body = '<div style="padding:48px 20px;display:flex;flex-direction:column;gap:12px;align-items:flex-start"><strong style="font-size:18px">아직 업체와 건이 없어.</strong><span class="mut">건 추가로 업체와 첫 건을 만들거나, 받아 둔 파일이 있으면 가져와.</span><div class="row"><button class="btn pri" data-a="caseNew">건 추가</button><button class="btn" data-a="import">파일에서 가져오기</button></div></div>';
  } else {
    body = '<table class="bd"><thead><tr><th scope="col" style="width:24%">건</th>' +
      '<th scope="col" style="width:36%">내 차례 ' + meN + ' <span style="font-weight:400;color:#56606E">내가 움직일 것</span></th>' +
      '<th scope="col" style="width:36%">답 기다림 ' + waitN + ' <span style="font-weight:400;color:#56606E">상대가 움직일 것</span></th>' +
      '<th scope="col" style="width:4%;text-align:right">끝</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<button class="coaddrow" data-a="coNew">+ 업체 추가</button>';
  }
  var LF = ui.linkFrom && IX.item[ui.linkFrom];
  var banner = LF ? '<div class="linkbar"><span class="cdot on"></span><span class="tx"><b>' + esc(itemText(LF)) + '</b> 다음으로 이어질 ' + (colOf(LF) === 'wait' ? '내 차례' : '답 기다림') + ' 줄의 점을 누르면 바로 이어져. 이어진 걸 다시 누르면 끊기고, 다른 데를 누르면 그냥 끝나.</span><button class="btn md pri" data-a="linkEnd">완료</button></div>' : '';
  return '<main class="main board' + (LF ? ' linking' : '') + (ui.drawer ? ' drawer' : '') + '"><section class="panel" style="flex:1">' + banner +
    '<div class="row" style="gap:10px;padding:14px 20px 10px"><h2 style="font-size:18px;font-weight:700">전체 판</h2><span class="mut s14">칸을 누르고 쓰고 Enter. 체크하면 끝. 줄을 옆 칸으로 끌면 공이 넘어가.</span></div>' +
    '<div class="scroll" data-sc="board" style="flex:1;padding:0 8px">' + body + '</div>' +
    '</section>' +
    (ui.drawer && ui.sel && IX.cs[ui.sel] ? '<div class="sback" data-a="sideClose" aria-hidden="true"></div>' : '') + sideHtml() + railHtml() + '</main>';
}

/* ───────── 오른쪽: 고른 건 ───────── */
function logRowHtml(l, c, short) {
  var t = short ? (dayDiff(l.t, now()) === 0 ? fmtHM(l.t) : fmtMD(l.t)) : (dayDiff(l.t, now()) === 0 ? '오늘 ' + fmtHM(l.t) : fmtMDW(l.t) + ' ' + fmtHM(l.t));
  var share = l.shared === 'n' ? '<button class="chip amber" data-a="logShare" data-id="' + l.id + '" title="누르면 공유함으로">' + (l.from === 'cu' ? '내부 공유 안 함' : '고객 회신 안 함') + '</button>' : l.shared === 'y' ? '<button class="chip" data-a="logShare" data-id="' + l.id + '">' + (l.from === 'cu' ? '내부 공유함' : '고객 회신함') + '</button>' : '';
  if (l.from === 'sys') return '<div class="rc"' + (short ? ' style="min-height:26px"' : '') + '><span class="tm' + (short ? ' short' : '') + '">' + t + '</span>' + (short ? '' : fromChip('sys')) + '<span class="tx mut">' + esc(l.text) + '</span></div>';
  return '<div class="rc lg-row"' + (short ? ' style="min-height:26px"' : '') + ' data-a="logEdit" data-id="' + l.id + '"><span class="tm' + (short ? ' short' : '') + '">' + t + '</span>' + fromChip(l.from) + '<span class="tx" title="' + esc(l.text + (l.sum ? ' · ' + l.sum : '')) + '">' + esc(l.text) + (l.sum ? ' <span class="mut">· ' + esc(l.sum) + '</span>' : '') + '</span>' + share + '</div>';
}
var LOG_FROM = [['memo', '메모', ''], ['cu', '고객 → 우리', 'cu'], ['us', '우리 → 고객', 'us'], ['in', '내부', 'in']];
function logAddHtml(key, ph) {
  var st = ui[key];
  return '<div class="row wrap" style="gap:6px">' + LOG_FROM.map(function (o) { return '<button type="button" class="fl ' + o[2] + (st.from === o[0] ? ' on' : '') + '" data-keep="1" data-a="logFrom" data-key="' + key + '" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>' +
    '<input type="text" class="inp" data-fk="' + key + '" data-m="' + key + '.text" data-e="logSave" data-key="' + key + '" value="' + esc(st.text) + '" placeholder="' + ph + '" aria-label="메일이나 메모 한 줄 쓰기">';
}
function itemCardHtml(it, c) {
  var s = showSide(it), esc_ = isEsc(it), late = isLate(it);
  var logs = logsOf(c.id).filter(function (l) { return l.itemId === it.id; }).sort(function (a, b) { return a.t - b.t; });
  var h = '<div class="card' + (late ? ' late' : '') + '" data-card="' + it.id + '">';
  h += '<div class="row"><input type="text" class="inp ttl" style="flex:1" data-fk="ttl-' + it.id + '" data-c="itemRename" data-e="blur" data-id="' + it.id + '" value="' + esc(it.text) + '" aria-label="안건 이름">' + (it.side === 'wait' ? whoChip(it.who) : '') + chipHtml(esc_ ? { label: '답 없음 ' + dueChip(it).label, cls: 'red' } : dueChip(it)) + '<button class="btn txt sm" data-a="itemClose">접기</button></div>';
  if (esc_) h += '<div class="rc" style="min-height:26px"><span class="tm short">' + fmtHM(it.due) + '</span><span class="tx" style="color:#A31D15">답 없음. 내 차례로 넘어옴: ' + esc(afterWord(it)) + '</span></div>';
  var lcol = linkColor(it) || LINK_COLORS[0], chipOf = function (o, unlinkId) { return '<span class="chip line" style="gap:4px;max-width:100%"><i class="lk" style="background:' + lcol + '"></i><span class="tx">' + esc(itemText(o)) + '</span><button class="lnk" style="color:#56606E;text-decoration:none" data-a="unlink" data-id="' + unlinkId + '" aria-label="끊기">✕</button></span>'; };
  var nexts = (IX.kids[it.id] || []).map(function (k) { return IX.item[k]; }).filter(Boolean);
  var cands = itemsOf(c.id).filter(function (x) { return x.id !== it.id && !x.del && !isAncestor(it, x); });
  var curRef = predOf(it) ? it.ref : '';
  h += '<div class="pick"><span class="pl">앞 줄</span><select class="inp sel" style="flex:1;min-width:0" data-c="itemRef" data-id="' + it.id + '" aria-label="이 줄 바로 앞 줄"><option value="">없음 (흐름의 시작)</option>' + cands.map(function (x) { return '<option value="' + x.id + '"' + (x.id === curRef ? ' selected' : '') + '>' + (colOf(x) === 'wait' ? '[답 기다림] ' : '[내 차례] ') + esc(itemText(x)) + '</option>'; }).join('') + '</select></div>';
  if (parentOf2(it)) h += '<div class="row wrap" style="gap:6px"><span class="pl">하위</span><span class="tx">' + esc(itemText(parentOf2(it))) + '의 하위</span><button class="btn sm" data-a="unSub" data-id="' + it.id + '">하위에서 빼기</button></div>';
  if (nexts.length) h += '<div class="row wrap" style="gap:6px"><span class="pl">다음 줄</span>' + nexts.map(function (o) { return chipOf(o, o.id); }).join('') + '</div>';
  h += logs.map(function (l) { return logRowHtml(l, c, true); }).join('');
  if (it.side === 'wait') {
    var aft = it.after === 'call' || it.after === 'mail' || !it.after ? it.after : 'custom';
    h += pickRow('누구 답', 'who', WHO_OPTS, it.who, 'itPick', it.id) +
      '<div class="pick"><span class="pl">언제까지</span>' + UNTIL_WAIT.map(function (o) { return '<button type="button" class="fl' + ((it.due ? it.wk : '') === o[0] && (o[0] || !it.due) ? ' on' : '') + '" data-a="itPick" data-k="until" data-v="' + o[0] + '" data-id="' + it.id + '">' + o[1] + '</button>'; }).join('') + dueInput(it) + '</div>' +
      pickRow('지나면', 'after', AFTER_OPTS, aft || '', 'itPick', it.id);
    if (aft === 'custom') h += '<input type="text" class="inp" data-fk="aft-' + it.id + '" data-c="itemAfter" data-e="blur" data-id="' + it.id + '" value="' + esc(it.after === 'custom' ? '' : it.after) + '" placeholder="기한이 지나면 할 일" aria-label="지나면 할 일">';
  } else if (it.side === 'me') {
    h += '<div class="pick"><span class="pl">언제까지</span>' + UNTIL_ME.map(function (o) { return '<button type="button" class="fl' + ((it.due ? it.wk : '') === o[0] && (o[0] || !it.due) ? ' on' : '') + '" data-a="itPick" data-k="until" data-v="' + o[0] + '" data-id="' + it.id + '">' + o[1] + '</button>'; }).join('') + dueInput(it) + '</div>';
  }
  h += '<div class="row wrap">';
  var B = function (a, t, cls) { return '<button class="btn md ' + (cls || '') + '" data-a="' + a + '" data-id="' + it.id + '">' + t + '</button>'; };
  if (esc_) h += B('itReply', '회신 필요') + B('itRetry', retryWord(it)) + B('itDone', '종료');
  else if (s === 'wait') h += B('itReply', '회신 필요', 'edit') + B('itDone', '종료') + B('itToMe', '내 차례로');
  else if (s === 'me') h += B('itDone', '끝') + B('itAsk', '+ 답 기다림', 'edit') + (it.parent ? '' : B('addSub', '+ 하위'));
  else h += B('itReopen', '다시 열기');
  if (s !== 'done') h += '<button class="btn md" data-a="linkStart" data-id="' + it.id + '">연결하기</button>';
  h += '<button class="btn md txt danger sp" data-a="itDelete" data-id="' + it.id + '">지우기</button></div>';
  if (s !== 'done') h += logAddHtml('itLog', '+ 이 안건에 메일 · 메모 한 줄');
  return h + '</div>';
}
function dueInput(it) {
  return '<input type="datetime-local" class="inp" style="width:190px;height:26px;font-size:13px;padding:0 6px" data-c="itemDue" data-id="' + it.id + '" value="' + (it.due ? toLocalInput(it.due) : '') + '" aria-label="날짜와 시간 직접 고르기">';
}
function sideListHtml(list, c) {
  return nestItems(list).map(function (it) { return ui.openItem === it.id ? itemCardHtml(it, c) : lineHtml(it, 'side'); }).join('');
}
function stepLineHtml(c) {
  var st = stageState(c), cur = curStep(c);
  if (st === 'none') return '';
  if (st === 'doing') {
    var nx = nextTodo(c, cur);
    return '<div class="row"><span class="pn">' + esc(cur.no) + '</span><strong style="font-weight:700" class="tx" title="' + esc(cur.name + (cur.note ? ' · ' + cur.note : '')) + '">' + esc(cur.name) + '</strong><span class="mut s14 nw">진행 중</span>' +
      '<div class="row sp"><button class="btn md pri" data-a="stepDone" data-id="' + c.id + '">' + (nx ? '완료하고 ' + esc(nx.no) + '번으로' : '완료') + '</button><button class="btn md" data-a="stepSkip" data-id="' + c.id + '">건너뜀</button></div></div>';
  }
  if (st === 'end') return '<div class="row"><span class="pn end">✓</span><strong style="font-weight:700">모든 단계가 끝났어</strong><button class="btn md sp" data-a="caseClose" data-id="' + c.id + '">끝난 건으로 접기</button></div>';
  return '<div class="row"><strong style="font-weight:700">' + (st === 'unknown' ? '지금 단계 확인 필요' : '다음 단계를 골라줘') + '</strong><span class="mut s14">위 숫자를 눌러 지금 단계로 정해.</span></div>';
}
function dotsHtml(c) {
  if (!(c.steps || []).length) return '';
  return '<div class="dots">' + c.steps.map(function (s) {
    return '<button class="d ' + (s.st === 'done' ? 'done' : s.st === 'doing' ? 'now' : s.st === 'skip' ? 'skip' : '') + '" data-a="stepPop" data-case="' + c.id + '" data-id="' + s.id + '" title="' + esc(s.no + ' ' + s.name) + '" aria-label="' + esc(s.no + ' ' + s.name) + '">' + esc(s.no) + '</button>';
  }).join('') + '</div>';
}
function caseHeadHtml(c, big) {
  var co = IX.company[c.companyId], tpl = IX.tpl[c.tplId], dd = ddText(c), t = parseYmd(c.date);
  var info = [t ? fmtFull(t).replace(/^(\d+)\.(\d+)\.(\d+)/, '$1.$2.$3') + (c.kind === 'voy' ? ' 납품' : '') : '', c.desc || '', c.ref || ''].filter(Boolean).join(' · ');
  var par = parentOf(c);
  var kn = par ? co.name + ' · ' + par.name + ' 의 납품 회차' : co.name + ' · ' + kindName(c.kind) + (tpl ? ' · ' + tpl.name : '');
  if (par || c.kind === 'voy') info = [c.qty ? c.qty + '대' : '', par || (c.kind === 'voy' && !lotsOfOrder(c).length) ? '출하 ' + (c.ship ? rddLabel(c.ship) : '확인 필요') + ' · 반입 ' + (c.date ? rddLabel(c.date) : '확인 필요') : '', c.desc || ''].filter(Boolean).join(' · ');
  return '<div class="row wrap mut s14"><span class="tx" style="flex:1 1 150px" title="' + esc(kn) + '">' + esc(kn) + '</span><div class="row sp" style="color:#15181D">' +
    (par ? '<button class="btn sm" data-a="select" data-id="' + par.id + '">주문 보기</button>' : '') + (big ? '' : '<button class="btn sm" data-a="tab" data-v="work">크게 보기</button>') +
    '<button class="btn sm" data-a="caseSteps" data-id="' + c.id + '" title="이 건의 단계만 바꿔. 틀은 그대로야">단계 수정</button>' +
    '<button class="btn sm edit" data-a="caseEdit" data-id="' + c.id + '" title="건 이름 · 종류 · 날짜 · 설명">수정</button></div></div>' +
    '<div class="row" style="gap:10px"><h2 style="font-size:22px;font-weight:700" class="nw">' + esc(c.name) + '</h2>' + (dd ? '<span class="chip">' + dd + '</span>' : '') + '<span class="tx" style="color:#3F4753" title="' + esc(info) + '">' + esc(info) + '</span></div>';
}
function doneTail(list, c) { return list.slice(0, 30).map(function (it) { return ui.openItem === it.id ? itemCardHtml(it, c) : lineHtml(it, 'side'); }).join(''); }
function itemsSecHtml(c, ci, lg) {
  return '<div class="sh"><span>내 차례 ' + ci.me.length + '</span></div>' + sideListHtml(ci.me, c) + doneTail(ci.meDone, c) +
    '<input type="text" class="inp' + (lg ? ' lg' : '') + '" data-fk="qa-me" data-m="qadd.me" data-e="quickAdd" data-side="me" value="' + esc(ui.qadd.me) + '" placeholder="+ 내 차례 쓰고 Enter" aria-label="내 차례 쓰기">' +
    '<div class="sh" style="margin-top:4px"><span>답 기다림 ' + ci.wait.length + '</span></div>' + sideListHtml(ci.wait, c) + doneTail(ci.waitDone, c) +
    '<input type="text" class="inp' + (lg ? ' lg' : '') + '" data-fk="qa-wait" data-m="qadd.wait" data-e="quickAdd" data-side="wait" value="' + esc(ui.qadd.wait) + '" placeholder="+ 답 기다리는 것 쓰고 Enter" aria-label="답 기다리는 것 쓰기">';
}
function railHtml() {
  var c = IX.cs[ui.sel], t = ui.sideTab || 'items';
  var B = function (k, n, label) { return '<button class="' + (t === k ? 'on' : '') + '" data-a="sideTab" data-v="' + k + '"' + (c ? '' : ' disabled') + ' title="' + label + '" aria-label="' + label + '"><b>' + n + '</b><span>' + label + '</span></button>'; };
  return '<nav class="rail">' + B('items', '1', '안건') + B('notes', '2', '노트') + '</nav>';
}
/* 오른쪽 위 큰 탭: 안건 | 노트. 노트가 있으면 점 */
function sideTabsHtml(c) {
  var t = ui.sideTab || 'items', any = hasNote(c, '') || (c.steps || []).some(function (s) { return hasNote(c, s.id); });
  return '<div class="row stabrow"><div class="stabs" role="tablist" style="flex:1"><button role="tab" class="' + (t !== 'notes' ? 'on' : '') + '" data-a="sideTab" data-v="items">안건</button>' +
    '<button role="tab" class="' + (t === 'notes' ? 'on' : '') + '" data-a="sideTab" data-v="notes">✎ 노트' + (any ? '<i class="nd" title="노트 있음"></i>' : '') + '</button></div><button class="sclose" data-a="sideClose" aria-label="닫기">✕</button></div>';
}
/* 안건 탭에서도 지금 단계 노트 첫 줄을 보여주고, 누르면 바로 노트 쓰기 */
function notePeekHtml(c) {
  var cur = curStep(c), sid = cur ? cur.id : '', n = noteOf(c, sid) || {};
  var lines = ((n.us || '') + '\n' + (n.cu || '')).split('\n').filter(function (l) { return l.trim(); });
  return '<button class="npeek" data-a="noteStep" data-id="' + sid + '"><span class="nl">✎ ' + (cur ? esc(cur.no) + '단계 노트' : '노트') + '</span>' +
    (lines.length ? '<span class="tx">' + esc(lines[0]) + (lines.length > 1 ? ' 외 ' + (lines.length - 1) + '줄' : '') + '</span>' : '<span class="tx mut">여기 눌러서 우리 · 고객 노트 쓰기</span>') + '<span class="go">쓰기 →</span></button>';
}
function noteOf(c, stepId) { return IX.note[c.id + '|' + (stepId || '')] || null; }
function hasNote(c, stepId) { var n = noteOf(c, stepId); return !!(n && ((n.us || '').trim() || (n.cu || '').trim())); }
function noteStepId(c) {
  if (ui.noteCase === c.id && (ui.noteStep === '' || stepById(c, ui.noteStep))) return ui.noteStep;
  var cur = curStep(c); ui.noteCase = c.id; ui.noteStep = cur ? cur.id : ((c.steps || [])[0] || { id: '' }).id; return ui.noteStep;
}
function notesSideHtml(c) {
  var sid = noteStepId(c), st = stepById(c, sid), n = noteOf(c, sid) || {};
  var h = '<aside class="panel side" data-sc="side">' + sideTabsHtml(c) + caseHeadHtml(c);
  if ((c.steps || []).length) h += '<div class="dots">' + c.steps.map(function (s) {
    return '<button class="d ' + (s.st === 'done' ? 'done' : s.st === 'doing' ? 'now' : s.st === 'skip' ? 'skip' : '') + (s.id === sid ? ' pick' : '') + (hasNote(c, s.id) ? ' hasnote' : '') + '" data-a="noteStep" data-id="' + s.id + '" title="' + esc(s.no + ' ' + s.name) + '">' + esc(s.no) + '</button>';
  }).join('') + '</div>';
  h += '<div class="row"><button class="flt' + (sid === '' ? ' on' : '') + '" data-a="noteStep" data-id="">건 전체</button><span class="mut s14 nhelp">숫자를 누르면 그 단계 노트로 바뀌어. 점이 찍힌 단계는 노트가 있어.</span></div>';
  h += '<div class="sec"><div class="row">' + (st ? '<span class="pn' + (st.st === 'doing' ? '' : ' unk') + '">' + esc(st.no) + '</span><strong style="font-size:17px;font-weight:700">' + esc(st.name) + ' 노트</strong>' : '<strong style="font-size:17px;font-weight:700">건 전체 노트</strong>') + '<span class="mut s14 sp">쓰면 바로 저장돼</span></div>' +
    '<div class="notes"><div class="col" style="gap:6px"><span class="chip us" style="align-self:flex-start">우리</span><textarea class="inp note" data-fk="note-us" data-i="noteInput" data-k="us" aria-label="우리 쪽 노트" placeholder="우리가 할 일 · 준비 · 규칙">' + esc(n.us || '') + '</textarea></div>' +
    '<div class="col" style="gap:6px"><span class="chip cu" style="align-self:flex-start">고객</span><textarea class="inp note" data-fk="note-cu" data-i="noteInput" data-k="cu" aria-label="고객 쪽 노트" placeholder="고객이 할 일 · 고객 반응">' + esc(n.cu || '') + '</textarea></div></div></div>';
  var others = [{ id: '', no: '', name: '건 전체' }].concat(c.steps || []).filter(function (s) { return s.id !== sid && hasNote(c, s.id); });
  if (others.length) h += '<div class="sec" style="gap:2px"><strong class="s14">노트 있는 다른 단계</strong>' + others.map(function (s) {
    var x = noteOf(c, s.id), first = ((x.us || '') + '\n' + (x.cu || '')).split('\n').filter(function (l) { return l.trim(); })[0] || '';
    return '<div class="rc lg-row" data-a="noteStep" data-id="' + s.id + '"><span class="tm" style="width:auto;min-width:28px">' + esc(s.no) + '</span><strong class="nw" style="font-weight:600">' + esc(s.name) + '</strong><span class="tx mut">' + esc(first) + '</span></div>';
  }).join('') + '</div>';
  return h + '</aside>';
}
function sideHtml() {
  var c = IX.cs[ui.sel];
  if (!c) return '<aside class="panel side empty"><div class="none" style="padding:0">왼쪽에서 건을 누르면 여기에 단계, 안건, 기록, 노트가 열려.</div></aside>';
  if (ui.sideTab === 'notes') return notesSideHtml(c);
  var ci = caseItems(c.id);
  var logs = logsOf(c.id).filter(function (l) { return !(l.from === 'sys' && l.itemId); }).sort(function (a, b) { return b.t - a.t; });
  var h = '<aside class="panel side" data-sc="side">' + sideTabsHtml(c) + caseHeadHtml(c) + dotsHtml(c) + stepLineHtml(c) + lotListHtml(c) + notePeekHtml(c);
  h += '<div class="sec">' + itemsSecHtml(c, ci) + '</div>';
  h += '<div class="sec" style="gap:4px"><div class="row" style="margin-bottom:2px"><strong style="font-size:16px;font-weight:700">이 건 기록</strong><span class="mut s14">' + logs.length + '</span><button class="btn sm sp" data-a="mailOpen" data-id="' + c.id + '">메일 여러 통 붙이기</button></div>' +
    logAddHtml('logAdd', '+ 메일 · 메모 한 줄 쓰고 Enter') +
    (logs.length ? logs.slice(0, 200).map(function (l) { return logRowHtml(l, c); }).join('') : '<span class="none" style="padding:0">아직 기록이 없어.</span>') + '</div>';
  return h + '</aside>';
}
function lotListHtml(o) {
  if (o.kind !== 'voy') return '';
  var ks = lotsOfOrder(o), sum = ks.reduce(function (a, x) { return a + (parseInt(x.qty, 10) || 0); }, 0);
  var h = '<div class="sec" style="gap:4px"><div class="row" style="gap:8px"><strong style="font-size:16px;font-weight:700">납품 회차</strong><span class="mut s14">' + (o.qty ? '총 ' + esc(o.qty) + '대' + (sum && sum !== +o.qty ? ' · 회차 합 ' + sum + '대' : '') : ks.length ? '회차 합 ' + sum + '대' : '') + '</span><button class="btn sm sp" data-a="lotAdd" data-id="' + o.id + '">+ 회차</button></div>';
  if (!ks.length) return h + '<span class="none" style="padding:0">한 번에 보내는 주문이야. 나눠 보내게 되면 + 회차를 눌러. 지금 날짜 · 대수가 1차가 돼.</span></div>';
  return h + ks.map(function (x) {
    var ci = caseItems(x.id), st = stageState(x), cur = curStep(x), dd = ddText(x), late = /지남/.test(dd) && st !== 'end';
    return '<div class="lr" data-a="select" data-id="' + x.id + '">' + caseBadge(x, ci) + '<strong class="nw">' + esc(x.name) + '</strong><span class="mut s14 nw">' + (x.qty ? esc(x.qty) + '대' : '') + '</span>' +
      modeBtns(x.mode, 'data-case="' + x.id + '"') +
      '<span class="lds"><span class="dl in">출하' + (x.shipAuto ? ' 자동' : '') + '</span>' + dateSelHtml(x.ship, 'data-case="' + x.id + '" data-k="ship"') + '</span><span class="lds"><span class="dl cu">반입</span>' + dateSelHtml(x.date, 'data-case="' + x.id + '" data-k="date"') + '</span>' + (dateClash(x) ? '<span class="chip red nw">반입이 출하보다 빠름</span>' : '') +
      '<span class="chip' + (late ? ' red' : st === 'end' ? ' green' : '') + ' nw">' + esc(st === 'end' ? '끝' : cur ? cur.name : '시작 전') + '</span>' +
      '<span class="mut s14 nw sp">' + (ci.me.length ? '내 ' + ci.me.length : '') + (ci.wait.length ? ' 기다림 ' + ci.wait.length : '') + '</span></div>';
  }).join('') + '</div>';
}
ACT.lotAdd = function (el) {
  var o = IX.cs[el.getAttribute('data-id')]; if (!o) return;
  var x; change(function () {
    var n = lotsOfOrder(o).length;
    if (!n) { addLotCase(o, 0, o.qty || '', o.date || '', o.ship || '', o.mode || '', o.shipAuto); n = 1; }   // 한 줄로 가던 주문을 나눔: 지금 내용이 1차
    x = addLotCase(o, n, '', '', ''); o.closed = false; touch('cases', o);
  }, '회차를 더했어');
  if (x) { if (ui.fold) delete ui.fold[o.id]; selectCase(x.id, false, true); }
};
ACT.sideTab = function (el) { ui.sideTab = el.getAttribute('data-v'); saveUi(); render(); };
ACT.noteStep = function (el) { var c = IX.cs[ui.sel]; if (!c) return; ui.noteCase = c.id; ui.noteStep = el.getAttribute('data-id') || ''; ui.sideTab = 'notes'; render(); };
ACT.noteInput = function (el) {
  var c = IX.cs[ui.sel]; if (!c) return;
  var sid = noteStepId(c), id = c.id + '|' + sid, k = el.getAttribute('data-k');
  var n = IX.note[id] || { id: id, caseId: c.id, stepId: sid, us: '', cu: '' };
  n[k] = el.value; put('notes', n); IX.note[id] = n; persist();
  var d = document.querySelector('.dots .d.pick'); if (d) d.classList.toggle('hasnote', hasNote(c, sid));
};

/* ───────── 안건 동작 ───────── */
ui.qadd = { me: '', wait: '' }; ui.itLog = { from: 'memo', text: '' };
ACT.noop = function () {};
ACT.addOpen = function (el, e) {
  var id = el.getAttribute('data-id'), side = el.getAttribute('data-side');
  if (ui.add && ui.add.caseId === id && ui.add.side === side) return;
  ui.add = { caseId: id, side: side, text: '', who: '', until: '', after: '', afterText: '', noParse: false };
  ui.focus = 'add';
  selectCase(id, true, true);
};
ACT.addPick = function (el) {
  var k = el.getAttribute('data-k'), v = el.getAttribute('data-v'), a = ui.add; if (!a) return;
  a[k] = a[k] === v ? '' : v;
  ui.focus = k === 'after' && a.after === 'custom' ? 'addAfter' : 'add';
  render();
};
ACT.addPrev = function () { var el = document.getElementById('addPrev'); if (el) el.innerHTML = addPreview(); };
ACT.addNoParse = function () { if (ui.add) { ui.add.noParse = true; ui.focus = 'add'; render(); } };
function newItem(caseId, side, text, o) {
  var c = IX.cs[caseId], cur = c && curStep(c), stepId = (o && o.stepId) || (cur ? cur.id : '');
  var due = 0, day = 0, wk = (o && o.until) || '';
  if (wk) { var d = dueFromKind(wk); due = d.due; day = d.day; }
  else if (!(o && o.noParse)) { var p = parseDue(text); if (p) { text = p.text; due = p.due; day = p.day; } }
  var it = { id: uid(), caseId: caseId, stepId: stepId, text: text, side: side, who: side === 'wait' ? (o && o.who) || '' : '', due: due, day: day, wk: wk, after: side === 'wait' ? (o && o.after) || '' : '', c: now(), m: now() };
  var par = o && o.ref && IX.item[o.ref];
  if (par && par.caseId === caseId) { it.ref = par.id; if (par.stepId && !(o && o.stepId)) it.stepId = par.stepId; }
  var pp = o && o.parent && IX.item[o.parent];
  if (pp && pp.caseId === caseId && !pp.parent && side === 'me') it.parent = pp.id;
  put('items', it);
  return it;
}
ENT.addSave = function () {
  var a = ui.add; if (!a) return;
  var text = (a.text || '').trim(); if (!text) return;
  var after = a.after === 'custom' ? (a.afterText || '').trim() : a.after;
  ui.add = { caseId: a.caseId, side: a.side, ref: a.ref || '', parent: a.parent || '', text: '', who: '', until: '', after: '', afterText: '', noParse: false };
  ui.focus = 'add';
  change(function () { newItem(a.caseId, a.side, text, { who: a.who, until: a.until, after: after, noParse: a.noParse, ref: a.ref, parent: a.parent }); });
};
ENT.quickAdd = function (el) {
  var side = el.getAttribute('data-side'), text = (ui.qadd[side] || '').trim(); if (!text || !IX.cs[ui.sel]) return;
  ui.qadd[side] = ''; ui.focus = 'qa-' + side;
  var it;
  change(function () { it = newItem(ui.sel, side, text, { stepId: ui.tab === 'work' ? ui.selStep : '' }); });
};
ENT.blur = function (el) { el.blur(); };
ACT.itemOpen = function (el, e) {
  if (ui.linkFrom) { e.preventDefault(); linkClick(el.getAttribute('data-id')); return; }
  if (e.target.tagName === 'INPUT') return;
  var it = IX.item[el.getAttribute('data-id')]; if (!it) return;
  if (e.target.closest('.tx') && !e.target.closest('.dt')) {   // 글씨를 누르면 그 자리에서 바로 고치기
    ui.editItem = it.id; ui.focus = 'tedit'; ui.focusEnd = 1; render(); return;
  }
  openItemCard(it);
};
ACT.itemMore = function (el, e) { if (e) e.stopPropagation(); var it = IX.item[el.getAttribute('data-id')]; if (it) { ui.editItem = ''; openItemCard(it); } };
ENT.teditDone = function (el) { var it = IX.item[ui.editItem]; CHG.itemRename(el); ui.editItem = ''; if (it && it.side !== 'done' && ui.tab === 'board') ui.focus = 'ql-' + it.caseId + '-' + it.side; render(); };
function openItemCard(it) {
  ui.openItem = ui.openItem === it.id && ui.sel === it.caseId ? '' : it.id;
  ui.itLog.text = '';
  if (it.side === 'done') ui.showDone = true;
  var same = ui.sel === it.caseId;
  ui.sel = it.caseId; ui.drawer = true; if (!same) { ui.selStep = ''; ui.showDone = it.side === 'done'; }
  saveUi(); render();
  var card = document.querySelector('[data-card="' + it.id + '"]'); if (card && card.scrollIntoView) card.scrollIntoView({ block: 'nearest' });
};
ACT.itemClose = function () { ui.openItem = ''; render(); };
function itemLog(it, text) { put('logs', { id: uid(), caseId: it.caseId, stepId: it.stepId || '', itemId: it.id, t: now(), from: 'sys', text: text }); }
function setSide(it, side, note) {
  it.prev = it.side === 'done' ? it.prev : showSide(it); it.side = side; it.m = now();
  if (side === 'done') it.doneAt = now();
  if (note) itemLog(it, note);
  touch('items', it);
}
function doneItem(id) { var it = IX.item[id]; if (!it) return; change(function () { setSide(it, 'done', '끝'); if (ui.openItem === id) ui.openItem = ''; }, '끝으로 옮겼어: ' + it.text); }
CHG.itemDone = function (el) {
  var it = IX.item[el.getAttribute('data-id')]; if (!it) return;
  if (el.checked) doneItem(it.id);
  else change(function () { setSide(it, it.prev === 'wait' ? 'wait' : 'me', '다시 열음'); }, '다시 열었어: ' + it.text);
};
ACT.itDone = function (el) { doneItem(el.getAttribute('data-id')); };
ACT.itReopen = function (el) { var it = IX.item[el.getAttribute('data-id')]; if (it) change(function () { setSide(it, it.prev === 'wait' ? 'wait' : 'me', '다시 열음'); }); };
ACT.itAnswered = function (el) {
  var it = IX.item[el.getAttribute('data-id')]; if (!it) return;
  change(function () { it.due = 0; it.day = 0; it.wk = ''; setSide(it, 'me', '답 옴. 내 차례로'); }, '답 옴으로 표시했어. 내 차례로 넘어왔어');
};
ACT.itRetry = function (el) {
  var it = IX.item[el.getAttribute('data-id')]; if (!it) return;
  change(function () {
    var d = dueFromKind(it.wk || '1h'); it.due = d.due; it.day = d.day; it.wk = it.wk || '1h'; it.m = now();
    itemLog(it, (it.after === 'call' ? '전화함' : it.after === 'mail' ? '재촉 메일 보냄' : '다시 확인함') + '. ' + dueLabel(it.due, it.day) + '까지 다시 기다림'); touch('items', it);
  }, dueLabel(dueFromKind(it.wk || '1h').due, dueFromKind(it.wk || '1h').day) + '까지 다시 기다려');
};
ACT.itToWait = function (el) {
  var it = IX.item[el.getAttribute('data-id')]; if (!it) return;
  ui.openItem = it.id; ui.sel = it.caseId;
  change(function () { it.due = 0; it.day = 0; it.wk = ''; setSide(it, 'wait', '답 기다림으로'); });
};
ACT.itToMe = function (el) { var it = IX.item[el.getAttribute('data-id')]; if (it) change(function () { it.due = 0; it.day = 0; it.wk = ''; setSide(it, 'me', '내 차례로'); }); };
ACT.itDelete = function (el) { var it = IX.item[el.getAttribute('data-id')]; if (it) change(function () { it.del = 1; it.ref = ''; it.also = []; touch('items', it); itemsOf(it.caseId).forEach(function (x) { if (x.id !== it.id && (x.ref === it.id || (x.also || []).indexOf(it.id) >= 0)) { dropPred(x, it.id); touch('items', x); } }); if (ui.openItem === it.id) ui.openItem = ''; ui.pop = null; ui.editItem = ''; }, '안건을 지웠어: ' + it.text); };
ACT.itPick = function (el) {
  var it = IX.item[el.getAttribute('data-id')], k = el.getAttribute('data-k'), v = el.getAttribute('data-v'); if (!it) return;
  change(function () {
    if (k === 'who') it.who = it.who === v ? '' : v;
    else if (k === 'until') { var d = dueFromKind(v); it.due = d.due; it.day = d.day; it.wk = v; if (it.side === 'wait') it.m = now(); }
    else if (k === 'after') { var cur = it.after === 'call' || it.after === 'mail' || !it.after ? it.after : 'custom'; it.after = cur === v ? '' : v; if (it.after === 'custom') ui.focus = 'aft-' + it.id; }
    touch('items', it);
  });
};
CHG.itemDue = function (el) {
  var it = IX.item[el.getAttribute('data-id')]; if (!it) return;
  var t = el.value ? new Date(el.value).getTime() : 0; if (el.value && isNaN(t)) return;
  change(function () { it.due = t || 0; it.day = 0; it.wk = ''; touch('items', it); });
};
CHG.itemRename = function (el) {
  if (el.classList.contains('tedit')) ui.editItem = '';   // 그 자리 고치기는 저장하면서 끝
  var it = IX.item[el.getAttribute('data-id')], v = el.value.trim(); if (!it || !v || v === it.text) { render(); return; }
  change(function () { it.text = v; touch('items', it); });
};
CHG.itemAfter = function (el) { var it = IX.item[el.getAttribute('data-id')]; if (it) change(function () { it.after = el.value.trim() || 'custom'; touch('items', it); }); };
ACT.toggleDone = function () { ui.showDone = !ui.showDone; render(); };
ACT.showDone = function (el) { ui.showDone = true; selectCase(el.getAttribute('data-id')); };

/* 끌어서 옮기기 */
var dragId = '';
document.addEventListener('dragstart', function (e) {
  var ln = e.target.closest && e.target.closest('.ln[draggable]'); if (!ln) return;
  dragId = ln.getAttribute('data-id'); try { e.dataTransfer.setData('text/plain', dragId); e.dataTransfer.effectAllowed = 'move'; } catch (x) {}
});
document.addEventListener('dragover', function (e) {
  if (!dragId) return; var td = e.target.closest && e.target.closest('td.cell'); if (!td) return;
  e.preventDefault(); [].forEach.call(document.querySelectorAll('td.cell.drop'), function (x) { if (x !== td) x.classList.remove('drop'); }); td.classList.add('drop');
});
document.addEventListener('dragend', function () { dragId = ''; [].forEach.call(document.querySelectorAll('td.cell.drop'), function (x) { x.classList.remove('drop'); }); });
document.addEventListener('drop', function (e) {
  var onLn = e.target.closest && e.target.closest('td.cell[data-side="me"] .ln[data-id]'), tgt = onLn && IX.item[onLn.getAttribute('data-id')], dr = IX.item[dragId];
  if (tgt && dr && tgt.id !== dr.id && tgt.caseId === dr.caseId && !tgt.parent && showSide(tgt) === 'me' && showSide(dr) === 'me' && !subsOf(dr).length && dr.parent !== tgt.id) {
    e.preventDefault(); dragId = '';
    change(function () { dr.parent = tgt.id; touch('items', dr); if (ui.subFold) delete ui.subFold[tgt.id]; }, '하위로 넣었어: ' + dr.text); return;
  }
  var td = e.target.closest && e.target.closest('td.cell'); var it = IX.item[dragId]; dragId = '';
  if (!td || !it) return; e.preventDefault();
  var side = td.getAttribute('data-side'), cid = td.getAttribute('data-id');
  if (showSide(it) === side && it.caseId === cid) { render(); return; }
  change(function () {
    if (it.caseId !== cid) { it.caseId = cid; var cur = curStep(IX.cs[cid]); it.stepId = cur ? cur.id : ''; doc.logs.forEach(function (l) { if (l.itemId === it.id && !l.del) { l.caseId = cid; l.stepId = it.stepId; l.u = now(); } }); }
    if (showSide(it) !== side) { it.due = 0; it.day = 0; it.wk = ''; setSide(it, side, side === 'wait' ? '답 기다림으로' : '내 차례로'); }
    else touch('items', it);
    ui.sel = cid; if (side === 'wait') ui.openItem = it.id;
  }, '옮겼어: ' + it.text);
});

/* ───────── 기록 ───────── */
ACT.logFrom = function (el) { var k = el.getAttribute('data-key'); ui[k].from = el.getAttribute('data-v'); ui.focus = k; render(); };
ENT.logSave = function (el) {
  var k = el.getAttribute('data-key'), st = ui[k], text = (st.text || '').trim(), c = IX.cs[ui.sel]; if (!text || !c) return;
  var it = k === 'itLog' ? IX.item[ui.openItem] : null;
  var stepId = it ? it.stepId || '' : (ui.tab === 'work' && ui.selStep ? ui.selStep : (curStep(c) || {}).id || '');
  var from = st.from; st.text = ''; ui.focus = k;
  change(function () { put('logs', { id: uid(), caseId: c.id, stepId: stepId, itemId: it ? it.id : '', t: now(), from: from, text: text, sum: '', shared: from === 'cu' ? 'n' : '' }); if (it && it.side === 'wait') { it.m = now(); touch('items', it); } });
};
ACT.logShare = function (el, e) {
  var l = doc.logs.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (!l) return;
  change(function () { l.shared = l.shared === 'n' ? 'y' : 'n'; touch('logs', l); });
};
ACT.logEdit = function (el, e) {
  if (e.target.closest('[data-a="logShare"]')) return;
  var l = doc.logs.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (!l) return;
  ui.modal = { type: 'log', id: l.id, t: toLocalInput(l.t), from: l.from, text: l.text, sum: l.sum || '', stepId: l.stepId || '', shared: l.shared || '' };
  render();
};

/* ───────── 단계 동작 ───────── */
ACT.stepDone = function (el) { advance(el.getAttribute('data-id'), 'done'); };
ACT.stepSkip = function (el) { advance(el.getAttribute('data-id'), 'skip'); };
function advance(caseId, how) {
  var c = IX.cs[caseId], cur = c && curStep(c); if (!cur) return;
  var nx = nextTodo(c, cur);
  change(function () {
    cur.st = how;
    if (nx) setStep(c, nx, 'doing'); else touch('cases', c);
    sysLog(c, cur, cur.no + '번 ' + (how === 'done' ? '완료' : '건너뜀') + (nx ? ', ' + nx.no + '번 시작' : ''));
    if (ui.selStep === cur.id && nx) ui.selStep = nx.id;
  }, cur.no + '번 ' + (how === 'done' ? '완료' : '건너뜀') + (nx ? ' → ' + nx.no + '번 ' + nx.name : ''));
}
ACT.stepPop = function (el, e) {
  var r = el.getBoundingClientRect();
  ui.menu = false;
  ui.pop = { type: 'step', caseId: el.getAttribute('data-case'), stepId: el.getAttribute('data-id'), x: Math.min(r.left, window.innerWidth - 250), y: r.bottom + 6 };
  if (ui.tab === 'work') ui.selStep = ui.pop.stepId;
  render();
};
function popHtml() {
  if (ui.pop.type === 'ef') return efPopHtml(ui.pop);
  if (ui.pop.type === 'item') {
    var it = IX.item[ui.pop.id]; if (!it) return '';
    var g = groupIds(it).length;
    return '<div class="pop" style="left:' + zx(ui.pop.x) + 'px;top:' + zx(ui.pop.y) + 'px"><div class="ph tx" style="max-width:260px">' + esc(itemText(it)) + '</div>' +
      '<button data-a="linkStart" data-id="' + it.id + '">연결하기</button>' +
      (it.ref && IX.item[it.ref] ? '<button data-a="unlink" data-id="' + it.id + '">연결 끊기</button>' : g ? '<button data-a="unlinkAll" data-id="' + it.id + '">이 줄에 이어진 것 모두 끊기</button>' : '') + '<button class="pdel" data-a="itDelete" data-id="' + it.id + '">삭제 <span class="mut">(Ctrl+Z로 되돌리기)</span></button></div>';
  }
  var p = ui.pop, c = IX.cs[p.caseId], s = c && stepById(c, p.stepId); if (!s) return '';
  var B = function (v, t) { return '<button data-a="stepSet" data-v="' + v + '">' + t + '</button>'; };
  return '<div class="pop" style="left:' + zx(p.x) + 'px;top:' + zx(p.y) + 'px"><div class="ph">' + esc(s.no + ' ' + s.name) + (s.orphan ? ' · 틀에서 빠짐' : '') + '</div>' +
    (s.note ? '<div class="ph" style="font-weight:400;padding-top:0">' + esc(s.note) + '</div>' : '') +
    B('now', '여기가 지금 단계 (앞은 완료로)') + (s.st !== 'doing' ? B('doing', '진행 중으로만') : '') + (s.st !== 'done' ? B('done', '완료로') : '') + (s.st !== 'skip' ? B('skip', '건너뜀으로') : '') + (s.st !== 'todo' ? B('todo', '안 함으로') : '') + '</div>';
}
ACT.stepSet = function (el) {
  var p = ui.pop, c = p && IX.cs[p.caseId], s = c && stepById(c, p.stepId), v = el.getAttribute('data-v'); ui.pop = null; if (!s) { render(); return; }
  change(function () {
    if (v === 'now') {
      var i = c.steps.indexOf(s);
      c.steps.forEach(function (x, j) { if (j < i && (x.st === 'todo' || x.st === 'doing')) x.st = 'done'; if (j > i && x.st === 'doing') x.st = 'todo'; });
      setStep(c, s, 'doing'); sysLog(c, s, s.no + '번을 지금 단계로 정함');
    } else setStep(c, s, v);
  }, s.no + '번 ' + s.name + ': ' + ({ now: '지금 단계', doing: '진행 중', done: '완료', skip: '건너뜀', todo: '안 함' })[v]);
};
ACT.caseClose = function (el) { var c = IX.cs[el.getAttribute('data-id')]; if (c) change(function () { c.closed = true; touch('cases', c); if (ui.sel === c.id) ui.sel = ''; }, '끝난 건으로 접었어: ' + c.name); };

/* ───────── 안건 잇기 (내가 한 것 하나 ↔ 기다리는 답 여러 개) ─────────
 * 자식 안건의 ref 가 부모 안건 id. 선은 평소엔 안 그리고, 줄에 마우스를 올리거나 펼쳤을 때 그 묶음만 그림 → 안 꼬임.
 * 평소에는 줄 앞의 색 점으로 묶음만 표시. */
// 흐름 색: 의미 색(고객 보라·우리 파랑·내부 청록·메모 회색)과 겹치지 않게
var LINK_COLORS = ['#C77700', '#C2185B', '#4E7D0E', '#A0522D', '#5D6B7A'];
/* 흐름(체인): it.ref = 바로 앞 줄. 앞 → 뒤로 화살표. 한 줄 뒤에 여러 줄이 올 수 있음 */
function predOf(it) { var p = it && it.ref && IX.item[it.ref]; return p && !p.del && p.caseId === it.caseId ? p : null; }
function topOf(it) { var x = it, n = 0, p; while ((p = predOf(x)) && n++ < 60) x = p; return x; }
function predsOf(it) { return predIds(it).map(function (id) { return IX.item[id]; }).filter(function (p) { return p && !p.del && p.caseId === it.caseId; }); }
function linkRoot(it) { if (!predsOf(it).length && !IX.kids[it.id]) return null; return topOf(it); }
/* 이 줄 뒤로 몇 줄이 더 이어지는지(0 = 흐름의 맨 끝, 지금 차례) */
function chainHeight(it, n) { n = n || 0; if (n > 60) return 0; var m = -1; (IX.kids[it.id] || []).forEach(function (k) { var x = IX.item[k]; if (x && !x.del) m = Math.max(m, chainHeight(x, n + 1)); }); return m + 1; }
function isAncestor(a, b) { var q = predsOf(b), seen = {}, n = 0; while (q.length && n++ < 300) { var x = q.shift(); if (x.id === a.id) return true; if (seen[x.id]) continue; seen[x.id] = 1; q = q.concat(predsOf(x)); } return false; }
function colOf(x) { var v = showSide(x); return v === 'done' ? (x.prev === 'wait' ? 'wait' : 'me') : v; }
function linkColor(it) {
  var r = linkRoot(it); if (!r) return '';
  var roots = itemsOf(it.caseId).filter(function (x) { return !predOf(x) && IX.kids[x.id]; }).sort(function (a, b) { return (a.c || 0) - (b.c || 0); });
  return LINK_COLORS[Math.max(0, roots.indexOf(r)) % LINK_COLORS.length];
}
function linked(a, b) { return hasPred(b, a.id) || hasPred(a, b.id); }
function linkClick(id) {
  var src = IX.item[ui.linkFrom], t = IX.item[id];
  if (!src || !t || t.id === src.id) { ui.linkFrom = ''; render(); return; }
  if (t.caseId !== src.caseId) { toast('같은 건 안의 안건끼리만 이을 수 있어'); return; }
  if (!linked(src, t) && isAncestor(t, src)) { toast('그 줄은 이미 이 흐름의 앞쪽이야'); return; }
  ui.linkFrom = '';   // 하나 이으면 바로 끝 (완료 안 눌러도 됨)
  change(function () {
    if (hasPred(t, src.id)) { dropPred(t, src.id); touch('items', t); return; }
    if (hasPred(src, t.id)) { dropPred(src, t.id); touch('items', src); return; }
    addPred(t, src.id); touch('items', t);   // 고른 줄(앞) → 누른 줄(뒤). 이미 앞 줄이 있으면 하나 더 모임
  });
}
ACT.linkStart = function (el, e) { if (e) e.stopPropagation(); var it = IX.item[el.getAttribute('data-id')]; ui.pop = null; if (!it) { render(); return; } ui.linkFrom = it.id; ui.add = null; ui.openItem = ''; render(); };
ACT.linkEnd = function () { ui.linkFrom = ''; render(); };
ACT.unlink = function (el) { var it = IX.item[el.getAttribute('data-id')]; ui.pop = null; if (it) change(function () { it.ref = ''; it.also = []; touch('items', it); }, '연결을 끊었어'); else render(); };
ACT.unlinkAll = function (el) { var it = IX.item[el.getAttribute('data-id')]; ui.pop = null; if (!it) { render(); return; } change(function () { (IX.kids[it.id] || []).forEach(function (k) { var x = IX.item[k]; if (x) { dropPred(x, it.id); touch('items', x); } }); }, '연결을 모두 끊었어'); };
/* 줄 우클릭(폰은 길게 누르기) → 연결하기 메뉴 */
document.addEventListener('contextmenu', function (e) {
  var ln = e.target.closest && e.target.closest('.ln[data-id]'); if (!ln || ui.linkFrom) return;
  if (e.target.closest('input,textarea')) return;
  e.preventDefault();
  ui.pop = { type: 'item', id: ln.getAttribute('data-id'), x: Math.max(8, Math.min(e.clientX, window.innerWidth - 280)), y: Math.min(e.clientY + 4, window.innerHeight - 140) };
  render();
});
var hoverGroup = '';
function groupIds(it) { var r = linkRoot(it); if (!r) return []; var out = [], q = [r.id], seen = {}; while (q.length) { var k = q.shift(); if (seen[k] || !IX.item[k]) continue; seen[k] = 1; out.push(k); (IX.kids[k] || []).forEach(function (c) { q.push(c); }); predsOf(IX.item[k]).forEach(function (p) { q.push(p.id); }); } return out; }
function drawLinks() {
  var box = document.querySelector('[data-sc="board"]'); if (!box) return;
  var svg = box.querySelector('svg.links');
  if (!svg) { svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'links'); svg.setAttribute('aria-hidden', 'true'); box.appendChild(svg); }
  // 이어진 선은 항상 그림. 마우스를 올렸거나 펼친(또는 연결 중인) 묶음만 진하게
  var gid = hoverGroup || (ui.linkFrom && IX.item[ui.linkFrom] ? (linkRoot(IX.item[ui.linkFrom]) || IX.item[ui.linkFrom]).id : '') || (ui.openItem && IX.item[ui.openItem] && linkRoot(IX.item[ui.openItem]) ? linkRoot(IX.item[ui.openItem]).id : '');
  svg.innerHTML = '';
  [].forEach.call(box.querySelectorAll('.ln.hl'), function (x) { x.classList.remove('hl'); });
  var B = zr(box), ox = box.scrollLeft - B.left, oy = box.scrollTop - B.top;
  svg.setAttribute('width', box.scrollWidth); svg.setAttribute('height', box.scrollHeight);
  var lo = '', hi = '';
  Object.keys(IX.kids).forEach(function (rid) {
    var root = IX.item[rid]; if (!root || root.del) return;
    var pEl = box.querySelector('.ln[data-id="' + rid + '"]'); if (!pEl) return;
    var on = topOf(root).id === gid, col = linkColor(root), P = zr(pEl), html = '';
    if (on) pEl.classList.add('hl');
    IX.kids[rid].forEach(function (k) {
      var cEl = box.querySelector('.ln[data-id="' + k + '"]'); if (!cEl) return; if (on) cEl.classList.add('hl');
      var C = zr(cEl), sameCol = Math.abs(C.left - P.left) < 4;
      var x1, y1 = P.top + P.height / 2 + oy, x2, y2 = C.top + C.height / 2 + oy, d, dir = 1;
      if (sameCol) { x1 = P.left + ox + 2; x2 = C.left + ox + 2; var bx = x1 - 16; d = 'M' + x1 + ' ' + y1 + ' C' + bx + ' ' + y1 + ' ' + bx + ' ' + y2 + ' ' + (x2 - 6) + ' ' + y2; }
      else { var lr = C.left > P.left; dir = lr ? 1 : -1; x1 = (lr ? P.right : P.left) + ox; x2 = (lr ? C.left : C.right) + ox; var m = (x1 + x2) / 2; d = 'M' + x1 + ' ' + y1 + ' C' + m + ' ' + y1 + ' ' + m + ' ' + y2 + ' ' + (x2 - 6 * dir) + ' ' + y2; }
      var op = on ? .9 : .45, a = on ? 7 : 6;   // 화살촉: 뒤 줄 쪽
      html += '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + (on ? 2.5 : 1.6) + '" stroke-linecap="round" opacity="' + op + '"/><circle cx="' + x1 + '" cy="' + y1 + '" r="' + (on ? 3 : 2.2) + '" fill="' + col + '" opacity="' + op + '"/>' +
        '<path d="M' + x2 + ' ' + y2 + ' L' + (x2 - a * dir) + ' ' + (y2 - a * .6) + ' L' + (x2 - a * dir) + ' ' + (y2 + a * .6) + ' Z" fill="' + col + '" opacity="' + op + '"/>';
    });
    if (on) hi += html; else lo += html;
  });
  svg.innerHTML = lo + hi;
}
document.addEventListener('mouseover', function (e) {
  var ln = e.target.closest && e.target.closest('[data-sc="board"] .ln'); var it = ln && IX.item[ln.getAttribute('data-id')];
  var g = it && linkRoot(it) ? linkRoot(it).id : '';
  if (g !== hoverGroup) { hoverGroup = g; drawLinks(); }
});
window.addEventListener('resize', function () { drawLinks(); });

/* 칸에서 다른 데를 누르면(포커스가 빠지면) 쓰던 안건을 바로 저장 */
function quietChange(fn) { snapshot(); fn(); reindex(); persist(); setTimeout(function () { if (!typing()) render(); else pendingRender = true; }, 250); }
document.addEventListener('focusout', function (e) {
  if (rendering) return;   // 화면을 다시 그리느라 빠진 것은 무시
  var el = e.target, fk = el.getAttribute && el.getAttribute('data-fk'), to = e.relatedTarget;
  if (fk === 'add' || fk === 'addAfter') {
    var a = ui.add; if (!a) return;
    if (to && to.closest && to.closest('.add')) return;          // 같은 상자 안 (지나면 직접 쓰기 칸 등)
    var text = (a.text || '').trim(); ui.add = null;
    if (!text) { setTimeout(function () { if (!typing()) render(); }, 250); return; }
    var after = a.after === 'custom' ? (a.afterText || '').trim() : a.after;
    quietChange(function () { newItem(a.caseId, a.side, text, { who: a.who, until: a.until, after: after, noParse: a.noParse, ref: a.ref }); });
    toast('저장했어: ' + text, true);
  } else if (fk === 'qa-me' || fk === 'qa-wait') {
    var side = fk.slice(3), t = (ui.qadd[side] || '').trim(); if (!t || !IX.cs[ui.sel]) return;
    ui.qadd[side] = ''; var sel = ui.sel, st = ui.tab === 'work' ? ui.selStep : '';
    quietChange(function () { newItem(sel, side, t, { stepId: st }); });
    toast('저장했어: ' + t, true);
  }
});

/* 답 기다림 → 회신 필요: 이 줄은 줄 긋고 끝, 내 차례 맨 아래에 "회신:" 안건을 새로 만들어 선으로 이음 */
ACT.itReply = function (el) {
  var it = IX.item[el.getAttribute('data-id')]; if (!it) return;
  var nw;
  change(function () {
    setSide(it, 'done', '답 옴. 회신 필요');
    nw = newItem(it.caseId, 'me', '회신: ' + it.text.replace(/^(회신|확인 요청): /, '').replace(/\s*(회신|답변|답)$/, ''), { stepId: it.stepId, noParse: true });
    nw.ref = it.id; nw.c = now() + 1; touch('items', nw);
    if (ui.openItem === it.id) ui.openItem = '';
  }, '내 차례에 회신 안건을 넣었어');
};
ACT.itAnswered = ACT.itReply;
/* 내 차례 → 물어보기: 내부(또는 다른 곳)에 새로 묻는 답 기다림을 만들어 선으로 이음. 이름은 바로 고칠 수 있게 펼침 */
ACT.itAsk = function (el, e) {
  if (e) e.stopPropagation();
  var it = IX.item[el.getAttribute('data-id')]; if (!it) return;
  var nw;
  change(function () {
    nw = newItem(it.caseId, 'wait', it.text.replace(/^(회신|확인 요청): /, '') + ' 답', { stepId: it.stepId, noParse: true });
    nw.ref = it.id; touch('items', nw);
    ui.sel = it.caseId; ui.openItem = nw.id; ui.focus = 'ttl-' + nw.id;
  }, '답 기다림에 넣고 이었어. 이름 · 누구 답 · 기한을 바로 고쳐');
};

/* 내 차례 줄의 "+ 답 기다림": 같은 건의 답 기다림 칸에 쓰기 상자를 열고, 쓰는 것마다 이 줄에 자동으로 이음 (여러 개 연달아 가능) */
ACT.addReply = function (el, e) {
  if (e) e.stopPropagation();
  var it = IX.item[el.getAttribute('data-id')]; if (!it) return;
  ui.add = { caseId: it.caseId, side: 'wait', ref: it.id, text: '', who: '', until: '', after: '', afterText: '', noParse: false };
  ui.focus = 'add';
  selectCase(it.caseId, true, true);
};
ACT.addNoRef = function () { if (ui.add) { ui.add.ref = ''; ui.focus = 'add'; render(); } };
CHG.itemRef = function (el) {
  var it = IX.item[el.getAttribute('data-id')]; if (!it) return; var v = el.value, p = v && IX.item[v];
  if (p && isAncestor(it, p)) { toast('그 줄은 이 줄 뒤에 있어서 앞으로 둘 수 없어'); render(); return; }
  change(function () { it.ref = p ? p.id : ''; touch('items', it); }, p ? '이었어' : '이음을 풀었어');
};

ACT.sideClose = function () { ui.drawer = false; ui.sel = ''; ui.openItem = ''; ui.add = null; render(); };

/* 폰·폴드: 길게 누르면 연결하기 메뉴 (끌기와 겹치지 않게 터치에선 끌기를 끔) */
var lpT = 0, lpX = 0, lpY = 0;
document.addEventListener('touchstart', function (e) {
  var ln = e.target.closest && e.target.closest('.ln[data-id]'); clearTimeout(lpT); lpT = 0;
  if (!ln || ui.linkFrom || e.touches.length > 1 || e.target.closest('input,textarea,button')) return;
  var t = e.touches[0]; lpX = t.clientX; lpY = t.clientY;
  lpT = setTimeout(function () {
    ui.pop = { type: 'item', id: ln.getAttribute('data-id'), x: Math.max(8, Math.min(lpX, window.innerWidth - 280)), y: Math.min(lpY + 8, window.innerHeight - 140) };
    lpT = -1; window.__lpAt = Date.now(); render();
  }, 550);
}, { passive: true });
document.addEventListener('touchmove', function (e) { var t = e.touches[0]; if (lpT > 0 && (Math.abs(t.clientX - lpX) > 8 || Math.abs(t.clientY - lpY) > 8)) { clearTimeout(lpT); lpT = 0; } }, { passive: true });
document.addEventListener('touchend', function (e) { if (lpT === -1) { window.__lpAt = Date.now(); if (e.cancelable) e.preventDefault(); lpT = 0; return; } clearTimeout(lpT); lpT = 0; });

/* 연결 모드에서 반대쪽 칸이 비었거나 맞는 줄이 없을 때: 그 자리에서 새로 쓰고 바로 이음 */
ACT.linkNew = function (el, e) {
  if (e) e.stopPropagation();
  var src = IX.item[ui.linkFrom]; if (!src) return;
  var side = el.getAttribute('data-side');
  ui.linkFrom = '';
  ui.add = { caseId: src.caseId, side: side, ref: src.id, text: '', who: '', until: '', after: '', afterText: '', noParse: false };
  ui.focus = 'add';
  selectCase(src.caseId, true, true);
};
/* 이름은 두 번 누르면 그 자리에서 고침 (한 번은 줄 고르기). 첫 번째 클릭에 화면이 다시 그려져서 dblclick 대신 직접 잼 */
var nmTap = { id: '', t: 0 };
document.addEventListener('click', function (e) {
  var nm = e.target.closest && e.target.closest('.bd tr[data-id] .nm'); if (!nm) return;
  var id = nm.closest('tr[data-id]').getAttribute('data-id'), n = Date.now();
  if (nmTap.id === id && n - nmTap.t < 450) {
    nmTap.id = ''; var c = IX.cs[id]; if (!c) return;
    e.preventDefault(); e.stopPropagation();
    var r = nm.getBoundingClientRect();
    ui.menu = false; ui.drawer = false; ui.pop = { type: 'ef', caseId: c.id, k: 'name', x: Math.max(8, Math.min(r.left, window.innerWidth - 280)), y: r.bottom + 6 }; ui.focus = 'efIn'; render();
    return;
  }
  nmTap = { id: id, t: n };
}, true);

ACT.doneMore = function (el, e) { if (e) e.stopPropagation(); var k = el.getAttribute('data-k'); ui.doneOpen = ui.doneOpen || {}; if (ui.doneOpen[k]) delete ui.doneOpen[k]; else ui.doneOpen[k] = 1; render(); };

/* 화면 배율(zoom) 보정: 화면 좌표 → 배율 안 좌표 */
function zx(v) { return Math.round(v / (window.ZM || 1)); }
function zr(el) { var r = el.getBoundingClientRect(), z = window.ZM || 1; return { left: r.left / z, right: r.right / z, top: r.top / z, bottom: r.bottom / z, width: r.width / z, height: r.height / z }; }

ENT.qlineSave = function (el) {
  var text = (el.value || '').trim(), cid = el.getAttribute('data-case'), side = el.getAttribute('data-side'); if (!text || !IX.cs[cid]) return;
  el.value = ''; ui.focus = el.getAttribute('data-fk');
  change(function () { newItem(cid, side, text, {}); });
};
