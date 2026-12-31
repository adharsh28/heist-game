// Safe houses: the ones the mission offers, and any plot in the streets that a player picks on the map.
// A picked plot is written as own-<number>-9 in the real streets, or own-<metres along the road>-<street>, so every player's computer builds the same garage.
import { SAFES } from './config.js';
import { streets, name } from './world.js';
export const OWN = /^own-(\d{1,5})-(\d)$/;
const memo = new Map();
export function own(id) {
  const q = OWN.exec(id ?? ''), S = q && streets?.(); if (!S) return null; const key = name + id; if (memo.has(key)) return memo.get(key); const s = +q[1], k = +q[2]; let h = null;
  const near = (s, x) => { const p = S.places.map(p => [Math.hypot(p.s - s, p.x - x), p]).sort((a, b) => a[0] - b[0])[0]; return p && p[0] < 170 ? p[1].name : null; }, y = name === 'mumbai' ? .2 : .12;
  if (S.plotOk(s, k)) { if (k === 9) { const p = S.plot(s), n = p.name || S.name(p.s, p.x), at = near(p.s, p.x); h = { id, s: p.s, x: p.x, psi: p.psi, n: s, own: 1, street: 1, y, name: n ? `Garage on ${n}` : at ? `Garage near ${at}` : 'Garage in the back streets', sign: 'GARAGE', text: at ? `Near ${at}.` : 'In the back streets.' }; } else { const a = S.aves[k], x = a.x + a.pw + .6, at = near(s, x); h = { id, s, x, k, own: 1, street: 1, y, name: at ? `Garage near ${at}` : `Garage on ${S.title(k, s)}`, sign: 'GARAGE', text: `${S.title(k, s)}.` }; } }
  memo.set(key, h); return h;
}
export const home = (mission, id) => SAFES[mission].find(h => h.id === id) ?? own(id);
// The floor of a garage: u runs along it from the door, w goes away from the street.
export const inner = (h, s, x) => h.psi == null ? [s - h.s, x - (h.x ?? 0)] : streets().uw(h, s, x);
export const outer = (h, u, w) => h.psi == null ? [h.s + u, (h.x ?? 0) + w] : streets().sx(h, u, w);
// where one stops in front of it
export const door = h => h.end ? [h.s, 0] : outer(h, -4, h.street ? -5 : -2);
const PLACE = { dubai: 'flight', london: 'auction', mumbai: 'truck', alps: 'train', monaco: 'ship' };
export const settle = (place, S) => S?.settle?.(SAFES[PLACE[place]]);
