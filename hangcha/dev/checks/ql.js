const H = require('/home/user/dankanlab.github.io/hangcha/dev/harness.js');
(async () => { for (const w of [1600,2560]) { const h = await H.open({ seed: 'demo', viewport: { width: w, height: 1000 } }); const p = h.page;
  const cell = p.locator('tr[data-id="t1"] td[data-side="me"]'); const L = () => cell.locator('.ln:not(.done) .tx').allTextContents();
  console.log(w, 'qlines', await p.locator('.qline').count(), 'dim rows w/ qline', await p.locator('tr.dim .qline').count());
  const q = cell.locator('.qline'); await q.click(); await p.keyboard.type('하나'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  await p.keyboard.type('둘 내일'); await p.keyboard.press('Enter'); await p.waitForTimeout(150); await p.keyboard.type('셋'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  console.log('after enter x3', await L(), 'focus', await p.evaluate(()=>document.activeElement.className), 'val', await q.inputValue());
  // wait side
  const wq = p.locator('tr[data-id="t1"] td[data-side="wait"] .qline'); await wq.click(); await p.keyboard.type('답A'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  console.log('wait', await p.locator('tr[data-id="t1"] td[data-side="wait"] .ln .tx').allTextContents());
  // link then delete: link 하나 -> 답A via also? use data: make 답A ref 하나 via link mode
  await cell.locator('.ln',{hasText:'하나'}).click({button:'right'}); await p.locator('.pop [data-a="linkStart"]').click(); await p.waitForTimeout(150);
  await p.locator('tr[data-id="t1"] td[data-side="wait"] .ln',{hasText:'답A'}).locator('.lkdot, [data-a="linkPick"], .dot').first().click({timeout:3000}).catch(async()=>{ await p.locator('tr[data-id="t1"] td[data-side="wait"] .ln',{hasText:'답A'}).click(); });
  await p.waitForTimeout(200);
  const refBefore = await p.locator('tr[data-id="t1"] td[data-side="wait"] .ln',{hasText:'답A'}).getAttribute('class');
  // hover minus delete 하나
  const ln = cell.locator('.ln',{hasText:'하나'}); await ln.hover(); await ln.locator('.xdel').click(); await p.waitForTimeout(250);
  const refAfter = await p.locator('tr[data-id="t1"] td[data-side="wait"] .ln',{hasText:'답A'}).getAttribute('class');
  console.log('ref before', refBefore, 'after', refAfter, 'lines', await L());
  await p.keyboard.press('Control+z'); await p.waitForTimeout(200);
  console.log('undo', await L(), 'ref', await p.locator('tr[data-id="t1"] td[data-side="wait"] .ln',{hasText:'답A'}).getAttribute('class'));
  // tedit Enter -> qline focus
  await cell.locator('.ln',{hasText:'셋'}).locator('.tx').click({position:{x:4,y:6}}); await p.waitForTimeout(150); await p.keyboard.type('!'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  console.log('tedit→', await p.evaluate(()=>document.activeElement.getAttribute('data-fk')), await L());
  await p.screenshot({path:'/home/user/dankanlab.github.io/hangcha/dev/shots/ql-'+w+'.png'});
  console.log(h.errors); await h.close(); } })();
