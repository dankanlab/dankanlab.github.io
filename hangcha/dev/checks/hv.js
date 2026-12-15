const H = require('/home/user/dankanlab.github.io/hangcha/dev/harness.js');
(async () => { const h = await H.open({ seed: 'demo', viewport: { width: 1600, height: 700 } }); const p = h.page;
  await p.locator('tr[data-id="t1"] td[data-side="wait"] .ln').first().hover(); await p.waitForTimeout(200);
  await p.screenshot({ path: '/home/user/dankanlab.github.io/hangcha/dev/shots/hv.png', clip:{x:340,y:150,width:700,height:380} });
  await p.locator('tr[data-id="t1"] td[data-side="me"] .ln').nth(1).hover(); await p.waitForTimeout(200);
  await p.screenshot({ path: '/home/user/dankanlab.github.io/hangcha/dev/shots/hv2.png', clip:{x:340,y:150,width:700,height:380} });
  console.log(h.errors); await h.close(); })();
