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
// f: { d:0아래 1위 2왼쪽 3오른쪽, mv, color, act, p:진행 0~1, el:지난 초, lv:도구 단계, k:대상, look:머리 모양 번호, tired }
const HAIR = ['#6b4226', '#3b2a2a', '#c97b3d', '#8a4a34', '#e0ad55', '#57406b'], LOOKS = 24;
const lookOf = pid => { let h = 7; for (const c of String(pid)) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return Math.floor(hash(h) * LOOKS); };
function drawFarmer(g, f, tm) {
  const act = f.act, side = act ? act !== 'cook' && act !== 'eat' : f.d > 1, up = f.d === 1 && !act, skin = '#ffe0c2', skinD = '#f6c9a3', cloth = f.color, dark = shade(cloth, -0.2), OUT = '#6a4430', jean = '#6f8fd0';
  const look = f.look || 0, hair = HAIR[look % 6], hairD = shade(hair, -0.18), style = (look / 6 | 0) % 4;         // 0 짧은 머리, 1 단발, 2 양 갈래, 3 묶은 머리
  const step = f.mv ? Math.sin(tm * 12) : 0, bob = f.mv ? Math.abs(Math.cos(tm * 12)) * 2.4 : 0, breathe = f.mv || act ? 0 : Math.sin(tm * 2.6) * 0.022;
  const ink = (w, c) => { g.strokeStyle = c || OUT; g.lineWidth = w || 1.3; g.lineJoin = g.lineCap = 'round'; g.stroke(); };
  const blob = (x, y, rx, ry, c, rot) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU); g.fill(); ink(); };
  const limb = (x0, y0, x1, y1, w, c) => { line(g, x0, y0, x1, y1, w + 2.4, OUT); line(g, x0, y0, x1, y1, w, c); };
  disc(g, 0, 0, 12, 'rgba(30,20,10,.24)', 4.4);
  g.save(); g.scale(side && f.d === 2 ? -1.15 : 1.15, 1.15);
  let lean = 0, sq = 0, a1 = 0.25, a2 = 0.1, hoe = 0;                                                             // 몸 기울기, 웅크림, 앞팔·뒷팔 각도(0 = 아래, + = 앞으로)
  if (f.mv) { a1 = step * 0.8; a2 = -step * 0.8; }
  if (act === 'till') { const u = f.el / 0.65 % 1; hoe = u < 0.5 ? lerp(0.95, 2.75, 1 - Math.pow(1 - u / 0.5, 2)) : u < 0.68 ? lerp(2.75, 0.72, Math.pow((u - 0.5) / 0.18, 2)) : 0.72 + Math.sin((u - 0.68) * 30) * 0.05; a1 = hoe; a2 = hoe - 0.25; lean = u < 0.5 ? lerp(0.12, -0.12, u * 2) : 0.18; sq = u < 0.5 ? 0 : 1.5; }
  if (act === 'sow') { const u = f.el / 0.34 % 1; a1 = u < 0.35 ? lerp(1.7, 0.15, u / 0.35) : lerp(0.15, 1.7, (u - 0.35) / 0.65); a2 = 0.5; lean = 0.08; }
  const pour = act === 'water' ? cl(Math.min(f.p / 0.15, (1 - f.p) / 0.12), 0, 1) : 0;
  if (act === 'water') { a1 = 1.65 + Math.sin(f.el * 9) * 0.05; a2 = 1.35; lean = 0.05 + pour * 0.07; }
  const pull = act === 'harvest' ? cl((f.p - 0.72) / 0.28, 0, 1) : 0;
  if (act === 'harvest') { sq = lerp(3, 0, pull); lean = lerp(0.38, -0.06, pull); a1 = lerp(1.2, 2.7, pull) + (pull ? 0 : Math.sin(f.el * 22) * 0.14); a2 = a1 - 0.2; bobUp(); }
  if (act === 'fert') { a1 = 1.4 + Math.sin(f.el * 20) * 0.09; a2 = 1.1; lean = 0.08; }
  function bobUp() { if (pull > 0) sq = -Math.sin(pull * Math.PI) * 4; }                                           // 뽑으면서 폴짝
  const hip = -6 + Math.max(0, sq), jump = bob + Math.max(0, -sq);
  // 다리와 장화
  for (const q of [-1, 1]) { const o = side ? step * q * 4.6 : 0, lift = side ? Math.max(0, step * q) * 1.6 : Math.max(0, step * q) * 3.4, x = q * (side ? 2.6 : 3.8); limb(x, hip - 1, x + o, -4 - lift - Math.max(0, -sq), 5, jean); g.fillStyle = '#b5653a'; g.beginPath(); g.roundRect(x + o - (side ? 3.4 : 4), -5.6 - lift - Math.max(0, -sq), side ? 8.6 : 8, 6, 2.8); g.fill(); ink(); }
  g.translate(0, hip - jump); g.rotate(lean); g.scale(1 - breathe, 1 + breathe);
  const sh = -8.5, arm = (ang, back) => { const len = 9.4, x = back ? 3 : -0.5, hx = x + Math.sin(ang) * len, hy = sh + Math.cos(ang) * len; limb(x, sh, lerp(x, hx, 0.62), lerp(sh, hy, 0.62), 5, back ? dark : cloth); blob(hx, hy, 3.1, 3.1, back ? skinD : skin); return [hx, hy]; };
  const body = () => { g.fillStyle = cloth; g.beginPath(); g.moveTo(-5.6, -12); g.quadraticCurveTo(-9, -4, -7.6, 0.5); g.quadraticCurveTo(0, 3.4, 7.6, 0.5); g.quadraticCurveTo(9, -4, 5.6, -12); g.closePath(); g.fill(); g.save(); g.clip(); g.fillStyle = jean; g.fillRect(-10, -4.4, 20, 10); if (!up) { const x = side ? 1.6 : 0; rr(g, x - 4.4, -8.8, 8.8, 7, 2, jean); rr(g, x - 2.2, -6.6, 4.4, 3.4, 1.3, shade(jean, 0.3)); } for (const q of [-1, 1]) line(g, q * 4 + (side ? 1.2 : 0), -13, q * 3.6 + (side ? 1.2 : 0), -6, 2.2, jean); g.restore(); g.beginPath(); g.moveTo(-5.6, -12); g.quadraticCurveTo(-9, -4, -7.6, 0.5); g.quadraticCurveTo(0, 3.4, 7.6, 0.5); g.quadraticCurveTo(9, -4, 5.6, -12); ink(); };
  if (side) {
    arm(a2, true); body(); head();
    if (act === 'sow') { g.fillStyle = '#e6c78c'; g.beginPath(); g.roundRect(1, -5, 8.5, 8, 3.4); g.fill(); ink(); line(g, 2.4, -3.4, 8, -3.4, 1.4, '#a87f45'); }
    const [hx, hy] = arm(a1);
    if (act === 'till') { g.save(); g.translate(hx, hy); g.rotate(1.57 - hoe + 0.12); line(g, -11, 0, 23, 0, 4.6, OUT); line(g, -11, 0, 23, 0, 2.6, '#cf9455'); g.fillStyle = ['#a4a8b2', '#c6d3df', '#7fe0f2'][f.lv]; g.beginPath(); g.roundRect(20, -2.6, 7.4, 14.5, 2.4); g.fill(); ink(); g.restore(); blob(hx, hy, 3.1, 3.1, skin); }
    if (act === 'water') { g.save(); g.translate(hx, hy + 2); g.rotate(pour * 0.42); const c = ['#8cc3d6', '#5c9fe6', '#f2bd3d'][f.lv], k = 1 + f.lv * 0.12; g.scale(k, k); g.beginPath(); g.arc(1, 0, 6, Math.PI, 0); ink(3.4); g.beginPath(); g.arc(1, 0, 6, Math.PI, 0); ink(1.6, shade(c, -0.1)); limb(6, 7, 14.5, -1, 2.6, c); g.fillStyle = c; g.beginPath(); g.roundRect(-6, -1, 13, 11.5, 3.6); g.fill(); ink(); rr(g, -4, 1.4, 3, 6, 1.5, 'rgba(255,255,255,.55)'); limb(13.4, -4, 17.2, 1, 2, shade(c, -0.12)); g.restore(); blob(hx, hy, 3.1, 3.1, skin); }
    if (act === 'fert') { g.save(); g.translate(hx, hy); g.rotate(1.9); g.scale(0.8, 0.8); drawFruit(g, f.k || 'compost', 22); g.restore(); }
    if (act === 'harvest' && pull > 0 && f.k) { g.save(); g.translate(hx + 1, hy - 8); drawFruit(g, f.k, 17); g.restore(); }
  } else {
    if (act !== 'cook' && act !== 'eat') for (const [q, a] of [[-1, a1], [1, a2]]) { const hy = -0.6 - Math.max(0, f.mv ? a : 0) * 4; limb(q * 5.6, sh, q * 8.6, hy - 2, 4.6, cloth); blob(q * 9, hy, 2.9, 2.9, skin); }
    body(); head();
    if (act === 'eat') { const y = -13.6 + Math.sin(f.el * 14); for (const q of [-1, 1]) { limb(q * 6, sh, q * 5, -10.5, 4.4, cloth); blob(q * 3.8, y + 1, 2.9, 2.9, skin); } g.save(); g.translate(0, y - 0.5); if (DISH_EMO[f.k]) { g.font = '13px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText(DISH_EMO[f.k], 0, 4); } else drawFruit(g, f.k || 'radish', 13 * (1 - f.p * 0.5)); g.restore(); }
    if (act === 'cook') {                             // 프라이팬 뒤집기
      const u = f.el / 0.9 % 1, tilt = Math.sin(u * TAU) * 0.18, fy = u < 0.55 ? Math.sin(u / 0.55 * Math.PI) * 20 : 0; limb(-6, sh, -8.6, -3, 4.4, cloth); blob(-8.8, -1.6, 2.9, 2.9, skin); limb(6, sh, 9.6, -4, 4.4, cloth);
      g.save(); g.translate(13, -3); g.rotate(tilt); limb(-3, 0, 6, 0, 2.4, '#8a6a4c'); blob(15, 0, 10.4, 4.4, '#3f424b'); disc(g, 15, -1, 8.4, '#666a75', 2.8); g.restore(); blob(10.6, -3, 2.9, 2.9, skin);
      const it = Object.keys((DISHES[f.k] || DISHES.stew).need); it.forEach((q, i) => { g.save(); g.translate(25 + i * 6, -7 - fy - i * 2); g.rotate(u * TAU); drawFruit(g, q, 10); g.restore(); });
    }
  }
  g.restore();
  function head() {
    const y = -20, x = side ? 1.4 : 0, sway = Math.sin(tm * (f.mv ? 12 : 2.6)) * (f.mv ? 0.16 : 0.05); g.save(); g.translate(x, y); g.rotate(-lean * 0.55 + (f.mv && !side ? step * 0.05 : 0));
    // 뒷머리
    if (style === 2) for (const q of side ? [-1] : [-1, 1]) { g.save(); g.translate(q * (side ? 9 : 11), 2); g.rotate(q * (0.35 + sway)); blob(q * 1.5, 6, 4, 7.6, hair); disc(g, 0, -0.6, 2.4, cloth); g.restore(); }
    if (style === 3 && (side || up)) { g.save(); g.translate(side ? -10 : 0, 1); g.rotate(sway + (side ? 0.35 : 0)); blob(side ? -2 : 0, 7, 4.2, 9, hair); disc(g, side ? -0.5 : 0, -0.5, 2.6, cloth); g.restore(); }
    if (style === 1) { g.fillStyle = hair; g.beginPath(); g.roundRect(side ? -13 : -13.4, -9, side ? 20 : 26.8, 20, 9); g.fill(); ink(); }
    // 얼굴: 볼이 통통한 동그라미
    if (up) blob(0, 0, 12.6, 11.6, hair);
    else {
      blob(0, 0, 12.6, 11.4, skin); if (side) { g.save(); g.beginPath(); g.ellipse(0, 0, 12, 10.8, 0, 0, TAU); g.clip(); g.fillStyle = hair; g.beginPath(); g.ellipse(-9.4, -3, 8.6, style === 0 ? 9 : 12, 0.15, 0, TAU); g.fill(); g.restore(); blob(-3.6, 2.2, 1.9, 2.4, skinD); }
      const e0 = side ? 1.6 : -5, e1 = side ? 9 : 5, happy = act === 'eat' || pull > 0 || act === 'cook', blink = (tm + look * 0.7) % 3.4 < 0.12, ey = 1.6;
      for (const [q, k] of [[e0, 1], [e1, side ? 0.86 : 1]]) {
        disc(g, q + (q === e0 ? -2.4 : side ? 0.6 : 2.4), ey + 4.3, 2.5 * k, 'rgba(255,120,120,.42)', 1.6);
        if (happy) { g.beginPath(); g.arc(q, ey + 1.4, 2.4 * k, Math.PI * 1.1, Math.PI * 1.9); ink(1.6, '#4a2c20'); }
        else if (f.tired) { g.beginPath(); g.arc(q, ey - 0.8, 2.3 * k, Math.PI * 0.12, Math.PI * 0.88); ink(1.5, '#4a2c20'); } else if (blink) line(g, q - 2 * k, ey + 0.6, q + 2 * k, ey + 0.6, 1.5, '#4a2c20');
        else { disc(g, q, ey, 2.35 * k, '#43281e', 3.2); disc(g, q, ey + 1.4, 1.5 * k, '#8a5a3c', 1.5); disc(g, q + 0.8 * k, ey - 1.3, 1.05 * k, '#fff', 1.2); disc(g, q - 0.8 * k, ey + 1.5, 0.5, '#fff'); }
      }
      const mx = side ? 5.6 : 0, my = ey + 4.6; if (act === 'eat') disc(g, mx, my + 0.6, 1.8, '#a8433c', 1.4 + Math.sin(f.el * 14) * 0.8); else if (pull > 0 || act === 'cook') { g.fillStyle = '#b8483f'; g.beginPath(); g.arc(mx, my - 0.6, 2.2, 0, Math.PI); g.fill(); } else if (act === 'till' || act === 'harvest') { g.beginPath(); g.arc(mx, my, 1, 0, TAU); ink(1.1, '#8a4a3c'); } else { g.beginPath(); g.arc(mx, my - 1.1, 1.7, f.tired ? Math.PI * 1.15 : Math.PI * 0.15, f.tired ? Math.PI * 1.85 : Math.PI * 0.85); ink(1.2, '#8a4a3c'); }
      if (f.tired || act === 'till') { g.fillStyle = '#8fd3ff'; const q = (tm * 0.8) % 1, a = side ? 15 : 13, b = -4 + q * 6; g.globalAlpha = 1 - q * 0.7; g.beginPath(); g.moveTo(a, b - 3); g.quadraticCurveTo(a + 2.6, b + 1, a, b + 1.6); g.quadraticCurveTo(a - 2.6, b + 1, a, b - 3); g.fill(); g.globalAlpha = 1; }
      // 앞머리
      g.save(); g.beginPath(); g.ellipse(0, 0, 12.6, 11.4, 0, 0, TAU); g.clip(); g.fillStyle = hair; g.beginPath(); g.moveTo(-14, 2); if (side) { g.quadraticCurveTo(-4, -2, -2, -3.4); g.quadraticCurveTo(1, -0.8, 3.6, -3.4); g.quadraticCurveTo(7, -1.2, 9, -3.6); g.lineTo(14, -2); } else { g.quadraticCurveTo(-10.6, 0, -9, -3); g.quadraticCurveTo(-5, -0.6, -2.6, -3.8); g.quadraticCurveTo(1, -0.8, 3.6, -3.8); g.quadraticCurveTo(7, -0.8, 9, -3); g.quadraticCurveTo(10.6, 0, 14, 2); } g.lineTo(14, -14); g.lineTo(-14, -14); g.fill(); g.restore();
    }
    if (act === 'cook') { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-8, -6); g.lineTo(-8.6, -11); g.bezierCurveTo(-16, -14, -11, -23, -5, -20); g.bezierCurveTo(-2, -26, 5, -25, 6, -20); g.bezierCurveTo(13, -22, 15, -13, 8.6, -11); g.lineTo(8, -6); g.quadraticCurveTo(0, -3.6, -8, -6); g.fill(); ink(); line(g, -8, -10.4, 8, -10.4, 1.2, '#d9d3cc'); g.restore(); return; }
    // 밀짚모자
    g.save(); g.translate(0, -6); g.rotate(side ? -0.06 : 0); blob(0, 0, 16.4, 5, '#f3cd76'); disc(g, 0, 1.2, 13, 'rgba(150,95,30,.22)', 2.8); g.fillStyle = '#ffdd8c'; g.beginPath(); g.moveTo(-9.4, 0); g.bezierCurveTo(-9.6, -13.6, 9.6, -13.6, 9.4, 0); g.quadraticCurveTo(0, 3.4, -9.4, 0); g.fill(); ink(); g.save(); g.clip(); g.strokeStyle = cloth; g.lineWidth = 3.6; g.beginPath(); g.moveTo(-11, -2.2); g.quadraticCurveTo(0, 1.6, 11, -2.2); g.stroke(); disc(g, -4, -7.4, 2.6, 'rgba(255,255,255,.55)', 1.6); g.restore(); g.save(); g.translate(side ? -7 : 7.6, -1.6); g.scale(0.9, 0.9); flower(g, 0, 0, 2.3, '#fff'); g.restore(); g.restore(); g.restore();
  }
}
// 물줄기가 나오는 곳, 괭이가 닿는 곳 (칸 기준 좌표를 게임에서 써요)
const SPOUT = { x: 27, z: 11 };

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

/* ---------- 비스듬한 시점: 칸 하나가 화면에서 마름모(80×46)가 돼요 ---------- */
const HW = 40, HH = 23;
const isoX = (x, y) => (x - y) * HW, isoY = (x, y) => (x + y) * HH;
const unIso = (sx, sy) => [(sx / HW + sy / HH) / 2, (sy / HH - sx / HW) / 2];
const flat = g => g.transform(HW / TS, HH / TS, -HW / TS, HH / TS, 0, 0);            // 바닥에 눕혀 그리기
const faceS = (g, x, y) => { g.translate(isoX(x, y), isoY(x, y)); g.transform(HW / TS, HH / TS, 0, 1, 0, 0); };    // 왼쪽 아래를 보는 벽 (x 방향)
const faceE = (g, x, y) => { g.translate(isoX(x, y), isoY(x, y)); g.transform(HW / TS, -HH / TS, 0, 1, 0, 0); };   // 오른쪽 아래를 보는 벽 (y 반대 방향)

/* ---------- 건물 (원점 = 북쪽 모서리, w×h칸) ---------- */
function isoRoof(g, x0, y0, x1, y1, H, c) {
  const o = 0.28, a = [x0 - o, y0 - o], b = [x1 + o, y1 + o], m = (y0 + y1) / 2, q = (b[1] - a[1]) / 2, R = q * HH + 9, P = (x, y, z) => [isoX(x, y), isoY(x, y) - z], r0 = P(a[0] + q * 0.7, m, H + R), r1 = P(b[0] - q * 0.7, m, H + R), W = P(a[0], b[1], H - 5), S = P(b[0], b[1], H - 5), E = P(b[0], a[1], H - 5);
  const face = (p, k) => { pathC(g, p); g.save(); g.clip(); const n = 7, L = (u, v, f) => [lerp(u[0], v[0], f), lerp(u[1], v[1], f)]; for (let i = 0; i < n; i++) { const f = i / n, f2 = (i + 1) / n, A = L(p[0], p[3], f), B = L(p[1], p[2], f), C = L(p[1], p[2], f2), D = L(p[0], p[3], f2); g.fillStyle = shade(c, k + (i % 2 ? 0.07 : 0)); pathC(g, [A, B, C, D]); g.fill(); line(g, A[0], A[1], B[0], B[1], 1.4, 'rgba(50,25,10,.22)'); const m = 14; for (let j = 0; j <= m; j++) { const t0 = (j + (i % 2) / 2) / m, u = L(A, B, t0), v = L(D, C, t0); line(g, u[0], u[1], v[0], v[1], 1, 'rgba(50,25,10,.14)'); } } g.restore(); pathC(g, p); g.strokeStyle = 'rgba(50,25,10,.55)'; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke(); };
  face([W, S, r1, r0], 0); face([S, E, r1, r1], -0.2); return { r0, r1 };
}
function windowAt(g, x, y, w, h, lit) { rr(g, x - 3, y - 3, w + 6, h + 6, 3, '#fff6e2'); rr(g, x, y, w, h, 1, lit ? '#ffd76a' : '#9fd4ee'); g.fillStyle = '#fff6e2'; g.fillRect(x + w / 2 - 1, y, 2, h); g.fillRect(x, y + h / 2 - 1, w, 2); }
const WALLH = { house: lv => lv >= 2 ? 104 : 64, shop: () => 90, diner: () => 66, garage: () => 70, coop: () => 46 };
const inset = 0.3;
function drawBuilding(g, id, w, h, lv, lit) {
  if (id === 'coop') w = 3.6; const x0 = inset, y0 = inset, x1 = w - inset, y1 = h - inset, H = WALLH[id](lv), LW = (x1 - x0) * TS, RW = (y1 - y0) * TS, wall = { house: ['#f2dcb4', '#f7e6c4', '#fbeed4'][lv], shop: '#e8cf9c', diner: '#f7e3d0', garage: '#cfd6dc', coop: '#d9774f' }[id], P = (x, y, z) => [isoX(x, y), isoY(x, y) - z];
  g.fillStyle = 'rgba(30,20,10,.2)'; pathC(g, [P(x0 - 0.15, y1 + 0.3, 0), P(x1 + 0.3, y1 + 0.3, 0), P(x1 + 0.3, y0 - 0.1, 0), P(x0, y0, 0)]); g.fill();
  const base = (W, c) => { g.fillStyle = c; g.fillRect(0, -H, W, H); g.fillStyle = 'rgba(90,50,20,.13)'; if (id === 'garage' || id === 'diner') for (let x = 8; x < W; x += 14) g.fillRect(x, -H, 2, H); else for (let y = -H + 9; y < 0; y += 11) g.fillRect(0, y, W, 1.5); };
  // 오른쪽 벽
  g.save(); faceE(g, x1, y1); base(RW, shade(wall, -0.17)); const cx = RW / 2;
  if (id === 'house') { g.fillStyle = '#94693e'; g.fillRect(0, -9, RW, 9); windowAt(g, cx - 17, -46, 34, 24, lit); if (lv >= 2) windowAt(g, cx - 17, -92, 34, 22, lit); }
  if (id === 'diner') { g.fillStyle = '#9c4231'; g.fillRect(0, -24, RW, 24); windowAt(g, cx - 28, -56, 56, 26, lit); }
  if (id === 'shop') { rr(g, cx - 40, -20, 34, 20, 2, '#8f6230'); rr(g, cx - 2, -20, 34, 20, 2, '#a8703c'); rr(g, cx - 22, -39, 34, 20, 2, '#a07038'); }
  if (id === 'garage' || id === 'coop') windowAt(g, cx - 18, -H + 14, 36, 20, lit); g.restore();
  // 왼쪽 벽(정면)
  g.save(); faceS(g, x0, y1); base(LW, wall); const m = LW / 2;
  if (id === 'house') {
    g.fillStyle = '#b98a5a'; g.fillRect(0, -9, LW, 9); for (const x of [22, LW - 60]) { windowAt(g, x, -46, 36, 24, lit); if (lv) { rr(g, x - 4, -20, 44, 7, 2, '#8a5b30'); for (let i = 0; i < 5; i++) flower(g, x + 2 + i * 8, -23, 2.4, ['#ff8fb0', '#ffe14a', '#fff'][i % 3]); } } if (lv >= 2) for (const x of [22, m - 17, LW - 60]) windowAt(g, x, -92, 36, 22, lit);
    rr(g, m - 19, -50, 38, 50, [16, 16, 0, 0], '#7a4a28'); rr(g, m - 15, -46, 30, 46, [13, 13, 0, 0], '#a86a3a'); disc(g, m + 9, -21, 2.4, '#ffd43b');
  } else if (id === 'shop') {
    g.fillStyle = '#7d5a34'; g.fillRect(8, -50, LW - 16, 50); const mx = LW - 52; disc(g, mx, -24, 13, '#6a4aa0', 16); disc(g, mx, -39, 9, '#ffd3a8'); g.fillStyle = '#f4f4f4'; g.beginPath(); g.ellipse(mx, -34, 6.5, 5, 0, 0, Math.PI); g.fill(); for (const q of [-1, 1]) disc(g, mx + q * 3.2, -40, 1.3, INK); disc(g, mx, -45, 12, '#3d2a66', 3); rr(g, mx - 7, -53, 14, 9, 3, '#3d2a66');
    rr(g, 2, -24, LW - 4, 24, 2, '#a8703c'); rr(g, -1, -28, LW + 2, 7, 2, '#c98d50'); ['tomato', 'corn', 'pumpkin', 'grape', 'radish'].forEach((k, i) => { g.save(); g.translate(20 + i * 30, -35); drawFruit(g, k, 19); g.restore(); });
  } else if (id === 'diner') {
    g.fillStyle = '#c0523c'; g.fillRect(0, -24, LW, 24); windowAt(g, 16, -56, 62, 26, lit); windowAt(g, LW - 78, -56, 62, 26, lit); rr(g, m - 19, -52, 38, 52, 3, '#7a4a28'); rr(g, m - 13, -47, 26, 24, 3, lit ? '#ffd76a' : '#9fd4ee');
  } else if (id === 'garage') {
    rr(g, 26, -60, LW - 52, 60, 3, '#3c444d'); for (let i = 0; i < 2; i++) rr(g, 30, -58 + i * 9, LW - 60, 7, 1, '#9aa7b3');
  } else { rr(g, m - 14, -36, 28, 36, [13, 13, 0, 0], '#4b2a1a'); windowAt(g, m + 26, -36, 26, 16, lit); }
  g.restore();
  if (id === 'house') { const [a, b] = P(x1 - 2.3, y0 + 1.2, H); g.fillStyle = '#a65a43'; g.fillRect(a - 9, b - 74, 18, 50); rr(g, a - 12, b - 78, 24, 7, 2, '#7f4030'); }
  if (id === 'diner') { const [a, b] = P(x1 - 2.3, y0 + 1.2, H); rr(g, a - 9, b - 74, 18, 50, 2, '#8c8f98'); }
  const col = { house: ['#c8553d', '#b8433a', '#3f6fae'][lv], shop: '#4d9a5b', diner: '#e0903a', garage: '#5b6d80', coop: '#f2e4c8' }[id], rf = isoRoof(g, x0, y0, x1, y1, H, col), W = P(x0 - 0.28, y1 + 0.28, H - 5), S = P(x1 + 0.28, y1 + 0.28, H - 5), sx = (W[0] + S[0] + rf.r0[0] + rf.r1[0]) / 4, sy = (W[1] + S[1] + rf.r0[1] + rf.r1[1]) / 4;
  if (id === 'shop') {                                // 줄무늬 차양
    const n = 12, A = P(x0 - 0.1, y1 + 0.05, H - 6), B = P(x1 + 0.1, y1 + 0.05, H - 6), C = P(x0 - 0.1, y1 + 0.42, H - 18), D = P(x1 + 0.1, y1 + 0.42, H - 18), L = (u, v, f) => [lerp(u[0], v[0], f), lerp(u[1], v[1], f)]; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#fff8ec' : '#e8593f'; const c0 = L(C, D, i / n), c1 = L(C, D, (i + 1) / n); pathC(g, [L(A, B, i / n), L(A, B, (i + 1) / n), c1, c0]); g.fill(); disc(g, (c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2, (c1[0] - c0[0]) / 2, g.fillStyle, 6); }
    for (const q of [-17, 0, 17]) { disc(g, sx + q, sy + q * 0.57 - 4, 7.5, '#f2b52c'); disc(g, sx + q, sy + q * 0.57 - 4, 4.4, '#ffdf6b'); }
  }
  if (id === 'diner') { disc(g, sx, sy, 20, '#fff'); disc(g, sx, sy, 13, '#f1ead9'); for (const q of [-5, 5]) line(g, sx + q, sy - 8, sx + q, sy + 9, 2.6, '#7b8790'); disc(g, sx + 5, sy - 7, 3, '#7b8790', 4); }
  if (id === 'garage') { g.save(); g.translate(sx, sy); g.transform(1, HH / HW, 0, 1, 0, 0); rr(g, -30, -12, 60, 24, 4, '#ffd43b'); g.translate(3, 9); g.scale(0.5, 0.5); drawTractor(g, 1, 3, 0); g.restore(); }
  if (id === 'coop') { const F = (x, y) => [isoX(x, y), isoY(x, y)]; const rail = (a, b, n) => { for (const z of [9, 19]) line(g, a[0], a[1] - z, b[0], b[1] - z, 2.6, '#cfa066'); for (let i = 0; i <= n; i++) { const x = lerp(a[0], b[0], i / n), y = lerp(a[1], b[1], i / n); line(g, x, y, x, y - 24, 3.4, '#b98a52'); } }; rail(F(4, 0.4), F(7.7, 0.4), 6); rail(F(7.7, 0.4), F(7.7, 2.7), 4); }
}
const coopFront = g => { const F = (x, y) => [isoX(x, y), isoY(x, y)], a = F(3.8, 2.7), b = F(7.7, 2.7); for (const z of [9, 19]) line(g, a[0], a[1] - z, b[0], b[1] - z, 2.6, '#cfa066'); for (let i = 0; i <= 6; i++) { const x = lerp(a[0], b[0], i / 6), y = lerp(a[1], b[1], i / 6); line(g, x, y, x, y - 24, 3.4, '#b98a52'); } };
function drawHen(g, t, dir, c) { g.save(); g.scale(dir, 1); const pk = Math.sin(t * 3) > 0.55 ? 1 : 0; disc(g, 0, 0, 8, 'rgba(30,20,10,.2)', 2.6); line(g, -1, -4, -2, 0, 1.4, '#e59a2a'); line(g, 2, -4, 2, 0, 1.4, '#e59a2a'); disc(g, 0, -8, 7.4, c, 5.8); leaf(g, -5, -9, 8, -2.4, 3.4, c); disc(g, 6, -14 + pk * 7, 3.8, c); disc(g, 6, -18 + pk * 7, 1.8, '#d8402f', 2.2); g.fillStyle = '#f0a020'; pathC(g, [[9, -15 + pk * 7], [13, -13.5 + pk * 7], [9, -12.4 + pk * 7]]); g.fill(); disc(g, 7, -14.6 + pk * 7, 0.8, INK); leaf(g, -2, -8, 7, 2.9, 2.4, 'rgba(0,0,0,.12)'); g.restore(); }
function drawTree(g, v) { disc(g, 0, 0, 20, 'rgba(30,40,10,.25)', 6); rr(g, -5, -22, 10, 23, 3, '#8a5b34'); const c = ['#4e9a3f', '#5aa845', '#458f45'][v % 3]; disc(g, -12, -30, 15, shade(c, -0.15)); disc(g, 12, -30, 15, shade(c, -0.15)); disc(g, 0, -44, 18, c); disc(g, 0, -29, 17, c); disc(g, -6, -50, 7, shade(c, 0.2)); if (v % 4 === 1) for (const [x, y] of [[-11, -34], [6, -40], [11, -26], [-3, -26]]) disc(g, x, y, 2.8, '#e8412c'); }
function drawSprinkler(g, lv, a) { disc(g, 0, 0, 6, 'rgba(20,20,20,.25)', 2.6); line(g, 0, 0, 0, -13, 3, lv > 2 ? '#d9a521' : '#7f8b95'); g.save(); g.translate(0, -14); const x = Math.cos(a) * 8, y = Math.sin(a) * 3; line(g, -x, -y, x, y, 3, lv > 2 ? '#ffd34a' : '#b9c4cf'); disc(g, 0, 0, 2.8, '#d8402f'); g.restore(); }
function fencePost(g, lv, n) {                       // n: 이어진 방향 비트 1 = x 방향(오른쪽 아래), 2 = y 방향(왼쪽 아래)
  const c = ['#b98a52', '#fbf7ee', '#a9a59b'][lv], d = shade(c, -0.25);
  for (const [bit, vx] of [[1, HW], [2, -HW]]) if (n & bit) {
    if (lv === 2) { g.fillStyle = bit === 1 ? d : shade(c, -0.36); pathC(g, [[0, 5], [vx, HH + 5], [vx, HH - 11], [0, -11]]); g.fill(); for (let i = 0; i < 4; i++) for (const z of [0, 8]) { const f = (i + (z ? 0.5 : 0.1)) / 4; disc(g, vx * f, HH * f - z + 1, 5.6, z ? shade(c, 0.12) : c, 4); } continue; }
    for (const y of [-13, -4]) { line(g, 0, y + 1.4, vx, HH + y + 1.4, 3.6, d); line(g, 0, y, vx, HH + y, 2.8, c); }
    if (lv === 1) for (const f of [0.25, 0.5, 0.75]) rr(g, vx * f - 2.6, HH * f - 19, 5.2, 21, [3, 3, 0, 0], c);
  }
  if (lv === 2) { rr(g, -8, -17, 16, 23, 3, d); rr(g, -8, -18, 16, 8, 3, shade(c, 0.2)); return; }
  rr(g, -4, -20, 8, 23, 2, d); rr(g, -4, -21, 7, 22, [3, 3, 1, 1], c);
}
