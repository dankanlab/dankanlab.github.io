const H = require('/home/user/dankanlab.github.io/hangcha/dev/harness.js');
(async () => { const w = +process.argv[2] || 2560, hh = +process.argv[3] || 1440; const h = await H.open({ seed: 'demo', viewport: { width: w, height: hh } }); const p = h.page;
  await p.locator('tr[data-id="t1"] .nm').click(); await p.waitForTimeout(300);
  await p.screenshot({ path: '/home/user/dankanlab.github.io/hangcha/dev/shots/q-' + w + '.png' }); console.log(h.errors); await h.close(); })();
