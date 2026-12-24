// Interaction self-check for the page: node tools/check.js [outdir]   (server on :8766, THREE_DIR for offline three.js)
const { chromium } = require('playwright'), assert = require('assert');
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: 1000, height: 640 } }), errs = [], out = process.argv[2] || '.';
  if (process.env.THREE_DIR) await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', r => r.fulfill({ path: process.env.THREE_DIR + '/' + r.request().url().split('three@0.160.0/')[1], contentType: 'text/javascript' }));
  await p.route(/fonts\.g/, r => r.abort()); p.on('pageerror', e => errs.push(e.message));
  await p.goto(process.env.URL || 'http://localhost:8766/index.html'); await p.waitForFunction(() => window.viewerReady, { timeout: 40000 });
  assert(await p.evaluate(() => document.body.classList.contains('intro')), 'intro plays first');
  await p.waitForFunction(() => !document.body.classList.contains('intro'), { timeout: 40000 }); await p.waitForTimeout(3500); await p.screenshot({ path: out + '/k1.png' });
  const user = () => p.evaluate(() => ({ az: viewer.view().az, d: viewer.view().d, y: scrollY, sel: viewer.V.sel && viewer.V.sel.length }));
  await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.getElementById('spin').click(); const s = document.getElementById('stage'); scrollTo(0, s.getBoundingClientRect().top + scrollY); }); await p.waitForTimeout(5000);
  let a = await user(); await p.mouse.move(300, 480); await p.mouse.down(); await p.mouse.move(420, 480, { steps: 4 }); await p.mouse.up(); let c = await user(); assert(Math.abs(c.az - a.az) > 20, 'drag rotates'); assert(!c.sel, 'drag does not select');
  await p.mouse.wheel(0, 60); await p.waitForTimeout(700); c = await user(); assert(c.y > a.y, 'wheel scrolls the page while the viewer is not armed'); await p.evaluate(y => scrollTo(0, y), a.y); await p.click('[data-v=side]'); await p.waitForTimeout(4000);
  await p.mouse.click(440, 330); c = await user(); assert.equal(c.sel, 1, 'click picks one part'); console.log('picked', await p.textContent('#info h3')); a = await user(); await p.mouse.wheel(0, -200); await p.waitForTimeout(500); c = await user(); assert(c.d < a.d && c.y === a.y, 'wheel zooms once armed'); await p.waitForTimeout(3000); await p.screenshot({ path: out + '/k2.png' });
  await p.click('#all'); await p.fill('#exp', '100'); await p.waitForTimeout(6000); assert(await p.evaluate(() => viewer.S.e > .9), 'explode reaches the end'); await p.fill('#exp', '0');
  await p.click('#tree summary >> nth=2'); await p.click('#tree details[open] li button >> nth=1'); assert((await user()).sel >= 1, 'tree selects'); await p.click('#clean'); assert(!(await p.isVisible('#ctl')), 'UI hides'); await p.click('#clean');
  await p.evaluate(() => document.querySelector('#zones [data-go]').click()); await p.waitForTimeout(3500); assert(await p.evaluate(() => viewer.V.key) === 'g:bridge', 'zone card opens the bridge');
  assert.deepEqual(errs, []); console.log('all checks passed'); await b.close(); })().catch(e => { console.error('FAIL', e.message); process.exit(1); });
