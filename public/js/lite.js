// The Low picture level. Every surface gets a simple twin with one picture and one sun: no relief, no reflections, no lamps.
import * as THREE from 'three';
import { Q, onQuality } from './settings.js';
const twins = new WeakMap(), scenes = new Map(), SHARED = ['emissiveIntensity', 'opacity', 'visible', 'transparent', 'depthWrite'];
export const tint = { value: new THREE.Color(.55, .66, .8) }; // the colour of the sky, for a little shine on paint, glass and water
const shine = s => { s.uniforms.tint = tint; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 tint;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=.62;').replace('#include <opaque_fragment>', `{vec3 V=normalize(vViewPosition);float f=1.-max(dot(V,normal),0.);outgoingLight+=tint*(.06+f*f*f*.6);
#if NUM_DIR_LIGHTS > 0
 outgoingLight+=directionalLights[0].color*pow(max(dot(normal,normalize(V+directionalLights[0].direction)),0.),70.)*.55;
#endif
}
#include <opaque_fragment>`); };
export function twin(b) {
  let t = twins.get(b); if (t) return t; t = new THREE.MeshLambertMaterial({ name: b.name, map: b.map, alphaTest: b.alphaTest, side: b.side, vertexColors: b.vertexColors, emissiveMap: b.emissiveMap, polygonOffset: b.polygonOffset, polygonOffsetFactor: b.polygonOffsetFactor, flatShading: b.flatShading, fog: b.fog });
  t.color = b.color; t.emissive = b.emissive; t.orig = b; for (const k of SHARED) Object.defineProperty(t, k, { get: () => b[k], set: v => { b[k] = v; } });
  // a hook can bring its own simple version (third entry), or null when Low does without it
  const h = (b.hooks ?? []).filter(q => q[2] !== null).map(q => q[2] ?? q); if (/^(Paint|glass|tint)$/.test(b.name)) h.push(['shine', shine]);
  if (h.length) { t.onBeforeCompile = s => { for (const q of h) q[1](s); }; t.customProgramCacheKey = () => 'lite|' + h.map(q => q[0]).join('|'); }
  twins.set(b, t); return t;
}
const pick = m => { const b = m?.orig ?? m; return Q.lite && b?.isMeshStandardMaterial ? twin(b) : b; };
// Gives an object, and everything in it, the materials of the current picture level.
// Lamps are switched off on Low, except in the film rooms, which have no sun.
export function fit(root, lamps) { root.traverse(o => { if (o.isMesh && o.material) o.material = Array.isArray(o.material) ? o.material.map(pick) : pick(o.material); else if (!lamps && (o.isPointLight || o.isSpotLight)) o.visible = !Q.lite; }); return root; }
// Keeps a whole scene up to date: new objects as they are added, and all of them when the level changes.
// Many parts of the world are filled only after they have joined the scene, so newcomers are looked at once more before the next picture.
export function watch(scene, lamps = false) { const fresh = new Set(); scenes.set(scene, lamps); scene.addEventListener('childadded', e => { fit(e.child, lamps); fresh.add(e.child); }); scene.onBeforeRender = () => { if (!fresh.size) return; for (const c of fresh) fit(c, lamps); fresh.clear(); }; fit(scene, lamps); return scene; }
let was = null; onQuality(() => { if (was === Q.lite) return; was = Q.lite; for (const [s, lamps] of scenes) fit(s, lamps); });
