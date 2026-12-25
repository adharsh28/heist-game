// The picture settings screen. Every change is shown at once and remembered in this browser.
import { LEVELS, NAMES, Q, saved, store, choose, change, level, chip, onQuality } from './settings.js';
const HINT = { auto: 'Picks a level for this computer and adjusts it while you play', low: 'Laptops without a graphics card', medium: 'Newer laptops', high: 'Gaming laptops', real: 'Computers with a strong graphics card' };
const OPTS = [
  ['res', 'Sharpness', [[.5, '50%'], [.6, '60%'], [.7, '70%'], [.85, '85%'], [1, '100%']]], ['shadows', 'Shadows', [[0, 'Off'], [1, 'Near you'], [2, 'Whole street'], [3, 'Finest']]], ['ao', 'Soft shading in corners', [[0, 'Off'], [1, 'On'], [2, 'Finest']]],
  ['ssr', 'Reflections on wet roads', [[0, 'Off'], [1, 'On']]], ['bloom', 'Glow around lights', [[0, 'Off'], [1, 'On']]], ['film', 'Sun rays and film camera', [[0, 'Off'], [1, 'On']]], ['mblur', 'Speed blur', [[0, 'Off'], [1, 'On']]], ['msaa', 'Smooth edges', [[0, 'Off'], [2, 'On'], [4, 'Finest']]],
  ['people', 'People on the street', [[.3, 'Few'], [.6, 'Some'], [1, 'Many'], [1.5, 'Crowded']]], ['view', 'View distance', [[6, 'Near'], [8, 'Medium'], [10, 'Far'], [13, 'Very far']]],
];
const el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; };
export function settingsPanel() {
  const S = document.getElementById('settings'), seg = el('div', { className: 'seg' }), grid = el('div', { className: 'opts' }), btn = {}, sel = {}, note = el('p', { className: 'note' });
  for (const k in NAMES) { btn[k] = el('button', { type: 'button', onclick: () => choose(k) }, el('b', { textContent: NAMES[k] }), el('span', { textContent: HINT[k] })); seg.append(btn[k]); }
  for (const [k, label, list] of OPTS) { const s = sel[k] = el('select', { onchange: () => change(k, +s.value) }); for (const [v, t] of list) s.append(el('option', { value: v, textContent: t })); grid.append(el('label', {}, el('span', { textContent: label }), s)); }
  const fps = el('input', { type: 'checkbox', checked: !!saved.fps, onchange: () => { saved.fps = fps.checked ? 1 : 0; store(); document.getElementById('fps').hidden = !saved.fps; } }), mouse = el('input', { type: 'range', min: .3, max: 2.5, step: .1, value: saved.mouse, oninput: () => { saved.mouse = +mouse.value; store(); } }); document.getElementById('fps').hidden = !saved.fps;
  grid.append(el('label', {}, el('span', { textContent: 'Show frames per second' }), fps), el('label', {}, el('span', { textContent: 'Mouse speed' }), mouse)); const done = el('button', { className: 'main', textContent: 'Done', onclick: () => { S.hidden = true; } });
  S.append(el('div', {}, el('h2', { textContent: 'Picture settings' }), seg, grid, note, done)); S.addEventListener('keydown', e => { if (e.key === 'Escape') { S.hidden = true; e.stopPropagation(); } });
  onQuality(q => { for (const k in btn) btn[k].setAttribute('aria-pressed', saved.level === k); for (const [k, , list] of OPTS) { let b = list[0][0]; for (const [v] of list) if (Math.abs(v - q[k]) < Math.abs(b - q[k])) b = v; sel[k].value = b; } const own = Object.keys(saved.set).length; note.textContent = (saved.level === 'auto' ? `Automatic is using ${NAMES[level()]} now. ` : '') + (own ? 'You changed some single settings. Choose a level to reset them. ' : '') + (chip() ? `Graphics chip: ${chip().replace(/ANGLE \(|\)$|Direct3D.*|vs_\S+|ps_\S+|, ?D3D11.*/g, '').trim()}` : ''); });
  for (const b of document.querySelectorAll('[data-settings]')) b.addEventListener('click', () => { S.hidden = false; done.focus({ preventScroll: true }); S.scrollTop = 0; });
}
let t = 0, n = 0; export function fpsMeter(dt) { if (!saved.fps) return; t += dt; if (++n < 20) return; document.getElementById('fps').textContent = `${Math.round(n / t)} fps · ${NAMES[level()]}`; t = n = 0; }
