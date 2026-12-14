const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  for (const [name, size] of [['icon-512', 512], ['icon-192', 192], ['apple-touch-icon', 180]]) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent('<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 512 512"><rect width="512" height="512" fill="#2459D9"/><rect x="96" y="120" width="148" height="272" rx="22" fill="#fff"/><rect x="268" y="120" width="148" height="272" rx="22" fill="#fff" opacity=".55"/><rect x="124" y="160" width="92" height="22" rx="11" fill="#2459D9"/><rect x="124" y="204" width="92" height="22" rx="11" fill="#2459D9"/><rect x="124" y="248" width="60" height="22" rx="11" fill="#2459D9"/><circle cx="342" cy="200" r="34" fill="none" stroke="#2459D9" stroke-width="16"/><path d="M342 180v22l14 10" fill="none" stroke="#2459D9" stroke-width="12" stroke-linecap="round"/></svg></body>');
    await p.screenshot({ path: path.join(__dirname, '..', 'icons', name + '.png') });
    await p.close();
  }
  await b.close();
})();
