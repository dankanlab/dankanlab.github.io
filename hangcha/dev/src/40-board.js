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
  var sub = isSubCase(c);   // 하위 건(PO 줄 등)은 대수 · 운송을 값이 있을 때만 보임
  var h = sub && !c.qty ? '' : B('qty', c.qty ? (isLot(c) ? '' : '총 ') + esc(c.qty) + '대' : '대수 ?', c.qty ? '' : 'q', '대수');
  if (hasShipDates(c)) {
    if (!sub || c.mode) h += B('mode', c.mode ? modeName(c.mode) : '운송 ?', c.mode ? '' : 'q', '운송 방식');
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
  var z = window.ZM || 1, pw = (k === 'note' ? 600 : k === 'stage' ? 560 : 340) * z, ph = (k === 'note' ? 330 : 200) * z, cc = IX.cs[cid], cu0 = cc && curStep(cc);
  ui.pop = { type: 'ef', caseId: cid, k: k, x: Math.max(8, Math.min(r.left, window.innerWidth - pw)), y: Math.max(8, Math.min(r.bottom + 6, window.innerHeight - ph)), step: cu0 ? cu0.id : '' };
  ui.focus = k === 'qty' || k === 'name' ? 'efIn' : k === 'note' ? 'nt-p-us' : ''; render();
};
function efPopHtml(p) {
  var c = IX.cs[p.caseId]; if (!c) return '';
  var k = p.k, t = caseTitle(c), body;
  if (k === 'qty') body = '<div class="pb"><input type="number" min="0" inputmode="numeric" class="inp" style="width:110px" data-fk="efIn" data-c="efQty" data-e="efDone" data-case="' + c.id + '" value="' + esc(c.qty || '') + '"><span class="mut s14">대</span></div>';
  else if (k === 'name') body = '<div class="pb"><input type="text" class="inp" style="width:260px" data-fk="efIn" data-c="efName" data-e="efDone" data-case="' + c.id + '" value="' + esc(c.name) + '"></div>';
  else if (k === 'mode') body = '<div class="pb c">' + modeBtns(c.mode, 'data-case="' + c.id + '"') + leadHint(c.mode) + '</div>';
  else if (k === 'stage') body = '<div class="pb c stgp">' + dotsHtml(c) + stepLineHtml(c) + '<div class="row"><span class="hint tx">숫자를 누르면 그 단계의 상태를 정할 수 있어.</span><button class="btn sm" data-a="caseSteps" data-id="' + c.id + '" title="이 건의 단계만 바꿔. 틀은 그대로야">단계 수정</button></div></div>';
  else if (k === 'note') {
    var cur = curStep(c), sid = p.step && stepById(c, p.step) ? p.step : '', st = sid ? stepById(c, sid) : null;
    var others = (c.steps || []).filter(function (x) { return x.id !== (cur && cur.id) && hasNote(c, x.id); });
    var T = function (id, lab) { return '<button type="button" class="flt' + (sid === id ? ' on' : '') + '" data-a="notePick" data-id="' + id + '">' + lab + (hasNote(c, id) ? '<i class="nd"></i>' : '') + '</button>'; };
    body = '<div class="pb c ntp"><div class="row wrap" style="gap:6px">' + (cur ? T(cur.id, '지금 단계 (' + esc(cur.no) + ' ' + esc(cur.name) + ')') : '') + T('', '건 전체') + others.map(function (x) { return T(x.id, esc(x.no) + ' ' + esc(x.name)); }).join('') + '</div>' +
      noteBoxHtml(c, sid, 'p') + '<small class="hint">' + (st ? esc(st.no + ' ' + st.name) + ' 단계의 노트야.' : '단계와 상관없이 이 건 전체에 대한 노트야.') + ' 쓰는 대로 저장돼. 다른 단계 노트는 자세히에서.</small></div>';
  }
  else body = '<div class="pb c" style="width:320px">' + dateSelHtml(c[k], 'data-case="' + c.id + '" data-k="' + k + '"') + (k === 'ship' && c.shipAuto ? '<small class="hint">지금은 반입일에서 자동으로 계산한 값이야. 고르면 그 값으로 고정돼.</small>' : '') + (dateClash(c) ? '<small class="hint" style="color:var(--red-t)">반입이 출하보다 빠르거나 같아.</small>' : '') + '</div>';
  var lab = { qty: '대수', name: '이름', mode: '운송 방식', ship: '출하일 (우리)', date: '반입일 (고객사)', stage: '단계', note: '노트' }[k];
  return '<div class="pop efp" style="left:' + zx(p.x) + 'px;top:' + zx(p.y) + 'px"><div class="ph">' + esc(t) + ' · ' + lab + '</div>' + body + '</div>';
}
CHG.efQty = function (el) { var c = IX.cs[el.getAttribute('data-case')]; if (!c) return; var v = el.value.replace(/[^\d]/g, ''); if (v === (c.qty || '')) return; change(function () { c.qty = v; touch('cases', c); }, '대수를 바꿨어'); };
CHG.efName = function (el) { var c = IX.cs[el.getAttribute('data-case')]; if (!c) return; var v = el.value.trim(); if (!v || v === c.name) return; change(function () { c.name = v; touch('cases', c); }, '이름을 바꿨어'); };
ENT.efDone = function (el) { var f = CHG[el.getAttribute('data-c')]; if (f) f(el); ui.pop = null; render(); };
function caseSub(c, noDates, noStage) {
  var st = stageState(c), cur = curStep(c), a = [];
  if (c.kind === 'voy') { var ks = lotsOfOrder(c); if (ks.length && noDates) { /* 전체 판: 이름 옆 '회차 n'이 이미 말해 줌 */ } else if (ks.length) a.push((c.qty && !noDates ? c.qty + '대 · ' : '') + (ks.length > 1 ? ks.length + '번 나눠 납품' : '한 번에 납품')); else if (c.qty && !noDates) a.push(c.qty + '대'); }
  if (!noDates && hasShipDates(c)) { a.push((isLot(c) && c.qty ? c.qty + '대 · ' : '') + (c.mode ? modeName(c.mode) + ' · ' : '') + '출하 ' + (c.ship ? rddLabel(c.ship, 1) : '확인 필요') + ' · 반입 ' + (c.date ? rddLabel(c.date, 1) : '확인 필요')); }
  if (c.kind === 'past') a.push('지난 납품 건'); else if (c.kind === 'misc') a.push('종합'); else if (c.kind === 'new') a.push('신규 업체 준비');
  if (noStage) { /* 단계는 옆의 단계 단추가 말해 줌 */ } else if (st === 'doing') a.push(cur.name); else if (st === 'unknown') a.push(isLot(c) ? '시작 전' : '단계 확인 필요'); else if (st === 'next') a.push('다음 단계 고르기'); else if (st === 'end') a.push('모든 단계 끝');
  var dd = ddText(c); if (dd && !(isLot(c) && dd === '일정 확인 필요')) a.push(dd);
  return a.join(' · ');
}
/* 주문 접기: 접으면 회차 줄이 숨고, 주문 줄에 회차들 숫자를 모아 보여줌 */
function isFolded(c) { return !!(ui.fold && ui.fold[c.id]); }
ACT.fold = function (el, e) { if (e) e.stopPropagation(); window.__flip = true; var id = el.getAttribute('data-id'); ui.fold = ui.fold || {}; if (ui.fold[id]) delete ui.fold[id]; else ui.fold[id] = 1; saveUi(); render(); };
ACT.coFold = function (el, e) { if (e) e.stopPropagation(); window.__flip = true; var id = el.getAttribute('data-id'); ui.coFold = ui.coFold || {}; if (ui.coFold[id]) delete ui.coFold[id]; else ui.coFold[id] = 1; saveUi(); render(); };
/* 접은 줄에 남길 숫자 */
function sumOf(cs) {
  var o = { me: 0, wait: 0, cu: 0, inn: 0, late: 0, soon: 0 }, n = now();
  cs.forEach(function (x) { if (x.closed) return; var ci = caseItems(x.id); o.me += ci.me.length; o.wait += ci.wait.length; o.cu += ci.cu.length; o.inn += ci.inn.length; ci.me.concat(ci.wait).forEach(function (it) { if (isLate(it)) o.late++; else if (it.due && (dayDiff(it.due, n) <= 0 || it.due - n < 3 * HOUR)) o.soon++; }); });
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
ACT.subFold = function (el, e) { if (e) e.stopPropagation(); window.__flip = true; var id = el.getAttribute('data-id'); ui.subFold = ui.subFold || {}; if (ui.subFold[id]) delete ui.subFold[id]; else ui.subFold[id] = 1; render(); };
ACT.addSub = function (el, e) {
  if (e) e.stopPropagation();
  var it = IX.item[el.getAttribute('data-id')]; if (!it) return;
  if (ui.subFold) delete ui.subFold[it.id];
  ui.add = { caseId: it.caseId, side: 'me', ref: '', parent: it.id, text: '', who: '', until: '', after: '', afterText: '', noParse: false };
  ui.focus = 'add'; selectCase(it.caseId, true, true);
};
ACT.addNoParent = function () { if (ui.add) { ui.add.parent = ''; ui.focus = 'add'; render(); } };
ACT.unSub = function (el) { var it = IX.item[el.getAttribute('data-id')]; if (it) change(function () { it.parent = ''; touch('items', it); }, '하위에서 뺐어'); };
var ICO_L = '<svg class="harr" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3m4-4L3 8l4 4"/></svg>', ICO_R = '<svg class="harr" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
function lineHtml(it, where, num) {
  var s = showSide(it), late = isLate(it), open = ui.openItem === it.id && where === 'board';
  var isSub = !!parentOf2(it), subs = !it.parent && s !== 'wait' ? subsOf(it) : [], subOpen = subs.filter(function (x) { return showSide(x) !== 'done'; });
  var hideUrg = subs.length && subFolded(it) ? subOpen.some(isLate) ? 'late' : subOpen.some(function (x) { return x.due && (dayDiff(x.due, now()) <= 0 || x.due - now() < 3 * HOUR); }) ? 'soon' : '' : '';
  var chips = (isEsc(it) ? whoChip(it.who) : '') + chipHtml(dueChip(it));
  var txt = esc(itemText(it));
  var LF = ui.linkFrom && IX.item[ui.linkFrom], lkCls = LF ? (LF.id === it.id ? ' lsrc' : LF.caseId === it.caseId ? ' ltgt' + (linked(LF, it) ? ' lon' : '') : '') : '';
  var past = where === 'board' && (IX.kids[it.id] || []).some(function (k) { var x = IX.item[k]; return x && !x.del; });
  var lcc = linkColor(it), ht = lcc ? chainHeight(it) : 0;
  var h = '<div class="ln' + (lcc ? ' inch t' + (ht === 0 ? 3 : ht <= 2 ? 2 : 1) : '') + (isSub ? ' subl' : '') + (hideUrg ? ' ' + hideUrg : '') + (past ? ' cpast' : '') + (late ? ' late' : (s !== 'done' && it.due && (dayDiff(it.due, now()) <= 0 || it.due - now() < 3 * HOUR)) ? ' soon' : '') + (s === 'done' ? ' done' : '') + (open ? ' open' : '') + lkCls + '"' + (lcc ? ' style="--lc:' + lcc + '"' : '') + ' draggable="false"' + (s === 'done' || TOUCH ? '' : ' data-dg="1"') + ' data-a="itemOpen" data-id="' + it.id + '">';
  if (lkCls.indexOf('ltgt') >= 0) { var opp = colOf(LF) !== colOf(it); if (!opp) h = h.replace('class="ln', 'class="ln lsame'); h += '<span class="cdot' + (opp ? '' : ' sm') + '" aria-label="여기에 연결"></span>'; }
  h += '<input type="checkbox" data-c="itemDone" data-id="' + it.id + '"' + (s === 'done' ? ' checked' : '') + ' aria-label="' + (s === 'done' ? '다시 열기' : s === 'wait' ? '회신 받음' : '끝으로 표시') + '">';   // 회신 대기 줄도 체크 = 회신 받음
  if (s === 'me') { var wk = (IX.kids[it.id] || []).filter(function (k) { return IX.item[k] && showSide(IX.item[k]) === 'wait'; }).length; if (wk) chips = '<span class="chip line" title="이 일에 이어진 답을 기다리는 중">답 기다리는 중 ' + wk + '</span>' + chips; }
  if (subs.length) h += '<button type="button" class="chip line subc" data-a="subFold" data-id="' + it.id + '" title="' + (subFolded(it) ? '하위 펼치기' : '하위 접기') + ' (끝난 하위 / 전체)">' + (subFolded(it) ? '▸' : '▾') + ' ' + (subs.length - subOpen.length) + '/' + subs.length + '</button>';
  if (ui.editItem === it.id) return h + '<textarea rows="1" class="inp tedit autoh" data-fk="tedit" data-c="itemRename" data-e="teditDone" data-id="' + it.id + '" aria-label="안건 고치기">' + esc(it.text) + '</textarea></div>';
  if (s === 'wait' || (s === 'done' && it.prev === 'wait')) txt = txt.replace(/^\[답변대기\]\s*/, '');
  /* 누구 답인지 안 정한 옛 줄: 어림한 칸에 두고, 고객 / 내부 단추로 확정 */
  var wtag = s === 'wait' && it.who !== 'cu' && it.who !== 'in' ? '<span class="wq" title="누구 답을 기다리는지 아직 안 정한 줄이야. 눌러서 정하면 그 칸으로 가">누구 답?</span><button type="button" class="lwait cu" data-a="whoSet" data-who="cu" data-id="' + it.id + '">고객</button><button type="button" class="lwait in" data-a="whoSet" data-who="in" data-id="' + it.id + '">내부</button>' : '';
  h += (num ? '<span class="ino">' + num + '</span>' : '') + '<span class="tx" title="' + txt + ' · 눌러서 바로 고치기">' + txt + '</span>' + wtag + pwHtml(it);
  var nMail = itemMails(it).length;
  var hasWait = liveKids(it).some(function (k) { return showSide(IX.item[k]) === 'wait'; });
  /* 내 차례 → 답 기다림으로 넘기기: 방향이 곧 칸 (왼쪽 = 고객 칸, 오른쪽 = 내부 칸). 이 일은 끝으로, 그 칸에 화살표로 이어진 줄이 생김 */
  var toMeB = colKey(it) === 'me' || TOUCH ? '' : colKey(it) === 'in' ? '<button type="button" class="lwait me hov" data-a="itToMe" data-id="' + it.id + '" title="이 회신을 받고 할 일을 가운데 내 차례에 화살표로 이어 만들어">내 차례 →</button>' : '<button type="button" class="lwait me hov" data-a="itToMe" data-id="' + it.id + '" title="이 회신을 받고 할 일을 가운데 내 차례에 화살표로 이어 만들어">← 내 차례</button>';   // 회신 대기 줄 → 내 차례 (끝난 줄도, 몇 번이든)
  if (colKey(it) === 'me' && !TOUCH) h += '<button type="button" class="lwait in hov" data-a="itWait" data-who="in" data-id="' + it.id + '" title="회사 내부 답을 기다리는 줄을 왼쪽 칸에 화살표로 이어 만들어">← 내부</button><button type="button" class="lwait cu hov" data-a="itWait" data-who="cu" data-id="' + it.id + '" title="고객 답을 기다리는 줄을 오른쪽 칸에 화살표로 이어 만들어">고객 →</button>';
  var mailB = '';
  if (s !== 'done' || nMail || ui.mailIt === it.id) mailB = '<button type="button" class="lmail' + (nMail ? ' has' : '') + (ui.mailIt === it.id ? ' on' : '') + '" data-a="itMail" data-id="' + it.id + '" title="이 일에서 주고받은 메일 붙여넣기' + (nMail ? ' · 붙은 메일 ' + nMail + '통' : '') + '" aria-label="메일 붙여넣기">' + ICO.mail + (nMail ? '<b>' + nMail + '</b>' : '') + '</button>';
  /* 줄에 올리면 딱지 자리에 뜨는 단추. 자리를 미리 잡아 둬서 글을 가리거나 밀지 않음 */
  var Q = function (a, label, tip) { return '<button data-a="' + a + '" data-id="' + it.id + '" title="' + tip + '">' + label + '</button>'; }, qa = '';
  if (s !== 'done') {
    if (isEsc(it)) qa += Q('itReply', '회신', '회신 필요: 답이 왔으니 내 차례에 회신 안건을 만들어') + Q('itRetry', '다시', '다시 기다림: ' + esc(retryWord(it))) + Q('itDone', '종료', '종료: 이 줄을 끝으로');
    else if (s === 'wait') qa += pwQa(it) + Q('itDone', '종료', '종료: 이 줄을 끝으로');
    else qa += (isSub || it.parent ? '' : Q('addSub', '+하위', '하위: 이 일의 한 조각을 밑에 붙여')) ;
  }

  return h + '<span class="meta"><span class="chips">' + chips + '</span><span class="qa">' + qa + '</span></span>' + toMeB + mailB + (TOUCH ? '' : '<button class="xdel" data-a="itDelete" data-id="' + it.id + '" title="삭제 (Ctrl+Z로 되돌리기)" aria-label="삭제">' + ICO.x + '</button>') + '</div>' + (ui.mailIt === it.id ? mailBoxHtml(it) : '') + pwBoxHtml(it) + '';   // 자세히 카드는 줄 바로 밑에 (오른쪽 창 없음)
}
/* ───────── 안건마다 메일 붙이기: 줄의 ✉ 단추 → 줄 바로 밑에 붙여넣는 칸 (창 없음). 붙여넣는 순간 저장 ───────── */
function itemMails(it) { return logsOf(it.caseId).filter(function (l) { return l.itemId === it.id && l.from !== 'sys' && !l.del; }).sort(function (a, b) { return a.t - b.t; }); }
var FROM_WORD = { us: '보냄', cu: '받음', in: '내부', memo: '메모' };
function mailBoxHtml(it) {
  var ms = itemMails(it);
  return '<div class="mbox" data-a="noop">' +
    (ms.length ? '<div class="mlist">' + ms.map(function (l) { return '<div class="mrow"><span class="mt">' + fmtMD(l.t) + ' ' + fmtHM(l.t) + '</span><span class="chip ' + (l.from === 'cu' ? 'cu' : l.from === 'us' ? 'us' : '') + '">' + (FROM_WORD[l.from] || '메모') + '</span><span class="tx">' + esc(l.text) + '</span>' + bodyBtn(l) + '</div>' + bodyBlock(l); }).join('') + '</div>' : '') +
    '<textarea class="inp mpaste" data-fk="mbox" data-mbox="' + it.id + '" rows="3" placeholder="이 일에서 보낸 메일을 여기에 통째로 붙여넣어 (Ctrl+V). 붙여넣는 순간 저장되고 위에 바로 보여" aria-label="메일 붙여넣기"></textarea>' +
    '<div class="row"><span class="sp"></span><button type="button" class="btn sm" data-a="itMailClose">닫기</button></div></div>';
}
ACT.itMail = function (el, e) {
  if (e) { e.stopPropagation(); e.preventDefault(); }
  var id = el.getAttribute('data-id'); ui.mailIt = ui.mailIt === id ? '' : id; ui.editItem = ''; ui.add = null;
  if (ui.mailIt) ui.focus = 'mbox'; render();
};
ACT.itMailClose = function (el, e) { if (e) e.stopPropagation(); ui.mailIt = ''; render(); };
/* 제목이 없으면 본문에서 인사말(Dear … / Hi … / 안녕하세요)을 건너뛴 첫 줄 */
function mailTitle(raw) {
  var ls = String(raw || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
  var g = /^(dear|hi|hello|hey|good (morning|afternoon|evening)|to|cc|안녕|수신|참조)\b|^(dear|hi|hello)|^.{0,40}(님|께|team|팀)\s*[,，]?$|[,，]$/i;
  var s = ls.filter(function (x) { return !g.test(x); })[0] || ls[0] || '(제목 없음)';
  return s.length > 90 ? s.slice(0, 90) + '…' : s;
}
function itMailSave(it, raw) {
  raw = String(raw || ''); if (!raw.trim() || !it) return;
  var rows = parseMails(raw, it.caseId), out;
  if (rows.length) out = rows.map(function (r) { var t = new Date(r.t).getTime(); return { t: isNaN(t) ? now() : t, from: r.unsure && r.unsure.from ? 'us' : r.from, text: (r.title || '').trim() || mailTitle(r.body), body: (r.body || '').trim() }; });
  else out = [{ t: now(), from: 'us', text: mailTitle(raw), body: raw.trim() }];
  ui.logOpen = ui.logOpen || {};
  change(function () {
    out.forEach(function (o) { var l = put('logs', { id: uid(), caseId: it.caseId, stepId: it.stepId || '', itemId: it.id, t: o.t, from: o.from, text: o.text, body: o.body, sum: '', shared: o.from === 'cu' ? 'n' : '' }); if (l && out.length === 1) ui.logOpen[l.id] = 1; });
    it.m = now(); touch('items', it);
  }, '메일 ' + out.length + '통을 붙였어: ' + itemText(it));
}
document.addEventListener('paste', function (e) {
  var ta = e.target && e.target.closest && e.target.closest('textarea[data-mbox]'); if (!ta) return;
  setTimeout(function () { var v = ta.value; ta.value = ''; itMailSave(IX.item[ta.getAttribute('data-mbox')], v); }, 0);
});
document.addEventListener('keydown', function (e) {
  var ta = e.target && e.target.closest && e.target.closest('textarea[data-mbox]'); if (!ta) return;
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); var v = ta.value; ta.value = ''; itMailSave(IX.item[ta.getAttribute('data-mbox')], v); }
});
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
/* 한 칸. col = 'cu'(고객 회신 대기) | 'me'(내 차례) | 'in'(내부 회신 대기)
 * 끝난 줄은 평소엔 '열린 줄로 이어지는 것'(화살표의 출발점)만 작게 보이고, 나머지는 '끝난 것 n'을 눌러야 나옴 */
function cellHtml(c, col, list, done, live) {
  var side = col === 'me' ? 'me' : 'wait', who = col === 'me' ? '' : col, WA = ' data-side="' + side + '" data-who="' + who + '"';
  var adding = ui.add && ui.add.caseId === c.id && ui.add.side === side && (side === 'me' || (ui.add.who === 'in' ? 'in' : 'cu') === col);
  var lim = now() - 7 * DAY, dk = c.id + ':' + col, dOpen = ui.doneOpen && ui.doneOpen[dk];
  var keep = (done || []).filter(function (d) { return liveKids(d).some(function (k) { return showSide(IX.item[k]) !== 'done'; }); });
  var rest = (done || []).filter(function (d) { return keep.indexOf(d) < 0 && (d.doneAt || 0) > lim; }).slice(0, 8);
  var shownDone = (done || []).filter(function (d) { return keep.indexOf(d) >= 0 || (dOpen && rest.indexOf(d) >= 0); });
  var h = '<td class="cell c-' + col + '" data-a="addOpen" data-id="' + c.id + '"' + WA + '><div class="col">';
  var ordered = nestItems(list.concat(shownDone)), nums = itemNums(ordered);
  var name = col === 'me' ? '내 차례' : col === 'cu' ? '고객 회신 대기' : '내부 회신 대기';
  h += ordered.length ? ordered.map(function (it) { return lineHtml(it, 'board', nums[it.id]); }).join('') : (adding || live ? '' : '<span class="none">없음</span>');
  h += adding ? addBoxHtml() : '';
  var more = rest.length ? '<button type="button" class="dmore" data-a="doneMore" data-k="' + dk + '" title="이 칸에서 최근 7일 안에 끝낸 줄">' + (dOpen ? '끝난 것 접기 ▴' : '끝난 것 ' + rest.length + ' ▾') + '</button>' : '';
  if (live && !adding && !ui.linkFrom) h += '<div class="qrow"><input type="text" class="qline" data-a="noop" data-fk="ql-' + c.id + '-' + col + '" data-case="' + c.id + '"' + WA + ' data-e="qlineSave" placeholder="여기에 입력하고 Enter" title="' + (col === 'me' ? '내가 할 일' : col === 'cu' ? '고객에게서 기다리는 답' : '회사 내부에서 기다리는 답') + '을 쓰고 Enter. 이어서 바로 다음 줄을 쓸 수 있어" aria-label="' + name + ' 바로 쓰기">' + more + '</div>';
  else h += more;
  var LF = ui.linkFrom && IX.item[ui.linkFrom];
  if (LF && LF.caseId === c.id && side !== colOf(LF)) h += '<button class="lnew" data-a="linkNew"' + WA + '>+ 다음 ' + name + ' 쓰고 바로 잇기</button>';
  return h + '</div>' + (adding || live ? '' : '<button class="cellplus" data-a="addOpen" data-id="' + c.id + '"' + WA + ' aria-label="' + name + ' 쓰기" title="여기에 쓰기">' + ICO.plus + '</button>') + '</td>';
}
function boardHtml() {
  var cos = companies(), groups = [], urg = { late: 0, soon: 0 };
  var pm = function (open, a, id, label) { var t = open ? label + ' 접기' : label + ' 펼치기'; return '<button type="button" class="pm" data-a="' + a + '" data-id="' + id + '" aria-expanded="' + open + '" title="' + t + '" aria-label="' + t + '">' + (open ? ICO.pmM : ICO.pmP) + '</button>'; };
  var sumChips = function (x) { return '<span class="fsum">' + (x.late ? '<span class="chip red">지남 ' + x.late + '</span>' : '') + (x.soon ? '<span class="chip amber">오늘 ' + x.soon + '</span>' : '') + '<span class="chip">내 차례 ' + x.me + '</span><span class="chip cu">고객 답 ' + x.cu + '</span><span class="chip in">내부 답 ' + x.inn + '</span></span>'; };
  cos.forEach(function (co) {
    var cs = casesOf(co.id, false), coOpen = !(ui.coFold && ui.coFold[co.id]);
    var nCase = cs.filter(function (c) { return !isLot(c); }).length, tot = sumOf(cs);
    var g = { h: '', me: 0, cu: 0, inn: 0, w: 62 }; groups.push(g);
    urg.late += tot.late; urg.soon += tot.soon;
    g.h += '<tr class="cohr' + (coOpen ? '' : ' cofold') + '" data-a="coFold" data-id="' + co.id + '"><th scope="rowgroup" colspan="4"><div class="cohw">' + pm(coOpen, 'coFold', co.id, '업체') + '<strong class="coname" title="' + esc(co.name) + '">' + esc(co.name) + '</strong>' + (co.full ? '<span class="cofull" title="' + esc(co.full) + '">' + esc(co.full) + '</span>' : '') + '<button class="coadd" data-a="newCaseOpen" data-co="' + co.id + '" title="' + esc(co.name) + '에 새 건 한 줄 추가" aria-label="' + esc(co.name) + '에 새 건 추가">' + ICO.plus + '</button>' + '<button type="button" class="comemo' + ((co.memo || '').trim() ? ' has' : '') + '" data-a="coMemo" data-id="' + co.id + '" title="' + esc((co.memo || '').trim() ? co.memo : '이 업체 메모') + '">메모' + ((co.memo || '').trim() ? '<i class="nd"></i>' : '') + '</button>' + (TOUCH ? '' : '<button type="button" class="xdel" data-a="coDelQuick" data-id="' + co.id + '" title="업체 지우기 (Ctrl+Z로 되돌리기)" aria-label="' + esc(co.name) + ' 지우기">' + ICO.x + '</button>') + (coOpen ? '' : '<span class="foldtag">접힘</span>' + sumChips(tot)) + (function () { var ls = (co.contact || '').split('\n').filter(Boolean); return '<button type="button" class="cocon' + (ls.length ? '' : ' empty') + '" data-a="coEdit" data-id="' + co.id + '" title="' + esc(ls.length ? ls.join('\n') + '\n(눌러서 업체 정보 고치기)' : '정식 이름 · 담당자 연락처 넣기') + '">' + (ls.length ? '<span class="tx">' + esc(ls.join('  ·  ')) + '</span>' : '+ 정식 이름 · 담당자') + '</button>'; })() + '</div></th></tr>';
    if (!cs.length) { g.h += '<tr data-a="newCaseOpen" data-co="' + co.id + '"><td colspan="4"><span class="none">아직 건이 없어. 업체 이름 옆 + 를 누르면 바로 한 줄 생겨.</span></td></tr>'; g.w += 45; return; }
    if (!coOpen) { g.me = tot.me; g.cu = tot.cu; g.inn = tot.inn; return; }
    var shown = cs.filter(function (c) { var p = parentOf(c); return !(p && !p.closed === !c.closed && p.companyId === co.id && isFolded(p) && ui.sel !== c.id); });
    var cnum = {}, tn = 0;   // 건 번호: 윗 건 1, 2, 3 … / 아래 줄 1-1, 1-2 …
    cs.forEach(function (c) { var p = parentOf(c); if (!p || p.companyId !== co.id) cnum[c.id] = String(++tn); });
    cs.forEach(function (c) { var p = parentOf(c); if (p && cnum[p.id]) cnum[c.id] = cnum[p.id] + '-' + (lotsOfOrder(p).indexOf(c) + 1); });
    shown.forEach(function (c, i) {
      var ci = caseItems(c.id);
      var lot = isLot(c) && parentOf(c), kids = !isLot(c) ? lotsOfOrder(c) : [], voy = c.kind === 'voy', nf = factsOf(c).length, folded = isFolded(c), fs = folded ? sumOf([c].concat(kids)) : null;
      var nx = shown[i + 1], lastLot = lot && !(nx && isLot(nx) && parentOf(nx) === lot), dim = isDim(c, ci) && !(fs && (fs.me || fs.wait));
      if (fs) { g.me += fs.me; g.cu += fs.cu; g.inn += fs.inn; } else { g.me += ci.me.length; g.cu += ci.cu.length; g.inn += ci.inn.length; }
      var colH = function (n) { return isDim(c, ci) ? 28 : n * 28 + 30; };
      g.w += 17 + (fs ? 44 : Math.max((folded ? 44 : c.kind === 'voy' || isLot(c) ? 74 : 52) + (folded ? 0 : Math.min(nf, 3) * 20), colH(ci.me.length), colH(ci.cu.length), colH(ci.inn.length)));
      if (!lot) g.h += '<tr class="bgap" aria-hidden="true"><td colspan="4"></td></tr>';   // 블록(건 하나 + 그 아래 회차 · 하위 줄) 사이 틈
      g.h += '<tr class="' + (ui.sel === c.id ? 'sel ' : '') + (lot ? 'lotr ' : '') + (lastLot ? 'lotlast ' : '') + (kids.length ? 'ordr ' : '') + (folded ? 'cfold ' : '') + (dim ? 'dim' : '') + '" data-a="select" data-id="' + c.id + '">' +
        '<td><div class="cs">' + (lot ? '<span class="lotbar" aria-hidden="true"></span>' : '') + pm(!folded, 'fold', c.id, kids.length ? (voy ? '이 주문과 회차' : '이 건과 하위 건') : '이 건') + caseBadge(c, ci) +
        '<div class="cb"><div class="c1"><span class="cno">' + (cnum[c.id] || '') + '</span>' + (lot ? '<span class="kidtag" title="' + esc(lot.name) + ' 아래 줄">' + (lot.kind === 'voy' ? '회차' : '하위') + '</span>' : '') + (ui.editCase === c.id ? '<textarea rows="1" class="inp cedit autoh" data-fk="cedit" data-c="caseRename" data-e="caseRenameDone" data-case="' + c.id + '" placeholder="이름을 여기에 입력하고 Enter (예: PO 2412)" aria-label="건 이름">' + esc(c.name) + '</textarea>' : '<strong class="nm" title="' + esc(caseTitle(c)) + ' · 눌러서 바로 이름 고치기">' + esc(c.name) + '</strong>') + (kids.length ? '<span class="ck2">' + (voy ? '회차 ' : '하위 ') + kids.length + '</span>' : '') + (folded ? '<span class="foldtag">접힘</span>' : '') + stageBtn(c) + (caseSub(c, 1, 1) ? '<span class="sub" title="' + esc(caseSub(c, 1, 1)) + '">' + esc(caseSub(c, 1, 1)) + '</span>' : '') + '</div>' +
        (folded ? '' : '<div class="c3"><span class="ctools">' +
        (lot ? '' : voy ? '<button type="button" class="ctool" data-a="lotAdd" data-id="' + c.id + '" title="이 주문 아래에 납품 회차(1차 · 2차 …)를 한 줄 더해">' + ICO.plus + '회차</button>' : '<button type="button" class="ctool" data-a="newCaseOpen" data-parent="' + c.id + '" title="이 건 아래에 따로 챙길 줄(예: PO마다 한 줄)을 바로 만들고 이름을 써">' + ICO.plus + '하위</button>') +
        '<button type="button" class="ctool" data-a="factOpen" data-case="' + c.id + '" title="고정 메모: ETA · 품번 · 담당자 · END USER처럼 이 건에서 계속 볼 것">메모</button>' +
        '<button type="button" class="ctool' + (anyNote(c) ? ' has' : '') + '" data-a="efOpen" data-case="' + c.id + '" data-k="note" title="노트: 우리 쪽 · 고객 쪽 이야기를 길게 적어 두는 곳' + (anyNote(c) ? ' (적은 것 있음)' : '') + '">노트' + (anyNote(c) ? '<i class="nd"></i>' : '') + '</button>' +
        '<button type="button" class="ctool" data-a="caseWork" data-id="' + c.id + '" title="건 작업판에서 이 건의 단계 · 안건 · 기록 · 노트를 한꺼번에 크게 보기">자세히</button>' +
        '</span>' + efsHtml(c) + '</div>') +
        (folded ? '' : euHtml(c) + factsBoardHtml(c)) + '</div></div>' + (TOUCH ? '' : '<button type="button" class="xdel" data-a="caseDelQuick" data-id="' + c.id + '" title="이 줄 지우기 (Ctrl+Z로 되돌리기)" aria-label="이 줄 지우기">' + ICO.x + '</button>') + '</td>' +
        (fs ? '<td colspan="3" class="cell" data-a="fold" data-id="' + c.id + '">' + sumChips(fs) + '</td>' : cellHtml(c, 'in', ci.inn, ci.inDone, !c.closed) + cellHtml(c, 'me', ci.me, ci.meDone, !c.closed) + cellHtml(c, 'cu', ci.cu, ci.cuDone, !c.closed)) +
        '</tr>';
    });
  });
  var body;
  if (!cos.length) {
    body = '<div class="empty0"><strong>아직 업체와 건이 없어.</strong><span class="mut">건 추가로 업체와 첫 건을 만들거나, 받아 둔 파일이 있으면 가져와.</span><div class="row"><button class="btn pri" data-a="caseNew">건 추가</button><button class="btn" data-a="import">파일에서 가져오기</button></div></div>';
  } else {
    /* 넓은 화면은 업체를 순서대로 2~3단에 나눠 담음 (위에서 아래로, 그다음 옆 단) */
    var nCols = Math.min(boardCols(), groups.length), rest = 0, cols = [], cur = null;
    groups.forEach(function (g) { rest += g.w; });
    groups.forEach(function (g) {
      var left = nCols - cols.length;
      if (!cur || (left > 0 && cur.w + g.w / 2 > cur.target)) { cur = { h: '', me: 0, cu: 0, inn: 0, w: 0, target: rest / (left || 1) }; cols.push(cur); }
      cur.h += '<tbody class="cog">' + (cur.h ? '<tr class="cogap" aria-hidden="true"><td colspan="4"></td></tr>' : '') + g.h + '</tbody>';   // 업체마다 tbody: 업체 머리줄이 그 업체 안에서만 위에 붙어 있음 cur.me += g.me; cur.cu += g.cu; cur.inn += g.inn; cur.w += g.w; rest -= g.w;
    });
    body = '<div class="bcols">' + cols.map(function (c) {
      return '<table class="bd"><thead><tr><th scope="col" class="c-case">' + coAddHtml() + '</th>' +
        '<th scope="col" class="c-in"><span class="hl">' + ICO_L + '내부 회신 대기</span></th>' +
        '<th scope="col" class="c-me"><span class="hl">내 차례</span></th>' +
        '<th scope="col" class="c-cu"><span class="hl">고객 회신 대기' + ICO_R + '</span></th></tr></thead>' + c.h + '</table>';
    }).join('') + '</div>';
  }
  lastCols = boardCols();
  var LF = ui.linkFrom && IX.item[ui.linkFrom];
  var banner = LF ? '<div class="linkbar"><span class="cdot on"></span><span class="tx"><b>' + esc(itemText(LF)) + '</b> 다음으로 이어질 ' + (colOf(LF) === 'wait' ? '내 차례' : '고객 답 · 내부 답') + ' 줄의 점을 누르면 바로 이어져. 이어진 걸 다시 누르면 끊기고, 다른 데를 누르면 그냥 끝나.</span><button class="btn md pri" data-a="linkEnd">완료</button></div>' : '';
  var ws = watchStripHtml();
  return '<main class="main board' + (LF ? ' linking' : '') + '"><section class="panel bpanel">' +
    '<div class="ptool"><h2 class="pt">전체 판</h2><span class="wlab">챙길 것</span>' + ws.chips +
    '</div>' + ws.list + banner +
    '<div class="scroll bscroll" data-sc="board">' + body + '</div>' +
    '</section></main>';
}
/* 챙길 것: 전체 판 맨 위 띠. 숫자 단추를 누르면 그 목록이 바로 아래에 펼쳐지고, 목록의 줄을 누르면 판의 그 자리로 감 */
function watchSets() {
  var n = now(), o = { late: [], soon: [], quiet: [], noNext: [], unk: [] };
  allOpen().forEach(function (x) { var it = x.it; if (isLate(it)) o.late.push(x); else if (it.due && dayDiff(it.due, n) <= 1) o.soon.push(x); else if (!it.due && it.side === 'wait' && n - (it.m || it.c || n) >= 3 * DAY) o.quiet.push(x); });
  var byDue = function (a, b) { return a.it.due - b.it.due; };
  o.late.sort(byDue); o.soon.sort(byDue); o.quiet.sort(function (a, b) { return (a.it.m || 0) - (b.it.m || 0); });
  allCases(false).forEach(function (c) { var ci = caseItems(c.id), st = stageState(c); if (st === 'doing' && !ci.me.length && !ci.wait.length) o.noNext.push(c); if (st === 'unknown' || st === 'next') o.unk.push(c); });
  return o;
}
var WATCH_KINDS = [['late', '기한 지남', 'red', '기한이 지난 안건'], ['soon', '오늘 · 내일', 'amber', '오늘이나 내일까지인 안건'], ['quiet', '3일 넘게 조용한 답', '', '기한 없이 기다리는데 3일 넘게 소식이 없는 답'], ['noNext', '다음 할 일 없는 건', '', '진행 중인데 열린 안건이 하나도 없는 건'], ['unk', '단계 안 정한 건', '', '지금 단계를 아직 안 정한 건']];
function watchStripHtml() {
  var w = watchSets(), any = false;
  var chips = WATCH_KINDS.map(function (k) { var n = w[k[0]].length; if (!n) return ''; any = true; return '<button type="button" class="wchip ' + k[2] + (ui.watch === k[0] ? ' on' : '') + '" data-a="watchPick" data-v="' + k[0] + '" aria-expanded="' + (ui.watch === k[0]) + '" title="' + k[3] + ' · 눌러서 목록 보기">' + k[1] + ' <b>' + n + '</b></button>'; }).join('');
  var cur = ui.watch && w[ui.watch] && w[ui.watch].length ? w[ui.watch] : null, list = '';
  if (cur) {
    var isCase = ui.watch === 'noNext' || ui.watch === 'unk';
    list = '<div class="wopen" data-sc="wopen">' + cur.map(function (x) {
      if (!isCase) return watchBox(x);
      return '<button type="button" class="wcase" data-a="goCase" data-id="' + x.id + '">' + caseBadge(x, caseItems(x.id)) + '<span class="tx">' + esc(IX.company[x.companyId].name + ' · ' + caseTitle(x)) + '</span></button>';
    }).join('') + '</div>';
  }
  return { chips: any ? chips : '<span class="wnone">없음</span>', list: list };
}
ACT.watchPick = function (el) { var v = el.getAttribute('data-v'); ui.watch = ui.watch === v ? '' : v; render(); };
function unfoldTo(c) { if (!c) return; if (ui.coFold) delete ui.coFold[c.companyId]; var p = parentOf(c); if (ui.fold) { delete ui.fold[c.id]; if (p) delete ui.fold[p.id]; } }
ACT.goCase = function (el) {
  var c = IX.cs[el.getAttribute('data-id')]; if (!c) return;
  unfoldTo(c); ui.sel = c.id; saveUi(); render();
  var tr = document.querySelector('.bd tr[data-id="' + c.id + '"]'); if (tr && tr.scrollIntoView) tr.scrollIntoView({ block: 'center' });
};
ACT.caseWork = function (el, e) { if (e) e.stopPropagation(); var id = el.getAttribute('data-id'); if (!IX.cs[id]) return; closeFloat(); ui.sel = id; ui.selStep = ''; ui.tab = 'work'; ui.add = null; saveUi(); render(); };
/* 건 칸의 단계 단추: 누르면 그 자리에서 단계를 정하는 작은 칸이 열림 */
function stageBtn(c) {
  var st = stageState(c), cur = curStep(c); if (st === 'none') return '';
  var lab = st === 'doing' ? esc(cur.name) : st === 'unknown' ? (isLot(c) ? '시작 전' : '단계 확인 필요') : st === 'next' ? '다음 단계 고르기' : '모든 단계 끝';
  return '<button type="button" class="stg ' + st + '" data-a="efOpen" data-case="' + c.id + '" data-k="stage" title="' + (st === 'doing' ? esc(cur.no + ' ' + cur.name) + ' 진행 중' : lab) + ' · 눌러서 바로 단계 정하기">' + lab + '<span class="car" aria-hidden="true">▾</span></button>';
}
function anyNote(c) { return hasNote(c, '') || (c.steps || []).some(function (s) { return hasNote(c, s.id); }); }
/* END USER: 고정 메모의 'END USER: 이름'을 눈에 띄는 딱지로. 적혀 있으면 이 건에서 업체는 AGENT */
function euHtml(c) {
  var eu = euOf(c); if (!eu) return '';
  var co = IX.company[c.companyId];
  return '<div class="eur"><button type="button" class="euc" data-a="factOpen" data-case="' + c.id + '" title="END USER(최종 고객) · 눌러서 고치기"><b>END USER</b>' + esc(eu) + '</button><span class="agt" title="이 건은 ' + esc(co.name) + '을(를) 거쳐서 END USER에게 가">' + esc(co.name) + ' = AGENT</span></div>';
}
/* 노트: 건 전체 / 단계마다. 우리 쪽 · 고객 쪽 칸. 쓰는 대로 저장 */
function noteBoxHtml(c, sid, w) {
  var n = noteOf(c, sid) || {}, A = function (k) { return 'data-fk="nt-' + w + '-' + k + '" data-i="noteIn" data-a="noop" data-case="' + c.id + '" data-step="' + (sid || '') + '" data-k="' + k + '"'; };
  return '<div class="notes"><div class="col"><span class="chip us">우리</span><textarea class="inp note" ' + A('us') + ' aria-label="우리 쪽 노트" placeholder="우리가 할 일 · 준비 · 규칙">' + esc(n.us || '') + '</textarea></div>' +
    '<div class="col"><span class="chip cu">고객</span><textarea class="inp note" ' + A('cu') + ' aria-label="고객 쪽 노트" placeholder="고객이 할 일 · 고객 반응">' + esc(n.cu || '') + '</textarea></div></div>';
}
ACT.noteIn = function (el) {
  var c = IX.cs[el.getAttribute('data-case')]; if (!c) return;
  var sid = el.getAttribute('data-step') || '', id = c.id + '|' + sid, k = el.getAttribute('data-k') === 'cu' ? 'cu' : 'us';
  var n = IX.note[id] || { id: id, caseId: c.id, stepId: sid, us: '', cu: '' };
  n[k] = el.value; put('notes', n); IX.note[id] = n; persist();
};
ACT.notePick = function (el) { if (ui.pop && ui.pop.type === 'ef') { ui.pop.step = el.getAttribute('data-id') || ''; ui.focus = 'nt-p-us'; render(); } };

/* ───────── 오른쪽: 고른 건 ───────── */
function logRowHtml(l, c, short) {
  var t = short ? (dayDiff(l.t, now()) === 0 ? fmtHM(l.t) : fmtMD(l.t)) : (dayDiff(l.t, now()) === 0 ? '오늘 ' + fmtHM(l.t) : fmtMDW(l.t) + ' ' + fmtHM(l.t));
  var share = l.shared === 'n' ? '<button class="chip amber" data-a="logShare" data-id="' + l.id + '" title="누르면 공유함으로">' + (l.from === 'cu' ? '내부 공유 안 함' : '고객 회신 안 함') + '</button>' : l.shared === 'y' ? '<button class="chip" data-a="logShare" data-id="' + l.id + '">' + (l.from === 'cu' ? '내부 공유함' : '고객 회신함') + '</button>' : '';
  if (l.from === 'sys') return '<div class="rc' + (short ? ' short' : '') + '"><span class="tm' + (short ? ' short' : '') + '">' + t + '</span>' + (short ? '' : fromChip('sys')) + '<span class="tx mut">' + esc(l.text) + '</span></div>';
  return '<div class="rc lg-row' + (short ? ' short' : '') + '" data-a="logEdit" data-id="' + l.id + '"><span class="tm' + (short ? ' short' : '') + '">' + t + '</span>' + fromChip(l.from) + '<span class="tx" title="' + esc(l.text + (l.sum ? ' · ' + l.sum : '')) + '">' + esc(l.text) + (l.sum ? ' <span class="mut">· ' + esc(l.sum) + '</span>' : '') + '</span>' + share + bodyBtn(l) + '</div>' + bodyBlock(l);
}
/* 메일 본문: 줄의 "본문 보기"를 누르면 그 밑에 펼침 */
function bodyBtn(l) { return l.body ? '<button type="button" class="bodyb' + (ui.logOpen && ui.logOpen[l.id] ? ' on' : '') + '" data-a="logBody" data-id="' + l.id + '">' + (ui.logOpen && ui.logOpen[l.id] ? '본문 접기 ▴' : '본문 보기 ▾') + '</button>' : ''; }
function bodyBlock(l) { return l.body && ui.logOpen && ui.logOpen[l.id] ? '<div class="mbody" data-a="noop">' + esc(l.body) + '</div>' : ''; }
ACT.logBody = function (el, e) { if (e) { e.stopPropagation(); e.preventDefault(); } var id = el.getAttribute('data-id'); ui.logOpen = ui.logOpen || {}; if (ui.logOpen[id]) delete ui.logOpen[id]; else ui.logOpen[id] = 1; render(); };
var LOG_FROM = [['memo', '메모', ''], ['cu', '고객 → 우리', 'cu'], ['us', '우리 → 고객', 'us'], ['in', '내부', 'in']];
function logAddHtml(key, ph) {
  var st = ui[key];
  return '<div class="row wrap" style="gap:6px">' + LOG_FROM.map(function (o) { return '<button type="button" class="fl ' + o[2] + (st.from === o[0] ? ' on' : '') + '" data-keep="1" data-a="logFrom" data-key="' + key + '" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>' +
    '<input type="text" class="qline" data-fk="' + key + '" data-m="' + key + '.text" data-e="logSave" data-key="' + key + '" value="' + esc(st.text) + '" placeholder="' + ph + '" aria-label="메일이나 메모 한 줄 쓰기">';
}
function itemCardHtml(it, c) {
  var s = showSide(it), esc_ = isEsc(it), late = isLate(it);
  var logs = logsOf(c.id).filter(function (l) { return l.itemId === it.id; }).sort(function (a, b) { return a.t - b.t; });
  var h = '<div class="card' + (late ? ' late' : '') + '" data-a="noop" data-card="' + it.id + '">';
  h += '<div class="row"><input type="text" class="inp ttl" style="flex:1" data-fk="ttl-' + it.id + '" data-c="itemRename" data-e="blur" data-id="' + it.id + '" value="' + esc(it.text) + '" aria-label="안건 이름">' + (it.side === 'wait' ? whoChip(it.who) : '') + chipHtml(esc_ ? { label: '답 없음 ' + dueChip(it).label, cls: 'red' } : dueChip(it)) + '<button class="btn txt sm" data-a="itemClose">접기</button></div>';
  if (esc_) h += '<div class="rc short"><span class="tm short">' + fmtHM(it.due) + '</span><span class="tx" style="color:var(--red-t)">답 없음. 내 차례로 넘어옴: ' + esc(afterWord(it)) + '</span></div>';
  var lcol = linkColor(it) || LINK_COLORS[0], chipOf = function (o, unlinkId) { return '<span class="chip line" style="gap:4px;max-width:100%"><i class="lk" style="background:' + lcol + '"></i><span class="tx">' + esc(itemText(o)) + '</span><button class="lnk" style="color:var(--t3);text-decoration:none" data-a="unlink" data-id="' + unlinkId + '" aria-label="끊기">✕</button></span>'; };
  var nexts = (IX.kids[it.id] || []).map(function (k) { return IX.item[k]; }).filter(Boolean);
  var cands = itemsOf(c.id).filter(function (x) { return x.id !== it.id && !x.del && !isAncestor(it, x); });
  var curRef = predOf(it) ? it.ref : '';
  h += '<div class="pick"><span class="pl">앞 줄</span><select class="inp sel" style="flex:1;min-width:0" data-c="itemRef" data-id="' + it.id + '" aria-label="이 줄 바로 앞 줄"><option value="">없음 (흐름의 시작)</option>' + cands.map(function (x) { return '<option value="' + x.id + '"' + (x.id === curRef ? ' selected' : '') + '>' + (colOf(x) === 'wait' ? (whoOf(x) === 'in' ? '[내부 답] ' : '[고객 답] ') : '[내 차례] ') + esc(itemText(x)) + '</option>'; }).join('') + '</select></div>';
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
  else if (s === 'me') h += B('itDone', '끝') + '<button class="btn md edit" data-a="itAsk" data-who="cu" data-id="' + it.id + '">+ 고객 회신 대기</button><button class="btn md edit" data-a="itAsk" data-who="in" data-id="' + it.id + '">+ 내부 회신 대기</button>' + (it.parent ? '' : B('addSub', '+ 하위'));
  else h += B('itReopen', '다시 열기');
  if (s !== 'done') h += '<button class="btn md" data-a="linkStart" data-id="' + it.id + '">연결하기</button>';
  h += '<button class="btn md txt danger sp" data-a="itDelete" data-id="' + it.id + '">지우기</button></div>';
  if (s !== 'done') h += logAddHtml('itLog', '이 안건의 메일 · 메모를 여기에 입력하고 Enter');
  return h + '</div>';
}
function dueInput(it) {
  return '<input type="datetime-local" class="inp due" data-c="itemDue" data-id="' + it.id + '" value="' + (it.due ? toLocalInput(it.due) : '') + '" aria-label="날짜와 시간 직접 고르기">';
}
/* 안건 번호: 열린 줄 1, 2, 3 … / 하위 일 1-1, 1-2 … (끝난 줄은 번호 없음) */
function itemNums(ordered) {
  var out = {}, n = 0, k = {};
  ordered.forEach(function (it) { if (showSide(it) === 'done') return; var p = parentOf2(it); if (p && out[p.id]) { k[p.id] = (k[p.id] || 0) + 1; out[it.id] = out[p.id] + '-' + k[p.id]; } else out[it.id] = String(++n); });
  return out;
}
function sideListHtml(list, c) {
  var ordered = nestItems(list), nums = itemNums(ordered);
  return ordered.map(function (it) { return lineHtml(it, 'side', nums[it.id]); }).join('');
}
function stepLineHtml(c) {
  var st = stageState(c), cur = curStep(c);
  if (st === 'none') return '';
  if (st === 'doing') {
    var nx = nextTodo(c, cur);
    return '<div class="stepln"><span class="pn">' + esc(cur.no) + '</span><strong class="tx" title="' + esc(cur.name + (cur.note ? ' · ' + cur.note : '')) + '">' + esc(cur.name) + '</strong><span class="chip blue">진행 중</span>' +
      '<button class="btn md pri" data-a="stepDone" data-id="' + c.id + '">' + (nx ? '완료하고 ' + esc(nx.no) + '번으로' : '완료') + '</button><button class="btn md" data-a="stepSkip" data-id="' + c.id + '">건너뜀</button></div>';
  }
  if (st === 'end') return '<div class="stepln"><span class="pn end">✓</span><strong class="tx">모든 단계가 끝났어</strong><button class="btn md" data-a="caseClose" data-id="' + c.id + '">끝난 건으로 접기</button></div>';
  return '<div class="stepln"><strong class="nw">' + (st === 'unknown' ? '지금 단계 확인 필요' : '다음 단계를 골라줘') + '</strong><span class="hint tx">위 숫자를 눌러 지금 단계로 정해.</span></div>';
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
  var kn = par ? co.name + ' · ' + par.name + (par.kind === 'voy' ? ' 의 납품 회차' : ' 의 하위 건') : co.name + ' · ' + kindName(c.kind) + (tpl ? ' · ' + tpl.name : '');
  if (par || c.kind === 'voy') info = [c.qty ? c.qty + '대' : '', par || (c.kind === 'voy' && !lotsOfOrder(c).length) ? '출하 ' + (c.ship ? rddLabel(c.ship) : '확인 필요') + ' · 반입 ' + (c.date ? rddLabel(c.date) : '확인 필요') : '', c.desc || ''].filter(Boolean).join(' · ');
  return '<div class="chead"><div class="crumb"><span class="tx" title="' + esc(kn) + '">' + esc(kn) + '</span>' +
    (par ? '<button class="btn sm" data-a="select" data-id="' + par.id + '">' + (par.kind === 'voy' ? '주문 보기' : '윗 건 보기') + '</button>' : '') + (big ? '' : '<button class="btn sm" data-a="tab" data-v="work" title="건 작업판에서 크게 보기">크게 보기</button>') +
    '<button class="btn sm" data-a="caseSteps" data-id="' + c.id + '" title="이 건의 단계만 바꿔. 틀은 그대로야">단계 수정</button>' +
    '<button class="btn sm edit" data-a="caseEdit" data-id="' + c.id + '" title="건 이름 · 종류 · 날짜 · 설명">수정</button></div>' +
    '<div class="ctitle"><h2>' + esc(c.name) + '</h2>' + (dd ? '<span class="chip' + (/지남|빠름/.test(dd) ? ' red' : '') + '">' + dd + '</span>' : '') + '</div>' +
    (info ? '<div class="cinfo">' + esc(info) + '</div>' : '') + '</div>';
}
function doneTail(list, c) { return list.slice(0, 30).map(function (it) { return lineHtml(it, 'side'); }).join(''); }
function itemsSecHtml(c, ci, lg) {
  var S = function (col, name, list, done, tip, first) {
    return '<div class="sh shc-' + col + '"' + (first ? '' : ' style="margin-top:8px"') + '><span>' + name + '</span><span class="n">' + list.length + '</span></div>' + sideListHtml(list, c) + doneTail(done, c) +
      '<input type="text" class="qline' + (lg ? ' lg' : '') + '" data-fk="qa-' + col + '" data-m="qadd.' + col + '" data-e="quickAdd" data-col="' + col + '" value="' + esc(ui.qadd[col] || '') + '" placeholder="여기에 입력하고 Enter" title="' + tip + '을 쓰고 Enter" aria-label="' + name + ' 쓰기">';
  };
  return S('me', '내 차례', ci.me, ci.meDone, '내가 할 일', 1) + S('cu', '고객 회신 대기', ci.cu, ci.cuDone, '고객에게서 기다리는 답') + S('in', '내부 회신 대기', ci.inn, ci.inDone, '회사 내부에서 기다리는 답');
}
function noteOf(c, stepId) { return IX.note[c.id + '|' + (stepId || '')] || null; }
function hasNote(c, stepId) { var n = noteOf(c, stepId); return !!(n && ((n.us || '').trim() || (n.cu || '').trim())); }
/* 납품 회차: 한 줄에 하나. 대수 · 운송 · 출하 · 반입은 전체 판과 같은 딱지를 눌러 그 자리에서 고침 */
function lotListHtml(o) {
  if (isLot(o)) return '';
  var ks = lotsOfOrder(o), sum = ks.reduce(function (a, x) { return a + (parseInt(x.qty, 10) || 0); }, 0);
  var rowOf = function (x) {
    var ci = caseItems(x.id), st = stageState(x), cur = curStep(x), dd = ddText(x), late = /지남/.test(dd) && st !== 'end';
    return '<div class="lr" data-a="select" data-id="' + x.id + '" title="' + esc(x.name + (st === 'none' ? '' : ' · ' + (st === 'end' ? '끝' : cur ? cur.name : '시작 전')) + (dd ? ' · ' + dd : '')) + '">' + caseBadge(x, ci) + '<strong class="lrn">' + esc(x.name) + '</strong>' + efsHtml(x) +
      (dateClash(x) ? '<span class="chip red nw">반입이 출하보다 빠름</span>' : late ? '<span class="chip red nw">' + esc(dd) + '</span>' : '') +
      '<span class="lrc">' + [ci.me.length ? '내 ' + ci.me.length : '', ci.wait.length ? '기다림 ' + ci.wait.length : ''].filter(Boolean).join(' · ') + '</span></div>';
  };
  if (o.kind !== 'voy') {   // 하위 건: PO처럼 메일 · 메모 · 단계를 따로 굴릴 것마다 한 줄
    return '<div class="sec" style="gap:2px"><div class="sh"><span>하위 건</span><span class="n">' + ks.length + '</span></div>' + ks.map(rowOf).join('') +
      '<input type="text" class="qline" data-fk="sub-' + o.id + '" data-id="' + o.id + '" data-e="subAdd" placeholder="여기에 입력하고 Enter (예: PO 2412)" title="PO처럼 따로 챙길 것마다 한 줄. 전체 판에서 이 건 아래에 줄이 생겨" aria-label="하위 건 더하기"></div>';
  }
  var h = '<div class="sec" style="gap:2px"><div class="row" style="margin-bottom:4px"><div class="sh"><span>납품 회차</span><span class="n">' + (o.qty ? '총 ' + esc(o.qty) + '대' + (sum && sum !== +o.qty ? ' · 회차 합 ' + sum + '대' : '') : ks.length ? '회차 합 ' + sum + '대' : '') + '</span></div><button class="btn sm sp" data-a="lotAdd" data-id="' + o.id + '">' + ICO.plus + '회차</button></div>';
  if (!ks.length) return h + '<span class="hint">한 번에 보내는 주문이야. 나눠 보내게 되면 + 회차를 눌러. 누를 때마다 한 줄씩(1차, 2차 …) 생기고, 1차는 지금 날짜 · 대수를 그대로 가져가.</span></div>';
  return h + ks.map(rowOf).join('') + '</div>';
}
function x0msg(o) { return lotsOfOrder(o).length ? lotNo(lotsOfOrder(o).length) + '를 더했어' : '1차를 만들었어. 나눠 보내면 + 회차를 한 번 더'; }
ACT.lotAdd = function (el) {
  var o = IX.cs[el.getAttribute('data-id')]; if (!o) return;
  var x; change(function () {
    var n = lotsOfOrder(o).length;
    /* 한 번 누르면 딱 한 줄. 처음엔 지금 날짜 · 대수를 그대로 가진 1차, 그다음부터 2차 · 3차 … */
    x = n ? addLotCase(o, n, '', '', '') : addLotCase(o, 0, o.qty || '', o.date || '', o.ship || '', o.mode || '', o.shipAuto);
    o.closed = false; touch('cases', o);
  }, x0msg(o));
  if (x) { if (ui.fold) delete ui.fold[o.id]; selectCase(x.id, false, true); }
};

/* ───────── 안건 동작 ───────── */
ui.qadd = { me: '', cu: '', 'in': '' }; ui.itLog = { from: 'memo', text: '' };
ACT.noop = function () {};
ACT.addOpen = function (el, e) {
  if (el.tagName === 'TD' && el.querySelector('.qline')) { if (ui.sel && ui.tab === 'board') clearSel(); return; }   // 입력줄이 늘 있는 칸의 빈 자리 = 빈 자리: 고르지 않고 풀기만
  var id = el.getAttribute('data-id'), side = el.getAttribute('data-side'), who = side === 'wait' ? (el.getAttribute('data-who') === 'in' ? 'in' : 'cu') : '';
  if (ui.add && ui.add.caseId === id && ui.add.side === side && (ui.add.who || '') === who) return;
  ui.add = { caseId: id, side: side, text: '', who: who, until: '', after: '', afterText: '', noParse: false };
  ui.focus = 'add';
  selectCase(id, true, true);
};
ACT.addPick = function (el) {
  var k = el.getAttribute('data-k'), v = el.getAttribute('data-v'), a = ui.add; if (!a) return;
  a[k] = a[k] === v && k !== 'who' ? '' : v;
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
  var it = { id: uid(), caseId: caseId, stepId: stepId, text: text, side: side, who: side === 'wait' ? ((o && o.who) === 'in' ? 'in' : 'cu') : '', due: due, day: day, wk: wk, after: side === 'wait' ? (o && o.after) || '' : '', c: now(), m: now() };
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
  ui.add = { caseId: a.caseId, side: a.side, ref: a.ref || '', parent: a.parent || '', text: '', who: a.who || '', until: '', after: '', afterText: '', noParse: false };
  ui.focus = 'add';
  change(function () { newItem(a.caseId, a.side, text, { who: a.who, until: a.until, after: after, noParse: a.noParse, ref: a.ref, parent: a.parent }); });
};
ENT.quickAdd = function (el) {
  var col = el.getAttribute('data-col'), side = col === 'me' ? 'me' : 'wait', text = (ui.qadd[col] || '').trim(); if (!text || !IX.cs[ui.sel]) return;
  ui.qadd[col] = ''; ui.focus = 'qa-' + col;
  change(function () { newItem(ui.sel, side, text, { stepId: ui.tab === 'work' ? ui.selStep : '', who: col }); });
};
ENT.blur = function (el) { el.blur(); };
ACT.itemOpen = function (el, e) {
  if (ui.linkFrom) { e.preventDefault(); linkClick(el.getAttribute('data-id')); return; }
  if (e.target.tagName === 'INPUT') return;
  var it = IX.item[el.getAttribute('data-id')]; if (!it) return;
  if (el.classList.contains('ln')) {   // 줄을 누르면 그 자리에서 바로 글 고치기 (펼쳐지는 상자 없음)
    ui.editItem = it.id; ui.focus = 'tedit'; ui.focusEnd = 1; render(); return;
  }
  goItem(it);   // 챙길 것 목록 등에서 누르면 그 줄로 가서 잠깐 반짝
};
ENT.teditDone = function (el) { var it = IX.item[ui.editItem]; CHG.itemRename(el); ui.editItem = ''; if (it && it.side !== 'done' && ui.tab === 'board') ui.focus = 'ql-' + it.caseId + '-' + colKey(it); render(); };
function goItem(it) {
  var c = IX.cs[it.caseId]; if (!c) return;
  if (ui.tab === 'board') unfoldTo(c);
  if (it.side === 'done') { ui.doneOpen = ui.doneOpen || {}; ui.doneOpen[c.id + ':' + colKey(it)] = 1; }
  ui.sel = c.id; saveUi(); render();
  var ln = document.querySelector('.ln[data-id="' + it.id + '"]'); if (!ln) return;
  if (ln.scrollIntoView) ln.scrollIntoView({ block: 'center' });
  ln.classList.add('flash'); setTimeout(function () { ln.classList.remove('flash'); }, 1400);
}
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
    if (k === 'who') it.who = v === 'in' ? 'in' : 'cu';   // 누구 답 = 어느 칸. 끄는 건 없고 바꾸기만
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
  var it = IX.item[el.getAttribute('data-id')], v = oneLine(el.value); if (!it || !v || v === it.text) { render(); return; }
  change(function () { it.text = v; touch('items', it); });
};
CHG.itemAfter = function (el) { var it = IX.item[el.getAttribute('data-id')]; if (it) change(function () { it.after = el.value.trim() || 'custom'; touch('items', it); }); };
ACT.toggleDone = function () { ui.showDone = !ui.showDone; render(); };
ACT.showDone = function (el) { ui.showDone = true; selectCase(el.getAttribute('data-id')); };

/* 끌어서 옮기기: 다른 칸·다른 건으로 옮기기 + 같은 칸 안에서 순서 바꾸기(줄의 위/아래 가장자리에 놓기) + 하위로 넣기(내 차례 줄 가운데에 놓기)
 * 브라우저 기본 끌기는 커서·표시를 못 바꿔서 마우스로 직접 처리함: 누르고 5px 넘게 움직이면 끌기 시작(주먹 커서 + 따라오는 줄 + 놓을 자리 표시) */
var dg = null, dropAt = null, dragJustEnded = 0;
function clearDropMarks(keepTd) {
  [].forEach.call(document.querySelectorAll('td.cell.drop'), function (x) { if (x !== keepTd) x.classList.remove('drop'); });
  [].forEach.call(document.querySelectorAll('.ln.dbefore,.ln.dafter,.ln.dinto'), function (x) { x.classList.remove('dbefore', 'dafter', 'dinto'); });
}
function canNest(dr, tgt) { return !!(tgt && dr && tgt.id !== dr.id && tgt.caseId === dr.caseId && !tgt.parent && showSide(tgt) === 'me' && showSide(dr) === 'me' && !subsOf(dr).length && dr.parent !== tgt.id); }
function dgEl(id, cls, html) { var el = document.getElementById(id); if (!el) { el = document.createElement('div'); el.id = id; el.className = cls; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); } if (html != null) el.innerHTML = html; return el; }
function dgStop() {
  clearDropMarks(); document.documentElement.classList.remove('dragging');
  [].forEach.call(document.querySelectorAll('tr.cbefore,tr.cafter'), function (x) { x.classList.remove('cbefore', 'cafter'); });
  [].forEach.call(document.querySelectorAll('.dsrc,.dsib'), function (x) { x.classList.remove('dsrc', 'dsib'); x.style.transform = ''; });
  ['dghost', 'dlabel'].forEach(function (id) { var el = document.getElementById(id); if (el) el.remove(); });
  dg = null; dropAt = null;
}
document.addEventListener('mousedown', function (e) {
  if (e.button !== 0 || ui.linkFrom || ui.editItem || ui.editCase || TOUCH) return;
  if (!e.target.closest || e.target.closest('input,button,textarea,select,a')) return;
  var ln = e.target.closest('.ln[data-dg]');
  if (ln) { dg = { id: ln.getAttribute('data-id'), el: ln, x: e.clientX, y: e.clientY, on: false }; return; }
  var cs = e.target.closest('.bd tr[data-id]:not(.cohr) td:first-child .cs');   // 건 칸을 잡으면 건 순서 바꾸기
  if (cs) { var tr = cs.closest('tr'); dg = { id: tr.getAttribute('data-id'), el: tr, x: e.clientX, y: e.clientY, on: false, cs: 1 }; }
});
/* 건끼리 순서: 같은 업체 · 같은 단계(윗 건끼리, 같은 윗 건의 아래 줄끼리)만 */
function caseSibs(c) { var p = parentOf(c); return casesOf(c.companyId, !!c.closed).filter(function (x) { var q = parentOf(x); return (q ? q.id : '') === (p ? p.id : ''); }); }
function caseDrop(at) {
  var dr = IX.cs[dg ? dg.id : ''] || IX.cs[at && at.dr], t = at && IX.cs[at.id]; if (!dr || !t) return;
  var list = caseSibs(dr).filter(function (x) { return x.id !== dr.id; }), i = list.indexOf(t); if (i < 0) return;
  list.splice(at.pos === 'after' ? i + 1 : i, 0, dr);
  change(function () { list.forEach(function (x, k) { if (x.order !== k + 1) { x.order = k + 1; touch('cases', x); } }); }, '건 순서를 바꿨어');
}
/* 끌기 = 정렬 목록처럼: 잡은 줄이 반투명하게 손을 따라오고, 같은 칸(건이면 같은 업체)의 다른 줄들이 위아래로 밀려나며 들어갈 자리가 열림.
 * 다른 칸 · 다른 건으로 옮길 땐 놓을 자리에 파란 선. 내 차례 줄을 오른쪽으로 더 끌면(48px) 그 줄의 하위로 넣기 */
function caseBlockRows(tr, id) {
  var rows = [tr], n = tr.nextElementSibling;
  while (n && n.matches('tr[data-id]:not(.cohr)')) { var x = IX.cs[n.getAttribute('data-id')], q = x, inside = false; while (q && (q = parentOf(q))) if (q.id === id) { inside = true; break; } if (!inside) break; rows.push(n); n = n.nextElementSibling; }
  return rows;
}
function dgSetup(e) {
  var z = window.ZM || 1, r0 = dg.el.getBoundingClientRect(), g = dgEl('dghost', 'dghost2', '');
  dg.gx = dg.x - r0.left; dg.gy = dg.y - r0.top; dg.r0 = r0;
  if (dg.cs) {
    dg.rows = caseBlockRows(dg.el, dg.id);
    var tb = document.createElement('table'); tb.className = 'bd dgt'; var body = document.createElement('tbody'); tb.appendChild(body);
    dg.rows.forEach(function (tr) { var cl = tr.cloneNode(true); cl.removeAttribute('data-id'); [].forEach.call(cl.children, function (td, i) { td.style.width = tr.children[i].getBoundingClientRect().width / z + 'px'; }); body.appendChild(cl); });
    g.appendChild(tb); g.style.width = r0.width / z + 'px';
    var last = dg.rows[dg.rows.length - 1].getBoundingClientRect(); dg.h = last.bottom - r0.top;
    var dr = IX.cs[dg.id], sib = caseSibs(dr).filter(function (x) { return x.id !== dr.id; });
    dg.sibs = sib.map(function (x) { var tr = document.querySelector('.bd tr[data-id="' + x.id + '"]'); if (!tr) return null; var rows = caseBlockRows(tr, x.id), a = tr.getBoundingClientRect(), b = rows[rows.length - 1].getBoundingClientRect(); return { id: x.id, els: rows, top: a.top, h: b.bottom - a.top, mid: (a.top + b.bottom) / 2 }; }).filter(Boolean);
    dg.rows.forEach(function (x) { x.classList.add('dsrc', 'dsib'); });
  } else {
    var cl = dg.el.cloneNode(true); cl.classList.remove('sel'); g.appendChild(cl); g.style.width = r0.width / z + 'px';
    dg.td = dg.el.closest('td.cell'); dg.h = r0.height;
    var all = [].filter.call(dg.td.querySelectorAll('.ln[data-dg]'), function (x) { return x.closest('td.cell') === dg.td && !x.classList.contains('done'); }), i0 = all.indexOf(dg.el);
    var nb = all[i0 + 1] || all[i0 - 1]; if (nb) { var rb = nb.getBoundingClientRect(); dg.h += nb === all[i0 + 1] ? rb.top - r0.bottom : r0.top - rb.bottom; }
    dg.sibs = all.filter(function (x) { return x !== dg.el; }).map(function (x) { var r = x.getBoundingClientRect(); return { id: x.getAttribute('data-id'), els: [x], top: r.top, h: r.height, mid: r.top + r.height / 2, el: x }; });
    dg.el.classList.add('dsrc', 'dsib');
  }
  dg.sibs.forEach(function (sb) { sb.above = sb.mid < dg.r0.top + dg.r0.height / 2; sb.els.forEach(function (x) { x.classList.add('dsib'); }); });
  dgGhost(e);
}
function dgGhost(e) { var g = document.getElementById('dghost'), z = window.ZM || 1; if (g) { g.style.left = (e.clientX - dg.gx) / z + 'px'; g.style.top = (e.clientY - dg.gy) / z + 'px'; } }
function dgShift(cy) {   // cy = 잡은 블록의 가운데(화면 좌표). null이면 전부 제자리
  var z = window.ZM || 1, srcDy = 0, down = null, up = null;
  dg.sibs.forEach(function (sb) {
    var d = 0;
    if (cy != null) { if (sb.above && cy < sb.mid) d = dg.h; else if (!sb.above && cy > sb.mid) d = -dg.h; }
    if (d > 0) { srcDy -= sb.h + (dg.h - dg.r0.height); if (!down || sb.top < down.top) down = sb; }
    if (d < 0) { srcDy += sb.h + (dg.h - dg.r0.height); if (!up || sb.top > up.top) up = sb; }
    sb.els.forEach(function (x) { x.style.transform = d ? 'translateY(' + d / z + 'px)' : ''; });
  });
  (dg.cs ? dg.rows : [dg.el]).forEach(function (x) { x.style.transform = srcDy ? 'translateY(' + srcDy / z + 'px)' : ''; });
  return down ? { id: down.id, pos: 'before', sort: 1 } : up ? { id: up.id, pos: 'after', sort: 1 } : null;
}
document.addEventListener('mousemove', function (e) {
  if (!dg) return;
  if (!(e.buttons & 1)) { dgStop(); return; }
  if (!dg.on) {
    if (Math.abs(e.clientX - dg.x) + Math.abs(e.clientY - dg.y) < 5) return;
    var it0 = dg.cs ? IX.cs[dg.id] : IX.item[dg.id]; if (!it0) { dgStop(); return; }
    dg.on = true; document.documentElement.classList.add('dragging');
    try { window.getSelection().removeAllRanges(); } catch (x) {}
    dgSetup(e);
  }
  e.preventDefault(); dgGhost(e);
  var z = window.ZM || 1, lab = dgEl('dlabel', 'dlabel'), cy = e.clientY - dg.gy + dg.r0.height / 2;
  clearDropMarks(); dropAt = null; lab.style.display = 'none';
  var under = document.elementFromPoint(e.clientX, e.clientY);
  if (dg.cs) {   // 건: 같은 업체 · 같은 층 안에서만
    var tr = under && under.closest && under.closest('.bd tr[data-id]:not(.cohr)'), t = tr && IX.cs[tr.getAttribute('data-id')];
    var inGroup = t && (t.id === dg.id || dg.sibs.some(function (sb) { return sb.els.indexOf(tr) >= 0; }));
    dropAt = dgShift(inGroup ? cy : null); return;
  }
  var td = under && under.closest && under.closest('td.cell[data-side]');
  if (td === dg.td) {
    var ln = under.closest('.ln[data-id]'), tgt = ln && IX.item[ln.getAttribute('data-id')], dr = IX.item[dg.id];
    if (tgt && e.clientX - dg.x > 48 && canNest(dr, tgt)) { dgShift(null); ln.classList.add('dinto'); dropAt = { id: tgt.id, pos: 'into' }; var rr = ln.getBoundingClientRect(); lab.textContent = '하위로 넣기'; lab.style.display = ''; lab.style.top = (rr.top + rr.height / 2 - 11) / z + 'px'; lab.style.left = (rr.right - 4) / z + 'px'; return; }
    dropAt = dgShift(cy); return;
  }
  dgShift(null);
  if (!td) return;
  td.classList.add('drop');
  var dr2 = IX.item[dg.id], ln2 = under.closest('.ln[data-id]'), tg2 = ln2 && IX.item[ln2.getAttribute('data-id')], side = td.getAttribute('data-side'), r, txt;
  if (tg2 && dr2 && tg2.id !== dr2.id && showSide(tg2) !== 'done') {
    r = ln2.getBoundingClientRect(); var pos = (e.clientY - r.top) / Math.max(1, r.height) < .5 ? 'before' : 'after';
    ln2.classList.add('d' + pos); dropAt = { id: tg2.id, pos: pos };
    txt = (side === 'wait' ? '회신 대기로' : '내 차례로') + ' 이동';
    lab.style.top = ((pos === 'before' ? r.top : r.bottom) - 11) / z + 'px'; lab.style.left = (r.right - 4) / z + 'px';
  } else {
    r = td.getBoundingClientRect(); txt = (side === 'wait' ? '회신 대기' : '내 차례') + ' 맨 아래로 이동';
    lab.style.top = (e.clientY - 11) / z + 'px'; lab.style.left = (r.right - 8) / z + 'px';
  }
  lab.textContent = txt; lab.style.display = '';
});
document.addEventListener('mouseup', function (e) {
  if (!dg) return;
  var on = dg.on, at = dropAt, cs = dg.cs, id = dg.id, srcTd = dg.td;
  if (!on) { dgStop(); return; }
  dragJustEnded = Date.now();
  var under = document.elementFromPoint(e.clientX, e.clientY), td = at && at.sort ? srcTd : under && under.closest && under.closest('td.cell[data-side]');
  [].forEach.call(document.querySelectorAll('.dghost2'), function (x) { x.remove(); });
  if (at) window.__flipPre = flipMeasure(document.getElementById('app'));   // 밀려난 자리 그대로에서 새 자리로 스르륵
  dgStop();
  if (cs) { if (at) { at.dr = id; caseDrop(at); } else render(); return; }
  var it = IX.item[id];
  if (td && it) dropItem(td, it, at); else render();
});
/* 끌기를 놓은 자리에 따라오는 클릭은 무시 (줄이 열리거나 글 고치기가 켜지지 않게) */
document.addEventListener('click', function (e) { if (Date.now() - dragJustEnded < 300) { e.preventDefault(); e.stopPropagation(); } }, true);
window.addEventListener('blur', function () { if (dg) dgStop(); });
document.addEventListener('keydown', function (e) { if (dg && e.key === 'Escape') { dgStop(); dragJustEnded = Date.now(); } }, true);
function dropItem(td, it, at) {
  var tgt = at && IX.item[at.id];
  if (tgt && at.pos === 'into' && canNest(it, tgt)) {
    change(function () { it.parent = tgt.id; touch('items', it); if (ui.subFold) delete ui.subFold[tgt.id]; }, '하위로 넣었어: ' + it.text); return;
  }
  var side = td.getAttribute('data-side'), who = side === 'wait' ? (td.getAttribute('data-who') === 'in' ? 'in' : 'cu') : '', col = who || 'me', cid = td.getAttribute('data-id'), same = colKey(it) === col && it.caseId === cid;
  if (same && !tgt) { render(); return; }
  change(function () {
    if (it.caseId !== cid) { it.caseId = cid; var cur = curStep(IX.cs[cid]); it.stepId = cur ? cur.id : ''; it.ref = ''; it.also = []; it.parent = ''; doc.logs.forEach(function (l) { if (l.itemId === it.id && !l.del) { l.caseId = cid; l.stepId = it.stepId; l.u = now(); } }); }
    if (showSide(it) !== side) { it.due = 0; it.day = 0; it.wk = ''; if (who) it.who = who; setSide(it, side, side === 'wait' ? (who === 'in' ? '내부 회신 대기으로' : '고객 회신 대기으로') : '내 차례로'); }
    else { if (who) it.who = who; touch('items', it); }
    if (tgt) {   // 놓은 자리에 끼워 넣고 그 칸의 순번을 다시 매김
      var tp = parentOf2(tgt);
      it.parent = tp && side === 'me' && !subsOf(it).length ? tp.id : '';
      reindex();
      var list = caseItems(cid)[col === 'in' ? 'inn' : col].filter(function (x) { return x.id !== it.id; }), i = list.indexOf(tgt);
      list.splice(i < 0 ? list.length : at.pos === 'after' ? i + 1 : i, 0, it);
      list.forEach(function (x, k) { if (x.ord !== k || x.os !== col) { x.ord = k; x.os = col; touch('items', x); } });
    } else { delete it.ord; delete it.os; }
    ui.sel = cid;
  }, same ? '순서를 바꿨어' : '옮겼어: ' + it.text);
}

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
  ui.modal = { type: 'log', id: l.id, t: toLocalInput(l.t), from: l.from, text: l.text, sum: l.sum || '', stepId: l.stepId || '', shared: l.shared || '', body: l.body || '' };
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
  if (ui.pop.type === 'coMemo') return coMemoPopHtml(ui.pop);
  if (ui.pop.type === 'fact') return factPopHtml(ui.pop);
  if (ui.pop.type === 'newcase') return newCasePopHtml(ui.pop);
  if (ui.pop.type === 'item') {
    var it = IX.item[ui.pop.id]; if (!it) return '';
    var g = groupIds(it).length;
    return '<div class="pop" style="left:' + zx(ui.pop.x) + 'px;top:' + zx(ui.pop.y) + 'px"><div class="ph tx" style="max-width:260px">' + esc(itemText(it)) + '</div>' +
      (it.side === 'me' ? '<button data-a="itWait" data-who="cu" data-id="' + it.id + '">← 고객 회신 대기으로 넘기기</button><button data-a="itWait" data-who="in" data-id="' + it.id + '">내부 회신 대기으로 넘기기 →</button>' : '') +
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
var LINK_COLORS = ['#C77700', '#C2185B', '#4E7D0E', '#A0522D', '#5D6B7A', '#7C7A00'];
/* 흐름(체인): it.ref = 바로 앞 줄. 앞 → 뒤로 화살표. 한 줄 뒤에 여러 줄이 올 수 있음 */
function predOf(it) { var p = it && it.ref && IX.item[it.ref]; return p && !p.del && p.caseId === it.caseId ? p : null; }
function topOf(it) { var x = it, n = 0, p; while ((p = predOf(x)) && n++ < 60) x = p; return x; }
function predsOf(it) { return predIds(it).map(function (id) { return IX.item[id]; }).filter(function (p) { return p && !p.del && p.caseId === it.caseId; }); }
function linkRoot(it) { if (!predsOf(it).length && !IX.kids[it.id]) return null; return topOf(it); }
/* 이 줄 뒤로 몇 줄이 더 이어지는지(0 = 흐름의 맨 끝, 지금 차례) */
function chainHeight(it, n) { n = n || 0; if (n > 60) return 0; var m = -1; (IX.kids[it.id] || []).forEach(function (k) { var x = IX.item[k]; if (x && !x.del) m = Math.max(m, chainHeight(x, n + 1)); }); return m + 1; }
function isAncestor(a, b) { var q = predsOf(b), seen = {}, n = 0; while (q.length && n++ < 300) { var x = q.shift(); if (x.id === a.id) return true; if (seen[x.id]) continue; seen[x.id] = 1; q = q.concat(predsOf(x)); } return false; }
function colOf(x) { var v = showSide(x); return v === 'done' ? (x.prev === 'wait' ? 'wait' : 'me') : v; }
function liveKids(it) { return (IX.kids[it.id] || []).filter(function (k) { var x = IX.item[k]; return x && !x.del; }); }
/* 갈래의 머리: 한 줄 뒤에 줄이 둘 이상 이어지면(내부 담당자 / 고객처럼 갈라짐) 거기서부터 갈래마다 색이 따로 */
function isHead(x) { var p = predOf(x); return p ? liveKids(p).length > 1 : liveKids(x).length > 0; }
function branchHead(it) { var x = it, n = 0, p; while ((p = predOf(x)) && n++ < 60) { if (liveKids(p).length > 1) return x; x = p; } return x; }
var lcMemo = { at: null, m: {} };
function linkColor(it) {
  if (!linkRoot(it)) return '';
  if (lcMemo.at !== IX) lcMemo = { at: IX, m: {} };
  var hs = lcMemo.m[it.caseId] || (lcMemo.m[it.caseId] = itemsOf(it.caseId).filter(function (x) { return !x.del && isHead(x); }).sort(function (a, b) { return (a.c || 0) - (b.c || 0); }).map(function (x) { return x.id; }));
  return LINK_COLORS[Math.max(0, hs.indexOf(branchHead(it).id)) % LINK_COLORS.length];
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
    var on = topOf(root).id === gid, pcol = linkColor(root), P = zr(pEl), html = '';
    if (on) pEl.classList.add('hl');
    IX.kids[rid].forEach(function (k) {
      var cEl = box.querySelector('.ln[data-id="' + k + '"]'); if (!cEl) return; if (on) cEl.classList.add('hl');
      var C = zr(cEl), sameCol = Math.abs(C.left - P.left) < 4, col = linkColor(IX.item[k]) || pcol;   // 화살표는 뒤 줄(갈래) 색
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
  } else if (fk === 'qa-me' || fk === 'qa-cu' || fk === 'qa-in') {
    var col = fk.slice(3), t = (ui.qadd[col] || '').trim(); if (!t || !IX.cs[ui.sel]) return;
    ui.qadd[col] = ''; var sel = ui.sel, st = ui.tab === 'work' ? ui.selStep : '';
    quietChange(function () { newItem(sel, col === 'me' ? 'me' : 'wait', t, { stepId: st, who: col }); });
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
    nw = newItem(it.caseId, 'wait', it.text.replace(/^(회신|확인 요청): /, '') + ' 답', { stepId: it.stepId, noParse: true, who: el.getAttribute('data-who') || 'cu' });
    nw.ref = it.id; touch('items', nw);
    ui.sel = it.caseId; ui.openItem = nw.id; ui.focus = 'ttl-' + nw.id;
  }, '답 기다림에 넣고 이었어. 이름 · 누구 답 · 기한을 바로 고쳐');
};

/* 내 차례 줄의 "→ 답 대기": 이 일은 끝(줄 그음) + 답 기다림 칸에 같은 내용을 화살표로 이어 만들고, 바로 이름을 고칠 수 있게 */
ACT.waitPick = function (el, e) { if (e) { e.stopPropagation(); e.preventDefault(); } var id = el.getAttribute('data-id'); ui.waitPick = ui.waitPick === id ? '' : id; render(); };
ACT.whoSet = function (el, e) {
  if (e) { e.stopPropagation(); e.preventDefault(); }
  var it = IX.item[el.getAttribute('data-id')], w = el.getAttribute('data-who') === 'in' ? 'in' : 'cu'; if (!it) return;
  change(function () { it.who = w; touch('items', it); });
};
ACT.whoCycle = function (el, e) {
  if (e) { e.stopPropagation(); e.preventDefault(); }
  var it = IX.item[el.getAttribute('data-id')]; if (!it) return;
  change(function () { it.who = it.who === 'cu' ? 'in' : 'cu'; it.m = now(); touch('items', it); });
};
ACT.itWait = function (el, e) {
  if (e) { e.stopPropagation(); e.preventDefault(); }
  var it = IX.item[el.getAttribute('data-id')], nw; if (!it) return; ui.waitPick = ''; ui.pop = null;
  change(function () {
    if (showSide(it) !== 'done') setSide(it, 'done', '답 기다림으로 넘김');
    nw = newItem(it.caseId, 'wait', it.text, { stepId: it.stepId, noParse: true, ref: it.id, who: el.getAttribute('data-who') || '' });
    ui.editItem = nw.id; ui.focus = 'tedit';
  }, '답 기다림으로 이었어: ' + it.text);
  var inp = document.querySelector('[data-fk="tedit"]'); if (inp) { var L = inp.value.length; inp.setSelectionRange(L, L); }
};
/* 내 차례 줄의 "+ 답 기다림": 같은 건의 답 기다림 칸에 쓰기 상자를 열고, 쓰는 것마다 이 줄에 자동으로 이음 (여러 개 연달아 가능) */
ACT.addReply = function (el, e) {
  if (e) e.stopPropagation();
  var it = IX.item[el.getAttribute('data-id')]; if (!it) return;
  ui.add = { caseId: it.caseId, side: 'wait', ref: it.id, text: '', who: 'cu', until: '', after: '', afterText: '', noParse: false };   // 고객 칸에 열림. 상자의 '누구 답'에서 내부를 고르면 내부 칸으로 옮겨 감
  ui.focus = 'add';
  selectCase(it.caseId, true, true);
};
ACT.addNoRef = function () { if (ui.add) { ui.add.ref = ''; ui.focus = 'add'; render(); } };
CHG.itemRef = function (el) {
  var it = IX.item[el.getAttribute('data-id')]; if (!it) return; var v = el.value, p = v && IX.item[v];
  if (p && isAncestor(it, p)) { toast('그 줄은 이 줄 뒤에 있어서 앞으로 둘 수 없어'); render(); return; }
  change(function () { it.ref = p ? p.id : ''; touch('items', it); }, p ? '이었어' : '이음을 풀었어');
};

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
  ui.add = { caseId: src.caseId, side: side, ref: src.id, text: '', who: side === 'wait' ? (el.getAttribute('data-who') === 'in' ? 'in' : 'cu') : '', until: '', after: '', afterText: '', noParse: false };
  ui.focus = 'add';
  selectCase(src.caseId, true, true);
};
/* 이름은 한 번 누르면 그 줄을 고르면서 그 자리에서 바로 고침 (창 없이). 누른 글자 자리에 커서 */
document.addEventListener('click', function (e) {
  var nm = e.target.closest && e.target.closest('.bd tr[data-id] .nm'); if (!nm || ui.linkFrom || TOUCH || window.innerWidth <= 700) return;
  if (dragJustEnded && Date.now() - dragJustEnded < 300) return;
  var id = nm.closest('tr[data-id]').getAttribute('data-id'), c = IX.cs[id]; if (!c) return;
  e.preventDefault(); e.stopPropagation();
  var at = c.name.length;
  try { var rg = document.caretRangeFromPoint && document.caretRangeFromPoint(e.clientX, e.clientY); if (rg && nm.contains(rg.startContainer)) at = rg.startOffset; } catch (x) {}
  closeFloat(); ui.editItem = ''; ui.editCase = c.id; ui.focus = 'cedit';
  selectCase(c.id);
  var inp = document.querySelector('[data-fk="cedit"]'); if (inp) { inp.focus(); try { inp.setSelectionRange(at, at); } catch (x) {} }
}, true);

ACT.doneMore = function (el, e) { if (e) e.stopPropagation(); window.__flip = true; var k = el.getAttribute('data-k'); ui.doneOpen = ui.doneOpen || {}; if (ui.doneOpen[k]) delete ui.doneOpen[k]; else ui.doneOpen[k] = 1; render(); };

/* 화면 배율(zoom) 보정: 화면 좌표 → 배율 안 좌표 */
function zx(v) { return Math.round(v / (window.ZM || 1)); }
function zr(el) { var r = el.getBoundingClientRect(), z = window.ZM || 1; return { left: r.left / z, right: r.right / z, top: r.top / z, bottom: r.bottom / z, width: r.width / z, height: r.height / z }; }

ENT.qlineSave = function (el) {
  var text = (el.value || '').trim(), cid = el.getAttribute('data-case'), side = el.getAttribute('data-side'); if (!text || !IX.cs[cid]) return;
  el.value = ''; ui.focus = el.getAttribute('data-fk');
  change(function () { newItem(cid, side, text, { who: el.getAttribute('data-who') || '' }); });
};

/* ───────── 고정 메모 (건마다 '이름: 값') ───────── */
function factsBoardHtml(c) {
  var fs = factsOf(c).filter(function (f) { return !(isEuKey(f.k) && (f.v || '').trim()); }); if (!fs.length) return '';
  var show = fs.length > 3 ? fs.slice(0, 2) : fs;
  return '<button type="button" class="fxs" data-a="factOpen" data-case="' + c.id + '" title="고정 메모 · 눌러서 고치기">' + show.map(function (f) {
    return (f.k ? '<span class="fk">' + esc(f.k) + '</span>' : '') + '<span class="fv' + (f.k ? '' : ' solo') + '">' + esc(f.v || '') + '</span>';
  }).join('') + (fs.length > 3 ? '<span class="fmore">메모 ' + (fs.length - 2) + '개 더</span>' : '') + '</button>';
}
function factsEditHtml(c, w) {
  var fs = factsOf(c), fa = 'fa-' + w + '-' + c.id;
  var A = function (f, k) { return 'data-fk="f' + k + '-' + w + '-' + f.id + '" data-c="factSet" data-e="blur" data-k="' + k + '" data-case="' + c.id + '" data-id="' + f.id + '"'; };
  return '<div class="fed" data-a="noop">' + fs.map(function (f) {
    return '<div class="fr"><input type="text" class="fki" ' + A(f, 'k') + ' value="' + esc(f.k || '') + '" placeholder="이름" aria-label="메모 이름"><input type="text" class="fvi" ' + A(f, 'v') + ' value="' + esc(f.v || '') + '" placeholder="내용" aria-label="' + esc(f.k || '메모') + ' 내용">' +
      '<button type="button" class="qi fdel" data-a="factDel" data-case="' + c.id + '" data-id="' + f.id + '" title="이 메모 지우기 (Ctrl+Z로 되돌리기)" aria-label="지우기">' + ICO.x + '</button></div>';
  }).join('') +
    '<input type="text" class="qline" data-fk="' + fa + '" data-case="' + c.id + '" data-e="factAdd" placeholder="여기에 입력하고 Enter (예: ETA: 1/18)" title="이름: 내용 으로 쓰고 Enter" aria-label="고정 메모 더하기">' +
    '<div class="flabs">' + factLabels().map(function (l) { return '<button type="button" class="fl" data-keep="1" data-a="factLabel" data-t="' + fa + '" data-v="' + esc(l) + '">' + esc(l) + '</button>'; }).join('') + '</div></div>';
}
function factsSecHtml(c) {
  return '<div class="sec fsec"><div class="row"><div class="sh"><span>고정 메모</span><span class="n">' + factsOf(c).length + '</span></div><span class="hint tx">이 건에서 계속 볼 것. 전체 판의 건 이름 아래에도 보여.</span></div>' + factsEditHtml(c, 's') + '</div>';
}
function factPopHtml(p) {
  var c = IX.cs[p.caseId]; if (!c) return '';
  return '<div class="pop factp" style="left:' + zx(p.x) + 'px;top:' + zx(p.y) + 'px"><div class="ph">' + esc(caseTitle(c)) + ' · 고정 메모</div><div class="pb c">' + factsEditHtml(c, 'p') + '</div></div>';
}
ACT.factOpen = function (el, e) {
  if (e) e.stopPropagation();
  var cid = el.getAttribute('data-case'), r = el.getBoundingClientRect();
  if (ui.pop && ui.pop.type === 'fact' && ui.pop.caseId === cid) { ui.pop = null; render(); return; }
  ui.menu = false;
  ui.pop = { type: 'fact', caseId: cid, x: Math.max(8, Math.min(r.left, window.innerWidth - 400 * (window.ZM || 1))), y: Math.max(8, Math.min(r.bottom + 6, window.innerHeight - 330 * (window.ZM || 1))) };
  ui.focus = 'fa-p-' + cid; render();
};
ENT.factAdd = function (el) {
  var c = IX.cs[el.getAttribute('data-case')], f = parseFact(el.value); if (!c || !f) return;
  el.value = ''; ui.focus = el.getAttribute('data-fk');
  change(function () { c.facts = factsOf(c).concat([{ id: uid(), k: f.k, v: f.v }]); touch('cases', c); });
};
CHG.factSet = function (el) {
  var c = IX.cs[el.getAttribute('data-case')], id = el.getAttribute('data-id'), k = el.getAttribute('data-k') === 'k' ? 'k' : 'v'; if (!c) return;
  var f = factsOf(c).filter(function (x) { return x.id === id; })[0], v = el.value.replace(/\s+/g, ' ').trim(); if (!f || (f[k] || '') === v) return;
  quietChange(function () { f[k] = v; c.facts = factsOf(c); touch('cases', c); });   // 둘 다 비우면 그 줄은 사라짐
};
ACT.factDel = function (el, e) {
  if (e) e.stopPropagation();
  var c = IX.cs[el.getAttribute('data-case')], id = el.getAttribute('data-id'); if (!c) return;
  change(function () { c.facts = factsOf(c).filter(function (x) { return x.id !== id; }); touch('cases', c); }, '메모를 지웠어');
};
ACT.factLabel = function (el) {
  var inp = document.querySelector('[data-fk="' + el.getAttribute('data-t') + '"]'); if (!inp) return;
  var rest = (parseFact(inp.value) || { v: '' }).v; inp.value = el.getAttribute('data-v') + ': ' + rest; inp.focus();
  try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (x) {}
};

/* ───────── 건 빨리 만들기: 이름만 쓰고 Enter (업체 줄의 + 건 추가, 건 줄의 + 하위 건) ───────── */
function addSubCase(p, name) {
  var tplId = p.kind === 'voy' ? 'tpl-lot' : (p.tplId && IX.tpl[p.tplId] ? p.tplId : '');
  return put('cases', { id: uid(), companyId: p.companyId, kind: 'lot', parent: p.id, tplId: tplId, name: name, qty: '', date: '', ship: '', mode: '', shipAuto: 0, desc: '', ref: '', order: lotsOfOrder(p).length + 1, closed: false, steps: stepsFromTpl(IX.tpl[tplId]), c: now() });
}
function addTopCase(coId, kind, name) {
  var K = KINDS.filter(function (x) { return x.k === kind && !x.hide; })[0] || KINDS[0], tplId = K.k === 'voy' ? 'tpl-voyage' : K.tpl || '';
  if (!IX.tpl[tplId]) tplId = K.k === 'voy' && IX.tpl['tpl-order'] ? 'tpl-order' : '';
  var max = 0; doc.cases.forEach(function (x) { if (x.companyId === coId && !x.del && (x.order || 0) > max) max = x.order; });
  return put('cases', { id: uid(), companyId: coId, kind: K.k, tplId: tplId, name: name, qty: '', date: '', ship: '', mode: '', shipAuto: 0, desc: '', ref: '', order: max + 1, closed: false, steps: stepsFromTpl(IX.tpl[tplId]), c: now() });
}
/* + 건 추가 / + 하위: 누르면 바로 빈 줄이 생기고 그 자리에서 이름을 씀 (안 써도 줄은 남음, Ctrl+Z로 취소) */
ACT.newCaseOpen = function (el, e) {
  if (e) e.stopPropagation();
  var co = el.getAttribute('data-co') || '', par = IX.cs[el.getAttribute('data-parent') || ''], x;
  if (!par && !IX.company[co]) return;
  var kind = 'voy';
  if (co) { var tops = casesOf(co, false).filter(function (c) { return !isLot(c); }).sort(function (a, b) { return (b.c || 0) - (a.c || 0); }); if (tops[0]) kind = tops[0].kind; }
  closeFloat(); ui.editItem = '';
  change(function () {
    if (par) { x = addSubCase(par, '새 하위 건'); if (par.closed) { par.closed = false; touch('cases', par); } if (ui.fold) delete ui.fold[par.id]; if (ui.coFold) delete ui.coFold[par.companyId]; }
    else { x = addTopCase(co, kind, kind === 'voy' ? '새 주문' : '새 건'); if (ui.coFold) delete ui.coFold[co]; }
    ui.editCase = x.id; ui.focus = 'cedit'; saveUi();
  }, par ? '하위 건을 한 줄 만들었어' : '건을 한 줄 만들었어');
  var inp = document.querySelector('[data-fk="cedit"]'); if (inp) { inp.select(); if (inp.scrollIntoView) inp.scrollIntoView({ block: 'nearest' }); }
};
CHG.caseRename = function (el) {
  var c = IX.cs[el.getAttribute('data-case')], v = (el.value || '').replace(/\s+/g, ' ').trim(); ui.editCase = '';
  if (!c || !v || v === c.name) { render(); return; }
  change(function () { c.name = v; touch('cases', c); });
};
ENT.caseRenameDone = function (el) { CHG.caseRename(el); };
function newCasePopHtml(p) {
  var par = IX.cs[p.parent], co = IX.company[p.co]; if (!par && !co) return '';
  var h = '<div class="pop ncp" style="left:' + zx(p.x) + 'px;top:' + zx(p.y) + 'px"><div class="ph">' + esc(par ? caseTitle(par) + ' · 하위 건 더하기' : co.name + ' · 건 추가') + '</div><div class="pb c">';
  if (!par) h += '<div class="row wrap" style="gap:6px">' + KINDS.filter(function (k) { return !k.hide; }).map(function (k) { return '<button type="button" class="fl' + (p.kind === k.k ? ' on' : '') + '" data-keep="1" data-a="ncKind" data-v="' + k.k + '" title="' + esc(k.hint) + '">' + k.name + '</button>'; }).join('') + '</div>';
  h += '<input type="text" class="inp" data-fk="ncIn" data-e="ncSave" placeholder="이름 쓰고 Enter' + (par || p.kind === 'voy' || p.kind === 'past' ? ' (예: PO 2412)' : '') + '" aria-label="' + (par ? '하위 건 이름' : '건 이름') + '">' +
    '<div class="row"><span class="hint tx">' + (par ? '따로 챙길 것마다 한 줄. Enter로 연달아 만들 수 있어.' : 'Enter로 연달아 만들 수 있어.') + '</span>' + (par ? '' : '<button type="button" class="lnk" data-a="caseNew" data-co="' + p.co + '" title="회차 나누기 · 날짜 · 설명까지 한 번에 쓰기">자세히 쓰기</button>') + '</div>';
  return h + '</div></div>';
}
ACT.ncKind = function (el) { if (ui.pop && ui.pop.type === 'newcase') { var inp = document.querySelector('[data-fk="ncIn"]'); ui.pop.kind = el.getAttribute('data-v'); ui.pop.keep = inp ? inp.value : ''; ui.focus = 'ncIn'; render(); var n = document.querySelector('[data-fk="ncIn"]'); if (n && ui.pop.keep) n.value = ui.pop.keep; } };
ENT.ncSave = function (el) {
  var p = ui.pop, name = (el.value || '').replace(/\s+/g, ' ').trim(); if (!p || p.type !== 'newcase' || !name) return;
  var par = IX.cs[p.parent]; if (!par && !IX.company[p.co]) return;
  el.value = ''; ui.focus = 'ncIn';
  change(function () {
    if (par) { addSubCase(par, name); if (par.closed) { par.closed = false; touch('cases', par); } if (ui.fold) delete ui.fold[par.id]; if (ui.coFold) delete ui.coFold[par.companyId]; }
    else { addTopCase(p.co, p.kind, name); if (ui.coFold) delete ui.coFold[p.co]; }
    saveUi();
  }, (par ? '하위 건을 만들었어: ' : '건을 만들었어: ') + name);
};
ENT.subAdd = function (el) {
  var par = IX.cs[el.getAttribute('data-id')], name = (el.value || '').replace(/\s+/g, ' ').trim(); if (!par || isLot(par) || !name) return;
  el.value = ''; ui.focus = el.getAttribute('data-fk');
  change(function () { addSubCase(par, name); if (ui.fold) delete ui.fold[par.id]; saveUi(); }, '하위 건을 만들었어: ' + name);
};

/* 업체 추가: 판 왼쪽 위(칸 머리의 건 칸)에서 바로. 누르면 그 자리가 입력칸이 되고 Enter로 맨 위에 업체가 생김 (창 없음) */
function coAddHtml() {
  if (ui.coAdd) return '<span class="coadd2"><input class="inp coinp" data-fk="coAddName" data-e="coAddSave" placeholder="업체 이름 입력하고 Enter" aria-label="새 업체 이름"></span>';
  return '<button type="button" class="coplus" data-a="coAddOpen" title="업체 추가">' + ICO.plus + '업체</button>';
}
ACT.coAddOpen = function (el, e) { if (e) e.stopPropagation(); closeFloat(); ui.coAdd = true; ui.focus = 'coAddName'; render(); };
ENT.coAddSave = function (el) {
  var name = (el.value || '').replace(/\s+/g, ' ').trim();
  if (!name) { ui.coAdd = false; render(); return; }
  var ex = companies().filter(function (x) { return x.name.toLowerCase() === name.toLowerCase(); })[0];
  if (ex) { toast('이미 있는 업체야: ' + ex.name); return; }
  ui.coAdd = false;
  var top = companies().reduce(function (a, x) { return Math.min(a, x.order || 0); }, 1);
  change(function () { put('companies', { id: uid(), name: name, full: '', contact: '', order: top - 1, domains: '' }); }, '업체를 만들었어: ' + name);
  setTimeout(function () { var b = document.querySelector('[data-sc="board"]'); if (b) b.scrollTop = 0; }, 50);
};

/* 업체 머리줄 ✕: 묻지 않고 업체째 지움(건 · 안건도 같이 안 보임). Ctrl+Z로 그대로 살아남 */
ACT.coDelQuick = function (el, e) {
  if (e) e.stopPropagation();
  var co = IX.company[el.getAttribute('data-id')]; if (!co) return;
  change(function () { co.del = 1; touch('companies', co); doc.cases.forEach(function (c) { if (c.companyId === co.id && !c.del) { c.del = 1; touch('cases', c); } }); if (ui.sel && !IX.cs[ui.sel]) ui.sel = ''; }, '지웠어: ' + co.name + ' (Ctrl+Z로 되돌리기)');
};

/* 업체 메모: 업체 이름 줄의 '메모' → 작은 창. 치는 즉시 저장, ✕ · Esc로 닫힘 */
ACT.coMemo = function (el, e) {
  if (e) e.stopPropagation();
  var id = el.getAttribute('data-id'); if (ui.pop && ui.pop.type === 'coMemo' && ui.pop.id === id) { closeFloat(); render(); return; }
  var r = el.getBoundingClientRect(), z = window.ZM || 1;
  closeFloat(); ui.pop = { type: 'coMemo', id: id, x: Math.max(8, Math.min(r.left, window.innerWidth - 420 * z)), y: Math.max(8, Math.min(r.bottom + 6, window.innerHeight - 300 * z)) };
  ui.focus = 'coMemoTx'; render();
};
function coMemoPopHtml(p) {
  var co = IX.company[p.id]; if (!co) return '';
  return '<div class="pop cmpop" style="left:' + zx(p.x) + 'px;top:' + zx(p.y) + 'px"><div class="cmh"><b>' + esc(co.name) + ' 메모</b><span class="mut" id="cmSaved"></span><span class="sp"></span><button type="button" class="qi" data-a="popClose" aria-label="닫기" title="닫기 (Esc)">' + ICO.x + '</button></div>' +
    '<textarea class="inp cmtx" data-fk="coMemoTx" data-i="coMemoIn" data-id="' + co.id + '" rows="9" placeholder="여기에 입력. 치는 순간 저장돼" aria-label="업체 메모">' + esc(co.memo || '') + '</textarea></div>';
}
ACT.coMemoIn = function (el) {
  var co = IX.company[el.getAttribute('data-id')]; if (!co) return;
  co.memo = el.value; touch('companies', co); persist();
  var s = document.getElementById('cmSaved'); if (s) s.textContent = '저장됨';
  var b = document.querySelector('.comemo[data-id="' + co.id + '"]'); if (b) { var has = !!el.value.trim(); b.classList.toggle('has', has); if (has && !b.querySelector('.nd')) b.insertAdjacentHTML('beforeend', '<i class="nd"></i>'); if (!has) { var d = b.querySelector('.nd'); if (d) d.remove(); } }
};
ACT.popClose = ACT.popClose || function (el, e) { if (e) e.stopPropagation(); closeFloat(); render(); };

/* 회신 대기 줄 → 내 차례: 그 대기는 끝(회신 받음), 내 차례에 화살표로 이어진 줄이 생기고 바로 이름을 고침. 끝난 줄에서도 몇 번이든 */
ACT.itToMe = function (el, e) {
  if (e) { e.stopPropagation(); e.preventDefault(); }
  var it = IX.item[el.getAttribute('data-id')], nw; if (!it) return; ui.pop = null;
  change(function () {
    if (showSide(it) !== 'done') setSide(it, 'done', '회신 받음');
    nw = newItem(it.caseId, 'me', it.text, { stepId: it.stepId, noParse: true, ref: it.id });
    nw.c = now() + 1; touch('items', nw);
    ui.editItem = nw.id; ui.focus = 'tedit';
  }, '내 차례로 이었어: ' + it.text);
  var inp = document.querySelector('[data-fk="tedit"]'); if (inp) { var L = inp.value.length; inp.setSelectionRange(L, L); }
};
