// The music room as a world behind a door: twelve strings of light over still water. What one plays grows as a landscape, in the direction of the string:
//   piano raises mountains, harp plants trees of light, violins light the sky, cello draws currents through the water. All strings belong to one pentatonic scale, so nothing can sound wrong.
//   When nobody plays, the landscape plays its own melody back, softly. The notes are the room: its file holds nothing but them.
// The same calls as welt/universum.js: tuer, offen, bild, drin, lade, entlade, raum, stelle, bediene, tu, aus, raus. More, all optional:
//   u.sichern = true          something new is worth saving (welten.js does it)      u.ziele()    what there is to point at      u.platz   where a companion does not stand in the way (angle to the right of the view)
import { THREE } from '../../vendor/iwsdk.js';
import { geteilt, mobil, AUGE, wuerfler } from '../luft.js';
import { T } from '../sprache.js';
import { TUERBLICK } from './universum.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  weich = (x) => {
    x = klemm(x);
    return x * x * (3 - 2 * x);
  },
  W = Math.PI / 180,
  zu = (x, z, dt, k) => x + (z - x) * (1 - Math.exp(-dt * k));

export const TOENE = [55, 57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81],
  NAMEN = ['G', 'A', 'C', 'D', 'E', 'G', 'A', 'C', 'D', 'E', 'G', 'A'],
  S = TOENE.length;
export const STIMMEN = [
  { id: 'klavier', name: 'Klavier', was: 'hebt Berge', c: [1, 0.7, 0.66], hoch: 0 },
  { id: 'harfe', name: 'Harfe', was: 'pflanzt Bäume', c: [1, 0.85, 0.52], hoch: 0 },
  { id: 'geigen', name: 'Geigen', was: 'entzünden den Himmel', c: [0.74, 0.6, 1], hoch: 0 },
  { id: 'cello', name: 'Cello', was: 'zieht Ströme durchs Wasser', c: [0.4, 0.84, 1], hoch: -12 },
];
const HOECHSTENS = 160,
  BAEUME = 6,
  KANON = 10.5 * W; // notes that are kept; trees behind one string; the angle between two summits on the map of the mountains
// where the summits lie on that map (werkzeug/berge.cpp) and how far each one reaches
const FERN = [335, 410, 350, 318, 396, 338, 415, 322, 380, 336, 405, 345],
  GIPFEL = [58, 84, 62, 78, 104, 92, 118, 74, 108, 70, 90, 56].map((h, i) => {
    const a = (i - 5.5) * KANON;
    return new THREE.Vector4(Math.sin(a) * FERN[i], -Math.cos(a) * FERN[i], h * 1.15 + 46, h);
  });

// ---- the melody as plain characters for the room file: two for every note, voice and string, then pause before it and strength
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-',
  PAUSEN = [0, 0.16, 0.32, 0.48, 0.64, 0.96, 1.4, 2.2];
export const schreibe = (lied) => {
  let s = '';
  for (const n of lied) {
    let p = 0;
    PAUSEN.forEach((x, i) => {
      if (Math.abs(x - n.d) < Math.abs(PAUSEN[p] - n.d)) p = i;
    });
    s += ABC[n.st * S + n.i] + ABC[p * 8 + Math.round(klemm(n.v) * 7)];
  }
  return Object.fromEntries((s.match(/.{1,40}/g) ?? []).map((t, i) => ['n' + i, t]));
};
export const liesLied = (d) => {
  let s = '';
  for (let i = 0; i < 9; i++) s += typeof d?.['n' + i] === 'string' ? d['n' + i] : '';
  const l = [];
  for (let i = 0; i + 1 < s.length && l.length < HOECHSTENS; i += 2) {
    const a = ABC.indexOf(s[i]),
      b = ABC.indexOf(s[i + 1]);
    if (a < 0 || b < 0 || a >= S * 4) continue;
    l.push({ st: Math.floor(a / S), i: a % S, d: PAUSEN[b >> 3], v: (b & 7) / 7 });
  }
  return l;
};

// ---- the light of the place, one function of a direction: for the sky, the haze and the mirror
const LICHT = /* glsl */ `
uniform sampler2D rausch; uniform vec4 stand[${S}], puls[${S}]; uniform float zeit, weite, abend; uniform vec3 sonne;
vec4 st(int i){ return i<0||i>${S - 1}?vec4(0.):stand[i]; } vec4 pu(int i){ return i<0||i>${S - 1}?vec4(0.):puls[i]; }
float warm(vec3 d){ return dot(normalize(d.xz+1e-5),normalize(sonne.xz))*.5+.5; }
vec3 grund(vec3 d){ float y=max(d.y,0.), w=warm(d), g=w*w*(3.-2.*w);
  vec3 tief=mix(vec3(.105,.105,.26),vec3(1.10,.40,.13),g), guertel=mix(vec3(.62,.25,.36),vec3(.92,.40,.22),g), mitt=mix(vec3(.19,.12,.33),vec3(.36,.17,.32),g), zen=mix(vec3(.022,.028,.105),vec3(.040,.040,.135),g);
  vec3 c=mix(tief,guertel,smoothstep(0.,.13,y)); c=mix(c,mitt,smoothstep(.09,.38,y)); c=mix(c,zen,smoothstep(.28,.95,y)); return c*abend; }
vec3 himmel(vec3 d,float lod){ vec3 c=grund(d); float y=max(d.y,0.), w=warm(d);
  float s=max(dot(d,sonne),0.); c+=vec3(1.,.50,.18)*(pow(s,9.)*.30+pow(s,90.)*.75+smoothstep(.99955,.99985,s)*3.)*abend;
  // clouds: long torn veils, lit from below by the sun that is just gone
  vec2 p=d.xz/(y+.16); vec2 q=p*vec2(.050,.085)+vec2(zeit*.00042,zeit*.00018); vec4 n1=textureLod(rausch,q,lod); vec4 n2=textureLod(rausch,q*2.7+n1.xy*.22+vec2(-zeit*.0005,.3),lod), n3=textureLod(rausch,q*8.1+n2.yx*.16,lod);
  float n=n1.x*.50+n2.x*.32+n3.x*.18, dicht=smoothstep(.49,.70,n)*smoothstep(.015,.10,y)*(1.-smoothstep(.55,.95,y)*.6), rand=smoothstep(.49,.58,n)-smoothstep(.60,.74,n);
  vec3 kern=mix(vec3(.20,.12,.30),vec3(.42,.17,.22),w), saum=mix(vec3(1.02,.42,.46),vec3(1.5,.66,.26),w); c=mix(c,(mix(saum,kern,smoothstep(.52,.74,n))+saum*rand*.35)*abend,dicht*.80);
  // northern lights: one curtain that hangs where the violins have played
  float a=atan(d.x,-d.z); if(abs(a)<weite*7.5&&y>.10){ for(int k=0;k<2;k++){ float fk=float(k), az=a+(.10*sin(a*3.1+zeit*.045+fk*2.)+.05*sin(y*6.-zeit*.07+fk))*min(1.,weite*7.); float f=clamp(az/weite+5.5,-1.,12.), fl=floor(f), fr=fract(f); fr=fr*fr*(3.-2.*fr); int i=int(fl); float L=mix(st(i).z,st(i+1).z,fr), P=mix(pu(i).z,pu(i+1).z,fr); if(L<.004) continue;
      float falte=textureLod(rausch,vec2(az*1.15+fk*.37,zeit*.0032+fk*.2),0.).x, strahl=textureLod(rausch,vec2(az*5.5+fk*.61+falte*.4,zeit*.006),0.).y, fuss=.205+.10*(falte-.5)+.045*fk+.03*sin(az*5.+fk*3.+zeit*.05), h=y-fuss; float v=smoothstep(-.018,.022,h)*exp(-max(h,0.)*(5.6-2.4*strahl)), unten=exp(-pow(h*26.,2.));
      vec3 fa=mix(vec3(.12,.92,.66),mix(vec3(.24,.44,1.),vec3(.78,.28,.95),smoothstep(.16,.46,h)),smoothstep(.02,.22,h)); c+=(fa*v*(.25+1.15*smoothstep(.30,.72,strahl))+vec3(.75,.42,.85)*unten*.10*strahl)*L*(.62+.85*P)*(1.-.42*fk); } }
  return c; }
vec3 ton(vec3 c){ c=1.-exp(-c*1.18); return pow(max(c,0.),vec3(.4545)); }
float korn(vec2 p){ return (fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; }`;

const DOM_F = /* glsl */ `
precision highp float; varying vec3 P; uniform mat3 kehr; uniform vec3 mitte; uniform float hell; uniform sampler2D wellen, spiegel; uniform vec4 ringe[8]; ${TUERBLICK} ${LICHT}
vec2 hang(vec2 p){ return texture2D(wellen,p).xy*2.-1.; }
void main(){ vec3 a=${AUGE}, r=normalize(P-a); float da=1.; if(tuerMass.w>.5){ vec3 q=durchTuer(a,P); if(q.z<0.) discard; if(q.z<1.5) da=inTuer(q.xy); if(da<=0.) discard; }
  vec3 v=kehr*r, c; if(v.y>=0.) c=himmel(v,0.); else {
    float h=max(a.y-mitte.y,.05), t=min(h/max(-v.y,1e-4),4000.); vec2 p=(kehr*(a-mitte)).xz+v.xz*t; float weit=1./(1.+t*.010);
    vec2 s=(hang(p*.045+vec2(zeit*.0040,zeit*.0026))*.55+hang(p*.13+vec2(-zeit*.0085,zeit*.0062))*.45+hang(p*.42+vec2(zeit*.016,zeit*.021))*.30)*.052*weit; float glut=0.;
    for(int i=0;i<8;i++){ float al=zeit-ringe[i].z; if(al<0.||al>7.) continue; vec2 q=p-ringe[i].xy; float l=length(q), k=l-al*1.25; if(l>11.) continue; s+=q/max(l,.05)*sin(k*9.)*exp(-k*k*2.4)*exp(-al*.6)*ringe[i].w*.12/(1.+l*.4); glut+=(exp(-k*k*9.)*.35+exp(-l*l*2.)*exp(-al*1.2)*.6)*exp(-al*.7)*ringe[i].w; }
    vec3 n=normalize(vec3(-s.x,1.,-s.y)), R=reflect(v,n); R.y=abs(R.y); float f=.13+.87*pow(1.-clamp(-dot(v,n),0.,1.),3.6);
    vec2 uv=vec2(atan(R.x,-R.z)/6.28318+.5,sqrt(asin(clamp(R.y,0.,1.))/1.5708)); c=textureLod(spiegel,uv,clamp(1.6-t*.02,.0,1.6)).rgb*f*.90+vec3(.010,.013,.040)*abend;
    // the currents of the cello: threads of light that come from the horizon to the string
    float ra=length(p), wo=atan(p.x,-p.y)/weite+5.5; int i=int(floor(wo+.5)); vec4 z=st(i); if(z.w>.004&&ra>1.6){ float fi=float(i), quer=(wo-fi)*weite*ra, dr=(sin(ra*.21-zeit*.22+fi*2.)*.10+sin(ra*.073+zeit*.10+fi)*.13)*weite*ra, b=.035+ra*.0042, g=0.; quer+=s.x*4.; float rahmen=smoothstep(.5,.34,abs(wo-fi));
      for(int k=0;k<3;k++){ float fk=float(k)-1., m=quer-dr-fk*.14*weite*ra*(1.+.5*sin(ra*.13+zeit*.17+fk*2.+fi)); float fl=textureLod(rausch,vec2(ra*.055/(1.+ra*.008)+zeit*.040+fk*.31,fi*.13+fk*.2),0.).x; g+=exp(-m*m/(b*b))*smoothstep(.30,.72,fl)*(1.-.35*abs(fk))+exp(-m*m/(b*b*60.))*.050; }
      c+=mix(vec3(.16,.62,1.),vec3(.50,.95,1.),smoothstep(3.,40.,ra))*g*rahmen*z.w*(.62+1.5*pu(i).w)*smoothstep(1.6,4.5,ra)*exp(-ra*.012)*(.9+.5*f); }
    c+=vec3(1.,.72,.50)*glut*.22; c=mix(c,grund(vec3(v.x,.012,v.z)),1.-exp(-t*.0021)); }
  gl_FragColor=vec4((ton(c)+korn(gl_FragCoord.xy))*da*hell,da*hell); }`;

// ---- the mountains: a ring of ground from the map, drawn from far to near so that they need no depth. `SPIEGEL` = once more, unrolled into the picture for the water
const BERG_V = /* glsl */ `
uniform sampler2D karte; uniform mat3 hin; uniform vec3 mitte, gast; uniform vec4 gipfel[${S}]; uniform vec4 stand[${S}], puls[${S}]; uniform float weite, rest; varying vec4 g; varying vec3 lo; varying vec2 u; varying float dreh, pul; varying vec3 P;
void main(){ float ac=position.x, r=position.y; vec2 q=vec2(sin(ac),-cos(ac))*r; u=q/1080.+.5; float H=textureLod(karte,u,0.).r*130.;
  float s=.0006, L=.0006*rest, pp=0.; for(int i=0;i<${S};i++){ float k=max(0.,1.-distance(q,gipfel[i].xy)/(gipfel[i].z*1.12)); k*=k*k; s+=k; L+=k*stand[i].x; pp+=k*puls[i].x; } L/=s; pp/=s;
  float A=${(6 * KANON).toFixed(5)}, m=weite/${KANON.toFixed(5)}, a=abs(ac)<A?ac*m:sign(ac)*(A*m+(abs(ac)-A)*(3.14159-A*m)/(3.14159-A)); dreh=a-ac; float h=H*L; lo=vec3(sin(a)*r,h-1.2*(1.-smoothstep(0.,2.,h)),-cos(a)*r); g=vec4(h,L,r,H); pul=pp;
  #ifdef SPIEGEL
  gl_Position=vec4(a/3.14159,sqrt(max(atan(lo.y-1.5,r),0.)/1.5708)*2.-1.,0.,1.);
  #else
  vec3 w=hin*lo+vec3(gast.x,mitte.y,gast.z); P=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  #endif
}`;
const BERG_F = /* glsl */ `
precision highp float; varying vec4 g; varying vec3 lo; varying vec2 u; varying float dreh, pul; varying vec3 P; uniform sampler2D karte; uniform float hell; ${TUERBLICK} ${LICHT}
void main(){ if(g.x<.05) discard; float da=1.;
  #ifndef SPIEGEL
  if(tuerMass.w>.5){ vec3 q=durchTuer(${AUGE},P); if(q.z<0.) discard; if(q.z<1.5) da=inTuer(q.xy); if(da<=0.) discard; }
  #endif
  float e=1./1024.; vec2 k=texture2D(karte,u).rg; float hx=texture2D(karte,u+vec2(e,0.)).r-texture2D(karte,u-vec2(e,0.)).r, hz=texture2D(karte,u+vec2(0.,e)).r-texture2D(karte,u-vec2(0.,e)).r; vec3 n=normalize(vec3(-hx*130.*g.y/2.11,1.,-hz*130.*g.y/2.11)); float c0=cos(dreh), s0=sin(dreh); n.xz=vec2(c0*n.x-s0*n.z,s0*n.x+c0*n.z);
  vec3 d=normalize(vec3(lo.x,lo.y-1.5,lo.z)), S=normalize(sonne+vec3(0.,.16,0.)); float hoch=g.x, kante=smoothstep(.52,.80,k.g), mulde=smoothstep(.50,.25,k.g), fein=texture2D(rausch,u*23.).x;
  float schnee=smoothstep(.50,.72,n.y+(fein-.5)*.34)*smoothstep(8.,40.,hoch+22.*(fein-.5)); vec3 al=mix(vec3(.15,.115,.16),vec3(.90,.88,1.),schnee);
  float li=max(dot(n,S),0.); vec3 c=al*(vec3(1.75,.62,.36)*li*smoothstep(4.,46.,hoch)+vec3(.165,.150,.33)*(.45+.55*n.y)+vec3(.30,.115,.17)*max(dot(n,normalize(vec3(-d.x,.35,-d.z))),0.)*.55)*(1.-.42*mulde)*abend;
  c+=vec3(1.,.50,.26)*pul*(.12+.9*kante)*smoothstep(0.,50.,hoch)*.85; // the light of a note runs along the ridges
  vec3 fern=grund(vec3(d.x,.030,d.z)); float dunst=1.-exp(-(g.z-120.)*.0016-exp(-hoch*.085)*1.35); c=mix(c,fern*1.02,clamp(dunst,0.,1.)); float al2=smoothstep(.05,2.2,hoch);
  #ifdef SPIEGEL
  gl_FragColor=vec4(c*al2,al2);
  #else
  gl_FragColor=vec4((ton(c)+korn(gl_FragCoord.xy))*al2*da*hell,al2*da*hell);
  #endif
}`;

// ---- loose light: trees, drifting sparks, the lights on the summits, notes on their way. Everything ends in this one piece
const PUNKT = /* glsl */ `
uniform float pix, hell; varying vec3 f; varying vec3 tq; ${TUERBLICK}
void lege(vec3 P,float gr,vec3 c,float minr){ vec3 a=${AUGE}; vec4 q=viewMatrix*vec4(P,1.); gl_Position=projectionMatrix*q; float weit=max(-q.z,.02); tq=vec3(0.,0.,2.); if(tuerMass.w>.5){ tq=durchTuer(a,P); if(tq.z<0.){ gl_Position=vec4(0.,0.,9.,1.); return; } }
  float r=gr*projectionMatrix[1][1]*pix/weit, R=clamp(r,minr,60.); f=c*min(1.,r*r/(R*R))*hell*smoothstep(.12,.5,weit); if(max(f.r,max(f.g,f.b))<.004){ gl_Position=vec4(0.,0.,9.,1.); return; } gl_PointSize=R*3.;
  if(tq.z<1.5){ float x=(tuerKehr*vec4(a,1.)).z, y=(tuerKehr*vec4(P,1.)).z; tq.z=R*3.*weit/(projectionMatrix[1][1]*pix)*clamp(y>0.?1.:x/(x-y),0.,1.); } }`;
const PUNKT_F = /* glsl */ `
varying vec3 f; varying vec3 tq; ${TUERBLICK} void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p)*4.; if(d>1.) discard; float a=exp(-d*4.4)-.0123*d; if(tuerMass.w>.5&&tq.z<1.9) a*=inTuer(tq.xy+vec2(p.x,-p.y)*tq.z); gl_FragColor=vec4(f*a,1.); }`;
const BAUM_V = /* glsl */ `
attribute vec4 art; attribute vec4 platz; attribute vec4 wie; uniform float zeit, unten, teil; uniform mat3 hin; uniform vec3 mitte; uniform vec4 puls[${S}]; uniform sampler2D wellen; ${PUNKT}
void main(){ float da=wie.x; if(da<=.002){ gl_Position=vec4(0.,0.,9.,1.); f=vec3(0.); tq=vec3(0.); return; } float alt=art.x, kommt=da*1.12-alt; if(kommt<0.){ gl_Position=vec4(0.,0.,9.,1.); f=vec3(0.); tq=vec3(0.); return; } float spitze=exp(-kommt*26.)*(1.-smoothstep(.90,1.,da));
  float pu=puls[int(wie.y+.5)].y, c=cos(platz.w), s=sin(platz.w); vec3 p=position; p.xz=mat2(c,-s,s,c)*p.xz; p*=platz.z; float ph=art.w*6.2832, y=position.y; p.xz+=vec2(sin(zeit*.55+platz.x+y*2.),cos(zeit*.43+platz.y+y*1.7))*.020*y*y*platz.z*.5+vec2(sin(zeit*1.3+ph),cos(zeit*1.1+ph*2.))*.006*art.z*platz.z;
  float faellt=step(.965,art.w)*art.z*step(.98,da); if(faellt>.5){ float t=fract(zeit*.035+art.w*97.); p.y=mix(p.y,0.,t); p.xz+=vec2(sin(zeit*.7+ph*9.),cos(zeit*.6+ph*7.))*.35*t; } // now and then a blossom comes loose
  vec3 l=vec3(platz.x+p.x,p.y+.02,platz.y+p.z); float k=1.; if(unten>.5){ vec2 w=(textureLod(wellen,l.xz*.13+vec2(-zeit*.0085,zeit*.0062)+p.y*.05,1.).xy*2.-1.); l.xz+=w*(.10+.20*p.y); l.y=-l.y*1.02; k=.36; }
  float rot=wie.z, bl=art.z; vec3 holz=mix(vec3(1.,.70,.36),vec3(1.,.80,.56),y), bluete=mix(vec3(1.,.60,.34),mix(vec3(1.,.62,.66),vec3(.86,.72,1.),smoothstep(.5,1.,rot)),smoothstep(0.,.55,rot)); vec3 farbe=mix(holz,bluete,bl);
  float fun=.72+.28*sin(zeit*(.5+art.w*1.7)+ph*5.), h=mix(.34,.52*fun,bl)*(.62+1.25*pu*(.35+.65*y))+spitze*1.6; lege(hin*l+mitte,art.y*platz.z,farbe*h*k*teil,1.); }`;

export async function baueMusikraum(maler, szene, { klang = null, musik = null, ordner = './welten/musikraum/', schrift = true } = {}) {
  const gruppe = new THREE.Group();
  gruppe.name = 'musikraum';
  gruppe.visible = false;
  szene.add(gruppe);
  const harfe = new THREE.Group();
  harfe.name = 'lichtharfe';
  harfe.visible = false;
  szene.add(harfe);
  const z0 = wuerfler(41),
    leer = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  leer.needsUpdate = true;
  const u = {
    zeit: { value: 100 },
    pix: geteilt.pix,
    hell: { value: 0 },
    abend: { value: 1 },
    weite: { value: 9 * W },
    rest: { value: 0 },
    sonne: { value: new V(Math.sin(-112 * W) * Math.cos(3.4 * W), Math.sin(3.4 * W), -Math.cos(-112 * W) * Math.cos(3.4 * W)) },
    tuerKehr: { value: new THREE.Matrix4() },
    tuerMass: { value: new THREE.Vector4(0.65, 2.36, 0.65, 0) },
    kehr: { value: new THREE.Matrix3() },
    hin: { value: new THREE.Matrix3() },
    mitte: { value: new V() },
    gast: { value: new V() },
    rausch: { value: leer },
    wellen: { value: leer },
    karte: { value: leer },
    spiegel: { value: leer },
    gipfel: { value: GIPFEL },
    stand: { value: TOENE.map(() => new THREE.Vector4()) },
    puls: { value: TOENE.map(() => new THREE.Vector4()) },
    ringe: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0)) },
  };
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
    deckt = { ...add, blendDst: THREE.OneMinusSrcAlphaFactor };
  let nr = 0;
  const still = (o, wohin = gruppe) => {
    o.frustumCulled = false;
    o.raycast = () => {};
    o.renderOrder = 18.05 + nr++ * 0.006;
    wohin.add(o);
    return o;
  };
  const hinter = new THREE.Group();
  hinter.renderOrder = -1;
  gruppe.add(hinter);
  const nacht = still(
    new THREE.Mesh(
      new THREE.SphereGeometry(700, 24, 16),
      new THREE.ShaderMaterial({
        ...deckt,
        side: THREE.BackSide,
        vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'void main(){ gl_FragColor=vec4(.012,.010,.030,1.); }',
      }),
    ),
    hinter,
  );
  nacht.visible = false;
  const dom = still(
    new THREE.Mesh(
      new THREE.SphereGeometry(600, 48, 32),
      new THREE.ShaderMaterial({
        ...deckt,
        side: THREE.BackSide,
        uniforms: u,
        vertexShader:
          'varying vec3 P; void main(){ vec4 w=modelMatrix*vec4(position,1.); P=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
        fragmentShader: DOM_F,
      }),
    ),
  );

  // ---- the ring of ground: from the far edge to the near one
  const ringForm = () => {
    const na = mobil ? 640 : 1800,
      nr_ = mobil ? 36 : 72,
      p = new Float32Array((na + 1) * nr_ * 3),
      ix = new Uint32Array(na * (nr_ - 1) * 6);
    let k = 0;
    for (let j = 0; j < nr_; j++) {
      const t = j / (nr_ - 1),
        r = 528 - (528 - 268) * t;
      for (let i = 0; i <= na; i++) {
        p[k++] = ((i / na) * 2 - 1) * Math.PI;
        p[k++] = r;
        p[k++] = 0;
      }
    }
    k = 0;
    for (let j = 0; j < nr_ - 1; j++)
      for (let i = 0; i < na; i++) {
        const a = j * (na + 1) + i,
          b = a + 1,
          c = a + na + 1,
          d = c + 1;
        ix.set([a, c, b, b, c, d], k);
        k += 6;
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setIndex(new THREE.BufferAttribute(ix, 1));
    return g;
  };
  const ring = ringForm(),
    berg = still(
      new THREE.Mesh(
        ring,
        new THREE.ShaderMaterial({ ...deckt, side: THREE.DoubleSide, uniforms: u, vertexShader: BERG_V, fragmentShader: BERG_F }),
      ),
    );
  // the same once more for the water: sky and mountains unrolled, small, renewed in every second picture
  const B = mobil ? 768 : 1536,
    ziel = new THREE.WebGLRenderTarget(B, B / 4, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    });
  ziel.texture.wrapS = THREE.RepeatWrapping;
  const spSzene = new THREE.Scene(),
    spKamera = new THREE.Camera(),
    uS = { ...u, spiegel: { value: leer } },
    spHimmel = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        uniforms: uS,
        vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader: `precision highp float; varying vec2 u; ${LICHT} void main(){ float a=(u.x*2.-1.)*3.14159265, e=u.y*u.y*1.5708; gl_FragColor=vec4(himmel(vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e)),1.),1.); }`,
      }),
    ),
    spBerg = new THREE.Mesh(
      ring,
      new THREE.ShaderMaterial({
        ...deckt,
        side: THREE.DoubleSide,
        defines: { SPIEGEL: 1 },
        uniforms: uS,
        vertexShader: BERG_V,
        fragmentShader: BERG_F,
      }),
    );
  spHimmel.frustumCulled = spBerg.frustumCulled = false;
  spBerg.renderOrder = 1;
  spSzene.add(spHimmel, spBerg);
  let bildNr = 0;
  const spiegle = () => {
    const alt = maler.getRenderTarget(),
      xr = maler.xr.enabled,
      auto = maler.autoClear;
    maler.xr.enabled = false;
    maler.autoClear = false;
    maler.setRenderTarget(ziel);
    maler.render(spSzene, spKamera);
    maler.setRenderTarget(alt);
    maler.xr.enabled = xr;
    maler.autoClear = auto;
    u.spiegel.value = ziel.texture;
  };

  // ---- trees of light: three that were grown once, each standing in several places
  const pflanze = (saat) => {
    const z = wuerfler(saat),
      pkt = [],
      a = new V(),
      b = new V(),
      q = new V(),
      t = new V(),
      spitzen = [],
      menge = mobil ? 3200 : 9000;
    const ast = (von, r, lang, dick, tiefe, alt) => {
      const n = Math.max(3, Math.round(lang * 26));
      a.copy(von);
      const d = r.clone(),
        dd = lang / n,
        weg = [];
      for (let i = 0; i < n; i++) {
        d.x += (z() - 0.5) * 0.16;
        d.z += (z() - 0.5) * 0.16;
        d.y += (tiefe < 2 ? 0.03 : -0.012) + (z() - 0.5) * 0.1;
        d.normalize();
        weg.push([a.clone(), dick * (1 - (0.35 * i) / n), alt + (i / n) * lang * 0.62]);
        a.addScaledVector(d, dd);
      }
      const ende = a.clone(),
        al = alt + lang * 0.62;
      linien.push([weg, lang * (tiefe < 2 ? 1.5 : 1) * dick ** 0.5]);
      if (tiefe >= 6) {
        spitzen.push([ende, al]);
        return;
      }
      const zahl = tiefe === 0 ? 4 : tiefe < 3 ? 3 : 2,
        dreh = z() * 6.28;
      t.set(-d.z, 0, d.x).normalize();
      if (t.lengthSq() < 0.5) t.set(1, 0, 0);
      const h = t.clone(),
        quer = h.clone().cross(d).normalize();
      for (let k = 0; k < zahl; k++) {
        const w = dreh + (k / zahl) * 6.283 + (z() - 0.5) * 0.7,
          neig = (tiefe === 0 ? 0.52 : tiefe < 3 ? 0.4 : 0.46) + z() * 0.26,
          nd = d
            .clone()
            .multiplyScalar(Math.cos(neig))
            .addScaledVector(h, Math.sin(neig) * Math.cos(w))
            .addScaledVector(quer, Math.sin(neig) * Math.sin(w));
        nd.y += tiefe < 3 ? 0.1 : -0.06;
        nd.normalize();
        ast(ende, nd, lang * (tiefe === 0 ? 0.5 : 0.77) * (0.8 + 0.4 * z()), dick * 0.62, tiefe + 1, al);
      }
    };
    const linien = [];
    ast(new V(), new V((z() - 0.5) * 0.12, 1, (z() - 0.5) * 0.12).normalize(), 0.4, 1, 0, 0);
    let hoch = 0,
      altest = 0,
      summe = 0;
    for (const [w, g] of linien) {
      summe += g;
      for (const p of w) hoch = Math.max(hoch, p[0].y);
    }
    for (const s of spitzen) {
      hoch = Math.max(hoch, s[0].y);
      altest = Math.max(altest, s[1]);
    }
    for (let i = 0; i < menge * 0.58; i++) {
      let g = z() * summe,
        k = 0;
      while (k < linien.length - 1 && (g -= linien[k][1]) > 0) k++;
      const w = linien[k][0],
        x = z() * (w.length - 1),
        j = Math.floor(x),
        p = w[j],
        n = w[Math.min(j + 1, w.length - 1)];
      b.lerpVectors(p[0], n[0], x - j);
      q.set(z() - 0.5, z() - 0.5, z() - 0.5)
        .normalize()
        .multiplyScalar(0.011 * p[1] * (0.6 + 0.4 * z()));
      b.add(q);
      pkt.push([b.x, b.y, b.z, (p[2] / altest) * 0.86, 0.0021 + 0.0026 * p[1], 0, z()]);
    }
    for (let i = 0; i < menge * 0.42; i++) {
      const s = spitzen[Math.floor(z() * spitzen.length)],
        r = 0.04 * Math.cbrt(z());
      q.set(z() - 0.5, (z() - 0.5) * 0.8, z() - 0.5)
        .normalize()
        .multiplyScalar(r);
      b.copy(s[0]).add(q);
      pkt.push([b.x, b.y, b.z, 0.86 + 0.14 * z(), 0.0024 + 0.005 * z() ** 5, 1, z()]);
    }
    for (let i = pkt.length - 1; i > 0; i--) {
      const j = Math.floor(z() * (i + 1));
      [pkt[i], pkt[j]] = [pkt[j], pkt[i]];
    }
    const o = new Float32Array(pkt.length * 3),
      k = new Float32Array(pkt.length * 4);
    pkt.forEach((p, i) => {
      o.set([p[0] / hoch, Math.max(0, p[1] / hoch), p[2] / hoch], i * 3);
      k.set([p[3], p[4], p[5], p[6]], i * 4);
    });
    return { o, k, n: pkt.length };
  };
  const SORTEN = 3,
    JE = (S * BAEUME) / SORTEN,
    waelder = [],
    bauePflanzen = () => {
      for (let s = 0; s < SORTEN; s++) {
        const p = pflanze([5, 23, 71][s]),
          g = new THREE.InstancedBufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(p.o, 3));
        g.setAttribute('art', new THREE.BufferAttribute(p.k, 4));
        const platz = new THREE.InstancedBufferAttribute(new Float32Array(JE * 4), 4),
          wie = new THREE.InstancedBufferAttribute(new Float32Array(JE * 4), 4).setUsage(THREE.DynamicDrawUsage);
        g.setAttribute('platz', platz);
        g.setAttribute('wie', wie);
        g.instanceCount = JE;
        const m = [1, 0].map((un) =>
          still(
            new THREE.Points(
              g,
              new THREE.ShaderMaterial({
                ...add,
                uniforms: { ...u, unten: { value: un }, teil: { value: mobil ? 1.5 : 1 } },
                vertexShader: BAUM_V,
                fragmentShader: PUNKT_F,
              }),
            ),
          ),
        );
        waelder.push({ g, platz, wie, m });
      }
    };
  bauePflanzen();
  const baum = [];
  {
    const WEITEN = [13, 21, 30, 17, 25.5, 37],
      z = wuerfler(97);
    for (let n = 0; n < BAEUME; n++)
      for (let i = 0; i < S; i++) {
        const k = baum.length;
        baum.push({
          i,
          n,
          wald: k % SORTEN,
          nr: Math.floor(k / SORTEN),
          r: WEITEN[(n + i * 2) % 6] * (0.92 + 0.16 * z()),
          ab: (z() - 0.5) * 0.62,
          hoch: (6.4 - i * 0.2) * (0.86 + 0.28 * z()),
          dreh: z() * 6.28,
          da: 0,
          x: 0,
          z: 0,
        });
      }
  }
  const stelleBaeume = () => {
    for (const b of baum) {
      const a = (b.i - 5.5 + b.ab) * u.weite.value;
      b.x = Math.sin(a) * b.r;
      b.z = -Math.cos(a) * b.r;
      const w = waelder[b.wald];
      w.platz.setXYZW(b.nr, b.x, b.z, b.hoch, b.dreh);
      w.wie.setXYZW(b.nr, b.da, b.i, b.i / (S - 1), 0);
    }
    for (const w of waelder) w.platz.needsUpdate = w.wie.needsUpdate = true;
  };

  // ---- drifting sparks over the water, near and far
  {
    const n = mobil ? 260 : 800,
      o = new Float32Array(n * 3),
      k = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      o.set([(z0() - 0.5) * 70, 0.08 + 7 * z0() ** 2.4, (z0() - 0.5) * 70], i * 3);
      k.set([z0(), z0(), z0()], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(o, 3));
    g.setAttribute('art', new THREE.BufferAttribute(k, 3));
    still(
      new THREE.Points(
        g,
        new THREE.ShaderMaterial({
          ...add,
          uniforms: u,
          vertexShader: `attribute vec3 art; uniform float zeit; uniform mat3 hin,kehr; uniform vec3 mitte,gast; ${PUNKT} void main(){ float t=zeit*(.09+.11*art.x); vec3 w=kehr*(gast-mitte), p=position+vec3(sin(t+art.y*30.)*1.3,sin(t*1.7+art.x*20.)*.4,cos(t*.8+art.z*30.)*1.3); p.y=max(p.y,.05); p.xz=mod(p.xz-w.xz,70.)-35.+w.xz; float l=length(p.xz-w.xz), pp=pow(.5+.5*sin(zeit*(.3+.45*art.y)+art.x*40.),2.); lege(hin*p+mitte,.006+.014*pow(art.x,5.),mix(vec3(1.,.72,.44),vec3(1.,.62,.72),art.z)*(.08+.62*pp)*smoothstep(35.,24.,l)*smoothstep(1.,2.6,l),1.1); }`,
          fragmentShader: PUNKT_F,
        }),
      ),
    );
  }

  // ---- a light on every summit that a note has raised
  const sterne = new THREE.BufferGeometry();
  sterne.setAttribute('position', new THREE.BufferAttribute(new Float32Array(S * 3), 3).setUsage(THREE.DynamicDrawUsage));
  sterne.setAttribute('kraft', new THREE.BufferAttribute(new Float32Array(S), 1).setUsage(THREE.DynamicDrawUsage));
  const spitze = GIPFEL.map((g) => ({ x: g.x, z: g.y, h: g.w }));
  still(
    new THREE.Points(
      sterne,
      new THREE.ShaderMaterial({
        ...add,
        uniforms: u,
        vertexShader: `attribute float kraft; uniform float zeit; varying float k; ${PUNKT} void main(){ k=kraft; if(kraft<.004){ gl_Position=vec4(0.,0.,9.,1.); f=vec3(0.); tq=vec3(0.); return; } lege(position,5.2,vec3(1.,.80,.58)*kraft,2.); }`,
        fragmentShader: `varying float k; ${PUNKT_F.replace('float a=exp(-d*4.4)-.0123*d;', 'float a=.010/(d+.012)-.0099+.10*exp(-d*7.);')}`,
      }),
    ),
  );

  // ---- notes on their way from the string into the landscape
  const FL = 24,
    JF = mobil ? 26 : 54,
    flugForm = new THREE.InstancedBufferGeometry();
  {
    const a = new Float32Array(JF * 3),
      k = new Float32Array(JF * 4);
    for (let i = 0; i < JF; i++) k.set([z0(), z0(), z0(), i ? 0 : 1], i * 4);
    flugForm.setAttribute('position', new THREE.BufferAttribute(a, 3));
    flugForm.setAttribute('art', new THREE.BufferAttribute(k, 4));
  }
  const fVon = new THREE.InstancedBufferAttribute(new Float32Array(FL * 4).fill(-99), 4),
    fNach = new THREE.InstancedBufferAttribute(new Float32Array(FL * 4), 4),
    fFarbe = new THREE.InstancedBufferAttribute(new Float32Array(FL * 3), 3);
  flugForm.setAttribute('von', fVon);
  flugForm.setAttribute('nach', fNach);
  flugForm.setAttribute('ton', fFarbe);
  flugForm.instanceCount = FL;
  let flugNr = 0;
  still(
    new THREE.Points(
      flugForm,
      new THREE.ShaderMaterial({
        ...add,
        uniforms: u,
        vertexShader: `attribute vec4 art,von,nach; attribute vec3 ton; uniform float zeit; uniform mat3 hin; uniform vec3 mitte; ${PUNKT} void main(){ float x=(zeit-von.w)/nach.w*1.28-art.x*.28*(1.-art.w); if(x<=0.||x>=1.){ gl_Position=vec4(0.,0.,9.,1.); f=vec3(0.); tq=vec3(0.); return; } float e=x*x*(3.-2.*x); vec3 a=von.xyz-vec3(0.,1.5,0.), b=nach.xyz-vec3(0.,1.5,0.); float la=length(a), lb=length(b), l=exp(mix(log(la),log(lb),e)); vec3 d=normalize(mix(a/la,b/lb,e)); d.y+=.10*sin(3.1416*e); float s=sin(3.1416*min(1.,x*1.1)), ph=art.y*6.2832; vec3 r=normalize(cross(d,vec3(0.,1.,0.))), o=cross(r,d); d+=(r*cos(ph+x*5.)+o*sin(ph+x*5.))*(.012+.050*art.z)*s*(1.-art.w); lege(hin*(vec3(0.,1.5,0.)+d*l)+mitte,(art.w>.5?.0075:.0030+.0026*art.z)*l,ton*(art.w>.5?1.5:.75)*smoothstep(0.,.08,x)*smoothstep(1.,.86,x),1.2); }`,
        fragmentShader: PUNKT_F,
      }),
    ),
  );
  const sende = (i, st, dauer, wo) => {
    const a = (i - 5.5) * u.weite.value,
      k = flugNr++ % FL,
      c = STIMMEN[st].c;
    fVon.setXYZW(k, hm.x + Math.sin(a) * R, hoehe, hm.z - Math.cos(a) * R, u.zeit.value);
    fNach.setXYZW(k, wo.x, Math.max(0.05, wo.y), wo.z, dauer);
    fFarbe.setXYZ(k, ...c);
    fVon.needsUpdate = fNach.needsUpdate = fFarbe.needsUpdate = true;
  };

  // ---- the white opening behind him, which closes once he has arrived (the same as in the universe)
  const heimweg = still(
    new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 4.4),
      new THREE.ShaderMaterial({
        ...deckt,
        side: THREE.DoubleSide,
        uniforms: { da: { value: 0 }, mass: { value: new V(0.65, 2.36, 0.65) } },
        vertexShader:
          'varying vec2 q; uniform vec3 mass; void main(){ q=position.xy+vec2(0.,mass.y*.5); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:
          'varying vec2 q; uniform float da; uniform vec3 mass; void main(){ float o=mass.y-mass.z; float d=q.y>o&&mass.z>.001?mass.z-length(vec2(max(abs(q.x)-(mass.x-mass.z),0.),q.y-o)):min(mass.x-abs(q.x),mass.y-q.y); d=min(d,q.y); float t=smoothstep(0.,.02,d), y=clamp(q.y/mass.y,0.,1.); vec3 c=mix(vec3(.80,.82,.86),vec3(.965,.968,.975),smoothstep(0.,.45,y)); gl_FragColor=vec4(c*t*da,t*da); }',
      }),
    ),
  );
  heimweg.matrixAutoUpdate = false;

  // ---- the harp of light. It stands in the room like a thing: hands and controllers go behind and in front of it
  const saitenForm = new THREE.InstancedBufferGeometry();
  {
    const p = new THREE.PlaneGeometry(2, 1, 1, 48);
    saitenForm.index = p.index;
    saitenForm.setAttribute('position', p.attributes.position);
    saitenForm.setAttribute('nr', new THREE.InstancedBufferAttribute(new Float32Array(TOENE.map((_, i) => i)), 1));
    saitenForm.instanceCount = S;
  }
  const h = {
    ...u,
    da: { value: 0 },
    fuss: { value: new V() },
    radius: { value: 0.62 },
    halb: { value: 0.34 },
    farbe: { value: new V(1, 0.7, 0.66) },
    schwingt: { value: TOENE.map(() => new THREE.Vector2()) } /* how far it swings, how much it is pointed at */,
  };
  const nahe = {
    transparent: true,
    depthWrite: false,
    depthTest: true,
    fog: false,
    toneMapped: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  };
  const saiten = new THREE.Mesh(
    saitenForm,
    new THREE.ShaderMaterial({
      ...nahe,
      side: THREE.DoubleSide,
      uniforms: h,
      vertexShader: `attribute float nr; uniform float weite,radius,halb,pix; uniform mat3 hin; uniform vec3 mitte,fuss; uniform vec2 schwingt[${S}]; varying vec3 q; void main(){ vec2 s=schwingt[int(nr+.5)]; float a=(nr-5.5)*weite, y=position.y*2.; vec3 m=hin*(fuss+vec3(sin(a)*radius,y*halb,-cos(a)*radius))+mitte, zu=normalize(${AUGE}-m), quer=normalize(cross(vec3(0.,1.,0.),zu)); float weit=length(${AUGE}-m), px=weit/(projectionMatrix[1][1]*pix); float bauch=s.x*.017*(1.-y*y), b=max(.0125*radius/.62,px*5.)+bauch; q=vec3(position.x*b/(px+1e-6),y,bauch/(px+1e-6)); gl_Position=projectionMatrix*viewMatrix*vec4(m+quer*position.x*b,1.); s=s; }`,
      fragmentShader:
        `varying vec3 q; uniform float da,zeit; uniform vec3 farbe; uniform vec2 schwingt[${S}]; void main(){ float x=abs(q.x), w=q.z, e=smoothstep(1.,.62,abs(q.y)), kern=exp(-pow(max(x-w,0.)/1.25,2.))*(w>1.?(.42+.58*pow(clamp(x/w,0.,1.),4.))/(1.+w*.10):1.), hof=exp(-max(x-w,0.)*.22)*.10; vec3 c=mix(farbe,vec3(1.),.35)*kern*.62+farbe*hof*(1.+w*.15); gl_FragColor=vec4(c*e*da*(.8+.2*sin(q.y*5.-zeit*.9)),1.); }`.replace(
          'uniform vec2 schwingt[' + S + ']; ',
          '',
        ),
    }),
  );
  saiten.frustumCulled = false;
  saiten.raycast = () => {};
  saiten.renderOrder = 5;
  harfe.add(saiten);
  // a small light on every string: brighter where one points or has just played
  const perlen = new THREE.BufferGeometry();
  perlen.setAttribute('position', new THREE.BufferAttribute(new Float32Array(S * 3), 3).setUsage(THREE.DynamicDrawUsage));
  perlen.setAttribute('kraft', new THREE.BufferAttribute(new Float32Array(S * 4), 4).setUsage(THREE.DynamicDrawUsage));
  const perle = new THREE.Points(
    perlen,
    new THREE.ShaderMaterial({
      ...nahe,
      uniforms: h,
      vertexShader:
        'attribute vec4 kraft; uniform float pix,da; varying vec3 f; void main(){ vec4 q=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=max(3.,kraft.w*projectionMatrix[1][1]*pix/max(-q.z,.1)); f=kraft.rgb*da; }',
      fragmentShader:
        'varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p)*4.; if(d>1.) discard; gl_FragColor=vec4(f*(exp(-d*22.)+.22*exp(-d*4.)-.004),1.); }',
    }),
  );
  perle.frustumCulled = false;
  perle.raycast = () => {};
  perle.renderOrder = 6;
  harfe.add(perle);

  // ---- the board at the left: four voices, and three words for the melody
  const ZEILEN = [
      ...STIMMEN.map((s, i) => ({ id: 'stimme-' + s.id, name: s.name, was: s.was, st: i, y: 0.19 - i * 0.092 })),
      { id: 'listen', name: 'Anhören', y: -0.215 },
      { id: 'undo', name: 'Letzten Ton zurück', y: -0.272 },
      { id: 'fresh', name: 'Neu beginnen', y: -0.329 },
    ],
    BR = 0.56,
    HO = 0.78;
  const tafel = (b, hh, dichte) => {
    const k = document.createElement('canvas');
    k.width = Math.round(b * dichte);
    k.height = Math.round(hh * dichte);
    const t = new THREE.CanvasTexture(k);
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 4;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(b, hh),
      new THREE.ShaderMaterial({
        ...nahe,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: { t: { value: t }, da: { value: 0 } },
        vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:
          'varying vec2 u; uniform sampler2D t; uniform float da; void main(){ vec4 c=texture2D(t,u); float h=min(.60,textureLod(t,u,4.5).a*2.3); gl_FragColor=vec4(c.rgb*c.a,max(c.a,h))*da; }',
      }),
    );
    m.frustumCulled = false;
    m.raycast = () => {};
    m.renderOrder = 7;
    harfe.add(m);
    return { m, k, x: k.getContext('2d'), t, dichte, da: m.material.uniforms.da };
  };
  const SCHRIFT = '"Segoe UI", system-ui, sans-serif',
    brett = schrift ? tafel(BR, HO, 1100) : null,
    titel = schrift ? tafel(1.5, 0.26, 700) : null;
  let gemalt = '';
  const male = (wahl) => {
    if (!brett) return;
    const wie = [stimme, wahl, lied.length > 0, zurueck.length > 0, hoert].join();
    if (wie === gemalt) return;
    gemalt = wie;
    const { x, k, dichte: d } = brett;
    x.clearRect(0, 0, k.width, k.height);
    x.textBaseline = 'middle';
    ZEILEN.forEach((q, n) => {
      const y = (0.5 - q.y / HO) * k.height,
        an = q.st === stimme,
        zeigt = n === wahl;
      if (q.st !== undefined) {
        const c = STIMMEN[q.st].c.map((v) => Math.round(v * 255)).join();
        const gr = x.createRadialGradient(0.055 * d, y, 0, 0.055 * d, y, 0.045 * d);
        gr.addColorStop(0, `rgba(255,255,255,${an ? 1 : 0.55})`);
        gr.addColorStop(0.22, `rgba(${c},${an ? 0.95 : 0.4})`);
        gr.addColorStop(1, `rgba(${c},0)`);
        x.fillStyle = gr;
        x.fillRect(0, y - 0.05 * d, 0.11 * d, 0.1 * d);
        x.globalAlpha = an || zeigt ? 1 : 0.72;
        x.fillStyle = '#fff6ea';
        x.font = `${an || zeigt ? 600 : 500} ${0.036 * d}px ${SCHRIFT}`;
        x.fillText(T(q.name), 0.12 * d, y - 0.014 * d);
        x.fillStyle = '#d9d5e6';
        x.font = `400 ${0.0235 * d}px ${SCHRIFT}`;
        x.fillText(T(q.was), 0.12 * d, y + 0.022 * d);
      } else {
        x.globalAlpha = zeigt ? 1 : (q.id === 'undo' ? lied.length || zurueck.length : lied.length) ? 0.74 : 0.3;
        x.fillStyle = '#fff6ea';
        x.font = `${zeigt ? 600 : 500} ${0.0285 * d}px ${SCHRIFT}`;
        x.fillText(T(q.id === 'listen' && hoert ? 'Anhalten' : q.name), 0.12 * d, y);
      }
      x.globalAlpha = 1;
    });
    brett.t.needsUpdate = true;
  };
  let titelZeit = 0;
  const sage = (gross, klein) => {
    if (!titel) return;
    const { x, k, dichte: d } = titel;
    x.clearRect(0, 0, k.width, k.height);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#fff6ea';
    x.font = `600 ${0.082 * d}px ${SCHRIFT}`;
    x.fillText(gross, k.width / 2, k.height * 0.3);
    x.fillStyle = '#f4eef8';
    x.font = `500 ${0.055 * d}px ${SCHRIFT}`;
    x.fillText(klein, k.width / 2, k.height * 0.74);
    titel.t.needsUpdate = true;
    titelZeit = 3.2;
  };

  // ---- sound: only recordings. The strings of VSCO 2 CE for violins and cello, piano and harp are the ones the room already has
  const ton = (() => {
    const ac = musik?.ac;
    if (!ac) return null;
    const G = (v, z) => {
        const g = ac.createGain();
        g.gain.value = v;
        if (z) g.connect(z);
        return g;
      },
      aus = G(0, musik.ende),
      trocken = G(1, aus),
      hall = ac.createConvolver(),
      nass = G(0.95, aus),
      spiel = G(1),
      bett = G(0),
      wasser = G(0, aus);
    {
      const n = Math.floor(ac.sampleRate * (mobil ? 2.4 : 4.6)),
        b = ac.createBuffer(2, n, ac.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = b.getChannelData(c);
        let tp = 0;
        for (let i = 0; i < n; i++) {
          const t = i / n;
          tp += (Math.random() * 2 - 1 - tp) * (0.55 * (1 - t) ** 2.4 + 0.03);
          d[i] = tp * (1 - t) ** 2.4 * Math.min(1, i / 1100);
        }
      }
      hall.buffer = b;
    }
    hall.connect(nass);
    for (const g of [spiel, bett]) {
      g.connect(trocken);
      g.connect(hall);
    }
    const lager = {};
    let holt = null,
      wasserQ = null,
      still_ = true;
    const nimm = (l, m) => {
      let b = null;
      for (const x of l ?? []) if (x.b && (!b || Math.abs(x.m - m) < Math.abs(b.m - m))) b = x;
      return b;
    };
    const spiele = (st, m, v, pan, wann = 0, wohin = spiel) => {
      if (!musik.st.an || ac.state !== 'running') return;
      const l = st === 0 ? musik.T.klavier : st === 1 ? musik.T.harfe : st === 2 ? lager.streicher : lager.cello,
        b = nimm(l, m);
      if (!b) return;
      const t = ac.currentTime + 0.004 + wann,
        q = ac.createBufferSource(),
        g = G(0),
        f = ac.createBiquadFilter(),
        p = ac.createStereoPanner();
      q.buffer = b.b;
      q.playbackRate.value = 2 ** ((m - b.m) / 12 - b.c / 1200);
      f.type = 'lowpass';
      f.frequency.value = [1400 + 7500 * v, 1800 + 8000 * v, 1500 + 3800 * v, 900 + 2600 * v][st];
      p.pan.value = klemm(pan, -0.8, 0.8);
      q.connect(f).connect(g).connect(p).connect(wohin);
      const a = [1.75, 1.75, 1.5, 2.1][st] * (0.25 + 0.75 * v);
      if (st < 2) {
        g.gain.setValueAtTime(a, t);
        q.start(t);
      } else {
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(a, t + 0.05);
        g.gain.setTargetAtTime(0, t + 2.1, 0.75);
        q.start(t);
        q.stop(t + 5.4);
      }
      q.onended = () => p.disconnect();
    };
    // the ground under everything: four chords that every string fits to, long bows that melt into each other
    const AKKORDE = [
      [48, 55, 64, 67, 74],
      [45, 52, 60, 67, 72],
      [41, 48, 60, 64, 69],
      [43, 50, 62, 67, 69],
    ];
    let akk = 0,
      naechster = 0;
    const strich = (m, t, dauer, v, pan) => {
      const l = m < 57 ? lager.cello : lager.streicher,
        b = nimm(l, m);
      if (!b) return;
      const p = ac.createStereoPanner();
      p.pan.value = pan;
      p.connect(bett);
      let q;
      for (let x = 0; x < dauer; x += 2.7) {
        q = ac.createBufferSource();
        const g = G(0, p);
        q.buffer = b.b;
        q.playbackRate.value = 2 ** ((m - b.m) / 12 - b.c / 1200);
        q.detune.value = (Math.random() - 0.5) * 6;
        const r = q.playbackRate.value,
          lang = Math.min(4.3, 4.1 / r),
          an = 1.5;
        g.gain.setValueAtTime(0, t + x);
        g.gain.linearRampToValueAtTime(v, t + x + an);
        g.gain.setValueAtTime(v, t + x + lang - 1.5);
        g.gain.linearRampToValueAtTime(0, t + x + lang);
        q.connect(g);
        q.start(t + x, 0.12 + Math.random() * 0.2);
        q.stop(t + x + lang + 0.05);
      }
      if (q) q.onended = () => p.disconnect();
    };
    return {
      spiele,
      get da() {
        return !!lager.cello;
      },
      get akkord() {
        return AKKORDE[(akk + 3) % 4];
      },
      lager,
      hole() {
        return (holt ??= (async () => {
          const l = await (await fetch(ordner + 'klang/toene.json')).json();
          for (const [k, a] of Object.entries(l))
            lager[k] = await Promise.all(
              a.map(async ([m, n, c]) => ({
                m,
                c,
                b: await ac.decodeAudioData(await (await fetch(`${ordner}klang/${n}.ogg`)).arrayBuffer()),
              })),
            );
        })().catch((e) => {
          holt = null;
          console.error('Musikraum, Klang', e);
        }));
      },
      vergiss() {
        for (const k of Object.keys(lager)) delete lager[k];
        holt = null;
      },
      // his own settings count here as well: how loud the music is, how loud the water. While he is in here his other music makes room
      bild(drin, rede) {
        if (!musik.st.an) return;
        const t = ac.currentTime,
          l = musik.st.laut ** 2 * 2.3,
          duck = 1 - 0.6 * klemm(rede * 3);
        if (drin === still_) {
          still_ = !drin;
          musik.haupt.gain.setTargetAtTime(drin ? 0 : 1, t, 0.7);
          musik.ruht = drin; /* files and radio stand still */
        }
        aus.gain.setTargetAtTime(drin ? duck : 0, t, drin ? 0.35 : 0.5);
        spiel.gain.setTargetAtTime(l, t, 0.1);
        bett.gain.setTargetAtTime(l * 0.3, t, 1.2);
        wasser.gain.setTargetAtTime(musik.st.natur ** 2 * 0.9, t, 0.6);
        if (!drin) {
          naechster = 0;
          if (wasserQ) {
            wasserQ.stop(t + 3);
            wasserQ = null;
          }
          return;
        }
        if (!wasserQ && musik.S.ufer) {
          wasserQ = ac.createBufferSource();
          wasserQ.buffer = musik.S.ufer;
          wasserQ.loop = true;
          wasserQ.playbackRate.value = 0.93;
          wasserQ.connect(wasser);
          wasserQ.start(0, Math.random() * musik.S.ufer.duration);
        }
        if (lager.cello && t > naechster - 1.2) {
          const s = Math.max(t + 0.15, naechster),
            d = 10.8;
          AKKORDE[akk].forEach((m, i) => strich(m, s, d, [0.62, 0.46, 0.3, 0.26, 0.2][i], (i - 2) * 0.32));
          akk = (akk + 1) % 4;
          naechster = s + d;
        }
      },
      raus() {
        if (!still_) musik.ruht = false;
        try {
          if (!still_) musik.haupt.gain.setTargetAtTime(1, ac.currentTime, 0.4);
          aus.gain.setTargetAtTime(0, ac.currentTime, 0.1);
          wasserQ?.stop(ac.currentTime + 0.5);
          setTimeout(() => aus.disconnect(), 900);
        } catch {}
      },
    };
  })();

  // ---- what is played, and what grows out of it
  let lied = [],
    stimme = 0,
    zurueck = [],
    hoert = null /* the melody that is running: { n, t, laut } */,
    seitTon = 99,
    aufgestellt = false /* the harp was put up in front of him, and there it stays */,
    uhr = 0,
    sichert = 0,
    begruesst = false;
  const warten = [],
    pz = TOENE.map(() => [0, 0, 0, 0]),
    soll = TOENE.map(() => [0, 0, 0, 0]),
    zahl = TOENE.map(() => [0, 0, 0, 0]);
  const zaehle = (sofort = false) => {
    for (const z of zahl) z.fill(0);
    for (const n of hoert ? lied.slice(0, hoert.n) : lied) zahl[n.i][n.st]++;
    /* while it listens, only what has sounded so far stands there; the piece itself stays whole */ const w = (c, a, k) =>
      c ? 1 - (1 - a) * k ** (c - 1) : 0;
    const setze = () => {
      zahl.forEach((c, i) => {
        soll[i][0] = w(c[0], 0.52, 0.6);
        soll[i][1] = c[1];
        soll[i][2] = w(c[2], 0.42, 0.66);
        soll[i][3] = w(c[3], 0.5, 0.62);
      });
      u.rest.soll = 1 - Math.exp(-lied.length / 12);
    };
    if (sofort) {
      setze();
      soll.forEach((s, i) => u.stand.value[i].set(s[0], 0, s[2], s[3]));
      u.rest.value = u.rest.soll;
      for (const b of baum) b.da = b.n < soll[b.i][1] ? 1 : 0;
      stelleBaeume();
    } else return setze;
  };
  const wohin = (i, st) => {
    const a = (i - 5.5) * u.weite.value;
    if (st === 0) {
      const s = spitze[i],
        m = u.weite.value / KANON,
        w = Math.atan2(s.x, -s.z) * m,
        r = Math.hypot(s.x, s.z);
      return { x: Math.sin(w) * r, y: s.h * Math.max(0.5, soll[i][0]), z: -Math.cos(w) * r };
    }
    if (st === 1) {
      const n = Math.min(BAEUME, Math.max(1, zahl[i][1])) - 1,
        b = baum.find((b) => b.i === i && b.n === n);
      return { x: b.x, y: 0.1, z: b.z };
    }
    if (st === 2) return { x: Math.sin(a) * 240, y: 95, z: -Math.cos(a) * 240 };
    return { x: Math.sin(a) * 46, y: 0.05, z: -Math.cos(a) * 46 };
  };
  // one note sounds: the string swings, a light sets out, and when it arrives the thing answers. `neu` = it was he who played it
  const klinge = (i, st, v, { neu = false, leise = 1, wann = 0 } = {}) => {
    const s = STIMMEN[st],
      a = (i - 5.5) * u.weite.value;
    ton?.spiele(st, TOENE[i] + s.hoch, klemm(v) * leise, Math.sin(a - gier) * 0.85, wann);
    schwung[i] = Math.max(schwung[i], 0.3 + 0.7 * v * leise);
    farbeVon[i] = s.c;
    let fertig = null;
    if (neu) {
      seitTon = 0;
      hoert = null;
      lied.push({ st, i, v: klemm(v), d: lied.length ? klemm(uhr - letzter, 0, 2.2) : 0 });
      letzter = uhr;
      if (lied.length > HOECHSTENS) lied.shift();
      zurueck = [];
      fertig = zaehle();
      sichert = 2.5;
    } else if (hoert) fertig = zaehle();
    const wo = wohin(i, st),
      dauer = [1.5, 1.15, 1.6, 1.25][st];
    sende(i, st, dauer, wo);
    warten.push({
      t: uhr + dauer * 0.84,
      tu: () => {
        fertig?.();
        pz[i][st] = Math.max(pz[i][st], 0.45 + 0.75 * v * leise);
        if (st === 1 || st === 3) tropfe(wo.x, wo.z, st === 1 ? 0.8 : 0.5);
      },
    });
    return true;
  };
  let letzter = 0,
    ringNr = 0;
  const schwung = new Float32Array(S),
    zeigt = new Float32Array(S),
    farbeVon = TOENE.map(() => STIMMEN[0].c),
    tropfe = (x, z, k) => u.ringe.value[ringNr++ % 8].set(x, z, u.zeit.value, k);

  // ---- where everything stands
  const lage = new THREE.Matrix4(),
    kehr = new THREE.Matrix4(),
    M = new THREE.Matrix4(),
    _a = new V(),
    _b = new V(),
    _q = new THREE.Quaternion(),
    _s = new V(),
    lo = new V(),
    hm = new V(); /* where the harp stands */
  let R = 0.62,
    hoehe = 1.15,
    gier = 0,
    masse = { breite: 1.3, hoehe: 2.36, rund: 0.65 },
    tuerDa = false,
    hebe = 0,
    steht = 0,
    zuK = 0,
    helligkeit = 0,
    da = 0,
    wahl = -1,
    gewartet = 0,
    kopf = 1.6,
    geladen = false;
  const haende = {};
  zaehle(true);
  const api = {
    offen: 0,
    drin: false,
    dunkel: false,
    tafeln: 1,
    hinten: 1.6,
    fortschritt: 0,
    platz: 63 * W,
    sichern: false,
    get zu() {
      return zuK >= 1;
    },
    get lied() {
      return lied;
    },
    get stimme() {
      return stimme;
    },
    get hoert() {
      return !!hoert;
    },
    u,
    ton,
    klinge,
    gruppe,
    harfe,
    aus() {
      helligkeit = 0;
      gruppe.visible = harfe.visible = false;
      ton?.bild(false, 0);
    },
    tuer(t) {
      tuerDa = !!t;
      if (t) {
        lage.copy(t.lage);
        masse = { breite: t.breite ?? 1.3, hoehe: t.hoehe ?? 2.36, rund: t.rund ?? 0 };
        hebe = t.hebe ?? 0;
        heimweg.material.uniforms.mass.value.set(masse.breite / 2, masse.hoehe, masse.rund);
      }
    },
    raum: () => ({ kind: 'music', voice: stimme, ...schreibe(lied) }),
    eigen: true, // the look of the room is read as it is, not as a size of the universe
    stelle(d) {
      lied = liesLied(d);
      stimme = STIMMEN[d?.voice] ? d.voice : 0;
      zurueck = [];
      hoert = null;
      seitTon = 5;
      warten.length = 0;
      for (const p of pz) p.fill(0);
      zaehle(true);
    },
    async lade(nur = false) {
      if (!geladen) {
        geladen = true;
        try {
          const d = await (await fetch(ordner + 'berge.bin')).arrayBuffer(),
            n = 1024,
            a = new Uint16Array(d, 0, n * n),
            b = new Uint8Array(d, n * n * 2),
            k = new Uint16Array(n * n * 2),
            halb = THREE.DataUtils.toHalfFloat;
          for (let i = 0; i < n * n; i++) {
            k[i * 2] = halb(a[i] / 65535);
            k[i * 2 + 1] = halb(b[i] / 255);
          }
          const t = new THREE.DataTexture(k, n, n, THREE.RGFormat, THREE.HalfFloatType);
          t.minFilter = THREE.LinearMipmapLinearFilter;
          t.magFilter = THREE.LinearFilter;
          t.generateMipmaps = true;
          t.needsUpdate = true;
          GIPFEL.forEach((g, i) => {
            let m = 0;
            for (let y = -34; y <= 34; y++)
              for (let x = -34; x <= 34; x++) {
                const px = Math.round(((g.x + x) / 1080) * n + n / 2 - 0.5),
                  pz_ = Math.round(((g.y + y) / 1080) * n + n / 2 - 0.5),
                  w = a[pz_ * n + px];
                if (w > m) {
                  m = w;
                  spitze[i] = { x: g.x + x, z: g.y + y, h: (w / 65535) * 130 };
                }
              }
          });
          u.rausch.value = rauschBild();
          u.wellen.value = wellenBild();
          u.karte.value = t;
          api.fortschritt = ton?.da ? 1 : 0.6;
        } catch (e) {
          geladen = false;
          throw e;
        }
      }
      if (!nur) {
        await ton?.hole();
        api.fortschritt = 1;
      }
      return api;
    },
    entlade(nah = false) {
      ton?.vergiss();
      api.fortschritt = geladen ? 0.6 : 0;
      if (nah || !geladen) return;
      geladen = false;
      for (const k of ['karte', 'rausch', 'wellen']) {
        u[k].value.dispose();
        u[k].value = leer;
      }
      api.fortschritt = 0;
    },
    // what can be done here, by name
    tu(id, wert) {
      if (id === 'instrument') {
        stimme = Number.isInteger(wert) ? klemm(wert, 0, 3) : (stimme + 1) % 4;
        const s = STIMMEN[stimme];
        sage(T(s.name), T(s.was));
        ton?.spiele(stimme, 67 + s.hoch, 0.3, 0);
        return true;
      }
      if (id === 'listen') {
        if (hoert) {
          hoert = null;
          seitTon = 0;
        } else if (lied.length) {
          hoert = { n: 0, t: 3, laut: 1 };
          warten.length = 0;
        }
        zaehle()();
        return true;
      } // first it sinks back into the water, then it grows again with every note
      if (id === 'bring') {
        aufgestellt = false;
        klang?.tipp?.();
        return true;
      }
      if (id === 'undo') {
        if (zurueck.length) {
          lied = zurueck;
          zurueck = [];
        } else if (lied.length) lied.pop();
        else return false;
        hoert = null;
        seitTon = 0;
        zaehle()();
        sichert = 2.5;
        klang?.tipp?.();
        return true;
      } // it also brings back what "begin anew" has taken away
      if (id === 'fresh') {
        if (!lied.length) return false;
        zurueck = lied;
        lied = [];
        hoert = null;
        seitTon = 0;
        letzter = uhr;
        zaehle()();
        sichert = 2.5;
        sage(T('Neu beginnen'), T('Zurückholen: Letzten Ton zurück'));
        return true;
      }
      if (/^\d+$/.test(id)) return klinge(klemm(+id, 0, S - 1), stimme, wert ?? 0.7, { neu: true });
      return false;
    },
    ziele() {
      if (!api.drin || da < 0.5) return [];
      const l = TOENE.map((m, i) => ({
        id: 'ton-' + (i + 1),
        name: NAMEN[i],
        jetzt: !lied.length && i === 5,
        wo: (v) => {
          platzSaite(i, 0, v);
          return api.drin;
        },
      }));
      return [
        ...l,
        ...STIMMEN.map((s, n) => ({
          id: s.id,
          name: T(s.name),
          wo: (v) => {
            if (!brett) return false;
            v.set(-BR / 2 + 0.055, ZEILEN[n].y, 0).applyMatrix4(brett.m.matrixWorld);
            return api.drin;
          },
        })),
      ];
    },
    bediene(z) {
      if (!api.drin || !z.da || da < 0.4) {
        return null;
      }
      const seite = z.z?.seite ?? 'maus',
        hd = (haende[seite] ??= { th: null, i: -1 });
      let gespielt = false;
      // touched: the tip of the finger or of the controller passes through a string
      if (z.z?.start) {
        hd.an = true;
        hd.eben = -1;
      }
      if (!z.z?.druck) hd.an = false;
      /* nothing sounds without the trigger: neither looking nor a hand that passes by */ if (seite !== 'maus') {
        const f = z.finger;
        if (f) _a.copy(f);
        else _a.copy(z.ort).addScaledVector(z.richt, z.z?.hand ? 0 : 0.07);
        lokal(_a);
        _a.x -= hm.x;
        _a.z -= hm.z;
        const rho = Math.hypot(_a.x, _a.z),
          th = Math.atan2(_a.x, -_a.z) / u.weite.value + 5.5,
          nah = !!hd.an && !hd.brett && Math.abs(rho - R) < 0.17 && Math.abs(_a.y - hoehe) < h.halb.value * 0.95;
        if (nah && hd.th !== null) {
          const lo_ = Math.min(th, hd.th),
            hi = Math.max(th, hd.th),
            tempo = z.z?.schwung?.length?.() ?? 0.5;
          if (hi - lo_ < 4 && tempo > 0.05)
            for (let i = Math.max(0, Math.ceil(lo_)); i <= Math.min(S - 1, Math.floor(hi)); i++)
              if (i > lo_ && i <= hi && i !== hd.eben /* it sounded when the trigger went down */) {
                klinge(i, stimme, klemm(0.28 + tempo * 0.42), { neu: true, wann: Math.abs(i - hd.th) * 0.012 });
                gespielt = true;
              }
        }
        hd.th = nah ? th : null;
        if (nah && !z.z.start) {
          if (Math.abs(th - hd.eben) > 0.6) hd.eben = -1;
          hd.i = klemm(Math.round(th), 0, S - 1);
          return { weit: 0, gewaehlt: gespielt };
        }
      }
      // pointed at the board
      if (brett) {
        _b.copy(z.ort);
        M.copy(brett.m.matrixWorld).invert();
        _b.applyMatrix4(M);
        _s.copy(z.richt).transformDirection(M);
        const t = -_b.z / _s.z;
        if (t > 0) {
          const x = _b.x + _s.x * t,
            y = _b.y + _s.y * t;
          if (Math.abs(x) < BR / 2 + 0.02 && Math.abs(y) < HO / 2) {
            let n = -1,
              w = 0.046;
            ZEILEN.forEach((q, i) => {
              const e = Math.abs(q.y - y);
              if (e < w) {
                w = e;
                n = i;
              }
            });
            if (n >= 0) {
              wahl = n;
              gewartet = 2;
              if (z.z?.start) {
                const q = ZEILEN[n];
                if (q.st !== undefined) api.tu('instrument', q.st);
                else api.tu(q.id);
                hd.i = -1;
                hd.brett = true;
              }
              if (z.z?.ende) hd.brett = false;
              return { weit: t, gewaehlt: !!z.z?.start };
            }
          }
        }
      }
      // pointed at the strings: the ray meets the round wall they stand in. Held and drawn along, it plays them one after the other
      lokal(_b.copy(z.ort));
      _b.x -= hm.x;
      _b.z -= hm.z;
      _s.copy(z.richt).transformDirection(kehr);
      const A = _s.x * _s.x + _s.z * _s.z,
        Bb = _b.x * _s.x + _b.z * _s.z,
        C = _b.x * _b.x + _b.z * _b.z - R * R,
        D = Bb * Bb - A * C;
      if (z.z?.ende) {
        hd.i = -1;
        hd.brett = false;
      }
      if (D < 0 || A < 1e-6) {
        hd.i = -1;
        return null;
      }
      const t = (-Bb + Math.sqrt(D)) / A;
      if (t < 0.02) return null;
      const x = _b.x + _s.x * t,
        y = _b.y + _s.y * t,
        zz = _b.z + _s.z * t,
        w = Math.atan2(x, -zz) / u.weite.value + 5.5,
        i = Math.round(w);
      if (i < 0 || i >= S || y < hoehe - h.halb.value * 1.1 || y > hoehe + h.halb.value * 1.35) {
        if (!z.z?.druck) hd.i = -1;
        return null;
      }
      zeigt[i] = Math.max(zeigt[i], 1);
      if (z.z?.start) {
        klinge(i, stimme, 0.72, { neu: true });
        hd.i = hd.eben = i;
        gespielt = true;
      } else if (z.z?.druck && !hd.brett && hd.i >= 0 && i !== hd.i) {
        const s = Math.sign(i - hd.i);
        let k = 0;
        for (let j = hd.i + s; j !== i + s; j += s) klinge(j, stimme, 0.6, { neu: true, wann: k++ * 0.035 });
        hd.i = i;
        gespielt = true;
      }
      return { weit: t, gewaehlt: gespielt };
    },
    bild(dt, { gast, blick = null, tun = null, rede = 0, vr = maler.xr.isPresenting } = {}) {
      dt = Math.min(dt, 0.05);
      helligkeit = zu(helligkeit, api.drin ? 1 : klemm(api.offen), dt, 6);
      gruppe.visible = api.offen > 0.003 || api.drin || helligkeit > 0.01;
      ton?.bild(api.drin || (api.dunkel && helligkeit > 0.5), rede);
      if (!gruppe.visible) {
        harfe.visible = false;
        return;
      }
      u.zeit.value += dt;
      uhr += dt;
      u.hell.value = helligkeit * (geladen && u.karte.value !== leer ? 1 : 0);
      kehr.copy(lage).invert();
      u.tuerKehr.value.copy(kehr);
      u.tuerMass.value.set(masse.breite / 2, masse.hoehe, masse.rund, tuerDa && !api.drin ? 1 : 0);
      u.hin.value.setFromMatrix4(lage);
      u.kehr.value.setFromMatrix4(kehr);
      u.mitte.value.set(0, hebe, 0).applyMatrix4(lage);
      u.gast.value.copy(gast);
      gruppe.renderOrder = api.drin ? -1 : 0;
      nacht.visible = api.drin || api.dunkel;
      nacht.position.copy(gast);
      dom.position.copy(gast);
      lokal(lo.copy(gast));
      if (blick) {
        _a.copy(blick).transformDirection(kehr);
        gier = Math.atan2(_a.x, -_a.z);
      }
      // at the screen everything moves closer together, so that all twelve strings fit into the picture
      {
        let w = 9 * W;
        if (!vr) {
          const k = szeneKamera();
          if (k) {
            const hb = Math.atan(Math.tan((k.fov * W) / 2) * k.aspect);
            w = Math.min(9 * W, Math.max(3 * W, (hb - 24 * W) / 5.5));
          }
        }
        if (Math.abs(w - u.weite.value) > 1e-4) {
          u.weite.value = w;
          stelleBaeume();
        }
        R = vr ? 0.82 : 1.5;
        h.halb.value = vr ? 0.42 : 0.5;
        h.radius.value = R;
      }
      // ---- what he does
      if (api.drin && dt > 0) {
        if (tun) {
          for (const id of ['instrument', 'listen', 'undo', 'fresh', 'bring'])
            if (tun.start(id) && !(id === 'instrument' && gewartet > 0)) api.tu(id);
        }
        seitTon += dt;
        if (sichert > 0 && (sichert -= dt) <= 0) api.sichern = true;
        if (!begruesst && da > 0.9) {
          begruesst = true;
          sage(T('Spiel etwas'), T('Aus jedem Ton wächst die Landschaft'));
          titelZeit = 7;
        }
        if (hoert) {
          hoert.t -= dt;
          while (hoert && hoert.t <= 0.03) {
            const n = lied[hoert.n];
            if (!n) {
              hoert = null;
              seitTon = 1;
              zaehle()();
              break;
            }
            hoert.n++;
            klinge(n.i, n.st, n.v, { leise: hoert.laut, wann: Math.max(0, hoert.t) });
            hoert.t += hoert.n < lied.length ? Math.max(0.02, lied[hoert.n].d) : 4;
          }
        }
      }
      for (let k = warten.length - 1; k >= 0; k--) if (uhr >= warten[k].t) warten.splice(k, 1)[0].tu();
      // ---- everything grows slowly and answers softly
      const eilt = hoert && !hoert.n ? 2.2 : 1;
      for (let i = 0; i < S; i++) {
        const s = u.stand.value[i],
          p = u.puls.value[i],
          q = pz[i],
          z = soll[i];
        s.x = zu(s.x, z[0], dt, 0.85 * eilt);
        s.z = zu(s.z, z[2], dt, 0.8 * eilt);
        s.w = zu(s.w, z[3], dt, 0.8 * eilt);
        for (let k = 0; k < 4; k++) q[k] *= Math.exp(-dt * 1.05);
        p.set(zu(p.x, q[0], dt, 5), zu(p.y, q[1], dt, 5), zu(p.z, q[2], dt, 3.5), zu(p.w, q[3], dt, 4));
      }
      u.rest.value = zu(u.rest.value, u.rest.soll ?? 0, dt, 0.4 * eilt * eilt);
      {
        let n = 0;
        for (const s of u.stand.value) n += s.z;
        u.abend.value = zu(u.abend.value, 1 - 0.46 * (1 - Math.exp(-n * 0.55)), dt, 0.7);
      } // the more the violins have played, the later the evening
      {
        let neu = false;
        for (const b of baum) {
          const z = b.n < soll[b.i][1] ? 1 : 0;
          if (b.da === z) continue;
          b.da = z ? Math.min(1, b.da + dt / 4.2) : Math.max(0, b.da - dt / 1.6);
          waelder[b.wald].wie.setX(b.nr, b.da);
          neu = true;
        }
        if (neu) for (const w of waelder) w.wie.needsUpdate = true;
        for (const w of waelder) {
          let v = false;
          for (let k = 0; k < JE; k++)
            if (w.wie.getX(k) > 0.002) {
              v = true;
              break;
            }
          for (const m of w.m) m.visible = v;
        }
      }
      {
        const p = sterne.attributes.position,
          k = sterne.attributes.kraft,
          m = u.weite.value / KANON;
        for (let i = 0; i < S; i++) {
          const s = spitze[i],
            w = Math.atan2(s.x, -s.z) * m,
            r = Math.hypot(s.x, s.z),
            l = u.stand.value[i].x;
          _a.set(Math.sin(w) * r, s.h * l + 2.2, -Math.cos(w) * r).applyMatrix3(u.hin.value);
          p.setXYZ(i, _a.x + gast.x, _a.y + u.mitte.value.y, _a.z + gast.z);
          k.setX(i, weich((l - 0.06) / 0.4) * (0.42 + 1.5 * u.puls.value[i].x));
        }
        p.needsUpdate = k.needsUpdate = true;
      }
      if (geladen && u.karte.value !== leer && (bildNr++ % 2 === 0 || u.spiegel.value === leer)) spiegle();
      if (!api.drin) steht = zuK = 0;
      else if (api.tafeln >= 1) {
        steht += dt;
        if (steht > 0.5) zuK = Math.min(1, zuK + dt / 1.1);
      }
      heimweg.visible = api.drin && tuerDa && zuK < 1;
      if (heimweg.visible) {
        const b = masse.breite / 2;
        heimweg.matrix
          .copy(lage)
          .multiply(M.makeTranslation(-b, masse.hoehe / 2, api.hinten))
          .multiply(M.makeScale(Math.max(0.001, 1 - weich(zuK)), 1, 1))
          .multiply(M.makeTranslation(b, 0, 0));
        heimweg.matrixWorldNeedsUpdate = true;
        heimweg.material.uniforms.da.value = helligkeit * api.tafeln * weich((1 - zuK) / 0.35);
      }
      // ---- the harp: as high as he holds his head, and there it stays until he wants it back in front of him
      if (!api.drin) {
        begruesst = aufgestellt = false;
        if (hoert) {
          hoert = null;
          zaehle()();
        }
      }
      if (!aufgestellt) {
        hm.set(lo.x, 0, lo.z);
        kopf = lo.y - hebe;
        aufgestellt = api.drin && api.tafeln >= 1;
      }
      hoehe = hebe + kopf - (vr ? 0.47 : 0.52);
      da = api.drin ? helligkeit * api.tafeln : 0;
      harfe.visible = da > 0.01;
      if (harfe.visible) {
        h.da.value = da;
        h.fuss.value.set(hm.x, hoehe - hebe, hm.z);
        const c = STIMMEN[stimme].c,
          f = h.farbe.value;
        f.set(zu(f.x, c[0], dt, 5), zu(f.y, c[1], dt, 5), zu(f.z, c[2], dt, 5));
        const p = perlen.attributes.position,
          k = perlen.attributes.kraft;
        for (let i = 0; i < S; i++) {
          schwung[i] *= Math.exp(-dt * 2.1);
          h.schwingt.value[i].set(schwung[i], zeigt[i]);
          platzSaite(i, 0, _a);
          p.setXYZ(i, _a.x, _a.y, _a.z);
          const g = 0.22 + 0.75 * zeigt[i] + 1.1 * schwung[i],
            q = schwung[i] > 0.05 ? farbeVon[i] : [f.x, f.y, f.z];
          k.setXYZW(i, q[0] * g, q[1] * g, q[2] * g, ((0.03 + 0.035 * zeigt[i] + 0.05 * schwung[i]) * R) / 0.62);
          zeigt[i] = zu(zeigt[i], 0, dt, 9);
        }
        p.needsUpdate = k.needsUpdate = true;
        gewartet = Math.max(0, gewartet - 1);
        if (!gewartet) wahl = -1;
        if (brett) {
          male(wahl);
          const a = -(5.5 * u.weite.value + (vr ? 17 : 13) * W),
            r = vr ? 1.02 : 1.7,
            g = vr ? 1.24 : 1.18;
          brett.m.position.set(hm.x + Math.sin(a) * r, hebe + kopf - (vr ? 0.3 : 0.28), hm.z - Math.cos(a) * r).applyMatrix4(lage);
          _a.set(gast.x, brett.m.position.y + 0.1, gast.z);
          brett.m.lookAt(_a);
          brett.m.scale.setScalar(g);
          brett.m.updateMatrixWorld();
          brett.da.value = da;
          titelZeit -= dt;
          titel.da.value = zu(titel.da.value, titelZeit > 0 ? da : 0, dt, 3.5);
          titel.m.visible = titel.da.value > 0.01;
          titel.m.position.set(hm.x, hebe + kopf + 0.3, hm.z - 2.2).applyMatrix4(lage);
          titel.m.lookAt(gast);
        }
      }
    },
    raus() {
      ton?.raus();
      szene.remove(gruppe);
      szene.remove(harfe);
      for (const g of [gruppe, harfe, spSzene])
        g.traverse((o) => {
          o.geometry?.dispose();
          o.material?.dispose?.();
        });
      for (const k of ['karte', 'rausch', 'wellen']) if (u[k].value !== leer) u[k].value.dispose();
      brett?.t.dispose();
      titel?.t.dispose();
      ziel.dispose();
    },
  };
  const lokal = (v) => v.applyMatrix4(kehr),
    platzSaite = (i, y, v) => {
      const a = (i - 5.5) * u.weite.value;
      return v.set(hm.x + Math.sin(a) * R, hoehe + y, hm.z - Math.cos(a) * R).applyMatrix4(lage);
    };
  let kam = null;
  const szeneKamera = () =>
    (kam ??= (() => {
      let k = null;
      szene.traverse((o) => {
        if (o.isPerspectiveCamera) k ??= o;
      });
      return k;
    })());
  return api;
}

// soft noise that can be laid side by side, looked up instead of calculated: two independent ones in red and green
function rauschBild(n = 512) {
  const z = wuerfler(12),
    gitter = Array.from({ length: 2 }, () => {
      const g = new Float32Array(256 * 256);
      for (let i = 0; i < g.length; i++) g[i] = z();
      return g;
    }),
    d = new Uint8Array(n * n * 4),
    O = 6;
  for (let c = 0; c < 2; c++) {
    const g = gitter[c],
      s = new Float32Array(n * n);
    let a = 0.5,
      lo = 9,
      hi = -9;
    for (let o = 0; o < O; o++) {
      const f = 8 << o,
        k = f / n;
      for (let y = 0; y < n; y++) {
        const Y = y * k,
          j = Math.floor(Y),
          v = Y - j,
          vv = v * v * (3 - 2 * v),
          r0 = (((j % f) + o * 31) & 255) * 256,
          r1 = ((((j + 1) % f) + o * 31) & 255) * 256;
        for (let x = 0; x < n; x++) {
          const X = x * k,
            i = Math.floor(X),
            w = X - i,
            ww = w * w * (3 - 2 * w),
            i0 = (i % f) & 255,
            i1 = ((i + 1) % f) & 255;
          s[y * n + x] += a * ((g[r0 + i0] * (1 - ww) + g[r0 + i1] * ww) * (1 - vv) + (g[r1 + i0] * (1 - ww) + g[r1 + i1] * ww) * vv);
        }
      }
      a *= 0.52;
    }
    for (const v of s) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    for (let i = 0; i < s.length; i++) d[i * 4 + c] = ((s[i] - lo) / (hi - lo)) * 255;
  }
  for (let i = 3; i < d.length; i += 4) d[i] = 255;
  return kachel(d, n);
}
function wellenBild(n = 256) {
  const z = wuerfler(5),
    w = [];
  while (w.length < 44) {
    const kx = Math.round((z() - 0.5) * 28),
      ky = Math.round((z() - 0.5) * 28),
      k = Math.hypot(kx, ky);
    if (k > 1) w.push([kx, ky, z() * 6.283, 1 / k ** 0.8]);
  }
  const d = new Uint8Array(n * n * 4),
    gx = new Float32Array(n * n),
    gy = new Float32Array(n * n);
  let m = 0;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let a = 0,
        b = 0;
      for (const [kx, ky, p, s] of w) {
        const c = Math.cos(((kx * x + ky * y) / n) * 6.28318 + p) * s;
        a += c * kx;
        b += c * ky;
      }
      gx[y * n + x] = a;
      gy[y * n + x] = b;
      m = Math.max(m, Math.abs(a), Math.abs(b));
    }
  for (let i = 0; i < n * n; i++) {
    d[i * 4] = 128 + (gx[i] / m) * 127;
    d[i * 4 + 1] = 128 + (gy[i] / m) * 127;
    d[i * 4 + 3] = 255;
  }
  return kachel(d, n);
}
const kachel = (d, n) => {
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
};
