// The live ship behind the whole page: scroll-driven camera, teardown section, free viewer and interior tour.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createStage } from './stage.js';
import { GROUPS } from './ship.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, small = innerWidth < 821 || matchMedia('(pointer:coarse)').matches;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, D = Math.PI / 180;
const load = $('#load');

async function main() {
  const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: small, powerPreference: 'high-performance' });
  const st = await createStage(renderer, { shadow: small ? 1024 : 2048, progress: p => load.style.setProperty('--w', p * 80 + '%') });
  const { scene, S, parts } = st, camera = new THREE.PerspectiveCamera(30, 1, 8, 30000);
  let W, H, dpr = Math.min(devicePixelRatio, small ? 1.5 : 2), bloomOn = !small;
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(8, 8, { samples: 4, type: THREE.HalfFloatType })); composer.addPass(new RenderPass(scene, camera)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(8, 8), .38, .5, 1.02)); composer.addPass(new OutputPass());
  function size() { W = innerWidth; H = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); composer.setPixelRatio(dpr); composer.setSize(W, H); camera.aspect = W / H; }

  // ---- camera poses: az/el in degrees around t, d fits a 1.75:1 screen, sx/sy slide the ship across the screen ----
  const HERO = { az: 1.9654 / D, el: .1152 / D, d: 1722.5, t: [-98, -1.4, 0], roll: -.085, fov: 25.54, sx: 0, sy: 0 }; // fitted to the hero illustration
  const pose = (az, el, d, o = {}) => ({ az, el, d, t: [0, 12, 0], roll: 0, fov: 30, sx: 0, sy: 0, ...o });
  const VIEWS = { hero: pose(128, 13, 2050), side: pose(90, 3, 2050), front: pose(176, 7, 1500, { t: [-200, 20, 0] }), rear: pose(6, 7, 1500, { t: [300, 20, 0] }), top: pose(90, 86, 2150), bottom: pose(90, -80, 2150) };
  const POSES = { hero: HERO, overview: pose(142, 17, small ? 2700 : 2500, { sx: small ? 0 : -.2, sy: small ? .24 : 0, roll: -.04 }), specsec: pose(58, 12, 2300), blueprint: pose(90, 78, 2600), zones: pose(38, 16, 2100), details: pose(205, 9, 1500, { t: [-150, 20, 0] }), scale: pose(270, 4, 2700), sheet: pose(150, -10, 2300), foot: pose(12, 9, 2600) };
  const cur = { ...HERO, t: [...HERO.t] }, goal = { ...HERO, t: [...HERO.t] }, user = { ...VIEWS.hero, t: [0, 12, 0] }, look = { az: 0, el: 0, k: 1 };
  const setUser = p => { Object.assign(user, { roll: 0, fov: 30, sy: 0 }, p, { t: [...p.t], sx: p.sx || (small ? 0 : .06) }); while (user.az - cur.az > 180) user.az -= 360; while (user.az - cur.az < -180) user.az += 360; };

  // ---- viewer state ----
  const V = { e: 0, mode: 'solid', cut: 0, only: null, spin: !reduce, labels: false, space: true, engine: true, sel: null };
  const T = { i: 0 };
  let sect = 'hero', shown = '', step = 16; if (small) $$('.live .hint').forEach(h => h.textContent = '한 번 탭하면 3D 조작이 켜집니다');
  const byBase = b => parts.filter(p => p.base === b), centre = L => { const b = new THREE.Box3(), q = new THREE.Vector3(); for (const p of L) { b.expandByPoint(q.copy(p.bb.min).add(p.g.position)); b.expandByPoint(q.copy(p.bb.max).add(p.g.position)); } return b; };
  const frame = (L, az, el) => { const b = centre(L), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()); return pose(az ?? user.az, el ?? clamp(user.el, 8, 35), clamp(Math.max(s.x, s.y * 1.6, s.z) * 1.9 + 40, 60, 3400), { t: c.toArray() }); };

  // ---- interior tour ----
  const seg = [2, 3, 4, 5, 6].map(i => 'rSeg' + i);
  const STOPS = [
    ['함교 지휘소', '홀로그램 전술 테이블을 중심으로 조함·통신·화력 통제석이 놓이고, 뒤쪽 단상에 함장석이 있습니다.', ['3열 조함 콘솔', '좌우 상황판 10면', '전술 테이블'], ['cic'], pose(150, 24, 165, { t: [48, 84, 0] })],
    ['승조원 선실', '거주 갑판 세 층에 같은 규격의 선실이 줄지어 있습니다. 방마다 2층 침대와 책상, 사물함, 단말기가 있습니다.', ['중앙 복도와 승강기 2기', '2인실 기준'], ['deck1'], pose(118, 38, 74, { t: [-150, -28, 26] })],
    ['대식당', '거주 구역 한가운데 층입니다. 교대 시간마다 가장 붐비는 곳이고 함미 쪽에 조리실이 붙어 있습니다.', ['좌우 배식 라인', '조리대 10열'], ['deck3'], pose(132, 30, 190, { t: [-120, -12, 6] })],
    ['의무 구역', '병상과 재생 캡슐을 갖춘 함내 병원입니다. 격납고와 승강기로 바로 이어집니다.', ['병상', '재생 캡슐 8기'], ['deck5'], pose(62, 30, 150, { t: [-62, 6, 8] })],
    ['수경 재배 정원', '산소를 만들고 신선 식품을 보태는 재배층입니다. 장기 항해 중 승조원의 휴식 공간이기도 합니다.', ['생장등 재배대', '산책로'], ['deck6'], pose(140, 26, 170, { t: [-150, 14, 10] })],
    ['주포 탄약고', '포탑 바로 아래 네 층에 포탄 랙이 있고, 가운데 양탄 샤프트가 포신까지 곧장 올립니다.', ['포탄 랙 4층', '장갑 양탄 샤프트'], ['mag', 'tD1R', 'tD1L', 'tD1H', 'tD1G'], pose(128, 16, 230, { t: [-286, 20, 0] })],
    ['핵융합 반응로', '팔각 격납 링 안에 플라즈마를 가둡니다. 차폐 블록 세 개를 걷어 안쪽 코어가 보이게 했습니다.', ['차폐 세그먼트 8개', '1차 냉각 배관', '이중화 계통'], ['rCore', 'rVessel', 'rCool', ...seg], pose(52, 24, 235, { t: [52, 0, 0] })],
    ['복부 격납고', '선체 아래쪽 좌우 두 구획입니다. 함재기는 정비 크레인 아래 주기하다 바닥 해치로 출격합니다.', ['함재기 96–120기', '승강기와 천장 크레인', '관제실'], ['hBay', 'hCraft', 'hLift', 'hCenter'], pose(112, 17, 250, { t: [216, -34, 34] })],
    ['기관실', '반응로 열이 터빈 발전기 4기를 돌리고, 남은 열은 열교환기와 냉각 탱크가 받습니다.', ['터빈 발전기 4기', '축전 뱅크', '기관 통제실'], ['turb', 'pool', 'eCtrl', 'cap', 'ePipes'], pose(128, 24, 330, { t: [395, 0, 14] })],
    ['도약 구동 코일', '워프 게이트를 여는 장치입니다. 다섯 겹 코일이 순서대로 켜지며 선체 앞 공간을 접습니다.', ['구리 도약 코일 5겹', '고속 방전 축전기 연결'], ['warpd', 'cap'], pose(56, 16, 190, { t: [505, 0, 0] })],
    ['주 엔진', '엔진 하나가 노즐, 플라즈마 링, 연소실, 터보펌프로 이루어집니다. 여섯 기가 벌집 모양으로 묶입니다.', ['주 엔진 6기', '4연 터보펌프', '구리 자기 코일'], [0, 1, 2, 3].flatMap(i => ['G', 'C', 'P'].map(k => 'en' + i + k)).concat('en1N', 'en3N'), pose(48, 18, 300, { t: [610, 4, 0] })],
    ['선수 센서 어레이', '뾰족한 함수 안쪽을 가득 채운 위상 배열 안테나입니다. 뒤에는 전방 방어막 투사 코일이 있습니다.', ['4단 위상 배열', '방어막 투사기'], ['sensor', 'shield'], pose(150, 16, 250, { t: [-560, 0, 0] })]];
  $('#tour .stops').innerHTML = STOPS.map((s, i) => `<button data-i="${i}" aria-pressed="${!i}">${s[0]}</button>`).join('');
  const goStop = i => { T.i = (i + STOPS.length) % STOPS.length; const s = STOPS[T.i]; $('#tour .card').innerHTML = `<h3>${s[0]}</h3><p>${s[1]}</p><ul>${s[2].map(x => `<li>${x}</li>`).join('')}</ul>`; $$('#tour .stops button').forEach((b, k) => { b.setAttribute('aria-pressed', k === T.i); if (k === T.i) { const r = b.parentNode; r.scrollTo({ left: b.offsetLeft - r.clientWidth / 2 + b.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' }); } }); T.pose = { ...s[4], sx: small ? 0 : -.14, sy: small ? .12 : 0 }; T.spin = 0; shown = ''; if (sect === 'tour') setUser(T.pose); };
  $('#tour .stops').onclick = e => { const b = e.target.closest('button'); if (b) goStop(+b.dataset.i); };

  // ---- which section drives the canvas ----
  const secs = $$('main>section'), foot = $('footer'), anat = $('#anatomy'), caps = $$('#anatomy .cap4'), meter = $$('#anatomy .meter span'), stage = $('#stage'), tour = $('#tour');
  function track() {
    const mid = H / 2; let id = 'foot'; for (const s of secs) { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) { id = s.id; break; } }
    if (id === 'foot' && foot.getBoundingClientRect().top > mid) id = secs[0].id;
    if (id !== sect) { const was = sect; sect = id; if (was === 'stage') V.pose = { ...user, t: [...user.t] }; if (id === 'stage') setUser(V.pose || VIEWS.hero); if (id === 'tour') setUser(T.pose); arm(null); }
    if (sect === 'anatomy') { const r = anat.getBoundingClientRect(), p = clamp(-r.top / (r.height - H), 0, 1); T.p = p; const k = p < .08 ? 0 : Math.min(4, 1 + Math.floor((p - .08) / .21)); caps.forEach((c, i) => c.classList.toggle('on', i === k)); meter.forEach((c, i) => c.classList.toggle('on', i < k)); }
  }
  // Applies the wanted model state only when it changes: S -> visibility, explode offsets, materials.
  function state() {
    let w; if (sect === 'anatomy') w = { e: clamp((T.p - .06) / .84, 0, 1), mode: 'solid', cut: 0, only: null, engine: T.p < .5, key: '' };
    else if (sect === 'stage') w = { e: V.e, mode: V.mode, cut: V.cut, only: V.only, engine: V.engine, key: V.key || '' };
    else if (sect === 'tour') { const L = new Set(STOPS[T.i][3]); w = { e: 0, mode: 'solid', cut: 0, only: p => L.has(p.base), engine: false, key: 't' + T.i }; }
    else w = { e: 0, mode: 'solid', cut: 0, only: null, engine: true, key: '' };
    S.e += (w.e - S.e) * (reduce ? 1 : 1 - Math.exp(-step / 120)); if (Math.abs(S.e - w.e) < .0008) S.e = w.e;
    const k = [S.e.toFixed(4), w.mode, w.cut, w.key, w.engine].join(); if (k === shown) return; shown = k; Object.assign(S, { mode: w.mode, cut: w.cut, only: w.only, engine: w.engine }); st.apply();
  }
  function wantPose() {
    if (sect === 'stage' || sect === 'tour') return user;
    if (sect === 'anatomy') { const p = T.p || 0; return pose(140 - p * 105, 14 + Math.sin(p * 3.1) * 12, 2250 + sm(0, .9, p) * 800, { t: [30 * p, 12 + 45 * p, 0], sx: small ? 0 : -.08, sy: small ? .1 : 0 }); }
    if (sect === 'hero') { const h = clamp(scrollY / Math.max(1, secs[0].offsetHeight), 0, 1); return h < .12 ? HERO : POSES.overview; }
    return POSES[sect] || POSES.foot;
  }

  // ---- render loop with adaptive resolution ----
  let last = performance.now(), slow = 0, n = 0, odd = 0; const v3 = new THREE.Vector3();
  function tick(now) {
    requestAnimationFrame(tick); const dt = Math.min(now - last, 100); last = now; step = dt;
    if (document.hidden || document.body.classList.contains('intro')) return;
    track(); state(); const P = window.pointer || { x: W / 2, y: H / 2 }, live = sect === 'stage' || sect === 'tour';
    if (P.dx || P.dy) { look.az += (P.dx || 0) * .16; look.el += (P.dy || 0) * .1; P.dx = P.dy = 0; } // dragging empty page space turns the ship
    if (!P.drag) { look.az *= Math.exp(-dt / 2600); look.el *= Math.exp(-dt / 1600); }
    if (sect === 'stage' && V.spin && !drag && !V.sel) user.az += dt * .0028; if (sect === 'tour' && !drag && !reduce) { T.spin += dt * .00035; user.az += Math.sin(T.spin) * dt * .0016; }
    const w = wantPose(), k = reduce ? 1 : 1 - Math.exp(-dt / (drag ? 70 : 260)), fit = clamp(1.7 / (W / H), 1, live && sect === 'tour' ? 2.1 : 2.9);
    Object.assign(goal, w); let da = w.az - cur.az; if (!live) da = ((da + 540) % 360 + 360) % 360 - 180; cur.az += da * k; for (const q of ['el', 'roll', 'fov', 'sx', 'sy']) cur[q] += (w[q] - cur[q]) * k; cur.d += (w.d * fit - cur.d) * k; for (let i = 0; i < 3; i++) cur.t[i] += (w.t[i] - cur.t[i]) * k;
    const par = live || reduce ? 0 : 1, az = (cur.az + (live ? 0 : look.az) + (P.sx / W - .5) * -7 * par) * D, el = clamp(cur.el + (live ? 0 : look.el) + (P.sy / H - .5) * 4 * par, -88, 88) * D;
    camera.fov = cur.fov; camera.position.set(Math.cos(el) * Math.cos(az) * cur.d + cur.t[0], Math.sin(el) * cur.d + cur.t[1], Math.cos(el) * Math.sin(az) * cur.d + cur.t[2]); camera.up.set(0, 1, 0); camera.lookAt(...cur.t); if (cur.roll) camera.rotateZ(cur.roll);
    camera.near = clamp(cur.d * .02, 1, 20); camera.setViewOffset(W, H, cur.sx * W, cur.sy * H, W, H); camera.updateProjectionMatrix();
    st.space.visible = sect !== 'stage' || V.space; st.space.position.copy(camera.position).multiplyScalar(.85); st.plumeMat.uniforms.t.value = now / 1000;
    const calm = !(live || sect === 'anatomy' || sect === 'overview' || sect === 'hero'); if (calm && (odd ^= 1)) return; // content sections cover most of the canvas: half rate is enough
    bloomOn ? composer.render() : renderer.render(scene, camera); labels();
    if (++n > 30 && !calm) { slow = slow * .92 + dt * .08; if (n % 45 === 0 && slow > 30) { if (dpr > .8) dpr = Math.max(.75, dpr * .8); else bloomOn = false; size(); slow = 20; } } // shortcut: steps quality down only, reload to go back up
  }

  // ---- labels ----
  const box = $('#labels'), LB = parts.filter(p => p.label && p.label !== false && !p.id.endsWith('-s')).map(p => { const el = document.createElement('div'); el.className = 'lb'; el.innerHTML = '<span></span>'; el.firstChild.textContent = p.name.replace(/ \(.+?\)$/, ''); box.append(el); return { p, el }; });
  function labels() { const on = sect === 'stage' && V.labels; box.classList.toggle('on', on); if (!on) return; const used = []; for (const { p, el } of LB) { v3.copy(p.c).add(p.g.position); if (S.e < .02) v3.y += 0; v3.project(camera); const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H, hw = el.w || (el.w = el.firstChild.offsetWidth / 2 + 6); const ok = p.on && v3.z < 1 && x > hw && x < W - hw - (small ? 0 : 280) && y > 90 && y < H - 100 && !used.some(q => Math.abs(q[0] - x) < q[2] + hw && Math.abs(q[1] - y) < 28); el.style.visibility = ok ? '' : 'hidden'; if (ok) { used.push([x, y, hw]); el.style.transform = `translate(${x}px,${y}px)`; } } }

  // ---- pointer input on the two live sections ----
  let drag = null, armed = null; const pts = new Map(), ray = new THREE.Raycaster();
  function arm(el) { armed = el; stage.classList.toggle('armed', el === stage); tour.classList.toggle('armed', el === tour); }
  for (const sec of [stage, tour]) {
    const pad = sec.querySelector('.pad');
    pad.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); if (e.pointerType === 'mouse' || armed === sec) { try { pad.setPointerCapture(e.pointerId); } catch { } } drag = { x: e.clientX, y: e.clientY, m: 0, pan: e.button === 2 || e.shiftKey, touch: e.pointerType !== 'mouse', gap: 0 }; });
    pad.addEventListener('pointermove', e => { if (!drag || !pts.has(e.pointerId)) return; const old = pts.get(e.pointerId), dx = e.clientX - old[0], dy = e.clientY - old[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); drag.m += Math.abs(dx) + Math.abs(dy);
      if (pts.size === 2 && armed === sec) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (drag.gap) zoom(drag.gap / g); drag.gap = g; return; }
      if (drag.pan) { const k = cur.d * Math.tan(cur.fov * D / 2) * 2 / H, a = user.az * D; user.t[0] -= -Math.sin(a) * -dx * -k; user.t[2] -= Math.cos(a) * -dx * -k; user.t[1] += dy * k; } else { user.az += dx * .28; if (!drag.touch || armed === sec) user.el = clamp(user.el + dy * .22, -88, 88); } });
    const up = e => { const tap = drag && drag.m < 6 && pts.size === 1; pts.delete(e.pointerId); if (!pts.size) { if (tap && e.type === 'pointerup') { if (armed !== sec) arm(sec); if (sec === stage) pick(e); } drag = null; } }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up); pad.addEventListener('contextmenu', e => e.preventDefault());
    pad.addEventListener('wheel', e => { if (armed !== sec) return; e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0011)); }, { passive: false });
    pad.addEventListener('keydown', e => { const m = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key]; if (m) { user.az += m[0]; user.el = clamp(user.el + m[1], -88, 88); e.preventDefault(); } if (e.key === '+' || e.key === '=') zoom(.88); if (e.key === '-') zoom(1.14); });
    sec.querySelector('.free').onclick = () => arm(null);
  }
  document.addEventListener('pointerdown', e => { if (armed && !armed.contains(e.target)) arm(null); });
  const zoom = k => { user.d = clamp(user.d * k, 25, 5200); };
  function pick(e) { ray.setFromCamera(new THREE.Vector2(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2), camera); st.root.updateMatrixWorld(true); let hit = null; const pl = V.cut > 0 ? lerp(232, -2, V.cut) : 1e9; for (const p of parts) { if (p.on === false || (p.tucked && S.e < .02 && !V.only && V.mode === 'solid' && !V.cut) || (V.mode !== 'solid' && p.ghost && !V.only)) continue; const h = ray.intersectObjects(p.g.children.filter(m => m.isMesh), false).find(q => q.point.z < pl); if (h && (!hit || h.distance < hit[0])) hit = [h.distance, p]; } if (hit) choose([hit[1]], hit[1].name, hit[1].desc, GROUPS[hit[1].grp], 'p:' + hit[1].id); }

  // ---- viewer controls ----
  const info = $('#info'), press = (b, on) => b.setAttribute('aria-pressed', !!on);
  function choose(L, name, desc, tag, key) { const set = new Set(L); V.only = p => set.has(p); V.key = key; V.sel = L; info.classList.add('on'); info.children[0].textContent = name; info.children[1].textContent = tag || ''; info.children[2].textContent = desc || ''; stage.classList.remove('open'); press($('#panelb'), false); state(); setUser(frame(L)); }
  const clear = () => { V.only = V.sel = null; V.key = ''; info.classList.remove('on'); setUser(pose(user.az, clamp(user.el, 5, 40), 2050 + V.e * 1300)); };
  $('#all').onclick = clear;
  const G = {}; for (const p of parts) ((G[p.grp] ||= new Map()).get(p.base) || G[p.grp].set(p.base, []).get(p.base)).push(p);
  const clean = p => p.name.replace(/ \((좌현|우현)\)$/, ''), GD = { armor: '패널 라인을 따라 나눈 장갑판', truss: '측면과 하부의 개방형 골조', bridge: '여섯 층으로 나뉘는 지휘 구조물', weapons: '주포탑, 탄약고, 요격포, 수직 발사관', fins: '상·하부 4매의 가동식 제어면', body: '다섯 구획의 상·하부 선체', frame: '선체를 버티는 늑골과 종통재', engine: '육각 배열 주 엔진 6기', reactor: '플라즈마 코어와 차폐 블록 8개', power: '터빈, 열교환기, 축전기, 도약 코일', hangar: '좌우 격납 구획과 함재기', hab: '선실·식당·의무실·정원이 있는 9개 층', systems: '센서, 연료, 생명 유지, 동력 간선' };
  const tree = $('#tree'); tree.innerHTML = Object.keys(GROUPS).map(g => `<details data-g="${g}"><summary><span>${GROUPS[g]} <small>${[...G[g].values()].flat().length}</small></span><button data-g="${g}" aria-label="${GROUPS[g]}만 보기">보기</button></summary><ul></ul></details>`).join('');
  tree.addEventListener('toggle', e => { const d = e.target, ul = d.querySelector('ul'); if (d.open && !ul.children.length) for (const [b, L] of G[d.dataset.g]) { const li = document.createElement('li'), bt = document.createElement('button'); bt.textContent = clean(L[0]); bt.dataset.b = b; li.append(bt); ul.append(li); } }, true);
  tree.onclick = e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); if (b.dataset.b) { const L = byBase(b.dataset.b); choose(L, clean(L[0]), L[0].desc || GD[L[0].grp], GROUPS[L[0].grp], 'b:' + b.dataset.b); } else { const g = b.dataset.g; choose([...G[g].values()].flat(), GROUPS[g], GD[g], '파츠 ' + [...G[g].values()].flat().length + '개', 'g:' + g); } };
  const NAME = ['조립', '1 장갑', '2 무장 · 함교', '3 선체', '4 내부 기관'];
  $('#exp').oninput = e => { const was = V.e; V.e = e.target.value / 100; $('#expv').textContent = NAME[V.e ? Math.min(4, Math.floor(V.e * 4 - .001) + 1) : 0]; if (!V.sel) user.d *= (2050 + V.e * 1300) / (2050 + was * 1300); };
  $('#cutr').oninput = e => { V.cut = e.target.value / 100; $('#cutv').textContent = V.cut ? e.target.value + '%' : '끔'; };
  $$('.seg button').forEach(b => b.onclick = () => { V.mode = b.dataset.m; $$('.seg button').forEach(q => press(q, q === b)); });
  $$('[data-v]').forEach(b => b.onclick = () => { if (V.sel) clear(); setUser({ ...VIEWS[b.dataset.v], d: VIEWS[b.dataset.v].d * (1 + V.e * .6) }); V.spin = false; press($('#spin'), false); });
  const tog = (id, k) => { $('#' + id).onclick = e => { V[k] = !V[k]; press(e.currentTarget, V[k]); }; }; tog('spin', 'spin'); tog('lab', 'labels'); tog('space', 'space'); tog('engine', 'engine');
  $('#clean').onclick = e => { const on = stage.classList.toggle('clean'); press(e.currentTarget, on); e.currentTarget.textContent = on ? 'UI 보이기' : 'UI 숨기기'; };
  $('#panelb').onclick = e => press(e.currentTarget, stage.classList.toggle('open'));
  const reset = () => { V.e = V.cut = 0; V.mode = 'solid'; $('#exp').value = $('#cutr').value = 0; $('#expv').textContent = '조립'; $('#cutv').textContent = '끔'; $$('.seg button').forEach(q => press(q, q.dataset.m === 'solid')); };
  window.viewer = { select(q, title) { reset(); const L = parts.filter(p => q.split(',').some(k => k.startsWith('g:') ? p.grp === k.slice(2) : k.startsWith('side:') ? p.id.endsWith('-' + k.slice(5)) && /^(tS|tV|ciws|vls)/.test(p.base) : p.base === k)); S.e = 0; user.az = { 'g:engine': 40, 'side:s': 230, 'side:p': 130, 'sensor,shield': 150 }[q] ?? 128; choose(L, title || GROUPS[L[0].grp], GD[q.startsWith('g:') ? q.slice(2).split(',')[0] : ''] || L[0].desc, '파츠 ' + L.length + '개', q); V.pose = { ...user, t: [...user.t] }; }, V, S, T, goStop, st, info: () => renderer.info.render, setUser, VIEWS, view: () => user };
  $('#ship-n') && ($('#ship-n').textContent = parts.length);

  let dirtyResize; addEventListener('resize', () => { clearTimeout(dirtyResize); dirtyResize = setTimeout(size, 80); }); size(); goStop(0); setUser(VIEWS.hero);
  composer.render(); // compile shaders now, not at the video-to-live handover
  load.style.setProperty('--w', '100%'); setTimeout(() => load.classList.add('off'), 500); requestAnimationFrame(tick); window.viewerReady = true;
}
main().catch(e => { console.error(e); load.classList.add('off'); const m = document.createElement('p'); m.style.cssText = 'position:absolute;inset:40% 10% auto;text-align:center;color:#dce9f5'; m.textContent = '이 브라우저에서 3D 화면을 켜지 못했습니다. 다른 섹션의 도면과 이미지는 그대로 볼 수 있습니다.'; $('#stage').append(m); });
