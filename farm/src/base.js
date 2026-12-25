'use strict';
/* ---------- 유틸 ---------- */
const $ = s => document.querySelector(s);
const clone = o => JSON.parse(JSON.stringify(o));
const lerp = (a, b, t) => a + (b - a) * t;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const QS = new URLSearchParams(location.search), TEST = QS.get('net') === 'local';
const SAVE_KEY = TEST ? 'farmtest.local' : 'mf.farm';
const COLORS = ['#e8412c', '#2a6ff0', '#ffb020', '#3fae2c', '#a34ee0', '#ff6fae', '#17b3b3', '#8a5a2b'];
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
};
const won = n => Math.floor(n).toLocaleString('en-US');

/* ---------- 언어 ---------- */
let LANG = (() => {
  const s = store.get('mp.lang', null); if (s === 'ko' || s === 'ja') return s;           // 광장에서 고른 언어를 그대로
  const p = (navigator.languages || [navigator.language || '']).map(x => String(x).toLowerCase()).find(x => /^(ja|ko)/.test(x)); return p && p.startsWith('ja') ? 'ja' : 'ko';
})();
function t(k, v) { let s = I18N[LANG][k]; if (s == null) s = I18N.ko[k] == null ? k : I18N.ko[k]; return v ? s.replace(/\{(\w+)\}/g, (_, x) => v[x] != null ? v[x] : '') : s; }
function applyLang() {
  document.documentElement.lang = LANG; document.title = t('title');
  document.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  document.querySelectorAll('[data-i18n-ph]').forEach(e => { e.placeholder = t(e.dataset.i18nPh); });
  document.querySelectorAll('.langs button').forEach(b => b.classList.toggle('on', b.dataset.lang === LANG));
}

/* ---------- 소리 ---------- */
let AC = null, soundOn = store.get('mp.sound', true);
function audio() { if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function tone(f0, f1, dur, vol, type) {
  if (!soundOn || !AC) return; const o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime; o.type = type || 'sine';
  o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), n + dur);
  g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(0.001, n + dur); o.connect(g).connect(AC.destination); o.start(); o.stop(n + dur);
}
function noise(dur, freq, vol, type) {
  if (!soundOn || !AC) return; const n = Math.floor(AC.sampleRate * dur), b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; f.type = type || 'lowpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(AC.destination); s.start();
}
const SFX = {
  click() { tone(520, 700, 0.07, 0.06, 'triangle'); },
  till(v) { noise(0.14, 700, 0.5 * v); tone(130, 60, 0.12, 0.25 * v, 'triangle'); },
  sow(v) { noise(0.08, 4000, 0.08 * v, 'highpass'); },
  water(v) { noise(0.22, 2600, 0.07 * v, 'bandpass'); },
  tug(v) { noise(0.09, 1800, 0.12 * v); },
  pop(v) { tone(380, 760, 0.12, 0.14 * v, 'triangle'); },
  sizzle(v) { noise(0.3, 5200, 0.05 * v, 'highpass'); },
  munch() { noise(0.07, 1300, 0.2); },
  motor(v) { tone(74, 62, 0.12, 0.1 * v, 'sawtooth'); },
  coin() { tone(988, 988, 0.07, 0.08, 'square'); setTimeout(() => tone(1319, 1319, 0.2, 0.08, 'square'), 70); },
  build() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, f, 0.16, 0.1, 'triangle'), i * 90)); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, f, 0.25, 0.12, 'triangle'), i * 130)); },
  no() { tone(220, 160, 0.14, 0.08, 'square'); }
};
