// Renderer, shared textures, sky and small helpers.
import * as THREE from 'three';
import { detect, onQuality, saved, Q } from './settings.js';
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
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: saved.level === 'low' && !!saved.set.msaa, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__TEST });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x000000);
{ const r = renderer.render.bind(renderer); renderer.render = (...a) => { if (!window.__skip) r(...a); }; }

detect(renderer);
// Two sun shadows work as a pair: a sharp one near the player and a wide one for the rest of the street. The first two
// lights of a scene are blended by distance when their shadow strength is 3 (near) and 4 (far).
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]+;/, `
  { float si = directionalLightShadow.shadowIntensity, sf = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, si > 1.5 ? 1. : si, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
  #if UNROLLED_LOOP_INDEX == 0
   if ( si > 2.5 ) { vec2 pq = abs( vDirectionalShadowCoord[ 0 ].xy / vDirectionalShadowCoord[ 0 ].w - .5 ); pairK = 1. - smoothstep( .40, .49, max( pq.x, pq.y ) ); sf *= pairK; }
  #elif UNROLLED_LOOP_INDEX == 1
   if ( si > 3.5 ) sf *= 1. - pairK;
  #endif
  directLight.color *= sf; }`).replace('DirectionalLight directionalLight;', 'DirectionalLight directionalLight; float pairK = 1.;');

// On Low the picture goes straight to the screen, so the film colours are part of the tone curve there.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 color ) { vec3 c = ACESFilmicToneMapping( color ); float l = dot( c, vec3( .3, .59, .11 ) ); c = max( vec3( 0. ), mix( vec3( l ), c, 1.06 ) ); c = mix( c, c * c * ( 3. - 2. * c ), .24 ); return clamp( c * mix( vec3( .93, 1., 1.09 ), vec3( 1.04, 1., .95 ), smoothstep( .0, .5, l ) ), 0., 1. ); }');
export const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
export const tex = (c, o = {}) => { const t = new THREE.CanvasTexture(c); t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = Q.lite ? 2 : o.aniso ?? 8; if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); } return t; };
export const grain = (g, w, h, amt, seed = 1) => { const d = g.getImageData(0, 0, w, h), r = rng(seed); for (let i = 0; i < d.data.length; i += 4) { const n = (r() - .5) * amt; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } g.putImageData(d, 0, 0); };
export const std = o => new THREE.MeshStandardMaterial(o);

/* The sky is painted once, then reused as background and as light in every reflection. */
export const SUN = V3(.66, .56, .5).normalize(), MOON = V3(.60, .47, .64).normalize(), DAWN = V3(-.95, .05, -.30).normalize(), DAWNLIGHT = V3(-.86, .36, -.36).normalize(), OVERCAST = V3(-.72, .66, .22).normalize(), DUSK = V3(.886, .085, -.45).normalize(), DUSKLIGHT = V3(.83, .36, -.43).normalize();
const GLSKY = `varying vec2 u;uniform vec3 sun;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float f(vec2 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
    void main(){float ph=(u.x-.5)*6.2831853,th=(u.y-.5)*3.14159265;vec3 d=vec3(cos(th)*cos(ph),sin(th),cos(th)*sin(ph));float y=max(d.y,0.);float sd=max(dot(d,sun),0.);vec3 c;`;
const bakes = []; export const rebake = () => bakes.forEach(f => f()); // after a restart of the graphics driver, everything that was painted on the graphics chip is gone
function bakeSky(code, sun) {
  const rt = new THREE.WebGLRenderTarget(Q.lite ? 1280 : 2048, Q.lite ? 640 : 1024, { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace }), m = new THREE.ShaderMaterial({ uniforms: { sun: { value: sun } }, depthTest: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: GLSKY + code + 'gl_FragColor=vec4(c,1.);}' });
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); const flat = f => { const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; const r = f(); renderer.toneMapping = tm; return r; }, eye = new THREE.Camera(), paint = () => flat(() => { renderer.setRenderTarget(rt); renderer.render(s, eye); renderer.setRenderTarget(null); }); paint();
  const t = rt.texture; t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; let env; const light = () => flat(() => { const p = new THREE.PMREMGenerator(renderer), e = p.fromEquirectangular(t).texture; p.dispose(); return e; }); bakes.push(() => { paint(); env = null; }); return { bg: t, get env() { return env ??= light(); } }; // the light in reflections is only made when a level needs it
}
let skyCache, nightCache, dawnCache, rainCache;
/* 3 pm: sun fairly high, warm light, broken cumulus. */
export const makeSky = () => skyCache ??= bakeSky(`
      vec3 zen=vec3(.085,.2,.48),hor=vec3(.60,.70,.80);
      c=mix(hor,zen,1.-pow(1.-y,2.6));
      c+=vec3(1.,.72,.42)*(.16*pow(sd,6.)+.5*pow(sd,60.))+vec3(1.,.95,.85)*smoothstep(.9994,.9998,sd)*40.;
      if(d.y>.015){vec2 p=d.xz/(d.y+.12)*1.25+vec2(3.1,7.7);float q=f(p+f(p*.7)*.6);float cov=smoothstep(.50,.72,q);
        vec2 l=normalize(sun.xz)*.09;float q2=f(p+l+f((p+l)*.7)*.6);float lit=clamp(.62+(q-q2)*3.2,0.,1.);
        vec3 cl=mix(vec3(.50,.56,.66),vec3(1.25,1.17,1.05),lit);cl+=vec3(1.,.8,.55)*pow(sd,10.)*.6;
        c=mix(c,cl,cov*smoothstep(.015,.16,d.y)*.92);}
      if(d.y<0.){c=mix(hor,vec3(.17,.155,.11),smoothstep(0.,-.09,d.y));}`, SUN);
/* Winter night: a bright moon, stars, thin cloud with a silver edge. */
export const makeNight = () => nightCache ??= bakeSky(`
      vec3 zen=vec3(.012,.024,.066),hor=vec3(.062,.098,.17);
      c=mix(hor,zen,1.-pow(1.-y,3.2));
      for(int k=0;k<2;k++){float g=k==0?230.:420.;vec2 a=vec2(ph*cos(th),th)*g/6.2831853*2.,i=floor(a),q=fract(a)-.5;float r=h(i+float(k)*17.);if(r>.93){vec2 o=(vec2(h(i+3.1),h(i+7.7))-.5)*.6;float b=smoothstep(.22,.0,length(q-o))*pow((r-.93)/.07,3.);c+=mix(vec3(1.,.86,.7),vec3(.72,.85,1.),h(i+9.))*b*(k==0?1.5:.6)*smoothstep(.02,.3,d.y);}}
      float disc=smoothstep(.99955,.99968,sd);c+=vec3(.42,.52,.70)*(.10*pow(sd,8.)+.35*pow(sd,90.)+.9*pow(sd,1400.));
      vec2 mp=(d.xz-sun.xz)*46.;c=mix(c,vec3(5.6,5.7,5.4)*(.62+.5*f(mp+4.)),disc);
      if(d.y>.01){vec2 p=d.xz/(d.y+.16)*1.1+vec2(9.1,2.3);float q=f(p+f(p*.7)*.7);float cov=smoothstep(.54,.80,q)*smoothstep(.01,.2,d.y);vec3 cl=mix(vec3(.040,.056,.094),vec3(.34,.40,.52),pow(sd,5.)*.9+.12);c=mix(c,cl,cov*.8);}
      if(d.y<0.){c=mix(hor,vec3(.055,.072,.105),smoothstep(0.,-.12,d.y));}`, MOON);
/* The hour before sunrise over the sea: an orange edge in the east, the last stars in the west, cloud lit from below. */
export const makeDawn = () => dawnCache ??= bakeSky(`
      vec3 zen=vec3(.022,.046,.125),hor=vec3(.150,.165,.245);float az=max(dot(normalize(d.xz),normalize(sun.xz)),0.);
      c=mix(hor,zen,1.-pow(1.-y,2.7));
      c+=vec3(1.,.36,.13)*(.62*pow(az,3.)*exp(-y*9.)+.55*pow(az,14.)*exp(-y*15.))+vec3(.62,.24,.30)*.30*pow(az,1.6)*exp(-y*4.2);
      for(int k=0;k<2;k++){float g=k==0?210.:390.;vec2 a=vec2(ph*cos(th),th)*g/6.2831853*2.,i=floor(a),q=fract(a)-.5;float r=h(i+float(k)*17.);if(r>.95){vec2 o=(vec2(h(i+3.1),h(i+7.7))-.5)*.6;c+=vec3(.75,.85,1.)*smoothstep(.2,.0,length(q-o))*pow((r-.95)/.05,3.)*.55*smoothstep(.12,.6,d.y)*(1.-az*.8);}}
      if(d.y>.005){vec2 p=d.xz/(d.y+.10)*.8+vec2(4.3,1.9);float q=f(p*vec2(1.,1.9)+f(p*.6)*.8);float cov=smoothstep(.50,.76,q)*smoothstep(.005,.10,d.y);vec3 cl=mix(vec3(.075,.085,.135),vec3(1.05,.40,.24),pow(az,2.2)*exp(-y*2.4)*.85);cl+=vec3(.16,.10,.12)*(1.-y)*.4;c=mix(c,cl,cov*.78);}
      if(d.y<0.){c=mix(hor+vec3(.35,.14,.06)*pow(az,4.)*.5,vec3(.030,.044,.070),smoothstep(0.,-.10,d.y));}`, DAWN);
/* A wet evening in a big city: low cloud without a gap, lit from below by a million lamps. */
export const makeRain = () => rainCache ??= bakeSky(`
      vec3 zen=vec3(.030,.036,.056),hor=vec3(.215,.135,.088);
      c=mix(hor,zen,1.-pow(1.-y,3.4));
      if(d.y>.004){vec2 p=d.xz/(d.y+.14)*.9+vec2(2.7,5.1);float q=f(p+f(p*.6)*.9),r=f(p*2.3+f(p)*.5);vec3 cl=mix(vec3(.020,.026,.044),vec3(.150,.098,.078),smoothstep(.34,.70,q)*(.45+.55*r));cl+=vec3(.20,.105,.055)*exp(-y*5.)*smoothstep(.3,.7,r);c=mix(c,cl,smoothstep(.004,.12,d.y)*.86);}
      if(d.y<0.){c=mix(hor,vec3(.034,.032,.036),smoothstep(0.,-.10,d.y));}`, OVERCAST);
/* Sunset over the Gulf: dust in the air, a big low sun, high thin cloud on fire. */
let duskCache = null; export const makeDusk = () => duskCache ??= bakeSky(`
      vec3 zen=vec3(.060,.125,.300),hor=vec3(.560,.420,.350);float az=max(dot(normalize(d.xz),normalize(sun.xz)),0.);
      c=mix(hor,zen,1.-pow(1.-y,2.5));c=mix(c,vec3(.30,.26,.36),exp(-y*7.)*(1.-az)*.55);
      c+=vec3(1.,.42,.12)*(.75*pow(az,2.6)*exp(-y*6.5)+.7*pow(az,16.)*exp(-y*9.))+vec3(.75,.26,.26)*.24*pow(az,1.3)*exp(-y*3.4);
      c+=vec3(1.,.62,.28)*(.5*pow(sd,40.)+.9*pow(sd,420.))+vec3(1.,.80,.50)*smoothstep(.99925,.9996,sd)*22.;
      if(d.y>.004){vec2 p=d.xz/(d.y+.09)*.62+vec2(1.7,6.3);float q=f(p*vec2(1.,2.3)+f(p*.7)*.9);float cov=smoothstep(.52,.80,q)*smoothstep(.004,.12,d.y);vec3 cl=mix(vec3(.30,.25,.36),vec3(1.35,.62,.30),pow(az,1.5)*exp(-y*1.6)*.9+.08);c=mix(c,cl,cov*.62);}
      if(d.y<0.){c=mix(hor+vec3(.40,.16,.05)*pow(az,4.)*.6,vec3(.200,.150,.105),smoothstep(0.,-.10,d.y));}`, DUSK);
export const HAZE = new THREE.Color(.60, .69, .775);

export function sunPair(scene, { color = 0xffe9c9, power = 3.5, shadow = 46, far = 0, dir = SUN, sky = null, hemi = [0xb9cff0, 0x8a7a62, 2.1], fog = null } = {}) {
  const l = new THREE.DirectionalLight(color, power), box = (q, r, z) => { const c = q.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = z; c.updateProjectionMatrix(); }; l.shadow.bias = -.0004; l.shadow.normalBias = .035; box(l, shadow, 260); scene.add(l, l.target); let w = null, k = 0;
  if (far) { w = l.wide = new THREE.DirectionalLight(color, power); w.shadow.bias = -.0011; w.shadow.normalBias = .16; box(w, far, 620); w.shadow.autoUpdate = false; scene.add(w, w.target); }
  // Low has no light from the sky picture. One soft light from above and below takes its place.
  const h = l.hemi = new THREE.HemisphereLight(hemi[0], hemi[1], hemi[2]); h.full = hemi[2]; scene.add(h);
  const map = (q, n) => { if (q.shadow.mapSize.x !== n) { q.shadow.mapSize.set(n, n); q.shadow.map?.dispose(); q.shadow.map = null; } };
  l.off = onQuality(q => { h.intensity = q.lite || !q.sky ? h.full : 0; /* the better levels only use it for rooms with lamps */ if (sky) { scene.environment = q.lite || !q.sky ? null : sky().env; scene.background = q.sky || !scene.fog ? sky().bg : scene.fog.color; } if (fog && scene.fog) scene.fog.density = fog[q.lite ? 1 : 0]; l.castShadow = q.shadows > 0; map(l, [512, 1024, 2048, 4096][q.shadows]); const on = !!w && q.shadows > 1; if (w) { w.visible = w.castShadow = on; map(w, q.shadows > 2 ? 4096 : 2048); w.shadow.needsUpdate = true; w.shadow.intensity = 4; } l.shadow.intensity = on ? 3 : 1; });
  const put = (q, r, d, p) => { const g = r * 2 / q.shadow.mapSize.x * 4; q.target.position.set(Math.round(p.x / g) * g, p.y, Math.round(p.z / g) * g); q.position.copy(q.target.position).addScaledVector(dir, d); };
  l.follow = p => { put(l, shadow, 130, p); if (w?.visible) { w.intensity = l.intensity; if (k++ % 4 === 0) { put(w, far, 330, p); w.updateMatrixWorld(); w.target.updateMatrixWorld(); w.shadow.needsUpdate = true; } } }; l.follow(V3()); return l;
}
export function daylight(scene, { fog = .00115, shadow = 46, env = .62, sun = 3.5, far = 0 } = {}) {
  scene.background = makeSky().bg; scene.environmentIntensity = env; scene.backgroundIntensity = .95; if (fog) scene.fog = new THREE.FogExp2(HAZE, fog);
  return sunPair(scene, { power: sun, shadow, far, sky: makeSky, fog: fog && [fog, fog * 2.2] });
}
export const fetchBin = async (u, on) => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); if (!r.body) { const b = await r.arrayBuffer(); on?.(b.byteLength); return b; } const rd = r.body.getReader(), a = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; a.push(value); n += value.length; on?.(value.length); } const o = new Uint8Array(n); let k = 0; for (const x of a) { o.set(x, k); k += x.length; } return o.buffer; };
export function moonlight(scene, { fog = .00052, shadow = 46, env = 1.5, moon = 1.9, far = 170 } = {}) {
  scene.background = makeNight().bg; scene.environmentIntensity = env; scene.backgroundIntensity = 1; scene.fog = new THREE.FogExp2(new THREE.Color(.040, .062, .108), fog);
  return sunPair(scene, { color: 0xb9ccff, power: moon, shadow, far, dir: MOON, sky: makeNight, hemi: [0x3a5688, 0x2a3346, 1.5], fog: [fog, fog * 2.4] });
}
export function rainlight(scene, { fog = .00062, shadow = 46, env = 1.3, sun = .8, far = 0 } = {}) {
  scene.background = makeRain().bg; scene.environmentIntensity = env; scene.backgroundIntensity = 1; scene.fog = new THREE.FogExp2(new THREE.Color(.118, .088, .078), fog);
  return sunPair(scene, { color: 0xb4c0dc, power: sun, shadow, far, dir: OVERCAST, sky: makeRain, hemi: [0x6a7290, 0x54463e, 1.95], fog: [fog, fog * 2.1] });
}
export function dusklight(scene, { fog = .00021, shadow = 46, env = 1, sun = 3, far = 170 } = {}) {
  scene.background = makeDusk().bg; scene.environmentIntensity = env; scene.backgroundIntensity = 1; scene.fog = new THREE.FogExp2(new THREE.Color(.530, .385, .305), fog);
  return sunPair(scene, { color: 0xffb77a, power: sun, shadow, far, dir: DUSKLIGHT, sky: makeDusk, hemi: [0x93a4d0, 0x9c7650, 1.9], fog: [fog, fog * 1.8] });
}
export function dawnlight(scene, { fog = .00034, shadow = 46, env = 1.25, sun = 1.5, far = 170 } = {}) {
  scene.background = makeDawn().bg; scene.environmentIntensity = env; scene.backgroundIntensity = 1; scene.fog = new THREE.FogExp2(new THREE.Color(.098, .108, .165), fog);
  return sunPair(scene, { color: 0xffb48c, power: sun, shadow, far, dir: DAWNLIGHT, sky: makeDawn, hemi: [0x6684c0, 0x46424c, 1.7], fog: [fog, fog * 2.2] });
}
