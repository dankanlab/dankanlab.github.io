const H = require('/home/user/dankanlab.github.io/hangcha/dev/harness.js');
const S = '/home/user/dankanlab.github.io/hangcha/dev/shots/';
(async () => {
  for (const vp of [{ width: 1600, height: 900 }, { width: 412, height: 900 }]) {
    const h = await H.open({ seed: 'demo', viewport: vp }); const p = h.page; const w = vp.width;
    const row = () => p.locator('tr[data-id="t1l3"]');
    console.log(w, 'efs', await row().locator('.ef').allInnerTexts());
    await row().locator('.ef[data-k="date"]').click(); await p.waitForTimeout(150);
    await p.locator('.efp .ds-m').selectOption('5'); await p.waitForTimeout(150);
    await p.locator('.efp .ds-d').selectOption('20'); await p.waitForTimeout(150);
    console.log(w, 'pop still', await p.locator('.efp').count(), 'toast', await p.locator('#toast').innerText());
    await p.screenshot({ path: S + 'ef-pop-' + w + '.png' });
    await row().locator('.ef[data-k="mode"]').click(); await p.waitForTimeout(150);
    console.log(w, 'pop switched to', await p.locator('.efp .ph').innerText());
    await p.locator('.efp [data-v="sea"]').click(); await p.waitForTimeout(150);
    await row().locator('.ef[data-k="qty"]').click(); await p.waitForTimeout(150);
    console.log(w, 'qty focused', await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-fk')));
    await p.keyboard.press('Control+A'); await p.keyboard.type('7'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    console.log(w, 'after', await row().locator('.ef').allInnerTexts(), 'pop', await p.locator('.efp').count());
    // 바깥 누르면 닫힘
    await row().locator('.ef[data-k="ship"]').click(); await p.waitForTimeout(150);
    await p.mouse.click(w > 700 ? 800 : 200, w > 700 ? 860 : 120); await p.waitForTimeout(150);
    console.log(w, 'closed by outside', await p.locator('.efp').count());
    // 되돌리기
    await row().locator('.ef[data-k="date"]').click(); await p.locator('.efp .ds-d').selectOption('25'); await p.waitForTimeout(150);
    await p.click('#toast [data-a="undo"]'); await p.waitForTimeout(200);
    console.log(w, 'after undo', await row().locator('.ef[data-k="date"]').innerText());
    // 이름 두 번 누르기
    await row().locator('.nm').dblclick(); await p.waitForTimeout(150);
    await p.keyboard.press('Control+A'); await p.keyboard.type('3차 (예비)'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    console.log(w, 'name', await row().locator('.nm').innerText());
    await p.screenshot({ path: S + 'ef-board-' + w + '.png' });
    console.log(w, 'errors', h.errors); await h.close();
  }
})();
