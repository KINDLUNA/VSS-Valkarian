const {chromium}=require('playwright');
const [,,mode]=process.argv; const D=(process.env.FRAMES||'frames')+'/'; require('fs').mkdirSync(D,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1920,height:1080}});
// offline: THREE_DIR=<unpacked three@0.160.0 npm package> serves three.js locally instead of the CDN
if(process.env.THREE_DIR)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>r.fulfill({path:process.env.THREE_DIR+'/'+r.request().url().split('three@0.160.0/')[1],contentType:'text/javascript'}));
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('(process.env.URL||'http://localhost:8765/warp.html')');await p.waitForFunction(()=>window.renderFrame,{timeout:60000});
const FPS=30, ts=mode==='test'?[0.5,2.8,3.9,4.05,4.6,6.5]:[...Array(11*FPS).keys()].map(i=>i/FPS);
const t0=Date.now();
for(let i=0;i<ts.length;i++){await p.evaluate(t=>window.renderFrame(t),ts[i]);await p.screenshot({path:D+(mode==='test'?'t':'f')+String(i).padStart(4,'0')+'.png'});}
console.log('frames',ts.length,'sec',(Date.now()-t0)/1000,errs);await b.close();})();
