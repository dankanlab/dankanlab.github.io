/* 화면 테스트 틀: 배포되는 폴더(한 칸 위)를 로컬에서 열고, 구글 로그인과 드라이브는 가짜로 연결.
 *   const H = require('./harness');
 *   const h = await H.open({ seed: 'demo', now: '2026-12-14T14:50:00+09:00', login: true });
 *   await h.shot('board'); await h.close();
 */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require(process.env.PW_PATH || '/opt/node22/lib/node_modules/playwright');
const ROOT = path.join(__dirname, '..');
const OUT = process.env.HC_SHOT_DIR || path.join(__dirname, 'shots');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.woff2': 'font/woff2' };
function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      let p = decodeURIComponent(req.url.split('?')[0]).replace(/^\/hangcha/, '');
      if (p === '/__outer') { rsp.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); rsp.end('<iframe id="f" src="http://127.0.0.1:' + req.socket.localPort + '/hangcha/" style="width:900px;height:600px"></iframe>'); return; }
      if (p.endsWith('/') || p === '') p += (p ? '' : '/') + 'index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(404); rsp.end('nf'); return; }
      rsp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(f).pipe(rsp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}
/* 가짜 구글: 계정별 숨은 앱 폴더 */
function fakeGoogle() {
  const G = { accounts: { u1: { email: 'tester@example.com', files: [] } }, current: 'u1', tokens: {}, calls: [], fail: [], driveOff: false, authFail: false, auths: 0, seq: 0, scope: 'https://www.googleapis.com/auth/drive.appdata https://www.googleapis.com/auth/userinfo.email openid' };
  G.handle = async (route) => {
    const req = route.request(), url = new URL(req.url()), method = req.method();
    const json = (status, body) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    if (url.hostname === 'accounts.google.com') {
      G.auths++;
      const q = url.searchParams, back = q.get('redirect_uri'), st = q.get('state');
      let hash;
      if (G.authFail && q.get('prompt') === 'none') hash = 'error=interaction_required&state=' + st;
      else { const tok = 'tok' + (++G.seq); G.tokens[tok] = { sub: G.current, exp: Date.now() + 3600e3 }; hash = 'access_token=' + tok + '&token_type=Bearer&expires_in=3599&scope=' + encodeURIComponent(G.scope) + '&state=' + st; }
      return route.fulfill({ status: 200, contentType: 'text/html', body: '<script>location.replace(' + JSON.stringify(back + '#' + hash) + ')</script>' });
    }
    if (url.hostname === 'oauth2.googleapis.com') return json(200, {});
    const tok = (req.headers()['authorization'] || '').replace('Bearer ', ''), T = G.tokens[tok];
    const name = url.pathname.includes('userinfo') ? 'userinfo' : url.pathname.startsWith('/upload') ? (method === 'POST' ? 'create' : 'write') : method === 'DELETE' ? 'delete' : url.searchParams.get('alt') === 'media' ? 'read' : /files\/[^/]+$/.test(url.pathname) ? 'meta' : 'list';
    G.calls.push(name);
    const fi = G.fail.findIndex(f => !f.name || f.name === name);
    if (fi >= 0) { const f = G.fail[fi]; if (--f.n <= 0) G.fail.splice(fi, 1); return f.status ? json(f.status, { error: { message: 'x', errors: [{ reason: 'backendError' }] } }) : route.abort('internetdisconnected'); }
    if (!T || T.revoked) return json(401, { error: { message: 'Invalid Credentials', errors: [{ reason: 'authError' }] } });
    const acc = G.accounts[T.sub];
    if (name === 'userinfo') return json(200, { sub: T.sub, email: acc.email });
    if (G.driveOff) return json(403, { error: { message: 'Google Drive API has not been used in project 1 before or it is disabled.', status: 'PERMISSION_DENIED', errors: [{ reason: 'accessNotConfigured' }] } });
    const id = (url.pathname.match(/files\/([^/]+)$/) || [])[1];
    const parse = () => { const b = req.postData() || '', bd = /boundary=(.+)$/.exec(req.headers()['content-type'])[1], parts = b.split('--' + bd).slice(1, -1).map(p => p.slice(p.indexOf('\r\n\r\n') + 4).replace(/\r\n$/, '')); return { meta: JSON.parse(parts[0]), content: parts[1] }; };
    if (name === 'list') return json(200, { files: acc.files.map(f => ({ id: f.id, name: f.name, appProperties: f.appProperties, createdTime: f.createdTime })) });
    if (name === 'create') { const p = parse(), f = { id: 'f' + (++G.seq), name: p.meta.name, appProperties: p.meta.appProperties || {}, content: p.content, createdTime: new Date().toISOString() }; acc.files.push(f); return json(200, { id: f.id, appProperties: f.appProperties }); }
    const f = acc.files.find(x => x.id === id);
    if (!f) return json(404, { error: { message: 'File not found', errors: [{ reason: 'notFound' }] } });
    if (name === 'meta') return json(200, { id: f.id, appProperties: f.appProperties, trashed: false });
    if (name === 'read') return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: f.content });
    if (name === 'write') { const p = parse(); f.appProperties = Object.assign({}, f.appProperties, p.meta.appProperties); f.content = p.content; return json(200, { id: f.id, appProperties: f.appProperties }); }
    if (name === 'delete') { acc.files.splice(acc.files.indexOf(f), 1); return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } }); }
    return json(400, {});
  };
  return G;
}
async function open(o) {
  o = o || {};
  const srv = o.server || await serve(), port = srv.address().port, base = 'http://127.0.0.1:' + port + '/hangcha/';
  const browser = o.browser || await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: o.viewport || { width: 1920, height: 1080 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul', acceptDownloads: true });
  const G = o.google || fakeGoogle();
  await ctx.route(/https:\/\/(accounts\.google\.com|www\.googleapis\.com|oauth2\.googleapis\.com)\//, G.handle);
  const page = await ctx.newPage(), errors = []; if (process.env.HC_TO) page.setDefaultTimeout(+process.env.HC_TO);
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  if (o.now) await page.clock.install({ time: new Date(o.now) });
  if (o.seed || o.mode === 'local') {
    await page.goto(base + 'terms.html');
    await page.evaluate(([doc, mode]) => { if (doc) localStorage.setItem('hc_doc:local', JSON.stringify(doc)); if (mode) localStorage.setItem('hc_mode', JSON.stringify(mode)); }, [o.seed ? require('./seed')(o.seed, o.now ? new Date(o.now).getTime() : Date.now()) : null, o.login ? '' : 'local']);
  }
  await page.goto(base);
  if (o.login) { await page.click('[data-a="login"]'); await page.waitForSelector('.hd'); await page.waitForTimeout(300); }
  const h = { page, ctx, browser, G, base, errors, srv,
    shot: async (name, opt) => { fs.mkdirSync(OUT, { recursive: true }); const f = path.join(OUT, name + '.png'); await page.screenshot(Object.assign({ path: f }, opt || {})); return f; },
    close: async () => { await browser.close(); srv.close(); },
    doc: () => page.evaluate(() => { const m = JSON.parse(localStorage.getItem('hc_mode') || '""'), a = JSON.parse(localStorage.getItem('hc_auth') || '{}'); return JSON.parse(localStorage.getItem('hc_doc:' + (m === 'google' && a.sub ? a.sub : 'local'))); }),
    remote: (sub) => { const f = G.accounts[sub || 'u1'].files[0]; return f ? JSON.parse(f.content) : null; } };
  return h;
}
module.exports = { open, serve, fakeGoogle };
