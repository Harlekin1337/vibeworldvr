// A landscape out of numbers. Any AI lays a description into the folder of the room, and here it grows out of the lake: hills or a whole ground, streams of light, a time to be turned.
// What is data is drawn exactly: the top of a hill and every cell of a ground stand at their value, every contour line is a round number. The small wrinkles and the sparks are only there to be looked at.
//   baueLandschaft(scene, sound, wire, { server }) -> { nimm(raw), offen, bild(dt, eye, look, info), bediene(pointer, dt, tools), zeit(t), sage(text, id), schau(id), satz(text), zu(), raus() }
// It needs neither the server nor an AI: whoever calls nimm(description) gets the landscape. That is how the plain page without a headset uses it.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, mobil, wuerfler, AUSGABE, AUGE } from './luft.js';
import { check, inLanguage, assume, change, series, between, say, place, cellAt, half, COLORS } from './landschaft-daten.js';
import { T, sprache } from './sprache.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  weich = (a, b, x) => {
    x = klemm((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
const L = 10.8,
  N = mobil ? 144 : 224,
  HOCH = 3.0,
  K = 96,
  STROEME = 8,
  STUECK = 64,
  SCHRIFT = '"Segoe UI", system-ui, sans-serif'; // L = half the width in units, N = points of the ground along one side, HOCH = how high the largest value stands
const SCHRITT = (2 * L) / (N - 1),
  HALT = 1; // HALT = seconds a decision is held
const nichts = (o) => {
  o.raycast = () => {};
  o.frustumCulled = false;
  o.visible = false;
  return o;
};

// ---- wrinkles for the ground: ridges of noise, always the same
const RAUH = (() => {
  const n = 256,
    t = new Float32Array(n * n),
    z = wuerfler(91);
  for (let i = 0; i < t.length; i++) t[i] = z();
  const h = (x, y) => t[(y & 255) * n + (x & 255)];
  return (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y);
    let f = x - i,
      g = y - j;
    f = f * f * f * (f * (f * 6 - 15) + 10);
    g = g * g * g * (g * (g * 6 - 15) + 10);
    return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g;
  };
})();
const grat = (x, y) => {
  const wx = (RAUH(x * 0.34 + 5, y * 0.34) - 0.5) * 1.5,
    wy = (RAUH(x * 0.34, y * 0.34 + 9) - 0.5) * 1.5;
  let s = 0,
    a = 1,
    k = 0.72;
  for (let q = 0; q < 4; q++) {
    s += a * (1 - Math.abs(2 * RAUH((x + wx) * k + q * 17, (y + wy) * k + q * 31) - 1));
    a *= 0.46;
    k *= 2;
  }
  return s / 1.77;
};

const KOPF = /* glsl */ `uniform sampler2D hoehe,toene; uniform float zeit,wachs,pix,gross; uniform vec4 lage; uniform vec2 dreh;
float roh(vec2 p){ return textureLod(hoehe,p*${((0.5 * (N - 1)) / N / L).toFixed(6)}+.5,0.).r; }
float auf(float r){ return smoothstep(0.,1.,(wachs*1.6-r*${(1 / L).toFixed(5)})/.6); }
float hoch(vec2 p){ return roh(p)*auf(length(p)); }
vec4 ton(vec2 p){ return textureLod(toene,p*${(0.5 / L).toFixed(6)}+.5,0.); }
vec3 welt(vec3 q){ return lage.xyz+vec3(dreh.x*q.x+dreh.y*q.z,q.y,dreh.x*q.z-dreh.y*q.x)*gross; }`;
const PUNKT = `varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(f*(exp(-d*22.)*.55+exp(-d*120.)*1.2),1.); ${AUSGABE} }`;
// how large a spark is drawn; one that would be smaller than a pixel gets fainter instead, otherwise the distance glitters
const GROESSE =
  'float px=S*gross*projectionMatrix[1][1]*pix/max(-e.z,.05); f*=min(1.,px*px/3.2); gl_PointSize=clamp(px,1.8,46.); if(f.r+f.g+f.b<.004) gl_Position=vec4(0.,0.,9.,1.);';

// ---- loose words: a canvas of its own for each, a dark breath behind the letters
function baueWorte(szene, breit, hoch, dichte, rang) {
  const c = document.createElement('canvas');
  c.width = Math.round(breit * dichte);
  c.height = Math.round(hoch * dichte);
  const g = c.getContext('2d'),
    bild = new THREE.CanvasTexture(c);
  bild.colorSpace = THREE.SRGBColorSpace;
  bild.anisotropy = 8;
  bild.generateMipmaps = true;
  bild.minFilter = THREE.LinearMipmapLinearFilter;
  const u = { t: { value: bild }, da: { value: 0 } };
  const m = nichts(
    new THREE.Mesh(
      new THREE.PlaneGeometry(breit, hoch),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        toneMapped: false,
        uniforms: u,
        vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:
          'varying vec2 u; uniform sampler2D t; uniform float da; void main(){ vec4 k=texture2D(t,u); float h=textureLod(t,u,4.).a*.8+textureLod(t,u,5.).a; gl_FragColor=vec4(mix(vec3(.004,.006,.014),k.rgb/max(k.a,.001),smoothstep(0.,.7,k.a)),max(k.a,min(.66,h*.95))*da); \n#include <colorspace_fragment>\n }',
      }),
    ),
  );
  m.renderOrder = rang;
  szene.add(m);
  const brich = (t, font, max, zeilen) => {
    g.font = font;
    const aus = [];
    let z = '';
    for (const w of t.split(' ')) {
      if (z && g.measureText(z + ' ' + w).width > max) {
        aus.push(z);
        z = w;
      } else z = z ? z + ' ' + w : w;
    }
    if (z) aus.push(z);
    if (aus.length > zeilen) {
      aus.length = zeilen;
      aus[zeilen - 1] += ' …';
    }
    return aus;
  };
  let key = '';
  const w = {
    m,
    u,
    weite: 0,
    hoehe: 0,
    setz(da) {
      u.da.value = da;
      m.visible = da > 0.012;
    },
    raus() {
      szene.remove(m);
      bild.dispose();
      m.geometry.dispose();
      m.material.dispose();
    },
    // teile: [{ text, px, dick, farbe, zeilen, luft }] in the middle, resting on the lower edge; male(g, width, y) may draw something of its own of the height `hoch`
    schreibe(teile) {
      const k = JSON.stringify(teile);
      if (k === key) return;
      key = k;
      g.clearRect(0, 0, c.width, c.height);
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      const l = teile
        .filter((t) => t.text || t.kurve)
        .flatMap((t) =>
          t.kurve
            ? [t]
            : brich(t.text, `${t.dick ?? 400} ${t.px}px ${SCHRIFT}`, c.width - 20, t.zeilen ?? 1).map((text, i) => ({
                ...t,
                text,
                luft: i ? 0 : (t.luft ?? 0),
              })),
        );
      const ganz = l.reduce((s, z) => s + z.px * 1.24 + (z.luft ?? 0), 0);
      let y = c.height - 8 - ganz;
      w.hoehe = ganz / dichte;
      w.weite = 0;
      for (const z of l) {
        y += z.luft ?? 0;
        if (z.kurve) {
          kurve(g, c.width * 0.5 - z.breit / 2, y, z.breit, z.px, z.kurve);
          w.weite = Math.max(w.weite, z.breit / dichte);
        } else {
          g.font = `${z.dick ?? 400} ${z.px}px ${SCHRIFT}`;
          g.fillStyle = z.farbe ?? '#fff6ea';
          g.fillText(z.text, c.width / 2, y + z.px * 0.62, c.width - 8);
          w.weite = Math.max(w.weite, Math.min(c.width, g.measureText(z.text).width) / dichte);
        }
        y += z.px * 1.24;
      }
      bild.needsUpdate = true;
    },
  };
  return w;
}
// the course of one value over all steps, the present one as a point; a dashed line is what the data say while an assumption stands
function kurve(g, x, y, b, h, { v, war, t, lo, hi, farbe }) {
  const X = (i) => x + 8 + (i / Math.max(1, v.length - 1)) * (b - 16),
    Y = (q) => y + h - 6 - ((q - lo) / (hi - lo || 1)) * (h - 12),
    linie = (l, strich) => {
      g.setLineDash(strich);
      g.beginPath();
      let auf = false;
      l.forEach((q, i) => {
        if (q === null) {
          auf = false;
          return;
        }
        auf ? g.lineTo(X(i), Y(q)) : g.moveTo(X(i), Y(q));
        auf = true;
      });
      g.stroke();
    };
  g.lineJoin = 'round';
  g.lineWidth = 2;
  g.strokeStyle = '#d9d5e655';
  g.setLineDash([]);
  g.beginPath();
  g.moveTo(x, y + h - 2);
  g.lineTo(x + b, y + h - 2);
  g.stroke();
  if (war) {
    g.lineWidth = 3;
    g.strokeStyle = '#d9d5e6aa';
    linie(war, [7, 8]);
  }
  g.lineWidth = 5;
  g.strokeStyle = farbe;
  linie(v, []);
  g.setLineDash([]);
  const q = between(v, t);
  if (q !== null) {
    g.fillStyle = '#fff6ea';
    g.beginPath();
    g.arc(X(t), Y(q), 8, 0, 7);
    g.fill();
  }
}

export function baueLandschaft(szene, klang = null, draht = null, { server = true } = {}) {
  // ---- what the card needs: the height of the ground and the colour of the light on it, both written here and only when something changes
  const hoehe = new Float32Array(N * N),
    grund = new Float32Array(N * N),
    rand = new Float32Array(N * N),
    halb = new Uint16Array(N * N),
    hBild = new THREE.DataTexture(halb, N, N, THREE.RedFormat, THREE.HalfFloatType),
    farben = new Uint8Array(K * K * 4),
    tBild = new THREE.DataTexture(farben, K, K, THREE.RGBAFormat, THREE.UnsignedByteType),
    pfade = new Float32Array(STUECK * STROEME * 4),
    pBild = new THREE.DataTexture(pfade, STUECK, STROEME, THREE.RGBAFormat, THREE.FloatType);
  for (const b of [hBild, tBild]) {
    b.minFilter = b.magFilter = THREE.LinearFilter;
    b.wrapS = b.wrapT = THREE.ClampToEdgeWrapping;
  }
  pBild.minFilter = pBild.magFilter = THREE.NearestFilter;
  pBild.needsUpdate = tBild.needsUpdate = hBild.needsUpdate = true;
  const welle = new Float32Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = -L + i * SCHRITT,
        z = -L + j * SCHRITT,
        r = Math.hypot(x, z),
        q = j * N + i;
      welle[q] = grat(x, z);
      rand[q] = 1 - weich(8.6, 10.6, r);
      grund[q] = (0.02 + 0.16 * welle[q] ** 2.4) * (0.25 + 0.75 * rand[q]) * rand[q];
    }
  const farbe = (x) => new THREE.Color(x),
    u = {
      hoehe: { value: hBild },
      toene: { value: tBild },
      pfad: { value: pBild },
      zeit: geteilt.zeit,
      pix: geteilt.pix,
      mond: geteilt.mond,
      orb: geteilt.orb,
      orbFarbe: geteilt.orbFarbe,
      orbLicht: geteilt.orbLicht,
      wachs: { value: 0 },
      gross: { value: 0.15 },
      lage: { value: new THREE.Vector4(0, 1, -2.4, 0) },
      dreh: { value: new THREE.Vector2(1, 0) },
      linie: { value: 0.1 },
      null_: { value: 0 },
      kontrast: { value: 1 },
      zeig: { value: new THREE.Vector4(0, 0, 1, 0) },
      puls: { value: new THREE.Vector4(0, 0, 0, 0) },
      stark: { value: new Array(STROEME).fill(0) },
      reicht: { value: new Array(STROEME).fill(1) },
      sFarbe: { value: Array.from({ length: STROEME }, () => farbe('#fff')) },
      sZeig: { value: new Array(STROEME).fill(0) },
      rahmen: { value: new THREE.Vector2(L, L) },
      wasser: { value: -9 },
    };
  const add = { transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending },
    dinge = [],
    neu = (o, rang) => {
      nichts(o);
      o.renderOrder = rang;
      szene.add(o);
      dinge.push(o);
      return o;
    };

  // ---- the ground: a dark body with lines of light, no hard edge, it falls apart into sparks
  const feld = new THREE.BufferGeometry();
  {
    const p = new Float32Array(N * N * 3),
      ix = [];
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        p[(j * N + i) * 3] = -L + i * SCHRITT;
        p[(j * N + i) * 3 + 2] = -L + j * SCHRITT;
      }
    const drin = (i, j) => Math.hypot(-L + (i + 0.5) * SCHRITT, -L + (j + 0.5) * SCHRITT) < 10.5;
    for (let j = 0; j < N - 1; j++)
      for (let i = 0; i < N - 1; i++)
        if (drin(i, j)) {
          const a = j * N + i;
          if ((i + j) % 2) ix.push(a, a + N, a + 1, a + 1, a + N, a + N + 1);
          else ix.push(a, a + N, a + N + 1, a, a + N + 1, a + 1);
        }
    feld.setAttribute('position', new THREE.BufferAttribute(p, 3));
    feld.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1));
  }
  const boden = neu(
    new THREE.Mesh(
      feld,
      new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.DoubleSide,
        fog: false,
        uniforms: u,
        vertexShader: `varying vec2 p; varying vec3 w; ${KOPF} void main(){ p=position.xz; w=welt(vec3(p.x,hoch(p),p.y)); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
        fragmentShader: `precision highp float; varying vec2 p; varying vec3 w; uniform vec3 mond,orb,orbFarbe; uniform float linie,null_,kontrast,orbLicht,wasser; uniform vec4 zeig,puls; ${KOPF}
    float hs(vec2 q){ q=fract(q*vec2(123.34,456.21)); q+=dot(q,q+45.32); return fract(q.x*q.y); }
    float strich(float h,float weit,float breit){ float x=h/weit, g=fwidth(x)+1e-6, d=abs(x-floor(x+.5))/g; return smoothstep(breit+.75,breit-.55,d)*smoothstep(.50,.16,g); }
    void main(){ float r=length(p), h=hoch(p), a=auf(r); float korn=hs(floor(p*44.)); if(r>9.0+1.5*korn||a<.02+.55*korn*korn) discard;
      const float e=${(SCHRITT * 0.8).toFixed(5)}; vec3 n=normalize(vec3(hoch(p-vec2(e,0.))-hoch(p+vec2(e,0.)),2.*e,hoch(p-vec2(0.,e))-hoch(p+vec2(0.,e)))); n.xz=vec2(dreh.x*n.x+dreh.y*n.z,dreh.x*n.z-dreh.y*n.x);
      vec3 v=${AUGE}-w; float weit=length(v); v/=weit; vec3 s=normalize(vec3(mond.x,.30,mond.z)); vec4 t=ton(p); vec3 licht=t.rgb*t.rgb*2.6; float steil=1.-n.y, nv=clamp(dot(n,v),0.,1.);
      float schatten=clamp(1.-(hoch(p+vec2(dreh.x*s.x-dreh.y*s.z,dreh.x*s.z+dreh.y*s.x)*.45)-h-.10)*1.6,.25,1.);
      vec3 c=vec3(.0035,.0100,.0165)*(.55+.45*n.y)+vec3(.040,.066,.088)*max(0.,dot(n,s))*schatten*(.45+.55*steil)*kontrast; c+=licht*(.030+.14*pow(1.-nv,3.)); c+=vec3(.022,.050,.075)*pow(1.-nv,4.);
      vec3 zO=orb-w; c+=orbFarbe*orbLicht*max(0.,dot(n,normalize(zO)))*.012/(.12+dot(zO,zO));
      float rauf=clamp(h/${HOCH.toFixed(1)},0.,1.), y=h-null_; vec3 lf=mix(vec3(.050,.36,.44),vec3(1.,.70,.33),smoothstep(.34,1.05,rauf)); if(y<-.02) lf=mix(lf,vec3(.34,.22,.72),smoothstep(.02,.4,-y));
      float l1=strich(h,linie,.18), l5=strich(h,linie*5.,.62); c+=(lf*(l1*.42+l5*1.05)+licht*(l1*.6+l5*1.2))*(.40+.70*steil+.5*rauf)*smoothstep(.012,.05,abs(h))*kontrast;
      if(wasser>-5.){ float k=h-wasser, g=fwidth(h)+1e-5, land=smoothstep(0.,g*2.5,k); c+=vec3(.105,.082,.040)*land*(.35+.65*max(0.,n.y))+vec3(1.,.80,.48)*exp(-pow(k/(g*1.3),2.))*.85; c*=mix(vec3(.80,.95,1.12),vec3(1.),land); } // with water the coast is the line one looks for
      float q=length(p-zeig.xy), kr=exp(-pow((q-zeig.z)/.07,2.)), in_=smoothstep(zeig.z,zeig.z*.2,q); c+=vec3(1.,.90,.72)*zeig.w*(kr*.40+in_*.035); float pr=length(p-puls.xy)-puls.z; c+=vec3(1.,.86,.60)*puls.w*exp(-pr*pr*9.)*(.25+l1);
      float saum=smoothstep(.0,.35,a)*smoothstep(1.,.35,a); c+=vec3(.35,.62,.80)*saum*(.05+.5*step(.86,korn));
      c+=vec3(.05,.12,.16)*pow(1.-nv,3.)*rauf; c=mix(c,vec3(.010,.013,.030),1.-exp(-max(weit-14.,0.)*.010)); gl_FragColor=vec4(c,1.); ${AUSGABE} }`,
      }),
    ),
    2,
  );

  // ---- sparks lying on it, a little loose; where a stream passes they take its light
  {
    const n = mobil ? 16000 : 70000,
      z = wuerfler(12),
      a = new Float32Array(n * 4),
      o = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = Math.sqrt(z()) * 10.7,
        w = z() * 6.28318;
      a.set([Math.cos(w) * r, Math.sin(w) * r, z(), z()], i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(o, 3));
    g.setAttribute('wo', new THREE.BufferAttribute(a, 4));
    neu(
      new THREE.Points(
        g,
        new THREE.ShaderMaterial({
          ...add,
          uniforms: u,
          vertexShader: `attribute vec4 wo; varying vec3 f; uniform vec4 zeig,puls; uniform float null_; ${KOPF} void main(){ vec2 p=wo.xy; float r=length(p), k=wo.z*40., a=auf(r); p+=vec2(sin(zeit*.10+k),cos(zeit*.13+wo.w*40.))*.05; float rand=smoothstep(8.4,10.6,r), los=step(.93,wo.w), h=hoch(p); float schwebt=.012+los*(.10+.32*wo.z)*(.6+.4*sin(zeit*.3+k)); float y=h+schwebt-rand*rand*(.25+1.7*wo.z*wo.z)+(1.-a)*(wo.z*1.4-.4);
      vec4 t=ton(p); vec3 L=t.rgb*t.rgb*2.6; float hell=pow(wo.z,7.)*2.4+.09, fl=.62+.38*sin(zeit*(.5+wo.w*1.7)+k*3.); f=mix(vec3(.30,.55,.72),vec3(1.,.74,.42),smoothstep(.7,2.2,h-null_))*(.55+.9*clamp(h,0.,2.)*.4)+L*1.9; f*=hell*fl*(.55+.6*a)*(1.-.45*rand); f+=vec3(1.,.85,.6)*puls.w*exp(-pow((length(p-puls.xy)-puls.z)*3.,2.))*hell*2.; f+=vec3(1.,.9,.72)*zeig.w*hell*.9*smoothstep(zeig.z,0.,length(p-zeig.xy)); f*=step(.002,a)+(1.-step(.002,a))*step(.8,wo.w)*wachs;
      vec4 e=viewMatrix*vec4(welt(vec3(p.x,y,p.y)),1.); gl_Position=projectionMatrix*e; f*=smoothstep(.10,.45,-e.z); float S=.030+.050*pow(wo.w,6.); ${GROESSE} }`,
          fragmentShader: PUNKT,
        }),
      ),
      3,
    );
  }

  // ---- one light for every number of a ground, so that each of them can be seen
  const einzeln = neu(
    new THREE.Points(
      new THREE.BufferGeometry(),
      new THREE.ShaderMaterial({
        ...add,
        uniforms: { ...u, da: { value: 0 }, eng: { value: 0.05 } },
        vertexShader:
          `attribute vec2 wo; varying vec3 f; uniform float da,eng,null_; uniform vec4 zeig; ${KOPF} void main(){ float h=hoch(wo), k=hs1(wo); vec4 e=viewMatrix*vec4(welt(vec3(wo.x,h+.035,wo.y)),1.); gl_Position=projectionMatrix*e; float y=h-null_; f=mix(vec3(.20,.66,.80),vec3(1.,.76,.40),smoothstep(.15,1.1,y)); if(y<0.) f=mix(f,vec3(.50,.36,.95),smoothstep(0.,.35,-y)); f*=(.55+.9*smoothstep(0.,1.6,y))*(.80+.20*sin(zeit*.8+k*40.))*da*auf(length(wo)); f+=vec3(1.,.9,.7)*zeig.w*smoothstep(zeig.z,0.,length(wo-zeig.xy))*da; float S=eng; ${GROESSE} }`.replace(
            'void main',
            'float hs1(vec2 q){ return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5); } void main',
          ),
        fragmentShader: PUNKT,
      }),
    ),
    3.2,
  );

  // ---- streams: a story, a current, a flow. Threads of sparks that wind around one path
  {
    const je = mobil ? 3200 : 15000,
      n = je * STROEME,
      z = wuerfler(44),
      fa = 46,
      g = new THREE.BufferGeometry(),
      a = new Float32Array(n * 4),
      b = new Float32Array(n * 4),
      c = new Float32Array(n * 3);
    const norm = () => Math.sqrt(-2 * Math.log(1 - z() * 0.9999)) * Math.cos(6.28318 * z());
    const faden = Array.from({ length: fa }, () => [norm(), norm(), z() * 6.283, z() * 6.283]);
    for (let i = 0; i < n; i++) {
      const f = faden[Math.floor(z() * fa)],
        los = z() < 0.13;
      a.set([Math.floor(i / je), z(), 0.7 + z() * 0.6, z()], i * 4);
      b.set(f, i * 4);
      const s = los ? 0.15 : 0.012;
      c.set([norm() * s, norm() * s, norm() * s], i * 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(c, 3));
    g.setAttribute('wer', new THREE.BufferAttribute(a, 4));
    g.setAttribute('fad', new THREE.BufferAttribute(b, 4));
    const PFAD = `uniform highp sampler2D pfad; vec4 stelle(int k,float u){ float x=clamp(u,0.,1.)*${STUECK - 1}.; int i=int(min(floor(x),${STUECK - 2}.)); return mix(texelFetch(pfad,ivec2(i,k),0),texelFetch(pfad,ivec2(i+1,k),0),x-float(i)); }`;
    api_stroeme(
      new THREE.Points(
        g,
        new THREE.ShaderMaterial({
          ...add,
          uniforms: u,
          vertexShader:
            `attribute vec4 wer,fad; varying vec3 f; uniform float stark[${STROEME}],reicht[${STROEME}],sZeig[${STROEME}]; uniform vec3 sFarbe[${STROEME}]; ${KOPF} ${PFAD} void main(){ int k=int(wer.x+.5); float st=stark[k]; if(st<.004){ f=vec3(0.); gl_Position=vec4(0.,0.,9.,1.); return; } float u=fract(wer.y+zeit*.020*wer.z); vec4 q=stelle(k,u); vec3 d=stelle(k,u+.012).xyz-stelle(k,u-.012).xyz; vec3 s=normalize(vec3(-d.z,1e-4,d.x)); float ln=u*22.; float w=(.10+.26*st)*(.55+.45*sin(3.14159*u)); float o=fad.x*(.55+.22*sin(ln*1.1+fad.z-zeit*.25))+.38*sin(ln*.8+fad.w*.35-zeit*.35)+.12*sin(ln*2.3+fad.z+zeit*.5), y=fad.y*.16+.30*sin(ln*.9+fad.x*1.6+zeit*.3); vec3 P=q.xyz+s*o*w+vec3(0.,y*w*.7,0.)+position*w*2.2;
      float g=smoothstep(0.,.10,u)*smoothstep(1.,.90,u)*smoothstep(-.02,.07,reicht[k]-u)*smoothstep(0.,.25,st-wer.w*.9+.12); float puls=.72+.55*pow(max(0.,sin(u*42.-zeit*1.6+fad.w*.4)),3.); f=mix(sFarbe[k],vec3(1.,.95,.88),.10+.25*sZeig[k])*(g*(.20+1.5*pow(wer.w*7.-floor(wer.w*7.),6.))*puls*(.50+.75*st)*(1.+.9*sZeig[k]))*weichDa(); vec4 e=viewMatrix*vec4(welt(P),1.); gl_Position=projectionMatrix*e; f*=smoothstep(.12,.6,-e.z); float S=.034; ${GROESSE} }`.replace(
              'void main',
              'float weichDa(){ return smoothstep(.45,1.,wachs); } void main',
            ),
          fragmentShader: PUNKT,
        }),
      ),
    );
    function api_stroeme(o) {
      neu(o, 3.4);
      o.userData.stroeme = true;
    }
  }

  // ---- a still sheet of water, where the description has one
  const see = neu(
    new THREE.Mesh(
      new THREE.CircleGeometry(10.2, 72).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
        uniforms: u,
        vertexShader: `varying vec2 p; varying vec3 w; uniform float wasser; ${KOPF} void main(){ p=position.xz; w=welt(vec3(p.x,wasser,p.y)); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
        fragmentShader: `precision highp float; varying vec2 p; varying vec3 w; uniform float wasser; uniform vec2 rahmen; uniform vec3 mond; ${KOPF} void main(){ float r=length(p), t=wasser-hoch(p), a=auf(r); vec2 q=p*3.1; vec2 n=vec2(sin(q.x*1.7+q.y+zeit*.8)+sin(q.y*2.9-zeit*1.1),cos(q.y*1.9-q.x*.6+zeit*.7)+cos(q.x*3.1+zeit))*.006; vec3 v=normalize(${AUGE}-w), N_=normalize(vec3(n.x,1.,n.y)); float fr=pow(1.-clamp(dot(v,N_),0.,1.),4.); float gl=pow(max(0.,dot(reflect(-v,N_),normalize(mond))),90.); float ufer=exp(-abs(t)*26.)*smoothstep(-.03,0.,t); float k=(smoothstep(0.,.02,t)*(.12+.20*clamp(t*.7,0.,1.)+.16*fr)+ufer*.35)*smoothstep(10.,8.6,r)*a; vec2 rd=smoothstep(rahmen+.15,rahmen-.5,abs(p)); k*=rd.x*rd.y; gl_FragColor=vec4(mix(vec3(.012,.055,.085),vec3(.16,.26,.36),fr)+vec3(1.,.95,.9)*gl*.25+vec3(.30,.75,.80)*ufer*.5,k); ${AUSGABE} }`,
      }),
    ),
    2.6,
  );

  // ---- the dial: time as an arc of light in front of the visitor, a bead to be drawn along it
  const du = { zeit: geteilt.zeit, da: { value: 0 }, t: { value: 0 }, n: { value: 2 }, nah: { value: 0 } },
    BOGEN = 0.52,
    WEIT = 0.92,
    dial = neu(
      new THREE.Mesh(
        (() => {
          const g = new THREE.PlaneGeometry(1, 1, 60, 1);
          const p = g.attributes.position;
          for (let i = 0; i < p.count; i++) {
            const x = p.getX(i) * 2,
              y = p.getY(i) * 0.16,
              w = x * BOGEN * 1.12;
            p.setXYZ(i, Math.sin(w) * WEIT, y * 0.55, -Math.cos(w) * WEIT - y * 0.83);
          }
          return g;
        })(),
        new THREE.ShaderMaterial({
          ...add,
          depthTest: false,
          side: THREE.DoubleSide,
          uniforms: du,
          vertexShader:
            'varying vec2 q; void main(){ q=vec2((uv.x-.5)*2.24,(uv.y-.5)*2.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader: `varying vec2 q; uniform float da,t,n,nah,zeit; void main(){ float x=q.x, y=q.y*.08, X=(x*.5+.5), in_=smoothstep(1.012,1.,abs(x)); float ds=x*${(BOGEN * WEIT).toFixed(4)}, bs=(t*2.-1.)*${(BOGEN * WEIT).toFixed(4)}; float linie=exp(-pow(y/.0016,2.))*in_*(X<t?.95:.32); float i=X*(n-1.), a=abs(i-floor(i+.5))/(n-1.)*${(2 * BOGEN * WEIT).toFixed(4)}; float viel=smoothstep(60.,30.,n); float kerbe=exp(-pow(a/.0013,2.))*smoothstep(.013,.009,abs(y))*in_*(X<t+.001?.9:.42)*viel; float d=length(vec2(ds-bs,y)); vec3 c=vec3(1.,.80,.52)*(linie+kerbe*.8)+vec3(1.,.90,.70)*(exp(-d*d*16000.)*2.6+exp(-d*36.)*(.22+.35*nah))+vec3(1.,.86,.62)*exp(-pow((d-.021)/.0018,2.))*(.35+.65*nah); gl_FragColor=vec4(c*da,1.); ${AUSGABE} }`,
        }),
      ),
      8.2,
    );
  // the ring that closes while something is held
  const hu = { da: { value: 0 }, k: { value: 0 } },
    ring = neu(
      new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.ShaderMaterial({
          ...add,
          depthTest: false,
          uniforms: hu,
          vertexShader: 'varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader: `varying vec2 q; uniform float da,k; void main(){ float r=length(q), w=atan(q.x,q.y)/6.28318; if(w<0.) w+=1.; float a=exp(-pow((r-.8)/.045,2.)); gl_FragColor=vec4(vec3(1.,.90,.70)*a*(.16+1.1*smoothstep(k+.006,k-.006,w))*da,1.); ${AUSGABE} }`,
        }),
      ),
      8.9,
    );
  const kopf = baueWorte(szene, 2.0, 0.24, 560, 8.4),
    uhrwort = baueWorte(szene, 0.9, 0.085, 760, 8.5),
    tafel = baueWorte(szene, 0.78, 0.56, 900, 8.8);
  dinge.push(kopf.m, uhrwort.m, tafel.m);

  // ---- what stands there now
  let roh = null,
    d = null,
    name = null,
    reihen = null,
    wuensche = new Map(),
    t = 0,
    tZiel = 0,
    offen = false,
    da = 0,
    wachsen = 0,
    zuletzt = 0,
    dreckig = true,
    formen = [],
    gitter = null,
    gJetzt = null,
    gVon = null,
    blende = 1,
    hJetzt = [],
    hVon = [],
    stark = [],
    reicht = [],
    schilder = [],
    wahl = null,
    zeigt = null,
    zeigUhr = 0,
    sagt = null,
    uhr = 0,
    spiel = false,
    linien = 0;
  const lage = { ort: new V(0, 1, -2.5), dreh: 0, gross: 0.15, zDreh: 0, zGross: 0.15, zOrt: new V(0, 1, -2.5), steht: false },
    fuss = new V(),
    _a = new V(),
    _b = new V(),
    _c = new V(),
    griffe = new Map(),
    gast_ = new V(),
    blick_ = new V(0, 0, -1);
  let gier = 0;
  const norm = (v) => (v === null || v === undefined ? 0 : ((v - d.height.zero) / d.height.span) * HOCH),
    wertVon = (y) => (y / HOCH) * d.height.span + d.height.zero;
  // the shape of a hill: its own window on the ground, highest point exactly 1, so that the top stands at the value
  const form = (h) => {
    const R = h.size * 1.75,
      i0 = Math.max(0, Math.floor((h.at[0] - R + L) / SCHRITT)),
      i1 = Math.min(N - 1, Math.ceil((h.at[0] + R + L) / SCHRITT)),
      j0 = Math.max(0, Math.floor((h.at[1] - R + L) / SCHRITT)),
      j1 = Math.min(N - 1, Math.ceil((h.at[1] + R + L) / SCHRITT)),
      b = i1 - i0 + 1,
      f = new Float32Array(b * (j1 - j0 + 1));
    let m = 0,
      wo = 0;
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const q = j * N + i,
          x = (-L + i * SCHRITT - h.at[0]) / h.size,
          z = (-L + j * SCHRITT - h.at[1]) / h.size,
          r2 = (x * x + z * z) * 2.1,
          k = weich(0, 1, (welle[q] - 0.34) / 0.62),
          e = Math.exp(-r2) * (0.22 + 0.78 * k * (0.75 + 0.25 * k)) * (1 - weich(1.4, 1.75, Math.hypot(x, z))),
          n = (j - j0) * b + i - i0;
        f[n] = e;
        if (e > m) {
          m = e;
          wo = n;
        }
      }
    for (let k = 0; k < f.length; k++) f[k] /= m;
    return { i0, j0, b, f, top: [-L + (i0 + (wo % b)) * SCHRITT, -L + (j0 + Math.floor(wo / b)) * SCHRITT] };
  };
  // for a ground of numbers: which four by four cells lie around every point. Smooth in between, but never above the highest or below the lowest neighbour
  const gitterFuer = (g) => {
    const [hx, hz] = half(g),
      l = [];
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const x = -L + i * SCHRITT,
          z = -L + j * SCHRITT,
          c = ((x / hx + 1) / 2) * (g.cols - 1),
          r = ((z / hz + 1) / 2) * (g.rows - 1),
          aus = (Math.max(-c, c - (g.cols - 1), 0) * 2 * hx) / (g.cols - 1),
          auz = (Math.max(-r, r - (g.rows - 1), 0) * 2 * hz) / (g.rows - 1),
          fern = Math.hypot(aus, auz);
        if (fern > 1.9) continue;
        const cc = klemm(c, 0, g.cols - 1),
          rr = klemm(r, 0, g.rows - 1),
          a = Math.min(g.cols - 2, Math.floor(cc)),
          b = Math.min(g.rows - 2, Math.floor(rr));
        l.push([j * N + i, a, b, cc - a, rr - b, (1 - weich(0, 1.9, fern)) * (1 - weich(9.4, 10.4, Math.hypot(x, z)))]);
      }
    const n = l.length,
      q = new Uint32Array(n),
      A = new Uint16Array(n),
      B = new Uint16Array(n),
      X = new Float32Array(n),
      Z = new Float32Array(n),
      W = new Float32Array(n);
    l.forEach((e, k) => {
      [q[k], A[k], B[k], X[k], Z[k], W[k]] = e;
    });
    return { n, q, A, B, X, Z, W };
  };
  const kub = (a, b, c, d, f) => b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  const fuelleGitter = () => {
    const g = d.grid,
      c = g.cols,
      r = g.rows,
      v = gJetzt,
      G = gitter;
    for (let k = 0; k < G.n; k++) {
      const a = G.A[k],
        b = G.B[k],
        x = G.X[k],
        z = G.Z[k],
        a0 = a ? a - 1 : 0,
        a2 = a + 1,
        a3 = a + 2 < c ? a + 2 : c - 1;
      const y = (j) => {
        const o = j * c;
        return kub(v[o + a0], v[o + a], v[o + a2], v[o + a3], x);
      };
      let h = kub(y(b ? b - 1 : 0), y(b), y(b + 1), y(b + 2 < r ? b + 2 : r - 1), z);
      const p = v[b * c + a],
        q = v[b * c + a2],
        s = v[(b + 1) * c + a],
        w = v[(b + 1) * c + a2],
        lo = Math.min(p, q, s, w),
        hi = Math.max(p, q, s, w);
      h = h < lo ? lo : h > hi ? hi : h;
      const i = G.q[k];
      hoehe[i] = grund[i] * (1 - G.W[k]) + h * G.W[k];
    }
  };
  // everything that follows from the values: height, light on the ground, the paths of the streams
  const rechne = () => {
    hoehe.set(grund);
    if (d.grid) fuelleGitter();
    formen.forEach((f, n) => {
      const v = hJetzt[n];
      if (Math.abs(v) < 1e-4) return;
      const zeilen = f.f.length / f.b;
      for (let j = 0; j < zeilen; j++) {
        const o = (f.j0 + j) * N + f.i0,
          s = j * f.b;
        for (let i = 0; i < f.b; i++) {
          const y = v * f.f[s + i],
            x = hoehe[o + i];
          if (v < 0) {
            hoehe[o + i] = x + y * (d.grid ? 0.5 : 1);
            continue;
          }
          if (y < 0.004) continue;
          const p = x > 0 ? x : 0,
            a = p * p,
            b = y * y;
          hoehe[o + i] = Math.sqrt(Math.sqrt(a * a + b * b));
        }
      }
    }); // neighbours lean on each other without lifting each other's top
    for (let i = 0; i < halb.length; i++) halb[i] = THREE.DataUtils.toHalfFloat(hoehe[i]);
    hBild.needsUpdate = true;
    pfadRechne();
    male();
  };
  const hoeheBei = (x, z) => {
    const a = klemm((x + L) / SCHRITT, 0, N - 1.001),
      b = klemm((z + L) / SCHRITT, 0, N - 1.001),
      i = Math.floor(a),
      j = Math.floor(b),
      f = a - i,
      g = b - j,
      q = j * N + i;
    return (hoehe[q] * (1 - f) + hoehe[q + 1] * f) * (1 - g) + (hoehe[q + N] * (1 - f) + hoehe[q + N + 1] * f) * g;
  };
  const pfadRechne = () =>
    d.streams.forEach((s, k) => {
      let P;
      if (s.path)
        P = s.path.map((p) => [
          p[0],
          p[2] !== undefined
            ? klemm(norm(p[2]), -4, 6)
            : d.water !== null
              ? Math.max(norm(d.water), 0) + 0.12
              : Math.max(0, hoeheBei(p[0], p[1])) + 0.35,
          p[1],
        ]);
      else {
        const M = s.through.map((id) => {
            const n = d.hills.findIndex((h) => h.id === id),
              [x, z] = formen[n].top;
            return [x, Math.max(0.05, hJetzt[n]) + 0.2, z];
          }),
          a = M[0],
          b = M.at(-1);
        let rx = b[0] - a[0],
          rz = b[2] - a[2];
        if (M.length < 2) {
          rx = -a[2] || 1;
          rz = a[0];
        }
        const l = Math.hypot(rx, rz) || 1;
        rx /= l;
        rz /= l;
        const raus = (p, w, q) => {
            const w1 = 3.4,
              w2 = 7.5;
            return [
              [p[0] + (rx + rz * q) * w * w1, p[1] + 0.35, p[2] + (rz - rx * q) * w * w1],
              [p[0] + (rx + rz * q * 1.4) * w * w2, p[1] + 1.35, p[2] + (rz - rx * q * 1.4) * w * w2],
            ];
          },
          q = (k % 2 ? 1 : -1) * 0.35;
        const v = raus(a, -1, q),
          n = raus(b, 1, -q);
        P = [v[1], v[0], ...M, ...n];
      }
      const n = P.length - 1,
        von = (i) => P[klemm(i, 0, n)];
      for (let i = 0; i < STUECK; i++) {
        const x = (i / (STUECK - 1)) * n,
          a = Math.min(n - 1, Math.floor(x)),
          f = x - a,
          p = [0, 1, 2].map((q) => kub(von(a - 1)[q], von(a)[q], von(a + 1)[q], von(a + 2)[q], f));
        if (!s.path)
          p[1] = Math.max(p[1], hoeheBei(klemm(p[0], -L, L), klemm(p[2], -L, L)) * (1 - weich(7, 10, Math.hypot(p[0], p[2]))) + 0.12);
        pfade.set([...p, 1], (k * STUECK + i) * 4);
      }
      if (k === d.streams.length - 1) pBild.needsUpdate = true;
    });
  const licht = new Float32Array(K * K * 3),
    fleck = (x, z, sig, f, k) => {
      const s = K / (2 * L),
        a = (x + L) * s - 0.5,
        b = (z + L) * s - 0.5,
        q = sig * s,
        w = Math.ceil(q * 2.4);
      for (let j = Math.max(0, Math.round(b) - w); j <= Math.min(K - 1, Math.round(b) + w); j++)
        for (let i = Math.max(0, Math.round(a) - w); i <= Math.min(K - 1, Math.round(a) + w); i++) {
          const e = Math.exp(-((i - a) ** 2 + (j - b) ** 2) / (2 * q * q)) * k,
            o = (j * K + i) * 3;
          licht[o] += f.r * e;
          licht[o + 1] += f.g * e;
          licht[o + 2] += f.b * e;
        }
    },
    ANNAHME = farbe('#ffd27a');
  const male = () => {
    licht.fill(0);
    d.streams.forEach((s, k) => {
      if (stark[k] < 0.02) return;
      const f = u.sFarbe.value[k];
      for (let i = 0; i < STUECK; i++) {
        const o = (k * STUECK + i) * 4,
          x = pfade[o],
          z = pfade[o + 2],
          e = i / (STUECK - 1);
        if (Math.hypot(x, z) > L + 1 || e > reicht[k] + 0.02) continue;
        fleck(x, z, 0.62, f, 0.16 * stark[k] * Math.min(1, e * 10, (1 - e) * 10));
      }
    });
    if (reihen)
      reihen.touched.forEach((ja, n) => {
        if (ja || wuensche.has(d.hills[n].id))
          fleck(...d.hills[n].at, d.hills[n].size * 0.62, ANNAHME, wuensche.has(d.hills[n].id) ? 0.55 : 0.26);
      });
    for (let i = 0; i < K * K; i++) {
      for (let q = 0; q < 3; q++) farben[i * 4 + q] = Math.min(255, Math.sqrt(Math.max(0, licht[i * 3 + q]) / 2.6) * 255);
      farben[i * 4 + 3] = 255;
    }
    tBild.needsUpdate = true;
  };

  // ---- words at the things
  const SCHILD = { px: 45, h: 0.16 },
    brauche = (n) => {
      while (schilder.length < n) {
        const w = baueWorte(szene, 1.0, SCHILD.h, 700, 8.3);
        w.da = 0;
        schilder.push(w);
        dinge.push(w.m);
      }
    };
  const dingeListe = () => [
    ...d.hills.map((h, n) => ({ art: 'hill', id: h.id, d: h, n })),
    ...d.marks.map((m, n) => ({ art: 'mark', id: m.id, d: m, n })),
    ...d.streams.map((s, n) => ({ art: 'stream', id: s.id, d: s, n })),
  ];
  let liste = [];
  const ortVon = (x, o) => {
    if (x.art === 'hill') {
      const [a, b] = formen[x.n].top;
      return o.set(a, Math.max(hJetzt[x.n], hoeheBei(a, b)), b);
    }
    if (x.art === 'mark') return o.set(x.d.at[0], hoeheBei(...x.d.at) + 0.1, x.d.at[1]);
    if (x.art === 'cell') {
      const [a, b] = place(d.grid, x.c, x.r);
      return o.set(a, hoeheBei(a, b), b);
    }
    let b = 0,
      w = 1e9;
    const bis = Math.max(0.12, Math.min(0.9, reicht[x.n]));
    for (let i = Math.round(STUECK * 0.2); i < STUECK * bis; i++) {
      const q = (x.n * STUECK + i) * 4,
        r = Math.hypot(pfade[q], pfade[q + 2]) + Math.abs(i / STUECK - 0.42) * 4;
      if (r < w) {
        w = r;
        b = q;
      }
    }
    return o.set(pfade[b], pfade[b + 1] + 0.2, pfade[b + 2]);
  };
  const inWelt = (p, o) => {
      const c = Math.cos(lage.dreh),
        s = Math.sin(lage.dreh),
        x = p.x,
        y = p.y,
        z = p.z,
        g = lage.gross;
      return o.set(lage.ort.x + (c * x + s * z) * g, lage.ort.y + y * g, lage.ort.z + (c * z - s * x) * g);
    },
    inLand = (p, o) => {
      const c = Math.cos(lage.dreh),
        s = Math.sin(lage.dreh),
        x = (p.x - lage.ort.x) / lage.gross,
        y = (p.y - lage.ort.y) / lage.gross,
        z = (p.z - lage.ort.z) / lage.gross;
      return o.set(c * x - s * z, y, c * z + s * x);
    },
    richtLand = (r, o) => {
      const c = Math.cos(lage.dreh),
        s = Math.sin(lage.dreh),
        x = r.x,
        z = r.z;
      return o.set(c * x - s * z, r.y, c * z + s * x);
    };
  const schrittName = () => (d.time ? d.time.steps[klemm(Math.round(t), 0, d.time.steps.length - 1)] : '');
  const jetzt = (x) =>
    x.art === 'hill'
      ? between(reihen.hills[x.n], t)
      : x.art === 'cell'
        ? between(
            d.grid.values.length > 1 ? d.grid.values.map((v) => v[x.r * d.grid.cols + x.c]) : [d.grid.values[0][x.r * d.grid.cols + x.c]],
            d.grid.values.length > 1 ? t : 0,
          )
        : x.art === 'mark' && x.d.cell
          ? jetzt({ art: 'cell', c: x.d.cell[0], r: x.d.cell[1] })
          : null;
  // is what stands here now something else than what the data say?
  const weicht = (x) =>
    (wuensche.has(x.id) || reihen.touched[x.n]) &&
    Math.abs(between(reihen.hills[x.n], t) - (between(d.hills[x.n].value, t) ?? 0)) > d.height.span * 0.004;
  const achse = (a, i, n) =>
    `${a.name ? a.name + ': ' : ''}${a.labels ? a.labels[i] : +(a.from + ((a.to - a.from) * i) / (n - 1)).toPrecision(3) + (a.unit ? ' ' + a.unit : '')}`;
  const nenne = (x) => (x.art === 'cell' ? [achse(d.grid.x, x.c, d.grid.cols), achse(d.grid.y, x.r, d.grid.rows)].join('  ·  ') : x.d.name);

  // ---- in and out
  const sende = (x) => {
    if (!server || !quelle) return Promise.resolve(null);
    return fetch('./landschaft', { method: 'POST', body: JSON.stringify(x) })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  };
  const setzeZeit = (x, sofort) => {
    if (!d?.time) return;
    tZiel = klemm(x, 0, d.time.steps.length - 1);
    if (sofort) t = tZiel;
  };
  function baue(erste) {
    formen = d.hills.map(form);
    gitter = d.grid ? gitterFuer(d.grid) : null;
    u.linie.value = (d.height.line / d.height.span) * HOCH;
    u.null_.value = 0;
    u.kontrast.value = d.grid ? 0.8 : 1;
    u.wasser.value = d.water === null ? -9 : norm(d.water);
    u.rahmen.value.set(...(d.grid ? half(d.grid) : [L, L]));
    see.userData.weg = d.water === null;
    d.streams.forEach((s, k) => u.sFarbe.value[k].set(s.color));
    liste = dingeListe();
    brauche(liste.length);
    if (d.grid) {
      const g = d.grid,
        a = new Float32Array(g.cols * g.rows * 2);
      for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) a.set(place(g, c, r), (r * g.cols + c) * 2);
      einzeln.geometry.dispose();
      einzeln.geometry = new THREE.BufferGeometry();
      einzeln.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(g.cols * g.rows * 3), 3));
      einzeln.geometry.setAttribute('wo', new THREE.BufferAttribute(a, 2));
      einzeln.material.uniforms.eng.value = klemm((13.2 / Math.max(g.cols, g.rows)) * 0.3, 0.03, 0.16);
    }
    einzeln.userData.weg = !d.grid?.lights;
    einzeln.material.uniforms.da.value = 1;
    kopf.schreibe([
      { text: d.title, px: 46, dick: 600 },
      {
        text: d.real ? T('Quelle: {0}', d.source) : T('Beispiel, nicht gemessen: {0}', d.source),
        px: 25,
        zeilen: 2,
        farbe: d.real ? '#d9d5e6' : '#ffd9a0',
        luft: 6,
      },
    ]);
    reihen = series(d, wuensche);
  }
  const ziele = () => {
    const g = d.grid,
      T_ = d.time ? t : 0;
    hZiel = d.hills.map((h, n) => norm(between(reihen.hills[n], T_)));
    sZiel = d.streams.map((s) => between(s.value, T_));
    rZiel = d.streams.map((s) => (s.reach ? between(s.reach, T_) : 1));
  };
  let hZiel = [],
    sZiel = [],
    rZiel = [];
  const gitterZiel = (i, T_) => {
    const g = d.grid.values;
    if (g.length < 2) return norm(g[0][i]);
    const a = Math.floor(T_),
      b = Math.min(g.length - 1, a + 1),
      x = g[a][i] ?? d.height.zero,
      y = g[b][i] ?? d.height.zero;
    return norm(x + (y - x) * (T_ - a));
  };
  // (what was assumed there before comes back with it)
  // a new description, or the changed one: what is the same stays, the rest moves from where it stands
  const nimm = (neuRoh, { id = null, zeit = null } = {}) => {
    const { d: n, notes } = check(inLanguage(neuRoh, sprache)),
      gleich = offen && d && id === name,
      alt = d,
      altH = new Map(alt?.hills.map((h, i) => [h.id, hJetzt[i]]) ?? []),
      altS = new Map(alt?.streams.map((s, i) => [s.id, [stark[i], reicht[i]]]) ?? []);
    if (!griffe.size || !gleich) {
      wuensche.clear();
      for (const [k, a] of n.assumed) wuensche.set(k, a);
    }
    roh = neuRoh;
    d = n;
    name = id;
    const halten = gleich && alt.time && d.time && alt.time.steps.join() === d.time.steps.join();
    if (d.time) setzeZeit(zeit ?? (halten ? tZiel : d.time.at), !halten);
    else t = tZiel = 0;
    const gAlt = gleich && gJetzt && d.grid && alt.grid?.cols === d.grid.cols && alt.grid?.rows === d.grid.rows ? gJetzt : null;
    baue();
    ziele();
    hJetzt = d.hills.map((h, i) => altH.get(h.id) ?? (gleich ? 0 : hZiel[i]));
    stark = d.streams.map((s, i) => altS.get(s.id)?.[0] ?? (gleich ? 0 : sZiel[i]));
    reicht = d.streams.map((s, i) => altS.get(s.id)?.[1] ?? (gleich ? 0 : rZiel[i]));
    if (d.grid) {
      gJetzt = gAlt ?? new Float32Array(d.grid.cols * d.grid.rows);
      if (!gAlt) for (let i = 0; i < gJetzt.length; i++) gJetzt[i] = gitterZiel(i, d.time ? t : 0);
      gVon = gJetzt.slice();
      blende = gAlt ? 0 : 1;
    } else gJetzt = gVon = null;
    if (wahl && !liste.some((x) => x.id === wahl.id)) wahl = null;
    else if (wahl && wahl.art !== 'cell') wahl = liste.find((x) => x.id === wahl.id) ?? null;
    if (!gleich) {
      wahl = null;
      sagt = null;
    }
    zeigt = null;
    for (const [k, g] of griffe)
      if (g.x) {
        const x = gleich
          ? g.x.art === 'cell'
            ? d.grid && g.x.c < d.grid.cols && g.x.r < d.grid.rows
              ? g.x
              : null
            : liste.find((y) => y.id === g.x.id && y.art === g.x.art)
          : null;
        if (x) g.x = x;
        else griffe.delete(k);
      }
    if (wahl?.art === 'cell' && !d.grid) wahl = null;
    dreckig = true;
    if (!offen || !gleich) {
      offen = true;
      if (!gleich) {
        wachsen = 0;
      }
      lage.steht = lage.steht && !!alt && da > 0.1;
      api.aufWechsel?.(true);
      klang?.auf?.();
    }
    return notes;
  };
  const schliesse = (vonHier) => {
    if (!offen) return false;
    offen = false;
    wahl = zeigt = sagt = null;
    griffe.clear();
    spiel = false;
    if (vonHier) sende({ close: true });
    api.aufWechsel?.(false);
    return true;
  };
  const rohSchritt = () => (d.time ? String(roh.time.steps[klemm(Math.round(t), 0, d.time.steps.length - 1)]) : null),
    merke = (id, wert) => {
      roh = assume(roh, id, wert, rohSchritt());
    }; // the words of the description itself, whatever language is shown
  const annahme = (id, wert, melden = true) => {
    const n = d.hills.findIndex((h) => h.id === id);
    if (n < 0) return false;
    if (wert === null) wuensche.delete(id);
    else wuensche.set(id, { value: wert, step: d.time ? Math.round(t) : 0 });
    if (melden) merke(id, wert);
    reihen = series(d, wuensche);
    dreckig = true;
    if (melden) sende({ assume: id, value: wert, step: rohSchritt() });
    return true;
  };
  // the visitor asks about one thing: the AI gets its name, its value and the step, and answers there with sage()
  const frage = async (x, satz = '') => {
    const w = x && jetzt(x),
      r = await sende({ ask: x?.id ?? null, ...(x?.art === 'cell' ? { cell: [x.c, x.r] } : {}), text: satz.slice(0, 300) });
    sagt = {
      text: !r
        ? T('Hier hört gerade keine KI zu. Im Raum mit deinem Agenten kommt die Antwort an diese Stelle.')
        : r.listens
          ? T('Gefragt. Die Antwort kommt hierher.')
          : T('Notiert. Gerade hört keine KI zu, sie liest es beim nächsten Mal.'),
      id: x?.id ?? null,
      zelle: x?.art === 'cell' ? x : null,
      uhr: 0,
      klein: true,
    };
    return r;
  };
  const finde = (s) => {
    const g = String(s).toLowerCase().trim();
    return (
      liste.find((x) => x.id === g || x.d.name.toLowerCase() === g || x.d.also.toLowerCase() === g) ??
      liste.find((x) => g.length > 2 && (x.d.name.toLowerCase().includes(g) || x.d.also.toLowerCase().includes(g))) ??
      null
    );
  };
  const schau = (id) => {
    const x = typeof id === 'string' ? finde(id) : id;
    if (!x) return false;
    ortVon(x, _a);
    const a = Math.atan2(_a.x, _a.z),
      hin = Math.atan2(gast_.x - lage.ort.x, gast_.z - lage.ort.z);
    lage.zDreh = lage.dreh + Math.atan2(Math.sin(hin - a - lage.dreh), Math.cos(hin - a - lage.dreh)) * 0.8;
    u.puls.value.set(_a.x, _a.z, 0, 1);
    wahl = x;
    return true;
  };
  // a few plain sentences the landscape understands by itself, in both languages and without any AI. Returns true when it did something
  const satz = (s) => {
    if (!d) return false;
    const w = String(s)
      .toLowerCase()
      .replace(/[.!?]+$/, '')
      .trim();
    let m;
    if (/^(zurück(setzen)?|reset|clear|ohne annahmen?|alles zurück|undo)$/.test(w)) {
      for (const k of [...wuensche.keys()]) annahme(k, null, false);
      merke(null);
      reihen = series(d, wuensche);
      wahl = null;
      dreckig = true;
      sende({ assume: null });
      return true;
    }
    if (d.time) {
      if (/^(abspielen|play|zeit läuft|let time run|run)$/.test(w)) {
        if (tZiel >= d.time.steps.length - 1) setzeZeit(0);
        spiel = true;
        return true;
      }
      if (/^(halt|stop(p)?|pause)$/.test(w)) {
        spiel = false;
        return true;
      }
      const gl = (x) => x.toLowerCase(),
        i = d.time.steps.findIndex(
          (x) =>
            w === gl(x) ||
            w === gl(`${d.time.name} ${x}`) ||
            (new RegExp(`^(?:jahr|year|schritt|step|zeig(?:e)?(?: mir)?(?: das)? jahr|show(?: me)? year|go to(?: year)?)\\s+`).test(w) &&
              w.replace(/^.*\s/, '') === gl(x)),
        );
      if (i >= 0) {
        spiel = false;
        setzeZeit(i);
        return true;
      }
    }
    if (
      (m =
        /^(?:was wäre,? wenn |what if |setz(?:e)? |set |assume |heb(?:e)? |raise |put )?(.+?)\s+(?:auf|to|at|=|wäre|were|was|bei)\s*(-?\d+(?:[.,]\d+)?)\s*(?:%|wäre|prozent|percent)?$/.exec(
          w,
        ))
    ) {
      const x = finde(m[1].replace(/^(the|den|die|das|der) /, ''));
      if (x?.art === 'hill') {
        annahme(x.id, Number(m[2].replace(',', '.')));
        wahl = x;
        schau(x);
        return true;
      }
    }
    if (
      (m = /^(?:zeig(?:e)?(?: mir)?|show(?: me)?|schau auf|look at|wo ist|where is|geh zu|go to)\s+(?:the |den |die |das |der )?(.+)$/.exec(
        w,
      )) ||
      finde(w)
    ) {
      const x = finde(m ? m[1] : w);
      if (x) return schau(x);
    }
    return false;
  };

  // ---- reaching into it. Ray against the ground, in the units of the landscape
  const strahl = (z, land) => {
    inLand(z.ort, _a);
    richtLand(z.richt, _b);
    let s = 0;
    const g = lage.gross;
    for (let k = 0; k < 150; k++) {
      const x = _a.x + _b.x * s,
        y = _a.y + _b.y * s,
        q = _a.z + _b.z * s,
        r = Math.hypot(x, q),
        b = r < 10.2 ? hoeheBei(x, q) : -1.5,
        h = y - b;
      if (h < 0.02 && r < 10.2) return land.set(x, y, q) && s * g;
      if (_b.y >= 0 && y > HOCH + 1.5) return null;
      if (r > 12 && x * _b.x + q * _b.z > 0) return null;
      if (y < -4) return null;
      s += Math.max(0.03, Math.abs(h) * 0.38);
    }
    return null;
  };
  const trifft = (z) => {
    const land = new V(),
      weit = strahl(z, land);
    let b = null,
      m = 1e9;
    for (const x of liste) {
      if (x.art === 'stream') {
        if (stark[x.n] < 0.05) continue;
        for (let i = 2; i < STUECK * Math.min(0.98, reicht[x.n]); i++) {
          const q = (x.n * STUECK + i) * 4;
          if (Math.hypot(pfade[q], pfade[q + 2]) > 10) continue;
          inWelt(_c.set(pfade[q], pfade[q + 1], pfade[q + 2]), _c).sub(z.ort);
          const s = _c.dot(z.richt);
          if (s < 0.05 || (weit !== null && s > weit + 0.02)) continue;
          const w = _c.addScaledVector(z.richt, -s).length() / s;
          if (w < 0.028 && w + 0.03 < m) {
            m = w + 0.03;
            b = { x, weit: s };
          }
        }
        continue;
      }
      inWelt(ortVon(x, _c), _c).sub(z.ort);
      const s = _c.dot(z.richt);
      if (s < 0.05) continue;
      const w = _c.addScaledVector(z.richt, -s).length() / s,
        nahe = 0.034 + ((0.25 * lage.gross) / s) * (x.art === 'hill' ? x.d.size : 0.8);
      if (w < nahe && (w / nahe) * 0.05 < m) {
        m = (w / nahe) * 0.05;
        b = { x, weit: s };
      }
    }
    if (weit !== null) {
      const h = d.hills.length
        ? liste
            .filter((x) => x.art === 'hill')
            .map((x) => ({ x, w: Math.hypot(land.x - x.d.at[0], land.z - x.d.at[1]) / x.d.size }))
            .sort((a, b) => a.w - b.w)[0]
        : null;
      if (!b && h && h.w < 0.95) b = { x: h.x, weit };
      if (!b && d.grid) {
        const c = cellAt(d.grid, land.x, land.z);
        if (c) b = { x: { art: 'cell', id: null, c: c[0], r: c[1], d: { name: '' } }, weit };
      }
      return { ...(b ?? { x: null }), weit: b ? Math.min(b.weit, weit) : weit, land };
    }
    return b ? { ...b, land: null } : null;
  };
  const aufBogen = (z) => {
    if (!d?.time || da < 0.5) return null;
    _a.copy(z.ort).sub(dial.position);
    const c = Math.cos(-dial.rotation.y),
      s = Math.sin(-dial.rotation.y),
      ox = c * _a.x + s * _a.z,
      oz = c * _a.z - s * _a.x,
      rx = c * z.richt.x + s * z.richt.z,
      rz = c * z.richt.z - s * z.richt.x;
    let best = null,
      m = 1e9;
    for (let i = 0; i <= 80; i++) {
      const w = (i / 40 - 1) * BOGEN,
        px = Math.sin(w) * WEIT - ox,
        py = -_a.y,
        pz = -Math.cos(w) * WEIT - oz,
        k = px * rx + py * z.richt.y + pz * rz;
      if (k < 0.03) continue;
      const e = Math.hypot(px - rx * k, py - z.richt.y * k, pz - rz * k);
      if (e < m) {
        m = e;
        best = { t: i / 80, weit: k, ab: e };
      }
    }
    return best;
  };
  const gleich = (a, b) => a === b || (!!a && !!b && a.art === b.art && a.id === b.id && a.c === b.c && a.r === b.r);
  let zoom = 0;
  const amRad = (e) => {
    if (offen && !api.radAus) zoom -= e.deltaY * 0.0011;
  };
  addEventListener('wheel', amRad, { passive: true });

  const api = {
    nimm,
    ziele: () =>
      offen && da > 0.5
        ? liste
            .filter((x) => x.id && x.d.name)
            .map((x) => ({
              id: x.id,
              name: x.d.name,
              wo: (v) => inWelt(ortVon(x, _a), v),
              ...(wahl && x.id === wahl.id ? { jetzt: true } : {}),
            }))
        : [],
    sage: (text, id = null) => {
      const x = id ? finde(id) : wahl;
      if (x) wahl = x;
      sagt = { text: String(text).slice(0, 400), id: x?.id ?? null, zelle: x?.art === 'cell' ? x : null, uhr: 0 };
      klang?.ton?.(67, 0.035, 0);
    },
    schau,
    satz,
    annahme,
    zeit: (x, sofort) => {
      spiel = false;
      setzeZeit(x, sofort);
    },
    zu: () => schliesse(true),
    frage,
    aendere: (p) => nimm(change(roh, p), { id: name }),
    aufWechsel: null,
    aufOeffne: null,
    radAus: false,
    lage,
    get offen() {
      return offen;
    },
    get daten() {
      return d;
    },
    get name() {
      return name;
    },
    get t() {
      return t;
    },
    get wahl() {
      return wahl;
    },
    get annahmen() {
      return wuensche;
    },
    get sagt() {
      return sagt;
    },
    get dinge() {
      return liste;
    },
    get spielt() {
      return spiel;
    },
    hoeheBei,
    wertBei: (id) => {
      const x = finde(id);
      return x && jetzt(x);
    },
    gross: (x) => {
      lage.zGross = klemm(x, 0.05, 8);
    },
    // where a thing stands in the room, for tests and for a being that points at it
    wo: (id, o = new V()) => {
      const x = finde(id);
      return x ? inWelt(ortVon(x, o), o) : null;
    },
    wohinZeit: (i, o = new V()) => {
      const w = ((i / ((d.time?.steps.length ?? 2) - 1)) * 2 - 1) * BOGEN;
      return o
        .set(Math.sin(w) * WEIT, 0, -Math.cos(w) * WEIT)
        .applyAxisAngle(new V(0, 1, 0), dial.rotation.y)
        .add(dial.position);
    },
    haelt: (z) => griffe.has(z.seite),
    // where the being waits while a landscape stands there: beside it, never in front of it
    neben: (gestalt, o) => {
      const x = { orb: 0.3, galaxie: 0.75, schwarm: 1.0 }[gestalt];
      if (!offen || !lage.steht || x === undefined || lage.gross > 0.28 || lage.ort.distanceTo(gast_) > 5) return null;
      const g = Math.atan2(lage.ort.x - gast_.x, lage.ort.z - gast_.z),
        w = 9.6 * lage.gross + x;
      return o.set(lage.ort.x - Math.cos(g) * w, lage.ort.y + 0.45, lage.ort.z + Math.sin(g) * w);
    },
    // one pointer, once per picture. Returns { weit } when it is used up here, otherwise null
    //   point: name and value · short: what stands behind it, again: go in · hold still for a second: ask the AI · pull a hill up or down: an assumption · pull sideways: turn · both hands: larger, smaller, move
    bediene(z, dt, { puls = () => {} } = {}) {
      if (!offen || da < 0.3 || !d) {
        griffe.delete(z.seite);
        return null;
      }
      let g = griffe.get(z.seite);
      if (!z.da) {
        griffe.delete(z.seite);
        return null;
      }
      const start = z.start || z.fasstStart,
        haelt = g && (g.fass ? z.fasst : z.druck);
      if (g && haelt) {
        g.t += dt;
        const andere = [...griffe.values()].find((x) => x !== g && x.z.da);
        if (andere && z.seite !== 'maus') {
          g.zwei = andere.zwei = true;
          if (z.seite === 'right') {
            const a = z.ort,
              b = andere.z.ort,
              w = Math.max(0.04, a.distanceTo(b)),
              mx = (a.x + b.x) / 2,
              my = (a.y + b.y) / 2,
              mz = (a.z + b.z) / 2,
              r = Math.atan2(a.x - b.x, a.z - b.z);
            if (!g.paar) g.paar = { w, r, gross: lage.zGross, dreh: lage.zDreh, m: [mx, my, mz], ort: lage.zOrt.clone() };
            else {
              const p = g.paar;
              lage.zGross = klemm(p.gross * (w / p.w) ** 1.6, 0.05, 8);
              lage.zDreh = p.dreh + Math.atan2(Math.sin(r - p.r), Math.cos(r - p.r));
              const k = Math.max(1, lage.zGross / 0.15);
              lage.zOrt.copy(p.ort).add(_a.set(mx - p.m[0], my - p.m[1], mz - p.m[2]).multiplyScalar(1.6 * Math.min(k, 6)));
            }
          }
          return { weit: g.weit };
        }
        g.paar = null;
        if (g.zwei) return { weit: g.weit };
        if (g.art === 'zeit') {
          const b = aufBogen(z);
          if (b) {
            const vor = Math.round(tZiel);
            setzeZeit(b.t * (d.time.steps.length - 1));
            if (Math.round(tZiel) !== vor) {
              puls(z, 0.18, 10);
              klang?.tipp?.();
            }
            g.weit = b.weit;
          }
          return { weit: g.weit };
        }
        const w = Math.atan2(z.richt.x, z.richt.z),
          n = Math.asin(klemm(z.richt.y, -1, 1)),
          dw = Math.atan2(Math.sin(w - g.w), Math.cos(w - g.w)),
          dn = n - g.n;
        if (!g.weg && Math.hypot(dw, dn) > 0.03) {
          g.weg = g.x?.art === 'hill' && Math.abs(dn) > Math.abs(dw) * 1.15 ? 'zieh' : 'dreh';
          g.w = w;
          g.n = n;
          if (g.weg === 'zieh') {
            g.von = jetzt(g.x) ?? d.height.zero;
            wahl = g.x;
          }
          puls(z, 0.3, 20);
        } else if (g.weg === 'dreh') {
          lage.zDreh += dw * (lage.gross > 0.6 ? 1.0 : 2.4);
          if (z.seite !== 'maus' && lage.gross < 0.6) lage.zOrt.y += dn * 1.1;
          g.w = w;
          g.n = n;
        } else if (g.weg === 'zieh') {
          const y = Math.tan(klemm(n, -1.3, 1.3)) - Math.tan(klemm(g.n, -1.3, 1.3));
          let v = g.von + ((y * g.fern) / lage.gross / HOCH) * d.height.span;
          v = klemm(v, Math.min(d.height.lo, d.height.zero), d.height.zero + d.height.span * 1.25);
          const s = d.height.line / 5;
          v = Math.round(v / s) * s;
          if (v !== g.wert) {
            g.wert = v;
            annahme(g.x.id, v, false);
          }
        } else if (g.x && (g.x.art !== 'cell') | (g.x?.art === 'cell') && g.t > 0 && !g.gefragt) {
          const k = klemm((g.t - 0.22) / (HALT - 0.22));
          g.k = k;
          if (k >= 1) {
            g.gefragt = true;
            g.k = 0;
            wahl = g.x;
            puls(z, 0.8, 70);
            klang?.waehlt?.();
            frage(g.x);
          }
        }
        return { weit: g.weit };
      }
      if (g) {
        griffe.delete(z.seite);
        if (g.weg === 'zieh') {
          klang?.waehlt?.();
          if (g.wert !== undefined) {
            merke(g.x.id, g.wert);
            sende({ assume: g.x.id, value: g.wert, step: rohSchritt() });
          }
        } else if (!g.weg && !g.zwei && !g.gefragt && g.t < 0.45 && g.art === 'ding') {
          if (g.x && gleich(g.x, wahl)) {
            if (g.x.d.opens) {
              sende({ open: g.x.d.opens });
              api.aufOeffne?.(g.x.d.opens);
            } else wahl = null;
          } else wahl = g.x;
          sagt = null;
          klang?.waehlt?.();
          puls(z, 0.5, 30);
        }
        return { weit: g.weit };
      }
      const b = aufBogen(z);
      if (b && b.ab < 0.035 + (z.seite === 'maus' ? 0.012 : 0)) {
        du.nah.soll = 1;
        if (start) {
          spiel = false;
          griffe.set(z.seite, { z, art: 'zeit', t: 0, fass: !z.start, weit: b.weit });
          setzeZeit(b.t * (d.time.steps.length - 1));
          puls(z, 0.4, 20);
        }
        return { weit: b.weit };
      }
      const q = trifft(z);
      if (!q) return null;
      if (q.x) {
        if (!gleich(q.x, zeigt)) {
          puls(z, 0.1, 8);
          if (q.x.art !== 'cell') klang?.tipp?.();
        }
        zeigt = q.x;
        zeigUhr = 0.22;
      }
      if (start)
        griffe.set(z.seite, {
          z,
          art: 'ding',
          x: q.x,
          t: 0,
          k: 0,
          fass: !z.start,
          weit: q.weit,
          fern: q.weit * Math.hypot(z.richt.x, z.richt.z),
          w: Math.atan2(z.richt.x, z.richt.z),
          n: Math.asin(klemm(z.richt.y, -1, 1)),
        });
      return { weit: q.weit };
    },

    bild(dt, gast, blick, { boden: fussY = 0, vr = false, darf = true, warte = false, stick = 0, fest = null } = {}) {
      if (warte && offen && !lage.steht) {
        geteilt.ruhe.value = 1;
        for (const o of dinge) o.visible = false;
        return;
      } // on a journey it waits with growing until the visitor has arrived
      gast_.copy(gast);
      if (Math.hypot(blick.x, blick.z) > 0.2) blick_.set(blick.x, 0, blick.z).normalize();
      da = klemm(da + (offen && darf ? dt / 0.7 : -dt / 0.8));
      if (!d || (da <= 0 && !(offen && darf))) {
        if (d) geteilt.ruhe.value = 1;
        for (const o of dinge) o.visible = false;
        if (!offen && d && da <= 0) {
          d = null;
        }
        return;
      }
      uhr += dt;
      geteilt.ruhe.value = 1 - 0.62 * weich(0, 1, da);
      // where it stands: in front of the visitor, low enough to look down on it, near enough to reach the rim
      if (!lage.steht) {
        lage.steht = true;
        gier = Math.atan2(-blick_.x, -blick_.z);
        lage.gross = lage.zGross = fest?.gross ?? 0.15;
        lage.zOrt.set(gast.x + blick_.x * 2.45, gast.y - 0.82, gast.z + blick_.z * 2.45);
        if (fest?.ort) lage.zOrt.copy(fest.ort);
        lage.ort.copy(lage.zOrt);
        lage.dreh = lage.zDreh = (fest?.dreh ?? 0) + gier;
      }
      if (zoom && !griffe.size) {
        lage.zGross = klemm(lage.zGross * Math.exp(zoom), 0.05, 8);
      }
      zoom = 0;
      lage.zOrt.y = klemm(lage.zOrt.y, fussY - 0.4, gast.y + 1);
      const vorher = lage.gross;
      lage.gross = zu(lage.gross, lage.zGross, dt, 9);
      lage.dreh = zu(lage.dreh, lage.zDreh, dt, griffe.size ? 16 : 5);
      lage.ort.lerp(lage.zOrt, 1 - Math.exp(-dt * 10));
      wachsen = klemm(wachsen + (offen ? dt / 3.6 : -dt / 1.1), 0, 1);
      u.wachs.value = weich(0, 1, wachsen) * weich(0, 0.9, da);
      u.lage.value.set(lage.ort.x, lage.ort.y, lage.ort.z, 0);
      u.gross.value = lage.gross;
      u.dreh.value.set(Math.cos(lage.dreh), Math.sin(lage.dreh));
      // time
      if (d.time) {
        if (spiel) {
          const e = d.time.steps.length - 1;
          setzeZeit(tZiel + dt * Math.max(0.7, e / 12));
          if (tZiel >= e) spiel = false;
        }
        if (Math.abs(stick) > 0.5 && zeigt) {
          spiel = false;
          setzeZeit(tZiel + dt * Math.sign(stick) * Math.max(1.6, d.time.steps.length / 5));
        }
        const alt = t;
        t = Math.abs(tZiel - t) < 0.002 ? tZiel : zu(t, tZiel, dt, 7);
        if (!griffe.size && !spiel && Math.abs(stick) <= 0.5 && Math.abs(tZiel - Math.round(tZiel)) > 0.001)
          tZiel = Math.abs(tZiel - Math.round(tZiel)) < 0.02 ? Math.round(tZiel) : zu(tZiel, Math.round(tZiel), dt, 6);
        if (alt !== t) dreckig = true;
      }
      // everything moves to where it belongs
      if (dreckig) {
        ziele();
        let ruhig = true;
        const nah = (a, b, tempo) => {
          const x = zu(a, b, dt, tempo);
          if (Math.abs(b - x) > 0.0008) {
            ruhig = false;
            return x;
          }
          return b;
        };
        hJetzt = hJetzt.map((v, i) => nah(v, hZiel[i], griffe.size ? 14 : 4.5));
        stark = stark.map((v, i) => nah(v, sZiel[i], 4));
        reicht = reicht.map((v, i) => nah(v, rZiel[i], 3.5));
        if (d.grid) {
          const T_ = d.time ? t : 0;
          if (blende < 1) {
            blende = Math.min(1, blende + dt / 2.4);
            const c = d.grid.cols,
              r = d.grid.rows;
            for (let i = 0; i < gJetzt.length; i++) {
              const k = weich(0, 1, (blende * 1.45 - (i % c) / c) / 0.45);
              gJetzt[i] = gVon[i] + (gitterZiel(i, T_) - gVon[i]) * k;
            }
            if (blende < 1) ruhig = false;
          } else for (let i = 0; i < gJetzt.length; i++) gJetzt[i] = gitterZiel(i, T_);
        } // a changed ground runs across like a front
        rechne();
        if (ruhig && t === tZiel) dreckig = false;
      }
      for (let k = 0; k < STROEME; k++) {
        u.stark.value[k] = k < stark.length ? stark[k] : 0;
        u.reicht.value[k] = reicht[k] ?? 0;
        u.sZeig.value[k] = zu(
          u.sZeig.value[k],
          (zeigt?.art === 'stream' && zeigt.n === k) || (wahl?.art === 'stream' && wahl.n === k) ? 1 : 0,
          dt,
          9,
        );
      }
      // what is pointed at
      if ((zeigUhr -= dt) < 0 && ![...griffe.values()].some((g) => g.art === 'ding')) zeigt = null;
      const x = zeigt ?? wahl,
        zz = u.zeig.value;
      if (x && x.art !== 'stream') {
        ortVon(x, _a);
        const mitte = x.art === 'hill' ? _b.set(x.d.at[0], 0, x.d.at[1]) : _a;
        const r = x.art === 'hill' ? x.d.size * 0.95 : d.grid ? (13.2 / d.grid.cols) * 0.6 : 0.5;
        if (zz.w < 0.05) zz.set(mitte.x, mitte.z, r, zz.w);
        else {
          zz.x = zu(zz.x, mitte.x, dt, 14);
          zz.y = zu(zz.y, mitte.z, dt, 14);
          zz.z = zu(zz.z, r, dt, 14);
        }
        zz.w = zu(zz.w, 1, dt, 10);
      } else zz.w = zu(zz.w, 0, dt, 8);
      if (u.puls.value.w > 0.004) {
        u.puls.value.z += dt * 4.2;
        u.puls.value.w = Math.max(0, u.puls.value.w - dt * 0.55);
      }
      // names: the pointed one first, then by height; whatever would lie on another one stays away
      const sicht = da * weich(0.72, 1, wachsen),
        belegt = [],
        q = liste
          .map((x, i) => {
            inWelt(ortVon(x, _a), _b);
            _b.y += 0.05 * lage.gross;
            const fern = _b.distanceTo(gast);
            return {
              x,
              i,
              p: _b.clone(),
              fern,
              rang:
                (gleich(x, zeigt) ? 1e6 : 0) +
                (gleich(x, wahl) ? 1e5 : 0) +
                (x.art === 'mark' ? 500 : x.art === 'stream' ? 200 * stark[x.n] : 100 * hJetzt[x.n] + (reihen.touched[x.n] ? 300 : 0)),
            };
          })
          .sort((a, b) => b.rang - a.rang);
      let zahl = 0;
      const rechts = _c.set(-blick_.z, 0, blick_.x).clone();
      if (tafel.da_ > 0.1 && tafel.ort) {
        const v = _b.copy(tafel.m.position).sub(gast),
          tief = Math.max(0.1, v.dot(blick)),
          k = tafel.m.scale.x / tief;
        belegt.push([v.dot(rechts) / tief, v.y / tief - 0.28 * k, tafel.weite * k * 0.5 + 0.01, tafel.hoehe * k]);
      }
      for (const { x, i, p, fern } of q) {
        const w = schilder[i],
          v = p.clone().sub(gast),
          tief = Math.max(0.1, v.dot(blick)),
          sx = v.dot(rechts) / tief,
          sy = v.y / tief,
          mass = Math.max(0.32, fern * 0.4),
          hier = gleich(x, zeigt),
          gewaehlt = gleich(x, wahl);
        const wert = x.art === 'stream' ? null : jetzt(x),
          an = x.art === 'hill' && weicht(x);
        const farbe_ =
          x.art === 'stream' ? '#' + u.sFarbe.value[x.n].clone().lerp(_weiss, 0.45).getHexString() : an ? '#ffd27a' : '#fff6ea';
        if (w.da > 0.01 || zahl < 12)
          w.schreibe([
            { text: x.d.name, px: hier || gewaehlt ? 48 : SCHILD.px, dick: 600, farbe: farbe_ },
            ...(wert !== null && (hier || gewaehlt || an || fern < 1.6)
              ? [{ text: (an ? T('angenommen') + ' ' : '') + say(d, wert), px: 34, dick: 500, farbe: an ? '#ffd27a' : '#d9d5e6' }]
              : []),
          ]);
        const bx = (w.weite * mass) / tief / 2 + 0.012,
          by = (w.hoehe * mass) / tief + 0.008,
          frei = !belegt.some((b) => Math.abs(b[0] - sx) < b[2] + bx && sy < b[1] + b[3] && b[1] < sy + by);
        const zeigen =
          v.dot(blick) > 0 &&
          zahl < 12 &&
          (frei || (hier && !(tafel.da_ > 0.1 && gewaehlt))) &&
          !(gewaehlt && tafel.da_ > 0.1) &&
          (x.art !== 'stream' || stark[x.n] > 0.15) &&
          !(lage.gross > 1 && fern > 60);
        if (zeigen) {
          belegt.push([sx, sy, bx, by]);
          zahl++;
        }
        w.da = zu(w.da, zeigen ? (hier || gewaehlt ? 1 : 0.86) : 0, dt, 8);
        w.setz(w.da * sicht);
        w.m.position.copy(p);
        w.m.position.y += (SCHILD.h / 2) * mass + 0.012;
        w.m.scale.setScalar(mass);
        w.m.lookAt(gast);
      }
      for (let i = liste.length; i < schilder.length; i++) {
        schilder[i].da = 0;
        schilder[i].setz(0);
      }
      // the words to the chosen thing: value, course, note, answer
      const s = sagt && (sagt.id || sagt.zelle) ? (sagt.zelle ?? finde(sagt.id)) : null,
        w = wahl ?? s;
      if (sagt) sagt.uhr += dt;
      const zeigT = !!(w || sagt);
      tafel.da_ = zu(tafel.da_ ?? 0, zeigT ? 1 : 0, dt, 8);
      if (zeigT) {
        const v = w && jetzt(w),
          h = w?.art === 'hill' ? w : null,
          an = h && weicht(h),
          base = h
            ? d.hills[h.n].value
            : w && (w.art === 'cell' || w.d.cell) && d.grid.values.length > 1
              ? d.grid.values.map((g) => g[(w.art === 'cell' ? w.r : w.d.cell[1]) * d.grid.cols + (w.art === 'cell' ? w.c : w.d.cell[0])])
              : null;
        const spanne = { lo: Math.min(d.height.lo, d.height.zero), hi: d.height.hi };
        tafel.schreibe([
          ...(w ? [{ text: nenne(w), px: w.art === 'cell' ? 30 : 46, dick: 600, zeilen: 2 }] : []),
          ...(v !== null && v !== undefined
            ? [
                {
                  text: say(d, v) + (d.height.name ? ' ' + d.height.name : ''),
                  px: 40,
                  dick: 500,
                  farbe: an ? '#ffd27a' : '#fff6ea',
                  luft: 2,
                },
              ]
            : []),
          ...(an ? [{ text: T('Annahme, in den Daten steht {0}', say(d, between(d.hills[h.n].value, t))), px: 28, farbe: '#ffd27a' }] : []),
          ...(d.time && base?.length > 2
            ? [
                {
                  kurve: {
                    v: h ? reihen.hills[h.n] : base,
                    war: an ? d.hills[h.n].value : null,
                    t: +t.toFixed(1),
                    ...spanne,
                    farbe: an ? '#ffd27a' : '#7fe3f2',
                  },
                  breit: 420,
                  px: 74,
                  luft: 10,
                },
              ]
            : []),
          ...(sagt
            ? [{ text: sagt.text, px: sagt.klein ? 30 : 34, farbe: sagt.klein ? '#d9d5e6' : '#fff6ea', zeilen: 6, luft: 12 }]
            : w?.d?.note
              ? [{ text: w.d.note, px: 31, farbe: '#d9d5e6', zeilen: 4, luft: 10 }]
              : []),
          ...(w?.d?.opens && !sagt ? [{ text: T('Nochmal antippen: hineingehen'), px: 27, farbe: '#ffd9a0', luft: 8 }] : []),
        ]);
        if (w) inWelt(ortVon(w, _a), _b);
        else _b.copy(lage.ort).setY(lage.ort.y + 0.5);
      }
      if (tafel.da_ > 0.01) {
        if (zeigT) {
          tafel.ort ??= _b.clone();
          tafel.ort.lerp(_b, 1 - Math.exp(-dt * 12));
        }
        const f = tafel.ort.distanceTo(gast),
          mass = Math.max(0.42, f * 0.47);
        tafel.setz(tafel.da_ * sicht);
        tafel.m.position.copy(tafel.ort);
        tafel.m.position.y += 0.28 * mass + (0.045 * f) / 2;
        tafel.m.scale.setScalar(mass);
        tafel.m.lookAt(gast);
      } else {
        tafel.setz(0);
        tafel.ort = null;
      }
      // title behind it, dial in front of the visitor
      {
        const r = 9.2 * lage.gross,
          g = Math.atan2(lage.ort.x - gast.x, lage.ort.z - gast.z),
          weit = Math.min(r, 7);
        kopf.m.position.set(
          lage.ort.x + Math.sin(g) * weit,
          lage.ort.y + (HOCH + 1.1) * Math.min(lage.gross, 0.5) + 0.1,
          lage.ort.z + Math.cos(g) * weit,
        );
        const f = kopf.m.position.distanceTo(gast);
        kopf.m.scale.setScalar(Math.max(0.4, f * 0.36));
        kopf.m.lookAt(gast);
        kopf.setz(sicht * (1 - 0.85 * tafel.da_) * 0.92);
      }
      const bogen = d.time && Math.hypot(lage.ort.x - gast.x, lage.ort.z - gast.z) < 5 + 11 * lage.gross ? 1 : 0;
      du.da.value = zu(du.da.value, bogen * sicht, dt, 8);
      du.nah.value = zu(du.nah.value, [...griffe.values()].some((g) => g.art === 'zeit') ? 1 : (du.nah.soll ?? 0), dt, 10);
      du.nah.soll = 0;
      if (d.time) {
        const drin = Math.hypot(lage.ort.x - gast.x, lage.ort.z - gast.z) < 1.2 + 4 * lage.gross,
          g = drin ? Math.atan2(-blick_.x, -blick_.z) : Math.atan2(gast.x - lage.ort.x, gast.z - lage.ort.z);
        if (!fuss.lengthSq() || griffe.size === 0) {
          fuss.x = zu(fuss.x || gast.x, gast.x, dt, 5);
          fuss.z = zu(fuss.z || gast.z, gast.z, dt, 5);
          const w = dial.rotation.y;
          dial.rotation.y = w + Math.atan2(Math.sin(g - w), Math.cos(g - w)) * (wachsen < 0.1 ? 1 : 1 - Math.exp(-dt * 3));
          dial.position.set(fuss.x, gast.y + (api.bogenHoehe ?? -0.5), fuss.z);
        }
        du.t.value = t / (d.time.steps.length - 1);
        du.n.value = d.time.steps.length;
        uhrwort.schreibe([
          {
            text: d.time.name ? `${d.time.name} ${schrittName()}` : schrittName(),
            px: schrittName().length > 20 ? 27 : schrittName().length > 14 ? 34 : 42,
            dick: 600,
          },
        ]);
        const a = (du.t.value * 2 - 1) * BOGEN;
        _a.set(Math.sin(a) * WEIT, 0, -Math.cos(a) * WEIT).applyAxisAngle(_hoch, dial.rotation.y);
        uhrwort.m.position.copy(dial.position).add(_a);
        uhrwort.m.position.y += 0.058;
        uhrwort.m.lookAt(gast);
        uhrwort.m.scale.setScalar(0.8 * (api.bogenMass ?? 1));
        /* never beyond the ends of the arc */ {
          const w = Math.max(0, BOGEN * WEIT - uhrwort.weite * 0.4) / Math.max(0.001, Math.abs(Math.sin(a) * WEIT));
          if (w < 1) {
            _a.set(Math.sin(a) * WEIT * w, 0, -Math.cos(a) * WEIT).applyAxisAngle(_hoch, dial.rotation.y);
            uhrwort.m.position.x = dial.position.x + _a.x;
            uhrwort.m.position.z = dial.position.z + _a.z;
          }
        }
        uhrwort.setz(du.da.value);
      } else uhrwort.setz(0);
      const hg = [...griffe.values()].find((g) => g.k > 0.01 && !g.weg && !g.gefragt);
      hu.da.value = zu(hu.da.value, hg ? 1 : 0, dt, 14);
      if (hg) {
        hu.k.value = hg.k;
        if (hg.x.art === 'stream') _b.copy(hg.z.ort).addScaledVector(hg.z.richt, hg.weit);
        else inWelt(ortVon(hg.x, _a), _b);
        ring.position.copy(_b);
        ring.scale.setScalar(ring.position.distanceTo(gast) * 0.075);
        ring.lookAt(gast);
      }
      ring.visible = hu.da.value > 0.02;
      for (const o of [boden, ...dinge.filter((o) => o.isPoints || o === see)])
        o.visible = da > 0.01 && !o.userData.weg && u.wachs.value > 0.001;
      if (einzeln.visible) einzeln.visible = !!d.grid?.lights;
      if (!d.streams.length) for (const o of dinge) if (o.userData.stroeme) o.visible = false;
      dial.visible = du.da.value > 0.01;
    },
    // what is on show, for whoever asks: the being, the watch, the server
    get blick() {
      const x = zeigt ?? wahl;
      return {
        show: name,
        step: d?.time ? rohSchritt() : null,
        at: x ? (x.id ?? null) : null,
        cell: x?.art === 'cell' ? [x.c, x.r] : null,
        value: x ? jetzt(x) : null,
        name: x ? nenne(x) : null,
      };
    },
    uebernimm(alt) {
      if (!alt?.offen || !alt.roh) return;
      nimm(alt.roh, { id: alt.name, zeit: alt.t });
      wachsen = 1;
      da = 1;
      for (const k of ['dreh', 'zDreh', 'gross', 'zGross']) lage[k] = alt.lage[k];
      lage.ort.copy(alt.lage.ort);
      lage.zOrt.copy(alt.lage.zOrt);
      lage.steht = true;
    },
    get roh() {
      return roh;
    },
    raus() {
      tot = true;
      geteilt.ruhe.value = 1;
      removeEventListener('wheel', amRad);
      quelle?.removeEventListener?.('landschaft', hoert);
      clearInterval(puls_);
      for (const w of [...schilder, kopf, uhrwort, tafel]) w.raus();
      for (const o of dinge) {
        szene.remove(o);
        o.geometry?.dispose();
        o.material?.dispose();
      }
      for (const b of [hBild, tBild, pBild]) b.dispose();
    },
  };
  const _weiss = farbe('#ffffff'),
    _hoch = new V(0, 1, 0);
  // ---- the server tells that something is new; the description itself is fetched, it can be large
  let tot = false,
    standDa = '',
    gesagt = 0,
    geschaut = 0,
    gestellt = 0,
    erst = true;
  const quelle = draht?.quelle ?? (server && !draht ? null : null);
  const hole = async () => {
      try {
        const x = await fetch('./landschaft.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null));
        if (!x || tot) return;
        const fremd = erst;
        erst = false;
        const w = x.show ? (x.description?.world ?? null) : null;
        /* no model on a table but the surrounding itself: umgebung/weite.js builds it */ if (w) {
          if (x.stamp !== standDa || !api.umgebung) {
            standDa = x.stamp;
            api.umgebung = w;
          }
          if (offen && name !== null) schliesse(false);
          return;
        }
        api.umgebung = null;
        if (!x.show) {
          if (offen && name !== null && !fremd) schliesse(false);
          return;
        }
        if (x.stamp !== standDa || !offen) {
          standDa = x.stamp;
          nimm(x.description, { id: x.show, zeit: x.time?.at ?? null });
        }
        if (x.time && x.time.nr !== gestellt) {
          gestellt = x.time.nr;
          setzeZeit(x.time.at);
          spiel = !!x.time.play;
        }
        if (x.look && x.look.nr !== geschaut) {
          geschaut = x.look.nr;
          schau(x.look.id);
        }
        if (x.say && x.say.nr !== gesagt) {
          gesagt = x.say.nr;
          if (!fremd || Date.now() - x.say.when < 600000) api.sage(x.say.text, x.say.at);
        }
      } catch (e) {
        console.error('Landschaft', e);
      }
    },
    hoert = () => hole();
  let gemeldet = '';
  const puls_ =
    server && quelle
      ? setInterval(() => {
          if (!offen) return;
          const b = JSON.stringify(api.blick);
          if (b !== gemeldet) {
            gemeldet = b;
            sende({ looks: api.blick });
          }
        }, 700)
      : 0;
  if (server && quelle) {
    quelle.addEventListener('landschaft', hoert);
    hole();
  } else server = false;
  return api;
}
