// The bare hands: what they do, in one place and with one meaning everywhere. Few signs, each with an answer in light, and none of them may happen by itself while the visitor is talking.
//   pinch short = choose · pinch and hold = take, in empty air pull oneself along · both hands = larger, smaller · flat right hand to the front = stop, close · left palm to the sky = the map
// The controllers stay equal: z.* of zeiger.js keeps its names, and what is a sign for the hand is a button there (trigger, both triggers, B or Y).
//   haende.bild(dt, z, lage)   directly after zeiger.lies      haende.nach(z)   directly after gehen.bild      haende.zeichne(dt)   once the visitor's place is settled
//   haende.left | right : null with a controller, else { gelenk: { ort, aussen, arm }, mitte, finger, zange, offen }     z.kurz = a tap, true in the picture of letting go
//   haende.zoom : null | { faktor, mitte, dreh, neu }, only while somebody sets haende.zoomFrei      haende.karte : true while the left palm carries the map
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, wuerfler, AUSGABE } from './luft.js';
import { miss, folge } from './handmass.js';
import { baueSpur } from './handspur.js';
const V = THREE.Vector3,
  Q = THREE.Quaternion,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  W = Math.PI / 180,
  VORN = new V(0, 0, -1),
  SEITEN = ['left', 'right'];
const FINGER = ['index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'].map((f) =>
  ['phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map((t) => f + '-' + t),
);
// all measures in metres, seconds and degrees; they were set without a real hand and are meant to be tuned from the lines in leistung.log and from a recording (handspur.mjs).
// Those that belong to the hand itself (MIT_HAND in handmass.js) hold for an average hand and are fitted to the one that is there: h.groesse
export const MASS = {
  zu: 0.017,
  zuMitBrille: 0.03,
  auf: 0.033,
  aufSicher: 0.048,
  handteller: 0.048,
  abriss: 0.3,
  kurz: 0.35,
  kurzWeg: 0.025,
  ruhig: 0.6,
  ruhigRede: 0.35,
  haltZeit: 0.45,
  haltZeitRede: 0.75,
  karteZeit: 0.22,
  karteZeitRede: 0.6,
  zugTempo: 0.3,
  zugRuhe: 0.5,
};
const PUNKTE = 40,
  RING = 170,
  FADEN = 150;

export function baueHaende(welt, szene, klang, { spur: mitSpur = true } = {}) {
  const spur = mitSpur ? baueSpur() : null,
    hatBrille = { left: false, right: false };
  const neu = (seite) => ({
    seite,
    quelle: null,
    orte: null,
    nr: null,
    m: new Float32Array(400),
    da: false,
    weg: 9,
    zu: false,
    dumm: false,
    gilt: false,
    seit: 0,
    los: false,
    verbraucht: false,
    fassbar: false,
    zart: false,
    frisch: 0,
    fern: false,
    ruderUhr: 0,
    start: new V(),
    weit: 0,
    tempo: 0,
    alt: new V(),
    hatAlt: false,
    enge: 0.1,
    engste: 1,
    zange: 0,
    offen: false,
    groesse: 1,
    rohOrt: new V(),
    rohRicht: new V(0, 0, -1),
    teller: new V(),
    aussen: new V(),
    finger: new V(),
    vorn: new V(),
    gelenk: new V(),
    spitze: new V(),
    kniff: new V(),
    ort: new V(),
    richt: new V(0, 0, -1),
    hatStrahl: false,
    verlauf: [],
    fest: new V(),
    festOrt: new V(),
    festK: 0,
    halt: 0,
    haltAus: false,
    blitz: 0,
    blitz2: 0,
    bWar: false,
    welt: { gelenk: { ort: new V(), aussen: new V(), arm: new V() }, mitte: new V(), finger: new V(), zange: 0, offen: false },
  });
  const H = { left: neu('left'), right: neu('right') },
    _a = new V(),
    _b = new V(),
    _c = new V(),
    _q = new Q(),
    rigDreh = new Q(),
    rig = new THREE.Matrix4(),
    kehr = new THREE.Matrix4(),
    kopf = new V(),
    blick = new V(),
    kq = new Q();
  const p = (h, name, aus) => {
    const i = h.nr.get(name) * 16;
    return aus.set(h.m[i + 12], h.m[i + 13], h.m[i + 14]);
  };
  let karteUhr = 0,
    redeUhr = 0,
    zoomA = null;
  const zaehl = { left: null, right: null };
  let berichtUhr = 0;

  // ---- reading the 25 joints, in the space of the room's rig, so that flying does not look like a moving hand
  const lies = (h) => {
    const X = welt.renderer.xr,
      bild = X.getFrame?.(),
      raum = X.getReferenceSpace?.(),
      q = welt.input.xr.getPrimaryInputSource(h.seite);
    if (!q?.hand || !bild || !raum) {
      h.quelle = null;
      return false;
    }
    if (h.quelle !== q) {
      h.quelle = q;
      h.orte = [...q.hand.values()];
      h.nr = new Map([...q.hand.keys()].map((n, i) => [n, i]));
      if (h.m.length !== h.orte.length * 16) h.m = new Float32Array(h.orte.length * 16);
      h.hatAlt = h.hatStrahl = false;
    }
    try {
      if (bild.fillPoses) {
        if (!bild.fillPoses(h.orte, raum, h.m)) return false;
      } else
        for (let i = 0; i < h.orte.length; i++) {
          const o = bild.getJointPose(h.orte[i], raum);
          if (!o) return false;
          h.m.set(o.transform.matrix, i * 16);
        }
    } catch {
      return false;
    }
    return Number.isFinite(h.m[12]) && h.m[15] !== 0;
  };
  const deute = (h, dt) => {
    h.groesse = folge(h.groesse, miss(h.m, h.nr), dt, h.zu);
    const s = h.groesse;
    p(h, 'wrist', h.gelenk);
    p(h, 'index-finger-phalanx-proximal', _a);
    p(h, 'pinky-finger-phalanx-proximal', _b);
    p(h, 'middle-finger-phalanx-proximal', _c);
    h.vorn.subVectors(_c, h.gelenk).normalize();
    h.teller.copy(h.gelenk).lerp(_c, 0.72);
    _a.sub(_b);
    h.aussen.crossVectors(h.vorn, _a);
    if (h.seite === 'left') h.aussen.negate();
    h.aussen.normalize();
    h.tempo = h.hatAlt ? zu(h.tempo, h.teller.distanceTo(h.alt) / Math.max(dt, 0.004), dt, 14) : 0;
    h.alt.copy(h.teller);
    h.hatAlt = true;
    // flat = all four fingers long and in line with the hand
    let lang = 1;
    for (const f of FINGER) {
      p(h, f[0], _a);
      let summe = 0;
      _b.copy(_a);
      for (let i = 1; i < 4; i++) {
        p(h, f[i], _c);
        summe += _c.distanceTo(_b);
        _b.copy(_c);
      }
      _b.sub(_a);
      const l = _b.length();
      lang = Math.min(lang, l / Math.max(summe, 0.01), 0.45 + (0.6 * _b.dot(h.vorn)) / Math.max(l, 0.001));
    }
    p(h, 'index-finger-tip', h.finger);
    p(h, 'thumb-tip', _a);
    h.enge = _a.distanceTo(h.finger);
    h.kniff.copy(_a).lerp(h.finger, 0.5);
    h.lang = lang;
    h.offen = lang > (h.offen ? 0.84 : 0.9) && h.enge > 0.045 * s;
    h.zange = klemm((0.062 * s - h.enge) / (0.044 * s));
  };
  // Meta's own judgement and the measured distance of the fingertips together; a closed fist is no pinch
  const kneift = (h, brille) => {
    const s = h.groesse;
    if (h.zu) return !(h.enge > MASS.aufSicher * s || (h.enge > MASS.auf * s && !brille));
    if (h.finger.distanceTo(h.teller) < MASS.handteller * s) return false;
    return h.enge < MASS.zu * s || (brille && h.enge < MASS.zuMitBrille * s);
  };

  // ---- a calmer ray: still when the hand is still, quick when it is quick. Closing the fingers tears the ray away, so the choice is made where it pointed a moment earlier.
  const strahle = (h, z, dt) => {
    _a.copy(z.ort).applyMatrix4(kehr);
    _b.copy(z.richt).transformDirection(kehr);
    h.rohOrt.copy(_a);
    h.rohRicht.copy(_b);
    if (!h.hatStrahl) {
      h.ort.copy(_a);
      h.richt.copy(_b);
      h.hatStrahl = true;
      h.verlauf.length = 0;
    }
    const w = h.richt.angleTo(_b) / Math.max(dt, 0.004),
      s = h.ort.distanceTo(_a) / Math.max(dt, 0.004);
    h.richt.lerp(_b, 1 - Math.exp(-6.283 * dt * (1.3 + 1.6 * w))).normalize();
    h.ort.lerp(_a, 1 - Math.exp(-6.283 * dt * (2 + 14 * s)));
    for (const v of h.verlauf) v.t += dt;
    h.verlauf.push({ t: 0, ort: h.ort.clone(), richt: h.richt.clone() });
    while (h.verlauf[0].t > 0.16) h.verlauf.shift();
  };
  const setze = (h, z) => {
    _a.copy(h.ort);
    _b.copy(h.richt);
    if (h.festK > 0.01) {
      _a.lerp(h.festOrt, h.festK);
      _b.lerp(h.fest, h.festK).normalize();
    }
    z.ort.copy(_a).applyMatrix4(rig);
    z.richt.copy(_b).transformDirection(rig);
    (z.strahlDreh ??= new Q()).setFromUnitVectors(VORN, z.richt);
    z.spitze.copy(z.ort).addScaledVector(z.richt, 0.42);
  };

  // ---- the light that answers: a spark between thumb and finger, a ring in the palm that closes, a thread between both hands
  const n = 2 * (PUNKTE + RING) + FADEN,
    r = wuerfler(23),
    wer = new Float32Array(n * 4);
  {
    let k = 0;
    for (let s = 0; s < 2; s++) {
      for (let i = 0; i < PUNKTE; i++) wer.set([s, r(), r(), i ? 0.06 + 0.94 * r() : 0], 4 * k++);
      for (let i = 0; i < RING; i++) wer.set([2 + s, (i + 0.5) / RING, r(), r()], 4 * k++);
    }
    for (let i = 0; i < FADEN; i++) wer.set([4, (i + 0.5) / FADEN, r(), r()], 4 * k++);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('wer', new THREE.BufferAttribute(wer, 4));
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const paar = (f) => ({ value: [f(), f()] }),
    vec = () => new V(),
    vier = () => new THREE.Vector4();
  const u = {
    zeit: geteilt.zeit,
    pix: geteilt.pix,
    kniff: paar(vec),
    teller: paar(vec),
    quer: paar(vec),
    hoch: paar(vec),
    wie: paar(vier),
    ring: paar(vier),
    faden: { value: 0 },
  }; // wie: spark, pressed, flash, counts · ring: strength, closed, burst, -
  const licht = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      uniforms: u,
      vertexShader: `attribute vec4 wer; varying vec3 f; varying float glut; uniform float zeit,pix,faden; uniform vec3 kniff[2],teller[2],quer[2],hoch[2]; uniform vec4 wie[2],ring[2];
    void main(){ int art=int(wer.x+.5); vec3 P,c; float h,gr=1.; glut=0.; vec3 warm=vec3(1.,.86,.66);
      if(art<2){ vec4 w=wie[art]; float a=wer.y*6.283+zeit*(.8+wer.w*1.6), b=acos(2.*wer.z-1.); vec3 d=vec3(sin(b)*cos(a),cos(b),sin(b)*sin(a)); bool kern=wer.w<.05; P=kniff[art]+d*(kern?0.:mix(.030,.011,w.y)*(.35+.65*wer.w)+.075*w.z*wer.w); c=mix(vec3(.55,.55,.72),kern?vec3(1.,.52,.22):warm,w.w); h=w.x*(kern?w.x*(.3+.7*w.y)*.55:.75+.5*sin(zeit*7.+wer.y*40.))*(.6+.6*w.y)*mix(.3,1.,w.w)+w.z*(1.-w.z)*(kern?.5:1.4); gr=kern?26.+14.*w.z:1.9; if(kern) glut=1.; }
      else if(art<4){ int s=art-2; vec4 w=ring[s]; float a=(wer.y-.25)*6.283, zuTeil=smoothstep(-.02,.02,w.y-wer.y); float R=.078+.05*w.z+(wer.z-.5)*.004*(1.+6.*w.z); P=teller[s]+(quer[s]*cos(a)-hoch[s]*sin(a))*R; c=mix(warm,vec3(1.,.66,.34),zuTeil*.7); h=w.x*mix(.20+.12*sin(zeit*3.+wer.w*20.),.95,zuTeil)*(1.-w.z); gr=mix(1.5,3.6,zuTeil)+3.*w.z; }
      else { float t=wer.y; vec3 A=kniff[0],B=kniff[1]; P=mix(A,B,t)+vec3(sin(t*19.+zeit*2.),sin(t*23.-zeit*1.7),sin(t*17.+zeit*1.3))*.0045*sin(t*3.1416)*(.4+wer.z); c=mix(vec3(1.,.72,.42),vec3(.80,.74,1.),wer.w*.6); float puls=pow(.5+.5*sin(abs(t-.5)*26.-zeit*5.),3.); h=faden*(.40+.55*puls); gr=2.+1.8*puls; }
      vec4 e=viewMatrix*vec4(P,1.); gl_Position=projectionMatrix*e; float px=.0013*gr*projectionMatrix[1][1]*pix/max(-e.z,.08); gl_PointSize=clamp(px,1.5,110.); f=c*h; if(h<.004) gl_Position=vec4(0.,0.,9.,1.); }`,
      fragmentShader: `varying vec3 f; varying float glut; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(glut>.5?(f*(exp(-d*26.)-.0015)*.6+(f+.12*f.r)*exp(-d*260.)*2.2):f*(exp(-d*20.)*.6+exp(-d*110.)),1.); ${AUSGABE} }`,
    }),
  );
  licht.frustumCulled = false;
  licht.renderOrder = 92;
  licht.visible = false;
  licht.raycast = () => {};
  szene.add(licht);

  // ---- a line in leistung.log: what really arrives from the headset. Nobody can see that from the outside.
  const zaehle = (s) => (zaehl[s] ??= { bilder: 0, abrisse: 0, kniffe: 0, verschluckt: 0, brille: 0, engste: 0, halt: 0, karte: 0 }),
    berichte = (grund) => {
      const seiten = {};
      for (const s of SEITEN)
        if (zaehl[s]?.bilder) {
          const { engste, ...rest } = zaehl[s],
            q = H[s].quelle;
          seiten[s] = {
            ...rest,
            engsteMm: rest.kniffe ? +((engste / rest.kniffe) * 1000).toFixed(1) : null,
            groesse: +H[s].groesse.toFixed(2),
            art: q?.profiles?.[0],
            tasten: q?.gamepad?.buttons.length ?? 0,
            gelenke: H[s].orte?.length ?? 0,
          };
        }
      if (!Object.keys(seiten).length) return;
      zaehl.left = zaehl.right = null;
      berichtUhr = 0;
      fetch('./leistung', { method: 'POST', body: JSON.stringify({ hand: grund, ...seiten }) }).catch(() => {});
    };
  let gemeldet = false;

  const api = {
    MASS,
    H,
    left: null,
    right: null,
    karte: false,
    zoom: null,
    zoomFrei: false,
    haltbar: null,
    get redet() {
      return redeUhr > 0;
    },
    spur,
    // lage: { imVR, redet, halte: [{ id, geht, tu, nurHand }] }; the first entry that can be stopped is meant. Without one the flat hand is just a hand.
    bild(dt, z, { imVR, redet = false, halte = [] } = {}) {
      rig.copy(welt.player.matrixWorld);
      kehr.copy(rig).invert();
      welt.camera.getWorldPosition(kopf).applyMatrix4(kehr);
      welt.camera.getWorldQuaternion(kq);
      blick.set(0, 0, -1).applyQuaternion(kq).transformDirection(kehr);
      const spricht = redet;
      redeUhr = redet ? 1.2 : redeUhr - dt;
      redet = redeUhr > 0;
      api.haltbar = imVR ? (halte.find((x) => x.geht()) ?? null) : null;
      for (const s of SEITEN) {
        const h = H[s],
          a = z[s];
        a.kurz = false;
        const brille = (hatBrille[s] = a.druck),
          war = h.da,
          nackt = imVR && a.da && a.hand;
        h.da = nackt && lies(h);
        if (h.da) {
          const k = zaehle(s),
            fern = (h.fern = war ? h.fern && h.frisch > 0 : h.weg > MASS.abriss);
          k.bilder++;
          h.frisch = war ? h.frisch - dt : 0.08;
          if (h.weg > 0 && h.weg < 3 && !war) k.abrisse++;
          h.weg = 0;
          deute(h, dt);
          strahle(h, a, dt);
          const vor = h.zu;
          let auf = kneift(h, brille);
          if (vor && !auf && h.frisch > 0) auf = true;
          if (auf && !vor) {
            // does it count? A pinch in the middle of a wave, or one that points at the visitor or behind, is talk
            _a.subVectors(h.teller, kopf).normalize();
            h.dumm =
              fern ||
              h.tempo > (redet ? MASS.ruhigRede : MASS.ruhig) ||
              h.richt.dot(blick) < 0.2 ||
              (redet && _a.angleTo(blick) > 50 * W) ||
              (api.karte && s === 'left');
            h.engste = h.enge;
            if (h.dumm) k.verschluckt++;
            else {
              k.kniffe++;
              h.blitz = 1;
              const v = h.verlauf[0];
              h.festK = v.richt.angleTo(h.richt) < 8 * W ? 1 : 0;
              h.fest.copy(v.richt);
              h.festOrt.copy(v.ort);
            }
            if (brille) k.brille++;
          }
          h.zu = auf;
          if (auf) h.engste = Math.min(h.engste, h.enge);
          else if (vor) {
            if (!h.dumm) k.engste += h.engste;
          }
          const gilt = auf && !h.dumm,
            galt = h.gilt;
          h.gilt = gilt;
          a.start = gilt && !galt;
          a.ende = !gilt && galt;
          a.druck = gilt;
          if (!a.start) h.festK *= Math.exp(-dt * 7);
          setze(h, a);
        } else {
          h.weg += dt;
          h.hatAlt = h.hatStrahl = false;
          if (h.gilt && h.weg < MASS.abriss && imVR && !(a.da && !a.hand)) {
            a.da = a.hand = a.druck = true;
            a.start = a.ende = false;
            a.stick = null;
            setze(h, a);
          } // the cameras lost the hand for a moment: what it holds stays where it is
          else {
            if (h.gilt) {
              a.schwung.set(0, 0, 0);
              a.drehschwung.set(0, 0, 0);
            }
            h.zu = h.gilt = false;
          }
        }
        // a tap or a pull? Both begin the same way; the way of the hand decides
        if (a.start) {
          h.seit = 0;
          h.weit = 0;
          h.los = h.verbraucht = false;
          a.daneben = false;
          h.fassbar = !redet && (h.tempo < MASS.zugTempo || h.ruderUhr > 0);
          h.start.copy(a.ort).applyMatrix4(kehr);
        } else h.seit += dt;
        h.ruderUhr -= dt;
        if (a.druck || a.ende) h.weit = Math.max(h.weit, _a.copy(a.ort).applyMatrix4(kehr).distanceTo(h.start));
        if (h.weit > MASS.kurzWeg || h.seit > MASS.kurz) h.los = true;
        if (h.seit > MASS.zugRuhe && h.weit < MASS.kurzWeg) h.fassbar = true;
        if (a.ende) a.kurz = !h.los && !h.verbraucht;
        // the same stop with a controller: B or Y, when nothing is held
        const b = !!a.sinkt;
        if (imVR && !a.hand && b && !h.bWar && !a.haelt && !a.schafft && api.haltbar && !api.haltbar.nurHand) {
          api.haltbar.tu();
          a.keinSinken = true;
          a.sinkt = false;
          klang?.tipp?.();
        }
        h.bWar = b;
      }

      spur?.bild(dt, imVR, H, hatBrille, kopf, _q.copy(kq).premultiply(rigDreh.setFromRotationMatrix(kehr)), spricht);

      // ---- both hands: larger, smaller, turned
      const L = z.left,
        R = z.right,
        frei = (a) => a.da && a.druck && !a.haelt && !a.schafft && !a.regler;
      if (api.zoomFrei && imVR && frei(L) && frei(R)) {
        _a.subVectors(R.ort, L.ort);
        const d = Math.max(0.05, _a.length()),
          w = Math.atan2(-_a.z, _a.x),
          neu = !zoomA;
        if (neu) zoomA = { d, w, faktor: 1, dreh: 0, mitte: new V() };
        H.left.verbraucht = H.right.verbraucht = true;
        const dw = Math.atan2(Math.sin(w - zoomA.w), Math.cos(w - zoomA.w));
        zoomA.w = w;
        if (Math.hypot(_a.x, _a.z) > 0.06) zoomA.dreh += dw;
        zoomA.faktor = neu ? 1 : zu(zoomA.faktor, d / zoomA.d, dt, 22);
        zoomA.mitte.copy(L.ort).lerp(R.ort, 0.5);
        api.zoom = { faktor: zoomA.faktor, mitte: zoomA.mitte, dreh: zoomA.dreh, neu };
      } else {
        api.zoom = null;
        zoomA = null;
      }

      // ---- the two signs without a pinch: only looked at, only at rest, never with both hands at once (that is how people talk).
      // Stop belongs to the right hand alone: the left one, held like that, would show its back and with it the watch.
      const sicht = (h, grad) => {
          _a.subVectors(h.teller, kopf);
          const weit = _a.length();
          return weit > 0.2 && weit < 0.85 && _a.divideScalar(weit).angleTo(blick) < grad * W;
        },
        leer = (h, a) => h.da && !a.druck && !a.haelt && !a.schafft && !a.regler;
      const flach = (h, a) => {
          if (!leer(h, a) || !h.offen || !sicht(h, h.halt > 0 ? 40 : 32)) return false;
          return (
            -h.aussen.dot(_a) > (h.halt > 0 ? 0.62 : 0.76) && h.vorn.y > (h.halt > 0 ? 0.5 : 0.65) && h.tempo < (h.halt > 0 ? 0.45 : 0.25)
          );
        },
        fl = flach(H.left, L),
        fr = flach(H.right, R);
      {
        const h = H.right;
        if (!fr) h.haltAus = false;
        const los = fr && !fl && !h.haltAus && !!api.haltbar;
        h.halt = klemm(
          h.halt +
            dt / (los ? (api.haltbar.zeit ? api.haltbar.zeit * (redet ? 1.5 : 1) : redet ? MASS.haltZeitRede : MASS.haltZeit) : -0.18),
        );
        if (h.halt >= 1 && los) {
          h.halt = 0;
          h.haltAus = true;
          h.blitz2 = 1;
          zaehle(h.seite).halt++;
          api.haltbar.tu();
          klang?.waehlt?.();
        }
      }
      const hl = H.left,
        himmel = (h) => h.da && -h.aussen.y > (api.karte && h === hl ? 0.5 : 0.74),
        auf =
          leer(hl, L) &&
          himmel(hl) &&
          !himmel(H.right) &&
          sicht(hl, api.karte ? 50 : 36) &&
          _a.y < 0 &&
          (api.karte || (hl.offen && hl.tempo < 0.3));
      karteUhr = auf ? Math.min(1, karteUhr + dt / (redet ? MASS.karteZeitRede : MASS.karteZeit)) : Math.max(0, karteUhr - dt / 0.15);
      const karte = api.karte ? karteUhr > 0 : karteUhr >= 1;
      if (karte && !api.karte) zaehle('left').karte++;
      api.karte = karte;

      // a pull through the air waits for a real movement, and never happens during a zoom. Out of a moving hand, or while talking, the air has to be held still for half a second first.
      for (const s of SEITEN) {
        const a = z[s],
          h = H[s];
        h.zog = !!a.zieht;
        h.zart = h.zog && !h.fassbar;
        if (h.zog && h.fassbar && h.weit > 0.1) h.ruderUhr = 1.5;
        /* pulling hand over hand */ if (a.zieht && a.hand && (h.verbraucht || !h.fassbar || h.weit < MASS.kurzWeg)) {
          a.zieht = false;
          if (h.weit >= MASS.kurzWeg) h.verbraucht = true;
        }
      }
      if (H.left.da || H.right.da) {
        if (!gemeldet && (zaehl.left?.bilder ?? 0) + (zaehl.right?.bilder ?? 0) > 60) {
          gemeldet = true;
          berichte('zum ersten Mal erkannt');
        }
        if ((berichtUhr += dt) > 60) berichte('Minute');
      } else if (berichtUhr > 0 && H.left.weg > 3 && H.right.weg > 3) berichte('Hände weg');
    },
    nach(z) {
      for (const s of SEITEN) if (H[s].zog) z[s].zieht = true;
    },
    zeichne(dt) {
      rig.copy(welt.player.matrixWorld);
      let da = false;
      SEITEN.forEach((s, i) => {
        const h = H[s],
          w = u.wie.value[i],
          o = u.ring.value[i],
          x = h.welt;
        h.blitz = Math.max(0, h.blitz - dt * 4);
        h.blitz2 = Math.max(0, h.blitz2 - dt * 2.6);
        if (h.da) {
          x.gelenk.ort.copy(h.gelenk).applyMatrix4(rig);
          x.gelenk.aussen.copy(h.aussen).transformDirection(rig);
          x.gelenk.arm.copy(h.vorn).negate().transformDirection(rig);
          x.mitte.copy(h.teller).applyMatrix4(rig);
          x.finger.copy(h.finger).applyMatrix4(rig);
          x.zange = h.zange;
          x.offen = h.offen;
          u.kniff.value[i].copy(h.kniff).applyMatrix4(rig);
          u.teller.value[i].copy(h.teller).addScaledVector(h.aussen, -0.015).applyMatrix4(rig);
          u.hoch.value[i].copy(h.vorn).transformDirection(rig);
          u.quer.value[i].crossVectors(h.vorn, h.aussen).transformDirection(rig);
        }
        api[s] = h.da ? x : null;
        w.set(
          zu(w.x, h.da ? h.zange : 0, dt, 20),
          zu(w.y, h.zu && !h.dumm ? 1 : 0, dt, 24),
          h.blitz,
          zu(w.w, h.zu && h.dumm ? 0 : h.zu && h.zart ? 0.3 : 1, dt, 20),
        );
        const feuert = h.blitz2 > 0;
        o.set(feuert ? 1 : zu(o.x, h.halt > 0.02 ? 1 : 0, dt, 12), feuert ? 1 : h.halt, feuert ? 1 - h.blitz2 : 0, 0);
        da ||= w.x > 0.02 || w.z > 0.01 || o.x > 0.02;
      });
      u.faden.value = zu(u.faden.value, api.zoom && H.left.da && H.right.da ? 1 : 0, dt, 9);
      licht.visible = da || u.faden.value > 0.02;
    },
    raus() {
      spur?.ende();
      berichte('Tausch');
      szene.remove(licht);
      g.dispose();
      licht.material.dispose();
    },
  };
  return api;
}
