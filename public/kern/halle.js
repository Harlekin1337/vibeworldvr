// The white room. It is where everything begins: around the visitor stand the rooms he has made, each as a door through which one already sees into it, and one door that is still empty.
// Through the empty one nothing changes at first: the doors go, the white stays, and one question stands in it. The answer makes a new room.
// Four views, never two at once:  tueren (the doors) · neu (one question) · stil (three more, then the style in sentences) · plan (what goes in, who works on it, what comes out, joined by threads).
// In a headset a white all around tires the eyes. So there are three lights: dusk (from the beginning), night, and a white that is held back. On the white one writes with ink, in the two others with light.
// What is shown comes from the server (raeume.mjs) through nimm(); what the visitor does goes back through `sende`. The rules of what fits to what are the server's own (raum-daten.mjs).
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, mobil, RAUSCH, AUSGABE, AUGE } from './luft.js';
import { baueSchrift } from './stille.js';
import { BILDWINKEL } from './schnappschuss.js';
import { STIMMUNGEN } from './umgebung/nebelsee.js';
import { T, sprache, SAETZE } from './sprache.js';
const JANEIN = (t) => {
  t = String(t)
    .toLowerCase()
    .replace(/[.!?,\s]+$/, '');
  return SAETZE.ja.test(t) ? true : SAETZE.nein.test(t) ? false : null;
};
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  weich = (x) => {
    x = klemm(x);
    return x * x * x * (x * (x * 6 - 15) + 10);
  };
const BLEIBT = new Set([
    'zeiger',
    'haende',
    'gehen',
    'menue',
    'uhr',
    'raummenue',
    'portal',
    'zuruf',
    'hinweis',
    'halle',
    'kern',
    'welten',
    'satz',
    'einstieg',
  ]),
  TUEREN = 8,
  SEITE = TUEREN - 1,
  ZEILEN = 7,
  STERNE = 14,
  TUER = { b: 1.3, h: 2.36 },
  WEIT = 2.5;
// all colours linear. weite, oben: the walls at the height of the eyes and above; fern, nah: the ground; schein: how much the doors light it; tinte: words, zeigt: a word that is pointed at, tut: a word that does something here, warn/gut: what waits and what is done;
// pille: the dark behind the one button, leer: the empty door; faden, perle: the threads of a plan. Words keep at least 4.5 to 1 against every ground they stand on (pruefe-weiss.mjs measures it)
export const LICHTER = {
  dusk: {
    name: 'Dämmerung',
    weite: [0.082, 0.085, 0.097],
    oben: [0.026, 0.029, 0.042],
    fern: [0.046, 0.049, 0.058],
    nah: [0.066, 0.069, 0.08],
    schein: 0.3,
    tinte: [0.86, 0.88, 0.94],
    zeigt: [0.5, 0.76, 1],
    tut: [0.46, 0.7, 1],
    tutZeigt: [0.8, 0.92, 1],
    warn: [1, 0.55, 0.22],
    gut: [0.36, 0.92, 0.55],
    pille: [0.012, 0.014, 0.024],
    pilleZeigt: [0.03, 0.045, 0.1],
    leer: [0.15, 0.155, 0.175],
    faden: [0.42, 0.46, 0.58],
    perle: [0.55, 0.8, 1],
  },
  night: {
    name: 'Nacht',
    weite: [0.005, 0.0065, 0.014],
    oben: [0.001, 0.0013, 0.0035],
    fern: [0.0026, 0.0032, 0.0068],
    nah: [0.0068, 0.008, 0.014],
    schein: 0.17,
    tinte: [0.66, 0.69, 0.77],
    zeigt: [0.4, 0.66, 1],
    tut: [0.34, 0.56, 0.92],
    tutZeigt: [0.66, 0.84, 1],
    warn: [0.92, 0.46, 0.17],
    gut: [0.28, 0.78, 0.45],
    pille: [0.034, 0.04, 0.066],
    pilleZeigt: [0.06, 0.08, 0.16],
    leer: [0.022, 0.026, 0.044],
    faden: [0.26, 0.3, 0.42],
    perle: [0.42, 0.68, 1],
  },
  bright: {
    name: 'Hell',
    weite: [0.43, 0.435, 0.445],
    oben: [0.365, 0.378, 0.4],
    fern: [0.378, 0.383, 0.392],
    nah: [0.41, 0.414, 0.421],
    schein: 0,
    tinte: [0.01, 0.012, 0.02],
    zeigt: [0.006, 0.036, 0.2],
    tut: [0.006, 0.032, 0.18],
    tutZeigt: [0.0, 0.014, 0.09],
    warn: [0.11, 0.022, 0.0],
    gut: [0.0, 0.054, 0.018],
    pille: [0.03, 0.035, 0.058],
    pilleZeigt: [0.08, 0.1, 0.2],
    leer: [0.56, 0.565, 0.58],
    faden: [0.05, 0.06, 0.11],
    perle: [0.04, 0.13, 0.5],
  },
};
const REIHE = Object.keys(LICHTER),
  FARBEN = Object.keys(LICHTER.dusk).filter((k) => Array.isArray(LICHTER.dusk[k]));
const NAMEN = {
  in: { speech: 'Sprache', text: 'Text', document: 'Dokument', data: 'Daten', image: 'Bild', link: 'Link', folder: 'Ordner' },
  out: { map: 'Karte', landscape: 'Landschaft', page: 'Website', image: 'Bild', places: 'Bauplan', document: 'Dokument', code: 'Programm' },
};
const RAUMART = {
    map: 'Karte',
    workshop: 'Werkstatt',
    quiet: 'Stille',
    landscape: 'Landschaft',
    study: 'Studium',
    universe: 'Universum',
    music: 'Musik',
    stars: 'Sternenspiel',
    game: 'Spiel',
  },
  ROLLEN = { companion: 'Begleiter', researcher: 'Forscher', builder: 'Baumeister', writer: 'Schreiber', checker: 'Prüfer' },
  GESTALT = ['orb', 'rabe', 'loewe', 'galaxie', 'schwarm'],
  OEFFNET = new Set(['map', 'landscape', 'page', 'image', 'places', 'link', 'data']);
const AUS = `
#include <colorspace_fragment>
gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/220.;`;
const VS =
    'varying vec2 u; varying vec3 w; void main(){ u=uv; vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }',
  still = (m, rang) => {
    m.renderOrder = rang;
    m.visible = false;
    m.frustumCulled = false;
    m.raycast = () => {};
    return m;
  };

export function baueHalle(szene, klang, draht = null, neb = null, { server = true } = {}) {
  const bilder = new THREE.TextureLoader().load('./bilder/menue.jpg');
  bilder.colorSpace = THREE.SRGBColorSpace;
  // ---- the white, in one of three lights. What is shown glides from one to the other
  let art = 'dusk';
  try {
    const x = localStorage.getItem('weiss-licht');
    if (Object.hasOwn(LICHTER, x ?? '')) art = x;
  } catch {}
  const L = Object.fromEntries(FARBEN.map((k) => [k, new V(...LICHTER[art][k])])),
    schein = { value: LICHTER[art].schein },
    gleite = (dt) => {
      const k = 1 - Math.exp(-dt * 3.2),
        z = LICHTER[art];
      for (const f of FARBEN) {
        const v = L[f];
        v.x += (z[f][0] - v.x) * k;
        v.y += (z[f][1] - v.y) * k;
        v.z += (z[f][2] - v.z) * k;
      }
      schein.value += (z.schein - schein.value) * k;
    };
  const licht = Array.from({ length: TUEREN }, () => new THREE.Vector4(0, -99, 0, 0)),
    ton = Array.from({ length: TUEREN }, () => new V(1, 1, 1));
  const u = {
    zeit: geteilt.zeit,
    da: { value: 0 },
    vorn: { value: new THREE.Vector2(0, -1) },
    auf: { value: new THREE.Vector2(0, -1) },
    boden: { value: 0 },
    mitte: { value: new THREE.Vector2() },
    licht: { value: licht },
    ton: { value: ton },
    weite: { value: L.weite },
    oben: { value: L.oben },
    fern: { value: L.fern },
    nahe: { value: L.nah },
    schein,
  };
  const huelle = still(
    new THREE.Mesh(
      new THREE.SphereGeometry(690, 32, 20),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        toneMapped: false,
        uniforms: u,
        vertexShader: `varying vec3 r; void main(){ vec4 q=modelMatrix*vec4(position,1.); r=q.xyz-${AUGE}; gl_Position=projectionMatrix*viewMatrix*q; }`,
        fragmentShader: `precision highp float; varying vec3 r; uniform float zeit,da,boden,schein; uniform vec3 weite,oben,fern,nahe; uniform vec2 vorn,auf,mitte; uniform vec4 licht[${TUEREN}]; uniform vec3 ton[${TUEREN}]; ${RAUSCH}
    void main(){ vec3 auge=${AUGE}, v=normalize(r); float az=dot(normalize(v.xz+1e-5),vorn), e=max(v.y,0.);
      vec3 c=mix(weite,oben,1.-exp(-e*1.9)); c*=.80+.20*smoothstep(-1.,.55,az);
      if(v.y<0.){ float hoch=max(auge.y-boden,.3), t=hoch/max(-v.y,.0004); vec2 p=auge.xz+v.xz*t; float d=length(p-mitte); vec3 b=mix(fern,nahe,exp(-d*d*.05)); b*=1.+(rs(p*21.)*.5+rs(p*57.)*.35-.42)*.035*exp(-t*.16);
        for(int i=0;i<${TUEREN};i++){ if(licht[i].w<.004) continue; vec2 q=p-licht[i].xz, n=vec2(sin(licht[i].y),cos(licht[i].y)); float a=dot(q,vec2(n.y,-n.x)), w=dot(q,n); float s=exp(-pow(abs(a)/(.60+.16*max(w,0.)),3.))*smoothstep(-.03,.05,w)*exp(-max(w,0.)*.95)*licht[i].w; b=mix(b,b*ton[i]*(.72+.16*rs(p*vec2(3.,9.)+zeit*.05)),s*.62); b*=1.-.20*licht[i].w*exp(-w*w*160.)*smoothstep(.74,.55,abs(a)); b+=ton[i]*ton[i]*s*schein*(.75+.25*rs(p*vec2(2.,7.)+zeit*.06)); }
        c=mix(c,b*(.86+.14*smoothstep(-1.,.4,az)),exp(-t*.055)*smoothstep(0.,.022,-v.y)); }
      float w=acos(clamp(dot(v,normalize(vec3(auf.x,.02,auf.y))),-1.,1.)); gl_FragColor=vec4(c,da>.998?1.:smoothstep(0.,1.,(da*4.4-w)/1.15)); ${AUS} }`,
      }),
    ),
    17.4,
  );
  szene.add(huelle);

  // ---- a door: an arch, and behind it the room itself, its sky, its water, and the thoughts of its map as stars that stand a good way behind the arch
  const F = ['f1', 'f2', 'f3', 'f4', 'meer'],
    form = new THREE.PlaneGeometry(1.94, 2.9);
  form.translate(0, 0.14, 0);
  const tueren = Array.from({ length: TUEREN }, (_, i) => {
    const w = {
      zeit: geteilt.zeit,
      neb: { value: neb },
      da: { value: 0 },
      nah: { value: 0 },
      leer: { value: 0 },
      kraft: { value: 0.7 },
      polar: { value: 0 },
      fremd: { value: 0 },
      ruhe: { value: 0 },
      weite: { value: 1 },
      innen: { value: new THREE.Matrix4() },
      ruf: { value: new THREE.Vector4() },
      bild: { value: null },
      bildDa: { value: 0 },
      bildMass: { value: new THREE.Vector2(1, 1) },
      tinte: { value: L.tinte },
      grund: { value: L.leer },
      sterne: { value: Array.from({ length: STERNE }, () => new THREE.Vector4()) },
    };
    for (const f of F) w[f] = { value: new V() };
    const m = still(
      new THREE.Mesh(
        form,
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          depthTest: false,
          fog: false,
          uniforms: w,
          vertexShader:
            'varying vec2 p; varying vec3 w; void main(){ p=position.xy; vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }',
          fragmentShader: `precision highp float; varying vec2 p; varying vec3 w; uniform samplerCube neb; uniform mat4 innen; uniform sampler2D bild; uniform vec2 bildMass; uniform float zeit,da,nah,leer,kraft,polar,weite,fremd,ruhe,bildDa; uniform vec3 f1,f2,f3,f4,meer,tinte,grund; uniform vec4 sterne[${STERNE}],ruf; ${RAUSCH}
      vec3 gas(vec3 r,float l){ vec4 g=textureLod(neb,vec3(r.x,max(r.y,-.04),r.z),l); return (f1*g.x+f2*g.y+f3*g.z)*kraft+f4*(.012+.040*g.w); }
      void main(){ float a=${(TUER.b / 2).toFixed(3)}, H=${(TUER.h / 2).toFixed(3)}, yc=H-a; float d=p.y>yc?length(p-vec2(0.,yc))-a:abs(p.x)-a; d=max(d,-H-p.y); float rausch=rs(p*7.+zeit*.22)*.5+rs(p*19.-zeit*.31)*.5-.5; float rand=d+rausch*.018*(1.-leer);
        float in_=smoothstep(.010,-.012,rand); vec3 c; float al;
        if(leer>.5){ float linie=exp(-pow(d*95.,2.)); float laeuft=.55+.45*sin(atan(p.x,p.y-.2)*2.-zeit*.5); vec2 q=abs(p-vec2(0.,.30)); float plus=smoothstep(.0075,.0045,min(max(q.x-.115,q.y),max(q.y-.115,q.x))); float tief=in_*(.30+.35*nah)*exp(-dot(p-vec2(0.,.3),p-vec2(0.,.3))*1.1); al=max(linie*(.34+.22*laeuft+.35*nah),plus*(.62+.38*nah)); c=mix(grund,tinte,al); al=max(al,tief); gl_FragColor=vec4(c,al*da); ${AUS} return; }
        vec3 auge=${AUGE}, v=normalize(w-auge); bool unten=v.y<0.; vec3 r=v; float wasser=0.; if(unten){ float t=1.6/max(-v.y,.002); vec2 q=auge.xz+v.xz*t; float ab=exp(-t*.05); r.y=-v.y; r.x+=(rs(q*1.6+zeit*.25)-.5)*.07*ab; r.y+=(rs(q*2.7-zeit*.3)-.5)*.10*ab; r=normalize(vec3(r.x,abs(r.y),r.z)); wasser=.42+.50*pow(1.-clamp(-v.y,0.,1.),3.); }
        vec3 hz=gas(normalize(vec3(v.x,.20,v.z)),5.5)*.85+f4*.045; c=gas(r,unten?1.6:0.); if(polar>.01){ float b=r.x*3.+sin(r.z*4.+zeit*.1); c+=vec3(.08,.75,.40)*polar*.30*exp(-pow(sin(b)*1.6,2.))*smoothstep(.05,.3,r.y)*(.6+.4*rs(vec2(b*9.,zeit*.3))); }
        vec3 sz=floor(r*95.); float s=hs3(sz); vec3 sq=fract(r*95.)-.5; c+=vec3(.8,.88,1.)*step(.982,s)*exp(-dot(sq,sq)*26.)*(.6+.4*sin(zeit*2.+s*90.))*smoothstep(.05,.3,r.y)*(unten?.3:.9);
        if(unten) c=c*wasser+f4*.004; c=mix(c,hz,exp(-abs(v.y)*13.)*.92);
        // the map: a plane well behind the arch, so that the points shift when one moves
        vec3 A=(innen*vec4(auge,1.)).xyz, B=(innen*vec4(w,1.)).xyz-A; vec2 q=(A+B*((-weite-A.z)/min(B.z,-.001))).xy; for(int i=0;i<${STERNE};i++){ vec4 k=sterne[i]; if(k.z<.01) continue; vec2 e=q-k.xy; float l=dot(e,e), g=k.z*k.z; vec3 f=mix(vec3(1.,.74,.46),vec3(1.,.95,.88),k.w); c+=f*(exp(-l*900./g)*1.9+exp(-l*70./g)*.16)*(.82+.18*sin(zeit*1.1+float(i)*2.)); vec2 e2=vec2(q.x-k.x,q.y+k.y-.0+1.15); c+=f*exp(-(e2.x*e2.x*260.+e2.y*e2.y*9.)/g)*.10; }
        // the quiet room behind it: dusk over a last ember, and the one light
        // the music room behind it
        if(ruhe>2.5){ /* the game room: the last light above a sea of clouds, and a few birds of light */ float e=abs(v.y); vec3 q=mix(vec3(.060,.045,.165),vec3(.52,.235,.105),exp(-e*5.)); vec2 o=(A+B*((-weite*1.6-A.z)/min(B.z,-.001))).xy-vec2(.10,.76); float l=length(o); q+=vec3(1.,.72,.40)*(smoothstep(.085,.065,l)*.9+exp(-l*4.2)*.20);
          if(unten){ float t=1.5/max(-v.y,.012); vec2 g=(auge.xz+v.xz*t)*.62+vec2(0.,-zeit*.10); float ab=exp(-t*.055), h0=rs(g*.9)*.60+rs(g*2.3+5.)*.28*ab+rs(g*5.1+9.)*.12*ab*ab, h1=rs(g*.9+vec2(0.,-.22))*.60+rs(g*2.3+vec2(5.,4.72))*.28*ab+rs(g*5.1+vec2(9.,8.6))*.12*ab*ab; float li=clamp(.46+(h0-h1)*1.9,0.,1.); vec3 w3=mix(vec3(.055,.030,.115),vec3(.62,.29,.20),li*(.45+.75*h0)); q=mix(q,w3,1.-.80*exp(-e*22.)); q*=1.-.45*smoothstep(-.05,-.75,p.y); }
          for(int i=0;i<9;i++){ float f=float(i), h=fract(sin(f*91.7)*437.5), k=.030+.030*h; vec2 m=vec2(sin(f*2.4+zeit*(.10+.05*h))*.40,.30+.42*h+.05*sin(zeit*.23+f*1.7)), u=(p-m+B.xy/min(B.z,-.2)*(.10+.12*h))/k; float x=abs(u.x), fl=.35+.35*sin(zeit*(3.4+1.6*h)+f*2.), bg=fl*x-.55*x*x*fl; q+=vec3(1.,.86,.62)*(smoothstep(.03+.13*max(1.-x,0.),.01,abs(u.y-bg))*step(x,1.)*.85+exp(-dot(u,u)*1.6)*.12); } c=q; }
        else if(ruhe>1.5){ vec2 o=(A+B*((-weite*1.6-A.z)/min(B.z,-.001))).xy; float el=v.y, e=abs(el), b=.035+.085*rs(vec2(o.x*1.9+4.,1.))+.030*rs(vec2(o.x*7.,5.)); vec3 q=mix(vec3(.50,.23,.17),vec3(.115,.060,.200),smoothstep(0.,.42,e+.05*rs(vec2(o.x*1.2+zeit*.02,e*9.)))); q+=vec3(.06,.26,.30)*pow(rs(vec2(o.x*5.,zeit*.06)),2.)*smoothstep(.09,.26,e)*exp(-e*2.4); q=mix(q,vec3(.105,.060,.130),smoothstep(b+.006,b-.006,e)*.86);
          if(unten){ q=q*.52+vec3(.02,.010,.035); q*=.90+.20*rs(vec2(o.x*3.,v.y*70.+zeit*.3)); float s=(fract(o.x/.19)-.5)*.19; q+=vec3(1.,.70,.58)*(exp(-s*s*26000.)*.75+exp(-s*s*900.)*.07)*smoothstep(.05,.22,e); } c=q; }
        else if(ruhe>.5){ float el=v.y, e=abs(el); vec3 q=mix(vec3(.045,.036,.105),vec3(.30,.105,.075),exp(-e*6.)); q=mix(q,vec3(.055,.030,.050),unten?.55:0.); vec2 o=q.xy*0.+(A+B*((-weite*1.6-A.z)/min(B.z,-.001))).xy-vec2(0.,.62); float l=length(o); q+=vec3(1.,.66,.34)*(smoothstep(.115,.085,l)*.95+exp(-l*5.)*.16); if(unten) q+=vec3(.50,.22,.10)*exp(-o.x*o.x*14.)*(.22+.10*rs(vec2(o.x*3.,v.y*60.+zeit*.3)))*exp(-e*2.); c=q; }
        c*=mix(1.,.50,smoothstep(.05,-.55,p.y)*max(1.-ruhe,0.)); // the name stands there
        // the room as he left it (schnappschuss.js): not painted on the door but far behind it, as through an open window. Towards the edge of the picture it only stretches, there is no end to be seen
        vec3 foto=vec3(0.); if(bildDa>.003){ vec2 s=B.xy/max(-B.z,.02)*1.30/bildMass, m=abs(s); s=sign(s)*mix(m,.99-.24*exp(-max(m-.75,0.)/.24),step(.75,m)); foto=texture2D(bild,.5+.5*s).rgb*mix(1.,.42,smoothstep(.05,-.60,p.y))*(1.28+.20*nah); c*=1.-bildDa; }
        c=mix(c,vec3(.0015,.002,.005),fremd); // what stands behind this one draws itself (welten): here is only the dark it needs
        c*=.92+.42*nah; c+=(f3*.6+.18)*exp(-abs(rand)*62.)*(.20+.30*nah)*in_; vec3 hof=normalize(f1+f2*.7+f3*.35+.02)*.55; float h=exp(-max(rand,0.)*8.5)*(.20+.14*nah)*step(-H,p.y+.0)*smoothstep(.29,.10,max(d,0.)); 
        float puls=.80+.20*sin(zeit*1.6), rf=ruf.w*puls; c=mix(c,ruf.rgb*1.2,rf*exp(-abs(rand)*40.)*in_*.9); hof=mix(hof,ruf.rgb,ruf.w); h=max(h,rf*exp(-max(rand,0.)*13.)*.72*step(-H,p.y)*smoothstep(.29,.10,max(d,0.)));
        al=max(in_,h); gl_FragColor=vec4(mix(hof,c,in_/max(al,.001)),al*da); ${AUSGABE}
        if(bildDa>.003) gl_FragColor.rgb+=(1.-clamp(gl_FragColor.rgb,0.,1.))*linearToOutputTexel(vec4(min(foto,1.),1.)).rgb*bildDa*(1.-fremd)*in_/max(al,.001); /* the picture has its colours already, they are not mapped a second time */ }`,
        }),
      ),
      18,
    );
    szene.add(m);
    return {
      m,
      w,
      i,
      id: null,
      raum: null,
      da: 0,
      nah: 0,
      seh: 0,
      tafel: false,
      soll: 0,
      warte: 0,
      ort: new V(),
      dreh: 0,
      titel: baueSchrift(szene, 1.16, 0.5, mobil ? 420 : 620),
      satz: baueSchrift(szene, 1.14, 0.48, mobil ? 480 : 720),
    };
  });

  // ---- loose words of ink. Each frame says which ones there should be; they come and go softly and keep their place
  const worte = new Map(),
    pfad = new THREE.Vector2();
  let vorrat = [];
  const nimmWort = (breit) => {
    const i = vorrat.findIndex((s) => s.breit === breit);
    return i >= 0
      ? vorrat.splice(i, 1)[0]
      : Object.assign(baueSchrift(szene, breit, breit > 1.5 ? 0.52 : 0.17, mobil ? 460 : breit > 1.5 ? 560 : 700), { breit });
  };
  const pille = still(
    new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        toneMapped: false,
        uniforms: {
          da: { value: 0 },
          nah: { value: 0 },
          mass: { value: new THREE.Vector2(1, 0.2) },
          f: { value: L.pille },
          g: { value: L.pilleZeigt },
        },
        vertexShader: VS,
        fragmentShader: `varying vec2 u; uniform float da,nah; uniform vec3 f,g; uniform vec2 mass; void main(){ vec2 p=(u-.5)*mass, b=mass*.5-.012; float r=b.y; vec2 q=abs(p)-b+r; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r; gl_FragColor=vec4(mix(f,g,nah),smoothstep(.003,-.003,d)*da); ${AUS} }`,
      }),
    ),
    18.6,
  );
  szene.add(pille);
  // portraits of the shapes, the same small pictures as in the panel; on white they look like little windows
  const bild = (i) => still(i, 18.7),
    portraits = Array.from({ length: 6 }, () => {
      const m = bild(
        new THREE.Mesh(
          new THREE.PlaneGeometry(1, 1),
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            depthTest: false,
            fog: false,
            uniforms: {
              t: { value: bilder },
              b: { value: new THREE.Vector2() },
              da: { value: 0 },
              nah: { value: 0 },
              wach: { value: 0 },
              zeit: geteilt.zeit,
            },
            vertexShader: VS,
            fragmentShader: `varying vec2 u; uniform sampler2D t; uniform vec2 b; uniform float da,nah,wach,zeit; void main(){ vec2 p=(u-.5)*2.; float r=length(p); vec3 c=texture2D(t,b+(p*.52+.5)*vec2(.2,.25)).rgb*(1.05+.4*nah); float in_=smoothstep(.86,.82,r), ring=exp(-pow((r-.93)*34.,2.))*wach*(.7+.3*sin(zeit*2.)); gl_FragColor=vec4(mix(vec3(.10,.30,.85),c,in_),max(in_,ring)*da); ${AUSGABE} }`,
          }),
        ),
      );
      szene.add(m);
      return { m, u: m.material.uniforms };
    });
  // small pictures of the rooms, taken when he left them (schnappschuss.js)
  const kleine = Array.from({ length: ZEILEN }, () => {
      const m = still(
        new THREE.Mesh(
          new THREE.PlaneGeometry(1, 1),
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            depthTest: false,
            fog: false,
            toneMapped: false,
            uniforms: { t: { value: null }, da: { value: 0 }, hoch: { value: 1 } },
            vertexShader: VS,
            fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float da,hoch; void main(){ vec2 p=(u-.5)*vec2(1.6,1.), b=vec2(.8,.5), q=abs(p)-b+.09; float d=length(max(q,0.))-.09; vec3 c=texture2D(t,vec2(u.x,.5+(u.y-.5)*hoch)).rgb; gl_FragColor=vec4(c,smoothstep(.012,-.012,d)*da); ${AUS} }`,
          }),
        ),
        18.7,
      );
      szene.add(m);
      return m;
    }),
    bildLager = new Map(),
    leser = new THREE.TextureLoader();
  const bildVon = ({ id, t }) => {
    let b = bildLager.get(id);
    if (!b) bildLager.set(id, (b = { t: 0, x: null }));
    if (b.t !== t) {
      b.t = t;
      /* the old one stays until the new one is here */ leser.load(
        './raeume/bild?room=' + encodeURIComponent(id) + '&t=' + t,
        (x) => {
          x.colorSpace = THREE.SRGBColorSpace;
          if (tot || b.t !== t) return x.dispose();
          b.x?.dispose();
          b.x = x;
        },
        undefined,
        () => {},
      );
    }
    return b.x;
  };
  // behind the door stands the room as he left it. Worlds that draw themselves and rooms with a view of their own keep it; a study room shows the topic he was in last
  const zeigBild = (t, dt) => {
    const r = t.raum,
      w = t.w;
    if (t.bildVon !== t.id) {
      t.bildVon = t.id;
      w.bildDa.value = 0;
    }
    let q = null;
    if (r && !w.ruhe.value && !api.welten[r.type]) {
      q = r;
      for (const x of d.rooms) if (x.topic === r.id && (x.pic ?? 0) > (q.pic ?? 0)) q = x;
    }
    const x = q?.pic ? bildVon({ id: q.id, t: q.pic }) : null;
    if (x && w.bild.value !== x) {
      w.bild.value = x;
      const b = x.image.width / x.image.height,
        h = Math.tan(((b > 1.3 ? 33 : BILDWINKEL / 2) * Math.PI) / 180);
      /* the wide ones are from before 10.2 */ w.bildMass.value.set(h * b, h);
    }
    w.bildDa.value = zu(w.bildDa.value, x ? 1 : 0, dt, 5);
  };
  // the threads of the plan: which kind runs to whom. Small dark beads travel along them in the direction of the work
  const STRANG = 24,
    TEILE = 26,
    fg = new THREE.BufferGeometry(),
    fp = new Float32Array(STRANG * TEILE * 2 * 3),
    fu = new Float32Array(STRANG * TEILE * 2 * 3),
    fi = [];
  for (let s = 0; s < STRANG; s++)
    for (let i = 0; i < TEILE - 1; i++) {
      const a = (s * TEILE + i) * 2;
      fi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  fg.setAttribute('l', new THREE.BufferAttribute(fu, 3));
  fg.setIndex(fi);
  const faden = still(
    new THREE.Mesh(
      fg,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        toneMapped: false,
        uniforms: { da: { value: 0 }, zeit: geteilt.zeit, f: { value: L.faden }, g: { value: L.perle } },
        vertexShader:
          'attribute vec3 l; varying vec3 k; void main(){ k=l; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec3 k; uniform float da,zeit; uniform vec3 f,g; void main(){ if(k.z<.01) discard; float q=1.-abs(k.y), lauf=fract(k.x*2.2-zeit*.16); float perle=exp(-pow((lauf-.5)*17.,2.)); float a=smoothstep(0.,.75,q)*(.24+.70*perle)*smoothstep(0.,.05,k.x)*smoothstep(1.,.95,k.x)*k.z*da; gl_FragColor=vec4(mix(f,g,perle),a); ${AUS} }`,
      }),
    ),
    18.5,
  );
  szene.add(faden);
  const marken = Array.from({ length: 2 }, () => {
    const m = still(
      new THREE.Mesh(
        new THREE.PlaneGeometry(0.05, 0.05),
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          depthTest: false,
          fog: false,
          toneMapped: false,
          uniforms: { da: { value: 0 }, f: { value: L.tinte } },
          vertexShader: VS,
          fragmentShader: `varying vec2 u; uniform float da; uniform vec3 f; void main(){ float r=length(u-.5)*2.; float a=exp(-pow((r-.62)*9.,2.))*.85+smoothstep(.24,.14,r); gl_FragColor=vec4(f,a*da); ${AUS} }`,
        }),
      ),
      19.5,
    );
    szene.add(m);
    return m;
  });

  // ---- what there is and what the visitor sees of it
  let sagtGerade = 0 /* a sentence is on its way to the server */,
    vorne = false /* the white opens before him and not at a door */,
    leise = 0,
    bauFolgt = null,
    erreicht = false,
    neueste = null,
    weggelegt = false /* or 'bin', 'hidden': which list he looks into */,
    rueck = null /* what he has just put away, and how long he can still call it back with one word */,
    tauft = false,
    vorgestellt = null,
    direkt = '',
    vorn_ = 0,
    zeigteAuf = null,
    d = { now: null, rooms: [], hoert: false },
    an = false,
    da = 0,
    ansicht = 'tueren',
    offen = null,
    seite = 0,
    gier = 0,
    auge = 1.6,
    uhr = 0,
    verankert = false,
    abgewandt = 0,
    imVR = false,
    gehtZu = null,
    meldung = '',
    meldeUhr = 0,
    hoertGerade = null,
    wartetAuf = null,
    gemalt = '',
    spalte = null,
    faedenDa = 0,
    sichtbar = 0,
    fragt = false,
    regelNr = null,
    anders = false;
  const fuss = new V(),
    _a = new V(),
    _b = new V(),
    _q = new THREE.Quaternion(),
    _m = new THREE.Matrix4(),
    versteckt = new Map(),
    flaeche = { o: new V(), n: new V(), x: new V() };
  const weit = () => (imVR ? WEIT : 1.95); // at the screen the words stand nearer, there is no turning of the head to them
  const raumVon = (id) => d.rooms.find((r) => r.id === id) ?? null,
    vor = (o, x, y, weit_ = weit()) =>
      o.set(fuss.x - Math.sin(gier) * weit_ + Math.cos(gier) * x, auge + y, fuss.z - Math.cos(gier) * weit_ - Math.sin(gier) * x);
  const sag = (t, sek = 5) => {
      meldung = t;
      meldeUhr = sek;
    },
    sende = async (x) => {
      if (!server) return api.probe?.(x) ?? null;
      try {
        const a = await fetch('./raeume', { method: 'POST', body: JSON.stringify(x) }),
          j = await a.json().catch(() => null);
        if (!a.ok) {
          sag(j?.error || T('Das hat gerade nicht geklappt.'));
          return null;
        }
        if (j?.room && x.room && j.room !== x.room && x.do !== 'new') {
          /* a guest was changed: it stays as it came, and he goes on in his own */ if (offen === x.room) offen = j.room;
          if (d.now === x.room) d.now = j.room;
          (an ? sag : api.aufHinweis)?.(T('Das Original bleibt, wie es ist. Das hier ist jetzt deine Variante.'), 7);
        }
        return j ?? {};
      } catch {
        sag(T('Der Raum erreicht seinen Server nicht.'));
        return null;
      }
    };
  const alter = (t) => {
    const g = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5 + 0.01);
    return g <= 0 ? T('heute') : g === 1 ? T('gestern') : T('vor {0} Tagen', g);
  };
  // every room keeps its place: the order is the one in which they were made, so that he finds them again without looking
  const ganze = (fach = weggelegt) =>
      d.rooms
        .filter(
          (r) =>
            !(r.topic && !r.archived) /* the topics of a study room stand in there, not here */ &&
            !(r.blank && r.id !== offen) &&
            (r.archived ? 'bin' : r.hidden ? 'hidden' : false) === fach,
        )
        .sort((a, b) => a.created.localeCompare(b.created) || (a.id < b.id ? -1 : 1)),
    abgelegt = () => d.rooms.filter((r) => r.archived).length,
    versteckte = () => d.rooms.filter((r) => r.hidden && !r.archived && !r.topic).length,
    blaetter = () => Math.max(1, Math.ceil(ganze().filter((r) => !istVorlage(r)).length / ZEILEN));
  // the doors that stand here: those he has pinned, always at the same place; then what needs him, what has just come, the room he was in, and after that the ones used last. All others are in the list
  const vorn = () => {
    const g = vorgestellt?.rooms.map((x) => raumVon(x.id)).filter((r) => r?.hidden && !r.archived) ?? [];
    const l = [...ganze(false), ...g] /* the doors never depend on which list he has just looked into */
        .filter((r) => !istVorlage(r) || r.id === d.now || r.pinned || vorgestellt?.id === r.id),
      rang = (r) =>
        vorgestellt?.rooms.some((x) => x.id === r.id)
          ? -1
          : r.pinned
            ? 0
            : r.id === neueste
              ? 1
              : r.id === d.now
                ? 2 /* where he has just come from always stands here */
                : r.needs?.kind === 'answer'
                  ? 3
                  : r.needs
                    ? 4
                    : 5,
      w = [...l].sort((a, b) => rang(a) - rang(b) || b.opened.localeCompare(a.opened)).slice(0, SEITE);
    return l.filter((r) => w.includes(r)).sort((a, b) => !!b.pinned - !!a.pinned);
  };
  // in an arc before him, the empty one always at the right end
  const istVorlage = (r) => r.guest && r.origin?.preset; // looked into once: it is found among the templates, not among his own
  let reihe = 1;
  const platz = (i) => i - (reihe - 1) / 2;
  const male = () => {
    if (seite >= blaetter()) seite = 0;
    const dran = [...vorn(), 'neu'];
    reihe = Math.max(1, dran.length);
    tueren.forEach((t, i) => {
      const r = dran[i],
        id = r === 'neu' ? 'neu' : (r?.id ?? null);
      if (t.id !== id) {
        t.id = id;
        t.warte = 0.08 * Math.abs(platz(i)) + 0.05;
        if (t.da > 0.02) t.da = 0;
      }
      t.soll = id ? 1 : 0;
      t.raum = r === 'neu' ? null : r;
      if (!id) return;
      const w = t.w;
      w.leer.value = id === 'neu' ? 1 : 0;
      if (id === 'neu') {
        t.titel.schreibe([{ text: T('Neuer Raum'), h: 0.134, dick: 500 }], 1.1);
        t.satz.schreibe([{ text: T('Noch leer. Du sagst, was hier entsteht.'), h: 0.082, dick: 400 }], 1.0);
        return;
      }
      const st = STIMMUNGEN[r.look.mood ?? api.stimmung ?? 'nacht'] ?? STIMMUNGEN.nacht;
      F.forEach((f, j) => w[f].value.set(...st[j]));
      w.kraft.value = st[6] * 1.15;
      w.polar.value = st[7];
      w.ruhe.value = r.type === 'quiet' ? 1 : r.type === 'music' ? 2 : r.type === 'game' ? 3 : 0;
      w.sterne.value.forEach((s, j) => {
        const x = r.stars[j];
        if (x) s.set(x[0] * 0.62, x[1] * 0.5 + 0.62, 0.55 + 0.6 * x[2], x[3]);
        else s.set(0, 0, 0, 0);
      });
      w.ruf.value.set(...(r.needs?.kind === 'answer' ? [1, 0.42, 0.02, 1] : r.needs ? [0.04, 0.74, 0.34, 0.8] : [0, 0, 0, 0]));
      const was =
        r.needs &&
        !(vorgestellt?.was === 'last' && r.left && r.needs.kind !== 'answer') /* he asks where he was, not what is new */ &&
        (r.needs.kind === 'answer'
          ? T('Wartet auf dich: {0}', r.needs.text)
          : r.needs.n > 1
            ? T('Fertig: {0} und {1} weitere', r.needs.text, r.needs.n - 1)
            : T('Fertig: {0}', r.needs.text));
      t.wartet = !!was;
      const imBau =
        !was && r.work && r.work.stage !== 'ready' && r.work.parts.length
          ? T('Im Bau: {0} von {1} Teilen stehen', r.work.parts.filter((p) => p.state !== 'planned').length, r.work.parts.length)
          : '';
      const zahl = [
        r.guest && (r.origin?.by ? T('Vorlage von {0}', r.origin.by) : T('Vorlage')),
        r.count.points && T(r.count.points === 1 ? '1 Gedanke' : '{0} Gedanken', r.count.points),
        r.count.out && T(r.count.out === 1 ? '1 Ergebnis' : '{0} Ergebnisse', r.count.out),
        !r.guest && (r.id === d.now ? T('eben hier') : alter(r.opened)),
      ]
        .filter(Boolean)
        .join(' · ');
      t.titel.schreibe([{ text: r.title, h: r.title.length > 24 ? 0.112 : 0.134, dick: 500 }], 1.1);
      const stehtAn =
        r.left &&
        (r.left.kind === 'next'
          ? T('Als Nächstes: {0}', r.left.text)
          : r.left.kind === 'open'
            ? T('Offen: {0}', r.left.text)
            : T('Zuletzt: {0}', r.left.text));
      /* where he stopped there says more than what the room is for */ const lang = was || imBau || stehtAn || r.purpose,
        satz = lang.length > 74 ? lang.slice(0, 73).replace(/\s+\S*$/, '') + ' …' : lang;
      t.satz.schreibe(
        [
          { text: satz && satz !== r.title ? satz : '', h: 0.082 },
          { text: zahl, h: 0.078, dick: 500, luft: 0.024, zart: 0.85 },
        ],
        1.08,
      );
    });
  };
  const stelle = (m, p, neig = 0.25) => {
    m.position.copy(p);
    m.lookAt(fuss.x, p.y + (auge - p.y) * neig, fuss.z);
  };

  // ---- the words of each view. x, y in metres on a plane before the visitor; h = height of the letters
  const wort = (key, text, x, y, h, tat = null, mehr = {}) => ({ key, text, x, y, h, tat, da: 1, ...mehr });
  const wechsle = (n, id = offen) => {
    tauft = false;
    if (n === 'tueren') weggelegt = false;
    ansicht = n;
    offen = id;
    uhr = 0;
    spalte = null;
    regelNr = null;
    anders = false;
    if (n !== 'stil') fragt = false;
    verankert = false;
    api.aufAnsicht?.(n, raumVon(id));
  };
  // the core of the controls learns here where he stands: { type, name, actions }, in the white room the type is 'hall'
  let kern = null;
  const melde = () => {
    const r = an ? null : raumVon(d.now);
    try {
      kern?.betritt?.(
        an ? { type: 'hall', name: '', actions: {} } : { type: r?.type ?? 'map', name: r?.title ?? '', actions: r?.actions ?? {} },
      );
    } catch (e) {
      console.error('Steuerung', e);
    }
  };
  const zurueck = () => {
      const r = raumVon(offen);
      if (r?.unnamed) sende({ do: 'leave', room: r.id });
      hoertGerade?.();
      wechsle('tueren', null);
    },
    betritt = (id) => {
      gehtZu = id;
      const t = tueren.find((t) => t.id === id);
      u.auf.value
        .set(
          ...(t && ansicht === 'tueren'
            ? [t.ort.x - fuss.x, t.ort.z - fuss.z]
            : vorne
              ? [Math.sin(gier), Math.cos(gier)]
              : [-Math.sin(gier), -Math.cos(gier)]),
        )
        .normalize();
      vorne = false;
      return sende({ do: 'enter', room: id }).then((a) => {
        gehtZu = null;
        if (!a) return false;
        api.setze(false);
        api.aufBetreten?.(raumVon(id));
        melde();
        return true;
      });
    };
  // it has a name now. A room that is quite new is asked for its style; one that was made like another has it already
  const nachNamen = (id) => {
    const r = raumVon(id);
    if (r?.work) return wechsle('bau', id);
    if (r?.style?.open.length && !r.links.length && !r.guest) {
      wechsle('stil', id);
      fragt = true;
    } else wechsle('plan', id);
  };
  const neu = (like) => {
    if (ansicht !== 'neu' && offen === null && like == null) weggelegt = false;
    if (wartetAuf) return wartetAuf;
    return (wartetAuf = sende({ do: 'new', ...(like ? { like } : {}) }).then((a) => {
      wartetAuf = null;
      if (a?.room) {
        if (!raumVon(a.room))
          d.rooms.unshift({
            id: a.room,
            title: '',
            purpose: '',
            unnamed: true,
            blank: true,
            opened: new Date().toISOString(),
            look: {},
            wants: { in: ['speech'], out: ['map'] },
            agents: [],
            inputs: [],
            outputs: [],
            count: { in: 0, out: 0, points: 0 },
            links: like ? [{ room: like }] : [],
            skills: [],
            connections: [],
            stars: [],
          });
        wechsle('neu', a.room);
      }
    }));
  };
  const sprich = () => {
    if (ansicht === 'neu' && api.hoere) return api.hoere();
    /* satz.js: the sentence stands large in the room */ if (hoertGerade) return hoertGerade();
    if (!api.sprich) return;
    hoertGerade = () => {
      hoertGerade = null;
      api.schweig?.();
    };
    sag(T('Moment …'), 60);
    api.sprich({
      zeig: (w, echt) => sag(echt ? `„${w}“` : w, 60),
      bereit: () => sag(T('Ich höre zu'), 60),
      fertig: (s) => {
        hoertGerade = null;
        sag('', 0);
        api.sagt(s.replace(/\s*[.]$/, ''));
      },
      leer: (w) => {
        hoertGerade = null;
        sag(w ?? '', w ? 6 : 0);
      },
    });
  };
  const verbinde = (r) => {
    const l = [];
    for (const a of r.agents) {
      for (const k of r.wants.in) if (a.takes.includes(k)) l.push(['in:' + k, 'ag:' + a.id]);
      for (const k of r.wants.out) if (a.gives.includes(k)) l.push(['ag:' + a.id, 'out:' + k]);
    }
    for (const a of r.agents)
      for (const b of r.agents)
        if (a !== b && a.gives.some((k) => b.takes.includes(k) && !(b.gives.includes(k) && b.takes.includes(k) && a.takes.includes(k))))
          l.push(['ag:' + a.id, 'ag:' + b.id]);
    return l;
  };
  // the question after a new room: it stands above the doors, holds nothing up, and goes by itself. No answer counts as later (raeume.mjs)
  // he has said what he needs (finde): one door comes towards him, further ones that fit stay bright, all others step back. It holds nothing up and goes by itself. No room fits: one is offered, his sentence is already what it is about
  const vergiss = () => {
      if (!vorgestellt) return;
      vorgestellt = null;
      meldeUhr = 0;
      male();
    },
    stelleVor = (a, satz) => {
      const l = a.rooms.filter((x) => raumVon(x.id));
      vorgestellt = { was: a.was, rooms: l, id: l[0]?.id ?? null, offer: l.length ? null : (a.offer ?? {}), satz, bis: uhr + 45 };
      const r = raumVon(vorgestellt.id),
        x = l[0],
        name = r && (x.topic ? T('{0}, Thema {1}', r.title, x.topic) : r.title);
      if (ansicht !== 'tueren') wechsle('tueren', null);
      const w = !r
        ? T('Dafür hast du noch keinen Raum. Soll einer entstehen?')
        : a.was === 'last'
          ? T('Zuletzt warst du hier: {0}.', name)
          : l.length > 1
            ? T('Dafür passt am besten: {0}.', name)
            : T('Dafür hast du schon einen Raum: {0}.', name);
      sag(w, 45);
      klang?.auf?.();
      api.aufSagt?.(w);
      male();
    };
  const neuAus = (s) => {
      vergiss();
      direkt = s;
      api.sagSatz ? api.sagSatz(s) : api.ausSatz(s);
    } /* he has seen what fits and wants a new one: his sentence becomes the room, as it always does */,
    ausVorlage = async (n) => {
      const a = await sende({ do: 'preset', name: n });
      if (a?.added) {
        neueste = a.added;
        stelleVor({ was: 'need', rooms: [{ id: a.added }] }, vorgestellt?.satz ?? '');
      }
    };
  const durch = (id) => betritt(vorgestellt?.rooms.find((x) => x.id === id)?.enter ?? id),
    tuerVon = (id) => raumVon(id)?.topic ?? id;
  const vorschlag = (l) => {
    if (!vorgestellt) return false;
    const v = vorgestellt,
      w = (k, t, x, tu) => l.push(wort('v-' + k, t, x, imVR ? 1.0 : 0.87, 0.092, tu, { breit: 0.62, blau: true }));
    if (v.id) {
      if (v.satz && v.rooms[0].why === 'kind') {
        w('neu', T('Lieber neu'), -0.4, () => neuAus(v.satz));
        w('alle', T('Alle Türen'), 0.4, vergiss);
      } else w('alle', T('Alle Türen'), 0, vergiss);
      return true;
    }
    if (v.offer.preset) {
      w('ja', T('Neuer Raum'), -0.62, () => neuAus(v.satz));
      w('vor', T('Vorlage ansehen'), 0, () => ausVorlage(v.offer.preset));
      w('nein', T('Später'), 0.62, vergiss);
    } else {
      w('ja', T('Neuer Raum'), -0.36, () => neuAus(v.satz));
      w('nein', T('Später'), 0.36, vergiss);
    }
    return true;
  };
  let gefragt = null;
  const uhrzeit = (t) => new Date(t).toLocaleTimeString(sprache === 'en' ? 'en' : 'de', { hour: '2-digit', minute: '2-digit' }),
    kuerze = (t, n) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);
  const frageNach = () => {
    const r = gefragt ? raumVon(gefragt.id) : raumVon(d.now);
    if (!r || r.archived || r.hidden || r.guest || (!gefragt && r.keep !== 'ask') || (gefragt && uhr > gefragt.bis)) {
      gefragt = null;
      return null;
    }
    return r;
  };
  const frage = (l) => {
    const r = frageNach();
    if (!r) return false;
    const tu = (how) => async () => {
      const a = await sende({ do: 'keep', room: r.id, how });
      if (!a) return;
      if (how === 'keep') gefragt = { id: r.id, tuer: a.pinned, bis: uhr + 14 };
      else sag(how === 'bin' ? T('Liegt im Papierkorb. Über den Verlauf holst du ihn zurück.') : T('Er liegt im Verlauf.'), 6);
    };
    if (gefragt) {
      l.push(
        wort(
          'behalten',
          gefragt.tuer
            ? T('„{0}“ hat jetzt eine feste Tür.', kuerze(r.title, 30))
            : T('„{0}“ ist behalten. Fünf feste Türen stehen schon, er liegt im Verlauf.', kuerze(r.title, 30)),
          0,
          1.03,
          0.096,
          null,
          { breit: 2.3 },
        ),
        wort(
          'b-name',
          T('Anders nennen'),
          -0.34,
          0.87,
          0.088,
          () => {
            const id = r.id;
            gefragt = null;
            wechsle('plan', id);
            tauft = true;
            sprich();
          },
          { breit: 0.62, blau: true },
        ),
        wort(
          'b-gut',
          T('Passt so'),
          0.34,
          0.87,
          0.088,
          () => {
            gefragt = null;
          },
          { breit: 0.62, blau: true },
        ),
      );
      return true;
    }
    l.push(
      wort('behalten', T('„{0}“ behalten?', kuerze(r.title, 34)), 0, 1.03, 0.11, null, { breit: 2.3, dick: 500 }),
      wort('b-ja', T('Behalten'), -0.52, 0.87, 0.092, tu('keep'), { breit: 0.62, blau: true }),
      wort('b-spaeter', T('Später'), 0, 0.87, 0.092, tu('later'), { breit: 0.62, blau: true }),
      wort('b-weg', T('Verwerfen'), 0.52, 0.87, 0.092, tu('bin'), { breit: 0.62, blau: true }),
    );
    return true;
  };
  // put a room away from its door. It is done at once, because one word brings it back: nothing here is ever deleted for good
  const raeumeWeg = async (id, was) => {
      const r = raumVon(id);
      if (r && (await sende(was === 'hidden' ? { do: 'hide', room: id } : { do: 'archive', room: id })))
        rueck = { id, was, titel: r.title, bis: 14 };
    },
    holeZurueck = async (id, was) => {
      const r = raumVon(id);
      if (!(await sende({ do: was === 'hidden' ? 'hide' : 'archive', room: id, on: false, ...(rueck?.id === id ? { undo: true } : {}) })))
        return;
      rueck = null;
      sag(T('„{0}“ ist wieder da.', r?.title ?? ''), 4);
      if (weggelegt && !ganze().some((x) => x.id !== id)) weggelegt = false;
    };
  const undo = (l) => {
    if (!rueck) return false;
    const { id, was, titel } = rueck;
    l.push(
      wort(
        'weg-was',
        was === 'hidden' ? T('„{0}“ ist versteckt.', kuerze(titel, 30)) : T('„{0}“ liegt im Papierkorb.', kuerze(titel, 30)),
        0,
        1.03,
        0.1,
        null,
        { breit: 2.3 },
      ),
      wort('weg-rueck', T('Rückgängig'), 0, 0.87, 0.092, () => holeZurueck(id, was), { breit: 0.62, blau: true }),
    );
    return true;
  };
  const HOCH = [0.13, 0.285],
    tafelVon = (t) => [
      ['plan', T('Bauplan'), t.raum.guest ? -0.42 : -0.32, 0, () => wechsle(t.raum?.work ? 'bau' : 'plan', t.id)],
      [
        'wie',
        t.raum.guest ? T('Zu meinem machen') : T('Als Variante'),
        t.raum.guest ? 0.24 : 0.32,
        0,
        () => (t.raum.guest ? sende({ do: 'mine', room: t.id }) : neu(t.id)),
      ],
      ['verst', T('Verstecken'), -0.32, 1, () => raeumeWeg(t.id, 'hidden')],
      ['loesch', T('Löschen'), 0.32, 1, () => raeumeWeg(t.id, 'bin')],
    ];
  // which door he looks at: the one closest to the middle of his view, after a moment. In the headset the eyes count and not a hand that happens to rest towards another door; at the screen the pointer counts first
  const gezeigt = (dt, gast, blick, zeigt) => {
    let best = null,
      nah = 0.24;
    const fragt = !!frageNach();
    /* "keep it?" stands above the doors: until it is answered the words of the doors stay away, so that "Delete" never stands right below it */ const h =
        Math.atan2(-blick.x, -blick.z),
      gezielt = !imVR && tueren.some((t) => t.raum && t.nah > 0.35);
    if (an && zeigt && !gehtZu && !gezielt && blick.y > -0.4 && blick.y < 0.6)
      for (const t of tueren) {
        if (!t.raum || t.da < 0.95 || t.matt > 0.4) continue;
        const w = Math.atan2(gast.x - t.ort.x, gast.z - t.ort.z) - h,
          a = Math.abs(Math.atan2(Math.sin(w), Math.cos(w)));
        if (a < nah) {
          nah = a;
          best = t;
        }
      }
    for (const t of tueren) {
      t.seh = klemm(t.seh + (t === best ? dt / 0.5 : -dt / 0.25));
      t.tafel = !!t.raum && zeigt && an && !gehtZu && !fragt && ((t.seh >= 1 && !gezielt) || (t.nah > 0.35 && !best));
    }
  };
  const liste = () => {
    const l = [],
      r = raumVon(offen),
      fragtNach = ansicht === 'tueren' && (undo(l) || vorschlag(l) || frage(l));
    if (meldung && meldeUhr > 0)
      l.push(
        wort(
          'meldung',
          meldung,
          0,
          ansicht === 'tueren'
            ? vorgestellt
              ? imVR
                ? 1.17
                : 1.04
              : fragtNach
                ? 1.2
                : 0.86
            : ansicht === 'neu'
              ? -0.47
              : ansicht === 'liste'
                ? 0.97
                : ansicht === 'stil' && fragt
                  ? -0.56
                  : ansicht === 'bau'
                    ? -0.26
                    : -1.03,
          0.092,
          null,
          { breit: 2.3, zart: 0.15 },
        ),
      );
    if (ansicht === 'tueren') {
      if (!vorgestellt) {
        const n = ganze().filter((r) => !istVorlage(r)).length - vorn().filter((r) => !istVorlage(r)).length;
        l.push(
          wort(
            'mehr',
            n > 0 ? T('Verlauf und alle Räume ({0} weitere)', n) : T('Verlauf und alle Räume'),
            0,
            imVR ? -1.36 : -1.24,
            imVR ? 0.108 : 0.088,
            () => {
              seite = 0;
              wechsle('liste', null);
            },
            { pille: true, breit: 2.3 },
          ),
        );
        if (versteckte())
          l.push(
            wort(
              'versteckte',
              T('Versteckt: {0}', versteckte()),
              1.14,
              imVR ? -1.36 : -1.24,
              imVR ? 0.092 : 0.078,
              () => {
                seite = 0;
                weggelegt = 'hidden';
                wechsle('liste', null);
              },
              { zart: 0.3 },
            ),
          );
        if (api.einstieg)
          l.push(
            wort('so-geht-es', T('So geht es'), -1.14, imVR ? -1.36 : -1.24, imVR ? 0.092 : 0.078, () => api.einstieg.beginne(), {
              zart: 0.3,
            }),
          );
      }
      return l;
    }
    // everything there is, as words: the pinned mark in front decides whether a door always stands here. What needs him comes first
    if (ansicht === 'liste') {
      const alle = ganze()
        .filter((r) => !istVorlage(r))
        .sort(
          (a, b) =>
            (b.needs?.kind === 'answer') - (a.needs?.kind === 'answer') || !!b.needs - !!a.needs || b.opened.localeCompare(a.opened),
        ); /* newest first */
      if (seite >= blaetter()) seite = 0;
      const kurz_ = (t, n) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);
      l.push(
        wort(
          'kopf-r',
          weggelegt === 'bin' ? T('Papierkorb') : weggelegt ? T('Versteckte Räume') : T('Verlauf, Neuestes zuerst'),
          -0.62,
          0.8,
          0.08,
          null,
          { dick: 600, zart: 0.4 },
        ),
      );
      alle.slice(seite * ZEILEN, seite * ZEILEN + ZEILEN).forEach((x, i) => {
        const y = 0.62 - i * 0.172;
        if (weggelegt)
          l.push(
            wort(
              'z:' + x.id,
              weggelegt === 'bin' ? T('Zurückholen') : T('Wieder zeigen'),
              0.2,
              y,
              0.074,
              () => holeZurueck(x.id, weggelegt),
              { breit: 0.62, blau: true },
            ),
          );
        else
          l.push(
            wort(
              'w:' + x.id,
              '×',
              0.06,
              y,
              0.1,
              async () => {
                if (await sende({ do: 'keep', room: x.id, how: 'bin' })) sag(T('„{0}“ liegt im Papierkorb.', x.title));
              },
              { zart: 0.6, breit: 0.62 },
            ),
          );
        if (!weggelegt)
          l.push(
            wort(
              'p:' + x.id,
              x.pinned ? '●' : '○',
              -1.46,
              y,
              0.1,
              () => {
                sende({ do: 'pin', room: x.id, on: !x.pinned });
              },
              { zart: x.pinned ? 0 : 0.5, breit: 0.62 },
            ),
          );
        l.push(
          wort('r:' + x.id, kurz_(x.title, 24), -0.58, y + 0.026, 0.096, () => (x.archived ? wechsle('plan', x.id) : betritt(x.id)), {
            dick: x.id === d.now ? 600 : 400,
            bild: x.pic ? { id: x.id, t: x.pic } : null,
          }),
        );
        if (!x.needs) l.push(wort('n:' + x.id, `${alter(x.opened)}, ${uhrzeit(x.opened)}`, -0.58, y - 0.052, 0.056, null, { zart: 0.3 }));
        else
          l.push(
            wort(
              'n:' + x.id,
              kurz_(x.needs.kind === 'answer' ? T('Wartet auf dich: {0}', x.needs.text) : T('Fertig: {0}', x.needs.text), 46),
              -0.58,
              y - 0.052,
              0.056,
              null,
              { farbe: x.needs.kind === 'answer' ? 'warn' : 'gut' },
            ),
          );
      });
      if (!weggelegt) l.push(wort('stift', T('● steht immer als Tür hier'), -0.62, -0.66, 0.058, null, { zart: 0.5 }));
      if (blaetter() > 1)
        l.push(
          wort(
            'blatt',
            T('Weiter ({0} von {1})', seite + 1, blaetter()),
            -0.62,
            -0.79,
            0.076,
            () => {
              seite = (seite + 1) % blaetter();
            },
            { zart: 0.3 },
          ),
        );
      if (!weggelegt) {
        l.push(wort('kopf-v', T('Vorlagen'), 0.92, 0.8, 0.08, null, { dick: 600, zart: 0.4 }));
        (d.presets ?? []).slice(0, 6).forEach((v, i) => {
          const y = 0.62 - i * 0.245;
          l.push(
            wort(
              'v-' + v.id,
              T(v.title),
              0.92,
              y + 0.022,
              0.1,
              async () => {
                const a = await sende({ do: 'preset', name: v.id });
                if (a?.added) betritt(a.added);
              },
              { breit: 2.3, max: 1.4 },
            ),
            wort('vs-' + v.id, kurz_(T(v.purpose), 110), 0.92, y - 0.08, 0.054, null, { breit: 2.3, max: 1.15, zart: 0.4 }),
          );
        });
      }
      l.push(
        wort(
          'zurueck',
          T('Zu den Türen'),
          -0.42,
          -1.0,
          0.086,
          () => {
            weggelegt = false;
            wechsle('tueren', null);
          },
          { zart: 0.2 },
        ),
      );
      [
        ['verlauf', false, T('Zurück zum Verlauf'), 1],
        ['versteckt', 'hidden', T('Versteckt: {0}', versteckte()), versteckte()],
        ['ablage', 'bin', T('Papierkorb: {0}', abgelegt()), abgelegt()],
      ]
        .filter((x) => x[1] !== weggelegt && x[3])
        .forEach((x, i) =>
          l.push(
            wort(
              x[0],
              x[2],
              0.32 + i * 0.62,
              -1.0,
              0.074,
              () => {
                weggelegt = x[1];
                seite = 0;
              },
              { zart: 0.35, breit: 0.62 },
            ),
          ),
        );
      return l;
    }
    if (!r) return l;
    // something is being built in there: how far it is, what the AI wants to know, and on with telling. Nobody has to go in for that
    if (ansicht === 'bau' && !r.work) {
      ansicht = 'plan';
    }
    if (ansicht === 'bau') {
      const w = r.work,
        da = w.parts.filter((p) => p.state !== 'planned').length,
        k = w.parts.slice(0, 8),
        h = Math.min(0.15, 0.84 / Math.max(1, k.length));
      l.push(
        wort('titel', r.title, 0, 0.92, 0.145, null, { breit: 2.3, dick: 500 }),
        wort(
          'stufe',
          w.trouble
            ? w.trouble
            : w.paused
              ? T('Das Konzept ist wieder offen, gebaut wird gerade nichts')
              : w.stage === 'ready'
                ? T('Fertig zum Ausprobieren')
                : w.stage === 'base'
                  ? T('Die Grundstufe steht, jetzt wird es bedienbar')
                  : w.stage === 'outline'
                    ? T('Der Umriss steht, das Bauen beginnt')
                    : T('Im Bau: {0} von {1} Teilen stehen', da, w.parts.length),
          0,
          0.75,
          0.078,
          null,
          { breit: 2.3, zart: w.trouble ? 0 : 0.3, ...(w.trouble ? { farbe: 'warn' } : {}) },
        ),
      );
      k.forEach((p, i) =>
        l.push(
          wort('t:' + p.id, (p.state === 'ready' ? '✓  ' : '') + p.title, 0, 0.56 - i * h, Math.min(0.098, h * 0.72), null, {
            breit: 2.3,
            dick: p.state === 'ready' ? 500 : 400,
            zart: p.state === 'planned' ? 0.55 : 0,
          }),
        ),
      );
      if (w.asks && !d.quiet) l.push(wort('fragt', w.asks, 0, -0.42, 0.1, null, { breit: 2.3, dick: 500 }));
      if (api.sprich)
        l.push(
          wort(
            'sprich',
            hoertGerade ? T('Fertig gesprochen') : w.asks && !d.quiet ? T('Antworten') : T('Weiter erzählen'),
            0,
            -0.66,
            0.118,
            sprich,
            { pille: true },
          ),
        );
      l.push(
        wort('zurueck', T('Zu den Türen'), -0.72, -0.9, 0.086, () => wechsle('tueren', null), { zart: 0.2 }),
        wort('ruhe', d.quiet ? T('Ruhe beenden') : T('Ruhe'), 0, -0.9, 0.086, () => sende({ do: 'quiet', on: !d.quiet }), { zart: 0.2 }),
        wort('los', T('Hineingehen'), 0.72, -0.9, 0.086, () => betritt(r.id), { dick: 500 }),
      );
      return l;
    }
    if (ansicht === 'neu') {
      const v = r.links[0] && r.unnamed ? raumVon(r.links[0].room) : null;
      l.push(
        wort('frage', T('Was soll hier entstehen?'), 0, 0.3, 0.205, null, { breit: 2.3 }),
        wort(
          'dazu',
          v
            ? T('Gebaut wie „{0}“, nur noch leer.', v.title)
            : api.einstieg?.an
              ? api.einstieg.wie()
              : T('Ein Satz genügt, dann wächst es. Oder geh leer hinein.'),
          0,
          0.06,
          0.086,
          null,
          { breit: 2.3, zart: 0.35 },
        ),
      );
      if (api.einstieg && !v)
        l.push(
          wort(
            'beispiel',
            api.einstieg.an ? api.einstieg.anfang : T('Zum Beispiel: {0}', api.einstieg.anfang),
            0,
            -0.35,
            api.einstieg.an ? 0.096 : 0.08,
            () => api.einstieg.beispiel(),
            { breit: 2.3, blau: true, zart: api.einstieg.an ? 0 : 0.2 },
          ),
        );
      if (api.sprich)
        l.push(wort('sprich', hoertGerade ? T('Fertig gesprochen') : T('Sprechen'), 0, -0.16, 0.118, sprich, { pille: true }));
      if (api.einstieg?.an) l.push(wort('ueber', T('Überspringen'), 0, -0.6, 0.082, () => api.einstieg.ende(), { zart: 0.3 }));
      else
        l.push(
          wort('leer', T('Erst einmal leer betreten'), 0.46, -0.6, 0.082, () => betritt(offen), { zart: 0.3 }),
          wort('zurueck', T('Zurück'), -0.62, -0.6, 0.082, zurueck, { zart: 0.3 }),
        );
      return l;
    }
    // the style: first the questions nobody has answered yet, one at a time; then the rules as sentences, each can be taken away or said differently
    if (ansicht === 'stil') {
      const s = r.style ?? { open: [], colors: [], fonts: [], rules: [], more: 0 },
        tu = (x) => sende({ do: 'style', room: r.id, ...x }),
        q = fragt ? s.open[0] : null;
      if (q) {
        const [frage, dazu] =
          q === 'overview'
            ? [T('Wie soll es sich hier anfühlen?'), T('Zum Beispiel: ruhig wie eine Bibliothek am Abend.')]
            : q === 'colors'
              ? [T('Welche Farben oder welches Vorbild magst du dafür?'), T('Zum Beispiel: Nachtblau und Gold, oder ein altes Notizbuch.')]
              : [T('Was soll hier nie vorkommen?'), T('Zum Beispiel: keine grellen Farben, keine Werbung.')];
        l.push(
          wort(
            'schritt',
            T('Noch {0}, alles lässt sich später ändern', s.open.length === 1 ? T('eine Frage') : T('{0} Fragen', s.open.length)),
            0,
            0.66,
            0.066,
            null,
            { breit: 2.3, zart: 0.5 },
          ),
          wort('frage', frage, 0, 0.42, q === 'colors' ? 0.135 : 0.18, null, { breit: 2.3 }),
          wort('dazu', dazu, 0, 0.23, 0.08, null, { breit: 2.3, zart: 0.35 }),
        );
        if (q === 'overview')
          [
            ['dunkel', T('Ruhig und dunkel')],
            ['hell', T('Hell und klar')],
            ['warm', T('Warm und weich')],
            ['kraeftig', T('Kräftig und verspielt')],
          ].forEach(([k, t], i) =>
            l.push(
              wort('w-' + k, t, i % 2 ? 0.46 : -0.46, 0.03 - Math.floor(i / 2) * 0.15, 0.098, () => tu({ way: k, en: sprache === 'en' }), {
                dick: 500,
              }),
            ),
          );
        if (api.sprich)
          l.push(
            wort('sprich', hoertGerade ? T('Fertig gesprochen') : T('Sprechen'), 0, q === 'overview' ? -0.36 : -0.14, 0.118, sprich, {
              pille: true,
            }),
          );
        l.push(
          wort('weiter', T('Überspringen'), 0.46, -0.74, 0.082, () => tu({ skip: q }), { zart: 0.3 }),
          wort('zurueck', T('Zum Bauplan'), -0.52, -0.74, 0.082, () => wechsle('plan'), { zart: 0.3 }),
        );
        return l;
      }
      const PART = {
          overview: T('Gefühl'),
          colors: T('Farben'),
          typography: T('Schrift'),
          layout: T('Abstände'),
          shapes: T('Formen'),
          motion: T('Bewegung'),
          voice: T('Texte'),
          light: T('Licht'),
          material: T('Material'),
          sound: T('Klang'),
          approach: T('Vorgehen'),
          never: T('Grenzen'),
        },
        kurz_ = (t, n) => (t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + ' …' : t),
        gew = s.rules.find((x) => x.nr === regelNr);
      l.push(wort('titel', T('So ist es in „{0}“', r.title), 0, 0.9, 0.105, null, { breit: 2.3, dick: 500 }));
      s.colors.forEach(([k, c], i) => {
        const x = (i - (s.colors.length - 1) / 2) * 0.17,
          lin = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
        l.push(
          wort('f-' + k, '●', x, 0.71, 0.15, null, { farbe: lin, breit: 0.62 }),
          wort('fr-' + k, '○', x, 0.71, 0.15, null, { zart: 0.4, breit: 0.62 }),
        );
      });
      if (!s.rules.length)
        l.push(wort('leer', T('Noch nichts festgelegt. Sag, wie es hier sein soll.'), 0, 0.3, 0.092, null, { breit: 2.3, zart: 0.3 }));
      s.rules.slice(0, 8).forEach((x, i) =>
        l.push(
          wort(
            's:' + x.nr,
            `${PART[x.part] ?? ''}: ${kurz_(x.text, 58)}`,
            0,
            0.52 - i * 0.135,
            0.08,
            () => {
              regelNr = regelNr === x.nr ? null : x.nr;
              anders = false;
            },
            { breit: 2.3, dick: x.nr === regelNr ? 600 : 400, zart: x.by === 'person' ? 0 : 0.35 },
          ),
        ),
      );
      if (gew) {
        const w = [
          [
            T('Weg damit'),
            () => {
              regelNr = null;
              tu({ drop: gew.nr });
            },
          ],
          [
            T('Anders sagen'),
            () => {
              anders = true;
              sprich();
            },
          ],
          ...(gew.by === 'person'
            ? []
            : [
                [
                  T('Ja, das gilt'),
                  () => {
                    regelNr = null;
                    tu({ accept: gew.nr });
                  },
                ],
              ]),
        ];
        w.forEach(([t, f], i) => l.push(wort('t-' + i, t, (i - (w.length - 1) / 2) * 0.56, -0.62, 0.08, f, { blau: true, breit: 0.62 })));
      } else if (s.open.length)
        l.push(
          wort(
            'fragen',
            T('Lass mich fragen'),
            0,
            -0.62,
            0.076,
            () => {
              fragt = true;
            },
            { zart: 0.3 },
          ),
        );
      if (api.sprich)
        l.push(wort('sprich', hoertGerade ? T('Fertig gesprochen') : T('Sprechen'), 0, -0.85, 0.118, sprich, { pille: true }));
      l.push(
        wort('zurueck', T('Zum Bauplan'), -0.72, -0.85, 0.08, () => wechsle('plan'), { zart: 0.3 }),
        wort('los', r.guest ? T('Umsehen') : T('Betreten'), 0.72, -0.85, 0.08, () => betritt(r.id), { zart: 0.1 }),
      );
      return l;
    }
    // the plan
    l.push(
      wort(
        'titel',
        tauft ? T('Wie soll der Raum heißen?') : r.title,
        0,
        0.9,
        0.145,
        () => {
          tauft = !tauft;
          if (tauft) sprich();
          else hoertGerade?.();
        },
        { breit: 2.3, dick: 500 },
      ),
    );
    if (r.guest)
      l.push(
        wort(
          'worum',
          T('Vorlage von {0}. Sie bleibt, wie sie ist. Was du änderst, wird deine Variante.', r.origin?.by || T('unbekannt')),
          0,
          0.75,
          0.072,
          null,
          { breit: 2.3, zart: 0.25 },
        ),
      );
    else if (r.purpose && r.purpose !== r.title)
      l.push(
        wort('worum', r.purpose.length > 74 ? r.purpose.slice(0, 73).replace(/\s+\S*$/, '') + ' …' : r.purpose, 0, 0.75, 0.072, null, {
          breit: 2.3,
          zart: 0.35,
        }),
      );
    // how the room behaves: one word, or, while one chooses, all of them
    if (spalte === 'art')
      [null, ...Object.keys(RAUMART)].forEach((k, i) =>
        l.push(
          wort(
            'art-' + k,
            k ? T(RAUMART[k]) : T('Von selbst'),
            (i - Object.keys(RAUMART).length / 2) * 0.44,
            0.615,
            0.076,
            () => {
              spalte = null;
              sende({ do: 'look', room: r.id, type: k });
            },
            { dick: r.type === k ? 600 : 400, zart: r.type === k ? 0 : 0.4, breit: 0.62 },
          ),
        ),
      );
    else {
      const s = r.style,
        erst = s?.rules.find((x) => x.part === 'overview')?.text ?? s?.rules[0]?.text;
      l.push(
        wort(
          'art',
          T('Raumart: {0}', r.type ? T(RAUMART[r.type]) : T('Von selbst')),
          -0.46,
          0.615,
          0.07,
          () => {
            spalte = 'art';
          },
          { zart: 0.4 },
        ),
        wort(
          'stil',
          T(
            'Stil: {0}',
            erst
              ? erst.length > 24
                ? erst.slice(0, 23).replace(/\s+\S*$/, '') + ' …'
                : erst.replace(/[.]$/, '')
              : s?.colors.length
                ? T('Farben stehen fest')
                : T('noch offen'),
          ),
          0.46,
          0.615,
          0.07,
          () => wechsle('stil'),
          { zart: 0.25 },
        ),
      );
    }
    for (const [s, x, kopf] of [
      ['in', -1.02, T('Hinein')],
      ['out', 1.02, T('Heraus')],
    ]) {
      l.push(wort('kopf-' + s, kopf, x, 0.47, 0.066, null, { zart: 0.5, dick: 600 }));
      let y = 0.31;
      for (const k of r.wants[s]) {
        l.push(
          wort(s + ':' + k, T(NAMEN[s][k]), x, y, 0.108, () => sende({ do: 'want', room: r.id, side: s, kind: k, on: false }), {
            dick: 500,
          }),
        );
        y -= 0.15;
      }
      const dinge = (s === 'in' ? r.inputs : r.outputs).filter((t) => OEFFNET.has(t.kind)).slice(0, 3);
      if (dinge.length) y -= 0.02;
      for (const t of dinge) {
        l.push(
          wort(
            s + '-' + t.id,
            '› ' + (t.title.length > 24 ? t.title.slice(0, 23).trimEnd() + '…' : T(t.title)),
            x,
            y,
            0.076,
            async () => {
              if (await betritt(r.id)) {
                const a = await sende({ do: 'open', room: r.id, item: t.id });
                if (a?.ok === false) api.aufHinweis?.(T('Das lässt sich hier noch nicht öffnen.'));
              }
            },
            { zart: 0.12, blau: true },
          ),
        );
        y -= 0.108;
      }
      const rest = Object.keys(NAMEN[s]).filter((k) => !r.wants[s].includes(k));
      if (spalte === s)
        rest.forEach((k, i) =>
          l.push(
            wort(
              s + '+' + k,
              '+ ' + T(NAMEN[s][k]),
              x + (i % 2 ? 0.24 : -0.24),
              y - 0.02 - Math.floor(i / 2) * 0.104,
              0.07,
              () => sende({ do: 'want', room: r.id, side: s, kind: k, on: true }),
              { zart: 0.5 },
            ),
          ),
        );
      else
        l.push(
          wort(
            s + '-mehr',
            T('mehr'),
            x,
            y - 0.02,
            0.066,
            () => {
              spalte = s;
            },
            { zart: 0.55 },
          ),
        );
    }
    l.push(wort('kopf-ag', T('Wer hier arbeitet'), 0, 0.47, 0.066, null, { zart: 0.5, dick: 600 }));
    let y = 0.29;
    for (const a of r.agents.slice(0, 5)) {
      l.push(
        wort(
          'ag:' + a.id,
          T(ROLLEN[a.id] ?? a.name),
          0.1,
          y,
          0.098,
          () => {
            spalte = spalte === 'ag:' + a.id ? null : 'ag:' + a.id;
          },
          { dick: 500, portrait: a, breit: 0.62 },
        ),
      );
      y -= 0.205;
    }
    const gew = r.agents.find((a) => spalte === 'ag:' + a.id);
    if (gew)
      l.push(
        wort('ag-task', T(gew.task), 0, y + 0.015, 0.066, null, { breit: 2.3, max: 1.15, zart: 0.25 }),
        wort(
          'ag-weg',
          T('Aus dem Raum nehmen'),
          0,
          y - 0.16,
          0.064,
          () => {
            spalte = null;
            sende({ do: 'agent', room: r.id, id: gew.id, on: false });
          },
          { zart: 0.5 },
        ),
      );
    else if (spalte === 'ag')
      Object.keys(ROLLEN)
        .filter((k) => !r.agents.some((a) => a.id === k))
        .forEach((k, i) =>
          l.push(
            wort(
              'ag+' + k,
              '+ ' + T(ROLLEN[k]),
              i % 2 ? 0.26 : -0.26,
              y + 0.02 - Math.floor(i / 2) * 0.104,
              0.07,
              () => {
                spalte = null;
                sende({ do: 'agent', room: r.id, id: k });
              },
              { zart: 0.5 },
            ),
          ),
        );
    else if (r.agents.length < 5)
      l.push(
        wort(
          'ag-mehr',
          T('mehr'),
          0,
          y + 0.03,
          0.066,
          () => {
            spalte = 'ag';
          },
          { zart: 0.55 },
        ),
      );
    const andere = ganze()
      .filter((x) => x.id !== r.id && (r.links.some((v) => v.room === x.id) || spalte === 'links'))
      .slice(0, 4);
    l.push(
      wort(
        'links',
        andere.length ? T('Verwandt mit') : T('Mit einem anderen Raum verknüpfen'),
        andere.length ? -1.02 : 0,
        -0.64,
        0.066,
        () => {
          spalte = spalte === 'links' ? null : 'links';
        },
        { zart: 0.5, dick: andere.length ? 600 : 400, breit: 1, weg: ganze().length < 2 },
      ),
    );
    andere.forEach((x, i) => {
      const da_ = r.links.some((v) => v.room === x.id);
      l.push(
        wort(
          'v:' + x.id,
          (da_ ? '' : '+ ') + (x.title.length > 18 ? x.title.slice(0, 17).trimEnd() + '…' : x.title),
          -0.55 + i * 0.56,
          -0.64,
          0.074,
          () => sende({ do: 'link', room: r.id, to: x.id, on: !da_ }),
          { zart: da_ ? 0 : 0.5, dick: da_ ? 500 : 400, breit: 0.62 },
        ),
      );
    });
    if (r.skills.length || r.connections.length)
      l.push(
        wort(
          'skills',
          [
            r.skills.length && T('Skills: {0}', r.skills.slice(0, 3).join(', ')),
            r.connections.length && T('Anbindungen: {0}', r.connections.slice(0, 3).join(', ')),
          ]
            .filter(Boolean)
            .join('   '),
          0,
          -0.52,
          0.06,
          null,
          { breit: 2.3, zart: 0.5 },
        ),
      );
    l.push(
      wort('los', r.guest ? T('Umsehen') : T('Betreten'), 0, -0.85, 0.118, () => betritt(r.id), { pille: true }),
      wort('zurueck', T('Alle Räume'), -0.72, -0.85, 0.08, zurueck, { zart: 0.3 }),
      wort(
        'aehnlich',
        r.guest ? T('Zu meinem machen') : T('Als Variante'),
        0.74,
        -0.85,
        0.08,
        () => (r.guest ? sende({ do: 'mine', room: r.id }) : neu(r.id)),
        { zart: 0.3 },
      ),
      wort(
        'weg',
        r.archived ? T('Zurückholen') : T('In den Papierkorb'),
        1.32,
        -0.85,
        0.066,
        () => {
          sende({ do: 'archive', room: r.id, on: !r.archived });
          zurueck();
        },
        { zart: 0.55 },
      ),
      wort(
        'verstecke',
        r.hidden ? T('Wieder zeigen') : T('Verstecken'),
        1.32,
        -0.97,
        0.066,
        () => {
          if (r.hidden) sende({ do: 'hide', room: r.id, on: false });
          else raeumeWeg(r.id, 'hidden');
          zurueck();
        },
        { zart: 0.55, weg: r.archived },
      ),
    );
    return l.filter((w) => !w.weg);
  };

  // a kind of room with a world of its own lets one look into it here already: welten[type] = { offen, tuer({ lage, breite, hoehe, rund } | null), bild(dt, { gast, blick }) }. lage: middle of the threshold, +z into the white room. Its things are drawn at renderOrder 18.05 to 18.2, right after the dark of the door. Only one is open at a time
  let weltTuer = null;
  const schwelle = new THREE.Matrix4(),
    blicke = (dt, gast, blick) => {
      let t = null;
      for (const x of tueren)
        if (
          x.da > 0.02 &&
          x.w.da.value > 0.004 &&
          x.raum &&
          api.welten[x.raum.type] &&
          (!t || x.nah > t.nah + 0.3 || (x.raum.id === d.now && t.nah < 0.3))
        )
          t = x;
      for (const x of tueren) x.w.fremd.value = x === t ? 1 : 0;
      const w = t ? api.welten[t.raum.type] : null;
      if (weltTuer && weltTuer !== w) weltTuer.tuer(null);
      weltTuer = w;
      if (!w) return;
      schwelle.copy(t.m.matrixWorld).multiply(_m.makeTranslation(0, -TUER.h / 2, 0));
      w.tuer({ lage: schwelle, breite: TUER.b, hoehe: TUER.h, rund: TUER.b / 2 });
      w.offen = t.w.da.value;
      w.bild(dt, { gast, blick });
    };
  const api = {
    welten: {},
    u,
    tueren,
    worte,
    get kern() {
      return kern;
    },
    set kern(k) {
      kern = k;
      melde();
    },
    get an() {
      return an;
    },
    get offen() {
      return da > 0.01;
    },
    get voll() {
      return da > 0.995;
    },
    lichter: REIHE,
    get licht() {
      return art;
    },
    set licht(x) {
      if (!Object.hasOwn(LICHTER, x)) return;
      art = x;
      try {
        localStorage.setItem('weiss-licht', x);
      } catch {}
    },
    get lichtName() {
      return T(LICHTER[art].name);
    },
    lichtWeiter() {
      api.licht = REIHE[(REIHE.indexOf(art) + 1) % REIHE.length];
      sag(T('Licht: {0}', T(LICHTER[art].name)), 3);
    },
    /* on a bright ground words and watch need their own dark */ get hell() {
      return art === 'bright';
    },
    farben: L,
    verstecke: (id) => raeumeWeg(id, 'hidden'),
    loesche: (id) => raeumeWeg(id, 'bin'),
    get ansicht() {
      return ansicht;
    },
    get raum() {
      return raumVon(offen);
    },
    get daten() {
      return d;
    },
    get jetzt() {
      return raumVon(d.now);
    },
    /* a live update waits while he is in the middle of something here */ get belegt() {
      return an && (ansicht !== 'tueren' || !!gehtZu);
    },
    get erreichbar() {
      return erreicht || !server;
    },
    get tauft() {
      return tauft;
    },
    stimmung: null,
    aufHinweis: null,
    aufBetreten: null,
    aufAnsicht: null,
    aufWechsel: null,
    /* satz.js: hoere() opens the ear for a sentence, leise = doors and words step back while it stands there · einstieg.js: the first minute */ hoere:
      null,
    leise: false,
    einstieg: null,
    sprich: null,
    schweig: null,
    sagSatz: null,
    aufSagt: null,
    /* somebody who reads it aloud */ get vorgestellt() {
      return an ? vorgestellt : null;
    },
    // what he needs, said before the doors: true = a door has stepped forward or a new room is offered, false = the sentence means something else
    async finde(text) {
      const t = String(text ?? '').trim();
      if (!t || !an) return false;
      const a = await sende({ do: 'find', text: t });
      if (!a?.rooms || !an) {
        vergiss();
        return false;
      }
      stelleVor(a, t);
      return true;
    },
    antworte(ja) {
      if (!vorgestellt) return false;
      if (!ja) vergiss();
      else if (vorgestellt.id) durch(vorgestellt.id);
      else neuAus(vorgestellt.satz);
      return true;
    },
    vergiss,
    sende,
    betritt,
    neu,
    zurueck,
    sag,
    nimm(x) {
      erreicht = true;
      const war = d.now;
      d = {
        presets: Array.isArray(x?.presets) ? x.presets : [],
        now: x?.now ?? null,
        hoert: !!x?.hoert,
        along: x?.along === true,
        quiet: x?.quiet,
        companion: x?.companion ?? null,
        scene: x?.scene ?? null,
        surrounding: x?.surrounding === true,
        talk: x?.talk ?? null,
        back: x?.back ?? null,
        /* where he was in the open room, when he has been away for a while */ /* what was last said in the open room (gespraech.js) */ rooms:
          Array.isArray(x?.rooms) ? x.rooms : [],
      };
      for (const r of d.rooms) if (r.look?.world?.kind === 'stars') r.type = 'stars';
      /* a server from before 9.3 does not know this kind yet and keeps such a room as music */ for (const r of d.rooms)
        for (const k of ['title', 'purpose']) if (d.presets.some((p) => p[k] === r[k])) r[k] = T(r[k]);
      /* words he never changed since the preset follow his language */ if (offen && !raumVon(offen) && ansicht !== 'neu')
        wechsle('tueren', null);
      if (bauFolgt && raumVon(bauFolgt)?.work) {
        const b = bauFolgt;
        bauFolgt = null;
        if (offen === b) wechsle('bau', b);
      }
      if (ansicht === 'neu' && raumVon(offen) && !raumVon(offen).unnamed && !sagtGerade) nachNamen(offen);
      /* he said it here, or an AI that listens has named it */ if (an && war !== d.now && da > 0.9 && !gehtZu && d.now && war) {
        /* an AI has opened a room for him */ api.aufBetreten?.(raumVon(d.now));
        melde();
      }
      male();
    },
    setze(x, sofort = false) {
      x = !!x;
      if (x === an && !sofort) return;
      an = x;
      if (an) {
        gefragt = null;
        vorgestellt = null;
        wechsle('tueren', null);
        for (const t of tueren) {
          t.da = 0;
          t.warte = 0.5 + 0.09 * t.i;
        }
        u.auf.value.copy(u.vorn.value);
        male();
        if (sofort) da = 1;
      } else hoertGerade?.();
      weggelegt = false;
      rueck = null;
      if (an) {
        seite = 0;
        male();
        if (d.now) sende({ do: 'hall' });
      }
      try {
        api.aufWechsel?.(an, sofort);
      } catch (e) {
        console.error('Weißer Raum', e);
      }
      melde();
    } /* the way back must work even when the room he stands in is broken: the white room stands first, everything else is tidied up behind it, and nothing is waited for */,
    // for the watch: which rooms wait for him, and what may be tapped there
    get gewaehlt() {
      return raumVon(offen);
    },
    get wartende() {
      return d.rooms.filter((r) => r.needs && !r.archived).sort((a, b) => (b.needs.kind === 'answer') - (a.needs.kind === 'answer'));
    },
    senke(dy) {
      auge -= dy;
      fuss.y -= dy;
    }, // he is set down on the ground while everything is white
    liste() {
      if (!an) api.setze(true);
      seite = 0;
      weggelegt = false;
      wechsle(ansicht === 'liste' ? 'tueren' : 'liste', null);
    },
    plan(id) {
      if (raumVon(id)) {
        if (!an) api.setze(true);
        wechsle('plan', id);
      }
    },
    stil(id) {
      if (raumVon(id)) {
        if (!an) api.setze(true);
        wechsle('stil', id);
      }
    },
    get fragt() {
      return fragt && !!raumVon(offen)?.style?.open.length;
    }, // the plan of a room, from inside it
    // one sentence, spoken or written: in an empty room it says what the room is for, later it is something that goes in
    async ausSatz(text, lesen) {
      const d_ = direkt === String(text);
      direkt = '';
      if (!d_ && ansicht === 'tueren' && (vorgestellt && JANEIN(text) !== null ? api.antworte(JANEIN(text)) : await api.finde(text)))
        return { found: true };
      /* he needs something: is there a room for it already? */ if (ansicht !== 'neu' || !offen) {
        await neu(null);
        if (ansicht !== 'neu' || !offen) return null;
      }
      return api.sagt(text, lesen);
    }, // from anywhere in the white room. lesen() = wait until he has read it; false = he has taken it back
    async sagt(text, lesen = null) {
      const id = offen;
      if (!id || !String(text).trim()) return null;
      if (tauft) {
        tauft = false;
        return sende({ do: 'title', room: id, text: String(text) });
      }
      if (ansicht === 'stil') {
        const s = raumVon(id)?.style,
          q = fragt ? s?.open[0] : null,
          x = {
            do: 'style',
            room: id,
            text: String(text),
            ...(q ? { q, en: sprache === 'en' } : anders && regelNr !== null ? { instead: regelNr } : {}),
          };
        anders = false;
        regelNr = null;
        return sende(x);
      }
      sagtGerade++;
      let a;
      try {
        a = await sende({ do: 'say', room: id, text: String(text) });
      } finally {
        sagtGerade--;
      }
      if (a) {
        sag(ansicht === 'plan' ? T('Liegt jetzt im Raum.') : '', ansicht === 'plan' ? 3 : 0);
        if (a.work && ansicht !== 'plan') {
          if (ansicht === 'neu') {
            if (raumVon(id)?.work) wechsle('bau', id);
            else bauFolgt = id;
          }
          return a;
        }
        if (ansicht === 'neu' && lesen && (a.grew?.length || a.unknown)) {
          sagtGerade++;
          try {
            if (!(await lesen())) {
              a.drin = false;
              if (ansicht === 'neu') wechsle('tueren', null);
              return a;
            }
            vorne = true;
            a.drin = await betritt(id);
          } finally {
            sagtGerade--;
          }
          return a;
        }
        if (ansicht === 'neu' && a.grew?.length) {
          betritt(id);
          return a;
        }
        /* something is growing there already: he should see that, the questions about the style can wait */ if (
          ansicht === 'neu' &&
          raumVon(id) &&
          !raumVon(id).unnamed
        )
          nachNamen(id); /* otherwise as soon as the room has heard its name (nimm) */
      }
      return a;
    },
    // a file from the PC. A room file becomes a door of its own; everything else is given into the room that stands open here, or into the one he was in last
    async nimmDatei(f) {
      if (/\.json$/i.test(f.name) && f.size <= 65536) {
        let x = null;
        try {
          x = JSON.parse((await f.text()).replace(/^\uFEFF/, ''));
        } catch {}
        if (typeof x?.format === 'string' && x.format.startsWith('room/')) {
          const a = await sende({ do: 'add', file: x });
          if (!a) return;
          if (!an) api.setze(true);
          else wechsle('tueren', null);
          weggelegt = false;
          neueste = a.added;
          male();
          sag(
            a.left?.length ? T('„{0}“ ist zu Besuch. Weggelassen: {1}', a.title, a.left.join(', ')) : T('„{0}“ ist zu Besuch.', a.title),
            9,
          );
          return a;
        }
      }
      const id = (ansicht !== 'tueren' && offen) || d.now;
      if (!id) return sag(T('Öffne zuerst einen Raum, dann kommt die Datei hinein.'));
      try {
        const r = await fetch('./raeume/datei?room=' + encodeURIComponent(id) + '&name=' + encodeURIComponent(f.name), {
            method: 'POST',
            body: f,
          }),
          j = await r.json().catch(() => null);
        if (r.ok) {
          if (j?.room && offen === id) offen = j.room;
          if (ansicht === 'neu') wechsle('plan');
        }
        (an ? sag : api.aufHinweis)?.(r.ok ? T('„{0}“ liegt jetzt im Raum.', f.name) : j?.error || T('Das hat gerade nicht geklappt.'), 6);
      } catch {
        sag(T('Der Raum erreicht seinen Server nicht.'));
      }
    },
    zeigWelt() {
      for (const [o, v] of versteckt) o.visible = v;
      versteckt.clear();
    },
    verbirgWelt(werk) {
      if (da < 0.995 || !an) return;
      for (const [n, t] of werk.teile)
        if (!BLEIBT.has(n))
          for (const o of t.dinge)
            if (o.visible) {
              versteckt.set(o, true);
              o.visible = false;
            }
    },
    // returns null, or how far away the thing is that is being pointed at
    bediene(z) {
      if (!an || da < 0.85 || api.leise) return null;
      const i = z.seite === 'left' ? 0 : z.seite === 'right' ? 1 : -1,
        ziel = (weit, was) => {
          const frisch = was !== undefined && z.halleWar !== was;
          z.halleWar = was;
          if (i >= 0) {
            const m = marken[i];
            m.position.copy(z.ort).addScaledVector(z.richt, weit - 0.02);
            m.lookAt(z.ort);
            m.userData.soll = 1;
          }
          return { weit, neu: frisch };
        };
      // words first: they stand nearer than the doors
      const n = flaeche.n,
        t = _a.subVectors(flaeche.o, z.ort).dot(n) / z.richt.dot(n);
      if (t > 0 && t < 9) {
        _b.copy(z.ort).addScaledVector(z.richt, t).sub(flaeche.o);
        const x = _b.dot(flaeche.x),
          y = _b.y;
        let best = null;
        for (const w of worte.values()) {
          if (!w.tat || !w.soll || w.s.u.da.value < 0.25 || w.anTuer) continue;
          const rx = Math.max(0.13, w.s.weite / 2 + 0.06) + (w.portrait ? 0.16 : 0),
            ry = Math.max(0.062, w.h * 0.62);
          if (
            Math.abs(x - w.x + (w.portrait ? 0.08 : 0)) < rx &&
            Math.abs(y - w.y) < ry &&
            (!best || Math.abs(y - w.y) < Math.abs(y - best.y))
          )
            best = w;
        }
        if (best) {
          best.nahSoll = 1;
          const amBild = best.portrait && x < best.x - best.s.weite / 2 - 0.015;
          if (amBild) best.bildNah = 1;
          if (z.start) {
            klang?.waehlt?.();
            if (amBild) {
              const a = best.portrait,
                naechste = GESTALT[(GESTALT.indexOf(a.shape) + 1) % GESTALT.length];
              a.shape = naechste;
              sende({ do: 'agent', room: offen, id: a.id, shape: naechste });
            } else best.tat();
          }
          return ziel(t, best.key);
        }
      }
      if (ansicht !== 'tueren' || gehtZu) {
        z.halleWar = null;
        return null;
      }
      for (const t of tueren) {
        if (!t.id || t.da < 0.6 || t.matt > 0.6) continue;
        t.m.updateMatrixWorld();
        _m.copy(t.m.matrixWorld).invert();
        const o = _a.copy(z.ort).applyMatrix4(_m),
          r = _b.copy(z.richt).transformDirection(_m);
        if (r.z > -0.02) continue;
        const s = -o.z / r.z,
          x = o.x + r.x * s,
          y = o.y + r.y * s;
        if (
          s < 0 ||
          Math.abs(x) > TUER.b / 2 + 0.04 ||
          y < -TUER.h / 2 ||
          y > TUER.h / 2 + (t.tafel && !vorgestellt ? HOCH[1] + 0.075 : 0.02)
        )
          continue;
        t.nahSoll = 1;
        if (y > TUER.h / 2 + 0.03) {
          const zeile = y > TUER.h / 2 + (HOCH[0] + HOCH[1]) / 2 ? 1 : 0;
          for (const [k, , wx, zl, tu] of tafelVon(t)) {
            const w = worte.get(k + '-' + t.id);
            if (zl !== zeile || !w || w.sicht < 0.6 || Math.abs(x - wx) > w.s.weite / 2 + 0.05) continue;
            w.nahSoll = 1;
            if (z.start) {
              klang?.waehlt?.();
              tu();
            }
            return ziel(s * t.m.scale.x, k + t.id);
          }
          return ziel(s * t.m.scale.x, 'tafel' + t.id);
        }
        if (z.start) {
          klang?.waehlt?.();
          if (t.id === 'neu') neu(null);
          else durch(t.id);
        }
        return ziel(s * t.m.scale.x, t.id);
      }
      z.halleWar = null;
      return null;
    },
    bild(dt, gast, blick, { vr = false, boden = 0, frei = true } = {}) {
      imVR = vr;
      da = klemm(da + (an ? dt / 1.5 : -dt / 2.1));
      if (da <= 0 && !an) {
        if (huelle.visible) {
          huelle.visible = faden.visible = pille.visible = false;
          for (const p of portraits) p.m.visible = false;
          for (const m of [...marken, ...kleine]) m.visible = false;
          for (const t of tueren) {
            t.m.visible = false;
            t.titel.setz(0);
            t.satz.setz(0);
            t.da = 0;
          }
          for (const [k, w] of worte) {
            w.s.setz(0);
            vorrat.push(w.s);
            worte.delete(k);
          }
          licht.forEach((l) => {
            l.w = 0;
          });
        }
        return;
      }
      uhr += dt;
      leise = zu(leise, api.leise ? 1 : 0, dt, 5);
      meldeUhr -= dt;
      if (rueck && (rueck.bis -= dt) <= 0) rueck = null;
      gleite(dt);
      const e = weich(da),
        sicht = an ? weich((da - 0.5) / 0.5) : weich((da - 0.55) / 0.4);
      huelle.visible = true;
      huelle.renderOrder = e < 0.999 ? 17.4 : -29;
      u.da.value = e;
      huelle.position.set(gast.x, 0, gast.z);
      u.boden.value = boden;
      // where „in front“ is: decided once for each view, and again when he has walked off or turned away for good
      const kopf = Math.atan2(-blick.x, -blick.z),
        ab = Math.abs(Math.atan2(Math.sin(kopf - gier), Math.cos(kopf - gier))),
        fern = Math.hypot(gast.x - fuss.x, gast.z - fuss.z);
      if (an) {
        abgewandt = fern > (ansicht === 'tueren' ? 5 : 1.5) || (ansicht !== 'tueren' && ab > 1.2) ? abgewandt + dt : 0;
        if (!verankert || abgewandt > 2) {
          verankert = true;
          abgewandt = 0;
          gier = kopf;
          auge = Math.max(boden + 1.1, gast.y);
          fuss.copy(gast);
          u.vorn.value.set(-Math.sin(gier), -Math.cos(gier));
          u.mitte.value.set(fuss.x, fuss.z);
          if (!gehtZu) u.auf.value.copy(u.vorn.value);
        }
      }
      vor(flaeche.o, 0, 0);
      flaeche.n.set(Math.sin(gier), 0, Math.cos(gier));
      flaeche.x.set(Math.cos(gier), 0, -Math.sin(gier));
      // ---- the doors
      const zeigt = ansicht === 'tueren',
        R = vr ? 3.4 : 4.0,
        schritt = vr ? 0.42 : 0.34;
      sichtbar = 0;
      if (vorgestellt && ((uhr > vorgestellt.bis && !gehtZu) || (!zeigt && an))) vergiss();
      vorn_ = zu(vorn_, vorgestellt?.id && an ? 1 : 0, dt, 2.6);
      const vi = vorgestellt?.id ? tueren.findIndex((t) => t.id === vorgestellt.id) : -1;
      for (const t of tueren) {
        const da_ = t.soll && (zeigt || t.id === tuerVon(gehtZu));
        if (da_ && da > 0.5) {
          if ((t.warte -= dt) < 0) t.da = klemm(t.da + dt / 0.9);
        } else if (!(!an && t.id === tuerVon(d.now))) t.da = klemm(t.da - dt / (an ? 0.45 : 0.28));
        t.nah = zu(t.nah, t.nahSoll ? 1 : t.id === tuerVon(d.now) ? 0.22 : 0, dt, 9);
        t.nahSoll = 0; // the one he was in last stands ajar
        // one can also simply walk through
        if (an && zeigt && !gehtZu && !api.leise && t.da > 0.95 && verankert) {
          const ex = gast.x - t.ort.x,
            ez = gast.z - t.ort.z,
            tief = ex * Math.sin(t.dreh) + ez * Math.cos(t.dreh),
            quer = Math.abs(ex * Math.cos(t.dreh) - ez * Math.sin(t.dreh));
          if (tief < 0.3 && tief > -0.6 && quer < TUER.b / 2) {
            klang?.waehlt?.();
            if (t.id === 'neu') neu(null);
            else durch(t.id);
          }
        }
        const s = weich(t.da),
          ich = t.i === vi,
          mitdabei = !!vorgestellt?.rooms.some((x) => x.id === t.id);
        t.vor = zu(t.vor ?? 0, ich && an ? 1 : 0, dt, 2.4);
        t.matt = zu(t.matt ?? 0, vi >= 0 && an && !ich ? (mitdabei ? 0.25 : 0.72) : 0, dt, 3);
        const seite_ = Math.sign(platz(t.i) - platz(vi < 0 ? t.i : vi)) || 1,
          w = (gier - platz(t.i) * schritt) * (1 - t.vor) + gier * t.vor - (vi >= 0 && !ich ? seite_ * vorn_ * 0.16 : 0),
          r =
            R -
            (vr ? 1.05 : 0.95) * t.vor +
            0.5 * t.matt -
            0.04 * t.nah /* hardly: otherwise the words above it slip away from under the ray */ -
            (1 - s) * -0.5;
        t.ort.set(fuss.x - Math.sin(w) * r, boden + TUER.h / 2 + 0.015, fuss.z - Math.cos(w) * r);
        t.dreh = w;
        t.m.position.copy(t.ort);
        t.m.rotation.set(0, w, 0);
        t.m.scale.set(1, 0.86 + 0.14 * s, 1);
        t.m.position.y = boden + (TUER.h / 2) * t.m.scale.y + 0.015;
        // stepping through: it comes towards him and around him, while the white opens from there
        if (!an) {
          const g = weich(1 - da) * (t.id === tuerVon(d.now) ? 1 : 0);
          t.m.position.lerp(_a.set(gast.x, t.m.position.y, gast.z), g * 0.72);
          t.m.scale.multiplyScalar(1 + g * 1.6);
        }
        const v =
          s *
          (1 - 0.97 * leise) *
          (1 - t.matt) *
          (an ? sicht : t.id === tuerVon(d.now) && api.welten[t.raum?.type] ? weich((da - 0.2) / 0.25) : weich((da - 0.35) / 0.5));
        /* a door with a world behind it stays until it has gone round him */ t.w.da.value = v;
        t.w.nah.value = t.nah;
        t.m.visible = v > 0.004;
        if (t.m.visible) {
          sichtbar++;
          t.m.updateMatrixWorld();
          t.w.innen.value.copy(t.m.matrixWorld).invert();
          t.w.weite.value = 1.7;
          zeigBild(t, dt);
        }
        licht[t.i].set(t.ort.x, w, t.ort.z, t.id === 'neu' ? 0 : v);
        if (t.raum) {
          const f = t.w;
          ton[t.i]
            .set(f.f1.value.x + f.f3.value.x * 0.5, f.f1.value.y + f.f3.value.y * 0.5, f.f1.value.z + f.f2.value.z * 0.6)
            .multiplyScalar(1 / Math.max(0.05, f.f1.value.x + f.f1.value.y + f.f1.value.z))
            .addScalar(0.25);
        }
        const hell = t.id === 'neu' ? L.tinte.toArray() : [0.98, 0.96, 0.93],
          tief = weich((t.nah - 0.15) / 0.6);
        for (const [q, y, a] of [
          [t.titel, -0.46 + 0.02 * t.nah, 1],
          [t.satz, -0.84, t.wartet || t.vor > 0.5 ? Math.max(0.85, tief) : tief],
        ]) {
          q.setz(v * a * (an ? 1 : 0) * (t.matt > 0.3 ? Math.max(0, 1 - (t.matt - 0.3) * 4) : 1));
          if (!q.m.visible) continue;
          q.u.tinte.value.setRGB(...hell);
          q.m.position.set(0, y, 0.03).applyMatrix4(t.m.matrixWorld);
          q.m.rotation.set(0, w, 0);
        }
      }
      blicke(dt, gast, blick);
      gezeigt(dt, gast, blick, zeigt);
      // ---- the words
      const l = an && sicht > 0.2 && frei && !api.leise ? liste() : [];
      if (zeigt && an && !gehtZu && !api.leise && !vorgestellt)
        for (const t of tueren)
          if (t.tafel)
            for (const [k, text, x, zeile] of tafelVon(t))
              l.push(
                wort(k + '-' + t.id, text, x, TUER.h / 2 + HOCH[zeile], 0.094, () => {}, { anTuer: t, breit: 1, zart: zeile ? 0.25 : 0.1 }),
              );
      for (const w of worte.values()) w.soll = false;
      for (const x of l) {
        let w = worte.get(x.key);
        const breit = x.breit ?? 1;
        if (w && w.s.breit !== breit) {
          w.s.setz(0);
          vorrat.push(w.s);
          worte.delete(x.key);
          w = null;
        }
        if (!w) {
          w = { s: nimmWort(breit), sicht: 0, nah: 0, x: x.x, y: x.y };
          w.s.setz(0);
          worte.set(x.key, w);
        }
        Object.assign(w, x, { x: zu(w.x, x.x, dt, 8), y: zu(w.y, x.y, dt, 8), soll: true });
        if (!('portrait' in x)) w.portrait = null;
        if (!('anTuer' in x)) w.anTuer = null;
        if (!('bild' in x)) w.bild = null;
        w.pille = !!x.pille;
        w.blau = !!x.blau;
        w.farbe = x.farbe ?? null;
        w.zart = x.zart ?? 0;
      }
      let pi = 0,
        bi = 0,
        p1 = null;
      for (const m of kleine) m.visible = false;
      for (const [k, w] of worte) {
        w.sicht = klemm(w.sicht + (w.soll ? dt / 0.4 : -dt / 0.22));
        if (!w.soll && w.sicht <= 0) {
          w.s.setz(0);
          vorrat.push(w.s);
          worte.delete(k);
          continue;
        }
        w.nah = zu(w.nah, w.nahSoll ? 1 : 0, dt, 12);
        w.nahSoll = 0;
        w.s.schreibe([{ text: w.text, h: w.h, dick: w.dick ?? 400 }], w.max ?? w.breit ?? 1);
        const v = weich(w.sicht) * sicht * (w.tat || !w.zart ? 1 : 1);
        w.s.setz(v * (1 - 0.55 * w.zart * (1 - w.nah)));
        if (w.pille) w.s.u.tinte.value.setRGB(0.96, 0.97, 1);
        else if (Array.isArray(w.farbe)) w.s.u.tinte.value.setRGB(...w.farbe);
        else {
          _b.copy(w.farbe ? L[w.farbe] : w.blau ? L.tut : L.tinte);
          if (!w.farbe && (w.tat || w.blau)) _b.lerp(w.blau ? L.tutZeigt : L.zeigt, w.nah);
          w.s.u.tinte.value.setRGB(_b.x, _b.y, _b.z);
        }
        if (w.anTuer) {
          w.s.m.position.set(w.x, w.y, 0.02).applyMatrix4(w.anTuer.m.matrixWorld);
          w.s.m.rotation.set(0, w.anTuer.dreh, 0);
          w.s.m.scale.setScalar(1 + 0.05 * w.nah);
          continue;
        }
        vor(_a, w.x, w.y, weit() - 0.03 * w.nah);
        w.s.m.position.copy(_a);
        w.s.m.rotation.set(0, gier, 0);
        w.s.m.scale.setScalar(1 + 0.04 * w.nah);
        if (w.pille) {
          p1 = w;
        }
        if (w.bild && bi < kleine.length) {
          const x = bildVon(w.bild);
          if (x) {
            const m = kleine[bi++];
            m.material.uniforms.t.value = x;
            m.material.uniforms.hoch.value = Math.min(1, x.image.width / x.image.height / 1.6);
            m.material.uniforms.da.value = v;
            m.visible = v > 0.004;
            vor(_a, -1.24, w.y - 0.026, weit() - 0.01);
            m.position.copy(_a);
            m.rotation.set(0, gier, 0);
            m.scale.set(0.232 * (1 + 0.08 * w.nah), 0.145 * (1 + 0.08 * w.nah), 1);
          }
        }
        if (w.portrait && pi < portraits.length) {
          const p = portraits[pi++],
            i = Math.max(0, GESTALT.indexOf(w.portrait.shape));
          p.u.b.value.set(i / 5, 0.75);
          p.u.da.value = v;
          p.u.nah.value = zu(p.u.nah.value, w.bildNah ? 1 : 0, dt, 12);
          w.bildNah = 0;
          p.u.wach.value = w.portrait.docked ? 1 : 0;
          p.m.visible = v > 0.004;
          vor(_a, w.x - w.s.weite / 2 - 0.115, w.y, weit() - 0.01);
          p.m.position.copy(_a);
          p.m.rotation.set(0, gier, 0);
          p.m.scale.setScalar(0.185 * (1 + 0.12 * p.u.nah.value));
        }
      }
      for (; pi < portraits.length; pi++) portraits[pi].m.visible = false;
      pille.visible = !!p1 && p1.s.u.da.value > 0.004;
      if (pille.visible) {
        const b = p1.s.weite + 0.2,
          h = p1.h * 1.72;
        pille.position.copy(p1.s.m.position);
        pille.rotation.set(0, gier, 0);
        pille.scale.set(b, h, 1);
        pille.material.uniforms.mass.value.set(b, h);
        pille.material.uniforms.da.value = p1.s.u.da.value;
        pille.material.uniforms.nah.value = p1.nah;
      }
      // ---- the threads
      const r = ansicht === 'plan' ? raumVon(offen) : null;
      faedenDa = klemm(faedenDa + (r && an ? dt / 1.2 : -dt / 0.3));
      faden.material.uniforms.da.value = weich(faedenDa) * sicht;
      faden.visible = faedenDa > 0.01 && !!r;
      if (faden.visible) {
        const paare = verbinde(r).slice(0, STRANG);
        let n = 0;
        const rand = (w, s) => w.x + s * (w.s.weite / 2 + 0.045) - (s < 0 && w.portrait ? 0.19 : 0);
        for (const [a, b] of paare) {
          const A = worte.get(a),
            B = worte.get(b);
          if (!A?.soll || !B?.soll) continue;
          const gleich = a.startsWith('ag:') && b.startsWith('ag:'),
            x0 = gleich ? rand(A, 1) : rand(A, 1),
            x1 = gleich ? rand(B, 1) : rand(B, -1),
            da_ = Math.min(A.sicht, B.sicht) * (spalte?.startsWith('ag:') ? (a === spalte || b === spalte ? 1 : 0.18) : 1);
          for (let i = 0; i < TEILE; i++) {
            const t = i / (TEILE - 1),
              q = weich(t),
              x = gleich ? x0 + (x1 - x0) * t + 0.13 * Math.sin(Math.PI * t) : x0 + (x1 - x0) * t,
              y = A.y + (B.y - A.y) * (gleich ? t : q),
              tx = gleich ? 0 : 1,
              br = 0.0075;
            for (const s of [0, 1]) {
              const o = (n * TEILE + i) * 2 + s,
                k = s ? 1 : -1;
              vor(_a, x + (tx ? 0 : k * br), y + (tx ? k * br : 0), weit() + 0.02).toArray(fp, o * 3);
              fu[o * 3] = t;
              fu[o * 3 + 1] = k;
              fu[o * 3 + 2] = da_;
            }
          }
          n++;
        }
        for (let i = n * TEILE * 2 * 3 + 2; i < fu.length; i += 3) fu[i] = 0;
        fg.attributes.position.needsUpdate = fg.attributes.l.needsUpdate = true;
      }
      for (const m of marken) {
        const a = m.material.uniforms.da;
        a.value = zu(a.value, m.userData.soll && an ? 1 : 0, dt, 18);
        m.userData.soll = 0;
        m.visible = a.value > 0.02;
      }
    },
    uebernimm(alt) {
      if (!alt?.daten) return;
      d = alt.daten;
      for (const r of d.rooms) if (r.look?.world?.kind === 'stars') r.type = 'stars';
      an = alt.an;
      da = an ? 1 : 0;
      male();
    },
    raus() {
      tot = true;
      for (const b of bildLager.values()) b.x?.dispose();
      quelle?.removeEventListener?.('raeume', hoert);
    },
  };
  let tot = false;
  const quelle = draht?.quelle,
    hoert = (e) => {
      try {
        api.nimm(JSON.parse(e.data));
      } catch (x) {
        console.error('Halle', x);
      }
    };
  api.geladen = Promise.resolve();
  if (server) {
    quelle?.addEventListener('raeume', hoert);
    api.geladen = fetch('./raeume.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((x) => {
        if (x && !tot && !d.rooms.length) api.nimm(x);
      })
      .catch(() => {});
  }
  male();
  return api;
}
