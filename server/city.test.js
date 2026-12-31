// The city files must fit together: every street has its junctions, and every garage can be reached from the main road.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
for (const place of ['london', 'mumbai', 'monaco', 'alps', 'dubai']) test(`the streets of ${place} hang together`, () => {
  const J = JSON.parse(fs.readFileSync(new URL(`../public/assets/data/city_${place}.json`, import.meta.url))), up = J.nodes.map((_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  assert.ok(J.edges.length > 40 && J.plots.length > 9 && J.cars.length > 90, 'streets, places for garages and parked cars'); for (const e of J.edges) { assert.ok(J.nodes[e[0]] && J.nodes[e[1]] && e.length >= 9 && e.length % 2, 'a street needs two ends and a shape'); if (e[2] >= 0) up[root(e[0])] = root(e[1]); }
  const links = [...J.links].sort((a, b) => a[0] - b[0]); links.forEach((l, i) => { const n = links[i + 1]; if (l[2] > 0 && n?.[2] < 0) up[root(l[3])] = root(n[3]); }); const open = new Set(J.nodes.map((n, i) => n[1] / 10 < J.edge + 2.6 ? root(i) : -1)); for (const p of J.plots) assert.ok(open.has(root(J.edges[p[3]][0])), `no way to the garage at ${p[0] / 10}`);
  for (const [e, t] of J.zebra) assert.ok(J.edges[e] && t > 0); for (const c of Object.values(J.chunks)) for (const b of c.b) assert.ok(b.length >= 11 && b[0] > 0, 'a house needs three corners and a height');
});
