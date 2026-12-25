/* =========================================================
   그림 — 전부 캔버스로 직접 그려요. 한 칸 = 48px.
   ========================================================= */
const TS = 48, TAU = Math.PI * 2, INK = '#3a2a1c';
const pathC = (g, pts) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
const disc = (g, x, y, r, c, ry) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry || r, 0, 0, TAU); g.fill(); };
const rr = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const line = (g, x0, y0, x1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
function leaf(g, x, y, len, ang, w, c) { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -w, len, 0); g.quadraticCurveTo(len * 0.5, w, 0, 0); g.fill(); g.strokeStyle = 'rgba(0,0,0,.13)'; g.lineWidth = 1; g.beginPath(); g.moveTo(1, 0); g.lineTo(len * 0.8, 0); g.stroke(); g.restore(); }
function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = v => cl(Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k), 0, 255); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }
const cache = new Map();
function sprite(key, w, h, draw) {                    // 자주 쓰는 그림은 2배 크기로 한 번만 그려 두고 재사용
  let s = cache.get(key); if (s) return s; if (cache.size > 500) cache.clear();
  s = document.createElement('canvas'); s.width = w * 2; s.height = h * 2; const g = s.getContext('2d'); g.scale(2, 2); draw(g); s.w = w; s.h = h; cache.set(key, s); return s;
}

/* ---------- 열매 (원점 = 가운데, 크기 s = 대략 지름) ---------- */
function drawFruit(g, k, s) {
  g.save(); g.scale(s / 24, s / 24); const G = '#3f9b3a', D = '#2c7a30';
  switch (k) {
    case 'radish': leaf(g, 0, -6, 11, -2, 4, G); leaf(g, 0, -6, 12, -1.5, 4, '#57b84a'); leaf(g, 0, -6, 11, -1, 4, G); g.fillStyle = '#e0457b'; g.beginPath(); g.moveTo(0, 13); g.bezierCurveTo(-3, 7, -9, 5, -8, -1); g.bezierCurveTo(-7, -8, 7, -8, 8, -1); g.bezierCurveTo(9, 5, 3, 7, 0, 13); g.fill(); g.fillStyle = '#fff4f6'; g.beginPath(); g.moveTo(0, 13); g.quadraticCurveTo(-3, 7, -6, 4.5); g.quadraticCurveTo(0, 7, 6, 4.5); g.quadraticCurveTo(3, 7, 0, 13); g.fill(); disc(g, -3.5, -2, 1.8, 'rgba(255,255,255,.55)', 2.6); break;
    case 'bean': g.rotate(-0.5); g.fillStyle = '#7cc04a'; g.beginPath(); g.moveTo(-12, -2); g.quadraticCurveTo(0, 9, 12, -3); g.quadraticCurveTo(10, 8, 0, 8.5); g.quadraticCurveTo(-10, 8, -12, -2); g.fill(); g.fillStyle = '#5a9a32'; g.beginPath(); g.moveTo(-12, -2); g.quadraticCurveTo(0, 5, 12, -3); g.quadraticCurveTo(0, 11, -12, -2); g.fill(); for (const x of [-6, 0, 6]) disc(g, x, 2.6 - Math.abs(x) * 0.12, 3.2, '#c9e88a'); break;
    case 'potato': g.rotate(-0.3); disc(g, 0, 0, 11, '#c99a5b', 8.2); disc(g, -2, -2, 8, '#dcb274', 5); for (const [x, y] of [[-5, 2], [3, -3], [6, 3], [0, 4]]) disc(g, x, y, 1.1, '#8f6733', 0.8); break;
    case 'tomato': disc(g, 0, 1, 10, '#e33d2e', 9.2); disc(g, 0, 3, 8, '#ef5442', 6); disc(g, -4, -2, 2, 'rgba(255,255,255,.6)', 2.8); for (let i = 0; i < 5; i++) leaf(g, 0, -7, 6.5, i * TAU / 5 - 1.57, 2, G); line(g, 0, -7, 1, -11, 2, D); break;
    case 'corn': g.rotate(0.35); g.fillStyle = '#ffd34a'; g.beginPath(); g.ellipse(0, -1, 5.6, 11.5, 0, 0, TAU); g.fill(); g.fillStyle = '#eeb42b'; for (let y = -9; y < 9; y += 3.2) for (let x = -3; x <= 3; x += 3) { g.beginPath(); g.arc(x + (Math.round(y) & 1), y, 0.9, 0, TAU); g.fill(); } leaf(g, -1, 12, 17, -1.95, 5, G); leaf(g, 1, 12, 17, -1.2, 5, '#6cc255'); break;
    case 'berry': g.fillStyle = '#ea3450'; g.beginPath(); g.moveTo(0, 12); g.bezierCurveTo(-7, 8, -11, 0, -8, -5); g.quadraticCurveTo(0, -9, 8, -5); g.bezierCurveTo(11, 0, 7, 8, 0, 12); g.fill(); g.fillStyle = '#ffe08a'; for (const [x, y] of [[-4, -1], [0, 1], [4, -1], [-2, 5], [2, 5], [0, 9]]) { g.beginPath(); g.ellipse(x, y, 0.8, 1.2, 0, 0, TAU); g.fill(); } for (let i = 0; i < 5; i++) leaf(g, 0, -6, 7, Math.PI + i * 0.785, 2, G); leaf(g, 0, -6, 6, -0.3, 2, G); leaf(g, 0, -6, 6, -2.8, 2, G); line(g, 0, -6, 0, -11, 2, D); break;
    case 'pumpkin': for (const [x, r, c] of [[-6, 6, '#e57a1c'], [6, 6, '#e57a1c'], [-3, 6, '#f18f2c'], [3, 6, '#f18f2c'], [0, 5, '#fba23f']]) disc(g, x, 2, r, c, 8.6); rr(g, -1.6, -11, 3.6, 6, 1.4, '#6a7d2e'); leaf(g, 1, -7, 9, -0.35, 3, G); break;
    case 'melon': disc(g, 0, 1, 11, '#3c9a45', 10); g.save(); g.beginPath(); g.ellipse(0, 1, 11, 10, 0, 0, TAU); g.clip(); g.strokeStyle = '#1f5f2b'; g.lineWidth = 2.4; for (const x of [-8, -3, 3, 8]) { g.beginPath(); g.moveTo(x * 0.3, -10); g.quadraticCurveTo(x * 1.7, 1, x * 0.3, 12); g.stroke(); } g.restore(); disc(g, -4, -4, 2.4, 'rgba(255,255,255,.4)', 1.6); line(g, 0, -9, 2, -12, 2, D); break;
    case 'grape': leaf(g, 0, -8, 9, -0.4, 4, G); leaf(g, 0, -8, 8, -2.7, 4, G); for (const [x, y] of [[-6, -4], [0, -5], [6, -4], [-3.4, 0], [3.4, 0], [0, 4.5], [-2.4, 7.5], [1.6, 9.5]]) { disc(g, x, y, 3.9, '#7a3fb5'); disc(g, x - 1.1, y - 1.2, 1.2, 'rgba(255,255,255,.5)'); } line(g, 0, -8, 0, -12, 2, '#6b5130'); break;
    case 'gold': disc(g, 0, 1, 11, '#f5b921', 10); disc(g, -1, 0, 9, '#ffd451', 7.6); g.strokeStyle = 'rgba(190,120,10,.55)'; g.lineWidth = 1; for (const x of [-7, 0, 7]) { g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(x * 1.6, 1, 0, 11); g.stroke(); } disc(g, -4, -3, 2.6, 'rgba(255,255,255,.75)', 1.7); line(g, 0, -9, 0, -12.5, 2.4, D); break;
    case 'egg': g.fillStyle = '#fff3df'; g.beginPath(); g.ellipse(0, 1, 7.4, 9.4, 0, 0, TAU); g.fill(); disc(g, 2, 4, 4.5, 'rgba(222,180,130,.28)', 4.5); disc(g, -2.4, -3, 1.8, '#fff', 2.6); break;
    case 'compost': case 'quick': case 'super': { const c = { compost: '#8a5f38', quick: '#3d8fd6', super: '#c04bd0' }[k]; g.fillStyle = c; g.beginPath(); g.moveTo(-8, -7); g.quadraticCurveTo(-12, 4, -9, 11); g.lineTo(9, 11); g.quadraticCurveTo(12, 4, 8, -7); g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-8, -8, 16, 3); leaf(g, 0, -8, 6, -1, 2.4, c); leaf(g, 0, -8, 6, -2.1, 2.4, c); rr(g, -6, -1, 12, 8, 3, '#fff6e0'); leaf(g, 0, 6, 6, -1, 2, G); leaf(g, 0, 6, 6, -2.1, 2, G); break; }
  }
  g.restore();
}
const DISH_EMO = { bakedPotato: '🍠', beanSoup: '🍲', stew: '🥘', cornSoup: '🥣', omelet: '🍳', cake: '🍰', pie: '🥧', punch: '🍧', juice: '🍷', feast: '🍱' };
const icons = {};
function icon(k, px) {                                // 메뉴에 쓰는 그림
  px = px || 28; if (DISH_EMO[k]) return `<span class="emo" style="font-size:${px * 0.85}px">${DISH_EMO[k]}</span>`;
  if (!icons[k]) { const c = document.createElement('canvas'); c.width = c.height = 84; const g = c.getContext('2d'); g.translate(42, 42); drawFruit(g, k, 72); icons[k] = c.toDataURL(); }
  return `<img class="ic" src="${icons[k]}" width="${px}" height="${px}" alt="">`;
}

/* ---------- 작물: 단계마다 다른 모습 (원점 = 칸 아래쪽 가운데) ---------- */
const PETAL = { radish: '#fff', bean: '#d9a7f0', potato: '#e6dcff', tomato: '#ffe14a', corn: '#f3d98a', berry: '#fff', pumpkin: '#ffa726', melon: '#ffe45c', grape: '#e8f5b0', gold: '#fff3a0' };
function flower(g, x, y, r, c) { for (let i = 0; i < 5; i++) disc(g, x + Math.cos(i * TAU / 5 - 1.57) * r, y + Math.sin(i * TAU / 5 - 1.57) * r, r * 0.8, c); disc(g, x, y, r * 0.65, '#f2a516'); }
function drawCrop(g, k, st) {
  const G = '#4aa63f', L = '#6cc255', D = '#2f8035', P = PETAL[k];
  if (st === 0) { for (const [x, y] of [[-12, -13], [0, -9], [12, -14], [-6, -24], [8, -25]]) { disc(g, x, y, 5.4, 'rgba(60,34,16,.35)', 3); disc(g, x, y - 1.4, 4.6, '#8a5a34', 2.8); disc(g, x, y - 2.4, 1.8, '#f0dca6', 1.3); } return; }
  if (st === 1) { for (const [x, y, s] of [[-11, -12, 1], [10, -14, 1.1], [0, -24, 0.9], [1, -7, 1]]) { disc(g, x, y + 1, 5, 'rgba(50,28,12,.3)', 2.2); line(g, x, y, x, y - 7 * s, 1.8, L); leaf(g, x, y - 6 * s, 8 * s, -0.55, 3, L); leaf(g, x, y - 6 * s, 8 * s, -2.6, 3, '#82d168'); } return; }
  const F = st === 3, fr = (x, y, s) => { g.save(); g.translate(x, y); drawFruit(g, k, s); g.restore(); };
  disc(g, 0, -8, 17, 'rgba(40,24,10,.25)', 6);
  switch (k) {
    case 'radish': case 'potato':
      for (const [x, y] of [[-11, -11], [11, -11], [0, -20]]) { if (F && k === 'radish') { disc(g, x, y + 1, 7, '#e0457b', 6); disc(g, x - 2, y - 1, 2, 'rgba(255,255,255,.5)'); } if (F && k === 'potato') { disc(g, x - 4, y + 4, 5.5, '#c99a5b', 4.4); disc(g, x + 4, y + 5, 5, '#dcb274', 4); } for (const a of [-0.5, -1.1, -1.57, -2, -2.65]) leaf(g, x, y - 3, F ? 16 : 13, a, 4, a < -1.6 ? G : L); if (!F) flower(g, x, y - 15, 2.8, P); } break;
    case 'bean': case 'tomato': {
      for (const x of [-10, 10]) { line(g, x, -6, x, -42, 2.4, '#b98a52'); line(g, x, -6, x + 2, -36, 2.2, D); for (const [y, a] of [[-12, -0.4], [-17, -2.7], [-23, -0.5], [-28, -2.6], [-34, -0.8], [-36, -2.3]]) leaf(g, x + 1, y, 12, a, 4.4, y % 2 ? G : L); }
      const at = [[-15, -16], [-5, -24], [5, -15], [15, -25], [-13, -33], [12, -36]]; for (const [x, y] of at) F ? (k === 'tomato' ? fr(x, y, 12) : fr(x, y + 2, 14)) : flower(g, x, y, 2.6, P); break;
    }
    case 'corn': for (const x of [-12, 1, 13]) { const y = x === 1 ? -10 : -5; line(g, x, y, x, y - 40, 3.2, G); for (const [dy, a] of [[-6, -0.7], [-12, -2.4], [-20, -0.8], [-27, -2.3]]) leaf(g, x, y + dy, 15, a, 3.4, dy % 4 ? G : L); if (F) fr(x + 3, y - 23, 17); for (const a of [-1, -1.57, -2.1]) line(g, x, y - 40, x + Math.cos(a) * 8, y - 40 + Math.sin(a) * 8, 1.8, F ? '#c79a45' : P); } break;
    case 'berry': for (const [x, y] of [[-11, -9], [11, -10], [0, -21]]) { for (let i = 0; i < 7; i++) leaf(g, x, y, 12, -0.1 - i * 0.49, 5, i % 2 ? G : L); if (F) { fr(x - 6, y + 1, 11); fr(x + 6, y, 11); fr(x, y - 6, 10); } else { flower(g, x - 4, y - 5, 2.6, P); flower(g, x + 5, y - 7, 2.6, P); } } break;
    case 'pumpkin': case 'melon': case 'gold':
      g.strokeStyle = D; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-19, -10); g.bezierCurveTo(-8, -32, 6, 0, 19, -26); g.stroke();
      for (const [x, y, a] of [[-17, -14, -2.2], [-10, -20, -0.9], [2, -14, 0.6], [12, -20, -1.9], [17, -26, -0.6], [-4, -16, -2.6]]) leaf(g, x, y, 15, a, 7, a < -1 ? G : L);
      if (F) { fr(-7, -13, 25); fr(11, -20, 21); if (k === 'gold') { g.fillStyle = '#fffbe0'; for (const [x, y] of [[-15, -25], [18, -31], [3, -28]]) { pathC(g, [[x, y - 5], [x + 1.3, y - 1.3], [x + 5, y], [x + 1.3, y + 1.3], [x, y + 5], [x - 1.3, y + 1.3], [x - 5, y], [x - 1.3, y - 1.3]]); g.fill(); } } }
      else { flower(g, -8, -18, 4, P); flower(g, 11, -21, 4, P); } break;
    case 'grape': line(g, -19, -4, -19, -44, 3, '#9a6d3c'); line(g, 19, -4, 19, -44, 3, '#9a6d3c'); line(g, -20, -40, 20, -40, 2.4, '#b98a52'); line(g, -20, -25, 20, -25, 2, '#b98a52'); g.strokeStyle = '#6b4a28'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -4); g.bezierCurveTo(-7, -18, 7, -26, 0, -40); g.stroke(); for (const [x, y, a] of [[-14, -40, 0.4], [-4, -41, -0.4], [8, -41, 0.5], [16, -38, 2.4], [-12, -26, -0.6], [9, -26, -2.4], [2, -30, 0.2]]) leaf(g, x, y, 13, a, 6.5, a > 0 ? G : L); if (F) { fr(-11, -27, 19); fr(3, -20, 19); fr(13, -29, 17); } else for (const [x, y] of [[-10, -28], [2, -22], [12, -30]]) flower(g, x, y, 2.6, P); break;
  }
}
const cropSprite = (k, st) => sprite('c' + k + st, 72, 76, g => { g.translate(36, 68); drawCrop(g, k, st); });

/* ---------- 흙 ---------- */
function soilSprite(s, wet, fert, v) {               // s: 0 갈지 않음, 1 간 땅 · fert 0~4: 척박할수록 허옇고 금이 가요
  return sprite(`s${s}${wet}${fert}${v}`, TS, TS, g => {
    const pal = [['#c9b08a', '#ab9069'], ['#bd9a6c', '#9d7a4e'], ['#ae8455', '#8b643a'], ['#9d7145', '#7a522d'], ['#8c5f38', '#6a4424']][fert], [a, b] = wet ? pal.map(c => shade(c, -0.33)) : pal;
    let seed = v * 97 + 5; const rnd = () => hash(seed++);
    g.fillStyle = a; g.fillRect(0, 0, TS, TS);
    if (s) { for (let y = 5; y < TS; y += 12) { g.fillStyle = b; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= TS; x += 8) g.lineTo(x, y + Math.sin(x * 0.4 + v + y) * 1.2); for (let x = TS; x >= 0; x -= 8) g.lineTo(x, y + 5 + Math.sin(x * 0.4 + y) * 1.2); g.fill(); g.fillStyle = 'rgba(255,240,210,.16)'; g.fillRect(0, y - 3, TS, 2); } }
    else { for (let i = 0; i < 9; i++) disc(g, rnd() * TS, rnd() * TS, 2 + rnd() * 3.5, b, 1.5 + rnd() * 2); for (let i = 0; i < 4; i++) { const x = 5 + rnd() * 38, y = 8 + rnd() * 36; line(g, x, y, x - 2, y - 5, 1.4, '#a89a4a'); line(g, x, y, x + 2, y - 5, 1.4, '#8f8a3c'); } }
    for (let i = 0; i < 5; i++) disc(g, rnd() * TS, rnd() * TS, 1 + rnd(), wet ? 'rgba(170,210,255,.25)' : 'rgba(255,245,220,.35)');
    if (fert === 0) { g.strokeStyle = 'rgba(90,62,34,.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(4, 12); g.lineTo(15, 18); g.lineTo(21, 30); g.lineTo(33, 33); g.moveTo(15, 18); g.lineTo(26, 9); g.moveTo(21, 30); g.lineTo(13, 42); g.moveTo(33, 33); g.lineTo(44, 25); g.stroke(); }
    g.strokeStyle = 'rgba(60,35,15,.22)'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, TS - 1, TS - 1);
  });
}

/* ---------- 농부: 원점 = 발 사이. 옆모습은 오른쪽을 보고 그린 뒤 뒤집어요 ---------- */
// f: { d:0아래 1위 2왼쪽 3오른쪽, mv, color, act, p:진행 0~1, el:지난 초, lv:도구 단계, k:대상 }
function drawFarmer(g, f, tm) {
  const act = f.act, side = act ? act !== 'cook' && act !== 'eat' : f.d > 1, skin = '#ffd3a8', skinD = '#eeb685', cloth = f.color, dark = shade(cloth, -0.25);
  const step = f.mv ? Math.sin(tm * 11) : 0, bob = f.mv ? Math.abs(Math.cos(tm * 11)) * 1.6 : Math.sin(tm * 2.4) * 0.5;
  disc(g, 0, 0, 12, 'rgba(30,20,10,.26)', 4.4);
  g.save(); if (side && f.d === 2) g.scale(-1, 1);
  let lean = 0, sq = 0, a1 = 0, a2 = 0;              // 몸 기울기, 웅크림, 앞팔·뒷팔 각도(0 = 아래, + = 앞으로)
  if (f.mv) { a1 = step * 0.7; a2 = -step * 0.7; }
  let hoe = 0;
  if (act === 'till') { const u = f.el / 0.65 % 1; hoe = u < 0.5 ? lerp(0.95, 2.75, 1 - Math.pow(1 - u / 0.5, 2)) : u < 0.68 ? lerp(2.75, 0.72, Math.pow((u - 0.5) / 0.18, 2)) : 0.72 + Math.sin((u - 0.68) * 30) * 0.05; a1 = hoe; a2 = hoe - 0.25; lean = u < 0.5 ? lerp(0.16, -0.12, u * 2) : 0.24; }
  if (act === 'sow') { const u = f.el / 0.34 % 1; a1 = u < 0.35 ? lerp(1.7, 0.15, u / 0.35) : lerp(0.15, 1.7, (u - 0.35) / 0.65); a2 = 0.5; lean = 0.1; }
  const pour = act === 'water' ? cl(Math.min(f.p / 0.15, (1 - f.p) / 0.12), 0, 1) : 0;
  if (act === 'water') { a1 = 1.15 + Math.sin(f.el * 9) * 0.05; a2 = 0.95; lean = 0.08 + pour * 0.08; }
  if (act === 'harvest') { const pull = cl((f.p - 0.72) / 0.28, 0, 1); sq = lerp(5, 0, pull); lean = lerp(0.55, -0.05, pull); a1 = lerp(1.25, 2.5, pull) + (pull ? 0 : Math.sin(f.el * 22) * 0.13); a2 = a1 - 0.2; }
  if (act === 'fert') { a1 = 1.35 + Math.sin(f.el * 20) * 0.09; a2 = 1.1; lean = 0.12; }
  if (act === 'eat') { a1 = a2 = 2.1 + Math.sin(f.el * 14) * 0.08; }
  // 다리
  const legY = -9 + sq * 0.6; for (const s of [-1, 1]) { const o = side ? step * s * 5 : 0, ly = side ? 0 : Math.max(0, step * s) * -3; line(g, side ? s * 1.5 : s * 4, legY - 2, (side ? s * 1.5 + o : s * 4), -3 + ly, 5.4, '#4a5f8c'); rr(g, (side ? s * 1.5 + o - 3 : s * 4 - 3.5), -4 + ly, side ? 8.5 : 7, 4.6, 2.2, '#6b4226'); }
  g.translate(0, legY + 1 - bob); g.rotate(lean);
  const sh = -13, arm = (ang, back) => { const len = 12.5, x = side ? (back ? 1.5 : -0.5) : 0, hx = x + Math.sin(ang) * len, hy = sh + Math.cos(ang) * len; line(g, x, sh, x + Math.sin(ang) * len * 0.55, sh + Math.cos(ang) * len * 0.55, 5.2, back ? dark : cloth); line(g, x + Math.sin(ang) * len * 0.5, sh + Math.cos(ang) * len * 0.5, hx, hy, 4, back ? skinD : skin); disc(g, hx, hy, 2.7, back ? skinD : skin); return [hx, hy]; };
  if (side) {
    arm(a2, true);
    rr(g, -6, -17, 12, 18, 5, cloth); rr(g, -6, -8, 12, 9.5, 3, '#4a5f8c'); line(g, 2, -15, 2, -7, 2.6, '#4a5f8c');
    head(g, true);
    if (act === 'sow') { rr(g, 0, -8, 8, 8, 3, '#d9b77a'); rr(g, 0, -8, 8, 2.5, 1, '#a87f45'); }
    const [hx, hy] = arm(a1);
    if (act === 'till') { g.save(); g.translate(hx, hy); g.rotate(1.57 - hoe + 0.12); line(g, -13, 0, 24, 0, 2.8, '#a8733f'); g.fillStyle = ['#8d8d94', '#b9c4cf', '#6fd0e8'][f.lv]; pathC(g, [[21, -2], [27, -2], [27, 11], [20, 12]]); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.stroke(); g.restore(); }
    if (act === 'water') { g.save(); g.translate(hx, hy + 2); g.rotate(pour * 0.62); const c = ['#7fa8b8', '#4f8fd0', '#e0a92c'][f.lv], k = 1 + f.lv * 0.12; g.scale(k, k); g.strokeStyle = shade(c, -0.25); g.lineWidth = 2; g.beginPath(); g.arc(1, 0, 6, Math.PI, 0); g.stroke(); rr(g, -6, -1, 13, 11, 2.4, c); rr(g, -6, 1.5, 13, 2, 0, shade(c, 0.35)); line(g, 6, 7, 15, -1, 3, c); line(g, 13.5, -4, 17.5, 1, 2.6, shade(c, -0.25)); g.restore(); }
    if (act === 'fert') { g.save(); g.translate(hx, hy); g.rotate(1.9); g.scale(0.8, 0.8); drawFruit(g, f.k || 'compost', 22); g.restore(); }
    if (act === 'harvest' && f.p > 0.72 && f.k) { g.save(); g.translate(hx + 1, hy - 7); drawFruit(g, f.k, 15); g.restore(); }
  } else {
    const up = f.d === 1 && !act; const hand = (s, ang) => { const x = s * 6.5, hy = sh + 11 - Math.max(0, ang) * 5; line(g, x, sh + 1, x + s * 1.6, hy, 4.8, cloth); disc(g, x + s * 1.6, hy + 1, 2.7, skin); };
    if (act !== 'cook' && act !== 'eat') { hand(-1, a1); hand(1, a2); }
    rr(g, -7.5, -17, 15, 18, 5.5, cloth); rr(g, -7.5, -8, 15, 9.5, 3, '#4a5f8c'); for (const s of [-1, 1]) line(g, s * 4, -15.5, s * 4, -7, 2.4, '#4a5f8c'); if (!up) rr(g, -3, -6, 6, 4.5, 1, '#3d5079');
    head(g, false, up);
    if (act === 'eat') { for (const s of [-1, 1]) line(g, s * 7, sh + 1, s * 2.6, -19 + Math.sin(f.el * 14), 4.4, cloth); g.save(); g.translate(0, -19 + Math.sin(f.el * 14)); if (DISH_EMO[f.k]) { g.font = '13px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText(DISH_EMO[f.k], 0, 4); } else drawFruit(g, f.k || 'radish', 13 * (1 - f.p * 0.5)); g.restore(); }
    if (act === 'cook') {                             // 프라이팬 뒤집기
      const u = f.el / 0.9 % 1, tilt = Math.sin(u * TAU) * 0.18, fy = u < 0.55 ? Math.sin(u / 0.55 * Math.PI) * 20 : 0; line(g, -7, sh + 1, -3, -5, 4.6, cloth); line(g, 7, sh + 1, 11, -6, 4.6, cloth); disc(g, 11, -5, 2.7, skin);
      g.save(); g.translate(14, -4); g.rotate(tilt); line(g, -3, 0, 6, 0, 2.6, '#5b4636'); g.fillStyle = '#3b3d44'; g.beginPath(); g.ellipse(15, 0, 10, 4, 0, 0, TAU); g.fill(); g.fillStyle = '#5a5d66'; g.beginPath(); g.ellipse(15, -1, 8.4, 2.8, 0, 0, TAU); g.fill(); g.restore();
      const it = Object.keys((DISHES[f.k] || DISHES.stew).need); it.forEach((q, i) => { g.save(); g.translate(26 + i * 6, -8 - fy - i * 2); g.rotate(u * TAU); drawFruit(g, q, 9); g.restore(); });
    }
  }
  g.restore();
  function head(g, sd, back) {
    const y = -24; g.fillStyle = '#5a3a22'; g.beginPath(); g.ellipse(sd ? -1.5 : 0, y - 1, 8.4, 8.4, 0, 0, TAU); g.fill();
    if (!back) { disc(g, sd ? 1.5 : 0, y + 1, 7.4, skin, 7); if (sd) { disc(g, 4.6, y + 1, 1.25, INK, 1.7); disc(g, 8.4, y + 2.6, 1.5, skin); disc(g, 3, y + 4, 1.7, 'rgba(240,120,100,.4)', 1.1); } else for (const s of [-1, 1]) { disc(g, s * 2.9, y + 1, 1.25, INK, act === 'eat' ? 0.6 : 1.7); disc(g, s * 5, y + 4, 1.6, 'rgba(240,120,100,.4)', 1.1); } }
    if (act === 'cook') { rr(g, -7, y - 11, 14, 7, 2, '#fff'); disc(g, -5, y - 12, 4.6, '#fff'); disc(g, 5, y - 12, 4.6, '#fff'); disc(g, 0, y - 14, 5.4, '#fff'); return; }
    disc(g, 0, y - 4.4, 12.6, '#d9a94e', 4.2); disc(g, 0, y - 5, 12, '#efc66d', 3.6); g.fillStyle = '#efc66d'; g.beginPath(); g.moveTo(-7, y - 5); g.quadraticCurveTo(-6, y - 14, 0, y - 14); g.quadraticCurveTo(6, y - 14, 7, y - 5); g.fill(); g.fillStyle = cloth; g.fillRect(-7, y - 7.6, 14, 2.6);
  }
}
// 물줄기가 나오는 곳, 괭이가 닿는 곳 (칸 기준 좌표를 게임에서 써요)
const SPOUT = { x: 27, y: -19 };

/* ---------- 수레와 경운기 ---------- */
function drawCart(g, lv, load, dir) {                 // load 0~1 · kinds는 heap에서
  const s = dir === 2 ? -1 : 1; g.save(); g.scale(s, 1); disc(g, 0, 0, 15 + lv * 2, 'rgba(30,20,10,.22)', 4.5); const wheel = (x, r) => { disc(g, x, -r, r, '#4b3524'); disc(g, x, -r, r * 0.62, '#a8794a'); line(g, x - r * 0.6, -r, x + r * 0.6, -r, 1.2, '#4b3524'); line(g, x, -r * 1.6, x, -r * 0.4, 1.2, '#4b3524'); };
  const heap = (x, y, w) => { if (load.n <= 0) return; const n = Math.min(12, Math.ceil(load.f * 12)); for (let i = 0; i < n; i++) { const row = i < 5 ? 0 : i < 9 ? 1 : 2, k = i - [0, 5, 9][row], m = [5, 4, 3][row]; g.save(); g.translate(x + (k - (m - 1) / 2) * w / 5, y - row * 5); drawFruit(g, load.k[i % load.k.length], 12); g.restore(); } };
  if (lv === 0) { heap(0, -11, 20); g.fillStyle = '#c08a4a'; g.beginPath(); g.moveTo(-12, -11); g.lineTo(12, -11); g.lineTo(9, 0); g.lineTo(-9, 0); g.fill(); g.strokeStyle = '#8f6230'; g.lineWidth = 1.2; for (const y of [-8, -4.5]) { g.beginPath(); g.moveTo(-11, y); g.lineTo(11, y); g.stroke(); } }
  else if (lv === 1) { heap(2, -17, 24); line(g, -8, -11, -20, -15, 2.6, '#8a5b30'); g.fillStyle = '#4f9d57'; pathC(g, [[-12, -17], [16, -17], [10, -6], [-7, -6]]); g.fill(); line(g, -6, -6, -8, 0, 2.4, '#5b4636'); wheel(9, 5); }
  else if (lv === 2) { heap(0, -20, 30); line(g, 14, -10, 25, -12, 2.6, '#8a5b30'); rr(g, -17, -20, 34, 12, 2, '#c48a4c'); for (const y of [-16, -12]) line(g, -16, y, 16, y, 1, '#8f6230'); wheel(-8, 6); wheel(9, 6); }
  else if (lv === 3) { heap(0, -25, 38); line(g, 18, -11, 29, -13, 3, '#6e4826'); rr(g, -22, -25, 44, 16, 2, '#a4632f'); for (const x of [-20, -8, 4, 16]) rr(g, x, -28, 3.4, 19, 1, '#7c4720'); wheel(-12, 7.5); wheel(12, 7.5); }
  else { heap(-5, -25, 34); rr(g, -24, -25, 36, 16, 3, '#2f86c9'); rr(g, -24, -20, 36, 3, 0, '#ffd43b'); rr(g, 13, -29, 13, 20, 3, '#1f6aa5'); rr(g, 16, -26, 8, 8, 2, '#cdeeff'); disc(g, 26, -11, 2, '#ffe88a'); wheel(-14, 7); wheel(16, 7); }
  g.restore();
}
function drawTractor(g, lv, d, tm, on) {              // 운전석에 사람이 앉아요. 원점 = 바닥 가운데
  const c = ['#d8402f', '#d8402f', '#2f7fd0', '#4aa03c'][lv], dk = shade(c, -0.28), j = on ? Math.sin(tm * 38) * 0.7 : 0; disc(g, 0, 0, 27, 'rgba(30,20,10,.28)', 8); g.save();
  const spin = (x, y, r, rot) => { disc(g, x, y, r, '#2b2b2f'); disc(g, x, y, r * 0.55, '#f1c232'); for (let i = 0; i < 6; i++) { const a = rot + i * TAU / 6; line(g, x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, x + Math.cos(a) * r, y + Math.sin(a) * r, 2.4, '#55555c'); } };
  if (d > 1) { if (d === 2) g.scale(-1, 1); const rot = on ? tm * 7 : 0; g.translate(0, j);
    line(g, -20, -8, -32, -6, 3, '#555'); for (const x of [-36, -30]) { line(g, x, -8, x - 2, 0, 2.6, '#9aa4ad'); } if (lv > 1) { rr(g, -39, -20, 14, 11, 2, '#e6b53c'); }
    rr(g, -4, -24, 28, 15, 4, c); rr(g, 18, -22, 7, 11, 2, dk); disc(g, 25, -18, 2.4, '#ffe88a'); line(g, 12, -24, 12, -35, 3, '#444'); rr(g, -20, -20, 18, 10, 3, dk);
    if (lv > 2) { rr(g, 26, -13, 7, 12, 3, '#e6b53c'); for (let i = 0; i < 4; i++) { const a = rot * 1.5 + i * 1.57; line(g, 35, -7, 35 + Math.cos(a) * 7, -7 + Math.sin(a) * 7, 2, '#c8463a'); } }
  } else { const s = d === 0 ? 1 : -1; g.translate(0, j); if (s > 0) { rr(g, -11, -26, 22, 18, 5, c); rr(g, -8, -20, 16, 10, 2, dk); for (const x of [-7, 7]) disc(g, x, -22, 2.4, '#ffe88a'); } else { rr(g, -13, -26, 26, 14, 4, dk); rr(g, -16, -9, 32, 4, 2, '#9aa4ad'); for (const x of [-13, -5, 5, 13]) line(g, x, -7, x, 1, 2.4, '#9aa4ad'); if (lv > 1) rr(g, -14, -20, 28, 10, 2, '#e6b53c'); } for (const x of [-18, 18]) { rr(g, x - 4.5, -20, 9, 20, 3.5, '#2b2b2f'); for (let i = 0; i < 4; i++) { const y = ((on ? tm * 26 : 0) * s + i * 5) % 20; g.fillStyle = '#55555c'; g.fillRect(x - 4, -20 + (y + 20) % 20, 8, 1.6); } } if (lv > 2 && s > 0) { rr(g, -24, -7, 48, 8, 4, '#e6b53c'); for (let i = 0; i < 6; i++) line(g, -20 + i * 8, -6, -18 + i * 8 + Math.sin(tm * 14 + i) * 2, 1, 2, '#c8463a'); } }
  g.restore();
}

/* ---------- 건물 (원점 = 왼쪽 아래, w×h칸) ---------- */
function roof(g, x, y, w, h, c, over) { over = over || 8; g.fillStyle = shade(c, -0.22); pathC(g, [[x - over, y + h], [x + w + over, y + h], [x + w - 10, y], [x + 10, y]]); g.fill(); g.save(); g.clip(); for (let r = 0; r < h; r += 11) { g.fillStyle = r / 11 % 2 ? c : shade(c, 0.1); for (let i = -1; i < w / 16 + 2; i++) { g.beginPath(); g.roundRect(x - over + i * 16 + (r / 11 % 2) * 8, y + r - 3, 15, 13, [0, 0, 6, 6]); g.fill(); } } g.restore(); pathC(g, [[x - over, y + h], [x + w + over, y + h], [x + w - 10, y], [x + 10, y]]); g.strokeStyle = 'rgba(50,25,10,.5)'; g.lineWidth = 2; g.stroke(); }
function windowAt(g, x, y, w, h, lit) { rr(g, x - 3, y - 3, w + 6, h + 6, 3, '#fff6e2'); rr(g, x, y, w, h, 1, lit ? '#ffd76a' : '#9fd4ee'); g.fillStyle = '#fff6e2'; g.fillRect(x + w / 2 - 1, y, 2, h); g.fillRect(x, y + h / 2 - 1, w, 2); }
function drawBuilding(g, id, W, lv, lit) {
  if (id === 'house') {
    const two = lv >= 2, H = two ? 128 : 84, wall = ['#f2dcb4', '#f7e6c4', '#fbeed4'][lv]; rr(g, 12, -H, W - 24, H, 3, wall); g.fillStyle = 'rgba(120,70,30,.16)'; for (let y = -H + 10; y < 0; y += 12) g.fillRect(12, y, W - 24, 1.5); g.fillStyle = '#b98a5a'; g.fillRect(12, -10, W - 24, 10);
    rr(g, W - 78, -H - 62, 18, 40, 2, '#a65a43'); rr(g, W - 81, -H - 65, 24, 7, 2, '#7f4030'); roof(g, 8, -H - 48, W - 16, 58, ['#c8553d', '#b8433a', '#3f6fae'][lv], 10);
    windowAt(g, 34, -56, 34, 26, lit); windowAt(g, W - 68, -56, 34, 26, lit); if (two) { windowAt(g, 34, -110, 34, 22, lit); windowAt(g, W - 68, -110, 34, 22, lit); windowAt(g, W / 2 - 17, -110, 34, 22, lit); }
    rr(g, W / 2 - 19, -52, 38, 52, [16, 16, 0, 0], '#7a4a28'); rr(g, W / 2 - 15, -48, 30, 48, [13, 13, 0, 0], '#a86a3a'); disc(g, W / 2 + 9, -22, 2.4, '#ffd43b'); if (lv > 0) for (const x of [34, W - 68]) { rr(g, x - 4, -27, 42, 8, 2, '#8a5b30'); for (let i = 0; i < 5; i++) flower(g, x + 1 + i * 8, -30, 2.4, ['#ff8fb0', '#ffe14a', '#fff'][i % 3]); }
  } else if (id === 'shop') {
    rr(g, 10, -84, W - 20, 84, 3, '#e8cf9c'); roof(g, 6, -132, W - 12, 52, '#4d9a5b'); for (let i = 0; i < 12; i++) { const w = (W - 20) / 12; g.fillStyle = i % 2 ? '#fff8ec' : '#e8593f'; g.beginPath(); g.roundRect(10 + i * w, -84, w, 24, [0, 0, 8, 8]); g.fill(); }
    rr(g, 24, -34, W - 120, 34, 3, '#a8703c'); rr(g, 20, -38, W - 112, 8, 3, '#c98d50'); ['tomato', 'corn', 'pumpkin', 'grape', 'radish'].forEach((k, i) => { g.save(); g.translate(40 + i * 29, -46); drawFruit(g, k, 20); g.restore(); });
    const mx = W - 60; disc(g, mx, -36, 13, '#6a4aa0', 16); disc(g, mx, -56, 10, '#ffd3a8'); g.fillStyle = '#f4f4f4'; g.beginPath(); g.ellipse(mx, -49, 7, 5, 0, 0, Math.PI); g.fill(); for (const s of [-1, 1]) disc(g, mx + s * 3.4, -57, 1.3, INK); disc(g, mx, -63, 13, '#3d2a66', 3.4); rr(g, mx - 8, -74, 16, 11, 3, '#3d2a66'); rr(g, W - 88, -24, 62, 24, 2, '#a8703c');
    rr(g, W / 2 - 34, -116, 68, 22, 5, '#fff6e0'); g.fillStyle = '#e0a01c'; for (const x of [-18, 0, 18]) disc(g, W / 2 + x, -105, 7, '#f2b52c'); for (const x of [-18, 0, 18]) disc(g, W / 2 + x, -105, 4, '#ffdf6b');
  } else if (id === 'diner') {
    rr(g, 10, -88, W - 20, 88, 3, '#f7e3d0'); g.fillStyle = '#c0523c'; g.fillRect(10, -30, W - 20, 30); for (let x = 16; x < W - 20; x += 16) { g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x, -30, 8, 30); } rr(g, 34, -150, 20, 34, 2, '#8c8f98'); roof(g, 6, -134, W - 12, 50, '#e0903a'); windowAt(g, 28, -74, 62, 34, lit); windowAt(g, W - 90, -74, 62, 34, lit); rr(g, W / 2 - 20, -58, 40, 58, 3, '#7a4a28'); rr(g, W / 2 - 14, -52, 28, 28, 3, lit ? '#ffd76a' : '#9fd4ee');
    disc(g, W / 2, -106, 21, '#fff'); disc(g, W / 2, -106, 14, '#f1ead9'); line(g, W / 2 - 5, -114, W / 2 - 5, -97, 2.6, '#7b8790'); line(g, W / 2 + 5, -114, W / 2 + 5, -97, 2.6, '#7b8790'); disc(g, W / 2 + 5, -112, 3, '#7b8790', 4);
  } else if (id === 'garage') {
    rr(g, 10, -92, W - 20, 92, 3, '#cfd6dc'); g.fillStyle = 'rgba(0,0,0,.07)'; for (let x = 18; x < W - 20; x += 14) g.fillRect(x, -92, 3, 92); roof(g, 6, -130, W - 12, 42, '#5b6d80'); rr(g, 34, -76, W - 68, 76, 4, '#3c444d'); for (let i = 0; i < 3; i++) rr(g, 38, -74 + i * 9, W - 76, 7, 1, '#9aa7b3'); rr(g, W / 2 - 26, -112, 52, 18, 4, '#ffd43b'); g.save(); g.translate(W / 2, -97); g.scale(0.36, 0.36); drawTractor(g, 1, 3, 0); g.restore();
  } else if (id === 'coop') {
    rr(g, 14, -66, 150, 66, 3, '#d9774f'); g.fillStyle = 'rgba(80,30,10,.16)'; for (let y = -58; y < 0; y += 10) g.fillRect(14, y, 150, 1.6); roof(g, 10, -104, 158, 42, '#f2e4c8'); rr(g, 34, -40, 26, 40, [13, 13, 0, 0], '#4b2a1a'); windowAt(g, 92, -46, 42, 24, lit); line(g, 47, 0, 47, 10, 14, '#a8794a');
    for (let x = 176; x <= W - 6; x += 18) line(g, x, -4, x, -26, 3.4, '#b98a52'); line(g, 172, -20, W - 6, -20, 2.6, '#cfa066'); line(g, 172, -11, W - 6, -11, 2.6, '#cfa066');
  }
}
function drawHen(g, t, dir, c) { g.save(); g.scale(dir, 1); const pk = Math.sin(t * 3) > 0.55 ? 1 : 0; disc(g, 0, 0, 8, 'rgba(30,20,10,.2)', 2.6); line(g, -1, -4, -2, 0, 1.4, '#e59a2a'); line(g, 2, -4, 2, 0, 1.4, '#e59a2a'); disc(g, 0, -8, 7.4, c, 5.8); leaf(g, -5, -9, 8, -2.4, 3.4, c); disc(g, 6, -14 + pk * 7, 3.8, c); disc(g, 6, -18 + pk * 7, 1.8, '#d8402f', 2.2); g.fillStyle = '#f0a020'; pathC(g, [[9, -15 + pk * 7], [13, -13.5 + pk * 7], [9, -12.4 + pk * 7]]); g.fill(); disc(g, 7, -14.6 + pk * 7, 0.8, INK); leaf(g, -2, -8, 7, 2.9, 2.4, 'rgba(0,0,0,.12)'); g.restore(); }
function drawTree(g, v) { disc(g, 0, 0, 20, 'rgba(30,40,10,.25)', 6); rr(g, -5, -22, 10, 23, 3, '#8a5b34'); const c = ['#4e9a3f', '#5aa845', '#458f45'][v % 3]; disc(g, -12, -30, 15, shade(c, -0.15)); disc(g, 12, -30, 15, shade(c, -0.15)); disc(g, 0, -44, 18, c); disc(g, 0, -29, 17, c); disc(g, -6, -50, 7, shade(c, 0.2)); if (v % 4 === 1) for (const [x, y] of [[-11, -34], [6, -40], [11, -26], [-3, -26]]) disc(g, x, y, 2.8, '#e8412c'); }
function drawSprinkler(g, lv, a) { disc(g, 0, 0, 6, 'rgba(20,20,20,.25)', 2.6); line(g, 0, 0, 0, -13, 3, lv > 2 ? '#d9a521' : '#7f8b95'); g.save(); g.translate(0, -14); const x = Math.cos(a) * 8, y = Math.sin(a) * 3; line(g, -x, -y, x, y, 3, lv > 2 ? '#ffd34a' : '#b9c4cf'); disc(g, 0, 0, 2.8, '#d8402f'); g.restore(); }
function fencePost(g, lv, n) {                       // n: 이어진 방향 비트 1오른쪽 2아래 (원점 = 칸 가운데)
  const c = ['#b98a52', '#fbf7ee', '#a9a59b'][lv], d = shade(c, -0.25);
  if (lv === 2) { if (n & 2) { rr(g, -6, -8, 12, TS + 8, 2, d); for (let y = -4; y < TS; y += 12) { disc(g, -1, y, 6, c, 5); disc(g, 2, y + 6, 5, shade(c, 0.18), 4); } } if (n & 1) { rr(g, 0, -8, TS, 16, 2, d); for (let x = 2; x < TS; x += 13) { disc(g, x + 4, -5, 7, c, 5); disc(g, x + 10, 2, 6.5, shade(c, 0.18), 5); } } rr(g, -8, -17, 16, 24, 3, d); rr(g, -8, -18, 16, 8, 3, shade(c, 0.2)); return; }
  if (n & 2) { line(g, 0, -8, 0, TS - 8, 3, d); line(g, 0, -11, 0, TS - 11, 3, c); }
  if (n & 1) for (const y of [-14, -5]) { line(g, 0, y + 1, TS, y + 1, 4, d); line(g, 0, y, TS, y, 3, c); if (lv === 1 && y === -5) for (const x of [12, 24, 36]) { rr(g, x - 3, -19, 6, 21, [3, 3, 0, 0], c); } }
  rr(g, -4, -20, 8, 24, 2, d); rr(g, -4, -21, 7, 23, [3, 3, 1, 1], c);
}
