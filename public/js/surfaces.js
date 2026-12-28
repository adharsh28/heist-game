// Real surfaces: photo textures laid over the game's materials by position, so they stay sharp up close and never stretch.
import * as THREE from 'three';
import { fetchBin, renderer } from './core.js';
import { Q, onQuality } from './settings.js';
import { tint } from './lite.js';
import { ssr, mirror } from './gfx.js';
export const T = {}, mean = {}; const U = { wet: { value: .5 }, wind: { value: 0 }, windOn: { value: 1 }, fx: { value: new THREE.Vector4(1, 1, 1, 1) } }; /* fx: noise, relief, roughness, light through skin and leaves */ export const weather = U;
export async function loadSurfaces(names, tick) {
  await Promise.all(names.filter(n => !T[n]).map(async n => {
    const b = await fetchBin(`assets/textures/${n}.webp`, tick), im = await createImageBitmap(new Blob([b], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = T[n] = new THREE.Texture(im); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Q.lite ? 2 : 8; t.colorSpace = n.endsWith('_c') ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
    if (n.endsWith('_c')) { const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data, m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += (d[i + k] / 255) ** 2.2 / 64; mean[n] = new THREE.Vector3(...m); }
  }));
}
// Several shader changes can sit on one material. Each needs its own key, or three.js would share the wrong program.
// lite is the simple version for the Low picture level: [key, function], or null to leave the change out there.
export function hook(m, key, f, lite) { (m.hooks ??= []).push([key, f, lite]); m.onBeforeCompile = s => { for (const h of m.hooks) h[1](s); }; m.customProgramCacheKey = () => m.hooks.map(h => h[0]).join('|'); m.needsUpdate = true; return m; }
const put = (s, a, b) => s.replace(`#include <${a}>`, b.includes('@') ? b.replace('@', `#include <${a}>`) : `#include <${a}>\n${b}`);
const world = s => { if (s.vertexShader.includes('varying vec3 wP')) return; s.vertexShader = put(put(s.vertexShader, 'common', 'varying vec3 wP;varying vec3 wN;'), 'project_vertex', `vec4 wq=vec4(transformed,1.);vec3 wn0=objectNormal;
#ifdef USE_INSTANCING
 wq=instanceMatrix*wq;{mat3 im=mat3(instanceMatrix);wn0/=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]));wn0=normalize(im*wn0);}
#endif
 wP=(modelMatrix*wq).xyz;{mat3 mm=mat3(modelMatrix);wn0/=vec3(dot(mm[0],mm[0]),dot(mm[1],mm[1]),dot(mm[2],mm[2]));wN=normalize(mm*wn0);}`); s.fragmentShader = put(s.fragmentShader, 'common', 'varying vec3 wP;varying vec3 wN;'); };
// Lays texture `name` on a material. size = metres per tile, bump = strength of the relief, col = how much of its colour shows.
export function surface(m, name, { size = 3, bump = 1, col = 1, rough = 1, tint = null, second = 1 } = {}) {
  const K = new THREE.Vector4(1 / size, bump, col, rough), maps = s => Object.assign(s.uniforms, { sC: { value: T[name + '_c'] }, sN: { value: T[name + '_n'] }, sA: { value: mean[name + '_c'] }, sZ: { value: T.noise }, sK: { value: K }, fx: U.fx });
  return hook(m, `sf${second}`, s => {
    world(s); maps(s); s.fragmentShader = put(s.fragmentShader, 'common', 'uniform sampler2D sC,sN,sZ;uniform vec3 sA;uniform vec4 sK,fx;vec3 sT1,sT2,sNr;');
    s.fragmentShader = put(s.fragmentShader, 'map_fragment', `{vec3 a=abs(wN);vec2 q;if(a.y>.55){q=wP.xz;sT1=vec3(1.,0.,0.);sT2=vec3(0.,0.,1.);}else if(a.x>a.z){q=vec2(wP.z,-wP.y);sT1=vec3(0.,0.,1.);sT2=vec3(0.,-1.,0.);}else{q=vec2(wP.x,-wP.y);sT1=vec3(1.,0.,0.);sT2=vec3(0.,-1.,0.);}q*=sK.x;
     vec3 c=texture2D(sC,q).rgb;sNr=texture2D(sN,q).rgb;${second ? 'float k=smoothstep(.42,.6,texture2D(sZ,q*.13).r)*fx.x;vec2 q2=q.yx*.71+.37;c=mix(c,texture2D(sC,q2).rgb,k);vec3 n2=texture2D(sN,q2).rgb;sNr=mix(sNr,vec3(n2.y,n2.x,n2.z),k);c*=mix(1.,.82+.36*texture2D(sZ,q*.047).g,fx.x);' : ''}
     diffuseColor.rgb*=mix(vec3(1.),c/sA,sK.z);}`);
    s.fragmentShader = put(s.fragmentShader, 'roughnessmap_fragment', 'roughnessFactor=mix(roughnessFactor,clamp(sNr.b*1.08,.05,1.),sK.w*fx.z);');
    s.fragmentShader = put(s.fragmentShader, 'normal_fragment_maps', '{vec2 b=(sNr.rg*2.-1.)*sK.y*fx.y;normal=normalize(normal+(viewMatrix*vec4(sT1*b.x-sT2*b.y,0.)).xyz);}');
  }, ['sfL', s => { world(s); maps(s); s.fragmentShader = put(put(s.fragmentShader, 'common', 'uniform sampler2D sC,sN,sZ;uniform vec3 sA;uniform vec4 sK,fx;'), 'map_fragment', '{vec3 a=abs(wN);vec2 q=a.y>.55?wP.xz:a.x>a.z?vec2(wP.z,-wP.y):vec2(wP.x,-wP.y);diffuseColor.rgb*=mix(vec3(1.),texture2D(sC,q*sK.x).rgb/sA,sK.z);if(fx.x>.5)diffuseColor.rgb*=.80+.40*texture2D(sZ,q*sK.x*.061).g;if(fx.y+fx.z>.5){vec3 n=texture2D(sN,q*sK.x).rgb;diffuseColor.rgb*=1.+((n.r-.5)*.7-(n.g-.5)*1.1)*sK.y*fx.y;diffuseColor.rgb*=1.-(n.b-.7)*.5*fx.z;}}'); }]);
}
// Snow that settles on whatever faces the sky. Add it before surface(), so that the photo texture is laid first.
export function snowcap(m, { lo = .45, hi = .72, size = 2.6, mask = 0 } = {}) {
  const K = new THREE.Vector4(lo, hi, 1 / size, mask);
  return hook(m, 'cap', s => {
    world(s); Object.assign(s.uniforms, { cS: { value: T.snow_n }, cZ: { value: T.noise }, cQ: { value: K } });
    s.fragmentShader = put(s.fragmentShader, 'common', 'uniform sampler2D cS,cZ;uniform vec4 cQ;float cK;vec3 cN;');
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
     {float z=texture2D(cZ,wP.xz*cQ.z/4.7).g*.5+texture2D(cZ,wP.xz*cQ.z).b*.5;cK=smoothstep(cQ.x,cQ.y,wN.y+(z-.5)*.55);
#ifdef USE_COLOR
 if(cQ.w>.5)cK*=smoothstep(.25,.85,vColor.r);
#endif
     cN=texture2D(cS,wP.xz*cQ.z).rgb;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.74,.82)*(.80+.28*cN.g),cK);}`);
    s.fragmentShader = put(s.fragmentShader, 'roughnessmap_fragment', 'roughnessFactor=mix(roughnessFactor,.82,cK);');
    s.fragmentShader = put(s.fragmentShader, 'normal_fragment_maps', `{vec2 b=(cN.rg*2.-1.)*.55;normal=normalize(mix(normal,normalize(vNormal)*(gl_FrontFacing?1.:-1.),cK*.75)+(viewMatrix*vec4(b.x,0.,b.y,0.)).xyz*cK);}`);
  }, ['capL', s => { world(s); s.uniforms.cQ = { value: K }; s.fragmentShader = put(s.fragmentShader, 'common', 'uniform vec4 cQ;').replace('#include <color_fragment>', `#include <color_fragment>
     {float k=smoothstep(cQ.x-.06,cQ.y+.06,wN.y);
#ifdef USE_COLOR
 if(cQ.w>.5)k*=smoothstep(.25,.85,vColor.r);
#endif
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.72,.80),k);}`); }]);
}
const SSR = `uniform sampler2D tS;uniform mat4 sP;uniform float sOn;vec4 mirror(vec3 p,vec3 n){if(sOn<.5)return vec4(0.);vec3 r=reflect(normalize(p),n);if(r.z>.35)return vec4(0.);float st=.22+length(p)*.018;vec3 a=p+n*.04;for(int i=0;i<18;i++){vec3 b=a+r*st;vec4 c=sP*vec4(b,1.);vec2 q=c.xy/c.w*.5+.5;if(q.x<0.||q.x>1.||q.y>1.||q.y<0.||c.w<0.)break;float d=texture2D(tS,q).a;float k=-b.z-d;if(k>0.&&k<st*2.+.35){for(int j=0;j<4;j++){vec3 h=(a+b)*.5;c=sP*vec4(h,1.);q=c.xy/c.w*.5+.5;if(-h.z-texture2D(tS,q).a>0.)b=h;else a=h;}vec2 e=smoothstep(vec2(0.),vec2(.1),q)*smoothstep(vec2(0.),vec2(.1),1.-q);return vec4(min(texture2D(tS,q).rgb,vec3(14.)),e.x*e.y);}a=b;st*=1.24;}return vec4(0.);}`;
// The mirror picture of the whole street (see gfx.js): p is a place in the world, o shifts it a little, r makes it blurred
export const MIRROR = `uniform sampler2D mT;uniform mat4 mM;uniform vec2 mY;vec4 glass(vec3 p,vec2 o,float r){if(mY.y<.5)return vec4(0.);vec4 q=mM*vec4(p,1.);vec2 k=q.xy/q.w;vec2 e=smoothstep(vec2(0.),vec2(.03),k)*smoothstep(vec2(0.),vec2(.03),1.-k);return vec4(min(textureLod(mT,k+o,r*7.).rgb,vec3(14.)),e.x*e.y*(1.-smoothstep(.35,1.4,abs(p.y-mY.x))));}`;
// The road: a painted map (lines, tyre marks) over photo asphalt, with damp patches and puddles where the ground is low.
export function road(m, { size = 3.1, snow = 0 } = {}) {
  hook(m, 'road' + size + snow, s => {
    world(s); Object.assign(s.uniforms, { rC: { value: T.asphalt_c }, rN: { value: T.asphalt_n }, rA: { value: mean.asphalt_c }, rZ: { value: T.noise }, wet: U.wet, fx: U.fx, tS: ssr.tS, sP: ssr.sP, sOn: ssr.on, ...mirror.u, ...(snow ? { rS: { value: T.snow_n } } : {}) });
    s.vertexShader = put(put(s.vertexShader, 'common', 'varying vec2 rU;'), 'uv_vertex', 'rU=uv;');
    s.fragmentShader = put(s.fragmentShader, 'common', `varying vec2 rU;uniform sampler2D rC,rN,rZ${snow ? ',rS' : ''};uniform vec3 rA;uniform vec4 fx;uniform float wet;vec3 rNr;float rPud,rDry,rSn;` + SSR + MIRROR);
    s.fragmentShader = put(s.fragmentShader, 'map_fragment', `{vec2 q=vec2(rU.x*14.4,rU.y*12.)/${size.toFixed(2)};vec3 c=texture2D(rC,q).rgb;rNr=texture2D(rN,q).rgb;float k=smoothstep(.44,.58,texture2D(rZ,q*.11).r)*fx.x;vec2 q2=q*.63+vec2(.31,.57);c=mix(c,texture2D(rC,q2).rgb,k);rNr=mix(rNr,texture2D(rN,q2).rgb,k);
      float g=dot(c/rA,vec3(.333));diffuseColor.rgb*=c/rA*mix(1.,.86+.28*texture2D(rZ,q*.031).g,fx.x);
      float z=texture2D(rZ,wP.xz/47.).r*.58+texture2D(rZ,wP.zx/15.).g*.42,zs=texture2D(rZ,wP.xz/61.+.2,3.2).r*.7+texture2D(rZ,wP.zx/23.,3.).g*.3;float w=1.-wet,dp=smoothstep(w,w+.13,z);rPud=smoothstep(w+.045,w+.062,zs+(z-.5)*.05-(g-1.)*.006);dp=max(dp,smoothstep(w-.01,w+.05,zs));diffuseColor.rgb*=mix(1.,.46,dp);rDry=1.-dp;rSn=0.;
      ${snow ? `float sx=rU.x*14.4;float tr=1.;for(int i=0;i<4;i++){float cx=${snow.toFixed(1)}*(i<2?-1.:1.)+((i-(i/2)*2)==0?-.82:.82)+7.2;tr=min(tr,smoothstep(.16,.62,abs(sx-cx+(texture2D(rZ,vec2(rU.y*.6,float(i)*.31)).r-.5)*.7)));}
      float edge=smoothstep(3.6,6.4,abs(sx-7.2));rSn=clamp(tr*.62+edge*.75+(texture2D(rZ,wP.xz/9.).g-.5)*1.5+(texture2D(rZ,wP.xz/2.1).b-.5)*.5-.22,0.,1.);rSn=smoothstep(.18,.6,rSn);vec3 sn=texture2D(rS,wP.xz/2.4).rgb;rNr=mix(rNr,sn,rSn);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.72,.80)*(.8+.3*sn.g),rSn*.93);rPud*=1.-rSn;` : ''}}`);
    s.fragmentShader = put(s.fragmentShader, 'roughnessmap_fragment', 'roughnessFactor=mix(mix(mix(.5,mix(.85,clamp(rNr.b*1.1,.6,1.),fx.z),rDry),.045,rPud),.86,rSn);');
    s.fragmentShader = put(s.fragmentShader, 'normal_fragment_maps', `{vec3 dx=dFdx(wP),dy=dFdy(wP);vec2 ux=dFdx(rU),uy=dFdy(rU);float dt=ux.x*uy.y-ux.y*uy.x;vec3 t1=normalize((dx*uy.y-dy*ux.y)*sign(dt)),t2=normalize((dy*ux.x-dx*uy.x)*sign(dt));vec2 b=(rNr.rg*2.-1.)*mix(mix(.55,.95,rDry),.012,rPud)*(1.+rSn*.4)*mix(.12,1.,fx.y);normal=normalize(normal+(viewMatrix*vec4(t1*b.x-t2*b.y,0.)).xyz);}`);
    s.fragmentShader = put(s.fragmentShader, 'lights_fragment_maps', 'if(material.roughness<.6){vec4 mr=mirror(-vViewPosition,normalize(mix((viewMatrix*vec4(0.,1.,0.,0.)).xyz,normal,.35)));radiance=mix(radiance,mr.rgb,mr.a*(1.-smoothstep(.25,.6,material.roughness)));mr=glass(wP,(rNr.rg*2.-1.)*mix(.018,.002,rPud),material.roughness);radiance=mix(radiance,mr.rgb,mr.a*(1.-smoothstep(.3,.62,material.roughness)));}');
  }, ['roadL' + (snow ? 1 : 0), s => { // painted lines over asphalt, dark damp patches, and snow between the wheel tracks
    world(s); Object.assign(s.uniforms, { rC: { value: T.asphalt_c }, rA: { value: mean.asphalt_c }, rZ: { value: T.noise }, wet: U.wet, tint, ...mirror.u }); s.vertexShader = put(put(s.vertexShader, 'common', 'varying vec2 rU;'), 'uv_vertex', 'rU=uv;');
    s.fragmentShader = put(put(s.fragmentShader, 'common', 'varying vec2 rU;uniform sampler2D rC,rZ;uniform vec3 rA,tint;uniform float wet;float rD;' + MIRROR), 'map_fragment', `{diffuseColor.rgb*=texture2D(rC,vec2(rU.x*14.4,rU.y*12.)/${size.toFixed(2)}).rgb/rA;vec4 z=texture2D(rZ,wP.xz/41.);float w=1.-wet;rD=smoothstep(w,w+.1,z.r*.62+z.g*.38);diffuseColor.rgb*=mix(1.,.5,rD);
     ${snow ? `float e=smoothstep(3.2,6.2,abs(rU.x*14.4-7.2)),t=min(abs(abs(rU.x*14.4-7.2-${snow.toFixed(1)})-.82),abs(abs(rU.x*14.4-7.2+${snow.toFixed(1)})-.82));float k=smoothstep(.3,.8,e*.8+smoothstep(.2,.8,t)*.5+(z.b-.5)*1.1-.1);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.68,.76),k*.9);rD*=1.-k;` : ''}}`).replace('#include <opaque_fragment>', '{vec3 V=normalize(vViewPosition);float f=1.-max(dot(V,normal),0.);outgoingLight+=tint*rD*f*f*f*.55;vec4 g=glass(wP,vec2(rD*.01),.18);outgoingLight=mix(outgoingLight,g.rgb,g.a*rD*(.18+.6*f*f));}\n#include <opaque_fragment>');
  }]); return m;
}
// Leaves and flags move in the wind; the root stays still.
export function sway(m, amt = .05, root = 0) { return hook(m, 'sway' + amt + root, s => { Object.assign(s.uniforms, { wT: U.wind, wO: U.windOn }); s.vertexShader = put(put(s.vertexShader, 'common', 'uniform float wT,wO;'), 'begin_vertex', `{vec3 ip=vec3(0.);
#ifdef USE_INSTANCING
 ip=instanceMatrix[3].xyz;
#endif
 float h=max(0.,position.y-${root.toFixed(2)}),k=wT*1.7+ip.x*.13+ip.z*.17;transformed.x+=(sin(k)+.5*sin(k*2.3+position.z))*h*${amt.toFixed(3)}*wO;transformed.z+=cos(k*.8+position.x)*h*${(amt * .7).toFixed(3)}*wO;}`); }, null); }
// Skin lets a little red light through at the edge of a shadow, and has pores up close.
export function skin(m) { return hook(m, 'skin', s => { s.uniforms.kN = { value: T.concrete_n }; s.uniforms.fx = U.fx; s.fragmentShader = put(s.fragmentShader.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', 'vec3 wr=vec3(.34,.12,.06)*fx.w;vec3 irradiance=clamp((dot(geometryNormal,directLight.direction)+wr)/(1.+wr),0.,1.)*directLight.color+vec3(.9,.16,.07)*directLight.color*pow(clamp(dot(-geometryViewDir,directLight.direction),0.,1.),3.)*pow(1.-abs(dot(geometryNormal,geometryViewDir)),2.)*.5*fx.w;').replace('directSpecular += irradiance', 'directSpecular += dotNL * directLight.color')), 'common', 'uniform sampler2D kN;uniform vec4 fx;'); s.fragmentShader = put(s.fragmentShader, 'normal_fragment_maps', '#ifdef USE_MAP\n{vec2 b=texture2D(kN,vMapUv*9.).rg*2.-1.;normal=normalize(normal+(viewMatrix*vec4(b.x,b.y,b.x*.5,0.)).xyz*.16);}\n#endif'); s.fragmentShader = put(s.fragmentShader, 'roughnessmap_fragment', '#ifdef USE_MAP\nroughnessFactor=clamp(roughnessFactor*(.82+.4*texture2D(kN,vMapUv*5.).b-.12),.3,1.);\n#endif'); }, ['skinL', s => { s.uniforms.fx = U.fx; s.fragmentShader = put(s.fragmentShader, 'common', 'uniform vec4 fx;').replace('#include <opaque_fragment>', `
#if NUM_DIR_LIGHTS > 0
 {float d=dot(normal,directionalLights[0].direction);outgoingLight+=diffuseColor.rgb*directionalLights[0].color*vec3(.30,.09,.045)*smoothstep(-.55,.05,d)*(1.-smoothstep(.05,.6,d))*.5*fx.w;}
#endif
#include <opaque_fragment>`); }]); }
let weave; export function cloth(m) { if (!weave) { const n = 64, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = (x >> 3) + (y >> 3) & 1, u = (x & 7) / 7 * 2 - 1, v = (y & 7) / 7 * 2 - 1, i = (y * n + x) * 4; d[i] = 128 + (a ? u * 26 : u * 86); d[i + 1] = 128 + (a ? v * 86 : v * 26); d[i + 2] = 255; d[i + 3] = 255; } weave = new THREE.DataTexture(d, n, n); weave.wrapS = weave.wrapT = THREE.RepeatWrapping; weave.minFilter = THREE.LinearMipmapLinearFilter; weave.magFilter = THREE.LinearFilter; weave.generateMipmaps = true; weave.anisotropy = 4; weave.needsUpdate = true; } return hook(m, 'cloth', s => { s.uniforms.kW = { value: weave }; s.fragmentShader = put(put(s.fragmentShader, 'common', 'uniform sampler2D kW;'), 'normal_fragment_maps', '#ifdef USE_MAP\n{vec2 b=texture2D(kW,vMapUv*110.).rg*2.-1.;normal=normalize(normal+(viewMatrix*vec4(b.x,b.y,0.,0.)).xyz*.22);}\n#endif'); }, null); }
onQuality(q => { U.windOn.value = q.wind; U.fx.value.set(q.noise ? 1 : 0, q.norm ? 1 : 0, q.rough ? 1 : 0, q.sss ? 1 : 0); });
