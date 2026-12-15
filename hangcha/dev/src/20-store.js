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
