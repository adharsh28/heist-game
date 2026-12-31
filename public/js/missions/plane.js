// The freight plane of month 5: a hold one can walk through, a cockpit, a ramp at the back, its way over the airfield and its flight over the city.
import * as THREE from 'three';
import { V3, clamp, damp, lerp, smooth } from '../core.js';
import { at, heading, route, floorAt, LIMIT } from '../world.js';
import { STAND, DUNES, END } from '../dubai.js';
import { kitPart } from '../models.js';
import { wrap } from '../game.js';
export const FL = 1.55, CF = 2.08, CRUISE = 405, LIFTV = 69, FAST = 82; // floor of the hold and of the cockpit; height over the city; speeds in metres per second
export const LAST = 20600; // here the plane is out of reach
// the way from the stand to the runway: [s, x]
const WAY = [[STAND.s, STAND.x], [2190, 330], [2120, 312], [2060, 290], [1990, 282], [1390, 282], [1330, 276], [1290, 250], [1270, 214], [1268, 180], [1268, 74], [1276, 36], [1298, 12], [1334, 2], [1382, 0]];
const TR = (() => { let p = []; for (let i = 1; i < WAY.length; i++) { const [a, b] = WAY[i - 1], [c, d] = WAY[i], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 2)); for (let k = 0; k < n; k++) p.push([lerp(a, c, k / n), lerp(b, d, k / n)]); } p.push(WAY.at(-1)); for (let j = 0; j < 60; j++) p = p.map((q, i) => i && i < p.length - 1 ? [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4] : q); let u = 0; return p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; if (i) u += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]); return { u, s: q[0], x: q[1], psi: Math.atan2(b[1] - a[1], b[0] - a[0]) }; }); })(), TU = TR.at(-1).u;
export const track = u => { u = clamp(u, 0, TU); let a = 0, b = TR.length - 1; while (b - a > 1) { const m = a + b >> 1; TR[m].u <= u ? a = m : b = m; } const p = TR[a], q = TR[b], t = (u - p.u) / (q.u - p.u || 1); return [lerp(p.s, q.s, t), lerp(p.x, q.x, t), p.psi + wrap(q.psi - p.psi) * t]; };
export const nearU = (s, x) => { let b = 0, bd = 1e9; for (const q of TR) { const d = Math.hypot(q.s - s, q.x - x); if (d < bd) { bd = d; b = q.u; } } return b; };
// The line in the sky: the road below with its bends ironed out. For every 10 metres of road: place, direction, metres flown for one metre of road, how much it turns
let SK; export function sky() { if (SK) return SK; const n = Math.floor(route.len / 10) + 1, v = V3(); let P = Array.from({ length: n }, (_, i) => { at(i * 10, 0, 0, v); return [v.x, v.z]; }); const R = P; for (let j = 0; j < 3; j++) { const c = [[0, 0]]; for (const p of P) c.push([c.at(-1)[0] + p[0], c.at(-1)[1] + p[1]]); P = P.map((_, i) => { const w = Math.min(55, i, n - 1 - i), a = c[i + w + 1], b = c[i - w]; return [(a[0] - b[0]) / (2 * w + 1), (a[1] - b[1]) / (2 * w + 1)]; }); } const h = [], r = []; for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], k = Math.min(n - 1, i + 1) - Math.max(0, i - 1); let e = Math.atan2(b[0] - a[0], b[1] - a[1]); if (i) e = h[i - 1] + wrap(e - h[i - 1]); h.push(e); r.push(Math.max(.4, Math.hypot(b[0] - a[0], b[1] - a[1]) / k / 10)); } const t = h.map((_, i) => (h[Math.min(n - 1, i + 3)] - h[Math.max(0, i - 3)]) / 60); void R; return SK = { P, h, r, t, n }; }
const pickS = (l, s) => { const f = clamp(s / 10, 0, sky().n - 1.001), i = Math.floor(f), t = f - i; return l[i] + (l[i + 1] - l[i]) * t; };
const BOX = [[.08, 2.1, -.72, 1.37], [.08, 2.1, 1.73, 3.82], [-.05, 2.1, 5.8, 8.4], [1.2, 2.2, -9.1, -6.85]], BUG = 1.72; // what stands in the hold: x from, to, z from, to
export const HIDES = [[1.15, FL + .1, .05], [1.15, FL + .1, .72], [.7, FL + .1, -.1], [.7, FL + .1, .6], [1.5, FL + .1, .4]];

export class Plane {
  hold = 1; floor = FL; pace = 1;
  constructor(g) { this.g = g; const v = this.v = g.addVeh('truck', 'freighter'); this.part = v.m.part; this.rk = this.dk = this.ck = this.vk = 0; this.u = 0; this.av = 0; this.lp = null; this.fan = 0; v.m.traverse(o => { const n = o.material?.name; if (n === 'lamp') o.material.emissiveIntensity = 2.4; if (n === 'glass' || n === 'tint') o.renderOrder = 1; }); }
  get phase() { const T = this.v; return T.y > .01 ? 'air' : T.s > DUNES ? 'down' : Math.abs(T.x) < 5 && Math.abs(wrap(T.psi)) < .2 && T.s > 330 ? 'roll' : 'taxi'; }
  get way() { return clamp(this.u / TU, 0, 1); }
  get air() { return this.v.y > 4; }
  inside() { return true; }
  goal() { return this.v.s; }
  world(L, o = V3()) { return this.v.m.localToWorld(o.set(...L)); }
  put(p, L, h) { this.world(L, p.position); p.quaternion.copy(this.v.m.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), -h)); }
  // a place in the frame of the plane [left, forward] and back. Only on the ground
  loc(s, x) { const T = this.v, a = s - T.s, b = x - T.x, c = Math.cos(T.psi), n = Math.sin(T.psi); return [n * a - c * b, c * a + n * b]; }
  out(l, f) { const T = this.v, c = Math.cos(T.psi), n = Math.sin(T.psi); return [T.s + c * f + n * l, T.x + n * f - c * l]; }
  road(L) { return this.air ? [this.v.s, this.v.x] : this.out(L[0], L[2]); }
  near(s, x) { if (this.v.y > 7 || !this.v.on) return 999; const [l, f] = this.loc(s, x); return Math.hypot(Math.max(0, Math.abs(l) - 2.6), Math.max(0, f - 17, -17 - f)); }
  footing(n) { return this.level(n.lz); }
  level(z) { return z > 9.15 ? lerp(FL, CF, clamp((z - 9.15) / .6, 0, 1)) : z < -10 ? FL - (-10 - z) * Math.tan(-this.angle()) : FL; }
  angle() { return this.g.m.ramp ? this.air ? -.04 : -.226 : .359; }
  landing(P, how) { return how === 'ramp' ? [0, this.level(-13), -13] : how === 'tail' ? [-1.5, FL, -9.2] : [-1.5, FL, 7.9]; }
  exit(P) { const T = this.v, back = P.tl[2] < 0, [s, x] = back ? this.out(0, -18.2) : this.out(-4.5, 8); return { s, x, y: T.y, v: T.v * (back ? 1 : 1), psi: T.v > 4 ? T.psi : back ? T.psi + Math.PI : T.psi + Math.PI / 2 }; }
  // out of the plane in the air: with a parachute, or without one
  leave(P) { if (!this.air) return false; const g = this.g, T = this.v; P.tl = null; Object.assign(P, { mode: 'chute', s: T.s - 10 / pickS(sky().r, T.s), x: T.x, y: T.y - 1, vy: -3, v: 34, h: T.psi, low: 0, hid: 0, drop: P.pack ? 1.5 : 99, a: 'freefall' }); g.cy = T.psi; g.camK = null; P.p.post = null; P.p.play('freefall', { fade: .15 }); P.pack = 0; g.cine(1.1); return true; }
  // the two buggies in the hold
  *freight() { const t = this.g.m.tie; for (const k in t ?? {}) yield [-1.0, 1.0, t[k][1] - BUG, t[k][1] + BUG]; }
  walk(P, L, roof, dt, was, I) {
    const g = this.g, m = g.m, R = .27; if (P.hid) { [L[0], L[1], L[2]] = P.hid; return; } if (L[2] < -16.2) { if (!this.air) return g.leaveTruck(0), true; if (P.pack) return g.leaveTruck(0), true; L[2] = -16.2; if (!(this.warn > g.t)) { this.warn = g.t + 3; g.ui.pop('Take a parachute from the rack first'); } }
    const wide = z => z > 9.12 ? 1.35 : z < -10 ? 1.72 : 1.84; for (const b of [...BOX, ...this.freight(), ...(L[2] > 9 ? [[.27, .85, 12.9, 13.7], [-.85, -.27, 12.9, 13.7], [-.2, .2, 13.35, 15], [.93, 1.6, 10.1, 11.9]] : [])]) { const d = [L[0] - b[0] + R, b[1] + R - L[0], L[2] - b[2] + R, b[3] + R - L[2]]; if (Math.min(...d) <= 0) continue; const k = d.indexOf(Math.min(...d)); if (k < 2) L[0] += k ? d[1] : -d[0]; else L[2] += k > 2 ? d[3] : -d[2]; }
    L[0] = clamp(L[0], -wide(L[2]), wide(L[2])); const cock = was[1] > 9.06; // the wall to the cockpit, and its door
    if (cock !== L[2] > 9.06 || Math.abs(L[2] - 9.06) < R) { const door = m.cock && L[0] > -1.32 && L[0] < -.78; if (!door) L[2] = cock ? Math.max(L[2], 9.06 + R) : Math.min(L[2], 9.06 - R); } if (!m.ramp) L[2] = Math.max(L[2], -9.75); L[2] = Math.min(L[2], 14.2); L[1] = this.level(L[2]);
  }
  pose(P, roof, mv, sp) { return P.hid ? 'crouch-idle' : null; }
  room(c, P) { const p = this.v.m.worldToLocal(c.clone()), z = P.tl[2]; if (P.hid) { p.set(-.32, 3.78, .3); /* through a gap under the lid one can see the whole hold */ } else if (z > 9.06) { p.x = clamp(p.x, -1.4, 1.4); p.z = clamp(p.z, 9.3, 14.3); p.y = clamp(p.y, 2.4, 4.62); } else { p.z = clamp(p.z, this.g.m.ramp ? -17 : -9.6, 8.8); p.x = clamp(p.x, p.z < -11 ? -1.4 : -1.95, p.z < -11 ? 1.4 : 1.95); p.y = clamp(p.y, this.level(p.z) + .3, p.z < -11 ? 4.6 : 4.85 - Math.max(0, Math.abs(p.x) - 1.2) * .8); for (const [a, b, e, f] of BOX) if (p.x > a - .15 && p.x < b && p.z > e - .15 && p.z < f + .15 && p.y < 3.75) { if (e < 4 && e > -2 && (z > f || z < e)) p.x = -.62; else p.y = 3.8; } for (const b of this.freight()) if (Math.abs(p.x) < 1.25 && p.z > b[2] - .2 && p.z < b[3] + .2 && p.y < 3.6) p.y = 3.62; } return this.v.m.localToWorld(p); }
  boxes() { return this.bx ??= [[this.v.m, new THREE.Box3(V3(-2.6, 1, -20), V3(2.6, 6.1, 17.5))]]; }
  solid(P) { if (this.v.y > 2.5 || P.y > 2) return false; const T = this.v, [l, f] = this.loc(P.s, P.x), ramp = this.g.m.ramp, hw = f > 0 ? 2.75 : f > -10 ? 2.75 : ramp ? 2.2 : 0, a = Math.abs(l); if (f > 17.3 || f < -16.6 || a > hw + .28 || Math.abs(f - 12.4) > 6 && f > 8) return false; if (Math.abs(T.v) > 6.5 && !(P.runCd > this.g.t)) { P.runCd = this.g.t + 1.2; this.g.hurtMe(Math.abs(T.v) * 2, 'fall'); } const back = f < -10 && -16.6 - f > a - hw - .3 ? 1 : 0, [s, x] = back ? this.out(l, -16.62) : this.out(Math.sign(l || 1) * (hw + .3), f); P.s = s; P.x = x; return false; }
  /* ---------- how it moves ---------- */
  // want: the speed somebody asks for; up: how fast it should climb (m/s)
  step(dt, want, up, brake = 1.4) {
    const T = this.v, ph = this.phase; if (ph === 'taxi') { if (this.u == null || Math.hypot(T.s - (this.us ?? 1e9), T.x - (this.ux ?? 0)) > 9) this.u = nearU(T.s, T.x); T.v = Math.max(0, T.v + clamp(want - T.v, -brake * 1.8 * dt, 1.1 * dt)); this.u += T.v * dt; const [s, x, psi] = track(this.u); T.s = this.us = s; T.x = this.ux = x; T.psi = psi; T.vy = 0; if (this.u >= TU - .5) Object.assign(T, { s: Math.max(T.s, 1383), x: 0, psi: 0 }); return; }
    if (ph === 'air') { const S = sky(), r = pickS(S.r, T.s); if (!(this.av > 30)) this.av = Math.max(60, T.v * r); this.av = damp(this.av, clamp(want, 62, 92), .5, dt); T.s = Math.min(T.s + this.av / r * dt, route.len - 30); T.v = this.av / pickS(S.r, T.s); T.vy = damp(T.vy ?? 0, up, .7, dt); T.y += T.vy * dt; const k = smooth(0, 90, T.y); T.x = this.side(T.s) * k; T.psi = wrap(heading(T.s, T.x) - this.yaw(T.s, k)); if (T.y <= .01) { if (T.s > DUNES + 200) { T.y = 0; T.vy = 0; T.x = 0; T.psi = 0; T.v = this.av; } else { T.y = .02; T.vy = Math.max(0, T.vy); } } return; }
    T.v = Math.max(0, T.v + clamp(want - T.v, -brake * 3 * dt, 1.75 * dt)); T.s += T.v * dt; T.x = damp(T.x, 0, 1, dt); T.psi = 0; this.av = T.v; if (ph === 'down') { T.s = Math.min(T.s, END - 110); if (T.s >= END - 111) T.v = 0; } else if (up > 0 && T.v > LIFTV) { T.y = .02; T.vy = 1; } else if (T.s > 4260) { T.s = 4260; T.v = 0; } }
  side(s) { const S = sky(), a = V3(), x = pickS2(S.P, 0, s), z = pickS2(S.P, 1, s), h = heading(s); at(s, 0, 0, a); return -(x - a.x) * Math.cos(h) + (z - a.z) * Math.sin(h); }
  yaw(s, k) { const h = heading(s); return h + wrap(pickS(sky().h, s) - h) * k; }
  // the pilot of the crew: W faster (or up), S slower (or down)
  drive(I, dt) { const ph = this.phase, T = this.v; if (ph === 'taxi') this.step(dt, I.up ? 17 : I.down ? 0 : T.v * .98, 0, I.down ? 2.6 : .3); else if (ph === 'air') { const low = T.s < DUNES + 260 ? CRUISE - 25 : -9, up = I.up ? 9 : I.down ? T.y < 45 ? -4.5 : -13 : 0; this.step(dt, 74, T.y < low && T.s > 6000 ? Math.max(up, 6) : T.y > 560 ? Math.min(up, 0) : T.s < 6000 ? Math.max(up, 9) : up); } else this.step(dt, I.up ? 90 : I.down ? 0 : ph === 'down' ? 0 : T.v * .99, ph === 'roll' && I.up ? 9 : 0, I.down ? 2.4 : .8); T.steer = damp(T.steer ?? 0, I.steer(), 5, dt); }
  /* ---------- how it is drawn ---------- */
  place(dt) {
    const T = this.v, m = T.m, g = this.g, k = smooth(0, 90, T.y), S = T.y > .01 ? sky() : null; at(T.s, T.x, T.y, m.position); if (S) { const a = at(T.s, 0, 0, this._a ??= V3()), y = m.position.y; m.position.set(lerp(a.x, pickS2(S.P, 0, T.s), k), y, lerp(a.z, pickS2(S.P, 1, T.s), k)); }
    const av = Math.max(30, S ? T.v * pickS(S.r, T.s) : T.v), dy = this.ly == null || dt <= 0 ? 0 : clamp((T.y - this.ly) / Math.max(dt, .004), -14, 14); this.ly = T.y; this.pi = damp(this.pi ?? 0, S ? Math.atan2(dy, av) + .035 : T.v > 58 && T.s > 1500 && T.s < 5000 ? .05 : 0, 1.6, dt); this.ro = damp(this.ro ?? 0, S ? clamp(Math.atan(pickS(S.t, T.s) * av * av / 9.8), -.5, .5) * k + (T.steer ?? 0) * -.12 : 0, 1.2, dt); const b = S ? Math.sin(g.t * 1.7) * .004 + Math.sin(g.t * 3.9) * .0025 : Math.sin(g.t * 9) * .0012 * clamp(T.v / 20, 0, 1);
    m.rotation.order = 'YXZ'; m.rotation.set(-this.pi + b, S ? this.yaw(T.s, k) : heading(T.s, T.x) - T.psi, this.ro + b * .7); m.visible = !!T.on; m.updateMatrixWorld();
    const me = g.me; if (this.lp != null && me && (me.tl || me.mode === 'seat' && (me.veh === 'truck' || g.m.tie?.[me.veh]))) g.cy += wrap(T.psi - this.lp); this.lp = T.psi;
  }
  tieTo(v) { const T = this.v; Object.assign(v, { s: T.s, x: T.x, y: T.y, v: 0, psi: T.psi + Math.PI, lat: 0, vy: 0, roll: 0, steer: 0, st: 0, hold: 1 }); }
  carry(v) { const q = this.g.m.tie[v.id], m = v.m; this.v.m.updateMatrixWorld(); this.world([q[0], FL + .02, q[1]], m.position); m.quaternion.copy(this.v.m.quaternion).multiply(TURN); }
  // a buggy that has just been let go: out over the ramp
  loose(v) { const T = this.v; v.hold = 0; if (this.air) { Object.assign(v, { s: T.s - 12 / pickS(sky().r, T.s), x: T.x, y: T.y - 2, psi: T.psi, v: 30, vy: -3, ch: 1 }); } else { const [s, x] = this.out(0, -20); Object.assign(v, { s, x, y: floorAt(s, x), psi: T.psi + Math.PI, v: 9 - Math.min(9, T.v), vy: 0 }); } }
  // what a player can do in a buggy that still stands in the hold
  tied(v, o) { const g = this.g, P = g.me; if (P.seat === 0) o.push(g.m.ramp ? { k: 'E', t: this.air ? 'Drive out over the ramp' : 'Drive off the ramp', fn: () => g.toHost('release', { id: v.id }) } : { k: 'E', t: 'Open the ramp', hold: .6, id: 'ramp', fn: () => g.toHost('ramp', { on: 1 }) }); o.push({ k: 'F', t: 'Get out', fn: () => { const z = g.m.tie[v.id][1]; g.emit('out', { pid: P.id }); g.stand([P.seat % 2 ? 1.55 : -1.55, FL, z]); } }); return o; }
  draw(dt) {
    const g = this.g, m = g.m, T = this.v, p = this.part, set = (n, f) => { if (p[n]) f(p[n]); }; T.m.visible = !!T.on && (T.y > 3 || Math.abs(T.s - g.me.s) < 1700); if (!T.on) return; const fast = T.y < 2 && !m.ramp ? 9 : 1.5; this.rk = damp(this.rk, this.angle(), fast, dt); set('ramp', q => q.rotation.x = this.rk); this.dk = damp(this.dk, m.door ? 1 : 0, 3, dt); set('door_r', q => { q.rotation.y = -1.9 * this.dk; }); this.ck = damp(this.ck, m.cock ? 1 : 0, 4, dt); set('door_c', q => q.rotation.y = 1.5 * this.ck); this.vk = damp(this.vk, m.pins >= g.M.pins ? 1 : 0, 2.6, dt); set('vault_door', q => q.rotation.y = -1.9 * this.vk); if (g.crack) set('dial', q => q.rotation.z = g.crack.a);
    const on = m.ph !== 'load' || m.wait < 25 ? 1 : 0, rev = on * (T.y > .01 || this.phase === 'roll' ? 34 : 13); this.fan += rev * dt; set('fan_l', q => q.rotation.z = this.fan); set('fan_r', q => q.rotation.z = -this.fan); const gear = damp(this.gk ?? 1, T.y > 70 ? .001 : 1, 2, dt); this.gk = gear; for (const n of ['gear_l', 'gear_r', 'gear_n']) set(n, q => { q.visible = gear > .06; q.scale.set(1, Math.max(.05, gear), 1); }); for (const n of ['yoke_l', 'yoke_r']) set(n, q => q.rotation.z = -(T.steer ?? 0) * .7);
    // parachutes over buggies and people
    for (const v of g.vehs.values()) if (v.K.sand) { const up = v.on && !m.tie?.[v.id] && v.y > floorAt(v.s, v.x) + 2.2; if (up && !v.can) { v.can = new THREE.Group(); for (const [x, z, s] of [[-2.6, 1.6, .74], [2.6, 1.6, .74], [0, -2.6, .74]]) { const c = kitPart('k_chute'); c.position.set(x * .4, 0, z * .4); c.rotation.set(z * .055, 0, -x * .055); c.scale.setScalar(s); v.can.add(c); } g.scene.add(v.can); v.ck = 0; } if (v.can) { v.can.visible = up; if (up) { v.ck = damp(v.ck, 1, 1.6, dt); v.can.position.copy(v.m.position).add(V3(0, 1.6, 0)); v.can.scale.set(v.ck, lerp(1.5, 1, v.ck), v.ck); v.can.rotation.set(Math.sin(g.t * 1.1) * .06, v.m.rotation.y, Math.cos(g.t * .9) * .06); } else v.ck = .05; } }
    for (const P of g.players.values()) { const up = P.mode === 'chute' && P.a !== 'freefall' && (P.me || P.netA !== 'freefall'); if (up && !P.can) g.scene.add(P.can = kitPart('k_wing')); if (P.can) { P.can.visible = up; if (up) { P.ck = damp(P.ck ?? .1, 1, 3, dt); P.can.position.copy(P.p.position); P.can.rotation.set(0, P.p.rotation.y, 0); P.can.scale.set(P.ck, 1, P.ck); } else P.ck = .1; } }
  }
  shelf() { return [.95, FL + 1.02, 7.4]; }
  glide(dt) { return glide(this.g, dt); }
}
const TURN = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), Math.PI), pickS2 = (P, k, s) => { const f = clamp(s / 10, 0, P.length - 1.001), i = Math.floor(f); return P[i][k] + (P[i + 1][k] - P[i][k]) * (f - i); };
// somebody under a parachute: steers left and right, S slows down. Runs only for the player who hangs there
export function glide(g, dt) {
  const P = g.me, I = g.in, open = P.drop <= 0, gr = floorAt(P.s, P.x); if (!open) { P.drop -= dt; P.vy = Math.max(P.vy - 9.8 * dt, -52); if (P.drop <= 0) { P.a = 'jump-air'; P.p.play('jump-air', { fade: .3 }); g.ui.pop('A and D steer, S brakes'); } } else { P.vy = damp(P.vy, I.down ? -5.2 : I.up ? -13.5 : -9.5, 1.6, dt); g.cy -= 0; P.h = P.h + I.steer() * .9 * dt; if (!g.free) g.cy += wrap(P.h - g.cy) * (1 - Math.exp(-2.2 * dt)); }
  P.v = damp(P.v, open ? I.down ? 7 : 13 : 26, .8, dt); P.s = clamp(P.s + Math.cos(P.h) * P.v * dt, 30, route.len - 40); P.x += Math.sin(P.h) * P.v * dt; P.y += P.vy * dt; const [lo, hi] = LIMIT(P.s, P.x, 1); if (P.x < lo + 2) P.x += Math.min(lo + 2 - P.x, 17 * dt); else if (P.x > hi - 2) P.x -= Math.min(P.x - hi + 2, 17 * dt); /* the wind carries them towards the road */ return P.y <= gr;
}
