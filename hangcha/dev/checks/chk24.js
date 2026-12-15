const H = require('/home/user/dankanlab.github.io/hangcha/dev/harness.js');
const S = '/home/user/dankanlab.github.io/hangcha/dev/shots/';
(async () => {
  for (const vp of [{ width: 1600, height: 900 }, { width: 412, height: 900 }]) {
    const h = await H.open({ seed: 'demo', viewport: vp }); const p = h.page; const w = vp.width;
    console.log(w, 'subs', await p.locator('tr.lotr .sub').allInnerTexts());
    await p.screenshot({ path: S + 'd2-board-' + w + '.png' });
    await p.locator('[data-a="caseNew"]').first().click(); await p.fill('[data-fk="cname"]', 'PO 2002');
    await p.fill('[data-fk="lotQty"]', '6'); await p.locator('[data-fk="lotQty"]').dispatchEvent('change');
    await p.fill('[data-fk="lotCnt"]', '2'); await p.locator('[data-fk="lotCnt"]').dispatchEvent('change'); await p.waitForTimeout(150);
    const r0 = p.locator('.lotrow').nth(0);
    await r0.locator('.lds').nth(0).locator('.ds-m').selectOption('3'); await p.waitForTimeout(100);
    await p.locator('.lotrow').nth(0).locator('.lds').nth(0).locator('.ds-d').selectOption('20'); await p.waitForTimeout(100);
    await p.locator('.lotrow').nth(0).locator('.lds').nth(1).locator('.ds-m').selectOption('3'); await p.waitForTimeout(100);
    await p.locator('.lotrow').nth(0).locator('.lds').nth(1).locator('.ds-d').selectOption('10'); await p.waitForTimeout(150);
    console.log(w, 'clash warn in dlg', await p.locator('.lotrow .chip.red').count());
    await p.screenshot({ path: S + 'd2-dlg-' + w + '.png' });
    await p.click('[data-a="caseSave"]'); await p.waitForTimeout(300);
    const row = p.locator('tr.lotr', { hasText: '출하 3/20' });
    console.log(w, 'new lot sub', await row.locator('.sub').innerText());
    await row.locator('.nm').click(); await p.waitForTimeout(300);
    await p.locator('.side [data-a="select"]', { hasText: '주문 보기' }).click(); await p.waitForTimeout(300);
    console.log(w, 'clash chip in lot list', await p.locator('.lr .chip.red').count());
    await p.locator('.lr').nth(0).locator('.ef[data-k="date"]').click(); await p.locator('.pop .ds-m').selectOption('4'); await p.waitForTimeout(300);   // 회차 목록의 반입 딱지를 눌러 그 자리에서 고침
    console.log(w, 'after fix clash chips', await p.locator('.lr .chip.red').count(), await p.locator('.lr').nth(0).locator('.ef[data-k="date"]').innerText());
    await p.keyboard.press('Escape');
    await p.locator('.side').screenshot({ path: S + 'd2-side-' + w + '.png' });
    console.log(w, 'strip', await p.locator('.strip .dt').allInnerTexts().then(a => a.slice(0, 4).map(x => x.replace(/\n/g, ' '))));
    console.log(w, 'errors', h.errors); await h.close();
  }
})();
