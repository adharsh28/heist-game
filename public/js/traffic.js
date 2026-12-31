// What stands and drives in the streets: which cars belong to which city, and the traffic lights.
// Lights are worked out from the clock of the mission, so that every player sees the same colour without a single message.
import { VEHICLES } from './config.js';
const MIX = {
  dubai: { park: { suv: 40, saloon: 32, hatch: 12, pickup: 10, van: 6 }, drive: { suv: 34, saloon: 32, hatch: 10, van: 9, bus: 7, pickup: 8 }, bike: { scooter: 60, bike: 40 } }, // kind: how many of a hundred. park: at the kerb, drive: in traffic, bike: two wheels
  london: { park: { hatch: 40, saloon: 27, suv: 15, van: 11, cab: 5, pickup: 2 }, drive: { hatch: 24, saloon: 18, suv: 10, van: 12, cab: 22, decker: 14 }, bike: { scooter: 62, bike: 38 } },
  mumbai: { park: { hatch: 34, saloon: 20, taxi: 20, suv: 12, van: 6, rickshaw: 8 }, drive: { taxi: 26, hatch: 18, rickshaw: 14, saloon: 12, scooter: 12, bus: 9, suv: 6, van: 3 }, bike: { scooter: 72, bike: 28 } },
  monaco: { park: { hatch: 36, saloon: 36, suv: 18, van: 10 }, drive: { hatch: 26, saloon: 32, suv: 14, van: 12, bus: 8, scooter: 8 }, bike: { scooter: 78, bike: 22 } },
  alps: { park: { hatch: 38, saloon: 22, suv: 26, van: 8, pickup: 6 }, drive: { hatch: 32, saloon: 24, suv: 24, van: 12, bus: 8 }, bike: { scooter: 50, bike: 50 } },
};
const COL = [0xe9e8e4, 0xe9e8e2, 0x1b1e22, 0x24282d, 0x9ba1a6, 0x8b9197, 0x5c6268, 0x8e1b18, 0x1f3f6e, 0x2c5a86, 0x3c5a48, 0xb8a888, 0xc8882a, 0x6a2230], BIKE = [0x2f7a78, 0xc8c4b4, 0x8e1b18, 0x1b1e22, 0x2c5a86, 0xd89a2a, 0x5c7a4a];
const OWN = { cab: 0x0b0c0e, taxi: 0x14120e, bus: 0xb01c16, decker: 0xb0160f, rickshaw: null }; // these always have the same paint
const draw = (m, r) => { let t = 0; for (const k in m) t += m[k]; r *= t; for (const k in m) if ((r -= m[k]) < 0) return k; return Object.keys(m)[0]; };
export const paintOf = (kind, r) => kind in OWN ? OWN[kind] : (VEHICLES[kind].bike ? BIKE : COL)[Math.floor(r * 997) % (VEHICLES[kind].bike ? BIKE : COL).length];
const memo = new WeakMap();
// a parked car is [s, x, angle, two wheels, number, street]
export const parkedKind = place => c => { let q = memo.get(c); if (!q) { const kind = draw(MIX[place][c[3] ? 'bike' : 'park'], c[4] % 100 / 100), K = VEHICLES[kind]; memo.set(c, q = { kind, colour: paintOf(kind, c[4] * .6180339 % 1), w: K.w, l: K.l }); } return q; };
export const passing = place => { const kind = draw(MIX[place].drive, Math.random()); return [kind, paintOf(kind, Math.random())]; };

/* ---------- traffic lights ---------- */
export const CYCLE = 30; // seconds. Both directions stand still for a moment before the other one goes.
export const offset = n => n.so ?? n.id * 7.3 % CYCLE;
// 0 green, 1 amber, 2 red. group: which of the two directions
export function lightAt(clk, off, group) { const t = ((clk + off + group * CYCLE / 2) % CYCLE + CYCLE) % CYCLE; return t < 11 ? 0 : t < 13.5 ? 1 : 2; }
// how long this direction still has red
export const redLeft = (clk, off, group) => { const t = ((clk + off + group * CYCLE / 2) % CYCLE + CYCLE) % CYCLE; return t < 13.5 ? 0 : CYCLE - t; };
// The streets of a junction fall into two groups by their direction; opposite arms go together.
export function groups(S, n) { if (n.gr) return n.gr; const l = n.w.map(E => { const e = E.a === n, W = E.W, a = e ? W[0] : W.at(-1), b = e ? W[1] : W.at(-2); return [E, Math.atan2(b[1] - a[1], b[0] - a[0]), E.cls]; }), main = l.reduce((p, q) => q[2] > p[2] ? q : p, l[0]); const m = n.sa ?? main[1]; n.gr = new Map(l.map(([E, a]) => { const d = Math.abs(((a - m) % Math.PI + Math.PI * 1.5) % Math.PI - Math.PI / 2); return [E, d < Math.PI / 4 ? 0 : 1]; })); return n.gr; }
// how far before the middle of a junction one stops
export const lineAt = (E, n) => Math.min(E.len * .45, Math.max(4, ...n.w.filter(q => q !== E).map(q => q.hw)) + 4.4);
export function signal(S, E, n, clk) { return n.sig ? lightAt(clk, offset(n), groups(S, n).get(E) ?? 0) : 0; }
