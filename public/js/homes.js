// Safe houses: the ones the mission offers, and any plot in the streets that a player picks on the map.
// A picked plot is written as own-<metres along the road>-<street>, so every player's computer builds the same garage.
import { SAFES } from './config.js';
import { streets, name } from './world.js';
export const OWN = /^own-(\d{1,5})-(\d)$/;
const memo = new Map();
export function own(id) {
  const q = OWN.exec(id ?? ''), S = q && streets?.(); if (!S) return null; const key = name + id; if (memo.has(key)) return memo.get(key); const s = +q[1], k = +q[2]; let h = null;
  if (S.plotOk(s, k)) { const a = S.aves[k], x = a.x + a.pw + .6, near = S.places.map(p => [Math.hypot(p.s - s, p.x - x), p]).sort((a, b) => a[0] - b[0])[0]; h = { id, s, x, k, own: 1, street: 1, y: name === 'mumbai' ? .2 : .12, name: near && near[0] < 170 ? `Garage near ${near[1].name}` : `Garage on ${S.title(k, s)}`, sign: 'GARAGE', text: `${S.title(k, s)}.` }; }
  memo.set(key, h); return h;
}
export const home = (mission, id) => SAFES[mission].find(h => h.id === id) ?? own(id);
