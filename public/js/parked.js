// The cars and scooters at the kerb belong to nobody in the crew, until somebody takes one.
// Until then they are only scenery. When a player breaks into one it becomes a real vehicle with a place of its own (x0 to x5).
import { streets, at, floorAt, scale, heading } from './world.js';
import { VEHICLES } from './config.js';
import { V3, clamp } from './core.js';
import { fx } from './audio.js';
export const TAKEN = ['x0', 'x1', 'x2', 'x3', 'x4', 'x5'];
const rad = Math.PI / 180, ZERO = V3(0, 0, 0);
export class Parked {
  constructor(g) { this.g = g; this.bells = []; }
  get S() { const S = streets?.(); return S?.J ? S : null; }
  // the parked vehicle within reach: { c, q: its kind, d }
  near(P, R = 1.7) {
    const S = this.S; if (!S || P.x < S.edge - 2 || !S.isReal(P.s)) return null; const i = Math.floor(P.s / 120), m = scale(P.s, P.x); let b = null, bd = R; for (let j = i - 1; j <= i + 1; j++) for (const c of S.near2(S.J.cars, 'K', j)) { const ds = (P.s - c[0] / 10) * m, dx = P.x - c[1] / 10; if (Math.abs(ds) > 8 || Math.abs(dx) > 8 || S.gone.has(c.n) || S.hidden.get(j)?.has(c)) continue; const q = S.kinds(c), a = c[2] * rad, f = Math.cos(a) * ds + Math.sin(a) * dx, r = -Math.sin(a) * ds + Math.cos(a) * dx, d = Math.hypot(Math.max(0, Math.abs(f) - q.l), Math.max(0, Math.abs(r) - q.w)); if (d < bd) { bd = d; b = { c, q, d }; } } return b;
  }
  prompt(P) { const n = this.near(P); if (!n) return null; const K = VEHICLES[n.q.kind]; return { k: 'F', t: K.bike ? `Take the ${K.label}` : `Break into the ${K.label}`, hold: K.bike ? .5 : .9, id: 'car' + n.c.n, anim: 'interact', fn: () => this.g.toHost('steal', { n: n.c.n }) }; }
  // host: which place is free for one more car? One that is off, or the one standing around empty the longest way from everybody.
  place() { const g = this.g; let b = null, bd = 60; for (const id of TAKEN) { const v = g.vehs.get(id); if (!v?.on || v.st === 2) return id; if (v.seats.some(q => q)) continue; const d = Math.min(...[...g.players.values()].map(P => Math.hypot(P.s - v.s, P.x - v.x))); if (d > bd) { bd = d; b = id; } } return b; }
  // everybody: the scenery car goes, the real one stands in its place
  grab(d) {
    const g = this.g, S = this.S, c = S?.J.cars[d.n]; if (!c) return; const q = S.kinds(c), s = c[0] / 10, x = c[1] / 10; this.hide(d.n); const v = g.swapVeh(d.id, q.kind, q.colour); if (v.burnt) g.fixBurnt(v);
    Object.assign(v, { on: 1, st: 0, hp: v.K.hp, s, x, y: floorAt(s, x), psi: c[2] * rad, v: 0, lat: 0, vy: 0, roll: 0, steer: 0, fire: 0, net: null, seats: v.K.seats.map(() => null) }); if (g.net.host) g.m.gone = [...S.gone]; if (d.alarm) this.bells.push({ id: d.id, t: 7.5, n: 0 }); else if (!v.K.bike) fx.door();
  }
  hide(n) { const S = this.S; if (!S || S.gone.has(n)) return; S.gone.add(n); this.show(n, false); }
  show(n, on) { const S = this.S, q = S.spot.get(n); if (!q) return; const [im, i] = q, c = S.J.cars[n], M = im.matrixWorld.clone(), a = im.instanceMatrix.array, k = i * 16; if (!on) { q[2] ??= a.slice(k, k + 16); for (let j = 0; j < 15; j++) a[k + j] = 0; } else if (q[2]) a.set(q[2], k); im.instanceMatrix.needsUpdate = true; void c; void M; }
  // what the host says is gone; an empty list puts all of them back
  sync(l = []) { const S = this.S; if (!S || l.length === S.gone.size && l.every(n => S.gone.has(n))) return; for (const n of [...S.gone]) if (!l.includes(n)) { S.gone.delete(n); this.show(n, true); } for (const n of l) this.hide(n); }
  // a car alarm: horn and lamps, until it gives up
  tick(dt) { for (const b of this.bells) { b.t -= dt; const v = this.g.vehs.get(b.id); if (!v?.on || v.st) b.t = 0; else if ((b.n -= dt) < 0) { b.n = .46; b.k ^= 1; if (b.k) fx.alarm(clamp(1 - Math.hypot(v.s - this.g.me.s, v.x - this.g.me.x) / 130, 0, 1)); } if (v?.lights) v.lights.blink = b.t > 0 ? b.k : null; } if (this.bells.length) this.bells = this.bells.filter(b => b.t > 0); }
}
void at; void heading; void ZERO;
