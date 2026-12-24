// node render-warp.js <from> <to> [step]   renders frames [from,to) at 30 fps into $FRAMES (default ./frames)
// needs a static server at the project root: python3 -m http.server 8766 ; THREE_DIR = unpacked three@0.160.0 for offline use
const { chromium } = require('playwright'), fs = require('fs');
(async () => { const [, , a = 0, z = 330, step = 1] = process.argv, D = process.env.FRAMES || 'frames'; fs.mkdirSync(D, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  if (process.env.THREE_DIR) await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', r => r.fulfill({ path: process.env.THREE_DIR + '/' + r.request().url().split('three@0.160.0/')[1], contentType: 'text/javascript' }));
  p.on('pageerror', e => { console.log('ERR', e.stack); process.exit(1); });
  await p.goto(process.env.URL || 'http://localhost:8766/tools/warp.html'); await p.waitForFunction(() => window.ready, { timeout: 60000 }); await p.evaluate(() => 0);
  // travel integrates over time, so replay earlier frames' motion without drawing
  await p.evaluate(a => window.seek && window.seek(a / 30), +a); const t0 = Date.now();
  for (let i = +a; i < +z; i += +step) { await p.evaluate(t => window.renderFrame(t), i / 30); await p.screenshot({ path: `${D}/f${String(i).padStart(4, '0')}.png` }); }
  console.log(a, z, (Date.now() - t0) / 1000); await b.close(); })();
