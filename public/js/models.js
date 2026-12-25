// Loads the GLB models and turns them into people and vehicles the game can move.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { V3, cv, tex, std, fetchBin } from './core.js';
import { WORLDS } from './world.js';
import { VEHICLES } from './config.js';
import { loadSurfaces, skin, cloth, surface } from './surfaces.js';
const PEOPLE = ['kabir', 'arjun', 'dev', 'vikram', 'sameer', 'zoya', 'meera', 'tara', 'caller', 'rane', 'riot', 'civ1', 'civ2', 'civ3', 'civ4', 'civ5', 'civ6'];
// Each place adds its own people, vehicles and surfaces. They are fetched only when a mission needs them.
const PACKS = { mumbai: { people: ['guard', 'cop'], rides: [], tex: [], route: 'route', mb: 1.3 }, alps: { people: ['alpcop', 'railguard', 'conductor'], rides: ['train_engine', 'train_coach', 'train_secure', 'freight_wagon', 'helicopter'], tex: ['snow_n', 'gravel_c', 'gravel_n'], route: 'route_alps', mb: 3.9 } };
const RIDES = ['red_coupe', 'graphite_coupe', 'blue_bike', 'yellow_bike', 'hatchback', 'van', 'escort_suv', 'police_suv', 'police_sedan', 'armoured_truck', 'airliner', 'steel_case'];
const lib = {}, clips = {}, scaled = {}; export const data = {};
const G3 = new GLTFLoader(), glb = async (dir, n, tick) => { if (lib[n]) return; const b = await fetchBin(`assets/models/${dir}/${n}.glb`, tick); lib[n] = await G3.parseAsync(b, ''); if (dir === 'characters') dress(n); if (dir === 'vehicles') polish(n); };
function dress(n) { // skin, hair and cloth react to light in their own way
  const s = lib[n].scene; let hip = 1; s.traverse(o => { if (o.userData.hip) hip = o.userData.hip; if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const m = o.material; if (m.name === 'Skin') { m.envMapIntensity = .8; if (!m.hooks) skin(m); } else if (!/Hair|Eyes|eyebrows|eyelashes|Person/.test(m.name) && !m.hooks) cloth(m); if (m.name === 'Eyes') { m.roughness = .06; m.envMapIntensity = 1.5; } if (m.name === 'Hair') { m.roughness = .72; m.envMapIntensity = .55; } if (/Hair|eyebrows|eyelashes/.test(m.name)) { o.receiveShadow = false; m.alphaToCoverage = true; } }); lib[n].hip = hip;
}
function polish(n) { lib[n].scene.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const m = o.material; if (/glass|tint/.test(m.name)) { o.castShadow = false; m.envMapIntensity = 1.6; if (m.name === 'tint') m.opacity = .8; } if (m.name === 'Paint' && !m.isMeshPhysicalMaterial) { const k = lib.paint?.get(m) ?? new THREE.MeshPhysicalMaterial({ name: 'Paint', color: m.color, map: m.map, normalMap: m.normalMap, roughness: .38, metalness: .55, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.5 }); (lib.paint ??= new Map()).set(m, k); o.material = k; } if (m.name === 'tail') m.emissiveIntensity = .8; }); }
export async function loadAll(on) {
  const total = 21e6; let got = 0; const tick = n => { got += n; on?.(Math.min(1, got / total)); };
  await Promise.all([...RIDES.map(n => glb('vehicles', n, tick)), glb('animations', 'motion_library', tick), loadSurfaces(['asphalt_c', 'asphalt_n', 'concrete_c', 'concrete_n', 'plaster_c', 'plaster_n', 'grass_c', 'grass_n', 'rock_c', 'rock_n', 'noise'], tick), ...PEOPLE.map(n => glb('characters', n, tick))]);
  for (const c of lib.motion_library.animations) clips[c.name] = c;
}
export async function loadPack(place, on) { const p = PACKS[place]; let got = 0; const tick = n => { got += n; on?.(Math.min(1, got / (p.mb * 1e6))); }; await Promise.all([fetch(`assets/data/${p.route}.json`).then(r => r.json()).then(WORLDS[place].setRoute), loadSurfaces(p.tex, tick), ...p.people.map(n => glb('characters', n, tick)), ...p.rides.map(n => glb('vehicles', n, tick))]); }
const REF_HIP = .9375; // hip height of the motion library's own skeleton
const clipFor = (who, n) => { const k = who + n; if (scaled[k] || !clips[n]) return scaled[k]; const c = clips[n].clone(), r = lib[who].hip / REF_HIP; for (const t of c.tracks) if (t.name === 'pelvis.position') { t.values = t.values.slice(); for (let i = 0; i < t.values.length; i++) t.values[i] *= r; } return scaled[k] = c; };

const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), a = V3(), b = V3(), c = V3(), d = V3(), e = V3();
const swing = (bone, from, to) => { q1.setFromUnitVectors(from.normalize(), to.normalize()); bone.getWorldQuaternion(q2); q2.premultiply(q1); bone.parent.getWorldQuaternion(q3).invert(); bone.quaternion.copy(q3.multiply(q2)); bone.updateWorldMatrix(false, true); };
export function reach(p, side, target, pole) { // two-bone arm solve towards a world point
  const B = p.bone, u = B['upperarm_' + side], l = B['lowerarm_' + side], h = B['hand_' + side]; u.getWorldPosition(a); l.getWorldPosition(b); h.getWorldPosition(c); const A = a.distanceTo(b), C = b.distanceTo(c); d.copy(target).sub(a); const D = Math.min(d.length(), (A + C) * .995); d.normalize(); const x = (A * A + D * D - C * C) / (2 * D), y = Math.sqrt(Math.max(0, A * A - x * x)); e.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(); const elbow = a.clone().addScaledVector(d, x).addScaledVector(e, y), end = a.clone().addScaledVector(d, D); swing(u, b.clone().sub(a), elbow.clone().sub(a)); l.getWorldPosition(b); h.getWorldPosition(c); swing(l, c.clone().sub(b), end.sub(b)); }
export function person(who) {
  const src = lib[who], G = new THREE.Group(), body = cloneSkinned(src.scene); G.add(body); const by = {}; body.traverse(o => { if (o.isBone || /^(root|pelvis|spine_|neck_|head|clavicle|upperarm|lowerarm|hand_|thigh|calf|foot|ball)/.test(o.name)) by[o.name] = o; });
  const mix = new THREE.AnimationMixer(body), look = []; let cur = null, blinkT = 1 + Math.random() * 3, mouth = 0, sayT = Math.random() * 9; body.traverse(o => { if (o.morphTargetInfluences?.length) look.push(o); });
  Object.assign(G, { who, mix, bone: by, body, post: null, raw: [], r: src.hip / REF_HIP, clip: '',
    play(n, { fade = .2, once = false, speed = 1, at = null } = {}) { const c = clipFor(who, n); if (!c) return null; const x = mix.clipAction(c); if (cur === x && !once) { x.timeScale = speed; return x; } x.reset(); x.timeScale = speed; x.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); x.clampWhenFinished = true; if (at != null) x.time = at % c.duration; x.setEffectiveWeight(1).play(); if (cur && cur !== x) { if (fade) x.crossFadeFrom(cur, fade); else cur.stop(); } cur = x; G.clip = n; return x; },
    talk: 0, // seconds of speech left
    tick(dt) { if (look.length) { if ((blinkT -= dt) < -.16) blinkT = 1.6 + Math.random() * 3.4; const b = blinkT < 0 ? Math.sin(Math.min(1, -blinkT / .16) * Math.PI) : 0; if (G.talk > 0) { G.talk -= dt; sayT += dt; const w = Math.max(0, Math.sin(sayT * 17) * .5 + Math.sin(sayT * 11.3) * .35 + Math.sin(sayT * 5.1) * .3 + .15); mouth += (Math.min(.55, w * .6) - mouth) * Math.min(1, dt * 22); } else mouth *= Math.max(0, 1 - dt * 12); for (const o of look) { o.morphTargetInfluences[0] = G.dead ? 1 : b; o.morphTargetInfluences[1] = mouth; } } for (const [k, q] of G.raw) k.quaternion.copy(q); G.raw.length = 0; mix.update(dt); if (G.post) { for (const n of POSED) if (by[n]) G.raw.push([by[n], by[n].quaternion.clone()]); G.updateWorldMatrix(true, true); G.post(G); } } });
  return G;
}
const POSED = ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r'];
export function vehicle(kind, colour) {
  const K = VEHICLES[kind], G = lib[K?.glb ?? kind].scene.clone(true), P = {}; G.traverse(o => { if (o.name) P[o.name] = o; }); G.part = P; G.wheels = []; for (const n in P) if (n.startsWith('wheel_')) { const p = P[n]; G.wheels.push({ p, spin: p.children[0] ?? p, front: n[6] === 'f' }); }
  const own = {}; G.traverse(o => { if (o.isMesh && (o.material.name === 'Paint' && colour != null || /Light(Red|Blue)|Keypad/.test(o.material.name))) { o.material = own[o.material.name] ??= o.material.clone(); if (o.material.name === 'Paint') o.material.color.set(colour); } }); G.own = own;
  if (own.LightRed) G.flash = t => { const k = t * 5 % 1; own.LightRed.emissiveIntensity = k < .45 && (k * 9 | 0) % 2 === 0 ? 7 : .1; own.LightBlue.emissiveIntensity = k > .5 && (k * 9 | 0) % 2 === 1 ? 9 : .1; };
  if (kind === 'truck') { G.open = k => { P.door_l.rotation.y = -k * 1.95; P.door_r.rotation.y = k * 1.95; }; const l = G.lamp = new THREE.PointLight(0xe8f1ff, 0, 10, 1.4); l.position.set(0, 3.5, 0); G.add(l); const l2 = G.lamp2 = new THREE.PointLight(0xffe2c0, 0, 7, 1.4); l2.position.set(0, 3.1, -4.2); G.add(l2); P.case && (P.case.visible = false); }
  G.char = () => G.traverse(o => { if (o.isMesh) o.material = data.burnt ??= std({ color: 0x15120f, roughness: .95, metalness: .2 }); }); G.dimIn = G.children; return G;
}
/* small hand-made props */
const M = {}; export const mat = () => M.ok ? M : Object.assign(M, { ok: 1, rubber: std({ color: 0x141415, roughness: .85 }), black: std({ color: 0x16181a, roughness: .55, metalness: .2 }), steel: std({ color: 0x9a9fa3, metalness: .85, roughness: .32 }), chrome: std({ color: 0xd5d8da, metalness: 1, roughness: .14 }) });
const mesh = (g, m, s = true) => { const x = new THREE.Mesh(g, m); x.castShadow = s; return x; }, bx = (w, h, d, x, y, z, m) => { const k = mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); return k; };
export const theCase = () => lib.steel_case.scene.clone(true); export const airliner = () => lib.airliner.scene.clone(true); export const sportsCar = c => vehicle('graphite', c);
export function phone() { const g = new THREE.Group(), s = data.scr ??= cv(180, 360, () => { }); g.add(bx(.075, .155, .009, 0, 0, 0, mat().black)); const x = mesh(new THREE.PlaneGeometry(.068, .143), std({ color: 0, emissive: 0xffffff, emissiveMap: tex(s) }), false); x.position.z = .0052; g.add(x); g.screen = x.material; return g; }
export function headset() { const g = new THREE.Group(), m = std({ color: 0x15171a, roughness: .35, metalness: .4 }); g.add(mesh(new THREE.TorusGeometry(.098, .012, 8, 28, Math.PI), m)); for (const s of [1, -1]) { const q = mesh(new THREE.CylinderGeometry(.046, .042, .04, 20).rotateZ(Math.PI / 2), m); q.position.set(s * .098, -.015, 0); g.add(q); } return g; }
export function pistol() { const g = new THREE.Group(), m = std({ color: 0x1d1f22, metalness: .7, roughness: .35 }); g.add(bx(.028, .036, .19, 0, .035, .06, m), bx(.024, .11, .042, 0, -.03, -.005, m), bx(.01, .03, .05, 0, .004, .045, m)); g.children[1].rotation.x = .18; g.muzzle = new THREE.Object3D(); g.muzzle.position.set(0, .038, .17); g.add(g.muzzle); return g; }
let blobM; export function blob(w, l) { blobM ??= new THREE.MeshBasicMaterial({ color: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: tex(cv(64, 64, g => { const k = g.createRadialGradient(32, 32, 4, 32, 32, 31); k.addColorStop(0, 'rgba(255,255,255,.62)'); k.addColorStop(.55, 'rgba(255,255,255,.42)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); })) }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), blobM); m.position.y = .03; m.renderOrder = 1; m.name = 'blob'; return m; }
export { lib };
