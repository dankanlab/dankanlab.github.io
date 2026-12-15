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
  document.querySelectorAll('.coname,.coadd,.comemo,.ri,.ri .n,.kidtag,.ctool,.fxs .fk,.btn,.chip,.hd h1,.fl,.flt,.tail button,.pw button,.colg span,.dmore,.bcrumb').forEach(el => { if (!vis(el)) return; const lh = parseFloat(getComputedStyle(el).lineHeight) || 20; if (el.getClientRects().length > 1 || el.getBoundingClientRect().height > lh * 1.9 + 14) out.push('wrapped ' + (el.className || el.tagName) + ' "' + el.textContent.trim().slice(0, 24) + '"'); });
  // 단추·딱지 글자가 상자 밖으로 넘치는지
  document.querySelectorAll('.btn,.chip,.ef,.fl,.flt,.seg button,.pn').forEach(el => { if (vis(el) && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow === 'visible') out.push('text-overflow ' + el.className + ' "' + el.textContent.trim().slice(0, 24) + '"'); });
  // 가로로 밀려난 상자 (부모 밖으로 나감)
  document.querySelectorAll('.hd,.hd *,.rail *,.cs *,.lu *,.cohr > *,.bhead *,.dlg *,.pop *').forEach(el => { if (!vis(el)) return; const p = el.closest('.pop,.hd,.rail,.cs,.lu,.cohr,.bhead,.dlg-b,.dlg'); if (!p || p === el) return; const r = el.getBoundingClientRect(), pr = p.getBoundingClientRect(); if (r.right > pr.right + 1.5 && !el.closest('.scroll[style*="overflow-x"]')) { const cs = getComputedStyle(el); if (cs.position === 'absolute' || cs.position === 'fixed') return; out.push('spill ' + (el.className || el.tagName) + ' by ' + Math.round(r.right - pr.right) + ' in ' + p.className.split(' ')[0]); } });
  // 안건 글이 옆 딱지 · 단추에 밀려 너무 좁아짐
  document.querySelectorAll('.ln .tx').forEach(el => { if (vis(el) && el.clientWidth < 110) out.push('squeezed-text ' + el.clientWidth + 'px "' + el.textContent.trim().slice(0, 20) + '"'); });
  // 떠 있는 창이 화면 밖으로 나감
  document.querySelectorAll('.pop,.menu,.dlg').forEach(el => { if (!vis(el)) return; const r = el.getBoundingClientRect(); if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push('offscreen ' + el.className + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(',') + ' in ' + innerWidth + 'x' + innerHeight); });
  // 건 칸 · 업체 머리줄 안에서 옆 요소끼리 겹침
  document.querySelectorAll('.c1,.cohr,.btitle,.fr,.ri').forEach(row => { const k = [...row.children].filter(c => vis(c) && getComputedStyle(c).visibility !== 'hidden').map(c => c.getBoundingClientRect()); for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const a = k[i], b = k[j]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) { out.push('row-overlap ' + row.className + ' "' + row.textContent.trim().slice(0, 20) + '"'); return; } } });
  // 머리줄 아이템끼리 겹침
  const hs = [...document.querySelectorAll('.hd > *, .hd .hr > *')].filter(vis).map(e => [e, e.getBoundingClientRect()]);
  for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) { const a = hs[i][1], b = hs[j][1]; if (hs[i][0].contains(hs[j][0]) || hs[j][0].contains(hs[i][0])) continue; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push('header-overlap ' + hs[i][0].className + ' x ' + hs[j][0].className); }
  // 줄 안에서 글자와 딱지가 겹침
  document.querySelectorAll('.ln').forEach(ln => { const k = [...ln.children].filter(c => vis(c) && getComputedStyle(c).position !== 'absolute').map(c => c.getBoundingClientRect()); for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const a = k[i], b = k[j]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) { out.push('line-overlap "' + ln.textContent.trim().slice(0, 20) + '"'); return; } } });
  // 흐름 격자: 같은 건 안에서 줄끼리 겹치면 안 됨 (같은 칸 · 같은 가로 줄에 둘이 들어간 것)
  document.querySelectorAll('.lanes').forEach(g => { const k = [...g.querySelectorAll('.lu,.qrow')].filter(vis).map(c => [c, c.getBoundingClientRect()]); for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const a = k[i][1], b = k[j][1]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) { out.push('lane-overlap "' + k[i][0].textContent.trim().slice(0, 16) + '" x "' + k[j][0].textContent.trim().slice(0, 16) + '"'); return; } } });
  // 줄에 올리면 뜨는 단추 띠가 판 밖으로 나감
  document.querySelectorAll('.ln .tail').forEach(el => { if (!vis(el)) return; const r = el.getBoundingClientRect(), b = document.querySelector('.bscroll').getBoundingClientRect(); if (r.left < b.left - 1 || r.right > b.right + 1 || r.top < 0) out.push('tail-out ' + [r.left, r.top, r.right].map(Math.round).join(',')); });
  // 왼쪽 목록과 판이 겹침
  const rl = document.querySelector('.rail'), bp = document.querySelector('.bpane'); if (rl && bp && vis(rl) && innerWidth > 900) { const a = rl.getBoundingClientRect(), b = bp.getBoundingClientRect(); if (a.right > b.left + 1) out.push('rail-over-board'); }
  return [...new Set(out)];
};
(async () => {
  let bad = 0;
  for (const [w, hh] of sizes) {
    const h = await H.open({ seed, viewport: { width: w, height: hh } }); const p = h.page, tag = seed + '-' + w;
    const S = async (n) => { await p.waitForTimeout(250); const a = await p.evaluate(audit); if (a.length) { bad += a.length; console.log('[' + w + ' ' + n + ']\n  ' + a.join('\n  ')); } await p.screenshot({ path: path.join(OUT, tag + '-' + n + '.png') }); };
    const T = async (n, f) => { try { await f(); } catch (e) { bad++; console.log('[' + w + ' ' + n + '] STEP FAILED ' + String(e.message).split('\n')[0]); } await p.keyboard.press('Escape'); await p.mouse.move(3, 3); };
    const first = seed === 'stress' ? 's0o' : 't1', R = '.crow[data-id="' + first + '"]';
    const sel = async (id) => { await p.locator('.crow[data-id="' + id + '"] .nm').click(); await p.keyboard.press('Escape'); };
    const menu = async (a) => { await p.locator('.hd [data-a="menu"]').last().click(); if (a) await p.locator('.menu [data-a="' + a + '"]').click(); };
    await S('01-home');
    await T('02', async () => { await sel(first); await S('02-case-sel'); });
    if (what === 'all') {
      await T('03', async () => { await p.locator(R + ' .c-me .ln:not(.done)').first().hover(); await S('03-hover-me'); });
      await T('04', async () => { await p.locator('.bd .c-in .ln:not(.done), .bd .c-cu .ln:not(.done)').first().hover(); await S('04-hover-wait'); });
      await T('05', async () => { await p.locator(R + ' .c-me .ln:not(.done) .tx').first().click(); await S('05-inline-edit'); });
      await T('06', async () => { const l = p.locator('.bd .c-in .ln:not(.done)').first(); await l.hover(); await l.locator('.how').click(); await S('06-how'); await p.keyboard.press('Escape'); await l.hover(); await l.locator('.who').click(); await S('06-who'); });
      await T('07', async () => { await p.locator('.bd .c-cu .ln:not(.done)').first().click({ button: 'right' }); await S('07-ctx'); });
      await T('08', async () => { const l = p.locator(R + ' .c-me .ln:not(.done)').first(); await l.hover(); await l.locator('.lwait.cu').click(); await p.keyboard.type(' 회신'); await p.keyboard.press('Enter'); await p.mouse.move(3, 3); await S('08-band'); await p.locator('h1').first().click(); await p.keyboard.press('Control+z'); });
      await T('09', async () => { await p.locator(R + ' .c-me .qline').click(); await S('09-qline'); });
      await T('21', async () => { await p.locator(R + ' .c1').hover(); await p.locator(R + ' [data-a="factOpen"]').first().click(); await S('21-factpop'); });
      await T('22', async () => { await p.locator('.cohr').first().hover(); await p.locator('.cohr .coadd').first().click(); await S('22-newcase'); await p.keyboard.press('Escape'); await p.locator('h1').first().click(); await p.keyboard.press('Control+z'); });
      await T('23', async () => { await p.locator('.cohr').first().hover(); await p.locator('.cohr .comemo').first().click(); await S('23-comemo'); });
      if (seed === 'stress') {
        await T('24', async () => { await sel('s0p'); await S('24-subcases'); });
        await T('26', async () => { await p.locator('.crow[data-id="s1o"] .c-me .ln').first().hover(); await S('26-branch'); });
      }
      await T('11', async () => { await p.locator(R + ' .c-me .ln:not(.done)').first().click({ button: 'right' }); await p.locator('.pop [data-a="linkStart"]').click(); await S('11-linking'); });
      await T('12', async () => { await menu(); await S('12-menu'); });
      await T('13', async () => { await menu('caseNew'); await S('13-casenew'); });
      await T('14', async () => { await menu('companies'); await S('14-companies'); });
      await T('15', async () => { await menu('people'); await S('15-people'); });
      await T('16', async () => { await p.locator('.rail .coplus').click(); await S('16-coadd'); });
      await T('20', async () => { await p.locator('.cohr').first().hover(); await p.locator('.pm[data-a="coFold"]').first().click(); await p.locator('.cohr').nth(1).hover(); const c2 = p.locator('.cog').nth(1).locator('.crow').first(); await c2.locator('.c1').hover(); if (await c2.locator('.pm').count()) await c2.locator('.pm').click(); await S('20-folded'); await p.locator('.cohr').first().hover(); await p.locator('.pm[data-a="coFold"]').first().click(); });
      await T('30', async () => { await p.locator('.rail .ri[data-a="goCo"]').nth(1).click(); await S('30-company'); });
      await T('31', async () => { await p.locator('.bd .c-me .ln:not(.done)').first().hover(); await S('31-company-hover'); });
      await T('32', async () => { await p.locator('.rail .ri.k').nth(1).click(); await S('32-company-case'); });
      await T('33', async () => { await p.locator('.binfo .cocon').click(); await S('33-coedit'); });
      await T('34', async () => { if (await p.locator('.closedb').count()) { await p.locator('.closedb').click(); await S('34-closed'); } });
      await T('35', async () => { await p.locator('.rail .ri[data-a="goCo"]').last().click(); await S('35-last-company'); await p.locator('.bcrumb .lnk').click(); });
    }
    if (h.errors.length) { bad += h.errors.length; console.log('[' + w + '] console errors', h.errors); }
    await h.close();
  }
  console.log(bad ? 'PROBLEMS ' + bad : 'OK no layout problems');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
