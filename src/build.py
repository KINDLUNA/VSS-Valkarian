# Builds index.html: site.html + the 3D viewer's module script, adapted to live inside #stage.
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'viewer-src.html'), encoding='utf-8').read()
site = open(os.path.join(HERE, 'site.html'), encoding='utf-8').read()
start = src.index('<script type="importmap">')
end = src.index('</script>', src.index('<script type="module">')) + len('</script>')
js = src[start:end]

def rep(old, new):
    global js
    assert js.count(old) == 1, old
    js = js.replace(old, new)

# size everything to the stage instead of the window (module-scope names shadow window's)
rep("const V=(x,y,z)=>", "const stage=document.getElementById('stage');\nlet innerWidth=stage.clientWidth, innerHeight=stage.clientHeight;\nconst V=(x,y,z)=>")
rep("document.body.prepend(renderer.domElement);", "stage.prepend(renderer.domElement);")
rep("document.body.classList.toggle('clean',on)", "stage.classList.toggle('clean',on)")
rep("addEventListener('resize',()=>{camera.aspect", "new ResizeObserver(()=>{innerWidth=stage.clientWidth;innerHeight=stage.clientHeight;if(!innerWidth||!innerHeight)return;camera.aspect")
rep("composer.setSize(innerWidth,innerHeight);});", "composer.setSize(innerWidth,innerHeight);}).observe(stage);")
# page scroll must keep working: wheel zoom (and all touch gestures on phones) only after the stage is clicked/tapped
rep("$('msg').remove();", """$('msg').remove();
const fine=matchMedia('(pointer:fine)').matches;
const arm=on=>{controls.enableZoom=on; if(!fine)controls.enabled=on; renderer.domElement.style.touchAction=on?'none':'pan-y'; stage.classList.toggle('armed',on);};
arm(false);
if(!fine)$('hint').textContent='탭하면 3D 조작이 켜집니다';
stage.addEventListener('pointerdown',e=>{if(e.target===renderer.domElement&&!stage.classList.contains('armed'))arm(true);},true);
let onScreen=false;
new IntersectionObserver(es=>{onScreen=es[0].isIntersecting; if(!onScreen)arm(false);}).observe(stage);
window.viewer={select:id=>{if(goal)setGoal(0);select(id);}};""")
rep("renderer.setAnimationLoop(ms=>{", "renderer.setAnimationLoop(ms=>{\n  if(!onScreen)return;")
# wireframe mode: hull goes glassy, cyan edges trace every panel (edges built on first use)
rep("press('engine',on=>fx.visible=on);", """press('engine',on=>fx.visible=on);
let edges=null;
const wireBtn=$('wire');
press('wire',on=>{
  if(!edges&&on){wireBtn.textContent='생성 중…';wireBtn.disabled=true;return setTimeout(()=>{wire(on);wireBtn.textContent='와이어 모델';wireBtn.disabled=false;},30);}
  wire(on);
});
function wire(on){
  if(!edges){edges=new THREE.LineBasicMaterial({color:0x3fd2ff,transparent:true,opacity:.28,blending:THREE.AdditiveBlending,depthWrite:false});
    for(const g of groups.values())for(const m of [...g.children])if(m.isMesh&&!m.material.isMeshBasicMaterial){const l=new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry,25),edges);l.name='wire';m.add(l);}}
  for(const g of groups.values())g.traverse(o=>{if(o.name==='wire')o.visible=on; else if(o.isMesh&&!o.material.isMeshBasicMaterial)o.castShadow=!on;});
  for(const m of Object.values(M))if(!m.isMeshBasicMaterial){m.transparent=on;m.opacity=on?.12:1;m.depthWrite=!on;m.needsUpdate=true;}
}""")
js += "\n<script>setTimeout(()=>{const m=document.getElementById('msg');if(m)m.textContent='3D를 불러오지 못했습니다. WebGL 지원 브라우저에서 새로고침해 주세요.';},15000);</script>"
open(os.path.join(HERE, '..', 'index.html'), 'w', encoding='utf-8').write(site.replace('<!--VIEWER-->', js))
print('ok', len(js))
