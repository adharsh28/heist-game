// The opening of mission 4: rain on the Thames, a lit house with columns, a saleroom full of people, and a crew under the lamps.
import { at, heading } from '../world.js';
import { HALL } from '../london.js';
import { person, phone } from '../models.js';
import { DECK, CASE } from './hall-plan.js';
export function film(g, ui, leader, five) {
  const C = g.C, cam = g.cam, crew = [], S = HALL.s, B = 4640;
  const put = (p, s, x, h, y = .12) => { at(s, x, y, p.position); p.rotation.set(0, heading(s, x) - h, 0); }, eye = (p, l, f) => { cam.up.set(0, 1, 0); cam.position.copy(at(...p)); cam.lookAt(at(...l)); cam.fov = f; }, look = (a, b, f) => { cam.up.set(0, 1, 0); cam.position.copy(C.world(a)); cam.lookAt(C.world(b)); cam.fov = f; };
  const actor = (id, clip) => { const p = person(id); p.play(clip, { at: crew.length * .8 }); p.visible = false; g.scene.add(p); (g.actors ??= []).push(p); return p; }; g.actors?.forEach(p => p.removeFromParent()); g.actors = null;
  for (const id of [leader, ...five.filter(c => c !== leader)]) crew.push(actor(id, 'idle-a')); const boss = crew[0], ph = phone(); boss.bone.hand_r.add(ph); ph.position.set(.01, .09, .03); ph.rotation.set(-1.4, 0, 0); ph.visible = false; const rane = actor('rane', 'idle-foldarms'), vale = actor('civ7', 'idle-foldarms');
  const show = (...l) => { for (const p of g.actors) p.visible = l.includes(p); };
  const shot = (dur, o) => ({ drone: 1, dur, enter() { for (const Q of g.players.values()) { Q.p.visible = false; if (Q.tag) Q.tag.visible = false; } for (const n of g.npcs.values()) n.p.visible = false; for (const v of g.vehs.values()) v.m.visible = false; o.enter?.(); }, tick(t, k, dt) { g.t += dt; const c = o.at; Object.assign(C.v, { on: 1, s: S, x: HALL.x }); g.me.s = c; g.me.x = o.x ?? 0; g.me.tl = o.tl ?? null; C.place(dt); C.draw(dt); C.gem.visible = true; C.gem.position.set(...CASE); o.tick(t, k, dt); if (o.tl) g.pax.tick(dt); else for (const q of g.pax.l) q.p.visible = false; const L = o.tl ? g.M.lamps(g) : []; g.me.tl = null; g.roomLight(!!o.tl, 1); g.world.update(c, 9, 4); if (o.tl) C.draw(0); g.sun.follow(at(c)); g.world.tick(g.t, dt, cam.position, c, L); if (o.tl) { g.me.tl = o.tl; C.draw(0); g.me.tl = null; } for (const p of g.actors) if (p.visible) p.tick(dt); } });
  const say = (who, line, d, p) => { ui.say(who, line); if (p) p.talk = d; };
  return [
    shot(5.4, { at: 6300, x: -60, enter() { show(); ui.place('London', '8:20 pm. It has rained since noon.'); }, tick(t) { eye([6330 + t * 5, -104 + t * 2, 9 - t * .7], [6620, -40, 26], 46); } }),
    shot(4.6, { at: S, enter() { ui.place(); show(); say('client', 'Harcourt and Vane. They have sold crowns, and never asked where they came from.'); }, tick(t) { eye([S - 20 + t * 1.8, -11, 2.2 + t * .25], [S + 2, 15, 5.4], 50); } }),
    shot(4.4, { at: S, tl: [6, DECK[1], -21], enter() { show(); say('client', 'The yellow stone is lot nine. On show until lot five, then the strongroom, then the hammer.'); }, tick(t) { look([CASE[0] - 1.9 + t * .1, CASE[1] + .3, CASE[2] + 2.3 - t * .22], [CASE[0], CASE[1] - .02, CASE[2]], 34); } }),
    shot(4.4, { at: S, tl: [3, DECK[1], 20], enter() { show(rane, vale); C.put(rane, [3.5, DECK[1], 23.4], 2.6); C.put(vale, [2.5, DECK[1], 24.6], .2); say('client', 'Magnus Vale will pay anything for it. And Inspector Rane sits two rows behind him.'); }, tick(t) { look([.6 + t * .1, DECK[1] + 1.75, 19.4], [3.1, DECK[1] + 1.35, 25], 40); } }),
    shot(3.8, { at: B, enter() { show(boss); ph.visible = true; boss.play('idle-talkingphone'); put(boss, B, -10.6, -2.6); say(leader, 'So we can buy it, swap it, or let him carry it out for us.', 2.4, boss); }, tick(t) { eye([B - 1.8, -11.9 + t * .05, 1.75], [B, -10.6, 1.72], 34); } }),
    shot(5, { at: B, enter() { ph.visible = false; show(...crew); crew.forEach((p, i) => p.play('walk', { speed: 1.05, at: i * .37 })); say(leader, 'Nine lots. When the hammer falls for the last time, we are on the river.', 3, boss); }, tick(t) { const x = [0, -.95, .95, -1.75, 1.75]; crew.forEach((p, i) => put(p, B + 9 - t * 1.45 + Math.abs(x[i]) * .55, -1.5 + x[i] * .84, Math.PI, 0)); eye([B - 2.8, -1.1, .62], [B + 6, -1.5, 1.5], 40); } }),
  ];
}
