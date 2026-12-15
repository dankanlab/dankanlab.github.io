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
function isEsc(it) { return false; }   // 후속 알림(기한 지나면 내 차례로)은 뺌. 옛 자료의 due는 그대로 두고 안 씀
function isEscOld(it) { return it.side === 'wait' && it.due && now() > it.due; }          // 기다리던 답이 기한을 넘김 → 내 차례로 넘어옴
function isLate(it) { return false; }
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
  return null;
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
function isDim(c, ci) { return false; }

/* 글에서 날짜·시간 읽기: "수주검토 회의 내일 10:30" → {text:'수주검토 회의', due, day} */
function parseDue(text) {
  return null;   // 글에서 날짜를 읽어 기한으로 잡던 것: 기한을 빼면서 끔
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
