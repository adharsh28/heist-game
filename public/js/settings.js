// Picture quality: four levels, an automatic mode and single switches. Saved per browser, so each player has their own.
export const LEVELS = {
  low: { res: .7, shadows: 0, ao: 0, bloom: 0, ssr: 0, film: 0, mblur: 0, msaa: 0, people: .3, view: 6, wind: 0, lights: 1 },
  medium: { res: .85, shadows: 1, ao: 0, bloom: 1, ssr: 0, film: 0, mblur: 0, msaa: 2, people: .6, view: 8, wind: 1, lights: 2 },
  high: { res: 1, shadows: 2, ao: 1, bloom: 1, ssr: 1, film: 0, mblur: 1, msaa: 4, people: 1, view: 10, wind: 1, lights: 3 },
  real: { res: 1, shadows: 3, ao: 2, bloom: 1, ssr: 1, film: 1, mblur: 1, msaa: 4, people: 1.5, view: 13, wind: 1, lights: 4 },
};
export const NAMES = { auto: 'Automatic', low: 'Low', medium: 'Medium', high: 'High', real: 'Realistic' };
const KEY = 'zt-picture', def = { level: 'auto', set: {}, fps: 0, mouse: 1 };
export const saved = (() => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && (s.level === 'auto' || LEVELS[s.level]) ? { ...def, ...s, set: { ...s.set } } : { ...def }; } catch { return { ...def }; } })();
export const Q = {}; const subs = []; let gpu = '', auto = 'medium';
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { } };
export function detect(renderer) { // a first guess from the name of the graphics chip; the frame timer corrects it later
  try { const g = renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); gpu = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); } catch { }
  auto = /swiftshader|llvmpipe|basic render|software/i.test(gpu) ? 'low' : /rtx|radeon rx (6|7|9)|arc a[57]|m[1-9] (pro|max|ultra)/i.test(gpu) ? 'real' : /gtx|radeon rx|radeon pro|quadro|apple m|arc/i.test(gpu) ? 'high' : /iris|xe|vega|radeon|adreno 7/i.test(gpu) ? 'medium' : 'low'; resolve();
}
export const level = () => saved.level === 'auto' ? auto : saved.level, chip = () => gpu;
export function resolve() { Object.assign(Q, LEVELS[level()], saved.set); Q.post = Q.ao || Q.bloom || Q.film || Q.mblur ? 1 : 0; for (const f of subs) f(Q); }
export function choose(l) { saved.level = l; saved.set = {}; store(); resolve(); }
export function change(k, v) { saved.set[k] = v; if (LEVELS[level()][k] === v) delete saved.set[k]; store(); resolve(); }
export const onQuality = f => { subs.push(f); if (Q.res) f(Q); return () => { const i = subs.indexOf(f); if (i >= 0) subs.splice(i, 1); }; };
export function stepDown() { const o = ['low', 'medium', 'high', 'real'], i = o.indexOf(auto); if (saved.level !== 'auto' || i < 1) return false; auto = o[i - 1]; resolve(); return true; }
Object.assign(Q, LEVELS.medium, { post: 1 });
