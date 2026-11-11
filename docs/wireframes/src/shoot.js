// node shoot.js <htmlDir> <outDir> <scale> <job...>   job = CODE:w1,w2,...   (w: d=1440, t=1024, m=390, p=phone frame)
// Web (W*) lưu theo thư mục kích thước: <out>/desktop|tablet|mobile/W1.png. Admin (A*) và app (M*) lưu thẳng <out>/A1.png.
const { chromium } = require('playwright');
const path = require('path');
const W = { d: [1440, 900, 'desktop'], t: [1024, 900, 'tablet'], m: [390, 844, 'mobile'], p: [390, 844, ''] };
(async () => {
  const [dir, out, scale, ...jobs] = process.argv.slice(2);
  const b = await chromium.launch();
  for (const job of jobs) {
    const [code, ws] = job.split(':');
    for (const k of ws.split(',')) {
      const [w, h, name] = W[k];
      const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: Number(scale) });
      await p.goto('file://' + path.join(dir, code + '.html'));
      const full = !code.includes('popup') && !code.includes('delete') && k !== 'p';
      const sub = (code.startsWith('W') && name) ? name : '';
      require('fs').mkdirSync(path.join(out, sub), { recursive: true });
      const file = path.join(out, sub, code + '.png');
      await p.screenshot({ path: file, fullPage: full });
      await p.close();
      console.log(file);
    }
  }
  await b.close();
})();
