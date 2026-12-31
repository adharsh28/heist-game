// Mission 5, Dubai: a private freight plane takes the white stone out of the country at sunset. The clock is the plane itself: it is loaded, it rolls
// to the runway, it takes off, it flies over the city, and beyond the desert nobody can reach it any more.
import * as THREE from 'three';
import { V3, clamp, damp, rng } from '../core.js';
import { at, heading, scale, streets, floorAt } from '../world.js';
import { STAND, TERMINAL as TT, GATE, DUNES, END, inCity, airfield } from '../dubai.js';
import { kitPart, person, vehicle } from '../models.js';
import { turn, wrap, local } from '../game.js';
import { fx, score, rumble, hum } from '../audio.js';
import { Crowd } from '../crowd.js';
import { whites } from './ship.js';
import { Plane, FL, CF, CRUISE, HIDES, LAST, track } from './plane.js';
import { film } from './flight-film.js';
const rnd = Math.random, pick = a => a[rnd() * a.length | 0], WAIT = 150, TC = [(TT.s0 + TT.s1) / 2, (TT.x0 + TT.x1) / 2], T2 = (x, z) => [TC[0] + z, TC[1] - x]; // a place in the freight terminal: metres towards the apron, metres along it
const VEST = T2(-7.4, -39.5), DESK = T2(-11.4, 34.6), OPEN = [[2262, 381], [2266.4, 381]], POSTS = { w0: [2321, 334.5, 0], w1: [2286, 386, 1.6], w2: [2292, 322.5, -1.6], w3: [...T2(-8.6, 31.4), -1.6], w4: [GATE - 4, 12.4, Math.PI] }, BUGS = { d0: [0, -7.75], d1: [0, -4.0] };
const mins = t => `${Math.max(0, t) / 60 | 0}:${String(Math.max(0, Math.ceil(t)) % 60 | 0).padStart(2, '0')}`, km = m => m > 950 ? (m / 1000).toFixed(1) + ' km' : Math.round(m) + ' m';

export const flight = {
  id: 'flight', place: 'dubai', first: 'board', last: 'escape', pins: 5, cop: 'cop', night: 1, start: 1950, stone: 'The white stone',
  title: 'The white stone', where: 'Dubai · 5:40 pm', blurb: 'A private freight plane takes the fifth stone out of the country at sunset. It is being loaded right now. Get on board before it takes off, or catch it on the runway, and come back down over the desert.', ways: ['Walk in as ground crew', 'Hide in the freight', 'Race the plane down the runway', 'Take over the cockpit', 'Drop out of the sky in a buggy'],
  know: ['The ramp closes two and a half minutes after you arrive. Then the plane rolls to the runway', 'Orange vests hang in the freight terminal. Nobody looks twice at ground crew, as long as they carry no gun', 'Two open containers stand beside the terminal. They are the last ones to be loaded', 'Someone in the control room can hold the flight back, and lock the airport gate open', 'In an alarm the airport closes its gate in seconds. The gatehouse can open it again, a heavy car can break it', 'Two dune buggies and a rack of parachutes travel in the hold', 'After take-off you have about three minutes. Then the plane is out of reach', 'The task force of four cities is waiting, with a helicopter'], film,
  span: [1100, 20950], end: [END, 'Desert garage'], from: [STAND.s, 'Plane'],
  lobby: { s: 2246, x: 349, y: 0, cars: { red: [2252.6, 346.7, .5], graphite: [2255, 353, -.6], bluebike: [2247, 345.4, .9], yellowbike: [2247.6, 354, -.9], fifth: [2262, 349, .2] } },
  flight: t => { const s = 9000 + t * 9 % 2600; return [s + 260, [s, -3, 150], [s + 420, -20, 90]]; },
  backdrop(g, dt) { g.me ??= { s: 2246, x: 349 }; Object.assign(g.C.v, { on: 1, s: STAND.s, x: STAND.x, y: 0, psi: Math.PI, v: 0 }); g.m.ramp = 1; g.m.door = 1; g.m.ph = 'load'; g.m.wait = 99; g.C.lp = null; g.C.place(dt); g.C.draw(dt); this.apron?.tick(g, 0, dt); },
  fresh: () => ({ ph: 'load', wait: WAIT, held: 0, ramp: 1, door: 1, cock: 0, gate: 1, jam: 0, gt: 0, vest: {}, stow: {}, tie: { d0: [...BUGS.d0], d1: [...BUGS.d1] }, cams: 1, seen: 0 }),
  build(g) {
    g.C = new Plane(g); g.addNpc('g0', 'seaguard'); g.addNpc('g1', 'seaguard'); g.addNpc('k0', 'civ9'); g.addNpc('k1', 'captain'); for (const k in POSTS) g.addNpc(k, k === 'w3' ? 'captain' : 'seaguard'); g.addVeh('d0', 'buggy', 0xc8541e); g.addVeh('d1', 'buggy', 0xe0a51c); g.addVeh('d2', 'tug', 0xe9e6dc); this.apron = new Apron(g); g.vests = new Map();
    g.crowd = new Crowd(g, { walk: s => inCity(s) || s > 7900 && s < 16000 ? [[13.4, 18.4]] : null, stand: [[2263, 398, -.6, 'idle-talkingphone'], [2300, 405, 2.2, 'idle-foldarms'], [2301.4, 404.4, -1, 'idle-talking'], [2288, 377, 1.2, 'interact'], [2331, 372, -2, 'idle-foldarms']] });
  },
  begin(g, cp, put) {
    const esc = cp === 'escape', C = g.C, T = C.v; g.actors?.forEach(p => p.removeFromParent()); g.actors = null; for (const P of g.players.values()) { Object.assign(P, { pack: 0, hid: 0, drop: 0 }); if (P.can) P.can.visible = false; } for (const v of g.vehs.values()) v.hold = v.ch = 0; C.u = 0; C.us = null; C.av = 0; C.lp = C.ly = null; C.gk = 1; streets().shut.length = 0;
    put('truck', STAND.s, STAND.x, 0); Object.assign(T, { psi: Math.PI, y: 0, vy: 0 }); T.seats[0] = 'ai';
    if (esc) { const s0 = ({ creek: 5420, satwa: 6050, marsa: 9000, camp: 14700, qudra: 14700 })[g.m.house] ?? Math.max(5420, (g.safe.s ?? 9000) - 3300); T.on = 0; g.m.tie = {}; ['red', 'graphite', 'bluebike', 'yellowbike', 'fifth'].forEach((id, i) => put(g.used[i] ?? id, s0 + [14, 0, 26, 8, 40][i], [5.8, 9.3, 2.3, 5.8, 9.3][i], 26)); g.seatCrew(); Object.assign(g.m, { pins: 5, alert: 1, ph: 'gone', case: { st: 'held', by: g.net.room.host, s: 0, x: 0 } }); score('escape'); g.ui.say('kabir', `We have the stone. To the ${g.safe.name}, before they close the city!`, 4); return; }
    put('d0', T.s, T.x); put('d1', T.s, T.x); for (const id of ['d0', 'd1']) C.tieTo(g.vehs.get(id)); put('d2', 2226, 386); [[1955, 397], [1944, 401], [1934, 396], [1928, 402], [1917, 398]].forEach(([s, x], i) => put(g.used[i] ?? 'fifth', s, x)); g.seatCrew(); score('ready'); g.ui.say('kabir', 'The grey plane by the orange roof, four hundred metres ahead. White stone, in the armoured box at the front of the hold.', 5);
  },
  vested: (g, P) => !!g.m.vest?.[P.id],

  /* ---------- what a player can do ---------- */
  fromCar(g, v, o) {
    const C = g.C, T = C.v, m = g.m; if (g.m.case.st === 'ground' && !g.m.case.tl && Math.abs(v.v) < 4 && Math.hypot(g.m.case.s - v.s, g.m.case.x - v.x) < v.K.l + 1.6) o.push({ k: 'E', t: 'Grab the case', fn: () => g.toHost('take', {}) }); if (!T.on || T.y > 1.6) return; const [l, f] = C.loc(v.s, v.x), slow = Math.abs(T.v) < 3;
    if (Math.abs(l) < 3.4 && f < -16 && f > -26) o.push(m.ramp ? { k: 'E', t: 'Jump onto the ramp', fn: () => g.boardTruck('ramp') } : { k: 'E', t: 'Climb onto the tail and force the hatch', hold: (slow ? 3.6 : 2.4) * g.wary('jump') / (g.me.C.leap ?? 1), id: 'tail', fn: () => { g.toHost('forced', { how: 'jump' }); g.boardTruck('tail'); } }); else if (l < -2 && l > -7 && f > 3 && f < 13 && !slow) o.push({ k: 'E', t: 'Jump to the crew door', hold: m.door ? .1 : 1.8 * g.wary('jump') / (g.me.C.leap ?? 1), id: 'side', fn: () => { g.toHost('forced', { how: 'jump', door: 1 }); g.boardTruck('door'); } });
  },
  onFoot(g, P, o, bv) {
    const m = g.m, C = g.C, T = C.v, quick = P.C.hack ?? 1, by = ([s, x], r = 1.9) => Math.hypot(P.s - s, P.x - x) < r, E = (t, fn, hold, id, anim) => o.push({ k: 'E', t, fn, ...(hold ? { hold, id, anim } : {}) }), V = m.case.st === 'vault';
    if (!m.alert) for (const k in POSTS) { const n = g.npcs.get(k); if (n?.on && !n.dead && Math.hypot(n.s - P.s, n.x - P.x) < 1.5 && Math.cos(n.h) * (P.s - n.s) + Math.sin(n.h) * (P.x - n.x) < .3) { o.push({ k: 'F', t: 'Knock out from behind', fn: () => { g.act('punch-cross', .6, 1.7, 1); g.later(.28, () => { fx.punch(1); g.toHost('hitn', { id: k, n: 999, ks: 0, kx: 0, quiet: 1 }); }); } }); return true; } }
    if (airfield(P.s)) {
      if (!m.vest[P.id] && by(VEST, 2.6) && P.x > 416) E('Put on an orange vest', () => { g.toHost('vest', {}); P.armed = 0; g.ui.pop('You are ground crew now. Keep your hands empty'); }, 1.3 * g.wary('staff'), 'vest', 'interact');
      if (by(DESK, 2.4) && P.x > 417.4) { if (V && m.ph === 'load' && !m.held && !m.alert) E('Hold the flight back', () => g.toHost('hold', {}), 6 / quick * g.wary('hack'), 'hold', 'interact'); else if (!m.jam) E('Lock the airport gate open', () => g.toHost('jam', {}), 5 / quick * g.wary('hack'), 'jam', 'interact'); }
      if (V && m.ph === 'load' && m.wait > 8 && OPEN.some(q => by(q, 2.9))) { const n = Object.keys(m.stow).length; if (n < HIDES.length) E('Hide in the container', () => { g.toHost('hide', {}); }, .8, 'hide', 'interact'); }
      if (T.on && T.y < 1 && Math.abs(T.v) < 2.5) { const [l, f] = C.loc(P.s, P.x); if (Math.abs(l) < 2.4 && f < -15.4 && f > -19.5) E(m.ramp ? 'Walk up the ramp' : 'Force the hatch in the tail', m.ramp ? () => g.boardTruck('ramp') : () => { g.toHost('forced', { how: 'ram' }); g.boardTruck('tail'); }, m.ramp ? 0 : 4.5 * g.wary('ram'), 'tail', 'fixing-kneeling'); else if (l < -2.6 && l > -6.4 && f > 5.4 && f < 10.6) E(m.door ? 'Climb the stairs' : 'Force the crew door', m.door ? () => g.boardTruck('door') : () => { g.toHost('forced', { how: 'ram', door: 1 }); g.boardTruck('door'); }, m.door ? 0 : 5 * g.wary('ram'), 'side', 'fixing-kneeling'); }
    }
    if (!m.jam && (!m.gate || m.alert) && Math.abs(P.s - GATE) < 4.4 && P.x > 11.6) E(m.gate ? 'Jam the gate open' : 'Open the gate', () => g.toHost('jam', {}), 3.4 / quick * g.wary('hack'), 'jam', 'interact'); return false;
  },
  aboard(g, P, o) {
    const C = g.C, T = C.v, m = g.m, [x, , z] = P.tl, quick = P.C.hack ?? 1, near = (a, b, r = 1.4) => Math.hypot(x - a, z - b) < r, E = (t, fn, hold, id, anim) => o.push({ k: 'E', t, fn, ...(hold ? { hold, id, anim } : {}) }), V = m.case.st === 'vault';
    if (P.hid) { o.push({ k: 'E', t: 'Climb out', fn: () => { P.hid = 0; g.hop([-1.4, FL, .3], .6, .15); g.toHost('hide', { out: 1 }); } }); return; }
    if (!m.alert) { const n = [...g.npcs.values()].find(n => n.on && n.tr && !n.dead && n.id !== 'k1' && Math.hypot(n.lx - x, n.lz - z) < 1.5 && Math.cos(n.h) * (z - n.lz) - Math.sin(n.h) * (x - n.lx) < .4); if (n) o.push({ k: 'F', t: n.id === 'k0' ? 'Lock the loadmaster up' : 'Knock the guard out', fn: () => { g.act('punch-cross', .6, 1.7, 1); g.later(.28, () => { fx.punch(1); g.toHost('hitn', { id: n.id, n: 999, ks: 0, kx: 0, quiet: 1 }); }); } }); }
    if (z > 9) {
      if (T.seats[0] === 'ai' && z > 11.2) E('Throw the captain out of his seat', () => g.toHost('enter', { id: 'truck', jack: 1 }), 1.5, 'jack'); else if (!T.seats[0] && z > 11.2) E('Take the controls', () => g.toHost('enter', { id: 'truck' })); if (z < 10.2) E('Back to the hold', () => g.hop([-1.05, FL, 8.4], .5, .1)); return; }
    if (near(-1.05, 8.6, 1.1) && !m.cock) E(quick > 1 ? 'Hack the cockpit door' : 'Break the cockpit door open', () => g.toHost('cock', {}), 5.5 / quick * g.wary('hack'), 'cock', 'fixing-kneeling'); else if (near(-1.05, 8.6, 1.1)) E('Go into the cockpit', () => g.hop([-1.05, CF, 10.6], .6, .1));
    if (V && z > 4.4 && z < 5.9 && x > -.4 && m.pins < g.M.pins) o.push(g.guardsNear(z, 13) && m.alert ? { k: '!', t: 'Deal with the guards first' } : g.vaultPrompt());
    if (z < -8.5 && x < -.6 && z > -10) E(m.ramp ? 'Close the ramp' : 'Open the ramp', () => g.toHost('ramp', { on: m.ramp ? 0 : 1 }), .7, 'ramp', 'interact');
    if (!P.pack && near(.9, -7.7, 2.6) && z > -8.45) E('Take a parachute', () => { P.pack = 1; fx.door(); g.ui.pop('Parachute on. It opens by itself'); }, .6, 'pack', 'interact');
    for (const id in m.tie) { const v = g.vehs.get(id), q = m.tie[id]; if (v?.on && Math.abs(z - q[1]) < 1.9 && Math.abs(x) < 2 && v.seats.includes(null) && !o.some(e => e.k === 'F')) o.push({ k: 'F', t: v.seats[0] ? `Ride with ${g.nameOf(v.seats[0])}` : 'Get into the buggy', fn: () => g.toHost('enter', { id }) }); }
    const q = !C.air && g.mateCar(P.s, P.x, 13), low = Math.abs(T.v) < 4 && !C.air; if (z < -10.4 && m.ramp) o.push(C.air ? P.pack ? { k: 'F', t: 'Jump', fn: () => g.leaveTruck(0) } : { k: '!', t: 'Take a parachute from the rack, or a buggy' } : q && Math.abs(T.v) > 4 ? g.jumpPrompt(q) : { k: 'F', t: low ? 'Walk off the ramp' : 'Jump off the ramp', fn: () => g.leaveTruck(0) }); else if (near(-1.6, 7.9, 1.5) && !C.air && z < 8.4) o.push(m.door ? { k: 'F', t: low ? 'Leave by the crew door' : 'Jump out of the crew door', quiet: low ? 0 : 1, fn: () => g.leaveTruck(1) } : { k: 'E', t: 'Open the crew door', hold: .8, id: 'cdoor', fn: () => g.toHost('door', {}) });
  },
  objective(g, P, u) {
    const m = g.m, C = g.C, T = C.v, V = m.case.st === 'vault', out = Math.max(0, LAST - T.s), air = C.air, left = () => air ? u.meter('Out of reach in', 1 - out / 18600, km(out), out < 3600) : m.ph === 'load' ? u.meter(m.held ? 'Flight held back' : 'The ramp closes in', 1 - m.wait / WAIT, mins(m.wait), m.wait < 25) : u.meter(T.v > 24 ? 'Take-off!' : 'To the runway', C.phase === 'roll' ? 1 : C.way, Math.round(T.v * 3.6) + ' km/h', T.v > 24);
    if (P.mode === 'chute') { u.goal('Come down near the road', 'A and D steer. S slows you down, W makes you fall faster.'); return u.meter('Height', clamp(P.y / CRUISE, 0, 1), Math.round(Math.max(0, P.y - floorAt(P.s, P.x))) + ' m'); }
    const v = P.mode === 'seat' && g.vehs.get(P.veh); if (v?.ch) { u.goal('Hold on', 'A and D turn the buggy. The parachutes let go when you touch the ground.'); return u.meter('Height', clamp(v.y / CRUISE, 0, 1), Math.round(v.y) + ' m'); }
    if (v && v.K.plane) { u.goal(V ? 'You have the plane' : 'Bring the plane down', air ? T.s > DUNES + 300 ? 'The desert road is long and straight. S brings the nose down, land on it.' : 'W climbs, S goes down. Past the towers comes the desert, and a long straight road to land on.' : C.phase === 'down' ? V ? 'S brakes. Stop, then crack the box before they get here.' : 'S brakes. Then open the ramp and drive out.' : 'W for more power, S brakes. On the runway W takes off.'); return u.meter(air ? 'Height' : 'Speed', air ? clamp(T.y / 600, 0, 1) : T.v / 80, air ? Math.round(T.y) + ' m, ' + km(out) + ' left' : Math.round(T.v * 3.6) + ' km/h', air && out < 2500); }
    if (V) {
      if (P.hid) { u.goal(m.ph === 'load' ? 'You are freight now. Wait' : air ? 'The plane is in the air. Climb out' : 'The ramp is closed. Climb out when you like', 'The armoured box stands at the front of the hold.'); return left(); }
      if (P.tl) { const n = m.alert ? g.guardsNear(P.tl[2], 30) : 0; if (n && P.tl[2] < 9) { u.goal('Take out the guards', 'Fists or pistol. Right mouse blocks.'); return u.meter('Guards', 1 - n / 2, n + ' left'); } if (P.tl[2] > 4 && P.tl[2] < 9) { u.goal('Crack the armoured box', m.alert ? 'Five pins.' : 'Five pins. The guard must not see you do it.'); return u.meter('Lock', m.pins / 5, m.pins + ' of 5 pins'); } u.goal('Get to the armoured box', 'It stands at the front of the hold, beside the cockpit door.'); return left(); }
      if (air) { u.goal('Your crew is in the air. Follow them', 'They will come down in the desert. Clear the road for them.'); return u.meter('The plane', clamp(T.s / LAST, 0, 1), km(Math.abs(T.s - P.s)) + (T.s > P.s ? ' ahead' : ' behind'), T.s > 17000); }
      if (m.ph !== 'load') { u.goal('Catch the plane', C.phase === 'roll' ? 'Drive up behind it and jump onto the tail, before it lifts off.' : 'It is rolling to the runway. Drive up behind its tail, or beside the door on its right.'); return left(); }
      const d = Math.round(Math.hypot(T.s - P.s, T.x - P.x)); u.goal(m.alert ? 'They know you are here. Get on board!' : 'Get on board the freight plane', m.vest[P.id] ? 'You are ground crew. Walk up the ramp.' : 'A vest from the terminal, an open container, or simply fast.'); return left();
    }
    const mine = m.case.by === P.id; if (P.tl) { u.goal(air ? 'Get off the plane' : 'Get off the plane, quick', air ? T.s < DUNES - 2500 ? 'Open the ramp. Wait for the desert, or drop over the city. A buggy or a parachute.' : 'This is the desert. Open the ramp: a buggy, or a parachute from the rack.' : 'The ramp, the crew door, or a buggy.'); return air ? left() : g.heatMeter(); }
    if (P.s < GATE && P.s > 300 && !m.gate) { u.goal('The airport gate is closed', 'Open it from the gatehouse, or hit it hard with something heavy.'); return g.heatMeter(); } void mine; g.homeGoal(P, u);
  },
  lamps(g) { const P = g.me; if (!P?.tl) return []; const L = P.tl[2] > 9 ? [[0, 4.3, 12.4]] : [-8, -4.6, -1.2, 2.2, 5.6].map(z => [0, 4.7, z]); return L.map(p => ({ p: g.C.world(p), c: 0xffeed0, i: 4.2, d: 9 })); },
  draw(g, dt) {
    const m = g.m, C = g.C, T = C.v, P = g.me; this.apron.tick(g, g.clk, dt); const S = streets(); if (S.shut) { S.shut.length = 0; if (!m.gate) S.shut.push([GATE - .5, GATE + .5, -13.2, 13.4, 1.2, 0, 1]); if (T.on && T.y < 2) { const c = Math.abs(Math.cos(T.psi)), n = Math.abs(Math.sin(T.psi)), a = 14.6 * c + 2.5 * n, b = 14.6 * n + 2.5 * c; S.shut.push([T.s - a, T.s + a, T.x - b, T.x + b, 2.4, 0]); } }
    const d = T.on ? C.near(P.s, P.x) : 999, ins = !!P.tl || P.mode === 'seat' && (P.veh === 'truck' || !!m.tie[P.veh]), run = m.ph === 'load' ? m.wait < 25 ? .5 : .12 : 1; if (T.on) { hum((ins ? .17 : .22 * clamp(1 - d / 260, 0, 1) ** 2) * run * (T.y > 0 || C.phase === 'roll' ? 1.25 : .8)); rumble(ins && !C.air ? T.v * .6 : ins && m.ramp ? 26 : 0, .8, ins && !m.ramp); } else hum(0); if (P.tl && C.air && m.ramp && P.tl[2] < -4) g.shake = Math.max(g.shake, .012);
    for (const Q of g.players.values()) { const on = !!m.vest?.[Q.id]; if (on && !Q.apron) Q.apron = whites(Q.p, 0xf06418, true); if (Q.apron) Q.apron.visible = on; if (!Q.me && m.stow) Q.p.visible &&= !(m.stow[Q.id] != null && !P.hid && P.tl == null); }
    if (C.air && T.s > LAST - 160 && m.case.st !== 'vault' && m.case.by !== P.id && g.running && P.hp > 0) { if (P.tl) { P.pack = 1; P.hid = 0; g.ui.pop('Last chance. Jump!'); g.leaveTruck(0); } else if (P.mode === 'seat' && (P.veh === 'truck' || m.tie[P.veh])) { g.emit('out', { pid: P.id }); g.stand([-1.5, FL, -9]); } }
    { const h = m.stow?.[P.id]; if (h != null && !P.hid && P.mode === 'foot' && m.ph === 'load') { P.hid = [...HIDES[h % HIDES.length]]; const q = OPEN[h % 2]; g.leap(() => at(...q, .9), () => { P.hid = [...HIDES[h % HIDES.length]]; g.stand(P.hid); g.cy = T.psi; g.cp = .22; g.ui.pop('Quiet now. They are loading you'); }, undefined, .8, .5); } }
  },

  /* ---------- the host's side ---------- */
  host: {
    force: 2, // the task force of four cities: two steps harder than elsewhere
    trafficFrom: GATE + 160, trafficTo: 20400, blockFrom: 6900, blockTo: 15600, blockEvery: 1700,
    reset(h, cp) { const g = h.g; h.al = 0; h.gone = 0; h.dry = 0; if (cp === 'escape') { h.block = Math.ceil(h.lead / 1700) * 1700 + 900; h.cop(60, 5.8); h.cop(85, 2.3); h.cop(110, 9.3); return; } const put = (id, o) => Object.assign(g.npcs.get(id), { on: 1, dead: 0, a: 'idle-a', cd: 1 + rnd(), busy: 0, sus: 0, rest: 1, dir: 1, path: null, aim: null, calm: 1 }, o); put('g0', { tr: 1, lx: -.75, lz: 5.0, h: Math.PI }); put('g1', { tr: 1, lx: -1.5, lz: 1, h: Math.PI, path: [3.2, -9.0] }); put('k0', { tr: 1, lx: -1.5, lz: -9.2, h: 1.6, a: 'idle-foldarms' }); put('k1', { tr: 1, lx: .55, lz: 13.3, h: 0, a: 'sitting-idle' }); for (const k in POSTS) { const [s, x, hh] = POSTS[k]; put(k, { tr: 0, s, x, h: hh, h0: hh }); } Object.assign(g.npcs.get('w1'), { path: [2246, 2312] }); },
    // while the stone is on board, the police look after whoever is on the ground
    ref: h => { const l = h.ps.filter(P => !P.tl && P.mode !== 'chute'); return l.length ? l.reduce((a, P) => a + P.s, 0) / l.length : h.g.C.v.s; },
    alarm(h, who, why) { const g = h.g, m = g.m; if (m.alert) return; m.alert = 1; m.gt = 5; if (m.ph === 'load') m.wait = Math.min(m.wait, m.held ? 20 : 14); g.emit('say', [who, why, 3]); if (m.case.st === 'vault') g.emit('tune', 'fight'); },
    event(h, k, d, P) {
      const g = h.g, m = g.m, T = h.V('truck'); switch (k) {
        case 'vest': m.vest[P.id] = 1; h.used('staff'); return true;
        case 'hold': if (!m.held && m.ph === 'load') { m.held = 1; m.wait += 75; h.used('hack'); g.emit('pop', 'The flight is held back'); g.emit('say', ['Tower', 'Freight one, wait for new papers. A minute or so.', 3]); } return true;
        case 'jam': m.jam = 1; m.gate = 1; m.gt = 0; g.emit('pop', 'The airport gate stays open'); g.emit('feed', `${P.name} opened the gate`); return true;
        case 'rammed': if (!m.gate) { m.jam = 1; m.gate = 1; h.used('ram'); g.emit('pop', 'The gate is broken'); } return true;
        case 'hide': if (d.out) delete m.stow[P.id]; else { m.stow[P.id] = Object.keys(m.stow).length; h.used('cargo'); g.emit('feed', `${P.name} hides in the freight`); } return true;
        case 'forced': h.used(d.how); if (d.door) m.door = m.ph === 'load' ? 1 : m.door; h.noise = 1; return true;
        case 'cock': m.cock = 1; h.used('hack'); this.alarm(h, 'Captain', 'Somebody is at the cockpit door!'); return true;
        case 'door': m.door = 1; return true;
        case 'ramp': m.ramp = d.on; if (d.on && m.ph !== 'load') { if (g.C.air) g.emit('pop', 'The ramp is open. Hold on to something'); this.alarm(h, 'Captain', 'Who opened the ramp? Guards, to the back!'); } return true;
        case 'release': { const v = h.V(d.id); if (!v || !m.tie[d.id] || !m.ramp) return true; const [, z] = m.tie[d.id]; for (const q in m.tie) if (q !== d.id && m.tie[q][1] < z) { const w = h.V(q); /* the one behind it goes first */ if (w.seats.some(o => o)) { g.emit('feed', 'The buggy behind you has to go first'); return true; } delete m.tie[q]; } delete m.tie[d.id]; if (g.C.air) { h.used('air'); g.emit('feed', `${P.name} drives out of the plane`); } return true; }
        case 'aboard': if (h.noise || d.from) { h.noise = 0; h.boardT = g.t; } return true; case 'steer': return true;
      }
    },
    hurt(h, n, d) { if (!d.quiet) this.alarm(h, 'Guard', 'Shots! We are under attack!'); },
    knock(n, d) { n.lz = clamp(n.lz + d.ks * .06, -9.4, 5.3); },
    // the stone is out of its box
    taken(h, P) {
      const g = h.g, m = g.m, C = g.C, T = C.v, air = C.air || C.phase === 'roll'; this.alarm(h, 'Captain', m.ph === 'load' ? 'The box is open! Tower, we are being robbed!' : 'The box is open! We take off anyway. Up there they cannot run.'); h.block = Math.max(6900, h.lead + 1500); if (!air) { g.emit('say', ['kabir', `That is the one. Off the plane, through the gate, and on to the ${g.safe.name}!`, 4]); return; } g.emit('say', ['kabir', 'That is the one. Open the ramp. A buggy or a parachute, and we meet on the desert road!', 5]);
      // cars wait on the desert road for whoever comes down by parachute
      const free = g.used.map(i => h.V(i)).filter(v => v.seats.every(o => !o)).slice(0, g.players.size > 2 ? 2 : 1); free.forEach((v, i) => { if (v.burnt) g.fixBurnt(v); const s = 18150 + i * 620; Object.assign(v, { on: 1, st: 0, hp: v.K.hp, s, x: 9.6, y: floorAt(s, 9.6), v: 0, psi: 0, lat: 0, vy: 0, net: null }); }); void P;
    },
    carrier(h, dt) {
      const g = h.g, m = g.m, C = g.C, T = C.v; if (!T.on) return; if (m.gt > 0 && !m.jam && (m.gt -= dt) <= 0) { m.gate = 0; if (h.ps.some(P => P.s < GATE && !h.up(P))) g.emit('say', ['rane', 'Close the gate. Nobody leaves this airport.', 3]); } if (T.s > DUNES && T.y < 60 && C.phase !== 'taxi') for (const v of h.vs) if (v.id[0] === 't' && v.on && h.ai(v) && v.s > T.s + 240 && v.s < T.s + 1500) v.on = 0; /* the road is needed as a runway */ if (!h.free(T)) { if (m.ph === 'load') { m.ph = 'taxi'; m.wait = 0; } if (C.phase === 'air') m.ph = 'air'; else if (C.phase === 'down') m.ph = 'down'; return; }
      if (m.ph === 'load') { if (h.ps.length && !m.alert && h.ps.every(P => m.stow[P.id] != null)) m.wait = Math.min(m.wait, 8); m.wait = Math.max(0, m.wait - dt); T.v = 0; C.u = 0; if (!m.wait) { m.ph = 'taxi'; m.ramp = 0; m.door = 0; h.go = 4; g.emit('say', ['Captain', 'Ramp closed. Freight one, taxi to runway three zero right.', 3]); } return; } if (h.go > 0) { h.go -= dt; return; } const ai = h.ai(T), ph = C.phase;
      if (ph === 'taxi') { const [, , a] = track(C.u + 26), b = Math.abs(wrap(a - T.psi)); C.step(dt, ai ? b > .25 ? 8 : m.alert ? 19 : 14.5 : 0, 0); } else if (ph === 'roll') { if (T.v < 2 && ai && !(h.rolled)) { h.rolled = 1; g.emit('say', ['Tower', 'Freight one, runway three zero right, cleared for take-off.', 3]); } C.step(dt, ai ? 90 : 0, ai ? 9 : 0); } else if (ph === 'air') { m.ph = 'air'; C.step(dt, 82, clamp((CRUISE - T.y) * .12, -4, 9.5)); } else { m.ph = 'down'; C.step(dt, 0, 0); }
    },
    idle(h, v, i, dt) { const g = h.g, C = g.C, T = C.v; if (C.air || !T.on) { v.v = damp(v.v, 0, 1, dt); g.move(v, dt); if (h.far(v, 500)) v.on = 0; return; } const [s, x] = C.out((i % 2 ? 1 : -1) * 9, -14 - i * 5), d = Math.hypot(s - v.s, x - v.x); if (d < 5 && T.v < 1) { v.v = damp(v.v, 0, 3, dt); g.move(v, dt); if (v.v < 1 && !(v.dep > g.t)) { v.dep = g.t + 40; h.deploy(v, -1); h.deploy(v, 1); } return; } h.steerFree(v, s, x, Math.min(46, T.v + d * .4), dt); },
    // guards on the ground: they look around until something is wrong
    sentry(h, n, dt) {
      const g = h.g, m = g.m; if (!(n.id in POSTS)) return false; if (m.alert) return false; n.aim = null; if (n.busy) return true; if (n.path) { if (n.rest > 0) { n.rest -= dt; n.a = 'idle-a'; } else { const to = n.path[n.dir > 0 ? 1 : 0]; if (Math.abs(to - n.s) < .3) { n.dir *= -1; n.rest = 3 + rnd() * 5; } else { n.a = 'walk'; n.h = turn(n.h, n.dir > 0 ? 0 : Math.PI, 5, dt); n.s += n.dir * 1.2 * dt; } } } else { n.a = n.id === 'w3' ? 'idle-foldarms' : 'idle-a'; n.h = turn(n.h, n.h0 + Math.sin(g.t * .23 + n.id.charCodeAt(1)) * .7, 1.2, dt); }
      let worst = 0; for (const P of h.ps) { if (P.tl || P.y > 4) continue; const ds = P.s - n.s, dx = P.x - n.x, d = Math.hypot(ds, dx), v = P.mode === 'seat' && h.V(P.veh), front = Math.cos(n.h) * ds + Math.sin(n.h) * dx > d * .25, vest = m.vest[P.id]; if (d > (v ? 34 : 19) || !front && d > 1.6 || streets().hit(n.s, n.x, P.s, P.x) <= 1) continue; const gatehouse = n.id === 'w4', k = P.armed && !v ? 3 : gatehouse ? 0 : v ? v.id === 'd2' && vest ? 0 : d < 22 ? .32 : .1 : vest ? n.id === 'w3' && d < 4 ? .16 * (h.knows('staff') ? 2 : 1) : P.busy && d < 6 ? .3 : 0 : d < 8 ? .75 : .3; worst = Math.max(worst, k); if (k > 0 && !n.path) n.h = turn(n.h, Math.atan2(dx, ds), 4, dt); }
      n.sus = worst ? n.sus + worst * dt * (1 + .08 * h.level) : Math.max(0, n.sus - dt * .25); if (worst && n.sus > .45 && !(n.said > g.t)) { n.said = g.t + 8; g.emit('say', ['Guard', worst > 2 ? 'Gun!' : n.id === 'w3' ? 'I have never seen you here. Your badge, please.' : 'You there! This is a restricted area.', 2.4]); } if (n.sus > 1.6) this.alarm(h, 'Guard', worst > 2 ? 'Man with a gun! Close everything!' : 'Intruder on the apron! Close everything!'); return true;
    },
    // guards in the hold
    guard(h, n, dt) {
      const g = h.g, m = g.m, C = g.C, foes = h.ps.filter(P => P.tl && !P.hid && m.stow[P.id] == null), lane = -1.5, go = (z, sp, x = lane) => { n.lz += Math.sign(z - n.lz) * Math.min(Math.abs(z - n.lz), sp * dt); n.lx = damp(n.lx, x, 4, dt); }; if (n.id === 'k1') { n.on = h.ai(C.v) && C.v.on ? 1 : 0; return; } if (!C.v.on) return;
      if (n.id === 'k0') { n.a = m.alert ? 'crouch-idle' : 'idle-foldarms'; if (m.alert) return; for (const P of foes) { const d = Math.abs(P.tl[2] - n.lz); if (d < 9 && !m.vest[P.id]) n.sus += dt * (P.armed ? 3 : m.ph === 'load' ? .55 : .8); } if (n.sus > 1.3) this.alarm(h, 'Loadmaster', 'Hey! Who let you in here?'); return; }
      if (!m.alert) {
        n.aim = null; if (n.path && !n.busy) { if (n.rest > 0) { n.rest -= dt; n.a = 'idle-a'; } else { const to = n.path[n.dir > 0 ? 0 : 1]; if (Math.abs(to - n.lz) < .1) { n.dir *= -1; n.rest = 3 + rnd() * 4; } else { n.a = 'walk'; n.h = turn(n.h, n.dir > 0 ? 0 : Math.PI, 5, dt); const near = foes.some(P => (P.tl[2] - n.lz) * n.dir > 0 && Math.abs(P.tl[2] - n.lz) < .9 && Math.abs(P.tl[0] - n.lx) < .5); if (near) { n.a = 'idle-a'; n.rest = .6; } else go(to, 1.1); } } } else if (!n.path && !n.busy) { n.a = 'idle-a'; n.h = turn(n.h, Math.PI + Math.sin(g.t * .19) * .8, 2, dt); }
        for (const P of foes) { const dx = P.tl[0] - n.lx, dz = P.tl[2] - n.lz, d = Math.hypot(dx, dz), sees = d < 15 && (Math.cos(n.h) * dz - Math.sin(n.h) * dx > d * .2 || d < 1) && P.tl[2] < 9; if (!sees) { n.sus = Math.max(0, n.sus - dt * .2); continue; } const vest = m.vest[P.id], crack = P.tl[2] > 4.3; n.sus += dt * (P.armed ? 2.6 : vest ? crack ? P.busy || m.pins ? .8 : .3 : m.ph === 'load' ? .02 : .25 : d < 6 ? 1.1 : .6); if (n.sus > 1) return this.alarm(h, 'Guard', P.armed ? 'He has a gun! Alarm!' : crack ? 'Hands off that box! Alarm!' : 'Stowaway! Alarm!'); } return;
      }
      let f = null, fd = 1e9; for (const P of foes) { const d = Math.hypot(P.tl[0] - n.lx, P.tl[2] - n.lz); if (d < fd) { fd = d; f = P; } } if (!f || fd > 32) { n.aim = null; if (!n.busy) n.a = 'fighting-idle'; return; } const dx = f.tl[0] - n.lx, dz = f.tl[2] - n.lz; n.h = turn(n.h, Math.atan2(-dx, dz), 8, dt); if (n.busy) return; const pals = [...g.npcs.values()].filter(q => q !== n && q.on && q.tr && !q.dead && q.id[0] === 'g'), ahead = pals.some(q => (q.lz - n.lz) * Math.sign(dz) > 0 && Math.abs(q.lz - n.lz) < Math.abs(dz));
      if (fd < 1.35) { n.aim = null; n.a = 'fighting-idle'; if (n.cd < 0) { n.cd = .95 + rnd() * 1.1; h.strike(n, f, -dx, dz); } } else if (fd > 3.2 && !ahead) { n.aim = f.id; n.a = 'pistol-idle-aim'; if (n.cd < 0) { n.cd = 1.4 + rnd() * 1.4; g.emit('nshot', { n: n.id, pid: f.id, hit: rnd() < .3 + .025 * h.level, dmg: 7 * h.hard() }); if (rnd() < .5) n.adv = g.t + 1.1; } if (n.adv > g.t) { n.aim = null; n.a = 'walk'; go(clamp(f.tl[2], -9.4, 5.3), 1.6); } } else { n.aim = null; n.a = 'walk'; go(clamp(f.tl[2], -9.4, 5.3), 1.7, Math.abs(dz) < 1.6 ? clamp(f.tl[0], -1.7, 1.7) : lane); }
    },
    rules(h, dt) {
      const g = h.g, m = g.m, C = g.C, T = C.v, ps = h.ps, on = ps.filter(P => P.tl || P.mode === 'seat' && (P.veh === 'truck' || m.tie[P.veh])); if (m.alert) h.al += dt;
      if (m.case.st === 'vault') {
        if (m.alert) m.heat = Math.max(m.heat, C.air ? 1 : h.al > 40 ? 3 : 2); if (!T.on) return; if (C.air && T.s > LAST) return h.end(false, 'The plane is out of reach. The white stone is gone.');
        if (C.air && !on.length && ps.length) { if ((h.dry += dt) > 4) return h.end(false, 'The plane is in the air, and none of you is on board.'); } else h.dry = 0; return;
      }
      if (T.on && C.air && T.s > LAST && (m.case.st === 'ground' && m.case.tl || on.some(P => P.id === m.case.by))) return h.end(false, 'The plane carried the stone out of the country, straight to a waiting army.'); if (T.on && C.air && T.s > LAST + 100) T.on = 0;
    },
    free: () => false, quiet: h => h.g.m.case.st === 'vault' ? h.g.C.air : h.up(h.g.players.get(h.g.m.case.by)), heat: h => (h.g.t - 240) / 420,
    drop: s => s,
  },
};

/* ---------- the apron: the freight terminal and everything that moves around it. Scenery, the same for everybody ---------- */
class Apron {
  constructor(g) {
    this.g = g; const S = g.scene, B = streets()?.yard ?? []; B.length = Math.min(B.length, 3); /* gatehouse and wall stay */ const put = (n, s, x, turnBy = 0, box = null, y = 0) => { const o = kitPart(n); at(s, x, y, o.position); o.rotation.y = heading(s, x) - turnBy; o.traverse(q => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); S.add(o); if (box) B.push([s - box[0], s + box[0], x - box[1], x + box[1], box[2], box[3] ?? 0]); (this.all ??= []).push([o, s]); return o; }; 
    put('k_terminal', TC[0], TC[1]); const W = (x0, x1, z0, z1, h = 9, b = 1) => B.push([TC[0] + z0, TC[0] + z1, TC[1] - x1, TC[1] - x0, h, b]); // the same walls as in the model
    W(-17.2, -16.8, -42, 42); for (const z of [-42, 42]) W(-17, 17, z - .2, z + .2); W(-17, -6, 27.9, 28.1, 3.3); W(-6.1, -5.9, 28, 36.6, 3.3); W(-6.1, -5.9, 38, 42, 3.3); W(-13.1, -12.1, 31, 38, .9, 0); W(-17, -8, -30.1, -29.9, 3); W(-8.1, -7.9, -42, -36.5, 3); W(-8.1, -7.9, -34.8, -30, 3); W(-17, -16.4, -42, -30, 2); W(2, 4.4, -12, 12, .8, 0); W(1.6, 4.8, -2.2, 2.2, 2.6); for (let z = -42; z < 43; z += 12) W(16.7, 17.1, z - .2, z + .2); for (let z = -30; z < 31; z += 12) W(-.2, .2, z - .2, z + .2);
    for (const z of [-24, -16.6, -9.2, -1.8, 5.6, 13, 20.4]) { put('k_rack', TC[0] + z, TC[1] + 13); W(-13.6, -12.4, z - 3.1, z + 3.1, 4.6); } for (const z of [-20, -12, 10, 18]) { put('k_uld', TC[0] + z, TC[1] - 9, z); W(7.9, 10.1, z - 1.1, z + 1.1, 2); }
    for (const [s, x] of OPEN) put('k_open', s, x, 0, [1.4, 1.15, 2.6, 1]); put('k_loader', 2332, 352, 1.57, [1.7, 4.2, 2.6]); put('k_fuel', 2341, 366, .2, [4.4, 1.5, 2.8, 1]); for (const [s, x] of [[2196, 372], [2199.4, 372], [2202.8, 372], [2210, 377], [2348, 384], [2351.4, 384]]) put('k_dolly', s, x, 0, [1.5, 1.15, 2.6, 1]); for (const [s, x] of [[2278, 339], [2278, 321], [2322, 343], [2322, 318], [2333, 330], [2262, 330]]) put('k_cone', s, x); this.stairs = put('k_stairs', STAND.s - 7.9, STAND.x - 4.3, Math.PI / 2 + Math.PI); this.bars = [-6.8, 6.8].map(x => { const o = put('k_barrier', GATE, x); o.rotation.y = heading(GATE); return o; }); this.bk = 1;
    // a tug that pulls three trailers from the terminal to the planes and back
    this.train = [vehicle('tug', 0xe0a51c), kitPart('k_dolly'), kitPart('k_dolly'), kitPart('k_dolly')]; for (const o of this.train) { o.traverse(q => { if (q.isMesh) q.castShadow = true; }); S.add(o); } const way = [[2214, 384], [2150, 384], [2110, 352], [2070, 340], [2030, 336], [1990, 350], [1990, 378], [2040, 390], [2150, 391], [2214, 391]], P = []; way.forEach((a, i) => { const b = way[(i + 1) % way.length], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let k = 0; k < n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }); for (let j = 0; j < 40; j++) P.forEach((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length]; P[i] = [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; }); this.P = P; void rng; void THREE;
  }
  tick(g, t, dt) {
    const near = Math.abs(g.me.s - 2280) < 900; for (const [o, s] of this.all) o.visible = Math.abs(g.me.s - s) < 900; const m = g.m, load = m.ph === 'load' || !m.ph; this.stairs.visible = near && load; this.bk = damp(this.bk, m.gate === 0 ? 0 : 1, 3, dt); for (const o of this.bars) { o.visible = Math.abs(g.me.s - GATE) < 700 && this.bk < .97; o.position.y = at(GATE, 0).y - this.bk * 1.4; } const P = this.P, n = P.length, u0 = t * 4.4; this.train.forEach((o, i) => { o.visible = near; if (!near) return; const u = (u0 - i * 3.6 + n * 9) % n, k = Math.floor(u), f = u - k, a = P[k], b = P[(k + 1) % n], c = P[(k + 2) % n], s = a[0] + (b[0] - a[0]) * f, x = a[1] + (b[1] - a[1]) * f; at(s, x, 0, o.position); o.rotation.y = heading(s, x) - Math.atan2(c[1] - a[1], c[0] - a[0]); });
  }
}
void V3; void person; void local; void scale;
