// The camera: draws the scene in high range (first a mirror picture of it for wet streets and water), then adds soft shading,
// light in the air, glow, sun rays, focus, speed blur and film colour.
import * as THREE from 'three';
import { renderer, canvas, V3 } from './core.js';
import { Q, onQuality, saved, store, fit, sizeOf, level, stepDown, stepUp } from './settings.js';
import { Pace } from './pace.js';
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
const flat = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(tri); quad.frustumCulled = false; flat.add(quad);
const pass = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); renderer.render(flat, eye); };
const U = { tC: { value: null }, tD: { value: null }, tH: { value: null }, tA: { value: null }, tB: { value: null }, tR: { value: null }, tS: { value: null }, px: { value: new THREE.Vector2() }, pr: { value: new THREE.Vector4() }, sun: { value: new THREE.Vector4() }, sunC: { value: new THREE.Color(1, .82, .56) }, prev: { value: new THREE.Matrix4() }, mb: { value: 0 }, dof: { value: new THREE.Vector2(5, 0) }, time: { value: 0 }, expo: { value: 1 }, bloom: { value: .55 }, th: { value: 1.05 }, lo: { value: V3(-.012, .004, .014) }, hi: { value: V3(.022, .008, -.012) }, sat: { value: 1.07 }, con: { value: .22 }, vig: { value: .22 }, gr: { value: 1 }, tV: { value: null }, tSh: { value: null }, shM: { value: new THREE.Matrix4() }, iV: { value: new THREE.Matrix4() }, sunD: { value: V3() }, sunK: { value: V3() }, haze: { value: V3(.004, .07, 0) }, lampP: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, lampK: { value: Array.from({ length: 8 }, () => V3()) }, nL: { value: 0 } };
// What the game tells the camera about the scene: its sun, the lamps close by, how thick the air is, and the height of the wet ground (null: nothing to mirror).
export const rig = { scene: null, light: null, lamps: null, haze: [.004, .07], mirror: null };
export const look = U;
const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', Z = 'uniform sampler2D tD;uniform vec4 pr;float lz(vec2 q){float d=texture2D(tD,q).x;return pr.z*pr.w/(pr.w-d*(pr.w-pr.z));}vec3 P(vec2 q){float z=lz(q);return vec3((q*2.-1.)*pr.xy*z,-z);}';
const FS = (f, defines = {}, o = {}) => new THREE.ShaderMaterial({ uniforms: U, defines, vertexShader: V, fragmentShader: 'precision highp float;varying vec2 u;' + f, depthTest: false, depthWrite: false, toneMapped: false, ...o });
const NOISE = 'float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
// half size copy: colour plus distance in the alpha channel (also read by the wet road for its reflections)
const mDown = FS(Z + 'uniform sampler2D tC;void main(){gl_FragColor=vec4(min(texture2D(tC,u).rgb,vec3(60.)),lz(u));}');
const aoCode = Z + NOISE + `uniform vec2 px;void main(){vec3 p=P(u);float z=-p.z;if(z>170.){gl_FragColor=vec4(1.);return;}
 vec3 l=P(u-vec2(px.x,0.)),r=P(u+vec2(px.x,0.)),b=P(u-vec2(0.,px.y)),t=P(u+vec2(0.,px.y));vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(b.z-p.z)<abs(t.z-p.z)?p-b:t-p;vec3 n=normalize(cross(dx,dy));
 float g=ign(gl_FragCoord.xy)*6.2831853,k=1./(z*pr.y*2.),s=0.;for(int i=0;i<N;i++){float f=(float(i)+.5)/float(N),R=min((i-(i/2)*2)==0?.65:2.8,z*.3),q=min(R*k,.24)*(.08+.92*f),a=g+float(i)*2.3999632;vec2 o=vec2(cos(a)*px.x/px.y,sin(a))*q;vec3 v=P(u+o)-p;float d=dot(v,v);s+=max(0.,dot(v,n)/sqrt(d+1e-5)-.07-.0011*z)*(1.-smoothstep(R*R*.25,R*R,d));}
 gl_FragColor=vec4(vec3(mix(clamp(1.-s*2.35/float(N),0.,1.),1.,smoothstep(90.,170.,z))),1.);}`;
let mAO = FS(aoCode, { N: 10 });
const mAOb = FS(Z + 'uniform sampler2D tA;uniform vec2 px;void main(){float z=lz(u),s=0.,w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 q=u+(vec2(float(x),float(y))+.5)*px;float k=1./(.02*z+abs(lz(q)-z));s+=texture2D(tA,q).x*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}');
const mPre = FS('uniform sampler2D tH;uniform vec2 px;uniform float th;void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i-(i/2)*2)==0?-1.:1.)*px;vec3 c=min(texture2D(tH,u+o).rgb,vec3(26.));float l=max(c.r,max(c.g,c.b)),k=1./(1.+l*.35);c*=smoothstep(th*.7,th*2.2,l);s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}');
const mBd = FS('uniform sampler2D tB;uniform vec2 px;void main(){gl_FragColor=vec4((texture2D(tB,u+px*vec2(-1.,-1.)).rgb+texture2D(tB,u+px*vec2(1.,-1.)).rgb+texture2D(tB,u+px*vec2(-1.,1.)).rgb+texture2D(tB,u+px).rgb)*.25,1.);}');
const mBu = FS('uniform sampler2D tB;uniform vec2 px;void main(){vec3 s=texture2D(tB,u).rgb*4.;s+=(texture2D(tB,u+px*vec2(1.,0.)).rgb+texture2D(tB,u-px*vec2(1.,0.)).rgb+texture2D(tB,u+px*vec2(0.,1.)).rgb+texture2D(tB,u-px*vec2(0.,1.)).rgb)*2.;s+=texture2D(tB,u+px).rgb+texture2D(tB,u-px).rgb+texture2D(tB,u+px*vec2(1.,-1.)).rgb+texture2D(tB,u+px*vec2(-1.,1.)).rgb;gl_FragColor=vec4(s/16.*.85,1.);}', {}, { blending: THREE.AdditiveBlending, transparent: true });
const mRay = FS(NOISE + 'uniform sampler2D tH,tR;uniform vec4 sun;uniform vec4 pr;void main(){vec2 d=(sun.xy-u)/12.;float j=ign(gl_FragCoord.xy);vec3 s=vec3(0.);for(int i=0;i<12;i++){vec2 q=u+d*(float(i)+j)*LEN;\n#ifdef FIRST\nvec4 c=texture2D(tH,q);float k=step(pr.w*.3,c.a)*exp(-length((q-sun.xy)*vec2(pr.x/pr.y,1.))*2.4);s+=min(c.rgb,vec3(6.))*k;\n#else\ns+=texture2D(tR,q).rgb;\n#endif\n}gl_FragColor=vec4(s/12.,1.);}', { FIRST: 1, LEN: '.28' }), mRay2 = FS(mRay.fragmentShader.replace('precision highp float;varying vec2 u;', ''), { LEN: '.9' });
// Light in the air. Along every line of sight it looks where the sun gets through (with the picture of its shadows), and adds the halo of each lamp.
const volCode = '\n#include <packing>\n' + Z + NOISE + `uniform sampler2D tSh;uniform mat4 shM,iV;uniform vec3 sunD,sunK,haze;uniform vec4 lampP[8];uniform vec3 lampK[8];uniform int nL;void main(){vec3 q=P(u);float z=-q.z,k=min(z,110.)/z,D=length(q)*k;vec3 r=normalize(q),c=vec3(0.);float j=ign(gl_FragCoord.xy),dt=D/float(N);
 #ifdef SUN
 vec3 w0=iV[3].xyz,wr=(iV*vec4(r,0.)).xyz;float s=0.,T=1.;for(int i=0;i<N;i++){vec3 w=w0+wr*dt*(float(i)+j);vec3 e=(shM*vec4(w,1.)).xyz;float l=1.;if(e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.&&e.z<1.)l=step(e.z-.002,unpackRGBAToDepth(texture2D(tSh,e.xy)));float d=haze.x*exp(-max(0.,w.y-haze.z)*haze.y);T*=exp(-d*dt);s+=l*d*T;}float m=dot(wr,sunD);c+=sunK*s*dt*(.35+.75*pow(max(0.,m),6.)+1.6*pow(max(0.,m),40.))*.32;
 #endif
 for(int i=0;i<8;i++){if(i>=nL)break;vec3 l=lampP[i].xyz;float b=dot(r,l),h=sqrt(max(0.,dot(l,l)-b*b))+.22;float g=(atan((D-b)/h)-atan(-b/h))/h;c+=lampK[i]*g*haze.x*(1.-smoothstep(.55,1.,h/lampP[i].w));}
 gl_FragColor=vec4(c,1.);}`;
let mVol = FS(volCode, { N: 12, SUN: 1 }), mVolL = FS(volCode, { N: 12 });
const mVolb = FS(Z + 'uniform sampler2D tV;uniform vec2 px;void main(){float z=lz(u),w=0.;vec3 s=vec3(0.);for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 q=u+(vec2(float(x),float(y))+.5)*px;float k=1./(.05*z+abs(lz(q)-z));s+=texture2D(tV,q).rgb*k;w+=k;}gl_FragColor=vec4(s/w,1.);}');
const compCode = Z + NOISE + `uniform sampler2D tC,tA,tB,tR;uniform vec2 px,dof;uniform vec4 sun;uniform vec3 sunC,lo,hi;uniform mat4 prev;uniform float mb,time,expo,bloom,sat,con,vig,gr;uniform sampler2D tV;
 vec3 S(vec2 q){return min(texture2D(tC,q).rgb,vec3(60.));}
 vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return a/b;}
 vec3 aces(vec3 c){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);return clamp(B*fit(A*(c*expo/.6)),0.,1.);}
 float coc(float z){return clamp(abs(z-dof.x)/max(z,.1)*dof.y,0.,1.);}
 void main(){vec3 c=S(u);float z=lz(u);
 #ifdef FILM
 if(dof.y>.001){float m=coc(z),j=ign(gl_FragCoord.xy)*6.28;vec3 s=c;float w=1.;for(int i=0;i<26;i++){float f=sqrt((float(i)+.5)/26.),a=j+float(i)*2.3999632;vec2 q=u+vec2(cos(a)*px.x/px.y,sin(a))*f*.022;float zz=lz(q),k=coc(zz);k=zz>z?min(k,m):k;float e=smoothstep(f-.25,f+.05,k);s+=S(q)*e;w+=e;}c=s/w;}
 else{vec2 e=(u-.5)*dot(u-.5,u-.5)*.0085;c.r=S(u-e).r;c.b=S(u+e).b;}
 #endif
 #ifdef BLUR
 if(mb>.01){vec4 q=prev*vec4(u*2.-1.,texture2D(tD,u).x*2.-1.,1.);vec2 v=(u-(q.xy/q.w*.5+.5))*mb;float far=smoothstep(9.,26.,z),edge=smoothstep(.27,.52,length((u-vec2(.5,.42))*vec2(1.,.8)));v*=max(far,edge);float l=length(v);if(l>.0008){v*=min(1.,.045/l);float j=ign(gl_FragCoord.xy+time*60.)-.5;vec3 s=c;for(int i=1;i<8;i++)s+=S(u+v*((float(i)+j)/7.-.5));c=s/8.;}}
 #endif
 #ifdef AO
 float ao=texture2D(tA,u).x;float lum=dot(c,vec3(.25,.6,.15));c*=mix(vec3(ao*ao*.35+ao*.65)*vec3(1.),vec3(1.),smoothstep(.9,3.5,lum)*.75);
 #endif
 #ifdef VOL
 c+=texture2D(tV,u).rgb;
 #endif
 #ifdef BLOOM
 c+=texture2D(tB,u).rgb*bloom;
 #endif
 #ifdef FILM
 c+=texture2D(tR,u).rgb*sun.z*sunC;
 #endif
 c=aces(c);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,mix(1.,sat,gr));c=mix(c,c*c*(3.-2.*c),con*gr);c+=(lo*(1.-l)*(1.-l)*l*4.+hi*l*l)*gr;
 vec2 e=(u-.5)*vec2(1.05,.95);c*=1.-vig*smoothstep(.12,.75,dot(e,e)*1.6);
 #ifdef FILM
 c+=(fract(sin(dot(floor(gl_FragCoord.xy/1.35)+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.026*(1.-l*.7);
 #endif
 c+=(ign(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(c,1.);}`;
let mOut = FS(compCode), main, half, aoA, aoB, rayA, rayB, volA, volB, glassT, mips = [], W = 0, H = 0, valid = false; const RT = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
// The mirror: a second camera below the ground looks up at the street. The road and the water read its picture.
export const mirror = { u: { mT: { value: null }, mM: { value: new THREE.Matrix4() }, mY: { value: new THREE.Vector2(0, 0) }, mW: { value: 0 } } };
export const ssr = { tS: U.tS, on: { value: 0 }, sP: { value: new THREE.Matrix4() } }; // shared with the road material
// The level names a resolution: 540 lines on Low, 720 on Medium and so on. The browser stretches the picture to the screen.
// In Automatic it may be sharper than that, up to TOP lines or the screen's own resolution, as long as the game stays fast (see pace.js).
const TOP = { low: 900, medium: 1080, high: 1440, real: 2160 }, pace = new Pace(), free = () => saved.level === 'auto' && saved.set.lines == null; let shape = 0, playing = false;
// How many of its own pixels the page draws per point: d on this screen at most. Very wide windows get fewer lines, so that they cost no more than others.
const base = () => { const d = Math.min(devicePixelRatio || 1, 2), a = innerWidth / innerHeight, wide = free() ? Math.min(1, Math.sqrt(16 / 9 / Math.max(a, 1 / a))) : 1; return [d, Q.lines ? Math.min(d, Q.lines * wide / Math.min(innerWidth, innerHeight)) : d]; };
const cap = () => { if (!free() || !Q.lines) return 1; const [d, b] = base(); return Math.max(1, Math.min(d / b, TOP[level()] / Q.lines)); }, begin = () => pace.start(saved.smooth && saved.level === 'auto' ? Math.min(cap(), Math.max(.6, fit().k || 1)) : 1);
export const size = () => Math.max(.2, base()[1] * pace.k), drawn = () => [canvas.width, canvas.height];
export function resize() {
  if (sizeOf() !== shape) { shape = sizeOf(); begin(); }
  const r = size(); renderer.setPixelRatio(r); renderer.setSize(innerWidth, innerHeight, false); W = canvas.width; H = canvas.height; valid = false; for (const t of [main, half, aoA, aoB, rayA, rayB, volA, volB, glassT, ...mips]) { t?.depthTexture?.dispose(); t?.dispose(); } main = half = aoA = aoB = rayA = rayB = volA = volB = glassT = null; mips = []; mirror.u.mY.value.y = 0; if (!Q.post) return;
  if (Q.mirror) { const k = Q.mirror > 1 ? 1.35 : 2; glassT = RT(W / k, H / k, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); mirror.u.mT.value = glassT.texture; } if (Q.vol > 1) { const k = Q.vol > 2 ? 2 : 3; volA = RT(W / k, H / k); volB = RT(W / k, H / k); }
  main = RT(W, H, { depthBuffer: true, samples: Q.msaa, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) }); half = RT(W / 2, H / 2); if (Q.ao) { const k = Q.ao > 1 ? 1.35 : 2; aoA = RT(W / k, H / k, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); aoB = RT(W / k, H / k, { type: THREE.UnsignedByteType }); } if (Q.bloom) for (let i = 0, w = W / 4, h = H / 4; i < 6 && h > 6; i++, w /= 2, h /= 2) mips.push(RT(w, h)); if (Q.film) { rayA = RT(W / 4, H / 4); rayB = RT(W / 4, H / 4); }
}
onQuality(() => { begin(); mAO.dispose(); mAO = FS(aoCode, { N: Q.ao > 1 ? 18 : 10 }); mOut.dispose(); const d = {}; if (Q.ao) d.AO = 1; if (Q.bloom) d.BLOOM = 1; if (Q.film) d.FILM = 1; if (Q.mblur) d.BLUR = 1; if (Q.vol > 1) d.VOL = 1; U.gr.value = Q.grade ? 1 : 0; for (const m of [mVol, mVolL]) m.dispose(); const vn = Q.vol > 2 ? 22 : 12; mVol = FS(volCode, { N: vn, SUN: 1 }); mVolL = FS(volCode, { N: vn }); renderer.toneMapping = Q.grade ? THREE.CustomToneMapping : THREE.ACESFilmicToneMapping; mOut = FS(compCode, d); if (canvas) resize(); });
// Seen from the mirror camera nothing below the ground may hide the street, so its near plane is laid onto the ground.
const mc = new THREE.PerspectiveCamera(), pl = new THREE.Plane(), cp4 = new THREE.Vector4(), q4 = new THREE.Vector4(), tg = V3(), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
function reflect(scene, cam) {
  const y = rig.mirror, m = mirror.u; m.mY.value.y = 0; if (!glassT || y == null || rig.scene !== scene) return; const e = cam.matrixWorld.elements, cx = e[12], cy = e[13], cz = e[14]; if (cy < y + .15) return;
  mc.position.set(cx, 2 * y - cy, cz); mc.up.set(e[4], -e[5], e[6]); tg.set(cx - e[8], 2 * y - (cy - e[9]), cz - e[10]); mc.lookAt(tg); mc.near = cam.near; mc.far = cam.far; mc.updateMatrixWorld(); mc.projectionMatrix.copy(cam.projectionMatrix); m.mM.value.copy(bias).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
  pl.normal.set(0, 1, 0); pl.constant = -y; pl.applyMatrix4(mc.matrixWorldInverse); cp4.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const P = mc.projectionMatrix.elements; q4.set((Math.sign(cp4.x) + P[8]) / P[0], (Math.sign(cp4.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); cp4.multiplyScalar(2 / cp4.dot(q4)); P[2] = cp4.x; P[6] = cp4.y; P[10] = cp4.z + 1 - .003; P[14] = cp4.w; mc.projectionMatrixInverse.copy(mc.projectionMatrix).invert();
  const a = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; for (const o of rig.hide ?? []) o.visible = false; m.mT.value = null; renderer.setRenderTarget(glassT); renderer.render(scene, mc); m.mT.value = glassT.texture; for (const o of rig.hide ?? []) o.visible = true; renderer.shadowMap.autoUpdate = a; m.mY.value.set(y, 1);
}
// light in the air, in a small picture of its own
const vc = V3(); function air(scene, cam) {
  U.tV.value = null; if (!volA) return; const on = rig.scene === scene, l = on ? rig.light : null, sh = l?.castShadow && l.shadow.map?.texture; U.iV.value.copy(cam.matrixWorld); U.haze.value.set(on ? rig.haze[0] : 0, rig.haze[1], (rig.ground ?? 0)); let n = 0;
  if (on && rig.lamps) for (const q of rig.lamps) { if (n >= 8) break; vc.copy(q.p).applyMatrix4(cam.matrixWorldInverse); if (vc.z > 25) continue; U.lampP.value[n].set(vc.x, vc.y, vc.z, q.r ?? 16); vcol.set(q.c ?? 0xffc78a); U.lampK.value[n].set(vcol.r, vcol.g, vcol.b).multiplyScalar((q.i ?? 30) * .34 * (q.f ?? 1)); n++; } U.nL.value = n;
  if (sh) { U.tSh.value = sh; U.shM.value.copy(l.shadow.matrix); U.sunD.value.copy(l.position).sub(l.target.position).normalize(); U.sunK.value.set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity); }
  U.px.value.set(1 / volA.width, 1 / volA.height); pass(sh ? mVol : mVolL, volA); U.tV.value = volA.texture; pass(mVolb, volB); U.tV.value = volB.texture;
} const vcol = new THREE.Color();
const VP = new THREE.Matrix4(), last = new THREE.Matrix4(), sv = V3(); let lastCam = null;
export function draw(scene, cam, { sun = null, dof = null, blur = 0, dt = .016 } = {}) {
  if (window.__skip) return; stats.shown++; ssr.on.value = 0; U.time.value = (U.time.value + dt) % 64; if (!Q.post || !main) { renderer.setRenderTarget(null); renderer.toneMappingExposure = U.expo.value; renderer.render(scene, cam); return; }
  cam.updateMatrixWorld(); const th = Math.tan(cam.fov * Math.PI / 360) / (cam.zoom || 1); U.pr.value.set(th * cam.aspect, th, cam.near, cam.far); VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  reflect(scene, cam); if (Q.ssr && valid && lastCam === cam && !mirror.u.mY.value.y) { ssr.on.value = 1; U.tS.value = half.texture; ssr.sP.value.copy(cam.projectionMatrix); }
  renderer.setRenderTarget(main); renderer.render(scene, cam); ssr.on.value = 0; const sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  U.tC.value = main.texture; U.tD.value = main.depthTexture; pass(mDown, half); U.tH.value = half.texture; valid = true;
  if (Q.ao) { U.px.value.set(1 / aoA.width, 1 / aoA.height); pass(mAO, aoA); U.tA.value = aoA.texture; pass(mAOb, aoB); U.tA.value = aoB.texture; }
  air(scene, cam);
  if (mips.length) { U.px.value.set(1 / half.width, 1 / half.height); pass(mPre, mips[0]); for (let i = 1; i < mips.length; i++) { U.px.value.set(1 / mips[i - 1].width, 1 / mips[i - 1].height).multiplyScalar(1); U.tB.value = mips[i - 1].texture; pass(mBd, mips[i]); } const ac = renderer.autoClear; renderer.autoClear = false; for (let i = mips.length - 1; i > 0; i--) { U.px.value.set(1 / mips[i].width, 1 / mips[i].height); U.tB.value = mips[i].texture; pass(mBu, mips[i - 1]); } renderer.autoClear = ac; U.tB.value = mips[0].texture; }
  if (Q.film) { U.sun.value.z = 0; if (sun) { sv.copy(sun).multiplyScalar(1000).add(cam.position).applyMatrix4(VP); const f = cam.getWorldDirection(V3()).dot(sun); if (f > .15) { U.sun.value.set(sv.x * .5 + .5, sv.y * .5 + .5, Math.min(1, (f - .15) * 1.6) * .55, 0); pass(mRay, rayA); U.tR.value = rayA.texture; pass(mRay2, rayB); U.tR.value = rayB.texture; } } U.dof.value.set(dof ? dof[0] : 5, dof ? dof[1] : 0); }
  U.mb.value = Q.mblur && lastCam === cam ? blur : 0; U.prev.value.multiplyMatrices(last, sm.copy(VP).invert()); last.copy(VP); lastCam = cam; U.px.value.set(1 / W, 1 / H); pass(mOut, null); renderer.shadowMap.autoUpdate = sh;
}
const sm = new THREE.Matrix4(); export const cut = () => { valid = false; lastCam = null; }; // call when the camera jumps

// Keeps the game fast on every screen: first the resolution goes up or down, then (in Automatic only) the level.
export const stats = { ms: 16, shown: 0 };
export function tune(dt, busy = 0, play = false) {
  stats.ms += (dt * 1000 - stats.ms) * .06; if (!saved.smooth) { if (pace.k !== 1) { pace.start(1); resize(); } return; } if (play !== playing) { playing = play; if (play) { const k = pace.k; begin(); if (pace.k !== k) resize(); } }
  const r = pace.frame(dt * 1000, busy, { auto: saved.level === 'auto', cap: cap(), play, lowest: level() === 'low' }); if (r === 'down') stepDown(); else if (r === 'up') stepUp(); else if (r) { resize(); if (play && saved.level === 'auto') { fit().k = +r.toFixed(3); store(); } }
}
// Builds the programs for everything in a scene ahead of time. Otherwise the game would halt the first time a new thing appears.
export async function prepare(scene, cam) {
  renderer.setRenderTarget(Q.post && main ? main : null); const p = renderer.compileAsync(scene, cam); renderer.setRenderTarget(null); await Promise.race([p, new Promise(r => setTimeout(r, 15000))]);
  const T = new Set(); scene.traverse(o => { for (const m of [o.material ?? []].flat()) for (const k of ['map', 'emissiveMap', 'roughnessMap', 'normalMap']) if (m[k]?.isTexture && m[k].image) T.add(m[k]); }); let t = performance.now(); for (const x of T) { renderer.initTexture(x); if (performance.now() - t > 30) { await new Promise(r => setTimeout(r, 0)); t = performance.now(); } }
  // Some graphics drivers finish a program only when it is used, so everything is drawn once, hidden things too, into a tiny corner.
  const was = []; scene.traverse(o => { if (o.isLight) return; was.push(o, o.visible, o.frustumCulled); o.visible = true; o.frustumCulled = false; }); const rt = Q.post && main ? main : null; renderer.setRenderTarget(rt); if (rt) rt.viewport.set(0, 0, 32, 18); else renderer.setViewport(0, 0, 32 / renderer.getPixelRatio(), 18 / renderer.getPixelRatio()); renderer.setRenderTarget(rt); renderer.render(scene, cam); if (rt) rt.viewport.set(0, 0, W, H); else renderer.setViewport(0, 0, innerWidth, innerHeight); renderer.setRenderTarget(null); for (let i = 0; i < was.length; i += 3) { was[i].visible = was[i + 1]; was[i].frustumCulled = was[i + 2]; }
}
