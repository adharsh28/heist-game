// The 3D city from Blender (tools/cities/blosm_city.py): real outlines, heights, building parts and roofs, put up by the Blosm add-on.
// One file holds everything as small meshes, one for each stretch of 120 m: h houses, d details on the roofs, g ground, r streets seen from far away.
import * as THREE from 'three';
import { V3 } from './core.js';
const v = V3(), n = V3();
export class City3D {
  constructor(gltf, extra) { this.x = extra; this.m = {}; this.cache = new Map(); gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(o => { if (o.isMesh) this.m[o.name] = o; }); }
  has(k) { return !!this.m[k]; }
  // numbers of one mesh, worked out when they are first needed: places in the world, directions, pictures, colours
  get(k) {
    if (this.cache.has(k)) return this.cache.get(k); const o = this.m[k]; if (!o) return null; const g = o.geometry, a = g.attributes, N = a.position.count, q = { N, p: new Float32Array(N * 3), n: new Float32Array(N * 3), u: new Float32Array(N * 2), c: new Float32Array(N * 3), l: new Uint8Array(N), h: new Uint16Array(N), ix: g.index.array }, P = a._paint, H = a._house, T = a.uv, b = P.normalized ? 1 : 255;
    for (let i = 0; i < N; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(a.normal, i).normalize(); q.p.set([v.x, v.y, v.z], i * 3); q.n.set([n.x, n.y, n.z], i * 3); q.u[i * 2] = T.getX(i); q.u[i * 2 + 1] = 1 - T.getY(i); q.c.set([P.getX(i) / b, P.getY(i) / b, P.getZ(i) / b], i * 3); q.l[i] = Math.round(P.normalized ? P.getW(i) * 255 : P.getW(i)); q.h[i] = H.getX(i); }
    g.dispose(); delete this.m[k]; this.cache.set(k, q); return q;
  }
  // puts one of them into a growing mesh (see Mesh in city.js). hid: houses that stand aside for a garage of the crew. up: lifts it a little
  add(B, k, hid, up = 0) {
    const q = this.get(k); if (!q) return; const L = this.L ??= this.x.layers.map(n => B.lay(n) ?? 0), O = B.o, i0 = B.p.length / 3, no = hid?.size ? i => hid.has('b' + q.h[i]) : null, { p, n, u, c } = B; for (let i = 0; i < q.N; i++) { const a = i * 3; p.push(q.p[a] - O.x, q.p[a + 1] - O.y + up, q.p[a + 2] - O.z); n.push(q.n[a], q.n[a + 1], q.n[a + 2]); u.push(q.u[i * 2], q.u[i * 2 + 1], L[q.l[i]]); c.push(q.c[a], q.c[a + 1], q.c[a + 2]); if (B.far) B.ids.push(B.ci); }
    for (let i = 0; i < q.ix.length; i += 3) if (!no || !no(q.ix[i])) B.ix.push(i0 + q.ix[i], i0 + q.ix[i + 1], i0 + q.ix[i + 2]);
  }
  // a plain mesh with its own material: the water
  mesh(k, mat) { const q = this.get(k); if (!q) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q.n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(q.u, 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(q.ix), 1)); return new THREE.Mesh(g, mat); }
}
