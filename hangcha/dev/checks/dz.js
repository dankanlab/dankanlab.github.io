/* 디자인 검사: 여러 화면 크기에서 주요 화면을 찍고, 넘침·잘림·겹침을 자동으로 잼.
 *   node checks/dz.js [seed=stress] [sizes=1440x900,1920x1080,2560x1440,3840x2160] [shots=all|board] */
const path = require('path');
const H = require(path.join(__dirname, '..', 'harness.js'));
const seed = process.argv[2] || 'stress';
const sizes = (process.argv[3] || '1440x900,1920x1080,2560x1440,3840x2160').split(',').map(s => s.split('x').map(Number));
const what = process.argv[4] || 'all';
const OUT = path.join(__dirname, '..', 'shots', 'dz');
require('fs').mkdirSync(OUT, { recursive: true });
/* 화면에서 문제 찾기 */
const audit = () => {
  const out = [], vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const de = document.documentElement;
  if (de.scrollWidth > de.clientWidth + 1) out.push('page-x-overflow ' + de.scrollWidth + '>' + de.clientWidth);
  // 한 줄이어야 하는 것들이 꺾였는지
  document.querySelectorAll('.coname,.cocnt,.coadd,.ck2,.cs .nm,.cs .sub,.fxs .fk,.fxs .fv,.lrn,.lrc,.btn,.chip,.ef,.seg button,.hd h1,.pn,.stabs button,.fl,.flt,.sh,.qa button').forEach(el => { if (!vis(el)) return; const lh = parseFloat(getComputedStyle(el).lineHeight) || 20; if (el.getClientRects().length > 1 || el.getBoundingClientRect().height > lh * 1.9 + 14) out.push('wrapped ' + (el.className || el.tagName) + ' "' + el.textContent.trim().slice(0, 24) + '"'); });
  // 단추·딱지 글자가 상자 밖으로 넘치는지
  document.querySelectorAll('.btn,.chip,.ef,.fl,.flt,.seg button,.pn').forEach(el => { if (vis(el) && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow === 'visible') out.push('text-overflow ' + el.className + ' "' + el.textContent.trim().slice(0, 24) + '"'); });
  // 가로로 밀려난 상자 (부모 밖으로 나감)
  document.querySelectorAll('.hd,.hd *,.ptool > *,.wopen *,.card > *,.card .fed *,.bd td > *,.cs *,.cohw > *,.dlg *,.pop *').forEach(el => { if (!vis(el)) return; const p = el.closest('.pop,.hd,.side,td,th,.dlg-b,.dlg'); if (!p || p === el) return; const r = el.getBoundingClientRect(), pr = p.getBoundingClientRect(); if (r.right > pr.right + 1.5 && !el.closest('.scroll[style*="overflow-x"]')) { const cs = getComputedStyle(el); if (cs.position === 'absolute' || cs.position === 'fixed') return; out.push('spill ' + (el.className || el.tagName) + ' by ' + Math.round(r.right - pr.right) + ' in ' + p.className.split(' ')[0]); } });
  // 안건 글이 옆 딱지 · 단추에 밀려 너무 좁아짐
  document.querySelectorAll('.ln .tx').forEach(el => { if (vis(el) && el.clientWidth < 110) out.push('squeezed-text ' + el.clientWidth + 'px "' + el.textContent.trim().slice(0, 20) + '"'); });
  // 떠 있는 창이 화면 밖으로 나감
  document.querySelectorAll('.pop,.menu,.dlg').forEach(el => { if (!vis(el)) return; const r = el.getBoundingClientRect(); if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push('offscreen ' + el.className + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(',') + ' in ' + innerWidth + 'x' + innerHeight); });
  // 건 칸 · 업체 머리줄 안에서 옆 요소끼리 겹침
  document.querySelectorAll('.c1,.c2,.cohw,.lr,.fr').forEach(row => { const k = [...row.children].filter(c => vis(c) && getComputedStyle(c).visibility !== 'hidden').map(c => c.getBoundingClientRect()); for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const a = k[i], b = k[j]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) { out.push('row-overlap ' + row.className + ' "' + row.textContent.trim().slice(0, 20) + '"'); return; } } });
  // 머리줄 아이템끼리 겹침
  const hs = [...document.querySelectorAll('.hd > *, .hd .hr > *')].filter(vis).map(e => [e, e.getBoundingClientRect()]);
  for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) { const a = hs[i][1], b = hs[j][1]; if (hs[i][0].contains(hs[j][0]) || hs[j][0].contains(hs[i][0])) continue; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push('header-overlap ' + hs[i][0].className + ' x ' + hs[j][0].className); }
  // 줄 안에서 글자와 딱지가 겹침
  document.querySelectorAll('.ln').forEach(ln => { const k = [...ln.children].filter(c => vis(c) && getComputedStyle(c).position !== 'absolute').map(c => c.getBoundingClientRect()); for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const a = k[i], b = k[j]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) { out.push('line-overlap "' + ln.textContent.trim().slice(0, 20) + '"'); return; } } });
  return [...new Set(out)];
};
(async () => {
  let bad = 0;
  for (const [w, hh] of sizes) {
    const h = await H.open({ seed, viewport: { width: w, height: hh } }); const p = h.page, tag = seed + '-' + w;
    const S = async (n, full) => { await p.waitForTimeout(250); const a = await p.evaluate(audit); if (a.length) { bad += a.length; console.log('[' + w + ' ' + n + ']\n  ' + a.join('\n  ')); } await p.screenshot({ path: path.join(OUT, tag + '-' + n + '.png') }); };
    const first = seed === 'stress' ? 's0o' : 't1';
    const R = 'tr[data-id="' + first + '"]';
    /* 좁은 화면(1500px 이하)은 오른쪽 칸이 판을 덮어 열리므로, 판을 만지기 전에 닫음 */
    const unsel = async () => { if (await p.locator('.sback').count()) { await p.locator('.sclose').click(); await p.waitForTimeout(80); } };
    const sel = async (id) => { await unsel(); await p.locator('tr[data-id="' + id + '"] .nm').click(); };
    await S('01-board-none');
    await sel(first); await S('02-board-sel');
    if (what === 'all') {
      await unsel();
      await p.locator(R + ' td.cell[data-side="me"] .ln').first().hover(); await S('03-hover-me');
      await p.locator(R + ' td.cell:not(.c-me) .ln').first().hover(); await S('04-hover-wait');
      await p.locator(R + ' td.cell[data-side="me"] .ln .tx').first().click(); await S('05-inline-edit'); await p.keyboard.press('Escape');
      await unsel(); await p.locator(R + ' td.cell[data-side="me"] .ln').first().hover(); await p.locator(R + ' td.cell[data-side="me"] .ln [data-a="itemMore"]').first().click(); await S('06-card'); await p.keyboard.press('Escape');
      await unsel(); await p.locator(R + ' td.cell:not(.c-me) .ln').first().click({ button: 'right' }); await S('07-ctx'); await p.keyboard.press('Escape');
      await p.locator(R + ' .ef').first().click(); await S('08-ef-qty'); await p.keyboard.press('Escape');
      const ef = p.locator('.ef[data-k="date"]').first(); if (await ef.count()) { await ef.click(); await S('09-ef-date'); await p.keyboard.press('Escape'); }
      await p.locator(R + ' .nm').hover(); await p.locator(R + ' [data-a="factOpen"]').first().click(); await S('21-factpop'); await p.keyboard.press('Escape');
      await p.locator('.coadd[data-a="newCaseOpen"]').first().click(); await S('22-newcase'); await p.keyboard.press('Escape');
      if (seed === 'stress') {
        await sel('s0p'); await S('23-subcases'); await unsel();
        await p.locator('tr[data-id="s0p"] [data-a="newCaseOpen"]').click(); await S('24-newsub'); await p.keyboard.press('Escape');
        await sel('s0p1'); await S('25-subcase-sel');
        await unsel(); await p.locator('tr[data-id="s1o"] td.cell[data-side="me"] .ln').first().hover(); await S('26-branch');
      }
      await sel(first);
      await p.locator(R + ' [data-k="note"]').click(); await S('10-notes'); await p.keyboard.press('Escape');
      await p.locator(R + ' .stg').click(); await S('27-stage'); await p.keyboard.press('Escape');
      if (await p.locator('.wchip').count()) { await p.locator('.wchip').first().click(); await S('28-watch'); await p.locator('.wchip').first().click(); }
      await unsel(); await p.locator(R + ' td.cell[data-side="me"] .ln').first().click({ button: 'right' }); await p.locator('.pop [data-a="linkStart"]').click(); await S('11-linking'); await p.keyboard.press('Escape');
      await p.locator('.btn[data-a="menu"]').click(); await S('12-menu'); await p.keyboard.press('Escape');
      await p.locator('.hd [data-a="menu"]').last().click(); await p.locator('.menu [data-a="caseNew"]').click(); await S('13-casenew'); await p.keyboard.press('Escape');
      await p.locator('.btn[data-a="menu"]').click(); await p.locator('.menu [data-a="companies"]').click(); await S('14-companies'); await p.keyboard.press('Escape');
      await p.locator('.btn[data-a="menu"]').click(); await p.locator('.menu [data-a="settings"]').click(); await S('15-settings'); await p.keyboard.press('Escape');
      await p.locator('.btn[data-a="menu"]').click(); await p.locator('.menu [data-a="tplEdit"]').click(); await S('16-tpl'); await p.locator('.dlg [data-a="closeModal"]').first().click();
      await p.locator('.hd [data-a="menu"]').last().click(); await p.locator('.menu [data-a="mailOpen"]').click(); await S('17-mail'); await p.locator('.dlg [data-a="closeModal"]').first().click();
      await sel(first);
      await p.locator('.hd .seg button').nth(1).click(); await S('19-work');
      await p.locator('[data-a="caseEdit"]').first().click(); await S('18-caseedit'); await p.keyboard.press('Escape');
      await p.locator('.hd .seg button').nth(0).click(); await unsel();
      await p.locator('.pm[data-a="coFold"]').first().click(); await p.locator('.pm[data-a="fold"]').first().click(); await S('20-folded');
    }
    if (h.errors.length) { bad += h.errors.length; console.log('[' + w + '] console errors', h.errors); }
    await h.close();
  }
  console.log(bad ? 'PROBLEMS ' + bad : 'OK no layout problems');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
