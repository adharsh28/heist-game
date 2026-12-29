// The people of a real city: they walk along the pavements of the true streets, go round corners, wait for the green light, cross,
// stand and talk, look at the phone, and run when something happens. They are scenery, so each player sees their own.
// A few hundred corners each, all of one kind drawn at once: their steps are worked out beforehand and kept in a picture.
import * as THREE from 'three';
import { at, heading, streets, scale, floorAt, hand } from './world.js';
import { std, V3, clamp, damp } from './core.js';
import { hook } from './surfaces.js';
import { walker } from './models.js';
import { local, wrap } from './game.js';
import { offset, groups, redLeft, lineAt } from './traffic.js';
import { fx } from './audio.js';
import { Q, onQuality } from './settings.js';
const R = (a, b) => a + Math.random() * (b - a), KINDS = ['civ1', 'civ2', 'civ3', 'civ4', 'civ5', 'civ6'];
// name: [clip, pictures of it, seconds it really takes (0: as long as the clip), steps from one to the next smoothly]
const CLIPS = { walk: ['walk', 20], run: ['sprint', 14], idle: ['idle-a', 6], phone: ['idle-talkingphone', 8], talk: ['idle-talking', 10], drive: ['driving', 1], down: ['death-a', 1, .98], ride: ['mount-idle', 1] };
const VERT = `attribute vec3 vt;uniform sampler2D vat;uniform float vh;
vec4 vatAt(float r){return texelFetch(vat,ivec2(gl_VertexID,int(r)),0);}`;
const POS = 'float vf=fract(vt.x),va=vt.y+floor(vt.x),vb=vt.y+mod(floor(vt.x)+1.,vt.z);';
export class People {
  constructor(g) { this.g = g; this.l = []; this.kinds = {}; this.jobs = [...KINDS]; this.m = new THREE.Matrix4(); this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ'; this.off = onQuality(() => { this.max = Math.round(40 + 80 * Q.people); }); }
  // one kind of person is prepared per call, so that nothing stutters
  prepare() {
    const who = this.jobs.shift(); if (!who) return; const W = walker(who, CLIPS), cap = 64, geo = W.geo, M = std({ map: W.map, roughness: .86, envMapIntensity: .7 }), u = { value: W.tex }; const vert = s => { s.uniforms.vat = u; s.uniforms.vh = { value: W.rows }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <beginnormal_vertex>', `${POS}vec3 objectNormal=mix(vatAt(va+vh).xyz,vatAt(vb+vh).xyz,vf);`).replace('#include <begin_vertex>', 'vec3 transformed=mix(vatAt(va).xyz,vatAt(vb).xyz,vf);'); };
    hook(M, 'vat', vert, ['vatL', vert]); const im = new THREE.InstancedMesh(geo, M, cap), a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); a.setUsage(THREE.DynamicDrawUsage); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('vt', a); im.count = 0; im.frustumCulled = false; im.castShadow = im.receiveShadow = true; const D = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); D.onBeforeCompile = s => { s.uniforms.vat = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', POS + 'vec3 transformed=mix(vatAt(va).xyz,vatAt(vb).xyz,vf);'); }; im.customDepthMaterial = D; for (let i = 0; i < cap; i++) im.setColorAt(i, new THREE.Color(1, 1, 1)); this.g.scene.add(im); this.kinds[who] = { im, a, W, n: 0, cap };
  }
  get S() { const S = streets?.(); return S?.J ? S : null; }
  /* ---------- where they go ---------- */
  // on the pavement: the distance from the middle of the street
  side(q) { return q.sd * (q.E.cls < 0 ? q.off * 2 : q.E.hw + .55 + q.off * Math.min(1.2, q.E.side)); }
  born(P, far) {
    const S = this.S, o = S.somewhere(P.s, P.x, far ? 62 : 8, far ? 104 : 96, 1); if (!o || !far && Math.random() < .2) return null; const [E, t] = o, q = { E, at: t, sd: Math.random() < .5 ? 1 : -1, dir: Math.random() < .5 ? 1 : -1, off: Math.random(), v: R(1.05, 1.65), k: KINDS[Math.random() * KINDS.length | 0], c: new THREE.Color().setHSL(Math.random(), .12, R(.62, .98)), f: R(0, 10), st: 'walk', t: 0, h: 0, y: 0 }, p = S.along(E, t, this.side(q)); if (p.x < S.edge + 1 || S.roadway(p.s, p.x) || S.held(p.s - 1, p.s + 1, p.x - 1, p.x + 1)) return null; Object.assign(q, { s: p.s, x: p.x }); q.h = p.psi + (q.dir < 0 ? Math.PI : 0);
    if (Math.random() < .2) { q.st = 'stand'; q.t = R(15, 60); q.a = Math.random() < .4 ? 'phone' : 'idle'; q.h = p.psi - q.sd * Math.PI / 2 + R(-.7, .7); } return q;
  }
  // the next street round the same block, or straight on
  corner(q) {
    const S = this.S, n = q.dir > 0 ? q.E.b : q.E.a, right = q.sd * q.dir > 0, ang = E => { const a = E.a === n, W = E.W, i = a ? 0 : W.length - 1, j = a ? 1 : W.length - 2; return Math.atan2(W[j][1] - W[i][1], W[j][0] - W[i][0]); }, a0 = ang(q.E); let b = null, bd = 9; for (const E of n.w) { if (E.a === E.b) continue; let d = E === q.E ? Math.PI * 2 : (right ? a0 - ang(E) : ang(E) - a0) % (Math.PI * 2); if (d <= 1e-3) d += Math.PI * 2; if (d < bd) { bd = d; b = E; } } if (!b) b = q.E; const dir = b.a === n ? 1 : -1, sd = right ? dir : -dir, o1 = Math.abs(this.side(q)), nq = { ...q, E: b, sd }, o2 = Math.abs(this.side(nq)); let u = 0; if (b !== q.E && Math.abs(Math.sin(bd)) > .25) u = clamp((o1 + o2 * Math.cos(bd)) / Math.sin(bd), 0, Math.min(b.len * .45, 24)); Object.assign(q, { E: b, dir, sd, at: dir > 0 ? u : b.len - u, cut: null }); void S;
  }
  // how far before the end of a street its pavement turns
  cut(q) { if (q.cut != null) return q.cut; const c = { ...q }; const o1 = Math.abs(this.side(q)); this.corner(c); const n = q.dir > 0 ? q.E.b : q.E.a, ang = E => { const a = E.a === n, W = E.W, i = a ? 0 : W.length - 1, j = a ? 1 : W.length - 2; return Math.atan2(W[j][1] - W[i][1], W[j][0] - W[i][0]); }; let t = 0; if (c.E !== q.E) { const right = q.sd * q.dir > 0, d = ((right ? ang(q.E) - ang(c.E) : ang(c.E) - ang(q.E)) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2), o2 = Math.abs(this.side(c)); if (Math.abs(Math.sin(d)) > .25) t = clamp((o2 + o1 * Math.cos(d)) / Math.sin(d), 0, Math.min(q.E.len * .45, 24)); } return q.cut = t; }
  // may somebody step onto the road here now?
  clear(q, z) { const g = this.g, S = this.S, E = q.E, n = z.n; if (n?.sig) return redLeft(g.clk, offset(n), groups(S, n).get(E) ?? 0) > E.hw * 2 / 1.4 + 1; const p = S.along(E, z.t); for (const v of g.vehs.values()) if (v.on && Math.abs(v.v) > 1.2 && Math.hypot((v.s - p.s) * scale(p.s, p.x), v.x - p.x) < 9 + Math.abs(v.v) * 2.4) return false; return true; }
  zebras(E) { if (E.zeb) return E.zeb; const S = this.S; S.zebE ??= (() => { const m = new Map(); for (const [e, t] of S.J.zebra) (m.get(e) ?? m.set(e, []).get(e)).push(t / 10); return m; })(); return E.zeb = (S.zebE.get(E.id) ?? []).map(t => { const n = [E.a, E.b].find(n => n.sig && Math.abs((n === E.a ? t : E.len - t) - lineAt(E, n)) < 9); return { t, n: E.inner ? null : n }; }); }
  walk(q, dt, P) {
    const g = this.g, S = this.S; let v = q.v, tx, ts; if (q.st === 'flee') { v = q.fv ??= R(4.6, 5.8); if ((q.t -= dt) < 0) { q.st = 'walk'; } }
    if (q.st === 'wait') { q.a = 'idle'; if ((q.t -= dt) < 0) { q.st = 'walk'; q.skip = q.z; q.z = null; } else if (this.clear(q, q.z)) { q.st = 'cross'; q.from = q.sd; q.sd = -q.sd; q.cut = null; } return; }
    if (q.st === 'cross') { const p = S.along(q.E, q.z.t, this.side(q)), m = scale(q.s, q.x), ds = (p.s - q.s) * m, dx = p.x - q.x, d = Math.hypot(ds, dx); v = Math.max(v, 1.5); if (d < .5) { q.st = 'walk'; q.at = q.z.t; q.skip = q.z; q.z = null; return; } q.h += wrap(Math.atan2(dx, ds) - q.h) * Math.min(1, dt * 7); q.s += ds / d * v * dt / m; q.x += dx / d * v * dt; q.v2 = v; return; }
    // the point just ahead of them moves on as they come closer
    for (let i = 0; i < 4; i++) { const p = S.along(q.E, q.at, this.side(q)); ts = p.s; tx = p.x; const d = Math.hypot((ts - q.s) * scale(q.s, q.x), tx - q.x); if (d > 1.3) break; const left = q.dir > 0 ? q.E.len - q.at : q.at; if (left <= this.cut(q) + .05) { this.corner(q); q.skip = null; } else q.at += q.dir * Math.min(1, Math.max(.05, left - this.cut(q)));
      if (q.st === 'walk' && !q.z) for (const z of this.zebras(q.E)) if (z !== q.skip && Math.abs(z.t - q.at) < .8) { q.skip = z; if (Math.random() < .42) { q.z = z; q.st = 'wait'; q.t = 26; const a = S.along(q.E, z.t).psi; q.h = a - q.sd * Math.PI / 2; return; } } }
    const m = scale(q.s, q.x), ds = (ts - q.s) * m, dx = tx - q.x, d = Math.hypot(ds, dx) || 1; q.h += wrap(Math.atan2(dx, ds) - q.h) * Math.min(1, dt * (q.st === 'flee' ? 9 : 5)); q.s += ds / d * v * dt / m; q.x += dx / d * v * dt; q.v2 = v;
    // a friend in the way: a little to the side
    if (P.mode === 'foot') { const e = (P.s - q.s) * m, f = P.x - q.x, r = Math.hypot(e, f); if (r < .62 && r > .01) { q.s -= e / r * (.62 - r) / m; q.x -= f / r * (.62 - r); } }
  }
  scare(q, s, x) { if (q.st === 'down') return; const S = this.S, a = S.along(q.E, q.at).psi, m = scale(q.s, q.x), c = Math.cos(a) * (q.s - s) * m + Math.sin(a) * (q.x - x); q.dir = c >= 0 ? 1 : -1; q.cut = null; q.z = null; q.st = 'flee'; q.t = R(5, 9); }
  /* ---------- every picture ---------- */
  tick(dt, clear) {
    const g = this.g, P = g.me, S = this.S; if (this.jobs.length) this.prepare(); const on = !!S && !P.tl && S.isReal(P.s) && P.x < 460, bad = g.t - (g.trouble?.t ?? -99) < .35 ? g.trouble : null, near = P.x > S?.edge; this.crossing = []; for (const k in this.kinds) this.kinds[k].n = 0;
    if (on) {
      const want = near ? this.max : Math.round(this.max * .5); if (this.l.length < want) for (let i = 0; i < 6; i++) { const q = this.born(near ? P : { s: P.s, x: S.edge + 25 }, this.warm); if (q) this.l.push(q); } if (this.l.length > want * .8) this.warm = 1; const cars = []; for (const v of g.vehs.values()) if (v.on && !v.K.train && !v.K.boat && Math.abs(v.v) > 3.4) cars.push(v);
      this.l = this.l.filter(q => { const d = Math.hypot((q.s - P.s) * scale(P.s, P.x), q.x - (near ? P.x : S.edge + 25)); q.d = d; return d < 114 && !(q.st === 'down' && q.t < 0 && d > 30); });
      for (const q of this.l) {
        if (bad && Math.hypot(q.s - bad.s, q.x - (bad.x ?? P.x)) < 55) this.scare(q, bad.s, bad.x ?? P.x);
        for (const v of cars) { if (Math.abs(v.s - q.s) > 14 || Math.abs(v.x - q.x) > 14 || q.st === 'down') continue; const [f, r] = local(v, q.s, q.x), sp = Math.abs(v.v); if (Math.abs(f) < v.K.l + .25 && Math.abs(r) < v.K.w + .25) { const w = v.psi, k = Math.min(9, sp * .55); Object.assign(q, { st: 'down', t: sp > 8 ? 25 : 5, fall: 0, up: sp <= 8, vs: Math.cos(w) * v.v / sp * k, vx: Math.sin(w) * v.v / sp * k, h: w + Math.PI }); fx.punch(1); if (v.id === P.veh) { g.shake = Math.max(g.shake, .12); } g.trouble = { t: g.t, s: q.s, x: q.x }; } else if (f * Math.sign(v.v) > 0 && Math.abs(f) < 3 + sp * .8 && Math.abs(r) < v.K.w + 1.1 && q.st !== 'cross' && !(q.jp > g.t)) { q.jp = g.t + 1.4; const e = Math.sign(r) || 1; q.dg = { t: .5, s: -Math.sin(v.psi) * e * 3.6, x: Math.cos(v.psi) * e * 3.6 }; if (sp > 8) this.scare(q, v.s, v.x); } }
        if (q.dg) { q.s += q.dg.s * dt / scale(q.s, q.x); q.x += q.dg.x * dt; if ((q.dg.t -= dt) < 0) q.dg = null; }
        if (q.st === 'down') { q.t -= dt; q.fall = Math.min(1, q.fall + dt * 3); const m = scale(q.s, q.x); q.s += q.vs * dt / m; q.x += q.vx * dt; const k = Math.exp(-3.2 * dt); q.vs *= k; q.vx *= k; if (q.t < 0 && q.up) { const o = S.edgeAt(q.s, q.x, 30); if (o) { q.E = o.e; q.at = o.at; q.cut = null; const c = S.along(o.e, o.at, 1); q.sd = Math.hypot(c.s - q.s, c.x - q.x) < o.d ? 1 : -1; } this.scare(q, q.s - 1, q.x); q.t = 6; } }
        else if (q.st === 'stand') { if ((q.t -= dt) < 0) q.st = 'walk'; } else this.walk(q, dt, P);
        if (q.st === 'cross') this.crossing.push(q); this.put(q, dt);
      }
      if (this.l.length > want + 8) this.l.length = want + 8;
    } else { this.l.length = 0; this.warm = 0; }
    if (g.net.host) g.host.walkers = this.crossing; this.drivers();
    for (const k in this.kinds) { const K = this.kinds[k]; K.im.count = K.n; K.im.visible = K.n > 0; if (K.n) { K.im.instanceMatrix.needsUpdate = K.a.needsUpdate = true; if (K.im.instanceColor) K.im.instanceColor.needsUpdate = true; } } void clear; void damp;
  }
  put(q, dt) {
    const K = this.kinds[q.k]; if (!K || K.n >= K.cap) return; const o = this.o, y = q.y = floorAt(q.s, q.x), st = q.st, a = st === 'walk' || st === 'cross' ? 'walk' : st === 'flee' ? 'run' : st === 'down' ? 'down' : q.a ?? 'idle', C = K.W.clip[a]; at(q.s, q.x, y, o.position); o.rotation.set(0, heading(q.s, q.x) - q.h, 0); if (st === 'down' && q.fall < 1) { o.position.y += Math.sin(q.fall * Math.PI) * .7; o.rotation.x = -(1 - q.fall) * 1.2; } q.f += dt * C.fps * (a === 'walk' ? (q.v2 ?? 1.3) / 1.25 : 1); this.add(K, o, C, q.f, q.c);
  }
  add(K, o, C, f, c) { const i = K.n++; o.updateMatrix(); K.im.setMatrixAt(i, o.matrix); K.a.setXYZ(i, f % C.n, C.row, C.n); if (c) K.im.setColorAt(i, c); }
  // somebody sits at the wheel of every car that drives about
  drivers() { const g = this.g, W = this.wm ??= new THREE.Color(.9, .9, .9); let i = 0; for (const v of g.vehs.values()) { i++; if (!v.on || v.st || v.seats[0] !== 'ai' || v.K.train || v.K.truck || !v.m.visible || Math.abs(v.s - g.me.s) > 130) continue; const K = this.kinds[KINDS[i * 5 % 6]]; if (!K || K.n >= K.cap) continue; const c = v.K.seats[0], C = K.W.clip.drive; const n = K.n++; this.m.makeTranslation(c[0], c[1] - .54 * K.W.r, c[2]); v.m.updateMatrixWorld(); this.m.premultiply(v.m.matrixWorld); K.im.setMatrixAt(n, this.m); K.a.setXYZ(n, 0, C.row, C.n); K.im.setColorAt(n, W); } }
  // the driver of a stolen car: thrown onto the road, then away as fast as possible
  ousted(d) { const S = this.S; if (!S) return; const o = S.edgeAt(d.s, d.x, 40); if (!o) return; const e = hand > 0 ? -1 : 1, m = scale(d.s, d.x), c = Math.cos(d.psi), n = Math.sin(d.psi), q = { E: o.e, at: o.at, sd: 1, dir: 1, off: .5, v: 1.4, k: KINDS[Math.random() * 6 | 0], c: new THREE.Color(.9, .9, .9), f: 0, st: 'down', up: true, t: 1.6, fall: 0, vs: -n * e * 3, vx: c * e * 3, s: d.s - n * e * 1.5 / m, x: d.x + c * e * 1.5, h: d.psi, d: 0 }; this.l.unshift(q); }
}
void V3;
