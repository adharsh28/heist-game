// Picture quality: four levels, an automatic mode and single switches. Saved per browser, so each player has their own.
// Every level belongs to a resolution. lines = height of the picture in pixels; lite = simple surfaces, light models, one sun.
// noise, norm, rough, sky, sss, parts, vol, mirror, grade: see REAL below.
export const LEVELS = {
  low: { lines: 540, lite: 1, shadows: 0, ao: 0, bloom: 0, ssr: 0, film: 0, mblur: 0, msaa: 0, people: .3, view: 5, wind: 0, lights: 0, noise: 1, norm: 0, rough: 0, sky: 1, mirror: 0, sss: 1, parts: .4, vol: 1, grade: 1 },
  medium: { lines: 720, lite: 0, shadows: 1, ao: 0, bloom: 1, ssr: 0, film: 0, mblur: 0, msaa: 2, people: .6, view: 7, wind: 1, lights: 1, noise: 1, norm: 1, rough: 1, sky: 1, mirror: 0, sss: 1, parts: .7, vol: 1, grade: 1 },
  high: { lines: 1080, lite: 0, shadows: 2, ao: 1, bloom: 1, ssr: 1, film: 0, mblur: 1, msaa: 4, people: 1, view: 10, wind: 1, lights: 3, noise: 1, norm: 1, rough: 1, sky: 1, mirror: 1, sss: 1, parts: 1, vol: 2, grade: 1 },
  real: { lines: 1440, lite: 0, shadows: 3, ao: 2, bloom: 1, ssr: 1, film: 1, mblur: 1, msaa: 4, people: 1.5, view: 13, wind: 1, lights: 4, noise: 1, norm: 1, rough: 1, sky: 1, mirror: 2, sss: 1, parts: 1.5, vol: 3, grade: 1 },
};
// The twelve things that make a picture look real. Each one is a switch. [key, name, what it does, the least value when it is on]
export const REAL = [
  ['noise', 'Procedural noise', 'Breaks up repeating walls, roads and ground', 1], ['norm', 'Normal maps', 'Fine relief in brick, asphalt and cloth', 1], ['rough', 'Roughness', 'Dull and shiny spots on one surface', 1], ['ao', 'Ambient occlusion', 'Soft dark corners where things touch', 1],
  ['sky', 'HDR sky', 'The painted sky lights and colours everything', 1], ['shadows', 'Soft shadows', 'Shadows with soft edges', 1], ['mirror', 'Planar reflection', 'Wet streets and water mirror the whole city', 1], ['sss', 'Subsurface scattering', 'Light shines through skin and leaves', 1],
  ['parts', 'Particles', 'Tyre smoke, spray, dust, steam and rain', .4], ['vol', 'Volumetric light', 'Beams and halos of light in the air', 1], ['mblur', 'Motion blur', 'Things blur at speed', 1], ['grade', 'Colour grade', 'Film colours for every city', 1]];
export const NAMES = { auto: 'Automatic', low: 'Low', medium: 'Medium', high: 'High', real: 'Realistic' };
const KEY = 'zt-picture', def = { level: 'auto', set: {}, fps: 0, mouse: 1, smooth: 1, auto: '' };
export const saved = (() => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (!s || s.level !== 'auto' && !LEVELS[s.level]) return { ...def }; const o = { ...def, ...s, set: { ...s.set } }; delete o.set.res; return o; } catch { return { ...def, set: {} }; } })();
export const Q = {}; const subs = []; let gpu = '', auto = 'medium';
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { } };
// A first guess from the name of the graphics chip. The frame timer corrects it later, and the correction is remembered.
const CHIP = [
  ['low', /swiftshader|llvmpipe|basic render|software|hd graphics|uhd|radeon(\(tm\))? (graphics|r\d|hd|6[01]0m)|vega ([3-8]|graphics)|geforce (mx|gt |[6-9]\d\dm)|mali|powervr|adreno.{0,6}[1-6]\d\d/i],
  ['real', /rtx|radeon rx (6|7|9)\d\d\d|arc a[57]|apple m\d (pro|max|ultra)/i], ['high', /gtx|radeon (rx|pro)|quadro|apple m\d|\barc\b/i], ['medium', /iris|\bxe\b|radeon|adreno|apple/i]];
export function detect(renderer) {
  try { const g = renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); gpu = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); } catch { }
  auto = guess(gpu); if (saved.auto && order.indexOf(saved.auto) < order.indexOf(auto)) auto = saved.auto; resolve();
}
export const guess = name => CHIP.find(c => c[1].test(name))?.[0] ?? 'low';
const order = ['low', 'medium', 'high', 'real'];
export const level = () => saved.level === 'auto' ? auto : saved.level, chip = () => gpu;
export function resolve() { Object.assign(Q, LEVELS[level()], saved.set); Q.post = Q.ao || Q.bloom || Q.film || Q.mblur || Q.vol > 1 || Q.mirror ? 1 : 0; for (const f of subs) f(Q); }
// Moving up from Low first fetches what Low left out (see fullPictures in models.js).
let gate = null; export const setGate = f => { gate = f; };
const apply = () => { store(); if (gate && Q.lite && !{ ...LEVELS[level()], ...saved.set }.lite) return gate().then(resolve, resolve); resolve(); };
export function choose(l) { saved.level = l; saved.set = {}; if (l === 'auto') { saved.auto = ''; auto = guess(gpu); } return apply(); }
export function change(k, v) { saved.set[k] = v; if (LEVELS[level()][k] === v) delete saved.set[k]; return apply(); }
export const onQuality = f => { subs.push(f); if (Q.lines) f(Q); return () => { const i = subs.indexOf(f); if (i >= 0) subs.splice(i, 1); }; };
export function stepDown() { const i = order.indexOf(auto); if (saved.level !== 'auto' || i < 1) return false; auto = saved.auto = order[i - 1]; store(); resolve(); return true; }
Object.assign(Q, LEVELS.medium, { post: 1 });
// Turns one of the twelve on or off. On means: as strong as the level has it, or the least value.
export const flip = (k, on) => { const least = REAL.find(q => q[0] === k)[3]; return change(k, on ? LEVELS[level()][k] || least : 0); };
