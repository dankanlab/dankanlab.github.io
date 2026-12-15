const H = require('/home/user/dankanlab.github.io/hangcha/dev/harness.js');
const S = '/home/user/dankanlab.github.io/hangcha/dev/shots/';
(async () => {
  for (const vp of [{ width: 1600, height: 900 }, { width: 412, height: 900 }]) {
    const h = await H.open({ seed: 'demo', viewport: vp }); const p = h.page; const w = vp.width;
    const cell = p.locator('tr[data-id="t1"] td[data-side="me"]');
    const par = () => cell.locator('.ln', { hasText: '수주검토 회의' }).first();
    if (w > 700) await par().hover(); 
    if (w > 700) await par().locator('[data-a="addSub"]').click({ force: true }); else { await par().locator('[data-a="itemMore"]').click(); await p.waitForTimeout(200); await p.locator('.side [data-a="addSub"]').click(); }
    await p.waitForTimeout(200);
    console.log(w, 'addbox label', await p.locator('.add .addref').first().innerText().catch(() => 'none'));
    await p.keyboard.type('담당자 통해 4번대 채번 오늘'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
    await p.keyboard.type('회의록 초안'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    const order = await cell.locator('.ln').evaluateAll(e => e.map(x => (x.classList.contains('subl') ? '  └ ' : '') + x.querySelector('.tx').textContent));
    console.log(w, order.slice(0, 7));
    console.log(w, 'chip', await par().locator('.subc').innerText());
    // 부모 체크해도 하위 그대로
    await par().locator('input[type=checkbox]').check(); await p.waitForTimeout(250);
    console.log(w, 'subs open after parent done', await cell.locator('.ln.subl:not(.done)').count());
    await p.click('#toast [data-a="undo"]'); await p.waitForTimeout(200);
    // 접기 + 급한 색이 부모로
    await par().locator('.subc').click(); await p.waitForTimeout(200);
    console.log(w, 'folded subs', await cell.locator('.ln.subl').count(), 'parent class', await par().getAttribute('class'));
    await par().locator('.subc').click(); await p.waitForTimeout(200);
    await p.screenshot({ path: S + 'sub-' + w + '.png' });
    if (w > 700) {
      // 끌어다 놓기로 하위 넣기
      const src = cell.locator('.ln', { hasText: '확정 내용 고객 회신' }); const dst = cell.locator('.ln', { hasText: '제품사양서 초안' });
      await src.dragTo(dst); await p.waitForTimeout(300);
      console.log(w, 'after drag', await cell.locator('.ln').evaluateAll(e => e.map(x => (x.classList.contains('subl') ? '  └ ' : '') + x.querySelector('.tx').textContent)).then(a => a.slice(0, 8)));
    }
    console.log(w, 'errors', h.errors); await h.close();
  }
})();
