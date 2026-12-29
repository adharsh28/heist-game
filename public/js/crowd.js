// Passers-by who walk, wait and run from trouble. They are scenery, so each player sees their own.
import { at, heading, zone, streets, scale } from './world.js';
import { person } from './models.js';
import { Q } from './settings.js';
import { People } from './people.js';
const R = (a, b) => a + Math.random() * (b - a);
export class Crowd {
  constructor(g, { walk = null, stand = [] }) { this.g = g; this.walk = walk; this.n = 0; this.l = []; const mk = (i, o) => { const p = person('civ' + (1 + i % 6)); p.visible = false; g.scene.add(p); this.l.push({ p, k: i, ...o }); }; for (let i = 0; i < 15 && walk; i++) mk(i, { s: -1e4, x: 0, dir: 1, v: 1.2 }); stand.forEach(([s, x, h, clip, y], i) => mk(i + 2, { s, x, h, clip, y, still: 1 })); for (const q of this.l) if (q.still) q.p.play(q.clip, { at: R(0, 6) }); this.people = new People(g); }
  ousted(d) { this.people.ousted(d); }
  // the pavements of the street a player is in, and of the next street
  street(s, x) { const S = streets?.(), C = S?.chunkAt(s); if (!C || C.kind !== 'city') return null; const l = []; for (let k = 1; k <= S.last; k++) { const a = S.aves[k]; if (S.has(C, k) && Math.abs(a.x - x) < 45) l.push([a.x + a.hw + .35, a.x + a.pw - .25], [a.x - a.pw + .25, a.x - a.hw - .35]); } return l.length ? l : null; }
  tick(dt) {
    this.people.tick(dt); const g = this.g, P = g.me, real = streets?.()?.isReal?.(P.s), inS = !!g.inStreet?.(P) && !real, gone = real && P.x > streets().edge + 40, bad = g.t - (g.trouble?.t ?? -99) < 5 ? g.trouble : null, max = Math.round(10 * Q.people); let i = 0; this.n ^= 1; for (const q of this.l) {
      const p = q.p; if (q.k >= max + (q.still ? 2 : 0) || gone && !q.still) { p.visible = false; continue; } const d = q.s - P.s;
      if (!q.still) { if (d < -60 || d > 170 || q.in !== inS || inS && Math.abs(q.x - P.x) > 60) { const fresh = q.s < -999 || q.in !== inS || Math.abs(d) < 60; q.in = inS; q.s = P.s + (fresh ? R(-40, 160) : d < 0 ? R(90, 165) : R(-50, -10)); const w = inS ? this.street(q.s, P.x) : this.walk(q.s); q.off = !w; if (w) { q.x = R(...w[Math.random() * w.length | 0]); q.dir = Math.random() < .5 ? 1 : -1; q.v = R(1.1, 1.5); q.run = 0; } } if (q.off) { p.visible = false; continue; } }
      p.visible = Math.abs(q.s - P.s) < 150; if (!p.visible) continue; let fear = bad && Math.abs(bad.s - q.s) < 48 ? bad.s : null; for (const v of g.vehs.values()) if (v.on && !v.K.train && Math.abs(v.v) > 7 && Math.abs(v.s - q.s) < 9 && Math.abs(v.x - q.x) < 4.5) fear = v.s; if (fear != null) { q.run = 3.5; q.dir = Math.sign(q.s - fear) || 1; } if (q.run > 0) { q.run -= dt; q.s += q.dir * 5.4 * dt / scale(q.s, q.x); q.h = q.dir > 0 ? 0 : Math.PI; if (p.clip !== 'sprint') p.play('sprint', { speed: 1 }); q.ran = 1; } else if (!q.still) { q.s += q.dir * q.v * dt / scale(q.s, q.x); q.h = q.dir > 0 ? 0 : Math.PI; if (p.clip !== 'walk') p.play('walk', { speed: q.v, at: R(0, 1) }); } else if (q.ran && p.clip === 'sprint') p.play('idle-hurt');
      at(q.s, q.x, q.y ?? g.ground(q.s, q.x), p.position); p.rotation.set(0, heading(q.s, q.x) - q.h, 0); if ((++i & 1) === this.n) p.tick(dt * 2);
    }
  }
}
// where people walk in Mumbai: the promenade, and the pavement in front of the houses
export const promenade = s => { const z = zone(s); return z === 'marine' ? [[-15.6, -10.6], [-15.6, -10.6], [25.6, 30.4]] : z === 'coast' || z === 'khar' ? [[-11.1, -10.1]] : null; };
