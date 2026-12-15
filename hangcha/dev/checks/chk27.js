const H = require('/home/user/dankanlab.github.io/hangcha/dev/harness.js');
const S = '/home/user/dankanlab.github.io/hangcha/dev/shots/';
(async () => {
  const h = await H.open({ seed: 'demo', viewport: { width: 1600, height: 900 } }); const p = h.page;
  const me = (t) => p.locator('tr[data-id="t1"] td[data-side="me"] .ln', { hasText: t });
  const wait = (t) => p.locator('tr[data-id="t1"] td[data-side="wait"] .ln', { hasText: t });
  const link = async (a, b) => { await a.click({ button: 'right' }); await p.click('.pop [data-a="linkStart"]'); await p.waitForTimeout(150); await b.click(); await p.waitForTimeout(250); };
  await link(me('확정 내용 고객 회신'), wait('수정 사양서 회신'));
  await link(me('제품사양서 초안'), wait('수정 사양서 회신'));
  const refs = await p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('hc_doc')).map(k => JSON.parse(localStorage[k]).items.filter(i => i.ref || (i.also && i.also.length)).map(i => i.text + ' <- ' + [i.ref].concat(i.also || []).length)));
  console.log('refs', refs);
  console.log('inch lines', await p.locator('tr[data-id="t1"] .ln.inch').allInnerTexts().then(a => a.map(x => x.split('\n')[0])));
  console.log('arrows', await p.locator('svg.links path, .lksvg path').count());
  console.log('soon', await p.locator('.ln.soon').allInnerTexts().then(a => a.map(x => x.split('\n')[0])));
  await p.screenshot({ path: S + 'multi-1600.png' });
  // 끊기: 두 번째만
  await link(me('제품사양서 초안'), wait('수정 사양서 회신'));
  console.log('after unlink one', await p.locator('tr[data-id="t1"] .ln.inch').allInnerTexts().then(a => a.map(x => x.split('\n')[0])));
  console.log('errors', h.errors); await h.close();
})();
