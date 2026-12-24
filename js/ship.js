// VSS Valkarian exterior. x: bow -681 -> stern +681 (metres), y up, +z port.
// Plan outlines are traced from the confirmed top/bottom sheets (data/trace.json); heights are read off the port side view.
import * as THREE from 'three';
import { V, Buf, rnd, reseed, loft, loop, cyl, lathe, pipe, beam, box, box2, inset, stack, sym, slabZ, slabX, lerp, curve, mat4 } from './kit.js';
import { interior } from './interior.js';

export const GROUPS = { armor: '외부 장갑', truss: '개방형 골조', bridge: '함교 탑', weapons: '무장', fins: '기동 핀', body: '내압 선체', frame: '늑골 프레임', engine: '엔진 클러스터', reactor: '핵융합 반응로', power: '기관실', hangar: '격납고', hab: '거주 구역', systems: '함내 설비' };
// hull lines
export const W = curve([[-681, 5], [-663, 12], [-621, 28], [-589, 38], [-557, 49], [-505, 67], [-459, 79], [-392, 95], [-318, 98], [-205, 105], [285, 104], [366, 140], [458, 134], [534, 122], [575, 100], [635, 84], [681, 70]]);
export const C = curve([[-681, 2], [-640, 12], [-600, 21], [-509, 39], [-400, 54], [-280, 58], [0, 62], [420, 65], [560, 56], [681, 42]]);
export const E = curve([[-681, 0], [-330, 1], [-300, 10], [-216, 33], [0, 37], [290, 37], [366, 34], [460, 38], [575, 30], [681, 24]]);
export const K = curve([[-681, -2], [-600, -22], [-470, -40], [-190, -52], [-110, -60], [220, -62], [370, -53], [560, -46], [640, -32], [681, -24]]);
export const CH = curve([[-681, 0], [-330, 0], [-200, -6], [78, -11], [240, -24], [395, -40], [500, -38], [575, -24], [681, -10]]);
const SP = curve([[17, -4], [117, -1], [200, 8], [312, 24], [366, 34], [460, 38], [534, 28], [575, 22]]); // sponson upper rail
const flat = (x, k) => Math.min(k, W(x) * .32);
export const top = (x, z) => { z = Math.abs(z); const w = W(x), f = flat(x, 42), s = Math.min(Math.max((z - f) / (w - f), 0), 1); return lerp(C(x), E(x), Math.pow(s, 1.2)); };
export const bot = (x, z) => { z = Math.abs(z); const w = W(x), f = flat(x, 36), s = Math.min(Math.max((z - f) / (w - f), 0), 1); return lerp(K(x), CH(x), Math.pow(s, 1.25)); };
const topS = (x, z) => x > 10 && x < 330 && Math.abs(z) > 104 ? lerp(top(x, 103), SP(x), Math.min((Math.abs(z) - 104) / 26, 1)) : top(x, z);
const botS = (x, z) => { const w = Math.max(W(x), x > 10 && x < 580 ? 141 : 0); z = Math.abs(z); const s = Math.min(Math.max((z - 36) / (w - 36), 0), 1); return x > -230 ? lerp(K(x), CH(x), Math.pow(s, 1.25)) : bot(x, z); };

const uvTop = v => [((v.x + 681) / 1.01264 + 40.5) / 1448, 1 - (540 - Math.abs(v.z) / 1.01264 - 300) / 241];
const uvBot = v => [((v.x + 681) / 1.01264 + 45.5) / 1448, 1 - (518 - Math.abs(v.z) / 1.01264 - 275) / 244];

export function buildShip(M, trace) {
  const root = new THREE.Group(), parts = [], skins = { skinT: uvTop, skinB: uvBot };
  function part(id, grp, name, ex, st, fn, o = {}) {
    for (const s of o.mirror ? [1, -1] : [1]) {
      const g = new THREE.Group(), bufs = {}, inst = [];
      const P = { s, g: k => bufs[k] || (bufs[k] = Object.assign(new Buf(skins[k]), { s })), inst: (geo, mat, mats) => inst.push([geo, mat, mats]), at: m => { for (const k in bufs) bufs[k].m = m; P.m = m; } };
      const get = P.g; P.edge = 'white'; P.g = k => { const b = get(k); b.m = P.m || null; if (b.skin) b.alt = () => get(P.edge); return b; };
      fn(P);
      const ghost = !o.inner && (grp !== 'engine' || /Bulk|Cowl|Keel|H$/.test(id)), MM = ghost ? M.hull : M.core, L = [];
      for (const k in bufs) { const m = new THREE.Mesh(bufs[k].geo(), MM[k]); m.castShadow = m.receiveShadow = !MM[k].isMeshBasicMaterial; m.userData.k = k; g.add(m); for (const v of bufs[k].l) L.push(v); }
      for (const [geo, k, mats] of inst) { const m = new THREE.InstancedMesh(geo, MM[k], mats.length); mats.forEach((q, i) => { if (s < 0) { q = q.clone(); q.elements[14] *= -1; q.elements[2] *= -1; q.elements[8] *= -1; } m.setMatrixAt(i, q); }); m.receiveShadow = !MM[k].isMeshBasicMaterial; m.computeBoundingSphere(); g.add(m); }
      const bb = new THREE.Box3(); g.children.forEach(m => { if (m.isInstancedMesh) { m.computeBoundingBox(); bb.union(m.boundingBox); } else { m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox); } });
      const c = bb.getCenter(V(0, 0, 0)), e = typeof ex === 'function' ? ex(c, s) : V(ex[0], ex[1], ex[2] * s);
      g.name = id; root.add(g);
      parts.push({ id: id + (o.mirror ? (s > 0 ? '-p' : '-s') : ''), base: id, grp, name: name + (o.mirror ? (s > 0 ? ' (좌현)' : ' (우현)') : ''), desc: o.desc || '', g, ex: e, st, c, size: bb.getSize(V(0, 0, 0)).length(), bb, inner: !!o.inner, ghost, lines: L, tucked: !!o.inner && grp !== 'power' && grp !== 'hangar', delay: (c.x + 681) / 1362 * .35, label: o.label });
    }
  }

  // ---- armour plates: every traced outline is its own bevelled plate, faceted to the hull lines ----
  function plate(P, mat, poly, fn, dir, lift, thick, skirt) {
    const p = inset(poly, .35), n = p.length, A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0], cx = p.reduce((s, q) => s + q[0], 0) / n, cz = p.reduce((s, q) => s + q[1], 0) / n;
    for (const [x, z] of p) { const r = [x - cx, z - cz, 1], y = fn(x, z); for (let i = 0; i < 3; i++) { b[i] += r[i] * y; for (let j = 0; j < 3; j++) A[i][j] += r[i] * r[j]; } }
    A[0][0] += 1; A[1][1] += 1; const d = new THREE.Matrix3().set(...A[0], ...A[1], ...A[2]).invert(), k = V(...b).applyMatrix3(d);
    const Y = (x, z) => lerp(k.x * (x - cx) + k.y * (z - cz) + k.z, fn(x, z), .35);
    const bv = Math.min(1.5, thick * .5), at = (q, h) => q.map(([x, z]) => V(x, Y(x, z) + dir * (lift + h), z)); const q = inset(p, bv);
    loft(P.g(mat), [at(p, -skirt), at(p, thick - bv), at(q, thick)]);
  }
  const NT = ['선수 장갑', '전방 갑판 장갑', '중앙 갑판 장갑', '견부 장갑', '함미 장갑'], zone = x => x < -430 ? 0 : x < -120 ? 1 : x < 240 ? 2 : x < 480 ? 3 : 4;
  const plates = (key, grp, mat, fn, dir, th, sk, tag) => trace[key].forEach((t, i) => {
    const cx = t.p.reduce((s, q) => s + q[0], 0) / t.p.length, cz = t.p.reduce((s, q) => s + q[1], 0) / t.p.length, centre = t.p.filter(q => q[1] < .5).length > 1; let poly = t.p;
    if (centre) { const o = poly.filter(q => q[1] >= .5), a = poly.findIndex((q, j) => q[1] < .5 && poly[(j + 1) % poly.length][1] >= .5), r = [...poly.slice(a + 1), ...poly.slice(0, a + 1)].filter(q => q[1] >= .5); const e0 = poly[a], e1 = poly.find((q, j) => q[1] < .5 && j !== a) || e0; poly = [e0, ...r, e1, ...r.slice().reverse().map(([x, z]) => [x, -z])]; void o; }
    const slope = Math.min(cz / 100, 1);
    part(`${key}${i}`, grp, `${tag || NT[zone(cx)]} ${String(i + 1).padStart(2, '0')}`, [cx * .22, dir * lerp(215, 120, slope) + dir * (i % 3) * 14, centre ? 0 : 40 + slope * 130], 0,
      P => { const mt = t.p.some(q => q[1] > 101) && cx > -260 && cx < -20 && key !== 'bot' ? 'white' : mat; P.edge = t.k === 'o' ? 'orange' : 'white'; plate(P, mt, poly, fn, dir, (i % 3) * .7, th, t.k === 'o' ? 0 : sk); }, { mirror: !centre, label: false, desc: '레퍼런스 도면의 패널 라인을 따라 나눈 복합 장갑판' });
  });
  plates('top', 'armor', 'skinT', top, 1, 3.4, 6);
  plates('topTruss', 'truss', 'skinT', topS, 1, 5, 6, '스폰슨 상부 골조');
  plates('bot', 'armor', 'skinB', bot, -1, 3.4, 6, '복부 장갑');
  plates('botTruss', 'truss', 'skinB', botS, -1, 6, 6, '하부 골조');

  // ---- pressure hull: upper and lower shells in five sections, skinned with the recessed machinery of the sheets ----
  const X = [-676, -440, -210, 20, 300, 585], stern = ['함수', '전방', '중앙', '후방', '함미'];
  const shell = (P, mat, x0, x1, fn, dep, zmax) => {
    P.edge = 'deep'; const nx = Math.max(6, Math.round((x1 - x0) / 14)), nz = 10, at = (i, j, k) => { const x = lerp(x0, x1, i / nx), w = Math.max(zmax(x), 2), z = lerp(-w, w, j / (2 * nz)); return V(x, fn(x, z) + dep * k, z); }, g = P.g(mat), T = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < 2 * nz; j++) { const a = at(i, j, 1), b = at(i + 1, j, 1), c = at(i + 1, j + 1, 1), d = at(i, j + 1, 1); T.push([a, c, b], [a, d, c]); const e = at(i, j, 1.7), f = at(i + 1, j, 1.7), q = at(i + 1, j + 1, 1.7), h = at(i, j + 1, 1.7); T.push([e, f, q], [e, q, h]); }
    for (const t of T) dep < 0 ? g.tri(t[0], t[1], t[2]) : g.tri(t[0], t[2], t[1]);
  };
  for (let i = 0; i < 5; i++) {
    const cx = (X[i] + X[i + 1]) / 2;
    part('shellT' + i, 'body', `${stern[i]} 상부 선체`, [cx * .24, 112, 0], 2, P => { shell(P, 'skinT', X[i], X[i + 1], top, -4.5, x => W(x) - 2.5); const g = P.g('dark'); for (let x = X[i] + 14; x < X[i + 1] - 8; x += 26) if (Math.abs(x) < 560) box(g, x, C(x) - 11, 0, 3, 8, flat(x, 42) * 1.9); });
    part('shellB' + i, 'body', `${stern[i]} 하부 선체`, [cx * .24, -112, 0], 2, P => shell(P, 'skinB', X[i], X[i + 1], bot, 4.5, x => (i ? Math.min(W(x), 104) : W(x)) - 3));
  }
  // recess machinery on the dorsal deck: raised hatches, cable runs, vents
  part('deckGear', 'systems', '갑판 설비와 케이블 덕트', [0, 150, 0], 1, P => {
    reseed(31); const d = P.g('dark'), s = P.g('gun'), c = P.g('cyan'), a = P.g('amber');
    for (let x = -440; x < 520; x += 9 + rnd() * 13) { if ((x > -30 && x < 240)) continue; for (const k of [-1, 1]) { const z = k * (22 + rnd() * 14), h = 2 + rnd() * 5; box(d, x, C(x) - 2.5 + h / 2, z, 5 + rnd() * 10, h, 4 + rnd() * 6, .5); if (rnd() > .72) box(rnd() > .4 ? c : a, x, C(x) - 1.5 + h, z, 3.5, .4, .7); } }
    for (const z of [-33, -16, 16, 33]) for (const [x0, x1] of [[-430, -20], [245, 440]]) { for (let x = x0; x < x1 - 1; x += 30) cyl(s, V(x, C(x) - .5, z), V(Math.min(x + 30, x1), C(Math.min(x + 30, x1)) - .5, z), 1.1, 1.1, 6); }
    for (let x = 262; x < 405; x += 23) for (const z of [-13, 13]) box(d, x, C(x) - 2, z, 20, 4, 22, .8);
    for (let x = 270; x < 420; x += 18) box(x % 4 ? c : a, x, C(x) + .5, 0, 7, .5, 1.1);
  }, { desc: '배면 갑판 위의 해치, 냉각관, 케이블 덕트', label: false });

  // ---- side walls: open truss with machinery behind it ----
  const slant = (P, x0, x1, w) => { const z0 = W(x0) - 2, z1 = W(x1) - 2; loft(P.g('white'), [
    [V(x0 - w, CH(x0) + 2, z0 - 8), V(x0 + w, CH(x0) + 2, z0 - 8), V(x1 + w, E(x1) - 1, z1 - 8), V(x1 - w, E(x1) - 1, z1 - 8)],
    [V(x0 - w, CH(x0) + 2, z0 + .5), V(x0 + w, CH(x0) + 2, z0 + .5), V(x1 + w, E(x1) - 1, z1 + .5), V(x1 - w, E(x1) - 1, z1 + .5)],
    [V(x0 - w + 1.6, CH(x0) + 2, z0 + 2), V(x0 + w - 1.6, CH(x0) + 2, z0 + 2), V(x1 + w - 1.6, E(x1) - 1, z1 + 2), V(x1 - w + 1.6, E(x1) - 1, z1 + 2)]]); };
  const railRun = (P, xs, fn, h, w, mat = 'white') => { for (let i = 0; i + 1 < xs.length; i++) beam(P.g(mat), V(xs[i], fn(xs[i]), W(xs[i]) - 3), V(xs[i + 1] - .5, fn(xs[i + 1]), W(xs[i + 1]) - 3), w, h, V(0, 1, 0), 2.2); };
  part('railU', 'truss', '측면 상부 레일', [0, 20, 175], 1, P => railRun(P, [-318, -262, -205, -140, -70, 0, 70, 140, 215, 285], x => E(x) - 2, 9, 10), { mirror: true, desc: '개방형 골조를 붙드는 종통재' });
  part('railM', 'truss', '측면 중앙 레일', [0, -10, 190], 1, P => { railRun(P, [-420, -330, -262, -205, -140, -70, 0, 60], x => CH(x) + 1, 9, 13); }, { mirror: true, desc: '상·하부 골조가 만나는 주 종통재' });
  [[-300, -232], [-178, -144], [-57, -16]].forEach(([a, b], i) => part('strut' + i, 'truss', `측면 사선 지지대 ${i + 1}`, [(a + b) * .14, 6, 205 + i * 8], 1, P => slant(P, a, b, i ? 6.5 : 9), { mirror: true, label: false }));
  part('bowMark', 'armor', '선수 식별 도색 패널', [-80, 0, 150], 0, P => { for (const [x0, x1] of [[-601, -505], [-486, -455]]) beam(P.g('orange'), V(x0, -1, W(x0) + .3), V(x1, -.2, W(x1) + .3), 2.2, 3.4, V(0, 1, 0)); const g = P.g('orange'); loft(g, [[V(-338, 0, W(-338) - 3), V(-318, 0, W(-318) - 3), V(-262, 24, W(-262) - 3), V(-282, 17, W(-282) - 3)], [V(-338, 0, W(-338) + 1.6), V(-318, 0, W(-318) + 1.6), V(-262, 24, W(-262) + 1.6), V(-282, 17, W(-282) + 1.6)]]); box(P.g('deep'), -590, -7, W(-590) - 7, 34, 6, 8, 1.5); }, { mirror: true, label: false });
  part('bayWall', 'body', '측면 기관 격벽', [0, 0, 120], 2, P => {
    reseed(77); const d = P.g('dark'), q = P.g('deep'), s = P.g('gun'), c = P.g('cyan'), a = P.g('amber');
    for (let x = -300; x < 300; x += 20) { const z = W(x + 10) - 24, y0 = CH(x) + 1, y1 = E(x) - 4; box2(q, x, x + 19.4, y0, y1, z - 3, z); for (let k = 0; k < 5; k++) { const w = 4 + rnd() * 12, h = 2 + rnd() * 9; box(d, x + 3 + rnd() * 14, lerp(y0 + 3, y1 - 3, rnd()), z + 2, w, h, 4 + rnd() * 7, .6); } if (rnd() > .3) { const y = lerp(y0 + 8, y1 - 8, rnd()), w = 12 + rnd() * 7; box(c, x + 10, y, z + 9, w, 1.5, 1); if (rnd() > .5) box(c, x + 10, y - 4.5, z + 9, w * .7, 1.3, 1); } if (rnd() > .4) box(a, x + 10, lerp(y0 + 4, y1 - 4, rnd()), z + 9, 7 + rnd() * 9, 1.3, 1); if (x % 60 === 0) beam(d, V(x - 8, y0, z + 5), V(x + 10, y1, z + 5), 5, 5); }
    for (const k of [.2, .45, .75]) for (let x = -300; x < 290; x += 30) cyl(s, V(x, lerp(CH(x), E(x), k), W(x) - 15), V(x + 30, lerp(CH(x + 30), E(x + 30), k), W(x + 30) - 15), 1.5, 1.5, 8);
    // lower bays behind the ventral truss
    for (let x = -200; x < 560; x += 24) { const zi = x > 10 && x < 575 ? 118 : 84; for (let k = 0; k < 4; k++) { const z = 50 + rnd() * (zi - 54), y = botS(x, z) + 14 + rnd() * 6; box(k % 2 ? d : q, x + rnd() * 20, y, z, 8 + rnd() * 14, 5 + rnd() * 9, 8 + rnd() * 14, .8); if (rnd() > .55) box(rnd() > .4 ? c : a, x + rnd() * 20, y - 7, z, 8 + rnd() * 6, .7, 1); } }
  }, { mirror: true, desc: '골조 창 안쪽으로 보이는 배관과 분전 설비' });
  part('ioBooth', 'systems', '측면 관제 발코니', [40, 60, 185], 1, P => { // the orange-lipped box under the tower
    slabZ(P.g('white'), [[14, 30], [30, 42], [128, 40], [140, 31], [128, 28], [30, 27]], 96, 118, 2); slabZ(P.g('orange'), [[17, 30.4], [28, 38], [52, 37.5], [42, 30]], 112, 118.6);
    slabZ(P.g('white'), [[26, 28], [38, 28], [32, -6], [18, -6]], 104, 115, 1.5); for (const x of [58, 76, 94, 112]) { slabZ(P.g('gun'), [[x, 28], [x + 6, 28], [x + 2, 0], [x - 4, 0]], 103, 110, 1); box(P.g('amber'), x + 9, 15, 104, 1, 15, 1); } box2(P.g('deep'), 34, 128, 0, 28, 96, 103);
  }, { mirror: true });

  // ---- sponsons ----
  part('spNose', 'truss', '스폰슨 전방 노즈', [40, -20, 215], 1, P => { const r = (x, y0, y1, z0, z1) => [V(x, y0, z0), V(x, (y0 + y1) / 2 - 1, z1), V(x, y1, z0 + 2), V(x, (y0 + y1) / 2, z0 - 6)]; loft(P.g('white'), [r(18, -8, -5, 104, 106), r(52, -14, 0, 103, 122), r(118, -20, 2, 106, 130)]); }, { mirror: true });
  part('spRail', 'truss', '스폰슨 외곽 레일', [50, 0, 225], 1, P => { const u = [[112, 0], [200, 9], [312, 25], [372, 35]], l = [[112, -17], [240, -27], [395, -42], [470, -42]], zz = x => curve([[112, 129], [200, 135], [372, 141], [470, 134]])(x); for (let i = 0; i < 3; i++) { beam(P.g('white'), V(u[i][0], u[i][1] - 4, zz(u[i][0])), V(u[i + 1][0], u[i + 1][1] - 4, zz(u[i + 1][0])), 13, 14, V(0, 1, 0), 2); beam(P.g('white'), V(l[i][0], l[i][1] + 2, zz(l[i][0])), V(l[i + 1][0], l[i + 1][1] + 2, zz(l[i + 1][0])), 13, 12, V(0, 1, 0), 2); }
    for (const [x0, y0, x1, y1] of [[172, -20, 205, 6], [330, -34, 385, 31], [430, -40, 385, 31]]) { const z = Math.min(zz(x0), zz(x1)); beam(P.g('white'), V(x0, y0, z), V(x1, y1, z), 11, 15, V(0, 0, 1), 2); } }, { mirror: true, desc: '기동 핀의 하중을 선체로 넘기는 삼각 골조' });
  part('spCore', 'systems', '스폰슨 기동 추력 설비', [50, -30, 165], 2, P => { reseed(9); const d = P.g('dark'), s = P.g('gun'), c = P.g('cyan'), a = P.g('amber');
    for (let x = 90; x < 520; x += 21) { const y0 = CH(x) + 8, y1 = (x < 366 ? SP(x) : E(x)) - 8, ym = (y0 + y1) / 2, h = Math.max(y1 - y0, 4); box(d, x, ym, 113, 19, h, 20, 1); box(P.g('deep'), x + 5, ym, 124, 9, h * .6, 5, .8); if (rnd() > .3) box(c, x, ym + h * .2, 123.6, 13, 1, .6); if (rnd() > .5) box(a, x, ym - h * .25, 123.7, 8, .9, .6); }
    for (const k of [-3, 3]) cyl(s, V(100, -10 + k, 127), V(330, -4 + k, 129), 1.4, 1.4, 8); for (const x of [250, 300, 350, 480]) { lathe(P.g('steel'), V(x, -8, 118), V(0, 0, 1), [[0, 6], [5, 7], [10, 5], [12, 3]], 12); } }, { mirror: true, desc: 'RCS 추력기, 축전 뱅크, 유압 구동부' });
  part('spShoulder', 'armor', '견부 측면 장갑', [90, 10, 200], 0, P => { const g = P.g('white'); slabZ(g, [[330, 27], [372, 40], [470, 43], [560, 33], [572, 18], [500, 13], [430, 12], [398, 20]], 124, 138, 3); slabZ(g, [[560, 24], [640, 26], [652, 20], [600, 8], [560, 6]], 82, 98, 2.5); slabZ(P.g('orange'), [[566, 23], [580, 24], [572, 8], [558, 8]], 97, 98.8); }, { mirror: true, label: false });
  part('sternRail', 'truss', '함미 외곽 레일', [120, 0, 170], 1, P => { for (const [a, b] of [[V(476, 24, 128), V(536, 18, 122)], [V(536, 18, 122), V(582, 8, 98)], [V(476, -26, 128), V(536, -24, 122)], [V(536, -24, 122), V(585, -16, 96)]]) beam(P.g('white'), a, b, 7, 8, V(0, 1, 0), 1.6); box2(P.g('dark'), 480, 560, -20, 16, 84, 112, 3); for (const y of [-10, -2, 6]) box(P.g('cyan'), 520, y, 112.6, 34, 1.4, .8); }, { mirror: true, label: false });

  // ---- fins ----
  const X2 = x => (690 + x / 2.6 - 40.5) * 1.01264 - 681, Zt = y => (624 - y) / 2.6 * 1.01264, Xb = x => (690 + x / 2.6 - 45.5) * 1.01264 - 681, Zb = y => (631 - y) / 2.6 * 1.01264;
  const fin = (P, poly, fx, fz, dx, ya, yb, mat, t0, t1, off = 0, grow = 0) => { const za = 134, zb = 226, q = poly.map(([x, y]) => [fx(x), fz(y)]), Y = z => lerp(ya, yb, (z - za) / (zb - za)), n = V(0, za - zb, yb - ya).normalize().multiplyScalar(yb > ya ? -1 : 1), th = z => lerp(t0, t1, Math.min(Math.max((z - za) / (zb - za), 0), 1)) / 2 + grow, q2 = inset(q, 2.6);
    const R = (L, k) => L.map(([x, z]) => V(x + dx, Y(z), z).addScaledVector(n, th(z) * k + off)); if (P.g(mat).skin) { const g = P.g(mat), sk = g.skin; g.skin = v => { const w = v.clone(); w.x -= dx; return sk(w); }; loft(g, [R(q2, -1), R(q, -.45), R(q, .45), R(q2, 1)]); g.skin = sk; } else loft(P.g(mat), [R(inset(q, .6), -1), R(q, -.7), R(q, .7), R(inset(q, .6), 1)]); };
  const FU = { dx: 15, ya: 44, yb: 152 }, FL = { dx: 13, ya: -34, yb: -106 };
  const F = (id, name, skin, fx, fz, A, polys, exy) => {
    part(id + 'Blade', 'fins', name + ' 본체', [90, exy, 265], 1, P => { fin(P, polys.main, fx, fz, A.dx, A.ya, A.yb, skin, 13, 5); }, { mirror: true, desc: 'RCS 추력기를 품은 가동식 제어면' });
    part(id + 'Edge', 'fins', name + ' 앞전 · 식별 도색', [40, exy * 1.1, 300], 1, P => { fin(P, polys.or, fx, fz, A.dx, A.ya, A.yb, 'orange', 9, 4.4, 0, .7); fin(P, polys.slot, fx, fz, A.dx, A.ya, A.yb, 'deep', 11, 6, 0, .9); }, { mirror: true, label: false });
    part(id + 'Tip', 'fins', name + ' 끝단 추력기', [110, exy * 1.35, 340], 1, P => fin(P, polys.tip, fx, fz, A.dx, A.ya, A.yb, skin, 11, 5), { mirror: true, label: false });
  };
  F('finU', '상부 기동 핀', 'skinT', X2, Zt, FU, { main: [[1062, 262], [1168, 178], [1290, 84], [1418, 82], [1275, 312], [1200, 300]], or: [[1160, 183], [1286, 84], [1300, 90], [1200, 178]], slot: [[1096, 250], [1178, 180], [1202, 180], [1128, 256]], tip: [[1290, 80], [1325, 45], [1445, 45], [1420, 80]] }, 95);
  F('finL', '하부 기동 핀', 'skinB', Xb, Zb, FL, { main: [[985, 318], [1030, 285], [1140, 166], [1255, 66], [1392, 70], [1262, 300], [1250, 330]], or: [[1138, 168], [1250, 64], [1282, 62], [1176, 168]], slot: [[1034, 298], [1150, 168], [1178, 170], [1062, 300]], tip: [[1258, 62], [1294, 34], [1405, 34], [1414, 44], [1394, 68]] }, -85);
  part('finHub', 'fins', '핀 구동 힌지', [70, 0, 200], 2, P => { for (const [y, dy] of [[40, 1], [-32, -1]]) { cyl(P.g('steel'), V(404, y - dy * 4, 128), V(478, y - dy * 4, 128), 6, 6, 14); for (const x of [412, 440, 470]) pipe(P.g('gun'), V(x - 4, y - dy * 4, 128), V(x + 4, y - dy * 4, 128), 9, 5.8, 14); cyl(P.g('copper'), V(420, y - dy * 14, 108), V(440, y - dy * 6, 126), 3, 3, 10); } }, { mirror: true, desc: '핀을 움직이는 전기유압 액추에이터' });

  // ---- bridge tower ----
  const T = (P, k, L) => stack(P.g(k), L.map(([h, y]) => [sym(h), y]));
  part('brBase', 'bridge', '함교 기단', [20, 205, 0], 1, P => { T(P, 'dark', [[[[-6, 0], [2, 24], [60, 34], [180, 34], [232, 20], [232, 0]], 58], [[[6, 0], [12, 20], [66, 30], [172, 30], [214, 16], [214, 0]], 78]]); reseed(3); for (let x = 10; x < 205; x += 12) for (const s of [-1, 1]) { box(P.g('gun'), x, 66 + rnd() * 6, s * (30 + rnd() * 3), 6 + rnd() * 5, 4 + rnd() * 6, 5, .5); if (rnd() > .5) box(P.g(rnd() > .4 ? 'cyan' : 'amber'), x, 67 + rnd() * 6, s * 35.3, 5, .8, .5); } });
  part('brButt', 'bridge', '함교 측면 부벽', [60, 215, 70], 1, P => { const g = P.g('white'); loft(g, [[V(70, 66, 24), V(196, 64, 24), V(172, 96, 20), V(112, 98, 20)], [V(70, 64, 46), V(214, 62, 44), V(166, 95, 27), V(114, 97, 27)]]); loft(g, [[V(66, 63, 40), V(222, 61, 40), V(210, 66, 40), V(78, 68, 40)], [V(60, 61, 56), V(214, 59, 54), V(206, 62, 54), V(72, 64, 56)]]); beam(P.g('orange'), V(62, 63.5, 56.4), V(100, 63, 56.2), 1.4, 3.4, V(0, 1, 0)); box(P.g('deep'), 146, 82, 32, 20, 9, 8, 1); }, { mirror: true, label: false });
  part('brDeck', 'bridge', '지휘 함교 갑판', [-70, 300, 0], 1, P => {
    T(P, 'dark', [[[[14, 0], [20, 17], [60, 27], [112, 27], [118, 0]], 76], [[[-14, 0], [-8, 17], [48, 34], [116, 34], [122, 0]], 91]]);
    T(P, 'white', [[[[-14, 0], [-8, 19], [48, 37], [120, 37], [126, 0]], 90], [[[-26, 0], [-17, 20], [46, 41], [128, 40], [134, 0]], x => 92.5 + Math.max(x, 0) * .02], [[[2, 0], [12, 12], [54, 29], [122, 30], [128, 0]], x => 99 + Math.max(x, 0) * .05], [[[24, 0], [30, 9], [60, 21], [118, 23], [124, 0]], x => 101 + Math.max(x, 0) * .045]]); for (const s of [-1, 1]) { loft(P.g('white'), [[V(6, 98, s * 5), V(40, 101.5, s * 13), V(44, 101.5, s * 9), V(16, 98.5, s * 2)], [V(10, 101, s * 5), V(40, 105, s * 12.6), V(43, 105, s * 9.6), V(18, 101.5, s * 2.6)]]); slabZ(P.g('deep'), [[74, 95], [96, 95], [104, 103], [84, 103]], s * 37 - 3, s * 37 + 3, .6); box(P.g('amber'), 60, 91.4, s * 38.4, 8, .9, 1); } T(P, 'gun', [[[[50, 0], [54, 8], [84, 8], [88, 0]], 101], [[[52, 0], [56, 7], [82, 7], [86, 0]], 105.5]]);
  }, { desc: '함대 지휘와 조함을 맡는 주 함교' });
  part('brGlass', 'bridge', '함교 관측창', [-110, 285, 0], 1, P => { // raked cyan windows under the brow
    for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { const t0 = i / 7 + .015, t1 = (i + 1) / 7 - .015, y0 = 79.5 + r * 5.6, y1 = y0 + 4.4, e = (t, y) => { const k = (y - 76) / 15, a = [lerp(20, -8, k), 17], b = [lerp(60, 48, k), lerp(27, 34, k)]; return V(lerp(a[0], b[0], t) - .7, y, s * (lerp(a[1], b[1], t) + .7)); }; const q = [e(t0, y0), e(t1, y0), e(t1, y1), e(t0, y1)]; const g = P.g(i % 5 === 4 ? 'glass' : 'cyan'); const T = [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]; for (const [a, b, c] of T) { g.tri(a, b, c); g.tri(a, c, b); } }
    const f = (z, y) => V(lerp(14, -14, (y - 76) / 15) - .8, y, z); for (const [a, b] of [[-14, -5], [-4, 4], [5, 14]]) for (const y of [79.5, 85.1]) { const q = [f(a, y), f(b, y), f(b, y + 4.4), f(a, y + 4.4)], g = P.g('cyan'); for (const [i, j, k] of [[0, 1, 2], [0, 2, 3], [0, 2, 1], [0, 3, 2]]) g.tri(q[i], q[j], q[k]); }
  }, { label: false });
  part('brNeck', 'bridge', '함교 중층부 · 센서실', [10, 345, 0], 1, P => { T(P, 'dark', [[[[50, 0], [54, 15], [134, 15], [138, 0]], 103], [[[44, 0], [50, 14], [140, 14], [146, 0]], 118]]); T(P, 'white', [[[[60, 0], [64, 20], [150, 20], [158, 0]], 106], [[[52, 0], [58, 21], [158, 21], [168, 0]], 109], [[[58, 0], [62, 18], [156, 18], [164, 0]], 114]]); for (const s of [-1, 1]) { box(P.g('orange'), 156, 109.5, s * 20.6, 14, 2.4, 1.2); box(P.g('deep'), 90, 116, s * 14, 30, 5, 3, .5); } });
  part('brHead', 'bridge', '상부 함교 · 전투 지휘소', [-10, 400, 0], 1, P => {
    T(P, 'dark', [[[[42, 0], [46, 10], [150, 14], [170, 0]], 115], [[[20, 0], [26, 13], [80, 24], [160, 22], [180, 0]], 122]]);
    T(P, 'white', [[[[60, 0], [74, 25], [166, 24], [190, 0]], 120], [[[52, 0], [70, 28], [172, 27], [200, 0]], 122.5], [[[70, 0], [84, 17], [160, 17], [180, 0]], 129]]);
    T(P, 'white', [[[[18, 0], [24, 15], [84, 24], [96, 0]], 121.6], [[[8, 0], [18, 17], [84, 27], [100, 0]], 123.4], [[[34, 0], [40, 11], [84, 17], [96, 0]], 132], [[[40, 0], [46, 9], [82, 14], [92, 0]], 133]]);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const t = i / 5; box(P.g('cyan'), lerp(34, 78, t), 119.4, s * (lerp(14.4, 22, t)), 7, 3, 1.4); } box(P.g('cyan'), 28, 119.4, 0, 1.6, 3, 16); for (const s of [-1, 1]) { box(P.g('amber'), 165, 121, s * 25, 12, 1, 1); box(P.g('gun'), 128, 131, s * 7, 26, 4, 7, 1); }
  }, { desc: '레이더 정보와 전투 지휘를 맡는 최상부 갑판' });
  part('brWing', 'bridge', '함교 보조익', [70, 240, 130], 1, P => { const f = (x0, x1, y, z, t) => [V(x0, y - t, z), V(x1, y - t, z), V(x1, y + t, z), V(x0 + 4, y + t, z)]; loft(P.g('white'), [f(108, 160, 88, 18, 4), f(112, 152, 92, 46, 3), f(122, 146, 98, 72, 1.6)]); box(P.g('deep'), 128, 95.6, 44, 9, 1.5, 34); box(P.g('cyan'), 128, 96.4, 48, 3, .5, 18); }, { mirror: true, label: false });
  part('brAft', 'bridge', '함교 후방 구조물', [130, 250, 0], 1, P => { T(P, 'white', [[[[170, 0], [176, 24], [286, 20], [290, 0]], 64], [[[172, 0], [180, 22], [282, 18], [286, 0]], 72], [[[174, 0], [184, 18], [276, 13], [280, 0]], 75]]); for (const x of [200, 225, 250]) box(P.g('deep'), x, 75, 0, 14, 1.6, 14, .4); box(P.g('white'), 208, 96, 0, 36, 5, 14, 1.6); box(P.g('gun'), 196, 86, 0, 16, 16, 8, 1); box(P.g('cyan'), 224, 94, 0, 3, 1, 12); });
  part('mast', 'bridge', '레이더 마스트', [30, 470, 0], 1, P => { const w = P.g('white'), s = P.g('steel'); lathe(w, V(74, 131, 0), V(0, 1, 0), [[0, 8], [5, 4], [9, 4], [10, 20], [12, 21], [13.5, 17], [14.5, 5]], 8); cyl(w, V(74, 144, 0), V(74, 152, 0), 3, 2.4, 10); cyl(s, V(74, 151, 0), V(74, 172, 0), 1.7, .9, 8); for (const z of [-9, 9]) cyl(s, V(70, 145, z), V(70, 157, z), .6, .4, 6);
    cyl(P.g('dark'), V(114, 128, 0), V(114, 142, 0), 3.4, 2.8, 10); cyl(w, V(114, 140, 0), V(114, 160, 0), 3.4, 2.8, 10); cyl(s, V(114, 157, 0), V(114, 180, 0), 2, 1, 8); cyl(P.g('orange'), V(114, 176, 0), V(114, 181, 0), .9, .7, 6); cyl(s, V(119, 130, 0), V(119, 172, 0), .7, .4, 6); for (const z of [-19, 19]) cyl(s, V(166, 126, z), V(166, 150, z), .8, .4, 6); box(P.g('gun'), 114, 131, 0, 26, 5, 12, 1); box(w, 114, 147, 0, 3, 1.5, 13); }, { desc: '장거리 탐지 레이더와 통신 안테나' });
  part('sideMast', 'systems', '갑판 통신 안테나', [60, 190, 60], 1, P => { for (const [x, h, r] of [[300, 50, 1.3], [324, 34, 1]]) { const y = top(x, 66); cyl(P.g('dark'), V(x, y - 2, 66), V(x, y + 9, 66), r * 2.2, r * 1.8, 8); cyl(P.g('steel'), V(x, y + 8, 66), V(x, y + h * .5, 66), r, r * .9, 8); cyl(P.g('orange'), V(x, y + h * .5, 66), V(x, y + h * .54, 66), r * 1.3, r * 1.3, 8); cyl(P.g('steel'), V(x, y + h * .54, 66), V(x, y + h, 66), r * .7, r * .35, 6); } }, { mirror: true, label: false });

  // ---- turrets: barrels / armoured house / ring mount / hoist ----
  const turret = (id, name, x, y, z, s, ry, up, mirror, zdir) => {
    const m = new THREE.Matrix4().multiplyMatrices(mat4(x, y, z, 0, 1), new THREE.Matrix4().multiplyMatrices(mat4(0, 0, 0, ry, 1), mat4(0, 0, 0, 0, [s, up * s * .9, s])));
    const pt = (sfx, nm, e, st, fn, d) => part(id + sfx, 'weapons', `${name} ${nm}`, [e[0] * Math.cos(ry), up * e[1], zdir * e[2]], st, P => { P.at(m); fn(P); P.at(null); }, { mirror, label: sfx === 'H', desc: d });
    const zz = zdir ? 215 : 0, yy = zdir ? 20 : 250;
    pt('G', '포신', [-60, yy + 28, zz + 30], 1, P => { for (const k of [-6.4, 6.4]) { const a = V(-14, 14, k); lathe(P.g('gun'), a, V(-1, .02, 0), [[-6, 2.6], [4, 2.6], [5, 2], [30, 1.75], [31, 2.5], [37, 2.5]], 12); pipe(P.g('white'), V(-34, 14.5, k), V(-16, 14, k), 3, 1.8, 10); cyl(P.g('copper'), V(-37, 14.6, k), V(-35.6, 14.6, k), 2.3, 2.3, 12); cyl(P.g('deep'), V(-52, 14.8, k), V(-51.2, 14.8, k), 1.5, 1.5, 10); } }, '이중 포신과 제퇴 슬리브');
    pt('H', '포탑 장갑', [0, yy + 45, zz + 15], 1, P => { const g = P.g('white'); stack(g, [[[[-14, -9], [-8, -13], [20, -13], [26, -7], [26, 7], [20, 13], [-8, 13], [-14, 9]], 8], [[[-17, -10], [-9, -15], [22, -15], [28, -8], [28, 8], [22, 15], [-9, 15], [-17, 10]], 12], [[[-6, -8], [0, -11], [18, -11], [23, -6], [23, 6], [18, 11], [0, 11], [-6, 8]], 21]]); for (const k of [-1, 1]) { slabZ(g, [[-22, 11], [-8, 10], [8, 10], [10, 17], [-8, 18]], k * 13 - 2.5, k * 13 + 2.5, .8); for (let i = 0; i < 3; i++) box(P.g('orange'), 2 + i * 3.2, 15.4, k * 15.9, 1.3, 4, .5); box(P.g('orange'), 14, 10.2, k * 15.1, 10, 1, .7); } box(P.g('deep'), -7, 17, 0, 12, 5, 7, 1); box(P.g('gun'), 9, 21.6, 0, 12, 2.2, 8, .6); box(P.g('cyan'), -13.2, 15.5, 0, 1, 1, 5); }, '피탄면을 기울인 복합 장갑 포탑');
    pt('R', '선회 링', [0, yy - 30, zz - 25], 1, P => { lathe(P.g('dark'), V(4, -3, 0), V(0, 1, 0), [[0, 17], [3, 17], [4, 14], [8, 13], [11, 12]], 24); for (let i = 0; i < 12; i++) { const t = i / 12 * 6.283; box(P.g('gun'), 4 + Math.cos(t) * 14.5, 3, Math.sin(t) * 14.5, 3, 3, 3, .4); } for (const k of [-1, 1]) { box(P.g('dark'), 4, 2, k * 17, 26, 5, 6, 1); box(P.g('amber'), 0, 4.8, k * 17, 5, .5, 1); } box(P.g('dark'), 24, 2, 0, 12, 6, 14, 1); });
    if (!zdir || up < 0) pt('L', '양탄기', [0, yy - 90, zz], 3, P => { cyl(P.g('gun'), V(4, -22, 0), V(4, -3, 0), 7, 8, 14); for (let i = 0; i < 4; i++) { const t = i / 4 * 6.283 + .4; cyl(P.g('steel'), V(4 + Math.cos(t) * 9, -24, Math.sin(t) * 9), V(4 + Math.cos(t) * 9, -3, Math.sin(t) * 9), 1, 1, 6); } pipe(P.g('copper'), V(4, -17, 0), V(4, -14, 0), 10.5, 7, 16); });
  };
  [[-402, 1.02], [-279, 1.05], [-158, 1.05], [262, .92], [378, .92]].forEach(([x, s], i) => turret('tD' + i, `배면 주포탑 ${i + 1}`, x, C(x) + 1, 0, s, 0, 1, false, 0));
  [[-172, .85], [-56, .85]].forEach(([x, s], i) => turret('tS' + i, `현측 포탑 ${i + 1}`, x, E(x) + 6, 113, s, 0, 1, true, 1));
  part('tSm', 'weapons', '현측 포탑 받침', [0, 10, 165], 1, P => { for (const x of [-172, -56]) { slabZ(P.g('dark'), [[x - 24, E(x) + 4], [x + 32, E(x) + 4], [x + 24, E(x) - 8], [x - 14, E(x) - 8]], 96, 122, 1.5); box(P.g('amber'), x + 4, E(x) - 2, 122.6, 12, 1, .8); } }, { mirror: true, label: false });
  [[-272, 37, .62, 0], [60, 46, .74, 0], [342, 46, .7, Math.PI]].forEach(([x, z, s, r], i) => turret('tV' + i, `복부 포탑 ${i + 1}`, x, bot(x, z) + 2, z, s, r, -1, true, .25));
  part('ciws', 'weapons', '근접 방어 체계 (CIWS)', [0, 210, 90], 1, P => { for (const [x, z] of [[-340, 58], [-225, 62], [-100, 64], [30, 64], [250, 66], [420, 74], [520, 60]]) { const y = top(x, z) + 3; lathe(P.g('dark'), V(x, y, z), V(0, 1, 0), [[0, 4], [2, 4], [3, 3]], 12); box(P.g('white'), x, y + 5.4, z, 7, 4.4, 5.4, 1); for (const k of [-1, 1]) cyl(P.g('gun'), V(x - 11, y + 6, z + k), V(x - 3, y + 5.6, z + k), .55, .55, 6); cyl(P.g('steel'), V(x + 1, y + 7, z), V(x + 1, y + 9.5, z), 1.8, 1, 8); } }, { mirror: true, desc: '다연장 요격포 14문' });
  part('vls', 'weapons', '수직 발사관 구획', [0, 165, 55], 1, P => { for (const x0 of [-120, -96]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = x0 + i * 7, z = 27 + j * 7; pipe(P.g('dark'), V(x, C(x) - 14, z), V(x, C(x) - 1.2, z), 3, 2.4, 8); cyl(P.g('white'), V(x, C(x) - 13, z), V(x, C(x) - 5, z), 1.8, 1.8, 8); cyl(P.g('orange'), V(x, C(x) - 5, z), V(x, C(x) - 2, z), 1.8, .2, 8); } }, { mirror: true });

  // ---- hangar doors + keel ----
  part('hDoor', 'hangar', '격납고 해치', [30, -215, 30], 1, P => { const b = P.g('skinB'), y = K(210) - 2; stack(b, [[[[126, 26], [130, 24], [294, 24], [298, 28], [298, 72], [292, 77], [132, 77], [126, 72]], -54], [[[126, 26], [130, 24], [294, 24], [298, 28], [298, 72], [292, 77], [132, 77], [126, 72]], y - 2], [[[130, 29], [134, 27], [290, 27], [294, 31], [294, 70], [288, 74], [136, 74], [130, 70]], y - 4]]); for (const [x, z] of [[136, 30], [288, 30], [136, 71], [288, 71]]) cyl(P.g('steel'), V(x, y - 5, z), V(x, y - 3, z), 2.4, 2.4, 12); }, { mirror: true, desc: '함재기가 드나드는 복부 대형 해치' });
  part('keelFin', 'systems', '용골 센서 핀', [120, -150, 0], 1, P => { slabZ(P.g('white'), [[560, -40], [626, -34], [618, -54], [596, -54]], -5, 5, 1.6); slabZ(P.g('deep'), [[566, -42], [612, -39], [606, -50], [594, -50]], -5.4, 5.4); });

  // ---- ribs ----
  const ribX = []; for (let x = -560; x <= 545; x += 34) ribX.push(x);
  const rib = (P, x, up) => { const o = 11, w = Math.min(W(x), 104) - 12, f = flat(x, 40), yt = z => top(x, z) - o, yb = z => bot(x, z) + o, ym = (E(x) + CH(x)) / 2, h = 5;
    const L = up ? [[0, yt(0)], [f, yt(f)], [(f + w) / 2, yt((f + w) / 2)], [w, Math.max(yt(w), ym + 3)], [w, ym]] : [[0, yb(0)], [f, yb(f)], [(f + w) / 2, yb((f + w) / 2)], [w, Math.min(yb(w), ym - 3)], [w, ym]];
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) beam(P.g('gun'), V(x, L[i][1], s * L[i][0]), V(x, L[i + 1][1], s * L[i + 1][0]), 3.2, h, V(1, 0, 0)); };
  [[-600, -350, '전방'], [-350, 20, '중앙'], [20, 560, '후방']].forEach(([a, b, n], i) => { const xs = ribX.filter(x => x >= a && x < b), cx = (a + b) / 2;
    for (const up of [1, 0]) part('rib' + i + (up ? 'U' : 'L'), 'frame', `${n} 늑골 (${up ? '상부' : '하부'})`, [cx * .24, up ? 78 : -78, 0], 3, P => { xs.forEach(x => rib(P, x, up)); for (const s of [-1, 1]) for (let j = 0; j + 1 < xs.length; j++) { const k = x => up ? top(x, 40) - 11 : bot(x, 40) + 11, z = x => flat(x, 40); beam(P.g('gun'), V(xs[j], k(xs[j]), s * z(xs[j])), V(xs[j + 1], k(xs[j + 1]), s * z(xs[j + 1])), 3, 3); } }, { desc: '선체 하중을 버티는 티타늄 늑골과 종통재' }); });

  // ---- engine cluster ----
  const EN = [[28, 0, 20, '상부 중앙'], [-15, 0, 20, '하부 중앙'], [6, 26, 15.5, '내측'], [16, 52, 15.5, '외측']];
  EN.forEach(([y, z, r, n], i) => {
    const mir = z > 0, k = i < 2 ? 1 : .85, sp = (a, b) => [a, (y - 7) * b, z * b], x0 = i < 2 ? 0 : -6, e = (id, nm, ex, st, fn, d, l) => part('en' + i + id, 'engine', `${n} 엔진 ${nm}`, ex, st, fn, { mirror: mir, desc: d, label: !!l });
    e('N', '노즐', sp(330, 2.2), 3, P => { // hex shroud, open to space
      const X = x => x + x0; loop(P.g('dark'), [[612, r + 3], [640, r + 4], [672, r + 1.5], [677, r - 1], [674, r - 4], [640, r - 4]].map(([x, R]) => [...Array(6)].map((_, j) => { const t = j / 6 * 6.2832; return V(X(x), y + Math.sin(t) * R * .98, z + Math.cos(t) * R * .98); })));
      pipe(P.g('gun'), V(X(655), y, z), V(X(662), y, z), r + 4.4, r + 1, 6, 0); pipe(P.g('cyan'), V(X(672.5), y, z), V(X(674.5), y, z), r - 2.2, r - 3.4, 6, 0);
      for (let j = 0; j < 6; j++) { const t = (j + .5) / 6 * 6.2832, m = new THREE.Matrix4().multiplyMatrices(mat4(X(644), y, z), mat4(0, 0, 0, 0, 1, -t)); P.at(m); box(P.g(j % 2 ? 'cyan' : 'deep'), 6, 0, r * .87 + 3.8, 15, 1.6, .8); box(P.g('cyan'), 6, 4, r * .87 + 3.6, 15, 1.4, .8); P.at(null); } }, '육각 방열 덮개와 분사구', 1);
    e('G', '플라즈마 링', sp(262, 1.9), 3, P => { const X = x => x + x0; pipe(P.g('gun'), V(X(640), y, z), V(X(650), y, z), r - 3.6, r - 6.5, 24); for (const [R, x] of [[r - 6.6, 648], [r - 9.4, 645]]) pipe(P.g('cyan'), V(X(x), y, z), V(X(x + 1), y, z), R, R - .8, 24); for (let j = 0; j < 12; j++) { const t = j / 12 * 6.2832; beam(P.g('gun'), V(X(646), y + Math.sin(t) * (r - 11), z + Math.cos(t) * (r - 11)), V(X(646), y + Math.sin(t) * (r - 4), z + Math.cos(t) * (r - 4)), .7, 2.2, V(1, 0, 0)); } lathe(P.g('core'), V(X(636), y, z), V(1, 0, 0), [[0, r * .32], [5, r * .3], [8, r * .18], [9, .5]], 24); lathe(P.g('cyan'), V(X(632), y, z), V(1, 0, 0), [[0, r - 7], [1, r - 7]], 24); }, '자기장으로 플라즈마를 묶어 가속하는 링');
    e('C', '연소실', sp(195, 1.7), 3, P => { const X = x => x + x0; lathe(P.g('steel'), V(X(578), y, z), V(1, 0, 0), [[0, r * .5], [6, r * .72], [30, r * .74], [44, r * .45], [50, r * .45], [58, r * .74]], 24); for (let j = 0; j < 5; j++) pipe(P.g('copper'), V(X(585 + j * 5.4), y, z), V(X(588 + j * 5.4), y, z), r * .86, r * .74, 24); for (let j = 0; j < 8; j++) { const t = j / 8 * 6.2832; cyl(P.g('gun'), V(X(580), y + Math.sin(t) * r * .9, z + Math.cos(t) * r * .9), V(X(632), y + Math.sin(t) * r * .9, z + Math.cos(t) * r * .9), .8, .8, 6); } }, '핵융합 플라즈마 연소실과 구리 자기 코일');
    e('H', '엔진 하우징', sp(230, 2.9), 2, P => { const X = x => x + x0; for (const s of [-1, 1]) { const R = (x, rr) => { const L = []; for (let j = 0; j <= 5; j++) { const t = (j / 5 * 164 + 8) / 180 * Math.PI; L.push(V(x, y + Math.cos(t) * rr, z + s * Math.sin(t) * rr)); } const q = L.slice().reverse().map(v => V(v.x, y + (v.y - y) * .9, z + (v.z - z) * .9)); return [...L, ...q]; }; loft(P.g('dark'), [R(X(574), r * .98), R(X(590), r * 1.1), R(X(612), r * 1.1)]); box(P.g('amber'), X(596), y, z + s * r * 1.08, 12, 1.6, 1); } });
    e('P', '터보펌프 · 연료 분사기', sp(130, 1.5), 3, P => { const X = x => x + x0; lathe(P.g('gun'), V(X(552), y, z), V(1, 0, 0), [[0, r * .3], [4, r * .5], [12, r * .5], [15, r * .35], [26, r * .35]], 18); for (const t of [.6, 2.2, 3.9, 5.5]) { const c = V(X(560), y + Math.sin(t) * r * .62, z + Math.cos(t) * r * .62); lathe(P.g('steel'), c.clone().add(V(-6, 0, 0)), V(1, 0, 0), [[0, r * .14], [2, r * .2], [10, r * .2], [12, r * .12]], 12); cyl(P.g('copper'), c, V(X(582), y + Math.sin(t) * r * .4, z + Math.cos(t) * r * .4), 1, 1, 8); } box(P.g('cyan'), X(566), y + r * .52, z, 8, .8, 1.4); }, '추진제를 밀어 넣는 4연 터보펌프');
  });
  part('enBulk', 'engine', '함미 격벽', [150, 0, 0], 2, P => { const g = P.g('deep'); slabX(g, [[0, 47], [30, 46], [66, 34], [84, 22], [82, -8], [60, -22], [28, -36], [0, -38], [-28, -36], [-60, -22], [-82, -8], [-84, 22], [-66, 34], [-30, 46]], 556, 564, 1); reseed(41); for (let i = 0; i < 46; i++) { const z = (rnd() - .5) * 140, y = 6 + (rnd() - .5) * 50 * (1 - Math.abs(z) / 110); box(P.g('dark'), 567, y, z, 6 + rnd() * 6, 3 + rnd() * 6, 4 + rnd() * 9, .6); } });
  part('enCowl', 'engine', '함미 장갑 카울', [170, 0, 130], 1, P => { const g = P.g('white'), R = (x, k) => [V(x, 34 * k, 62 * k), V(x, 28 * k, 80 * k), V(x, 14 * k, 92 * k), V(x, -4 * k, 90 * k), V(x, -18 * k, 74 * k), V(x, -14 * k, 68 * k), V(x, -2 * k, 80 * k), V(x, 12 * k, 82 * k), V(x, 22 * k, 73 * k), V(x, 27 * k, 60 * k)]; loft(g, [R(552, 1.02), R(600, 1), R(622, .93)]); beam(P.g('orange'), V(604, 24, 77), V(604, 9, 87.5), 4, 12, V(1, 0, 0)); }, { mirror: true, desc: '엔진 클러스터를 감싸는 측면 장갑' });
  part('enKeel', 'engine', '하부 엔진 카울', [150, -110, 0], 1, P => { const R = (x, k) => [V(x, -20, -30 * k), V(x, -34 * k, -24 * k), V(x, -41 * k, -10 * k), V(x, -41 * k, 10 * k), V(x, -34 * k, 24 * k), V(x, -20, 30 * k), V(x, -30 * k, 20 * k), V(x, -36 * k, 8 * k), V(x, -36 * k, -8 * k), V(x, -30 * k, -20 * k)]; loft(P.g('white'), [R(566, 1.06), R(612, 1.04), R(630, .97)]); }, { label: false });

  interior(part, { W, C, E, K, CH, top, bot });
    // assembled ship: outer parts merged by material, so the closed hull draws in a dozen calls
  const whole = new THREE.Group(), by = {};
  for (const p of parts) { if (p.tucked) continue; for (const m of p.g.children) if (!m.isInstancedMesh) { const k = m.material.uuid; (by[k] ||= { m: m.material, L: [] }).L.push(m.geometry); } }
  for (const k in by) { const { m, L } = by[k], n = L.reduce((s, g) => s + g.attributes.position.count, 0), G = new THREE.BufferGeometry(); for (const [a, w] of [['position', 3], ['normal', 3], ['uv', 2]]) { const A = new Float32Array(n * w); let o = 0; for (const g of L) { A.set(g.attributes[a].array, o); o += g.attributes[a].array.length; } G.setAttribute(a, new THREE.BufferAttribute(A, w)); } const q = new THREE.Mesh(G, m); q.castShadow = q.receiveShadow = !m.isMeshBasicMaterial; whole.add(q); }
  return { root, parts, whole };
}
