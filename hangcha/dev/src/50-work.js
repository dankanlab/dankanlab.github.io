/* ───────── 건 작업판 (D안) ───────── */
function allOpen() {
  var out = [];
  allCases(false).forEach(function (c) { var co = IX.company[c.companyId], ci = caseItems(c.id); ci.me.concat(ci.wait).forEach(function (it) { out.push({ it: it, c: c, co: co }); }); });
  return out;
}
function watchBox(x) {
  var it = x.it, s = showSide(it), wait = s === 'wait';
  var when = it.due ? dueLabel(it.due, it.day) : '날짜 없음';
  var turn = isEsc(it) ? '내 차례로 넘어옴' : wait ? (it.who === 'cu' ? '고객 답 기다림' : it.who === 'in' ? '내부 답 기다림' : '답 기다림') : '내 차례';
  return '<div class="box' + (isLate(it) ? ' late' : '') + '" data-a="itemOpen" data-id="' + it.id + '" style="cursor:pointer">' +
    (wait ? '<span style="margin-top:2px">' + CLOCK + '</span>' : '<input type="checkbox" data-c="itemDone" data-id="' + it.id + '" aria-label="끝으로 표시">') +
    '<span style="flex:1;min-width:0"><span class="b1">' + esc(x.co.name + ' ' + x.c.name + ' · ' + itemText(it)) + '</span><span class="b2">' + esc(when + ' · ' + turn) + '</span></span>' + chipHtml(dueChip(it)) + '</div>';
}
function watchHtml() {
  var all = allOpen(), n = now(), late = [], soon = [], week = [], quiet = [];
  all.forEach(function (x) {
    var it = x.it;
    if (isLate(it)) late.push(x);
    else if (it.due && dayDiff(it.due, n) <= 1) soon.push(x);
    else if (it.due && dayDiff(it.due, n) <= 7) week.push(x);
    else if (!it.due && it.side === 'wait') quiet.push(x);
  });
  var byDue = function (a, b) { return a.it.due - b.it.due; };
  late.sort(byDue); soon.sort(byDue); week.sort(byDue); quiet.sort(function (a, b) { return (a.it.m || 0) - (b.it.m || 0); });
  var G = function (title, color, list, hint) {
    if (!list.length) return '';
    return '<div class="col" style="gap:6px"><div class="gh" style="color:' + color + '"><span>' + title + '</span>' + (hint ? '<span class="mut s14" style="font-weight:400">' + hint + '</span>' : '') + '<span class="n">' + list.length + '</span></div>' + list.map(watchBox).join('') + '</div>';
  };
  var noNext = {}, unk = {}, nn = 0, un = 0;
  allCases(false).forEach(function (c) {
    var ci = caseItems(c.id), st = stageState(c), co = IX.company[c.companyId].name;
    if (st === 'doing' && !ci.me.length && !ci.wait.length) { (noNext[co] = noNext[co] || []).push(c); nn++; }
    if (st === 'unknown' || st === 'next') { (unk[co] = unk[co] || []).push(c); un++; }
  });
  var KV = function (map) { return Object.keys(map).map(function (k) { return '<div class="kv"><span class="k tx" style="flex:none">' + esc(k) + '</span><span style="min-width:0">' + map[k].map(function (c) { return '<button class="lnk" style="color:#15181D;text-decoration:none" data-a="select" data-id="' + c.id + '">' + esc(c.name) + '</button>'; }).join(' · ') + '</span></div>'; }).join(''); };
  var dated = allCases(false).filter(function (c) { return parseYmd(c.date) && d0(parseYmd(c.date)) >= d0(n); }).sort(function (a, b) { return parseYmd(a.date) - parseYmd(b.date); });
  var undated = allCases(false).filter(function (c) { return c.kind === 'voy' && !parseYmd(c.date); });
  var h = '<aside class="panel" style="width:440px;flex:none;padding:16px;gap:12px;overflow-y:auto" data-sc="watch"><div class="row" style="align-items:baseline;gap:10px"><h2 style="font-size:18px;font-weight:700">챙길 것</h2><span class="mut s14">모든 건의 안건. 여기서 바로 체크해.</span></div>';
  h += G('기한 지남', '#A31D15', late) + G('오늘 · 내일', '#7A4700', soon) + G('이번 주', '#15181D', week) + G('날짜 없이 기다리는 중', '#15181D', quiet, '3일 넘게 조용하면 표시');
  if (!late.length && !soon.length && !week.length && !quiet.length) h += '<span class="none" style="padding:0">기한 붙은 안건이나 기다리는 답이 없어.</span>';
  if (nn) h += '<div class="col" style="gap:6px"><div class="gh"><span>다음 안건 없음</span><span class="mut s14" style="font-weight:400">진행 중인데 열린 안건이 없는 건</span><span class="n">' + nn + '</span></div>' + KV(noNext) + '</div>';
  if (un) h += '<div class="col" style="gap:6px"><div class="gh"><span>확인 필요</span><span class="mut s14" style="font-weight:400">지금 단계를 안 정한 건</span><span class="n">' + un + '</span></div>' + KV(unk) + '</div>';
  if (dated.length || undated.length) {
    h += '<div class="col" style="gap:6px"><div class="gh"><span>다가오는 날짜</span></div>' + dated.slice(0, 12).map(function (c) { return '<div class="kv"><span class="k">' + fmtFull(parseYmd(c.date)) + '</span><span class="tx">' + esc(IX.company[c.companyId].name + ' ' + c.name + (c.kind === 'voy' ? ' 납품' : '')) + '</span></div>'; }).join('') +
      (undated.length ? '<div class="kv"><span class="k">날짜 미정</span><span class="tx">' + esc(undated.map(function (c) { return IX.company[c.companyId].name + ' ' + c.name; }).join(' · ')) + '</span></div>' : '') + '</div>';
  }
  return h + '</aside>';
}
function workListHtml() {
  var h = '<section class="panel" style="width:380px;flex:none"><div class="row" style="align-items:baseline;gap:10px;padding:16px 16px 12px"><h2 style="font-size:18px;font-weight:700">업체별 건</h2><span class="mut s14">숫자가 지금 단계. 누르면 가운데에 열려.</span></div><div class="scroll" data-sc="wl" style="flex:1">';
  companies().forEach(function (co) {
    var cs = casesOf(co.id, false);
    h += '<div class="grp"><strong style="font-size:15px;font-weight:700">' + esc(co.name) + '</strong><span class="sp mut s14">건 ' + cs.length + '</span></div>';
    cs.forEach(function (c) {
      var ci = caseItems(c.id), lateN = ci.me.concat(ci.wait).filter(isLate).length, first = ci.me[0] || ci.wait[0];
      var flag = lateN ? '<span class="chip red">지남 ' + lateN + '</span>' : (ci.me.length || ci.wait.length) ? '<span class="chip">' + (ci.me.length ? '내 차례 ' + ci.me.length : '기다림 ' + ci.wait.length) + '</span>' : '';
      h += '<button class="it' + (ui.sel === c.id ? ' sel' : '') + (isDim(c, ci) ? ' dim' : '') + '" data-a="select" data-id="' + c.id + '">' + caseBadge(c, ci) +
        '<span style="min-width:0;display:flex;flex-direction:column;gap:1px"><span class="tx" style="flex:none"><strong style="font-weight:600">' + esc(c.name) + '</strong> <span class="mut">' + esc(caseSub(c).replace(/ · (D-\d+|D-day|도착함|날짜 미정)$/, '')) + '</span></span>' +
        '<span class="tx s14" style="flex:none;color:#3F4753">' + esc(first ? itemText(first) : '열린 안건 없음') + '</span></span>' +
        '<span style="display:flex;flex-direction:column;align-items:flex-end;gap:3px">' + flag + '<span class="mut s14 nw">' + ddText(c) + '</span></span></button>';
    });
  });
  var closed = allCases(true);
  h += '</div><div style="padding:8px 16px 10px;border-top:1px solid #E2E6EB" class="mut s14"><button class="btn txt" data-a="toggleClosed" style="height:32px;padding:0">끝난 건 ' + closed.length + (closed.length ? ' · ' + (ui.showClosed ? '접기' : '눌러서 펼치기') : ' · 끝나면 여기로 접혀') + '</button>' +
    (ui.showClosed ? closed.map(function (c) { return '<div class="row" style="min-height:34px"><span class="tx">' + esc(IX.company[c.companyId].name + ' ' + c.name) + '</span><button class="btn sm" data-a="caseReopen" data-id="' + c.id + '">다시 열기</button></div>'; }).join('') : '') + '</div></section>';
  return h;
}
function workCenterHtml() {
  var c = IX.cs[ui.sel];
  if (!c) return '<section class="panel" style="flex:1;padding:20px"><span class="none" style="padding:0">' + (companies().length ? '왼쪽에서 건을 골라줘.' : '아직 건이 없어. 위의 건 추가로 시작해.') + '</span></section>';
  var ci = caseItems(c.id), steps = c.steps || [];
  var sel = stepById(c, ui.selStep) || curStep(c) || steps[0] || null;
  ui.selStep = sel ? sel.id : '';
  var h = '<section class="panel" style="flex:1"><div class="col" style="padding:16px 20px 12px;gap:4px">' + caseHeadHtml(c, true) + '</div>';
  if (steps.length) {
    var groups = [], last = null;
    steps.forEach(function (s) { if (!last || last.name !== (s.phase || '')) { last = { name: s.phase || '', steps: [] }; groups.push(last); } last.steps.push(s); });
    h += '<div class="scroll" style="flex:none;display:flex;gap:10px;padding:4px 20px 14px;border-bottom:1px solid #E2E6EB;overflow-x:auto">' + groups.map(function (g) {
      return '<div class="col"><span style="font-size:13px;font-weight:700;padding-left:6px;min-height:18px" class="nw">' + esc(g.name) + '</span><div style="display:flex">' + g.steps.map(function (s) {
        return '<button class="st ' + (s.st === 'done' ? 'done' : s.st === 'doing' ? 'now' : s.st === 'skip' ? 'skip' : '') + (sel && sel.id === s.id && s.st !== 'doing' ? ' pick' : '') + '" data-a="workStep" data-id="' + s.id + '" title="' + esc(s.no + ' ' + s.name + (s.note ? ' · ' + s.note : '')) + '"' + (sel && sel.id === s.id ? ' aria-current="step"' : '') + '><span class="ci">' + esc(s.no) + '</span><span class="nmx">' + esc(s.name) + '</span></button>';
      }).join('') + '</div></div>';
    }).join('') + '</div>';
  }
  var stLabel = sel ? ({ doing: '<span class="chip blue">진행 중</span>', done: '<span class="chip green">완료</span>', skip: '<span class="chip">건너뜀</span>', todo: '<span class="chip line">안 함</span>' })[sel.st] : '';
  var stepLogs = logsOf(c.id).filter(function (l) { return l.from !== 'sys' && (!sel || l.stepId === sel.id); }).sort(function (a, b) { return b.t - a.t; });
  h += '<div class="scroll" data-sc="wc" style="flex:1;display:flex;flex-direction:column"><div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;padding:16px 20px">';
  h += '<div class="col" style="gap:8px">' + (sel ? '<div class="row"><span class="pn' + (sel.st === 'doing' ? '' : ' unk') + '">' + esc(sel.no) + '</span><strong style="font-size:17px;font-weight:700" class="tx" title="' + esc(sel.name) + '">' + esc(sel.name) + '</strong>' + stLabel + '<button class="btn sm" data-a="stepPop" data-case="' + c.id + '" data-id="' + sel.id + '">상태 바꾸기</button></div>' +
    (sel.note ? '<span class="mut s14">' + esc(sel.note) + '</span>' : '') +
    (sel.st === 'doing' && curStep(c) === sel ? '<div class="row"><button class="btn pri" style="flex:1" data-a="stepDone" data-id="' + c.id + '">' + (nextTodo(c, sel) ? '완료하고 ' + esc(nextTodo(c, sel).no) + '번으로' : '완료') + '</button><button class="btn" data-a="stepSkip" data-id="' + c.id + '">건너뜀</button></div>' : '') : '') +
    '<div class="sh" style="margin-top:4px"><span>내 차례 ' + ci.me.length + '</span></div>' + sideListHtml(ci.me, c) +
    '<input type="text" class="inp lg" data-fk="qa-me" data-m="qadd.me" data-e="quickAdd" data-side="me" value="' + esc(ui.qadd.me) + '" placeholder="+ 내 차례 쓰고 Enter" aria-label="내 차례 쓰기">' +
    '<div class="sh" style="margin-top:4px"><span>답 기다림 ' + ci.wait.length + '</span></div>' + sideListHtml(ci.wait, c) +
    '<input type="text" class="inp lg" data-fk="qa-wait" data-m="qadd.wait" data-e="quickAdd" data-side="wait" value="' + esc(ui.qadd.wait) + '" placeholder="+ 답 기다리는 것 쓰고 Enter" aria-label="답 기다리는 것 쓰기">' +
    (ci.done.length ? '<button class="btn txt" style="height:32px;text-align:left" data-a="toggleDone">끝난 안건 ' + ci.done.length + ' · ' + (ui.showDone ? '접기' : '눌러서 펼치기') + '</button>' + (ui.showDone ? sideListHtml(ci.done, c) : '') : '') + '</div>';
  h += '<div class="col" style="gap:8px"><div class="row" style="min-height:26px"><strong style="font-size:17px;font-weight:700">' + (sel ? '이 단계 메일 · 메모' : '메일 · 메모') + '</strong><span class="sp" style="font-size:13px;font-weight:600;color:#56606E">' + stepLogs.length + '</span></div>' +
    stepLogs.slice(0, 30).map(function (l) {
      return '<div class="box" data-a="logEdit" data-id="' + l.id + '" style="cursor:pointer"><span style="flex:1;min-width:0"><span class="b1">' + esc(l.text) + '</span><span class="b2">' + esc(fmtMDW(l.t) + ' ' + fmtHM(l.t) + (l.sum ? ' · ' + l.sum : '')) + '</span></span>' + fromChip(l.from, true) + '</div>';
    }).join('') + logAddHtml('logAdd', '+ 메일 · 메모 한 줄 쓰고 Enter') +
    '<div class="row"><button class="btn sp" data-a="mailOpen" data-id="' + c.id + '">메일 여러 통 붙이기</button></div></div></div>';
  // 이 건 전체 기록
  var logs = logsOf(c.id).filter(function (l) { return !(l.from === 'sys' && l.itemId); }).sort(function (a, b) { return b.t - a.t; });
  var cnt = { all: logs.length, mail: 0, memo: 0, unshared: 0 };
  logs.forEach(function (l) { if (l.from === 'cu' || l.from === 'us' || l.from === 'in') cnt.mail++; if (l.from === 'memo') cnt.memo++; if (l.shared === 'n') cnt.unshared++; });
  var f = ui.logFilter, shown = logs.filter(function (l) { return f === 'mail' ? (l.from === 'cu' || l.from === 'us' || l.from === 'in') : f === 'memo' ? l.from === 'memo' : f === 'unshared' ? l.shared === 'n' : true; });
  var F = function (k, t) { return '<button class="flt' + (f === k ? ' on' : '') + '" data-a="logFilter" data-v="' + k + '">' + t + ' ' + cnt[k] + '</button>'; };
  h += '<div class="col" style="padding:14px 20px 16px;border-top:1px solid #E2E6EB;gap:8px"><div class="row" style="gap:10px"><strong style="font-size:17px;font-weight:700">이 건 전체 기록</strong><span class="mut s14">모든 단계의 메일 · 메모 · 완료 표시가 최근 순으로 쌓여. 줄을 누르면 고칠 수 있어.</span></div>' +
    '<div class="row" style="gap:6px">' + F('all', '전체') + F('mail', '메일') + F('memo', '메모') + F('unshared', '공유 안 한 것') + '</div>';
  if (shown.length) {
    h += '<table class="log"><thead><tr><th scope="col" style="width:15%">날짜</th><th scope="col" style="width:18%">단계</th><th scope="col" style="width:13%">보낸 쪽</th><th scope="col" style="width:38%">한 줄 요약</th><th scope="col" style="width:16%">공유</th></tr></thead><tbody>' +
      shown.slice(0, 300).map(function (l) {
        var s = stepById(c, l.stepId);
        var share = l.shared === 'n' ? '<button class="chip amber" data-a="logShare" data-id="' + l.id + '">' + (l.from === 'cu' ? '내부 공유 안 함' : '고객 회신 안 함') + '</button>' : l.shared === 'y' ? '<button class="chip" data-a="logShare" data-id="' + l.id + '">' + (l.from === 'cu' ? '내부 공유함' : '고객 회신함') + '</button>' : '';
        return '<tr' + (l.from === 'sys' ? '' : ' data-a="logEdit" data-id="' + l.id + '"') + '><td>' + fmtMDW(l.t) + ' ' + fmtHM(l.t) + '</td><td>' + esc(s ? s.no + ' ' + s.name : '') + '</td><td>' + fromChip(l.from) + '</td><td title="' + esc(l.text) + '">' + esc(l.text) + (l.sum ? ' · ' + esc(l.sum) : '') + '</td><td>' + share + '</td></tr>';
      }).join('') + '</tbody></table>';
  } else h += '<span class="none" style="padding:0">아직 기록이 없어.</span>';
  return h + '</div></div></section>';
}
function workHtml() { return '<main class="main">' + workListHtml() + workCenterHtml() + watchHtml() + '</main>'; }
ACT.workStep = function (el) { ui.selStep = el.getAttribute('data-id'); render(); };
ACT.logFilter = function (el) { ui.logFilter = el.getAttribute('data-v'); render(); };
ACT.toggleClosed = function () { ui.showClosed = !ui.showClosed; render(); };
ACT.caseReopen = function (el) { var c = IX.cs[el.getAttribute('data-id')]; if (c) change(function () { c.closed = false; touch('cases', c); ui.sel = c.id; }, '다시 열었어: ' + c.name); };
