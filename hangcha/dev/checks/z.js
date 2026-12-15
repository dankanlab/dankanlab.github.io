const H = require('/home/user/dankanlab.github.io/hangcha/dev/harness.js');
(async () => { const w=+process.argv[2], hh=+process.argv[3]; const h = await H.open({ seed: 'demo', viewport: { width: w, height: hh } }); const p = h.page;
  await p.locator('tr[data-id="t1"] .nm').click(); await p.waitForTimeout(300);
  console.log(await p.evaluate(()=>[document.documentElement.style.zoom, document.getElementById('app').getBoundingClientRect().height, innerHeight, document.querySelector('.zv').textContent]));
  await p.screenshot({ path: '/home/user/dankanlab.github.io/hangcha/dev/shots/z-' + w + '.png' });
  // pop position test: click an ef chip
  const chip = p.locator('[data-a="efOpen"]').first(); const cb = await chip.boundingBox(); await chip.click(); await p.waitForTimeout(200);
  const pb = await p.locator('.pop').first().boundingBox(); console.log('chip',cb.x|0,cb.y+cb.height|0,'pop',pb.x|0,pb.y|0);
  await p.keyboard.press('Escape');
  await p.locator('.dmore').first().click(); await p.waitForTimeout(200); console.log('dmore', await p.locator('.dmore').first().textContent());
  console.log(h.errors); await h.close(); })();
