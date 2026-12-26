// The garage: a workshop with a turntable, where each player chooses a vehicle and its colour.
import * as THREE from 'three';
import { V3, clamp, damp, std } from './core.js';
import { room, box, wallT } from './cinema.js';
import { vehicle, person, roll, mat } from './models.js';
import { renderer } from './core.js';
import { fit } from './lite.js';
import { Q } from './settings.js';
import { VEHICLES, GARAGE, BOATS, PAINT } from './config.js';
export class Garage {
  constructor() {
    const s = this.scene = room({ env: .5, hemi: .9, ki: 330, key: 0xffecd2, kp: [3.4, 6, 4.6], rim: 0x9cc4ff, rp: [-5.2, 3.4, -3.2], ri: 46, bg: 0x15181a, wall: '#565b58' }); s.fog.density = .012; this.cam = new THREE.PerspectiveCamera(36, 1, .1, 200); this.a = .7; this.d = 7;
    box(s, 15, .1, 14, 0, -.05, 0, std({ map: wallT('#74726c', 2), roughness: .5 })); box(s, 15, 6, .2, 0, 3, -5.4, std({ map: wallT('#7d4534', 3, 1), roughness: .95 })); for (const x of [-7.2, 7.2]) box(s, .2, 6, 14, x, 3, 0, std({ map: wallT('#5d635f', 6), roughness: .95 })); const T = this.table = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 4.0, .1, 56), std({ color: 0x34393b, roughness: .45, metalness: .6 })); T.position.y = .01; T.receiveShadow = true; s.add(T); const ring = new THREE.Mesh(new THREE.TorusGeometry(3.92, .035, 6, 72).rotateX(Math.PI / 2), std({ color: 0xf2b33d, emissive: 0xf2b33d, emissiveIntensity: .5 })); ring.position.y = .06; s.add(ring);
    box(s, 3.4, .1, .8, -4.6, .95, -4.8, mat().steel); for (const x of [-6.1, -3.1]) box(s, .1, .95, .7, x, .47, -4.8, mat().black); for (let i = 0; i < 18; i++) box(s, .05, .26 + i % 4 * .1, .04, -6 + i * .17, 2.1, -5.25, i % 3 ? mat().steel : std({ color: 0xb03a20, roughness: .5 })); box(s, .95, 1.15, .5, -2.1, .58, -4.9, std({ color: 0xa82a18, roughness: .35, metalness: .3 })); for (let i = 0; i < 4; i++) box(s, .85, .02, .02, -2.1, .3 + i * .24, -4.64, mat().steel);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 4 - k; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.27, .11, 10, 24).rotateX(Math.PI / 2), mat().rubber); t.position.set(5.2 + k * .78, .14 + i * .23, -4.5 + k * .2); t.castShadow = true; s.add(t); } for (const x of [-3.2, 0, 3.2]) box(s, .16, .08, 5.4, x, 5.2, -.4, std({ color: 0xffffff, emissive: 0xfff4e0, emissiveIntensity: 3 })); this.board = new THREE.Group(); s.add(this.board);
  }
  // puts a vehicle on the turntable, and the player's character beside it
  show(kind, colour, who) { const key = kind + colour; if (this.key !== key) { this.key = key; this.v?.removeFromParent(); const m = this.v = vehicle(kind, colour), K = this.K = VEHICLES[kind]; m.position.y = K.boat ? .72 : .06; this.scene.add(m); this.st = { spin: 0 }; if (K.boat) { this.cradle ??= [-1, 1].map(e => { const c = new THREE.Group(); box(c, 2.2, .12, .16, 0, .3, 0, mat().black); for (const x of [-.8, .8]) { const r = box(c, .12, .5, .16, x, .5, 0, mat().rubber); r.rotation.z = x > 0 ? -.35 : .35; } this.scene.add(c); return c; }); } this.cradle?.forEach((c, i) => { c.visible = !!K.boat; c.position.set(0, 0, (i ? 1 : -1) * K.l * .45); }); } if (this.who !== who) { this.who = who; this.p?.removeFromParent(); this.p = null; if (who) { this.p = person(who); this.p.play('idle-foldarms'); this.scene.add(this.p); } } }
  tick(dt) { this.a += dt * .22; const K = this.K; if (!K) return; const turn = this.a, L = K.l; this.v.rotation.y = turn; this.table.rotation.y = turn; this.cradle?.forEach((c, i) => { c.position.set(Math.sin(turn) * (i ? 1 : -1) * L * .45, 0, Math.cos(turn) * (i ? 1 : -1) * L * .45); c.rotation.y = turn; }); if (this.p) { this.p.position.set(-Math.min(3.1, L * .62 + .75), .06, 1.5); this.p.rotation.y = .3; this.p.tick(dt); } this.d = damp(this.d, 6.6 + L * 1.5, 4, dt); const h = 1.55 + K.h * .3, x = -.12 * L; this.cam.position.set(x, h, this.d); this.cam.lookAt(x, .1 + K.h * .2, 0); this.cam.up.set(0, 1, 0); this.cam.fov = 38; }
}
// Small pictures of every vehicle for the cards.
export function pictures() {
  const sc = new THREE.Scene(), out = {}, l = new THREE.DirectionalLight(0xfff0da, 3.2); l.position.set(3, 5, 4); sc.add(l, new THREE.HemisphereLight(0xcfe0f2, 0x6a6356, 2.1)); const c = new THREE.PerspectiveCamera(22, 1.6, .1, 80), pr = renderer.getPixelRatio(), cv = document.createElement('canvas'); cv.width = 224; cv.height = 140; renderer.setPixelRatio(1); renderer.setSize(448, 280, false); renderer.setRenderTarget(null); sc.background = new THREE.Color(0x1d3a3a);
  for (const [id, R, col] of [...Object.entries(GARAGE).map(([k, v], i) => [k, v, [0, 2, 3, 7, 4, 6, 2, 5][i]]), ...Object.entries(BOATS).map(([k, v], i) => [k, v, i ? 6 : 2])]) { const K = VEHICLES[R.kind]; if (!K) continue; let m; try { m = fit(vehicle(R.kind, PAINT[col])); } catch { continue; } m.rotation.y = .72; sc.add(m); const r = Math.max(K.l * 1.02, K.h * 1.4); c.position.set(r * 1.4, r * 1.15 + K.h * .4, r * 4.4); c.lookAt(0, K.h * .42, 0); renderer.render(sc, c); cv.getContext('2d').drawImage(renderer.domElement, 0, 0, 224, 140); out[id] = cv.toDataURL('image/jpeg', .84); sc.remove(m); }
  renderer.setPixelRatio(pr); return out;
}
