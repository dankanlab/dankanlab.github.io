const H = require('/home/user/dankanlab.github.io/hangcha/dev/harness.js');
const S = '/home/user/dankanlab.github.io/hangcha/dev/shots/';
(async () => {
  for (const vp of [{ width: 1600, height: 900 }, { width: 412, height: 900 }]) {
    const h = await H.open({ seed: 'demo', viewport: vp }); const p = h.page; const w = vp.width;
    await p.click('[data-a="menu"]'); await p.click('[data-a="settings"]');
    await p.fill('[data-m="modal.air"]', '5'); await p.fill('[data-m="modal.sea"]', '30'); await p.click('[data-a="settingsSave"]'); await p.waitForTimeout(200);
    await p.locator('[data-a="caseNew"]').first().click(); await p.fill('[data-fk="cname"]', 'PO 5005');
    await p.fill('[data-fk="lotCnt"]', '2'); await p.locator('[data-fk="lotCnt"]').dispatchEvent('change'); await p.waitForTimeout(150);
    const R = () => p.locator('.lotrow').nth(0);
    await R().locator('[data-a="shipMode"][data-v="sea"]').click(); await p.waitForTimeout(100);
    await R().locator('.lds').nth(1).locator('.ds-m').selectOption('4'); await p.waitForTimeout(100);
    await R().locator('.lds').nth(1).locator('.ds-d').selectOption('30'); await p.waitForTimeout(150);
    const ship = async () => [await R().locator('.lds').nth(0).locator('.ds-y').inputValue(), await R().locator('.lds').nth(0).locator('.ds-m').inputValue(), await R().locator('.lds').nth(0).locator('.ds-d').inputValue(), await R().locator('.dl.in').innerText()].join('/');
    console.log(w, 'sea ship', await ship());
    await R().locator('[data-a="shipMode"][data-v="air"]').click(); await p.waitForTimeout(150);
    console.log(w, 'air ship', await ship());
    await R().locator('.lds').nth(0).locator('.ds-d').selectOption('1'); await p.waitForTimeout(150);
    await R().locator('[data-a="shipMode"][data-v="sea"]').click(); await p.waitForTimeout(150);
    console.log(w, 'manual kept', await ship());
    await p.screenshot({ path: S + 'm-dlg-' + w + '.png' });
    await p.click('[data-a="caseSave"]'); await p.waitForTimeout(300);
    console.log(w, 'sub', await p.locator('tr.lotr', { hasText: 'PO' }).count(), await p.locator('tr.lotr .sub').allInnerTexts().then(a => a.filter(x => /해운|항공/.test(x))));
    // side: switch lot 2 mode, set 반입 → auto
    const row = p.locator('tr.lotr .sub', { hasText: '해운' }).first(); await row.click(); await p.waitForTimeout(200);
    await p.locator('.side [data-a="select"]', { hasText: '주문 보기' }).click(); await p.waitForTimeout(200);
    const L2 = () => p.locator('.lr').nth(1);
    await L2().locator('[data-a="shipMode"][data-v="air"]').click(); await p.waitForTimeout(200);
    await L2().locator('.lds').nth(1).locator('.ds-m').selectOption('6'); await p.waitForTimeout(200);
    await L2().locator('.lds').nth(1).locator('.ds-d').selectOption('10'); await p.waitForTimeout(200);
    console.log(w, 'side lot2 ship', await L2().locator('.lds').nth(0).locator('.ds-m').inputValue(), await L2().locator('.lds').nth(0).locator('.ds-d').inputValue(), 'still order?', await p.locator('.side h2').innerText());
    await p.locator('.side').screenshot({ path: S + 'm-side-' + w + '.png' });
    console.log(w, 'errors', h.errors); await h.close();
  }
})();
