/* ───────── 전체 판 (처음 E안) ───────── */
function caseBadge(c, ci) {
  var st = stageState(c), cur = curStep(c), late = ci.me.concat(ci.wait).some(isLate);
  if (st === 'doing') return '<span class="pn' + (late ? ' late' : '') + '">' + esc(cur.no) + '</span>';
  if (st === 'none') return '<span class="pn flat' + (late ? ' late' : '') + '">–</span>';
  if (st === 'end') return '<span class="pn end">✓</span>';
  return '<span class="pn unk">?</span>';
}
function caseSub(c) {
  var st = stageState(c), cur = curStep(c), a = [];
  if (c.kind === 'past') a.push('지난 항차 건'); else if (c.kind === 'misc') a.push('종합'); else if (c.kind === 'new') a.push('신규 업체 준비');
  if (st === 'doing') a.push(cur.name); else if (st === 'unknown') a.push('단계 확인 필요'); else if (st === 'next') a.push('다음 단계 고르기'); else if (st === 'end') a.push('모든 단계 끝');
  var dd = ddText(c); if (dd) a.push(dd);
  return a.join(' · ');
}
function lineHtml(it, where) {
  var s = showSide(it), late = isLate(it), open = ui.openItem === it.id && where === 'board';
  var chips = (s === 'wait' || isEsc(it) ? whoChip(it.who) : '') + chipHtml(dueChip(it));
  var txt = esc(itemText(it));
  var h = '<div class="ln' + (late ? ' late' : '') + (open ? ' open' : '') + '" draggable="true" data-a="itemOpen" data-id="' + it.id + '">';
  if (s === 'wait') h += CLOCK;
  else h += '<input type="checkbox" data-c="itemDone" data-id="' + it.id + '"' + (s === 'done' ? ' checked' : '') + ' aria-label="' + (s === 'done' ? '다시 열기' : '끝으로 표시') + '">';
  h += '<span class="tx" title="' + txt + '">' + txt + '</span>' + chips;
  if (s !== 'done') {
    h += '<span class="qa">';
    if (isEsc(it)) h += '<button data-a="itAnswered" data-id="' + it.id + '">답 옴</button><button data-a="itRetry" data-id="' + it.id + '">다시 기다림</button>';
    else if (s === 'wait') h += '<button data-a="itAnswered" data-id="' + it.id + '">답 옴</button><button data-a="itDone" data-id="' + it.id + '">끝</button>';
    else h += '<button data-a="itToWait" data-id="' + it.id + '">기다림으로</button>';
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
  var a = ui.add, h = '<div class="add" data-a="noop">';
  h += '<input type="text" data-fk="add" data-m="add.text" data-e="addSave" data-i="addPrev" value="' + esc(a.text) + '" placeholder="' + (a.side === 'wait' ? '기다리는 답을 쓰고 Enter' : '내가 할 일을 쓰고 Enter (예: 수주검토 회의 내일 10:30)') + '" aria-label="' + (a.side === 'wait' ? '답 기다리는 것 쓰기' : '내 차례 쓰기') + '">';
  if (a.side === 'wait') {
    h += pickRow('누구 답', 'who', WHO_OPTS, a.who, 'addPick') + pickRow('언제까지', 'until', UNTIL_WAIT, a.until, 'addPick') + pickRow('지나면', 'after', AFTER_OPTS, a.after, 'addPick');
    if (a.after === 'custom') h += '<input type="text" data-fk="addAfter" data-m="add.afterText" data-e="addSave" value="' + esc(a.afterText || '') + '" placeholder="기한이 지나면 할 일 (예: 팀장께 보고)" aria-label="지나면 할 일">';
  } else h += pickRow('언제까지', 'until', UNTIL_ME, a.until, 'addPick');
  return h + '<div class="row" style="min-height:22px"><span id="addPrev">' + addPreview() + '</span><span class="hint sp">Enter 저장 · Esc 닫기</span></div></div>';
}
function cellHtml(c, side, list) {
  var adding = ui.add && ui.add.caseId === c.id && ui.add.side === side;
  var h = '<td class="cell" data-a="addOpen" data-id="' + c.id + '" data-side="' + side + '"><div class="col">';
  h += list.length ? list.map(function (it) { return lineHtml(it, 'board'); }).join('') : (adding ? '' : '<span class="none">없음</span>');
  h += adding ? addBoxHtml() : '';
  return h + '</div>' + (adding ? '' : '<button class="cellplus" data-a="addOpen" data-id="' + c.id + '" data-side="' + side + '" aria-label="' + (side === 'wait' ? '답 기다리는 것 쓰기' : '내 차례 쓰기') + '" title="여기에 쓰기">+</button>') + '</td>';
}
function boardHtml() {
  var cos = companies(), rows = '', meN = 0, waitN = 0, dues = [];
  cos.forEach(function (co) {
    var cs = casesOf(co.id, false);
    if (!cs.length) {
      rows += '<tr class="first" data-a="caseNew" data-co="' + co.id + '"><th scope="row" style="text-align:left"><strong style="font-size:16px;font-weight:700;white-space:nowrap">' + esc(co.name) + '</strong></th><td colspan="4"><span class="none">건이 없어. 눌러서 건 추가</span></td></tr>';
      return;
    }
    cs.forEach(function (c, i) {
      var ci = caseItems(c.id); meN += ci.me.length; waitN += ci.wait.length;
      ci.me.concat(ci.wait).forEach(function (it) { if (it.due) dues.push({ it: it, c: c, co: co }); });
      rows += '<tr class="' + (i === 0 ? 'first ' : '') + (ui.sel === c.id ? 'sel ' : '') + (isDim(c, ci) ? 'dim' : '') + '" data-a="select" data-id="' + c.id + '">' +
        '<th scope="row" style="text-align:left">' + (i === 0 ? '<strong style="font-size:16px;font-weight:700;white-space:nowrap">' + esc(co.name) + '</strong>' : '') + '</th>' +
        '<td><span class="cs">' + caseBadge(c, ci) + '<span style="min-width:0"><strong class="nm" title="' + esc(c.name) + '">' + esc(c.name) + '</strong><span class="sub">' + esc(caseSub(c)) + '</span></span></span></td>' +
        cellHtml(c, 'me', ci.me) + cellHtml(c, 'wait', ci.wait) +
        '<td class="cnt" style="text-align:right;color:#56606E" data-a="showDone" data-id="' + c.id + '" title="끝난 안건">' + ci.done.length + '</td></tr>';
    });
  });
  var body;
  if (!cos.length) {
    body = '<div style="padding:48px 20px;display:flex;flex-direction:column;gap:12px;align-items:flex-start"><strong style="font-size:18px">아직 업체와 건이 없어.</strong><span class="mut">건 추가로 업체와 첫 건을 만들거나, 받아 둔 파일이 있으면 가져와.</span><div class="row"><button class="btn pri" data-a="caseNew">건 추가</button><button class="btn" data-a="import">파일에서 가져오기</button></div></div>';
  } else {
    body = '<table class="bd"><thead><tr><th scope="col" style="width:8%">업체</th><th scope="col" style="width:18%">건</th>' +
      '<th scope="col" style="width:35%">내 차례 ' + meN + ' <span style="font-weight:400;color:#56606E">내가 움직일 것</span></th>' +
      '<th scope="col" style="width:35%">답 기다림 ' + waitN + ' <span style="font-weight:400;color:#56606E">상대가 움직일 것</span></th>' +
      '<th scope="col" style="width:4%;text-align:right">끝</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }
  dues.sort(function (a, b) { return a.it.due - b.it.due; });
  var n = now(), strip = dues.slice(0, 6).map(function (d) {
    var it = d.it, late = n > it.due, left = it.due - n, chip = '';
    if (late) chip = chipHtml(dueChip(it));
    else if (!it.day && left < 3 * HOUR) chip = '<span class="chip amber">' + agoText(left) + ' 뒤</span>';
    var when = it.day ? (dayDiff(it.due, n) === 0 ? '오늘 안' : dayWord(it.due)) : fmtWhen(it.due);
    return '<button class="dt" data-a="itemOpen" data-id="' + it.id + '"><span class="row"><strong class="nw" style="font-weight:700">' + esc(when) + '</strong>' + chip + '</span>' +
      '<span class="tx" style="flex:none;max-width:100%">' + esc(d.co.name + ' ' + d.c.name + ' · ' + (isEsc(it) ? it.text + ' 답 없음, ' + afterWord(it) : it.text + (it.side === 'wait' ? ' 답 기한' : ''))) + '</span></button>';
  }).join('');
  var more = dues.length > 6 ? ' · 그 밖에 ' + (dues.length - 6) + '개' : '';
  return '<main class="main"><section class="panel" style="flex:1">' +
    '<div class="row" style="gap:10px;padding:14px 20px 10px"><h2 style="font-size:18px;font-weight:700">전체 판</h2><span class="mut s14">칸을 누르고 쓰고 Enter. 체크하면 끝. 줄을 옆 칸으로 끌면 공이 넘어가.</span></div>' +
    '<div class="scroll" data-sc="board" style="flex:1;padding:0 8px">' + body + '</div>' +
    '<div class="strip"><div class="row" style="align-items:baseline;gap:10px"><strong style="font-size:16px;font-weight:700">시간순으로</strong><span class="mut s14">지난 것 먼저, 그다음 가까운 순. 기다리던 답이 시간 안에 안 오면 빨갛게 바뀌고 내 차례로 넘어와.' + more + '</span></div>' +
    (strip ? '<div class="grid3">' + strip + '</div>' : '<span class="none" style="padding:0">기한을 붙인 안건이 아직 없어.</span>') + '</div></section>' +
    sideHtml() + '</main>';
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
  if (esc_) h += B('itAnswered', '답 옴') + B('itRetry', retryWord(it)) + B('itDone', '끝');
  else if (s === 'wait') h += B('itAnswered', '답 옴') + B('itDone', '끝') + B('itToMe', '내 차례로');
  else if (s === 'me') h += B('itDone', '끝') + B('itToWait', '답 기다림으로');
  else h += B('itReopen', '다시 열기');
  h += '<button class="btn md txt danger sp" data-a="itDelete" data-id="' + it.id + '">지우기</button></div>';
  if (s !== 'done') h += logAddHtml('itLog', '+ 이 안건에 메일 · 메모 한 줄');
  return h + '</div>';
}
function dueInput(it) {
  return '<input type="datetime-local" class="inp" style="width:190px;height:26px;font-size:13px;padding:0 6px" data-c="itemDue" data-id="' + it.id + '" value="' + (it.due ? toLocalInput(it.due) : '') + '" aria-label="날짜와 시간 직접 고르기">';
}
function sideListHtml(list, c) {
  return list.map(function (it) { return ui.openItem === it.id ? itemCardHtml(it, c) : lineHtml(it, 'side'); }).join('');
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
  return '<div class="row"><span class="pn unk">?</span><strong style="font-weight:700">' + (st === 'unknown' ? '지금 단계 확인 필요' : '다음 단계를 골라줘') + '</strong><span class="mut s14">위 숫자를 눌러 지금 단계로 정해.</span></div>';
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
  var kn = co.name + ' · ' + kindName(c.kind) + (tpl && c.kind !== 'voy' ? ' · ' + tpl.name : c.kind === 'voy' ? ' (장비 납품)' : '');
  return '<div class="row wrap mut s14"><span class="tx" style="flex:1 1 150px" title="' + esc(kn) + '">' + esc(kn) + '</span><div class="row" style="color:#15181D">' +
    (big ? '' : '<button class="btn sm" data-a="tab" data-v="work">크게 보기</button>') +
    '<button class="btn sm" data-a="caseEdit" data-id="' + c.id + '">이름 · 날짜 고치기</button>' +
    '<button class="btn sm" data-a="caseSteps" data-id="' + c.id + '">이 건만 단계 고치기</button></div></div>' +
    '<div class="row" style="gap:10px"><h2 style="font-size:22px;font-weight:700" class="nw">' + esc(c.name) + '</h2>' + (dd ? '<span class="chip">' + dd + '</span>' : '') + '<span class="tx" style="color:#3F4753" title="' + esc(info) + '">' + esc(info) + '</span></div>';
}
function sideHtml() {
  var c = IX.cs[ui.sel];
  if (!c) return '<aside class="panel side"><div class="none" style="padding:0">왼쪽에서 건을 누르면 여기에 단계, 안건, 기록이 열려.</div></aside>';
  var ci = caseItems(c.id);
  var logs = logsOf(c.id).filter(function (l) { return !(l.from === 'sys' && l.itemId); }).sort(function (a, b) { return b.t - a.t; });
  var h = '<aside class="panel side" data-sc="side">' + caseHeadHtml(c) + dotsHtml(c) + stepLineHtml(c);
  h += '<div class="sec"><div class="sh"><span>내 차례 ' + ci.me.length + '</span></div>' + sideListHtml(ci.me, c) +
    '<input type="text" class="inp" data-fk="qa-me" data-m="qadd.me" data-e="quickAdd" data-side="me" value="' + esc(ui.qadd.me) + '" placeholder="+ 내 차례 쓰고 Enter" aria-label="내 차례 쓰기">' +
    '<div class="sh" style="margin-top:4px"><span>답 기다림 ' + ci.wait.length + '</span></div>' + sideListHtml(ci.wait, c) +
    '<input type="text" class="inp" data-fk="qa-wait" data-m="qadd.wait" data-e="quickAdd" data-side="wait" value="' + esc(ui.qadd.wait) + '" placeholder="+ 답 기다리는 것 쓰고 Enter" aria-label="답 기다리는 것 쓰기">' +
    (ci.done.length ? '<button class="btn txt" style="height:32px;text-align:left" data-a="toggleDone">끝난 안건 ' + ci.done.length + ' · ' + (ui.showDone ? '접기' : '눌러서 펼치기') + '</button>' + (ui.showDone ? sideListHtml(ci.done, c) : '') : '') + '</div>';
  h += '<div class="sec" style="gap:4px"><div class="row" style="margin-bottom:2px"><strong style="font-size:16px;font-weight:700">이 건 기록</strong><span class="mut s14">' + logs.length + '</span><button class="btn sm sp" data-a="mailOpen" data-id="' + c.id + '">메일 여러 통 붙이기</button></div>' +
    logAddHtml('logAdd', '+ 메일 · 메모 한 줄 쓰고 Enter') +
    (logs.length ? logs.slice(0, 200).map(function (l) { return logRowHtml(l, c); }).join('') : '<span class="none" style="padding:0">아직 기록이 없어.</span>') + '</div>';
  return h + '</aside>';
}

/* ───────── 안건 동작 ───────── */
ui.qadd = { me: '', wait: '' }; ui.itLog = { from: 'memo', text: '' };
ACT.noop = function () {};
ACT.addOpen = function (el, e) {
  var id = el.getAttribute('data-id'), side = el.getAttribute('data-side');
  if (ui.add && ui.add.caseId === id && ui.add.side === side) return;
  ui.add = { caseId: id, side: side, text: '', who: '', until: '', after: '', afterText: '', noParse: false };
  ui.focus = 'add';
  selectCase(id, true);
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
  put('items', it);
  return it;
}
ENT.addSave = function () {
  var a = ui.add; if (!a) return;
  var text = (a.text || '').trim(); if (!text) return;
  var after = a.after === 'custom' ? (a.afterText || '').trim() : a.after;
  ui.add = { caseId: a.caseId, side: a.side, text: '', who: '', until: '', after: '', afterText: '', noParse: false };
  ui.focus = 'add';
  change(function () { newItem(a.caseId, a.side, text, { who: a.who, until: a.until, after: after, noParse: a.noParse }); });
};
ENT.quickAdd = function (el) {
  var side = el.getAttribute('data-side'), text = (ui.qadd[side] || '').trim(); if (!text || !IX.cs[ui.sel]) return;
  ui.qadd[side] = ''; ui.focus = 'qa-' + side;
  var it;
  change(function () { it = newItem(ui.sel, side, text, { stepId: ui.tab === 'work' ? ui.selStep : '' }); });
};
ENT.blur = function (el) { el.blur(); };
ACT.itemOpen = function (el, e) {
  if (e.target.tagName === 'INPUT') return;
  var it = IX.item[el.getAttribute('data-id')]; if (!it) return;
  ui.openItem = ui.openItem === it.id && ui.sel === it.caseId ? '' : it.id;
  ui.itLog.text = '';
  if (it.side === 'done') ui.showDone = true;
  var same = ui.sel === it.caseId;
  ui.sel = it.caseId; if (!same) { ui.selStep = ''; ui.showDone = it.side === 'done'; }
  saveUi(); render();
  var card = document.querySelector('[data-card="' + it.id + '"]'); if (card && card.scrollIntoView) card.scrollIntoView({ block: 'nearest' });
};
ACT.itemClose = function () { ui.openItem = ''; render(); };
function itemLog(it, text) { put('logs', { id: uid(), caseId: it.caseId, stepId: it.stepId || '', itemId: it.id, t: now(), from: 'sys', text: text }); }
function setSide(it, side, note) {
  it.prev = it.side; it.side = side; it.m = now();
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
ACT.itDelete = function (el) { var it = IX.item[el.getAttribute('data-id')]; if (it) change(function () { it.del = 1; touch('items', it); ui.openItem = ''; }, '안건을 지웠어: ' + it.text); };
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
  var it = IX.item[el.getAttribute('data-id')], v = el.value.trim(); if (!it || !v || v === it.text) return;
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
  var p = ui.pop, c = IX.cs[p.caseId], s = c && stepById(c, p.stepId); if (!s) return '';
  var B = function (v, t) { return '<button data-a="stepSet" data-v="' + v + '">' + t + '</button>'; };
  return '<div class="pop" style="left:' + p.x + 'px;top:' + p.y + 'px"><div class="ph">' + esc(s.no + ' ' + s.name) + (s.orphan ? ' · 틀에서 빠짐' : '') + '</div>' +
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
