/* ───────── 사람 목록 · 회신 대기 줄의 '누구' · '방식' ─────────
 * 사람은 한 번만 적어 둠: people = { id, name, dept, side('in' 우리 회사 | 'cu' 고객), companyId(고객일 때), last(마지막으로 고른 시각) }
 * 회신 대기 줄은 it.pid(사람) · it.how(방식)만 가짐. 부서를 고치면 모든 줄에 같이 바뀜.
 * 고르기는 줄 바로 밑 작은 칸(창 없음): 치는 순간 목록이 좁혀지고, 최근에 고른 사람이 맨 위. 없는 이름은 Enter로 바로 추가. */
var HOWS = [{ k: 'mail', t: '메일' }, { k: 'pum', t: '품의' }, { k: 'call', t: '전화' }, { k: 'meet', t: '회의' }, { k: 'etc', t: '기타' }];
function howName(k) { for (var i = 0; i < HOWS.length; i++) if (HOWS[i].k === k) return HOWS[i].t; return ''; }
function personOf(it) { return it && it.pid ? IX.person[it.pid] || null : null; }
function personLabel(p) { return p ? p.name + (p.dept ? ' · ' + p.dept : '') : ''; }
function isWaitLine(it) { var s = showSide(it); return s === 'wait' || (s === 'done' && it.prev === 'wait'); }
/* 이 줄에 맞는 사람들: 내부 칸이면 우리 회사, 고객 칸이면 그 업체. 최근에 고른 순 */
function peopleFor(it) {
  var c = IX.cs[it.caseId], side = whoOf(it);
  return Object.keys(IX.person).map(function (k) { return IX.person[k]; }).filter(function (p) {
    return side === 'in' ? p.side === 'in' : p.side === 'cu' && (!c || p.companyId === c.companyId);
  }).sort(function (a, b) { return (b.last || 0) - (a.last || 0) || a.name.localeCompare(b.name); });
}
function pMatch(p, q) { q = q.replace(/\s+/g, '').toLowerCase(); return !q || (p.name + (p.dept || '')).replace(/\s+/g, '').toLowerCase().indexOf(q) >= 0; }
/* 줄 글 옆에 붙는 딱지 두 개. 정한 건 늘 보이고, 안 정한 건 줄에 올렸을 때만 (지저분하지 않게) */
function pwHtml(it) {
  if (!isWaitLine(it)) return '';
  var p = personOf(it), h = howName(it.how), done = showSide(it) === 'done';
  if (!p && !h) return '';
  return '<span class="pw">' +
    (h ? '<button type="button" class="how on" data-a="howPick" data-id="' + it.id + '" title="회신 방식 바꾸기">' + h + '</button>' : '') +
    (p ? '<button type="button" class="who on" data-a="pPick" data-id="' + it.id + '" title="담당자 바꾸기">' + esc(personLabel(p)) + '</button>' : '') +
    '</span>';
}
/* 줄 밑에 열리는 칸 */
function pwBoxHtml(it) {
  if (ui.howPick === it.id) {
    return '<div class="pbox hbox" data-a="noop">' + HOWS.map(function (o) { return '<button type="button" class="hopt' + (it.how === o.k ? ' on' : '') + '" data-a="howSet" data-id="' + it.id + '" data-v="' + o.k + '">' + o.t + '</button>'; }).join('') +
      (it.how ? '<button type="button" class="hopt clr" data-a="howSet" data-id="' + it.id + '" data-v="">빼기</button>' : '') + '</div>';
  }
  if (ui.pPick !== it.id) return '';
  var side = whoOf(it), c = IX.cs[it.caseId], co = c && IX.company[c.companyId];
  return '<div class="pbox" data-a="noop">' +
    '<input class="inp pq" data-fk="pq" data-i="pFilter" data-e="pEnter" data-id="' + it.id + '" autocomplete="off" placeholder="이름 입력하고 Enter (처음 보는 사람은 이름/부서)" aria-label="담당자 이름">' +
    '<div class="plist" id="plist">' + pListHtml(it, '') + '</div>' +
    '<div class="prow"><span class="hint">' + (side === 'in' ? '우리 회사 사람' : esc(co ? co.name : '고객') + ' 사람') + '만 보여 · 부서는 더보기 › 사람 목록에서 한 번에 고쳐</span><span class="sp"></span>' +
    (it.pid ? '<button type="button" class="btn sm" data-a="pClear" data-id="' + it.id + '">담당자 빼기</button>' : '') +
    '<button type="button" class="btn sm" data-a="pClose">닫기</button></div></div>';
}
function pListHtml(it, q) {
  var ps = peopleFor(it).filter(function (p) { return pMatch(p, q); }).slice(0, 8);
  if (!ps.length) return '<div class="pnone">' + (q ? 'Enter 치면 "' + esc(pParse(q).name) + '"' + (pParse(q).dept ? ' (' + esc(pParse(q).dept) + ')' : '') + ' 새로 추가' : '아직 적은 사람이 없어. 이름 쓰고 Enter') + '</div>';
  return ps.map(function (p, i) { return '<button type="button" class="popt' + (i === 0 && q ? ' top' : '') + (p.id === it.pid ? ' on' : '') + '" data-a="pSet" data-id="' + it.id + '" data-p="' + p.id + '"><b>' + esc(p.name) + '</b>' + (p.dept ? '<span>' + esc(p.dept) + '</span>' : '') + '</button>'; }).join('');
}
/* "김철수/구매팀", "김철수 · 구매팀", "김철수, 구매팀" → 이름 + 부서 */
function pParse(q) { var m = String(q).split(/\s*[\/,·]\s*/); return { name: (m[0] || '').trim(), dept: m.slice(1).join(' ').trim() }; }
ACT.pPick = function (el, e) { if (e) e.stopPropagation(); var id = el.getAttribute('data-id'); ui.howPick = ''; ui.mailIt = ''; ui.editItem = ''; ui.pPick = ui.pPick === id ? '' : id; if (ui.pPick) ui.focus = 'pq'; render(); };
ACT.howPick = function (el, e) { if (e) e.stopPropagation(); var id = el.getAttribute('data-id'); ui.pPick = ''; ui.mailIt = ''; ui.editItem = ''; ui.howPick = ui.howPick === id ? '' : id; render(); };
ACT.pClose = function (el, e) { if (e) e.stopPropagation(); ui.pPick = ''; render(); };
ACT.pFilter = function (el) { var it = IX.item[el.getAttribute('data-id')], b = document.getElementById('plist'); if (it && b) b.innerHTML = pListHtml(it, el.value || ''); };
function pAssign(it, p) {
  ui.pPick = '';
  change(function () { it.pid = p.id; touch('items', it); p.last = now(); touch('people', p); }, '담당자: ' + personLabel(p));
}
ACT.pSet = function (el, e) { if (e) e.stopPropagation(); var it = IX.item[el.getAttribute('data-id')], p = IX.person[el.getAttribute('data-p')]; if (it && p) pAssign(it, p); };
ACT.pClear = function (el, e) { if (e) e.stopPropagation(); var it = IX.item[el.getAttribute('data-id')]; if (!it) return; ui.pPick = ''; change(function () { delete it.pid; touch('items', it); }, '담당자를 뺐어'); };
ENT.pEnter = function (el) {
  var it = IX.item[el.getAttribute('data-id')], q = (el.value || '').trim(); if (!it) return;
  if (!q) { ui.pPick = ''; render(); return; }
  var pr = pParse(q), all = peopleFor(it);
  var same = all.filter(function (p) { return p.name.replace(/\s+/g, '') === pr.name.replace(/\s+/g, '') && (!pr.dept || (p.dept || '') === pr.dept); })[0];
  var hit = same || (pr.dept ? null : all.filter(function (p) { return pMatch(p, q); })[0]);
  if (hit) { pAssign(it, hit); return; }
  if (!pr.name) return;
  var c = IX.cs[it.caseId], side = whoOf(it);
  var p = { id: uid(), name: pr.name, dept: pr.dept, side: side, companyId: side === 'cu' && c ? c.companyId : '', last: 0 };
  ui.pPick = '';
  change(function () { put('people', p); it.pid = p.id; touch('items', it); p.last = now(); }, '사람을 추가했어: ' + personLabel(p));
};
ACT.howSet = function (el, e) {
  if (e) e.stopPropagation();
  var it = IX.item[el.getAttribute('data-id')], v = el.getAttribute('data-v'); if (!it) return;
  ui.howPick = '';
  change(function () { if (v) it.how = v; else delete it.how; touch('items', it); }, v ? '방식: ' + howName(v) : '방식을 뺐어');
};
/* 더보기 › 사람 목록: 이름 · 부서를 한 번에 고침 (고치면 모든 줄에 같이 바뀜) */
ACT.people = function () { closeFloat(); ui.modal = { type: 'people' }; render(); };
function peopleDlgHtml() {
  var ps = Object.keys(IX.person).map(function (k) { return IX.person[k]; });
  var grp = [{ k: 'in', t: '우리 회사' }].concat(companies().map(function (co) { return { k: co.id, t: co.name }; }));
  var body = grp.map(function (g) {
    var xs = ps.filter(function (p) { return g.k === 'in' ? p.side === 'in' : p.side === 'cu' && p.companyId === g.k; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
    if (!xs.length) return '';
    return '<div class="pgrp"><div class="sh">' + esc(g.t) + '</div>' + xs.map(function (p) {
      var n = doc.items.filter(function (it) { return !it.del && it.pid === p.id; }).length;
      return '<div class="pedit"><input class="inp" data-c="pName" data-p="' + p.id + '" value="' + esc(p.name) + '" aria-label="이름"><input class="inp" data-c="pDept" data-p="' + p.id + '" value="' + esc(p.dept || '') + '" placeholder="부서" aria-label="부서"><span class="mut">줄 ' + n + '</span><button type="button" class="btn sm" data-a="pDel" data-p="' + p.id + '" aria-label="지우기">지우기</button></div>';
    }).join('') + '</div>';
  }).join('');
  return dlg('사람 목록', body || '<p class="mut">아직 적은 사람이 없어. 회신 대기 줄의 "+ 담당자"에서 이름을 쓰면 여기에 모여.</p>', '<span class="sp"></span><button class="btn pri" data-a="closeModal">닫기</button>');
}
CHG.pName = function (el) { var p = IX.person[el.getAttribute('data-p')], v = (el.value || '').replace(/\s+/g, ' ').trim(); if (!p || !v || v === p.name) return; change(function () { p.name = v; touch('people', p); }, '이름을 바꿨어'); };
CHG.pDept = function (el) { var p = IX.person[el.getAttribute('data-p')], v = (el.value || '').replace(/\s+/g, ' ').trim(); if (!p || v === (p.dept || '')) return; change(function () { p.dept = v; touch('people', p); }, '부서를 바꿨어'); };
ACT.pDel = function (el) {
  var p = IX.person[el.getAttribute('data-p')]; if (!p) return;
  change(function () { p.del = 1; touch('people', p); doc.items.forEach(function (it) { if (it.pid === p.id) { delete it.pid; touch('items', it); } }); }, '지웠어: ' + p.name + ' (Ctrl+Z로 되돌리기)');
};
/* 안 정한 '방식' · '담당자'는 줄에 올렸을 때 뜨는 단추 자리에 (평소엔 자리도 안 차지함) */
function pwQa(it) {
  if (!isWaitLine(it) || showSide(it) === 'done') return '';
  return (it.how ? '' : '<button type="button" class="how" data-a="howPick" data-id="' + it.id + '" title="회신 방식: 메일 · 품의 · 전화 · 회의">+방식</button>') +
    (personOf(it) ? '' : '<button type="button" class="who" data-a="pPick" data-id="' + it.id + '" title="누구 회신을 기다리는지">+담당자</button>');
}
