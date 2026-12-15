const H = require('/home/user/dankanlab.github.io/hangcha/dev/harness.js');
const S = '/home/user/dankanlab.github.io/hangcha/dev/shots/';
(async () => {
  for (const vp of [{ width: 1920, height: 1080 }, { width: 412, height: 900 }]) {
    const h = await H.open({ seed: 'demo', viewport: vp }); const p = h.page; const w = vp.width;
    await p.click('tr[data-id="t1"] .pm[data-a="fold"]'); await p.waitForTimeout(200);
    console.log(w, 'order fold: lot rows', await p.locator('tr.lotr').count(), 'sum', await p.locator('tr[data-id="t1"] .fsum').innerText().then(t => t.replace(/\n/g, ' ')));
    await p.click('.pm[data-a="coFold"][data-id="cob"]'); await p.waitForTimeout(200);
    console.log(w, 'co fold row', await p.locator('tr.cofold').innerText().then(t => t.replace(/\n/g, ' ')));
    console.log(w, 'header counts', await p.locator('.bd thead').innerText().then(t => t.replace(/\n/g, ' ')));
    await p.screenshot({ path: S + 'fold-' + w + '.png' });
    await p.reload(); await p.waitForSelector('.bd'); console.log(w, 'kept', await p.locator('tr.cofold').count(), await p.locator('tr.cfold').count());
    await p.click('.pm[data-a="coFold"][data-id="cob"]'); await p.click('tr[data-id="t1"] .pm[data-a="fold"]'); await p.waitForTimeout(200);
    console.log(w, 'unfolded', await p.locator('tr.cofold').count(), await p.locator('tr.lotr').count(), 'errors', h.errors); await h.close();
  }
})();
