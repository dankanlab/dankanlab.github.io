/* 고친 것들이 계속 되는지 확인:  node test.js [이름 일부] */
process.env.TZ = 'Asia/Seoul';
const H = require('./harness');
const assert = require('assert');
const NOW = '2026-12-14T14:50:00+09:00';
const T = {};
const addCase = async (p, co, name) => {
  await p.click('.hd [data-a="caseNew"]');
  if (await p.locator('[data-fk="newCo"]').count()) await p.fill('[data-fk="newCo"]', co);
  await p.fill('[data-fk="cname"]', name); await p.click('[data-a="caseSave"]');
};
const addItem = async (p, caseSel, side, text) => { await p.click(caseSel + ' td[data-side="' + side + '"] .cellplus'); await p.keyboard.type(text); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); };
const settle = (p, ms) => p.waitForTimeout(ms || 2500);

T['로그인하면 드라이브에 파일이 생기고 새로고침해도 남음'] = async () => {
  const h = await H.open({ login: true });
  assert.equal(await h.page.locator('.sync').innerText(), '저장됨 ' + await h.page.evaluate(() => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }));
  await addCase(h.page, 'Acme', '1항차');
  await addItem(h.page, 'tr.sel', 'me', '견적 보내기');
  await settle(h.page);
  const r = h.remote();
  assert.equal(r.cases.filter(c => !c.del).length, 1); assert.equal(r.items[0].text, '견적 보내기');
  assert.equal(h.G.accounts.u1.files.length, 1);
  await h.page.reload(); await h.page.waitForSelector('.bd');
  assert.equal(await h.page.locator('.bd .ln').count(), 1);
  assert.deepEqual(h.errors, []); await h.close();
};
T['두 기기에서 따로 고친 것이 합쳐짐'] = async () => {
  const a = await H.open({ login: true });
  await addCase(a.page, 'Acme', '1항차'); await settle(a.page);
  const b = await H.open({ login: true, google: a.G, server: a.srv, browser: a.browser });
  await b.page.waitForSelector('.bd tbody tr');
  await addItem(a.page, 'tr.sel', 'me', 'A에서 쓴 것');
  await b.page.click('tr[data-a="select"]');
  await addItem(b.page, 'tr.sel', 'wait', 'B에서 쓴 것');
  await settle(a.page, 3000);
  await a.page.click('.hd [data-a="menu"]:last-child'); await a.page.click('[data-a="syncRetry"]'); await settle(a.page, 1500);
  await b.page.click('.hd [data-a="menu"]:last-child'); await b.page.click('[data-a="syncRetry"]'); await settle(b.page, 1500);
  for (const h of [a, b]) { const t = await h.page.locator('.bd .ln').allInnerTexts(); assert.equal(t.length, 2, JSON.stringify(t)); }
  assert.equal(a.G.accounts.u1.files.length, 1);
  assert.deepEqual(a.errors.concat(b.errors), []); await a.close();
};
T['로그인 표가 만료되면 조용히 다시 받아 저장을 이어감'] = async () => {
  const h = await H.open({ login: true });
  await addCase(h.page, 'Acme', '1항차'); await settle(h.page);
  const before = h.G.auths;
  await h.page.evaluate(() => { const a = JSON.parse(localStorage.getItem('hc_auth')); a.exp = Date.now() - 1000; localStorage.setItem('hc_auth', JSON.stringify(a)); });
  await h.page.reload(); await h.page.waitForSelector('.bd tbody tr'); await settle(h.page, 1500);
  assert.equal(h.G.auths, before + 1);
  assert.ok(/저장됨/.test(await h.page.locator('.sync').innerText()));
  assert.equal(await h.page.locator('.bd tbody tr:not(.cohr)').count(), 1);
  await h.close();
};
T['조용히 다시 받기가 실패하면 알리고 이 PC 저장은 계속됨'] = async () => {
  const h = await H.open({ login: true });
  await addCase(h.page, 'Acme', '1항차'); await settle(h.page);
  h.G.authFail = true;
  await h.page.evaluate(() => { const a = JSON.parse(localStorage.getItem('hc_auth')); a.exp = Date.now() - 1000; localStorage.setItem('hc_auth', JSON.stringify(a)); });
  await h.page.reload(); await h.page.waitForSelector('.bar'); const n = h.G.auths;
  assert.ok(/구글 연결이 끊겼어/.test(await h.page.locator('.bar').innerText()));
  await addItem(h.page, 'tr[data-a="select"]', 'me', '끊긴 동안 쓴 것');
  await h.page.reload(); await h.page.waitForSelector('.bd .ln'); await settle(h.page, 800);
  assert.equal(h.G.auths, n, '실패 뒤에는 혼자 계속 다녀오지 않음');
  h.G.authFail = false;
  await h.page.click('[data-a="relogin"]'); await h.page.waitForSelector('.bd .ln'); await settle(h.page);
  assert.equal(h.remote().items.filter(i => !i.del)[0].text, '끊긴 동안 쓴 것');
  await h.close();
};
T['드라이브 기능이 꺼져 있으면 알리고, 켜지면 올라감'] = async () => {
  const G = H.fakeGoogle(); G.driveOff = true;
  const h = await H.open({ login: true, google: G });
  await h.page.waitForSelector('.bar');
  assert.ok(/Google Drive API/.test(await h.page.locator('.bar').innerText()));
  await addCase(h.page, 'Acme', '1항차');
  G.driveOff = false;
  await h.page.click('.bar [data-a="syncRetry"]'); await settle(h.page, 1500);
  assert.equal(h.remote().cases.length, 1);
  assert.equal(await h.page.locator('.bar').count(), 0);
  await h.close();
};
T['인터넷이 끊겨도 쓴 것이 남고 다시 붙으면 올라감'] = async () => {
  const h = await H.open({ login: true });
  await addCase(h.page, 'Acme', '1항차'); await settle(h.page);
  h.G.fail.push({ n: 2 });
  await addItem(h.page, 'tr.sel', 'me', '끊긴 동안'); await settle(h.page);
  assert.ok(/저장 대기/.test(await h.page.locator('.sync').innerText()), await h.page.locator('.sync').innerText());
  await h.page.evaluate(() => window.dispatchEvent(new Event('online'))); await settle(h.page, 3000);
  await h.page.evaluate(() => window.dispatchEvent(new Event('online'))); await settle(h.page, 2000);
  assert.equal(h.remote().items.length, 1);
  await h.close();
};
T['계정을 바꾸면 자료가 섞이지 않음'] = async () => {
  const h = await H.open({ login: true });
  h.G.accounts.u2 = { email: 'other@example.com', files: [] };
  await addCase(h.page, 'Acme', 'u1의 건'); await settle(h.page);
  await h.page.click('.hd [data-a="menu"]:last-child'); await h.page.click('[data-a="logout"]'); await h.page.click('[data-a="doLogout"]');
  await h.page.waitForSelector('.login');
  h.G.current = 'u2';
  await h.page.click('[data-a="login"]'); await h.page.waitForSelector('.hd'); await settle(h.page, 800);
  assert.equal(await h.page.locator('.bd tbody tr:not(.cohr)').count(), 0);
  await addCase(h.page, 'Beta', 'u2의 건'); await settle(h.page);
  assert.equal(h.remote('u2').cases[0].name, 'u2의 건'); assert.equal(h.remote('u1').cases.length, 1); assert.equal(h.remote('u1').cases[0].name, 'u1의 건');
  await h.page.click('.hd [data-a="menu"]:last-child'); await h.page.click('[data-a="logout"]'); await h.page.click('[data-a="doLogout"]');
  h.G.current = 'u1';
  await h.page.click('[data-a="login"]'); await h.page.waitForSelector('.bd tbody tr');
  assert.ok(/u1의 건/.test(await h.page.locator('.bd').innerText())); assert.ok(!/u2의 건/.test(await h.page.locator('.bd').innerText()));
  await h.close();
};
T['로그인 없이 쓰던 자료는 로그인할 때 합칠지 물음'] = async () => {
  const h = await H.open({ seed: 'demo', now: NOW });
  await h.page.click('.hd [data-a="menu"]:last-child'); await h.page.click('.menu [data-a="login"]');
  await h.page.waitForSelector('.dlg'); assert.ok(/합칠까/.test(await h.page.locator('.dlg').innerText()));
  await h.page.click('[data-a="adopt"]'); await h.page.waitForSelector('.bd tbody tr'); await h.page.clock.runFor(4000); await h.page.waitForTimeout(500); await h.page.clock.runFor(2000); await h.page.waitForTimeout(500);
  assert.equal(h.remote().cases.length, 11);
  await h.close();
};
T['기다리던 답이 시간을 넘기면 내 차례로 넘어오고 제목에 숫자가 붙음'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'empty', now: NOW });
  await addCase(h.page, 'Acme', '1항차');
  await h.page.click('tr.sel td[data-side="wait"] .cellplus'); await h.page.keyboard.type('도면 승인');
  await h.page.click('.add [data-k="who"][data-v="cu"]'); await h.page.click('.add [data-k="until"][data-v="1h"]'); await h.page.click('.add [data-k="after"][data-v="call"]');
  await h.page.keyboard.press('Enter'); await h.page.keyboard.press('Escape'); await h.page.locator('h1').first().click();
  assert.equal(await h.page.locator('td[data-side="wait"] .ln').count(), 1);
  await h.page.clock.fastForward('01:02:00'); await h.page.waitForTimeout(200);
  const me = await h.page.locator('td[data-side="me"] .ln.late').innerText();
  assert.ok(/전화하기 · 도면 승인 답 없음/.test(me) && /2분 지남/.test(me), me);
  assert.equal(await h.page.title(), '(1) 승훈스 진행사항');
  await h.page.locator('td[data-side="me"] .ln.late').hover(); await h.page.click('td[data-side="me"] .ln.late [data-a="itRetry"]');
  assert.ok(/16:52까지/.test(await h.page.locator('td[data-side="wait"] .ln').innerText()));
  await h.close();
};
T['내보낸 파일을 다른 브라우저에서 가져오면 그대로 보임'] = async () => {
  const h = await H.open({ seed: 'demo', now: NOW });
  const [dl] = await Promise.all([h.page.waitForEvent('download'), h.page.click('.hd [data-a="export"]')]);
  const f = await dl.path(); assert.ok(/^hangcha-20261214-1450\.json$/.test(dl.suggestedFilename()), dl.suggestedFilename());
  const b = await H.open({ mode: 'local', seed: 'empty', now: NOW, server: h.srv, browser: h.browser, google: h.G });
  const [fc] = await Promise.all([b.page.waitForEvent('filechooser'), b.page.click('[data-a="import"]')]);
  await fc.setFiles(f); await b.page.waitForSelector('.dlg'); await b.page.click('[data-a="importDo"][data-v="merge"]');
  assert.equal(await b.page.locator('.bd tbody tr:not(.cohr)').count(), 11);
  assert.equal(await b.page.locator('.bd thead th').nth(2).innerText(), await h.page.locator('.bd thead th').nth(2).innerText());
  await h.close();
};
T['이상한 글자를 넣어도 화면이 안 깨짐'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'empty' });
  let alerted = false; h.page.on('dialog', d => { alerted = true; d.dismiss(); });
  await addCase(h.page, '<img src=x onerror=alert(1)>', '"><script>alert(2)</script>');
  await addItem(h.page, 'tr.sel', 'me', '<b onmouseover=alert(3)>굵게</b> & "따옴표"');
  await h.page.fill('[data-fk="logAdd"]', '<svg onload=alert(4)>'); await h.page.press('[data-fk="logAdd"]', 'Enter');
  await h.page.click('[data-a="tab"][data-v="work"]'); await h.page.waitForTimeout(300);
  assert.equal(alerted, false); assert.equal(await h.page.locator('#app img, #app script, #app b').count(), 0);
  assert.deepEqual(h.errors, []); await h.close();
};
T['남의 사이트 틀 안에서는 안 열림'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo' });
  await h.page.goto(h.base.replace('127.0.0.1', 'localhost').replace('/hangcha/', '/__outer'));
  const fr = h.page.frameLocator('#f'); await h.page.waitForTimeout(500);
  assert.ok(/다른 사이트 안에서는/.test(await fr.locator('#app').innerText()));
  await h.close();
};
T['진행 안 하고 안건도 없는 건만 흐리게'] = async () => {
  const h = await H.open({ seed: 'demo', now: NOW });
  const dim = await h.page.locator('.bd tbody tr.dim').evaluateAll(els => els.map(e => e.getAttribute('data-id')));
  assert.deepEqual(dim, ['t2', 't3']);
  await addItem(h.page, 'tr[data-id="t2"]', 'me', '시작');
  assert.deepEqual(await h.page.locator('.bd tbody tr.dim').evaluateAll(els => els.map(e => e.getAttribute('data-id'))), ['t3']);
  await h.close();
};
T['한글을 조합하는 중의 Enter는 저장하지 않음'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW });
  await h.page.click('tr[data-id="t2"] td[data-side="me"] .cellplus');
  await h.page.keyboard.type('가나');
  await h.page.evaluate(() => { const el = document.activeElement; el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, isComposing: true, bubbles: true })); });
  assert.equal(await h.page.locator('tr[data-id="t2"] td[data-side="me"] .ln').count(), 0);
  await h.page.keyboard.press('Enter');
  assert.equal(await h.page.locator('tr[data-id="t2"] td[data-side="me"] .ln').count(), 1);
  await h.close();
};
(async () => {
  const only = process.argv[2]; let fail = 0;
  for (const k of Object.keys(T)) {
    if (only && !k.includes(only)) continue;
    try { await T[k](); console.log('✓', k); } catch (e) { fail++; console.log('✗', k, '\n   ', String(e && e.message || e).split('\n').slice(0, 6).join('\n    ')); }
  }
  console.log(fail ? fail + '개 실패' : '모두 통과'); process.exit(fail ? 1 : 0);
})();
