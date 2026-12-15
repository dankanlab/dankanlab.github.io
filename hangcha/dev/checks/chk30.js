const H = require('/home/user/dankanlab.github.io/hangcha/dev/harness.js');
(async () => {
  for (const vp of [{ width: 1600, height: 900 }, { width: 412, height: 900 }]) {
    const h = await H.open({ seed: 'demo', viewport: vp }); const p = h.page; const w = vp.width;
    const cell = p.locator('tr[data-id="t1"] td[data-side="me"]');
    await cell.locator('.ln .tx', { hasText: '확정 내용 고객 회신' }).click({ position: { x: 10, y: 8 } }); await p.waitForTimeout(200);
    console.log(w, 'edit input', await p.evaluate(() => document.activeElement && document.activeElement.className), 'drawer?', await p.locator('.main.drawer').count(), 'card?', await p.locator('[data-card]').count());
    await p.keyboard.type(' (메일)'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    console.log(w, 'saved', await cell.locator('.ln .tx', { hasText: '확정 내용 고객 회신' }).innerText());
    await cell.locator('.ln .tx', { hasText: '제품사양서' }).click({ position: { x: 10, y: 8 } }); await p.keyboard.type('XX'); await p.mouse.click(w > 700 ? 900 : 300, 120); await p.waitForTimeout(250);
    console.log(w, 'blur saved', await cell.locator('.ln .tx', { hasText: '제품사양서' }).innerText(), 'edit closed', await p.locator('.tedit').count());
    await cell.locator('.ln .tx', { hasText: '수주검토' }).click({ position: { x: 10, y: 8 } }); await p.keyboard.type('ZZ'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    console.log(w, 'esc cancel', await cell.locator('.ln .tx', { hasText: '수주검토' }).innerText());
    const ln = cell.locator('.ln', { hasText: '수주검토' }); if (w > 700) await ln.hover();
    await ln.locator('[data-a="itemMore"]').click({ force: true }); await p.waitForTimeout(250);
    console.log(w, 'more opens card', await p.locator('[data-card]').count());
    console.log(w, 'errors', h.errors); await h.close();
  }
})();
