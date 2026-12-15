/* 항차 상황판 · 소스는 src/ 에 있어. 이 파일은 build.js 가 묶은 것 */
(function () {
'use strict';
window.HC_CONFIG = {"clientId":"834578695151-gafmlsms6nje66428kmftb45q2pvcpno.apps.googleusercontent.com","contact":"dankanlab@gmail.com","build":45};
/* ───────── 도구 ───────── */
var CFG = window.HC_CONFIG || {};
var TOUCH = !!(window.matchMedia && matchMedia('(hover: none)').matches);
var DAY = 86400000, HOUR = 3600000, MIN = 60000;
var WD = '일월화수목금토';
function now() { return Date.now(); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function uid() { return now().toString(36) + Math.random().toString(36).slice(2, 8); }
function p2(n) { return (n < 10 ? '0' : '') + n; }
function d0(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
function dayDiff(a, b) { return Math.round((d0(a) - d0(b)) / DAY); }
function endOfDay(t) { var d = new Date(t); d.setHours(23, 59, 59, 0); return d.getTime(); }
function ymd(t) { var d = new Date(t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
function parseYmd(s) { var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : 0; }
function fmtHM(t) { var d = new Date(t); return p2(d.getHours()) + ':' + p2(d.getMinutes()); }
function fmtMD(t) { var d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate(); }
function fmtMDW(t) { var d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate() + ' (' + WD[d.getDay()] + ')'; }
function fmtFull(t) { var d = new Date(t); return d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate() + ' (' + WD[d.getDay()] + ')'; }
function dayWord(t) { var n = dayDiff(t, now()); return n === 0 ? '오늘' : n === 1 ? '내일' : n === -1 ? '어제' : fmtMDW(t); }
function fmtWhen(t) { return dayWord(t) + ' ' + fmtHM(t); }
function toLocalInput(t) { var d = new Date(t); return ymd(t) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes()); }
function agoText(ms) {
  if (ms < HOUR) return Math.max(1, Math.floor(ms / MIN)) + '분';
  if (ms < DAY) { var h = Math.floor(ms / HOUR), m = Math.floor((ms % HOUR) / MIN); return h + '시간' + (m && h < 6 ? ' ' + m + '분' : ''); }
  return Math.floor(ms / DAY) + '일';
}
function clone(o) { return JSON.parse(JSON.stringify(o)); }

/* ───────── 자료 구조 ─────────
 * doc = { v, companies[], templates[], cases[], items[], logs[], meta[] }
 * 모든 줄(record)은 id, u(고친 시각), del(지움 표시)을 가져. 기기끼리 합칠 때 줄마다 u가 큰 쪽이 이겨. */
var COLLS = ['companies', 'templates', 'cases', 'items', 'logs', 'notes', 'meta', 'people'];
var KINDS = [
  { k: 'voy', name: '주문', hint: '스팟 주문. 몇 번에 나눠 보낼지 쓰면 회차마다 따로 줄이 생겨 (회차마다 안건 · 단계 · 기록 따로)', tpl: 'tpl-order' },
  { k: 'past', name: '지난 납품 건', hint: '이미 납품한 것의 수리 · 부품 · 보증', tpl: '' },
  { k: 'new', name: '신규 업체 준비', hint: '처음 거래하는 곳', tpl: 'tpl-new' },
  { k: 'misc', name: '종합', hint: '어느 건에도 안 묶이는 일', tpl: '' },
  { k: 'lot', name: '납품 회차', hint: '주문을 나눠 보내는 한 번', tpl: 'tpl-lot', hide: 1 }
];
function kindName(k) { for (var i = 0; i < KINDS.length; i++) if (KINDS[i].k === k) return KINDS[i].name; return ''; }

function S(no, name, phase, star, note, defs) { return { id: 's' + no, no: String(no), name: name, phase: phase, star: star || '', note: note || '', defs: defs || [] }; }
function defaultTemplates() {
  var A = '팔기 전', B = '주문 받기', C = '보내기', D = '돈 받기', E = '판 다음';
  var all = [
    S(1, '잠재고객 등록', A), S(2, '영업기회', A), S(3, '사양 협의', A), S(4, '제안서', A), S(5, '원가 계산', A), S(6, '견적서 제출', A), S(7, '가격 협상', A),
    S(8, 'PO 접수', B, 'PO 접수'), S(9, '수주검토위원회', B, '', '신규 사양만 · 기존 모델이면 건너뜀'), S(10, 'SO 생성 · 수주보고', B, '수주보고'),
    S(11, '출하 준비', C), S(12, '수출 서류 (CI · P/L)', C), S(13, '선적', C, 'B/L 선적일'), S(14, '도착 · 통관 · 인수', C, 'POD'),
    S(15, '매출 확정', D, '매출 확정'), S(16, '입금 · 반제', D, '입금'),
    S(17, '설치 · 가동', E, 'FAT'), S(18, '수리 · 부품 · 재주문', E)
  ];
  function pick(a, b) { return clone(all.filter(function (s) { return +s.no >= a && +s.no <= b; })); }
  return [
    { id: 'tpl-order', u: 0, name: '주문 받기까지', order: 1, steps: pick(3, 10) },
    { id: 'tpl-lot', u: 0, name: '납품 회차', order: 2, steps: pick(11, 17) },
    { id: 'tpl-voyage', u: 0, name: '장비 납품 전체 (한 줄로)', order: 3, steps: pick(3, 18) },
    { id: 'tpl-po', u: 0, name: '유상 부품 PO', order: 2, steps: pick(6, 16) },
    { id: 'tpl-warranty', u: 0, name: '무상 보증 고장', order: 3, steps: pick(18, 18) },
    { id: 'tpl-new', u: 0, name: '신규 업체 준비', order: 4, steps: pick(1, 2) }
  ];
}
function emptyDoc() {
  return { v: 1, companies: [], templates: defaultTemplates(), cases: [], items: [], logs: [], notes: [], meta: [{ id: 'meta', u: 0, ownDomains: '', lastExport: 0 }], people: [] };
}
function normDoc(d) {
  var o = { v: 1 };
  COLLS.forEach(function (c) { o[c] = Array.isArray(d && d[c]) ? d[c].filter(function (r) { return r && typeof r.id === 'string'; }) : []; });
  var out = mergeDocs(emptyDoc(), o);
  out.templates.forEach(function (t) { if (t.name === '항차 (장비 납품)' || t.name === '주문 (장비 납품)') t.name = '장비 납품 전체 (한 줄로)'; });
  return out;
}
/* 줄 단위로 합치기: 같은 id면 u가 큰 쪽. 같으면 a(이 기기) 것. */
function mergeDocs(a, b) {
  var out = { v: 1 };
  COLLS.forEach(function (c) {
    var m = {}, order = [];
    (a[c] || []).forEach(function (r) { m[r.id] = r; order.push(r.id); });
    (b[c] || []).forEach(function (r) {
      if (!m[r.id]) { m[r.id] = r; order.push(r.id); }
      else if ((r.u || 0) > (m[r.id].u || 0)) m[r.id] = r;
    });
    out[c] = order.map(function (id) { return m[id]; });
  });
  return out;
}
function sameDoc(a, b) {
  return COLLS.every(function (c) {
    if ((a[c] || []).length !== (b[c] || []).length) return false;
    var m = {}; (b[c] || []).forEach(function (r) { m[r.id] = r.u || 0; });
    return (a[c] || []).every(function (r) { return m[r.id] === (r.u || 0); });
  });
}
/* 지운 지 90일 넘은 줄은 치움 */
function purge(d) {
  var lim = now() - 90 * DAY;
  COLLS.forEach(function (c) { d[c] = d[c].filter(function (r) { return !(r.del && (r.u || 0) < lim); }); });
}

/* ───────── 지금 자료 + 찾기 ───────── */
var doc = emptyDoc();
var IX = {};
function reindex() {
  IX = { company: {}, tpl: {}, cs: {}, item: {}, itemsBy: {}, logsBy: {}, note: {}, person: {} };
  (doc.people || []).forEach(function (r) { if (!r.del) IX.person[r.id] = r; });
  doc.companies.forEach(function (r) { if (!r.del) IX.company[r.id] = r; });
  doc.templates.forEach(function (r) { if (!r.del) IX.tpl[r.id] = r; });
  doc.cases.forEach(function (r) { if (!r.del && IX.company[r.companyId]) IX.cs[r.id] = r; });
  doc.items.forEach(function (r) { if (!r.del && IX.cs[r.caseId]) { IX.item[r.id] = r; (IX.itemsBy[r.caseId] = IX.itemsBy[r.caseId] || []).push(r); } });
  doc.logs.forEach(function (r) { if (!r.del && IX.cs[r.caseId]) (IX.logsBy[r.caseId] = IX.logsBy[r.caseId] || []).push(r); });
  IX.kids = {};
  doc.items.forEach(function (r) { if (IX.item[r.id]) predIds(r).forEach(function (pid) { if (IX.item[pid] && IX.item[pid].caseId === r.caseId) (IX.kids[pid] = IX.kids[pid] || []).push(r.id); }); });
  doc.notes.forEach(function (r) { if (!r.del && IX.cs[r.caseId]) IX.note[r.id] = r; });
}
/* 앞 줄: it.ref(첫 앞 줄) + it.also(같은 줄로 모이는 다른 앞 줄들). 내 차례 여러 개 → 답 기다림 하나 가능 */
function predIds(it) { var a = []; if (it.ref) a.push(it.ref); (Array.isArray(it.also) ? it.also : []).forEach(function (x) { if (x && a.indexOf(x) < 0) a.push(x); }); return a; }
function hasPred(it, id) { return predIds(it).indexOf(id) >= 0; }
function dropPred(it, id) { if (it.ref === id) { var al = Array.isArray(it.also) ? it.also.filter(function (x) { return x !== id; }) : []; it.ref = al.shift() || ''; it.also = al; } else if (Array.isArray(it.also)) it.also = it.also.filter(function (x) { return x !== id; }); }
function addPred(it, id) { if (hasPred(it, id)) return; if (!it.ref) it.ref = id; else it.also = (Array.isArray(it.also) ? it.also : []).concat([id]); }
function meta() { return doc.meta.filter(function (r) { return r.id === 'meta'; })[0] || (doc.meta.push({ id: 'meta', u: 0, ownDomains: '', lastExport: 0 }), doc.meta[doc.meta.length - 1]); }
function companies() { return Object.keys(IX.company).map(function (k) { return IX.company[k]; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name); }); }
function templates() { return Object.keys(IX.tpl).map(function (k) { return IX.tpl[k]; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); }); }
var KORD = { voy: 0, lot: 0, 'new': 1, past: 2, misc: 3 };
function casesOf(companyId, closed) {
  var all = Object.keys(IX.cs).map(function (k) { return IX.cs[k]; }).filter(function (c) { return c.companyId === companyId && !!c.closed === !!closed; });
  var srt = function (a, b) { return (a.order || 0) - (b.order || 0) || (a.c || 0) - (b.c || 0); };   // 손으로 끌어 정한 순서(order) 그대로
  var tops = all.filter(function (c) { return !isLot(c) || !parentOf(c) || parentOf(c).companyId !== companyId; }).sort(srt), out = [];
  tops.forEach(function (c) { out.push(c); all.filter(function (x) { return isLot(x) && x.parent === c.id && tops.indexOf(x) < 0; }).sort(srt).forEach(function (x) { out.push(x); }); });
  all.forEach(function (x) { if (out.indexOf(x) < 0) out.push(x); });   // 주문은 접혔는데 회차만 열려 있는 경우 등
  return out;
}
function allCases(closed) { var out = []; companies().forEach(function (co) { out = out.concat(casesOf(co.id, closed)); }); return out; }
function itemsOf(caseId) { return IX.itemsBy[caseId] || []; }
function logsOf(caseId) { return IX.logsBy[caseId] || []; }
function put(coll, rec) {
  rec.u = now();
  var arr = doc[coll];
  for (var i = 0; i < arr.length; i++) if (arr[i].id === rec.id) { arr[i] = rec; return rec; }
  arr.push(rec); return rec;
}
function touch(coll, rec) { return put(coll, rec); }

/* ───────── 단계 ───────── */
function curStep(c) { var s = c.steps || []; for (var i = 0; i < s.length; i++) if (s[i].st === 'doing') return s[i]; return null; }
function stepById(c, id) { var s = c.steps || []; for (var i = 0; i < s.length; i++) if (s[i].id === id) return s[i]; return null; }
function nextTodo(c, from) {
  var s = c.steps || [], i = from ? s.indexOf(from) + 1 : 0;
  for (; i < s.length; i++) if (s[i].st === 'todo') return s[i];
  return null;
}
function stageState(c) {   // 'none'(단계 없음) | 'doing' | 'unknown'(시작 전·확인 필요) | 'next'(다음 고르기) | 'end'
  var s = c.steps || [];
  if (!s.length) return 'none';
  if (curStep(c)) return 'doing';
  var any = s.some(function (x) { return x.st === 'done' || x.st === 'skip'; });
  if (!any) return 'unknown';
  return s.every(function (x) { return x.st === 'done' || x.st === 'skip'; }) ? 'end' : 'next';
}
function stepsFromTpl(tpl) {
  return (tpl ? tpl.steps : []).map(function (t) { return { id: uid(), tid: t.id, no: t.no, name: t.name, phase: t.phase, star: t.star, note: t.note, st: 'todo' }; });
}
/* 단계가 '진행 중'이 될 때 틀의 기본 안건을 한 번만 넣음 */
function seedDefaults(c, st) {
  if (st.seeded) return;
  st.seeded = 1;
  var tpl = IX.tpl[c.tplId]; if (!tpl) return;
  var t = tpl.steps.filter(function (x) { return x.id === st.tid; })[0];
  (t && t.defs || []).forEach(function (d) {
    put('items', { id: uid(), caseId: c.id, stepId: st.id, text: d.text, side: d.side === 'wait' ? 'wait' : 'me', who: d.who || '', due: 0, c: now(), m: now() });
  });
}
function setStep(c, st, status) {
  st.st = status;
  if (status === 'doing') seedDefaults(c, st);
  touch('cases', c);
}
function sysLog(c, st, text) { put('logs', { id: uid(), caseId: c.id, stepId: st ? st.id : '', itemId: '', t: now(), from: 'sys', text: text }); }

/* ───────── 주문 · 분할 납품 회차 ─────────
 * 주문 = kind 'voy' 건. 회차 = kind 'lot' 건(parent = 주문 id, name '1차', qty 대수, date 희망 도착일).
 * 회차는 동시에 굴러가고 메일이 많아서 전체 판에서 자기 줄(안건 · 단계 · 기록 · 노트)을 따로 가짐. */
function lotNo(i) { return (i + 1) + '차'; }
function isLot(c) { return c && c.kind === 'lot'; }
function parentOf(c) { return isLot(c) ? IX.cs[c.parent] || null : null; }
function lotsOfOrder(o) { return Object.keys(IX.cs).map(function (k) { return IX.cs[k]; }).filter(function (c) { return c.parent === o.id && isLot(c); }).sort(function (a, b) { return (a.order || 0) - (b.order || 0) || (a.c || 0) - (b.c || 0); }); }
function hasKids(c) { return !isLot(c) && lotsOfOrder(c).length > 0; }
/* 하위 건: 주문 아래 회차와 같은 방식(kind 'lot' + parent)인데 윗 건이 주문이 아닌 것. 이름은 자유(예: PO 2412) */
function isSubCase(c) { var p = parentOf(c); return !!(p && p.kind !== 'voy'); }
/* 하위 건은 자기 이름(PO 번호 등)을 앞에: 좁은 자리에서 잘려도 어느 줄인지 보이게 */
function caseTitle(c) { var p = parentOf(c); return !p ? c.name : p.kind === 'voy' ? p.name + ' ' + c.name : c.name + ' · ' + p.name; }
/* 희망 도착일: '' = 일정 확인 필요, 'YYYY-MM' = 그 달 중, 'YYYY-MM-DD' */
function parseRdd(v) {
  var m = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/.exec(v || ''); if (!m) return null;
  if (m[3]) return { t: new Date(+m[1], +m[2] - 1, +m[3]).getTime(), month: false };
  return { t: new Date(+m[1], +m[2], 0).getTime(), month: true, m: +m[2] };
}
/* 출하일(우리, c.ship)과 반입일(고객사, c.date). 반입이 출하보다 빠르거나 같으면 날짜가 꼬인 것 */
function dateClash(c) { var a = parseRdd(c.ship), b = parseRdd(c.date); return !!(a && b && !a.month && !b.month && d0(b.t) <= d0(a.t)); }
function passedStep(c, no) { var cur = curStep(c); return stageState(c) === 'end' || !!(cur && +cur.no > no) || (c.steps || []).some(function (s) { return s.no === String(no) && s.st === 'done'; }); }
function shipDone(c) { return passedStep(c, 13); }      // 선적 끝
function arrivedDone(c) { return passedStep(c, 14); }   // 도착 · 인수 끝
/* 운송 방식: c.mode 'air'(항공) | 'sea'(해운) | ''. 반입일은 고객이 정한 고정값, 출하일은 방식마다 걸리는 날(설정)만큼 앞으로.
 * 출하일을 손으로 고치면 shipAuto=0 이 되어 그 값을 지킴. dk = 반입일 키('date' 또는 대화창의 'rdd') */
var MODES = [['air', '항공'], ['sea', '해운']];
function modeName(m) { return m === 'air' ? '항공' : m === 'sea' ? '해운' : ''; }
function leadDays(mode) { var m = meta(), v = mode === 'air' ? m.leadAir : mode === 'sea' ? m.leadSea : ''; v = parseInt(v, 10); return v >= 0 ? v : null; }
function autoShip(o, dk) {
  if (o.ship && !o.shipAuto) return false;
  var L = leadDays(o.mode), r = parseRdd(o[dk]);
  if (L == null || !r || r.month) return false;
  var t = r.t - L * DAY; o.ship = ymd(t); o.shipAuto = 1; return true;
}
function rddLabel(v, short) { var r = parseRdd(v); if (!r) return '일정 확인 필요'; return r.month ? r.m + '월 중' : short ? fmtMD(r.t) : fmtFull(r.t); }
/* 날짜 드롭다운(년 · 월 · 일). 월에서 '일정 확인 필요'를 고르면 날짜가 비어. key는 CHG.dsel이 값을 넣을 곳 */
function dateSelHtml(v, attrs, big) {
  var m = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/.exec(v || ''), y = m ? +m[1] : 0, mo = m ? +m[2] : 0, d = m && m[3] ? +m[3] : 0;
  var ny = new Date().getFullYear(), ys = []; for (var i = ny - 1; i <= ny + 3; i++) ys.push(i); if (y && ys.indexOf(y) < 0) ys.push(y);
  var dim = mo ? new Date(y || ny, mo, 0).getDate() : 31, cls = 'inp sel' + (big ? ' lg' : '');
  var S = function (part, opts, val, lab) { return '<select class="' + cls + ' ds-' + part + '" data-c="dsel" data-part="' + part + '" aria-label="' + lab + '"' + (!mo && part !== 'm' ? ' disabled' : '') + '>' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(val) === String(o[0]) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; };
  var mos = [['', '일정 확인 필요']]; for (var k = 1; k <= 12; k++) mos.push([k, k + '월']);
  var ds = [['', '일 미정']]; for (var j = 1; j <= dim; j++) ds.push([j, j + '일']);
  return '<span class="dsel" data-a="noop" ' + attrs + '>' + S('y', ys.map(function (x) { return [x, x + '년']; }), y || ny, '년') + S('m', mos, mo || '', '월') + S('d', ds, d || '', '일') + '</span>';
}
function dselValue(box) {
  var g = function (p) { var e = box.querySelector('.ds-' + p); return e ? e.value : ''; };
  var mo = +g('m'); if (!mo) return '';
  var y = +g('y') || new Date().getFullYear(), d = +g('d'), dim = new Date(y, mo, 0).getDate(); if (d > dim) d = dim;
  return y + '-' + p2(mo) + (d ? '-' + p2(d) : '');
}
function splitQty(total, n) {
  total = Math.max(0, parseInt(total, 10) || 0); n = Math.max(1, Math.min(20, parseInt(n, 10) || 1));
  var b = Math.floor(total / n), r = total - b * n, out = [];
  for (var i = 0; i < n; i++) out.push(total ? b + (i < r ? 1 : 0) : '');
  return out;
}

/* ───────── 안건 ───────── */
function isEsc(it) { return it.side === 'wait' && it.due && now() > it.due; }          // 기다리던 답이 기한을 넘김 → 내 차례로 넘어옴
function isLate(it) { return it.side !== 'done' && it.due && now() > it.due; }
function showSide(it) { return it.side === 'done' ? 'done' : (it.side === 'me' || isEsc(it)) ? 'me' : 'wait'; }
/* 칸: 'me'(내 차례) | 'cu'(고객 회신 대기) | 'in'(내부 회신 대기).
 * 누구 답인지 안 정한 옛 줄(it.who 빔)은 글을 보고 어림함: '내부'나 직함이 있으면 내부, 아니면 고객. 줄의 고객 / 내부 단추로 확정 */
function guessWho(it) { return /내부|차장|부장|과장|대리(?!점)|팀장|주임|상무|전무|실장|본부장/.test(it.text || '') ? 'in' : 'cu'; }
function whoOf(it) { return it.who === 'in' || it.who === 'cu' ? it.who : guessWho(it); }
function colKey(it) { var s = showSide(it); if (s === 'done') return it.prev === 'wait' ? whoOf(it) : 'me'; return s === 'me' ? 'me' : whoOf(it); }
function afterWord(it) { return it.after === 'call' ? '전화하기' : it.after === 'mail' ? '재촉 메일 보내기' : it.after ? it.after : '확인하기'; }
function retryWord(it) { return it.after === 'call' ? '전화함, 다시 기다림' : it.after === 'mail' ? '재촉함, 다시 기다림' : '다시 기다림'; }
function itemText(it) { return isEsc(it) ? afterWord(it) + ' · ' + it.text + ' 답 없음' : it.text; }
function dueFromKind(k) {
  var n = now();
  if (k === '1h') return { due: n + HOUR, day: 0 };
  if (k === 'today') return { due: endOfDay(n), day: 1 };
  if (k === 'tomorrow') return { due: endOfDay(n + DAY), day: 1 };
  if (k === '3d') return { due: endOfDay(n + 3 * DAY), day: 1 };
  return { due: 0, day: 0 };
}
/* 기한 딱지: {label, cls} 또는 null */
function dueChip(it) {
  var n = now();
  if (it.side === 'done') return null;
  if (!it.due) {
    if (it.side === 'wait') { var q = Math.floor((n - (it.m || it.c || n)) / DAY); if (q >= 3) return { label: q + '일째 조용함', cls: '' }; }
    return null;
  }
  var wait = it.side === 'wait';
  if (n > it.due) return { label: (it.day ? dayDiff(n, it.due) + '일' : agoText(n - it.due)) + ' 지남', cls: 'red' };
  var dd = dayDiff(it.due, n), tm = it.day ? '' : ' ' + fmtHM(it.due), suf = wait ? '까지' : '';
  if (dd === 0) return { label: '오늘' + tm + suf, cls: 'amber' };
  if (dd === 1) return { label: '내일' + tm + suf, cls: wait ? 'line' : 'amber' };
  return { label: fmtMD(it.due) + tm + suf, cls: 'line' };
}
/* 손으로 끌어 정한 순서: it.ord(그 칸 안 순번) + it.os(그 순번을 정한 칸). 칸이 바뀌면 순번은 안 씀 */
function ordOf(it) { var k = colKey(it); return it.ord != null && (it.os === k || (it.os === 'wait' && k !== 'me' && showSide(it) === 'wait')) ? it.ord : null; }   // os 'wait' = 칸을 나누기 전에 정한 순서
function sortItems(a) {
  return a.slice().sort(function (x, y) {
    var ox = ordOf(x), oy = ordOf(y);
    if (ox != null && oy != null && ox !== oy) return ox - oy;
    if ((ox != null) !== (oy != null)) return ox != null ? -1 : 1;
    var lx = isLate(x) ? 0 : 1, ly = isLate(y) ? 0 : 1;
    if (lx !== ly) return lx - ly;
    var dx = x.due || 9e15, dy = y.due || 9e15;
    if (dx !== dy) return dx - dy;
    return (x.c || 0) - (y.c || 0);
  });
}
function caseItems(caseId) {
  var me = [], wait = [], done = [];
  itemsOf(caseId).forEach(function (it) { var s = showSide(it); (s === 'me' ? me : s === 'wait' ? wait : done).push(it); });
  done.sort(function (a, b) { return (b.doneAt || 0) - (a.doneAt || 0); });
  var W = function (a, k) { return a.filter(function (i) { return whoOf(i) === k; }); };
  var o = { me: sortItems(me), wait: sortItems(wait), done: done, meDone: done.filter(function (i) { return i.prev !== 'wait'; }), waitDone: done.filter(function (i) { return i.prev === 'wait'; }) };
  o.cu = W(o.wait, 'cu'); o.inn = W(o.wait, 'in'); o.cuDone = W(o.waitDone, 'cu'); o.inDone = W(o.waitDone, 'in');
  return o;
}
/* ───────── 고정 메모: 건마다 '이름: 값' 줄 (ETA · 품번 · 담당자처럼 종류가 그때그때 다른 것). c.facts = [{id, k, v}] ───────── */
function factsOf(c) { return Array.isArray(c && c.facts) ? c.facts.filter(function (f) { return f && f.id && ((f.k || '').trim() || (f.v || '').trim()); }) : []; }
var FACT_DEF = ['ETA', '품번', '담당자', 'END USER'];
/* END USER: 고정 메모에 'END USER: 이름'으로 적은 것. 적혀 있으면 그 건에서 업체는 AGENT(중간 상대)라는 뜻 */
function isEuKey(k) { return /^(end[\s-]*user|엔드\s*유저|최종\s*고객)$/i.test((k || '').trim()); }
function euOf(c) { var f = factsOf(c).filter(function (x) { return isEuKey(x.k) && (x.v || '').trim(); })[0]; return f ? f.v.trim() : ''; }
function factLabels() {
  var n = {}, out;
  Object.keys(IX.cs).forEach(function (k) { factsOf(IX.cs[k]).forEach(function (f) { var kk = (f.k || '').trim(); if (kk) n[kk] = (n[kk] || 0) + 1; }); });
  out = Object.keys(n).sort(function (a, b) { return n[b] - n[a] || a.localeCompare(b); });
  FACT_DEF.forEach(function (d) { if (out.indexOf(d) < 0) out.push(d); });
  return out.slice(0, 6);
}
/* "ETA: 1/18" → {k:'ETA', v:'1/18'}. 써 본 이름으로 시작하면 콜론 없이도 나눔. 못 나누면 이름 없는 메모 */
function parseFact(t) {
  t = String(t || '').replace(/\s+/g, ' ').trim(); if (!t) return null;
  var m = /^([^:：]{1,16})[:：]\s*(.*)$/.exec(t);
  if (m && !/^\d+$/.test(m[1].trim()) && !/^\/\//.test(m[2])) return { k: m[1].trim(), v: m[2].trim() };
  var ls = factLabels().sort(function (a, b) { return b.length - a.length; });
  for (var i = 0; i < ls.length; i++) if (t.length > ls[i].length + 1 && t.slice(0, ls[i].length).toLowerCase() === ls[i].toLowerCase() && t.charAt(ls[i].length) === ' ') return { k: ls[i], v: t.slice(ls[i].length + 1).trim() };
  return { k: '', v: t };
}
function isDim(c, ci) { return stageState(c) !== 'doing' && !ci.me.length && !ci.wait.length; }

/* 글에서 날짜·시간 읽기: "수주검토 회의 내일 10:30" → {text:'수주검토 회의', due, day} */
function parseDue(text) {
  var n = now(), t = text, date = null, time = null, m;
  m = /(^|\s)(오늘|내일|모레)(?=\s|$)/.exec(t);
  if (m) { date = d0(n) + { '오늘': 0, '내일': 1, '모레': 2 }[m[2]] * DAY; t = t.replace(m[0], ' '); }
  else {
    m = /(^|\s)(\d{1,2})\/(\d{1,2})(?=\s|$)/.exec(t) || /(^|\s)(\d{1,2})월\s?(\d{1,2})일(?=\s|$)/.exec(t);
    if (m && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31) {
      var d = new Date(n); d.setHours(0, 0, 0, 0); d.setMonth(+m[2] - 1, +m[3]);
      if (d.getTime() < d0(n) - 180 * DAY) d.setFullYear(d.getFullYear() + 1);
      date = d.getTime(); t = t.replace(m[0], ' ');
    }
  }
  m = /(^|\s)(오전|오후)?\s?(\d{1,2}):(\d{2})(?=\s|$)/.exec(t) || /(^|\s)(오전|오후)?\s?(\d{1,2})시(?:\s?(\d{1,2})분)?(?=\s|$)/.exec(t);
  if (m && +m[3] <= 24 && (+m[4] || 0) < 60) {
    var h = +m[3]; if (m[2] === '오후' && h < 12) h += 12; if (m[2] === '오전' && h === 12) h = 0;
    time = h * HOUR + (+m[4] || 0) * MIN; t = t.replace(m[0], ' ');
  }
  if (date == null && time == null) return null;
  t = t.replace(/\s+/g, ' ').trim();
  if (!t) return null;
  if (time == null) return { text: t, due: endOfDay(date), day: 1 };
  return { text: t, due: (date == null ? d0(n) : date) + time, day: 0 };
}
function dueLabel(due, day) { return day ? dayWord(due) : fmtWhen(due); }

/* ───────── 틀을 고쳤을 때 건에 반영 ───────── */
function usedRecords(c, stepId) {
  return itemsOf(c.id).some(function (i) { return i.stepId === stepId; }) || logsOf(c.id).some(function (l) { return l.stepId === stepId && l.from !== 'sys'; });
}
function applyTemplate(tpl, oldSteps) {
  var oldIds = {}; oldSteps.forEach(function (s) { oldIds[s.id] = 1; });
  var newIdx = {}; tpl.steps.forEach(function (s, i) { newIdx[s.id] = i; });
  Object.keys(IX.cs).forEach(function (k) {
    var c = IX.cs[k]; if (c.tplId !== tpl.id) return;
    var by = {}; c.steps.forEach(function (s) { if (s.tid) by[s.tid] = s; });
    // 틀 순서에서 가장 뒤에 있는 '지나간' 단계 위치
    var passed = -1; tpl.steps.forEach(function (t, i) { var s = by[t.id]; if (s && (s.st === 'done' || s.st === 'doing')) passed = i; });
    var out = tpl.steps.map(function (t, i) {
      var s = by[t.id];
      if (s) { if (!s.own) { s.no = t.no; s.name = t.name; s.phase = t.phase; s.star = t.star; s.note = t.note; } delete s.orphan; return s; }
      var st = 'todo';
      if (t.splitFrom && by[t.splitFrom]) { var o = by[t.splitFrom].st; st = (o === 'done' || o === 'skip') ? o : 'todo'; }
      else if (i < passed) st = 'skip';
      return { id: uid(), tid: t.id, no: t.no, name: t.name, phase: t.phase, star: t.star, note: t.note, st: st };
    });
    // 이 건에만 있던 단계와, 틀에서 빠졌지만 기록이 붙은 단계는 앞 이웃 뒤에 남김
    var prev = null;
    c.steps.forEach(function (s) {
      var linked = s.tid && newIdx[s.tid] != null;
      if (linked) { prev = s; return; }
      var gone = s.tid && oldIds[s.tid];
      if (gone) { if (!(usedRecords(c, s.id) || s.st === 'done' || s.st === 'doing')) return; s.orphan = 1; }
      var at = prev ? out.indexOf(prev) + 1 : 0;
      out.splice(at, 0, s); prev = s;
    });
    c.steps = out; touch('cases', c);
  });
}

/* ───────── 이 기기 저장소 ───────── */
function lsGet(k, def) { try { var v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

var mode = lsGet('hc_mode', '');            // 'google' | 'local' | ''
var auth = lsGet('hc_auth', {}) || {};      // {token, exp, email, sub, scope, fail}
var syncInfo = {};                          // {fileId, rev, dirty}
var SY = { state: 'off', at: 0, msg: '' };  // 화면에 보이는 저장 상태
var saveFail = false;
function who() { return mode === 'google' && auth.sub ? auth.sub : 'local'; }
function docKey() { return 'hc_doc:' + who(); }
function loadLocal() {
  doc = normDoc(lsGet(docKey(), null));
  syncInfo = mode === 'google' && auth.sub ? (lsGet('hc_sync:' + auth.sub, {}) || {}) : {};
  reindex();
}
function saveSyncInfo() { if (mode === 'google' && auth.sub) lsSet('hc_sync:' + auth.sub, syncInfo); }
var mutSeq = 0;
function persist() {
  mutSeq++;
  saveFail = !lsSet(docKey(), doc);
  if (mode === 'google') { syncInfo.dirty = true; saveSyncInfo(); syncSoon(1500); }
}

/* ───────── 되돌리기 ───────── */
var undoStack = [], redoStack = [];
function snapshot() { undoStack.push(JSON.stringify(doc)); if (undoStack.length > 30) undoStack.shift(); redoStack = []; }
function undo() {
  var s = undoStack.pop(); if (!s) return false;
  redoStack.push(JSON.stringify(doc)); restoreDoc(s); return true;
}
function redo() {
  var s = redoStack.pop(); if (!s) return false;
  undoStack.push(JSON.stringify(doc)); restoreDoc(s); return true;
}
function restoreDoc(s) {
  var prev = JSON.parse(s), t = now();
  COLLS.forEach(function (c) {
    var pm = {}; prev[c].forEach(function (r) { pm[r.id] = r; });
    var cm = {}; doc[c].forEach(function (r) { cm[r.id] = r; });
    var out = prev[c].map(function (r) { var cur = cm[r.id]; if (!cur || JSON.stringify(cur) !== JSON.stringify(r)) { r.u = t; } return r; });
    doc[c].forEach(function (r) { if (!pm[r.id]) { r.del = 1; r.u = t; out.push(r); } });
    doc[c] = out;
  });
  reindex(); persist();
}
/* 자료를 바꾸는 모든 일은 여기로: change(function(){...}, '되돌릴 때 보일 말') */
function change(fn, label) {
  snapshot();
  fn();
  reindex(); persist();
  if (label) toast(label, true);
  render();
}

/* ───────── 구글 로그인 (주소 이동 방식, 고정비 달력과 같음) ───────── */
var APP_URL = location.origin + location.pathname.replace(/index\.html$/, '');
var SCOPES = 'https://www.googleapis.com/auth/drive.appdata https://www.googleapis.com/auth/userinfo.email';
var NEED_SCOPE = 'auth/drive.appdata';
function tokenOk() { return !!auth.token && now() < (auth.exp || 0) - 60000; }
function saveAuth() { lsSet('hc_auth', auth); }
function authGo(prompt, hint, mark) {
  var st = uid() + Math.random().toString(36).slice(2);
  try { sessionStorage.setItem('hc_state', st); } catch (e) {}
  lsSet('hc_ost', { s: st, m: mark || prompt, t: Date.now() });
  var q = { client_id: CFG.clientId, redirect_uri: APP_URL, response_type: 'token', scope: SCOPES, include_granted_scopes: 'true', state: st };
  if (prompt) q.prompt = prompt;
  if (hint) q.login_hint = hint;
  location.replace('https://accounts.google.com/o/oauth2/v2/auth?' + Object.keys(q).map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&'));
}
function login() { lsSet('hc_mode_from', mode); authGo('select_account', '', 'login'); }
function relogin() { authGo(auth.fail === 'scope' ? 'consent' : '', auth.email || '', 'login'); }
function trySilent() {
  if (document.hidden || ui.modal || typing()) return false;
  var last = lsGet('hc_silent_at', 0);
  if (Date.now() - last < 5 * MIN) return false;
  lsSet('hc_silent_at', Date.now());
  saveUi();
  authGo('none', auth.email || '', 'none');
  return true;
}
function logout() {
  var t = auth.token;
  if (auth.sub && !syncInfo.dirty) { lsDel('hc_doc:' + auth.sub); lsDel('hc_sync:' + auth.sub); }
  auth = {}; saveAuth(); mode = ''; lsSet('hc_mode', '');
  if (t) { try { fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(t), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }).catch(function () {}); } catch (e) {} }
  undoStack = []; redoStack = []; loadLocal(); ui.sel = ''; SY.state = 'off'; render();
}
/* 구글에서 돌아왔을 때 (#access_token=… 또는 #error=…) */
function authReturn() {
  if (!/(^|[#&])(access_token|error)=/.test(location.hash)) return null;
  var h = {};
  location.hash.slice(1).split('&').forEach(function (p) { var i = p.indexOf('='); if (i > 0) h[decodeURIComponent(p.slice(0, i))] = decodeURIComponent(p.slice(i + 1).replace(/\+/g, ' ')); });
  history.replaceState(null, '', location.pathname + location.search);
  var st = null; try { st = sessionStorage.getItem('hc_state'); sessionStorage.removeItem('hc_state'); } catch (e) {}
  var ost = lsGet('hc_ost', null); lsDel('hc_ost');
  if (ost && !(ost.s && Date.now() - ost.t < 10 * MIN)) ost = null;
  var okState = h.state && ((st && h.state === st) || (ost && h.state === ost.s));
  if (!okState) return { error: 'state' };
  h.mark = ost ? ost.m : '';
  return h;
}
function userinfo() {
  return fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + auth.token } })
    .then(function (r) { if (!r.ok) throw { status: r.status }; return r.json(); });
}

/* ───────── 구글 드라이브 (숨은 앱 폴더의 파일 하나) ───────── */
var FILE_NAME = 'hangcha.json';
var DRIVE = 'https://www.googleapis.com/drive/v3/files';
var UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
function gapi(url, opt) {
  opt = opt || {};
  opt.headers = opt.headers || {};
  opt.headers.Authorization = 'Bearer ' + auth.token;
  return fetch(url, opt).then(function (r) {
    if (r.ok) return r.status === 204 ? null : r.json();
    return r.text().then(function (t) {
      var j = null; try { j = JSON.parse(t); } catch (e) {}
      var reason = '', msg = '';
      try { reason = (j.error.errors && j.error.errors[0] && j.error.errors[0].reason) || j.error.status || ''; msg = j.error.message || ''; } catch (e) {}
      throw { status: r.status, reason: reason, msg: msg };
    });
  }, function () { throw { net: true }; });
}
function multipart(metaObj, content) {
  var b = 'hc' + uid();
  return {
    type: 'multipart/related; boundary=' + b,
    body: '--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(metaObj) + '\r\n--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + content + '\r\n--' + b + '--'
  };
}
function driveList() {
  return gapi(DRIVE + '?spaces=appDataFolder&pageSize=20&orderBy=createdTime&fields=' + encodeURIComponent('files(id,name,appProperties,createdTime)') + '&q=' + encodeURIComponent("name = '" + FILE_NAME + "' and trashed = false"))
    .then(function (j) { return j.files || []; });
}
function driveRead(id) { return gapi(DRIVE + '/' + id + '?alt=media'); }
function driveMeta(id) { return gapi(DRIVE + '/' + id + '?fields=id,appProperties,trashed'); }
function driveCreate(d, rev) {
  var m = multipart({ name: FILE_NAME, parents: ['appDataFolder'], appProperties: { rev: String(rev) } }, JSON.stringify(d));
  return gapi(UPLOAD + '?uploadType=multipart&fields=id,appProperties', { method: 'POST', headers: { 'Content-Type': m.type }, body: m.body });
}
function driveWrite(id, d, rev) {
  var m = multipart({ appProperties: { rev: String(rev) } }, JSON.stringify(d));
  return gapi(UPLOAD + '/' + id + '?uploadType=multipart&fields=id,appProperties', { method: 'PATCH', headers: { 'Content-Type': m.type }, body: m.body });
}
function driveDelete(id) { return gapi(DRIVE + '/' + id, { method: 'DELETE' }); }

var syncBusy = false, syncAgain = false, syncTimer = 0, lastPull = 0, backoff = 0;
function syncSoon(ms) { clearTimeout(syncTimer); syncTimer = setTimeout(syncNow, ms == null ? 0 : ms); }
function setSY(state, msg) { var was = SY.state; SY.state = state; SY.msg = msg || ''; if (state === 'ok') SY.at = now(); paintSync(); if (was !== state && (/^(auth|noapi|err)$/.test(state) || /^(auth|noapi|err)$/.test(was))) later(); }   // 위 알림 띠가 바뀌면 화면도 다시 그림
/* 받은 자료를 지금 자료에 합침. 화면이 바뀌면 true */
function absorb(remote) {
  var merged = mergeDocs(doc, normDoc(remote));
  var changed = !sameDoc(merged, doc);
  if (changed) { doc = merged; reindex(); lsSet(docKey(), doc); undoStack = []; redoStack = []; }
  return changed;
}
function syncNow() {
  if (mode !== 'google' || !auth.sub) return;
  if (syncBusy) { syncAgain = true; return; }
  if (!tokenOk()) {
    if (auth.fail) { setSY('auth'); return; }
    if (!trySilent()) setSY(syncInfo.dirty ? 'wait' : SY.state === 'off' ? 'wait' : SY.state);
    return;
  }
  syncBusy = true; syncAgain = false;
  if (syncInfo.dirty) setSY('busy');
  var seq = mutSeq, redraw = false, sub = auth.sub;
  var p = syncInfo.fileId
    ? driveMeta(syncInfo.fileId).then(function (m) { if (m.trashed) throw { status: 404 }; return [m]; })
        .catch(function (e) { if (e.status === 404) { syncInfo.fileId = ''; syncInfo.rev = 0; return driveList(); } throw e; })
    : driveList();
  p.then(function (files) {
    if (auth.sub !== sub) throw { stale: true };
    if (!files.length) {
      purge(doc);
      return driveCreate(doc, 1).then(function (f) { syncInfo.fileId = f.id; syncInfo.rev = 1; });
    }
    var main = files[0], extra = files.slice(1);
    var rrev = Number(main.appProperties && main.appProperties.rev) || 0;
    var needRead = syncInfo.fileId !== main.id || rrev !== syncInfo.rev || extra.length;
    var chain = Promise.resolve();
    if (needRead) {
      [main].concat(extra).forEach(function (f) {
        chain = chain.then(function () { return driveRead(f.id); }).then(function (remote) { if (absorb(remote)) redraw = true; });
      });
      if (extra.length) chain = chain.then(function () { syncInfo.dirty = true; });
    }
    return chain.then(function () {
      if (auth.sub !== sub) throw { stale: true };
      syncInfo.fileId = main.id;
      if (!syncInfo.dirty && !redraw) { syncInfo.rev = rrev; return; }
      // 이 기기에만 있는 줄이 있을 때만 올림
      if (!syncInfo.dirty && needRead) { syncInfo.rev = rrev; return; }
      purge(doc);
      return driveWrite(main.id, doc, rrev + 1).then(function () {
        syncInfo.rev = rrev + 1;
        return Promise.all(extra.map(function (f) { return driveDelete(f.id).catch(function () {}); }));
      });
    });
  }).then(function () {
    if (seq === mutSeq) syncInfo.dirty = false;
    saveSyncInfo(); lastPull = now(); backoff = 0;
    syncBusy = false; setSY('ok');
    if (redraw) { if (typing()) pendingRender = true; else render(); }
    if (syncAgain || syncInfo.dirty) syncSoon(800);
    if (lsGet('hc_adopt', 0)) offerAdopt();
  }).catch(function (e) {
    syncBusy = false; saveSyncInfo();
    if (e && e.stale) return;
    if (e && e.net) { setSY('wait', '인터넷 연결을 기다리는 중'); backoff = Math.min((backoff || 15000) * 2, 5 * MIN); syncSoon(backoff); return; }
    if (e && e.status === 401) { auth.token = ''; saveAuth(); if (!trySilent()) setSY('wait'); return; }
    if (e && e.status === 403 && /accessNotConfigured|SERVICE_DISABLED/i.test(e.reason + ' ' + e.msg) || (e && /has not been used|is disabled/i.test(e.msg || ''))) { setSY('noapi'); render(); return; }
    if (e && e.status === 403 && /insufficient|scope/i.test(e.reason + ' ' + e.msg)) { auth.fail = 'scope'; saveAuth(); setSY('auth'); render(); return; }
    if (e && (e.status === 429 || e.status >= 500 || e.status === 403)) { setSY('wait', '구글이 잠깐 바빠. 다시 해볼게'); backoff = Math.min((backoff || 15000) * 2, 5 * MIN); syncSoon(backoff); return; }
    setSY('err', '저장 중 문제가 생겼어' + (e && e.status ? ' (' + e.status + ')' : '')); render();
  });
}
/* 로그인 없이 쓰던 자료가 이 기기에 있으면 계정 자료에 합칠지 한 번 물음 */
function offerAdopt() {
  lsDel('hc_adopt');
  var loc = lsGet('hc_doc:local', null);
  if (!loc) return;
  loc = normDoc(loc);
  var n = loc.cases.filter(function (c) { return !c.del; }).length + loc.items.filter(function (c) { return !c.del; }).length;
  if (!n) return;
  ui.modal = { type: 'adopt', n: loc.cases.filter(function (c) { return !c.del; }).length };
  render();
}
function adoptLocal() {
  var loc = normDoc(lsGet('hc_doc:local', null));
  change(function () { doc = mergeDocs(doc, loc); }, '이 PC 자료를 합쳤어');
}

/* ───────── 내보내기 · 가져오기 ───────── */
function exportFile() {
  var d = new Date(now());
  var name = 'hangcha-' + ymd(now()).replace(/-/g, '') + '-' + p2(d.getHours()) + p2(d.getMinutes()) + '.json';
  var m = meta(); m.lastExport = now(); touch('meta', m); persist();
  var blob = new Blob([JSON.stringify({ app: 'hangcha', exportedAt: now(), doc: doc }, null, 1)], { type: 'application/json' });
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast('파일로 내보냈어: ' + name); render();
}
function readImport(file, cb) {
  if (!file) return;
  if (file.size > 20 * 1024 * 1024) { cb('파일이 너무 커 (20MB 넘음)'); return; }
  var fr = new FileReader();
  fr.onload = function () {
    try {
      var j = JSON.parse(fr.result), d = j && j.doc ? j.doc : j;
      if (!d || typeof d !== 'object' || !Array.isArray(d.cases) || !Array.isArray(d.companies)) throw 0;
      cb(null, normDoc(d));
    } catch (e) { cb('승훈스 진행사항에서 내보낸 파일이 아니야'); }
  };
  fr.onerror = function () { cb('파일을 못 읽었어'); };
  fr.readAsText(file);
}
function importMerge(d) { change(function () { doc = mergeDocs(doc, d); }, '가져온 자료를 합쳤어'); }
function importReplace(d) {
  change(function () {
    var t = now();
    COLLS.forEach(function (c) {
      var keep = {}; d[c].forEach(function (r) { keep[r.id] = 1; r.u = t; });
      doc[c].forEach(function (r) { if (!keep[r.id] && !r.del && c !== 'meta') { r.del = 1; r.u = t; d[c].push(r); } });
    });
    doc = mergeDocs(emptyDoc(), d);
  }, '가져온 자료로 바꿨어');
}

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
    '<input class="inp pq" data-fk="pq" data-i="pFilter" data-e="pEnter" data-id="' + it.id + '" autocomplete="off" placeholder="이름/부서" aria-label="담당자 이름">' +
    '<div class="plist" id="plist">' + pListHtml(it, '') + '</div>' +
    (it.pid ? '<div class="prow"><button type="button" class="btn sm" data-a="pClear" data-id="' + it.id + '">담당자 빼기</button></div>' : '') + '</div>';
}
function pListHtml(it, q) {
  var ps = peopleFor(it).filter(function (p) { return pMatch(p, q); }).slice(0, 8);
  if (!ps.length) return q ? '<div class="pnone">+ ' + esc(pParse(q).name) + (pParse(q).dept ? ' · ' + esc(pParse(q).dept) : '') + '</div>' : '';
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
  return dlg('사람 목록', body || '', '<span class="sp"></span><button class="btn pri" data-a="closeModal">닫기</button>');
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

/* ───────── 건 작업판 (D안) ───────── */
function allOpen() {
  var out = [];
  allCases(false).forEach(function (c) { var co = IX.company[c.companyId], ci = caseItems(c.id); ci.me.concat(ci.wait).forEach(function (it) { out.push({ it: it, c: c, co: co }); }); });
  return out;
}
function watchBox(x) {
  var it = x.it, s = showSide(it), wait = s === 'wait';
  var when = it.due ? dueLabel(it.due, it.day) : '날짜 없음';
  var turn = isEsc(it) ? '내 차례로 넘어옴' : wait ? (whoOf(it) === 'in' ? '내부 회신 대기' : '고객 회신 대기') : '내 차례';
  return '<div class="box' + (isLate(it) ? ' late' : '') + '" data-a="itemOpen" data-id="' + it.id + '" title="' + esc(x.co.name + ' ' + caseTitle(x.c) + ' · ' + itemText(it)) + '">' +
    '<input type="checkbox" data-c="itemDone" data-id="' + it.id + '" aria-label="' + (wait ? '회신 받음' : '끝으로 표시') + '">' +
    '<span class="bb"><span class="b1">' + esc(itemText(it)) + '</span><span class="b2">' + esc(x.co.name + ' ' + caseTitle(x.c) + ' · ' + when + ' · ' + turn) + '</span></span>' + chipHtml(dueChip(it)) + '</div>';
}
/* 챙길 것: 작업판 오른쪽, 그리고 전체 판에서 건을 안 골랐을 때 오른쪽 칸 */
function watchBodyHtml(tipText) {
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
    return '<div class="wgrp"><div class="gh ' + color + '"><span>' + title + '</span>' + (hint ? '<span class="mut">' + hint + '</span>' : '') + '<span class="n">' + list.length + '</span></div>' + list.map(watchBox).join('') + '</div>';
  };
  var noNext = {}, unk = {}, nn = 0, un = 0;
  allCases(false).forEach(function (c) {
    var ci = caseItems(c.id), st = stageState(c), co = IX.company[c.companyId].name;
    if (st === 'doing' && !ci.me.length && !ci.wait.length) { (noNext[co] = noNext[co] || []).push(c); nn++; }
    if (st === 'unknown' || st === 'next') { (unk[co] = unk[co] || []).push(c); un++; }
  });
  var KV = function (map) { return Object.keys(map).map(function (k) { return '<div class="kv"><span class="k" title="' + esc(k) + '">' + esc(k) + '</span><span class="v">' + map[k].map(function (c) { return '<button class="lnk" data-a="select" data-id="' + c.id + '">' + esc(caseTitle(c)) + '</button>'; }).join(' · ') + '</span></div>'; }).join(''); };
  var dated = [], undated = [];
  allCases(false).forEach(function (c) {
    var co = IX.company[c.companyId].name;
    if (isLot(c) || (c.kind === 'voy' && !lotsOfOrder(c).length)) {
      if (stageState(c) === 'end') return;
      var rs = parseRdd(c.ship), r = parseRdd(c.date), nm = co + ' ' + caseTitle(c) + (c.qty ? ' ' + c.qty + '대' : '');
      if (rs && !shipDone(c)) dated.push({ t: rs.t, lab: rs.month ? rddLabel(c.ship) : fmtFull(rs.t), tx: nm + ' 출하' });
      if (r && !arrivedDone(c)) dated.push({ t: r.t, lab: r.month ? rddLabel(c.date) : fmtFull(r.t), tx: nm + ' 반입' + (dateClash(c) ? ' (출하보다 빠름)' : '') });
      if (!rs || !r) undated.push(nm + ' ' + (!rs && !r ? '출하 · 반입' : !rs ? '출하' : '반입'));
      return;
    }
    var t = parseYmd(c.date); if (t && d0(t) >= d0(n)) dated.push({ t: t, lab: fmtFull(t), tx: co + ' ' + c.name });
  });
  dated.sort(function (a, b) { return a.t - b.t; });
  var h = '<div class="ptool"><h2 class="pt">챙길 것</h2><span class="hint">' + (tipText || '모든 건의 안건. 여기서 바로 체크해.') + '</span></div>';
  h += G('기한 지남', 'red', late) + G('오늘 · 내일', 'amber', soon) + G('이번 주', '', week) + G('날짜 없이 기다리는 중', '', quiet, '기한 없는 답 기다림');
  if (!late.length && !soon.length && !week.length && !quiet.length) h += '<span class="none" style="padding:0">기한 붙은 안건이나 기다리는 답이 없어.</span>';
  if (nn) h += '<div class="wgrp"><div class="gh"><span>다음 안건 없음</span><span class="mut">진행 중인데 열린 안건이 없는 건</span><span class="n">' + nn + '</span></div>' + KV(noNext) + '</div>';
  if (un) h += '<div class="wgrp"><div class="gh"><span>확인 필요</span><span class="mut">지금 단계를 안 정한 건</span><span class="n">' + un + '</span></div>' + KV(unk) + '</div>';
  if (dated.length || undated.length) {
    h += '<div class="wgrp"><div class="gh"><span>다가오는 날짜</span></div>' + dated.slice(0, 12).map(function (d) { return '<div class="kv"><span class="k' + (d0(d.t) < d0(n) ? ' red' : '') + '">' + esc(d.lab) + '</span><span class="tx" title="' + esc(d.tx) + '">' + esc(d.tx) + '</span></div>'; }).join('') +
      (undated.length ? '<div class="kv"><span class="k">일정 확인 필요</span><span class="v">' + esc(undated.join(' · ')) + '</span></div>' : '') + '</div>';
  }
  return h;
}
function watchHtml() { return '<aside class="panel wwatch" data-sc="watch">' + watchBodyHtml() + '</aside>'; }
function workListHtml() {
  var h = '<section class="panel wlist"><div class="ptool"><h2 class="pt">업체별 건</h2><span class="hint">숫자가 지금 단계</span></div><div class="scroll" data-sc="wl" style="flex:1">';
  companies().forEach(function (co) {
    var cs = casesOf(co.id, false);
    h += '<div class="grp"><strong title="' + esc(co.name) + '">' + esc(co.name) + '</strong><span class="sp"></span><button class="coadd" data-a="caseNew" data-co="' + co.id + '" title="주문 · 건 추가" aria-label="' + esc(co.name) + '에 건 추가">' + ICO.plus + '</button></div>';
    cs.forEach(function (c) {
      var ci = caseItems(c.id), lateN = ci.me.concat(ci.wait).filter(isLate).length, first = ci.me[0] || ci.wait[0];
      var flag = lateN ? '<span class="chip red">지남 ' + lateN + '</span>' : (ci.me.length || ci.wait.length) ? '<span class="chip">' + (ci.me.length ? '내 차례 ' + ci.me.length : '기다림 ' + ci.wait.length) + '</span>' : '';
      h += '<button class="it' + (parentOf(c) ? ' lot' : '') + (ui.sel === c.id ? ' sel' : '') + (isDim(c, ci) ? ' dim' : '') + '" data-a="select" data-id="' + c.id + '">' + caseBadge(c, ci) +
        '<span class="i1"><span class="tx"><strong>' + esc(caseTitle(c)) + '</strong> <span class="mut s14">' + esc(caseSub(c).replace(/ · (D-\d+|D-day|도착함|날짜 미정)$/, '')) + '</span></span>' +
        '<span class="tx s14 mut">' + esc(first ? itemText(first) : '열린 안건 없음') + '</span></span>' +
        '<span class="i2">' + flag + '<span>' + ddText(c) + '</span></span></button>';
    });
  });
  var closed = allCases(true);
  h += '</div><div class="wfoot"><button class="btn txt sm" data-a="toggleClosed" style="margin-left:-10px">끝난 건 ' + closed.length + (closed.length ? ' · ' + (ui.showClosed ? '접기' : '눌러서 펼치기') : ' · 끝나면 여기로 접혀') + '</button>' +
    (ui.showClosed ? closed.map(function (c) { return '<div class="row" style="min-height:34px"><span class="tx">' + esc(IX.company[c.companyId].name + ' ' + caseTitle(c)) + '</span><button class="btn sm" data-a="caseReopen" data-id="' + c.id + '">다시 열기</button></div>'; }).join('') : '') + '</div></section>';
  return h;
}
function workCenterHtml() {
  var c = IX.cs[ui.sel];
  if (!c) return '<section class="panel wcenter" style="padding:20px"><span class="none" style="padding:0">' + (companies().length ? '왼쪽에서 건을 골라줘.' : '아직 건이 없어. 위의 건 추가로 시작해.') + '</span></section>';
  var ci = caseItems(c.id), steps = c.steps || [];
  var sel = stepById(c, ui.selStep) || curStep(c) || steps[0] || null;
  ui.selStep = sel ? sel.id : '';
  var h = '<section class="panel wcenter"><div class="whead">' + caseHeadHtml(c, true) + '</div>';
  if (steps.length) {
    var groups = [], last = null;
    steps.forEach(function (s) { if (!last || last.name !== (s.phase || '')) { last = { name: s.phase || '', steps: [] }; groups.push(last); } last.steps.push(s); });
    h += '<div class="scroll steps">' + groups.map(function (g) {
      return '<div class="col"><span class="ph">' + esc(g.name) + '</span><div style="display:flex">' + g.steps.map(function (s) {
        return '<button class="st ' + (s.st === 'done' ? 'done' : s.st === 'doing' ? 'now' : s.st === 'skip' ? 'skip' : '') + (sel && sel.id === s.id && s.st !== 'doing' ? ' pick' : '') + (hasNote(c, s.id) ? ' hasnote' : '') + '" data-a="workStep" data-id="' + s.id + '" title="' + esc(s.no + ' ' + s.name + (s.note ? ' · ' + s.note : '')) + '"' + (sel && sel.id === s.id ? ' aria-current="step"' : '') + '><span class="ci">' + esc(s.no) + '</span><span class="nmx">' + esc(s.name) + '</span></button>';
      }).join('') + '</div></div>';
    }).join('') + '</div>';
  }
  var stLabel = sel ? ({ doing: '<span class="chip blue">진행 중</span>', done: '<span class="chip green">완료</span>', skip: '<span class="chip">건너뜀</span>', todo: '<span class="chip line">안 함</span>' })[sel.st] : '';
  var stepLogs = logsOf(c.id).filter(function (l) { return l.from !== 'sys' && (!sel || l.stepId === sel.id); }).sort(function (a, b) { return b.t - a.t; });
  h += '<div class="scroll" data-sc="wc" style="flex:1;display:flex;flex-direction:column"><div class="wgrid">';
  h += '<div class="col">' + (sel ? '<div class="row"><span class="pn' + (sel.st === 'doing' ? '' : ' unk') + '">' + esc(sel.no) + '</span><strong class="st2 tx" title="' + esc(sel.name) + '">' + esc(sel.name) + '</strong>' + stLabel + '<button class="btn sm" data-a="stepPop" data-case="' + c.id + '" data-id="' + sel.id + '">상태 바꾸기</button></div>' +
    (sel.note ? '<span class="hint">' + esc(sel.note) + '</span>' : '') +
    (sel.st === 'doing' && curStep(c) === sel ? '<div class="row"><button class="btn pri" style="flex:1" data-a="stepDone" data-id="' + c.id + '">' + (nextTodo(c, sel) ? '완료하고 ' + esc(nextTodo(c, sel).no) + '번으로' : '완료') + '</button><button class="btn" data-a="stepSkip" data-id="' + c.id + '">건너뜀</button></div>' : '') : '') +
    '<div style="height:4px"></div>' + itemsSecHtml(c, ci, true) + factsSecHtml(c) + lotListHtml(c) +
    '<div class="sec wnotes"><div class="row"><div class="sh"><span>' + (sel ? esc(sel.no + ' ' + sel.name) + ' 노트' : '노트') + '</span></div><span class="hint tx">위 단계를 고르면 그 단계 노트로 바뀌어. 쓰는 대로 저장돼.</span></div>' + noteBoxHtml(c, sel ? sel.id : '', 'ws') +
    (sel ? '<div class="sh" style="margin-top:8px"><span>건 전체 노트</span></div>' + noteBoxHtml(c, '', 'wa') : '') + '</div></div>';
  h += '<div class="col"><div class="row" style="min-height:24px"><strong class="st2">' + (sel ? '이 단계 메일 · 메모' : '메일 · 메모') + '</strong><span class="hint">' + stepLogs.length + '</span></div>' +
    stepLogs.slice(0, 30).map(function (l) {
      return '<div class="box" data-a="logEdit" data-id="' + l.id + '"><span class="bb"><span class="b1">' + esc(l.text) + '</span><span class="b2">' + esc(fmtMDW(l.t) + ' ' + fmtHM(l.t) + (l.sum ? ' · ' + l.sum : '')) + '</span></span>' + fromChip(l.from, true) + '</div>';
    }).join('') + logAddHtml('logAdd', '메일 · 메모를 여기에 입력하고 Enter') +
    '<div class="row"><button class="btn sp" data-a="mailOpen" data-id="' + c.id + '">메일 여러 통 붙이기</button></div></div></div>';
  // 이 건 전체 기록
  var logs = logsOf(c.id).filter(function (l) { return !(l.from === 'sys' && l.itemId); }).sort(function (a, b) { return b.t - a.t; });
  var cnt = { all: logs.length, mail: 0, memo: 0, unshared: 0 };
  logs.forEach(function (l) { if (l.from === 'cu' || l.from === 'us' || l.from === 'in') cnt.mail++; if (l.from === 'memo') cnt.memo++; if (l.shared === 'n') cnt.unshared++; });
  var f = ui.logFilter, shown = logs.filter(function (l) { return f === 'mail' ? (l.from === 'cu' || l.from === 'us' || l.from === 'in') : f === 'memo' ? l.from === 'memo' : f === 'unshared' ? l.shared === 'n' : true; });
  var F = function (k, t) { return '<button class="flt' + (f === k ? ' on' : '') + '" data-a="logFilter" data-v="' + k + '">' + t + ' ' + cnt[k] + '</button>'; };
  h += '<div class="wlog"><div class="row" style="gap:10px"><strong class="st2">이 건 전체 기록</strong><span class="hint tx">모든 단계의 메일 · 메모 · 완료 표시가 최근 순으로 쌓여. 줄을 누르면 수정할 수 있어.</span></div>' +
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

})();
