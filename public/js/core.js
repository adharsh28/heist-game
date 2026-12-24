// Renderer, shared textures, sky and small helpers.
import * as THREE from 'three';
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const ease = t => t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2;
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); }
export const fbm = (x, y, o = 4) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s; };

export const canvas = document.getElementById('c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__TEST });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x000000);
{ const r = renderer.render.bind(renderer); renderer.render = (...a) => { if (!window.__skip) r(...a); }; }

// Adaptive resolution keeps the game smooth on laptops without a graphics card.
export const quality = { scale: Math.min(devicePixelRatio || 1, 1.5), acc: 0, n: 0, auto: true };
export function resize() { renderer.setPixelRatio(quality.scale); renderer.setSize(innerWidth, innerHeight, false); }
export function tuneQuality(dt) {
  if (!quality.auto) return;
  quality.acc += dt; quality.n++;
  if (quality.n < 45) return;
  const ms = quality.acc / quality.n * 1000; quality.acc = quality.n = 0;
  const max = Math.min(devicePixelRatio || 1, 1.5);
  if (ms > 27 && quality.scale > .5) { quality.scale = Math.max(.5, quality.scale * .84); resize(); if (quality.scale < .62 && renderer.shadowMap.type !== THREE.PCFShadowMap) renderer.shadowMap.type = THREE.PCFShadowMap; }
  else if (ms < 17.5 && quality.scale < max) { quality.scale = Math.min(max, quality.scale * 1.06); resize(); }
}

export const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
export const tex = (c, o = {}) => { const t = new THREE.CanvasTexture(c); t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = o.aniso ?? 8; if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); } return t; };
export const grain = (g, w, h, amt, seed = 1) => { const d = g.getImageData(0, 0, w, h), r = rng(seed); for (let i = 0; i < d.data.length; i += 4) { const n = (r() - .5) * amt; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } g.putImageData(d, 0, 0); };
export const std = o => new THREE.MeshStandardMaterial(o);

/* 3 pm sky: sun fairly high, warm light, broken cumulus. Painted once, then reused as background and reflections. */
export const SUN = V3(.66, .56, .5).normalize();
let skyCache;
export function makeSky() {
  if (skyCache) return skyCache;
  const rt = new THREE.WebGLRenderTarget(2048, 1024, { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace });
  const m = new THREE.ShaderMaterial({
    uniforms: { sun: { value: SUN } }, depthTest: false,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform vec3 sun;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float f(vec2 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
    void main(){float ph=(u.x-.5)*6.2831853,th=(u.y-.5)*3.14159265;vec3 d=vec3(cos(th)*cos(ph),sin(th),cos(th)*sin(ph));
      float y=max(d.y,0.);float sd=max(dot(d,sun),0.);
      vec3 zen=vec3(.085,.2,.48),hor=vec3(.60,.70,.80);
      vec3 c=mix(hor,zen,1.-pow(1.-y,2.6));
      c+=vec3(1.,.72,.42)*(.16*pow(sd,6.)+.5*pow(sd,60.))+vec3(1.,.95,.85)*smoothstep(.9994,.9998,sd)*40.;
      if(d.y>.015){vec2 p=d.xz/(d.y+.12)*1.25+vec2(3.1,7.7);float q=f(p+f(p*.7)*.6);float cov=smoothstep(.50,.72,q);
        vec2 l=normalize(sun.xz)*.09;float q2=f(p+l+f((p+l)*.7)*.6);float lit=clamp(.62+(q-q2)*3.2,0.,1.);
        vec3 cl=mix(vec3(.50,.56,.66),vec3(1.25,1.17,1.05),lit);cl+=vec3(1.,.8,.55)*pow(sd,10.)*.6;
        c=mix(c,cl,cov*smoothstep(.015,.16,d.y)*.92);}
      if(d.y<0.){c=mix(hor,vec3(.17,.155,.11),smoothstep(0.,-.09,d.y));}
      gl_FragColor=vec4(c,1.);}` });
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m));
  const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  renderer.setRenderTarget(rt); renderer.render(s, new THREE.Camera()); renderer.setRenderTarget(null);
  const t = rt.texture; t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter;
  const p = new THREE.PMREMGenerator(renderer), env = p.fromEquirectangular(t).texture; p.dispose();
  renderer.toneMapping = tm;
  return skyCache = { bg: t, env };
}
export const HAZE = new THREE.Color(.60, .69, .775);

export function daylight(scene, { fog = .00115, shadow = 46, map = 2048, env = .62, sun = 3.5 } = {}) {
  const { bg, env: e } = makeSky();
  scene.background = bg; scene.environment = e; scene.environmentIntensity = env; scene.backgroundIntensity = .95;
  if (fog) scene.fog = new THREE.FogExp2(HAZE, fog);
  const l = new THREE.DirectionalLight(0xffe9c9, sun);
  l.castShadow = true; l.shadow.mapSize.set(map, map); l.shadow.bias = -.0004; l.shadow.normalBias = .035; l.shadow.radius = 2.2;
  const c = l.shadow.camera; c.left = c.bottom = -shadow; c.right = c.top = shadow; c.near = 1; c.far = 260;
  scene.add(l, l.target);
  l.follow = p => { const g = shadow * 2 / map * 4; l.target.position.set(Math.round(p.x / g) * g, p.y, Math.round(p.z / g) * g); l.position.copy(l.target.position).addScaledVector(SUN, 130); };
  l.follow(V3());
  return l;
}
export const fetchBin = async (u, on) => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); if (!r.body) { const b = await r.arrayBuffer(); on?.(b.byteLength); return b; } const rd = r.body.getReader(), a = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; a.push(value); n += value.length; on?.(value.length); } const o = new Uint8Array(n); let k = 0; for (const x of a) { o.set(x, k); k += x.length; } return o.buffer; };
