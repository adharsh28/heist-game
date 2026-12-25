// The opening of mission 2: a quiet station, a call, and a train that leaves in under a minute.
import { at, heading } from '../world.js';
import { STATION as L, rail, PLATFORM } from '../alps.js';
import { person, phone } from '../models.js';
import { fx } from '../audio.js';
const S = 2 - 36.3; // the last coach, seen from the middle of the train
export function film(g, ui, leader, five) {
  const T = g.C.v, cam = g.cam, crew = [], P = PLATFORM; let run = 0;
  const put = (p, s, x, h, y = P.y) => { at(s, x, y, p.position); p.rotation.set(0, heading(s) - h, 0); }, eye = (p, l, f) => { cam.up.set(0, 1, 0); cam.position.copy(at(...p)); cam.lookAt(at(...l)); cam.fov = f; };
  const actor = (id, clip) => { const p = person(id); p.play(clip, { at: crew.length * .8 }); p.visible = false; g.scene.add(p); (g.actors ??= []).push(p); return p; }; g.actors?.forEach(p => p.removeFromParent()); g.actors = null;
  for (const id of [leader, ...five.filter(c => c !== leader)]) crew.push(actor(id, 'idle-a')); const boss = crew[0], ph = phone(); boss.bone.hand_r.add(ph); ph.position.set(.01, .09, .03); ph.rotation.set(-1.4, 0, 0); ph.visible = false; const guard = actor('railguard', 'idle-foldarms');
  const show = (...l) => { for (const p of g.actors) p.visible = l.includes(p); };
  const shot = (dur, o) => ({ drone: 1, dur, enter() { for (const Q of g.players.values()) { Q.p.visible = false; if (Q.tag) Q.tag.visible = false; } for (const n of g.npcs.values()) n.p.visible = false; for (const v of g.vehs.values()) v.m.visible = false; o.enter?.(); }, tick(t, k, dt) { g.t += dt; Object.assign(T, { on: 1, s: L + run, x: rail(L + run), v: run ? 4 : 0 }); g.m.open = run ? 0 : 1; g.me.s = L; o.tick(t, k, dt); g.C.place(dt); g.C.draw(dt); g.pax.tick(dt); g.world.update(L, 9, 4); g.sun.follow(at(L - 10)); g.world.tick(g.t, dt, cam.position, L, g.world.lampsFixed); for (const p of g.actors) if (p.visible) p.tick(dt); } });
  const say = (who, line, d, p) => { ui.say(who, line); if (p) p.talk = d; };
  return [
    shot(5.4, { enter() { show(); ui.place('Flüelen, Switzerland', '10:40 pm. Minus eight degrees.'); }, tick(t) { eye([2560 + t * 19, -78 + t * 5, 27 - t * 2.2], [L - 20, -12, 4], 44); } }),
    shot(4.8, { enter() { ui.place(); show(); say('client', 'The second stone leaves on this train. Blue, in a steel case, in the last coach.'); }, tick(t) { eye([L - 30 + t * 5.2, -8.4, 2.15], [L - 14 + t * 5.2, -14.4, 2.1], 46); } }),
    shot(3.4, { enter() { show(boss); ph.visible = true; boss.play('idle-talkingphone'); put(boss, L + 6, -9.2, Math.PI + .35); say(leader, 'How well is it guarded?', 1.7, boss); }, tick(t) { eye([L + 4.35 + t * .05, -9.05, 2.18], [L + 6, -9.32, 2.12], 34); } }),
    shot(5.2, { enter() { show(guard); put(guard, L + S - 6, -11.4, 1.3); say('client', 'Four armed guards, a conductor, and a vault with four pins. At Brunnen the army takes over.'); }, tick(t) { eye([L + S - 17 + t * 1.3, -8.6 - t * .12, 1.75], [L + S - 3, -13.2, 2.0], 42); } }),
    shot(4.8, { enter() { ph.visible = false; show(...crew); crew.forEach((p, i) => p.play('walk', { speed: 1.05, at: i * .37 })); say(leader, 'Eleven kilometres of track. That is all the time we get.', 3, boss); }, tick(t) { const x = [0, -.95, .95, -1.75, 1.75]; crew.forEach((p, i) => put(p, L + 11 - t * 1.45 + Math.abs(x[i]) * .55, -10.7 + x[i] * .84, Math.PI)); eye([L - 1.6, -10.3, 1.15], [L + 7, -10.7, 1.75], 40); } }),
    shot(3.4, { enter() { show(); run = .01; fx.whistle(); say(leader, 'Pick your way in. We meet at the last coach.'); }, tick(t) { run = .3 * t * t; eye([L + 56, -10.2, 1.0], [L + 44, -14.4, 2.1], 46); } }),
  ];
}
