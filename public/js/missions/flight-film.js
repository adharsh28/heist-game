// The opening of mission 5: sunset over the airport, a call, and a plane that is being loaded.
import { at, heading, WORLDS } from '../world.js';
import { STAND } from '../dubai.js';
import { person, phone } from '../models.js';
export function film(g, ui, leader, five) {
  const T = g.C.v, cam = g.cam, crew = [], B = 2216; const put = (p, s, x, h, y = 0) => { at(s, x, y, p.position); p.rotation.set(0, heading(s, x) - h, 0); }, eye = (p, l, f) => { cam.up.set(0, 1, 0); cam.position.copy(at(...p)); cam.lookAt(at(...l)); cam.fov = f; };
  g.actors?.forEach(p => p.removeFromParent()); g.actors = null; const actor = (id, clip) => { const p = person(id); p.play(clip, { at: crew.length * .8 }); p.visible = false; g.scene.add(p); (g.actors ??= []).push(p); return p; };
  for (const id of [leader, ...five.filter(c => c !== leader)]) crew.push(actor(id, 'idle-a')); const boss = crew[0], ph = phone(); boss.bone.hand_r.add(ph); ph.position.set(.01, .09, .03); ph.rotation.set(-1.4, 0, 0); ph.visible = false; const guard = actor('seaguard', 'idle-foldarms'), rane = actor('rane', 'idle-foldarms');
  const show = (...l) => { for (const p of g.actors) p.visible = l.includes(p); };
  const shot = (dur, o) => ({ drone: 1, dur, enter() { for (const Q of g.players.values()) { Q.p.visible = false; if (Q.tag) Q.tag.visible = false; } for (const n of g.npcs.values()) n.p.visible = false; for (const v of g.vehs.values()) v.m.visible = false; o.enter?.(); }, tick(t, k, dt) { g.t += dt; const c = o.at ?? STAND.s; Object.assign(T, { on: 1, s: STAND.s, x: STAND.x, y: 0, psi: Math.PI, v: 0 }); Object.assign(g.m, { ramp: 1, door: 1, ph: 'load', wait: 90, tie: {} }); g.me.s = c; g.me.x = o.x ?? STAND.x; g.C.lp = null; g.C.place(dt); g.C.draw(dt); g.M.apron.tick(g, g.t, dt); o.tick(t, k, dt); g.world.update(c, 9, 4); g.sun.follow(at(c, o.x ?? STAND.x)); g.world.tick(g.t, dt, cam.position, c); for (const p of g.actors) if (p.visible) p.tick(dt); } });
  const say = (who, line, d, p) => { ui.say(who, line); if (p) p.talk = d; }; void WORLDS;
  return [
    shot(6, { at: 9500, x: 0, enter() { show(); ui.place('Dubai', '5:40 pm. The sun goes down behind the towers.'); }, tick(t) { eye([9180 + t * 20, -2, 170 - t * 5], [9900 + t * 20, -6, 120], 50); } }),
    shot(4.8, { enter() { ui.place(); show(); say('client', 'A private freight plane. No passengers, no name on the tail. It leaves with the sun.'); }, tick(t) { eye([STAND.s - 46 + t * 2.4, STAND.x + 26, 3.2 + t * .3], [STAND.s, STAND.x, 4], 42); } }),
    shot(4.6, { enter() { show(guard); put(guard, STAND.s + 20.5, STAND.x + 3.6, -.3); say('client', 'The white stone is in an armoured box at the front of the hold. Five pins. Two guards on board, more around it.'); }, tick(t) { eye([STAND.s + 27 - t * .5, STAND.x + 1.2, 1.7], [STAND.s + 8, STAND.x, 2.5], 44); } }),
    shot(4, { at: 5190, x: 0, enter() { show(rane); put(rane, 5196, 7.5, Math.PI - .5); say('rane', 'Four cities, four stones. Not this time. One word from me, and this gate closes.', 3.4, rane); }, tick(t) { eye([5192.6, 6.1 + t * .06, 1.72], [5196, 7.5, 1.62], 32); } }),
    shot(3.6, { at: B, enter() { show(boss); ph.visible = true; boss.play('idle-talkingphone'); put(boss, B, 402, 2.4); say(leader, 'And if we are late, we follow it down the runway.', 2.2, boss); }, tick(t) { eye([B - 1.9, 400.8 + t * .05, 1.75], [B, 402, 1.7], 34); } }),
    shot(5, { at: B, enter() { ph.visible = false; show(...crew); crew.forEach((p, i) => p.play('walk', { speed: 1.05, at: i * .37 })); say(leader, 'We go up with the plane. We come down on our own.', 3, boss); }, tick(t) { const x = [0, -.95, .95, -1.75, 1.75]; crew.forEach((p, i) => put(p, B + 9 - t * 1.45 + Math.abs(x[i]) * .55, 388 + x[i] * .84, Math.PI)); eye([B - 2.8, 388.4, .62], [B + 6, 388, 1.5], 40); } }),
  ];
}
