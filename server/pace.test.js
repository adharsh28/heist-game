// Plays the automatic picture against pretend computers and checks that it ends up fast and as sharp as each one can.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Pace } from '../public/js/pace.js';
// gpu(k): milliseconds the graphics chip needs, cpu: the processor, hz: the screen
function play({ gpu, cpu = 6, hz = 60, cap = 1.667, auto = true, secs = 180, k = 1, jitter = .08 }) {
  const p = new Pace(k), log = [], tick = 1000 / hz; let t = 0, seed = 1, debt = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; let slowTime = 0, last = [];
  while (t < secs * 1000) { const need = Math.max(gpu(p.k, t), cpu) * (1 + (rnd() - .5) * jitter) + (rnd() < .01 ? 90 : 0); debt += need; const n = Math.max(1, Math.ceil(debt / tick - .02)); const ms = n * tick; debt = Math.max(0, Math.min(tick, debt - ms + tick * .0)); t += ms; if (ms > 40) slowTime += ms; if (t > secs * 750) last.push(ms); const r = p.frame(ms, cpu, { auto, cap }); if (r) log.push([+(t / 1000).toFixed(1), r]); if (r === 'down') return { k: p.k, down: t / 1000, log }; }
  last.sort((a, b) => a - b); return { k: p.k, log, up: log.some(l => l[1] === 'up'), fps: 1000 / (last.reduce((a, b) => a + b) / last.length), slowTime, turns: log.length, late: log.filter(l => l[0] > secs / 2).length };
}
test('a fast computer gets the sharpest picture for its screen, and then the next level', () => { const r = play({ gpu: k => 1 + 2.5 * k * k }); assert.equal(r.k, 1.667); assert.ok(r.up && r.fps > 55, JSON.stringify(r)); });
test('a middling computer gets a picture between the two and keeps its speed', () => { const r = play({ gpu: k => 2 + 9 * k * k }); assert.ok(r.k >= 1.05 && r.k < 1.4 && r.fps > 50, JSON.stringify(r)); assert.ok(!r.up); });
test('a weak computer gets a softer picture and stays fast', () => { const r = play({ gpu: k => 2 + 19 * k * k }); assert.ok(r.k < 1 && r.k >= .6 && r.fps > 46, JSON.stringify(r)); });
test('it does not swing up and down all the time', () => { for (const c of [6, 9, 12, 15, 19, 24]) { const r = play({ gpu: k => 2 + c * k * k, secs: 600 }); assert.ok(r.late <= 24, c + ' ' + JSON.stringify(r)); } });
test('much too slow: it asks for a lower level within half a minute', () => { const r = play({ gpu: k => 10 + 90 * k * k }); assert.ok(r.down < 30, JSON.stringify(r)); });
test('three pictures a second: the lower level comes within 8 seconds, and on the lowest level the picture gets softer', () => { const r = play({ gpu: k => 60 + 260 * k * k }); assert.ok(r.down < 8, JSON.stringify(r)); const l = new Pace(); let k = 1; for (let i = 0; i < 80; i++) { const q = l.frame(30 + 270 * k * k, 5, { lowest: true }); if (typeof q === 'number') k = q; } assert.ok(k < 1); });
test('a browser held at 30 pictures a second to save battery keeps its sharp picture and its level', () => { const r = play({ gpu: () => 4, hz: 30 }); assert.equal(r.down, undefined); assert.ok(r.k >= 1, JSON.stringify(r)); });
test('a slow processor is not blamed on the picture, but the level goes down', () => { const r = play({ gpu: () => 4, cpu: 45 }); assert.ok(r.down && r.k >= 1, JSON.stringify(r)); });
test('a graphics chip that is slow at any resolution gets a lower level', () => { const r = play({ gpu: () => 62 }); assert.ok(r.down < 40, JSON.stringify(r)); });
test('a heavy moment passes and the sharp picture comes back', () => { const r = play({ gpu: (k, t) => (t > 40e3 && t < 60e3 ? 3 : 1) * 7 * k * k, cap: 1 }); assert.equal(r.k, 1, JSON.stringify(r)); });
test('a level chosen by hand never gets sharper than its own resolution, and softer only below 40 pictures a second', () => { const a = play({ gpu: k => 3 * k * k, auto: false, cap: 1 }), b = play({ gpu: k => 21 * k * k, auto: false, cap: 1, hz: 1000 }); assert.equal(a.k, 1); assert.equal(b.k, 1); });
test('fast screens', () => { const r = play({ gpu: k => 1 + 3 * k * k, hz: 144 }); assert.equal(r.k, 1.667); });
