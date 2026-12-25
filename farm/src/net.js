/* =========================================================
   통신 — 광장과 같은 공개 중계 3곳. 방은 하나뿐이라 코드 입력이 없어요.
   live: 실시간 메시지 · save: 중계 서버에 남겨 두는 농장 저장본(retained)
   ========================================================= */
const BROKERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const ROOM = 'miniplaza-farm/v1/village/';
const uid = () => { let s = ''; for (const v of crypto.getRandomValues(new Uint32Array(10))) s += 'abcdefghijklmnopqrstuvwxyz0123456789'[v % 36]; return s; };

class NetBase {
  constructor(sid) { this.sid = sid; this.h = {}; this.seen = new Set(); this.q = []; this.alive = false; }
  on(ev, fn) { (this.h[ev] = this.h[ev] || []).push(fn); }
  emit(ev, a) { for (const f of this.h[ev] || []) try { f(a); } catch (e) { console.warn(e); } }
  setAlive(v) { if (v !== this.alive) { this.alive = v; this.emit('alive', v); } }
  pack(m) { return JSON.stringify(Object.assign({}, m, { from: this.sid, mid: uid() })); }
  onRaw(raw) {                                        // 여러 중계에서 같은 메시지가 겹쳐 오면 한 번만 처리
    let m; try { m = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw)); } catch (e) { return; }
    if (!m || typeof m.mid !== 'string' || typeof m.from !== 'string' || this.seen.has(m.mid)) return;
    this.seen.add(m.mid); this.q.push(m.mid); if (this.q.length > 800) this.seen.delete(this.q.shift());
    if (m.from !== this.sid) this.emit('msg', m);
  }
  onSave(raw) { let s; try { s = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw)); } catch (e) { return; } this.emit('save', s); }
}
class MqttNet extends NetBase {
  constructor(sid) { super(sid); this.clients = []; }
  start() {
    const list = QS.get('mqtt') ? QS.get('mqtt').split(',') : BROKERS;
    return new Promise((res, rej) => {
      let ok = false, dead = 0;
      for (const url of list) {
        let c, first = true; const fail = () => { if (first) { first = false; if (!ok && ++dead >= list.length) { this.close(); rej(new Error('net')); } } };
        try { c = window.mqtt.connect(url, { clientId: 'mf_' + uid(), clean: true, connectTimeout: 9000, reconnectPeriod: 3000, keepalive: 30, protocolVersion: 4 }); } catch (e) { fail(); continue; }
        this.clients.push(c);
        c.on('connect', () => c.subscribe([ROOM + 'live', ROOM + 'save'], { qos: 1 }, err => { if (err) return; first = false; this.setAlive(true); if (!ok) { ok = true; res(); } }));
        c.on('message', (tp, buf) => tp === ROOM + 'save' ? this.onSave(buf) : this.onRaw(buf));
        c.on('error', fail); c.on('offline', fail); c.on('close', fail);
      }
      this.timer = setInterval(() => this.setAlive(this.clients.some(c => c.connected)), 1500);
    });
  }
  out(topic, s, opt) { for (const c of this.clients) if (c.connected) try { c.publish(topic, s, opt); } catch (e) { } }
  send(m) { this.out(ROOM + 'live', this.pack(m), { qos: m.t === 'pos' || m.t === 'chat' ? 0 : 1 }); }
  save(s) { this.out(ROOM + 'save', JSON.stringify(s), { qos: 1, retain: true }); }
  close() { clearInterval(this.timer); for (const c of this.clients) try { c.end(true); } catch (e) { } this.clients = []; this.alive = false; }
}
// 시험용: 주소 뒤 ?net=local 이면 같은 브라우저의 탭끼리 연결. ?lag=1 은 지연·중복·순서 뒤바뀜 흉내.
class LocalNet extends NetBase {
  async start() {
    this.bc = new BroadcastChannel(ROOM); const lag = QS.get('lag');
    this.bc.onmessage = e => { if (!lag) return this.onRaw(e.data); for (let i = 0; i < 3; i++) setTimeout(() => this.onRaw(e.data), 30 + Math.random() * 600); };
    this.setAlive(true); const s = localStorage.getItem('farmtest.save'); if (s) setTimeout(() => this.onSave(s), 50);
  }
  send(m) { if (this.bc) this.bc.postMessage(this.pack(m)); }
  save(s) { localStorage.setItem('farmtest.save', JSON.stringify(s)); }
  close() { if (this.bc) this.bc.close(); this.bc = null; this.alive = false; }
}

/* =========================================================
   공동 농장 맞추기
   - 접속한 사람 중 가장 먼저 들어온 사람이 방장. 행동은 방장이 순서대로 적용하고 바뀐 부분만 방송해요.
   - 방장이 나가면 다음 사람이 자기 사본으로 이어받아요.
   - 저장본이 여러 개면(중계 3곳, 각자 기기) 진행 번호 rev가 가장 큰 것을 써요.
   ========================================================= */
class Farm {
  constructor(net, me) {                              // me: { pid, name }
    this.net = net; this.me = me; this.S = null; this.V = null; this.off = 0;
    this.peers = new Map(); this.pending = []; this.done = new Map(); this.ready = false; this.since = 0; this.host = null;
    this.hooks = {}; this.saved = null; this.localRev = -1; this.savedRev = -1; this.lagAt = 0; this.aheadAt = 0;
    net.on('msg', m => this.onMsg(m)); net.on('save', s => this.onSaved(s));
    net.on('alive', v => { if (v && this.since) this.sync(); this.hook('alive', v); });
    this.timer = setInterval(() => this.tick(), 400);
  }
  hook(k, a) { if (this.hooks[k]) this.hooks[k](a); }
  now() { return Date.now() + this.off; }
  isHost() { return this.ready && this.host === this.net.sid; }
  /* ---------- 들어올 때 / 다시 돌아올 때 ---------- */
  sync() {
    this.ready = false; this.host = null; this.startAt = Date.now(); this.since = 0; this.net.send({ t: 'hello' });
    clearTimeout(this.syncT); this.syncT = setTimeout(() => this.begin(), 3500);
    return new Promise(r => { this.onReady = r; });
  }
  local() { try { return cleanFarm(JSON.parse(localStorage.getItem(SAVE_KEY))); } catch (e) { return null; } }
  begin(fromHost) {                                   // 방장에게 받았으면 그걸로, 아무도 없으면 저장본 중 가장 많이 진행된 것으로 시작
    clearTimeout(this.syncT); if (this.ready) return;
    let best = fromHost || null;
    for (const s of [this.S, this.saved, this.local()]) if (s && (!best || s.rev > best.rev)) best = s;
    if (!fromHost) best = this.heal(best || newFarm(this.now()));
    this.S = best; this.ready = true; this.since = this.now(); this.elect(); this.view();
    this.act({ a: 'join', name: this.me.name }); this.hook('ready');
    if (this.onReady) { this.onReady(); this.onReady = null; }
  }
  heal(s) {                                           // 시계가 틀린 기기가 남긴 미래 시각 바로잡기
    const now = this.now(); s = cleanFarm(s);
    for (const k of ['t0', 'at', 'egg']) if (s[k] > now) s[k] = now;
    for (const id in s.pl) { const p = s.pl[id]; if (p.ft > now) p.ft = now; if (p.bf > now + 20 * MIN) p.bf = 0; }
    s.tiles.forEach((t, i) => { if (t[T.S] === SOIL.PLANT && t[T.W] && t[T.G] < 3) t[T.E] = Math.min(t[T.E], now + phaseMs(s, i, t, t[T.G])); });
    return s;
  }
  onSaved(raw) {
    const s = cleanFarm(raw); if (!s) return; if (!this.saved || s.rev > this.saved.rev) this.saved = s;
    if (this.isHost() && s.rev > this.S.rev) this.adopt(s);
  }
  adopt(s) { this.S = this.heal(s); this.view(); this.full(); this.hook('restored'); }
  /* ---------- 방장 ---------- */
  elect() {
    const old = this.host; if (!this.ready) return; let b = { sid: this.net.sid, since: this.since };
    for (const [sid, p] of this.peers) if (p.ready && (p.since < b.since || (p.since === b.since && sid < b.sid))) b = { sid, since: p.since };
    this.host = b.sid; if (this.host !== old) { if (this.isHost()) this.full(); else this.net.send({ t: 'need' }); this.flush(true); this.hook('host'); }
  }
  full() { this.net.send({ t: 'full', s: this.S, ts: this.now(), si: this.since }); }
  tick() {
    const n = Date.now(); for (const [sid, p] of this.peers) if (n - p.at > 7000) { this.peers.delete(sid); this.hook('left', p); }
    if (!this.ready || !this.net.alive) return; this.elect(); this.flush();
    if (!this.S.pl[this.me.pid] && !this.pending.some(x => x.a.a === 'join')) this.act({ a: 'join', name: this.me.name });   // 거의 동시에 들어와 방장을 양보했다면 다시 등록
    if (this.isHost()) {
      if (n - (this.saveAt || 0) > 15000 && n - this.startAt > 9000) this.saveNet();
    } else {
      const h = this.peers.get(this.host); if (!h) return;
      if (h.rev > this.S.rev) { this.lagAt = this.lagAt || n; if (n - this.lagAt > 1500) { this.lagAt = n; this.net.send({ t: 'need' }); } } else this.lagAt = 0;
      if (h.rev < this.S.rev) { this.aheadAt = this.aheadAt || n; if (n - this.aheadAt > 2500) { this.aheadAt = n; this.net.send({ t: 'offer', s: this.S }); } } else this.aheadAt = 0;
    }
    if (n - (this.locAt || 0) > 5000) this.saveLocal();
  }
  saveLocal() { this.locAt = Date.now(); if (this.S && this.S.rev !== this.localRev) { const l = this.local(); if (l && l.rev > this.S.rev) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.S)); this.localRev = this.S.rev; } catch (e) { } } }
  saveNet() { if (!this.S || this.S.rev === this.savedRev || (this.saved && this.saved.rev > this.S.rev)) return; this.saveAt = Date.now(); this.savedRev = this.S.rev; this.net.save(this.S); }
  /* ---------- 행동 보내기 ---------- */
  act(a) {
    if (!this.ready) return { err: 'net' }; const x = { id: uid(), a, at: 0, n: 0 };
    const r = applyAct(clone(this.V), a, this.me.pid, this.now()); if (r.err) return r;
    this.pending.push(x); this.flush(); this.view(); return r;
  }
  flush(force) {
    const n = Date.now(); for (const x of this.pending.slice()) {
      if (this.isHost()) this.run(x.id, x.a, this.me.pid, this.net.sid);
      else if (force || n - x.at > 2500) { if (x.n++ > 8) { this.pending = this.pending.filter(y => y !== x); this.view(); continue; } x.at = n; this.net.send({ t: 'act', id: x.id, a: x.a, pid: this.me.pid }); }
    }
  }
  run(id, a, pid, from) {
    if (this.done.has(id)) { if (from !== this.net.sid) { this.net.send({ t: 'dup', id }); this.full(); } this.finish(id); return; }
    if (typeof pid !== 'string' || !/^[a-z0-9]{4,16}$/.test(pid) || !a || typeof a !== 'object') return;
    const next = clone(this.S), r = applyAct(next, a, pid, this.now());
    if (r.err) { if (from === this.net.sid) { this.finish(id); this.view(); this.hook('err', r.err); } else this.net.send({ t: 'nak', id, e: r.err }); return; }
    next.rev++; next.at = this.now(); const d = diffFarm(this.S, next); this.S = next; this.mark(id); this.finish(id);
    this.net.send({ t: 'patch', id, d, pid, ev: r.ev }); this.view(); if (r.ev) this.hook('ev', { ev: r.ev, pid, own: from === this.net.sid });
    if (r.ev && r.ev.a === 'buy') this.saveNet();
  }
  mark(id) { this.done.set(id, 1); if (this.done.size > 400) this.done.delete(this.done.keys().next().value); }
  finish(id) { this.pending = this.pending.filter(x => x.id !== id); }
  view() {                                            // 화면용: 확정 상태 + 아직 답을 못 받은 내 행동
    if (this.isHost() || !this.pending.length) this.V = this.S;
    else { const v = clone(this.S); for (const x of this.pending) applyAct(v, x.a, this.me.pid, this.now()); this.V = v; }
    this.hook('change');
  }
  /* ---------- 받기 ---------- */
  onMsg(m) {
    switch (m.t) {
      case 'hello': if (this.isHost()) setTimeout(() => this.isHost() && this.full(), 30); return;
      case 'need': if (this.isHost()) this.full(); return;
      case 'act': if (this.isHost() && typeof m.id === 'string') this.run(m.id, m.a, m.pid, m.from); return;
      case 'offer': { if (!this.isHost()) return; const s = cleanFarm(m.s); if (s && s.rev > this.S.rev) this.adopt(s); else this.full(); return; }
      case 'full': {
        const s = cleanFarm(m.s); if (!s) return; this.clock(m.ts);
        if (!this.ready) {                              // 보낸 사람이 방장이라는 것까지 알고 시작해야 방장이 둘이 되지 않아요
          const p = this.peers.get(m.from) || { sid: m.from, pid: '', name: '', color: '#2a6ff0', tx: 14, ty: 20.6, d: 0 }; this.peers.set(m.from, Object.assign(p, { at: Date.now(), ready: true, since: typeof m.si === 'number' ? m.si : 0, rev: s.rev })); this.begin(s); return; }
        if (m.from === this.host && s.rev >= this.S.rev) { this.S = s; this.view(); for (const x of this.pending) if (Date.now() - x.at > 600) x.at = 0; this.flush(); }
        return;
      }
      case 'patch': {
        if (!this.ready || this.isHost() || !m.d) return; const v = m.d.rev; if (m.from !== this.host) return;
        if (v === this.S.rev + 1) { const s = patchFarm(this.S, m.d); if (!s) return; this.S = s; const own = this.pending.some(x => x.id === m.id); this.mark(m.id); this.finish(m.id); this.view(); if (m.ev) this.hook('ev', { ev: m.ev, pid: m.pid, own }); }
        else if (v > this.S.rev + 1 && Date.now() - (this.askAt || 0) > 700) { this.askAt = Date.now(); this.net.send({ t: 'need' }); }
        return;
      }
      case 'dup': this.finish(m.id); return;
      case 'nak': if (this.pending.some(x => x.id === m.id)) { this.finish(m.id); this.view(); this.hook('err', String(m.e)); } return;
      case 'bye': { const p = this.peers.get(m.from); this.peers.delete(m.from); if (p) this.hook('left', p); if (this.ready) this.elect(); return; }
      case 'pos': {
        let p = this.peers.get(m.from); const isNew = !p || p.x == null; if (!p) { if (this.peers.size > 40) return; p = { sid: m.from }; this.peers.set(m.from, p); }
        const f = (v, a, b) => typeof v === 'number' && isFinite(v) ? cl(v, a, b) : a;
        Object.assign(p, { at: Date.now(), ready: !!m.rd, since: f(m.si, 0, 1e13), rev: f(m.rev, 0, 1e13), pid: String(m.pid || '').slice(0, 16), name: String(m.name || '').slice(0, 10), color: /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : '#2a6ff0', tx: f(m.x, 0, 99), ty: f(m.y, 0, 99), d: f(m.d, 0, 3) | 0, look: f(m.l, 0, 23) | 0, mv: !!m.mv });
        if (isNew) { p.x = p.tx; p.y = p.ty; this.hook('joined', p); }
        const w = m.w; if (w && typeof w === 'object' && typeof w.a === 'string') { if (!p.work || p.work.id !== w.id) p.work = { id: String(w.id), a: w.a, i: f(w.i, 0, PLOTS * PN - 1) | 0, dur: f(w.dur, 0.1, 60), k: String(w.k || ''), rev: !!w.rev, el: f(w.el, 0, 60), t0: performance.now() - f(w.el, 0, 60) * 1000 }; } else p.work = null;
        if (m.from === this.host) this.clock(m.ts); return;
      }
      case 'chat': this.hook('chat', { sid: m.from, text: String(m.x || '').slice(0, 60) }); return;
    }
  }
  clock(ts) { if (typeof ts !== 'number' || !isFinite(ts) || this.isHost()) return; const d = ts - this.now(); if (Math.abs(d) > 3000) this.off += d; }
  load(s) {                                           // 저장 파일 불러오기: 지금 농장보다 앞선 번호를 붙여 모두에게 적용
    s = cleanFarm(s); if (!s) return false; s.rev = Math.max(s.rev, this.S.rev, this.saved ? this.saved.rev : 0) + 1;
    if (this.isHost()) { this.adopt(s); this.saveAt = 0; } else { this.S = this.heal(s); this.view(); this.net.send({ t: 'offer', s: this.S }); } this.act({ a: 'join', name: this.me.name }); return true;
  }
  leave() { this.saveLocal(); if (this.isHost()) this.saveNet(); if (this.ready) this.net.send({ t: 'bye' }); this.ready = false; this.host = null; clearTimeout(this.syncT); }
}
