/* ───────── 창 ───────── */
function dlg(title, body, foot, cls) {
  return '<div class="ov" data-a="ovClick"><div class="dlg ' + (cls || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="dlg-h"><h2>' + esc(title) + '</h2><button class="btn txt sm sp" data-a="closeModal" aria-label="닫기">닫기</button></div><div class="dlg-b" data-sc="dlg">' + body + '</div><div class="dlg-f">' + foot + '</div></div></div>';
}
function fld(label, inner, hint) { return '<label class="fld"><span>' + label + '</span>' + inner + (hint ? '<small>' + hint + '</small>' : '') + '</label>'; }
function modalHtml() {
  var m = ui.modal;
  if (m.type === 'confirm') return dlg(m.title, '<p>' + esc(m.body) + '</p>', '<button class="btn sp" data-a="closeModal">취소</button><button class="btn pri" data-a="' + m.act + '">' + esc(m.ok) + '</button>');
  if (m.type === 'adopt') return dlg('이 PC에 있던 자료를 합칠까?', '<p>로그인하기 전에 이 PC에만 저장해 둔 건이 ' + m.n + '개 있어. 지금 로그인한 계정 자료에 합치면 다른 기기에서도 보여.</p>', '<button class="btn sp" data-a="closeModal">그냥 두기</button><button class="btn pri" data-a="adopt">합치기</button>');
  if (m.type === 'case') return caseDlgHtml(m);
  if (m.type === 'cos') return cosDlgHtml(m);
  if (m.type === 'coNew') return coDlgHtml(m);
  if (m.type === 'coNew_old') return '<div class="ov" data-a="ovClick"><div class="dlg" role="dialog" aria-modal="true" aria-label="업체 추가"><div class="dlg-h"><h2>업체 추가</h2><button class="btn txt sp" data-a="closeModal">닫기</button></div><div class="dlg-b">' + fld('업체 이름', '<input type="text" class="inp lg" data-fk="coNewName" data-m="modal.name" data-e="coNewSave" value="' + esc(m.name || '') + '" placeholder="예: 업체 C">') + (m.err ? '<span class="chip red">' + esc(m.err) + '</span>' : '') + '<span class="mut s14">만들면 전체 판 맨 아래에 생겨. 그 옆 + 건 추가로 주문이나 건을 넣으면 돼.</span></div><div class="dlg-f"><button class="btn sp" data-a="closeModal">취소</button><button class="btn pri" data-a="coNewSave">만들기</button></div></div></div>';
  if (m.type === 'settings') return dlg('설정', '<div class="cdl2">' + fld('항공은 며칠 걸려?', '<input type="number" min="0" inputmode="numeric" class="inp lg" data-m="modal.air" value="' + esc(m.air) + '" placeholder="예: 5">') + fld('해운은 며칠 걸려?', '<input type="number" min="0" inputmode="numeric" class="inp lg" data-m="modal.sea" value="' + esc(m.sea) + '" placeholder="예: 35">') + '</div><small class="mut">출하해서 고객사 반입까지 걸리는 날. 넣어 두면 반입일과 운송 방식만 골라도 출하일이 자동으로 채워져. 출하일을 직접 고치면 그 값을 지켜.</small>' + fld('우리 회사 메일 주소의 @ 뒷부분', '<input type="text" class="inp lg" data-fk="own" data-m="modal.own" data-e="settingsSave" value="' + esc(m.own) + '" placeholder="예: mycompany.com">', '메일 붙이기에서 내부 메일과 고객 메일을 가를 때 써. 여러 개면 쉼표로 나눠.'), '<button class="btn sp" data-a="closeModal">취소</button><button class="btn pri" data-a="settingsSave">저장</button>');
  if (m.type === 'import') return dlg('파일에서 가져오기', '<p>파일 안에 업체 ' + m.n.co + '곳, 건 ' + m.n.cs + '개, 안건 ' + m.n.it + '개, 기록 ' + m.n.lg + '줄이 있어.</p><p class="mut">합치기는 지금 자료를 그대로 두고 파일 내용을 더해. 같은 줄은 더 나중에 고친 쪽이 남아.</p><p class="mut">통째로 바꾸기는 지금 자료를 지우고 파일 내용만 남겨. 바로 되돌리기로 취소할 수 있어.</p>', '<button class="btn danger" data-a="importDo" data-v="replace">통째로 바꾸기</button><button class="btn sp" data-a="closeModal">취소</button><button class="btn pri" data-a="importDo" data-v="merge">합치기</button>');
  if (m.type === 'log') return logDlgHtml(m);
  if (m.type === 'tpl') return tplDlgHtml(m);
  if (m.type === 'mail') return mailDlgHtml(m);
  if (m.type === 'people') return peopleDlgHtml();
  return '';
}
ACT.adopt = function () { ui.modal = null; adoptLocal(); };

/* ── 건 추가 · 고치기 ── */
ACT.caseNew = function (el) {
  closeFloat();
  var cur = IX.cs[ui.sel], cos = companies();
  var co = (el && el.getAttribute('data-co')) || (cur && cur.companyId) || (cos[0] && cos[0].id) || '__new';
  ui.modal = { type: 'case', id: '', companyId: co, newCo: '', kind: 'voy', tplId: 'tpl-order', name: '', date: '', desc: '', ref: '', qty: '', cnt: '1', ship: '', lots: [{ qty: '', rdd: '', ship: '' }] };
  ui.focus = co === '__new' ? 'newCo' : 'cname'; render();
};
ACT.caseEdit = function (el) {
  var c = IX.cs[el.getAttribute('data-id')]; if (!c) return;
  ui.modal = { type: 'case', id: c.id, companyId: c.companyId, newCo: '', kind: c.kind || 'voy', tplId: c.tplId || '', name: c.name, date: c.date || '', ship: c.ship || '', mode: c.mode || '', shipAuto: c.shipAuto || 0, desc: c.desc || '', ref: c.ref || '', qty: c.qty || '', cnt: '', lots: [] };
  ui.focus = 'cname'; render();
};
function caseDlgHtml(m) {
  var cos = companies(), edit = !!m.id, c = IX.cs[m.id];
  var b = fld('업체', '<select class="inp lg" data-m="modal.companyId" data-c="rerender">' + cos.map(function (co) { return '<option value="' + co.id + '"' + (m.companyId === co.id ? ' selected' : '') + '>' + esc(co.name) + '</option>'; }).join('') + '<option value="__new"' + (m.companyId === '__new' ? ' selected' : '') + '>+ 새 업체</option></select>');
  if (m.companyId === '__new') b += fld('새 업체 이름', '<input type="text" class="inp lg" data-fk="newCo" data-m="modal.newCo" data-e="caseSave" value="' + esc(m.newCo) + '">');
  if (m.kind !== 'lot') b += '<div class="fld"><span>종류</span><div class="row wrap">' + KINDS.filter(function (k) { return !k.hide; }).map(function (k) { return '<button type="button" class="flt' + (m.kind === k.k ? ' on' : '') + '" data-a="caseKind" data-v="' + k.k + '">' + k.name + '</button>'; }).join('') + '</div><small>' + esc((KINDS.filter(function (k) { return k.k === m.kind; })[0] || {}).hint || '') + '' + '</small></div>';
  b += fld('단계 틀', '<select class="inp lg" data-m="modal.tplId"><option value=""' + (!m.tplId ? ' selected' : '') + '>단계 없음 (안건만으로 굴림)</option>' + templates().map(function (t) { return '<option value="' + t.id + '"' + (m.tplId === t.id ? ' selected' : '') + '>' + esc(t.name) + ' · ' + (t.steps.length ? t.steps[0].no + '번 – ' + t.steps[t.steps.length - 1].no + '번' : '단계 없음') + '</option>'; }).join('') + '</select>', edit && c && c.tplId !== m.tplId ? '틀을 바꾸면 단계가 새 틀로 바뀌어. 같은 단계의 완료 표시는 남아.' : '나중에 바꿀 수 있어.');
  var voy = m.kind === 'voy', lot = m.kind === 'lot';
  var subc = lot && c && isSubCase(c);
  b += fld(voy ? '주문 이름' : subc ? '하위 건 이름' : lot ? '회차 이름' : '건 이름', '<input type="text" class="inp lg" data-fk="cname" data-m="modal.name" data-e="caseSave" value="' + esc(m.name) + '" placeholder="' + (voy ? '예: PO 4500123, 12월 스팟 주문' : m.kind === 'past' ? '예: 유상 부품 PO, 전원 장치 고장' : m.kind === 'misc' ? '예: 종합' : '예: 첫 거래 준비') + '">');
  if (voy && !edit) b += lotsDlgHtml(m);
  var twoDates = '<div class="fld"><span>운송</span>' + modeBtns(m.mode, 'data-mp="modal"') + leadHint(m.mode) + '</div><div class="fld"><span>출하일 (우리)' + (m.shipAuto ? ' · 자동' : '') + '</span>' + dateSelHtml(m.ship, 'data-mp="modal.ship"', 1) + '</div><div class="fld"><span>반입일 (고객사)</span>' + dateSelHtml(m.date, 'data-mp="modal.date"', 1) + '</div>' + (dateClash(m) ? '<span class="chip red" style="align-self:flex-start">반입일이 출하일보다 빠르거나 같아</span>' : '');
  if (voy && edit && c && !lotsOfOrder(c).length) b += twoDates;
  if (voy && edit) b += fld('총 대수', '<input type="number" min="0" inputmode="numeric" class="inp lg" style="max-width:160px" data-m="modal.qty" value="' + esc(m.qty) + '">', '회차는 오른쪽 회차 목록의 + 회차로 더하고, 회차마다 수정에서 대수 · 희망 도착일을 고쳐.');
  if (lot) b += fld('대수', '<input type="number" min="0" inputmode="numeric" class="inp lg" style="max-width:160px" data-m="modal.qty" value="' + esc(m.qty) + '">') + twoDates;
  b += '<div class="col" style="gap:12px">' + (voy || lot ? '' : '<div class="fld"><span>기준 날짜</span>' + dateSelHtml(m.date, 'data-mp="modal.date"', 1) + '</div>') + fld('한 줄 설명', '<input type="text" class="inp lg" data-m="modal.desc" data-e="caseSave" value="' + esc(m.desc) + '" placeholder="' + (voy ? '예: 모델 · 도착지' : '예: 모델 · 수량 · 도착지') + '">') + '</div>';
  if (m.kind === 'past') b += fld('어느 장비 · 어느 주문 것인지 (안 써도 돼)', '<input type="text" class="inp lg" data-m="modal.ref" data-e="caseSave" value="' + esc(m.ref) + '">');
  if (m.err) b += '<span class="chip red" style="align-self:flex-start">' + esc(m.err) + '</span>';
  var f = (edit ? '<button class="btn danger" data-a="caseDelete">건 지우기</button><button class="btn" data-a="caseToggleClosed">' + (c && c.closed ? '다시 열기' : '끝난 건으로 접기') + '</button>' : '') + '<button class="btn sp" data-a="closeModal">취소</button><button class="btn pri" data-a="caseSave">저장</button>';
  return dlg(edit ? (subc ? '하위 건 수정' : lot ? '회차 수정' : voy ? '주문 수정' : '건 수정') : '건 추가', b, f);
}
CHG.rerender = function () { render(); };
function lotsDlgHtml(m) {
  var lots = m.lots || [], sum = 0; lots.forEach(function (l) { sum += parseInt(l.qty, 10) || 0; });
  var tot = parseInt(m.qty, 10) || 0;
  var h = '<div class="lotq"><label class="fld"><span>총 대수</span><input type="number" min="0" inputmode="numeric" class="inp lg" data-fk="lotQty" data-m="modal.qty" data-c="lotQty" value="' + esc(m.qty) + '" placeholder="예: 15"></label>' +
    '<label class="fld"><span>몇 번에 나눠 보내?</span><input type="number" min="1" max="20" inputmode="numeric" class="inp lg" data-fk="lotCnt" data-m="modal.cnt" data-c="lotCnt" value="' + esc(m.cnt) + '"></label></div>';
  h += '<div class="fld"><span>회차마다 대수 · 출하일(우리) · 반입일(고객사)</span><div class="lotrows">' + lots.map(function (l, i) {
    return '<div class="lotrow"><b>' + lotNo(i) + '</b><input type="number" min="0" inputmode="numeric" class="inp" style="width:84px" data-m="modal.lots.' + i + '.qty" value="' + esc(l.qty) + '" aria-label="' + (i + 1) + '회차 대수"><span class="mut s14">대</span>' +
      modeBtns(l.mode, 'data-mp="modal.lots.' + i + '" data-dk="rdd"') +
      '<span class="lds"><span class="dl in">출하' + (l.shipAuto ? ' 자동' : '') + '</span>' + dateSelHtml(l.ship, 'data-mp="modal.lots.' + i + '.ship"') + '</span><span class="lds"><span class="dl cu">반입</span>' + dateSelHtml(l.rdd, 'data-mp="modal.lots.' + i + '.rdd"') + '</span>' + (dateClash({ ship: l.ship, date: l.rdd }) ? '<span class="chip red">반입이 출하보다 빠름</span>' : '') +
      '<button type="button" class="btn sm" data-a="lotDlgDel" data-i="' + i + '" aria-label="' + (i + 1) + '회차 빼기"' + (lots.length < 2 ? ' disabled' : '') + '>빼기</button></div>';
  }).join('') + '<button type="button" class="btn sm" style="align-self:flex-start" data-a="lotDlgAdd">+ 회차 추가</button></div>' +
    '<small>' + (tot && sum !== tot ? '<span class="chip amber">회차 합계 ' + sum + '대 · 총 ' + tot + '대</span> ' : '') + (lots.length > 1 ? '회차마다 전체 판에 따로 줄이 생겨. ' : '한 번에 보내면 이 주문 한 줄로 끝까지 가. ') + '날짜를 모르면 일정 확인 필요로 둬.</small>' + (function () { var x = lots.filter(function (l) { return l.mode && leadDays(l.mode) == null; })[0]; return x ? leadHint(x.mode) : ''; })() + '</div>';
  return h;
}
CHG.lotQty = function () { var m = ui.modal; var q = splitQty(m.qty, (m.lots || []).length || 1); (m.lots || []).forEach(function (l, i) { l.qty = q[i] === '' ? l.qty : q[i]; }); render(); };
CHG.lotCnt = function () {
  var m = ui.modal, n = Math.max(1, Math.min(20, parseInt(m.cnt, 10) || 1)), q = splitQty(m.qty, n), old = m.lots || [];
  m.lots = []; for (var i = 0; i < n; i++) { var o = old[i] || { rdd: '', ship: '', mode: (old[old.length - 1] || {}).mode || '' }; o.qty = m.qty ? q[i] : (o.qty || ''); m.lots.push(o); }
  m.cnt = String(n); render();
};
ACT.lotDlgAdd = function () { var m = ui.modal; m.lots = (m.lots || []).concat([{ qty: '', rdd: '', ship: '', mode: ((m.lots || [])[(m.lots || []).length - 1] || {}).mode || '' }]); m.cnt = String(m.lots.length); render(); };
ACT.lotDlgDel = function (el) { var m = ui.modal; if (m.lots.length < 2) return; m.lots.splice(+el.getAttribute('data-i'), 1); m.cnt = String(m.lots.length); render(); };
CHG.dsel = function (el) {
  var box = el.closest('.dsel'); if (!box) return;
  if (el.getAttribute('data-part') === 'm' && el.value) { var ye = box.querySelector('.ds-y'); if (ye && ye.disabled && +el.value < new Date().getMonth() + 1) ye.value = String(new Date().getFullYear() + 1); }
  var v = dselValue(box), mp = box.getAttribute('data-mp'), cid = box.getAttribute('data-case');
  if (mp) {
    setPath(mp, v);
    var parts = mp.split('.'), key = parts.pop(), o = ui; parts.forEach(function (p) { o = o && o[p]; });
    if (o) { if (key === 'ship') o.shipAuto = 0; else autoShip(o, key); }
    render(); return;
  }
  var k = box.getAttribute('data-k') === 'ship' ? 'ship' : 'date';
  var c = IX.cs[cid]; if (c) change(function () { c[k] = v; if (k === 'ship') c.shipAuto = 0; else autoShip(c, 'date'); touch('cases', c); }, (k === 'ship' ? '출하일' : '반입일') + '을 바꿨어');
};
function modeBtns(cur, attrs) {
  return '<span class="mdb" data-a="noop">' + MODES.map(function (x) { return '<button type="button" class="fl' + (cur === x[0] ? ' on' : '') + '" data-a="shipMode" data-v="' + x[0] + '" ' + attrs + '>' + x[1] + '</button>'; }).join('') + '</span>';
}
ACT.shipMode = function (el, e) {
  if (e) e.stopPropagation();
  var v = el.getAttribute('data-v'), mp = el.getAttribute('data-mp'), cid = el.getAttribute('data-case');
  var set = function (o, dk) { o.mode = o.mode === v ? '' : v; if (o.shipAuto) o.ship = ''; autoShip(o, dk); };
  if (mp) { var o = ui; mp.split('.').forEach(function (p) { o = o && o[p]; }); if (o) set(o, el.getAttribute('data-dk') || 'date'); render(); return; }
  var c = IX.cs[cid]; if (c) change(function () { set(c, 'date'); touch('cases', c); }, '운송 방식을 바꿨어');
};
function leadHint(mode) { return mode && leadDays(mode) == null ? '<small class="mut">더보기 &gt; 설정에서 ' + modeName(mode) + '이 며칠 걸리는지 넣으면 출하일을 반입일에서 거꾸로 채워줘.</small>' : ''; }
function addLotCase(o, i, qty, date, ship, mode, shipAuto) {
  return put('cases', { id: uid(), companyId: o.companyId, kind: 'lot', parent: o.id, tplId: 'tpl-lot', name: lotNo(i), qty: String(qty == null ? '' : qty).replace(/[^\d]/g, ''), date: date || '', ship: ship || '', mode: mode || '', shipAuto: shipAuto ? 1 : 0, desc: '', ref: '', order: i + 1, closed: false, steps: stepsFromTpl(IX.tpl['tpl-lot']), c: now() + i });
}
ACT.caseKind = function (el) { var m = ui.modal, k = el.getAttribute('data-v'); m.kind = k; if (!m.id) m.tplId = (KINDS.filter(function (x) { return x.k === k; })[0] || {}).tpl || ''; render(); };
function retemplate(c, tplId) {
  var old = c.steps || [], by = {}; old.forEach(function (s) { if (s.tid) by[s.tid] = s; });
  var out = stepsFromTpl(IX.tpl[tplId]).map(function (s) { var o = by[s.tid]; if (o) { s.id = o.id; s.st = o.st; s.seeded = o.seeded; delete by[s.tid]; } return s; });
  old.forEach(function (s) { if ((!s.tid || by[s.tid]) && (usedRecords(c, s.id) || s.st === 'done' || s.st === 'doing')) { s.orphan = 1; out.push(s); } });
  c.steps = out; c.tplId = tplId;
}
ACT.caseSave = ENT.caseSave = function () {
  var m = ui.modal; if (!m || m.type !== 'case') return;
  var name = (m.name || '').trim(), newCo = (m.newCo || '').trim();
  if (m.companyId === '__new' && !newCo) { m.err = '업체 이름을 써줘.'; ui.focus = 'newCo'; render(); return; }
  if (!name) { m.err = '건 이름을 써줘.'; ui.focus = 'cname'; render(); return; }
  ui.modal = null;
  change(function () {
    var coId = m.companyId;
    if (coId === '__new') {
      var ex = companies().filter(function (x) { return x.name.toLowerCase() === newCo.toLowerCase(); })[0];
      coId = ex ? ex.id : put('companies', { id: uid(), name: newCo, order: companies().length + 1, domains: '' }).id;
    }
    var c = IX.cs[m.id];
    if (c) {
      c.companyId = coId; c.kind = m.kind; c.name = name; c.date = m.date || ''; if (m.kind === 'voy' || m.kind === 'lot') { c.ship = m.ship || ''; c.mode = m.mode || ''; c.shipAuto = m.shipAuto ? 1 : 0; } c.desc = (m.desc || '').trim(); c.ref = (m.ref || '').trim();
      if (m.kind === 'voy' || m.kind === 'lot') c.qty = String(m.qty || '').replace(/[^\d]/g, '');
      if ((c.tplId || '') !== (m.tplId || '')) retemplate(c, m.tplId || '');
      touch('cases', c);
    } else {
      var max = 0; doc.cases.forEach(function (x) { if (x.companyId === coId && (x.order || 0) > max) max = x.order; });
      c = put('cases', { id: uid(), companyId: coId, kind: m.kind, tplId: m.tplId || '', name: name, date: m.date || '', desc: (m.desc || '').trim(), ref: (m.ref || '').trim(), order: max + 1, closed: false, steps: stepsFromTpl(IX.tpl[m.tplId]), c: now() });
      if (m.kind === 'voy') {
        c.qty = String(m.qty || '').replace(/[^\d]/g, '');
        var ls = m.lots || [];
        if (ls.length > 1) ls.forEach(function (l, i) { addLotCase(c, i, l.qty, l.rdd, l.ship, l.mode, l.shipAuto); });
        else {   // 한 번에 다 나가면 회차 줄 없이 이 한 줄로 끝까지 (3–18번)
          c.date = (ls[0] && ls[0].rdd) || ''; c.ship = (ls[0] && ls[0].ship) || ''; c.mode = (ls[0] && ls[0].mode) || ''; c.shipAuto = ls[0] && ls[0].shipAuto ? 1 : 0; if (!c.qty && ls[0]) c.qty = String(ls[0].qty || '');
          if (c.tplId === 'tpl-order' && IX.tpl['tpl-voyage']) { c.tplId = 'tpl-voyage'; c.steps = stepsFromTpl(IX.tpl['tpl-voyage']); }
        }
      }
    }
    ui.sel = c.id; saveUi();
  }, m.id ? '' : '건을 만들었어: ' + name);
};
ACT.caseDelete = function () {
  var c = IX.cs[ui.modal.id]; if (!c) return;
  var n = itemsOf(c.id).length + logsOf(c.id).length;
  var kids = !isLot(c) ? lotsOfOrder(c) : [];
  kids.forEach(function (x) { n += itemsOf(x.id).length + logsOf(x.id).length; });
  ui.modal = { type: 'confirm', title: caseTitle(c) + ' 건을 지울까?', body: (kids.length ? (c.kind === 'voy' ? '회차 ' : '하위 건 ') + kids.length + '줄도 같이 지워져. ' : '') + '안건과 기록 ' + n + '줄도 같이 안 보이게 돼. 지운 직후에는 되돌리기로 살릴 수 있어.', ok: '지우기', act: 'caseDeleteDo', id: c.id }; render();
};
ACT.caseDelQuick = function (el, e) {
  if (e) { e.stopPropagation(); e.preventDefault(); }
  var c = IX.cs[el.getAttribute('data-id')]; if (!c) return;
  change(function () { c.del = 1; touch('cases', c); if (!isLot(c)) lotsOfOrder(c).forEach(function (x) { x.del = 1; touch('cases', x); }); if (ui.sel === c.id) ui.sel = ''; ui.editCase = ''; }, '지웠어: ' + c.name + ' (Ctrl+Z로 되돌리기)');
};
ACT.caseDeleteDo = function () { var c = IX.cs[ui.modal.id]; ui.modal = null; if (c) change(function () { c.del = 1; touch('cases', c); if (!isLot(c)) lotsOfOrder(c).forEach(function (x) { x.del = 1; touch('cases', x); }); if (ui.sel === c.id) ui.sel = ''; }, '건을 지웠어: ' + c.name); else render(); };
ACT.caseToggleClosed = function () { var c = IX.cs[ui.modal.id]; ui.modal = null; if (c) change(function () { c.closed = !c.closed; touch('cases', c); if (!isLot(c)) lotsOfOrder(c).forEach(function (x) { x.closed = c.closed; touch('cases', x); }); if (c.closed && ui.sel === c.id) ui.sel = ''; }, c.closed ? '다시 열었어: ' + c.name : '끝난 건으로 접었어: ' + c.name); };

/* ── 업체 관리 ── */
ACT.companies = function () { closeFloat(); ui.modal = { type: 'cos', rows: companies().map(function (c) { return { id: c.id, name: c.name, domains: c.domains || '', n: casesOf(c.id, false).length + casesOf(c.id, true).length }; }), add: '' }; render(); };
function cosDlgHtml(m) {
  var b = '<p class="mut">위에 있는 업체가 전체 판에서도 위에 나와. 메일 주소 뒷부분을 적어 두면 메일 붙이기에서 업체를 알아서 찾아.</p>';
  b += m.rows.map(function (r, i) {
    if (r.del) return '';
    return '<div class="row"><input type="text" class="inp" style="flex:1" data-m="modal.rows.' + i + '.name" value="' + esc(r.name) + '" aria-label="업체 이름"><input type="text" class="inp" style="flex:1" data-m="modal.rows.' + i + '.domains" value="' + esc(r.domains) + '" placeholder="메일 주소 뒷부분 (예: customer.com)" aria-label="메일 주소 뒷부분">' +
      '<button class="btn sm" data-a="coMove" data-i="' + i + '" data-v="-1" aria-label="위로"' + (i === 0 ? ' disabled' : '') + '>위로</button><button class="btn sm" data-a="coMove" data-i="' + i + '" data-v="1" aria-label="아래로"' + (i === m.rows.length - 1 ? ' disabled' : '') + '>아래로</button>' +
      '<button class="btn sm danger" data-a="coDel" data-i="' + i + '"' + (r.n ? ' disabled title="건이 ' + r.n + '개 있어서 못 지워"' : '') + '>지우기</button></div>';
  }).join('');
  b += '<div class="row"><input type="text" class="inp" style="flex:1" data-fk="coAdd" data-m="modal.add" data-e="coAdd" value="' + esc(m.add) + '" placeholder="+ 새 업체 이름 쓰고 Enter"></div>';
  return dlg('업체 관리', b, '<button class="btn sp" data-a="closeModal">취소</button><button class="btn pri" data-a="cosSave">저장</button>', 'mid');
}
ACT.coMove = function (el) { var m = ui.modal, i = +el.getAttribute('data-i'), j = i + (+el.getAttribute('data-v')); if (j < 0 || j >= m.rows.length) return; var t = m.rows[i]; m.rows[i] = m.rows[j]; m.rows[j] = t; render(); };
ACT.coDel = function (el) { ui.modal.rows[+el.getAttribute('data-i')].del = 1; render(); };
ENT.coAdd = function () { var m = ui.modal, v = (m.add || '').trim(); if (!v) return; m.rows.push({ id: '', name: v, domains: '', n: 0 }); m.add = ''; ui.focus = 'coAdd'; render(); };
ACT.cosSave = function () {
  var m = ui.modal; if ((m.add || '').trim()) m.rows.push({ id: '', name: m.add.trim(), domains: '', n: 0 });
  ui.modal = null;
  change(function () {
    var ord = 0;
    m.rows.forEach(function (r) {
      var co = r.id && IX.company[r.id], name = (r.name || '').trim();
      if (r.del) { if (co) { co.del = 1; touch('companies', co); } return; }
      ord++;
      if (co) { if (name) co.name = name; co.domains = (r.domains || '').trim(); co.order = ord; touch('companies', co); }
      else if (name) put('companies', { id: uid(), name: name, order: ord, domains: (r.domains || '').trim() });
    });
  });
};
ACT.settings = function () { closeFloat(); var mt = meta(); ui.modal = { type: 'settings', own: mt.ownDomains || '', air: mt.leadAir || '', sea: mt.leadSea || '' }; render(); };
ACT.settingsSave = ENT.settingsSave = function () {
  var md = ui.modal, v = (md.own || '').trim(), num = function (x) { x = String(x == null ? '' : x).replace(/[^\d]/g, ''); return x; };
  ui.modal = null;
  change(function () {
    var m = meta(); m.ownDomains = v; m.leadAir = num(md.air); m.leadSea = num(md.sea); touch('meta', m);
    Object.keys(IX.cs).forEach(function (k) { var c = IX.cs[k]; if (c.mode && (c.shipAuto || !c.ship) && autoShip(c, 'date')) touch('cases', c); });   // 자동 출하일 다시 계산
  });
};

/* ── 가져오기 ── */
var importDoc = null;
ACT.import = function () {
  closeFloat(); render();
  var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = function () {
    readImport(inp.files[0], function (err, d) {
      if (err) { toast(err); return; }
      importDoc = d;
      var L = function (a) { return a.filter(function (r) { return !r.del; }).length; };
      ui.modal = { type: 'import', n: { co: L(d.companies), cs: L(d.cases), it: L(d.items), lg: L(d.logs) } }; render();
    });
  };
  inp.click();
};
ACT.importDo = function (el) { var d = importDoc; importDoc = null; ui.modal = null; if (!d) { render(); return; } if (el.getAttribute('data-v') === 'replace') importReplace(d); else importMerge(d); };

/* ── 기록 한 줄 고치기 ── */
function logDlgHtml(m) {
  var l = doc.logs.filter(function (x) { return x.id === m.id; })[0], c = l && IX.cs[l.caseId]; if (!c) return '';
  var b = '<div style="display:grid;grid-template-columns:230px minmax(0,1fr);gap:12px">' + fld('날짜 · 시간', '<input type="datetime-local" class="inp lg" data-m="modal.t" value="' + esc(m.t) + '">') +
    fld('보낸 쪽', '<select class="inp lg" data-m="modal.from" data-c="rerender">' + LOG_FROM.map(function (o) { return '<option value="' + o[0] + '"' + (m.from === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>') + '</div>' +
    fld('제목 · 한 줄', '<input type="text" class="inp lg" data-fk="ltext" data-m="modal.text" data-e="logDlgSave" value="' + esc(m.text) + '">') +
    fld('한 줄 요약 (안 써도 돼)', '<input type="text" class="inp lg" data-m="modal.sum" data-e="logDlgSave" value="' + esc(m.sum) + '">') +
    fld('본문', '<textarea class="inp" rows="8" data-m="modal.body" placeholder="메일 본문 (안 써도 돼)">' + esc(m.body || '') + '</textarea>') +
    '<div style="display:grid;grid-template-columns:minmax(0,1fr) 230px;gap:12px">' + fld('단계', '<select class="inp lg" data-m="modal.stepId"><option value="">단계 없음</option>' + (c.steps || []).map(function (s) { return '<option value="' + s.id + '"' + (m.stepId === s.id ? ' selected' : '') + '>' + esc(s.no + ' ' + s.name) + '</option>'; }).join('') + '</select>') +
    (m.from === 'cu' || m.from === 'in' ? fld(m.from === 'cu' ? '내부 공유' : '고객 회신', '<select class="inp lg" data-m="modal.shared"><option value=""' + (!m.shared ? ' selected' : '') + '>표시 안 함</option><option value="n"' + (m.shared === 'n' ? ' selected' : '') + '>아직 안 함</option><option value="y"' + (m.shared === 'y' ? ' selected' : '') + '>함</option></select>') : '') + '</div>';
  return dlg('기록 수정', b, '<button class="btn danger" data-a="logDelete">지우기</button><button class="btn sp" data-a="closeModal">취소</button><button class="btn pri" data-a="logDlgSave">저장</button>');
}
ACT.logDlgSave = ENT.logDlgSave = function () {
  var m = ui.modal, l = doc.logs.filter(function (x) { return x.id === m.id; })[0]; ui.modal = null; if (!l) { render(); return; }
  var t = new Date(m.t).getTime(), text = (m.text || '').trim();
  change(function () { if (!isNaN(t)) l.t = t; l.from = m.from; if (text) l.text = text; l.sum = (m.sum || '').trim(); if (m.body != null) l.body = m.body; l.stepId = m.stepId || ''; l.shared = (m.from === 'cu' || m.from === 'in') ? m.shared || '' : ''; touch('logs', l); });
};
ACT.logDelete = function () { var m = ui.modal, l = doc.logs.filter(function (x) { return x.id === m.id; })[0]; ui.modal = null; if (l) change(function () { l.del = 1; touch('logs', l); }, '기록을 지웠어'); else render(); };

/* ── 단계 고치기 (틀 / 이 건만) ── */
function draftOf(steps) { return clone(steps || []).map(function (s) { s.defs = s.defs || []; return s; }); }
ACT.tplEdit = function () {
  closeFloat();
  var cur = IX.cs[ui.sel], first = (cur && IX.tpl[cur.tplId]) || templates()[0];
  var m = ui.modal = { type: 'tpl', scope: 'tpl', drafts: {}, tplId: first ? first.id : '', open: '', gone: [] };
  templates().forEach(function (t) { m.drafts[t.id] = { name: t.name, steps: draftOf(t.steps), order: t.order }; });
  m.cur = m.drafts[m.tplId] || null; render();
};
ACT.caseSteps = function (el) {
  var c = IX.cs[el.getAttribute('data-id')]; if (!c) return;
  ui.modal = { type: 'tpl', scope: 'case', caseId: c.id, cur: { name: c.name, steps: draftOf(c.steps) }, open: '' }; render();
};
function tplDlgHtml(m) {
  var isCase = m.scope === 'case', cur = m.cur;
  var left = '';
  if (!isCase) {
    left = '<div class="col tpl-l" style="width:250px;flex:none;gap:4px"><span class="se-ph" style="padding:0 10px 4px">틀</span>' + Object.keys(m.drafts).map(function (id) {
      var d = m.drafts[id], n = allCases(false).concat(allCases(true)).filter(function (c) { return c.tplId === id; }).length;
      return '<button class="tl' + (m.tplId === id ? ' on' : '') + '" data-a="tplPick" data-id="' + id + '"><b>' + esc(d.name) + '</b><span class="mut s14">' + (d.steps.length ? esc(d.steps[0].no) + '번 – ' + esc(d.steps[d.steps.length - 1].no) + '번' : '단계 없음') + ' · 쓰는 건 ' + n + '</span></button>';
    }).join('') + '<button class="tl" data-a="tplAdd"><b>+ 틀 추가</b></button>' +
      '<div class="col" style="gap:6px;margin-top:12px;padding:10px;border-radius:8px;background:#F5F6F8"><strong class="s14">고치는 곳은 두 군데</strong><span class="s14 mut">이 화면은 틀을 고쳐. 앞으로 만드는 건의 기본값이야. 건 하나만 다르게 하려면 그 건의 "단계 수정"으로 고쳐.</span></div></div>';
  }
  var mid = '<div class="col" style="flex:1;min-width:0;gap:2px">';
  if (cur) {
    mid += isCase ? '<span class="mut s14" style="padding:0 8px 6px">이 건에만 적용돼. 틀은 그대로야.</span>' :
      '<div class="row" style="padding:0 8px 8px"><input type="text" class="inp lg" style="font-weight:700;max-width:340px" data-m="modal.cur.name" value="' + esc(cur.name) + '" aria-label="틀 이름"><span class="mut s14">끌어서 순서 바꾸기 · 줄을 펼치면 쪼개기, 추가, 기본 안건</span>' + (Object.keys(m.drafts).length > 1 ? '<button class="btn sm danger sp" data-a="tplDelete">이 틀 지우기</button>' : '') + '</div>';
    var lastPh = null;
    cur.steps.forEach(function (s, i) {
      if ((s.phase || '') !== lastPh) { lastPh = s.phase || ''; if (lastPh) mid += '<div class="se-ph">' + esc(lastPh) + '</div>'; }
      var open = m.open === s.id, P = 'modal.cur.steps.' + i + '.';
      mid += '<div class="se-row' + (open ? ' open' : '') + '" data-se="' + i + '" draggable="true"><span class="se-grip" title="끌어서 순서 바꾸기">⋮⋮</span>' +
        '<input type="text" class="inp" data-m="' + P + 'no" value="' + esc(s.no) + '" aria-label="단계 번호" style="text-align:center;font-weight:700">' +
        '<input type="text" class="inp" data-m="' + P + 'name" data-fk="se-' + s.id + '" value="' + esc(s.name) + '" aria-label="단계 이름">' +
        '<span class="row">' + (s.star ? '<span class="chip amber">★ ' + esc(s.star) + '</span>' : '') + (!isCase && s.defs.length ? '<span class="chip">기본 안건 ' + s.defs.length + '</span>' : '') + (s.orphan ? '<span class="chip line">틀에서 빠짐</span>' : '') +
        (isCase ? '<select class="inp" style="width:104px" data-m="' + P + 'st" aria-label="상태">' + [['todo', '안 함'], ['doing', '진행 중'], ['done', '완료'], ['skip', '건너뜀']].map(function (o) { return '<option value="' + o[0] + '"' + (s.st === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' : '') +
        '<button class="btn sm" data-a="seOpen" data-id="' + s.id + '">' + (open ? '접기' : '펼치기') + '</button></span></div>';
      if (open) {
        mid += '<div class="se-x"><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' + fld('구간 이름', '<input type="text" class="inp" data-m="' + P + 'phase" data-c="rerender" value="' + esc(s.phase || '') + '" placeholder="예: 보내기">') + fld('★ 기준일 이름 (없으면 비워 둬)', '<input type="text" class="inp" data-m="' + P + 'star" data-c="rerender" value="' + esc(s.star || '') + '" placeholder="예: B/L 선적일">') + '</div>' +
          fld('덧붙이는 말', '<input type="text" class="inp" data-m="' + P + 'note" value="' + esc(s.note || '') + '" placeholder="예: 기존 모델이면 건너뜀">');
        if (!isCase) {
          mid += '<div class="fld"><span>기본 안건</span><small>이 단계가 진행 중이 되면 이 안건이 미리 들어가.</small>' + s.defs.map(function (d, j) {
            return '<div class="row"><input type="text" class="inp" style="flex:1" data-m="' + P + 'defs.' + j + '.text" value="' + esc(d.text) + '" aria-label="기본 안건"><select class="inp" style="width:120px" data-m="' + P + 'defs.' + j + '.side" aria-label="자리"><option value="me"' + (d.side !== 'wait' ? ' selected' : '') + '>내 차례</option><option value="wait"' + (d.side === 'wait' ? ' selected' : '') + '>답 기다림</option></select><button class="btn sm" data-a="seDefDel" data-i="' + i + '" data-j="' + j + '">지우기</button></div>';
          }).join('') + '<input type="text" class="inp" data-fk="def-' + s.id + '" data-e="seDefAdd" data-i="' + i + '" placeholder="+ 기본 안건 쓰고 Enter"></div>';
        }
        mid += '<div class="row wrap"><button class="btn sm" data-a="seSplit" data-i="' + i + '">둘로 쪼개기</button><button class="btn sm" data-a="seAdd" data-i="' + i + '" data-v="0">위에 단계 추가</button><button class="btn sm" data-a="seAdd" data-i="' + i + '" data-v="1">아래에 단계 추가</button><button class="btn sm" data-a="seMove" data-i="' + i + '" data-v="-1">위로</button><button class="btn sm" data-a="seMove" data-i="' + i + '" data-v="1">아래로</button><button class="btn sm danger sp" data-a="seDel" data-i="' + i + '">단계 지우기</button></div></div>';
      }
    });
    mid += '<button class="btn txt" style="align-self:flex-start;margin-top:6px" data-a="seAdd" data-i="' + (cur.steps.length - 1) + '" data-v="1">+ 맨 아래에 단계 추가</button>';
  }
  mid += '</div>';
  var right = '<div class="col tpl-r" style="width:300px;flex:none;gap:10px"><strong>바꿀 때 규칙</strong>' +
    [['이름 바꾸기', isCase ? '이 건에만 바뀌어.' : '모든 건에 바로 반영돼.'], ['단계 추가', isCase ? '안 함 상태로 들어가.' : '그 자리를 이미 지나간 건에는 건너뜀으로 들어가. 놓친 일로 안 잡혀.'], ['단계 지우기', isCase ? '붙어 있던 안건과 기록은 단계 없음으로 남아.' : '메일 · 메모 · 안건이 붙은 건에서는 안 지워져. 틀에서 빠짐이라고만 표시돼.'], ['순서 바꾸기', '완료 · 진행 중 같은 상태는 그대로 따라가.'], ['둘로 쪼개기', '붙어 있던 기록은 앞 단계에 남아.'], ['새 단계 번호', '9 다음에 넣으면 9-1 처럼 가지 번호가 붙어. 번호 칸에서 바로 고칠 수 있어.']].map(function (r) { return '<div class="col"><span class="s14" style="font-weight:600">' + r[0] + '</span><span class="s14 mut">' + r[1] + '</span></div>'; }).join('') + '</div>';
  return '<div class="ov"><div class="dlg wide" role="dialog" aria-modal="true" aria-label="단계 수정"><div class="dlg-h"><h2>' + (isCase ? esc(cur.name) + ' · 이 건만 단계 수정' : '단계 수정 (틀)') + '</h2></div><div class="dlg-b tpl-b" data-sc="tpl" style="flex-direction:row;gap:20px;align-items:flex-start">' + left + mid + right + '</div><div class="dlg-f"><span class="mut s14">저장한 뒤에도 되돌리기로 취소할 수 있어.</span><button class="btn sp" data-a="closeModal">취소</button><button class="btn pri" data-a="tplSave">저장</button></div></div></div>';
}
ACT.tplPick = function (el) { var m = ui.modal; m.tplId = el.getAttribute('data-id'); m.cur = m.drafts[m.tplId]; m.open = ''; render(); };
ACT.tplAdd = function () { var m = ui.modal, id = 'tpl-' + uid(); m.drafts[id] = { name: '새 틀', steps: [], order: Object.keys(m.drafts).length + 1, isNew: 1 }; m.tplId = id; m.cur = m.drafts[id]; m.open = ''; render(); };
ACT.tplDelete = function () {
  var m = ui.modal, n = allCases(false).concat(allCases(true)).filter(function (c) { return c.tplId === m.tplId; }).length;
  if (n) { toast('이 틀을 쓰는 건이 ' + n + '개 있어서 못 지워'); return; }
  m.gone.push(m.tplId); delete m.drafts[m.tplId]; m.tplId = Object.keys(m.drafts)[0] || ''; m.cur = m.drafts[m.tplId] || null; render();
};
ACT.seOpen = function (el) { var m = ui.modal, id = el.getAttribute('data-id'); m.open = m.open === id ? '' : id; render(); };
function branchNo(steps, i) {
  var above = steps[i]; if (!above) return steps.length ? '0' : '1';
  var base = String(above.no).split('-')[0], n = 0;
  steps.forEach(function (s) { var p = String(s.no).split('-'); if (p[0] === base && p[1] && +p[1] > n) n = +p[1]; });
  return base + '-' + (n + 1);
}
ACT.seAdd = function (el) {
  var m = ui.modal, st = m.cur.steps, i = +el.getAttribute('data-i'), below = el.getAttribute('data-v') === '1';
  var at = below ? i + 1 : i, ref = st[i] || {};
  var s = { id: 's' + uid(), no: branchNo(st, below ? i : i - 1), name: '', phase: ref.phase || '', star: '', note: '', defs: [] };
  if (m.scope === 'case') { s.id = uid(); s.tid = ''; s.st = 'todo'; s.own = 1; }
  st.splice(Math.max(0, at), 0, s); m.open = s.id; ui.focus = 'se-' + s.id; render();
};
ACT.seSplit = function (el) {
  var m = ui.modal, st = m.cur.steps, i = +el.getAttribute('data-i'), o = st[i];
  var s = { id: 's' + uid(), no: branchNo(st, i), name: o.name + ' (뒤)', phase: o.phase || '', star: '', note: '', defs: [], splitFrom: o.id };
  if (m.scope === 'case') { s.id = uid(); s.tid = ''; s.own = 1; s.st = (o.st === 'done' || o.st === 'skip') ? o.st : 'todo'; delete s.splitFrom; }
  st.splice(i + 1, 0, s); m.open = s.id; ui.focus = 'se-' + s.id; render();
};
ACT.seDel = function (el) { var m = ui.modal; m.cur.steps.splice(+el.getAttribute('data-i'), 1); m.open = ''; render(); };
ACT.seMove = function (el) { var st = ui.modal.cur.steps, i = +el.getAttribute('data-i'), j = i + (+el.getAttribute('data-v')); if (j < 0 || j >= st.length) return; var t = st[i]; st[i] = st[j]; st[j] = t; render(); };
ACT.seDefDel = function (el) { ui.modal.cur.steps[+el.getAttribute('data-i')].defs.splice(+el.getAttribute('data-j'), 1); render(); };
ENT.seDefAdd = function (el) { var v = el.value.trim(); if (!v) return; var s = ui.modal.cur.steps[+el.getAttribute('data-i')]; s.defs.push({ text: v, side: 'me' }); el.value = ''; ui.focus = 'def-' + s.id; render(); };
var seDrag = -1;
document.addEventListener('dragstart', function (e) { var r = e.target.closest && e.target.closest('.se-row'); if (!r) return; if (/^(INPUT|SELECT)$/.test(document.activeElement && document.activeElement.tagName)) { e.preventDefault(); return; } seDrag = +r.getAttribute('data-se'); try { e.dataTransfer.setData('text/plain', 'step'); e.dataTransfer.effectAllowed = 'move'; } catch (x) {} });
document.addEventListener('dragover', function (e) { if (seDrag < 0) return; var r = e.target.closest && e.target.closest('.se-row'); if (!r) return; e.preventDefault(); [].forEach.call(document.querySelectorAll('.se-row.over'), function (x) { x.classList.remove('over'); }); r.classList.add('over'); });
document.addEventListener('drop', function (e) {
  if (seDrag < 0) return; var r = e.target.closest && e.target.closest('.se-row'), from = seDrag; seDrag = -1; if (!r || !ui.modal || !ui.modal.cur) return; e.preventDefault();
  var to = +r.getAttribute('data-se'), st = ui.modal.cur.steps; if (to === from) { render(); return; }
  var s = st.splice(from, 1)[0]; st.splice(to, 0, s); var nb = st[to - 1] || st[to + 1]; if (nb) s.phase = nb.phase || ''; render();
});
document.addEventListener('dragend', function () { seDrag = -1; });
function cleanSteps(steps) { return steps.filter(function (s) { return (s.name || '').trim(); }).map(function (s) { s.no = String(s.no || '').trim() || '?'; s.name = s.name.trim(); s.phase = (s.phase || '').trim(); s.star = (s.star || '').trim(); s.note = (s.note || '').trim(); s.defs = (s.defs || []).filter(function (d) { return (d.text || '').trim(); }); return s; }); }
ACT.tplSave = function () {
  var m = ui.modal; ui.modal = null;
  if (m.scope === 'case') {
    var c = IX.cs[m.caseId]; if (!c) { render(); return; }
    change(function () {
      var before = {}; c.steps.forEach(function (s) { before[s.id] = s; });
      c.steps = cleanSteps(m.cur.steps).map(function (s) { var o = before[s.id]; if (o && (o.name !== s.name || o.no !== s.no)) s.own = 1; delete s.defs; if (s.st === 'doing' && (!o || o.st !== 'doing')) seedDefaults(c, s); return s; });
      touch('cases', c);
    }, '이 건의 단계를 고쳤어');
    return;
  }
  change(function () {
    m.gone.forEach(function (id) { var t = IX.tpl[id]; if (t) { t.del = 1; touch('templates', t); } });
    Object.keys(m.drafts).forEach(function (id) {
      var d = m.drafts[id], t = IX.tpl[id], steps = cleanSteps(d.steps), old = t ? t.steps : [];
      var same = t && t.name === d.name && JSON.stringify(old) === JSON.stringify(steps);
      if (same) return;
      if (!t) t = { id: id, order: d.order, steps: [] };
      t.name = (d.name || '').trim() || '이름 없는 틀'; t.steps = steps;
      put('templates', t); reindex();
      applyTemplate(t, old);
      t.steps.forEach(function (s) { delete s.splitFrom; });
    });
  }, '단계 틀을 고쳤어');
};

/* ── 메일 붙이기 ── */
ACT.mailOpen = function (el) {
  closeFloat();
  ui.modal = { type: 'mail', raw: '', rows: [], caseId: (el && el.getAttribute('data-id')) || '' };
  ui.focus = 'mraw'; render();
};
var MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
function parseMailDate(s) {
  s = (s || '').trim(); var m, h, mi;
  m = /(\d{4})\s*[-.\/년]\s*(\d{1,2})\s*[-.\/월]\s*(\d{1,2})\s*일?/.exec(s);
  var tm = /(오전|오후|AM|PM)?\s*(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?/i.exec(m ? s.slice(m.index + m[0].length) : s);
  h = tm ? +tm[2] : 9; mi = tm ? +tm[3] : 0;
  if (tm) { var ap = (tm[1] || tm[4] || '').toUpperCase(); if ((ap === 'PM' || ap === '오후') && h < 12) h += 12; if ((ap === 'AM' || ap === '오전') && h === 12) h = 0; }
  if (m) return new Date(+m[1], +m[2] - 1, +m[3], h, mi).getTime();
  m = /([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/.exec(s);
  if (m && MONTHS[m[1].toLowerCase()] != null) return new Date(+m[3], MONTHS[m[1].toLowerCase()], +m[2], h, mi).getTime();
  m = /(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?,?\s+(\d{4})/.exec(s);
  if (m && MONTHS[m[2].toLowerCase()] != null) return new Date(+m[3], MONTHS[m[2].toLowerCase()], +m[1], h, mi).getTime();
  return 0;
}
function doms(s) { return String(s || '').toLowerCase().split(/[\s,;]+/).map(function (x) { return x.replace(/^@/, ''); }).filter(Boolean); }
function hasDom(text, list) { text = String(text || '').toLowerCase(); return list.some(function (d) { return text.indexOf(d) >= 0; }); }
function parseMails(raw, presetCase) {
  var H = [['from', /^\s*(?:보낸\s?사람|보낸이|발신|From)\s*[:：]\s*(.*)$/i], ['date', /^\s*(?:보낸\s?날짜|보낸\s?시간|날짜|Sent|Date)\s*[:：]\s*(.*)$/i], ['subj', /^\s*(?:제목|Subject)\s*[:：]\s*(.*)$/i], ['to', /^\s*(?:받는\s?사람|수신|To)\s*[:：]\s*(.*)$/i]];
  var mails = [], cur = null;
  String(raw || '').split(/\r?\n/).forEach(function (line) {
    for (var i = 0; i < H.length; i++) {
      var m = H[i][1].exec(line);
      if (m) { var k = H[i][0]; if (!cur || cur[k] != null || (k === 'from' && (cur.subj != null || cur.date != null))) { cur = { body: '' }; mails.push(cur); } cur[k] = m[1].trim(); return; }
    }
    if (cur) cur.body += line + '\n';
  });
  var own = doms(meta().ownDomains), cos = companies(), pc = IX.cs[presetCase];
  return mails.filter(function (x) { return x.subj || x.from; }).map(function (x) {
    var all = [x.from, x.to, x.subj, x.body].join(' ').toLowerCase(), from = 'in', co = null, unsure = {};
    var fromCo = cos.filter(function (c) { return doms(c.domains).length && hasDom(x.from, doms(c.domains)); })[0];
    var toCo = cos.filter(function (c) { return doms(c.domains).length && hasDom(x.to, doms(c.domains)); })[0];
    var isOwn = own.length && hasDom(x.from, own);
    if (fromCo) { from = 'cu'; co = fromCo; }
    else if (isOwn && toCo) { from = 'us'; co = toCo; }
    else if (isOwn) { from = 'in'; }
    else { unsure.from = 1; from = /@/.test(x.from || '') && own.length ? 'cu' : 'in'; }
    if (!co) { co = cos.filter(function (c) { return all.indexOf(c.name.toLowerCase()) >= 0; })[0] || null; if (co && !pc) unsure.co = 1; }
    if (!co && pc) co = IX.company[pc.companyId];
    var cs = null;
    /* 메일에 이름이 적힌 건을 고름. 하위 건(PO 2412 같은 줄)이 적혀 있으면 윗 건보다 그쪽이 먼저 */
    var byName = function (l) { var hit = l.filter(function (c) { return c.name.length > 1 && all.indexOf(c.name.toLowerCase()) >= 0; }); return hit.filter(isSubCase).sort(function (a, b) { return b.name.length - a.name.length; })[0] || hit[0] || null; };
    if (pc && (!co || co.id === pc.companyId)) cs = (pc.kind !== 'voy' && hasKids(pc) && byName(lotsOfOrder(pc).filter(function (c) { return !c.closed; }))) || pc;
    else if (co) {
      var list = casesOf(co.id, false);
      cs = byName(list);
      if (!cs) { cs = list.filter(function (c) { return stageState(c) === 'doing'; })[0] || list[0] || null; if (list.length > 1) unsure.cs = 1; }
    }
    var st = cs && curStep(cs);
    var t = parseMailDate(x.date); if (!t) { t = now(); unsure.t = 1; }
    return { on: !!cs, t: toLocalInput(t), from: from, title: x.subj || '(제목 없음)', coId: co ? co.id : '', caseId: cs ? cs.id : '', stepId: st ? st.id : '', addItem: false, unsure: unsure, body: (x.body || '').trim() };
  });
}
function mailRowsHtml(m) {
  if (!m.rows.length) return '<span class="none" style="padding:0">' + ((m.raw || '').trim() ? '메일 머리 줄(보낸 사람 · 보낸 날짜 · 제목 / From · Sent · Subject)을 못 찾았어. 머리 줄까지 같이 복사해서 붙여줘.' : '왼쪽에 붙이면 여기에 메일별로 나와.') + '</span>';
  var cos = companies();
  return '<div class="mp-row s14 mut" style="border-top:0;font-weight:600;padding:0 0 4px"><span></span><span>날짜</span><span>보낸 쪽</span><span>제목</span><span>업체</span><span>건</span><span>단계</span></div>' + m.rows.map(function (r, i) {
    var P = 'modal.rows.' + i + '.', cs = IX.cs[r.caseId], list = r.coId ? casesOf(r.coId, false) : [];
    return '<div class="mp-row"><input type="checkbox" data-m="' + P + 'on" data-c="mailCount"' + (r.on ? ' checked' : '') + ' aria-label="이 메일 저장" style="width:18px;height:18px">' +
      '<input type="datetime-local" class="inp' + (r.unsure.t ? ' unsure' : '') + '" data-m="' + P + 't" value="' + esc(r.t) + '" aria-label="날짜" style="padding:0 4px;font-size:13px">' +
      '<select class="inp' + (r.unsure.from ? ' unsure' : '') + '" data-m="' + P + 'from" aria-label="보낸 쪽">' + LOG_FROM.slice(1).map(function (o) { return '<option value="' + o[0] + '"' + (r.from === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
      '<input type="text" class="inp" data-m="' + P + 'title" value="' + esc(r.title) + '" aria-label="제목">' +
      '<select class="inp' + (r.unsure.co || !r.coId ? ' unsure' : '') + '" data-m="' + P + 'coId" data-c="mailCo" data-i="' + i + '" aria-label="업체"><option value="">업체 고르기</option>' + cos.map(function (c) { return '<option value="' + c.id + '"' + (r.coId === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select>' +
      '<select class="inp' + (r.unsure.cs || !r.caseId ? ' unsure' : '') + '" data-m="' + P + 'caseId" data-c="mailCase" data-i="' + i + '" aria-label="건"><option value="">건 고르기</option>' + list.map(function (c) { return '<option value="' + c.id + '"' + (r.caseId === c.id ? ' selected' : '') + '>' + esc(caseTitle(c)) + '</option>'; }).join('') + '</select>' +
      '<select class="inp" data-m="' + P + 'stepId" aria-label="단계"><option value="">단계 없음</option>' + (cs ? cs.steps : []).map(function (s) { return '<option value="' + s.id + '"' + (r.stepId === s.id ? ' selected' : '') + '>' + esc(s.no + ' ' + s.name) + '</option>'; }).join('') + '</select>' +
      '<span></span><label class="row s14" style="grid-column:2 / -1;gap:6px;color:#3F4753"><input type="checkbox" data-m="' + P + 'addItem"' + (r.addItem ? ' checked' : '') + ' style="width:16px;height:16px">내 차례 안건으로도 넣기 (고객 메일이면 "내부 공유", 그 밖에는 "회신")</label></div>';
  }).join('');
}
function mailDlgHtml(m) {
  var n = m.rows.filter(function (r) { return r.on && r.caseId; }).length;
  var body = '<div class="col" style="width:330px;flex:none;gap:8px"><strong>1. 붙여넣기 <span class="mut s14" style="font-weight:400">Ctrl + V</span></strong>' +
    '<textarea class="inp" data-fk="mraw" data-m="modal.raw" data-i="mailParse" rows="18" placeholder="메일 여러 통을 머리 줄째로 복사해서 여기에 붙여줘.&#10;&#10;보낸 사람: …&#10;보낸 날짜: …&#10;제목: …" aria-label="메일 붙여넣기">' + esc(m.raw) + '</textarea>' +
    '<span class="s14 mut">보낸 사람 · 보낸 날짜 · 제목 줄이 나오는 곳에서 잘라. 저장하는 건 날짜 · 보낸 쪽 · 제목뿐이야. 원문은 저장 안 해.</span>' +
    (meta().ownDomains ? '' : '<span class="s14" style="color:#7A4700">더보기의 "우리 회사 메일 주소 설정"과 업체 관리의 메일 주소를 적어 두면 내부 · 고객을 알아서 갈라.</span>') + '</div>' +
    '<div class="col" style="flex:1;min-width:0;gap:6px"><strong>2. 메일별 확인 <span class="mut s14" style="font-weight:400">추정이 틀리면 칸을 눌러 고쳐. 노란 칸은 자신 없는 추정이야.</span></strong><div id="mpRows">' + mailRowsHtml(m) + '</div></div>';
  return '<div class="ov"><div class="dlg wide" role="dialog" aria-modal="true" aria-label="메일 붙이기"><div class="dlg-h"><h2>메일 붙이기</h2></div><div class="dlg-b" data-sc="mail" style="flex-direction:row;gap:20px;align-items:flex-start">' + body + '</div><div class="dlg-f"><span class="mut s14">저장한 뒤에도 되돌리기를 누르면 방금 붙인 메일이 한 번에 취소돼.</span><button class="btn sp" data-a="closeModal">취소</button><button class="btn pri" id="mpSave" data-a="mailSave"' + (n ? '' : ' disabled') + '>체크한 ' + n + '통 저장</button></div></div></div>';
}
function mailCount() { var m = ui.modal, n = m.rows.filter(function (r) { return r.on && r.caseId; }).length, b = document.getElementById('mpSave'); if (b) { b.textContent = '체크한 ' + n + '통 저장'; b.disabled = !n; } }
ACT.mailParse = function () { var m = ui.modal; m.rows = parseMails(m.raw, m.caseId); var el = document.getElementById('mpRows'); if (el) el.innerHTML = mailRowsHtml(m); mailCount(); };
CHG.mailCount = function () { mailCount(); };
CHG.mailCo = function (el) { var r = ui.modal.rows[+el.getAttribute('data-i')]; r.coId = el.value; var list = r.coId ? casesOf(r.coId, false) : []; var cs = list.filter(function (c) { return stageState(c) === 'doing'; })[0] || list[0]; r.caseId = cs ? cs.id : ''; r.stepId = cs && curStep(cs) ? curStep(cs).id : ''; r.unsure.co = 0; r.unsure.cs = list.length > 1 ? 1 : 0; r.on = !!cs; render(); };
CHG.mailCase = function (el) { var r = ui.modal.rows[+el.getAttribute('data-i')]; r.caseId = el.value; var cs = IX.cs[r.caseId]; r.stepId = cs && curStep(cs) ? curStep(cs).id : ''; r.unsure.cs = 0; r.on = !!cs; render(); };
ACT.mailSave = function () {
  var m = ui.modal, rows = m.rows.filter(function (r) { return r.on && IX.cs[r.caseId]; }); if (!rows.length) return;
  ui.modal = null;
  change(function () {
    rows.forEach(function (r) {
      var t = new Date(r.t).getTime(); if (isNaN(t)) t = now();
      var title = (r.title || '').trim() || '(제목 없음)';
      put('logs', { id: uid(), caseId: r.caseId, stepId: r.stepId || '', itemId: '', t: t, from: r.from, text: title, body: r.body || '', sum: '', shared: r.from === 'cu' ? 'n' : '' });
      if (r.addItem) newItem(r.caseId, 'me', (r.from === 'cu' ? '내부 공유: ' : '회신: ') + title, { stepId: r.stepId || '', noParse: true });
    });
  }, '메일 ' + rows.length + '통을 붙였어');
};

/* 업체 추가: 이름 하나만 쓰면 끝 */
/* 업체 추가 · 정보: 짧은 이름(판에 크게) + 정식 이름 · 담당자 연락처(판에 작고 연하게) */
ACT.coNew = function () { closeFloat(); ui.modal = { type: 'coNew', id: '', name: '', full: '', contact: '', domains: '' }; ui.focus = 'coNewName'; render(); };
ACT.coEdit = function (el, e) {
  if (e) e.stopPropagation();
  var co = IX.company[el.getAttribute('data-id')]; if (!co) return; closeFloat();
  ui.modal = { type: 'coNew', id: co.id, name: co.name, full: co.full || '', contact: co.contact || '', domains: co.domains || '' }; ui.focus = 'coNewName'; render();
};
function coDlgHtml(m) {
  var b = fld('짧은 이름 (판에 크게 보여)', '<input type="text" class="inp lg" data-fk="coNewName" data-m="modal.name" data-e="coNewSave" value="' + esc(m.name || '') + '" placeholder="예: 업체 A">') +
    fld('정식 이름 (작고 연하게)', '<input type="text" class="inp lg" data-m="modal.full" data-e="coNewSave" value="' + esc(m.full || '') + '" placeholder="예: Alpha Industries Co., Ltd.">') +
    fld('담당자 · 연락처', '<textarea class="inp" rows="3" data-m="modal.contact" placeholder="한 줄에 한 사람씩&#10;예: John Kim (구매) +49 123 4567 · john@alpha.example">' + esc(m.contact || '') + '</textarea>', '업체 줄에 작게 늘 보여. 여러 명이면 줄을 나눠.') +
    fld('메일 주소 뒷부분', '<input type="text" class="inp" data-m="modal.domains" data-e="coNewSave" value="' + esc(m.domains || '') + '" placeholder="예: alpha.example">', '메일 붙이기에서 이 업체 메일을 알아서 찾아. 없으면 비워 둬.') +
    (m.err ? '<span class="chip red" style="align-self:flex-start">' + esc(m.err) + '</span>' : '');
  return dlg(m.id ? '업체 정보' : '업체 추가', b, '<button class="btn sp" data-a="closeModal">취소</button><button class="btn pri" data-a="coNewSave">' + (m.id ? '저장' : '만들기') + '</button>');
}
ACT.coNewSave = ENT.coNewSave = function () {
  var m = ui.modal; if (!m || m.type !== 'coNew') return;
  var name = (m.name || '').trim(); if (!name) { m.err = '업체 이름을 써줘.'; ui.focus = 'coNewName'; render(); return; }
  var ex = companies().filter(function (x) { return x.id !== m.id && x.name.toLowerCase() === name.toLowerCase(); })[0];
  if (ex) { m.err = '이미 있는 업체야.'; ui.focus = 'coNewName'; render(); return; }
  ui.modal = null;
  var full = (m.full || '').trim(), contact = (m.contact || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean).join('\n'), domains = (m.domains || '').trim(), co = m.id && IX.company[m.id];
  if (co) { change(function () { co.name = name; co.full = full; co.contact = contact; co.domains = domains; touch('companies', co); }, '업체 정보를 바꿨어'); return; }
  change(function () { put('companies', { id: uid(), name: name, full: full, contact: contact, order: companies().length + 1, domains: domains }); }, '업체를 만들었어: ' + name);
  setTimeout(function () { var b = document.querySelector('[data-sc="board"]'); if (b) b.scrollTop = b.scrollHeight; }, 50);
};
