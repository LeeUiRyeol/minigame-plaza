/* =========================================================
   농장 화면 — 지도, 움직임, 일하는 연출, 메뉴
   ========================================================= */
const GW = 28, GH = 36;
const PXY = [[10, 22], [10, 8], [1, 15], [19, 15], [1, 22], [19, 22], [1, 8], [19, 8]];   // 밭마다 울타리 왼쪽 위 칸. 가운데(10,15)는 집
const BLD = { shop: [2, 1, 6, 4], diner: [11, 1, 6, 4], garage: [20, 1, 6, 4], house: [11, 15, 6, 4], coop: [10, 29, 8, 3] };
const TREES = [[0, 3], [27, 3], [0, 8], [27, 9], [0, 13], [27, 14], [0, 18], [27, 19], [0, 23], [27, 24], [0, 28], [27, 29], [0, 33], [27, 33], [9, 2], [18, 2], [2, 35], [5, 35], [8, 35], [12, 35], [15, 35], [19, 35], [22, 35], [25, 35], [20, 31], [24, 30], [23, 33]];
const POND = [2, 30, 6, 4], LAMPS = [[9, 6], [18, 6], [10, 19], [17, 19], [9, 14], [18, 14], [9, 28], [18, 28]];
const doorOf = id => { const [x, y, w, h] = BLD[id]; return { x: x + w / 2, y: y + h + 0.45 }; };
const tileXY = i => { const p = PXY[plotOf(i)], k = i % PN; return [p[0] + 1 + k % PW, p[1] + 1 + ((k / PW) | 0)]; };
const plotAt = (x, y) => PXY.findIndex(p => x >= p[0] && x < p[0] + PW + 2 && y >= p[1] && y < p[1] + PH + 2);
const tileOn = (x, y) => { const p = plotAt(x, y); if (p < 0) return -1; const a = Math.floor(x) - PXY[p][0] - 1, b = Math.floor(y) - PXY[p][1] - 1; return a < 0 || b < 0 || a >= PW || b >= PH ? -1 : p * PN + b * PW + a; };
const leftOf = (a, b) => a.x - a.y < b.x - b.y;                                             // 화면에서 왼쪽인가
const faceTo = (dx, dy) => { const sx = isoX(dx, dy), sy = isoY(dx, dy); return Math.abs(sx) > Math.abs(sy) * 0.7 ? (sx > 0 ? 3 : 2) : sy > 0 ? 0 : 1; };
const gate = (a, b) => ((b === 0 || b === PH + 1) && (a === 3 || a === 4)) || ((a === 0 || a === PW + 1) && (b === 2 || b === 3));

let farm = null, V = null, cam = { x: 0, y: 0, z: 1 }, vw = 0, vh = 0, dpr = 1, tNow = 0;
const cv = $('#cv'), cx = cv.getContext('2d');
const me = { pid: store.get('mf.pid', '') || uid(), sid: uid(), name: '', color: COLORS[0], x: 14, y: 20.6, d: 0, mv: false, path: [], job: null, work: null, fx: {} };
if (TEST && QS.get('pid')) me.pid = QS.get('pid'); else store.set('mf.pid', me.pid);
const ui = { seed: 'radish', fert: '', chain: true, sel: -1, zoom: cl(+store.get('mf.zoom', 1) || 1, 0.45, 2.2), panel: null, arg: null, tab: 'sell', asleep: false };
const bubbles = new Map(), keys = new Set();
let parts = [], blocked = null, blockedKey = '', ground = null;
const myP = () => (V && V.pl[me.pid]) || { bag: {}, bf: 0, sl: 0 };
const isRide = () => !!V && riding(V, me.pid);
const nameOf = pid => pid === me.pid ? me.name : (V && V.pl[pid] && V.pl[pid].name) || t('guest');

/* ---------- 길 찾기 ---------- */
function grid() {
  const key = V ? V.plots.join('') : ''; if (blocked && key === blockedKey) return blocked; blockedKey = key; const b = blocked = new Uint8Array(GW * GH), set = (x, y) => { if (x >= 0 && y >= 0 && x < GW && y < GH) b[y * GW + x] = 1; };
  for (const id in BLD) { const [x, y, w, h] = BLD[id]; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) set(x + i, y + j); }
  for (const [x, y] of TREES) set(x, y); for (let i = 0; i < POND[2]; i++) for (let j = 0; j < POND[3]; j++) set(POND[0] + i, POND[1] + j);
  PXY.forEach((p, n) => { if (V && V.plots[n]) for (let a = 0; a < PW + 2; a++) for (let c = 0; c < PH + 2; c++) if ((a === 0 || c === 0 || a === PW + 1 || c === PH + 1) && !gate(a, c)) set(p[0] + a, p[1] + c); });
  return b;
}
const freeAt = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH && !grid()[(y | 0) * GW + (x | 0)];
function route(tx, ty) {                              // 8방향 최단 경로. 막힌 곳을 누르면 가장 가까운 곳까지
  const b = grid(), sx = cl(me.x | 0, 0, GW - 1), sy = cl(me.y | 0, 0, GH - 1), D = new Float32Array(GW * GH).fill(1e9), from = new Int32Array(GW * GH).fill(-1), q = [[0, sy * GW + sx]]; D[sy * GW + sx] = 0;
  while (q.length) { let m = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[m][0]) m = i; const [d, n] = q[m]; q[m] = q[q.length - 1]; q.pop(); if (d > D[n]) continue; const x = n % GW, y = (n / GW) | 0;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH || b[ny * GW + nx]) continue; if (dx && dy && (b[y * GW + nx] || b[ny * GW + x])) continue; const c = d + (dx && dy ? 1.414 : 1), k = ny * GW + nx; if (c < D[k] - 1e-4) { D[k] = c; from[k] = n; q.push([c, k]); } } }
  let gx = cl(tx | 0, 0, GW - 1), gy = cl(ty | 0, 0, GH - 1), g = gy * GW + gx, exact = D[g] < 1e9;
  if (!exact) { let best = 1e9; for (let i = 0; i < D.length; i++) if (D[i] < 1e9) { const h = Math.hypot(i % GW + 0.5 - tx, ((i / GW) | 0) + 0.5 - ty) + D[i] * 0.001; if (h < best) { best = h; g = i; } } }
  const out = []; for (let n = g; n !== -1 && n !== sy * GW + sx; n = from[n]) out.unshift([n % GW + 0.5, ((n / GW) | 0) + 0.6]);
  if (exact) { if (out.length) out.pop(); out.push([tx, ty]); } return out;
}

/* ---------- 일하기 ---------- */
let toastT = 0;
function toast(s) { const e = $('#toast'); e.textContent = s; e.hidden = false; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 2600); }
function fail(code) { SFX.no(); toast(t('e_' + code)); }
function stopJob() { me.job = null; me.work = null; me.path = []; }
const taken = i => { if (farm) for (const p of farm.peers.values()) if (p.work && p.work.i === i && ['till', 'sow', 'water', 'harvest', 'fert'].includes(p.work.a)) return true; return false; };
function actFor(i) {                                  // 칸 상태를 보고 할 일을 정해요
  const tl = tileAt(V, i, farm.now()); if (ui.fert) return 'fert'; for (const a of ['till', 'sow', 'harvest', 'water']) if (canDo[a](tl)) return a; return '';
}
const actMsg = (a, i) => a === 'fert' ? { a, i, k: ui.fert } : a === 'sow' || (a === 'till' && isRide()) ? { a, i, c: ui.seed } : { a, i };
const test = a => applyAct(clone(V), a, me.pid, farm.now());
function tapTile(i) {
  ui.sel = i; if (myP().sl) return; const a = actFor(i);
  if (!a) return;
  if (isRide() && a !== 'till' && a !== 'harvest') return fail('rideOnly');
  if (taken(i)) { toast(t('busyTile')); return; }
  const r = test(actMsg(a, i)); if (r.err) { if (r.err === 'noSeed') openPanel('seeds'); return fail(r.err); }
  begin(a, i); SFX.click();
}
function begin(a, i) {
  const [x, y] = tileXY(i), j = me.job = { a, i, ride: isRide() }; me.work = null;
  if (j.ride) { const top = PXY[plotOf(i)][1] + 1; j.down = Math.abs(me.y - top) <= Math.abs(me.y - top - PH); j.y0 = j.down ? top + 0.3 : top + PH - 0.05; j.y1 = j.down ? top + PH - 0.05 : top + 0.3; me.path = route(x + 0.5, j.y0); }
  else { j.left = leftOf(me, { x, y }); me.path = route(x + 0.5, y + 0.5); const end = j.left ? [x + 0.26, y + 0.94] : [x + 0.94, y + 0.26]; me.path[me.path.length - 1] = end; }
}
function startWork(a, dur, i, k) { me.work = { id: uid(), a, i: i == null ? 0 : i, dur, k: k || '', t0: performance.now(), rev: false }; me.fx = {}; sendPos(true); }
function finishJob() {
  const j = me.job; me.work = null; if (!j) return; const cropWas = {}; if (j.a === 'harvest') for (const i of areaOf(V, me.pid, 'harvest', j.i)) cropWas[i] = tileAt(V, i, farm.now());
  const r = farm.act(actMsg(j.a, j.i)); sendPos(true); if (r.err) { me.job = null; return fail(r.err); }
  if (j.a === 'harvest') flyFruits(me, cropWas, r.ev.got);
  const next = ui.chain ? nextTile(j.a, j.i) : -1; if (next < 0) { me.job = null; return; }
  const e = test(actMsg(j.a, next)).err; if (e) { me.job = null; return fail(e); } ui.sel = next; begin(j.a, next);
}
function nextTile(a, from) {
  const p = plotOf(from) * PN, now = farm.now(); let best = -1, bs = -1e9;
  for (let i = p; i < p + PN; i++) { let n = 0; if (a === 'fert') { if (i <= from || applyAct(clone(V), { a, i, k: ui.fert }, me.pid, now).err) continue; n = 1; } else { if (!canDo[a](tileAt(V, i, now)) && a !== 'water') continue; for (const q of areaOf(V, me.pid, a, i)) if (canDo[a](tileAt(V, q, now))) n++; } if (!n || taken(i)) continue; const [x, y] = tileXY(i), s = n * 1.2 - Math.hypot(x + 0.5 - me.x, (y + 0.7 - me.y) * 1.15); if (s > bs) { bs = s; best = i; } }
  return best;
}
function goTo(id) { stopJob(); const d = doorOf(id); me.path = route(d.x, d.y); me.job = { a: 'visit', id }; closePanel(); }

/* ---------- 움직임 ---------- */
let joy = null, pinch = null;                         // 화면을 끌면 그 자리에 조이스틱이 생겨요 (광장과 같은 방식)
const ptrs = new Map();
const rectDist = (x, y, w, h) => Math.hypot(Math.max(x - me.x, 0, me.x - x - w), Math.max(y - me.y, 0, me.y - y - h));
function nearby() {                                  // 지금 서 있는 곳에서 버튼을 누르면 할 일
  if (!V || myP().sl) return null; const v = me.vx == null ? [0, 0] : [me.vx, me.vy], x = me.x + v[0] * 0.55, y = me.y + v[1] * 0.55; let best = null, bd = 1.25;
  for (let p = 0; p < PLOTS; p++) { if (!V.plots[p] || rectDist(PXY[p][0], PXY[p][1], PW + 2, PH + 2) > 1) continue; for (let i = p * PN; i < (p + 1) * PN; i++) { const [a, b] = tileXY(i), d = Math.hypot(a + 0.5 - x, b + 0.5 - y); if (d >= bd || taken(i)) continue; const act = actFor(i); if (!act || (isRide() && act !== 'till' && act !== 'harvest')) continue; bd = d; best = { k: 'tile', i, a: act }; } }
  if (best) return best; let id = '', m = 1.15; for (const k in BLD) { const d = rectDist(...BLD[k]); if (d < m) { m = d; id = k; } } if (id) return { k: 'bld', id };
  const p = PXY.findIndex((q, n) => !V.plots[n] && rectDist(q[0], q[1], PW + 2, PH + 2) < 0.5); return p >= 0 ? { k: 'plot', p } : null;
}
function doNear() { if (me.job && me.job.a !== 'visit') { stopJob(); sendPos(true); return; } const n = nearby(); if (!n || !farm.net.alive || me.work) return; if (n.k === 'tile') tapTile(n.i); else if (n.k === 'bld') openPanel(n.id); else openPanel('plot', n.p); }
function moveMe(dt) {
  if (!V) return; const p = myP(); me.mv = false;
  if (p.sl) { if (!ui.asleep) { ui.asleep = true; stopJob(); const d = doorOf('house'); me.x = d.x; me.y = d.y; closePanel(); } me.work = me.work && me.work.a === 'sleep' ? me.work : { id: uid(), a: 'sleep', i: 0, dur: 60, k: '', t0: performance.now() }; if (fatigue(V, me.pid, farm.now()) <= 0 && farm.ready) { wake(); toast(t('t_rested')); } return; }
  if (ui.asleep) { ui.asleep = false; me.work = null; }
  let sp = (isRide() ? 5 : 4.1) * (fatigue(V, me.pid, farm.now()) > 85 ? 0.7 : 1) * (p.bf > farm.now() ? 1.2 : 1);
  let kx = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0), ky = (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0) - (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0); if (joy && joy.drag) { kx = joy.jx; ky = joy.jy; sp *= cl(Math.hypot(kx, ky), 0.35, 1); }
  if (kx || ky) { stopJob(); const [ux, uy] = unIso(kx * HW, ky * HH), n = Math.hypot(ux, uy), nx = me.x + ux / n * sp * dt, ny = me.y + uy / n * sp * dt; if (freeAt(nx, me.y)) me.x = nx; if (freeAt(me.x, ny)) me.y = ny; me.vx = ux / n; me.vy = uy / n; me.d = Math.abs(kx) > Math.abs(ky) * 0.7 ? (kx > 0 ? 3 : 2) : ky > 0 ? 0 : 1; me.mv = true; const nb = nearby(); ui.sel = nb && nb.k === 'tile' ? nb.i : tileOn(me.x + me.vx * 0.55, me.y + me.vy * 0.55); return; }
  if (me.work) {
    const w = me.work, el = (performance.now() - w.t0) / 1000, j = me.job; if (j && j.ride && w.a === j.a) { me.y = lerp(j.y0, j.y1, cl(el / w.dur, 0, 1)); me.d = j.down ? 2 : 3; me.ax = -1; }
    if (el >= w.dur) { if (w.done) { me.work = null; w.done(); sendPos(true); } else finishJob(); } return;
  }
  let left = sp * dt; while (left > 0 && me.path.length) { const [x, y] = me.path[0], dx = x - me.x, dy = y - me.y, d = Math.hypot(dx, dy); if (d > 0.02) me.d = faceTo(dx, dy); if (d <= left) { me.x = x; me.y = y; me.path.shift(); left -= d; } else { me.x += dx / d * left; me.y += dy / d * left; left = 0; } me.mv = true; }
  if (!me.path.length && me.job) {
    const j = me.job; if (j.a === 'visit') { me.job = null; me.d = 1; openPanel(j.id); return; }
    const e = test(actMsg(j.a, j.i)).err; if (e) { const n = e === 'late' && ui.chain ? nextTile(j.a, j.i) : -1; if (n >= 0) begin(j.a, n); else { me.job = null; fail(e); } return; }
    if (!j.ride) me.d = j.left ? 3 : 2; const tl = tileAt(V, j.i, farm.now()); startWork(j.a, workSec(V, me.pid, j.a, farm.now()), j.i, j.a === 'fert' ? ui.fert : j.a === 'sow' ? ui.seed : tl[T.C]);
  }
}
function wake() { farm.act({ a: 'sleep', on: false }); me.work = null; ui.asleep = false; sendPos(true); }
let posAt = 0, posSig = '';
function sendPos(force) {
  if (!farm || !farm.net.alive) return; const n = performance.now(), sig = me.x.toFixed(2) + me.y.toFixed(2) + me.d + me.mv + (me.work ? me.work.id : ''); if (!force && n - posAt < (sig !== posSig ? 220 : 2000)) return; posAt = n; posSig = sig; const w = me.work;
  farm.net.send({ t: 'pos', pid: me.pid, name: me.name, color: me.color, l: me.look, x: +me.x.toFixed(2), y: +me.y.toFixed(2), d: me.d, mv: me.mv, rd: farm.ready, si: farm.since, rev: farm.S ? farm.S.rev : 0, ts: farm.now(), w: w ? { id: w.id, a: w.a, i: w.i, dur: w.dur, k: w.k, el: +((n - w.t0) / 1000).toFixed(2) } : null });
}

/* ---------- 입자 효과 ---------- */
const add = p => { if (parts.length < 500) parts.push(Object.assign({ z: 0, vx: 0, vy: 0, vz: 0, g: 0, age: 0, life: 0.6, s: 3, c: '#fff', k: 'dot' }, p)); };
const R = (a, b) => a + Math.random() * (b - a);
function flyFruits(f, tiles, got) { const cp = cartPos(f); let n = 0; for (const i in tiles) { const [x, y] = tileXY(+i), k = tiles[i][T.C]; if (!k) continue; for (let q = 0; q < Math.min(4, CROPS[k].n); q++) add({ k: 'fruit', f: k, x: isoX(x, y) + R(-10, 10), y: isoY(x, y) + HH, tx: cp.x, ty: cp.y, life: 0.62 + q * 0.09 + n * 0.02, s: 17 }); n++; } let o = 0; for (const k in got) { add({ k: 'text', txt: '+' + got[k], f: k, x: isoX(f.x, f.y), y: isoY(f.x, f.y) - 62 - o * 20, vy: -22, life: 1.3 }); o++; } SFX.pop(1); }
function effects(f, dt) {                             // 동작 박자에 맞춰 흙·물·씨앗이 튀어요
  const w = f.work; if (!w || w.a === 'sleep') return; const el = (performance.now() - w.t0) / 1000, p = el / w.dur, fx = f.fx.id === w.id ? f.fx : (f.fx = { id: w.id, el: 0 }), prev = fx.el; fx.el = el; if (p > 1.05) return;
  const vol = f === me ? 1 : cl(1 - Math.hypot(f.x - me.x, f.y - me.y) / 9, 0, 0.6), beat = (per, at) => Math.floor((el - at) / per) > Math.floor((prev - at) / per), [tx, ty] = tileXY(w.i), X = isoX(tx, ty), Y = isoY(tx, ty) + HH + 3, FX = isoX(f.x, f.y), FY = isoY(f.x, f.y), dir = f.d === 2 ? -1 : 1, ride = V && f.pid === V.rider;
  if (ride && (w.a === 'till' || w.a === 'harvest')) { const fx0 = FX, fy = FY; for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) add(w.a === 'till' ? { x: fx0 + R(-20, 20), y: fy + R(-4, 8), vx: R(-60, 60), vz: R(60, 150), g: 420, life: 0.55, s: R(2, 5), c: ['#7a522d', '#9d7145', '#5e3d20'][i] } : { x: fx0 + R(-22, 22), y: fy, vx: R(-50, 50), vz: R(70, 170), g: 330, life: 0.6, s: R(2, 4), c: ['#6cc255', '#e6c84a'][i], k: 'leaf' }); if (beat(0.12, 0)) { SFX.motor(vol); add({ x: fx0, y: fy - 30, vz: 34, vx: R(-6, 6), life: 0.8, s: 5, c: 'rgba(120,120,125,.45)', k: 'puff' }); } return; }
  if (w.a === 'till' && beat(0.65, 0.44)) { SFX.till(vol); for (let i = 0; i < 13; i++) add({ x: X + R(-8, 8), y: Y + R(-4, 4), vx: R(-70, 70) + dir * 12, vy: R(-12, 14), vz: R(70, 190), g: 480, life: 0.6, s: R(2, 5.4), c: ['#7a522d', '#9d7145', '#5e3d20', '#b58a58'][i % 4] }); for (let i = 0; i < 4; i++) add({ x: X + R(-12, 12), y: Y, vx: R(-24, 24), vz: R(8, 26), life: 0.7, s: R(6, 10), c: 'rgba(190,155,110,.4)', k: 'puff' }); }
  if (w.a === 'sow' && beat(0.34, 0.2)) { SFX.sow(vol); for (let i = 0; i < 6; i++) add({ x: FX + dir * 14, y: Y + R(-13, 9), z: 24, vx: dir * R(15, 85), vz: R(20, 70), g: 420, life: 0.55, s: 2.3, c: ['#f0dca6', '#d9b06a', '#fff1c4'][i % 3], land: 1 }); }
  if (w.a === 'water' && p > 0.14 && p < 0.9) { if (beat(0.16, 0)) SFX.water(vol); fx.acc = (fx.acc || 0) + dt * 95; while (fx.acc > 1) { fx.acc--; const lv = V ? V.up.can : 0; add({ k: 'drop', x: FX + dir * (SPOUT.x + lv * 2), y: FY + 1 + R(-3, 3), z: SPOUT.z, vx: dir * R(8, 60) + (lv ? R(-70, 60) : 0), vy: lv > 1 ? R(-75, 65) : R(-14, 8), vz: R(10, 48), g: 420, life: 0.6, s: 2, c: ['#8fd3ff', '#5fb4f2', '#cdeeff'][fx.acc * 10 % 3 | 0], land: 2 }); } }
  if (w.a === 'harvest') { if (p < 0.72 && beat(0.28, 0.1)) { SFX.tug(vol); for (let i = 0; i < 4; i++) add({ k: 'leaf', x: X + R(-12, 12), y: Y - 6, z: 10, vx: R(-45, 45), vz: R(40, 110), g: 260, life: 0.7, s: R(3, 5), c: ['#6cc255', '#4aa63f'][i % 2] }); } if (prev / w.dur < 0.74 && p >= 0.74) { SFX.pop(vol * 0.7); for (let i = 0; i < 9; i++) add({ x: X + R(-8, 8), y: Y, vx: R(-70, 70), vz: R(60, 150), g: 450, life: 0.5, s: R(2, 4), c: ['#7a522d', '#9d7145'][i % 2] }); } }
  if (w.a === 'fert' && Math.random() < dt * 60) add({ x: FX + dir * 22, y: Y + R(-8, 8), z: 18, vx: dir * R(0, 50), vz: 10, g: 260, life: 0.7, s: R(2, 3.6), c: { compost: '#6b4526', quick: '#4fa7ee', super: '#d970e6' }[w.k] || '#6b4526', land: 3 });
  if (w.a === 'cook') { if (beat(0.3, 0)) SFX.sizzle(vol); if (Math.random() < dt * 14) add({ k: 'puff', x: FX + 29 + R(-6, 6), y: FY, z: 16, vz: R(26, 46), vx: R(-6, 6), life: 1, s: R(4, 7), c: 'rgba(255,255,255,.5)' }); if (Math.random() < dt * 24) add({ x: FX + 29 + R(-8, 8), y: FY + 2, z: 0, vz: R(20, 50), life: 0.3, s: R(2, 4), c: ['#ff8a2a', '#ffd34a'][Math.random() * 2 | 0] }); }
  if (w.a === 'eat' && beat(0.36, 0.2)) { if (f === me) SFX.munch(); for (let i = 0; i < 3; i++) add({ x: FX, y: FY + 1, z: 26, vx: R(-26, 26), vz: R(10, 40), g: 300, life: 0.45, s: 1.8, c: '#e8c48a' }); }
}
function stepParts(dt) {
  parts = parts.filter(p => (p.age += dt) < p.life);
  for (const p of parts) { if (p.k === 'fruit' || p.hold) continue; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= p.g * dt; if (p.z < 0 && p.g) { p.z = 0; p.vx = p.vy = p.vz = 0; if (p.land === 2) { p.k = 'ring'; p.life = 0.28; p.age = 0; p.hold = 1; } else p.vx = 0; } }
}
function drawPart(g, p) {
  const u = p.age / p.life, y = p.y - p.z; g.globalAlpha = p.k === 'text' ? cl((1 - u) * 2.5, 0, 1) : cl((1 - u) * 3, 0, 1);
  if (p.k === 'fruit') { const x = lerp(p.x, p.tx, u), yy = lerp(p.y, p.ty, u) - Math.sin(u * Math.PI) * 58; g.globalAlpha = 1; g.save(); g.translate(x, yy); g.rotate(u * 7); drawFruit(g, p.f, p.s); g.restore(); }
  else if (p.k === 'drop') line(g, p.x, y, p.x - p.vx * 0.022, y + p.vz * 0.022 - 1.5, p.s, p.c);
  else if (p.k === 'ring') { g.strokeStyle = 'rgba(205,238,255,.85)'; g.lineWidth = 1.3; g.beginPath(); g.ellipse(p.x, p.y, 1.5 + u * 6, 0.8 + u * 2.6, 0, 0, TAU); g.stroke(); }
  else if (p.k === 'puff') disc(g, p.x, y, p.s * (0.7 + u), p.c); else if (p.k === 'leaf') leaf(g, p.x, y, p.s * 1.6, p.age * 9, p.s * 0.6, p.c);
  else if (p.k === 'text') { g.font = '700 17px ' + FONT; g.textAlign = 'left'; g.lineWidth = 4; g.strokeStyle = '#fff'; const w = g.measureText(p.txt).width; g.strokeText(p.txt, p.x - w / 2 + 6, y); g.fillStyle = p.c === '#fff' ? INK : p.c; g.fillText(p.txt, p.x - w / 2 + 6, y); if (p.f) { g.save(); g.translate(p.x - w / 2 - 7, y - 6); drawFruit(g, p.f, 18); g.restore(); } }
  else disc(g, p.x, y, p.s / 2 + 0.6, p.c);
  g.globalAlpha = 1;
}
const FONT = 'Jua,"Kosugi Maru",system-ui,sans-serif';

/* ---------- 바탕 그리기 ---------- */
const GX0 = -GH * HW - 200, GY0 = -200, GWX = (GW + GH) * HW + 400, GHY = (GW + GH) * HH + 400;   // 바탕 그림이 덮는 범위
function drawGround() {
  const k = Math.min(1.5, 4000 / GWX), c = ground = document.createElement('canvas'); c.width = GWX * k; c.height = GHY * k; const g = c.getContext('2d'); g.scale(k, k); g.translate(-GX0, -GY0); g.fillStyle = '#86c65c'; g.fillRect(GX0, GY0, GWX, GHY);
  const lay = f => { g.save(); flat(g); f(); g.restore(); }; let s = 1; const r = () => hash(s++ * 7919);
  lay(() => { rr(g, 0, 0, GW * TS, GH * TS, 40, '#8ccb62'); for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if ((x + y) & 1) { g.fillStyle = 'rgba(255,255,255,.055)'; g.fillRect(x * TS, y * TS, TS, TS); } });
  for (let i = 0; i < 1500; i++) { const x = GX0 + r() * GWX, y = GY0 + r() * GHY; line(g, x, y, x - 2, y - 5, 1.3, r() > 0.5 ? '#74b64e' : '#a3dc78'); line(g, x, y, x + 2.4, y - 4, 1.3, '#7cbf55'); }
  const P = [[1, 5, 26, 2.2], [8.9, 5, 1.2, 24.2], [17.9, 5, 1.2, 24.2], [1, 13.95, 26, 1.1], [1, 20.95, 26, 1.1], [1, 27.95, 26, 1.1], [10, 19, 8, 2.4], [13.2, 19, 1.6, 4], [13.2, 6.5, 1.6, 2], [10.5, 32, 7, 1.1], [17.9, 28, 1.2, 5], [16.5, 32, 2.6, 1.1]];
  lay(() => { for (const [e, col] of [[4, '#c6a46b'], [0, '#e2c68f']]) for (const [x, y, w, h] of P) rr(g, x * TS - e, y * TS - e, w * TS + e * 2, h * TS + e * 2, 14, col); for (let i = 0; i < 700; i++) { const [x, y, w, h] = P[r() * P.length | 0]; disc(g, (x + 0.1 + r() * (w - 0.2)) * TS, (y + 0.1 + r() * (h - 0.2)) * TS, 1 + r() * 1.8, r() > 0.5 ? '#d2b379' : '#efd9ab'); } });
  for (let i = 0; i < 110; i++) { const x = r() * GW, y = r() * GH; if (P.some(p => x > p[0] - 0.3 && x < p[0] + p[2] + 0.3 && y > p[1] - 0.3 && y < p[1] + p[3] + 0.3) || plotAt(x, y) >= 0) continue; flower(g, isoX(x, y), isoY(x, y), 2.2, ['#fff', '#ffd1e0', '#ffe98a', '#cfd8ff'][i % 4]); }
  const [px, py, pw, ph] = POND; lay(() => { const a = (px + pw / 2) * TS, b = (py + ph / 2) * TS; disc(g, a, b, pw / 2 * TS, '#c9b27c', ph / 2 * TS + 2); disc(g, a, b, pw / 2 * TS - 8, '#62b7e4', ph / 2 * TS - 6); disc(g, a - 10, b - 10, pw / 2 * TS - 44, '#86cdf0', ph / 2 * TS - 36); for (const [x, y] of [[70, 120], [205, 70], [190, 145]]) disc(g, px * TS + x, py * TS + y, 12, '#4aa63f'); }); for (const [x, y] of [[70, 120], [205, 70], [190, 145]]) flower(g, isoX(px + x / TS, py + y / TS), isoY(px + x / TS, py + y / TS) - 3, 3.4, '#ffc1da');
  PXY.forEach((p, n) => { if (V.plots[n]) return; lay(() => rr(g, (p[0] + 0.35) * TS, (p[1] + 0.35) * TS, (PW + 1.3) * TS, (PH + 1.3) * TS, 14, 'rgba(120,150,60,.45)')); for (let i = 0; i < 60; i++) { const u = p[0] + 0.7 + r() * (PW + 0.6), v = p[1] + 0.7 + r() * (PH + 0.6), a = isoX(u, v), b = isoY(u, v), q = 8 + r() * 9; for (const d of [-4, 0, 4]) line(g, a, b, a + d, b - q, 2, ['#5f9a3c', '#7fae45', '#a9b655'][i % 3]); if (i % 9 === 0) { disc(g, a + 12, b, 8, '#9d9a90', 5.5); disc(g, a + 10, b - 2, 5, '#bab7ac', 3); } } });
}
let gKey = '';
function sign(g, x, y, txt, sub) { g.font = '15px ' + FONT; const w = Math.max(g.measureText(txt).width, sub ? g.measureText(sub).width + 14 : 0) + 22, h = sub ? 42 : 26; line(g, x, y, x, y - 20, 5, '#8a5b30'); rr(g, x - w / 2 - 2, y - 20 - h, w + 4, h + 3, 6, '#8a5b30'); rr(g, x - w / 2, y - 20 - h + 2, w, h - 3, 5, '#f3d9a4'); g.fillStyle = INK; g.textAlign = 'center'; g.fillText(txt, x, y - 20 - h + 18); if (sub) { disc(g, x - g.measureText(sub).width / 2 - 2, y - 32, 6, '#f2b52c'); disc(g, x - g.measureText(sub).width / 2 - 2, y - 32, 3.4, '#ffdf6b'); g.fillStyle = INK; g.fillText(sub, x + 8, y - 27); } }

/* ---------- 매 화면 ---------- */
const people = () => farm ? [me, ...farm.peers.values()] : [me];
function cartPos(f) { const x = f.cx == null ? f.x : f.cx, y = f.cy == null ? f.y : f.cy; return { x: isoX(x, y), y: isoY(x, y) - 12 }; }
function follow(f, dt) {
  if (f !== me) { const k = 1 - Math.exp(-dt * 9), dx = f.tx - f.x, dy = f.ty - f.y; if (Math.hypot(dx, dy) > 5) { f.x = f.tx; f.y = f.ty; } f.x += dx * k; f.y += dy * k; f.mv = Math.hypot(dx, dy) > 0.05; f.fx = f.fx || {}; }
  if (f.ox != null) { const dx = f.x - f.ox, dy = f.y - f.oy; if (Math.hypot(dx, dy) > 0.004) f.ax = Math.abs(dx) > Math.abs(dy) ? 1 : -1; } f.ox = f.x; f.oy = f.y;
  if (f.cx == null) { f.cx = f.x - 0.7; f.cy = f.y; } const lv = V.up.cart, L = V.rider === f.pid ? 1.45 : lv ? 0.78 + lv * 0.08 : 0.42, dx = f.cx - f.x, dy = f.cy - f.y, d = Math.hypot(dx, dy); if (d > L) { f.cx = f.x + dx / d * L; f.cy = f.y + dy / d * L; if (Math.abs(dx - dy) > 0.1) f.cd = dx - dy < 0 ? 3 : 2; f.cs = Math.abs(dx) > Math.abs(dy) ? 1 : -1; } if (d > 4) { f.cx = f.x; f.cy = f.y; }
}
const SLOPE = 0.5;                                    // 경운기·수레가 길을 따라 비스듬히 서도록 기울이는 정도
function render(dt) {
  const g = cx, now = farm.now(), z = cam.z * dpr, hr = hourOf(V, now); const key = V.plots.join(''); if (key !== gKey) { gKey = key; drawGround(); }
  const hw = vw / 2 / cam.z, hh = vh / 2 / cam.z, mx = isoX(me.x, me.y), my = isoY(me.x, me.y); const fit = (v, a, len, h) => h * 2 >= len ? a + len / 2 : cl(v, a + h, a + len - h); cam.x = fit(mx, GX0, GWX, hw); cam.y = fit(my - 14, GY0, GHY, hh); const nr = me.job || me.work ? null : nearby();
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#86c65c'; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(z, 0, 0, z, cv.width / 2 - cam.x * z, cv.height / 2 - cam.y * z); g.drawImage(ground, GX0, GY0, GWX, GHY);
  const x0 = cam.x - hw, x1 = cam.x + hw, y0 = cam.y - hh, y1 = cam.y + hh, see = (x, y, r, up) => x + r > x0 && x - r < x1 && y + 40 > y0 && y - (up || 60) < y1, night = cl(hr >= 18 && hr < 20 ? (hr - 18) / 2 : hr >= 20 || hr < 5 ? 1 : hr < 7 ? (7 - hr) / 2 : 0, 0, 1), lit = night > 0.35, items = [], bub = [];
  // 앞뒤 순서: 보통은 x+y. 건물 뒤쪽에 있는 것은 그 건물보다 먼저 그려요.
  const solid = Object.keys(BLD).filter(id => id === 'shop' || id === 'house' || V.up[id]).map(id => { const [x, y, w, h] = BLD[id]; return { X: x + w, Y: y + h, k: Math.min(x + y + h, x + w + y) }; });
  const put = (x, y, fn) => { let k = x + y; for (const b of solid) if (x < b.X - 0.2 && y < b.Y - 0.2 && k >= b.k) k = b.k - 0.01 + k * 1e-5; items.push([k, fn]); };
  const at = (x, y, fn) => { g.save(); g.translate(isoX(x, y), isoY(x, y)); fn(); g.restore(); };
  const works = new Map(); for (const f of people()) if (f.work && ['till', 'sow', 'water', 'harvest'].includes(f.work.a)) { const p = cl((performance.now() - f.work.t0) / 1000 / f.work.dur, 0, 1); for (const i of areaOf(V, f.pid, f.work.a, f.work.i)) works.set(i, { a: f.work.a, p, f }); }
  PXY.forEach((p, n) => {
    const mxp = isoX(p[0] + 4, p[1] + 3), myp = isoY(p[0] + 4, p[1] + 3); if (!see(mxp, myp, 300, 260) || myp + 190 < y0) return;
    if (!V.plots[n]) { put(p[0] + 4, p[1] + 3, () => sign(g, mxp, myp, t('plot'), won(PLOT_COST[V.plots.reduce((a, b) => a + b, 0)]))); return; }
    for (let k = 0; k < PN; k++) {
      const i = n * PN + k, tl = tileAt(V, i, now), tx = p[0] + 1 + k % PW, ty = p[1] + 1 + (k / PW | 0), a = tx * TS, b = ty * TS, sx = isoX(tx + 0.5, ty + 0.5), sy = isoY(tx + 0.5, ty + 0.5); if (!see(sx, sy, 60)) continue;
      const w = works.get(i), fert = cl(tl[T.F] / 20 | 0, 0, 4), wet = tl[T.S] === 2 && (tl[T.W] || tl[T.G] === 3) ? 1 : 0, v = i % 4;
      g.save(); flat(g); g.drawImage(soilSprite(tl[T.S] ? 1 : 0, wet, fert, v), a, b, TS, TS);
      if (w && w.a === 'till' && !tl[T.S]) { g.save(); g.beginPath(); if (w.f.pid === V.rider) { const yy = w.f.y * TS, dn = w.f.d === 2; g.rect(a, dn ? b : Math.max(b, yy), TS, dn ? Math.max(0, yy - b) : TS); } else { const q = w.p * TS * 0.75; g.ellipse(a + 24, b + 24, q, q, 0, 0, TAU); } g.clip(); g.drawImage(soilSprite(1, 0, fert, v), a, b, TS, TS); g.restore(); }
      if (w && w.a === 'water' && !wet) { g.globalAlpha = cl(w.p * 1.2 - 0.15, 0, 1); g.drawImage(soilSprite(1, 1, fert, v), a, b, TS, TS); g.globalAlpha = 1; }
      if (nr && nr.i === i) { g.strokeStyle = '#ffe14a'; g.lineWidth = 3.4; g.strokeRect(a + 2, b + 2, TS - 4, TS - 4); } else if (i === ui.sel && !me.job) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(a + 2, b + 2, TS - 4, TS - 4); }
      if (me.job && me.job.i === i && me.job.a !== 'visit') { g.strokeStyle = '#ffe14a'; g.lineWidth = 3.4; g.setLineDash([7, 5]); g.lineDashOffset = -tNow * 20; g.strokeRect(a + 2, b + 2, TS - 4, TS - 4); g.setLineDash([]); }
      g.restore();
      if (tl[T.S] === 2) put(tx + 0.5, ty + 0.5, () => {
        const sp = cropSprite(tl[T.C], tl[T.G]), hv = w && w.a === 'harvest'; g.save(); g.translate(sx, sy + 13); let gx = 1; if (tl[T.G] === 1 && tl[T.W]) gx = 1 + 0.25 * cl(1 - (tl[T.E] - now) / phaseMs(V, i, tl, 1), 0, 1); if (tl[T.G] > 0) g.transform(1, 0, Math.sin(tNow * 1.6 + a * 0.02) * 0.03 + (hv && w.p < 0.72 ? Math.sin(tNow * 24) * 0.16 : 0), 1, 0, 0); if (hv && w.p > 0.72) { const q = (w.p - 0.72) / 0.28; g.translate(0, -q * 12); g.globalAlpha = 1 - q; } g.drawImage(sp, -36 * gx, -68 * gx, 72 * gx, 76 * gx); g.restore();
        if (tl[T.G] === 3) { const u = (tNow * 0.7 + i * 0.37) % 1; g.globalAlpha = Math.sin(u * Math.PI); g.fillStyle = '#fffbd0'; const qx = sx - 14 + (i * 13) % 30, qy = sy - 30 + (i * 7) % 20, r = 5; pathC(g, [[qx, qy - r], [qx + 1.4, qy - 1.4], [qx + r, qy], [qx + 1.4, qy + 1.4], [qx, qy + r], [qx - 1.4, qy + 1.4], [qx - r, qy], [qx - 1.4, qy - 1.4]]); g.fill(); g.globalAlpha = 1; }
      });
      if (canDo.water(tl) && !(w && w.a === 'water')) bub.push(() => { const y = sy - (tl[T.G] === 2 ? 34 : 20) + Math.sin(tNow * 3 + k) * 2, x = sx; disc(g, x, y, 9.5, 'rgba(255,255,255,.92)'); g.fillStyle = '#3f9fe8'; g.beginPath(); g.moveTo(x, y - 6.5); g.quadraticCurveTo(x + 6, y + 1, x + 3.4, y + 4); g.quadraticCurveTo(x, y + 7, x - 3.4, y + 4); g.quadraticCurveTo(x - 6, y + 1, x, y - 6.5); g.fill(); });
    }
    const L = V.up.fence, F = (a, b) => a >= 0 && b >= 0 && a < PW + 2 && b < PH + 2 && (a === 0 || b === 0 || a === PW + 1 || b === PH + 1) && !gate(a, b);
    for (let a = 0; a < PW + 2; a++) for (let b = 0; b < PH + 2; b++) if (F(a, b)) { const n2 = ((b === 0 || b === PH + 1) && F(a + 1, b) ? 1 : 0) | ((a === 0 || a === PW + 1) && F(a, b + 1) ? 2 : 0), fx = p[0] + a + 0.5, fy = p[1] + b + 0.5; put(fx, fy, () => at(fx, fy, () => fencePost(g, L, n2))); }
    const S = V.spr[n]; if (S) for (const ox of S === 1 ? [2.5] : [2.5, 5.5]) { const wx = p[0] + ox, wy = p[1] + 3, a = isoX(wx, wy), b = isoY(wx, wy), on = (tNow + n) % 7 < 3.4, an = tNow * 5; put(wx, wy, () => { g.save(); g.translate(a, b); drawSprinkler(g, S, on ? an : 0.4); g.restore(); if (on) for (let q = 0; q < 2; q++) for (let m = 1; m < 9; m++) { const u = (m / 9 + tNow * 1.6) % 1, an2 = an + q * Math.PI - u * 0.8, rd = u * 78; g.globalAlpha = 0.75 * (1 - u * 0.6); disc(g, a + Math.cos(an2) * rd, b - 14 * (1 - u) + Math.sin(an2) * rd * 0.57 - Math.sin(u * Math.PI) * 18, 1.9, '#a6defc'); g.globalAlpha = 1; } }); }
  });
  for (const id in BLD) {
    const [x, y, w, h] = BLD[id], lv = id === 'shop' ? 1 : V.up[id], bx = isoX(x + w / 2, y + h / 2), by = isoY(x + w / 2, y + h / 2); if (!see(bx, by, 270, 260) || by + 160 < y0) continue;
    if (lv || id === 'house') {
      const hide = [me].some(f => f.x < x + w && f.y < y + h && f.x > x - 3.2 && f.y > y - 3.2);           // 내가 건물 뒤로 가면 비쳐 보이게
      items.push([Math.min(x + y + h, x + w + y), () => { g.globalAlpha = hide ? 0.45 : 1; at(x, y, () => drawBuilding(g, id, w, h, lv, lit)); g.globalAlpha = 1; if (id === 'coop') { [0, 1, 2, 3].map(q => { const u = tNow * 0.12 + q * 1.7; return [x + 5.8 + Math.sin(u) * 1.3, y + 1.5 + Math.cos(u * 1.3 + q) * 0.75, u, q]; }).sort((a, b) => a[0] + a[1] - b[0] - b[1]).forEach(([a, b, u, q]) => at(a, b, () => drawHen(g, tNow + q * 2, Math.cos(u) > 0 ? 1 : -1, ['#fff', '#f2d3a0', '#c9804a', '#fff'][q]))); at(x, y, () => coopFront(g)); } }]);
      if (id === 'coop' && eggsAt(V, now)) bub.push(() => at(x + 1.8, y + h, () => { const q = -66 + Math.sin(tNow * 3) * 3; disc(g, 0, q, 14, '#5b7fb8'); g.translate(0, q); drawFruit(g, 'egg', 18); }));
    } else { put(x + w / 2, y + h / 2, () => { g.save(); flat(g); rr(g, (x + 0.3) * TS, (y + 0.3) * TS, (w - 0.6) * TS, (h - 0.6) * TS, 10, 'rgba(170,140,90,.6)'); g.restore(); for (const [a, b] of [[0.4, 0.4], [w - 0.4, 0.4], [0.4, h - 0.4], [w - 0.4, h - 0.4]]) at(x + a, y + b, () => line(g, 0, 0, 0, -16, 5, '#b98a52')); at(x + 1.2, y + h - 1, () => { g.transform(1, HH / HW, 0, 1, 0, 0); for (let q = 0; q < 3; q++) rr(g, -6, -8 - q * 8, 56, 7, 2, q % 2 ? '#c98d50' : '#b67b40'); }); sign(g, bx, by, t(id), won(UPS[id].cost[0])); }); }
  }
  TREES.forEach(([x, y], n) => { const a = x + 0.5, b = y + 0.6; if (see(isoX(a, b), isoY(a, b), 50, 80)) put(a, b, () => at(a, b, () => { g.transform(1, 0, Math.sin(tNow + n) * 0.012, 1, 0, 0); drawTree(g, n); })); });
  const lampAt = ([x, y]) => [x + (x < 14 ? 0.05 : 0.95), y + 0.2]; for (const l of LAMPS) { const [x, y] = lampAt(l); put(x, y, () => at(x, y, () => { line(g, 0, 0, 0, -44, 4, '#5b4636'); rr(g, -6, -56, 12, 13, 3, lit ? '#ffe28a' : '#e8e3d3'); rr(g, -8, -59, 16, 4, 2, '#5b4636'); })); }
  for (const f of people()) {
    if (f.x == null) continue; const w = f.work, sleep = w && w.a === 'sleep'; follow(f, dt); if (sleep) { const [x, y, bw, bh] = BLD.house; bub.push(() => { for (let q = 0; q < 3; q++) { const u = (tNow * 0.4 + q / 3) % 1; g.globalAlpha = Math.sin(u * Math.PI); g.font = (13 + u * 13) + 'px ' + FONT; g.fillStyle = '#fff'; g.strokeStyle = '#3f4f8a'; g.lineWidth = 3; const a = isoX(x + bw / 2, y + bh / 2) + 40 + u * 26, b = isoY(x + bw / 2, y + bh / 2) - 110 - u * 44; g.strokeText('Z', a, b); g.fillText('Z', a, b); g.globalAlpha = 1; } }); continue; }
    const pl = V.pl[f.pid], bag = pl ? pl.bag : {}, n = pl ? bagN(pl) : 0, X = isoX(f.x, f.y), Y = isoY(f.x, f.y), ride = V.rider === f.pid, el = w ? (performance.now() - w.t0) / 1000 : 0, p = w ? cl(el / w.dur, 0, 1) : 0;
    put(f.cx, f.cy, () => at(f.cx, f.cy, () => { g.transform(1, (f.cs || 0) * SLOPE, 0, 1, 0, 0); drawCart(g, V.up.cart, { n, f: n / CART_CAP[V.up.cart], k: Object.keys(bag) }, f.cd); }));
    put(f.x, f.y, () => {
      g.save(); g.translate(X, Y); const lv = w && (w.a === 'till' ? V.up.hoe : w.a === 'water' ? V.up.can : 0);
      if (ride) { const front = f.d === 0, sit = () => { g.save(); g.translate(f.d === 2 ? 9 : f.d === 3 ? -9 : 0, -15); g.scale(0.84, 0.84); drawFarmer(g, { d: f.d, color: f.color, mv: false, look: f.look }, tNow); g.restore(); }; if (f.d > 1) g.transform(1, (f.ax || 1) * SLOPE, 0, 1, 0, 0); if (front) sit(); drawTractor(g, V.up.tractor, f.d, tNow, f.mv || !!w); if (!front) sit(); if (f.d === 1) drawTractorBack(g); }
      else drawFarmer(g, { d: f.d, mv: f.mv, color: f.color, act: w && w.a, p, el, k: w && w.k, lv: lv || 0, look: f.look, tired: V.pl[f.pid] && fatigue(V, f.pid, now) > 85 }, tNow);
      g.restore();
    });
    bub.push(() => { const top = Y - (ride ? 72 : 60); g.font = '13px ' + FONT; g.textAlign = 'center'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(f.name, X, Y + 17); g.fillStyle = f === me ? '#c23a1e' : INK; g.fillText(f.name, X, Y + 17); if (w && p < 1) { rr(g, X - 19, top - 7, 38, 7, 3.5, 'rgba(40,25,12,.75)'); rr(g, X - 17.5, top - 5.5, 35 * p, 4, 2, '#ffe14a'); } const s = bubbles.get(f.sid); if (s && s.t > performance.now()) { g.font = '14px ' + FONT; const q = Math.min(230, g.measureText(s.x).width + 20); rr(g, X - q / 2, top - 40, q, 27, 11, '#fff'); pathC(g, [[X - 5, top - 14], [X + 5, top - 14], [X, top - 6]]); g.fill(); g.fillStyle = INK; g.fillText(s.x, X, top - 21, 210); } });
  }
  items.sort((a, b) => a[0] - b[0]); for (const i of items) i[1](); for (const p of parts) if (p.k !== 'text') drawPart(g, p);
  if (night > 0) { g.fillStyle = `rgba(18,24,78,${0.5 * night})`; g.fillRect(x0 - 5, y0 - 5, hw * 2 + 10, hh * 2 + 10); g.globalCompositeOperation = 'lighter'; const glow = (wx, wy, up, r, a) => { const x = isoX(wx, wy), y = isoY(wx, wy) - up; if (!see(x, y, r, r) || y + r < y0) return; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,196,90,${a * night})`); q.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }; for (const l of LAMPS) glow(...lampAt(l), 48, 130, 0.5); glow(14, 19, 30, 170, 0.35); glow(5, 5, 30, 170, 0.35); if (V.up.diner) glow(14, 5, 30, 170, 0.35); for (const f of people()) if (f.x != null) glow(f.x, f.y, 20, 95, 0.25); g.globalCompositeOperation = 'source-over'; }
  for (const b of bub) b(); for (const p of parts) if (p.k === 'text') drawPart(g, p);
}
function drawTractorBack(g) { rr(g, -13, -21, 26, 9, 3, shade('#444444', 0.05)); }
let last = 0;
function frame(ts) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (ts - last) / 1000 || 0); last = ts; if (!farm || !V || $('#hud').hidden) return; tNow = ts / 1000;
  moveMe(dt); for (const f of people()) if (f.x != null && f.fx) effects(f, dt); stepParts(dt); render(dt); drawJoy(); sendPos();
}
function resize() { vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = vw * dpr; cv.height = vh * dpr; setZoom(ui.zoom); }
function setZoom(k) { ui.zoom = cl(k, 0.45, 2.2); cam.z = cl(Math.min(vw / 420, vh / 560), 0.7, 1.6) * ui.zoom; store.set('mf.zoom', +ui.zoom.toFixed(3)); }
function drawJoy() {                                  // 쉬고 있을 때는 왼쪽 아래에 흐리게, 끌 때는 손가락 자리에
  const g = cx, on = joy && joy.drag; if (!on && (ui.panel || myP().sl)) return; const x = on ? joy.sx : 74, y = on ? joy.sy : $('.tools').getBoundingClientRect().top - 74; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = on ? 0.55 : 0.3; disc(g, x, y, 50, '#fff'); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 50, 0, TAU); g.stroke(); g.globalAlpha = on ? 0.95 : 0.5; const a = x + (on ? joy.jx * 50 : 0), b = y + (on ? joy.jy * 50 : 0); disc(g, a, b, 22, '#ffd34a'); g.beginPath(); g.arc(a, b, 22, 0, TAU); g.stroke(); g.globalAlpha = 1;
}

/* ---------- 화면 위 정보 ---------- */
function dur(ms) { const s = Math.max(1, Math.ceil(ms / 1000)); if (s < 60) return t('sec', { n: s }); const m = Math.round(s / 60); if (m < 60) return t('min', { n: m }); return m % 60 ? t('hourMin', { h: Math.floor(m / 60), m: m % 60 }) : t('hour', { h: m / 60 }); }
function hint() {
  if (!V || V.cnt >= 3 && V.earned > 0) return ''; const now = farm.now(), n = { rest: 0, till: 0, dry: 0, ripe: 0 }; for (let i = 0; i < V.tiles.length; i++) if (V.plots[plotOf(i)]) { const x = tileAt(V, i, now); if (canDo.harvest(x)) n.ripe++; else if (canDo.water(x)) n.dry++; else if (canDo.sow(x)) n.till++; else if (canDo.till(x)) n.rest++; }
  if (V.cnt >= 3 && bagN(myP())) return t('hint6'); return t(n.ripe ? 'hint5' : n.dry ? 'hint3' : n.till && V.seeds[ui.seed] ? 'hint2' : n.rest === PN ? 'hint1' : 'hint4');
}
const ACT_ICON = { till: '⛏️', water: '💧' };
function actBtn() {
  const b = $('#bAct'), busy = me.job && me.job.a !== 'visit', n = busy || me.work || ui.panel ? null : nearby(); let h = '';
  if (busy) h = `<span class="emo">✋</span>${esc(t('stop'))}`; else if (n) { const k = n.k === 'tile' ? n.a : '', ic = k === 'sow' ? icon(ui.seed, 32) : k === 'fert' ? icon(ui.fert, 32) : k === 'harvest' ? icon(tileAt(V, n.i, farm.now())[T.C], 32) : `<span class="emo">${n.k === 'plot' ? '🌾' : k ? ACT_ICON[k] : UPI[n.id] || '🏪'}</span>`; h = ic + esc(t(k ? 'act_' + k : n.k === 'plot' ? 'buyPlot' : n.id)); }
  if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; b.classList.toggle('stop', !!busy); } b.hidden = !h;
}
const setText = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
function hud() {
  if (!farm || !V) return; const now = farm.now(), h = hourOf(V, now), p = myP(), f = Math.round(fatigue(V, me.pid, now)), cap = capOf(V, me.pid), n = bagN(p);
  setText('#money', won(V.money)); setText('#clock', t('day', { n: Math.floor((now - V.t0 + DAY * 7 / 24) / DAY) + 1 }) + ' ' + (isNight(h) ? '🌙' : '☀️') + ' ' + String(h | 0).padStart(2, '0') + ':' + String((h % 1 * 6 | 0) * 10).padStart(2, '0')); setText('#online', '👤 ' + (farm.peers.size + 1));
  $('#fatBar').style.width = f + '%'; $('#fatBar').className = f > 85 ? 'hot' : f > 60 ? 'warm' : ''; setText('#fatTxt', t('fat') + ' ' + f); $('#loadBar').style.width = cl(n / cap * 100, 0, 100) + '%'; setText('#loadTxt', t('load') + ' ' + n + '/' + cap);
  const sd = $('#bSeed'), sk = ui.seed + (V.seeds[ui.seed] || 0) + ui.fert + (V.ferts[ui.fert] || 0) + LANG; if (sd.dataset.k !== sk) { sd.dataset.k = sk; sd.innerHTML = icon(ui.seed, 26) + `<b>${V.seeds[ui.seed] || 0}</b><i>${esc(t('seeds'))}</i>`; const q = $('#bFert'); q.innerHTML = (ui.fert ? icon(ui.fert, 26) + `<b>${V.ferts[ui.fert] || 0}</b>` : icon('compost', 26)) + `<i>${esc(t('ferts'))}</i>`; q.classList.toggle('on', !!ui.fert); }
  $('#bChain').classList.toggle('on', ui.chain); actBtn(); $('#netBar').hidden = farm.net.alive; $('#sleep').hidden = !p.sl; if (p.sl) setText('#sleepTxt', t('fat') + ' ' + f);
  $('#bUnride').hidden = !isRide(); const hi = hint(); $('#hint').hidden = !hi || !!ui.panel || ui.sel >= 0 && tileInfo() !== ''; setText('#hint', hi);
  const ti = ui.panel ? '' : tileInfo(), box = $('#info'); if (box.dataset.k !== ti) { box.dataset.k = ti; box.innerHTML = ti; } box.hidden = !ti; $('#chatRow').hidden = !ui.chat;
  if (farm.isHost() && V.rider && V.rider !== me.pid && ![...farm.peers.values()].some(q => q.pid === V.rider)) { ui.riderGone = ui.riderGone || performance.now(); if (performance.now() - ui.riderGone > 8000) farm.run(uid(), { a: 'ride', on: false }, V.rider, me.sid); } else ui.riderGone = 0;
  if (ui.panel) drawPanel();
}
function tileInfo() {
  const i = ui.sel; if (i < 0 || !V.plots[plotOf(i)]) return ''; const now = farm.now(), x = tileAt(V, i, now), s = Math.round(x[T.F]); let a;
  if (x[T.S] === 2) a = icon(x[T.C], 24) + ` <b>${esc(t(x[T.C]))}</b> · ${esc(t('g' + x[T.G]))} · ` + esc(x[T.G] === 3 ? t('ripe') : x[T.W] ? t('nextIn', { t: dur(x[T.E] - now) }) : t('needWater')); else a = esc(t(x[T.S] ? 'tilled0' : 'rest0'));
  return `<div>${a}</div><div class="soil"><span>${esc(t('soil'))} ${s}</span><span class="bar"><u style="width:${s}%;background:${s < 30 ? '#d8402f' : s < 60 ? '#e8a02c' : '#4aa63f'}"></u></span>${s < 30 ? `<em>${esc(t('weak'))}</em>` : ''}<button class="sm" data-f="plot" data-v="${plotOf(i)}">${esc(t('spr'))}</button></div>`;
}

/* ---------- 메뉴 창 ---------- */
let panelHtml = '';
function openPanel(p, arg) { dropJoy(); ui.panel = p; ui.arg = arg; ui.confirm = null; panelHtml = ''; $('#panel').hidden = false; drawPanel(); $('#pBody').scrollTop = 0; hud(); }
function closePanel() { ui.panel = null; $('#panel').hidden = true; }
const btn = (label, f, v, o) => `<button class="${o && o.c || 'sm'}" data-f="${f}" data-v="${esc(v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : v)}"${o && o.off ? ' disabled' : ''}>${label}</button>`;
const coin = n => `<span class="coin">${won(n)}</span>`;
const row = (ic, name, sub, right) => `<div class="it"><div class="ico">${ic}</div><div class="mid"><b>${name}</b><small>${sub}</small></div><div class="rt">${right}</div></div>`;
const UPI = { hoe: '⛏️', can: '🚿', cart: '🛒', house: '🏠', fence: '🪵', coop: '🐔', diner: '🍳', garage: '🏚️', tractor: '🚜' };
function upRow(k) { const l = V.up[k], c = UPS[k].cost, max = l >= c.length, need = UPS[k].need && !V.up[UPS[k].need]; return row(UPI[k], esc(t(k)) + ` <em>${l}/${c.length}</em>`, esc(max ? t('maxed') : need ? t('needGarage') : t(k + (l + 1))), max ? '✓' : btn(coin(c[l]), 'act', { a: 'up', k }, { off: need || V.money < c[l] })); }
const seedRow = (c, buy) => { const C = CROPS[c], op = opened(V, c); return row(icon(c, 32), esc(t(c)) + ` <em>${esc(t('have', { n: V.seeds[c] || 0 }))}</em>`, op ? esc(t('grow', { t: dur(C.grow * MIN), d: (C.drain < 0 ? '+' : '−') + Math.abs(C.drain) })) : '🔒 ' + esc(t('openAt', { n: won(C.open) })), op ? [1, 10, 24].map(n => btn(`×${n}<br>${coin(C.seed * n)}`, 'act', { a: 'seed', c, n }, { off: V.money < C.seed * n, c: 'sm two' })).join('') : ''); };
const PANELS = {
  shop() {
    const p = myP(), now = farm.now(), tabs = ['sell', 'seed', 'fert', 'tool'].map(k => btn(esc(t(k + 'Tab')), 'tab', k, { c: 'tab' + (ui.tab === k ? ' on' : '') })).join(''); let b = '';
    const arrow = k => { const r = priceOf(V, k, now) / (k === 'egg' ? EGG.price : (CROPS[k] || DISHES[k]).price); return r > 1.1 ? ' <i class="up">▲</i>' : r < 0.93 ? ' <i class="dn">▼</i>' : ''; };
    if (ui.tab === 'sell') { let sum = 0; const ks = Object.keys(p.bag); for (const k of ks) sum += p.bag[k] * priceOf(V, k, now); b = `<p class="note">${esc(t('priceNote'))}</p>` + (ks.length ? btn(esc(t('sellAll', { n: won(sum) })), 'act', { a: 'sell' }, { c: 'pri big' }) + ks.map(k => row(icon(k, 32), esc(t(k)) + ' ×' + p.bag[k], coin(priceOf(V, k, now)) + arrow(k), btn(coin(p.bag[k] * priceOf(V, k, now)), 'act', { a: 'sell', k }))).join('') : `<p class="emp">${esc(t('bagEmpty'))}</p>`) + Object.keys(V.dishes).map(k => row(icon(k, 32), esc(t(k)) + ' ×' + V.dishes[k], esc(t('dishes')) + arrow(k), btn(coin(priceOf(V, k, now)), 'act', { a: 'sellDish', k }))).join(''); }
    if (ui.tab === 'seed') b = Object.keys(CROPS).map(c => seedRow(c)).join('');
    if (ui.tab === 'fert') b = Object.keys(FERTS).map(k => row(icon(k, 32), esc(t(k)) + ` <em>${esc(t('have', { n: V.ferts[k] || 0 }))}</em>`, esc(t(k + 'D')), [1, 10].map(n => btn(`×${n}<br>${coin(FERTS[k].price * n)}`, 'act', { a: 'buyFert', k, n }, { off: V.money < FERTS[k].price * n, c: 'sm two' })).join(''))).join('');
    if (ui.tab === 'tool') b = ['hoe', 'can', 'cart', 'fence', 'house', 'coop', 'diner', 'garage', 'tractor'].map(upRow).join('');
    return [t('shop'), `<div class="tabs">${tabs}</div>` + b];
  },
  seeds() { return [t('seeds'), Object.keys(CROPS).filter(c => V.seeds[c] || opened(V, c)).map(c => row(icon(c, 32), esc(t(c)) + ` ×${V.seeds[c] || 0}`, esc(t('grow', { t: dur(CROPS[c].grow * MIN), d: (CROPS[c].drain < 0 ? '+' : '−') + Math.abs(CROPS[c].drain) })), V.seeds[c] ? btn(ui.seed === c ? '✓' : esc(t('act_sow')), 'seed', c, { c: ui.seed === c ? 'sm pri' : 'sm' }) : btn(esc(t('shop')), 'goSeed', c))).join('')]; },
  ferts() { return [t('ferts'), Object.keys(FERTS).map(k => row(icon(k, 32), esc(t(k)) + ` ×${V.ferts[k] || 0}`, esc(t(k + 'D')), V.ferts[k] ? btn(ui.fert === k ? esc(t('cancel')) : esc(t('act_fert')), 'fert', k, { c: ui.fert === k ? 'sm pri' : 'sm' }) : btn(esc(t('shop')), 'goFert', k))).join('')]; },
  eat() {
    const p = myP(), raw = [...Object.keys(CROPS), 'egg'].filter(k => p.bag[k] || V.store[k]), ds = Object.keys(DISHES).filter(k => V.dishes[k]);
    return [t('eat'), ds.map(k => row(icon(k, 32), esc(t(k)) + ` ×${V.dishes[k]}`, esc(t('rest', { n: DISHES[k].rest })) + (DISHES[k].buff ? ' · ' + esc(t('buff', { n: DISHES[k].buff })) : ''), btn(esc(t('eat')), 'eat', k))).join('') + raw.map(k => row(icon(k, 32), esc(t(k)) + ` ×${(p.bag[k] || 0) + (V.store[k] || 0)}`, esc(t('raw')) + ' · ' + esc(t('rest', { n: k === 'egg' ? EGG.eat : CROPS[k].eat })), btn(esc(t('eat')), 'eat', k))).join('') || `<p class="emp">${esc(t('nothingEat'))}</p>`];
  },
  house() { const p = myP(), ks = Object.keys(V.store); return [t('house'), btn('🛏️ ' + esc(t('sleep')), 'sleep', '', { c: 'pri big' }) + `<p class="note">${esc(t('sleepNote'))}</p>` + upRow('house') + `<h3>${esc(t('storage'))}</h3>` + btn(esc(t('storeAll')) + ` (${bagN(p)})`, 'act', { a: 'store' }, { c: 'big', off: !bagN(p) }) + (ks.length ? ks.map(k => row(icon(k, 32), esc(t(k)) + ' ×' + V.store[k], '', btn(esc(t('take')), 'act', { a: 'take', k }))).join('') : `<p class="emp">${esc(t('storeEmpty'))}</p>`)]; },
  diner() {
    if (!V.up.diner) return PANELS.lot('diner'); const p = myP(), have = k => (p.bag[k] || 0) + (V.store[k] || 0);
    return [t('diner'), `<p class="note">${esc(t('cookNote'))}</p>` + Object.keys(DISHES).filter(k => Object.keys(DISHES[k].need).every(q => q === 'egg' ? V.up.coop : opened(V, q))).map(k => { const D = DISHES[k], ok = Object.keys(D.need).every(q => have(q) >= D.need[q]); return row(icon(k, 34), esc(t(k)) + (V.dishes[k] ? ` <em>×${V.dishes[k]}</em>` : ''), Object.keys(D.need).map(q => `<span class="${have(q) >= D.need[q] ? '' : 'lack'}">${icon(q, 18)}${have(q)}/${D.need[q]}</span>`).join(' ') + `<br>${esc(t('rest', { n: D.rest }))}${D.buff ? ' · ' + esc(t('buff', { n: D.buff })) : ''}`, btn(esc(t('cook')), 'cook', k, { off: !ok })); }).join('')];
  },
  garage() { if (!V.up.garage) return PANELS.lot('garage'); const on = isRide(), other = V.rider && !on; return [t('garage'), (V.up.tractor ? btn('🚜 ' + esc(t(on ? 'unride' : 'ride')), 'ride', on ? '' : '1', { c: 'pri big', off: other }) + `<p class="note">${esc(other ? t('someoneRide', { n: nameOf(V.rider) }) : t('rideNote'))}</p>` : '') + upRow('tractor')]; },
  coop() { if (!V.up.coop) return PANELS.lot('coop'); const n = eggsAt(V, farm.now()); return [t('coop'), `<div class="eggs">${icon('egg', 44)}<b>${esc(t('eggs', { n }))}</b></div>` + btn(esc(t('collect')), 'act', { a: 'egg' }, { c: 'pri big', off: !n }) + `<p class="note">${esc(t('coopNote'))}</p>`]; },
  lot(k) { return [t(k), `<p class="note">${esc(t(k + '1'))}</p>` + btn(esc(t('build')) + ' ' + coin(UPS[k].cost[0]), 'act', { a: 'up', k }, { c: 'pri big', off: V.money < UPS[k].cost[0] })]; },
  plot() {
    const p = ui.arg, nth = V.plots.reduce((a, b) => a + b, 0); if (!V.plots[p]) return [t('plot'), `<p class="note">${esc(t('plotAsk'))}</p>` + btn(esc(t('buyPlot')) + ' ' + coin(PLOT_COST[nth]), 'act', { a: 'plot', p }, { c: 'pri big', off: V.money < PLOT_COST[nth] })];
    const l = V.spr[p]; let s = 0; for (let i = p * PN; i < (p + 1) * PN; i++) s += V.tiles[i][T.F] / PN; return [t('plotT', { n: p + 1 }), `<p class="note">${esc(t('avgSoil', { n: Math.round(s) }))}</p>` + row('💦', esc(t('spr')) + ` <em>${l}/3</em>`, esc(l < 3 ? t('spr' + (l + 1)) : t('maxed')), l < 3 ? btn(coin(sprCost(p, l)), 'act', { a: 'spr', p }, { off: V.money < sprCost(p, l) }) : '✓')];
  },
  go() { return [t('go'), '<div class="gridb">' + [['house', '🏠'], ['shop', '🏪'], ['diner', '🍳'], ['garage', '🚜'], ['coop', '🐔']].map(([k, e]) => btn(`${e}<br>${esc(t(k))}`, 'goto', k, { c: 'gob' })).join('') + PXY.map((_, p) => p).filter(p => V.plots[p]).map(p => btn(`🌱<br>${esc(t('plotT', { n: p + 1 }))}`, 'gotoPlot', p, { c: 'gob' })).join('') + '</div>']; },
  menu() {
    const g = progress(V), q = Math.floor(g.a / g.b * 100); return [t('menu'), `<h3>${esc(t('goals'))} ${q}%</h3><div class="bar lg"><u style="width:${q}%"></u></div><p class="note">${esc(t('goalsD'))}<br>${esc(t('earned'))} ${coin(V.earned)} · ${esc(t('harvested'))} ${won(V.cnt)}</p>` + row('🌾', esc(t('plot')) + ` <em>${V.plots.reduce((a, b) => a + b, 0)}/${PLOTS}</em>`, '', '') + row('💦', esc(t('spr')) + ` <em>${V.spr.reduce((a, b) => a + b, 0)}/${PLOTS * 3}</em>`, '', '') + Object.keys(UPS).map(k => row(UPI[k], esc(t(k)) + ` <em>${V.up[k]}/${UPS[k].cost.length}</em>`, '', V.up[k] >= UPS[k].cost.length ? '✓' : '')).join('')
      + `<h3>${esc(t('people'))}</h3><p>${people().map(f => `<span class="who"><i style="background:${f.color}"></i>${esc(f.name)}</span>`).join('')}</p><h3>${esc(t('helpT'))}</h3><ol class="help">${t('help')}</ol><h3>${esc(t('settings'))}</h3><div class="wrapb">${btn(esc(t('sound')) + (soundOn ? ' 🔊' : ' 🔇'), 'sound')}${btn(LANG === 'ko' ? '日本語' : '한국어', 'lang')}${btn(esc(t('leave')), 'leave')}</div><p class="note">${esc(t('backupD'))}</p><div class="wrapb">${btn(esc(t('backup')), 'backup')}${btn(esc(t('restore')), 'restore')}</div>` + (ui.confirm ? `<p class="note">${esc(t('restoreAsk'))}</p><div class="wrapb">${btn(esc(t('apply')), 'restoreOk', '', { c: 'sm dng' })}${btn(esc(t('cancel')), 'restoreNo')}</div>` : '')];
  },
  help() { return [t('helpT'), `<ol class="help">${t('help')}</ol>`]; }
};
function drawPanel() { if (!ui.panel) return; const [h, b] = PANELS[ui.panel](); const k = h + b; if (k === panelHtml) return; panelHtml = k; $('#pTitle').textContent = h; $('#pBody').innerHTML = b; }
const FN = {
  act(v) { const a = JSON.parse(v), r = farm.act(a); if (r.err) return fail(r.err); if (a.a === 'sell' || a.a === 'sellDish') SFX.coin(); else SFX.click(); if (a.a === 'seed') ui.seed = a.c; },
  tab(v) { ui.tab = v; SFX.click(); }, plot(v) { openPanel('plot', +v); },
  seed(v) { ui.seed = v; ui.fert = ''; closePanel(); }, fert(v) { ui.fert = ui.fert === v ? '' : v; closePanel(); }, goSeed() { ui.tab = 'seed'; goTo('shop'); }, goFert() { ui.tab = 'fert'; goTo('shop'); },
  eat(v) { const r = test({ a: 'eat', k: v }); if (r.err) return fail(r.err); closePanel(); stopJob(); startWork('eat', 1.5, 0, v); me.work.done = () => { const before = fatigue(V, me.pid, farm.now()), q = farm.act({ a: 'eat', k: v }); if (q.err) return fail(q.err); add_text(t('rest', { n: Math.round(before - fatigue(V, me.pid, farm.now())) }), '#2f8f3a'); }; },
  cook(v) { const r = test({ a: 'cook', k: v }); if (r.err) return fail(r.err); closePanel(); const d = doorOf('diner'); stopJob(); me.x = d.x; me.y = d.y; me.d = 0; me.cx = d.x - 1.1; me.cy = d.y + 0.1; me.cd = 3; startWork('cook', DISHES[v].sec, 0, v); me.work.done = () => { const q = farm.act({ a: 'cook', k: v }); if (q.err) return fail(q.err); SFX.build(); toast(t('t_cook', { k: t(v) })); openPanel('diner'); }; },
  sleep() { const r = farm.act({ a: 'sleep', on: true }); if (r.err) return fail(r.err); closePanel(); }, ride(v) { const r = farm.act({ a: 'ride', on: !!v }); if (r.err) return fail(r.err); stopJob(); closePanel(); },
  goto(v) { goTo(v); }, gotoPlot(v) { stopJob(); closePanel(); const p = PXY[+v]; me.path = route(p[0] + 4, p[1] + 3); },
  sound() { soundOn = !soundOn; store.set('mp.sound', soundOn); SFX.click(); }, lang() { LANG = LANG === 'ko' ? 'ja' : 'ko'; store.set('mp.lang', LANG); applyLang(); },
  leave() { stopJob(); farm.leave(); farm.net.close(); clearInterval(farm.timer); farm = null; V = null; closePanel(); $('#hud').hidden = $('#bar').hidden = true; $('#lobby').hidden = false; $('#btnEnter').disabled = false; setText('#lobbyMsg', ''); },
  backup() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(farm.S)], { type: 'application/json' })); a.download = 'farm-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  restore() { $('#file').click(); }, restoreOk() { farm.load(ui.confirm); ui.confirm = null; closePanel(); }, restoreNo() { ui.confirm = null; }
};
function add_text(s, c) { add({ k: 'text', txt: s, c, x: isoX(me.x, me.y), y: isoY(me.x, me.y) - 62, vy: -20, life: 1.5 }); }

/* ---------- 입력 ---------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b || b.disabled || !farm) return; FN[b.dataset.f](b.dataset.v); if (farm) { drawPanel(); hud(); } });
cv.addEventListener('pointerdown', e => {
  audio(); if (!farm || !V) return; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); if (ui.panel) { closePanel(); return; }
  e.preventDefault(); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { cv.setPointerCapture(e.pointerId); } catch (x) { }
  if (ptrs.size === 2 && !(joy && joy.drag && performance.now() - joy.t > 250)) { const [a, b] = [...ptrs.values()]; joy = null; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: ui.zoom }; return; }
  if (!joy && !pinch) joy = { id: e.pointerId, sx: e.clientX, sy: e.clientY, jx: 0, jy: 0, drag: false, t: performance.now() };
});
cv.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY;
  if (pinch) { if (ptrs.size > 1) { const [a, b] = [...ptrs.values()]; setZoom(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d); } return; }
  if (!joy || e.pointerId !== joy.id) return; const dx = p.x - joy.sx, dy = p.y - joy.sy, d = Math.hypot(dx, dy); if (d > 12) joy.drag = true;
  if (joy.drag) { const k = Math.min(1, d / 50) / (d || 1); joy.jx = dx * k; joy.jy = dy * k; }
});
function endPtr(e) {
  if (!ptrs.delete(e.pointerId)) return; if (pinch) { if (!ptrs.size) pinch = null; return; } if (!joy || e.pointerId !== joy.id) return;
  const j = joy; joy = null; if (!j.drag && e.type === 'pointerup') tapMap(j.sx, j.sy); else sendPos(true);
}
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
const dropJoy = () => { joy = pinch = null; ptrs.clear(); keys.clear(); };
cv.addEventListener('wheel', e => { e.preventDefault(); if (farm) setZoom(ui.zoom * Math.exp(-cl(e.deltaMode ? e.deltaY * 30 : e.deltaY, -200, 200) * 0.0016)); }, { passive: false });
function tapMap(cxp, cyp) {                           // 누르기로는 걷지 않아요. 가까운 칸·건물이면 일하거나 열고, 먼 칸은 정보만 보여요
  if (!farm || !V || !farm.ready || myP().sl || (me.work && me.work.done)) return; if (!farm.net.alive) return fail('net'); const px = (cxp - vw / 2) / cam.z + cam.x, py = (cyp - vh / 2) / cam.z + cam.y, [x, y] = unIso(px, py);
  for (const id in BLD) { const [a, b, w, h] = BLD[id]; const z = WALLH[id](V.up[id] || 0) * 0.8, up = (id === 'shop' || id === 'house' || V.up[id]) ? [0, z / 2, z] : [0]; if (up.some(q => { const [x, y] = unIso(px, py + q); return x >= a && x < a + w && y >= b && y < b + h; })) { if (rectDist(a, b, w, h) > 2) return toast(t('e_far')); stopJob(); return openPanel(id); } }
  const p = plotAt(x, y); if (p >= 0 && !V.plots[p]) { if (rectDist(PXY[p][0], PXY[p][1], PW + 2, PH + 2) > 2) return toast(t('e_far')); return openPanel('plot', p); }
  const i = tileOn(x, y); if (i < 0) { ui.sel = -1; return; } const [a, b] = tileXY(i); if (Math.hypot(a + 0.5 - me.x, b + 0.5 - me.y) > 2.2) { ui.sel = i; return; } tapTile(i);
}
addEventListener('keydown', e => { if (/INPUT/.test(e.target.tagName)) return; if (e.code === 'Escape') closePanel(); if (/^(Arrow|Key[WASD])/.test(e.code) && !e.ctrlKey && !e.metaKey) { keys.add(e.code); e.preventDefault(); } if (e.key === '+' || e.key === '=') setZoom(ui.zoom * 1.2); if (e.key === '-') setZoom(ui.zoom / 1.2); if (e.code === 'Space' && farm && V && !ui.panel && !e.repeat) { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); doNear(); hud(); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', dropJoy); addEventListener('resize', resize);
$('#bSeed').onclick = () => openPanel('seeds'); $('#bFert').onclick = () => openPanel('ferts'); $('#bEat').onclick = () => openPanel('eat'); $('#bGo').onclick = () => openPanel('go'); $('#bMenu').onclick = () => openPanel('menu');
$('#bChain').onclick = () => { ui.chain = !ui.chain; SFX.click(); hud(); }; $('#bAct').onclick = () => { audio(); doNear(); hud(); }; $('#bIn').onclick = () => setZoom(ui.zoom * 1.2); $('#bOut').onclick = () => setZoom(ui.zoom / 1.2); $('#pClose').onclick = closePanel; $('#bWake').onclick = () => { wake(); hud(); }; $('#bUnride').onclick = () => { FN.ride(''); hud(); };
$('#bChat').onclick = () => { ui.chat = !ui.chat; hud(); if (ui.chat) $('#chatIn').focus(); };
function chat() { const x = $('#chatIn').value.trim().slice(0, 60); if (!x || !farm) return; farm.net.send({ t: 'chat', x }); bubbles.set(me.sid, { x, t: performance.now() + 6000 }); $('#chatIn').value = ''; }
$('#chatSend').onclick = chat; $('#chatIn').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) chat(); };
$('#file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const s = cleanFarm(JSON.parse(await f.text())); if (!s) throw 0; ui.confirm = s; } catch (x) { toast(t('badFile')); } hud(); };

/* ---------- 들어가기 ---------- */
async function enter() {
  audio(); me.name = $('#inName').value.trim().slice(0, 10) || t('guest') + (Math.random() * 900 + 100 | 0); $('#inName').value = me.name; store.set('mp.name', me.name); store.set('mp.color', me.color);
  $('#btnEnter').disabled = true; setText('#lobbyMsg', t('entering')); const net = TEST ? new LocalNet(me.sid) : new MqttNet(me.sid), fm = new Farm(net, me);
  fm.hooks = {
    change() { V = fm.V; }, ev({ ev, pid, own }) { if (ev.a === 'buy') { SFX.build(); toast(t('t_buy', { n: nameOf(pid), k: t(ev.k) })); } if (ev.fin) { SFX.win(); setTimeout(() => toast(t('t_fin')), 2600); } if (!own) return; if (ev.a === 'sell') add_text(t('t_sell', { n: won(ev.sum) }), '#c98a10'); if (ev.a === 'egg') toast(t('t_egg', ev)); },
    err(e) { fail(e); }, joined(p) { if (fm.ready) { toast(t('t_join', { n: p.name })); sendPos(true); } }, left(p) { if (fm.ready) toast(t('t_left', { n: p.name })); }, chat(m) { bubbles.set(m.sid, { x: m.text, t: performance.now() + 6000 }); SFX.click(); }, restored() { toast(t('t_restored')); }, ready() { sendPos(true); }
  };
  try { await net.start(); if (!fm.since) await fm.sync(); } catch (e) { clearInterval(fm.timer); net.close(); $('#btnEnter').disabled = false; setText('#lobbyMsg', t('netFail')); return; }
  farm = fm; V = fm.V; const seeds = Object.keys(V.seeds); if (seeds.length && !V.seeds[ui.seed]) ui.seed = seeds[0]; $('#lobby').hidden = true; $('#hud').hidden = $('#bar').hidden = false; if (!store.get('mf.seen', 0)) { store.set('mf.seen', 1); openPanel('help'); } hud(); sendPos(true);
}
// 화면을 가리면(다른 앱으로 이동) 방장을 넘기고, 돌아오면 최신 상태를 다시 받아요
document.addEventListener('visibilitychange', () => { if (!farm) return; if (document.hidden) { stopJob(); farm.leave(); } else farm.sync(); });
addEventListener('pagehide', () => { if (farm) farm.leave(); });
(function boot() {
  const box = $('#swatches'), c = store.get('mp.color', ''); me.color = COLORS.includes(c) ? c : COLORS[Math.random() * COLORS.length | 0];
  const paint = () => box.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', COLORS[i] === me.color)); COLORS.forEach(c => { const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-label', c); b.onclick = () => { me.color = c; paint(); demo(); }; box.appendChild(b); }); paint();
  $('#inName').value = String(store.get('mp.name', '') || '').slice(0, 10); document.querySelectorAll('.langs button').forEach(b => b.onclick = () => { LANG = b.dataset.lang; store.set('mp.lang', LANG); applyLang(); });
  me.look = cl(store.get('mf.look', lookOf(me.pid)) | 0, 0, LOOKS - 1); $('#btnHair').onclick = () => { me.look = (me.look + 7) % LOOKS; store.set('mf.look', me.look); };
  $('#btnEnter').onclick = enter; resize(); applyLang(); setInterval(hud, 250); requestAnimationFrame(frame); demo(); setInterval(demo, 60);
  function demo() { if ($('#lobby').hidden) return; const mg = $('#mini').getContext('2d'); mg.setTransform(3.4, 0, 0, 3.4, 100, 178); mg.clearRect(-40, -60, 80, 70); drawFarmer(mg, { d: 0, color: me.color, look: me.look }, performance.now() / 1000); const c = $('#demo'), g = c.getContext('2d'), s = performance.now() / 1000; g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 320, 96); ['till', 'sow', 'water', 'harvest'].forEach((a, i) => { g.save(); g.translate(18 + i * 78, 84); g.scale(1.15, 1.15); const el = (s + i * 0.4) % 2, st = ['', 0, 1, 3][i]; g.save(); g.translate(28, 2); if (st !== '') g.drawImage(cropSprite(['radish', 'bean', 'tomato', 'corn'][i], st), -22, -42, 44, 46); g.restore(); drawFarmer(g, { d: 3, act: a, p: el / 2, el, color: COLORS[(COLORS.indexOf(me.color) + i) % 8], lv: 0, k: 'corn', look: i ? [0, 9, 14, 22][i] : me.look }, s); g.restore(); }); }
})();
if (TEST) window.FARM = { get farm() { return farm; }, get V() { return V; }, me, ui, FN, openPanel, goTo, tapTile, closePanel, get parts() { return parts; } };
