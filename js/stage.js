// Lights, space backdrop, ship, engine plumes and the explode / ghost / wire / cut states. Shared by the page and the warp film.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { V, rnd, reseed } from './kit.js';
import { materials } from './materials.js';
import { buildShip } from './ship.js';

export const PLANET_VS = 'varying vec3 n,p,v;void main(){p=normalize(position);n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);v=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}';
const NOISE = `float h(vec3 q){return fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5);}
float nz(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 q){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*nz(q);q*=2.1;a*=.5;}return s;}`;
const glowTex = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(190,240,255,1)'); r.addColorStop(.2, 'rgba(70,180,255,.55)'); r.addColorStop(1, 'rgba(0,60,160,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };

export async function createStage(renderer, { base = '', shadow = 2048, progress } = {}) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .9; renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = shadow > 0; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030b16); scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  const [trace, M] = await Promise.all([fetch(base + 'data/trace.json').then(r => r.json()), materials(base + 'img/', progress)]);
  await new Promise(r => setTimeout(r)); // let the page paint its progress before the build
  const { root, parts, whole } = buildShip(M, trace), ship = new THREE.Group(); ship.add(root, whole); scene.add(ship);

  scene.add(new THREE.HemisphereLight(0x9fc4ff, 0x1a2130, .5));
  const dl = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l); return l; };
  const sun = dl(0xfff0dd, 1.9, -600, 700, 600); dl(0x5aa8ff, 1.3, 800, 100, -500); dl(0xc6d2e4, .8, 100, -250, 600); dl(0xc4d2e8, 1.2, -300, -700, 150);
  sun.castShadow = shadow > 0; sun.shadow.mapSize.set(shadow || 1, shadow || 1); Object.assign(sun.shadow.camera, { left: -760, right: 760, top: 460, bottom: -460, near: 100, far: 2300 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = 1.2;

  // ---- space ----
  reseed(1234); const space = new THREE.Group(); scene.add(space); const glow = glowTex(), pos = [], col = [];
  for (let i = 0; i < 4200; i++) { const v = V(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(12000), b = .15 + Math.pow(rnd(), 4) * 1.2, w = rnd() < .08; pos.push(v.x, v.y, v.z); col.push(b * (w ? 1 : .75), b * (w ? .75 : .9), b * (w ? .5 : 1)); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); space.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.8, sizeAttenuation: false, vertexColors: true })));
  for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .04 + rnd() * .06 })); const a = rnd() * 6.283; s.position.set(Math.cos(a) * 7000, -1500 + rnd() * 3200, Math.sin(a) * 7000); s.scale.setScalar(1800 + rnd() * 4200); space.add(s); }
  const planet = new THREE.Mesh(new THREE.SphereGeometry(1500, 72, 48), new THREE.ShaderMaterial({ vertexShader: PLANET_VS, fragmentShader: `varying vec3 n,p,v;${NOISE}
    void main(){float d=max(dot(n,normalize(vec3(-.45,.75,-.35))),0.);
    vec3 c=mix(vec3(.012,.05,.12),vec3(.03,.10,.17),smoothstep(.4,.6,fb(p*3.)));
    float k=smoothstep(.46,.74,fb(p*6.+fb(p*3.)*2.)); c=mix(c,mix(vec3(.30,.42,.55),vec3(1.,.62,.34),smoothstep(.1,.75,d)),k);
    float r=pow(1.-max(dot(n,v),0.),3.); gl_FragColor=vec4(c*(d*1.25+.03)+mix(vec3(.1,.35,.9),vec3(1.,.72,.45),smoothstep(.3,.9,d))*r*(d*.9+.08),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); planet.position.set(4200, -700, -6400); space.add(planet);

  // ---- engine plumes ride on the nozzles ----
  const plumeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, boost: { value: 1 } },
    vertexShader: 'varying vec2 u;varying float vf;void main(){u=uv;vec3 n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);vf=abs(dot(n,normalize(-m.xyz)));gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform float t,boost;varying vec2 u;varying float vf;void main(){float l=clamp(u.y,0.,1.),f=clamp(vf,0.,1.);float a=pow(l,2.2)*pow(f,1.4)*(.82+.18*sin(t*31.+l*46.));gl_FragColor=vec4(vec3(.1,.55,1.)*a*.6*boost+vec3(.5,.9,1.)*pow(l,8.)*f*.5*boost,1.);}' });
  const plumes = []; for (const p of parts) { const m = /^en([0-3])N/.exec(p.id); if (!m) continue; const r = +m[1] < 2 ? 15 : 11.5, L = r * 11, g = new THREE.CylinderGeometry(r, r * .25, L, 24, 1, true); g.rotateZ(Math.PI / 2); g.translate(668 - (+m[1] < 2 ? 0 : 5) + L / 2, 0, 0); const q = new THREE.Mesh(g, plumeMat), y = [28, -15, 6, 16][+m[1]], z = [0, 0, 26, 52][+m[1]] * (p.id.endsWith('-s') ? -1 : 1); q.position.set(0, y, z); q.userData.fx = 1; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .75 })); s.position.set(676, y, z); s.scale.setScalar(r * 5.4); const G = new THREE.Group(); G.add(q, s); ship.add(G); plumes.push({ G, p }); }

  // ---- states ----
  const S = { e: 0, mode: 'solid', cut: 0, only: null, engine: true }; const plane = new THREE.Plane(V(0, 0, -1), 1e4), lineMat = { hull: new THREE.LineBasicMaterial({ color: 0x3fd2ff, transparent: true, opacity: .2, depthWrite: false }), core: new THREE.LineBasicMaterial({ color: 0xffb25a, transparent: true, opacity: .16, depthWrite: false }) };
  const ease = t => t * t * (3 - 2 * t), clamp = THREE.MathUtils.clamp;
  let wired = false, mk = '';
  function apply() {
    const closed = S.e < .0005 && !S.only && S.mode === 'solid' && S.cut <= 0;
    whole.visible = closed; root.visible = true;
    for (const p of parts) { const k = ease(clamp((S.e * 4 - p.st) * 1.35 - p.delay, 0, 1)); p.g.position.copy(p.ex).multiplyScalar(k); const on = !S.only || S.only(p); p.on = on; p.g.visible = on; if (closed) for (const m of p.g.children) m.visible = !!m.isInstancedMesh && !p.tucked; else for (const m of p.g.children) m.visible = !m.isLine || S.mode === 'wire'; }
    for (const { G, p } of plumes) { G.position.copy(p.g.position); G.visible = S.engine && p.on && S.mode !== 'wire'; }
    const key = S.mode + (S.cut > 0);
    if (key !== mk) { mk = key; if (S.mode === 'wire' && !wired) { wired = true; for (const p of parts) if (p.lines.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.lines, 3)); p.g.add(new THREE.LineSegments(g, lineMat[p.ghost ? 'hull' : 'core'])); p.lines = []; } }
      for (const [n, set] of Object.entries(M)) for (const k in set) { const m = set[k], o = S.mode === 'solid' ? 1 : n === 'hull' ? (S.mode === 'xray' ? .1 : .035) : S.mode === 'wire' ? .16 : 1; if (n === 'core' && o === 1 || S.mode === 'solid') { m.transparent = false; m.opacity = 1; m.depthWrite = true; } else { m.transparent = true; m.opacity = m.isMeshBasicMaterial ? Math.min(1, o * 3) : o; m.depthWrite = false; } m.clippingPlanes = S.cut > 0 ? [plane] : null; m.side = S.cut > 0 ? THREE.DoubleSide : THREE.FrontSide; m.needsUpdate = true; }
      for (const k in lineMat) { lineMat[k].clippingPlanes = S.cut > 0 ? [plane] : null; lineMat[k].needsUpdate = true; } }
    plane.constant = THREE.MathUtils.lerp(232, -2, S.cut); renderer.shadowMap.needsUpdate = S.e < .02 || S.only || S.cut > 0 ? true : renderer.shadowMap.needsUpdate;
    sun.castShadow = shadow > 0 && S.mode === 'solid' && S.e < .02;
  }
  apply();
  return { scene, ship, root, parts, whole, space, planet, plumeMat, plumes, glow, sun, M, S, apply };
}
