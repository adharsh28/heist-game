// Mission 1, Mumbai: an armoured truck on Marine Drive carries the red stone in a steel case.
import * as THREE from 'three';
import { V3, clamp, damp, std, tex, cv } from '../core.js';
import { at, heading, LIMIT, LANES } from '../world.js';
import { mats } from '../mumbai.js';
import { TRUCK, GAP, RAMP, RAMP_H, START, WORLI, ESCAPE, SAFE } from '../config.js';
const AGAIN = { haji: 4800, worli: 8400, khetwadi: 980, tardeo: 5100, mahim: 9700, khar: ESCAPE }; // where a second try of the escape begins
import { local, world2, turn } from '../game.js';
import { score } from '../audio.js';
import { Crowd, promenade } from '../crowd.js';
const rnd = Math.random, pick = a => a[rnd() * a.length | 0];

/* The truck as something people can stand on and in. Every mission has one such carrier. */
class Truck {
  constructor(g) { this.g = g; this.v = g.addVeh('truck', 'truck'); this.floor = TRUCK.floor; this.roof = TRUCK.roof; }
  inside(L) { return L[1] < 3; }
  world(L, o = V3()) { return this.v.m.localToWorld(o.set(L[0], L[1], L[2])); }
  put(p, L, h) { this.world(L, p.position); p.quaternion.copy(this.v.m.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), -h)); }
  road() { return [this.v.s, this.v.x]; } // where on the road a passenger is
  goal() { return this.v.s; }
  near(s, x) { const T = this.v, [f, r] = local(T, s, x); return Math.hypot(Math.max(0, Math.abs(f) - T.K.l), Math.max(0, Math.abs(r) - T.K.w)); }
  landing(P, roof) { const [f, r] = local(this.v, P.s, P.x); return roof ? [clamp(-r, -.9, .9), TRUCK.roof, clamp(f, -4.2, 3.4)] : [0, TRUCK.floor, -3.6]; }
  exit(P, side) { const T = this.v, [s, x] = world2(T, clamp(P.tl[2], -5.9, 5.5) - (side ? 0 : 1.4), side ? side * 2 : 0); return { s, x, y: T.y + (side ? 2 : 1), v: T.v, psi: T.psi }; }
  walk(P, L, roof, dt) { const T = this.v, g = this.g; if (roof) { if (Math.abs(L[0]) > 1.35) return g.leaveTruck(L[0] > 0 ? -1 : 1), true; if (L[2] < -4.75) return g.leaveTruck(0), true; L[2] = Math.min(L[2], 5.6); L[1] = damp(L[1], L[2] > 4 ? 3.15 : TRUCK.roof, 12, dt); L[0] -= T.steer * Math.abs(T.v) * .012 * dt * 60 * .16; } else { L[0] = clamp(L[0], -.98, .98); if (g.m.doors) { if (L[2] < -4.7) return g.leaveTruck(0), true; } else L[2] = Math.max(L[2], -4.3); L[2] = Math.min(L[2], 2.75); } }
  pose(P, roof, mv) { return roof ? mv ? 'crouch-walk' : 'crouch-idle' : null; }
  room(c) { const T = this.v, p = T.m.worldToLocal(c.clone()); p.x = clamp(p.x, -1.02, 1.02); p.y = clamp(p.y, 1.7, 3.75); if (!this.g.m.doors) p.z = Math.max(p.z, -4.4); return T.m.localToWorld(p); }
  boxes() { const b = new THREE.Box3(V3(-this.v.K.w, .1, this.g.m.doors ? 3.9 : -this.v.K.l), V3(this.v.K.w, this.v.K.h, TRUCK.nose)); return [[this.v.m, b]]; }
  draw(dt) { const g = this.g, T = this.v, m = g.m; if (!T.on) return; this.dk = damp(this.dk ?? 0, m.doors, 3, dt); T.m.open(this.dk); T.m.lamp.intensity = 14 * this.dk; T.m.lamp2.intensity = 5 * this.dk; const pt = T.m.part; if (pt.vault_door) { this.vk = damp(this.vk ?? 0, m.pins >= 3 ? 1 : 0, 3, dt); pt.vault_door.rotation.y = -this.vk * 1.9; } if (pt.dial && g.crack) pt.dial.rotation.z = g.crack.a; T.m.updateMatrixWorld(); }
  shelf() { return [0, TRUCK.floor + .3, 3.0]; } // where the case lies once the vault is open
}

export const truck = {
  id: 'truck', place: 'mumbai', first: 'chase', last: 'escape', pins: 3, cop: 'cop', night: 0, start: START, stone: 'The red stone',
  title: 'The red stone', where: 'Mumbai, India · 3 pm', blurb: 'An armoured truck leaves Marine Drive with the first stone in a steel case. Get it out before the truck reaches the police yard at Worli, then bring it to your safe house.', ways: ['Hack the doors', 'Climb the roof', 'Throw the driver out', 'Wreck it'],
  know: ['The truck leaves at 3 pm, 360 metres ahead of you, at 85 km/h', 'Four guards inside. Two escort cars join when they notice you', 'The vault at the front has three pins', 'The police yard at Worli is 8.5 km away. Behind its gate you lose', 'Police cars follow as soon as the case is out'],
  span: [200, 17700], end: [WORLI, 'Police yard'], from: [690, 'Truck'],
  lobby: { s: START - 5, x: .9, cars: { red: [START + 1, -1.2, .5], graphite: [START + 1.5, 4.6, -.5], bluebike: [START - 1.6, -4.6, .75], yellowbike: [START - 1.5, 7.0, -.7], fifth: [START + 9, 1.6, .15] } },
  flight: t => { const s = 760 + t * 8; return [s + 60, [s, -17.5, 6.4], [s + 60, 1, 5]]; }, // behind the title screen
  fresh: () => ({ over: 0 }),
  build(g) { g.C = new Truck(g); g.addVeh('e0', 'escort'); g.addVeh('e1', 'escort'); for (let i = 0; i < 4; i++) g.addNpc('g' + i, 'guard'); this.ramp(g); this.house(g); g.crowd = new Crowd(g, { walk: promenade }); },
  begin(g, cp, put) {
    const V = id => g.vehs.get(id), esc = cp === 'escape', s0 = esc ? AGAIN[g.m.house] ?? (g.safe.own && g.safe.s < ESCAPE + 1400 ? Math.max(400, g.safe.s - 2600) : ESCAPE) : START, sp = esc ? 32 : 24; put('red', s0 + 14, 0, sp); put('graphite', s0, -3.6, sp); put('bluebike', s0 + 24, 3.6, sp); put('yellowbike', s0 + 8, 3.4, sp); put('fifth', s0 + 36, -.4, sp); g.seatCrew();
    if (esc) { put('truck', s0 - 60, 3.6, 0); V('truck').hp = 0; Object.assign(g.m, { doors: 1, hack: 1, pins: 3, case: { st: 'held', by: g.net.room.host, s: 0, x: 0 } }); } else { put('truck', 690, 3.6, 24); V('truck').seats[0] = 'ai'; }
    score(esc ? 'escape' : 'chase'); g.ui.say(esc ? 'arjun' : 'kabir', esc ? `We have the case. Take it to the ${g.safe.name}!` : 'There is the truck. No rules. Just get me that case.', 4);
  },
  // prompts while standing on or in the truck
  aboard(g, P, o) {
    const T = g.C.v, m = g.m, L = P.tl, roof = L[1] > 3; if (roof && L[2] > 3.2 && T.seats[0] === 'ai') o.push({ k: 'E', t: 'Throw the driver out', hold: 1.4 * g.wary('jump'), id: 'jack', fn: () => g.toHost('enter', { id: 'truck', jack: 1 }) }); else if (roof && L[2] > 3.2 && !T.seats[0]) o.push({ k: 'E', t: 'Climb into the cab', fn: () => g.toHost('enter', { id: 'truck' }) });
    if (roof && L[2] < -2.2) o.push(m.doors ? { k: 'E', t: 'Swing inside', fn: () => g.hop([0, TRUCK.floor, -3.4], .6, .3) } : { k: 'E', t: 'Force the rear lock', hold: 7 * g.wary('roof'), id: 'lock', fn: () => g.toHost('open', { how: 'roof' }) });
    if (!roof && m.doors && L[2] < -3.2 && m.case.st !== 'vault') o.push({ k: 'E', t: 'Climb onto the roof', fn: () => g.hop([0, TRUCK.roof, -4.2], .8, .5) });
    if (!roof) { const guards = [...g.npcs.values()].some(n => n.on && n.tr && !n.dead); if (m.case.st === 'vault' && L[2] > 1.7) o.push(guards ? { k: '!', t: 'Deal with the guards first' } : g.vaultPrompt()); if (m.doors && L[2] < -2.6) { const v = g.mateCar(T.s, T.x, 15); if (v) o.push(g.jumpPrompt(v)); } } else { const v = g.mateCar(T.s, T.x, 11); if (v) o.push(g.jumpPrompt(v)); }
  },
  fromCar(g, v, o) { const T = g.C.v; if (!T.on || g.C.near(v.s, v.x) > 4.6 * (g.me.C.leap ?? 1)) return; const inn = g.m.doors && local(T, v.s, v.x)[0] < -T.K.l + 1; o.push({ k: 'E', t: inn ? 'Jump into the truck' : 'Jump onto the roof', fn: () => g.boardTruck(!inn) }); },
  onFoot(g, P, o, bv) { if (bv?.id === 'truck' && g.m.doors && local(bv, P.s, P.x)[0] < -4) { o.push({ k: 'E', t: 'Climb into the truck', fn: () => g.boardTruck(0) }); return true; } },
  objective(g, P, u) {
    const m = g.m, T = g.C.v; if (m.case.st === 'vault') { const d = Math.max(0, Math.round(Math.hypot(T.s - P.s, T.x - P.x) - T.K.l)); if (P.mode === 'truck' && P.tl[1] < 3) { const n = g.guardsLeft(); u.goal(n ? 'Take out the guards' : 'Crack the vault', n ? 'Fists or pistol. Right mouse blocks.' : 'It is at the front of the truck.'); return u.meter(n ? 'Guards' : 'Vault', n ? n / 4 : m.pins / 3, n ? n + ' left' : m.pins + ' of 3 pins'); } if (!m.doors) { u.goal(T.v < 2 && T.hp <= 0 ? 'The truck has stopped. Open it' : 'Get into the truck', 'Stay close to hack the doors, climb the roof, throw the driver out, or wreck it. Your choice.'); return m.hack > 0 && d < 40 ? u.meter(d < 24 ? 'Hacking the doors' : 'Get closer to hack', m.hack, Math.floor(m.hack * 100) + '%', d >= 24) : u.meter('Truck', clamp(1 - d / 400, 0, 1), d + ' m'); } u.goal('The doors are open. Get inside', 'Pull up behind it and press E.'); return u.meter('Truck', clamp(1 - d / 100, 0, 1), d + ' m'); }
    const d = GAP.a - P.s; if (g.safe.end && d > 0 && d < 900 && P.x < 26) { u.goal(Math.abs(P.v) * 3.6 > 124 ? 'Hold that speed!' : 'Go faster! 120 km/h for the jump', 'The bridge ends in ' + Math.round(d) + ' m'); return g.heatMeter(); } g.homeGoal(P, u, d > 0 && g.safe.end ? 'Cross the Sea Link and jump, or take the streets through Bandra.' : '');
  },
  jump: { s: GAP.a, look: c => { c.position.copy(at(GAP.a + 20, -15, 4.6)); c.fov = 40; } }, // the camera waits beside the broken bridge
  ramp(g) { const w = g.world, r = w.strip.call({ o: at(GAP.a - RAMP), inGap: () => 0, rd: w.rd }, GAP.a - RAMP, [-7.1, 7.1], 10, 2, (s, x) => [(x + 7.2) / 14.4, s / 12], s => .03 + RAMP_H * ((s - GAP.a + RAMP) / RAMP) ** 1.6), m = new THREE.Mesh(r, std({ color: 0xc9a227, map: tex(cv(256, 256, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#22211d'; for (let i = -256; i < 512; i += 64) { c.beginPath(); c.moveTo(i, 256); c.lineTo(i + 32, 256); c.lineTo(i + 160, 0); c.lineTo(i + 128, 0); c.fill(); } }), { repeat: [2, 2] }), side: THREE.DoubleSide, roughness: .7 })); m.position.copy(at(GAP.a - RAMP)); m.receiveShadow = true; g.scene.add(m); },
  house(g) { const h = new THREE.Group(), m = mats(), b = (w, hh, d, x, y, z, ma) => { const e = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), ma); e.position.set(-x, y, z); e.castShadow = e.receiveShadow = true; h.add(e); }, wl = std({ color: 0x9aa39f, metalness: .4, roughness: .55 }); h.position.copy(at(SAFE)); h.rotation.y = heading(SAFE); b(.4, 8, 34, -8.6, 4, 17, wl); b(.4, 8, 34, 7.2, 4, 17, wl); b(16.2, .4, 34, -.7, 8, 17, wl); b(16.2, 8, .4, -.7, 4, 34, wl); b(16.2, 2.4, .5, -.7, 6.9, 0, std({ color: 0x1f4a40, roughness: .5 })); b(9, 1.5, .1, -.7, 6.9, -.32, std({ map: tex(cv(1024, 170, (c, w, hh) => { c.fillStyle = '#1f4a40'; c.fillRect(0, 0, w, hh); c.fillStyle = '#f1ead6'; c.font = '700 120px "Barlow Condensed",Arial Narrow,sans-serif'; c.textAlign = 'center'; c.fillText('KHAR BOAT WORKS', w / 2, 128); })), roughness: .6 })); for (let z = 4; z < 32; z += 7) b(10, .1, .3, -.7, 7.6, z, m.strip); for (let i = 0; i < 6; i++) b(1.2, 1 + i % 3 * .5, 1.2, i % 2 ? 5.8 : -7.2, .5 + i % 3 * .25, 12 + i * 3.4, std({ color: 0x6d5a3c, roughness: .9 })); const l = new THREE.PointLight(0xfff0d8, 60, 30, 1.5); l.position.set(0, 6, 14); h.add(l); g.scene.add(h); },

  /* ---------- the host's side: truck, guards and what ends the mission ---------- */
  host: {
    trafficTo: 14900, blockFrom: ESCAPE + 1100, blockTo: GAP.a - 900, blockEvery: 1200,
    reset(h, cp) { h.lane = 3.6; h.wt = 5; const g = h.g; if (h.knows('ram') && cp === 'chase') h.V('truck').hp *= 1.4; if (cp === 'chase') for (let i = 0; i < 4; i++) Object.assign(g.npcs.get('g' + i), { on: 1, tr: 1, lx: [-.4, .45, -.3, .4][i], lz: [-.6, .4, 1.5, 2.2][i], h: Math.PI, a: 'idle-a', cd: 1 + i * .4, busy: 0 }); if (cp === 'escape') { h.cop(60, -3.6); h.cop(80, 0); } },
    drop: s => s > GAP.a - 8 && s < GAP.b + 8 ? GAP.a - 40 : s, // the case never falls into the gap
    lost: (h, v, P, i) => h.g.m.over || v.s < GAP.b && v.s > GAP.a - 120 - i * 12 || P.s > GAP.a + 4 ? GAP.a - 28 - i * 8 : null, // police stop at the broken bridge
    event(h, k, d, P) { const g = h.g, m = g.m; if (k === 'open') { if (!m.doors) h.openDoors(P.name + ' forced the lock', d?.how); return true; } if (k === 'aboard') { m.alert = 1; return true; } },
    taken(h) { h.g.emit('say', ['arjun', `Police, all of them. Get to the ${h.g.safe.name}!`, 4]); h.block = Math.max(ESCAPE + 1100, h.lead + 900); },
    carrier(h, dt) {
      const g = h.g, T = h.V('truck'), m = g.m; if (!T.on || !h.free(T)) return; if (T.hp <= 0 || !h.ai(T)) { T.v = damp(T.v, 0, .75, dt); T.steer = damp(T.steer, 0, 3, dt); T.lat = 0; g.move(T, dt); return; } const near = Math.min(...h.ps.map(P => Math.abs(P.s - T.s)), 9e9);
      if (!m.alert && near < 105) { m.alert = 1; g.emit('say', ['guard', 'Two cars, two bikes, right behind us. Step on it!', 3.4]); for (const i of [0, 1]) { const e = h.V('e' + i); Object.assign(e, { on: 1, st: 0, hp: e.K.hp, s: T.s + 34 + i * 14, x: i ? 3.4 : -3.4, y: 0, v: 22, psi: 0, lat: 0, tm: 3 + i * 2, seats: e.K.seats.map(() => null), net: null }); e.seats[0] = 'ai'; if (e.burnt) g.fixBurnt(e); } }
      if ((h.wt -= dt) < 0) { h.wt = 5 + rnd() * 4; if (m.alert) h.lane = pick(LANES); } for (const q of h.others(T)) if (q.s > T.s && q.s - T.s < 46 && Math.abs(q.x - T.x) < 2.5) { const f = LANES.find(l => Math.abs(l - T.x) > 2 && !h.others(T).some(z => Math.abs(z.s - T.s - 18) < 34 && Math.abs(z.x - l) < 2.3)); if (f != null) h.lane = f; } const end = T.s > 9900, want = end ? 0 : m.doors ? 28 : m.alert ? 32 : 24; T.v = damp(T.v, want, end ? 1 : .5, dt); const dx = clamp(h.lane * .95 - T.x, -2.2, 2.2); T.steer = damp(T.steer, clamp(dx * .3, -1, 1), 3, dt); T.psi = turn(T.psi, dx * .03, 3, dt); T.lat = dx * .55; T.roll = damp(T.roll, dx * .2, 2, dt); g.move(T, dt);
      if (!m.doors) { let rate = 0; for (const P of h.ps) { const [f, r] = local(T, P.s, P.x), d = P.mode === 'truck' ? 0 : Math.hypot(Math.max(0, Math.abs(f) - T.K.l), Math.max(0, Math.abs(r) - T.K.w)); if (d < 24) rate = Math.max(rate, (P.C.hack ?? 1) / (20 * h.slow('hack'))); } m.hack = clamp(m.hack + (rate ? rate : -.012) * dt, 0, 1); if (m.hack >= 1) h.openDoors('Doors hacked', 'hack'); }
    },
    guard(h, n, dt) {
      const g = h.g, T = h.V('truck'); if (T.v < 1 && g.m.doors && !h.ps.some(P => P.tl) && T.hp <= 0) { const [s, x] = world2(T, -T.K.l - .8 - n.lz * .2, (rnd() - .5) * 2.4); Object.assign(n, { tr: 0, s, x, h: Math.PI }); return; }
      const foes = h.ps.filter(P => P.tl && P.tl[1] < 3); let f = null, fd = 9; for (const P of foes) { const d = Math.hypot(P.tl[0] - n.lx, P.tl[2] - n.lz); if (d < fd) { fd = d; f = P; } }
      if (!f) { n.aim = null; const out = g.m.doors && +n.id[1] < 2 ? h.ps.find(P => { const [q, r] = local(T, P.s, P.x); return q < -5 && q > -38 && Math.abs(r) < 7; }) : null; n.h = turn(n.h, Math.PI, 5, dt); if (out) { n.aim = out.id; if (!n.busy) n.a = 'pistol-idle-aim'; if (n.cd < 0) { n.cd = 1.3 + rnd() * 1.6; g.emit('nshot', { n: n.id, pid: out.id, hit: rnd() < .26, dmg: 6 * h.hard() }); } } else if (!n.busy) n.a = g.m.doors ? 'fighting-idle' : 'idle-a'; return; }
      n.aim = null; const dx = f.tl[0] - n.lx, dz = f.tl[2] - n.lz; n.h = turn(n.h, Math.atan2(-dx, dz), 8, dt); const front = [...g.npcs.values()].filter(q => q.on && q.tr && !q.dead).sort((a, b) => Math.abs(a.lz - f.tl[2]) - Math.abs(b.lz - f.tl[2])).indexOf(n) < 2 * foes.length; if (n.busy) return; if (front && fd > 1.05) { n.lx += dx / fd * 1.35 * dt; n.lz += dz / fd * 1.35 * dt; n.a = 'walk'; } else { n.a = 'fighting-idle'; if (front && n.cd < 0) { n.cd = 1 + rnd() * 1.2; h.strike(n, f, -dx, dz); } }
      for (const q of g.npcs.values()) if (q !== n && q.on && q.tr && !q.dead) { const ax = n.lx - q.lx, az = n.lz - q.lz, d = Math.hypot(ax, az); if (d < .6) { n.lx += ax / (d || 1) * (.6 - d) * .5; n.lz += az / (d || 1) * (.6 - d) * .5; } } n.lx = clamp(n.lx, -.95, .95); n.lz = clamp(n.lz, -4.2, 2.6);
    },
    knock(n, d) { n.lz = clamp(n.lz + d.ks * .06, -4.2, 2.6); n.lx = clamp(n.lx - d.kx * .06, -.95, .95); },
    rules(h) { const g = h.g, m = g.m, T = h.V('truck'), H = g.players.get(m.case.by); /* over the broken bridge: no car can follow */ if (H && H.x < 26) { if (H.s > GAP.a + 2 && H.s < GAP.b) h.gapT = g.t; else if (H.s >= GAP.b && H.hp > 0 && g.t - (h.gapT ?? -99) < 2) m.over = 1; } if (m.case.st === 'vault') { if (h.ai(T) && T.s > WORLI && !h.ps.some(P => P.tl) && !m.doors) return h.end(false, 'The truck reached the police yard at Worli.'); if (h.ps.length && h.ps.every(P => P.s < T.s - 900)) return h.end(false, 'You lost the truck.'); } },
    free: h => !!h.g.m.over, quiet: h => !!h.g.m.over || !h.off(h.g.players.get(h.g.m.case.by) ?? { x: 0 }) && h.lead > GAP.a - 700 && h.lead < GAP.b + 60, heat: h => (h.lead - ESCAPE) / 5000,
  },
};
