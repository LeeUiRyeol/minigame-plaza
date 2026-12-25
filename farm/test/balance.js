/* 두 달 분량이 맞는지 보는 모의 플레이: node farm/test/balance.js [인원] [하루 접속 분]
   하루 3번(9시, 14시, 21시) 나눠 접속해서, 급한 일부터 하고 살 수 있는 가장 싼 것부터 사는 농부. */
const R = require('../src/rules.js'), { MIN, T, SOIL, PN, PLOTS, CROPS } = R;
const N = +process.argv[2] || 2, PLAY = +process.argv[3] || 40, HR = 60 * MIN, D24 = 24 * HR, SES = [9, 14, 21], LEN = PLAY / 3 * MIN, MAXD = 200;
let now = 9 * HR, s = R.newFarm(now), log = [], lvl = -1;
const act = (a, pid = 'aaaa') => R.applyAct(s, a, pid, now);
act({ a: 'join', name: 'a' });
const nextLogin = t => { const d = Math.floor(t / D24) * D24; for (const h of [...SES, 33]) { if (t < d + h * HR) return d + h * HR; if (t <= d + h * HR + LEN) return t; } };
function finish(i, c) { let t = now, g = 0; const tile = [2, c, 0, 1, 0, s.tiles[i][T.F], 1], au = R.sprOn(s, i); while (g < 3) { t += R.phaseMs(s, i, tile, g); g++; if (!au || g === 3) t = nextLogin(t); } return t; }
function choose(i) {
  if (s.tiles[i][T.F] < 40) return 'bean';
  let b = 'radish', v = -1; for (const c in CROPS) { const C = CROPS[c]; if (!R.opened(s, c) || C.seed > s.money) continue; const r = (C.price * C.n - C.seed) / (finish(i, c) - now + 4 * MIN); if (r > v) { v = r; b = c; } } return b;
}
const spend = sec => { now += sec * 1000 / N; };          // N명이 나눠 하니 그만큼 빨리 지나가요
function shop() {
  for (;;) {
    const o = []; const k = s.plots.reduce((a, b) => a + b); if (k < PLOTS) o.push([R.PLOT_COST[k], { a: 'plot', p: s.plots.indexOf(0) }, 'plot']);
    for (let p = 0; p < PLOTS; p++) if (s.plots[p] && s.spr[p] < 3) o.push([R.sprCost(p, s.spr[p]), { a: 'spr', p }, 'spr']);
    for (const u in R.UPS) if (s.up[u] < R.UPS[u].cost.length && !(R.UPS[u].need && !s.up[R.UPS[u].need])) o.push([R.UPS[u].cost[s.up[u]], { a: 'up', k: u }, u]);
    if (!o.length) return true; o.sort((a, b) => a[0] - b[0]);
    const land = s.plots.reduce((a, b) => a + b) * PN, keep = Math.min(s.earned * 0.1, land * 100);
    if (s.money - keep < o[0][0]) return false; act(o[0][1]); const day = (now / D24).toFixed(1); log.push(day + ' ' + o[0][2]);
  }
}
let end = 0, seen = -1, busy = 0, idle = 0;
while (now < MAXD * D24 && !end) {
  const start = nextLogin(now); now = start; const stop = start + LEN;
  while (now < stop) {
    if (s.pl.aaaa.f = R.fatigue(s, 'aaaa', now), s.pl.aaaa.ft = now, s.pl.aaaa.f > 94) { spend(100 / [0.8, 1.2, 1.8][s.up.house] + 10); s.pl.aaaa.f = 0; s.pl.aaaa.ft = now; }
    let job = null; const pri = ['harvest', 'water', 'sow', 'till'], best = {};
    for (let i = 0; i < s.tiles.length; i++) if (s.plots[(i / PN) | 0]) { const t = R.tileAt(s, i, now); for (const a of pri) if (best[a] == null && R.canDo[a](t)) best[a] = i; }
    for (const a of pri) if (best[a] != null) { job = a; break; }
    if (job === 'harvest' && R.bagN(s.pl.aaaa) >= R.capOf(s, 'aaaa') || !job && R.bagN(s.pl.aaaa)) { spend(16); act({ a: 'sell' }); if (shop()) { end = now; break; } continue; }
    if (!job) { now += 20000; idle++; continue; }
    const i = best[job], m = { a: job, i };
    if (s.up.tractor && (job === 'till' || job === 'harvest' && s.up.tractor === 3)) s.rider = 'aaaa'; else s.rider = '';
    if (job === 'sow' || job === 'till' && s.rider && s.up.tractor > 1) { const c = m.c = choose(i); if ((s.seeds[c] || 0) < 4) { if (act({ a: 'seed', c, n: 4 }).err && !s.seeds[c]) { if (R.bagN(s.pl.aaaa)) { spend(16); act({ a: 'sell' }); } else now += 20000; continue; } } }
    spend(R.workSec(s, 'aaaa', job, now) + 0.8); const r = act(m); if (r.err) throw new Error(job + ' ' + r.err); busy++;
  }
  const d = Math.floor(now / D24); if (d !== seen && d % 5 === 0) { seen = d; const g = R.progress(s); console.log(`${d}일  누적 ${s.earned}  돈 ${s.money}  완성 ${g.a}/${g.b}`); }
  if (now >= stop) now = nextLogin(Math.max(now, stop + 1));
}
console.log(log.join(' | ')); console.log(end ? `풀세트 완성: ${(end / D24).toFixed(1)}일 (${N}명, 하루 ${PLAY}분씩)` : '끝내지 못함');
