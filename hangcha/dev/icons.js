const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  for (const [name, size] of [['icon-512', 512], ['icon-192', 192], ['apple-touch-icon', 180]]) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent('<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 512 512"><rect width="512" height="512" fill="#2459D9"/><circle cx="150" cy="176" r="54" fill="#fff"/><circle cx="362" cy="336" r="54" fill="#fff" opacity=".9"/><path d="M204 176 C270 176 270 336 276 336" fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round"/><path d="M244 300 L284 336 L244 372" fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/></svg></body>');
    await p.screenshot({ path: path.join(__dirname, '..', 'icons', name + '.png') });
    await p.close();
  }
  await b.close();
})();
