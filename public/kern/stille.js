// The quiet room. Everything else steps back; what remains is a soft light, the ground, and one question.
// Rules: one thing at a time, nothing moves unless it means something, nothing blinks, counts or urges. Thinking may take as long as it takes.
// The AI has no body here, it is the light above the words: a little brighter while it speaks, a little closer while it listens.
// What the visitor says stands there for a moment in his own words, becomes a point of light and sinks to its place low in the distance. With every thought the room moves from dusk towards morning.
// What is shown comes from the server (stille.mjs), or from anybody who calls nimm(state): this part needs no server and no AI.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, mobil, RAUSCH, AUGE } from './luft.js';
import { T } from './sprache.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  weich = (x) => {
    x = klemm(x);
    return x * x * x * (x * (x * 6 - 15) + 10);
  };
const SCHRIFT = '"Segoe UI", system-ui, sans-serif',
  BLEIBT = new Set(['zeiger', 'haende', 'gehen', 'menue', 'uhr', 'raummenue', 'portal', 'hinweis', 'stille', 'kern']); // these parts of the room stay visible
// linear light, no film curve: how bright the wall is decides whether the words can be read, so it must be exactly what stands here
const AUS = `
#include <colorspace_fragment>
gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;`;
const MASS = { weit: 2.6, breit: 2.3, schmal: 1.24, licht: 5.6 };

// ---- words without a frame. Lines are broken so that they come out about equally long, and they appear in reading order
export function baueSchrift(szene, breit, hoch, dichte = 620) {
  const c = document.createElement('canvas');
  c.width = Math.round(breit * dichte);
  c.height = Math.round(hoch * dichte);
  const g = c.getContext('2d'),
    bild = new THREE.CanvasTexture(c);
  bild.anisotropy = 8;
  bild.generateMipmaps = true;
  bild.minFilter = THREE.LinearMipmapLinearFilter;
  const u = {
    t: { value: bild },
    da: { value: 0 },
    auf: { value: 1 },
    tinte: { value: new THREE.Color() },
    block: { value: new THREE.Vector3(0, 1, 1) },
  };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(breit, hoch),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      toneMapped: false,
      uniforms: u,
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float da,auf; uniform vec3 tinte,block; void main(){ float a=texture2D(t,u).a, z=clamp(floor((1.-u.y-block.x)/block.y),0.,block.z-1.); a*=smoothstep(0.,.45,auf*(block.z+.75)-z-u.x*.9)*da; if(a<.003) discard; gl_FragColor=vec4(tinte,a); ${AUS} }`,
    }),
  );
  m.renderOrder = 19;
  m.visible = false;
  m.frustumCulled = false;
  m.raycast = () => {};
  szene.add(m);
  let steht = '';
  const brich = (text, max) => {
    const aus = [];
    let z = '';
    for (const w of text.split(' ')) {
      const n = z ? z + ' ' + w : w;
      if (z && g.measureText(n).width > max) {
        aus.push(z);
        z = w;
      } else z = n;
    }
    if (z) aus.push(z);
    return aus;
  };
  const s = {
    m,
    u,
    hoehe: 0,
    weite: 0,
    get text() {
      return steht;
    },
    // teile: [{ text, h: height of a line in metres, dick, zart: 0..1, luft: gap above }], in the middle of the plane
    schreibe(teile, max = breit) {
      const key = JSON.stringify([teile, max]);
      if (key === s.key) return s;
      s.key = key;
      steht = teile.map((t) => t.text).join(' ');
      g.clearRect(0, 0, c.width, c.height);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const grenze = Math.min(max, breit) * dichte - 16,
        zeilen = [];
      for (const t of teile) {
        if (!t.text) continue;
        const px = (t.h * dichte) / 1.26,
          font = `${t.dick ?? 400} ${px}px ${SCHRIFT}`;
        g.font = font;
        let l = brich(t.text, grenze);
        if (l.length > 1) {
          let a = grenze * 0.4,
            b = grenze;
          for (let i = 0; i < 9; i++) {
            const w = (a + b) / 2;
            if (brich(t.text, w).length > l.length) a = w;
            else b = w;
          }
          l = brich(t.text, b);
        }
        l.forEach((text, i) => zeilen.push({ text, font, h: t.h * dichte, luft: i ? 0 : (t.luft ?? 0) * dichte, zart: t.zart ?? 1 }));
      }
      const ganz = zeilen.reduce((x, z) => x + z.h + z.luft, 0);
      let y = Math.max(0, (c.height - ganz) / 2);
      u.block.value.set(y / c.height, ganz / Math.max(1, zeilen.length) / c.height, Math.max(1, zeilen.length));
      s.hoehe = ganz / dichte;
      s.weite = 0;
      for (const z of zeilen) {
        y += z.luft;
        g.font = z.font;
        g.globalAlpha = z.zart;
        g.fillStyle = '#fff';
        g.fillText(z.text, c.width / 2, y + z.h / 2, c.width);
        s.weite = Math.max(s.weite, g.measureText(z.text).width / dichte);
        y += z.h;
      }
      g.globalAlpha = 1;
      bild.needsUpdate = true;
      return s;
    },
    setz(da, auf = 1) {
      u.da.value = da;
      u.auf.value = auf;
      m.visible = da > 0.004;
      return s;
    },
    raus() {
      szene.remove(m);
      bild.dispose();
      m.geometry.dispose();
      m.material.dispose();
    },
  };
  return s;
}

export function baueStille(szene, klang, draht = null, { server = true } = {}) {
  let tag = 0;
  try {
    tag = localStorage.getItem('stille-hell') === '1' ? 1 : 0;
  } catch {}
  const u = {
    zeit: geteilt.zeit,
    da: { value: 0 },
    licht: { value: 0 },
    tag: { value: tag },
    rede: { value: 0 },
    vorn: { value: new THREE.Vector2(0, -1) },
    boden: { value: 0 },
    mitte: { value: new THREE.Vector2() },
    sonne: { value: new V(0, 2, -5) },
  };
  // ---- the room: wall, sky and ground are one surface without an edge. The ground has a fine grain and a faint pool of light, so that nobody floats in nothing
  const huelle = new THREE.Mesh(
    new THREE.SphereGeometry(700, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      toneMapped: false,
      uniforms: u,
      vertexShader: `varying vec3 r; void main(){ vec4 q=modelMatrix*vec4(position,1.); r=q.xyz-${AUGE}; gl_Position=projectionMatrix*viewMatrix*q; }`,
      fragmentShader: `precision highp float; varying vec3 r; uniform float zeit,da,licht,tag,rede,boden; uniform vec2 vorn,mitte; uniform vec3 sonne; ${RAUSCH}
    void main(){ vec3 auge=${AUGE}, v=normalize(r); float az=acos(clamp(dot(normalize(v.xz+1e-5),vorn),-1.,1.)), el=asin(clamp(v.y,-1.,1.)), L=licht;
      // dusk: indigo over a last ember · morning: pale blue over rose and gold · the bright room: paper white with a trace of the same colours
      vec3 oben=mix(vec3(.0065,.0095,.034),vec3(.050,.088,.205),L), mitteT=mix(vec3(.022,.018,.062),vec3(.190,.125,.190),L), saum=mix(vec3(.098,.038,.060),vec3(.330,.150,.112),L), glut=mix(vec3(.170,.050,.018),vec3(.30,.125,.030),L), grund=mix(vec3(.0085,.0095,.024),vec3(.070,.058,.088),L);
      oben=mix(oben,mix(vec3(.44,.52,.64),vec3(.55,.66,.80),L),tag); mitteT=mix(mitteT,mix(vec3(.64,.66,.70),vec3(.80,.78,.76),L),tag); saum=mix(saum,mix(vec3(.74,.71,.69),vec3(.90,.79,.66),L),tag); glut=mix(glut,mix(vec3(.05,.03,.01),vec3(.12,.07,.0),L),tag); grund=mix(grund,mix(vec3(.44,.45,.47),vec3(.60,.56,.52),L),tag);
      float warm=exp(-az*az*.80), e=max(el,0.); vec3 sr=normalize(sonne-auge); float zs=1.-dot(v,sr);
      vec3 c=mix(oben,mitteT,exp(-e*e*5.5)); c=mix(c,saum,exp(-e*7.5)*(.45+.55*warm)); c+=glut*warm*exp(-e*e*26.)*.55; vec3 hof=mix(vec3(1.,.50,.20),vec3(1.,.90,.70),tag)*(exp(-zs*30.)*.115+exp(-zs*6.)*.028)*(1.+.9*rede)*(.55+.45*L)*mix(1.,.5,tag); c+=hof;
      // the ground: fine grain, a pool of light around the feet, and the light once more in it, long and soft as on wet stone
      if(v.y<0.){ float hoch=max(auge.y-boden,.3), t=hoch/max(-v.y,.0004); vec2 p=auge.xz+v.xz*t, q=p-mitte; float d=length(q); vec3 b=grund; b*=1.+1.1*exp(-d*d*.16);
        float korn=rs(p*23.)*.5+rs(p*61.)*.35+rs(p*3.1)*.45-.65; b*=1.+korn*.34*exp(-t*.13);
        vec3 m=vec3(v.x,-v.y+(rs(p*vec2(1.7,1.7))-.5)*.05,v.z); float sa=atan(sr.x,sr.z)-atan(m.x,m.z); sa=atan(sin(sa),cos(sa))+(rs(p*2.3+7.)-.5)*.05*exp(-t*.05); float fr=.10+.90*pow(1.-clamp(-v.y,0.,1.),4.); float saule=exp(-sa*sa*95.)*exp(-pow((m.y-sr.y)*2.1,2.));
        b+=mix(vec3(1.,.50,.19),vec3(1.,.86,.62),tag)*saule*fr*(.30+.16*L)*(1.+.8*rede)*mix(1.,.45,tag); b+=mix(saum,glut,.3)*fr*warm*.30; c=mix(c*mix(.80,.94,tag),b,exp(-t*.040)*smoothstep(0.,.030,-el)); }
      float w=acos(clamp(dot(v,normalize(vec3(vorn.x,.12,vorn.y))),-1.,1.)); gl_FragColor=vec4(c,da>.998?1.:smoothstep(0.,1.,(da*4.5-w)/1.35)); ${AUS} }`,
    }),
  );
  huelle.renderOrder = 17;
  huelle.visible = false;
  huelle.frustumCulled = false;
  huelle.raycast = () => {};
  szene.add(huelle);
  // ---- the light: the AI, and in small every thought
  const form = new THREE.PlaneGeometry(1, 1),
    schein = (gross, rang, scheibe = 0) => {
      const w = {
          scheibe: { value: scheibe },
          da: { value: 0 },
          kern: { value: 1 },
          ring: { value: 0 },
          farbe: { value: new THREE.Color(1, 0.8, 0.56) },
          tag: u.tag,
        },
        m = new THREE.Mesh(
          form,
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            depthTest: false,
            fog: false,
            toneMapped: false,
            uniforms: w,
            vertexShader: 'varying vec2 p; void main(){ p=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            // ring: a thought that nobody has checked yet is open in the middle
            fragmentShader: `varying vec2 p; uniform float da,kern,ring,tag,scheibe; uniform vec3 farbe; void main(){ float d=length(p); if(d>1.) discard; float rand=pow(1.-d*d,2.), k=exp(-d*d*34.), o=exp(-pow((d-.17)*15.,2.)); float hof=exp(-d*4.6)*mix(.34,.5,tag); if(scheibe>.5){ k=smoothstep(.118,.070,d); o=k; } float a=(mix(k,o,ring)*(scheibe>.5?1.:kern)+hof)*rand; vec3 c=mix(farbe,scheibe>.5?mix(mix(vec3(1.,.72,.40),vec3(1.,.95,.84),kern),vec3(1.,.66,.24),tag*.8):mix(vec3(1.,.97,.90),vec3(.93,.50,.12),tag),mix(k,o*.6,ring)); a*=mix(1.,mix(.95,1.,k),tag); gl_FragColor=vec4(c,clamp(a*da,0.,1.)); ${AUS} }`,
          }),
        );
      m.scale.setScalar(gross);
      m.renderOrder = rang;
      m.visible = false;
      m.frustumCulled = false;
      m.raycast = () => {};
      szene.add(m);
      return { m, w };
    };
  const ki = schein(5.2, 18, 1),
    frage = baueSchrift(szene, 2.4, 1.1, mobil ? 460 : 640),
    dazu = baueSchrift(szene, 2.0, 0.62, mobil ? 460 : 640),
    knoepfe = ['weiter', 'genug'].map((was, i) => ({ was, x: i ? 0.27 : -0.27, s: baueSchrift(szene, 0.5, 0.13, 640), nah: 0 }));
  // ---- faint lines at the end, when the thoughts come together
  const faden = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 6), 3)),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
      uniforms: { da: { value: 0 }, tag: u.tag },
      vertexShader: 'void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float da,tag; void main(){ gl_FragColor=vec4(mix(vec3(1.,.82,.60),vec3(.62,.36,.14),tag),da*.30); ${AUS} }`,
    }),
  );
  faden.renderOrder = 18;
  faden.visible = false;
  faden.frustumCulled = false;
  faden.raycast = () => {};
  szene.add(faden);

  const LEER = {
    an: false,
    karte: null,
    nr: 0,
    frage: null,
    gehalten: [],
    schluss: null,
    licht: null,
    beginn: 0,
    neu: false,
    hoert: false,
  };
  let d = LEER,
    an = false,
    erst = true,
    da = 0,
    gier = 0,
    wunschGier = 0,
    auge = 1.6,
    grund = 0,
    uhr = 0,
    verankert = false,
    abgewandt = 0,
    tut = '',
    hier = { text: '', art: '', alter: 0, da: 0, bezug: [] },
    zeigtHin = 0,
    mausUhr = 0,
    dimm = 1,
    gemeldet = null,
    breite = null;
  const fuss = new V(),
    gedanken = [],
    alteMaus = new V(),
    zuletzt = new V(),
    _a = new V(),
    _b = new V(),
    _q = new THREE.Quaternion(),
    versteckt = new Map();
  const tinte = (c, zart = 0) =>
    c.setRGB(
      ...(u.tag.value > 0.5
        ? [0.03 + 0.1 * zart, 0.034 + 0.1 * zart, 0.05 + 0.1 * zart]
        : [0.98 - 0.24 * zart, 0.95 - 0.22 * zart, 0.9 - 0.16 * zart]),
    );
  const vor = (o, x, y, weit, w = gier) =>
    o.set(fuss.x - Math.sin(w) * weit + Math.cos(w) * x, auge + y, fuss.z - Math.cos(w) * weit - Math.sin(w) * x);
  // where a thought rests: low, to both sides, never behind the question. The place depends only on its number, so it never has to make room
  const platz = (i, o) => {
    const s = i % 2 ? 1 : -1,
      r = Math.floor(i / 2),
      w = grund - s * (0.5 + r * 0.27),
      weit = 4.3 + 0.5 * Math.sin(i * 2.4);
    return o.set(fuss.x - Math.sin(w) * weit, auge - 0.5 + 0.15 * Math.sin(i * 1.9 + 0.6), fuss.z - Math.cos(w) * weit);
  };
  const bogen = (i, n, o) => {
    const x = n < 2 ? 0 : (i / (n - 1)) * 2 - 1;
    return vor(
      o,
      x * Math.min(1.5, 0.34 * n) * (breite ? 0.55 : 1),
      0.13 + frage.hoehe + 0.26 + 0.2 * (1 - x * x) + 0.05 * Math.sin(i * 2.3),
      MASS.weit + 0.25,
    );
  };
  const sende = (x) => {
    if (!server) return Promise.resolve(null);
    return fetch('./stille', { method: 'POST', body: JSON.stringify(x) })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  };
  const schalte = (x, vonHier) => {
    if (x === an) return;
    an = x;
    if (vonHier) {
      gemeldet = { an: x, bis: performance.now() + 4000 };
      sende({ an: x });
    }
    if (an) {
      verankert = false;
      uhr = 0;
      tut = '';
      hier.da = 0;
      hier.text = '';
      hier.key = null;
    }
    api.aufWechsel?.(an);
  };
  const nimm = (neu) => {
    const alt = d,
      war = an;
    d = { ...LEER, ...neu };
    if (gemeldet && performance.now() > gemeldet.bis) gemeldet = null;
    if (gemeldet) {
      if (d.an === gemeldet.an) gemeldet = null;
    } else schalte(!!d.an, false);
    if (d.frage && d.frage.nr !== alt.frage?.nr) tut = '';
    for (const g of [...gedanken]) if (!d.gehalten.some((x) => x.id === g.id)) g.geht = true;
    d.gehalten.forEach((x, i) => {
      let g = gedanken.find((g) => g.id === x.id && !g.geht);
      if (g) {
        if (g.satz !== x.satz || g.titel !== x.titel) Object.assign(g, { satz: x.satz, titel: x.titel, neuText: true });
        g.art = x.art;
        return;
      }
      g = {
        ...x,
        i,
        phase: erst || !war || alt.karte !== d.karte ? 'ruht' : 'wartet',
        t: 0,
        da: 0,
        ort: new V(),
        von: new V(),
        hebt: 0,
        blick: 0,
        s: null,
        ...schein(0.62, 18.2),
      };
      gedanken.push(g);
    });
    erst = false;
  };
  // the words of a thought are only painted once somebody wants to read them
  const worteVon = (g) => {
    if (!g.s) g.s = baueSchrift(szene, 2.1, 0.84, mobil ? 360 : 480);
    if (g.neuText || !g.s.key) {
      g.neuText = false;
      g.s.schreibe([{ text: g.satz || g.titel, h: 0.108, dick: 400 }], 1.15);
    }
    return g.s;
  };
  const stelle = (m, p, gast) => {
    m.position.copy(p);
    m.lookAt(gast.x, p.y + (gast.y - p.y) * 0.35, gast.z);
  };
  const groesse = (t) => (t.length < 48 ? 0.235 : t.length < 100 ? 0.2 : 0.165) * (breite ? 0.86 : 1);
  const eigen = () => !d.frage && !d.schluss && (!d.nr || d.neu) && !d.gehalten.length;
  const soll = () => {
    if (api.statt) return { art: 'sagt', text: api.statt.text, dazu: api.statt.dazu, bezug: [] };
    if (d.schluss)
      return {
        art: 'schluss',
        text: d.schluss.satz,
        dazu: [
          d.schluss.annahme && T('Noch ungeprüft: {0}', d.schluss.annahme),
          d.schluss.schritt && T('Als Erstes: {0}', d.schluss.schritt),
        ].filter(Boolean),
        bezug: [],
      };
    if (tut) return { art: 'sagt', text: '', dazu: tut === 'still' ? [] : [tut], bezug: [] };
    if (d.frage) return { art: 'frage', text: d.frage.text, dazu: [], bezug: d.frage.bezug ?? [] };
    if (eigen())
      return {
        art: 'frage',
        text: T('Woran denkst du gerade?'),
        dazu: api.anleitung?.() ? [api.anleitung()] : d.hoert ? [] : [T('Sprich mit deiner KI. Ihre Fragen erscheinen hier.')],
        bezug: [],
      };
    return { art: '', text: '', dazu: [], bezug: [] };
  };

  const api = {
    wort: null,
    /* in a saved room "next" and "enough" are said to its agent (raum.js) */ anleitung: null,
    /* how one speaks here, as long as nothing has been said */ statt: null,
    /* what stands here for a moment instead of the question: his own words on their way to the agent (gespraech.js) */ u,
    gedanken,
    frage,
    ki,
    get an() {
      return an;
    },
    get offen() {
      return da > 0.01;
    },
    get voll() {
      return da > 0.995;
    },
    get daten() {
      return d;
    },
    get spricht() {
      return gedanken.some((g) => g.phase === 'spricht');
    },
    aufWechsel: null,
    get hell() {
      return u.tag.value > 0.5;
    },
    set hell(x) {
      u.tag.value = x ? 1 : 0;
      try {
        localStorage.setItem('stille-hell', x ? '1' : '0');
      } catch {}
    },
    get schmal() {
      return !!breite;
    },
    set schmal(x) {
      breite = x ? MASS.schmal : null;
      hier.key = null;
    }, // for a tall picture
    setze: (x) => schalte(!!x, true),
    nimm,
    // everything that does not belong here is not drawn while the quiet room is closed around the visitor. The parts keep running and know nothing of it
    zeigWelt() {
      for (const [o, v] of versteckt) o.visible = v;
      versteckt.clear();
    },
    verbirgWelt(werk, mit = null) {
      if (da < 0.995) return;
      for (const [n, t] of werk.teile)
        if (!BLEIBT.has(n) && !mit?.has(n))
          for (const o of t.dinge)
            if (o.visible) {
              versteckt.set(o, true);
              o.visible = false;
            }
    },
    // pointing at the question brings up two quiet words: not this one, and enough. Nothing else can be pressed here
    bediene(z) {
      const f = frage.m;
      if (!an || da < 0.9 || hier.art !== 'frage' || !f.visible) return null;
      if (z.seite === 'maus') {
        if (z.richt.distanceTo(alteMaus) > 0.002) {
          alteMaus.copy(z.richt);
          mausUhr = 3;
        }
        if (mausUhr <= 0) return null;
      }
      f.updateMatrixWorld();
      _a.copy(z.ort);
      f.worldToLocal(_a);
      _b.copy(z.richt).applyQuaternion(_q.copy(f.quaternion).invert());
      if (_b.z > -0.05) return null;
      const t = -_a.z / _b.z,
        x = _a.x + _b.x * t,
        y = _a.y + _b.y * t,
        unten = -frage.hoehe / 2 - (dazu.m.visible ? dazu.hoehe + 0.1 : 0) - 0.27;
      if (t < 0 || Math.abs(x) > Math.max(0.62, frage.weite / 2 + 0.1) || y > frage.hoehe / 2 + 0.1 || y < unten - 0.14) return null;
      zeigtHin = 0.5;
      const k = zeigtHin && knoepfe.find((k) => Math.abs(x - k.x) < 0.25 && Math.abs(y - unten) < 0.11);
      if (k) {
        k.nahSoll = 1;
        if (z.start && k.s.u.da.value > 0.4 && !eigen()) {
          klang?.waehlt?.();
          const wer = k.was;
          if (api.wort?.(wer)) return { weit: t };
          tut = 'still';
          sende({ was: wer }).then((a) => {
            if (tut === 'still') tut = a?.hoert ? 'still' : wer === 'weiter' ? T('Sag deiner KI: Weiter.') : T('Sag deiner KI: Genug.');
          });
          d = { ...d, frage: null };
        }
      }
      return { weit: t };
    },
    bild(dt, gast, blick, { rede = 0, hoert = 0, boden = 0, frei = true } = {}) {
      da = klemm(da + (an ? dt / 4.2 : -dt / 2.6));
      if (da <= 0 && !an) {
        if (huelle.visible) {
          for (const o of [huelle, ki.m, faden]) o.visible = false;
          for (const s of [frage, dazu, ...knoepfe.map((k) => k.s)]) s.setz(0);
          for (const g of gedanken) {
            g.m.visible = false;
            g.s?.setz(0);
            g.phase = 'ruht';
            g.da = 0;
          }
        }
        return;
      }
      uhr += dt;
      mausUhr -= dt;
      zeigtHin -= dt;
      const e = weich(da),
        sicht = weich((da - 0.55) / 0.45);
      huelle.visible = true;
      huelle.material.transparent = e < 0.999;
      huelle.renderOrder = e < 0.999 ? 17 : -30;
      u.da.value = e;
      huelle.position.set(gast.x, 0, gast.z);
      u.boden.value = boden;
      u.rede.value = zu(u.rede.value, klemm(rede * 2.2), dt, 5);
      // ---- where „in front“ is: decided when something new appears, and again when he has really turned away or walked off. It never glides along with the head
      const kopf = Math.atan2(-blick.x, -blick.z),
        ab = Math.abs(Math.atan2(Math.sin(kopf - gier), Math.cos(kopf - gier))),
        fern = Math.hypot(gast.x - fuss.x, gast.z - fuss.z),
        anker = (ganz) => {
          gier = kopf;
          auge = gast.y;
          fuss.copy(gast);
          if (ganz) {
            grund = kopf;
            for (const g of gedanken) if (g.phase === 'ruht') platz(g.i, g.ort);
          }
          u.vorn.value.set(-Math.sin(ganz ? kopf : grund), -Math.cos(ganz ? kopf : grund));
          u.mitte.value.set(fuss.x, fuss.z);
        };
      if (!verankert || (sicht <= 0 && (fern > 0.2 || Math.abs(gast.y - auge) > 0.06)) || gast.distanceTo(zuletzt) > 0.3) {
        verankert = true;
        anker(true);
      }
      zuletzt.copy(gast);
      abgewandt = (ab > 1.05 || fern > 1.6) && hoert < 0.3 ? abgewandt + dt : 0;
      const neuVorn = abgewandt > 2.5;
      // ---- a thought that has just been said comes first, then the next question
      const jetzt = gedanken.find((g) => g.phase === 'spricht') ?? (hier.da < 0.02 ? gedanken.find((g) => g.phase === 'wartet') : null),
        wartet = gedanken.some((g) => g.phase === 'wartet' || g.phase === 'spricht'),
        s = soll(),
        key = JSON.stringify([s, !!breite]);
      if (hier.key !== key && hier.art === 'sagt' && s.art === 'sagt' && hier.text && s.text && !wartet && !neuVorn && hier.da > 0) {
        hier.key = key;
        hier.text = s.text;
        frage.schreibe([{ text: s.text, h: groesse(s.text), dick: 400 }], breite ?? MASS.breit);
        dazu.schreibe(
          s.dazu.map((text, i) => ({ text, h: 0.122 * (breite ? 0.9 : 1), dick: 400, luft: i ? 0.035 : 0 })),
          Math.min(2.3, breite ?? 9),
        );
      }
      if (hier.key === key && !wartet && !neuVorn && sicht > 0.2) {
        hier.alter += dt;
        hier.da = klemm(hier.da + dt / 1.1);
      } else {
        hier.da = klemm(hier.da - dt / 0.7);
        if (hier.da <= 0 && !wartet && sicht > 0.2) {
          if (neuVorn) {
            anker(fern > 1.6);
            abgewandt = 0;
          } else if (ab > 0.6 && hoert < 0.3) anker(false);
          hier.key = key;
          Object.assign(hier, { text: s.text, art: s.art, bezug: s.bezug, alter: 0 });
          const max = breite ?? (s.bezug.length ? 1.65 : MASS.breit),
            kurz = s.text.length < 48;
          if (s.text)
            frage.schreibe(
              [
                {
                  text: s.text,
                  h: (kurz ? 0.235 : s.text.length < 100 ? 0.2 : 0.165) * (breite ? 0.86 : s.bezug.length ? 0.92 : 1),
                  dick: 400,
                },
              ],
              max,
            );
          if (s.dazu.length)
            dazu.schreibe(
              s.dazu.map((text, i) => ({ text, h: 0.122 * (breite ? 0.9 : 1), dick: 400, luft: i ? 0.035 : 0 })),
              Math.min(2.3, breite ?? 9),
            );
        }
      }
      // while he speaks, the question steps back
      dimm = zu(dimm, hoert > 0.35 && hier.art === 'frage' ? 0.34 : 1, dt, hoert > 0.35 ? 1.6 : 1);
      const hAuf = weich(hier.alter / (0.9 + 0.022 * hier.text.length)),
        y = 0.13 + frage.hoehe / 2;
      frage.setz(hier.text ? hier.da * sicht * dimm : 0, hAuf);
      vor(_a, 0, y, MASS.weit);
      stelle(frage.m, _a, gast);
      tinte(frage.u.tinte.value);
      dazu.setz(hier.key && soll().dazu.length ? hier.da * sicht * weich((hier.alter - 1.6) / 1.4) * 0.95 : 0);
      vor(_a, 0, hier.text ? y - frage.hoehe / 2 - dazu.hoehe / 2 - 0.2 : 0.2, MASS.weit);
      stelle(dazu.m, _a, gast);
      tinte(dazu.u.tinte.value, 0.3);
      const kn = frei && zeigtHin > 0 && hier.art === 'frage' && !eigen() && hier.da > 0.9;
      knoepfe.forEach((k) => {
        k.nah = zu(k.nah, k.nahSoll ? 1 : 0, dt, 12);
        k.nahSoll = 0;
        k.da = zu(k.da ?? 0, kn ? 1 : 0, dt, kn ? 5 : 2.5);
        if (!kn && k.da < 0.01) return k.s.setz(0);
        k.s.schreibe([{ text: k.was === 'weiter' ? T('Weiter') : T('Genug'), h: 0.088, dick: 500 }]);
        k.s.setz(k.da * sicht * (0.78 + 0.22 * k.nah));
        vor(_a, k.x, y - frage.hoehe / 2 - (dazu.m.visible ? dazu.hoehe + 0.1 : 0) - 0.27, MASS.weit - 0.02 * k.nah);
        stelle(k.s.m, _a, gast);
        tinte(k.s.u.tinte.value, 0.3 * (1 - k.nah));
      });
      // ---- morning: one step per thought; with the closing sentence it is there. The film or a test may set it by hand
      const hellSoll =
        d.licht ??
        (d.schluss ? 1 : 1 - (1 - (d.beginn ?? 0)) * Math.pow(0.8, gedanken.filter((g) => !g.geht && g.phase === 'ruht').length));
      u.licht.value = zu(u.licht.value, hellSoll, dt, 0.28);
      // ---- the light
      {
        const w = ki.w,
          atem = 0.5 + 0.5 * Math.sin(uhr * 0.55),
          lauscht = klemm(hoert);
        ki.nah = zu(ki.nah ?? 0, lauscht, dt, 1.2);
        w.da.value = sicht * (0.92 + 0.03 * atem + 0.05 * ki.nah);
        w.kern.value = zu(w.kern.value, 0.1 + 0.06 * atem + 0.8 * u.rede.value + 0.15 * ki.nah, dt, 6);
        if (u.tag.value > 0.5) w.farbe.value.setRGB(1, 0.8, 0.52);
        else w.farbe.value.setRGB(1, 0.74 + 0.05 * u.licht.value, 0.5);
        ki.hoch = zu(
          ki.hoch ?? 1.95,
          Math.max(
            1.95,
            (((hier.text ? 0.13 + frage.hoehe : 0.5) + (hier.art === 'schluss' ? 0.74 : breite && hier.bezug.length ? 0.86 : 0.4)) /
              MASS.weit) *
              MASS.licht,
          ),
          dt,
          0.7,
        );
        vor(ki.m.position, 0, ki.hoch, MASS.licht - 0.7 * ki.nah);
        u.sonne.value.copy(ki.m.position);
        ki.m.lookAt(gast);
        ki.m.scale.setScalar((4.4 + 0.25 * u.rede.value) * (1 + 0.01 * atem));
        ki.m.visible = w.da.value > 0.004;
      }
      // ---- the thoughts
      const n = gedanken.filter((g) => !g.geht).length,
        rang = (g) => gedanken.filter((x) => !x.geht).indexOf(g);
      for (const g of [...gedanken]) {
        g.t += dt;
        const w = g.w;
        w.ring.value = zu(w.ring.value, g.art === 'annahme' || g.art === 'frage' ? 1 : 0, dt, 3);
        if (g.geht) {
          g.da = zu(g.da, 0, dt, 2);
          g.s?.setz(g.s.u.da.value * (1 - klemm(dt * 3)));
          if (g.da < 0.01) {
            szene.remove(g.m);
            g.m.material.dispose();
            g.s?.raus();
            gedanken.splice(gedanken.indexOf(g), 1);
            continue;
          }
        } else if (g === jetzt && g.phase === 'wartet' && sicht > 0.5) {
          g.phase = 'spricht';
          g.t = 0;
          worteVon(g);
          g.s.schreibe([{ text: g.satz || g.titel, h: 0.185, dick: 400 }], breite ?? 2.0);
        }
        const lese = 1.6 + 0.035 * (g.satz || g.titel).length;
        if (g.phase === 'spricht') {
          vor(g.ort, 0, 0.13 + g.s.hoehe / 2, MASS.weit);
          const zeigt = weich(g.t / 1.1) * (1 - weich((g.t - lese - 0.9) / 1.1));
          stelle(g.s.m, g.ort, gast);
          g.s.m.scale.setScalar(1 - 0.1 * weich((g.t - lese - 0.9) / 1.1));
          tinte(g.s.u.tinte.value);
          g.s.setz(zeigt * sicht, weich(g.t / 1.2));
          g.da = weich((g.t - lese - 0.8) / 1.2);
          if (g.t > lese + 2) {
            g.phase = 'sinkt';
            g.t = 0;
            g.von.copy(g.ort);
            g.neuText = true;
            g.s.key = null;
            klang?.ton?.(62 + [0, 4, 7, 12][g.i % 4], 0.035, g.i % 2 ? 0.3 : -0.3);
          }
        } else if (g.phase === 'sinkt') {
          const x = weich(g.t / 3.2);
          platz(g.i, _b);
          g.ort.lerpVectors(g.von, _b, x);
          g.ort.y += 0.22 * Math.sin(Math.PI * x);
          if (g.t > 3.2) g.phase = 'ruht';
        } else if (g.phase === 'ruht') {
          if (!g.geht) g.da = zu(g.da, 1, dt, 1.5);
          // two of his own sentences beside the question that joins them; or all together at the end
          const wo = hier.art === 'frage' ? hier.bezug.indexOf(g.id) : -1,
            ziel = d.schluss
              ? bogen(rang(g), n, _b)
              : wo >= 0
                ? breite
                  ? vor(_b, 0, wo ? -0.42 : 0.13 + frage.hoehe + 0.46, MASS.weit + 0.1)
                  : vor(_b, wo ? 1.98 : -1.98, 0.46, MASS.weit + 0.25)
                : platz(g.i, _b);
          g.ort.lerp(ziel, 1 - Math.exp(-dt * (wo >= 0 || d.schluss ? 1.5 : 1.0)));
          _a.subVectors(g.ort, gast).normalize();
          const sieht = wo < 0 && !d.schluss && hier.da * dimm < 2 && _a.dot(blick) > 0.9945 ? 1 : 0;
          g.blick = klemm(g.blick + (sieht ? dt : -dt * 1.4), 0, 1.2);
          const lies =
            wo >= 0
              ? weich((hier.alter - 0.3) / 1.6) * weich(1.15 - g.ort.distanceTo(ziel) / 0.5) * hier.da
              : weich((g.blick - 0.45) / 0.75);
          g.hebt = lies;
          if (lies > 0.004 && !g.geht) {
            worteVon(g);
            _b.copy(g.ort);
            const gr = breite ? 1.1 : 1.35;
            _b.y -= 0.11 + (g.s.hoehe * gr) / 2;
            stelle(g.s.m, _b, gast);
            g.s.m.scale.setScalar(gr);
            tinte(g.s.u.tinte.value, 0.15);
            g.s.setz(lies * sicht);
          } else if (!g.geht) g.s?.setz(0);
        }
        const ruhig = g.phase === 'ruht' ? 0.62 + 0.38 * g.hebt + (d.schluss ? 0.3 : 0) : 1;
        w.da.value = g.da * sicht * ruhig;
        g.m.visible = w.da.value > 0.004;
        g.m.position.copy(g.ort);
        g.m.lookAt(gast);
        w.farbe.value.setRGB(1, u.tag.value > 0.5 ? 0.62 : 0.8, u.tag.value > 0.5 ? 0.22 : 0.56);
      }
      // ---- at the end they belong together
      {
        const p = faden.geometry.attributes.position,
          l = gedanken.filter((g) => !g.geht && g.phase === 'ruht'),
          f = faden.material.uniforms.da;
        f.value = zu(f.value, d.schluss && l.length > 1 ? 1 : 0, dt, d.schluss ? 0.5 : 3);
        faden.visible = f.value * sicht > 0.01;
        if (faden.visible) {
          for (let i = 0; i < 12; i++) {
            const a = l[i],
              b = l[i + 1];
            if (a && b) {
              a.ort.toArray(p.array, i * 6);
              b.ort.toArray(p.array, i * 6 + 3);
            } else p.array.fill(0, i * 6, i * 6 + 6);
          }
          p.needsUpdate = true;
        }
      }
    },
    uebernimm(alt) {
      if (!alt?.daten) return;
      nimm(alt.daten);
      an = alt.an;
      da = alt.an ? 1 : 0;
    },
    raus() {
      tot = true;
      quelle?.removeEventListener?.('stille', hoert);
    },
  };
  let tot = false;
  const quelle = draht?.quelle,
    hoert = (e) => {
      try {
        nimm(JSON.parse(e.data));
      } catch (x) {
        console.error('Stille', x);
      }
    };
  if (server && quelle) {
    quelle.addEventListener('stille', hoert);
    fetch('./stille.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((x) => {
        if (x && !tot && d === LEER) nimm(x);
      })
      .catch(() => {});
  } else server = false; // the first news may have come before this part was there
  return api;
}
