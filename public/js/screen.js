// The page is made for screens of up to 1920 × 1080 points. On a bigger window everything on it (text, buttons, maps) grows with the window,
// so it is as easy to read and to hit as on a laptop. Smaller windows have their own rules in style.css.
export let ui = 1;
const fitPage = () => { ui = Math.max(1, Math.min(innerWidth / 1920, innerHeight / 1080)); if (ui < 1.04) ui = 1; const r = document.documentElement.style; document.body.style.zoom = ui === 1 ? '' : ui; r.setProperty('--vw', innerWidth / 100 / ui + 'px'); r.setProperty('--vh', innerHeight / 100 / ui + 'px'); };
fitPage(); addEventListener('resize', fitPage);
// Where the pointer is on a map, in the map's own points, and how many pixels a map needs per point to be sharp.
export const spot = (c, e) => { const r = c.getBoundingClientRect(), k = r.width / c.clientWidth || 1; return [(e.clientX - r.x) / k, (e.clientY - r.y) / k]; };
export const dots = () => Math.min(3, Math.min(2, devicePixelRatio || 1) * ui);
