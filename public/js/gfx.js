// The camera: draws the scene in high range, then adds soft shading, glow, sun rays, focus, speed blur and film colour.
import * as THREE from 'three';
import { renderer, canvas, V3 } from './core.js';
import { Q, onQuality, saved, stepDown } from './settings.js';
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
const flat = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(tri); quad.frustumCulled = false; flat.add(quad);
const pass = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); renderer.render(flat, eye); };
const U = { tC: { value: null }, tD: { value: null }, tH: { value: null }, tA: { value: null }, tB: { value: null }, tR: { value: null }, tS: { value: null }, px: { value: new THREE.Vector2() }, pr: { value: new THREE.Vector4() }, sun: { value: new THREE.Vector4() }, sunC: { value: new THREE.Color(1, .82, .56) }, prev: { value: new THREE.Matrix4() }, mb: { value: 0 }, dof: { value: new THREE.Vector2(5, 0) }, time: { value: 0 }, expo: { value: 1 }, bloom: { value: .55 }, th: { value: 1.05 }, lo: { value: V3(-.012, .004, .014) }, hi: { value: V3(.022, .008, -.012) }, sat: { value: 1.07 }, con: { value: .22 }, vig: { value: .22 } };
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
const compCode = Z + NOISE + `uniform sampler2D tC,tA,tB,tR;uniform vec2 px,dof;uniform vec4 sun;uniform vec3 sunC,lo,hi;uniform mat4 prev;uniform float mb,time,expo,bloom,sat,con,vig;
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
 #ifdef BLOOM
 c+=texture2D(tB,u).rgb*bloom;
 #endif
 #ifdef FILM
 c+=texture2D(tR,u).rgb*sun.z*sunC;
 #endif
 c=aces(c);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),con);c+=lo*(1.-l)*(1.-l)*l*4.+hi*l*l;
 vec2 e=(u-.5)*vec2(1.05,.95);c*=1.-vig*smoothstep(.12,.75,dot(e,e)*1.6);
 #ifdef FILM
 c+=(fract(sin(dot(floor(gl_FragCoord.xy/1.35)+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.026*(1.-l*.7);
 #endif
 c+=(ign(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(c,1.);}`;
let mOut = FS(compCode), main, half, aoA, aoB, rayA, rayB, mips = [], W = 0, H = 0, valid = false; const RT = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
export const ssr = { tS: U.tS, on: { value: 0 }, sP: { value: new THREE.Matrix4() } }; // shared with the road material
// The level names a resolution: 540 lines on Low, 720 on Medium and so on. The browser stretches the picture to the screen.
let dyn = 1; export const size = () => { const d = Math.min(devicePixelRatio || 1, 2); return Math.max(.2, (Q.lines ? Math.min(d, Q.lines / Math.min(innerWidth, innerHeight)) : d) * dyn); }, drawn = () => [canvas.width, canvas.height];
export function resize() {
  const r = size(); renderer.setPixelRatio(r); renderer.setSize(innerWidth, innerHeight, false); W = canvas.width; H = canvas.height; valid = false; for (const t of [main, half, aoA, aoB, rayA, rayB, ...mips]) { t?.depthTexture?.dispose(); t?.dispose(); } main = half = aoA = aoB = rayA = rayB = null; mips = []; if (!Q.post) return;
  main = RT(W, H, { depthBuffer: true, samples: Q.msaa, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) }); half = RT(W / 2, H / 2); if (Q.ao) { const k = Q.ao > 1 ? 1.35 : 2; aoA = RT(W / k, H / k, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); aoB = RT(W / k, H / k, { type: THREE.UnsignedByteType }); } if (Q.bloom) for (let i = 0, w = W / 4, h = H / 4; i < 6 && h > 6; i++, w /= 2, h /= 2) mips.push(RT(w, h)); if (Q.film) { rayA = RT(W / 4, H / 4); rayB = RT(W / 4, H / 4); }
}
onQuality(() => { dyn = 1; mAO.dispose(); mAO = FS(aoCode, { N: Q.ao > 1 ? 18 : 10 }); mOut.dispose(); const d = {}; if (Q.ao) d.AO = 1; if (Q.bloom) d.BLOOM = 1; if (Q.film) d.FILM = 1; if (Q.mblur) d.BLUR = 1; mOut = FS(compCode, d); if (canvas) resize(); });
const VP = new THREE.Matrix4(), last = new THREE.Matrix4(), sv = V3(); let lastCam = null;
export function draw(scene, cam, { sun = null, dof = null, blur = 0, dt = .016 } = {}) {
  if (window.__skip) return; stats.shown++; ssr.on.value = 0; U.time.value = (U.time.value + dt) % 64; if (!Q.post || !main) { renderer.setRenderTarget(null); renderer.toneMappingExposure = U.expo.value; renderer.render(scene, cam); return; }
  cam.updateMatrixWorld(); const th = Math.tan(cam.fov * Math.PI / 360) / (cam.zoom || 1); U.pr.value.set(th * cam.aspect, th, cam.near, cam.far); VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  if (Q.ssr && valid && lastCam === cam) { ssr.on.value = 1; U.tS.value = half.texture; ssr.sP.value.copy(cam.projectionMatrix); }
  renderer.setRenderTarget(main); renderer.render(scene, cam); ssr.on.value = 0; const sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  U.tC.value = main.texture; U.tD.value = main.depthTexture; pass(mDown, half); U.tH.value = half.texture; valid = true;
  if (Q.ao) { U.px.value.set(1 / aoA.width, 1 / aoA.height); pass(mAO, aoA); U.tA.value = aoA.texture; pass(mAOb, aoB); U.tA.value = aoB.texture; }
  if (mips.length) { U.px.value.set(1 / half.width, 1 / half.height); pass(mPre, mips[0]); for (let i = 1; i < mips.length; i++) { U.px.value.set(1 / mips[i - 1].width, 1 / mips[i - 1].height).multiplyScalar(1); U.tB.value = mips[i - 1].texture; pass(mBd, mips[i]); } const ac = renderer.autoClear; renderer.autoClear = false; for (let i = mips.length - 1; i > 0; i--) { U.px.value.set(1 / mips[i].width, 1 / mips[i].height); U.tB.value = mips[i].texture; pass(mBu, mips[i - 1]); } renderer.autoClear = ac; U.tB.value = mips[0].texture; }
  if (Q.film) { U.sun.value.z = 0; if (sun) { sv.copy(sun).multiplyScalar(1000).add(cam.position).applyMatrix4(VP); const f = cam.getWorldDirection(V3()).dot(sun); if (f > .15) { U.sun.value.set(sv.x * .5 + .5, sv.y * .5 + .5, Math.min(1, (f - .15) * 1.6) * .55, 0); pass(mRay, rayA); U.tR.value = rayA.texture; pass(mRay2, rayB); U.tR.value = rayB.texture; } } U.dof.value.set(dof ? dof[0] : 5, dof ? dof[1] : 0); }
  U.mb.value = Q.mblur && lastCam === cam ? blur : 0; U.prev.value.multiplyMatrices(last, sm.copy(VP).invert()); last.copy(VP); lastCam = cam; U.px.value.set(1 / W, 1 / H); pass(mOut, null); renderer.shadowMap.autoUpdate = sh;
}
const sm = new THREE.Matrix4(); export const cut = () => { valid = false; lastCam = null; }; // call when the camera jumps

// Keeps the game smooth on every level: first it lowers the resolution, then (in Automatic only) the level.
let acc = 0, n = 0, slow = 0, good = 0, wait = 4; export const stats = { ms: 16, shown: 0 };
export function tune(dt) {
  stats.ms += (dt * 1000 - stats.ms) * .06; acc += dt; if (++n < 36) return; const ms = acc / n * 1000; acc = n = 0; if (!saved.smooth) { if (dyn !== 1) { dyn = 1; resize(); } return; }
  if (ms > 25 && dyn > .6) { dyn = Math.max(.6, dyn * (ms > 40 ? .75 : .86)); resize(); slow = 0; if (good < 0) wait = Math.min(40, wait * 2); good = 0; } else if (ms > 32 && ++slow > 3) { slow = 0; if (stepDown()) dyn = 1; } else if (ms < 18 && dyn < 1 && ++good > wait) { dyn = Math.min(1, dyn * 1.1); good = -3; resize(); }
}
// Builds the programs for everything in a scene ahead of time. Otherwise the game would halt the first time a new thing appears.
export async function prepare(scene, cam) {
  renderer.setRenderTarget(Q.post && main ? main : null); const p = renderer.compileAsync(scene, cam); renderer.setRenderTarget(null); await Promise.race([p, new Promise(r => setTimeout(r, 15000))]);
  const T = new Set(); scene.traverse(o => { for (const m of [o.material ?? []].flat()) for (const k of ['map', 'emissiveMap', 'roughnessMap', 'normalMap']) if (m[k]?.isTexture && m[k].image) T.add(m[k]); }); let t = performance.now(); for (const x of T) { renderer.initTexture(x); if (performance.now() - t > 30) { await new Promise(r => setTimeout(r, 0)); t = performance.now(); } }
  // Some graphics drivers finish a program only when it is used, so everything is drawn once, hidden things too, into a tiny corner.
  const was = []; scene.traverse(o => { if (o.isLight) return; was.push(o, o.visible, o.frustumCulled); o.visible = true; o.frustumCulled = false; }); const rt = Q.post && main ? main : null; renderer.setRenderTarget(rt); if (rt) rt.viewport.set(0, 0, 32, 18); else renderer.setViewport(0, 0, 32 / renderer.getPixelRatio(), 18 / renderer.getPixelRatio()); renderer.setRenderTarget(rt); renderer.render(scene, cam); if (rt) rt.viewport.set(0, 0, W, H); else renderer.setViewport(0, 0, innerWidth, innerHeight); renderer.setRenderTarget(null); for (let i = 0; i < was.length; i += 3) { was[i].visible = was[i + 1]; was[i].frustumCulled = was[i + 2]; }
}
