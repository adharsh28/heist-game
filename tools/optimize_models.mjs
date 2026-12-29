// Shrinks the GLB models: shared vertices, fewer triangles, compact numbers, WebP textures. Named parts are kept.
// Usage: node tools/optimize_models.mjs   (npm i first)
import fs from 'fs'; import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, quantize, join, resample, textureCompress } from '@gltf-transform/functions'; import { MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp';
await MeshoptSimplifier.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const R = new URL('../public/assets/models/', import.meta.url).pathname;
const hero = /coupe|bike|truck|case|heli/; const ratio = { guard: .42, cop: .42, caller: .6, alpcop: .42, railguard: .5, conductor: .42, riot: .4, seaguard: .42 }, crowd = /^(civ|captain)/;
for (const kind of process.argv.slice(2).length ? process.argv.slice(2) : ['characters', 'vehicles', 'animations', 'world']) for (const f of fs.readdirSync(R + kind)) {
  if (!f.endsWith('.glb')) continue; const p = `${R}${kind}/${f}`, a = fs.statSync(p).size, d = await io.read(p), n = f.slice(0, -4);
  if (kind === 'vehicles' && /^(cargo|rickshaw|police_boat|speedboat|jetski|cruise)/.test(n)) continue; // these are built with few triangles from the start
  if (d.getRoot().getExtras().optimized) continue; d.getRoot().setExtras({ optimized: true });
  if (kind === 'characters' && crowd.test(n)) await d.transform(dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: .13, error: .02 }), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 80, resize: [768, 768] }), prune({ keepLeaves: true, keepExtras: true }), quantize({ quantizeWeight: 8 }));
  else if (kind === 'characters') await d.transform(dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: ratio[n] ?? .72, error: .0022 }), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 86 }), prune({ keepLeaves: true, keepExtras: true }), quantize({ quantizeWeight: 8 }));
  else if (kind === 'vehicles' && /^(hatchback|saloon|escort|police|van|pickup|cab|taxi|bus|decker|scooter)/.test(n)) await d.transform(dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: .55, error: .0009 }), prune({ keepLeaves: true, keepExtras: true }), quantize());
  else if (kind === 'vehicles') await d.transform(dedup(), join({ keepNamed: true }), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: hero.test(n) ? .5 : /^train/.test(n) ? .3 : .16, error: hero.test(n) ? .0012 : /^train/.test(n) ? .0009 : .006 }), dedup(), prune({ keepLeaves: true }), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 84 }), quantize());
  else if (kind === 'animations') await d.transform(resample(), dedup(), quantize());
  else await d.transform(dedup(), weld(), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 82 }), quantize());
  await io.write(p, d); let t = 0; for (const m of d.getRoot().listMeshes()) for (const q of m.listPrimitives()) t += (q.getIndices()?.getCount() ?? 0) / 3; console.log(f.padEnd(26), (a / 1e6).toFixed(2), '->', (fs.statSync(p).size / 1e6).toFixed(2), 'MB', Math.round(t), 'tris', d.getRoot().listMeshes().length, 'meshes');
}
