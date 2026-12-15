const H = require('/home/user/dankanlab.github.io/hangcha/dev/harness.js');
const S = '/home/user/dankanlab.github.io/hangcha/dev/shots/';
(async () => {
  const h = await H.open({ seed: 'demo', viewport: { width: 1600, height: 900 } }); const p = h.page;
  const src = p.locator('tr[data-id="t1"] td[data-side="me"] .ln', { hasText: '확정 내용 고객 회신' });
  await src.click({ button: 'right' }); await p.click('.pop [data-a="linkStart"]'); await p.waitForTimeout(200);
  console.log('mode on', await p.locator('.linkbar').count(), 'targets', await p.locator('.cdot').count());
  await p.locator('tr[data-id="t1"] td[data-side="wait"] .ln', { hasText: '수정 사양서 회신' }).click(); await p.waitForTimeout(300);
  console.log('after target click: mode', await p.locator('.linkbar').count(), 'linked', await p.evaluate(() => JSON.stringify(Object.keys(localStorage).filter(k=>k.startsWith('hc_doc')).map(k=>JSON.parse(localStorage[k]).items.filter(i=>i.ref).length))));
  await src.click({ button: 'right' }); await p.click('.pop [data-a="linkStart"]'); await p.waitForTimeout(200);
  await p.mouse.click(1300, 860); await p.waitForTimeout(300);
  console.log('after blank click: mode', await p.locator('.linkbar').count());
  // 한 번에 보내는 주문
  await p.locator('[data-a="caseNew"]').first().click(); await p.fill('[data-fk="cname"]', 'PO 3003');
  await p.fill('[data-fk="lotQty"]', '4'); await p.locator('[data-fk="lotQty"]').dispatchEvent('change'); await p.waitForTimeout(100);
  await p.locator('.lotrow').nth(0).locator('.ds-m').selectOption('2'); await p.waitForTimeout(100);
  await p.click('[data-a="caseSave"]'); await p.waitForTimeout(300);
  const r = p.locator('.bd tbody tr', { hasText: 'PO 3003' });
  console.log('single order rows', await r.count(), await r.locator('.sub').innerText());
  await p.locator('.side [data-a="lotAdd"]').click(); await p.waitForTimeout(300);
  console.log('after split', await p.locator('.bd tbody tr.lotr').evaluateAll(e => e.map(x => x.querySelector('.nm').textContent + '|' + x.querySelector('.sub').textContent)).then(a => a.slice(-2)));
  console.log('dates', await p.evaluate(() => Object.keys(localStorage).filter(k=>k.startsWith('hc_doc')).map(k=>JSON.parse(localStorage[k]).cases.filter(c=>/PO 3003/.test(c.name)||c.kind==='lot').map(c=>c.name+':'+c.date+':'+c.kind+':'+c.tplId))));
  console.log('errors', h.errors); await h.close();
})();
