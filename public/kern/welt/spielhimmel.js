// The place above the clouds, for the game room (welt/spielraum.js): sky, a sea of clouds without an end, cloud towers, by any light of the day. Also as a small model that stands in front of him, it is the same place in another size.
// What is dear about clouds, light that has lost its way inside them, was calculated once (public/welten/spielraum, how: anleitung/spiel.md). Here only the colours of the hour are put onto it, so that a sentence can turn evening into night while he flies.
// Three spaces: W = the world of the game (metres, y = 0 is the sea of clouds, the sun stands at -z) · L = the room around him (y = 0 is his floor) · and the headset's own. welt leads from W to L, hin4 from L to the headset.
import { THREE } from '../../vendor/iwsdk.js';
import { mobil, AUGE, AUSGABE, RAUSCH_BILD } from '../luft.js';
import { TUERBLICK } from './universum.js';
import { baueRaumwolken } from './raumwolken.js';
import { baueWetter } from './wetter.js';
const V = THREE.Vector3,
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  smooth = (a, b, x) => {
    x = clamp((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
export const KACHEL = 2400; // the relief of the clouds repeats after so many metres

// ---- the hours: zenith, horizon at the sun, horizon away from it, light of the sun (at night of the moon), light of the sky, height of the sun, stars
const STUNDEN = [
  [0, [0.004, 0.01, 0.034], [0.026, 0.052, 0.115], [0.012, 0.028, 0.076], [0.2, 0.29, 0.5], [0.034, 0.056, 0.12], 0.5, 1],
  [5, [0.006, 0.014, 0.045], [0.07, 0.07, 0.14], [0.018, 0.034, 0.09], [0.17, 0.24, 0.42], [0.034, 0.056, 0.12], 0.42, 0.9],
  [6.6, [0.055, 0.12, 0.3], [1.1, 0.52, 0.28], [0.3, 0.25, 0.42], [1.3, 0.66, 0.38], [0.17, 0.21, 0.4], 0.07, 0.12],
  [9, [0.075, 0.215, 0.56], [0.8, 0.76, 0.7], [0.42, 0.56, 0.8], [1.3, 1.1, 0.86], [0.25, 0.36, 0.6], 0.55, 0],
  [12.5, [0.045, 0.175, 0.54], [0.56, 0.72, 0.92], [0.46, 0.64, 0.9], [1.34, 1.26, 1.12], [0.29, 0.4, 0.64], 1.05, 0],
  [16, [0.07, 0.2, 0.53], [0.86, 0.74, 0.6], [0.44, 0.54, 0.76], [1.34, 1.06, 0.74], [0.24, 0.34, 0.57], 0.5, 0],
  [18.9, [0.04, 0.08, 0.245], [1.22, 0.47, 0.19], [0.3, 0.21, 0.39], [1.36, 0.6, 0.28], [0.145, 0.16, 0.34], 0.075, 0.1],
  [20.2, [0.012, 0.028, 0.1], [0.34, 0.15, 0.19], [0.055, 0.06, 0.16], [0.3, 0.2, 0.3], [0.066, 0.084, 0.19], -0.05, 0.65],
  [21.6, [0.005, 0.012, 0.04], [0.03, 0.055, 0.125], [0.014, 0.03, 0.085], [0.19, 0.27, 0.47], [0.036, 0.058, 0.125], 0.45, 1],
];
export function licht(h, o = {}) {
  h = ((h % 24) + 24) % 24;
  let i = STUNDEN.findIndex((s) => s[0] > h);
  if (i < 0) i = STUNDEN.length;
  const a = STUNDEN[i - 1],
    b = STUNDEN[i % STUNDEN.length],
    x = smooth(0, 1, (h - a[0]) / ((b[0] || 24) - a[0])),
    m = (p, q) => p.map((v, k) => v + (q[k] - v) * x);
  o.zenit = m(a[1], b[1]);
  o.glut = m(a[2], b[2]);
  o.fern = m(a[3], b[3]);
  o.sonne = m(a[4], b[4]);
  o.decke = m(a[5], b[5]);
  o.hoch = a[6] + (b[6] - a[6]) * x;
  o.sterne = a[7] + (b[7] - a[7]) * x;
  return o;
}

export const HIMMEL = /* glsl */ `
uniform float time, sterne, sturm, hoch, dunst, konzept; uniform vec3 sun, zenit, glut, fern, sonne, decke; uniform vec4 blitz /* where, how bright */, blitzR /* the same as a direction from the eye */;
vec3 belichte(vec3 c){ c*=.40+.16*sterne; float g=dot(c,vec3(.3,.55,.15)); return max(mix(vec3(g),c,1.18),0.); } // as a photographer would: the clouds keep their drawing
// the colour of the air in a direction, without stars and thin clouds: everything far away dissolves into it
vec3 luft(vec3 r){ float up=max(r.y,0.), s=dot(normalize(vec3(r.x,.0001,r.z)),vec3(0.,0.,-1.))*.5+.5; s=pow(s,2.4); vec3 h=mix(fern,glut,s), m=mix(fern,mix(h,vec3(dot(h,vec3(.33))),.25),.55)*.62+zenit*.5; vec3 c=mix(h,m,smoothstep(0.,.20,up)); c=mix(c,zenit,smoothstep(.10,.75,up)); float q=max(dot(r,sun),0.); c+=sonne*(pow(q,6.)*.10+pow(q,60.)*.22)*smoothstep(-.1,.05,hoch)*(1.-.8*sterne); float g=dot(c,vec3(.3,.5,.2)); c=mix(c,vec3(g*.42,g*.48,g*.62),sturm*.80); if(blitzR.w>.001){ float b=max(dot(r,blitzR.xyz),0.); c+=vec3(.55,.62,1.)*blitzR.w*(.05+.16*b*b+.34*pow(b,9.)); } return c; }
`;
// the shape of the cloud sea in the shader and on the processor: the same numbers
const RELIEF = /* glsl */ `uniform sampler2D relief; float gross(vec2 p){ return textureLod(relief,p/16800.+.37,4.).r; } float hoeheAt(vec2 p,float lod){ float g=gross(p); return (textureLod(relief,p/${KACHEL}.,lod).r-.36)*104.*(.45+1.35*g)+(g-.31)*120.-38.; }`;
const FERN = /* glsl */ `vec4 nahe(vec4 v){ float d=length(v.xyz); if(d>300.) v.xyz*=(300.+1200.*(1.-exp(-(d-300.)/1200.)))/d; return v; }`; // what is far away moves closer in its own direction, so that ten kilometres fit in front of the end of the picture

export async function baueHimmel(maler, gruppe, U, still, szene = gruppe.parent) {
  const lader = new THREE.TextureLoader(),
    grau = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255]), 1, 1);
  grau.needsUpdate = true;
  Object.assign(U, {
    klein: { value: 1 },
    hebt: { value: 0 },
    zellen: { value: 1 },
    start: { value: 0 },
    saum: { value: 0.25 },
    sterne: { value: 0 },
    sturm: { value: 0 },
    hoch: { value: 0.1 },
    dunst: { value: 0.3 },
    konzept: { value: 1 },
    sun: { value: new V(0, 0.1, -1) },
    zenit: { value: new V() },
    glut: { value: new V() },
    fern: { value: new V() },
    sonne: { value: new V() },
    decke: { value: new V() },
    blitz: { value: new THREE.Vector4(0, 0, 0, 0) },
    welt: { value: new THREE.Matrix4() },
    weltKehr: { value: new THREE.Matrix4() },
    mass: { value: 1 },
    rand: { value: 1e6 },
    da: { value: 1 },
    boden: { value: 0 },
    relief: { value: grau },
    lichtBild: { value: grau },
    tuerme: { value: grau },
    blitzR: { value: new THREE.Vector4(0, 0, -1, 0) },
    spieg: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 0, 0)) },
    augeW: { value: new V() },
    blickW: { value: new V(0, 0, -1) },
    fuss: { value: 0 },
  });
  const s = { fertig: false, U, zellen: [] /* dark clouds of the game: { x, y, z, w: size, v, f } */ };

  // ---- the dome: the sky, and in the room of the concept a quiet blue dusk with a band of light where the world will be
  const dom = still(
    new THREE.Mesh(
      new THREE.SphereGeometry(1500, 48, 32),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: U,
        vertexShader:
          'varying vec3 spot; void main(){ vec4 w=modelMatrix*vec4(position,1.); spot=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
        fragmentShader: /* glsl */ `uniform mat4 hin4,kehr4,weltKehr; uniform float hell;  varying vec3 spot; ${RAUSCH_BILD} ${HIMMEL} ${TUERBLICK}
      float funkel(vec3 r,float n,float dicht){ vec3 p=r*n, i=floor(p), f=fract(p)-.5; float h=hs3(i+3.); if(h<1.-dicht) return 0.; vec3 o=(vec3(hs3(i+11.),hs3(i+23.),hs3(i+31.))-.5)*.6; float d=length(f-o); return exp(-d*d*(260.-180.*step(1.-dicht*.12,h)))*(.35+.65*hs3(i+41.))*(.75+.25*sin(time*(1.+3.*hs3(i+7.))+h*900.)); }
      vec3 himmel(vec3 r){ vec3 c=luft(r); if(r.y>0.){ float a=time*.004; if(sterne>.02&&sturm<.9){ float w=exp(-pow(dot(r,normalize(vec3(.62,.42,.5)))+.08*(fb3(r*3.)-.5),2.)*16.); c+=(vec3(.75,.88,1.)*(funkel(r,130.,.05)+funkel(r,210.,.03+.05*w)*.6)*1.5+vec3(.10,.12,.20)*w*fb3(r*7.)*.55)*sterne*smoothstep(.02,.25,r.y)*(1.-sturm); }
          vec2 q=r.xz/(r.y+.16); float z=fb(q*vec2(.55,1.5)+vec2(a,0.)+fb(q*.8+3.)*1.1), duenn=smoothstep(.46,.86,z)*smoothstep(.04,.22,r.y)*(1.-.5*r.y); vec3 lz=sonne*(.24+.65*pow(max(dot(r,sun),0.),5.))+decke*.75; c=mix(c,lz,duenn*.42*(1.-sterne*.7)*(1.-sturm)); if(sturm>.02){ float t=fb(q*.9+vec2(a*3.,-a*2.)); c*=mix(1.,.55+.85*t,sturm); }
          float s=dot(r,sun); c+=sonne*smoothstep(.99962,.99984,s)*6.*(1.-sterne)*(1.-sturm)*smoothstep(-.02,.02,hoch); c+=vec3(.85,.92,1.)*(smoothstep(.99955,.99975,s)*(.7+.5*fb3(r*90.))+pow(max(s,0.),900.)*.35)*sterne*(1.-sturm); }
        return c; }
      // the room for the concept: night blue, a horizon that glows as if behind it were the world he is about to make
      vec3 raum(vec3 r,vec3 e){ float up=r.y, v=pow(max(-r.z,0.)*.5+.5*step(0.,-r.z)+.0,2.), s=pow(clamp(dot(normalize(vec3(r.x,0.,r.z)),vec3(0.,0.,-1.))*.5+.5,0.,1.),3.); vec3 c=mix(vec3(.010,.020,.052),vec3(.0022,.0040,.0135),smoothstep(0.,.7,abs(up))); float nebel=fb(vec2(atan(r.x,-r.z)*3.+time*.006,up*9.-time*.01));
        c+=mix(vec3(.045,.070,.150),vec3(.60,.27,.14),s*s)*exp(-abs(up-.012)*mix(16.,24.,s))*(.35+.65*s)*(.55+.9*nebel)*.62; c+=vec3(.05,.08,.18)*exp(-abs(up)*5.)*nebel*.30; c+=vec3(.8,.9,1.)*(funkel(r,120.,.03)*.8)*smoothstep(.06,.35,up);
        if(up<0.){ float way=max(e.y,.02)/max(-up,1e-3); vec2 p=e.xz+r.xz*way; float w=length(p); vec3 b=vec3(.0055,.0100,.0250)*(.65+.7*fb(p*1.3+vec2(time*.03,-time*.02))); b+=vec3(.05,.060,.115)*exp(-pow((w-1.9)/1.1,2.))*fb(p*2.2+vec2(-time*.05,time*.03))*.28; c=mix(c,b,smoothstep(0.,.13,-up)); }
        return c; }
      void main(){ vec3 A=${AUGE}; float da=1.; if(tuerMass.w>.5){ vec3 q=durchTuer(A,spot); if(q.z<0.) discard; if(q.z<1.5) da=inTuer(q.xy); if(da<=0.) discard; }
        vec3 rl=normalize(mat3(kehr4)*(spot-A)), e=(kehr4*vec4(A,1.)).xyz, c; if(konzept<.999){ vec3 r=normalize(mat3(weltKehr)*rl); c=belichte(himmel(r)); if(konzept>.001) c=mix(c,raum(rl,e),konzept); } else c=raum(rl,e);
        gl_FragColor=vec4(c,1.); ${AUSGABE} gl_FragColor=vec4(gl_FragColor.rgb*da*hell,da*hell); }`,
      }),
    ),
  );
  s.dom = dom;

  // ---- the sea of clouds: squares inside squares, each twice as coarse as the one within, moved along in steps so that no height ever swims
  const N = mobil ? 64 : 128,
    STUFEN = 6,
    KANTE = mobil ? 12 : 6,
    gitter = (innen) => {
      const p = [],
        ix = [],
        at = new Map(),
        ecke = (i, j) => {
          const k = i * 1000 + j;
          let n = at.get(k);
          if (n === undefined) {
            at.set(k, (n = p.length / 3));
            p.push(i - N / 2, 0, j - N / 2);
          }
          return n;
        };
      const l = N / 4 + 1,
        h = (N * 3) / 4 - 1;
      for (let i = 0; i < N; i++)
        for (let j = 0; j < N; j++) {
          if (innen && i >= l && i < h && j >= l && j < h) continue;
          const a = ecke(i, j),
            b = ecke(i + 1, j),
            c = ecke(i, j + 1),
            d = ecke(i + 1, j + 1);
          if ((i + j) & 1) ix.push(a, c, b, b, c, d);
          else ix.push(a, c, d, a, d, b);
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setIndex(ix);
      return g;
    };
  const ganz = gitter(false),
    ring = gitter(true),
    meer = [];
  const MEER_V = /* glsl */ `uniform mat4 hin4,kehr4,welt; uniform vec3 stufe, augeW; uniform float time, mass, boden; varying vec3 vW; varying float vH; ${RELIEF} ${FERN}
    void main(){ vec2 p=position.xz; vec2 q=abs(p*stufe.x+stufe.yz-augeW.xz)/(stufe.x*${(N / 2).toFixed(1)}); float m=smoothstep(.72,.93,max(q.x,q.y)); vec2 u=fract((p+${(N / 2).toFixed(1)})*.5)*2.; p-=u*m; vec3 W=vec3(p.x*stufe.x+stufe.y,0.,p.y*stufe.x+stufe.z); float lod=log2(stufe.x/2.34)-.35+m; vH=0.; if(boden<.5) W.y=hoeheAt(W.xz,max(lod,0.)); vW=W; gl_Position=projectionMatrix*nahe(viewMatrix*hin4*welt*vec4(W,1.)); }`;
  const MEER_F = /* glsl */ `uniform mat4 kehr4,welt,weltKehr; uniform vec3 augeW; uniform sampler2D relief, lichtBild; uniform vec4 spieg[10]; uniform float hell, mass, rand, da, boden; varying vec3 vW; ${RAUSCH_BILD} ${HIMMEL}
    void main(){ vec3 E=augeW, v=vW-E; float d=length(v); vec3 r=v/d, c; float a=da; float w0=length(vW.xz-E.xz); if(rand<1e5){ float q=length(vW.xz)/rand+.16*(fb(vW.xz/rand*4.+3.)-.5); a*=smoothstep(1.,.80,q); if(a<.01) discard; } float L=smoothstep(.12,.5,hoch);
      if(boden<.5){ vec3 b=texture2D(lichtBild,vW.xz/${KACHEL}.).rgb; float nah=exp(-d/mix(2600.,420.,smoothstep(.02,.6,mass))); vec2 u=vW.xz/${KACHEL}.; float x0=0., rel=0.; 
        if(nah>.02){ vec2 f=mat2(.8,.6,-.6,.8)*u*7.3; float h1=texture2D(relief,f).r, h2=texture2D(relief,f+vec2(-.0024,-.0032)).r; vec2 k=mat2(.6,.8,-.8,.6)*u*23.; float g1=texture2D(relief,k).r, g2=texture2D(relief,k+vec2(-.004,-.003)).r; float ng=exp(-d/190.); rel=(h1-h2)*4.6*nah+(g1-g2)*2.4*ng; x0=(h1-.33)*1.3*nah+(g1-.33)*.7*ng; } 
        float offen=b.r*(1.+.55*x0), tief=mix(b.g,b.b,L)*(1.+1.05*rel+.35*x0); float gegen=pow(max(dot(r,sun),0.),5.)*(1.-L);
        c=decke*(.10+1.05*offen*offen)+sonne*tief*tief*(1.45-.45*L)+sonne*gegen*(.10+.42*b.g)*(1.-.6*sterne)*(.5+.6*offen); c*=mix(1.,.40,sturm);
        if(blitz.w>.001){ vec3 q=vW-blitz.xyz; c+=vec3(.55,.62,1.)*blitz.w*1.5*exp(-dot(q,q)/(420.*420.))*(.1+b.r*b.r); } }
      else { float t=time, n1=exp(-d*.0035), n2=exp(-d*.0006); vec2 p=vW.xz; vec2 g=(vec2(ra(vec3(p*.05,t*.5)),ra(vec3(p*.05+31.,t*.5)))-.5)*.5*n1+(vec2(ra(vec3(p*.012,t*.28)),ra(vec3(p*.012+17.,t*.28)))-.5)*.55*n2+(vec2(ra(vec3(p*.0022,t*.1)),ra(vec3(p*.0022+9.,t*.1)))-.5)*.22; vec3 n=normalize(vec3(g.x,1.,g.y)), m=reflect(r,n); m.y=abs(m.y)+.01; m=normalize(m); float fr=.03+.97*pow(1.-max(dot(-r,n),0.),5.); vec3 h=luft(m); float frei=1.; for(int i=0;i<10;i++){ vec4 w=spieg[i]; if(w.w<1.) break; vec3 z=w.xyz-vW; float b=dot(z,m); if(b<=0.) continue; float q=(dot(z,z)-b*b)/(w.w*w.w), k=1.-smoothstep(.35,1.25,q); if(k<=0.) continue; float s=.5+.5*dot(normalize(m*b-z+1e-3),sun); h=mix(h,(decke*.42+sonne*(.10+.50*s*s))*mix(1.,.45,sturm)*mix(1.,.55,smoothstep(3000.,300.,b)*.6),k*.86*exp(-b*.00016)); frei*=1.-k; } // what hangs above the water is also seen in it
        c=mix(zenit*.22+vec3(.002,.010,.016)*(1.+2.*(1.-sterne)),h,fr); if(blitz.w>.001){ vec3 z=blitz.xyz-vW; float e=dot(z,z); c+=vec3(.55,.62,1.)*blitz.w*(fr*(1.6*pow(max(dot(m,z/sqrt(e)),0.),22.)+.30*pow(max(dot(m,z/sqrt(e)),0.),3.))+.10*exp(-e/1.4e6)); } c+=sonne*pow(max(dot(m,sun),0.),mix(90.,420.,n1))*2.2*(1.-sturm)*frei; c*=mix(1.,.6,sturm); }
      float weg=d*smoothstep(.02,1.,mass); float f=1.-exp(-pow(weg*mix(.000055,.00062,dunst*dunst),1.15)); c=mix(c,luft(normalize(vec3(r.x,max(r.y,-.02)+.012,r.z))),clamp(max(f,smoothstep(7000.,11500.,weg)),0.,1.)); gl_FragColor=vec4(belichte(c),1.); ${AUSGABE} gl_FragColor=vec4(gl_FragColor.rgb*a*hell,a*hell); }`;
  for (let i = 0; i < STUFEN; i++) {
    const m = still(
      new THREE.Mesh(
        i ? ring : ganz,
        new THREE.ShaderMaterial({
          side: THREE.DoubleSide,
          transparent: true,
          depthWrite: true,
          depthTest: true,
          fog: false,
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          uniforms: { ...U, stufe: { value: new V(KANTE * 2 ** i, 0, 0) } },
          vertexShader: MEER_V,
          fragmentShader: MEER_F,
        }),
      ),
    );
    m.visible = false;
    meer.push(m);
  }

  // ---- the towers: pictures that know from every side how the light falls on them. They turn to the visitor, stay where they are and are drawn from the farthest to the nearest
  const MT = mobil ? 520 : 1600 /* enough for all of them: the nearest are kept, so too few would take the great towers from the horizon */,
    ort = new Float32Array(MT * 4),
    wie = new Float32Array(MT * 4),
    ortA = new THREE.InstancedBufferAttribute(ort, 4),
    wieA = new THREE.InstancedBufferAttribute(wie, 4),
    tg = new THREE.InstancedBufferGeometry();
  ortA.setUsage(THREE.DynamicDrawUsage);
  wieA.setUsage(THREE.DynamicDrawUsage);
  {
    const p = new THREE.PlaneGeometry(2, 2);
    tg.setAttribute('position', p.attributes.position);
    tg.setIndex(p.index);
    tg.setAttribute('ort', ortA);
    tg.setAttribute('wie', wieA);
    tg.instanceCount = 0;
  }
  const TURM_V = /* glsl */ `attribute vec4 ort, wie; /* wie: form, mirrored, how much of it is there, 1 = storm cell */ uniform mat4 hin4,welt; uniform vec3 augeW; uniform float mass; varying vec3 vW, vK; varying vec2 vU; varying float vG, vS, vD, vO, vA; ${RELIEF} ${FERN}
    void main(){ vA=wie.z; vS=ort.z; vO=length(ort.xy)/ort.z; vec3 M=vec3(ort.x,0.,ort.y); vec3 h=augeW-vec3(M.x,ort.z*.5,M.z), n=normalize(h); float k=mix(.75,ort.z<330.?.55:.12,smoothstep(.02,.5,mass)); vec3 re=normalize(vec3(n.z,0.,-n.x)), up=normalize(vec3(0.,1.,0.)-n*n.y*k); float g=hoeheAt(M.xz,ort.z<330.?3.5:5.); vD=wie.w; if(ort.w>-9000.){ M.y=ort.w; k=.8; up=normalize(vec3(0.,1.,0.)-n*n.y*k); g=-1e4; } else M.y=g-ort.z*(ort.z<330.?.16:.10); vec3 W=M+re*position.x*ort.z*.5+up*(position.y*.5+.5)*ort.z; vW=W; vG=g; vU=vec2(position.x*wie.y,position.y)*.5+.5;
      vec3 v=-n; float w=-atan(dot(vec3(0.,0.,-1.),re),dot(vec3(0.,0.,-1.),normalize(vec3(v.x,0.,v.z))))/.78539816*wie.y; w=mod(w+16.,8.); vK=vec3(floor(w),fract(w),wie.x); gl_Position=projectionMatrix*nahe(viewMatrix*hin4*welt*vec4(W,1.)); }`;
  const TURM_F = (
    tiefe,
  ) => /* glsl */ `uniform vec3 augeW; uniform sampler2D tuerme; uniform float hell, mass, da, rand, klein, hebt, zellen, saum, start; varying vec3 vW, vK; varying vec2 vU; varying float vG, vS, vD, vO, vA; ${RAUSCH_BILD} ${HIMMEL}
    vec4 bild(float k){ vec2 u=clamp(vU,vec2(.004),vec2(.996)); return texture2D(tuerme,vec2((mod(floor(k+.5),8.)+u.x)/8.,(floor(vK.z+.5)+1.-u.y)/6.)); }
    void main(){ if(vA<.004) discard; vec3 v=vW-augeW; float d=length(v); vec4 t1=bild(vK.x), t2=bild(vK.x+1.); float tk=smoothstep(0.,1.,vK.y), ta=mix(t1.a,t2.a,tk); vec4 t=vec4((t1.rgb*t1.a*(1.-tk)+t2.rgb*t2.a*tk)/max(ta,.004),mix(ta,smoothstep(.465,.535,ta),abs(t1.a-t2.a))); /* where two sides of a cloud disagree one of them is right: never a shadow of the other */ float a=smoothstep(mix(vG-min(8.,vS*.05),vG-30.,1.-smoothstep(.05,.22,mass)),vG+min(75.,vS*.30),vW.y); if(vD>.5) a*=zellen; else if(vS<330.) a*=smoothstep(.05,.26,mass); /* what exists only in the air is gone before it is taken away */ if(mass>.05) a*=vD>.5?smoothstep(6.,34.,d):clamp(smoothstep(min(50.,vS*.25),min(230.,vS*.85),d)*1.8-.8*fb(vU*6.+vK.z),0.,1.)*(vS<151.?klein*smoothstep(820.,820.*.6,d):vS<330.?smoothstep(3000.,1900.,d):smoothstep(8600.,6200.,d)); if(hebt>.001) a*=mix(1.,clamp(smoothstep(.70,1.5,d/vS)*1.7-.7*fb(vU*5.+vK.z),0.,1.),hebt); /* on the way up and down he comes through the middle of the little world: the tower on his way dissolves before him */ if(vD<.5&&vS>330.&&vG>-9e3) a*=1.-start*(1.-smoothstep(.62,.80,vO)); /* and the few in whose middle a flight begins stay away as long as he flies, else one would grow beside his face */ if(rand<1e5) a*=smoothstep(1.,1.-saum,length(vW.xz)/rand); a*=da*vA*smoothstep(0.,.03,min(vU.x,1.-vU.x))*smoothstep(0.,.03,1.-vU.y); if(t.a*a<${tiefe ? '.72' : '.004'}) discard;
      vec3 r=v/d; float L=smoothstep(.12,.5,hoch); vec3 q=t.rgb; vec3 c=decke*(.08+1.10*q.g*q.g)+sonne*mix(q.r*(.35+1.05*q.r),q.b*(.25+.85*q.b),L)+sonne*pow(max(dot(r,sun),0.),6.)*(1.-L)*.30*(1.-t.a*.55)*(1.-.6*sterne); c*=mix(1.,.36,sturm); if(vD>.5) { float w=fb(vU*4.+time*.05); c=c*.30+luft(vec3(0.,.2,1.))*.05+vec3(.42,.36,.95)*pow(max(0.,sin(time*2.3+vG*.01+vK.z*2.)*sin(time*5.1+vK.z*3.)),8.)*smoothstep(.45,.75,w)*2.*q.g; } if(blitz.w>.001){ vec3 z=vW-blitz.xyz; float e=dot(z,z); c+=vec3(.62,.68,1.)*blitz.w*(4.6*exp(-e/(300.*300.))+1.3*exp(-e/(1100.*1100.))*q.g*q.g); }
      float weg=d*smoothstep(.02,1.,mass); float f=1.-exp(-pow(weg*mix(.000055,.00062,dunst*dunst),1.15)); c=mix(c,luft(normalize(vec3(r.x,max(r.y,0.)*.8+.012,r.z))),clamp(max(f,smoothstep(6000.,9500.,weg)),0.,1.)); a*=t.a; gl_FragColor=vec4(belichte(c),1.); ${AUSGABE} gl_FragColor=vec4(gl_FragColor.rgb*a*hell,a*hell); }`;
  const turm = (tiefe) => {
      const m = still(
        new THREE.Mesh(
          tg,
          new THREE.ShaderMaterial({
            side: THREE.DoubleSide,
            transparent: true,
            depthWrite: tiefe,
            depthTest: true,
            colorWrite: !tiefe,
            fog: false,
            blending: THREE.CustomBlending,
            blendSrc: THREE.OneFactor,
            blendDst: THREE.OneMinusSrcAlphaFactor,
            uniforms: U,
            vertexShader: TURM_V,
            fragmentShader: TURM_F(tiefe),
          }),
        ),
      );
      m.visible = false;
      return m;
    },
    tuerme = [turm(false), turm(true)];
  // where they stand is decided by the place alone: whoever comes back finds the same clouds
  const ZELLE = 860,
    PZ = 118,
    PR = mobil ? 12 : 24,
    ART = [0, 1, 5, 2, 0, 1, 5, 2, 3, 4],
    QZ = 52,
    QR = mobil ? 9 : 16,
    wuerfel = (i, j, k) => {
      const x = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
      return x - Math.floor(x);
    },
    liste = [],
    alle = [],
    leer = [],
    leben = new Map();
  let zuletzt = '',
    wunsch = '';
  const W = szene ? baueRaumwolken(maler, szene, U, still, { HIMMEL, RELIEF, FERN, MEER_V, meer }) : null,
    wetter = baueWetter(U, still, { FERN, HIMMEL });
  s.koerper = W;
  s.wetter = wetter;
  s.wolken = [];
  // a cloud that comes to be because he wished for it is a sketch first and grows into the picture; one that he merely flies towards was always there. One that goes fades, one that is to stand higher rises
  const neuerWunsch = (soll, x, z) => {
    const da = new Set(),
      erst = !leben.size;
    for (const t of soll) {
      da.add(t.k);
      const l = leben.get(t.k);
      if (l) {
        l.w = t.w;
        l.y = t.y;
        l.weg = false;
      } else
        leben.set(t.k, {
          ...t,
          zw: t.w,
          zy: t.y,
          da: 1,
          dunkel: 0,
          weg: false,
          reif: s.neu && !erst ? 0.12 - Math.hypot(t.x - x, t.z - z) / 4200 - 0.15 * wuerfel(t.x, t.z, 9) : 2,
        });
    }
    for (const [k, l] of leben)
      if (!da.has(k)) {
        if (s.neu) l.weg = true;
        else if (!l.weg) leben.delete(k);
      }
  };
  const lebt = (dt) => {
    for (const [k, l] of leben) {
      if (l.reif < 2) l.reif = Math.min(2, l.reif + dt * (l.reif < 1 ? 1 / 1.1 : 1 / s.reift));
      if (l.weg) {
        l.da -= dt / 1.6;
        if (l.da <= 0) {
          leben.delete(k);
          continue;
        }
      } else if (l.da < 1) l.da = Math.min(1, l.da + dt / 1.6);
      const q = 1 - Math.exp(-dt * 0.9);
      l.zw += (l.w - l.zw) * q;
      if (l.y !== undefined) l.zy = l.zy === undefined ? l.y : l.zy + (l.y - l.zy) * q;
      else l.zy = undefined;
    }
  };
  s.reift = 3.5;
  /* seconds from the sketch to the cloud */ s.stelle = (x, y, z, dichte, weit, koepfe, hoch, dt) => {
    const w = [dichte.toFixed(2), koepfe, hoch !== null, Math.round(hoch ?? 0)].join();
    s.neu = wunsch !== '' && w !== wunsch && U.mass.value > 0.05;
    if (w !== wunsch) {
      wunsch = w;
      zuletzt = '';
    }
    stelleTuerme(x, z, dichte, weit, koepfe, hoch);
    lebt(dt);
    zeichne(x, y, z);
  };
  const stelleTuerme = (x, z, viel, weit, koepfe, hoch) => {
    const dichte = Math.min(1, viel),
      schicht = Math.max(0, viel - 1);
    const ci = Math.floor(x / ZELLE),
      cj = Math.floor(z / ZELLE),
      pi = Math.floor(x / PZ),
      pj = Math.floor(z / PZ),
      key = [pi, pj, viel.toFixed(2), weit, koepfe, s.spar, Math.round(hoch ?? 0)].join();
    if (key !== zuletzt) {
      zuletzt = key;
      liste.length = 0;
      const R = Math.ceil(weit / ZELLE);
      for (let i = ci - R; i <= ci + R; i++)
        for (let j = cj - R; j <= cj + R; j++) {
          if (wuerfel(i, j, 1) > dichte * 0.62) continue;
          const g = wuerfel(i, j, 4),
            w = 420 + 900 * g * g * (0.6 + 0.6 * dichte) + 160 * wuerfel(i, j, 5);
          liste.push({
            x: (i + 0.1 + 0.8 * wuerfel(i, j, 2)) * ZELLE,
            z: (j + 0.1 + 0.8 * wuerfel(i, j, 3)) * ZELLE,
            w,
            k: 't' + i + ',' + j,
            y: hoch === null ? undefined : hoch + 70 * (wuerfel(i, j, 8) - 0.5) - w * 0.1,
            v:
              hoch === null
                ? [0, 1, 2, 3, 4, 3][Math.floor(wuerfel(i, j, 6) * 6)]
                : ART[Math.floor(wuerfel(i, j, 6) * 10)] /* what hangs in the air is mostly broad and flat below, a pillar is rare */,
            f: wuerfel(i, j, 7) < 0.5 ? -1 : 1,
            d: 0,
          });
        }
      // more than all: over the water long banks close in between the towers until hardly any sky is left, and small ones fill the gaps
      if (hoch !== null && schicht > 0) {
        const Z2 = 620,
          qi = Math.floor(x / Z2),
          qj = Math.floor(z / Z2),
          R2 = Math.ceil(Math.min(weit, 5600) / Z2);
        for (let i = -R2; i <= R2; i++)
          for (let j = -R2; j <= R2; j++) {
            const a = qi + i,
              b = qj + j;
            if (i * i + j * j > R2 * R2 || wuerfel(a, b, 31) > schicht * 0.92) continue;
            const w = 520 + 620 * wuerfel(a, b, 34);
            liste.push({
              x: (a + wuerfel(a, b, 32)) * Z2,
              z: (b + wuerfel(a, b, 33)) * Z2,
              w,
              k: 'b' + a + ',' + b,
              y: hoch + 30 + 130 * wuerfel(a, b, 35) - w * 0.1,
              v: wuerfel(a, b, 36) < 0.6 ? 5 : Math.floor(wuerfel(a, b, 38) * 2),
              f: wuerfel(a, b, 37) < 0.5 ? -1 : 1,
              d: 0,
            });
          }
      }
      // small heads of cloud that lie on the sea and take the smoothness from it
      if (koepfe)
        for (let i = -PR; i <= PR; i++)
          for (let j = -PR; j <= PR; j++) {
            const a = pi + i,
              b = pj + j;
            if (i * i + j * j > PR * PR || wuerfel(a, b, 11) > 0.52) continue;
            const g = wuerfel(a, b, 14);
            liste.push({
              x: (a + wuerfel(a, b, 12)) * PZ,
              z: (b + wuerfel(a, b, 13)) * PZ,
              k: 'k' + a + ',' + b,
              w: 90 + 210 * g * g,
              v: Math.floor(wuerfel(a, b, 16) * 2),
              f: wuerfel(a, b, 17) < 0.5 ? -1 : 1,
              d: 0,
            });
          }
      if (koepfe && s.spar < 1) {
        const qi = Math.floor(x / QZ),
          qj = Math.floor(z / QZ);
        for (let i = -QR; i <= QR; i++)
          for (let j = -QR; j <= QR; j++) {
            const a = qi + i,
              b = qj + j;
            if (i * i + j * j > QR * QR || wuerfel(a, b, 21) > 0.55) continue;
            const g = wuerfel(a, b, 24);
            liste.push({
              x: (a + wuerfel(a, b, 22)) * QZ,
              z: (b + wuerfel(a, b, 23)) * QZ,
              k: 'q' + a + ',' + b,
              w: 60 + 90 * g,
              v: Math.floor(wuerfel(a, b, 26) * 2),
              f: wuerfel(a, b, 27) < 0.5 ? -1 : 1,
              d: 0,
            });
          }
      }
      neuerWunsch(liste, x, z);
    }
  };
  const zelle = [],
    zeichne = (x, y, z) => {
      alle.length = 0;
      for (const l of leben.values()) alle.push(l);
      s.zellen.forEach((c, i) => {
        const o = (zelle[i] ??= {});
        Object.assign(o, { x: c.x, z: c.z, zw: c.w, zy: c.y - c.w * 0.42, v: c.v % 4, f: c.f, da: U.zellen.value, dunkel: 1, reif: 2 });
        alle.push(o);
      });
      const da = !!W?.fertig && s.alsKoerper;
      let gross = 0;
      s.wolken.length = 0;
      for (const t of alle) {
        t.d = Math.hypot(t.x - x, t.z - z);
        const h = (t.zy ?? 0) + t.zw * 0.35 - y,
          d3 = Math.hypot(t.d, h),
          an = da ? 1 - smooth(s.naeheVon, s.naeheBis, d3 / t.zw) : 0;
        let a = t.da;
        if (t.zy === undefined && t.zw > 330) a *= 1 - U.start.value * (1 - smooth(0.62, 0.8, Math.hypot(t.x, t.z) / t.zw));
        t.fern = a * clamp(2 - 2 * an) * clamp(t.reif - 1);
        t.raum = a * clamp(2 * an);
        if (t.zw > 260) {
          s.wolken.push({ x: t.x, z: t.z, y: t.zy, w: t.zw, d: t.d, v: t.v, da: t.da * clamp(t.reif - 0.5) });
          gross++;
        }
      }
      alle.sort((a, b) => b.d - a.d);
      s.wolken.sort((a, b) => a.d - b.d);
      const l = alle.length > MT ? alle.slice(-MT) : alle;
      let n = 0;
      for (const t of l) {
        if (t.fern < 0.004) continue;
        ort[n * 4] = t.x;
        ort[n * 4 + 1] = t.z;
        ort[n * 4 + 2] = t.zw;
        ort[n * 4 + 3] = t.zy ?? -9999;
        wie[n * 4] = t.v;
        wie[n * 4 + 1] = t.f;
        wie[n * 4 + 2] = t.fern;
        wie[n * 4 + 3] = t.dunkel;
        n++;
      }
      tg.instanceCount = n;
      for (const q of [ortA, wieA]) {
        q.clearUpdateRanges();
        q.addUpdateRange(0, n * 4);
        q.needsUpdate = true;
      }
      W?.stelle(
        l
          .filter((t) => t.raum > 0.004 || t.reif < 2)
          .map((t) => ({
            x: t.x,
            z: t.z,
            y: t.zy,
            w: t.zw,
            v: t.v,
            f: t.f,
            raum: t.raum,
            reif: t.reif < 0 ? 0 : t.reif,
            dunkel: t.dunkel,
          })),
        true,
      );
      const P = U.spieg.value;
      let k = 0;
      for (const t of s.wolken) {
        if (k >= P.length) break;
        if (t.y === undefined || t.da < 0.3) continue;
        P[k++].set(t.x, t.y + t.w * 0.34, t.z, t.w * 0.4);
      }
      while (k < P.length) P[k++].w = 0;
    };
  s.alsKoerper = true;
  s.naeheVon = 3.0;
  s.naeheBis = 4.0; // bodies up to so many times their own width, then pictures

  const holt = (datei, o) =>
    lader.loadAsync('./welten/spielraum/' + datei).then((t) => {
      t.flipY = false;
      t.premultiplyAlpha = false;
      t.colorSpace = THREE.NoColorSpace;
      Object.assign(t, o);
      t.needsUpdate = true;
      return t;
    });
  let laed = null;
  s.lade = () =>
    (laed ??= Promise.all([
      holt('sea-height.webp', {
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
      }),
      holt('sea-light.webp', {
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        anisotropy: 8,
      }),
      holt('cloud-far.webp', { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 }),
    ])
      .then(([a, b, c]) => {
        U.relief.value = a;
        U.lichtBild.value = b;
        U.tuerme.value = c;
        s.bilder = [a, b, c];
        return W?.lade();
      })
      .then(() => {
        s.fertig = true;
      }));
  s.tuerme = liste;
  s.spar = 0; /* 1: without the smallest clouds, they lie on the larger ones. Only when the headset does not keep up, and they fade out first (U.klein). The setting "Fein" is never touched */
  // spiel: the numbers of the game · auge: his eye in W · nurRaum: only the room of the concept, nothing of the world
  const L = {};
  let nahAlt = null;
  s.bild = (spiel, auge, zeigt, weit = 7600, dt = 0.014) => {
    licht(spiel.hour, L);
    U.zenit.value.fromArray(L.zenit);
    U.glut.value.fromArray(L.glut);
    U.fern.value.fromArray(L.fern);
    U.sonne.value.fromArray(L.sonne).multiplyScalar(1 - 0.72 * spiel.storm);
    U.decke.value.fromArray(L.decke);
    U.hoch.value = L.hoch;
    U.sterne.value = L.sterne;
    U.sturm.value = spiel.storm;
    U.dunst.value = spiel.haze;
    {
      const e = Math.max(-0.05, L.hoch);
      U.sun.value.set(0, Math.sin(e), -Math.cos(e));
    }
    U.augeW.value.copy(auge);
    U.boden.value = spiel.floor === 'clouds' ? 0 : 1;
    const da = s.fertig && zeigt;
    for (const [i, m] of meer.entries()) {
      m.visible = da && spiel.floor !== 'none' && (U.mass.value > 0.05 || (KANTE * 2 ** i * N) / 4 < U.rand.value * 1.5);
      const k = KANTE * 2 ** i,
        mitte = U.mass.value > 0.05 ? auge : NULL;
      m.material.uniforms.stufe.value.set(k, Math.round(mitte.x / k / 2) * k * 2, Math.round(mitte.z / k / 2) * k * 2);
    }
    const wolkig = (da && (spiel.floor === 'clouds' || s.zellen.length > 0)) || (da && spiel.floor === 'water' && spiel.clouds > 0.01);
    for (const m of tuerme) m.visible = wolkig;
    s.tuerme = spiel.floor === 'water' ? leer : liste;
    /* over the water he may fly through every cloud */ if (wolkig) {
      const nah = U.mass.value > 0.05;
      if (nah !== nahAlt) {
        nahAlt = nah;
        leben.clear();
        wunsch = '';
      }
      s.stelle(
        nah ? auge.x : 0,
        nah ? auge.y : 0,
        nah ? auge.z : 0,
        spiel.clouds,
        nah ? weit : U.rand.value + 700,
        nah && spiel.floor === 'clouds',
        spiel.floor === 'water' ? spiel.base : null,
        dt,
      );
    } else W?.stelle(leer, false);
  };
  const NULL = new V();
  s.licht = L;
  s.raus = () => {
    W?.raus();
    for (const t of s.bilder ?? []) t.dispose();
    grau.dispose();
  };
  return s;
}
