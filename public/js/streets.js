// The city beside the main road: avenues that run along with it, cross streets, back lanes and everything that stands between them.
// Only plain geometry in here, worked out from fixed numbers, so that every player and the police have exactly the same city.
// Places are given like everywhere in the game: s = metres along the main road, x = metres to its right.
export const L = 120;
const cl = (x, a, b) => Math.min(b, Math.max(a, x));
const H = (a, b = 0, c = 0) => { let n = Math.imul(a + 1013, 374761393) ^ Math.imul(b + 57, 668265263) ^ Math.imul(c + 911, 1103515245); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const dice = q => { let s = q >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
// where the line from (s0,x0) to (s1,x1) enters a box [s from, s to, x from, x to]: 0 to 1, or 2 when it misses
const seg = (b, x0, y0, x1, y1) => { let t0 = 0, t1 = 1; const dx = x1 - x0, dy = y1 - y0; for (const [p, q] of [[-dx, x0 - b[0]], [dx, b[1] - x0], [-dy, y0 - b[2]], [dy, b[3] - y0]]) { if (Math.abs(p) < 1e-9) { if (q < 0) return 2; } else { const r = q / p; if (p < 0) { if (r > t1) return 2; if (r > t0) t0 = r; } else { if (r < t0) return 2; if (r < t1) t1 = r; } } } return t0; };
export const WALL = 1, LOW = 2, CARS = 3; // what a box stops: everything and the view, everybody, only vehicles

// The height of a road along a hillside: as high as the hill (nat), but never steeper than `steep`, and at town level where town(s) gives one.
export function bench(len, nat, town, steep = .08) { const n = Math.ceil(len / 10) + 1, y = Array.from({ length: n }, (_, i) => { const t = town(i * 10); if (t != null) return t; let a = 0; for (let k = -8; k <= 8; k++) a += nat(cl((i + k * 1.5) * 10, 0, len)); return a / 17; }); for (let i = 1; i < n; i++) y[i] = Math.min(y[i], y[i - 1] + steep * 10); for (let i = n - 2; i >= 0; i--) y[i] = Math.min(y[i], y[i + 1] + steep * 10); for (let r = 0; r < 6; r++) for (let i = 1; i < n - 1; i++) if (town(i * 10) == null) y[i] = (y[i - 1] + 2 * y[i] + y[i + 1]) / 4; return s => { const f = cl(s / 10, 0, n - 1.001), i = Math.floor(f); return y[i] + (y[i + 1] - y[i]) * (f - i); }; }
// a height that changes in straight pieces: [[x, y], ...]
export const steps = l => x => { if (x <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (x < l[i][0]) { const [a, p] = l[i - 1], [b, q] = l[i]; return p + (q - p) * (x - a) / (b - a); } return l.at(-1)[1]; };
export class Streets {
  // o: { len, at, scale, aves: [{ x, hw, pw, name }], front, edge, hi, cw, cp, chunk(i), hold, special, style(q), names(i), alley }
  // aves[0] is the main road. hw: half the width of the roadway, pw: the same with its pavements.
  constructor(o) {
    Object.assign(this, { cw: 5, cp: 1.8, alley: 6.6, hold: [], special: [] }, o); this.n = Math.ceil(this.len / L); this.C = Array(this.n).fill(null); this.nodes = []; this.places = [];
    for (let i = 0; i < this.n; i++) { const d = this.chunk(i); if (d) this.C[i] = { i, s0: i * L, c: null, a: 0, b: 0, solid: [], lots: [], cars: [], ground: [], alleys: [], ...d }; }
    for (const C of this.C) if (C) this.cross(C); for (const C of this.C) if (C) this.fill(C); this.ends(); this.graph();
  }
  get last() { return this.aves.length - 1; }
  // where the shore bends sharply there is room for fewer streets
  top(C) { return C?.last ?? this.last; }
  end(C) { return C?.hi ?? this.hi; }
  has(C, k) { return !!C && (C.kind === 'city' ? k >= C.first && k <= this.top(C) : k === this.last); }
  held(s0, s1, x0, x1, e = 0) { return this.hold.some(h => s1 > h[0] - e && s0 < h[1] + e && x1 > h[2] - e && x0 < h[3] + e); }

  /* ---------- where the cross streets are ---------- */
  cross(C) {
    const { i, s0 } = C, top = this.top(C), sp = this.special.find(q => q[0] === i); if (C.kind === 'road') return; if (C.kind === 'lane') { C.c = s0 + 60; C.a = 0; C.b = top; return; }
    const free = c => !(C.rough && C.first < 2 && this.skew(c) > .7) && !this.held(c - 9, c + 9, C.join ? this.edge : C.lo, this.end(C)), l = sp ? [28, 92, 24, 96] : [36 + Math.round(H(i, 1) * 12) * 4, 60, 40, 80, 28, 92, 20, 100]; const c = l.map(q => s0 + q).find(free); if (c == null) return; C.c = c; C.a = C.join ? 0 : C.first; C.b = top;
    if (!sp && H(i, 2) < .22 && top > C.first) C.b = top - 1; else if (!sp && C.join && H(i, 3) < .14 && !(this.C[i - 1]?.a > 0)) C.a = C.first; if (this.must?.includes(i)) { C.a = C.join ? 0 : C.first; C.b = top; }
  }
  // how far the streets lean over where the main road bends sharply (0: square, 1: folded)
  skew(s) { let k = 0; for (const x of [32, 42, 52, 64, 78, 90]) { const p = (a, b) => { const q = this.at(a, b); return [q.x, q.z]; }, a = p(s - 2, x), b = p(s + 2, x), c = p(s, x + 3), e = p(s, x), u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - e[0], c[1] - e[1]]; k = Math.max(k, Math.abs(u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v), this.scale(s, x) < .4 ? 1 : 0); } return k; }
  passes(C, k) { return C.c != null && C.a <= k && C.b >= k + 1; }
  m(s, x) { return this.scale(s, x); }

  /* ---------- what stands between the streets ---------- */
  fill(C) {
    const { i, s0 } = C, s1 = s0 + L, A = this.aves, T = this.top(C), r = dice(i * 9173 + 77); this.own(C); if (C.kind !== 'city') { if (C.kind === 'lane') { const w = this.cw + .6; for (const e of [-1, 1]) C.solid.push([e < 0 ? C.c - w - 7 : C.c + w, e < 0 ? C.c - w : C.c + w + 7, this.edge + 7, A[this.last].x - A[this.last].hw - .8, LOW]); } return; }
    const strips = []; if (C.first === 1) strips.push([0, this.front, A[1].x - A[1].pw]); else strips.push([-1, C.lo, A[C.first].x - A[C.first].pw]); for (let k = C.first; k < T; k++) strips.push([k, A[k].x + A[k].pw, A[k + 1].x - A[k + 1].pw]); strips.push([T, A[T].x + A[T].pw, this.end(C)]);
    for (const [k, xa, xb] of strips) {
      const xm = (xa + xb) / 2, m = this.m(C.c ?? s0 + 60, xm), cut = k >= 0 && this.passes(C, k), w = (this.cw + this.cp) / m, pieces = cut ? [[s0, C.c - w], [C.c + w, s1]] : [[s0, s1]]; C.ground.push({ k, xa, xb, m, cut, w: this.cw / m });
      const sp = this.special.find(q => q[0] === i && q[1] === k), big = sp && pieces.reduce((a, b) => b[1] - b[0] > a[1] - a[0] ? b : a);
      for (const p of pieces) { const [a, b] = p; if ((b - a) * m < 5) { continue; } if (p === big) this.place(C, sp, a, b, xa, xb, m, k, r, cut ? (a === s0 ? 1 : -1) : 0); else if (k === -1 || C.rough && k < 2 || m < .42) this.green(C, a, b, xa, xb, m); else if (xb - xa >= 26) { const g = this.alley, d = (xb - xa - g) / 2; this.row(C, a, b, xa, xa + d, m, k, -1, r); this.row(C, a, b, xb - d, xb, m, k, 1, r); C.alleys.push([a, b, xa + d, xb - d]); } else this.row(C, a, b, xa, xb, m, k, k === T ? -1 : 1, r); }
    }
    if (C.join && this.barrier) { let from = null; for (let s = s0; s <= s1; s += 4) { const b = s < s1 && !this.mouth(s + 2, 1) && this.barrier(s + 2); if (b && from == null) from = [s, b]; else if (!b && from) { C.solid.push([from[0], s, ...from[1], CARS]); from = null; } } }
    // cars at the kerb
    for (let k = C.first; k <= T; k++) { const a = A[k]; if (!a.park) continue; const m = this.m(s0 + 60, a.x); if (m < .5) continue; for (const e of [-1, 1]) { if (a.park < 2 && e < 0) continue; for (let s = s0 + 4 / m; s < s1 - 4 / m; s += 6.2 / m) { if (r() > .3 || C.c != null && Math.abs(s - C.c) * m < this.cw + 9 || this.held(s - 4, s + 4, a.x - a.pw - 2, a.x + a.pw + 2) || (C.gates ?? []).some(q => Math.abs(q[0] - s) * m < 8 && Math.abs(q[1] - a.x) < 14)) continue; const x = a.x + e * (a.hw - 1.12); C.cars.push({ s: s + (r() - .5) / m, x, dir: e, k: r() * 3 | 0, c: r() }); C.solid.push([s - 2.15 / m, s + 2.15 / m, x - .92, x + .92, LOW]); } } }
  }
  // walls that the place itself adds: [s0, s1, x0, x1, kind]
  own(C) { for (const b of this.blocks ?? []) if (b[1] > C.s0 && b[0] < C.s0 + L) C.solid.push([b[0], b[1], b[2], b[3], b[4] ?? WALL]); }
  lot(C, q) { C.lots.push(q); if (q.solid !== 0) C.solid.push([q.s0, q.s1, q.x0, q.x1, q.solid ?? WALL]); return q; }
  green(C, a, b, xa, xb, m) { for (const h of this.hold) if (h[1] > a && h[0] < b && h[3] > xa && h[2] < xb) { if (h[0] - a > 2) this.green(C, a, h[0], xa, xb, m); if (b - h[1] > 2) this.green(C, h[1], b, xa, xb, m); if (xb - h[3] > 3) this.lot(C, { kind: 'green', s0: Math.max(a, h[0]), s1: Math.min(b, h[1]), x0: h[3], x1: xb, m, h: 1.5, solid: LOW }); return; } this.lot(C, { kind: 'green', s0: a, s1: b, x0: xa, x1: xb, m, h: 1.5, solid: LOW }); }
  // houses side by side. face: 1 looks towards larger x, -1 towards the main road
  row(C, a, b, x0, x1, m, k, face, r) {
    let s = a, last = null; while (b - s > .5) { let w = (12 + r() * 10) / m; if (b - s < w * 1.55) w = b - s; const q = { kind: 'house', s0: s, s1: Math.min(b, s + w), x0, x1, m, k, face, end: (s === a ? 1 : 0) | (s + w >= b - .1 ? 2 : 0), r: r() }; if (this.held(q.s0, q.s1, x0, x1, .5)) { s += Math.min(w, 6 / m); last = null; continue; } Object.assign(q, this.style(q, r, C)); this.lot(C, q); last = q; s = q.s1; if (b - s > 24 / m && r() < .2) s += 3.6 / m; } void last;
  }
  // one important place fills a whole piece of ground. side: at which end the cross street passes (1 = after it, -1 = before it)
  place(C, [, , type, name], a, b, xa, xb, m, k, r, side) {
    const cx = (xa + xb) / 2, cs = (a + b) / 2, P = { kind: type, name, m, k, side, face: -1, r: r() }, T = .35, box = (s0, s1, x0, x1, t = WALL) => C.solid.push([s0, s1, x0, x1, t]), put = (o, solid = 0) => this.lot(C, { ...P, ...o, solid }); this.places.push({ s: cs, x: cx, name, type }); C.gates ??= [];
    if (type === 'mall' || type === 'carpark') { // you can drive through the ground floor and hide there
      const s0 = a + 1 / m, s1 = b - 1 / m, x0 = xa + .6, x1 = xb - .6, g = 4.4 / m, h = type === 'mall' ? 19 : 14; put({ s0, s1, x0, x1, h, open: 4.5, gate: g * m }); for (const x of [x0, x1]) { box(s0, cs - g, x - T, x + T); box(cs + g, s1, x - T, x + T); C.gates.push([cs, x < cx ? xa - 6 : xb + 6]); } for (const [s, e] of [[s0, -1], [s1, 1]]) if (e === side) { box(s - T / m, s + T / m, x0, cx - 4.4); box(s - T / m, s + T / m, cx + 4.4, x1); } else box(s - T / m, s + T / m, x0, x1);
      const ns = Math.max(2, Math.round((s1 - s0) * m / 11)), nx = Math.max(2, Math.round((x1 - x0) / 11)); P.pillars = []; for (let i = 1; i < ns; i++) for (let j = 1; j < nx; j++) { const s = s0 + (s1 - s0) * i / ns, x = x0 + (x1 - x0) * j / nx; if (Math.abs(s - cs) < 5 / m || Math.abs(x - cx) < 5) continue; P.pillars.push([s, x]); box(s - .4 / m, s + .4 / m, x - .4, x + .4); } C.lots.at(-1).pillars = P.pillars; return;
    }
    if (type === 'petrol') { const w = 9 / m; put({ s0: cs - w, s1: cs + w, x0: xb - 9, x1: xb, h: 4.4, part: 'shop' }, WALL); put({ s0: cs - 11 / m, s1: cs + 11 / m, x0: xa + 3, x1: xa + 17, h: 5.4, part: 'roof' }); for (const e of [-1, 1]) { put({ s0: cs + e * 5.5 / m - 1.6 / m, s1: cs + e * 5.5 / m + 1.6 / m, x0: xa + 9.4, x1: xa + 10.6, h: 1.7, part: 'pump' }, LOW); } this.rest(C, a, cs - 13 / m, xa, xb, m, k, r); this.rest(C, cs + 13 / m, b, xa, xb, m, k, r); put({ s0: cs - 13 / m, s1: cs + 13 / m, x0: xa, x1: xb, h: 0, part: 'yard' }); return; }
    if (type === 'park' || type === 'pitch') { put({ s0: a, s1: b, x0: xa, x1: xb, h: 0 }); const T2 = C.lots.at(-1).trees = []; const n = type === 'park' ? Math.round((b - a) * m * (xb - xa) / 75) : 10; for (let i = 0; i < n; i++) { const s = a + (4 + r() * ((b - a) * m - 8)) / m, x = type === 'park' ? xa + 3 + r() * (xb - xa - 6) : r() < .5 ? xa + 2 : xb - 2; if (Math.abs(x - cx) < 3.4 || Math.abs(s - cs) * m < 3.4) continue; T2.push([s, x]); box(s - .35 / m, s + .35 / m, x - .35, x + .35, LOW); } return; }
    if (type === 'market') { put({ s0: a, s1: b, x0: xa, x1: xb, h: 0, part: 'yard' }); for (let x = xa + 4, j = 0; x < xb - 2; x += j++ % 2 ? 8.6 : 4.4) for (let s = a + 4 / m; s < b - 5 / m; s += 4.6 / m) { if (Math.abs(s - cs) * m < 5 || Math.abs(x - cx) < 1 && 0) continue; if (r() < .12) continue; put({ s0: s, s1: s + 3.6 / m, x0: x - 1.2, x1: x + 1.2, h: 2.7, part: 'stall', c: r() }, LOW); } return; }
    if (type === 'temple' || type === 'church') { put({ s0: a, s1: b, x0: xa, x1: xb, h: 0, part: 'yard' }); const w = 7 / m; put({ s0: cs - w, s1: cs + w, x0: cx - 8, x1: cx + 9, h: 12, part: 'body' }, WALL); return; }
    if (type === 'school' || type === 'hospital') { const d = Math.min(15, (xb - xa) * .42); put({ s0: a, s1: b, x0: xa, x1: xb, h: 0, part: 'yard' }); put({ s0: a + 2 / m, s1: b - 2 / m, x0: xb - d, x1: xb - .5, h: type === 'school' ? 13.2 : 23.1, part: 'body' }, WALL); const e = side || 1; put({ s0: e > 0 ? a + 2 / m : b - 14 / m, s1: e > 0 ? a + 14 / m : b - 2 / m, x0: xa + 4, x1: xb - d, h: type === 'school' ? 9.9 : 16.5, part: 'wing' }, WALL); return; }
    // cinema, hotel, offices, bank, hall: a large house behind an open forecourt
    const set = type === 'cinema' ? 9 : 5; put({ s0: a, s1: b, x0: xa, x1: xb, h: 0, part: 'yard' }); put({ s0: a + 2.5 / m, s1: b - 2.5 / m, x0: xa + set, x1: xb - 1, h: { cinema: 19.8, hotel: 46.2, office: 66, bank: 16.5, station: 11 }[type] ?? 23.1, part: 'body' }, WALL);
  }
  rest(C, a, b, xa, xb, m, k, r) { if ((b - a) * m < 9) return; const g = this.alley, d = (xb - xa - g) / 2; if (d > 8) { this.row(C, a, b, xa, xa + d, m, k, -1, r); this.row(C, a, b, xb - d, xb, m, k, 1, r); C.alleys.push([a, b, xa + d, xb - d]); } else this.row(C, a, b, xa, xb, m, k, 1, r); }
  // a wall where the open ground of one stretch meets a stretch without any
  span(C) { return !C ? null : C.kind === 'city' ? [C.join ? this.edge : C.lo, this.end(C)] : [this.aves[this.last].x - this.lim, this.aves[this.last].x + this.lim]; }
  ends(only) { for (let i = 0; i <= this.n; i++) { if (only && !only.has(i) && !only.has(i - 1)) continue; const A = this.C[i - 1], B = this.C[i], a = this.span(A), b = this.span(B), wall = (C, [x0, x1], o) => { if (!C || only && !only.has(C.i)) return; const cut = !o ? [[x0, x1]] : [[x0, Math.min(x1, o[0])], [Math.max(x0, o[1]), x1]]; for (const [p, q] of cut) if (q - p > .8) { const s = i * L, d = C === A ? -1 : 1; this.lot(C, { kind: 'stop', s0: Math.min(s, s + d * 1.2), s1: Math.max(s, s + d * 1.2), x0: p, x1: q, m: 1, h: 3.4 }); } }; if (a) wall(A, a, b); if (b) wall(B, b, a); } }

  /* ---------- a garage of the crew on any plot ---------- */
  // Is there room beside street k at s? It needs 52 m of plain houses, level and straight, without a crossing or a special building.
  plotOk(s, k) {
    const A = this.aves[k], [a, b] = [s - 33, s + 19]; if (!A || k < 1 || a < 60 || b > this.len - 60) return false; const x = A.x + A.pw + .6, base = this.base0 ??= this.hold;
    for (const e of [a, b]) { const C = this.chunkAt(e); if (!C || C.kind !== 'city' || !this.has(C, k) || C.rough && k < 2) return false; const xb = k === this.top(C) ? this.end(C) : this.aves[k + 1].x - this.aves[k + 1].pw; if (xb - x < 13 || this.special.some(q => q[0] === C.i && q[1] === k)) return false; if (this.passes(C, k) && C.c > a - 8 && C.c < b + 8) return false; }
    if (base.some(h => b > h[0] - 2 && a < h[1] + 2 && x + 11 > h[2] && x - 4 < h[3])) return false; if ([a, s, b].some(q => { const m = this.scale(q, x + 4); return m < .84 || m > 1.2; })) return false; return this.lean(s, x + 4) < .3;
  }
  lean(s, x) { const p = (a, b) => { const q = this.at(a, b); return [q.x, q.z]; }, a = p(s - 2, x), b = p(s + 2, x), c = p(s, x + 3), e = p(s, x), u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - e[0], c[1] - e[1]]; return Math.abs(u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v); }
  // every plot there is, for the map: [s, k, x]
  get free() { return this.free_ ??= (() => { const o = []; for (let k = 1; k <= this.last; k++) for (let s = 96; s < this.len - 80; s += 12) if (this.plotOk(s, k)) o.push([s, k, this.aves[k].x + this.aves[k].pw + .6]); return o; })(); }
  // clears the plots of these garages and builds the houses again where one was given up. Returns the stretches that changed.
  setPlots(l) {
    const base = this.base0 ??= this.hold, now = l.map(h => [h.s - 32, h.s + 18, h.x - 4, h.x + 11]), was = this.plots ?? [], key = h => h.join(), ch = new Set(); for (const h of [...now.filter(h => !was.some(q => key(q) === key(h))), ...was.filter(h => !now.some(q => key(q) === key(h)))]) for (let i = Math.floor((h[0] - 1) / L); i <= Math.floor((h[1] + 1) / L); i++) if (this.C[i]) ch.add(i); if (!ch.size) return [];
    this.plots = now; this.hold = [...base, ...now]; for (const i of ch) { const C = this.C[i], names = C.lots.map(q => q.name); this.places = this.places.filter(p => !(names.includes(p.name) && Math.floor(p.s / L) === i)); Object.assign(C, { solid: [], lots: [], cars: [], ground: [], alleys: [], gates: undefined }); this.fill(C); } this.ends(ch); return [...ch];
  }

  /* ---------- streets as a net of points ---------- */
  graph() {
    const T = this.last, run = Array(T + 1).fill(null); this.byAve = this.aves.map(() => []); const add = (s, x, k, i) => { const n = { id: this.nodes.length, s, x, k, i, e: [] }; this.nodes.push(n); this.byAve[k].push(n); return n; }, far = (a, b) => { const p = this.at(a.s, a.x), q = this.at(b.s, b.x); return Math.hypot(p.x - q.x, p.z - q.z) + .1; }, link = (a, b) => { const d = far(a, b); a.e.push([b, d]); b.e.push([a, d]); };
    for (let i = 0; i < this.n; i++) { const C = this.C[i]; for (let k = 1; k <= T; k++) if (!this.has(C, k)) run[k] = null; if (!C || C.c == null) continue; let was = null; for (let k = C.a; k <= C.b; k++) { if (k && !this.has(C, k)) continue; const n = add(C.c, this.aves[k].x, k, i); if (was) link(was, n); if (run[k]) link(run[k], n); run[k] = n; was = n; } }
  }
  chunkAt(s) { return this.C[Math.floor(s / L)] ?? null; }
  // the piece of street nearest to a place: { k, s, x, d, a, b } where a and b are the crossings at its two ends
  near(s, x, roads = true) {
    let o = null, bd = 1e9; const C = this.chunkAt(s), try1 = (d, f) => { if (d < bd) { bd = d; o = f(); o.d = d; } }; for (let k = 0; k <= this.last; k++) { if (k ? !this.has(C, k) : !roads && C) continue; try1(Math.abs(x - this.aves[k].x), () => ({ k, s, x: this.aves[k].x, ...this.between(k, s) })); }
    for (const i of [Math.floor(s / L) - 1, Math.floor(s / L), Math.floor(s / L) + 1]) { const D = this.C[i]; if (!D || D.c == null || D.a === D.b) continue; const l = this.nodes.filter(n => n.i === i), lo = l[0]?.x, hi = l.at(-1)?.x; if (l.length < 2) continue; const X = cl(x, lo, hi), d = Math.hypot((s - D.c) * this.m(D.c, X), x - X); if (d < bd - .5) { const j = Math.max(1, l.findIndex(n => n.x >= X)); try1(d, () => ({ k: -1, s: D.c, x: X, a: l[j - 1], b: l[j] })); } } return o;
  }
  between(k, s) { const l = this.byAve[k]; let a = null, b = null; for (const n of l) { if (n.s <= s) a = n; else { b = n; break; } } const ok = n => n && (!k || !this.gap(k, n.s, s)); return { a: ok(a) ? a : null, b: ok(b) ? b : null }; }
  gap(k, s0, s1) { for (let i = Math.floor(Math.min(s0, s1) / L); i <= Math.floor(Math.max(s0, s1) / L); i++) if (!this.has(this.C[i], k)) return true; return false; }
  // the shortest way through the streets, as a list of [s, x]
  path(s0, x0, s1, x1) {
    const A = this.near(s0, x0), B = this.near(s1, x1); if (!A || !B) return [[s1, x1]]; const end = [[B.s, B.x], [s1, x1]]; if (A.k >= 0 && A.k === B.k && (!A.k || !this.gap(A.k, s0, s1)) || A.k < 0 && B.k < 0 && Math.abs(A.s - B.s) < 1) return end; const dist = (s, x, n) => { const p = this.at(s, x), q = this.at(n.s, n.x); return Math.hypot(p.x - q.x, p.z - q.z); };
    const D = new Map(), F = new Map(), Q = [], push = (n, d, f) => { if (d >= (D.get(n) ?? 1e18)) return; D.set(n, d); F.set(n, f); Q.push([d + dist(s1, x1, n), n]); let i = Q.length - 1; while (i) { const j = i - 1 >> 1; if (Q[j][0] <= Q[i][0]) break; [Q[i], Q[j]] = [Q[j], Q[i]]; i = j; } }, pop = () => { const t = Q[0], l = Q.pop(); if (Q.length) { Q[0] = l; let i = 0; for (;;) { let j = i * 2 + 1; if (j >= Q.length) break; if (j + 1 < Q.length && Q[j + 1][0] < Q[j][0]) j++; if (Q[i][0] <= Q[j][0]) break; [Q[i], Q[j]] = [Q[j], Q[i]]; i = j; } } return t[1]; };
    for (const n of [A.a, A.b]) if (n) push(n, dist(A.s, A.x, n), null); const goal = [B.a, B.b].filter(Boolean); if (!goal.length || !Q.length) return end; let best = null, bd = 1e18, seen = new Set(); while (Q.length) { const n = pop(); if (seen.has(n)) continue; seen.add(n); const d = D.get(n); if (d >= bd) break; if (goal.includes(n)) { const e = d + dist(B.s, B.x, n); if (e < bd) { bd = e; best = n; } } for (const [q, w] of n.e) push(q, d + w, n); } if (!best) return end; const l = []; for (let n = best; n; n = F.get(n)) l.unshift([n.s, n.x]); return [...l, ...end];
  }
  far(s0, x0, s1, x1) { const P = [[s0, x0], ...this.path(s0, x0, s1, x1)]; let d = 0; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], n = Math.max(1, Math.ceil(Math.abs(a[0] - b[0]) / 60)); for (let j = 0; j < n; j++) { const f = t => this.at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), p = f(j / n), px = p.x, pz = p.z, q = f((j + 1) / n); d += Math.hypot(px - q.x, pz - q.z); } } return d; }
  // a crossing between r0 and r1 metres away
  corner(s, x, r0, r1, rand = Math.random, ok) { const l = this.nodes.filter(n => { const d = Math.hypot(n.s - s, n.x - x); return d > r0 && d < r1 && (!ok || ok(n)); }); return l.length ? l[rand() * l.length | 0] : null; }

  /* ---------- running into things ---------- */
  *boxes(s0, s1) { for (let i = Math.floor(s0 / L); i <= Math.floor(s1 / L); i++) { const C = this.C[i]; if (C) for (const b of C.solid) if (b[1] > s0 && b[0] < s1) yield b; } }
  push(P, r = .28) { if (P.x < this.edge - 1) return; const m = this.m(P.s, P.x), e = 2 / m; for (let n = 0; n < 2; n++) for (const b of this.boxes(P.s - e, P.s + e)) { if (b[4] === CARS || P.x < b[2] - r || P.x > b[3] + r) continue; if (b[4] === LOW && P.y > (P.g0 ?? 0) + 1.3) continue; const cs = cl(P.s, b[0], b[1]), cx = cl(P.x, b[2], b[3]), ds = (P.s - cs) * m, dx = P.x - cx, d = Math.hypot(ds, dx); if (d >= r) continue; if (d > 1e-4) { P.s = cs + ds / d * r / m; P.x = cx + dx / d * r; } else { const o = [[(P.s - b[0]) * m, -1, 0], [(b[1] - P.s) * m, 1, 0], [P.x - b[2], 0, -1], [b[3] - P.x, 0, 1]].sort((p, q) => p[0] - q[0])[0]; P.s += o[1] * (o[0] + r) / m; P.x += o[2] * (o[0] + r); } } }
  // a vehicle made of discs [s, x] with radius r: how far it is inside something, and which way out
  car(discs, r) { let best = null; for (const [s, x] of discs) { if (x < this.edge - 3) continue; const m = this.m(s, x), e = (r + 1) / m; for (const b of this.boxes(s - e, s + e)) { if (x < b[2] - r || x > b[3] + r) continue; const cs = cl(s, b[0], b[1]), cx = cl(x, b[2], b[3]); let ds = (s - cs) * m, dx = x - cx, d = Math.hypot(ds, dx); if (d >= r) continue; let p = r - d; if (d < 1e-4) { const o = [[(s - b[0]) * m, -1, 0], [(b[1] - s) * m, 1, 0], [x - b[2], 0, -1], [b[3] - x, 0, 1]].sort((p, q) => p[0] - q[0])[0]; ds = o[1]; dx = o[2]; d = 1; p = o[0] + r; } if (!best || p > best.d) best = { d: p, ns: ds / d, nx: dx / d, m, soft: 1 }; } } return best; }
  hit(s0, x0, s1, x1) { if (x0 < this.edge && x1 < this.edge) return 2; let t = 2; for (const b of this.boxes(Math.min(s0, s1), Math.max(s0, s1) + .01)) if (b[4] === WALL) t = Math.min(t, seg(b, s0, x0, s1, x1)); return t; }
  // the roadway is flat, everything beside it is a kerb higher
  roadway(s, x) { const C = this.chunkAt(s); if (!C || x < this.edge) return false; if (C.kind !== 'city') return true; for (let k = C.first; k <= this.top(C); k++) if (Math.abs(x - this.aves[k].x) < this.aves[k].hw) return true; if (C.c == null) return false; for (const g of C.ground) if (g.cut && Math.abs(s - C.c) < g.w) { const hi = g.k + 1 <= this.top(C) ? this.aves[g.k + 1].x : this.end(C); if (x > (g.k ? this.aves[g.k].x : 0) && x < hi) return true; } return false; }
  // is there roadway, one kerb lower than the ground beside it?
  low(s, x) { return this.roadway(s, x) && (x > 20 || this.mouth(s)); }
  // the height of the ceiling over a place, or 0 under the open sky
  roof(s, x) { const C = x > this.edge ? this.chunkAt(s) : null; if (C) for (const q of C.lots) if ((q.open || q.part === 'roof') && s > q.s0 && s < q.s1 && x > q.x0 && x < q.x1) return q.open ?? 4.6; return 0; }
  // the opening in the main road's edge where a street comes in
  mouth(s, e = 0) { const C = this.chunkAt(s); return !!C && C.c != null && C.a === 0 && Math.abs(s - C.c) < this.cw + 1.6 + e; }
  limit(s, x) { const C = this.chunkAt(s); if (!C) return null; const a = this.aves[this.last]; if (C.kind === 'city') return C.join ? [null, this.end(C)] : x < (this.edge + C.lo) / 2 ? null : [C.lo + .2, this.end(C)]; if (C.kind === 'lane' && Math.abs(s - C.c) < this.cw + 9) return [null, a.x + this.lim]; return x < this.edge + 12 ? null : [a.x - this.lim, a.x + this.lim]; }
  // the name of the street somebody is on
  name(s, x) { if (x < this.edge && s > 0) return this.water && s < this.water ? '' : this.title(0, s); const o = this.near(s, x, false); if (!o || o.d > 14) return ''; return o.k >= 0 ? this.title(o.k, s) : this.names(Math.floor(o.s / L)); }
  title(k, s) { const n = this.aves[k].name; return typeof n === 'function' ? n(s) : n; }
}
