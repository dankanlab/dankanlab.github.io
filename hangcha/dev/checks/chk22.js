const H = require('/home/user/dankanlab.github.io/hangcha/dev/harness.js');
const S = '/home/user/dankanlab.github.io/hangcha/dev/shots/';
(async () => {
  for (const vp of [{ width: 1600, height: 900 }, { width: 412, height: 900 }]) {
    const h = await H.open({ seed: 'demo', viewport: vp }); const p = h.page; const w = vp.width;
    await p.screenshot({ path: S + 'o-board-' + w + '.png' });
    console.log(w, 'rows', await p.locator('.bd tbody tr').evaluateAll(e => e.slice(0, 6).map(x => x.getAttribute('data-id') + ':' + x.className)));
    // 접기
    await p.click('tr[data-id="t1"] .foldb'); await p.waitForTimeout(200);
    console.log(w, 'folded rows', await p.locator('tr.lotr').count(), await p.locator('tr[data-id="t1"] .fsum').innerText());
    await p.screenshot({ path: S + 'o-fold-' + w + '.png' });
    await p.reload(); await p.waitForSelector('.bd'); console.log(w, 'fold kept', await p.locator('tr.lotr').count());
    await p.click('tr[data-id="t1"] .foldb');
    // 새 주문
    await p.locator('[data-a="caseNew"]').first().click();
    await p.fill('[data-fk="cname"]', 'PO 2002');
    await p.fill('[data-fk="lotQty"]', '15'); await p.locator('[data-fk="lotQty"]').dispatchEvent('change');
    await p.fill('[data-fk="lotCnt"]', '5'); await p.locator('[data-fk="lotCnt"]').dispatchEvent('change'); await p.waitForTimeout(200);
    await p.locator('.lotrow').nth(0).locator('.ds-m').selectOption('3'); await p.waitForTimeout(150);
    await p.locator('.lotrow').nth(0).locator('.ds-d').selectOption('15'); await p.waitForTimeout(150);
    await p.locator('.lotrow').nth(1).locator('.ds-m').selectOption('5'); await p.waitForTimeout(150);
    await p.screenshot({ path: S + 'o-dlg-' + w + '.png' });
    await p.click('[data-a="caseSave"]'); await p.waitForTimeout(400);
    const ids = await p.locator('.bd tbody tr').evaluateAll(e => e.map(x => x.querySelector('.nm') && x.querySelector('.nm').textContent + '|' + (x.querySelector('.sub')||{}).textContent));
    console.log(w, ids.filter(x => x && (/PO 2002|^\dì°¨|차\|/.test(x))));
    // 회차 줄에 안건 쓰기 (PC)
    const lot = p.locator('tr.lotr', { hasText: '희망 도착 3/15' });
    console.log(w, 'lot row', await lot.count());
    await lot.locator('.nm').click(); await p.waitForTimeout(300);
    await p.screenshot({ path: S + 'o-lotside-' + w + '.png' });
    // 주문 상세에서 회차 목록 + 날짜 드롭다운 고치기
    await p.locator('[data-a="select"]', { hasText: '주문 보기' }).click(); await p.waitForTimeout(300);
    const lr = p.locator('.lr'); console.log(w, 'lot list', await lr.count());
    await lr.nth(2).locator('.ds-m').selectOption('7'); await p.waitForTimeout(300);
    console.log(w, 'after date set', await lr.nth(2).innerText(), 'sel still order?', await p.locator('.side h2').innerText());
    await p.locator('.side').screenshot({ path: S + 'o-orderside-' + w + '.png' });
    console.log(w, 'errors', h.errors);
    await h.close();
  }
})();
