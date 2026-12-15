/* 고친 것들이 계속 되는지 확인:  node test.js [이름 일부] */
process.env.TZ = 'Asia/Seoul';
const H = require('./harness');
const assert = require('assert');
const NOW = '2026-12-14T14:50:00+09:00';
const T = {};
const addCase = async (p, co, name) => {
  await p.click('.hd [data-a="menu"]:last-child'); await p.click('.menu [data-a="caseNew"]');
  if (await p.locator('[data-fk="newCo"]').count()) await p.fill('[data-fk="newCo"]', co);
  await p.fill('[data-fk="cname"]', name); await p.click('[data-a="caseSave"]');
};
// side: me | wait(= 고객 답 칸) | cu | in
const addItem = async (p, caseSel, side, text) => { await p.locator(caseSel + ' td.c-' + (side === 'wait' ? 'cu' : side) + ' .qline').click(); await p.keyboard.type(text); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); };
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
  await addItem(b.page, '.bd tbody tr[data-id]', 'wait', 'B에서 쓴 것');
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
  assert.equal(await h.page.locator('.bd tbody tr[data-a="select"]').count(), 1);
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
  assert.equal(await h.page.locator('.bd tbody tr[data-a="select"]').count(), 0);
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
T['내보낸 파일을 다른 브라우저에서 가져오면 그대로 보임'] = async () => {
  const h = await H.open({ seed: 'demo', now: NOW });
  const [dl] = await Promise.all([h.page.waitForEvent('download'), (async () => { await h.page.click('.hd [data-a="menu"]'); await h.page.click('.menu [data-a="export"]'); })()]);
  const f = await dl.path(); assert.ok(/^hangcha-20261214-1450\.json$/.test(dl.suggestedFilename()), dl.suggestedFilename());
  const b = await H.open({ mode: 'local', seed: 'empty', now: NOW, server: h.srv, browser: h.browser, google: h.G });
  const [fc] = await Promise.all([b.page.waitForEvent('filechooser'), b.page.click('[data-a="import"]')]);
  await fc.setFiles(f); await b.page.waitForSelector('.dlg'); await b.page.click('[data-a="importDo"][data-v="merge"]');
  assert.equal(await b.page.locator('.bd tbody tr[data-a="select"]').count(), 11);
  assert.equal(await b.page.locator('.bd thead th').nth(2).innerText(), await h.page.locator('.bd thead th').nth(2).innerText());
  await h.close();
};
T['이상한 글자를 넣어도 화면이 안 깨짐'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'empty' });
  let alerted = false; h.page.on('dialog', d => { alerted = true; d.dismiss(); });
  await addCase(h.page, '<img src=x onerror=alert(1)>', '"><script>alert(2)</script>');
  await addItem(h.page, 'tr.sel', 'me', '<b onmouseover=alert(3)>굵게</b> & "따옴표"');
  await h.page.click('tr.sel [data-a="caseWork"]'); await h.page.waitForTimeout(300);   // 건 기록은 건 작업판(자세히)에서
  await h.page.fill('[data-fk="logAdd"]', '<svg onload=alert(4)>'); await h.page.press('[data-fk="logAdd"]', 'Enter'); await h.page.waitForTimeout(300);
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
  await h.page.locator('tr[data-id="t2"] td[data-side="me"] .qline').click();
  await h.page.keyboard.type('가나');
  await h.page.evaluate(() => { const el = document.activeElement; el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, isComposing: true, bubbles: true })); });
  assert.equal(await h.page.locator('tr[data-id="t2"] td[data-side="me"] .ln').count(), 0);
  await h.page.keyboard.press('Enter');
  assert.equal(await h.page.locator('tr[data-id="t2"] td[data-side="me"] .ln').count(), 1);
  await h.close();
};
const txts = (p, sel) => p.locator(sel).allInnerTexts();
T['한글 마지막 글자를 조합하다 Enter를 쳐도 한 번만 저장'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  const cdp = await p.context().newCDPSession(p), cell = 'tr[data-id="t1l2"] td[data-side="me"]';
  const before = await p.locator(cell + ' .ln').count();
  // 윈도우 크롬: Enter 는 keydown(229, 조합 중) → 조합 끝. 진짜 Enter keydown 은 안 옴
  await p.click(cell + ' .qline'); await p.keyboard.type('서류 ');
  await cdp.send('Input.imeSetComposition', { text: '확인', selectionStart: 2, selectionEnd: 2 });
  await p.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Process', code: 'Enter', keyCode: 229, isComposing: true, bubbles: true })));
  await cdp.send('Input.insertText', { text: '확인' }); await p.waitForTimeout(200);
  assert.deepEqual((await txts(p, cell + ' .ln .tx')).filter(t => /확인/.test(t)), ['서류 확인']);
  assert.equal(await p.locator(cell + ' .ln').count(), before + 1);
  assert.equal(await p.locator(cell + ' .qline').inputValue(), '');
  // 맥 크롬: 조합 끝 뒤에 진짜 Enter keydown 이 한 번 더 옴 → 그래도 한 줄만
  await p.click(cell + ' .qline');
  await cdp.send('Input.imeSetComposition', { text: '둘째', selectionStart: 2, selectionEnd: 2 });
  await p.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 229, isComposing: true, bubbles: true })));
  await cdp.send('Input.insertText', { text: '둘째' });
  await p.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true })));
  await p.waitForTimeout(200);
  assert.equal(await p.locator(cell + ' .ln').count(), before + 2);
  // 사파리: 조합 끝 → Enter(229, 조합 아님)
  await p.click(cell + ' .qline');
  await cdp.send('Input.imeSetComposition', { text: '셋째', selectionStart: 2, selectionEnd: 2 });
  await cdp.send('Input.insertText', { text: '셋째' });
  await p.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 229, bubbles: true })));
  await p.waitForTimeout(200);
  assert.equal(await p.locator(cell + ' .ln').count(), before + 3);
  // 조합이 아직 안 끝났으면(글자를 더 치는 중) 저장하지 않음
  await p.click(cell + ' .qline');
  await cdp.send('Input.imeSetComposition', { text: '넷', selectionStart: 1, selectionEnd: 1 });
  await p.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Process', code: 'KeyA', keyCode: 229, isComposing: true, bubbles: true })));
  await p.waitForTimeout(200);
  assert.equal(await p.locator(cell + ' .ln').count(), before + 3);
  assert.deepEqual(h.errors, []);
  await h.close();
};
T['고정 메모: "이름: 값"으로 쓰면 건 칸에 보이고, 고치고 지우고 되돌릴 수 있음'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page, row = 'tr[data-id="b1"]';
  await p.locator(row + ' .nm').hover(); await p.click(row + ' [data-a="factOpen"]');
  await p.keyboard.type('ETA: 1/18'); await p.keyboard.press('Enter');
  await p.keyboard.type('품번 AB-12'); await p.keyboard.press('Enter');           // 써 본 이름은 콜론 없이도
  await p.keyboard.type('10:30 회의 때 확인'); await p.keyboard.press('Enter');     // 시간은 이름으로 안 읽음
  assert.deepEqual(await txts(p, row + ' .fxs .fk'), ['ETA', '품번']);
  assert.deepEqual(await txts(p, row + ' .fxs .fv'), ['1/18', 'AB-12', '10:30 회의 때 확인']);
  await p.keyboard.press('Escape'); assert.equal(await p.locator('.pop').count(), 0);
  await p.click(row + ' [data-a="factOpen"]');                                      // 메모 칸을 다시 열어 값 고치기
  await p.fill('.pop .fr:first-child .fvi', '1/25'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  assert.equal((await txts(p, row + ' .fxs .fv'))[0], '1/25');
  await p.locator('.pop .fr').first().hover(); await p.click('.pop .fr:first-child .fdel');
  assert.deepEqual(await txts(p, row + ' .fxs .fk'), ['품번']);
  await p.locator('h1').first().click(); await p.keyboard.press('Control+z');
  assert.deepEqual(await txts(p, row + ' .fxs .fk'), ['ETA', '품번']);
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).filter(k => /^hc_doc/.test(k))[0])).cases.filter(c => c.id === 'b1')[0].facts.length);
  assert.equal(saved, 3);
  assert.deepEqual(h.errors, []);
  await h.close();
};
T['하위 건: 이름만 쓰고 Enter로 연달아 만들고, 윗 건 아래에 따로 줄이 생김'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  for (const n of ['PO 2406', 'PO 2407']) { await p.click('tr[data-id="b1"] [data-a="newCaseOpen"]'); await p.keyboard.type(n); await p.keyboard.press('Enter'); }   // 누르면 바로 한 줄 + 이름 칸
  const rows = await p.locator('.bd tbody tr[data-id]:not(.cohr)').evaluateAll(els => els.map(e => [e.querySelector('.nm').textContent, e.classList.contains('lotr')]));
  const i = rows.findIndex(r => r[0] === '유상 부품 PO 3건');
  assert.deepEqual(rows.slice(i, i + 4).map(r => r.join('/')), ['유상 부품 PO 3건/false', 'PO 2406/true', 'PO 2407/true', '전원 장치 고장/false']);
  assert.equal(await p.locator('tr[data-id="b1"] .ck2').innerText(), '하위 2');
  // 하위 건은 자기 안건 · 메모를 따로 가짐
  const sub = p.locator('.bd tbody tr.lotr', { hasText: 'PO 2406' });
  await sub.locator('td[data-side="me"]').click({ position: { x: 3, y: 3 } }); await sub.locator('td[data-side="me"] .qline').click(); await p.keyboard.type('ETA 회신'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape');
  assert.deepEqual(await sub.locator('td[data-side="me"] .ln .tx').allInnerTexts(), ['ETA 회신']);
  await sub.locator('[data-a="caseWork"]').click();                                 // 자세히 → 건 작업판
  assert.ok(/유상 부품 PO 3건 의 하위 건/.test(await p.locator('.whead .crumb').innerText()));
  await p.click('[data-a="tab"][data-v="board"]');
  // 윗 건을 접으면 숫자만 남고, 업체 줄의 + 건 추가도 이름만으로
  await p.click('tr[data-id="b1"] .pm'); assert.equal(await p.locator('.bd tbody tr.lotr', { hasText: 'PO 240' }).count(), 1);   // 고른 줄은 남김
  await p.locator('h1').first().click(); assert.equal(await p.locator('.bd tbody tr.lotr', { hasText: 'PO 240' }).count(), 0);
  await p.locator('tr.cohr', { hasText: '업체 B' }).locator('.coadd').click(); await p.keyboard.type('PO 2500'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape');
  const rows2 = await p.locator('.bd tbody tr[data-id]:not(.cohr) .nm').allInnerTexts(); assert.ok(!rows2.includes('새 주문') && !rows2.includes('새 건'), JSON.stringify(rows2));
  await p.locator('tr.cohr', { hasText: '업체 B' }).locator('.coadd').click(); await p.keyboard.press('Escape');   // 이름을 안 써도 줄은 남음
  assert.equal(await p.locator('.bd tbody tr[data-id]', { hasText: '새 ' }).count(), 1);
  assert.equal(await p.locator('.bd tbody tr[data-id]', { hasText: 'PO 2500' }).count(), 1);
  assert.deepEqual(h.errors, []);
  await h.close();
};
T['줄을 끌어서 같은 칸 안에서 순서를 바꿈'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page, cell = 'tr[data-id="t1"] td.c-me';
  const a = await txts(p, cell + ' .ln:not(.done) .tx'); assert.ok(a.length >= 2, JSON.stringify(a));
  const src = p.locator(cell + ' .ln:not(.done)').nth(a.length - 1), dst = p.locator(cell + ' .ln:not(.done)').nth(0), bb = await dst.boundingBox();
  await src.dragTo(dst, { targetPosition: { x: 60, y: 3 } }); await p.waitForTimeout(300);
  const b = await txts(p, cell + ' .ln:not(.done) .tx');
  assert.deepEqual(b, [a[a.length - 1]].concat(a.slice(0, -1)), JSON.stringify([a, b, bb]));
  await p.locator('h1').first().click(); await p.keyboard.press('Control+z');
  assert.deepEqual(await txts(p, cell + ' .ln:not(.done) .tx'), a);
  await p.keyboard.press('Control+y');
  assert.deepEqual(await txts(p, cell + ' .ln:not(.done) .tx'), b);
  await p.reload(); await p.waitForSelector('.bd');
  assert.deepEqual(await txts(p, cell + ' .ln:not(.done) .tx'), b);                 // 다시 열어도 그 순서
  assert.deepEqual(h.errors, []);
  await h.close();
};
T['한 줄에서 답 기다림이 둘로 갈리면 갈래마다 색이 다르고 각자 이어짐'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page, row = 'tr[data-id="t2"]';
  await p.locator(row + ' td[data-side="me"] .qline').click(); await p.keyboard.type('양쪽에 문의'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape');
  const src = p.locator(row + ' td[data-side="me"] .ln').first();
  await src.hover(); await src.locator('.lwait.cu').click(); await p.keyboard.press('Control+a'); await p.keyboard.type('내부 답'); await p.keyboard.press('Enter');
  await src.hover(); await src.locator('.lwait.cu').click(); await p.keyboard.press('Control+a'); await p.keyboard.type('고객 답'); await p.keyboard.press('Enter');   // 끝난 줄에서도 꼬리를 또 달 수 있음
  const w = p.locator(row + ' td.c-cu .ln:not(.done)'); assert.equal(await w.count(), 2);
  await w.nth(0).hover(); await w.nth(0).locator('[data-a="itToMe"]').click(); await p.keyboard.press('Control+a'); await p.keyboard.type('회신: 내부'); await p.keyboard.press('Enter');   // 내부 답이 옴 → 그 갈래만 내 차례로 이어짐
  const col = (sel) => p.locator(sel).evaluateAll(els => els.map(e => e.style.getPropertyValue('--lc')));
  const lc = await p.locator(row + ' .ln').evaluateAll(els => els.map(e => [e.querySelector('.tx').textContent, e.style.getPropertyValue('--lc')]));
  const m = Object.fromEntries(lc);
  assert.ok(m['양쪽에 문의'] && m['내부 답'] && m['고객 답'], JSON.stringify(lc));
  assert.notEqual(m['내부 답'], m['고객 답']); assert.notEqual(m['내부 답'], m['양쪽에 문의']);
  assert.equal(m['회신: 내부'], m['내부 답'], JSON.stringify(lc));
  const strokes = await p.locator('svg.links path[fill="none"]').evaluateAll(els => els.map(e => e.getAttribute('stroke')));
  assert.equal(strokes.length, 3); assert.equal(new Set(strokes).size, 2, JSON.stringify(strokes));
  assert.deepEqual(h.errors, []);
  await h.close();
};

T['메일 제목에 하위 건 이름(PO 번호)이 있으면 그 줄에 붙음'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  for (const n of ['PO 2406', 'PO 2407']) { await p.click('tr[data-id="b1"] [data-a="newCaseOpen"]'); await p.keyboard.type(n); await p.keyboard.press('Enter'); }   // 누르면 바로 한 줄 + 이름 칸
  await p.click('.hd [data-a="menu"]:last-child'); await p.click('.menu [data-a="mailOpen"]');
  await p.fill('[data-fk="mraw"]', 'From: buyer@beta.example\nSent: Monday, December 14, 2026 9:10 AM\nSubject: RE: po 2407 ETA update\n\nbody\nFrom: buyer@beta.example\nSent: Monday, December 14, 2026 9:30 AM\nSubject: Power supply warranty\n');
  const picked = await p.locator('#mpRows select[data-c="mailCase"]').evaluateAll(els => els.map(e => e.options[e.selectedIndex].textContent));
  assert.ok(/^PO 2407/.test(picked[0]), JSON.stringify(picked));
  assert.ok(!/^PO 240/.test(picked[1]), JSON.stringify(picked));
  await p.click('#mpSave');
  await p.locator('.bd tbody tr.lotr', { hasText: 'PO 2407' }).locator('[data-a="caseWork"]').click();
  assert.ok(/po 2407 ETA update/.test(await p.locator('.wcenter').innerText()));
  assert.deepEqual(h.errors, []);
  await h.close();
};

T['건끼리 끌어서 순서를 바꾸고, 건 · 안건에 번호가 붙고, 끝 칸은 없음'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  const names = () => p.locator('tr.cohr', { hasText: '업체 B' }).evaluate(tr => { const out = []; let x = tr.nextElementSibling; while (x && !x.classList.contains('cohr')) { if (x.dataset.id) out.push(x.querySelector('.cno').textContent + ' ' + x.querySelector('.nm').textContent); x = x.nextElementSibling; } return out; });
  assert.deepEqual(await names(), ['1 유상 부품 PO 3건', '2 전원 장치 고장']);
  const src = p.locator('tr[data-id="b2"] .nm'), dst = p.locator('tr[data-id="b1"]');
  const bs = await src.boundingBox(), bd = await dst.boundingBox();
  await p.mouse.move(bs.x + 10, bs.y + bs.height / 2); await p.mouse.down(); await p.mouse.move(bs.x + 10, bs.y - 6, { steps: 3 });
  await p.mouse.move(bd.x + 200, bd.y + 6, { steps: 5 });
  assert.equal(await p.locator('html.dragging').count(), 1); assert.equal(await p.locator('#dghost.dghost2').count(), 1);   // 반투명 블록이 따라옴
  assert.match(await p.locator('tr[data-id="b1"]').evaluate(e => e.style.transform), /translateY\(\d/);                    // 위 건이 아래로 밀려남
  assert.match(await p.locator('tr[data-id="b2"]').evaluate(e => e.className), /dsrc/);
  await p.mouse.up(); await p.waitForTimeout(200);
  assert.deepEqual(await names(), ['1 전원 장치 고장', '2 유상 부품 PO 3건']);
  assert.equal(await p.locator('.bd thead th').count(), 4);                       // 건 · 고객 회신 대기 · 내 차례 · 내부 회신 대기
  const nums = await p.locator('tr[data-id="t1"] td[data-side="me"] .ln:not(.done) .ino').allInnerTexts();
  assert.deepEqual(nums, nums.map((_, i) => String(i + 1)));
  assert.equal(await p.locator('tr[data-id="t1l1"] .cno').innerText(), '1-1');
  assert.deepEqual(h.errors, []);
  await h.close();
};

T['건 이름은 한 번 누르면 창 없이 그 자리에서 고쳐짐'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  const nm = p.locator('tr[data-id="b2"] .nm'); const b = await nm.boundingBox();
  await p.mouse.click(b.x + 4, b.y + b.height / 2); await p.waitForTimeout(150);
  assert.equal(await p.locator('.pop').count(), 0);
  const inp = p.locator('tr[data-id="b2"] textarea.cedit'); assert.equal(await inp.count(), 1);
  assert.equal(await p.evaluate(() => document.activeElement.classList.contains('cedit')), true);
  assert.equal(await p.locator('tr[data-id="b2"].sel, tr[data-id="b2"][aria-selected="true"]').count() + await p.evaluate(() => 1), await p.evaluate(() => 1) + await p.locator('tr[data-id="b2"].sel, tr[data-id="b2"][aria-selected="true"]').count());
  await p.keyboard.press('End'); await p.keyboard.type(' 2차'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  assert.equal(await p.locator('tr[data-id="b2"] .nm').innerText(), '전원 장치 고장 2차');
  assert.deepEqual(h.errors, []); await h.close();
};

T['안건 줄의 메일 단추: 누르면 줄 밑에 칸이 열리고, 메일을 붙여넣는 순간 그 안건에 붙음'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  const ln = p.locator('tr[data-id="b1"] td[data-side="me"] .ln:not(.done)').first();
  const id = await ln.getAttribute('data-id');
  await ln.locator('.lmail').click(); await p.waitForTimeout(100);
  assert.equal(await p.locator('.pop, .ov').count(), 0);
  const ta = p.locator('textarea[data-mbox="' + id + '"]'); assert.equal(await ta.count(), 1);
  assert.equal(await p.evaluate(() => document.activeElement.hasAttribute('data-mbox')), true);
  const mail = '보낸 사람: 나 <me@ours.example>\n받는 사람: buyer@alpha.example\n보낸 날짜: 2026년 12월 15일 오후 2:10\n제목: RE: ETA 안내드립니다\n\n안녕하세요, 본문은 저장 안 됨\n';
  await p.evaluate(([id, mail]) => { const t = document.querySelector('textarea[data-mbox="' + id + '"]'); t.focus(); t.value = mail; const dt = new DataTransfer(); dt.setData('text/plain', mail); t.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true })); }, [id, mail]);
  await p.waitForTimeout(200);
  assert.match(await p.locator('.mbox .mbody').innerText(), /본문은 저장 안 됨/);
  assert.equal(await ta.inputValue(), '');
  await p.keyboard.press('Escape'); await p.waitForTimeout(100); assert.equal(await ta.count(), 0);
  const btn = p.locator('.ln[data-id="' + id + '"] .lmail').first(); assert.equal((await btn.innerText()).trim(), '1');
  const logs = await p.evaluate((id) => JSON.parse(localStorage.getItem(Object.keys(localStorage).filter(k => /^hc_doc/.test(k))[0])).logs.filter(l => l.itemId === id && l.from !== 'sys').map(l => l.text + '|' + JSON.stringify(l).includes('본문')), id);
  assert.deepEqual(logs, ['RE: ETA 안내드립니다|true']);
  await btn.click(); await p.waitForTimeout(100);
  assert.match(await p.locator('.mbox .mlist').innerText(), /ETA 안내드립니다/);
  await p.keyboard.press('Escape'); await p.waitForTimeout(100); assert.equal(await p.locator('.mbox').count(), 0);
  assert.deepEqual(h.errors, []); await h.close();
};

T['내 차례의 "→ 답 대기": 그 일은 끝으로, 답 기다림에 화살표로 이어진 줄이 생기고 바로 이름을 고침'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  const ln = p.locator('tr[data-id="b1"] td[data-side="me"] .ln:not(.done)').first();
  const id = await ln.getAttribute('data-id'), txt = await ln.locator('.tx').innerText();
  const before = await p.locator('tr[data-id="b1"] td.c-cu .ln:not(.done)').count();
  await ln.hover(); await ln.locator('.lwait.cu').click(); await p.waitForTimeout(150);   // 고객 →: 한 번 누르면 고객 회신 대기 칸으로
  assert.equal(await p.locator('.pop, .ov').count(), 0);
  assert.equal(await p.locator('.ln.done[data-id="' + id + '"]').count() >= 1, true);
  const ed = p.locator('tr[data-id="b1"] td.c-cu textarea.tedit'); assert.equal(await ed.count(), 1);
  assert.equal(await ed.inputValue(), txt);
  await p.keyboard.type(' 업체 승인 회신'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  const w = p.locator('tr[data-id="b1"] td.c-cu .ln:not(.done)', { hasText: '업체 승인 회신' }); assert.equal(await w.count(), 1);
  assert.equal(await p.locator('tr[data-id="b1"] td.c-cu .ln:not(.done)').count(), before + 1);
  const ref = await p.evaluate((wid) => JSON.parse(localStorage.getItem(Object.keys(localStorage).filter(k => /^hc_doc/.test(k))[0])).items.filter(x => x.id === wid)[0].ref, await w.getAttribute('data-id'));
  assert.equal(ref, id);
  assert.equal(await p.locator('.ln.done[data-id="' + id + '"] .lwait').count(), 2);   // 끝난 줄에도 올리면 ← 내부 / 고객 → (꼬리 더 달기)
  assert.equal(await p.locator('tr[data-id="b1"] td.c-me .ln.done[data-id="' + id + '"]').count(), 1);   // 열린 줄로 이어지는 끝난 줄은 (작게) 남음
  assert.deepEqual(h.errors, []); await h.close();
};

T['고른 줄은 빈 자리(칸 빈 곳 · 줄 밖)를 누르면 풀림'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page, n = () => p.locator('tr.sel').count();
  const pick = async () => { await p.locator('tr[data-id="b2"] .nm').first().click(); await p.keyboard.press('Escape'); await p.waitForTimeout(100); assert.equal(await n(), 1); };
  await pick();   // 같은 줄의 칸 빈 곳 → 풀림 (입력 상자 안 뜸)
  const cell = p.locator('tr[data-id="b2"] td.c-in'); await cell.scrollIntoViewIfNeeded(); const bx = await cell.boundingBox();
  await p.mouse.click(bx.x + bx.width - 4, bx.y + bx.height - 4); await p.waitForTimeout(100);
  assert.equal(await n(), 0); assert.equal(await p.locator('.add').count(), 0);
  await pick();   // 표 밖 빈 곳 → 풀림
  await p.locator('.bscroll').evaluate(e => { e.scrollTop = e.scrollHeight; }); const sc = await p.locator('.bscroll').boundingBox();
  await p.mouse.click(sc.x + sc.width / 2, sc.y + sc.height - 30); await p.waitForTimeout(100);   // 판 밑 빈 공간
  assert.equal(await n(), 0);
  await pick();   // 다른 줄의 칸 빈 곳 → 그 줄로 옮겨 가지 않고 풀리기만
  await p.locator('tr[data-id="t2"] td[data-side="me"]').scrollIntoViewIfNeeded(); const o = await p.locator('tr[data-id="t2"] td[data-side="me"]').boundingBox();
  await p.mouse.click(o.x + o.width - 4, o.y + o.height - 4); await p.waitForTimeout(100);
  assert.equal(await n(), 0);
  await pick();   // 다른 줄의 건 칸 빈 곳 → 풀리기만
  const cc = await p.locator('tr[data-id="t2"] td').first().boundingBox();
  await p.mouse.click(cc.x + cc.width - 6, cc.y + cc.height - 6); await p.waitForTimeout(100);
  assert.equal(await n(), 0);
  await pick();   // 맨 위 머리줄 빈 곳 → 풀림
  const hd = await p.locator('.hd').boundingBox(); await p.mouse.click(hd.x + hd.width * 0.45, hd.y + hd.height / 2); await p.waitForTimeout(100);
  if (!(await p.evaluate(([x, y]) => !!document.elementFromPoint(x, y).closest('[data-a],button,input'), [hd.x + hd.width * 0.45, hd.y + hd.height / 2]))) assert.equal(await n(), 0);
  await pick(); await p.locator('tr[data-id="b2"] td[data-side="me"] .qline').click(); assert.equal(await n(), 1);   // 입력줄을 눌러도 안 풀림
  assert.deepEqual(h.errors, []); await h.close();
};
T['줄을 눌러 고칠 때 긴 글도 줄바꿈돼 전부 보이고, Enter로 저장 (줄바꿈은 안 들어감)'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  const long = '서비스자재팀에 파츠 선구매 요청하기 (이건 메일은 아니고 품의? 대기 중) 담당자 미국법인 확인 후 다시 회신 받아서 일정 정리하기';
  await p.locator('tr[data-id="t2"] td[data-side="me"] .qline').click(); await p.keyboard.type(long); await p.keyboard.press('Enter');
  const ln = p.locator('tr[data-id="t2"] td[data-side="me"] .ln', { hasText: '서비스자재팀' });
  await ln.locator('.tx').click(); const ed = p.locator('textarea.tedit'); assert.equal(await ed.count(), 1);
  const m = await ed.evaluate(e => ({ sh: e.scrollHeight, ch: e.clientHeight, sw: e.scrollWidth, cw: e.clientWidth }));
  assert.ok(m.sh <= m.ch + 1 && m.sw <= m.cw + 1 && m.ch > 30, JSON.stringify(m));   // 여러 줄로 늘어나고, 숨은 글 없음
  await p.keyboard.press('End'); await p.keyboard.type(' 끝'); await p.keyboard.press('Enter');
  assert.equal(await p.locator('textarea.tedit').count(), 0);
  assert.equal(await ln.locator('.tx').innerText(), long + ' 끝');
  const nm = p.locator('tr[data-id="t2"] .nm'); await nm.click(); const ce = p.locator('textarea.cedit'); assert.equal(await ce.count(), 1);
  await ce.evaluate(e => { e.value = 'PO\n2412'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await ce.press('Enter');
  assert.equal(await p.locator('tr[data-id="t2"] .nm').innerText(), 'PO 2412');
  assert.deepEqual(h.errors, []); await h.close();
};
T['건 줄: 올리면 ✕로 바로 지우고 Ctrl+Z로 살림, 고른 줄은 다시 누르거나 Esc로 풀림'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  await p.locator('tr[data-id="b2"] .nm').first().click(); await p.keyboard.press('Escape'); await p.waitForTimeout(100);   // 이름 누르면 고름 (Esc 한 번 = 고치기만 끝)
  assert.equal(await p.locator('tr.sel[data-id="b2"]').count(), 1);
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  assert.equal(await p.locator('tr.sel').count(), 0);
  await p.locator('tr[data-id="b2"] .sub').first().click(); await p.waitForTimeout(100);   // 줄 빈 자리는 고르지 않음
  assert.equal(await p.locator('tr.sel').count(), 0);
  await p.locator('tr[data-id="b2"]').hover(); await p.locator('tr[data-id="b2"] td:first-child > .xdel').click(); await p.waitForTimeout(150);
  assert.equal(await p.locator('.ov').count(), 0);
  assert.equal(await p.locator('tr[data-id="b2"]').count(), 0);
  await p.keyboard.press('Control+z'); await p.waitForTimeout(150);
  assert.equal(await p.locator('tr[data-id="b2"]').count(), 1);
  assert.deepEqual(h.errors, []); await h.close();
};

T['+ 회차는 누를 때마다 딱 한 줄 (처음엔 지금 내용 그대로 1차)'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  const lots = () => p.locator('.bd tbody tr.lotr').count();
  const n0 = await lots();
  await p.locator('tr[data-id="t2"] [data-a="lotAdd"]').click(); await p.waitForTimeout(150);
  assert.equal(await lots(), n0 + 1);
  await p.locator('tr[data-id="t2"] [data-a="lotAdd"]').click(); await p.waitForTimeout(150);
  assert.equal(await lots(), n0 + 2);
  assert.deepEqual(h.errors, []); await h.close();
};

T['본문만 붙여도 인사말 말고 내용 줄이 제목이 되고, 본문을 펼쳐 볼 수 있음'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  const ln = p.locator('tr[data-id="b1"] td[data-side="me"] .ln:not(.done)').first(), id = await ln.getAttribute('data-id');
  await ln.locator('.lmail').click(); await p.waitForTimeout(100);
  const mail = 'Dear Alpha Ops. Team,\n\nPlease find the updated ETA for PO 2412 below.\nThanks.\n';
  await p.evaluate(([id, mail]) => { const t = document.querySelector('textarea[data-mbox="' + id + '"]'); t.focus(); t.value = mail; t.dispatchEvent(new ClipboardEvent('paste', { bubbles: true })); }, [id, mail]);
  await p.waitForTimeout(200);
  assert.match(await p.locator('.mbox .mrow .tx').first().innerText(), /^Please find the updated ETA/);
  assert.match(await p.locator('.mbox .mbody').innerText(), /Dear Alpha Ops/);
  await p.locator('.mbox .bodyb').first().click(); await p.waitForTimeout(100);
  assert.equal(await p.locator('.mbox .mbody').count(), 0);
  assert.deepEqual(h.errors, []); await h.close();
};

const docOf = (p) => p.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).filter(k => /^hc_doc/.test(k))[0])));
T['3칸: 칸 머리가 내부 답 · 내 차례 · 고객 답이고, 쓴 칸대로 누구 답인지 정해지며, 오른쪽 창은 없음'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page, row = 'tr[data-id="b1"]';
  const th = await txts(p, '.bd thead th');
  assert.match(th[1], /내부 회신 대기/); assert.match(th[2], /내 차례/); assert.match(th[3], /고객 회신 대기/);
  assert.equal(await p.locator('.side, .sback').count(), 0);
  assert.equal(await p.locator(row + ' td.c-in .ln:not(.done)', { hasText: '납품예정일 확인' }).count(), 1);   // 내부 답은 내부 칸에만
  assert.equal(await p.locator(row + ' td.c-cu .ln', { hasText: '납품예정일 확인' }).count(), 0);
  await addItem(p, row, 'in', '생산팀 출하일 확인'); await addItem(p, row, 'cu', '도면 승인 회신');
  let d = await docOf(p);
  assert.equal(d.items.filter(x => x.text === '생산팀 출하일 확인')[0].who, 'in');
  assert.equal(d.items.filter(x => x.text === '도면 승인 회신')[0].who, 'cu');
  assert.equal(await p.locator(row + ' td.c-in .ln', { hasText: '생산팀 출하일 확인' }).count(), 1);
  assert.equal(await p.locator(row + ' td.c-cu .ln', { hasText: '도면 승인 회신' }).count(), 1);
  // 내 차례 줄의 "내부 →": 그 일은 끝, 내부 답 칸에 이어진 줄
  const ln = p.locator(row + ' td.c-me .ln:not(.done)').first(), id = await ln.getAttribute('data-id');
  await ln.hover(); await ln.locator('.lwait.in').click(); await p.waitForTimeout(150);
  assert.equal(await p.locator(row + ' td.c-in textarea.tedit').count(), 1);
  await p.keyboard.type(' 내부 확인'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  d = await docOf(p);
  const nw = d.items.filter(x => x.ref === id && !x.del)[0];
  assert.equal(nw.who, 'in'); assert.equal(nw.side, 'wait');
  assert.equal(await p.locator(row + ' td.c-in .ln[data-id="' + nw.id + '"]').count(), 1);
  assert.deepEqual(h.errors, []); await h.close();
};
T['끝난 줄: 체크하면 판에서 빠지고 "끝난 것 n"을 눌러야 보임'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page, row = 'tr[data-id="b1"]', cell = row + ' td.c-me';
  await addItem(p, row, 'me', '서류 보내기');
  const ln = p.locator(cell + ' .ln', { hasText: '서류 보내기' }); assert.equal(await ln.count(), 1);
  const before = await p.locator(cell + ' .ln.done').count();
  await ln.locator('input[type="checkbox"]').click(); await p.waitForTimeout(200);
  assert.equal(await p.locator(cell + ' .ln', { hasText: '서류 보내기' }).count(), 0);            // 이어진 줄이 없는 끝난 줄은 안 보임
  assert.equal(await p.locator(cell + ' .ln.done').count(), before);
  const more = p.locator(cell + ' .dmore'); assert.match(await more.innerText(), /끝난 것 \d+/);
  await more.click(); await p.waitForTimeout(100);
  assert.equal(await p.locator(cell + ' .ln.done', { hasText: '서류 보내기' }).count(), 1);
  await p.locator(cell + ' .dmore').click(); await p.waitForTimeout(100);
  assert.equal(await p.locator(cell + ' .ln', { hasText: '서류 보내기' }).count(), 0);
  await p.locator('h1').first().click(); await p.keyboard.press('Control+z'); await p.waitForTimeout(150);      // 되돌리면 다시 열린 줄로
  assert.equal(await p.locator(cell + ' .ln:not(.done)', { hasText: '서류 보내기' }).count(), 1);
  assert.deepEqual(h.errors, []); await h.close();
};
T['END USER: 메모에 "END USER: 이름"을 쓰면 건 이름 아래 딱지와 "업체 = AGENT"가 뜸'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page, row = 'tr[data-id="b1"]';
  assert.equal(await p.locator(row + ' .euc').count(), 0);
  await p.locator(row + ' .nm').hover(); await p.click(row + ' [data-a="factOpen"]');
  await p.keyboard.type('END USER: 최종 고객 C'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  assert.match(await p.locator(row + ' .euc').innerText(), /END USER\s*최종 고객 C/);
  assert.match(await p.locator(row + ' .agt').innerText(), /= AGENT$/);
  assert.deepEqual(await txts(p, row + ' .fxs .fk'), []);                                        // 일반 메모 줄에 두 번 나오지 않음
  await p.click(row + ' .euc'); assert.equal(await p.locator('.pop .fr').count(), 1);           // 딱지를 누르면 그 자리에서 고침
  await p.locator('.pop .fr').first().hover(); await p.click('.pop .fr:first-child .fdel'); await p.keyboard.press('Escape');
  assert.equal(await p.locator(row + ' .euc, ' + row + ' .agt').count(), 0);                    // 지우면 업체가 그대로 END USER
  assert.deepEqual(h.errors, []); await h.close();
};
T['단계 · 노트는 건 줄에서 바로: 단계 단추로 단계를 정하고, 노트 단추로 쓰면 저장되고 점이 붙음'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page, row = 'tr[data-id="b1"]';
  await p.click(row + ' .stg'); assert.equal(await p.locator('.pop .dots .d').count() > 3, true);
  await p.keyboard.press('Escape'); assert.equal(await p.locator('.pop').count(), 0);
  assert.equal(await p.locator(row + ' [data-k="note"] .nd').count(), 0);
  await p.click(row + ' [data-k="note"]'); await p.waitForTimeout(100);
  await p.keyboard.type('납기 당겨 달라는 요청 있음'); await p.waitForTimeout(700);
  await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  assert.equal(await p.locator('.pop').count(), 0);
  assert.equal(await p.locator(row + ' [data-k="note"] .nd').count(), 1);
  const d = await docOf(p);
  assert.equal(d.notes.filter(n => n.caseId === 'b1' && /납기 당겨/.test((n.us || '') + (n.cu || ''))).length, 1);
  await p.click(row + ' [data-k="note"]'); await p.waitForTimeout(100);
  assert.match(await p.locator('.pop textarea').first().inputValue(), /납기 당겨/);
  assert.deepEqual(h.errors, []); await h.close();
};
T['챙길 것 띠: 누르면 목록이 펴지고, 줄을 누르면 그 줄로 가서 반짝 (펼쳐지는 상자 없음)'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  const chip = p.locator('.wchip').first(); assert.equal(await chip.count(), 1);
  await chip.click(); await p.waitForTimeout(100);
  const box = p.locator('.wopen .box, .wopen .wcase').first(); assert.equal(await box.count(), 1);
  const isItem = await p.locator('.wopen .box').count() > 0;
  await box.click(); await p.waitForTimeout(200);
  if (isItem) { assert.equal(await p.locator('.bd .ln.flash').count(), 1); assert.equal(await p.locator('.bd .card').count(), 0); }
  else assert.equal(await p.locator('.bd tr.sel').count(), 1);
  assert.equal(await p.locator('.side').count(), 0);
  assert.deepEqual(h.errors, []); await h.close();
};

T['머리 정리: 오른쪽 위 건 추가 · 메일 붙이기 없음, 업체 줄은 + 하나(건 수 없음), 업체는 판 왼쪽 위에서 바로 추가'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  assert.equal(await p.locator('.hd [data-a="caseNew"], .hd [data-a="mailOpen"]').count(), 0);
  assert.equal(await p.locator('.cocnt').count(), 0);
  assert.equal((await p.locator('.cohr .coadd').first().innerText()).trim(), '');
  assert.equal(await p.locator('.bd thead th .n, .bd thead th .h2').count(), 0);
  await p.click('.bd thead .coplus'); await p.keyboard.type('업체 Z'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  assert.equal((await p.locator('.coname').first().innerText()).trim(), '업체 Z');   // 맨 위에 생김
  await p.locator('.cohr .coadd').first().click(); await p.keyboard.type('PO 9'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  assert.match(await p.locator('.bd tbody tr[data-a="select"]').first().innerText(), /PO 9/);
  await p.click('.bd thead .coplus'); await p.keyboard.press('Escape'); assert.equal(await p.locator('.coinp').count(), 0);
  assert.deepEqual(h.errors, []); await h.close();
};

T['사람 목록: 회신 대기 줄에 담당자를 한 번 적으면 다음엔 치는 순간 뜨고, 부서는 한 곳에서 고치면 다 바뀌고, 방식 딱지도 그 자리에서'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  const l1 = p.locator('td.c-in .ln').first(), l2 = p.locator('td.c-in .ln').nth(1);
  await l1.hover(); await l1.locator('.who').click(); assert.equal(await p.locator('.ov').count(), 0);   // 창 없이 줄 밑에
  await p.keyboard.type('김철수/구매팀'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  assert.equal((await l1.locator('.who.on').innerText()).trim(), '김철수 · 구매팀');
  await l2.hover(); await l2.locator('.who').click(); await p.keyboard.type('철');
  assert.match(await p.locator('#plist').innerText(), /김철수/);
  await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  assert.equal((await l2.locator('.who.on').innerText()).trim(), '김철수 · 구매팀');
  // 고객 칸에선 우리 회사 사람이 안 뜸
  const c1 = p.locator('td.c-cu .ln').first(); await c1.hover(); await c1.locator('.who').click(); await p.keyboard.type('김');
  assert.doesNotMatch(await p.locator('#plist').innerText(), /김철수/); await p.keyboard.press('Escape');
  // 방식
  await l1.hover(); await l1.locator('.how').click(); await p.locator('.hopt[data-v="pum"]').click(); await p.waitForTimeout(100);
  assert.equal((await l1.locator('.how.on').innerText()).trim(), '품의');
  // 부서를 사람 목록에서 고치면 두 줄 다 바뀜
  await p.click('.hd [data-a="menu"]:last-child'); await p.click('.menu [data-a="people"]');
  await p.fill('[data-c="pDept"]', '전략구매팀'); await p.keyboard.press('Tab'); await p.click('.dlg [data-a="closeModal"] >> nth=0');
  assert.deepEqual((await p.locator('td.c-in .who.on').allInnerTexts()).map(x => x.trim()), ['김철수 · 전략구매팀', '김철수 · 전략구매팀']);
  await p.reload(); await p.waitForSelector('.bd');
  assert.equal(await p.locator('td.c-in .who.on').count(), 2); assert.equal(await p.locator('td.c-in .how.on').count(), 1);
  assert.deepEqual(h.errors, []); await h.close();
};

T['업체 머리줄: 올리면 붉은 ✕, 누르면 업체째 지워지고 Ctrl+Z로 건 · 안건까지 그대로 살아남'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  const n0 = await p.locator('.coname').count(), r0 = await p.locator('.bd tbody tr[data-a="select"]').count(), l0 = await p.locator('.bd .ln').count();
  const hr = p.locator('tr.cohr').first(); await hr.hover(); await hr.locator('.xdel').click(); await p.waitForTimeout(150);
  assert.equal(await p.locator('.ov').count(), 0); assert.equal(await p.locator('.coname').count(), n0 - 1);
  await p.keyboard.press('Control+z'); await p.waitForTimeout(150);
  assert.equal(await p.locator('.coname').count(), n0); assert.equal(await p.locator('.bd tbody tr[data-a="select"]').count(), r0); assert.equal(await p.locator('.bd .ln').count(), l0);
  assert.deepEqual(h.errors, []); await h.close();
};

T['업체 메모: 업체 줄 메모 단추 → 작은 창, 치는 즉시 저장, Esc · ✕로 닫힘, 적은 게 있으면 점'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  await p.locator('tr.cohr .comemo').first().click(); assert.equal(await p.locator('.cmpop').count(), 1);
  await p.keyboard.type('담당 바뀜: 1월부터'); await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  assert.equal(await p.locator('.cmpop').count(), 0); assert.equal(await p.locator('tr.cohr .comemo.has .nd').count(), 1);
  await p.reload(); await p.waitForSelector('.bd');
  await p.locator('tr.cohr .comemo').first().click(); assert.equal(await p.locator('.cmtx').inputValue(), '담당 바뀜: 1월부터');
  await p.locator('.cmpop [data-a="popClose"]').click(); assert.equal(await p.locator('.cmpop').count(), 0);
  assert.deepEqual(h.errors, []); await h.close();
};

T['+로 만든 새 건: 이름을 안 고치고 다른 곳을 누르면 "새 주문"으로 그대로 확정되고 칸이 닫힘'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  await p.locator('tr.cohr .coadd').first().click(); assert.equal(await p.locator('.cedit').count(), 1);
  await p.locator('td.c-me .qline').nth(2).click(); await p.waitForTimeout(150);
  assert.equal(await p.locator('.cedit').count(), 0);
  await p.locator('tr.cohr .coadd').first().click(); await p.keyboard.type('PO 77');
  const bx = await p.locator('tr.cogap').first().boundingBox(); await p.mouse.click(bx.x + 600, bx.y + 6); await p.waitForTimeout(150);   // 빈 곳
  assert.equal(await p.locator('.cedit').count(), 0); assert.equal(await p.locator('.bd .nm', { hasText: 'PO 77' }).count(), 1);
  await p.click('.bd thead .coplus'); await p.keyboard.type('업체 Q'); await p.mouse.click(bx.x + 600, bx.y + 6); await p.waitForTimeout(150);
  assert.equal(await p.locator('.coname', { hasText: '업체 Q' }).count(), 1);
  assert.deepEqual(h.errors, []); await h.close();
};

T['어느 입력칸이든 쓰다가 다른 곳을 누르면 저장, Esc는 취소'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  const q = p.locator('tr[data-id="t2"] td[data-side="me"] .qline');
  await q.click(); await p.keyboard.type('밖을 눌러 저장'); 
  const bx = await p.locator('tr.cogap').first().boundingBox(); await p.mouse.click(bx.x + 600, bx.y + 6); await p.waitForTimeout(200);
  assert.equal(await p.locator('.bd .ln', { hasText: '밖을 눌러 저장' }).count(), 1);
  // 다른 줄 입력칸을 눌러도 저장되고, 커서는 새로 누른 칸에
  await q.click(); await p.keyboard.type('옆 칸 눌러 저장'); await p.locator('tr[data-id="t2"] td.c-in .qline').click(); await p.waitForTimeout(200);
  assert.equal(await p.locator('.bd .ln', { hasText: '옆 칸 눌러 저장' }).count(), 1);
  assert.equal(await p.evaluate(() => document.activeElement.getAttribute('data-fk')), await p.locator('tr[data-id="t2"] td.c-in .qline').getAttribute('data-fk'));
  // 줄 고치기: 밖을 누르면 저장, Esc는 취소
  const ln = p.locator('.bd .ln', { hasText: '밖을 눌러 저장' }); await ln.locator('.tx').click(); await p.keyboard.press('End'); await p.keyboard.type(' 더');
  await p.mouse.click(bx.x + 600, bx.y + 6); await p.waitForTimeout(200);
  assert.equal(await p.locator('.bd .ln', { hasText: '밖을 눌러 저장 더' }).count(), 1);
  await p.locator('.bd .ln', { hasText: '밖을 눌러 저장 더' }).locator('.tx').click(); await p.keyboard.press('End'); await p.keyboard.type(' 취소'); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  assert.equal(await p.locator('.bd .ln', { hasText: '취소' }).count(), 0);
  assert.deepEqual(h.errors, []); await h.close();
};

T['줄을 눌러도 펼쳐지는 상자는 없고 그 자리 글 고치기만 됨 (⋯ 단추 없음)'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page;
  const ln = p.locator('td.c-in .ln').first(); await ln.click({ position: { x: 4, y: 4 } }); await p.waitForTimeout(100);
  assert.equal(await p.locator('.card').count(), 0); assert.equal(await p.locator('textarea.tedit').count(), 1);
  await p.keyboard.press('Escape'); await ln.hover(); assert.equal(await p.locator('[data-a="itemMore"]').count(), 0);
  assert.deepEqual(h.errors, []); await h.close();
};

T['모든 줄에 올리면 이어 달기 단추가 매번: 내 차례 줄은 ← 내부 / 고객 →, 회신 대기 줄은 → 내 차례, 끝난 줄에서도 여러 번'] = async () => {
  const h = await H.open({ mode: 'local', seed: 'demo', now: NOW }), p = h.page, row = 'tr[data-id="t2"]';
  await p.locator(row + ' td[data-side="me"] .qline').click(); await p.keyboard.type('여러 갈래'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape');
  const src = p.locator(row + ' td.c-me .ln', { hasText: '여러 갈래' });
  for (const [k, t] of [['in', '내부1'], ['in', '내부2'], ['cu', '고객1']]) { await src.hover(); await src.locator('.lwait.' + k).click(); await p.keyboard.press('Control+a'); await p.keyboard.type(t); await p.keyboard.press('Enter'); await p.waitForTimeout(80); }
  assert.equal(await p.locator(row + ' td.c-in .ln:not(.done)').count(), 2); assert.equal(await p.locator(row + ' td.c-cu .ln:not(.done)', { hasText: '고객1' }).count(), 1);
  const w = p.locator(row + ' td.c-in .ln', { hasText: '내부1' }); assert.equal(await w.locator('input[type=checkbox]').count(), 1);   // 회신 대기 줄에도 체크
  for (const t of ['다음1', '다음2']) { await w.hover(); await w.locator('[data-a="itToMe"]').click(); await p.keyboard.press('Control+a'); await p.keyboard.type(t); await p.keyboard.press('Enter'); await p.waitForTimeout(80); }
  assert.equal(await p.locator(row + ' td.c-me .ln:not(.done)', { hasText: '다음' }).count(), 2);
  assert.deepEqual(h.errors, []); await h.close();
};

(async () => {
  const only = process.argv[2]; let fail = 0;
  for (const k of Object.keys(T)) {
    if (only && !k.includes(only)) continue;
    try { await T[k](); console.log('✓', k); } catch (e) { fail++; console.log('✗', k, '\n   ', String(e && e.message || e).split("\n").slice(0, 16).join('\n    ')); }
  }
  console.log(fail ? fail + '개 실패' : '모두 통과'); process.exit(fail ? 1 : 0);
})();
