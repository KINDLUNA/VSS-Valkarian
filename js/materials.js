import * as THREE from 'three';
import { rnd, reseed } from './kit.js';
// tiling hull-panel sheet: colour multiplier + bump
function panelTex(w, light, n, seedv) {
  reseed(seedv); const c = document.createElement('canvas'), b = document.createElement('canvas'); c.width = c.height = b.width = b.height = w;
  const g = c.getContext('2d'), h = b.getContext('2d'); g.fillStyle = light ? '#f2f2f2' : '#8a8a8a'; g.fillRect(0, 0, w, w); h.fillStyle = '#808080'; h.fillRect(0, 0, w, w);
  const cut = (x, y, W, H, d) => {
    if (d > 0 && (W > w / 7 || H > w / 7)) { const v = W > H ? rnd() > .2 : rnd() > .8, k = Math.round((.3 + rnd() * .4) * (v ? W : H) / 8) * 8; return v ? (cut(x, y, k, H, d - 1), cut(x + k, y, W - k, H, d - 1)) : (cut(x, y, W, k, d - 1), cut(x, y + k, W, H - k, d - 1)); }
    const s = light ? 232 + rnd() * 23 : 112 + rnd() * 46; g.fillStyle = `rgb(${s},${s},${s})`; g.fillRect(x, y, W, H); const q = 118 + rnd() * 24; h.fillStyle = `rgb(${q},${q},${q})`; h.fillRect(x, y, W, H);
    g.strokeStyle = light ? '#b9bbc1' : '#4a4d53'; g.lineWidth = 2; g.strokeRect(x, y, W, H); h.strokeStyle = '#202020'; h.lineWidth = 3; h.strokeRect(x, y, W, H);
    g.fillStyle = light ? '#8d8f95' : '#202226'; for (const [a, e] of [[8, 8], [W - 10, 8], [8, H - 10], [W - 10, H - 10]]) if (rnd() > .35) g.fillRect(x + a, y + e, 3, 3);
    if (rnd() > .72) { const ww = W * .35, hh = Math.min(H * .2, 14); g.fillStyle = light ? '#c4c6cc' : '#33363b'; g.fillRect(x + W * .3, y + H * .4, ww, hh); h.fillStyle = '#404040'; h.fillRect(x + W * .3, y + H * .4, ww, hh); }
    if (!light && rnd() > .5) { h.fillStyle = '#c0c0c0'; for (let i = 0; i < 4; i++) h.fillRect(x + W * .15, y + H * (.2 + i * .18), W * .7, 4); }
  };
  cut(0, 0, w, w, n); const T = (k, sr) => { const t = new THREE.CanvasTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (sr) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return [T(c, true), T(b)];
}
// Textures are fetched as blobs: a page served from a sandboxed frame may not hand plain <img> pixels to WebGL.
export async function materials(base, progress = () => {}) {
  const names = ['skin-top.webp', 'skin-top-n.webp', 'skin-top-e.webp', 'skin-bottom.webp', 'skin-bottom-n.webp', 'skin-bottom-e.webp']; let done = 0;
  const T = {}; await Promise.all(names.map(async f => { const r = await fetch(base + f); if (!r.ok) throw new Error(f + ' ' + r.status); const url = URL.createObjectURL(await r.blob()), t = await new THREE.TextureLoader().loadAsync(url); URL.revokeObjectURL(url); if (!f.includes('-n')) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; T[f.slice(5, -5)] = t; progress(++done / names.length); }));
  const panels = [panelTex(1024, true, 6, 21), panelTex(1024, false, 7, 5)];
  return { hull: set(T, panels), core: set(T, panels) }; // hull can be ghosted or cut on its own
}
function set(T, [[pw, pwb], [pd, pdb]]) {
  const S = o => new THREE.MeshStandardMaterial(o), B = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
  const skin = (n, k) => S({ map: T[n], normalMap: T[n + '-n'], emissiveMap: T[n + '-e'], emissive: 0xffffff, emissiveIntensity: 1.5, color: new THREE.Color(k, k, k), roughness: .46, metalness: .22, normalScale: new THREE.Vector2(.55, .55) });
  const M = {
    skinT: skin('top', .8), skinB: skin('bottom', 1.05),
    white: S({ color: 0xa9afbc, map: pw, bumpMap: pwb, bumpScale: 1.2, roughness: .46, metalness: .22 }),
    dark: S({ color: 0x5c646f, map: pd, bumpMap: pdb, bumpScale: 2.5, roughness: .58, metalness: .5 }),
    deep: S({ color: 0x2a313b, map: pd, bumpMap: pdb, bumpScale: 2.5, roughness: .7, metalness: .4 }),
    steel: S({ color: 0x9aa4b2, roughness: .32, metalness: .85 }), gun: S({ color: 0x59616c, roughness: .4, metalness: .8 }),
    orange: S({ color: 0xe86f08, roughness: .5, metalness: .1, emissive: 0x6b2c00, emissiveIntensity: .55 }), copper: S({ color: 0xb8713a, roughness: .35, metalness: .85 }),
    floor: S({ color: 0x7d8897, roughness: .5, metalness: .25, map: pd }), wall: S({ color: 0x8b96a6, roughness: .7, metalness: .2 }), cloth: S({ color: 0x35608f, roughness: .95 }), wood: S({ color: 0x9c7450, roughness: .8 }), green: S({ color: 0x3f8f4a, roughness: .9, emissive: 0x0c2a10 }),
    glass: S({ color: 0x0a1c2c, roughness: .1, metalness: .6, emissive: 0x06304f, emissiveIntensity: .7 }),
    cyan: B(.0, .56, 1.25), amber: B(1.6, .55, .04), warm: B(1.35, 1.1, .75), core: B(.45, 1.8, 2.9), lampR: B(2.6, .3, .2),
  };
  for (const k in M) if (M[k].isMeshStandardMaterial) M[k].envMapIntensity = .55;
  // skins are ~0.35 m a texel: add procedural panel detail for close-ups
  for (const k of ['skinT', 'skinB']) { M[k].onBeforeCompile = s => { s.uniforms.dt = { value: pw }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D dt;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat dl=texture2D(dt,vMapUv*vec2(24.,4.)).g; diffuseColor.rgb*=mix(1.,.55+dl*.5,smoothstep(.12,.35,diffuseColor.g)*.7);'); }; }
  return M;
}
