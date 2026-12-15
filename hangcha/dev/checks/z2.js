const H = require('/home/user/dankanlab.github.io/hangcha/dev/harness.js');
(async () => { const h = await H.open({ seed: 'demo', viewport: { width: 2560, height: 1440 } }); const p = h.page;
  await p.click('[data-a="caseNew"] >> nth=0'); await p.waitForTimeout(300);
  const b = await p.evaluate(()=>{const e=document.querySelector('.dlg')||document.querySelector('[role=dialog]'); const o=e&&e.parentElement.getBoundingClientRect(); const r=e&&e.getBoundingClientRect(); return [o&&[o.width,o.height], r&&[r.x|0,r.y|0,r.width|0,r.height|0]];}); console.log(b);
  await p.screenshot({ path: '/home/user/dankanlab.github.io/hangcha/dev/shots/z2.png' });
  await p.keyboard.press('Escape'); await p.click('[data-a="zoomStep"][data-d="-1"]'); await p.waitForTimeout(200);
  console.log(await p.locator('.zv').textContent()); await p.reload(); await p.waitForTimeout(800); console.log(await p.locator('.zv').textContent());
  await p.click('[data-a="zoomAuto"]'); await p.waitForTimeout(200); console.log(await p.locator('.zv').textContent());
  console.log(h.errors); await h.close(); })();
