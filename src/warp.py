# Builds warp.html: the 3D viewer turned into a frame-by-frame warp-jump renderer (window.renderFrame(t)).
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'viewer-src.html'), encoding='utf-8').read()

def rep(old, new):
    global src
    assert src.count(old) == 1, old
    src = src.replace(old, new)

rep("uniforms:{t:{value:0}}", "uniforms:{t:{value:0},boost:{value:1}}")
rep("'uniform float t;varying", "'uniform float t,boost;varying")
rep("gl_FragColor=vec4(.1,.55,1.,a*.42);", "gl_FragColor=vec4(.1,.55,1.,a*.42*boost);")
rep("composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.45,.4,1.5));",
    "const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.45,.4,1.5);composer.addPass(bloom);")
rep("</head>", "<style>header,nav,#parts,#labels,#msg{display:none!important}</style></head>")

WARP = r"""
renderer.setAnimationLoop(null);
camera.clearViewOffset(); grid.visible=false;
const sm=(a,b,x)=>{const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
// streak field around the flight axis; the ship stays put and the universe rushes past
const NS=1800, sp=[], sg=new THREE.BufferGeometry(), sPos=new Float32Array(NS*6), sCol=new Float32Array(NS*6);
for(let i=0;i<NS;i++){const r=260+Math.pow(rnd(),.6)*2600,a=rnd()*Math.PI*2;sp.push({x:(rnd()-.5)*16000,y:Math.cos(a)*r*.7,z:Math.sin(a)*r,c:rnd()<.12?[2.6,1.3,.4]:[.7,1.6,2.8],k:.5+rnd()*.8});}
sg.setAttribute('position',new THREE.BufferAttribute(sPos,3)); sg.setAttribute('color',new THREE.BufferAttribute(sCol,3));
const streaks=new THREE.LineSegments(sg,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
streaks.frustumCulled=false; scene.add(streaks);
// warp gate: rings that open ahead of the bow and sweep over the hull at the jump
const gate=new THREE.Group(); scene.add(gate);
const ringMat=new THREE.MeshBasicMaterial({color:new THREE.Color(.3,1.6,3),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
for(const [r,w] of [[260,5],[230,2],[300,1.5]]){const m=new THREE.Mesh(new THREE.TorusGeometry(r,w,8,96),ringMat);m.rotation.y=Math.PI/2;gate.add(m);}
const gateGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));
gateGlow.scale.setScalar(900); gate.add(gateGlow);
// camera as [azimuth, elevation, distance, target x, target y, roll, fov]; HERO is fitted to the hero illustration's landmarks
const HERO=[2.2632,0.006,1350.77,-144.38,17.02,-0.1135,26.40];
const camAt=p=>{const [az,el,d,tx,ty,roll,fov]=p;camera.fov=fov;camera.updateProjectionMatrix();
  camera.position.set(Math.cos(el)*Math.cos(az)*d+tx,Math.sin(el)*d+ty,Math.cos(el)*Math.sin(az)*d);
  camera.up.set(0,1,0);camera.lookAt(tx,ty,0);camera.rotateZ(roll);};
// park the planet where the illustration's planet sits (centre ~(964,635) px, radius ~700 px) as seen from HERO
const planet=space.children.find(o=>o.geometry&&o.geometry.type==='SphereGeometry');
const planetFrom=planet.position.clone();
camAt(HERO); camera.updateMatrixWorld();
{const pd=V(964/1672*2-1,1-635/941*2,.5).unproject(camera).sub(camera.position).normalize(), fwd=camera.getWorldDirection(V());
 const Z=1500*(470.5/Math.tan(THREE.MathUtils.degToRad(HERO[6]/2)))/700; window.planetTo=camera.position.clone().addScaledVector(pd,Z/pd.dot(fwd));}
let lastT=0, travel=0;
window.DUR=11;
window.renderFrame=t=>{
  const dt=t-lastT; lastT=t;
  const charge=sm(1.6,3.6,t)*(1-sm(7.6,8.6,t)), jump=sm(3.6,4.3,t), warp=sm(3.9,5,t), exit=sm(7.2,8.1,t), settle=sm(7.6,10.3,t);
  const speed=40+charge*260+(jump*9000+warp*16000)*(1-exit); travel+=speed*dt;
  const len=8+speed*.045;
  for(let i=0;i<NS;i++){const s=sp[i];let x=s.x+travel*s.k;x=((x+8000)%16000+16000)%16000-8000;
    const o=i*6;sPos[o]=x;sPos[o+1]=s.y;sPos[o+2]=s.z;sPos[o+3]=x-len*s.k;sPos[o+4]=s.y;sPos[o+5]=s.z;
    const b=(.35+charge*.4+warp*.6)*(1-exit*.85);for(let k=0;k<3;k++){sCol[o+k]=s.c[k]*b;sCol[o+3+k]=s.c[k]*b*.05;}}
  sg.attributes.position.needsUpdate=sg.attributes.color.needsUpdate=true;
  // backdrop leaves at the jump and returns as the ship drops out of warp
  const away=jump*(1-exit); space.visible=away<.5; space.position.x=away*6000;
  planet.position.copy(exit>.5?planetTo:planetFrom); // hidden mid-warp, so the swap is never seen
  const gx=-950+jump*2600; gate.position.set(gx,10,0); gate.scale.setScalar(.2+charge*.8+jump*.4);
  ringMat.opacity=sm(1.6,3.6,t)*(1-sm(4.2,4.6,t)); gateGlow.material.opacity=sm(1.6,3.6,t)*.7*(1-sm(4.1,4.5,t));
  plumeMat.uniforms.boost.value=1+charge*1.6+warp*1.4*(1-exit); plumeMat.uniforms.t.value=t;
  // ship: bob and hum, both easing to rest so the last frame is the hero pose
  const calm=1-settle, hum=warp*(1-exit)*.9;
  ship.position.set(Math.sin(t*1.3)*4*calm,(Math.sin(t*.9)*6+Math.sin(t*37)*hum)*calm,0); ship.rotation.x=Math.sin(t*.7)*.025*calm;
  // camera: slow orbit, wider through the jump, then glide into the hero framing
  const shake=(sm(3.5,3.9,t)*(1-sm(4.6,5.4,t))*7+sm(7.4,7.8,t)*(1-sm(8,8.8,t))*4);
  const fly=[2.05+t*.03,.22-t*.012,1650*(1.02-sm(1.6,3.6,t)*.08-jump*.1),-30,12,0,30+jump*10-warp*3];
  camAt(fly.map((v,i)=>v+(HERO[i]-v)*settle));
  camera.position.add(V(Math.sin(t*61)*shake,Math.cos(t*53)*shake,0));
  // flashes: into warp, and a softer one dropping out
  const flash=Math.exp(-(((t-4.05)/.16)**2))+.6*Math.exp(-(((t-7.75)/.2)**2));
  renderer.toneMappingExposure=1+flash*1.4; bloom.strength=.45+charge*.2+flash*1.1+warp*.25*(1-exit);
  [M.lamp0,M.lamp1,M.lamp2].forEach((m,i)=>{const on=(Math.floor(t*1000/220)+3-i)%3===0;m.color.setRGB(on?3:.5,on?1.7:.28,on?.35:.05);});
  composer.render();
};
"""
i = src.rindex('</script>', 0, src.index('<script>\nsetTimeout') if '<script>\nsetTimeout' in src else len(src))
src = src[:i] + WARP + src[i:]
open(os.path.join(HERE, 'warp.html'), 'w', encoding='utf-8').write(src)
print('ok')
