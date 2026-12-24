// Geometry kit: closed solids pushed into per-part, per-material buffers.
import * as THREE from 'three';
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 7; export const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
export const reseed = s => { seed = s; };
const ta = V(), tb = V(), tc = V();
export class Buf {
  constructor(skin) { this.p = []; this.uv = []; this.l = []; this.skin = skin; this.s = 1; this.m = null; }
  tri(a, b, c) {
    let P = [a, b, c].map(v => { v = v.clone(); if (this.m) v.applyMatrix4(this.m); if (this.s < 0) v.z = -v.z; return v; });
    if (this.s < 0) P = [P[0], P[2], P[1]];
    ta.subVectors(P[1], P[0]); tb.subVectors(P[2], P[0]); tc.crossVectors(ta, tb);
    const ax = Math.abs(tc.x), ay = Math.abs(tc.y), az = Math.abs(tc.z);
    if (this.alt && ay < .42 * tc.length()) { const b = this.alt(); for (const v of P) { b.p.push(v.x, v.y, v.z); b.uv.push((az > ax ? v.x : v.z) / 105, v.y / 105); } return; } // edges: a planar skin would smear here
    for (const v of P) {
      this.p.push(v.x, v.y, v.z);
      if (this.skin) this.uv.push(...this.skin(v));
      else if (ay >= ax && ay >= az) this.uv.push(v.x / 105, v.z / 105);
      else if (az >= ax) this.uv.push(v.x / 105, v.y / 105);
      else this.uv.push(v.z / 105, v.y / 105);
    }
  }
  // wireframe segments: solid edges only, never triangle diagonals
  line(a, b) { for (let v of [a, b]) { v = v.clone(); if (this.m) v.applyMatrix4(this.m); this.l.push(v.x, v.y, this.s < 0 ? -v.z : v.z); } }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals(); if (!this.skin) crease(g, .8); return g;
  }
  // push a closed triangle soup, flipped outward by its signed volume
  solid(T) {
    let v = 0; for (const [a, b, c] of T) v += a.dot(tc.crossVectors(b, c));
    for (const [a, b, c] of T) v >= 0 ? this.tri(a, b, c) : this.tri(a, c, b);
  }
}
// smooth normals across shallow edges so round machinery reads as round, armour facets stay crisp
function crease(g, cos) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, map = new Map(), N = p.length / 3, out = new Float32Array(n.length);
  const key = i => Math.round(p[i * 3] * 50) * 73856093 ^ Math.round(p[i * 3 + 1] * 50) * 19349663 ^ Math.round(p[i * 3 + 2] * 50) * 83492791;
  for (let i = 0; i < N; i++) { const k = key(i), L = map.get(k); L ? L.push(i) : map.set(k, [i]); }
  for (const L of map.values()) for (const i of L) { let x = 0, y = 0, z = 0; const a = n[i * 3], b = n[i * 3 + 1], c = n[i * 3 + 2]; for (const j of L) { const u = n[j * 3], v = n[j * 3 + 1], w = n[j * 3 + 2]; if (a * u + b * v + c * w > cos) { x += u; y += v; z += w; } } const l = Math.hypot(x, y, z) || 1; out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l; }
  g.attributes.normal.array.set(out);
}
const capTris = (R, flip) => {
  const n = V(); for (let i = 0; i < R.length; i++) n.add(V().crossVectors(R[i], R[(i + 1) % R.length]));
  const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
  const q = R.map(p => ay >= ax && ay >= az ? new THREE.Vector2(p.x, p.z) : az >= ax ? new THREE.Vector2(p.x, p.y) : new THREE.Vector2(p.z, p.y));
  const cw = THREE.ShapeUtils.area(q) < 0, idx = [...R.keys()]; if (cw) { q.reverse(); idx.reverse(); }
  return THREE.ShapeUtils.triangulateShape(q, []).map(([a, b, c]) => { const t = [R[idx[a]], R[idx[b]], R[idx[c]]]; return (flip !== cw) ? [t[0], t[2], t[1]] : t; });
};
const wire = (g, R) => { const n = R[0].length; R.forEach((A, k) => { for (let i = 0; i < n; i++) { g.line(A[i], A[(i + 1) % n]); if (R[k + 1]) g.line(A[i], R[k + 1][i]); } }); };
const sides = (A, B, T) => { const n = A.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; T.push([A[i], A[j], B[j]], [A[i], B[j], B[i]]); } };
export function loft(g, rings) { // closed ends
  wire(g, rings);
  const T = []; for (let i = 0; i + 1 < rings.length; i++) sides(rings[i], rings[i + 1], T);
  // orient the caps by matching the side walls: try both, keep the one that closes the volume
  const vol = L => { let v = 0; for (const [a, b, c] of L) v += a.dot(tc.crossVectors(b, c)); return v; };
  const off = rings[0][0], sh = L => L.map(t => t.map(p => p.clone().sub(off)));
  const c0 = capTris(rings[0], true), c1 = capTris(rings[rings.length - 1], false), rev = L => L.map(([a, b, c]) => [a, c, b]);
  const edge = (cap, A) => { const k = new Map(A.map((p, i) => [p, i])); for (const t of cap) for (let e = 0; e < 3; e++) { const i = k.get(t[e]), j = k.get(t[(e + 1) % 3]); if (j === (i + 1) % A.length) return 1; if (i === (j + 1) % A.length) return -1; } return 1; };
  T.push(...(edge(c0, rings[0]) > 0 ? rev(c0) : c0), ...(edge(c1, rings[rings.length - 1]) > 0 ? c1 : rev(c1)));
  const v = vol(sh(T)); for (const [a, b, c] of T) v >= 0 ? g.tri(a, b, c) : g.tri(a, c, b);
}
export function loop(g, rings) { wire(g, rings); const T = []; for (let i = 0; i < rings.length; i++) sides(rings[i], rings[(i + 1) % rings.length], T); let v = 0; const o = rings[0][0]; for (const t of T) { const [a, b, c] = t.map(p => p.clone().sub(o)); v += a.dot(tc.crossVectors(b, c)); } for (const [a, b, c] of T) v >= 0 ? g.tri(a, b, c) : g.tri(a, c, b); }
const basis = (a, b, up) => { const d = V().subVectors(b, a).normalize(); let u = up || (Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)); const r = V().crossVectors(d, u).normalize(); u = V().crossVectors(r, d); return [d, r, u]; };
const circ = (c, r, u, R, n, ph = 0) => [...Array(n)].map((_, i) => { const t = (i + ph) / n * Math.PI * 2; return c.clone().addScaledVector(r, Math.cos(t) * R).addScaledVector(u, Math.sin(t) * R); });
export function cyl(g, a, b, ra, rb = ra, n = 12, ph = .5) { const [, r, u] = basis(a, b); loft(g, [circ(a, r, u, ra, n, ph), circ(b, r, u, rb, n, ph)]); }
export function lathe(g, a, dir, prof, n = 16, ph = .5) { const b = a.clone().add(dir), [d, r, u] = basis(a, b); loft(g, prof.map(([x, R]) => circ(a.clone().addScaledVector(d, x), r, u, R, n, ph))); }
export function pipe(g, a, b, ro, ri, n = 16, ph = .5, rob = ro, rib = ri) { const [, r, u] = basis(a, b); loop(g, [circ(a, r, u, ro, n, ph), circ(b, r, u, rob, n, ph), circ(b, r, u, rib, n, ph), circ(a, r, u, ri, n, ph)]); }
export function beam(g, a, b, w, h, up, bev = 0) {
  const [, r, u] = basis(a, b, up); w /= 2; h /= 2; const c = Math.min(bev, w * .8, h * .8);
  const q = c ? [[-w, -h + c], [-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c]] : [[-w, -h], [w, -h], [w, h], [-w, h]];
  const R = o => q.map(([x, y]) => o.clone().addScaledVector(r, x).addScaledVector(u, y)); loft(g, [R(a), R(b)]);
}
export function box(g, x, y, z, sx, sy, sz, bev = 0) { // centre, size; bev chamfers the long edges and end faces
  sx /= 2; sy /= 2; sz /= 2;
  if (!bev) return loft(g, [-sy, sy].map(k => [V(x - sx, y + k, z - sz), V(x + sx, y + k, z - sz), V(x + sx, y + k, z + sz), V(x - sx, y + k, z + sz)]));
  const R = (k, i) => [V(x - sx + i, y + k, z - sz + i), V(x + sx - i, y + k, z - sz + i), V(x + sx - i, y + k, z + sz - i), V(x - sx + i, y + k, z + sz - i)];
  loft(g, [R(-sy, bev), R(-sy + bev, 0), R(sy - bev, 0), R(sy, bev)]);
}
export const box2 = (g, x0, x1, y0, y1, z0, z1, b) => box(g, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, b);
export function inset(p, d) { // shrink a 2D polygon [[x,z]] by d along vertex bisectors
  const a = p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0), sg = a > 0 ? 1 : -1, n = p.length;
  return p.map((q, i) => { const o = p[(i + n - 1) % n], r = p[(i + 1) % n]; let e = [q[0] - o[0], q[1] - o[1]], f = [r[0] - q[0], r[1] - q[1]]; const le = Math.hypot(...e) || 1, lf = Math.hypot(...f) || 1;
    const m = [-(e[1] / le + f[1] / lf) * sg, (e[0] / le + f[0] / lf) * sg], L = Math.hypot(...m) || 1, k = d / Math.max(.45, (m[0] * -e[1] / le + m[1] * e[0] / le) * sg / L); return [q[0] + m[0] / L * k, q[1] + m[1] / L * k]; });
}
// frustum between two horizontal outlines [[x,z]] ; extra levels allowed: [[poly,y],...]
export const stack = (g, L) => loft(g, L.map(([p, y]) => p.map(q => V(q[0], typeof y === 'function' ? y(q[0], q[1]) : y, q[1]))));
// outline given for z>=0 only, mirrored to a full symmetric ring
export const sym = h => [...h, ...h.slice().reverse().filter(q => q[1] > .01).map(([x, z]) => [x, -z])];
// upright prism from a side outline [[x,y]] between z0 and z1, bevelled
export const slabZ = (g, p, z0, z1, b = 0) => { const R = (q, z) => q.map(k => V(k[0], k[1], z)); loft(g, b ? [R(inset(p, b), z0), R(p, z0 + b), R(p, z1 - b), R(inset(p, b), z1)] : [R(p, z0), R(p, z1)]); };
export const slabX = (g, p, x0, x1, b = 0) => { const R = (q, x) => q.map(k => V(x, k[1], k[0])); loft(g, b ? [R(inset(p, b), x0), R(p, x0 + b), R(p, x1 - b), R(inset(p, b), x1)] : [R(p, x0), R(p, x1)]); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const curve = T => x => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) return lerp(T[i - 1][1], T[i][1], (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; };
export const mat4 = (x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : V(...s));
