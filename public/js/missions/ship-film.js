// The opening of mission 3: a lit ship on a dark sea, a call, and a crew on the quay with other people's boats.
import { at, heading } from '../world.js';
import { QUAY } from '../monaco.js';
import { person, phone } from '../models.js';
import { fx } from '../audio.js';
import { DECK } from './ship-plan.js';
export function film(g, ui, leader, five) {
  const T = g.C.v, cam = g.cam, crew = []; let run = 2000; const Y = 0, B = QUAY + 34;
  const put = (p, s, x, h, y = Y) => { at(s, x, y, p.position); p.rotation.set(0, heading(s) - h, 0); }, eye = (p, l, f) => { cam.up.set(0, 1, 0); cam.position.copy(at(...p)); cam.lookAt(at(...l)); cam.fov = f; }, on = (p, L, h) => g.C.put(p, L, h), look = (a, b, f) => { cam.up.set(0, 1, 0); cam.position.copy(g.C.world(a)); cam.lookAt(g.C.world(b)); cam.fov = f; };
  const actor = (id, clip) => { const p = person(id); p.play(clip, { at: crew.length * .8 }); p.visible = false; g.scene.add(p); (g.actors ??= []).push(p); return p; }; g.actors?.forEach(p => p.removeFromParent()); g.actors = null;
  for (const id of [leader, ...five.filter(c => c !== leader)]) crew.push(actor(id, 'idle-a')); const boss = crew[0], ph = phone(); boss.bone.hand_r.add(ph); ph.position.set(.01, .09, .03); ph.rotation.set(-1.4, 0, 0); ph.visible = false; const rane = actor('rane', 'idle-foldarms');
  const show = (...l) => { for (const p of g.actors) p.visible = l.includes(p); };
  const shot = (dur, o) => ({ drone: 1, dur, enter() { for (const Q of g.players.values()) { Q.p.visible = false; if (Q.tag) Q.tag.visible = false; } for (const n of g.npcs.values()) n.p.visible = false; for (const v of g.vehs.values()) v.m.visible = false; o.enter?.(); }, tick(t, k, dt) { g.t += dt; run += 7 * dt; const c = o.at ?? run; Object.assign(T, { on: 1, s: run, x: 0, v: 7, psi: 0 }); g.me.s = c; g.me.tl = o.tl ?? null; g.C.place(dt); g.C.draw(dt); o.tick(t, k, dt); if (o.tl) g.pax.tick(dt); else for (const q of g.pax.l) q.p.visible = false; g.me.tl = null; g.me.tl = o.tl ?? null; const L = o.tl ? g.M.lamps(g) : []; g.me.tl = null; g.roomLight(!!o.tl, 1); g.world.update(c, 9, 4); g.sun.follow(at(c)); g.world.tick(g.t, dt, cam.position, c, L); for (const p of g.actors) if (p.visible) p.tick(dt); } });
  const say = (who, line, d, p) => { ui.say(who, line); if (p) p.talk = d; };
  return [
    shot(5.6, { enter() { show(); ui.place('Off Monaco', '5:10 am. One hour before sunrise.'); fx.shiphorn(.6); }, tick(t) { eye([run - 150 + t * 7, 74 - t * 7, 5 + t * 1.1], [run + 20, 0, 9], 44); } }),
    shot(4.6, { tl: [0, DECK[1], 8], enter() { ui.place(); show(); say('client', 'The third stone is on that ship. Green, and they are selling it tonight.'); }, tick(t) { look([1.1 - t * .12, DECK[1] + 1.55, 8 + t * .5], [-.4, DECK[1] + 1.45, 19], 40); } }),
    shot(4.4, { tl: [4, DECK[1], 4], enter() { show(rane); say('client', 'Inspector Rane is on board herself. She has your faces in her pocket.'); }, tick(t) { on(rane, [3.6, DECK[1], 6.4], 2.7); look([1.9 + t * .06, DECK[1] + 1.5, 4.5], [3.6, DECK[1] + 1.5, 6.4], 36); } }),
    shot(3.8, { at: B, enter() { show(boss); ph.visible = true; boss.play('idle-talkingphone'); put(boss, B, -3, -2.6); say(leader, 'How do we get in?', 1.6, boss); }, tick(t) { eye([B - 1.75, -4.05 + t * .05, 1.62], [B, -3, 1.6], 34); } }),
    shot(4.8, { at: 2500, enter() { show(); say('client', 'As guests, as waiters, or over the side. She docks at sunrise. After that, forget it.'); }, tick(t) { eye([run - 78, 10 - t * 1.4, 2.1], [run - 40, 0, 6.5], 46); } }),
    shot(4.8, { at: B, enter() { ph.visible = false; show(...crew); crew.forEach((p, i) => p.play('walk', { speed: 1.05, at: i * .37 })); say(leader, 'Eight minutes at sea, then the cars. Nobody stays behind.', 3, boss); }, tick(t) { const x = [0, -.95, .95, -1.75, 1.75]; crew.forEach((p, i) => put(p, B + 9 - t * 1.45 + Math.abs(x[i]) * .55, -3 + x[i] * .84, Math.PI)); eye([B - 2.6, -2.6, .75], [B + 6, -3, 1.45], 40); } }),
  ];
}
