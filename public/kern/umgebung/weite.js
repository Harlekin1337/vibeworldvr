// A surrounding that grows out of nothing around the visitor: ground to the horizon, light, far hills, grass of light, life. No model on a table and no real place: he stands in it.
// Any AI switches the stages on through the folder of the room (umgebung.mjs), each one comes in slowly while he looks.
//   baueWeite(scene, place) -> { setze({ room, ground, light, hills, grass, life } | null), an, bild(dt, eye, { room, frei }), verbirg(parts), zeig(), raus(), uebernimm(old) }
// Near him there is only light; firm shapes stand far away in the haze. The height is one formula, once for the card and once for feet and falling things (gelaende.js).
import { THREE } from '../../vendor/iwsdk.js';
import { geteilt, mobil, wuerfler, AUSGABE, AUGE } from '../luft.js';
import { setzeGelaende } from '../gelaende.js';
const klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  weich = (a, b, x) => {
    x = klemm((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  },
  V = THREE.Vector3,
  STUFEN = { ground: 8, light: 9, hills: 9, grass: 8, life: 6 }; // seconds each one takes to come
const nah = (x, z) => 1.75 + 1.05 * Math.sin(x * 0.043 + 1.3) * Math.cos(z * 0.037) + 0.55 * Math.sin(x * 0.071 - z * 0.058 + 2);
// the hills beyond, the same formula as `hoch` below: he must not be able to fly into them. In two directions, one of them under the moon, they leave the view open
const berge = (x, z) => {
  const r = Math.hypot(x, z);
  if (r <= 60) return 0;
  const s1 = Math.sin(x * 0.0061 + 1.9 * Math.sin(z * 0.0047 + 1)),
    s2 = Math.sin(z * 0.0083 + 1.3 * Math.sin(x * 0.0053) + 2),
    k = 1.06 - Math.sqrt(s1 * s1 + 0.022),
    m = 1.06 - Math.sqrt(s2 * s2 + 0.03);
  return (
    weich(60, 460, r) *
    (1 - 0.94 * weich(0.66, 0.95, (x * 0.39 - z * 0.92) / r) - 0.86 * weich(0.74, 0.97, (z * 0.57 - x * 0.82) / r)) *
    (66 * k * k + 48 * m * m * k + 7 * Math.sin(x * 0.031 + z * 0.012) * Math.sin(z * 0.027))
  );
};
const NAH = 'float nah(vec2 p){ return 1.75+1.05*sin(p.x*.043+1.3)*cos(p.y*.037)+.55*sin(p.x*.071-p.y*.058+2.); }';
export const STUFENNAMEN = Object.keys(STUFEN);

export function baueWeite(szene, ort = null, ganz = szene) {
  // the haze of the horizon is the one of the sky that hangs above: its colours and its formula are taken from there
  const himmel = ganz.getObjectByName?.('nebelsee')?.children[0]?.material ?? ort?.himmel,
    kopf = himmel?.fragmentShader?.split('uniform float ruhe;')[0].replace(/^[\s\S]*?varying vec3 r;/, '') ?? null,
    hu = himmel?.uniforms ?? {};
  const u = {
    ...hu,
    zeit: geteilt.zeit,
    pix: geteilt.pix,
    orb: geteilt.orb,
    orbFarbe: geteilt.orbFarbe,
    orbLicht: geteilt.orbLicht,
    mond: geteilt.mond,
    mitte: { value: new V() },
    start: { value: new THREE.Vector2() },
    weit: { value: 0 },
    hell: { value: 0 },
    berg: { value: 0 },
    gras: { value: 0 },
    leben: { value: 0 },
  };
  const dinge = [],
    neu = (o, rang) => {
      o.raycast = () => {};
      o.frustumCulled = false;
      o.visible = false;
      o.renderOrder = rang;
      szene.add(o);
      dinge.push(o);
      return o;
    },
    add = { transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending };
  const HOCH = `uniform vec3 mitte; uniform vec2 start; uniform float berg; ${NAH}
    float hoch(vec2 p){ vec2 q=p-start; float h=nah(p), r=length(q); if(berg>0.&&r>60.){ float w=q.x*.0061+1.9*sin(q.y*.0047+1.), s1=sin(w), s2=sin(q.y*.0083+1.3*sin(q.x*.0053)+2.), k=1.06-sqrt(s1*s1+.022), m=1.06-sqrt(s2*s2+.03); h+=berg*smoothstep(60.,460.,r)*(1.-.94*smoothstep(.66,.95,(q.x*.39-q.y*.92)/r)-.86*smoothstep(.74,.97,(q.y*.57-q.x*.82)/r))*(66.*k*k+48.*m*m*k+7.*sin(q.x*.031+q.y*.012)*sin(q.y*.027)); } return h; }`;
  // four soft noises in one look: random numbers on a small picture, blended by the card. Calculated noise cost the visitor every second picture
  {
    const n = 256,
      d = new Uint8Array(n * n * 4),
      z = wuerfler(47);
    for (let i = 0; i < d.length; i++) d[i] = z() * 256;
    const b = new THREE.DataTexture(d, n, n);
    b.wrapS = b.wrapT = THREE.RepeatWrapping;
    b.magFilter = THREE.LinearFilter;
    b.minFilter = THREE.LinearMipmapLinearFilter;
    b.generateMipmaps = true;
    b.anisotropy = 4;
    b.needsUpdate = true;
    u.korner = { value: b };
  }
  // What grows belongs to the ground: where it is thick, how high up it reaches, its colour and the wind are the same for the slope far away and for the blades at his feet. So nothing changes its colour when he comes near.
  const FLUR = (les) => `uniform sampler2D korner; vec4 n4(vec2 p){ vec2 i=floor(p),e=p-i; e=e*e*(3.-2.*e); return ${les}; }
    float flur(vec4 a,vec4 b,float h){ return smoothstep(.10,.55,a.x*.62+b.x*.38)*(1.-smoothstep(12.,46.,h+(b.y-.5)*26.)); }
    float boe(vec2 p,vec4 a){ return .5+.5*sin(p.x*.23+p.y*.13-zeit*1.05+4.*a.z); }
    vec3 wiese(vec4 a,vec4 b,float m){ return mix(vec3(.052,.112,.074),vec3(.040,.088,.104),a.y)*(.75+.5*b.z)*(f4*.9+mondTon*(.10+hell*(.16+.95*m)))+mix(meer,f3,.35*a.w)*(.010+.012*b.w); }`;

  // ---- the ground: rings around him, close where he stands, wide far out
  {
    const R = mobil ? 90 : 170,
      S = mobil ? 128 : 220,
      p = [0, 0, 0],
      ix = [];
    for (let j = 1; j <= R; j++) {
      const r = 0.35 * j + 880 * Math.pow(j / R, 3.4);
      for (let i = 0; i < S; i++) {
        const w = (i / S) * Math.PI * 2;
        p.push(Math.sin(w) * r, 0, Math.cos(w) * r);
      }
    }
    const n = (j, i) => 1 + (j - 1) * S + (i % S);
    for (let i = 0; i < S; i++) ix.push(0, n(1, i), n(1, i + 1));
    for (let j = 1; j < R; j++)
      for (let i = 0; i < S; i++) ix.push(n(j, i), n(j + 1, i), n(j + 1, i + 1), n(j, i), n(j + 1, i + 1), n(j, i + 1));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    neu(
      new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          transparent: true,
          side: THREE.DoubleSide,
          fog: false,
          uniforms: u,
          vertexShader: `varying vec3 w,nn; ${HOCH} void main(){ vec2 p=position.xz+mitte.xz; w=vec3(p.x,hoch(p),p.y); float e=max(.3,length(position.xz)*.012); nn=vec3(hoch(p-vec2(e,0.))-hoch(p+vec2(e,0.)),2.*e,hoch(p-vec2(0.,e))-hoch(p+vec2(0.,e))); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
          fragmentShader: `precision highp float; varying vec3 w,nn; uniform float weit,hell,gras,orbLicht; uniform vec2 start; uniform vec3 orb,orbFarbe,meer; ${kopf} ${FLUR('texture2D(korner,(i+e+.5)/256.)')}
      void main(){ float r=length(w.xz-start), korn=hs(floor(w.xz*90.)), rand=weit-r-3.*korn*min(1.,weit*.05); if(rand<0.) discard;
        vec3 v=w-${AUGE}; float l=length(v); v/=l; vec4 A=n4(w.xz*.047), B=n4(w.xz*.19+vec2(9.,4.)), C=n4(w.xz*.83+vec2(3.,7.)), D=n4(w.xz*3.7), E=n4(w.xz*vec2(19.,14.));
        float fern=exp(-l*.012); vec3 n=normalize(normalize(nn)+vec3(B.x-.5,0.,B.y-.5)*.36+vec3(C.x-.5,0.,C.y-.5)*.34*exp(-l*.03)+vec3(D.x-.5,0.,D.y-.5)*.30*exp(-l*.08)); float m=max(0.,dot(n,normalize(mond+vec3(0.,.12,0.))));
        vec3 licht=f4*.9+mondTon*(.10+hell*(.16+.95*m)); float grob=C.z*.45+D.z*.35+E.z*.20;
        vec3 c=mix(vec3(.040,.046,.052),vec3(.052,.060,.050),A.w)*(.55+.9*grob)*licht; // earth and rock
        float oben=smoothstep(30.,58.,w.y+(B.y-.5)*26.); c=mix(c,vec3(.075,.084,.105)*(.45+1.1*grob)*licht,oben); float schnee=smoothstep(50.,70.,w.y+(B.w-.5)*30.+(C.w-.5)*10.)*smoothstep(.55,.80,n.y); c=mix(c,vec3(.30,.34,.42)*(.7+.5*C.z)*licht,schnee);
        if(gras>.001){ float F=flur(A,B,w.y)*smoothstep(0.,.3,gras*1.3-r*.0022), W=boe(w.xz,A); float rauh=mix(mix(.42+E.x*E.y*1.7+.12*D.x,.62+.30*E.x+.16*D.x+.22*C.x,smoothstep(2.,12.,l)),.62+.5*C.x*B.z+.25*D.y,smoothstep(14.,60.,l)); vec3 g=wiese(A,B,m)*rauh*(.72+.5*W*W)*mix(.62,1.,smoothstep(2.,30.,l)); c=mix(c,g,F*.94); }
        vec3 H=normalize(normalize(mond)-v); c+=mondTon*pow(max(0.,dot(n,H)),24.)*.020*hell*(.4+C.y);
        float tau=hs(floor(w.xz*26.)+3.); vec2 z=fract(w.xz*26.)-.5; c+=mix(meer,vec3(1.),.45)*step(.988,tau)*exp(-dot(z,z)*22.)*exp(-l*.24)*(.5+.5*sin(zeit*(1.+tau*3.)+tau*900.))*(.08+.22*hell);
        vec3 o=orb-w; c+=orbFarbe*orbLicht*.05/(.5+dot(o,o))*(.6+.6*D.x);
        float s=exp(-rand*(.55/(1.+weit*.012))), wer=hs(floor(w.xz*19.)+17.); vec2 zs=fract(w.xz*19.)-.5-(vec2(hs(floor(w.xz*19.)+5.),hs(floor(w.xz*19.)+11.))-.5)*.62; float saat=mix(step(.55,wer)*exp(-dot(zs,zs)*(26.+150.*fract(wer*37.)))*(.6+2.2*fract(wer*91.)),.24,smoothstep(3.,16.,l)); c+=mix(meer,vec3(1.,.93,.80),.35)*s*(.04+1.5*saat)*smoothstep(700.,250.,weit); /* it comes as a carpet of sparks, not as tiles */ c+=meer*.05*exp(-abs(fract(r*.09-zeit*.12)-.5)*26.)*(1.-hell)*exp(-r*.05);
        vec3 hz=saum(v)*hell*(1.-.5*smoothstep(0.,.45,-v.y)); float tal=exp(-max(w.y,0.)*.055); c=mix(c,hz,1.-exp(-l*(.0012+.0022*tal)*max(dunst,.6)*(.25+.75*hell))); c=mix(c,hz,smoothstep(700.,900.,l)); gl_FragColor=vec4(c,1.); ${AUSGABE} }`,
        }),
      ),
      -8.5,
    );
  }

  // ---- blades: single ones near him, wider and fewer farther out. Each blade has a distance of its own at which it fades into the slope behind it, so that the meadow gets thinner little by little and nowhere begins
  const halme = (n, W, H, [rein0, rein1, raus0, raus1], breite, hoch_, saat) => {
    const z = wuerfler(saat),
      a = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) a.set([z() * W, z() * W, z(), z()], i * 4);
    const g = new THREE.InstancedBufferGeometry(),
      p = [],
      ix = [];
    for (let i = 0; i < H; i++) p.push(-1, i / H, 0, 1, i / H, 0);
    p.push(0, 1, 0);
    for (let i = 0; i < H - 1; i++) ix.push(2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2);
    ix.push(2 * H - 2, 2 * H - 1, 2 * H);
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.setAttribute('wo', new THREE.InstancedBufferAttribute(a, 4));
    g.instanceCount = n;
    return neu(
      new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          fog: false,
          side: THREE.DoubleSide,
          uniforms: u,
          vertexShader: `attribute vec4 wo; varying vec4 f; varying float x; uniform float zeit,gras,hell,orbLicht; uniform vec3 orb,orbFarbe,meer,f3,f4,mondTon,mond; ${HOCH} ${FLUR('textureLod(korner,(i+e+.5)/256.,0.)')}
      void main(){ const float W=${W.toFixed(1)}; vec2 p=mod(wo.xy-mitte.xz,W)-W*.5+mitte.xz, d=p-mitte.xz; float l=length(d), z1=fract(wo.w*17.31), z2=fract(wo.z*23.7); gl_Position=vec4(0.,0.,9.,1.); f=vec4(0.); x=position.x;
      vec3 vorn=-vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z); if(l>4.&&vorn.y>-.6&&dot(d,normalize(vorn.xz))<l*.12) return; // behind his back nothing has to be thought about
      float a1=mix(${raus0.toFixed(1)},${(raus1 * 0.72).toFixed(1)},z1*z1), blende=smoothstep(a1*1.38,a1,l)*${rein1 > 0 ? `smoothstep(${rein0.toFixed(1)},${rein1.toFixed(1)},l*(.6+.8*z2))` : '1.'}; if(blende<.01) return;
      float da=smoothstep(0.,.3,gras*1.3-length(p-start)*.0022-wo.w*.15), H=hoch(p); vec4 A=n4(p*.047), B=n4(p*.19+vec2(9.,4.)); float F=flur(A,B,H), steht=smoothstep(wo.z*.8,wo.z*.8+.25,F)*da; if(steht<.02) return;
      float y=position.y, W1=boe(p,A), hoehe=${hoch_.toFixed(2)}*(.35+.65*wo.w)*(.5+.7*F)*steht; vec2 wind=vec2(.86,.42)*(.10+.42*W1*W1)+vec2(sin(zeit*1.6+wo.w*30.),cos(zeit*1.25+wo.z*40.))*.06+(vec2(z1,z2)-.5)*.6; vec2 weg=d/max(l,.05)*exp(-l*l*3.5)*.8, beug=(wind+weg)*y*y*hoehe;
      vec3 P=vec3(p.x,H-.01,p.y)+vec3(beug.x,y*hoehe*(1.-.4*dot(weg,weg)),beug.y); vec4 e=viewMatrix*vec4(P,1.); float dick=${breite.toFixed(4)}*(1.-y*.55), kleinst=-e.z*.0008; blende*=min(1.,.25+dick/max(kleinst,1e-4)); e.x+=position.x*max(dick,kleinst); gl_Position=projectionMatrix*e;
      const float s=1.; vec3 n=normalize(vec3(H-hoch(p+vec2(s,0.)),s,H-hoch(p+vec2(0.,s)))); float m=max(0.,dot(n,normalize(mond+vec3(0.,.12,0.)))), gegen=pow(max(0.,dot(normalize(P-mitte),normalize(mond))),5.);
      vec3 o=orb-P; f.rgb=wiese(A,B,m)*(.40+1.05*y)*(.72+.5*W1*W1)*(.75+.5*z2)*(1.+.55*gegen*hell*y)+orbFarbe*orbLicht*y*.10/(.35+dot(o,o))*step(l,14.); if(wo.w>.988&&l<34.) f.rgb+=vec3(1.,.80,.50)*smoothstep(.75,1.,y)*.34;
      float zoll=-e.z, tal=exp(-max(H,0.)*.055); f.a=blende*smoothstep(0.,.35,y+.12)*smoothstep(.12,.5,zoll)*exp(-l*(.0012+.0022*tal)); }`,
          fragmentShader: `varying vec4 f; varying float x; void main(){ gl_FragColor=vec4(f.rgb,f.a*(1.-.6*x*x)); ${AUSGABE} }`,
        }),
      ),
      2.6,
    );
  };
  if (mobil) {
    halme(9000, 16, 2, [0, 0, 2, 8], 0.006, 0.36, 23);
    halme(6000, 60, 1, [2, 9, 9, 30], 0.02, 0.5, 24);
  } else {
    halme(62000, 34, 3, [0, 0, 4, 17], 0.0055, 0.36, 23);
    halme(42000, 110, 2, [3, 16, 14, 55], 0.016, 0.46, 24);
    halme(26000, 330, 1, [14, 60, 45, 165], 0.07, 0.62, 25);
  }

  // ---- life: seeds of light that rise out of the grass and drift with the wind
  {
    const n = mobil ? 700 : 2600,
      z = wuerfler(61),
      a = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) a.set([z() * 70, z() * 70, z(), z()], i * 4);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('wo', new THREE.BufferAttribute(a, 4));
    neu(
      new THREE.Points(
        g,
        new THREE.ShaderMaterial({
          ...add,
          uniforms: u,
          vertexShader: `attribute vec4 wo; varying vec3 f; uniform float zeit,leben,pix; uniform vec3 meer,f3; ${HOCH} void main(){ float t=fract(zeit*(.018+.02*wo.w)+wo.z); vec2 p=wo.xy+vec2(zeit*.22+sin(zeit*.4+wo.w*40.)*.6+t*3.,sin(zeit*.33+wo.z*50.)*.7); p=mod(p-mitte.xz,70.)-35.+mitte.xz; float l=length(p-mitte.xz), y=hoch(p)+.12+t*t*(2.5+7.*wo.w)+.15*sin(zeit*.9+wo.z*60.); vec4 e=viewMatrix*vec4(p.x,y,p.y,1.); gl_Position=projectionMatrix*e;
      float an=smoothstep(wo.z*.8,wo.z*.8+.2,leben); f=mix(vec3(1.,.80,.50),mix(meer,f3,wo.z),step(.45,wo.w))*smoothstep(0.,.12,t)*smoothstep(1.,.6,t)*(.35+.65*pow(.5+.5*sin(zeit*(.6+wo.w)+wo.z*90.),2.))*smoothstep(35.,24.,l)*smoothstep(.3,1.,-e.z)*an*1.3; float px=(.016+.034*pow(wo.w,5.))*projectionMatrix[1][1]*pix/max(-e.z,.1); f*=min(1.,px*px/2.6); gl_PointSize=clamp(px,1.6,34.); if(f.r+f.g+f.b<.004) gl_Position=vec4(0.,0.,9.,1.); }`,
          fragmentShader: `varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(f*(exp(-d*20.)*.45+exp(-d*120.)*1.3),1.); ${AUSGABE} }`,
        }),
      ),
      3.05,
    );
  }

  const boden = dinge[0],
    leben = dinge.at(-1),
    gras = dinge.slice(1, -1),
    werte = { ground: 0, light: 0, hills: 0, grass: 0, life: 0 },
    versteckt = new Map();
  let soll = null,
    raum = null,
    an = false,
    fertig = false,
    tief = 0,
    fest = false;
  const hoehe = (x, z) => nah(x, z) + (u.berg.value > 0 ? u.berg.value * berge(x - u.start.value.x, z - u.start.value.y) : 0);
  // `tief` = how far below the ground he was when it became firm; it lifts him from there instead of throwing him up
  const land = () => setzeGelaende(an ? { hoehe: (x, z) => (werte.ground > 0.02 ? Math.max(0.05, hoehe(x, z) - tief) : -3) } : {});
  const api = {
    werte,
    get an() {
      return an;
    },
    get soll() {
      return soll;
    },
    get leer() {
      return an && !Object.values(soll).some(Boolean);
    }, // `leer` = darkness, nothing has been made here yet
    boden: (x, z) => (an && werte.ground > 0.02 ? hoehe(x, z) : 0), // how high the ground is at a place near him

    // what the description asks for. A stage that is there goes on, a new one begins to grow, a missing one fades
    setze(w) {
      const neu = w && typeof w === 'object' ? Object.fromEntries(Object.keys(STUFEN).map((k) => [k, w[k] === true || w[k] === 1])) : null;
      if (!soll && neu) {
        for (const k in werte) werte[k] = 0;
        u.start.value.set(NaN, 0);
      }
      soll = neu;
      raum = w?.room ?? null;
    },
    // `ganz` = everything stands at once, after a live update or when he comes back
    bild(dt, gast, { room = null, frei = true, gehen = null } = {}) {
      const jetzt = !!soll && frei && (raum === null || raum === room);
      if (jetzt !== an) {
        an = jetzt;
        fest = false;
        tief = 0;
        geteilt.ruhe.value = 1;
        if (an && fertig) for (const k in werte) werte[k] = soll[k] ? 1 : 0;
        land();
      }
      if (!an) {
        if (soll) fertig = werte.ground > 0.5;
        for (const o of dinge) o.visible = false;
        return;
      }
      if (Number.isNaN(u.start.value.x)) u.start.value.set(gast.x, gast.z);
      for (const k in werte) werte[k] = klemm(werte[k] + (soll[k] ? dt / STUFEN[k] : -dt / 3));
      if (gehen) {
        const p = gehen.rig.position,
          v = gehen.v,
          b = hoehe(p.x, p.z);
        if (werte.ground <= 0.02 || !fest) {
          if (werte.ground > 0.02) {
            fest = true;
            tief = Math.max(0, b - p.y);
          }
        } else tief = Math.max(0, tief - dt * (1.2 + tief * 1.6));
        // the ground catches him softly: the nearer it is, the slower he sinks, and on a rising slope it lifts him before he touches it
        if (gehen.flug && tief < 0.01 && werte.ground > 0.02) {
          const h = p.y - b;
          if (v.y < 0 && h < 6) v.y = Math.max(v.y, -(0.5 + Math.max(0, h) * 2));
          if (Math.hypot(v.x, v.z) > 1) {
            const voraus = hoehe(p.x + v.x * 0.5, p.z + v.z * 0.5) + 0.3;
            if (p.y < voraus) p.y += (voraus - p.y) * (1 - Math.exp(-dt * 6));
          }
        }
      }
      // where the land ends for him (bewegung.js: 150 m) he gets slower and slower instead of running into a wall
      if (gehen && frei) {
        const p = gehen.rig.position,
          v = gehen.v,
          r = Math.hypot(p.x, p.z + 20),
          x = p.x / r,
          z = (p.z + 20) / r,
          raus = v.x * x + v.z * z,
          darf = Math.max(0, 149 - r) * 0.45;
        if (r > 110 && raus > darf) {
          v.x -= x * (raus - darf);
          v.z -= z * (raus - darf);
        }
      }
      u.mitte.value.copy(gast);
      u.weit.value = 900 * Math.pow(werte.ground, 3.2) + 4 * weich(0, 0.1, werte.ground);
      u.hell.value = weich(0, 1, werte.light);
      u.berg.value = weich(0, 1, werte.hills);
      u.gras.value = werte.grass * 1.3;
      u.leben.value = werte.life;
      if (werte.ground >= 1) u.weit.value = 2000;
      boden.visible = werte.ground > 0;
      for (const g of gras) g.visible = werte.grass > 0;
      leben.visible = werte.life > 0;
      geteilt.ruhe.value = Math.max(0.0001, u.hell.value);
    },
    // the lake is gone here, and so are the images in it; before there is light there is no sky either
    verbirg(werk) {
      if (!an) return;
      for (const [n, t] of werk.teile)
        for (const o of t.dinge)
          o.traverse((x) => {
            if (!x.visible || x.isLight || !x.material) return;
            const r = x.renderOrder;
            if (n === 'ort' ? (r >= -15 && r <= -12) || werte.light <= 0 : r >= -11 && r <= -9.7) {
              versteckt.set(x, true);
              x.visible = false;
            }
          });
    },
    zeig() {
      for (const o of versteckt.keys()) o.visible = true;
      versteckt.clear();
    },
    uebernimm(alt) {
      if (!alt?.soll) return;
      api.setze({ ...alt.soll, room: alt.raum ?? null });
      Object.assign(werte, alt.werte);
      u.start.value.copy(alt.start);
    },
    get raum() {
      return raum;
    },
    get start() {
      return u.start.value;
    },
    raus() {
      api.zeig();
      if (an) setzeGelaende({});
      u.korner.value.dispose();
      for (const o of dinge) {
        szene.remove(o);
        o.geometry.dispose();
        o.material.dispose();
      }
    },
  };
  return api;
}
