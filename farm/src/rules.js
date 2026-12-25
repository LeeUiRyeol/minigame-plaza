/* =========================================================
   함께하는 농장 — 규칙 (화면·통신과 무관한 순수 계산)
   시간은 전부 실제 시각(ms) 기준이라, 아무도 접속하지 않아도 작물은 자라요.
   ========================================================= */
const MIN = 60000, DAY = 20 * MIN;                 // 게임 하루 = 실제 20분
const PLOTS = 8, PW = 6, PH = 4, PN = PW * PH;     // 밭 8곳, 한 곳 6×4칸
const SOIL = { REST: 0, TILLED: 1, PLANT: 2 };     // 갈지 않은 땅, 간 땅, 심은 땅

// grow: 심고 나서 열매까지(분) · drain: 수확 때 땅심 소모(콩은 음수 = 회복) · open: 누적 판매액이 이만큼이면 씨앗 판매 시작
const CROPS = {
  radish: { seed: 4, price: 5, n: 2, grow: 6, drain: 6, eat: 3, open: 0 },
  bean: { seed: 6, price: 4, n: 3, grow: 12, drain: -25, eat: 2, open: 0 },
  potato: { seed: 10, price: 8, n: 3, grow: 20, drain: 9, eat: 4, open: 150 },
  tomato: { seed: 18, price: 11, n: 4, grow: 40, drain: 11, eat: 5, open: 1000 },
  corn: { seed: 30, price: 26, n: 3, grow: 80, drain: 14, eat: 6, open: 4000 },
  berry: { seed: 50, price: 22, n: 6, grow: 120, drain: 12, eat: 6, open: 15000 },
  pumpkin: { seed: 90, price: 115, n: 2, grow: 240, drain: 16, eat: 9, open: 50000 },
  melon: { seed: 150, price: 205, n: 2, grow: 480, drain: 18, eat: 14, open: 150000 },
  grape: { seed: 230, price: 75, n: 8, grow: 720, drain: 15, eat: 8, open: 400000 },
  gold: { seed: 400, price: 520, n: 2, grow: 1200, drain: 24, eat: 20, open: 1000000 }
};
const PHASE = [0.3, 0.3, 0.4];                     // 씨앗→싹, 싹→꽃, 꽃→열매 비율
const EGG = { price: 25, every: 10 * MIN, cap: 24, eat: 6 };

const FERTS = {
  compost: { price: 25, soil: 30, speed: 1 },
  quick: { price: 60, soil: 0, speed: 0.7 },
  super: { price: 180, soil: 50, speed: 0.55 }
};
// rest: 피로 회복량 · buff: 일손이 빨라지는 시간(분) · price: 팔 때 값
const DISHES = {
  bakedPotato: { need: { potato: 2 }, rest: 25, price: 26, sec: 5 },
  beanSoup: { need: { bean: 3 }, rest: 22, price: 20, sec: 5 },
  stew: { need: { tomato: 2, potato: 1 }, rest: 35, price: 48, sec: 6 },
  cornSoup: { need: { corn: 2 }, rest: 45, price: 82, sec: 6 },
  omelet: { need: { egg: 2, tomato: 1 }, rest: 45, buff: 5, price: 98, sec: 6 },
  cake: { need: { berry: 4, egg: 2 }, rest: 65, buff: 8, price: 220, sec: 8 },
  pie: { need: { pumpkin: 1, egg: 1 }, rest: 75, buff: 8, price: 225, sec: 8 },
  punch: { need: { melon: 1, berry: 2 }, rest: 85, buff: 10, price: 400, sec: 8 },
  juice: { need: { grape: 4 }, rest: 70, buff: 12, price: 480, sec: 7 },
  feast: { need: { gold: 1, pumpkin: 1, egg: 2 }, rest: 100, buff: 20, price: 1100, sec: 10 }
};

/* ---------- 살 수 있는 것 (가격 = 단계별) ---------- */
const PLOT_COST = [0, 300, 2000, 9000, 35000, 100000, 220000, 400000];
const UPS = {
  hoe: { cost: [400, 12000] },
  can: { cost: [600, 18000] },
  cart: { cost: [250, 3000, 30000, 150000] },
  house: { cost: [2500, 90000] },
  fence: { cost: [1500, 60000] },
  coop: { cost: [8000] },
  diner: { cost: [5000] },
  garage: { cost: [80000] },
  tractor: { cost: [160000, 300000, 480000], need: 'garage' }
};
// 스프링클러는 밭마다 따로: 1단계 = 절반, 2단계 = 밭 전체, 3단계 = 전체 + 성장 20% 빠르게
const SPR_COST = [2500, 10000, 40000];
const sprCost = (p, lv) => Math.round(SPR_COST[lv] * (1 + p * 0.25) / 100) * 100;

const HOE_T = [2.6, 1.8, 1.1], HOE_F = [3, 2, 1.2];
const CART_CAP = [12, 30, 80, 200, 500], CART_T = [1.9, 1.7, 1.5, 1.2, 1];
const TIRE = { sow: 0.4, water: 0.5, harvest: 1, fert: 0.4, tractor: 0.6 };
const REST_IDLE = 0.03, REST_SLEEP = [0.8, 1.2, 1.8];   // 초당 피로 회복

const hash = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return ((n ^ n >>> 15) >>> 0) / 4294967296; };
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

/* ---------- 상태 ---------- */
// 칸: [흙 상태, 작물, 자람 단계(0 씨앗 1 싹 2 꽃 3 열매), 물 줬나, 이번 단계 끝나는 시각, 땅심, 비료 배속]
const T = { S: 0, C: 1, G: 2, W: 3, E: 4, F: 5, B: 6 };
const newTile = () => [0, '', 0, 0, 0, 70, 1];
function newFarm(now) {
  return {
    v: 1, rev: 0, t0: now, at: now, money: 60, earned: 0,
    plots: [1, 0, 0, 0, 0, 0, 0, 0], spr: Array(PLOTS).fill(0),
    up: { hoe: 0, can: 0, cart: 0, house: 0, fence: 0, coop: 0, diner: 0, garage: 0, tractor: 0 },
    seeds: { radish: 12 }, ferts: {}, store: {}, dishes: {}, egg: 0, rider: '', cnt: 0, doneAt: 0,
    pl: {}, tiles: Array.from({ length: PLOTS * PN }, newTile)
  };
}
// 남이 보낸(또는 저장돼 있던) 상태를 그대로 믿지 않고, 아는 항목만 골라 범위 안으로 맞춰요. 농장이 아니면 null.
function cleanFarm(o) {
  if (!o || typeof o !== 'object' || o.v !== 1 || !Array.isArray(o.tiles) || o.tiles.length !== PLOTS * PN) return null;
  const num = (v, a, b, d) => typeof v === 'number' && isFinite(v) ? cl(v, a, b) : d, big = 1e13;
  const int = (v, a, b, d) => Math.floor(num(v, a, b, d));
  const bag = (b, keys) => { const r = {}; if (b && typeof b === 'object') for (const k of keys) { const n = int(b[k], 0, 1e7, 0); if (n) r[k] = n; } return r; };
  const s = newFarm(int(o.t0, 1, big, 1)), goods = [...Object.keys(CROPS), 'egg'];
  for (const k of ['rev', 'at', 'earned', 'egg', 'cnt', 'doneAt']) s[k] = int(o[k], 0, big, 0);
  s.money = int(o.money, 0, 1e12, 0);
  for (let p = 0; p < PLOTS; p++) { s.plots[p] = p === 0 || (o.plots && o.plots[p]) ? 1 : 0; s.spr[p] = int(o.spr && o.spr[p], 0, 3, 0); }
  for (const k in s.up) s.up[k] = int(o.up && o.up[k], 0, UPS[k].cost.length, 0);
  s.seeds = bag(o.seeds, Object.keys(CROPS)); s.ferts = bag(o.ferts, Object.keys(FERTS)); s.store = bag(o.store, goods); s.dishes = bag(o.dishes, Object.keys(DISHES));
  s.rider = typeof o.rider === 'string' ? o.rider.slice(0, 16) : '';
  if (o.pl && typeof o.pl === 'object') for (const id of Object.keys(o.pl).slice(0, 200)) {
    const q = o.pl[id]; if (!/^[a-z0-9]{4,16}$/.test(id) || !q || typeof q !== 'object') continue;
    s.pl[id] = { name: String(q.name || '').slice(0, 10), f: num(q.f, 0, 100, 0), ft: int(q.ft, 0, big, 0), sl: q.sl ? 1 : 0, bf: int(q.bf, 0, big, 0), bag: bag(q.bag, goods), n: int(q.n, 0, big, 0) };
  }
  s.tiles = o.tiles.map(t => {
    if (!Array.isArray(t)) return newTile();
    let S = int(t[0], 0, 2, 0); const c = has(CROPS, t[1]) ? t[1] : ''; if (S === 2 && !c) S = 0;
    return S === 2 ? [2, c, int(t[2], 0, 3, 0), t[3] ? 1 : 0, int(t[4], 0, big, 0), num(t[5], 0, 100, 70), num(t[6], 0.5, 1, 1)] : [S, '', 0, 0, 0, num(t[5], 0, 100, 70), 1];
  });
  return s;
}

/* ---------- 조회 ---------- */
const plotOf = i => (i / PN) | 0;
const sprOn = (s, i) => { const l = s.spr[plotOf(i)]; return l >= 2 || (l === 1 && (i % PN) % PW < PW / 2); };
const phaseMs = (s, i, t, g) => CROPS[t[T.C]].grow * MIN * PHASE[g] * t[T.B] * (s.spr[plotOf(i)] === 3 ? 0.8 : 1) / (0.5 + 0.5 * Math.min(1, t[T.F] / 60));
// 지금 시각까지 자란 모습. 스프링클러가 있으면 단계가 바뀔 때마다 저절로 물을 줘요.
function tileAt(s, i, now) {
  const t = s.tiles[i]; if (t[T.S] !== SOIL.PLANT || t[T.G] === 3) return t;
  const auto = sprOn(s, i); if (!t[T.W] || t[T.E] > now) return t;
  const r = t.slice();
  while (r[T.G] < 3 && r[T.W] && r[T.E] <= now) { r[T.G]++; r[T.W] = 0; if (r[T.G] < 3 && auto) { r[T.W] = 1; r[T.E] += phaseMs(s, i, r, r[T.G]); } }
  return r;
}
const dayOf = (s, now) => Math.max(0, Math.floor((now - s.t0) / DAY));
const hourOf = (s, now) => (((now - s.t0) % DAY + DAY) % DAY / DAY * 24 + 7) % 24;     // 농장은 아침 7시에 시작
const isNight = h => h >= 20 || h < 6;
const priceOf = (s, k, now) => {                                                        // 상인이 부르는 값은 날마다 달라요
  const base = k === 'egg' ? EGG.price : has(CROPS, k) ? CROPS[k].price : DISHES[k].price;
  let h = 7; for (const ch of k) h = h * 31 + ch.charCodeAt(0) | 0;
  return Math.max(1, Math.round(base * (0.85 + 0.4 * hash(h + dayOf(s, now) * 977))));
};
const fatigue = (s, pid, now) => { const p = s.pl[pid]; if (!p) return 0; const r = p.sl ? REST_SLEEP[s.up.house] * (isNight(hourOf(s, now)) ? 1.5 : 1) : REST_IDLE; return cl(p.f - Math.max(0, now - p.ft) / 1000 * r, 0, 100); };
const bagN = p => { let n = 0; for (const k in p.bag) n += p.bag[k]; return n; };
const riding = (s, pid) => !!pid && s.rider === pid;
const capOf = (s, pid) => CART_CAP[s.up.cart] + (riding(s, pid) && s.up.tractor >= 3 ? 300 : 0);
const eggsAt = (s, now) => s.up.coop ? cl(Math.floor((now - s.egg) / EGG.every), 0, EGG.cap) : 0;
const opened = (s, c) => s.earned >= CROPS[c].open;
function progress(s) {
  let a = 0, b = 0; for (let p = 1; p < PLOTS; p++) a += s.plots[p]; b += PLOTS - 1;
  for (const l of s.spr) a += l; b += PLOTS * 3;
  for (const k in UPS) { a += s.up[k]; b += UPS[k].cost.length; }
  return { a, b };
}
// 한 번의 동작이 닿는 칸들
function areaOf(s, pid, act, i) {
  const base = i - i % PN, x = i % PN % PW, y = (i % PN / PW) | 0;
  if (riding(s, pid) && (act === 'till' || act === 'harvest')) return [0, 1, 2, 3].map(r => base + r * PW + x);
  const l = act === 'water' ? s.up.can : 0; if (!l) return [i];
  const out = []; for (let dy = l > 1 ? -1 : 0; dy <= (l > 1 ? 1 : 0); dy++) for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && x + dx < PW && y + dy >= 0 && y + dy < PH) out.push(base + (y + dy) * PW + x + dx);
  return out;
}
const canDo = {
  till: t => t[T.S] === SOIL.REST,
  sow: t => t[T.S] === SOIL.TILLED,
  water: t => t[T.S] === SOIL.PLANT && t[T.G] < 3 && !t[T.W],
  harvest: t => t[T.S] === SOIL.PLANT && t[T.G] === 3
};
// 걸리는 시간(초)
function workSec(s, pid, act, now) {
  const p = s.pl[pid], k = p && p.bf > now ? 0.75 : 1;
  if (riding(s, pid) && (act === 'till' || act === 'harvest')) return 1.8 * k;
  return k * (act === 'till' ? HOE_T[s.up.hoe] : act === 'harvest' ? CART_T[s.up.cart] : act === 'water' ? 1.5 : 1);
}

/* ---------- 행동 ---------- */
// 방장만 최종으로 적용하고, 다른 사람은 같은 함수로 미리 보기만 해요. 실패하면 이유를 돌려줘요.
function applyAct(s, a, pid, now) {
  const no = e => ({ err: e }), ok = ev => ({ ok: 1, ev: ev || null });
  if (a.a === 'join') {
    const p = s.pl[pid]; if (p) { p.name = String(a.name || '').slice(0, 10); return ok(); }
    const ids = Object.keys(s.pl); if (ids.length >= 200) { ids.sort((x, y) => s.pl[x].ft - s.pl[y].ft); delete s.pl[ids[0]]; }
    s.pl[pid] = { name: String(a.name || '').slice(0, 10), f: 0, ft: now, sl: 0, bf: 0, bag: {}, n: 0 }; return ok();
  }
  const p = s.pl[pid]; if (!p) return no('join');
  const f = fatigue(s, pid, now), tire = v => { p.f = cl(f + v, 0, 100); p.ft = now; };
  const pay = c => { if (s.money < c) return false; s.money -= c; return true; };
  const add = (b, k, n) => { b[k] = (b[k] || 0) + n; if (b[k] <= 0) delete b[k]; };
  const cnt = n => Number.isInteger(n) && n > 0 && n <= 999;

  switch (a.a) {
    case 'till': case 'sow': case 'water': case 'harvest': case 'fert': {
      if (!Number.isInteger(a.i) || a.i < 0 || a.i >= s.tiles.length || !s.plots[plotOf(a.i)]) return no('land');
      if (p.sl) return no('asleep'); if (f >= 99.5) return no('tired');
      const ride = riding(s, pid);
      if (a.a === 'fert') {
        if (!has(FERTS, a.k)) return no('bad'); if (!s.ferts[a.k]) return no('noFert');
        const F = FERTS[a.k], t = tileAt(s, a.i, now).slice(), grow = t[T.S] === SOIL.PLANT && t[T.G] < 3;
        const fast = F.speed < 1 && grow && t[T.B] === 1, soil = F.soil && t[T.F] < 100;
        if (!fast && !soil) return no(F.soil ? 'soilFull' : grow ? 'fertOnce' : 'fertGrow');
        if (soil) t[T.F] = Math.min(100, t[T.F] + F.soil);
        if (fast) { t[T.B] = F.speed; if (t[T.W]) t[T.E] = now + (t[T.E] - now) * F.speed; }
        s.tiles[a.i] = t; add(s.ferts, a.k, -1); tire(TIRE.fert); p.n++; return ok({ a: 'fert', i: a.i });
      }
      if (ride && a.a === 'harvest' && s.up.tractor < 3) return no('rideHarvest');
      if (a.a === 'sow' && (!has(CROPS, a.c) || !s.seeds[a.c])) return no('noSeed');
      const got = {}; let done = 0, full = false;
      for (const i of areaOf(s, pid, a.a, a.i)) {
        const t = tileAt(s, i, now).slice(); if (!canDo[a.a](t)) continue;
        if (a.a === 'till') { t[T.S] = SOIL.TILLED; }
        if (a.a === 'sow' || (a.a === 'till' && ride && s.up.tractor >= 2 && has(CROPS, a.c) && s.seeds[a.c])) {
          add(s.seeds, a.c, -1); t[T.S] = SOIL.PLANT; t[T.C] = a.c; t[T.G] = 0; t[T.W] = 0; t[T.E] = 0; t[T.B] = 1;
          if (sprOn(s, i)) { t[T.W] = 1; t[T.E] = now + phaseMs(s, i, t, 0); }
        } else if (a.a === 'water') { t[T.W] = 1; t[T.E] = now + phaseMs(s, i, t, t[T.G]); }
        else if (a.a === 'harvest') {
          const C = CROPS[t[T.C]], room = capOf(s, pid) - bagN(p); if (room <= 0) { full = true; break; }
          let n = C.n * (0.6 + 0.4 * Math.min(1, t[T.F] / 50)); n = Math.max(1, Math.floor(n + hash(i * 131 + Math.floor(t[T.E] / 1000))));
          n = Math.min(n, room); add(p.bag, t[T.C], n); got[t[T.C]] = (got[t[T.C]] || 0) + n;
          t[T.F] = cl(t[T.F] - C.drain, 0, 100); t[T.S] = SOIL.REST; t[T.C] = ''; t[T.G] = 0; t[T.W] = 0; t[T.E] = 0; t[T.B] = 1; s.cnt++;
        }
        s.tiles[i] = t; done++;
      }
      if (!done) return no(full ? 'full' : 'late');
      tire(ride ? TIRE.tractor : a.a === 'till' ? HOE_F[s.up.hoe] : TIRE[a.a]); p.n += done;
      return ok({ a: a.a, i: a.i, got });
    }
    case 'seed': {
      if (!has(CROPS, a.c) || !cnt(a.n)) return no('bad'); if (!opened(s, a.c)) return no('locked');
      if (!pay(CROPS[a.c].seed * a.n)) return no('money'); add(s.seeds, a.c, a.n); return ok();
    }
    case 'buyFert': if (!has(FERTS, a.k) || !cnt(a.n)) return no('bad'); if (!pay(FERTS[a.k].price * a.n)) return no('money'); add(s.ferts, a.k, a.n); return ok();
    case 'sell': {
      let sum = 0; for (const k of a.k ? [a.k] : Object.keys(p.bag)) if (has(p.bag, k)) { sum += p.bag[k] * priceOf(s, k, now); delete p.bag[k]; }
      if (!sum) return no('empty'); s.money += sum; s.earned += sum; return ok({ a: 'sell', sum });
    }
    case 'sellDish': { if (!has(s.dishes, a.k)) return no('empty'); const sum = priceOf(s, a.k, now); add(s.dishes, a.k, -1); s.money += sum; s.earned += sum; return ok({ a: 'sell', sum }); }
    case 'plot': {
      if (!Number.isInteger(a.p) || a.p < 1 || a.p >= PLOTS || s.plots[a.p]) return no('bad');
      if (!pay(PLOT_COST[s.plots.reduce((x, y) => x + y, 0)])) return no('money'); s.plots[a.p] = 1; return fin({ a: 'buy', k: 'plot' });
    }
    case 'spr': {
      if (!Number.isInteger(a.p) || !s.plots[a.p] || s.spr[a.p] >= 3) return no('bad');
      if (!pay(sprCost(a.p, s.spr[a.p]))) return no('money');
      for (let i = a.p * PN; i < (a.p + 1) * PN; i++) s.tiles[i] = tileAt(s, i, now);
      s.spr[a.p]++;
      for (let i = a.p * PN; i < (a.p + 1) * PN; i++) if (canDo.water(s.tiles[i]) && sprOn(s, i)) { const t = s.tiles[i].slice(); t[T.W] = 1; t[T.E] = now + phaseMs(s, i, t, t[T.G]); s.tiles[i] = t; }
      return fin({ a: 'buy', k: 'spr' });
    }
    case 'up': {
      if (!has(UPS, a.k)) return no('bad'); const U = UPS[a.k], l = s.up[a.k]; if (l >= U.cost.length) return no('bad');
      if (U.need && !s.up[U.need]) return no('needGarage'); if (!pay(U.cost[l])) return no('money');
      if (a.k === 'house') for (const id in s.pl) { s.pl[id].f = fatigue(s, id, now); s.pl[id].ft = now; }
      s.up[a.k]++; if (a.k === 'coop') s.egg = now; return fin({ a: 'buy', k: a.k });
    }
    case 'store': { let n = 0; for (const k in p.bag) { add(s.store, k, p.bag[k]); n += p.bag[k]; } if (!n) return no('empty'); p.bag = {}; return ok(); }
    case 'take': { const n = Math.min(s.store[a.k] || 0, capOf(s, pid) - bagN(p)); if (!has(s.store, a.k)) return no('empty'); if (n <= 0) return no('full'); add(s.store, a.k, -n); add(p.bag, a.k, n); return ok(); }
    case 'eat': {
      if (p.sl) return no('asleep');
      if (has(DISHES, a.k)) { if (!s.dishes[a.k]) return no('empty'); add(s.dishes, a.k, -1); const D = DISHES[a.k]; tire(-D.rest); if (D.buff) p.bf = Math.max(p.bf, now + D.buff * MIN); return ok({ a: 'eat' }); }
      const from = has(p.bag, a.k) ? p.bag : has(s.store, a.k) ? s.store : null; if (!from) return no('empty');
      add(from, a.k, -1); tire(-(a.k === 'egg' ? EGG.eat : CROPS[a.k].eat)); return ok({ a: 'eat' });
    }
    case 'cook': {
      if (!s.up.diner) return no('bad'); if (!has(DISHES, a.k)) return no('bad'); const N = DISHES[a.k].need;
      for (const k in N) if ((p.bag[k] || 0) + (s.store[k] || 0) < N[k]) return no('needFood');
      for (const k in N) { const x = Math.min(N[k], p.bag[k] || 0); if (x) add(p.bag, k, -x); if (N[k] > x) add(s.store, k, x - N[k]); }
      add(s.dishes, a.k, 1); return ok({ a: 'cook', k: a.k });
    }
    case 'sleep': tire(0); p.sl = a.on ? 1 : 0; if (a.on && riding(s, pid)) s.rider = ''; return ok();
    case 'ride': {
      if (!a.on) { if (riding(s, pid)) s.rider = ''; return ok(); }
      if (!s.up.tractor) return no('bad'); if (s.rider && s.rider !== pid) return no('rideBusy'); s.rider = pid; return ok();
    }
    case 'egg': {
      const n = eggsAt(s, now); if (!n) return no('noEgg'); s.egg = n === EGG.cap ? now : s.egg + n * EGG.every;
      add(s.store, 'egg', n); const m = Math.floor(n / 4); if (m) add(s.ferts, 'compost', m); return ok({ a: 'egg', n, m });
    }
  }
  return no('bad');
  function fin(ev) { const g = progress(s); if (g.a === g.b && !s.doneAt) { s.doneAt = now; ev.fin = 1; } return ok(ev); }
}

/* ---------- 바뀐 부분만 보내기 ---------- */
function diffFarm(a, b) {
  const d = {}; for (const k in b) if (k !== 'tiles' && k !== 'pl' && JSON.stringify(a[k]) !== JSON.stringify(b[k])) d[k] = b[k];
  const ti = {}, pl = {}; let x = 0, y = 0;
  b.tiles.forEach((t, i) => { if (t !== a.tiles[i] && JSON.stringify(t) !== JSON.stringify(a.tiles[i])) { ti[i] = t; x++; } });
  for (const k in b.pl) if (JSON.stringify(a.pl[k]) !== JSON.stringify(b.pl[k])) { pl[k] = b.pl[k]; y++; }
  if (x) d.ti = ti; if (y) d.pq = pl; return d;
}
function patchFarm(s, d) {
  const o = Object.assign({}, s, { tiles: s.tiles.slice(), pl: Object.assign({}, s.pl) });
  for (const k in d) if (k !== 'ti' && k !== 'pq' && has(o, k) && k !== 'tiles' && k !== 'pl') o[k] = d[k];
  if (d.ti) for (const i in d.ti) if (o.tiles[i]) o.tiles[i] = d.ti[i];
  if (d.pq) Object.assign(o.pl, d.pq);
  return cleanFarm(o);
}
if (typeof module !== 'undefined') module.exports = { MIN, DAY, PLOTS, PW, PH, PN, CROPS, FERTS, DISHES, UPS, PLOT_COST, sprCost, T, SOIL, newFarm, cleanFarm, applyAct, tileAt, canDo, areaOf, workSec, fatigue, capOf, bagN, opened, progress, sprOn, phaseMs, priceOf, eggsAt, diffFarm, patchFarm, dayOf, hourOf, riding, PHASE };
