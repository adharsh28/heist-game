// Arrests, the ride to the station, cells, breakouts and the prison van. Law runs in the host's browser; Cell is what each player sees.
import { clamp, damp } from './core.js';
import { LANES, OPPOSITE, heading } from './world.js';
import { DOORS, PLACE } from './station.js';
import { turn } from './game.js';
import { fx } from './audio.js';
const rnd = Math.random, CUFF = 4, VAN = 300, ESCAPE = 1500; // seconds to cuff, seconds until the prison van comes, metres it has to drive
export const time = t => { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };

export class Law {
  constructor(h) { this.h = h; }
  get g() { return this.h.g; } get m() { return this.h.g.m; } get S() { return this.h.g.station; }
  get cells() { return Object.entries(this.m.cap).filter(([, c]) => c.st === 'cell'); }
  reset() { this.m.cap = {}; this.m.st = null; }
  event(k, d, P) {
    const m = this.m, st = m.st, c = m.cap[P?.id]; switch (k) {
      case 'door': if (st) { st.d[d.k] = 1; if (d.loud) this.wake('Someone is breaking in!'); } return true;
      case 'power': if (st && !(st.dark > 0)) { st.dark = 34; st.d.back = 1; this.g.emit('pop', 'The power is out. Every door is open'); if (!st.hot) st.hot = .01; } return true;
      case 'breach': if (st && !st.w[d.j]) { st.w[d.j] = 1; this.g.emit('bang', { i: st.i, j: d.j }); this.wake('They came through the wall!'); } return true;
      case 'noise': if (st) { st.noise = (st.noise || 0) + 1; if (st.noise > 1) { st.noise = 0; this.wake('Hands off that lock!', 1); } } return true;
      case 'kick': { const v = c?.st === 'ride' && this.h.V(c.v); if (v) { v.v = Math.max(0, v.v - 4); v.lat += (rnd() - .5) * 7; } return true; }
      case 'call': if (st && !st.call) { st.call = 1; st.van += 60; this.g.emit('say', [P.char, 'It is me. Three cells by the car park, one guard inside, power box at the back.', 5]); this.g.emit('feed', P.name + ' called the crew: the van comes a minute later'); } return true;
      case 'ill': if (st && !st.ill && this.alive('s1')) { st.ill = P.id; st.illT = 0; } return true;
      case 'talk': this.talk(d.a, P); return true;
      case 'evidence': if (m.case.st === 'evidence' && P) { m.case = { st: 'held', by: P.id, s: 0, x: 0 }; this.g.emit('pop', P.name + ' has the case back'); } return true;
      case 'getkey': if (st) st.key = 1; return true;
    }
  }
  alive(id) { const n = this.g.npcs.get(id); return n?.on && !n.dead; }
  talk(a, P) {
    const st = this.m.st, g = this.g; if (!st || st.talked) return; st.talked = 1; if (a === 'quiet') return g.emit('say', ['rane', 'Fine. You will talk in prison. They all do.', 4]);
    if (a === 'lie' && rnd() < .68 - .05 * (this.h.level - 1)) { st.lie = 1; st.van += 45; g.emit('say', ['rane', 'The old harbour. If you lied to me, you will regret it. All cars, move!', 4.5]); g.emit('feed', 'Rane believed it. She left with half of the officers'); for (const id of ['s2', 'r0']) { const n = g.npcs.get(id); n.on = 0; } this.m.heat = Math.max(0, this.m.heat - 1); }
    else if (a === 'lie') { this.m.leak = 1; g.emit('say', ['rane', 'You blinked. So that is where you hide. Get two cars there.', 4.5]); g.emit('feed', 'Rane worked out the safe house. Expect a roadblock in front of it'); }
  }
  wake(why, soft) { const st = this.m.st; if (!st) return; if (st.hot < 1 && !(soft && st.hot)) { this.g.emit('say', ['Officer', why, 2.6]); } st.hot = soft ? Math.max(st.hot, .5) : 1; }

  /* ---------- an officer cuffs someone who is down ---------- */
  cuff(n, dt) {
    const g = this.g, m = this.m; let P = null, bd = 42; for (const q of g.players.values()) { const c = m.cap[q.id]; if (q.hp > 0 || q.mode !== 'down' || c && (c.st !== 'cuff' || c.by !== n.id)) continue; const d = Math.hypot(q.s - n.s, q.x - n.x); if (d < bd) { bd = d; P = q; } } if (!P) return false; n.aim = null; if (n.busy > 0) return true; n.h = turn(n.h, Math.atan2(P.x - n.x, P.s - n.s), 8, dt);
    if (bd > 1.1) { n.a = 'sprint'; n.s += (P.s - n.s) / bd * 5 * dt; n.x += (P.x - n.x) / bd * 5 * dt; return true; } const c = m.cap[P.id] ??= { st: 'cuff', t: 0, by: n.id }; n.a = 'fixing-kneeling'; c.t += dt / CUFF * (1 + .08 * (this.h.level - 1)); if (c.t >= 1) this.arrest(P, n); return true;
  }
  arrest(P, n) {
    const h = this.h, g = this.g, m = this.m; if (m.case.by === P.id) m.case = { st: 'police', by: null, s: 0, x: 0 }; let v = h.vs.filter(q => q.id[0] === 'c' && q.on && !q.st && h.ai(q) && Math.abs(q.s - P.s) < 160).sort((a, b) => (b.trans || 0) - (a.trans || 0) || Math.abs(a.s - P.s) - Math.abs(b.s - P.s))[0];
    if (!v) { v = h.vs.find(q => q.id[0] === 'c' && !q.on) ?? h.V('c5'); if (v.burnt) g.fixBurnt(v); Object.assign(v, { on: 1, st: 0, hp: v.K.hp, s: P.s - 9, x: h.off(P) ? h.S.near(P.s - 9, P.x)?.x ?? P.x : LANES.reduce((a, b) => Math.max(a, b)), y: 0, psi: 0, v: 0, lat: 0, vy: 0, seats: v.K.seats.map(() => null), net: null }); v.seats[0] = 'ai'; }
    const i = [2, 3, 1].find(k => !v.seats[k]) ?? 2; v.seats[i] = P.id; v.trans = 1; v.to ??= this.nearest(v.s); m.cap[P.id] = { st: 'ride', v: v.id }; n.on = 0; g.emit('cuffed', { pid: P.id, id: v.id, i }); g.emit('feed', P.name + ' was arrested'); this.h.arrests = (this.h.arrests || 0) + 1; if (h.arrests === 1) g.emit('say', ['rane', 'Inspector Rane, all units: we have one of them. Bring them in.', 4]);
  }
  nearest(s) { const L = this.S.spots; return L.reduce((a, p, i) => Math.abs(p.s - s) < Math.abs(L[a].s - s) ? i : a, 0); }
  drive(v, dt) { // the car with the prisoner, and later the prison van
    const h = this.h, g = this.g; if (v.id === 'pv') { this.cruise(v, 1, Math.max(...LANES), 21 + h.level, dt); if (v.s - v.from > ESCAPE) { const c = Object.entries(this.m.cap).filter(([, c]) => c.st === 'van').map(([id]) => g.nameOf(id)); h.end(false, `The prison van got away with ${c.join(' and ') || 'your crew'}.`); } return; }
    const to = this.S.spots[v.to].s, dir = Math.sign(to - v.s) || 1; if (h.off(v)) { const S = h.S; h.follow(v, to, S.aves[0].x, 17 + h.level, dt); return; } if (Math.abs(to - v.s) < 8) return this.jail(v); this.cruise(v, dir, dir > 0 ? Math.max(...LANES) : OPPOSITE[0], Math.min(28 + h.level, 5 + Math.abs(to - v.s) * .3), dt);
  }
  cruise(v, dir, lane, want, dt) { const h = this.h; let x = lane; for (const q of h.others(v)) { if (q.K.train) continue; const ds = (q.s - v.s) * dir; if (ds < -3 || ds > 12 + v.v * 1.5 || Math.abs(q.x - v.x) > 2.3) continue; const alt = [lane - 3.4, lane + 3.4].filter(a => Math.abs(a) < 26 && !h.others(v).some(z => Math.abs(z.s - v.s) < 26 && Math.abs(z.x - a) < 2.2)); if (alt.length && ds > 7) x = alt[0]; if (ds < 7 + v.v * .55) want = Math.min(want, Math.max(0, Math.cos(q.psi) * dir * q.v * .8)); } for (const P of h.ps) if (P.mode === 'foot') { const ds = (P.s - v.s) * dir; if (ds > 0 && ds < 13 && Math.abs(P.x - v.x) < 1.6) want = 0; } v.v = damp(v.v, want, want < v.v ? 2.4 : .7, dt); v.lat = damp(v.lat || 0, clamp((x - v.x) * .7, -3, 3) * dir * clamp(v.v / 7, 0, 1), 2.5, dt); v.psi = turn(v.psi, dir > 0 ? 0 : Math.PI, 3, dt); this.g.move(v, dt); }
  jail(v) {
    const g = this.g, m = this.m, i = v.to; if (!m.st || m.st.i !== i) this.openStation(i); const used = new Set(this.cells.map(([, c]) => c.c)); for (const [id, c] of Object.entries(m.cap)) if (c.st === 'ride' && c.v === v.id) { const k = [1, 0, 2].find(q => !used.has(q)) ?? 1; used.add(k); m.cap[id] = { st: 'cell', c: k, i, t: 0 }; g.emit('jail', { pid: id, i, c: k }); g.emit('feed', g.nameOf(id) + ' is in a cell'); }
    if (m.case.st === 'police') m.case = { st: 'evidence', by: null, s: 0, x: 0 }; v.trans = 0; v.to = null; v.on = 0; v.seats = v.seats.map(() => null);
  }
  openStation(i) { const g = this.g; this.m.st = { i, d: {}, w: [0, 0, 0], dark: 0, van: VAN - 15 * (this.h.level - 1), call: 0, ill: 0, key: 0, hot: 0, talked: 0, visit: 12 }; const put = (id, p, h) => { const [s, x] = this.S.road(i, p); Object.assign(g.npcs.get(id), { on: 1, tr: 0, dead: 0, s, x, h, a: 'idle-a', hp: this.h.life(g.npcs.get(id)), cd: 1, busy: 0, aim: null, dir: -1, rest: 1, stay: 1 }); }; put('s0', PLACE.desk, -1.57); put('s1', PLACE.hallway, 3.14); put('s2', PLACE.front, -1.57); put('r0', PLACE.rane, -1.57); }

  tick(dt) {
    const h = this.h, g = this.g, m = this.m, st = m.st; for (const [id, c] of Object.entries(m.cap)) {
      const P = g.players.get(id); if (!P) { delete m.cap[id]; continue; } if (c.st === 'cuff') { const n = g.npcs.get(c.by); if (P.hp > 0 || !n?.on || n.dead) delete m.cap[id]; else if (n.busy > 0 || Math.hypot(n.s - P.s, n.x - P.x) > 1.6) { c.t -= dt * .5; if (c.t <= 0) delete m.cap[id]; } continue; }
      if (c.st === 'ride' || c.st === 'van') { const v = h.V(c.v); if (!v?.on || v.st || v.seats[0] !== 'ai') { this.free(id, P); if (v) { v.trans = 0; v.to = null; } } continue; }
      if (c.st === 'cell' && P.hp > 0 && (c.t += dt) > 1.5) { const [u, w] = this.S.local(c.i, P.s, P.x); if (!this.S.inside(u, w, .4)) this.free(id, P); }
    }
    if (st) {
      // someone who goes down in or near the station is carried (back) into a cell, so the clock never stands still
      for (const P of g.players.values()) { if (P.hp > 0 || P.mode !== 'down') { P.fell = 0; continue; } const c = m.cap[P.id], [u, w] = this.S.local(st.i, P.s, P.x), here = c?.st === 'cell' || this.S.inside(u, w, 1.5) && ['s0', 's1', 's2', 'r0'].some(id => this.alive(id)); if (!here || c && c.st !== 'cell') { P.fell = 0; continue; } if ((P.fell = (P.fell || 0) + dt) < 7) continue; P.fell = 0; const used = new Set(this.cells.filter(([id]) => id !== P.id).map(([, q]) => q.c)), k = c?.c ?? [1, 0, 2].find(q => !used.has(q)) ?? 1; if (m.case.by === P.id) m.case = { st: 'evidence', by: null, s: 0, x: 0 }; delete st.d['c' + k]; m.cap[P.id] = { st: 'cell', c: k, i: st.i, t: 0 }; g.emit('jail', { pid: P.id, i: st.i, c: k }); g.emit('feed', `${P.name} was carried ${c ? 'back ' : ''}into a cell`); }
      if (st.dark > 0) st.dark = Math.max(0, st.dark - dt); const cells = this.cells.filter(([id]) => g.players.get(id)?.hp > 0); if (this.cells.length) { st.van -= dt; if (st.visit > 0 && (st.visit -= dt) <= 0 && this.alive('r0') && !st.hot) { st.ask = this.cells[0][0]; } if (st.van <= 0 && cells.length) this.van(cells); }
      if (st.ill && st.ill !== 'done') { const c = m.cap[st.ill]; if (!c || c.st !== 'cell' || !this.alive('s1') || st.hot >= 1) { st.ill = 'done'; } }
      if (!st.hot) { const seen = [...g.players.values()].find(P => { const c = m.cap[P.id], [u, w] = this.S.local(st.i, P.s, P.x); if (P.hp <= 0 || P.tl || P.mode === 'seat' && !this.S.inside(u, w, 1) || c && (c.st !== 'cell' || u > 8.4)) return false; return ['s0', 's1', 's2', 'r0'].some(id => { const n = g.npcs.get(id), d = Math.hypot(P.s - n.s, P.x - n.x); if (!n.on || n.dead || d > 15) return false; const front = Math.cos(n.h) * (P.s - n.s) + Math.sin(n.h) * (P.x - n.x) > -.2; return (d < 1 || front) && (P.armed || this.S.inside(u, w, -.2) && d < 9) && this.S.sees(n, P); }); }); if (seen) this.wake(seen.armed ? 'Gun! Everybody down!' : m.cap[seen.id] ? 'The prisoner is out!' : 'Hey! You cannot be in here!'); }
      const near = h.ps.concat([...g.players.values()].filter(P => m.cap[P.id])).some(P => this.S.find(P.s, 130) === st.i); if (!this.cells.length && m.case.st !== 'evidence' && !near) { for (const id of ['s0', 's1', 's2', 'r0']) g.npcs.get(id).on = 0; m.st = null; }
    }
    if (g.players.size > 1 && Object.values(m.cap).some(c => c.st !== 'cuff') && [...g.players.values()].every(P => P.hp <= 0 || m.cap[P.id] && m.cap[P.id].st !== 'cuff')) { this.gone = (this.gone || 0) + dt; if (this.gone > 3) h.end(false, 'The whole crew was caught.'); } else this.gone = 0;
  }
  free(id, P) { delete this.m.cap[id]; if (this.m.case.st === 'police') this.m.case = { st: 'held', by: id, s: 0, x: 0 }; this.g.emit('freed', { pid: id }); this.g.emit('pop', P.name + ' is free'); }
  van(cells) { const h = this.h, g = this.g, st = this.m.st, v = h.V('pv'), s = this.S.spots[st.i].s; if (v.on && (v.trans || !h.free(v))) return; if (v.burnt) g.fixBurnt(v); Object.assign(v, { on: 1, st: 0, hp: v.K.hp, s: s + 6, x: Math.max(...LANES), y: 0, psi: 0, v: 0, lat: 0, vy: 0, from: s, trans: 1, seats: v.K.seats.map(() => null), net: null }); v.seats[0] = 'ai'; cells.slice(0, 3).forEach(([id], i) => { v.seats[i + 1] = id; this.m.cap[id] = { st: 'van', v: 'pv' }; g.emit('cuffed', { pid: id, id: 'pv', i: i + 1 }); }); st.van = 0; g.emit('say', ['rane', 'The prison van is leaving. Nobody stops for anything.', 4]); }

  /* ---------- officers inside the station ---------- */
  guard(n, dt) {
    const h = this.h, g = this.g, S = this.S, m = this.m, st = m.st; if (!st) { n.on = 0; return; } if (n.busy > 0) return; const step = (to, sp, a) => { const p = S.way(st.i, n, to), d = Math.hypot(p.s - n.s, p.x - n.x); if (d < .12) return true; n.h = turn(n.h, Math.atan2(p.x - n.x, p.s - n.s), 8, dt); n.s += (p.s - n.s) / d * Math.min(d, sp * dt); n.x += (p.x - n.x) / d * Math.min(d, sp * dt); S.push(n, .26, true); n.a = a; return Math.hypot(to.s - n.s, to.x - n.x) < .3; }, spot = p => { const [s, x] = S.road(st.i, p); return { s, x }; };
    if (n.id === 's1' && st.ill && st.ill !== 'done' && !(st.hot >= 1)) { const c = m.cap[st.ill], w = 4.5 + c.c * 3; st.illT += dt; if (st.illT > 26) { st.ill = 'done'; delete st.d['c' + c.c]; return; } if (st.illT > 1 && step(spot(st.d['c' + c.c] ? [9.7, w] : [8.0, w]), 1.5, 'walk')) { if (!st.d['c' + c.c]) { st.d['c' + c.c] = 1; g.emit('say', ['Officer', 'What is wrong with you? Hey, stay awake!', 3]); st.illT = 14; } else { n.a = 'fixing-kneeling'; n.h = turn(n.h, 0, 6, dt); n.open = 1; } } return; } n.open = 0;
    if (st.hot < 1) { n.aim = null; if (n.id === 's1') { if (st.hot > 0) { st.hot = Math.max(0, st.hot - dt * .09); const c = this.cells[0]?.[1]; if (c) { step(spot([7.9, 4.5 + c.c * 3]), 1.8, 'walk'); if (n.a !== 'walk') { n.a = 'idle-a'; n.h = turn(n.h, 0, 6, dt); } } return; } if (n.rest > 0) { n.rest -= dt; n.a = 'idle-a'; } else if (step(spot([7.3, n.dir > 0 ? 11 : 4.2]), 1.1, 'walk')) { n.dir *= -1; n.rest = 2.5 + rnd() * 4; } return; }
      if (n.id === 'r0' && st.ask && m.cap[st.ask]?.st === 'cell') { const c = m.cap[st.ask]; if (step(spot([7.95, 4.5 + c.c * 3]), 1.35, 'walk')) { n.a = 'idle-a'; n.h = turn(n.h, 0, 6, dt); if (!st.asked) { st.asked = 1; g.emit('ask', { pid: st.ask }); g.emit('say', ['rane', 'So. Tell me where you are taking it, and this gets easier for you.', 5]); } if (st.talked) { st.ask = 0; } } return; } if (n.id === 'r0' && st.asked) { if (step(spot(PLACE.rane), 1.3, 'walk')) { n.a = 'idle-a'; n.h = turn(n.h, -1.57, 5, dt); } return; } n.a = 'idle-a'; return; }
    let f = null, fd = 48; for (const P of g.players.values()) { const c = m.cap[P.id]; if (P.hp <= 0 || P.tl || c && (c.st !== 'cell' || !(st.d['c' + c.c] || st.w[c.c] || st.dark > 0))) continue; const d = Math.hypot(P.s - n.s, P.x - n.x) + (S.sees(n, P) ? 0 : 9); if (d < fd) { fd = d; f = P; } } if (!f) { n.aim = null; n.a = 'fighting-idle'; if ((st.calm = (st.calm || 0) + dt) > 30) { st.calm = 0; st.hot = 0; } return; } st.calm = 0;
    const see = S.sees(n, f), d = Math.hypot(f.s - n.s, f.x - n.x); if (see && d < 1.4) { n.aim = null; n.h = turn(n.h, Math.atan2(f.x - n.x, f.s - n.s), 8, dt); n.a = 'fighting-idle'; if (n.cd < 0) { n.cd = 1 + rnd(); h.strike(n, f, f.x - n.x, f.s - n.s); } } else if (see && d < 17) { n.h = turn(n.h, Math.atan2(f.x - n.x, f.s - n.s), 9, dt); n.aim = f.id; n.a = 'pistol-idle-aim'; if (n.cd < 0) { n.cd = 1.4 + rnd() * 1.5; g.emit('nshot', { n: n.id, pid: f.id, hit: rnd() < (st.dark > 0 ? .1 : .27 + .025 * h.level), dmg: 7 * h.hard() }); } } else { n.aim = null; step(f, 2.6, 'jog'); }
  }
}

/* ---------- what the prisoner and the rescuers can do ---------- */
export class Cell {
  constructor(g) { this.g = g; this.tag = 0; }
  get cap() { return this.g.m.cap?.[this.g.me?.id]; }
  event(k, d, P) { const g = this.g, me = P?.me; switch (k) {
    case 'cuffed': { const v = g.vehs.get(d.id); for (const q of g.vehs.values()) q.seats = q.seats.map(o => o === d.pid ? null : o); v.seats[d.i] = d.pid; if (me) { Object.assign(P, { mode: 'seat', veh: d.id, seat: d.i, tl: null, fly: null, hp: Math.max(P.hp, 45), down: 0, trapped: 0, armed: 0, cuffed: 1, cell: null, kick: null, vy: 0 }); g.crack = null; g.seatPose(P); g.camK = null; g.cy = v.psi; g.ui.menu(null); g.ui.pop('You are under arrest'); fx.click(); } else if (P) { P.mode = 'seat'; P.veh = d.id; P.seat = d.i; } return true; }
    case 'jail': if (me) { const [s, x] = g.station.road(d.i, PLACE.cell(d.c)); Object.assign(P, { mode: 'foot', veh: null, s, x, y: 0, h: Math.PI, v: 0, cuffed: 0, cell: { i: d.i, c: d.c }, hp: Math.max(P.hp, 65), armed: 0, busy: 0, down: 0, trapped: 0, fly: null, vy: 0 }); g.crack = null; P.p.post = null; P.p.play('idle-a'); g.cy = Math.PI; g.camK = null; g.ui.fade(1); setTimeout(() => g.ui.fade(0), 700); fx.door(); } return true;
    case 'freed': if (me) { P.cuffed = 0; P.cell = null; g.crack = null; g.ui.menu(null); fx.good(); } return true;
    case 'ask': if (me) this.ask(); return true; case 'bang': g.bang(d); return true;
  } }
  ask() { const g = this.g; g.ui.menu('Inspector Rane wants a name and a place', [['Say nothing', () => g.toHost('talk', { a: 'quiet' })], ['Send her to the wrong place', () => g.toHost('talk', { a: 'lie' })]]); }
  // prompts; returns true when nothing else may be offered
  options(P, o) {
    const g = this.g, m = g.m, st = m.st, c = this.cap; if (P.cuffed && P.mode === 'seat') { o.push({ k: 'E', t: 'Kick the seat', fn: () => { if (!(P.kcd > g.t)) { P.kcd = g.t + 1.1; g.toHost('kick', {}); fx.punch(1); g.shake = .2; } } }); return true; }
    if (P.mode !== 'foot') return false; const S = g.station, i = S.find(P.s), [u, w] = i >= 0 ? S.local(i, P.s, P.x) : [99, 99], at = (p, r) => Math.hypot(u - p[0], w - p[1]) < r;
    if (P.cell && c?.st === 'cell') { const k = P.cell.c, dr = 'c' + k, y = 4.5 + k * 3, shut = !S.open(i, dr) && !st?.w[k], n = g.npcs.get('s1'), kneel = n?.on && !n.dead && Math.hypot(n.s - P.s, n.x - P.x) < 1.7 && S.sees(n, P) && n.a === 'fixing-kneeling'; if (kneel) o.push({ k: 'F', t: 'Knock the officer out', fn: () => { g.act('punch-cross', .6, 1.7, 1); g.later(.28, () => { fx.punch(1); g.toHost('hitn', { id: 's1', n: 999, ks: 0, kx: 0, quiet: 1 }); g.toHost('getkey', {}); P.armed = 1; g.ammo = 12; g.ui.pop('You have his keys and his pistol'); }); } }); else if (shut) { if (Math.abs(w - y) < 1 && u < 9.5) o.push(g.crack ? { k: 'E', t: 'Stop the needle in the green', fn: () => this.pin(dr) } : { k: 'E', t: 'Pick the cell lock', fn: () => { g.crack = { a: 0, z: 2, n: 0, max: 3 }; } }); if (st && (!st.call || !st.ill)) o.push({ k: 'F', t: 'What else can I do?', fn: () => this.menu(st) }); return true; } else if (st?.w[k] && u > 8.4) return false; }
    if (i < 0) return false; if (st && !(st.hot >= 1)) for (const n of g.npcs.values()) if (n.on && !n.dead && 'sr'.includes(n.id[0]) && Math.hypot(n.s - P.s, n.x - P.x) < 1.45 && Math.cos(n.h) * (P.s - n.s) + Math.sin(n.h) * (P.x - n.x) < .25 && S.sees(n, P)) { o.push({ k: 'F', t: 'Knock out from behind', fn: () => { g.act('punch-cross', .6, 1.7, 1); g.later(.28, () => { fx.punch(1); g.toHost('hitn', { id: n.id, n: 999, ks: 0, kx: 0, quiet: 1 }); }); } }); return true; }
    const act = !!S.state(i), quick = P.C.hack ?? 1, near = k => { const q = DOORS[k]; return at([(q[0] + q[2]) / 2, (q[1] + q[3]) / 2], 1.35); };
    for (const k in DOORS) { if (S.open(i, k) || !near(k)) continue; if (!act) { o.push({ k: '!', t: 'Locked. Nobody of yours is in here' }); return true; } if (k[0] === 'c') o.push(st.key ? { k: 'E', t: 'Unlock the cell', fn: () => g.toHost('door', { k }) } : { k: 'E', t: 'Break the cell lock', hold: 6 / quick, id: k, anim: 'fixing-kneeling', fn: () => g.toHost('door', { k }) }); else o.push(st.key ? { k: 'E', t: 'Unlock the door', fn: () => g.toHost('door', { k }) } : { k: 'E', t: k === 'back' ? 'Pick the back door' : 'Force the door', hold: (k === 'back' ? 4 : 3) / quick, id: k, fn: () => g.toHost('door', { k, loud: k !== 'back' }) }); return true; }
    if (act && at(PLACE.power, 1.5) && !(st.dark > 0)) { o.push({ k: 'E', t: 'Cut the power', hold: 2.4 / quick, id: 'power', fn: () => g.toHost('power', {}) }); return true; } if (act && m.case.st === 'evidence' && at(PLACE.case, 1.7)) { o.push({ k: 'E', t: 'Take the case', fn: () => { g.act('pickup-table', .7, 1.4); g.toHost('evidence', {}); } }); return true; }
    if (act && !st.key) for (const n of g.npcs.values()) if (n.on && n.dead && 's1 s0'.includes(n.id) && Math.hypot(n.s - P.s, n.x - P.x) < 1.6) { o.push({ k: 'E', t: 'Take the keys', fn: () => { g.act('pickup-table', .6, 1.5); g.toHost('getkey', {}); g.ui.pop('You have the keys'); } }); return true; } return false;
  }
  menu(st) { const g = this.g, l = []; if (!st.call) l.push(['Call the crew with your one phone call', () => g.toHost('call', {})]); if (!st.ill) l.push(['Pretend to be ill and wait for the officer', () => { g.act('laytoidle', .1); g.toHost('ill', {}); }]); if (!l.length) return; g.ui.menu('In the cell', l); }
  pin(k) { const g = this.g, c = g.crack, w = .5 - c.n * .1, d = Math.atan2(Math.sin(c.a - c.z), Math.cos(c.a - c.z)); c.z = c.a + 2 + Math.random() * 2.4; if (Math.abs(d) < w) { fx.good(); if (++c.n >= c.max) { g.crack = null; g.toHost('door', { k }); g.ui.pop('The cell is open. Stay low'); } } else { fx.bad(); g.shake = .1; g.toHost('noise', {}); } }
  // big instructions for everybody while someone is caught; true when they replace the normal goal
  objective(P, u) {
    const g = this.g, m = g.m, st = m.st, S = g.station, c = this.cap; if (P.cuffed) { const v = g.vehs.get(P.veh), i = S.spots.reduce((a, p, k) => Math.abs(p.s - v.s) < Math.abs(S.spots[a].s - v.s) ? k : a, 0), d = v.id === 'pv' ? 0 : Math.round(Math.abs(S.spots[i].s - v.s)); u.goal(v.id === 'pv' ? 'In the prison van' : 'Under arrest', 'Kick the seat to slow the driver down. Your crew can block, ram or shoot the car.'); u.meter(v.id === 'pv' ? 'Last chance' : 'Police station', v.id === 'pv' ? 1 : 1 - d / 3000, v.id === 'pv' ? '' : d + ' m', 1); return true; }
    if (P.cell && c?.st === 'cell' && st) { const out = S.open(P.cell.i, 'c' + P.cell.c) || st.w[P.cell.c]; u.goal(out ? 'Get out of the station' : 'You are in a cell', out ? 'The back door is through the office. Officers know the building.' : 'Pick the lock, use the menu with F, or wait for your crew.'); u.meter('Prison van', 1 - st.van / 300, time(st.van), st.van < 80); return true; }
    const l = Object.entries(m.cap ?? {}).filter(([id, q]) => q.st !== 'cuff' && id !== P.id); if (l.length) { const [id, q] = l[0], n = g.nameOf(id); if (q.st === 'cell' && st) { const d = Math.round(Math.abs(S.spots[q.i].s - P.s)), way = S.spots[q.i].s > P.s ? 'ahead' : 'behind you'; u.goal(`Break ${n} out of the police station`, d > 60 ? `It is ${d} m ${way}, on the right side of the road.` : 'Front door, power box at the back, or drive through the wall by the car park.'); u.meter('Prison van', 1 - st.van / 300, time(st.van), st.van < 80); return true; } const v = g.vehs.get(q.v), d = v ? Math.round(v.s - P.s) : 0; u.goal(q.st === 'van' ? `Stop the prison van. ${n} is inside` : `${n} was arrested. Stop that police car`, 'Block it and steal it, or wreck it.'); u.meter(q.st === 'van' ? 'Prison van' : 'Police car', clamp(1 - Math.abs(d) / 700, 0, 1), `${Math.abs(d)} m ${d >= 0 ? 'ahead' : 'behind'}`, 1); return true; }
    if (m.case.st === 'evidence' && st) { u.goal('Get the case back', 'It is in the evidence room of the police station.'); u.meter('Station', clamp(1 - Math.abs(S.spots[st.i].s - P.s) / 700, 0, 1), Math.round(Math.abs(S.spots[st.i].s - P.s)) + ' m'); return true; } return false;
  }
}
