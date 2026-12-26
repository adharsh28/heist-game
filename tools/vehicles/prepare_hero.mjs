// The two coupes come from a model whose front wheels were turned 30 degrees. All four wheels were made from that one, so they
// wobbled as they rolled. This turns the wheel shapes back, so that the axle is the x axis they spin around.
// It also gives the body paint of the coupes and bikes a name, so that the garage can change its colour.
// Safe to run again: node tools/vehicles/prepare_hero.mjs
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), dir = new URL('../../public/assets/models/vehicles/', import.meta.url).pathname;
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
// the direction in which a wheel is thinnest is its axle
export function axle(node) {
  const P = []; for (const m of node.listChildren().filter(c => c.getMesh())) { const M = m.getMatrix(); for (const p of m.getMesh().listPrimitives()) { const a = p.getAttribute('POSITION'), v = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); P.push([0, 1, 2].map(r => M[r] * v[0] + M[4 + r] * v[1] + M[8 + r] * v[2] + M[12 + r])); } } }
  let best = [9, 0]; for (let d = -90; d < 90; d += .25) { const r = d * Math.PI / 180, x = Math.cos(r), z = Math.sin(r); let w = 0; for (const p of P) w = Math.max(w, Math.abs(p[0] * x + p[2] * z)); if (w < best[0]) best = [w, d]; } return { half: best[0], deg: best[1] };
}
for (const f of ['red_coupe', 'graphite_coupe', 'blue_bike', 'yellow_bike']) {
  const d = await io.read(dir + f + '.glb'); let best = null, most = 0; for (const n of d.getRoot().listNodes()) if (n.getMesh() && n.getParentNode()?.getName() === 'body') for (const p of n.getMesh().listPrimitives()) if (!p.getMaterial().getName() && p.getIndices().getCount() > most) { most = p.getIndices().getCount(); best = p.getMaterial(); } if (best) { best.setName('Paint'); console.log(f, 'paint', best.getBaseColorFactor().map(x => +x.toFixed(3)).join(' ')); }
  for (const n of d.getRoot().listNodes()) { if (!/^spin_/.test(n.getName())) continue; const a = axle(n); if (Math.abs(a.deg) < 1) continue; const h = a.deg * Math.PI / 360, q = [0, Math.sin(h), 0, Math.cos(h)], c = Math.cos(2 * h), s = Math.sin(2 * h);
    for (const k of n.listChildren()) { const t = k.getTranslation(); k.setTranslation([t[0] * c + t[2] * s, t[1], -t[0] * s + t[2] * c]); k.setRotation(mul(q, k.getRotation())); } const b = axle(n); console.log(f, n.getName(), `turned ${a.deg} degrees, now ${b.deg}; half width ${a.half.toFixed(3)} -> ${b.half.toFixed(3)} m`); }
  await io.write(dir + f + '.glb', d);
}
