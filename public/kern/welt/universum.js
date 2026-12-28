// The universe as a world behind a door: one place, thirteen stops from the nucleus of an atom to everything there is, and no cut in between.
// Everything is loose light. Each point decides for itself whether it can be seen from the eye through the open door; no second picture, no stencil, and the depth is right for both eyes.
//
//   const u = await baueUniversum(maler, szene, { klang, ordner })      small and quick; the points come with
//   await u.lade()                    first what the present size needs, then the rest; may be called without waiting
//   u.tuer({ lage, breite, hoehe, rund })   the opening: matrixWorld with its origin in the middle of the sill, +z into the white room; tuer(null) takes it away
//   u.offen = 0..1                    how far the door is open          u.drin = true   he stands inside; the white opening behind him swings shut and is gone (u.zu). The way back belongs to the core: pause, watch, Esc
//   u.bild(dt, { gast, blick, zoom }) once for every picture            u.bediene(z) -> { weit } | null   pointing at the ladder of sizes and choosing a stop
//   one hand holds and pulls: what he sees turns with it, and swings on a little when let go. Both hands: larger, smaller. The ladder answers only to a grip that begins on it
//   u.handlungen, u.tu(id, wert)      what can be done here, by name. Nothing in this file knows a button: whoever owns the input binds it and shows it.
//   u.raum() / u.stelle(d)            size and turn as plain numbers for the file of the room             u.raus()   everything goes
import { THREE } from '../../vendor/iwsdk.js';
import { geteilt, mobil, AUGE, wuerfler } from '../luft.js';
import { T } from '../sprache.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  weich = (x) => {
    x = klemm(x);
    return x * x * (3 - 2 * x);
  },
  W = Math.PI / 180;
const ABSTAND = 2.6,
  HOCH = 1.36; // where one looks: so far behind the door, so high above its sill
const PC = 3.0857e16,
  AE = 1.496e11,
  ERDE = 6.371e6;

// The stops: size as power of ten (metres that fit between the visitor and the thing), name, how large
export const STUFEN = [
  { id: 'kern', s: -13.95, name: 'Atomkern', mass: '5 Femtometer, 30 000-mal kleiner als das Atom' },
  { id: 'atom', s: -9.62, name: 'Kohlenstoffatom', mass: '0,15 Nanometer' },
  { id: 'dna', s: -8.02, name: 'DNA', mass: '2 Nanometer breit' },
  { id: 'zellkern', s: -4.95, name: 'Zellkern', mass: '6 Tausendstel Millimeter' },
  { id: 'zelle', s: -4.22, name: 'Pflanzenzelle', mass: '45 Tausendstel Millimeter' },
  { id: 'blume', s: -1.08, name: 'Pusteblume', mass: '3 Zentimeter' },
  { id: 'erde', s: 7.28, name: 'Erde', mass: '12 742 Kilometer' },
  { id: 'sonnensystem', s: 13.0, name: 'Sonnensystem', mass: '9 Milliarden Kilometer' },
  { id: 'sterne', s: 16.9, name: 'Nachbarsterne', mass: 'der nächste ist 4,2 Lichtjahre entfernt' },
  { id: 'milchstrasse', s: 21.0, name: 'Milchstraße', mass: '100 000 Lichtjahre' },
  { id: 'netz', s: 24.3, name: 'Kosmisches Netz', mass: 'jeder helle Punkt sind viele Galaxien' },
  { id: 'alles', s: 27.32, name: 'Das beobachtbare Universum', mass: '93 Milliarden Lichtjahre' },
];
const VON = -14.4,
  BIS = 27.38;

// ---- the door in the language of the graphics card
export const TUERBLICK = /* glsl */ `
uniform mat4 tuerKehr; uniform vec4 tuerMass; // half width, height, radius of the arch, 0 = no door
float inTuer(vec2 q){ float o=tuerMass.y-tuerMass.z; float d=q.y>o&&tuerMass.z>.001?tuerMass.z-length(vec2(max(abs(q.x)-(tuerMass.x-tuerMass.z),0.),q.y-o)):min(tuerMass.x-abs(q.x),tuerMass.y-q.y); return smoothstep(0.,.022,min(d,q.y)); }
// where the look from the eye a to the place p goes through the plane of the door; z < 0: not at all
vec3 durchTuer(vec3 a,vec3 p){ vec3 u=(tuerKehr*vec4(a,1.)).xyz, w=(tuerKehr*vec4(p,1.)).xyz; if(w.z>-.002) return vec3(0.,0.,-1.); if(u.z<.0005) return vec3(0.,0.,2.); return vec3(mix(u.xy,w.xy,u.z/(u.z-w.z)),1.); }`;

const PUNKT_V = /* glsl */ `
attribute vec4 ort4; attribute vec4 farbe; attribute vec4 flaeche; varying vec3 f; varying vec3 tq; varying float gross;
uniform float wolkig,weite,skala,gain,hell,rim,cull,minr,maxr,wob,wf,sonnig,rund,gam,nebel,zeit,pix; uniform vec4 mass; uniform vec3 sonne,ton;
${TUERBLICK}
void main(){
  float gr=exp2(mix(mass.x,mass.y,ort4.w*.5+.5)), w=exp2(mix(mass.z,mass.w,farbe.a)); vec3 p=ort4.xyz*weite; float e=1., ph=fract(sin(dot(ort4.xyz,vec3(127.1,311.7,74.7)))*43758.5)*6.2832;
  if(wob>0.){ float o=wf*(.6+.8*fract(ph*7.3))*zeit; p+=wob*vec3(sin(o+ph),sin(o*1.13+ph*1.7+1.),sin(o*.91+ph*2.3+2.)); }
  #ifdef FLACKERT
  { float t=zeit*(.5+.45*fract(ph*3.7))+ph, fr=fract(t), n=floor(t), ro=6.2832*fract(sin(n*12.9+ph*78.2)*4375.5); e=sin(3.1416*fr); e*=e*2.; float c=cos(ro),s=sin(ro); p.xz=mat2(c,s,-s,c)*p.xz; if(fract(ro*5.3)>.5) p.y=-p.y; }
  #endif
  vec3 P=(modelMatrix*vec4(p,1.)).xyz, a=${AUGE}; vec4 q=viewMatrix*vec4(P,1.); gl_Position=projectionMatrix*vec4(q.xyz*min(1.,400./max(length(q.xyz),1.)),1.); float weit=max(-q.z,.02); // what lies beyond the far end of the picture is drawn at its edge
  tq=vec3(0.,0.,2.); if(tuerMass.w>.5){ tq=durchTuer(a,P); if(tq.z<0.){ gl_Position=vec4(0.,0.,9.,1.); return; } }
  #ifdef FLAECHE
  if(dot(flaeche.xyz,flaeche.xyz)>.1){ vec3 n=normalize(mat3(modelMatrix)*flaeche.xyz), r=normalize(P-a); float c=-dot(n,r);
    if(cull>.5){ if(c<=0.) e=0.; else e*=min(1.,c/.12); }
    if(rim<0.) e*=.10+.85*max(0.,dot(n,vec3(-.48,.70,.53)))+2.2*pow(max(0.,dot(n,vec3(-.27,.40,.875))),26.)+.55*pow(max(0.,1.-c),3.); else if(rim>0.) e*=pow(max(0.,1.-abs(c)),rim)*(1.+rim)+.03;
    if(sonnig>.5){ float s=dot(normalize(flaeche.xyz),sonne); if(sonnig<1.5){ float k=clamp((s+.08)/.16,0.,1.); e*=k*k*(.05+max(0.,s)); } else e*=clamp((.05-s)/.18,0.,1.); } }
  #endif
  if(rund>0.) e*=smoothstep(rund,rund*.72,length(p));
  float k=skala*projectionMatrix[1][1]*pix/weit, r=gr*k; e*=smoothstep(.10,.42,weit); if(nebel>0.) e*=exp(-weit*weit*nebel*nebel);
  if(wolkig>.5) e*=1.-smoothstep(.45,1.,r/maxr); float R=clamp(r,minr,maxr), E=gain*w*k*k*e*.64/(R*R); // light over area; what is smaller than a pixel keeps its light, not its size
  float v=pow(E,gam); if(v*hell<.0035){ gl_Position=vec4(0.,0.,9.,1.); return; }
  v=min(v,1.35)*hell; vec3 c=farbe.rgb*farbe.rgb; c/=max(max(c.r,c.g),max(c.b,.001)); f=mix(c,vec3(1.),smoothstep(.7,1.6,v)*.5)*ton*v; f*=max(max(farbe.r,farbe.g),farbe.b);
  #ifdef DUNKEL
  f=vec3(min(.92,1.-exp(-E)));
  #endif
  gross=R*3.; gl_PointSize=gross; tq.z=tq.z>1.5?2.:gross*weit/(projectionMatrix[1][1]*pix)*clamp(-(tuerKehr*vec4(P,1.)).z>0.?(tuerKehr*vec4(a,1.)).z/((tuerKehr*vec4(a,1.)).z-(tuerKehr*vec4(P,1.)).z):1.,0.,1.);
}`;
const PUNKT_F = /* glsl */ `
varying vec3 f; varying vec3 tq; varying float gross; ${TUERBLICK}
void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p)*4.; if(d>1.) discard; float a=exp(-d*4.2)-.015*d; if(tuerMass.w>.5&&tq.z<1.9) a*=inTuer(tq.xy+vec2(p.x,-p.y)*tq.z);
  #ifdef DUNKEL
  gl_FragColor=vec4(f*vec3(.78,.93,1.)*a,0.); // red comes through more easily
  #else
  gl_FragColor=vec4(f*a,1.);
  #endif
}`;

// single large lights: Sun, planets, the nucleus from afar
const GLANZ_V = /* glsl */ `
attribute vec3 farbe; attribute vec2 wie; varying vec3 f; varying vec3 tq; varying float kern; uniform float pix,hell; ${TUERBLICK}
void main(){ vec3 a=${AUGE}; vec4 q=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; float weit=max(-q.z,.02); tq=vec3(0.,0.,2.); if(wie.y<.004){ gl_Position=vec4(0.,0.,9.,1.); return; } if(tuerMass.w>.5){ tq=durchTuer(a,position); if(tq.z<0.){ gl_Position=vec4(0.,0.,9.,1.); return; } float x=(tuerKehr*vec4(a,1.)).z; tq.z=wie.x*pix*projectionMatrix[1][1]*weit/(projectionMatrix[1][1]*pix)*x/(x-(tuerKehr*vec4(position,1.)).z); }
  gl_PointSize=clamp(wie.x*pix*projectionMatrix[1][1],4.,900.); kern=1.; f=farbe*wie.y*hell; }`;
const GLANZ_F = /* glsl */ `
varying vec3 f; varying vec3 tq; varying float kern; ${TUERBLICK}
void main(){ vec2 p=(gl_PointCoord-.5)*2.; float d=length(p); if(d>1.) discard; float s=(1.-d)*(1.-d), a=.0016/(d*d+.0016)+.020*s/(d+.08)+.05*s*s; if(tuerMass.w>.5&&tq.z<900.) a*=inTuer(tq.xy+vec2(p.x,-p.y)*.5*tq.z); vec3 c=f*a; float m=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(mix(c,vec3(m),smoothstep(.6,1.6,m)*.8),1.); }`;

// night behind everything, the Earth as a body, the dusk over the meadow
const HUELLE_F = /* glsl */ `
precision highp float; varying vec3 P; uniform vec3 mitte,sonne,hoch; uniform mat3 drehKehr; uniform float radius,erde,abend,hell,luft,senke; uniform sampler2D tag; ${TUERBLICK}
void main(){ vec3 a=${AUGE}, r=normalize(P-a); float da=1.; if(tuerMass.w>.5){ vec3 q=durchTuer(a,P); if(q.z<0.) discard; if(q.z<1.5) da=inTuer(q.xy); if(da<=0.) discard; }
  vec3 c=vec3(0.); float al=0.; float hoehe=dot(r,hoch)+senke; vec3 o=a-mitte; float l=length(o), b=dot(o,r), h=l-radius, D=b*b-h*(l+radius); bool boden=b<0.&&D>0.;
  if(abend>.002){ // dusk: rose and violet above a thin glowing edge
    float az=dot(normalize(r-hoch*hoehe),normalize(sonne-hoch*dot(sonne,hoch)))*.5+.5; az*=az; float y=max(hoehe,0.);
    vec3 zen=vec3(.050,.045,.105), mitt=vec3(.20,.105,.19), warm=mix(vec3(.24,.12,.17),vec3(.93,.36,.10),az), glut=mix(vec3(.30,.15,.16),vec3(1.,.66,.26),az);
    vec3 k=mix(zen,mitt,exp(-y*4.2)); k=mix(k,warm,exp(-y*11.)*.86); k=mix(k,glut,exp(-y*46.)*.85);
    if(hoehe<0.){ float t=max(-hoehe,0.); k=mix(vec3(.012,.013,.022),warm*.42,exp(-t*15.)*.8)+vec3(.030,.018,.028)*exp(-t*3.); }
    c=k*abend; al=abend; }
  if(erde>.002){ float nah=sqrt(max(l*l-b*b,0.))-radius; vec3 s=normalize(sonne);
    if(boden){ float t=-b-sqrt(D); vec3 n=normalize(o+r*t); float li=dot(n,s), v=max(-dot(n,r),0.); vec3 m=drehKehr*n; vec2 uv=vec2(atan(-m.z,m.x)/6.28318+.5,asin(clamp(m.y,-1.,1.))/3.14159+.5); vec3 bild=textureLod(tag,uv,0.).rgb; bild*=bild;
      float hl=smoothstep(-.10,.30,li); vec3 k=(bild*2.3+vec3(.010,.030,.075))*hl*(.22+.95*max(li,0.))+vec3(.0025,.004,.012)*(1.-hl)+bild*vec3(.018,.028,.060)*(1.-hl); float rand=pow(1.-v,3.2); k+=vec3(.16,.34,.95)*rand*(.05+.85*smoothstep(-.22,.45,li)); k+=vec3(1.,.42,.18)*rand*.35*exp(-li*li*42.); k=sqrt(max(k,0.)); c=mix(c,k,erde); al=max(al,erde); }
    else if(b<0.){ float x=nah/(radius*luft); vec3 n=normalize(o-r*b); float li=dot(n,s); vec3 k=mix(vec3(.12,.30,.95),vec3(.42,.66,1.),exp(-x*2.4))*exp(-x*1.25)*smoothstep(-.30,.40,li)*.95+vec3(1.,.40,.16)*exp(-x*2.)*exp(-pow((li+.05)*5.5,2.))*.55; c+=k*erde*(1.-abend); } }
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; gl_FragColor=vec4(c*hell*da,al*da*hell); }`;

export async function baueUniversum(
  maler,
  szene,
  {
    klang = null,
    ordner = './welten/universum/',
    schrift = true,
    holt = null /* name -> ArrayBuffer, for a place that does not serve .bin */,
  } = {},
) {
  const [B, L] = await Promise.all(
    ['bahn.json', 'liste.json'].map((n) =>
      fetch(ordner + n).then((r) => {
        if (!r.ok) throw new Error('Universum: ' + n + ' fehlt');
        return r.json();
      }),
    ),
  );
  const gruppe = new THREE.Group();
  gruppe.name = 'universum';
  gruppe.visible = false;
  szene.add(gruppe);
  const g = {
    zeit: geteilt.zeit,
    pix: geteilt.pix,
    hell: { value: 0 },
    tuerKehr: { value: new THREE.Matrix4() },
    tuerMass: { value: new THREE.Vector4(0.55, 2.12, 0.55, 0) },
  };
  const I = [1, 0, 0, 0, 1, 0, 0, 0, 1],
    dreh = (x, y, z) => {
      const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, y, z)).elements;
      return [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]];
    },
    mal = (a, b) => {
      const o = new Array(9);
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 3; k++) o[i * 3 + k] = a[i * 3] * b[k] + a[i * 3 + 1] * b[3 + k] + a[i * 3 + 2] * b[6 + k];
      return o;
    };
  const kehrMal = (R, v) => [0, 1, 2].map((i) => R[i] * v[0] + R[3 + i] * v[1] + R[6 + i] * v[2]),
    sunErde = kehrMal(B.ERD, B.sun),
    sunMond = (() => {
      const v = B.sonne.map((x, i) => x - B.mond[i]),
        l = Math.hypot(...v);
      return v.map((x) => x / l);
    })();
  const N0 = [0, 0, 0],
    A = B.andromeda,
    KPC = PC * 1e3,
    MPC = PC * 1e6,
    UM = 1e-6;
  // ---- three things no file brings: the ground between the meadow and the first towns, and the way of the Moon. Without them one size was gone before the next could be seen
  const eigen = {},
    setze = (n, zahl, s0, s1, punkt) => {
      const o = new Float32Array(zahl * 4),
        f = new Float32Array(zahl * 4);
      for (let i = 0; i < zahl; i++) {
        const { p, gr, c } = punkt(i),
          t = klemm((Math.log2(gr) - s0) / (s1 - s0));
        o.set([...p, t * 2 - 1], i * 4);
        f.set([...c, t], i * 4);
      }
      eigen[n] = { o, f };
      L[n] = { n: zahl, B: 1, s: [s0, s1], w: [s0 * 2, s1 * 2], nor: 0, da: true, eigen: true };
    };
  {
    const r = wuerfler(11),
      weiler = Array.from({ length: 1100 }, () => ({ l: 1.7 + 3 * r(), a: 6.2832 * r(), g: 0.015 + 0.05 * r() })),
      glocke = () => (r() + r() + r() - 1.5) * 1.4; // every power of ten gets the same number of lights: grass, then paths and fields, then villages
    setze('boden', 64000, -13, 8, () => {
      let l = -0.5 + 5.1 * r(),
        a = 6.2832 * r(),
        dorf = false;
      if (l > 1.7 && r() < 0.8) {
        const q = weiler[Math.floor(r() * weiler.length)];
        dorf = true;
        l = q.l + glocke() * q.g;
        a = q.a + glocke() * q.g * 2.3;
      }
      const R = 10 ** l,
        x = klemm((l - 0.7) / 1.3),
        h = 0.45 + 0.55 * r(),
        gr = [0.42 * h, 0.8 * h, 0.3 * h],
        we = [0.86 * h, 0.6 * h, 0.3 * h],
        c = dorf
          ? [1, 0.6 + 0.2 * r(), 0.3 + 0.2 * r()]
          : r() < 0.05 * (1 - x)
            ? [1, 0.86, 0.45]
            : gr.map((v, k) => v * (1 - x) + we[k] * x);
      return {
        p: [Math.cos(a) * R, -0.27 - (R * R) / (2 * ERDE), Math.sin(a) * R],
        gr: R * (dorf ? 0.0022 : 0.0013) * (0.6 + 0.8 * r()),
        c,
      };
    });
  }
  {
    const r = wuerfler(5),
      m = B.mond.map((x, i) => x - B.erde[i]),
      l = Math.hypot(...m),
      e = m.map((x) => x / l),
      S = B.sun,
      d = S[0] * e[0] + S[1] * e[1] + S[2] * e[2],
      q = S.map((x, i) => x - d * e[i]),
      ql = Math.hypot(...q);
    setze('mondbahn', 5000, 14, 26, () => {
      const t = r() ** 1.5,
        a = -6.2832 * t,
        R = l * (1 + (r() - 0.5) * 0.004),
        c = 1 - t * 0.78;
      return { p: e.map((x, i) => (x * Math.cos(a) + (q[i] / ql) * Math.sin(a)) * R), gr: l * 0.0022, c: [0.8 * c, 0.88 * c, c] };
    });
  }
  // ---- all layers of light, from far to near. Windows overlap widely: the next size can be made out before the last one is gone. f = window in powers of ten (comes, is there, stays, goes) · g = gain, a number or a course over s
  const LAGEN = [
    { n: 'hintergrund', U: 4.4e26, f: [25.6, 26.5, 40, 41], g: 0.45, rim: 1.6, minr: 1.1 },
    {
      n: 'all_wolke',
      U: 4.4e26,
      f: [24.2, 25.2, 40, 41],
      g: [
        [24, 0.5],
        [25, 0.5],
        [27, 0.16],
      ],
      max: 60,
    },
    {
      n: 'all',
      U: 4.4e26,
      f: [24.1, 25.2, 40, 41],
      g: [
        [24, 1],
        [25, 1.1],
        [26.4, 0.4],
        [27.2, 0.16],
      ],
      minr: 0.95,
    },
    {
      n: 'netz_wolke',
      U: MPC,
      f: [21.2, 23.2, 24.95, 25.7],
      g: [
        [22, 1.2e5],
        [23, 6e4],
        [24, 2.4e4],
        [25.5, 1.6e4],
      ],
      rund: 148,
      nebel: [
        [20.6, 2e-4],
        [22.4, 0.006],
        [23.8, 0.13],
      ],
      max: 30,
    },
    {
      n: 'netz',
      U: MPC,
      f: [20.95, 21.9, 24.95, 25.7],
      g: [
        [20, 3e5],
        [21.2, 3e5],
        [22, 6e5],
        [23, 2.4e5],
        [24, 3e4],
        [25.5, 9e3],
      ],
      rund: 148,
      nebel: [
        [20.6, 2e-4],
        [22.4, 0.006],
        [23.8, 0.12],
      ],
      minr: 0.95,
      max: [
        [22.8, 2.6],
        [24, 12],
      ],
    },
    {
      n: 'netzgal',
      U: MPC,
      f: [18.4, 20.4, 25, 25.7],
      g: [
        [19, 3e4],
        [21.1, 1.3e4],
        [21.6, 7e4],
        [22, 1.5e5],
        [23.5, 2.6e4],
        [25, 7e3],
      ],
      minr: 1.05,
      max: 6,
      rund: 148,
      nebel: [
        [20.6, 2e-4],
        [22.4, 0.006],
        [23.8, 0.09],
      ],
    },
    {
      n: 'spiralen',
      U: MPC,
      f: [21, 21.9, 24.6, 25.4],
      g: [
        [21, 3000],
        [22, 6000],
        [23, 1800],
        [24.5, 260],
      ],
      minr: 0.9,
    },
    { n: 'gal_mini_wolke', off: A.off, R: A.R, U: 1, f: [0, 0, 0, 0], g: 0 },
    { n: 'gal_mini', ...B.tri, f: [20.2, 21.4, 23, 23.8], g: 2.4, minr: 0.8 },
    { n: 'zwerg', ...B.lmc, f: [20.2, 21.4, 23, 23.8], g: 1.6, minr: 0.8 },
    { n: 'zwerg', ...B.smc, f: [20.2, 21.4, 23, 23.8], g: 1.6, minr: 0.8 },
    { n: 'galaxie_wolke', off: A.off, R: A.R, U: A.U, f: [20.7, 21.7, 22.9, 23.7], g: 60, ton: [1, 0.93, 0.84], max: 60 },
    {
      n: 'galaxie',
      off: A.off,
      R: A.R,
      U: A.U,
      f: [20.7, 21.7, 22.9, 23.7],
      g: 100,
      ton: [1, 0.93, 0.84],
      minr: 0.85,
      max: 8,
      teil: [0, 0.5],
    },
    {
      n: 'galaxie_wolke',
      R: B.ECL,
      U: KPC,
      f: [15.6, 17.4, 22.9, 23.7],
      g: [
        [17, 9],
        [18, 7],
        [19.5, 2.2],
        [20.5, 16],
        [22, 46],
      ],
      max: 60,
    },
    {
      n: 'galaxie',
      R: B.ECL,
      U: KPC,
      f: [5, 6.4, 22.9, 23.7],
      g: [
        [7, 44],
        [13, 44],
        [14.6, 12],
        [17, 20],
        [18, 14],
        [19.5, 8],
        [20.5, 22],
        [22, 60],
      ],
      minr: 0.95,
      max: [
        [17.4, 3],
        [19, 10],
      ],
      teil: [0, 0.8],
    },
    { n: 'galaxie_dunkel', R: B.ECL, U: KPC, f: [18.6, 20, 22.8, 23.6], g: 0.55, dunkel: true, max: 40, minr: 1.5, gam: 1 },
    {
      n: 'galaxie',
      R: B.ECL,
      U: KPC,
      f: [5, 6.4, 22.9, 23.7],
      g: [
        [7, 44],
        [13, 44],
        [14.6, 12],
        [17, 20],
        [18, 14],
        [19.5, 8],
        [20.5, 22],
        [22, 60],
      ],
      minr: 0.95,
      max: [
        [17.4, 3],
        [19, 10],
      ],
      teil: [0.8, 1],
    },
    {
      n: 'mitte',
      R: B.ECL,
      U: KPC,
      f: [19.2, 20.2, 22.9, 23.7],
      g: [
        [18, 12],
        [19.5, 8],
        [20.5, 22],
        [22, 60],
      ],
      minr: 0.95,
      max: 10,
    },
    {
      n: 'sterne',
      off: B.sonne,
      R: B.ECL,
      U: PC,
      f: [4.2, 5.6, 19.2, 20.2],
      g: [
        [4, 2.4e-3],
        [5.5, 1.4e-3],
        [7, 2.8e-3],
        [14, 2.8e-3],
        [16, 1.9e-3],
        [17, 1.6e-3],
        [18, 4e-4],
        [19.5, 3e-5],
      ],
      minr: 1.05,
      max: 7,
    },
    { n: 'oort', off: B.sonne, R: B.ECL, U: AE, f: [12.8, 14.2, 16.1, 17.2], g: 0.24, minr: 1 },
    { n: 'kuiper', off: B.sonne, R: B.ECL, U: AE, f: [11.6, 12.4, 14.4, 15.6], g: 40, minr: 0.95 },
    {
      n: 'sonnensystem',
      off: B.sonne,
      R: B.ECL,
      U: AE,
      f: [8.4, 10.2, 14.2, 15.6],
      g: [
        [8.5, 40],
        [10.4, 50],
        [11.4, 34],
      ],
      minr: 1,
      max: [
        [10, 1.7],
        [11, 5],
      ],
    },
    { n: 'mondbahn', off: B.erde, U: 1, f: [7.2, 8.2, 10, 11], g: 7, minr: 1, max: 3 },
    { glanz: true },
    { n: 'mond', off: B.mond, U: 1.7374e6, f: [6.8, 7.8, 9, 9.7], g: 4, cull: 1, sonnig: 1, sonne: sunMond, minr: 1 },
    { huelle: true },
    { n: 'erdetag', off: B.erde, R: B.ERD, U: ERDE, f: [5.6, 6.8, 8.8, 9.5], g: 1.6, cull: 1, sonnig: 1, sonne: sunErde, minr: 0.95 },
    { n: 'wolken', off: B.erde, R: B.ERD, U: ERDE, f: [5.4, 6.6, 8.8, 9.5], g: 0.7, cull: 1, sonnig: 1, sonne: sunErde, minr: 1 },
    {
      n: 'erdenacht',
      off: B.erde,
      R: B.ERD,
      U: ERDE,
      f: [5.4, 6.2, 8.8, 9.5],
      g: [
        [6, 0.03],
        [7.2, 0.07],
      ],
      cull: 1,
      sonnig: 2,
      sonne: sunErde,
      minr: 0.8,
      max: 1.6,
    },
    {
      n: 'region',
      R: B.ERD,
      U: ERDE,
      f: [1.2, 2.2, 6, 6.7],
      g: [
        [1, 5e-5],
        [2.6, 1.6e-4],
        [4.4, 0.0012],
        [6, 0.0014],
      ],
      minr: 1,
      max: 3.5,
    },
    {
      n: 'boden',
      U: 1,
      f: [-1, 0.5, 4.4, 5.6],
      g: [
        [-0.5, 1],
        [0.6, 5],
        [3, 6],
        [5, 5],
      ],
      minr: 1,
      max: 3,
      nebel: 0.02,
    },
    {
      n: 'gras',
      U: 1,
      f: [-1.9, -0.7, 1.6, 2.8],
      ton: [0.9, 1.15, 0.7],
      g: [
        [-0.4, 0.5],
        [0.4, 0.3],
        [1.1, 0.1],
        [2.6, 0.02],
      ],
      minr: 1,
    },
    {
      n: 'feld',
      U: 1,
      f: [-2.6, -1.1, 2.2, 3.2],
      g: [
        [-0.4, 5e-4],
        [1.4, 2.4e-4],
      ],
      minr: 0.95,
      ton: [1, 0.8, 0.58],
    },
    { n: 'flug', U: 0.01, f: [-2.6, -1.6, 1.6, 2.6], g: 5, minr: 0.95, ton: [1, 0.8, 0.58], wob: 0.05, wf: 0.5 },
    {
      n: 'blume_wolke',
      U: 0.01,
      f: [-4.3, -3.2, 1.8, 2.8],
      g: [
        [-1, 0.3],
        [0.5, 0.1],
      ],
      ton: [1, 0.8, 0.58],
      max: 60,
    },
    {
      n: 'blume',
      U: 0.01,
      f: [-4.3, -3.2, 1.8, 2.8],
      g: [
        [-1, 1.25],
        [0.5, 0.5],
        [1.5, 0.1],
      ],
      minr: 0.95,
      ton: [1, 0.84, 0.66],
    },
    {
      n: 'wand_wolke',
      R: B.RD,
      U: UM,
      f: [-6.6, -5, -3, -2.2],
      g: [
        [-4, 2200],
        [-3, 400],
      ],
      max: 70,
    },
    {
      n: 'wand',
      R: B.RD,
      U: UM,
      f: [-6.6, -5, -3, -2.2],
      g: [
        [-4, 2600],
        [-3, 700],
      ],
      rim: 1.2,
      minr: 1,
    },
    {
      n: 'chloro',
      R: B.RD,
      U: UM,
      f: [-6.6, -5.1, -3, -2.2],
      g: [
        [-4, 2.4e4],
        [-3, 5e3],
      ],
      rim: 0.8,
      minr: 1,
      wob: 0.02,
    },
    { n: 'plasma', R: B.RD, U: UM, f: [-6.6, -5.2, -3.6, -3], g: 180, minr: 1, wob: 0.05, wf: 1.5 },
    { n: 'kernhuelle', R: B.RD, U: UM, f: [-7, -6.1, -3.6, -3], g: 6, rim: 1.8, minr: 1 },
    { n: 'nukleolus', R: B.RD, U: UM, f: [-7.2, -6.4, -3.8, -3.2], g: 0.6, wob: 0.01, minr: 1 },
    { n: 'chrom_wolke', R: B.RD, U: UM, f: [-7, -6.2, -3.6, -3], g: 3, max: 60 },
    { n: 'chrom', R: B.RD, U: UM, f: [-8.9, -7.4, -3.6, -3], g: 8, minr: 0.95, wob: 0.0015 },
    { n: 'dna', R: B.RD, U: 1e-9, f: [-10.3, -9.1, -7.2, -6.3], g: 170, rim: -1, cull: 1, minr: 1, max: 9, wob: 0.006, wf: 2.2 },
    {
      n: 'atom',
      off: B.kern,
      U: 1e-10,
      f: [-15.4, -12.6, -9.3, -8.5],
      g: [
        [-14.4, 0.25],
        [-13.6, 0.8],
        [-12.4, 1.4],
        [-10.6, 1.6],
        [-9.9, 0.5],
      ],
      minr: 1.1,
      max: 1.8,
      flackert: true,
    },
    {
      n: 'orbital',
      off: B.kern,
      R: () => dreh(0.35, geteilt.zeit.value * 0.1, 0),
      U: 1e-10,
      f: [-11.7, -10.3, -9.45, -8.6],
      g: [
        [-11.6, 0.004],
        [-11.1, 0.03],
        [-10.6, 0.3],
        [-10.1, 1.1],
      ],
      rim: 1.5,
      minr: 1,
      wob: 0.006,
      wf: 1.6,
    },
    ...B.nukleonen
      .concat([B.proton])
      .map((q, i) => ({
        n: (B.art[i] ?? 1) ? 'nukp' : 'nukn',
        off: () => q.map((x, k) => x + 6e-17 * Math.sin(geteilt.zeit.value * [2.1, 2.6, 1.8][k] + i * 1.9)),
        R: () => dreh(i * 0.7, i * 1.3 + geteilt.zeit.value * 0.25, 0),
        U: 0.86e-15,
        f: [-30, -29, -12.8, -11.8],
        g: 1.3,
        rim: 0.9,
        minr: 1,
      })),
  ].filter((l) => !(l.f && l.f[3] === 0) && (!l.n || L[l.n]));
  const SONNEN = [
    // place, colour, size, strength over s
    {
      off: B.sonne,
      c: [1, 0.84, 0.62],
      gr: (s) => 0.52 * weich((s - 4.8) / 1.6) * (1 - 0.55 * weich((s - 15) / 2.2)),
      h: (s) => 1.5 * (1 - weich((s - 18) / 1.2)) * weich((s - 5.4) / 1),
    },
    ...B.planeten.map((off, i) => ({
      off,
      c: [
        [0.9, 0.8, 0.7],
        [1, 0.88, 0.65],
        [0.45, 0.7, 1],
        [1, 0.5, 0.3],
        [1, 0.8, 0.55],
        [1, 0.88, 0.62],
        [0.6, 0.95, 1],
        [0.42, 0.55, 1],
      ][i],
      gr: () => [0.05, 0.07, 0.08, 0.055, 0.11, 0.1, 0.085, 0.085][i],
      h: (s) => 0.95 * weich((s - 10.6) / 0.8) * (1 - weich((s - 13.7) / 1)),
    })),
    { off: B.kern, c: [1, 0.72, 0.62], gr: () => 0.16, h: (s) => 1.1 * weich((s + 13.4) / 0.9) * (1 - weich((s + 9.5) / 0.6)) },
    { off: B.galzentrum, c: [1, 0.74, 0.42], gr: (s) => 0.2, h: (s) => 0.22 * weich((s - 16) / 1.4) * (1 - weich((s - 22.5) / 1)) },
    // Earth, Moon and the galaxies stay to be seen when their bodies are smaller than a point. New lights go to the end: the companion counts them by place
    { off: B.erde, c: [0.42, 0.68, 1], gr: (s) => 0.2, h: (s) => 0.9 * weich((s - 7.7) / 0.9) * (1 - weich((s - 10.4) / 1)) },
    { off: B.mond, c: [0.86, 0.9, 1], gr: () => 0.06, h: (s) => 0.8 * weich((s - 7.6) / 0.8) * (1 - weich((s - 9.8) / 0.9)) },
    { off: B.galzentrum, c: [0.78, 0.86, 1], gr: () => 0.15, h: (s) => 0.75 * weich((s - 21.4) / 0.8) * (1 - weich((s - 23.6) / 1.1)) },
    { off: A.off, c: [0.8, 0.86, 1], gr: () => 0.11, h: (s) => 0.55 * weich((s - 21.6) / 0.8) * (1 - weich((s - 23.6) / 1.1)) },
  ];

  // ---- building
  const formen = new Map(),
    geladen = new Map();
  let nr = 0;
  const lauf = (g, s) => {
    if (typeof g === 'number') return g;
    if (s <= g[0][0]) return g[0][1];
    for (let i = 1; i < g.length; i++)
      if (s < g[i][0]) {
        const t = (s - g[i - 1][0]) / (g[i][0] - g[i - 1][0]);
        return Math.exp(Math.log(g[i - 1][1]) * (1 - t) + Math.log(g[i][1]) * t);
      }
    return g.at(-1)[1];
  };
  const fenster = (s, [a, b, c, d]) => weich(s < b ? (s - a) / (b - a) : 1 - (s - c) / (d - c)),
    still = (o) => {
      o.frustumCulled = false;
      o.raycast = () => {};
      o.renderOrder = 18.05 + nr++ * 0.0022;
      o.matrixAutoUpdate = false;
      o.visible = false;
      gruppe.add(o);
      return o;
    };
  const form = (n) => {
    if (formen.has(n)) return formen.get(n);
    const f = new THREE.BufferGeometry();
    formen.set(n, f);
    return f;
  };
  for (const [n, q] of Object.entries(eigen)) {
    const f = form(n),
      a = new THREE.BufferAttribute(q.o, 4);
    f.setAttribute('position', a);
    f.setAttribute('ort4', a);
    f.setAttribute('farbe', new THREE.BufferAttribute(q.f, 4));
    f.boundingSphere = new THREE.Sphere(new V(), 1e9);
  }
  const glanzForm = new THREE.BufferGeometry();
  for (const [n, k] of [
    ['position', 3],
    ['farbe', 3],
    ['wie', 2],
  ])
    glanzForm.setAttribute(n, new THREE.BufferAttribute(new Float32Array(SONNEN.length * k), k).setUsage(THREE.DynamicDrawUsage));
  SONNEN.forEach((q, i) => glanzForm.attributes.farbe.setXYZ(i, ...q.c));
  const add = {
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      toneMapped: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
    },
    leerBild = new THREE.DataTexture(new Uint8Array([8, 20, 50, 255]), 1, 1);
  leerBild.needsUpdate = true;
  const hinter = new THREE.Group(),
    nacht = still(
      new THREE.Mesh(
        new THREE.SphereGeometry(700, 32, 20),
        new THREE.ShaderMaterial({
          ...add,
          side: THREE.BackSide,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          uniforms: { a: { value: 0 } },
          vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader: 'uniform float a; void main(){ gl_FragColor=vec4(vec3(.004,.004,.010)*a,a); }',
        }),
      ),
    );
  hinter.renderOrder = -1;
  hinter.add(nacht);
  gruppe.add(hinter); // black once the visitor is inside, behind everything else there is
  let glanz, huelle;
  const hu = {
    mitte: { value: new V() },
    sonne: { value: new V() },
    hoch: { value: new V(0, 1, 0) },
    drehKehr: { value: new THREE.Matrix3() },
    radius: { value: 1 },
    erde: { value: 0 },
    abend: { value: 0 },
    senke: { value: 0 },
    luft: { value: 0.03 },
    tag: { value: leerBild },
  };
  for (const l of LAGEN) {
    if (l.glanz) {
      glanz = still(
        new THREE.Points(
          glanzForm,
          new THREE.ShaderMaterial({ ...add, uniforms: { ...g }, vertexShader: GLANZ_V, fragmentShader: GLANZ_F }),
        ),
      );
      continue;
    }
    if (l.huelle) {
      huelle = still(
        new THREE.Mesh(
          new THREE.SphereGeometry(600, 32, 20),
          new THREE.ShaderMaterial({
            ...add,
            side: THREE.BackSide,
            blendDst: THREE.OneMinusSrcAlphaFactor,
            uniforms: { ...g, ...hu },
            vertexShader:
              'varying vec3 P; void main(){ vec4 w=modelMatrix*vec4(position,1.); P=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
            fragmentShader: HUELLE_F,
          }),
        ),
      );
      continue;
    }
    const i = L[l.n];
    l.u = {
      ...g,
      weite: { value: i.B },
      skala: { value: 1 },
      gain: { value: 0 },
      rim: { value: l.rim ?? 0 },
      cull: { value: l.cull ?? 0 },
      minr: { value: l.minr ?? 1 },
      maxr: { value: 20 },
      wob: { value: l.wob ?? 0 },
      wf: { value: l.wf ?? 1 },
      wolkig: { value: +/_wolke$/.test(l.n) },
      sonnig: { value: l.sonnig ?? 0 },
      rund: { value: l.rund ?? 0 },
      gam: { value: l.gam ?? (l.n.endsWith('_wolke') ? 0.85 : 0.62) },
      nebel: { value: 0 },
      mass: { value: new THREE.Vector4(...i.s, ...i.w) },
      sonne: { value: new V(...(l.sonne ?? N0)) },
      ton: { value: new V(...(l.ton ?? [1, 1, 1])) },
    };
    l.o = still(
      new THREE.Points(
        form(l.n),
        new THREE.ShaderMaterial({
          ...add,
          ...(l.dunkel ? { blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcColorFactor } : {}),
          defines: { ...(i.nor ? { FLAECHE: 1 } : {}), ...(l.dunkel ? { DUNKEL: 1 } : {}), ...(l.flackert ? { FLACKERT: 1 } : {}) },
          uniforms: l.u,
          vertexShader: PUNKT_V,
          fragmentShader: PUNKT_F,
        }),
      ),
    );
    l.o.name = l.n;
    l.da = 0;
  }
  const anteil = (n) => (/_wolke|_dunkel|staub/.test(n) ? 1 : mobil ? 0.34 : 1);
  // sparks that drift in every power of ten: without them the great voids would show no motion
  const staub = [0, 1, 2].map(() => {
    const n = mobil ? 500 : 1400,
      r = wuerfler(3),
      p = new Int16Array(n * 4),
      f = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      const R = 10 ** (r() - 1),
        z = 2 * r() - 1,
        a = 6.283 * r(),
        q = Math.sqrt(1 - z * z),
        t = r();
      p.set([q * Math.cos(a) * R * 32767, z * R * 32767, q * Math.sin(a) * R * 32767, 0], i * 4);
      f.set([190 + 60 * t, 215, 255 - 90 * t, 90 + 165 * r() * r()], i * 4);
    }
    const G = new THREE.BufferGeometry(),
      a = new THREE.BufferAttribute(p, 4, true);
    G.setAttribute('position', a);
    G.setAttribute('ort4', a);
    G.setAttribute('farbe', new THREE.BufferAttribute(f, 4, true));
    const u = {
      ...g,
      weite: { value: 1 },
      skala: { value: 1 },
      gain: { value: 1 },
      rim: { value: 0 },
      cull: { value: 0 },
      minr: { value: 1.1 },
      maxr: { value: 3 },
      wob: { value: 0 },
      wf: { value: 1 },
      wolkig: { value: 0 },
      sonnig: { value: 0 },
      rund: { value: 0 },
      gam: { value: 1 },
      nebel: { value: 0 },
      mass: { value: new THREE.Vector4(-20, -19, -3, 0) },
      sonne: { value: new V() },
      ton: { value: new V(1, 1, 1) },
    };
    return {
      u,
      o: still(
        new THREE.Points(
          G,
          new THREE.ShaderMaterial({
            ...add,
            uniforms: u,
            vertexShader: PUNKT_V.replace('E=gain*w*k*k*e*.64/(R*R)', 'E=gain*w*e'),
            fragmentShader: PUNKT_F,
          }),
        ),
      ),
    };
  });

  // ---- the white opening back
  const heimweg = still(
    new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 4.4),
      new THREE.ShaderMaterial({
        ...add,
        side: THREE.DoubleSide,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: { ...g, da: { value: 0 }, mass: { value: new THREE.Vector3(0.55, 2.12, 0.55) } },
        vertexShader:
          'varying vec2 q; uniform vec3 mass; void main(){ q=position.xy+vec2(0.,mass.y*.5); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 q; uniform float da; uniform vec3 mass; void main(){ float o=mass.y-mass.z; float d=q.y>o&&mass.z>.001?mass.z-length(vec2(max(abs(q.x)-(mass.x-mass.z),0.),q.y-o)):min(mass.x-abs(q.x),mass.y-q.y); d=min(d,q.y); float t=smoothstep(0.,.02,d), y=clamp(q.y/mass.y,0.,1.); vec3 c=mix(vec3(.80,.82,.86),vec3(.965,.968,.975),smoothstep(0.,.45,y)); float hof=exp(min(d,0.)*5.5)*.20*(1.-t)*smoothstep(1.7,.9,abs(q.x))*smoothstep(-1.1,-.3,q.y)*smoothstep(3.2,2.5,q.y); gl_FragColor=vec4((c*t+vec3(.72,.80,1.)*hof)*da,t*da); }`,
      }),
    ),
  );

  // ---- the ladder of sizes, and the name of what one sees
  const leiter = schrift ? baueLeiter() : null;
  function baueLeiter() {
    const H = 1.72,
      y = (s) => ((s - VON) / (BIS - VON) - 0.5) * H,
      n = 42,
      p = [],
      c = [],
      gr = [],
      platz = STUFEN.map((q) => y(q.s));
    for (let k = 0; k < 40; k++)
      for (let i = 1; i < platz.length; i++) {
        const d = 0.068 - (platz[i] - platz[i - 1]);
        if (d > 0) {
          platz[i] += d / 2;
          platz[i - 1] -= d / 2;
        }
      }
    /* the names keep a distance from each other, the points stay where they belong */ for (let i = 0; i < n; i++) {
      p.push(0, y(Math.ceil(VON) + i), 0);
      c.push(0.55, 0.6, 0.75);
      gr.push(0.006);
    }
    for (const q of STUFEN) {
      p.push(0, y(q.s), 0);
      c.push(1, 0.82, 0.56);
      gr.push(0.02);
    }
    p.push(0, 0, 0);
    c.push(1, 1, 1);
    gr.push(0.034);
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    G.setAttribute('farbe', new THREE.Float32BufferAttribute(c, 3));
    G.setAttribute('gr', new THREE.Float32BufferAttribute(gr, 1));
    const u = { pix: geteilt.pix, da: { value: 0 }, wahl: { value: -1 } },
      w = new THREE.Group();
    const o = new THREE.Points(
      G,
      new THREE.ShaderMaterial({
        ...add,
        uniforms: u,
        vertexShader: `attribute vec3 farbe; attribute float gr; varying vec3 f; uniform float pix,da,wahl; void main(){ vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; float an=1.-step(.5,abs(float(gl_VertexID)-wahl)); gl_PointSize=max(2.5,gr*(1.+an)*2.2*projectionMatrix[1][1]*pix/max(-q.z,.1)); f=farbe*da*(gr<.01?.5:.9+.5*an); }`,
        fragmentShader:
          'varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p)*4.; if(d>1.) discard; gl_FragColor=vec4(f*(exp(-d*5.)-.0067),1.); }',
      }),
    );
    const tafel = (breit, hoch, dichte) => {
      const k = document.createElement('canvas');
      k.width = breit * dichte;
      k.height = hoch * dichte;
      const b = new THREE.CanvasTexture(k);
      b.colorSpace = THREE.NoColorSpace;
      b.anisotropy = 4;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(breit, hoch),
        new THREE.ShaderMaterial({
          ...add,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          uniforms: { t: { value: b }, da: { value: 0 } },
          vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader:
            'varying vec2 u; uniform sampler2D t; uniform float da; void main(){ vec4 c=texture2D(t,u); float h=min(.62,textureLod(t,u,4.5).a*1.5); gl_FragColor=vec4(c.rgb*c.a,max(c.a,h))*da; }',
        }),
      );
      return { m, k, g: k.getContext('2d'), b, dichte };
    };
    const namen = tafel(0.92, H + 0.16, 620),
      titel = tafel(1.9, 0.34, 620);
    namen.m.position.set(0.5, 0, 0);
    for (const q of [o, namen.m, titel.m]) {
      q.frustumCulled = false;
      q.raycast = () => {};
      q.renderOrder = 18.19;
    }
    w.add(o, namen.m);
    w.visible = titel.m.visible = false;
    gruppe.add(w, titel.m);
    const F = '"Segoe UI", system-ui, sans-serif';
    let war = null;
    const male = (wahl) => {
      if (wahl === war) return;
      war = wahl;
      const { g: x, k, dichte } = namen;
      x.clearRect(0, 0, k.width, k.height);
      x.textBaseline = 'middle';
      STUFEN.forEach((q, i) => {
        x.font = `${i === wahl ? 600 : 400} ${0.044 * dichte}px ${F}`;
        x.fillStyle = i === wahl ? '#fff6ea' : '#d9d5e6';
        x.globalAlpha = i === wahl ? 1 : 0.78;
        x.fillText(T(q.name), 8, (0.5 - platz[i] / (H + 0.16)) * k.height);
      });
      namen.b.needsUpdate = true;
    };
    male(-1);
    let steht = null,
      nenne = null;
    const schreibe = (q) => {
      const { g: x, k, dichte } = titel;
      x.clearRect(0, 0, k.width, k.height);
      if (q) {
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillStyle = '#fff6ea';
        x.font = `600 ${0.105 * dichte}px ${F}`;
        x.fillText(T(q.name), k.width / 2, k.height * 0.3);
        x.fillStyle = '#d9d5e6';
        x.font = `400 ${0.062 * dichte}px ${F}`;
        x.fillText(T(q.mass), k.width / 2, k.height * 0.74);
      }
      titel.b.needsUpdate = true;
    };
    return {
      w,
      titel,
      y,
      H,
      platz,
      male,
      bild(dt, da, s, stufe) {
        u.da.value = namen.m.material.uniforms.da.value = da;
        w.visible = da > 0.01;
        const a = G.attributes.position;
        a.setY(a.count - 1, y(s));
        a.needsUpdate = true;
        u.wahl.value = war >= 0 && war !== null ? n + war : -1;
        const d = titel.m.material.uniforms.da;
        if (stufe !== nenne) {
          nenne = stufe;
        }
        if (steht !== nenne) {
          d.value = Math.max(0, d.value - dt * 3.2);
          if (d.value <= 0 && nenne) {
            schreibe(nenne);
            steht = nenne;
          }
          if (!nenne && d.value <= 0) steht = null;
        } else d.value += ((nenne ? da : 0) - d.value) * (1 - Math.exp(-dt * 3));
        titel.m.visible = d.value > 0.01;
      },
    };
  }

  // ---- where everything stands in the room
  const griffe = new Map(),
    achse = new V(1, 0, 0),
    quer = new V();
  let kipp = 0,
    kippSoll = 0,
    wg = 0,
    wk = 0,
    doppel = null; // who holds what; the tilt and the axis it goes around; how fast it swings on
  const lage = new THREE.Matrix4(),
    M = new THREE.Matrix4(),
    rz = new Float64Array(9),
    F = new V(),
    _v = new V(),
    _a = new V(),
    Rm = new Float64Array(9);
  let s = 21,
    gier = 0,
    gierSoll = 0,
    v = 0,
    flug = null,
    uhr = 0,
    ruhe = 9,
    hand = null,
    masse = { breite: 1.1, hoehe: 2.12, rund: 0.55 },
    helligkeit = 0,
    tuerDa = false,
    laedt = null,
    hebe = 0,
    steht = 0,
    zu = 0,
    sprung = true;
  const ort = (off, D, ziel, aus) => {
    const x = ((off[0] - ziel[0]) / D) * ABSTAND,
      y = ((off[1] - ziel[1]) / D) * ABSTAND,
      z = ((off[2] - ziel[2]) / D) * ABSTAND;
    return aus.set(
      rz[0] * x + rz[1] * y + rz[2] * z + F.x,
      rz[3] * x + rz[4] * y + rz[5] * z + F.y,
      rz[6] * x + rz[7] * y + rz[8] * z + F.z,
    );
  };
  const richte = (l, D, ziel) => {
    const R = typeof l.R === 'function' ? l.R() : (l.R ?? I),
      off = typeof l.off === 'function' ? l.off() : (l.off ?? N0),
      k = ((l.U ?? 1) / D) * ABSTAND;
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) Rm[i * 3 + j] = (rz[i * 3] * R[j] + rz[i * 3 + 1] * R[3 + j] + rz[i * 3 + 2] * R[6 + j]) * k;
    ort(off, D, ziel, _v);
    l.o.matrix.set(Rm[0], Rm[1], Rm[2], _v.x, Rm[3], Rm[4], Rm[5], _v.y, Rm[6], Rm[7], Rm[8], _v.z, 0, 0, 0, 1);
    l.o.matrixWorldNeedsUpdate = true;
    l.u.skala.value = k;
  };
  // what the companion can show here at this size (see begleiter.js): the bodies that shine now, the galaxies next door, and the next stops on the ladder
  let steht_ = null;
  const SONNENNAMEN = ['sonne', 'merkur', 'venus', null, 'mars', 'jupiter', 'saturn', 'uranus', 'neptun', 'atomkern', 'galaxienmitte'],
    WORT = {
      sonne: 'Sonne',
      merkur: 'Merkur',
      venus: 'Venus',
      mars: 'Mars',
      jupiter: 'Jupiter',
      saturn: 'Saturn',
      uranus: 'Uranus',
      neptun: 'Neptun',
      atomkern: 'Atomkern',
      galaxienmitte: 'Mitte der Milchstraße',
    };
  const ziele = () => {
    if (!api.drin || !steht_) return [];
    const da = (id, name, off) => ({ id, name: T(name), wo: (v) => ort(off, steht_.D, steht_.ziel, v) }),
      l = [];
    if (s > 5.6 && s < 13.8) l.push(da('erde', 'Erde', B.erde));
    if (s > 7.4 && s < 10.6) l.push(da('mond', 'Mond', B.mond));
    SONNEN.forEach((q, i) => {
      if (SONNENNAMEN[i] && q.h(s) > 0.12) l.push(da(SONNENNAMEN[i], WORT[SONNENNAMEN[i]], q.off));
    });
    if (s > 21.2 && s < 24.4) l.push(da('andromeda', 'Andromeda', B.andromeda.off), da('dreiecksnebel', 'Dreiecksnebel', B.tri.off));
    if (s > 21 && s < 23.6) l.push(da('magellan', 'Magellansche Wolke', B.lmc.off));
    if (leiter?.w.visible) {
      const i = STUFEN.indexOf(naechste(s));
      for (const j of [i + 1, i - 1])
        if (STUFEN[j])
          l.push({
            id: 'stufe-' + STUFEN[j].id,
            name: T(j > i ? 'Größer: {0}' : 'Kleiner: {0}', T(STUFEN[j].name)),
            wo: (v) => v.set(0, leiter.y(STUFEN[j].s), 0).applyMatrix4(leiter.w.matrixWorld),
          });
    }
    return l;
  };
  const naechste = (x) => STUFEN.reduce((a, b) => (Math.abs(b.s - x) < Math.abs(a.s - x) ? b : a));
  const dateien = new Map(),
    datei = (n) => {
      if (!dateien.has(n)) {
        const p = holt
          ? holt(n)
          : fetch(ordner + n + '.bin').then((r) => {
              if (!r.ok) throw new Error('Universum: ' + n);
              return r.arrayBuffer();
            });
        dateien.set(n, p);
        p.catch(() => dateien.delete(n));
      }
      return dateien.get(n);
    }; // several sets may lie in one file (kuerze.py)
  const hole = async (n) => {
    if (L[n].eigen) return;
    if (geladen.has(n)) return geladen.get(n);
    const p = (async () => {
      const i = L[n],
        b = await datei(i.pack ?? n),
        o = i.ab ?? 0,
        f = form(n),
        a = new THREE.BufferAttribute(new Int16Array(b, o, i.n * 4), 4, true);
      f.setAttribute('position', a);
      f.setAttribute('ort4', a);
      f.setAttribute('farbe', new THREE.BufferAttribute(new Uint8Array(b, o + i.n * 8, i.n * 4), 4, true));
      if (i.nor) f.setAttribute('flaeche', new THREE.BufferAttribute(new Int8Array(b, o + i.n * 12, i.n * 4), 4, true));
      f.boundingSphere = new THREE.Sphere(new V(), 1e9);
      i.da = true;
    })();
    geladen.set(n, p);
    p.catch(() => geladen.delete(n));
    return p;
  };

  const zeigtLeiter = (q) => {
    if (!leiter?.w.visible) return null;
    let b = null,
      m = 1.9 * W;
    STUFEN.forEach((st, i) => {
      for (const x of [0, 0.1, 0.22, 0.34]) {
        _a.set(x, x ? leiter.platz[i] : leiter.y(st.s), 0)
          .applyMatrix4(leiter.w.matrixWorld)
          .sub(q.ort);
        const weit = _a.length(),
          w = Math.acos(klemm(_a.dot(q.richt) / weit, -1, 1));
        if (w < m) {
          m = w;
          b = { i, weit };
        }
      }
    });
    const o = aufLeiter(q);
    if (o && Math.abs(o.x) < 0.06 && Math.abs(o.y) < 0.92) b = { i: b?.i ?? -1, weit: o.weit, linie: true };
    return b;
  };
  const aufLeiter = (q) => {
    quer.set(0, 0, 1).transformDirection(leiter.w.matrixWorld);
    _a.setFromMatrixPosition(leiter.w.matrixWorld).sub(q.ort);
    const n = q.richt.dot(quer),
      weit = _a.dot(quer) / n;
    if (Math.abs(n) < 0.1 || !(weit > 0)) return null;
    _a.copy(q.ort).addScaledVector(q.richt, weit);
    leiter.w.worldToLocal(_a);
    return { x: _a.x, y: _a.y, weit };
  };
  // what the hands hold, once for every picture. Returns the pull of both hands when they do not use the triggers the room watches
  const halte = (dt, gast, zoom) => {
    if (!griffe.size) {
      doppel = null;
      return zoom;
    }
    if (!(dt > 0) || !api.drin) {
      griffe.clear();
      return zoom;
    }
    for (const [z, g] of griffe)
      if (!z.da || !(z.druck || z.fasst)) {
        griffe.delete(z);
        if (g.i >= 0 && g.art !== 'dreh' && z.da && g.zeit < 0.5 && g.weg < 0.09) api.tu('fly-to', STUFEN[g.i].id);
      }
    if (griffe.size > 1 && !zoom) {
      const [a, b] = [...griffe.keys()].filter((z) => z.seite !== 'maus').sort((a, b) => (a.seite < b.seite ? -1 : 1));
      if (b && (a.fasst || b.fasst)) {
        _a.subVectors(b.ort, a.ort);
        const d = Math.max(0.05, _a.length()),
          w = Math.atan2(-_a.z, _a.x),
          neu = !doppel;
        if (neu) doppel = { d, w };
        zoom = { faktor: d / doppel.d, dreh: Math.atan2(Math.sin(w - doppel.w), Math.cos(w - doppel.w)), neu };
      }
    } else doppel = null;
    const beide = !!zoom || griffe.size > 1;
    quer.set(F.z - gast.z, 0, gast.x - F.x).multiplyScalar(-1);
    if (quer.lengthSq() < 1e-4) quer.set(1, 0, 0);
    quer.normalize(); // his right hand side, seen towards the thing
    for (const [z, g] of griffe) {
      g.zeit += dt;
      const o = _v.copy(z.ort).sub(gast),
        az = Math.atan2(z.richt.dot(quer), z.richt.x * quer.z - z.richt.z * quer.x),
        el = Math.asin(klemm(z.richt.y, -1, 1));
      if (!g.ort || beide) {
        if (beide) {
          g.weg = 9;
          g.art = 'dreh';
          wg = wk = 0;
        }
        (g.ort ??= new V()).copy(o);
        g.az = az;
        g.el = el;
        continue;
      }
      const maus = z.seite === 'maus',
        x = (o.x - g.ort.x) * quer.x + (o.z - g.ort.z) * quer.z,
        y = o.y - g.ort.y,
        da = Math.atan2(Math.sin(az - g.az), Math.cos(az - g.az)),
        dx = maus ? da * 2.6 : x * 3.4 + da * 2,
        dy = maus ? (el - g.el) * 2.4 : y * 3 + (el - g.el) * 1.7;
      g.ort.copy(o);
      g.az = az;
      g.el = el;
      g.weg += Math.abs(dx) + Math.abs(dy);
      if (g.art === 'linie') {
        if (g.weg < 0.09) continue;
        const p = aufLeiter(z);
        if (!p) continue;
        flug = null;
        ruhe = 0;
        v = 0;
        s += (klemm((p.y / leiter.H + 0.5) * (BIS - VON) + VON, VON, BIS) - s) * (1 - Math.exp(-dt * 9));
        g.weit = p.weit;
        continue;
      }
      if (g.art === 'name') {
        if (g.weg < 0.12) continue;
        g.art = 'dreh';
        g.weit = klemm(F.distanceTo(z.ort), 0.6, 2.6);
      }
      if (Math.abs(kipp) + Math.abs(kippSoll) < 0.04) achse.copy(quer).transformDirection(kehrLage.copy(lage).invert()).setY(0).normalize();
      const frei = neigbar(s);
      gierSoll += dx;
      kippSoll = klemm(kippSoll - dy * frei, -1.25, 1.25);
      const t = 1 - Math.exp(-dt * 14);
      wg += (klemm(dx / dt, -7, 7) - wg) * t;
      wk += (klemm((-dy * frei) / dt, -4, 4) - wk) * t;
    }
    return zoom;
  };
  const kehrLage = new THREE.Matrix4(),
    neigbar = (s) => 1 - fenster(s, [-3, -2.3, 6.5, 7.2]); // on the ground the horizon stays level: there one only looks around
  const api = {
    gruppe,
    STUFEN,
    ziele,
    offen: 1,
    drin: false,
    dunkel: false /* the night stands around him already while he is still on his way through the door */,
    tafeln: 1 /* how much of the words and the ladder shows */,
    hinten: 0,
    /* how far behind the visitor's first step the way back stands */ stufe: null,
    fortschritt: 0,
    // what can be done here. `art`: achse = a value for every picture (per second), schritt = once, ziel = with the name of a stop
    handlungen: [
      {
        id: 'zoom',
        art: 'achse',
        name: T('Größer und kleiner'),
        vorschlag: { haende: 'beide-kneifen', controller: ['beide-trigger', 'stick-rechts-hoch'], maus: 'rad', tasten: ['+', '-'] },
      },
      {
        id: 'turn-world',
        art: 'achse',
        name: T('Drehen'),
        vorschlag: { haende: 'kneifen-ziehen', controller: ['trigger-ziehen'], maus: 'ziehen', tasten: ['ArrowLeft', 'ArrowRight'] },
      },
      {
        id: 'fly-to',
        art: 'ziel',
        name: T('Zu einer Größe reisen'),
        vorschlag: { haende: 'zeigen-kneifen', controller: ['trigger'], maus: 'klick', tasten: ['1-9'] },
      },
      { id: 'next-scale', art: 'schritt', name: T('Nächste Größe'), vorschlag: { tasten: ['PageUp'] } },
      { id: 'previous-scale', art: 'schritt', name: T('Vorige Größe'), vorschlag: { tasten: ['PageDown'] } },
      { id: 'home-scale', art: 'schritt', name: T('Zurück zur Milchstraße'), vorschlag: { controller: ['a'], tasten: ['Home'] } },
    ],
    // zoom: a push, + goes into the small (powers of ten per second) · turn-world: radians · fly-to: id of a stop, or a power of ten
    tu(id, wert = 1) {
      if (id === 'zoom') {
        flug = null;
        ruhe = 0;
        v = klemm(v - wert, -7, 7);
        return true;
      }
      if (id === 'turn-world') {
        gierSoll += wert;
        return true;
      }
      const zu =
        id === 'home-scale'
          ? STUFEN.find((q) => q.id === 'milchstrasse')
          : id === 'fly-to'
            ? (STUFEN.find((q) => q.id === wert) ?? (Number.isFinite(wert) ? { s: klemm(wert, VON, BIS) } : null))
            : id === 'next-scale'
              ? STUFEN.find((q) => q.s > (flug?.b ?? s) + 0.2)
              : id === 'previous-scale'
                ? STUFEN.findLast((q) => q.s < (flug?.b ?? s) - 0.2)
                : null;
      if (!zu) return false;
      if (id === 'home-scale') kippSoll = wg = wk = 0;
      const w = Math.abs(zu.s - s);
      if (w < 0.02) return true;
      flug = { a: s, b: zu.s, t: 0, dauer: klemm(1.5 + 0.3 * w, 1.6, 8.5) };
      v = 0;
      klang?.waehlt?.();
      return true;
    },
    get ort() {
      return F;
    },
    get s() {
      return s;
    },
    get fliegt() {
      return !!flug;
    },
    get zu() {
      return zu >= 1;
    },
    get lagen() {
      return LAGEN;
    },
    get glanz() {
      return glanz;
    },
    aus() {
      helligkeit = 0;
      gruppe.visible = false;
    },
    tuer(t) {
      tuerDa = !!t;
      if (t) {
        lage.copy(t.lage);
        masse = { breite: t.breite ?? 1.1, hoehe: t.hoehe ?? 2.12, rund: t.rund ?? 0 };
        hebe = t.hebe ?? 0;
        /* the floor of the world, so far above the sill */ heimweg.material.uniforms.mass.value.set(
          masse.breite / 2,
          masse.hoehe,
          masse.rund,
        );
      }
    },
    raum: () => ({ kind: 'universe', s: +(flug?.b ?? s).toFixed(2), turn: +gier.toFixed(2), tilt: +kipp.toFixed(2) }),
    stelle(d) {
      if (Number.isFinite(d?.s)) s = klemm(d.s, VON, BIS);
      if (Number.isFinite(d?.turn)) gier = gierSoll = d.turn;
      kipp = kippSoll = Number.isFinite(d?.tilt) ? klemm(d.tilt, -1.25, 1.25) : 0;
      wg = wk = 0;
      achse.set(1, 0, 0);
      griffe.clear();
      v = 0;
      flug = null;
      sprung = true;
    },
    // everything, the nearest sizes first; `nur`: only what is needed near the present size
    async lade(nur = false) {
      const weg = (l) => (l.f ? Math.max(0, l.f[0] - s, s - l.f[3]) : 99),
        n = [
          ...new Set(
            LAGEN.filter((l) => l.n)
              .sort((a, b) => weg(a) - weg(b))
              .filter((l) => !nur || weg(l) < 0.5)
              .map((l) => l.n),
          ),
        ];
      if (!hu.tag.geholt && (!nur || Math.abs(s - 8) < 3)) {
        hu.tag.geholt = true;
        new THREE.TextureLoader().load(
          ordner + 'erde.jpg',
          (t) => {
            t.colorSpace = THREE.NoColorSpace;
            t.generateMipmaps = false;
            t.minFilter = THREE.LinearFilter;
            t.wrapS = THREE.RepeatWrapping;
            hu.tag.value = t;
          },
          undefined,
          () => {
            hu.tag.geholt = false;
          },
        );
      }
      let fertig = 0;
      for (let i = 0; i < n.length; i += 4) {
        await Promise.all(n.slice(i, i + 4).map(hole));
        fertig += 4;
        if (!nur) api.fortschritt = Math.min(1, fertig / n.length);
      }
      if (!nur) dateien.clear();
      return api;
    },
    // gives the points back to the card and to the memory; `nah`: what the present size needs stays, for the look through the door
    entlade(nah = false) {
      const weg = (l) => (l.f ? Math.max(0, l.f[0] - s, s - l.f[3]) : 99),
        bleibt = new Set(nah ? LAGEN.filter((l) => l.n && weg(l) < 0.5).map((l) => l.n) : []);
      for (const n of [...geladen.keys()]) {
        if (bleibt.has(n) || !L[n].da) continue;
        geladen.delete(n);
        L[n].da = false;
        for (const l of LAGEN)
          if (l.n === n) {
            l.da = 0;
            l.o.visible = false;
          }
        const f = form(n);
        f.dispose();
        for (const k of Object.keys(f.attributes)) f.deleteAttribute(k);
      }
      dateien.clear();
      if (hu.tag.geholt && !(nah && Math.abs(s - 8) < 3)) {
        hu.tag.value.dispose?.();
        hu.tag.value = leerBild;
        hu.tag.geholt = false;
      }
      api.fortschritt = 0;
    },
    // z.z: the hand itself (or the mouse). Trigger, side button and pinch are the same grip. A short grip on a name flies there, a grip on the line of the ladder pulls the size along, every other grip turns what he sees
    bediene(q) {
      const z = q.z ?? q;
      if (!api.drin || !q.da) return null;
      const g = griffe.get(z);
      if (g) {
        if (g.art === 'name') api.gezeigt = g.i;
        return { weit: g.weit, gewaehlt: false };
      }
      const b = zeigtLeiter(q);
      if (b && b.i >= 0) api.gezeigt = b.i;
      if (!(z.start || z.fasstStart)) return b && { weit: b.weit, stufe: STUFEN[b.i], gewaehlt: false };
      const n = {
        art: b?.linie ? 'linie' : b ? 'name' : 'dreh',
        i: b?.i ?? -1,
        weit: b?.weit ?? klemm(F.distanceTo(q.ort), 0.6, 2.6),
        zeit: 0,
        weg: 0,
        ort: null,
        richt: new V(),
      };
      griffe.set(z, n);
      wg = wk = 0;
      return { weit: n.weit, gewaehlt: true };
    },
    get griffe() {
      return griffe;
    },
    get gier() {
      return gier;
    },
    get kipp() {
      return kipp;
    },
    bild(dt, { gast, blick = null, zoom = null, tun = null } = {}) {
      dt = Math.min(dt, 0.05);
      uhr += dt;
      const soll = api.offen > 0.003 || api.drin ? 1 : 0;
      helligkeit += ((api.drin ? 1 : klemm(api.offen)) - helligkeit) * (1 - Math.exp(-dt * 6));
      gruppe.visible = soll > 0 || helligkeit > 0.01;
      if (!gruppe.visible) return;
      if (tun && api.drin && dt > 0) {
        // the common core of all rooms hands in what is being done, by name (steuerung)
        const w = tun.wert('zoom'),
          q = tun.wert('turn-world'),
          z = tun.zug('zoom');
        if (z !== null && z !== undefined) zoom = { faktor: z, dreh: tun.zug('turn-world') ?? 0 };
        else if (w) {
          flug = null;
          ruhe = 0;
          v += (-w * (2.5 + 4.5 * Math.abs(w)) - v) * (1 - Math.exp(-dt * 8)); /* full stick: seven powers of ten in a second */
        }
        if (q || tun.wert('turn-keys')) gierSoll += (q || tun.wert('turn-keys')) * dt * 1.2;
        for (const id of ['next-scale', 'previous-scale', 'home-scale']) if (tun.start(id)) api.tu(id);
      }
      zoom = halte(dt, gast, zoom);
      if (!griffe.size && (wg || wk)) {
        gierSoll += wg * dt;
        kippSoll = klemm(kippSoll + wk * dt, -1.25, 1.25);
        wg *= Math.exp(-dt * 1.9);
        wk *= Math.exp(-dt * 2.8);
        if (Math.abs(wg) + Math.abs(wk) < 0.004) wg = wk = 0;
      } // let go, it swings on a little
      // both hands (or both triggers): apart = into the small. One wide pull is about two powers of ten, and it keeps gliding when let go
      if (zoom && api.drin) {
        flug = null;
        ruhe = 0;
        const l = Math.log10(Math.max(0.05, zoom.faktor));
        if (!hand || zoom.neu) hand = { l, d: zoom.dreh ?? 0 };
        const ds = -(l - hand.l) * 3.4;
        s = klemm(s + ds, VON, BIS);
        v += (ds / Math.max(dt, 0.004) - v) * 0.25;
        gierSoll += ((zoom.dreh ?? 0) - hand.d) * 1.2;
        hand = { l, d: zoom.dreh ?? 0 };
      } else hand = null;
      if (flug) {
        flug.t += dt / flug.dauer;
        const x = klemm(flug.t),
          e = x * x * x * (x * (x * 6 - 15) + 10);
        s = flug.a + (flug.b - flug.a) * e;
        if (flug.t >= 1) {
          s = flug.b;
          flug = null;
        }
      } else if (!hand) {
        ruhe += dt;
        s += v * dt;
        v *= Math.exp(-dt * (ruhe < 0.12 ? 1.2 : 2.3));
        if (s < VON || s > BIS) {
          s = klemm(s, VON, BIS);
          v = 0;
        }
        const n = naechste(s),
          d = n.s - s;
        if (ruhe > 0.35 && Math.abs(v) < 0.35 && Math.abs(d) < 0.55) {
          v *= Math.exp(-dt * 3);
          s += d * (1 - Math.exp(-dt * 1.5));
        }
      } // near a stop it settles there by itself
      {
        const t = 1 - Math.exp(-dt * (griffe.size || wg || wk ? 18 : 7));
        gier += (gierSoll - gier) * t;
        kipp += (kippSoll - kipp) * t;
      }
      const kw = kipp * neigbar(s),
        ck = Math.cos(kw),
        sk = Math.sin(kw),
        ax = achse.x,
        az = achse.z;
      const x = klemm((s - B.s0) / B.ds, 0, B.ziel.length - 1.001),
        i = Math.floor(x),
        f = x - i,
        z0 = B.ziel[i],
        z1 = B.ziel[i + 1],
        ziel = [0, 1, 2].map((k) => z0[k] * (1 - f) + z1[k] * f),
        D = 10 ** s,
        nei = B.neig[i] * (1 - f) + B.neig[i + 1] * f;
      const w = gier + 0.16 * Math.sin(uhr * 0.11) * weich((Math.abs(s - 2) - 3) / 2),
        cw = Math.cos(w),
        sw = Math.sin(w),
        e = lage.elements,
        q0 = B.dreh[i],
        q1 = B.dreh[i + 1];
      for (let k = 0; k < 3; k++) {
        const a = q0[k] * (1 - f) + q1[k] * f,
          b = q0[3 + k] * (1 - f) + q1[3 + k] * f,
          c = q0[6 + k] * (1 - f) + q1[6 + k] * f,
          X0 = cw * a + sw * c,
          Z0 = -sw * a + cw * c,
          m = (ax * X0 + az * Z0) * (1 - ck),
          X = X0 * ck - az * b * sk + ax * m,
          Y = b * ck + (az * X0 - ax * Z0) * sk,
          Z = Z0 * ck + ax * b * sk + az * m;
        for (let j = 0; j < 3; j++) rz[j * 3 + k] = e[j] * X + e[4 + j] * Y + e[8 + j] * Z;
      }
      steht_ = { D, ziel };
      F.set(0, hebe + HOCH - ABSTAND * Math.sin(nei), -ABSTAND * Math.cos(nei)).applyMatrix4(lage); // on the ground one looks down at it, everywhere else straight ahead
      g.hell.value = helligkeit;
      g.tuerKehr.value.copy(lage).invert();
      g.tuerMass.value.set(masse.breite / 2, masse.hoehe, masse.rund, tuerDa && !api.drin ? 1 : 0);
      nacht.visible = api.drin || api.dunkel;
      gruppe.renderOrder = api.drin ? -1 : 0;
      /* inside, the world lies behind everything the room draws */ if (nacht.visible) {
        nacht.matrix.makeTranslation(gast.x, gast.y, gast.z);
        nacht.material.uniforms.a.value = 1;
      }
      for (const l of LAGEN) {
        if (!l.n) continue;
        const nun = fenster(s, l.f),
          da = (l.jetzt = sprung ? nun : Math.max(nun, (l.jetzt ?? 0) * Math.exp(-dt * 4.5))),
          i = L[l.n];
        /* what goes takes its time, however fast he zooms */ l.da += ((i.da ? 1 : 0) - l.da) * (1 - Math.exp(-dt * 2.5));
        const k = da * l.da;
        l.o.visible = k > 0.002;
        if (!l.o.visible) continue;
        const t =
            anteil(l.n) *
            klemm(
              da * 2.4,
              0.1,
              1,
            ) /* what only just shows needs few points, each of them brighter; so two sizes at once cost hardly more than one */,
          [a, b] = l.teil ?? [0, 1];
        l.o.geometry.setDrawRange(0, Infinity);
        l.von = Math.floor(i.n * a);
        l.bis = Math.floor(i.n * (a + (b - a) * t));
        l.u.gain.value = (lauf(l.g, s) * k) / t;
        if (l.nebel) l.u.nebel.value = lauf(l.nebel, s);
        l.u.maxr.value = l.max ? lauf(l.max, s) : 22;
        l.u.minr.value = (l.minr ?? 1) * (mobil ? 1.15 : 1);
        richte(l, D, ziel);
      }
      sprung = false;
      {
        const p = glanzForm.attributes.position,
          h = glanzForm.attributes.wie;
        let da = 0;
        SONNEN.forEach((q, i) => {
          ort(q.off, D, ziel, _v);
          const h_ = _v.distanceTo(gast) < 400 ? q.h(s) : q.h(s);
          _a.subVectors(_v, gast);
          const l = _a.length();
          if (l > 300) _v.copy(gast).addScaledVector(_a, 300 / l);
          p.setXYZ(i, _v.x, _v.y, _v.z);
          h.setXY(i, q.gr(s), h_);
          da += h_;
        });
        p.needsUpdate = h.needsUpdate = true;
        glanz.visible = da > 0.003;
      }
      {
        const er = fenster(s, [5.2, 6.1, 8.9, 9.6]),
          ab = fenster(s, [-3, -1.6, 4.6, 6]);
        hu.erde.value = er;
        hu.abend.value = ab;
        huelle.visible = er > 0.002 || ab > 0.002;
        if (huelle.visible) {
          huelle.matrix.makeTranslation(gast.x, gast.y, gast.z);
          const r = (ERDE / D) * ABSTAND,
            R = Math.min(r, 400);
          ort(B.erde, D, ziel, _v);
          if (R < r) {
            _a.copy(gast).sub(_v).normalize();
            _v.addScaledVector(_a, r - R);
            if (!Number.isFinite(_v.x) || r > 1e6) _v.set(gast.x, F.y - (0.27 / D) * ABSTAND - R, gast.z);
          }
          hu.mitte.value.copy(_v);
          {
            const h = Math.max(0, gast.distanceTo(_v) - R),
              k = r / (r + h);
            hu.senke.value = Math.sqrt(Math.max(0, 1 - k * k));
          }
          /* the higher he stands, the deeper lies the horizon */ hu.radius.value = R;
          const S = B.sun;
          hu.sonne.value.set(
            rz[0] * S[0] + rz[1] * S[1] + rz[2] * S[2],
            rz[3] * S[0] + rz[4] * S[1] + rz[5] * S[2],
            rz[6] * S[0] + rz[7] * S[1] + rz[8] * S[2],
          );
          hu.hoch.value.set(rz[1], rz[4], rz[7]);
          const E = B.ERD,
            m = hu.drehKehr.value.elements;
          for (let a = 0; a < 3; a++)
            for (let b = 0; b < 3; b++) m[b * 3 + a] = rz[b * 3] * E[a] + rz[b * 3 + 1] * E[3 + a] + rz[b * 3 + 2] * E[6 + a];
        }
      }
      {
        const leere = [
          [-14.4, 0.5],
          [-13.4, 1],
          [-10.8, 1],
          [-10, 0.35],
          [-7, 0.12],
          [-3.2, 0.1],
          [-2.6, 0],
          [8.6, 0],
          [9.4, 0.35],
          [11, 0.3],
          [14, 0.2],
          [15, 0.4],
          [17, 0.1],
          [18.4, 0.1],
          [20.4, 0],
          [21.4, 0.25],
          [22.6, 0.2],
          [23.4, 0],
          [26.4, 0],
          [26.8, 1],
          [27.4, 1],
        ];
        let h = 0;
        for (let i = 1; i < leere.length; i++)
          if (s >= leere[i - 1][0] && s < leere[i][0])
            h = leere[i - 1][1] + ((leere[i][1] - leere[i - 1][1]) * (s - leere[i - 1][0])) / (leere[i][0] - leere[i - 1][0]);
        staub.forEach((l, j) => {
          const z = Math.floor(s) + j - 1,
            a = s - z,
            k = klemm(Math.min((2 - a) / 0.6, (a + 1) / 0.6)) * h;
          l.o.visible = k > 0.01;
          if (!l.o.visible) return;
          l.u.gain.value = k * 1.3;
          const R = 30 * 10 ** -a,
            w = z * 1.1;
          M.makeRotationY(w);
          l.o.matrix
            .copy(M)
            .scale(_v.set(R, R, R))
            .setPosition(F);
          l.o.matrixWorldNeedsUpdate = true;
          l.u.skala.value = R;
        });
      }
      if (!api.drin) steht = zu = 0;
      else if (api.tafeln >= 1) {
        steht += dt;
        if (steht > 0.5) zu = Math.min(1, zu + dt / 1.1);
      } // once he has arrived, the door closes behind him, around the hinge at its edge
      heimweg.visible = api.drin && tuerDa && zu < 1;
      if (heimweg.visible) {
        const b = masse.breite / 2;
        heimweg.matrix
          .copy(lage)
          .multiply(M.makeTranslation(-b, masse.hoehe / 2, api.hinten))
          .multiply(M.makeScale(Math.max(0.001, 1 - weich(zu)), 1, 1))
          .multiply(M.makeTranslation(b, 0, 0));
        heimweg.matrixWorldNeedsUpdate = true;
        heimweg.material.uniforms.da.value = helligkeit * api.tafeln * weich((1 - zu) / 0.35);
      }
      const n = naechste(s);
      api.stufe = Math.abs(n.s - s) < 0.62 && (!flug || flug.b === n.s) ? n : null;
      if (leiter) {
        leiter.w.position.set(-1.42, HOCH, -1.95).applyMatrix4(lage);
        _a.set(gast.x, leiter.w.position.y, gast.z);
        leiter.w.lookAt(_a);
        leiter.titel.m.position.set(0, 0.3, -2.0).applyMatrix4(lage);
        leiter.titel.m.lookAt(gast);
        leiter.male(api.gezeigt ?? -1);
        leiter.bild(dt, api.drin ? helligkeit * api.tafeln : 0, s, api.drin ? api.stufe : null);
        api.gezeigt = null;
      }
    },
    raus() {
      szene.remove(gruppe);
      gruppe.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose?.();
      });
      hu.tag.value.dispose?.();
    },
  };
  for (const l of LAGEN)
    if (l.n)
      l.o.onBeforeRender = (r, sz, k, geo) => {
        geo.setDrawRange(l.von ?? 0, (l.bis ?? 0) - (l.von ?? 0));
      }; // two layers may share one set of points and draw different parts of it
  return api;
}
