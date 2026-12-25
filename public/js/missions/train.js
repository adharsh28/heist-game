// Mission 2, the Swiss Alps: the last train along Lake Uri carries the blue stone in its secure coach.
import * as THREE from 'three';
import { V3, clamp, damp, rng } from '../core.js';
import { at, heading } from '../world.js';
import { rail, TUNNELS, STATION, BRUNNEN, LIFT, PLATFORM, tunnelAt, mats, glows } from '../alps.js';
import { vehicle, person } from '../models.js';
import { turn } from '../game.js';
import { fx, score, rumble } from '../audio.js';
import { Q } from '../settings.js';
import { film } from './train-film.js';
const rnd = Math.random, pick = a => a[rnd() * a.length | 0], FL = 1.12, RT = 4.02;
// [model, middle of the car seen from the middle of the train, half length]
const CARS = [['train_engine', 37.4, 9.5], ['train_coach', 15.3, 12], ['train_coach', -9.5, 12], ['train_secure', -34.3, 12]], S = CARS[3][1];
const car = z => z > 27.6 ? 0 : z > 2.9 ? 1 : z > -21.9 ? 2 : 3, DOORS = [26.45, 4.15, 1.65, -20.65];
export const SIGNALS = [4640, 6680, 8620, 10480, 12340], AVALANCHE = 15820;
const secure = z => z < -21.9;

class Train {
  constructor(g) {
    this.g = g; this.floor = FL; this.roof = RT; const v = this.v = g.addVeh('truck', 'train'); this.cars = CARS.map(([k], i) => { if (!i) return v.m; const m = vehicle(k); g.scene.add(m); return m; }); this.dk = this.gk = this.sk = this.hk = this.vk = 0;
    const warm = { panel: .22, seat: .1, seat2: .08, wood: .05, floor: .08, trim: .1, crate: .05 }, seen = new Set(); for (const c of this.cars) c.traverse(o => { const m = o.material; if (!m || seen.has(m)) return; seen.add(m); if (m.name === 'lamp') m.emissiveIntensity = 2.6; else if (m.name === 'head') m.emissiveIntensity = 6; else if (m.name === 'glass') { m.envMapIntensity = .8; m.opacity = .16; } else if (warm[m.name]) { m.emissive.copy(m.color).multiply(new THREE.Color(1, .82, .56)); m.emissiveIntensity = warm[m.name]; } });
    const q = glows([V3(1, 1.55, 9.75), V3(-1, 1.55, 9.75), V3(0, 3.66, 8.7)], 0xffe6c0, 1.5); v.m.add(q); const t = glows([V3(1.1, 3.05, -12.15), V3(-1.1, 3.05, -12.15)], 0xff3020, .8); this.cars[3].add(t); const l = this.beam = new THREE.Mesh(new THREE.PlaneGeometry(9, 42).rotateX(-Math.PI / 2).translate(0, .14, 30), mats().light); l.renderOrder = 2; v.m.add(l);
  }
  get cut() { return this.g.m.cut; }
  base(i) { return i === 3 && this.cs != null ? this.cs : this.v.s + CARS[i][1]; }
  inside(L) { return L[1] < 3; }
  world(L, o = V3()) { const i = car(L[2]); return this.cars[i].localToWorld(o.set(L[0], L[1], L[2] - CARS[i][1])); }
  put(p, L, h) { this.world(L, p.position); p.quaternion.copy(this.cars[car(L[2])].quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), -h)); }
  road(L) { const i = car(L[2]), s = this.base(i) + L[2] - CARS[i][1]; return [s, rail(s)]; }
  goal() { return this.base(3); }
  speed(z) { return secure(z) && this.cut ? this.cut[1] : this.v.v; }
  near(s, x) { const side = Math.max(0, Math.abs(x - rail(s)) - 1.46), a = this.v.s - (this.cs != null ? 21.6 : 46.4), b = this.v.s + 46.9; let d = Math.max(0, a - s, s - b); if (this.cs != null) d = Math.min(d, Math.max(0, Math.abs(s - this.cs) - 12)); return Math.hypot(d, side); }
  zAt(s) { return this.cs != null && Math.abs(s - this.cs) < 13.5 ? s - this.cs + S : s - this.v.s; }
  landing(P, how) { const z = this.zAt(P.s); if (how === 'door') return [-.85, FL, DOORS.reduce((a, b) => Math.abs(b - z) < Math.abs(a - z) ? b : a)]; if (how === 'side') return [-.8, FL, S]; let r = clamp(z, -45.4, 26.6); for (const e of [2.9, -21.9]) if (Math.abs(r - e) < 1) r = e + Math.sign(r - e || 1); return [-.6, RT, r]; }
  exit(P, side) { const [s, x] = this.road(P.tl), v = this.speed(P.tl[2]); return { s, x: x + (side || 1) * 2.35, y: this.inside(P.tl) ? .7 : 3.2, v, psi: 0 }; }
  // how far from the middle someone can stand at this place inside the train
  width(z) { const i = car(z), l = z - CARS[i][1], a = Math.abs(l); if (a > 11.9) return .36; if (a > 10.5 && (i < 3 || l > 0)) return 1.12; if (a > 9.95 && (i < 3 || l > 0)) return .36; if (i < 3) return .34; return l > 9.35 ? 1.2 : l > 2.9 ? .48 : l > -2.3 ? 1.2 : l > -4.7 ? .7 : 1.2; }
  walk(P, L, roof, dt, was, I) {
    const g = this.g, m = g.m, i = car(L[2]);
    if (roof) {
      P.low = I.jump ? 1 : 0; if (L[2] < -46.2) return g.leaveTruck(0), true; L[2] = Math.min(L[2], 45); if (m.cut) L[2] = secure(was[1]) ? Math.min(L[2], -22.5) : Math.max(L[2], -21.3); if (Math.abs(L[0]) > 1.32) return g.leaveTruck(L[0] > 0 ? -1 : 1), true;
      L[1] = damp(L[1], (i ? RT : 3.84) - .2 * L[0] ** 2, 14, dt); const s = P.s, p = P.ps ?? s; P.ps = s; if (s > p && s - p < 9) for (const t of TUNNELS) for (const e of [t[0], t[1]]) if (p < e && s >= e && !P.low && this.speed(L[2]) > 3) { g.hurtMe(38, 'fall'); fx.crash(.8); g.shake = 1; if (P.hp > 0) { g.ui.pop('Hit the tunnel'); g.leaveTruck(1); } return true; } return;
    }
    P.low = 0; P.ps = null; const w = this.width(L[2]), a = Math.abs(L[0]); if (a > w) { if (this.width(was[1]) > w + .1) { L[0] = Math.sign(L[0]) * Math.max(w, a - 2.4 * dt); if (Math.abs(L[0]) > w + .03) L[2] = was[1]; } else L[0] = clamp(L[0], -w, w); }
    L[2] = clamp(L[2], S - 8, 26.95); if (!m.doors || m.cut) L[2] = secure(was[1]) ? Math.min(L[2], -22.45) : Math.max(L[2], -21.35);
  }
  pose(P, roof, mv, sp) { return !roof ? null : P.low ? 'crawl' : mv ? sp > 3 ? 'jog' : 'walk' : 'idle-a'; }
  room(c, P) { const i = car(P.tl[2]), o = this.cars[i], p = o.worldToLocal(c.clone()), me = P.tl[2] - CARS[i][1], out = z => Math.abs(z) > 10.25, seats = i < 3 && !out(p.z); p.x = clamp(p.x, seats ? -.8 : -1.15, seats ? .8 : 1.15); p.y = clamp(p.y, seats ? 2.42 : 1.75, 3.0); if (out(p.z) !== out(me)) p.x = clamp(p.x, -.36, .36); if (i === 3 && !this.g.m.doors) p.z = Math.min(p.z, 11.8); if (i === 1) p.z = Math.min(p.z, 11.85); if (i === 3) p.z = Math.max(p.z, -8.2); return o.localToWorld(p); }
  boxes() { return this.bx ??= this.cars.map((c, i) => [c, new THREE.Box3(V3(-1.46, .9, -CARS[i][2]), V3(1.46, 3.95, CARS[i][2]))]); }
  solid(P) { const x = rail(P.s), d = P.x - x; if (P.y > 3.2 || this.near(P.s, P.x) > .3) return false; const v = this.speed(this.zAt(P.s)); if (v > 6.5 && !(P.runCd > this.g.t)) { P.runCd = this.g.t + 1.2; this.g.hurtMe(v * 2.2, 'fall'); fx.punch(1); } P.x = x + Math.sign(d || 1) * 1.77; return false; }
  drive(I, dt) { const T = this.v; T.v = clamp(T.v + ((I.up ? .95 : 0) - (I.down ? 2.6 : 0) - .03) * dt, 0, 30); T.s = Math.min(T.s + T.v * dt, BRUNNEN + 60); T.x = rail(T.s); T.steer = T.psi = 0; }
  place(dt) {
    const T = this.v, m = this.g.m; if (m.cut) { if (this.cs == null || Math.abs(this.cs - m.cut[0]) > 25) this.cs = m.cut[0]; else this.cs = damp(this.cs + m.cut[1] * dt, m.cut[0], 7, dt); } else this.cs = null;
    const A = V3(), B = V3(), t = this.g.t; this.cars.forEach((o, i) => { const s = this.base(i), b = i ? 8.6 : 5.7; at(s + b, rail(s + b), .2, A); at(s - b, rail(s - b), .2, B); o.position.copy(A).add(B).multiplyScalar(.5); o.rotation.order = 'YXZ'; const k = clamp(this.speed(CARS[i][1]) / 22, 0, 1); o.rotation.set(-Math.atan2(A.y - B.y, 2 * b), Math.atan2(A.x - B.x, A.z - B.z), (Math.sin(t * 2.3 + i * 1.7) + .5 * Math.sin(t * 5.1 + i)) * .0045 * k); o.visible = !!T.on; o.updateMatrixWorld(); });
  }
  draw(dt) {
    const g = this.g, T = this.v, m = g.m; for (const c of this.cars) c.visible = !!T.on && Math.abs(T.s - g.me.s) < 1500; if (!T.on) return; const [, a, b, s] = this.cars.map(c => c.part); this.dk = damp(this.dk, m.open ? 1 : 0, 2.6, dt); for (const p of [a, b]) for (const e of ['l', 'r']) for (const k of [1, 2]) { const d = p[`door_${e}${k}`]; if (d) { d.position.z = (k === 1 ? -1.02 : 1.02) * this.dk; d.position.x = (e === 'l' ? .07 : -.07) * Math.min(1, this.dk * 6); } }
    if (!this.set) { this.set = 1; a.gate_b.rotation.y = -1.65; b.gate_f.rotation.y = 1.65; b.gate_b.rotation.y = -1.65; } this.gk = damp(this.gk, m.doors ? 1 : 0, 4, dt); s.gate_f.rotation.y = 1.65 * this.gk; this.sk = damp(this.sk, m.side ? 1 : 0, 2.5, dt); s.cargo_r1.position.z = 2.15 * this.sk; s.cargo_r1.position.x = -.08 * Math.min(1, this.sk * 5); this.hk = damp(this.hk, m.hatch ? 1 : 0, 4, dt); s.hatch.position.x = .95 * this.hk; this.vk = damp(this.vk, m.pins >= 4 ? 1 : 0, 2.6, dt); s.vault_door.rotation.y = 1.85 * this.vk; if (g.crack) s.dial.rotation.z = g.crack.a;
  }
  shelf() { return [0, 1.62, S - 9.65]; }
}

/* ---------- passengers: only scenery, so every player has their own ---------- */
class Passengers {
  constructor(g) { this.g = g; const r = rng(12), seats = []; for (const i of [1, 2]) for (let k = 0; k < 9; k++) for (const e of [-1, 1]) for (const x of [-1.09, -.66, .66, 1.09]) seats.push([x, CARS[i][1] - 8 + k * 2 + e * .74, e]); seats.sort(() => r() - .5); this.l = seats.slice(0, 26).map(([x, z, e], i) => { const p = person('civ' + (1 + i % 6)); p.play(r() < .3 ? 'sitting-talking' : 'sitting-idle', { at: r() * 9 }); g.scene.add(p); return { p, L: [x, FL + .02, z], h: e > 0 ? Math.PI : 0, k: i }; }); this.n = 0; }
  tick(dt) { const g = this.g, T = g.C.v, n = Math.round(17 * Q.people), on = T.on && Math.abs(g.me.s - T.s) < 130; this.n ^= 1; for (const q of this.l) { const v = q.p.visible = on && q.k < n; if (!v) continue; g.C.put(q.p, q.L, q.h); if (g.m.alert && !q.p.post) q.p.post = duck; if (!g.m.alert && q.p.post) q.p.post = null; if ((q.k & 1) === this.n && Math.abs(q.L[2] - (g.me.tl?.[2] ?? 99)) < 40) q.p.tick(dt * 2); else if (!q.t) { q.t = 1; q.p.tick(.1); } } }
}
const QQ = new THREE.Quaternion(), EE = new THREE.Euler(), bend = (b, x) => b?.quaternion.multiply(QQ.setFromEuler(EE.set(x, 0, 0)));
function duck(p) { bend(p.bone.spine_01, .55); bend(p.bone.spine_02, .45); bend(p.bone.neck_01, .4); }

export const train = {
  id: 'train', place: 'alps', first: 'board', last: 'escape', pins: 4, cop: 'alpcop', night: 1, safe: LIFT, start: STATION,
  title: 'The blue stone', where: 'Swiss Alps · 10:40 pm', blurb: 'The last train along Lake Uri carries the second stone in a guarded coach. Take it before the train reaches Brunnen, then race down the lake road to a closed ski lift.', ways: ['Walk through the coaches', 'Cross the roof', 'Uncouple the last coach', 'Stop the train'], bring: 'The old ski lift',
  won: 'The blue stone is hidden in the old ski lift.', film,
  lobby: { s: STATION + 6, x: -9.0, y: PLATFORM.y, cars: { red: [STATION + 8, -2.6, .45], graphite: [STATION + 11, 2.6, -.4], bluebike: [STATION + 2.5, -4.9, .8], yellowbike: [STATION + 3.5, 1.0, -.7] } },
  flight: t => { const s = 5600 + t * 9 % 6000; return [s + 90, [s, -34, 9], [s + 110, -4, 7]]; },
  backdrop(g, dt) { const T = g.C.v; Object.assign(T, { on: 1, s: STATION, x: rail(STATION), v: 0 }); g.m.open = 1; g.me ??= { s: STATION }; g.C.place(dt); g.C.draw(dt); g.C.cars.forEach(c => { c.visible = true; }); this.helicopter(g, dt, 0); },
  fresh: () => ({ wait: 0, stop: 0, sig: 0, cut: null, key: 0, side: 0, hatch: 0, open: 0, av: 0, avd: 0 }),
  build(g) { g.C = new Train(g); for (let i = 0; i < 4; i++) g.addNpc('g' + i, 'railguard'); g.addNpc('k0', 'conductor'); g.pax = new Passengers(g); this.boxes(g); this.heli(g); this.slide(g); },
  begin(g, cp, put) {
    const esc = cp === 'escape', T = put('truck', STATION, rail(STATION), 0); g.pax.l.forEach(q => { q.t = 0; }); g.actors?.forEach(p => p.removeFromParent()); g.actors = null; g.C.cs = null;
    if (esc) { const s0 = 11250; put('red', s0 + 14, 2.7, 26); put('graphite', s0, 2.7, 26); put('bluebike', s0 + 26, 2.7, 26); put('yellowbike', s0 + 8, -.4, 26); g.seatCrew(); T.s = s0 - 700; T.x = rail(T.s); Object.assign(g.m, { doors: 1, pins: 4, alert: 1, case: { st: 'held', by: g.net.room.host, s: 0, x: 0 } }); score('escape'); g.ui.say('kabir', 'We have the stone. Down the lake road, all the way to the old ski lift!', 4); return; }
    put('red', STATION + 9, 5.9); put('graphite', STATION - 1, 5.9); put('bluebike', STATION - 9, 6.2); put('yellowbike', STATION - 14, 6.2); T.seats[0] = 'ai'; g.m.open = 1; g.m.wait = 45; let i = 0; for (const P of g.players.values()) { Object.assign(P, { mode: 'foot', veh: null, s: STATION + 3 + i * 1.5, x: -8.7 - (i % 2) * 1.6, y: PLATFORM.y, h: -1.4 }); P.p.post = null; P.p.play('idle-a'); i++; } g.cy = -1.3; score('ready'); g.ui.say('kabir', 'Last coach, behind a locked door. Take a seat, take the roof, or take the road. Move.', 5);
  },
  aboard(g, P, o) {
    const C = g.C, T = C.v, m = g.m, L = P.tl, z = L[2], i = car(z), l = z - CARS[i][1], roof = L[1] > 3, v = Math.abs(C.speed(z)), hot = k => g.police?.learned.includes(k) ? 1.6 : 1, hack = P.C.hack ?? 1, slowNow = v < 1.2, vaulted = m.case.st === 'vault';
    if (roof) {
      if (Math.abs(z - (S + 1.9)) < 1.4 && vaulted) o.push(m.hatch ? { k: 'E', t: 'Drop through the hatch', fn: () => g.hop([0, FL, S + 1], .6, .2) } : { k: 'E', t: 'Force the roof hatch', hold: 5 * hot('roof'), id: 'hatch', anim: 'fixing-kneeling', fn: () => g.toHost('open', { how: 'hatch' }) });
      else if (i && i < 3 && Math.abs(l) > 9.4 && !(i === 2 && l < 0)) o.push({ k: 'E', t: 'Climb down inside', fn: () => g.hop([0, FL, CARS[i][1] + Math.sign(l) * 11.1], .8, .2) }); else if (z > 41 && T.seats[0] === 'ai') o.push({ k: 'E', t: 'Throw the driver out', hold: 1.4, id: 'jack', fn: () => g.toHost('enter', { id: 'truck', jack: 1 }) }); else if (z > 41 && !T.seats[0]) o.push({ k: 'E', t: 'Climb into the cab', fn: () => g.toHost('enter', { id: 'truck' }) });
      if (!m.cut && z > -24 && z < -19.6) o.push(this.uncouple(g, hot)); const q = g.mateCar(P.s, P.x, 9.5); if (q) o.push(g.jumpPrompt(q)); else if (slowNow) o.push({ k: 'F', t: 'Climb down', fn: () => g.leaveTruck(1) }); return;
    }
    const calm = !m.alert && [...g.npcs.values()].find(n => n.on && n.tr && !n.dead && n.id[0] === 'g' && Math.hypot(n.lx - L[0], n.lz - z) < 1.35); if (calm) o.push({ k: 'F', t: 'Knock the guard out', fn: () => { g.act('punch-cross', .6, 1.7, 1); g.later(.28, () => { fx.punch(1); g.toHost('hitn', { id: calm.id, n: 999, ks: 0, kx: 0, quiet: 1 }); }); } });
    if (i === 2 && l < -10.3 && !m.cut) { if (!m.doors) o.push(m.key ? { k: 'E', t: 'Unlock the last coach', fn: () => g.toHost('open', { how: 'key' }) } : { k: 'E', t: hack > 1 ? 'Hack the lock' : 'Pick the lock', hold: 9 / hack * hot('hack'), id: 'lock', fn: () => g.toHost('open', { how: 'hack' }) }); if (!calm) o.push(this.uncouple(g, hot)); return; }
    if (i && i < 3 && Math.abs(l) > 10.3) { o.push({ k: 'E', t: 'Climb to the roof', fn: () => g.hop([0, RT, CARS[i][1] + Math.sign(l) * 10.6], .9, .6) }); if (!calm) { const q = g.mateCar(P.s, P.x, 9.5); o.push(q ? g.jumpPrompt(q) : { k: 'F', t: slowNow ? 'Get off' : 'Jump off the train', quiet: slowNow ? 0 : 1, fn: () => g.leaveTruck(1) }); } return; }
    if (i && i < 3 && Math.abs(l) > 9.2) o.push({ k: 'E', t: 'Pull the emergency brake', hold: .8, id: 'brake', fn: () => g.toHost('brake', {}) });
    if (i === 3) { if (z < S - 6.9 && vaulted) o.push(g.guardsNear(z, 16) ? { k: '!', t: 'Deal with the guards first' } : g.vaultPrompt()); else if (Math.abs(l) < 1.5) { const q = m.side && g.mateCar(P.s, P.x, 10); o.push(!m.side ? { k: 'E', t: 'Open the side door', hold: 1, id: 'side', fn: () => g.toHost('open', { how: 'inside' }) } : q ? g.jumpPrompt(q) : { k: 'F', t: slowNow ? 'Get off' : 'Jump off the train', fn: () => g.leaveTruck(1) }); } if (l > 10.3 && !m.cut) o.push(this.uncouple(g, hot)); }
  },
  uncouple(g, hot) { return { k: 'F', t: 'Uncouple the last coach', hold: 4 * hot('jump'), id: 'cut', anim: 'fixing-kneeling', fn: () => g.toHost('cut', {}) }; },
  fromCar(g, v, o) { const C = g.C; if (!C.v.on || C.near(v.s, v.x) > 4.4 * (g.me.C.leap ?? 1)) return; const z = C.zAt(v.s), door = DOORS.some(d => Math.abs(d - z) < 2.4), side = g.m.side && Math.abs(z - S) < 2.6; o.push({ k: 'E', t: side ? 'Jump into the last coach' : door ? 'Jump to the coach door' : 'Jump onto the roof', fn: () => g.boardTruck(side ? 'side' : door ? 'door' : 'roof') }); },
  onFoot(g, P, o) {
    const C = g.C, m = g.m; if (C.v.on && C.near(P.s, P.x) < 1.5 && P.y < 2) { const z = C.zAt(P.s), v = Math.abs(C.speed(z)); if (v < 7) { if (DOORS.some(d => Math.abs(d - z) < 1.7)) { o.push({ k: 'E', t: 'Board the train', fn: () => g.boardTruck('door') }); return true; } if (Math.abs(z - S) < 1.9 && v < 2) { o.push(m.side ? { k: 'E', t: 'Climb into the coach', fn: () => g.boardTruck('side') } : { k: 'E', t: 'Break the side door open', hold: 8 * (g.police?.learned.includes('ram') ? 1.6 : 1), id: 'sidelock', anim: 'fixing-kneeling', fn: () => g.toHost('open', { how: 'side' }) }); return true; } } }
    const b = SIGNALS.find(s => Math.hypot(s - P.s, -7.6 - P.x) < 1.7); if (b && m.sig !== b && m.case.st === 'vault') { o.push({ k: 'E', t: 'Set the signal to red', hold: 3 / (P.C.hack ?? 1), id: 'sig', fn: () => g.toHost('signal', { s: b }) }); return true; }
  },
  objective(g, P, u) {
    if (P.veh === 'truck' && P.mode === 'seat') { u.goal('You are driving the train', 'W to go, S to brake. Stop it where the crew can reach the last coach.'); return u.meter('Speed', Math.abs(g.C.v.v) / 30, Math.round(g.C.v.v * 3.6) + ' km/h'); }
    const m = g.m, C = g.C, T = C.v, km = Math.max(0, BRUNNEN - 30 - T.s - 47), left = (km / 1000).toFixed(1) + ' km';
    if (P.tl && P.tl[1] > 3 && C.speed(P.tl[2]) > 3) { let e = 1e9; for (const t of TUNNELS) for (const q of [t[0], t[1]]) if (q > P.s && q < e) e = q; if (e - P.s < 170) { u.goal('Low beam ahead. Lie down!', 'Hold Space until you are under it.'); return u.meter(P.low ? 'Flat on the roof' : 'Get down', 1 - (e - P.s) / 170, Math.round(e - P.s) + ' m', !P.low); } }
    if (m.case.st === 'vault') {
      if (P.tl && P.tl[1] < 3 && secure(P.tl[2])) { const n = g.guardsNear(P.tl[2], 16); u.goal(n ? 'Take out the guards' : 'Crack the vault', n ? 'Fists or pistol. Right mouse blocks.' : 'It is at the back of this coach.'); return u.meter(n ? 'Guards' : 'Vault', n ? n / 3 : m.pins / 4, n ? n + ' left' : m.pins + ' of 4 pins'); }
      if (m.wait > 0) { u.goal(P.tl ? 'You are on board' : 'Get on the train', P.tl ? 'Keep the pistol away and nobody will notice you.' : 'Walk in with the passengers, or take a car and follow it.'); return u.meter('Leaves in', 1 - m.wait / 45, Math.ceil(m.wait) + ' s'); }
      if (P.tl) u.goal('Reach the last coach', P.tl[1] > 3 ? 'There is a hatch on its roof. Lie down for every tunnel.' : m.doors ? 'The door is open. Go in.' : 'The door is locked: pick it, knock out the guard for his key, or go over the roof.'); else { const d = Math.max(0, Math.round(Math.abs(C.goal() - P.s) - 12)); if (m.cut) { u.goal('The last coach is loose. Get to it', 'Break its side door open. The police are on their way.'); return u.meter('Coach', clamp(1 - d / 500, 0, 1), d + ' m'); } u.goal('Get on the train', 'Drive beside it and jump, or race ahead to a signal box and turn it red.'); if (C.near(P.s, P.x) > 60) return u.meter('Last coach', clamp(1 - d / 600, 0, 1), d + ' m'); } return u.meter('To Brunnen', 1 - km / 11300, left, km < 2500);
    }
    const H = g.players.get(m.case.by); if (P.tl) { u.goal('Get off the train', T.v > 8 && !(secure(P.tl[2]) && m.cut) ? 'A car is parked by the road ahead. Jump, or pull the brake.' : 'A car is parked by the road.'); return g.heatMeter(); }
    if (!m.avd && P.s < AVALANCHE + 1200) { const d = AVALANCHE - P.s; if (m.av) { u.goal('Avalanche! Do not slow down', 'It is right behind you.'); return u.meter('Snow', clamp(1 - (P.s - m.av) / 200, 0, 1), Math.max(0, Math.round(P.s - m.av)) + ' m', 1); } if (d < 900) u.goal('The slope above is loose. Go faster!', 'Stay above 115 km/h and the snow will stop the police.'); else u.goal(H === P ? 'You have the stone. Lose the police' : `Protect ${H?.name ?? 'the stone'}`, 'Follow the lake road through Brunnen.'); return g.heatMeter(); }
    const d = Math.max(0, Math.round(LIFT - P.s)); u.goal('Bring the stone to the ski lift', 'The old timber hall at the end of the valley road.'); u.meter('Ski lift', clamp(1 - d / 1600, 0, 1), d + ' m');
  },
  lamps(g) { const l = g.world.lampsFixed, P = g.me; if (!P?.tl || P.tl[1] > 3) return l; const i = car(P.tl[2]), k = Math.round((P.tl[2] - CARS[i][1]) / 4); return [...l, ...[-1, 0, 1].map(e => clamp((k + e) * 4, -10, 10)).map(z => ({ p: g.C.cars[i].localToWorld(V3(0, 2.45, z)), c: i === 3 ? 0xf4f1ea : 0xffeed8, i: 1.9, d: 8 }))]; },
  draw(g, dt) {
    { const L = g.me.tl, i = L && L[1] < 3 ? car(L[2]) : -1; g.world.snow.shelter(i < 0 ? null : g.C.cars[i].matrixWorld); }
    g.pax.tick(dt); const T = g.C.v, P = g.me, d = g.C.near(P.s, P.x), ins = P.tl && P.tl[1] < 3, v = P.tl ? g.C.speed(P.tl[2]) : T.v; rumble(T.on ? v : 0, P.tl ? ins ? .8 : 1 : clamp(1 - d / 90, 0, 1) ** 2, ins); this.cl = (this.cl ?? 0) + v * dt; if (this.cl > 12.4) { this.cl = 0; if (P.tl || d < 40) { const k = P.tl ? .5 : .5 * (1 - d / 40); fx.clack(k); g.later(.09, () => fx.clack(k * .7)); } }
    const m = g.m; this.helicopter(g, dt, m.heat >= 4 && m.case.st !== 'vault' && !m.avd ? 1 : 0); this.snowslide(g, dt); for (const b of g.sigs) { const on = m.sig === b.s; b.r.emissiveIntensity = on ? 9 : .15; b.g.emissiveIntensity = on ? .15 : 6; }
    if (m.av && !m.avd && !P.tl && P.hp > 0 && P.s < m.av && P.s > AVALANCHE - 90 && !(P.sno > g.t)) { P.sno = g.t + 4; g.ui.pop('Buried by the snow'); if (P.mode === 'seat' && P.seat === 0) g.toHost('dmg', { id: P.veh, n: 999 }); g.hurtMe(75, 'fall'); g.shake = 1; }
  },
  /* ---------- things beside the track ---------- */
  boxes(g) { const m = mats(), b = (p, w, h, d, x, y, z, ma) => { const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ma); e.position.set(-x, y, z); e.castShadow = true; p.add(e); return e; }; g.sigs = SIGNALS.map(s => { const q = new THREE.Group(); q.position.copy(at(s)); q.rotation.y = heading(s); const lamp = c => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c }); const r = lamp(0xff2010), gr = lamp(0x20ff70); b(q, .7, 1.25, .5, -7.6, .62, 0, m.steel); b(q, .5, .06, .06, -7.6, 1.0, -.28, m.dark); b(q, .14, 5.4, .14, -7.7, 2.7, 1.2, m.dark); b(q, .5, 1.1, .3, -7.7, 5.2, 1.2, m.dark); for (const [y, l] of [[5.5, r], [4.95, gr]]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .06, 18).rotateX(Math.PI / 2), l); e.position.set(7.7, y, 1.03); q.add(e); } g.scene.add(q); return { s, r, g: gr }; }); },
  heli(g) { const h = g.heli = vehicle('helicopter'), c = new THREE.Mesh(new THREE.ConeGeometry(5.4, 44, 28, 1, true).translate(0, -22, 0), new THREE.MeshBasicMaterial({ color: 0x9fb8e0, transparent: true, opacity: .05, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); h.cone = c; g.scene.add(h, c); const p = h.pool = new THREE.Mesh(new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: mats().glow, color: 0xbfd0ee, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4 })); g.scene.add(p); h.k = 0; h.pos = V3(); h.aim = V3(); for (const o of [h, c, p]) o.visible = false; },
  helicopter(g, dt, on) { const h = g.heli, H = g.players.get(g.m.case.by) ?? g.me; h.k = damp(h.k, on, on ? .5 : .35, dt); const vis = h.k > .02 && !!H?.p; h.visible = h.cone.visible = h.pool.visible = vis; if (!vis) { h.pos.set(0, 0, 0); return; } const t = g.t, s = H.s, hid = !!tunnelAt(s), to = at(s + 44 + Math.sin(t * .23) * 16, -13 + Math.sin(t * .31) * 10, 24 + (1 - h.k) * 160 + (hid ? 34 : 0) + Math.sin(t * .7) * 1.5); if (h.pos.lengthSq() < 1) h.pos.copy(to); const v = to.clone().sub(h.pos); h.pos.addScaledVector(v, 1 - Math.exp(-1.7 * dt)); h.position.copy(h.pos); h.rotation.order = 'YXZ'; h.rotation.set(clamp(v.length() * .012, 0, .3), heading(s) + Math.sin(t * .3) * .3, Math.sin(t * .5) * .08); h.part.rotor.rotation.y = t * 31; h.part.tailrotor.rotation.x = t * 44; const p = at(H.s, H.x, .05); p.x += Math.sin(t * .9) * 1.6; p.z += Math.cos(t * .7) * 1.6; h.aim.lerp(p, h.aim.lengthSq() < 1 ? 1 : 1 - Math.exp(-3 * dt)); h.cone.position.copy(h.pos).add(V3(0, .5, 0)); const dir = h.aim.clone().sub(h.cone.position), len = dir.length(); h.cone.quaternion.setFromUnitVectors(V3(0, -1, 0), dir.normalize()); h.cone.scale.set(1, len / 44, 1); h.pool.position.copy(h.aim); h.cone.visible = h.pool.visible = !hid; const near = clamp(1 - h.pos.distanceTo(g.cam.position) / 160, 0, 1); if ((h.chop = (h.chop ?? 0) - dt) < 0) { h.chop = .085; fx.chop(near); } },
  // An avalanche: a wall of powder that runs along the road behind the crew, and the heap it leaves behind.
  slide(g) { const m = mats(), geo = new THREE.IcosahedronGeometry(1, 1), n = 90, I = g.heap = new THREE.InstancedMesh(geo, m.bank, n), o = new THREE.Object3D(), r = rng(5); for (let i = 0; i < n; i++) { const x = -8 + r() * 26, s = AVALANCHE - 46 + r() * 52, e = 1.2 + r() * 2.7; at(s, x, .2 + r() * 1.6 + Math.max(0, x) * .12, o.position); o.rotation.set(r() * 6, r() * 6, r() * 6); o.scale.set(e * 1.3, e, e * 1.2); o.updateMatrix(); I.setMatrixAt(i, o.matrix); } I.castShadow = I.receiveShadow = true; I.computeBoundingSphere(); I.visible = false; g.scene.add(I); },
  snowslide(g, dt) { const m = g.m; g.heap.visible = m.av > AVALANCHE || !!m.avd; if (!m.av || m.avd || Math.abs(g.me.s - m.av) > 700) { g.avs = null; return; } g.avs = g.avs == null ? m.av : damp(g.avs + 45 * dt, m.av, 4, dt); g.shake = Math.max(g.shake, .16 * clamp(1 - Math.abs(g.me.s - g.avs) / 260, 0, 1)); if ((this.gr = (this.gr ?? 0) - dt) < 0) { this.gr = .5; fx.roar(clamp(1 - Math.abs(g.me.s - g.avs) / 320, .1, 1)); } for (let k = 0; k < 3; k++) { const x = -9 + rnd() * 30, p = at(g.avs - rnd() * 16, x, 1 + rnd() * 5 + Math.max(0, x) * .3); g.smoke(p, k ? 0xc6d2e6 : 0xeef4ff, .62, 4.2 + rnd() * 3.4); } },

  /* ---------- the host's side ---------- */
  host: {
    trafficTo: 15200, blockFrom: 1e9, blockTo: AVALANCHE - 1000, blockEvery: 1500,
    reset(h, cp) { const g = h.g; h.al = 0; h.sigT = 0; if (cp === 'escape') { h.block = 12600; h.cop(60, 2.7); h.cop(85, -2.7); return; } const p = [['g0', 0, -4, -18.6, 1.2], ['g1', 0, -26.6], ['g2', .5, -36.6], ['g3', -.45, -39.6], ['k0', 0, 20, -16.5, 25.6]]; for (const [id, lx, lz, a, b] of p) Object.assign(g.npcs.get(id), { on: 1, tr: 1, lx, lz, h: 0, a: 'idle-a', cd: 1 + rnd(), busy: 0, path: b != null ? [a, b] : null, dir: -1, rest: 2, sus: 0, calm: 1 }); },
    lost: (h, v, P, i) => h.g.m.av || v.s > AVALANCHE - 90 ? AVALANCHE - 62 - i * 7 : null,
    alarm(h, why) { const m = h.g.m; if (m.alert) return; m.alert = 1; if (m.wait > 4) m.wait = 4; h.g.emit('say', ['Guard', why, 3]); score0(h.g); },
    event(h, k, d, P) {
      const g = h.g, m = g.m; switch (k) {
        case 'open': { const w = d.how; if (w === 'hatch') { m.hatch = 1; h.used('roof'); g.emit('pop', 'The hatch is open'); } else if (w === 'side' || w === 'inside') { m.side = 1; if (w === 'side') { h.used('ram'); this.alarm(h, 'They are breaking the side door!'); } g.emit('pop', 'The side door is open'); } else if (!m.doors) { m.doors = 1; h.used(w === 'key' ? null : 'hack'); g.emit('pop', w === 'key' ? 'Unlocked with the guard’s key' : 'The lock is open'); } return true; }
        case 'cut': if (!m.cut) { h.used('jump'); const T = h.V('truck'); m.cut = [T.s + S, T.v]; m.doors = 0; g.emit('pop', 'The last coach is loose'); g.emit('say', ['arjun', 'It is rolling to a stop. Get inside before the police do!', 4]); h.al = Math.max(h.al, 1); } return true;
        case 'brake': m.stop = 32; g.emit('feed', P.name + ' pulled the brake'); this.alarm(h, 'Who pulled the brake? Check every coach!'); return true;
        case 'signal': { m.sig = d.s; h.sigT = 45; const T = h.V('truck'), e = d.s - T.s - 47; g.emit('pop', e > 0 ? 'The signal is red. The train will stop here' : 'Too late, the train has passed'); if (e <= 0) m.sig = 0; return true; }
        case 'aboard': if (d.roof) h.used('roof'); return true; case 'steer': return true;
      }
    },
    hurt(h, n, d, P) { if ((n.id === 'g0' || n.id === 'g1') && !h.g.m.key && !h.g.m.doors && n.hp - d.n <= 0 && P) { h.g.m.key = 1; h.g.emit('pop', P.name + ' has the key to the last coach'); } if (!d.quiet) this.alarm(h, 'Attack! Stop the train robbers!'); },
    knock(n, d) { n.lz = clamp(n.lz + d.ks * .06, secure(n.lz) ? S - 7.8 : -21, secure(n.lz) ? -22.8 : 26); },
    taken(h) { const g = h.g, T = h.V('truck'), s = g.C.goal(), free = ['graphite', 'red', 'bluebike', 'yellowbike'].map(i => h.V(i)).filter(v => v.seats.every(o => !o)), off = g.C.speed(S) > 5 ? [430, 520] : [38, 52]; free.slice(0, g.players.size > 2 ? 2 : 1).forEach((v, i) => { if (v.burnt) g.fixBurnt(v); let q = s + off[i]; const t = tunnelAt(q); if (t) q = t[1] + 25 + i * 14; Object.assign(v, { on: 1, st: 0, hp: v.K.hp, s: q, x: 5.6, y: 0, v: 0, psi: 0, lat: 0, vy: 0, net: null }); }); h.block = h.lead + 1500; this.alarm(h, 'The vault is open!'); g.emit('say', ['kabir', 'That is the one. Off the train, down the lake road, all the way to the ski lift!', 4]); },
    carrier(h, dt) {
      const g = h.g, m = g.m, T = h.V('truck'); if (!T.on) return; if (m.cut) { m.cut[1] = Math.max(0, m.cut[1] - .8 * dt); m.cut[0] += m.cut[1] * dt; } if (!h.free(T)) { m.wait = m.stop = 0; m.open = T.v < .3 ? 1 : 0; return; } const ai = h.ai(T), nose = T.s + 47; let want = 23, brake = 1.1;
      if (m.wait > 0) { m.wait = Math.max(0, m.wait - dt); want = 0; if (!m.wait) { m.open = 0; g.emit('whistle', {}); } } if (m.stop > 0) { want = 0; brake = 2; if (T.v < .2) { m.open = 1; m.stop -= dt; if (m.stop <= 0) { m.stop = 0; m.open = 0; g.emit('whistle', {}); } } }
      if (m.sig) { const d = m.sig - nose; if (d < -30) m.sig = 0; else if (d < 340) { want = Math.min(want, Math.sqrt(1.7 * Math.max(0, d - 8))); brake = 1.5; if (T.v < .5) { want = 0; m.open = 1; if ((h.sigT -= dt) < 0) { m.sig = 0; m.open = 0; g.emit('whistle', {}); } } } } if (!ai) { want = 0; brake = 1.6; } if (nose > BRUNNEN - 260) want = Math.min(want, Math.max(3, (BRUNNEN - nose) * .11));
      T.v = Math.max(0, T.v + clamp(want - T.v, -brake * dt, .66 * dt)); T.s += T.v * dt; T.x = rail(T.s); T.psi = 0;
    },
    idle(h, v, i, dt) { const g = h.g, C = g.C, m = g.m, to = m.cut || C.v.v < 1 ? C.goal() + (i % 2 ? 9 : -9) * (1 + (i >> 1)) : C.goal() - 26 - i * 10, lane = i % 2 ? -2.7 : 2.7; if (Math.abs(v.s - to) < 6 && (m.cut?.[1] ?? C.v.v) < 1) { v.v = damp(v.v, 0, 3, dt); g.move(v, dt); if (v.v < 1 && !(v.dep > g.t)) { v.dep = g.t + 40; h.deploy(v, -1); if (h.level > 2) h.deploy(v, 1); } return; } h.steerTo(v, to, lane, dt, { base: m.cut ? 0 : C.v.v, max: 46 }); }, // police without anyone to chase stay with the train
    guard(h, n, dt) {
      const g = h.g, m = g.m, reach = z => !(m.cut || !m.doors) || secure(z) === secure(n.lz), foes = h.ps.filter(P => P.tl && P.tl[1] < 3 && reach(P.tl[2])), go = (z, sp) => { const w = g.C.width(n.lz); n.lz += Math.sign(z - n.lz) * Math.min(Math.abs(z - n.lz), sp * dt); n.lx = damp(n.lx, clamp(n.lx, -w, w), 6, dt); };
      if (n.id === 'k0' && m.alert) { n.a = 'crouch-idle'; n.aim = null; return; }
      if (!m.alert) {
        n.aim = null; if (n.path && !n.busy) { if (n.rest > 0) { n.rest -= dt; n.a = 'idle-a'; } else { const to = n.path[n.dir > 0 ? 1 : 0]; if (Math.abs(to - n.lz) < .1) { n.dir *= -1; n.rest = 3 + rnd() * 4; } else { n.a = 'walk'; n.h = turn(n.h, n.dir > 0 ? 0 : Math.PI, 5, dt); const blocked = [...g.npcs.values(), ...foes.map(P => ({ on: 1, lz: P.tl[2], lx: P.tl[0] }))].some(q => q !== n && q.on && !q.dead && (q.lz - n.lz) * n.dir > 0 && Math.abs(q.lz - n.lz) < .9 && Math.abs(q.lx) < .45); if (blocked) { n.a = 'idle-a'; n.rest = .6; } else go(to, 1.15); } } } else if (!n.path && !n.busy) { n.a = 'idle-a'; n.h = turn(n.h, 0, 3, dt); }
        for (const P of foes) { const dz = P.tl[2] - n.lz, d = Math.abs(dz), sees = d < 13 && (Math.cos(n.h) * dz > 0 || d < 1.2) && car(P.tl[2]) === car(n.lz); if (!sees) { n.sus = Math.max(0, n.sus - dt * .3); continue; } if (P.armed) n.sus += dt * 2.4; else if (n.id !== 'k0' && secure(P.tl[2])) n.sus += dt * (P.busy ? 2 : 1.2); if (n.sus > .8) return this.alarm(h, P.armed ? 'He has a gun! Alarm!' : 'Nobody is allowed in here! Alarm!'); } return;
      }
      let f = null, fd = 1e9; for (const P of foes) { const d = Math.hypot(P.tl[0] - n.lx, P.tl[2] - n.lz); if (d < fd) { fd = d; f = P; } } if (!f || fd > 42) { n.aim = null; if (!n.busy) n.a = 'fighting-idle'; return; } const dx = f.tl[0] - n.lx, dz = f.tl[2] - n.lz; n.h = turn(n.h, Math.atan2(-dx, dz), 8, dt); if (n.busy) return;
      const pals = [...g.npcs.values()].filter(q => q !== n && q.on && q.tr && !q.dead && q.id[0] === 'g'), ahead = pals.some(q => (q.lz - n.lz) * Math.sign(dz) > 0 && Math.abs(q.lz - n.lz) < Math.abs(dz)), block = pals.some(q => (q.lz - n.lz) * Math.sign(dz) > 0 && Math.abs(q.lz - n.lz) < .75);
      if (fd < 1.3) { n.aim = null; n.a = 'fighting-idle'; if (n.cd < 0) { n.cd = .95 + rnd() * 1.1; h.strike(n, f, -dx, dz); } } else if (fd > 3.4 && fd < 22 && !ahead) { n.aim = f.id; n.a = 'pistol-idle-aim'; if (n.cd < 0) { n.cd = 1.5 + rnd() * 1.4; g.emit('nshot', { n: n.id, pid: f.id, hit: rnd() < .3 + .025 * h.level, dmg: 7 * h.hard() }); if (rnd() < .5) n.adv = g.t + 1.1; } if (n.adv > g.t && !block) { n.aim = null; n.a = 'walk'; go(f.tl[2], 1.6); } } else if (!block) { n.aim = null; n.a = 'walk'; go(f.tl[2], 1.7); n.lx = damp(n.lx, clamp(f.tl[0], -.3, .3), 3, dt); } else { n.aim = null; n.a = 'fighting-idle'; }
      n.lz = clamp(n.lz, secure(n.lz) ? S - 7.8 : -21, secure(n.lz) ? m.doors && !m.cut ? 26 : -22.8 : 26);
    },
    rules(h, dt) {
      const g = h.g, m = g.m, T = h.V('truck'); if (m.alert || m.cut) { h.al += dt; if (m.case.st === 'vault' && h.al > 34 / (1 + .15 * (h.level - 1))) m.heat = Math.max(m.heat, h.al > 95 ? 2 : 1); }
      if (m.case.st === 'vault') { if (!m.cut && T.s + 47 > BRUNNEN - 30) return h.end(false, 'The train reached Brunnen. Soldiers are taking the stone to Zürich.'); if (!m.wait && h.ps.length && h.ps.every(P => !P.tl && P.s < g.C.goal() - 1100)) return h.end(false, 'You lost the train.'); return; }
      const H = g.players.get(m.case.by); if (!H || H.hp <= 0) return; if (!m.av && h.lead > AVALANCHE - 15 && !H.tl) { m.av = h.lead - 150; g.emit('say', ['arjun', 'The slope is coming down behind you. Go, go, go!', 4]); } if (m.av && !m.avd) { m.av += (31 + clamp((h.lead - m.av - 55) * .55, 0, 42)) * dt; if (m.av > AVALANCHE + 1050) { m.avd = 1; g.emit('pop', 'The road behind you is closed'); } } if (H.s > LIFT + 5 && Math.abs(H.x) < 8) h.end(true);
    },
    free: h => !!h.g.m.avd, quiet: h => h.lead > AVALANCHE - 600, heat: h => (h.lead - 4500) / 8500,
  },
};
const score0 = g => { if (g.m.case.st === 'vault') g.emit('tune', 'fight'); };
