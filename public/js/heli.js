// The police helicopter. It follows whoever carries the stone; at night it does so with a searchlight. Tunnels hide you.
import * as THREE from 'three';
import { V3, clamp, damp, cv, tex } from './core.js';
import { at, heading, zone } from './world.js';
import { vehicle } from './models.js';
import { fx } from './audio.js';
export class Heli {
  constructor(g, night) { const h = this.m = vehicle('helicopter'), add = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o }); this.g = g; this.night = night; this.k = 0; this.pos = V3(); this.aim = V3(); this.cone = new THREE.Mesh(beamGeo(), add({ color: 0x9fb8e0, opacity: .07, vertexColors: true })); this.pool = new THREE.Mesh(new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2), add({ color: 0xbfd0ee, opacity: .8, polygonOffset: true, polygonOffsetFactor: -4, map: tex(cv(128, 128, c => { const k = c.createRadialGradient(64, 64, 1, 64, 64, 63); k.addColorStop(0, 'rgba(255,255,255,.95)'); k.addColorStop(.5, 'rgba(255,255,255,.5)'); k.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = k; c.fillRect(0, 0, 128, 128); })) })); g.scene.add(h, this.cone, this.pool); this.show(false); }
  show(v) { this.m.visible = v; this.cone.visible = this.pool.visible = v && this.night; }
  tick(dt, on) {
    const g = this.g, h = this.m, H = g.players.get(g.m.case.by) ?? g.me; this.k = damp(this.k, on ? 1 : 0, on ? .5 : .35, dt); if (this.k < .02 || !H?.p) { this.show(false); this.off = this.last = null; return; } const t = g.t, s = H.s, z = zone(s), hid = z === 'tunnel' || z === 'gallery', to = [46 + Math.sin(t * .23) * 15, -10 + Math.sin(t * .31) * 9, 21 + (1 - this.k) * 160 + (hid ? 36 : 0) + Math.sin(t * .7) * 1.5];
    const o = this.off ??= [...to]; if (this.last != null && Math.abs(this.last - s) > 30) o[0] += this.last - s; const sp = this.last == null ? 0 : clamp(Math.abs(s - this.last) / Math.max(dt, .001), 0, 70); this.last = s; for (let i = 0; i < 3; i++) o[i] = damp(o[i], to[i], 1.5, dt); at(s + o[0], o[1], o[2], this.pos);
    this.show(true); h.position.copy(this.pos); h.rotation.order = 'YXZ'; h.rotation.set(sp * .0035, heading(s) + Math.sin(t * .3) * .3, Math.sin(t * .5) * .08); h.part.rotor.rotation.y = t * 31; h.part.tailrotor.rotation.x = t * 44;
    at(H.s + 2.5 + Math.sin(t * .9) * 1.8, H.x + Math.cos(t * .7) * 1.4, .06, this.aim); this.cone.position.copy(this.pos).add(V3(0, .5, 0)); const d = this.aim.clone().sub(this.cone.position), len = d.length(); this.cone.quaternion.setFromUnitVectors(V3(0, -1, 0), d.normalize()); this.cone.scale.set(1, len / 44, 1); this.pool.position.copy(this.aim); if (hid) this.cone.visible = this.pool.visible = false; const near = clamp(1 - this.pos.distanceTo(g.cam.position) / 160, 0, 1); if ((this.chop = (this.chop ?? 0) - dt) < 0) { this.chop = .085; fx.chop(near); }
  }
}
function beamGeo() { const g = new THREE.ConeGeometry(5.4, 44, 32, 6, true).translate(0, -22, 0), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const k = (1 + p.getY(i) / 44) ** 1.6; c.push(k, k, k); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; } // the light fades towards the ground and is not drawn from the inside
