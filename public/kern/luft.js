// Everything the whole scene shares: clock, moon, the orb as a light, lamps, noise.
import { THREE } from '../vendor/iwsdk.js';
const { Vector3 } = THREE;
export const mobil = /Quest|Android|Mobile/i.test(navigator.userAgent); // running on the headset itself: fewer blades, trees and sparks

export const geteilt = {
  zeit: { value: 0 },
  mond: { value: new Vector3(0.2, 0.3, -0.93) },
  wind: { value: 1 },
  orb: { value: new Vector3(1, 1.6, -1.6) },
  orbLicht: { value: 1 },
  orbFarbe: { value: new THREE.Color(1, 0.6, 0.28) },
  gast: { value: new Vector3() },
  ruhe: { value: 1 }, // how bright the place around is; goes down while a landscape stands in the room, so that the eye stays there
  polar: { value: 0 }, // northern lights
  lampen: { value: [0, 1, 2].map(() => new THREE.Vector4(0, -99, 0, 0)) },
  lampenFarbe: { value: [0, 1, 2].map(() => new THREE.Color()) }, // the created things that shine, for the grass
  pix: { value: 320 }, // half the picture height in pixels, so that points have the same size on a screen and in the headset
};
export const AUSGABE = /* glsl */ `
#include <tonemapping_fragment>
#include <colorspace_fragment>
#ifdef TONE_MAPPING
gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
#endif
`; // fine grain hides the steps in dark gradients

// The place of the eye that is being drawn. three's own `cameraPosition` is one single point for both eyes when the headset draws them together (multiview);
// whatever is walked through ray by ray or mirrors something would then look painted on its surface instead of having depth.
export const AUGE = '(-(viewMatrix[3].xyz*mat3(viewMatrix)))';
// For luminous balls (unit sphere, both sides drawn): from outside the front counts, from inside (or so near that the front is cut away) the back, so that a head may dip into them.
export const DRIN_V = `drin=step(length(k),1.+.11/length(modelMatrix[0].xyz));`,
  DRIN_F = 'if(gl_FrontFacing==(drin>.5)) discard;';

export const RAUSCH = /* glsl */ `
float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float rs(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*rs(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }
float hs3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ra(vec3 x){ vec3 i=floor(x),e=fract(x); e=e*e*(3.-2.*e); return mix(mix(mix(hs3(i),hs3(i+vec3(1,0,0)),e.x),mix(hs3(i+vec3(0,1,0)),hs3(i+vec3(1,1,0)),e.x),e.y),mix(mix(hs3(i+vec3(0,0,1)),hs3(i+vec3(1,0,1)),e.x),mix(hs3(i+vec3(0,1,1)),hs3(i+vec3(1,1,1)),e.x),e.y),e.z); }
float fb3(vec3 p){ return ra(p)*.55+ra(p*2.3+7.)*.28+ra(p*5.1+3.)*.17; }`;
// three builds balls from loose triangles, every corner five or six times over. Welded together they need a sixth of the work; `flatShading` keeps the facets.
export function schweisse(g) {
  const p = g.attributes.position,
    wo = new Map(),
    ort = [],
    ix = [];
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 1e5)},${Math.round(p.getY(i) * 1e5)},${Math.round(p.getZ(i) * 1e5)}`;
    let n = wo.get(k);
    if (n === undefined) {
      wo.set(k, (n = ort.length / 3));
      ort.push(p.getX(i), p.getY(i), p.getZ(i));
    }
    ix.push(n);
  }
  const q = new THREE.BufferGeometry();
  q.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3));
  q.setIndex(ix);
  return q;
}
// repeatable chance, so the place looks the same every time
export const wuerfler = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// The same noise in space, but looked up instead of calculated: 64 x 64 x 64 random numbers, painted once with the very same formula, and the card's own filter blends them.
// One look replaces eight hashes. That is what the walks through orb, flames, glass and the bodies' mist consist of. It repeats after 64 units, which also keeps it exact when the clock has run for hours.
export const rauschBild = { value: null };
export const RAUSCH_BILD = RAUSCH.replace(
  /float ra\(vec3 x\)\{.*\}\n/,
  'uniform highp sampler3D rauschBild; float ra(vec3 x){ vec3 i=floor(x), e=x-i; e=e*e*(3.-2.*e); return textureLod(rauschBild,(i+e+16.5)/64.,0.).r; }\n',
);
export function backeRausch(maler) {
  const n = 64,
    z = new THREE.WebGL3DRenderTarget(n, n, n, {
      format: THREE.RedFormat,
      type: THREE.UnsignedByteType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      generateMipmaps: false,
    });
  z.texture.wrapS = z.texture.wrapT = z.texture.wrapR = THREE.RepeatWrapping;
  const s = new THREE.Scene(),
    k = new THREE.Camera(),
    lage = { value: 0 },
    m = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        uniforms: { lage },
        vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader: `uniform float lage; ${RAUSCH} void main(){ gl_FragColor=vec4(hs3(vec3(floor(gl_FragCoord.xy),lage)-16.)); }`,
      }),
    );
  m.frustumCulled = false;
  s.add(m);
  const war = maler.xr.enabled,
    ziel = maler.getRenderTarget();
  maler.xr.enabled = false;
  for (let i = 0; i < n; i++) {
    lage.value = i;
    maler.setRenderTarget(z, i);
    maler.render(s, k);
  }
  maler.setRenderTarget(ziel);
  maler.xr.enabled = war;
  m.geometry.dispose();
  m.material.dispose();
  rauschBild.value = z.texture;
}
// the same material once more: values stay shared, only the given ones are its own
export function wieStoff(stoff, eigene) {
  const u = stoff.uniforms;
  stoff.uniforms = {};
  const m = stoff.clone();
  stoff.uniforms = u;
  m.uniforms = { ...u, ...eigene };
  return m;
}
