const { chromium } = require('playwright');
(async () => {
  const [svg, out, w, h, q] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  await p.setContent(`<html><body style="margin:0">${require('fs').readFileSync(svg, 'utf8')}</body></html>`);
  await p.screenshot({ path: out, type: 'jpeg', quality: +q, clip: { x: 0, y: 0, width: +w, height: +h } });
  await b.close();
})();
