// What every place shares: the curve of a real road, and ground that is built in 120 m pieces around the players.
import * as THREE from 'three';
import { V3, clamp, lerp } from './core.js';
import { Q, onQuality } from './settings.js';
export const L = 120;
export function makeRoad(elev) {
  let R = null; const route = { len: 0, m: {} }, ix = s => { const f = clamp(s / R.d, 0, R.n - 1.001), i = Math.floor(f); return [i, f - i]; };
  const headings = P => { const n = P.length, H = []; for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)]; let h = Math.atan2(b[0] - a[0], b[1] - a[1]); if (i) { while (h - H[i - 1] > Math.PI) h -= 2 * Math.PI; while (h - H[i - 1] < -Math.PI) h += 2 * Math.PI; } H.push(h); } return H; };
  const set = j => { const P = j.pts, n = P.length; R = { P, H: headings(P), n, d: j.step }; const S = P.map((_, i) => { const w = Math.min(30, i, n - 1 - i); let x = 0, z = 0; for (let k = i - w; k <= i + w; k++) { x += P[k][0]; z += P[k][1]; } return [x / (2 * w + 1), z / (2 * w + 1)]; }); R.S = S; R.SH = headings(S);
    { // The land side, where the streets are: the same smooth line, pushed inland where the road itself swings that way, so that no street comes too close to it.
      const N = R.SH.map(h => [-Math.cos(h), Math.sin(h)]), I = i => clamp(i, 0, n - 1), mean = (l, w) => l.map((_, i) => { const k = Math.min(w, i, n - 1 - i); let a = 0, b = 0; for (let j = i - k; j <= i + k; j++) { a += l[j][0]; b += l[j][1]; } return [a / (2 * k + 1), b / (2 * k + 1)]; }), o = P.map((p, i) => Math.max(0, (p[0] - S[i][0]) * N[i][0] + (p[1] - S[i][1]) * N[i][1])), M = o.map((_, i) => { let m = 0; for (let k = -14; k <= 14; k++) m = Math.max(m, o[I(i + k)]); return m; }), E = M.map((_, i) => { let m = 0; for (let k = -14; k <= 14; k++) m += M[I(i + k)]; return m / 29; });
      R.T = mean(S.map((p, i) => [p[0] + N[i][0] * E[i], p[1] + N[i][1] * E[i]]), 18); R.TH = headings(R.T); } route.len = j.len; route.m = j.marks; };
  const heading = s => { const [i, t] = ix(s); return lerp(R.H[i], R.H[i + 1], t); };
  const curv = s => { const [i, t] = ix(s), a = R.H, q = k => (a[Math.min(R.n - 1, k + 1)] - a[Math.max(0, k - 1)]) / (2 * R.d); return lerp(q(i), q(i + 1), t); };
  const near = (s, x = 0, y = 0, o = V3()) => { const [i, t] = ix(s), a = R.P[i], b = R.P[i + 1], h = heading(s), ov = s > (R.n - 1) * R.d ? s - (R.n - 1) * R.d : s < 0 ? s : 0; return o.set(lerp(a[0], b[0], t) - Math.cos(h) * x + Math.sin(h) * ov, elev(s) + y, lerp(a[1], b[1], t) + Math.sin(h) * x + Math.cos(h) * ov); };
  // Far from the road the bends are ironed out, so that hillsides do not fold over themselves.
  const at = (s, x = 0, y = 0, o = V3()) => { near(s, x, y, o); const k = clamp((Math.abs(x) - 24) / 70, 0, 1); if (!k) return o; const [i, t] = ix(s), C = x > 0 ? R.T : R.S, D = x > 0 ? R.TH : R.SH, a = C[i], b = C[i + 1], h = lerp(D[i], D[i + 1], t), q = k * k * (3 - 2 * k); o.x = lerp(o.x, lerp(a[0], b[0], t) - Math.cos(h) * x, q); o.z = lerp(o.z, lerp(a[1], b[1], t) + Math.sin(h) * x, q); return o; };
  // Side streets follow the same curves. scale: real metres for one metre of s out there. yaw: the direction of a street that runs along with the road.
  const A = V3(), B = V3(), scale = (s, x) => { const w = clamp((Math.abs(x) - 20) / 20, 0, 1); if (!w) return 1; at(s - 2, x, 0, A); at(s + 2, x, 0, B); return lerp(1, Math.max(.2, Math.hypot(B.x - A.x, B.z - A.z) / 4), w); };
  const yaw = (s, x = 0) => { const h = heading(s); if (Math.abs(x) < 24) return h; at(s - 2, x, 0, A); at(s + 2, x, 0, B); let d = Math.atan2(B.x - A.x, B.z - A.z) - h; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; return h + d; };
  return { route, set, heading: yaw, curv, at, scale, wide: at, points: () => R.P, pitch: s => -Math.atan((elev(s + 3) - elev(s - 3)) / 6) };
}
const SH = { on: true };
export class Chunks {
  constructor(scene, rd) { this.scene = scene; this.rd = rd; this.ch = new Map(); this.o = V3(); let was = Q.lite; onQuality(q => { if (was !== q.lite) { was = q.lite; this.reset(); } }); } // Low builds simpler pieces
  inGap() { return false; }
  tick() { } // per-frame work of the place itself: snowfall, lamps
  // the simple city far away leaves out the stretch that is built in full
  seen(s) { const k = [...this.ch.keys()]; this.kit?.near.value.set(k.length ? Math.min(...k) : -1, k.length ? Math.max(...k) : -2); this.kit?.show(s, 3200); }
  update(s, ahead = Q.view, behind = 2) { const c = Math.floor(s / L), last = Math.floor(this.rd.route.len / L) - 1; let built = 0; for (let i = Math.max(0, c - behind); i <= Math.min(last, c + ahead); i++) if (!this.ch.has(i)) { if (built >= (this.warm ? 1 : 99)) break; this.ch.set(i, this.build(i)); built++; } this.warm = true; for (const [i, g] of this.ch) { const far = Math.abs(i - c) > (Q.lite ? 1 : 3); if (g.far !== far) { g.far = far; g.traverse(o => { if (o.userData.small) o.visible = !far; }); } } for (const [i, g] of this.ch) if (i < c - behind - 1 || i > c + ahead + 1) this.drop(i, g); }
  drop(i, g) { this.scene.remove(g); g.traverse(o => { if (o.userData.own) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); this.ch.delete(i); }
  reset() { for (const [i, g] of this.ch) this.drop(i, g); this.warm = false; }
  strip(s0, cols, rows, ds, uvf, y, at = this.rd.at) { const p = [], uv = [], ixs = [], v = V3(), o = this.o, n = cols.length; for (let i = 0; i <= rows; i++) { const s = s0 + i * ds; for (let j = 0; j < n; j++) { const x = typeof cols[j] === 'function' ? cols[j](s) : cols[j]; at(s, x, y(s, x, j), v).sub(o); p.push(v.x, v.y, v.z); uv.push(...uvf(s, x, j)); } } for (let i = 0; i < rows; i++) { if (this.inGap(s0 + (i + .5) * ds)) continue; for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; ixs.push(a, a + 1, b, a + 1, b + 1, b); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ixs); g.computeVertexNormals(); return g; }
  // the cone of light in the air below a lamp; list: places of the lamps
  shafts(g, list, c = 0xffc78a, h = 5) { if (!list.length) return; const M = SH.m ??= {}, m = M[c] ??= new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .055, vertexColors: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); if (!SH.g) { const q = SH.g = new THREE.CylinderGeometry(.16, 2.5, 1, 14, 1, true).translate(0, -.5, 0), P = q.attributes.position, a = []; for (let i = 0; i < P.count; i++) { const k = P.getY(i) > -.5 ? 1 : 0; a.push(k, k, k); } q.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); onQuality(q => { SH.on = q.vol > 0; for (const k in M) M[k].visible = SH.on; }); } m.visible = SH.on; const o = this.inst(g, SH.g, m, list.map(p => ({ p, s: [1, h, 1] })), false); o.receiveShadow = false; o.renderOrder = 3; this.small(o); }
  small(o) { if (o) o.userData.small = 1; } // details that are left out in the distance
  inst(parent, g, m, list, cast = true) { if (!list.length) return; const im = new THREE.InstancedMesh(g, m, list.length), o = new THREE.Object3D(); list.forEach((q, i) => { o.position.copy(q.p).sub(this.o); o.rotation.order = q.k ?? 'XYZ'; o.rotation.set(q.rx || 0, q.r || 0, q.rz || 0); o.scale.set(...(q.s || [1, 1, 1])); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (q.c) im.setColorAt(i, q.c); }); im.castShadow = cast; im.receiveShadow = true; im.computeBoundingSphere(); parent.add(im); return im; }
}
