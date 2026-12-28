// The watch: what is being worked on, drawn in light above the left wrist. It is there only while the visitor holds the back of the wrist towards the eyes and looks at it, like at a wristwatch.
// The back of the hand on purpose: the palm turned to the face, with a pinch, belongs to the headset's own menu. When something waits for the visitor it glows for a moment and the controller hums softly.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, wuerfler, AUSGABE } from './luft.js';
import { T } from './sprache.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t));
const TON = { arbeitet: '#5c9dff', fertig: '#4dffa0', braucht: '#ff9a1f' },
  SCHRIFT = { arbeitet: '#a9c9ff', fertig: '#8fffc4', braucht: '#ffbe6b' };
// the wrist as seen from the place where the hand holds something: -x leaves the back of the left hand (+x that of the right one), +y runs along the forearm to the elbow
export const SEITE = 'left'; // the menu of the room (raummenue.js) takes the other wrist by itself
const AUSSEN = SEITE === 'left' ? -1 : 1,
  GELENK = new V(0.04 * AUSSEN, 0.085, 0.012),
  RING = 260,
  PLAETZE = 6,
  SPUR = 14,
  TASTEN = 6,
  TF = 40,
  W = 1024,
  H = 640,
  BREIT = 0.235;
export function baueUhr(welt, szene) {
  const z = wuerfler(5),
    n = RING + PLAETZE * SPUR,
    g = new THREE.BufferGeometry(),
    wer = new Float32Array(n * 4);
  for (let i = 0; i < n; i++)
    wer.set(i < RING ? [0, z(), z(), z()] : [1 + Math.floor((i - RING) / SPUR), (i - RING) % SPUR, z(), z()], i * 4);
  g.setAttribute('wer', new THREE.BufferAttribute(wer, 4));
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const u = {
    ...geteilt,
    da: { value: 0 },
    ruf: { value: 0 },
    uhr: { value: 0 },
    verbunden: { value: 0 },
    laut: { value: 0 },
    farbe: { value: Array.from({ length: PLAETZE }, () => new THREE.Vector4()) },
  };
  const ring = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      uniforms: u,
      // a fine circle of sparks lying on the wrist, and on it one light for each piece of work
      vertexShader: `attribute vec4 wer; uniform float pix,uhr,da,ruf,verbunden,laut; uniform vec4 farbe[${PLAETZE}]; varying vec3 f; void main(){ vec3 P,c; float h,gr=1.,auf=max(da,ruf);
      if(wer.x<.5){ float a=wer.y*6.28318+uhr*.10, r=.031*(.55+.45*auf)*(1.+.22*laut)+(wer.z-.5)*(wer.w-.5)*.007; P=vec3((wer.w-.5)*.003,cos(a)*r,sin(a)*r); c=mix(mix(vec3(.55,.55,.70),vec3(1.,.66,.34),verbunden),vec3(1.,.50,.08),ruf); h=auf*(.30+.55*wer.z+.5*ruf*(.5+.5*sin(uhr*5.))+1.3*laut); }
      else { int i=int(wer.x-.5); vec4 k=farbe[i]; float a=.5236+float(i)*1.0472; bool kern=wer.y<.5; vec3 s=vec3(wer.z-.5,wer.w-.5,fract(wer.z*7.)-.5)*(kern?0.:.009); P=vec3(.002,cos(a)*.031,sin(a)*.031)+s; c=k.rgb; h=k.a*da*(kern?1.7:.6*(.6+.4*sin(uhr*4.+wer.y))); gr=kern?5.5:1.; }
      vec4 e=modelViewMatrix*vec4(P,1.); gl_Position=projectionMatrix*e; float px=.0011*gr*projectionMatrix[1][1]*pix/max(-e.z,.08); gl_PointSize=clamp(px,1.5,48.); f=c*h; if(h<.004) gl_Position=vec4(0.,0.,9.,1.); }`,
      fragmentShader: `varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(f*(exp(-d*22.)*.7+exp(-d*110.)),1.); ${AUSGABE} }`,
    }),
  );
  ring.frustumCulled = false;
  ring.renderOrder = 91;
  ring.visible = false;
  ring.raycast = () => {};
  szene.add(ring);
  // the words float just above the wrist and always stand upright for the eyes; behind them only a breath of dark mist, no plate
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const s = c.getContext('2d'),
    bild = new THREE.CanvasTexture(c);
  bild.colorSpace = THREE.SRGBColorSpace;
  bild.anisotropy = 8;
  bild.generateMipmaps = true;
  bild.minFilter = THREE.LinearMipmapLinearFilter;
  const uw = { t: { value: bild }, da: { value: 0 }, hoch: { value: 0.5 }, hell: { value: 0 } },
    worte = new THREE.Mesh(
      new THREE.PlaneGeometry(BREIT, (BREIT * H) / W),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        uniforms: uw,
        vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float da,hoch,hell; void main(){ vec4 b=texture2D(t,u); vec2 q=vec2((u.x-.5)*2.,(u.y-hoch*.5)/max(hoch*.5,.12)); float dunst=mix(.84*smoothstep(1.,.35,abs(q.x))*smoothstep(1.25,.45,abs(q.y)),.90*smoothstep(1.,.90,abs(q.x))*smoothstep(1.25,.95,abs(q.y)),hell); float a=max(b.a,dunst); gl_FragColor=vec4(mix(vec3(.004,.005,.014),b.rgb/max(b.a,.001),b.a),a*da); ${AUSGABE} }`,
      }),
    );
  worte.renderOrder = 90;
  worte.frustumCulled = false;
  worte.visible = false;
  worte.raycast = () => {};
  szene.add(worte);
  const passt = (t, breit) => {
    if (s.measureText(t).width <= breit) return t;
    while (t.length > 1 && s.measureText(t + ' …').width > breit) t = t.slice(0, -1);
    return t.trimEnd() + ' …';
  };
  const brich = (t, breit) => {
    const a = t.split(' ');
    let x = a.shift() ?? '';
    while (a.length && s.measureText(x + ' ' + a[0]).width <= breit) x += ' ' + a.shift();
    return a.length ? [x, passt(a.join(' '), breit)] : [passt(x, breit)];
  };
  const KOPF = '600 46px "Segoe UI", system-ui, sans-serif',
    TITEL = '600 50px "Segoe UI", system-ui, sans-serif',
    WAS = '500 43px "Segoe UI", system-ui, sans-serif',
    LINKS = 84,
    PLATZ = W - LINKS - 40;
  let steht = '';
  // from the bottom up, so that the words begin right above the wrist whatever their number
  const schreibe = (lage, kopf) => {
    const alle = [...lage.arbeiten].sort((a, b) => (b.zustand === 'braucht') - (a.zustand === 'braucht') || (b.seit ?? 0) - (a.seit ?? 0)),
      j = JSON.stringify([kopf, kopf?.nur ? 0 : alle.map((a) => [a.id, a.zustand, a.titel, a.was]), lage.verbunden, lage.stimme]);
    if (j === steht) return;
    steht = j;
    if (kopf?.nur) {
      s.font = TITEL;
      const w = kopf.text.split(' '),
        z2 = [''];
      while (w.length) {
        const n = w.pop(),
          t = z2[0] ? n + ' ' + z2[0] : n;
        if (s.measureText(t).width <= PLATZ) z2[0] = t;
        else if (z2.length < 2) z2.unshift(n);
        else {
          z2[0] = '… ' + z2[0];
          break;
        }
      }
      alle.length = 0;
      kopf = { ...kopf, zeilen: z2 };
    } // while he speaks into it, the watch shows his words and nothing else, the newest at the end
    const zeilen = kopf?.nur
        ? kopf.zeilen.map((t) => ({ f: TITEL, h: 64, c: SCHRIFT.braucht, t }))
        : kopf
          ? [{ f: KOPF, h: 74, c: kopf.wartet ? SCHRIFT.braucht : '#fff6e8', t: kopf.text }]
          : [],
      mehr = alle.length > 3 ? alle.length - 3 : 0;
    for (const a of alle.slice(0, 3)) {
      s.font = WAS;
      const t =
          a.zustand === 'braucht'
            ? a.was
              ? T('braucht dich: {0}', a.was)
              : T('braucht dich')
            : a.zustand === 'fertig'
              ? a.was
                ? T('fertig: {0}', a.was)
                : T('fertig')
              : a.was || T('arbeitet'),
        w = a.zustand === 'braucht' ? brich(t, PLATZ) : [passt(t, PLATZ)];
      zeilen.push(
        { f: TITEL, h: 60, c: '#fff6e8', t: a.titel, punkt: TON[a.zustand] },
        ...w.map((t, i) => ({ f: WAS, h: i === w.length - 1 ? 66 : 48, c: SCHRIFT[a.zustand], t })),
      );
    }
    if (!alle.length && !kopf) zeilen.push({ f: TITEL, h: 66, c: '#fff6e8', t: T('Gerade läuft nichts') });
    if (!kopf?.nur) {
      const stimme = lage.stimme
        ? T('Stimme verbunden')
        : lage.verbunden
          ? T('Gespräch erkannt, Stimme noch nicht gehört')
          : T('Stimme nicht verbunden');
      zeilen.push({
        f: WAS,
        h: 52,
        c: '#c4bfd2',
        t: (mehr ? T('+ {0} weitere', mehr) + ' · ' : '') + stimme,
        punkt: lage.stimme ? '#ffb877' : '#77738a',
      });
    }
    s.clearRect(0, 0, W, H);
    s.textBaseline = 'alphabetic';
    s.shadowColor = '#04030c';
    s.shadowBlur = 10;
    const hoch = zeilen.reduce((a, x) => a + x.h, 0) + 24;
    let y = H - hoch;
    for (const x of zeilen) {
      y += x.h;
      if (x.punkt) {
        s.fillStyle = x.punkt;
        s.beginPath();
        s.arc(50, y - 28, 11, 0, 7);
        s.fill();
      }
      s.font = x.f;
      s.fillStyle = x.c;
      s.fillText(passt(x.t, PLATZ), LINKS, y - 13);
    }
    uw.hoch.value = hoch / H;
    bild.needsUpdate = true;
  };
  // the quick reach: up to five sparks in a row below the wrist, each with its name. The tip of the other hand touches one, or its ray points at one and the trigger takes it
  const FACH = 256,
    ENG = 0.046,
    tg = new THREE.BufferGeometry(),
    tw = new Float32Array((TASTEN + 1) * TF * 4);
  for (let i = 0; i < (TASTEN + 1) * TF; i++) tw.set([Math.floor(i / TF), i % TF, z(), z()], i * 4);
  tg.setAttribute('wer', new THREE.BufferAttribute(tw, 4));
  tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array((TASTEN + 1) * TF * 3), 3));
  const tp = Array.from({ length: TASTEN + 1 }, () => new V()),
    tu = {
      ...geteilt,
      uhr: u.uhr,
      da: u.da,
      platz: { value: tp },
      art: { value: Array.from({ length: TASTEN + 1 }, () => new THREE.Vector3()) },
    }; // art: there, near, on
  const tasten = new THREE.Points(
    tg,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      uniforms: tu,
      vertexShader: `attribute vec4 wer; uniform float pix,uhr,da; uniform vec3 platz[${TASTEN + 1}],art[${TASTEN + 1}]; varying vec3 f; void main(){ int i=int(wer.x+.5); vec3 k=art[i]; bool kern=wer.y<.5; float a=wer.z*6.28318+uhr*(.3+1.6*k.y)*(.5+wer.w), b=wer.w*6.28318+uhr*.4, r=(.0075+.0035*fract(wer.z*9.7))*(1.+.35*k.y); vec3 P=platz[i]+(kern?vec3(0.):vec3(cos(a)*cos(b),sin(b),sin(a)*cos(b))*r); vec4 e=viewMatrix*vec4(P,1.); gl_Position=projectionMatrix*e; gl_PointSize=clamp((kern?.013+.006*k.y:.0013)*projectionMatrix[1][1]*pix/max(-e.z,.08),1.5,64.); f=mix(mix(vec3(.62,.66,1.),vec3(1.,.72,.40),k.z),vec3(1.,.93,.80),k.y)*(kern?.9+.8*k.y:.5+.4*k.y)*da*k.x; if(da*k.x<.01) gl_Position=vec4(0.,0.,9.,1.); }`,
      fragmentShader: `varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(f*(exp(-d*22.)*.7+exp(-d*110.)),1.); ${AUSGABE} }`,
    }),
  );
  tasten.frustumCulled = false;
  tasten.renderOrder = 92;
  tasten.visible = false;
  tasten.raycast = () => {};
  szene.add(tasten);
  const tc = document.createElement('canvas');
  tc.width = FACH * TASTEN;
  tc.height = 96;
  const ts = tc.getContext('2d'),
    tb = new THREE.CanvasTexture(tc);
  tb.colorSpace = THREE.SRGBColorSpace;
  tb.anisotropy = 8;
  tb.generateMipmaps = true;
  tb.minFilter = THREE.LinearMipmapLinearFilter;
  let tSteht = '';
  const schild = new THREE.Mesh(
    new THREE.PlaneGeometry(ENG * TASTEN, (ENG * 96) / FACH),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      uniforms: { t: { value: tb }, da: u.da },
      vertexShader: worte.material.vertexShader,
      fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float da; void main(){ vec4 b=texture2D(t,u); gl_FragColor=vec4(b.rgb/max(b.a,.001),b.a*da); ${AUSGABE} }`,
    }),
  );
  schild.renderOrder = 90;
  schild.frustumCulled = false;
  schild.visible = false;
  schild.raycast = () => {};
  szene.add(schild);
  const grund = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      uniforms: { da: u.da },
      vertexShader: worte.material.vertexShader,
      fragmentShader: `varying vec2 u; uniform float da; void main(){ vec2 q=abs(u-.5)*2.; gl_FragColor=vec4(.010,.012,.026,.90*da*smoothstep(1.,.86,q.x)*smoothstep(1.,.62,q.y)); ${AUSGABE} }`,
    }),
  );
  grund.renderOrder = 89;
  grund.frustumCulled = false;
  grund.visible = false;
  grund.raycast = () => {};
  szene.add(grund);
  // the face of the watch is a point of its own, the same one in every room: the pause. It never moves, whatever stands in the row below
  const mc = document.createElement('canvas');
  mc.width = 256;
  mc.height = 80;
  const ms = mc.getContext('2d'),
    mb = new THREE.CanvasTexture(mc);
  mb.colorSpace = THREE.SRGBColorSpace;
  mb.anisotropy = 8;
  const mitteWort = new THREE.Mesh(
    new THREE.PlaneGeometry(0.05, (0.05 * 80) / 256),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      uniforms: { t: { value: mb }, da: u.da },
      vertexShader: worte.material.vertexShader,
      fragmentShader: schild.material.fragmentShader,
    }),
  );
  mitteWort.renderOrder = 90;
  mitteWort.frustumCulled = false;
  mitteWort.visible = false;
  mitteWort.raycast = () => {};
  szene.add(mitteWort);
  let mSteht = '';
  const benenne = (n) => {
    if (n === mSteht) return;
    mSteht = n;
    ms.clearRect(0, 0, 256, 80);
    ms.font = '600 50px "Segoe UI", system-ui, sans-serif';
    ms.textAlign = 'center';
    ms.textBaseline = 'middle';
    ms.fillStyle = '#ffcf9a';
    ms.shadowColor = '#04030c';
    ms.shadowBlur = 12;
    for (let k = 0; k < 2; k++) ms.fillText(n, 128, 40, 250);
    mb.needsUpdate = true;
  };
  const beschrifte = (l) => {
    const j = l.join('|');
    if (j === tSteht) return;
    tSteht = j;
    ts.clearRect(0, 0, tc.width, 96);
    ts.font = '600 48px "Segoe UI", system-ui, sans-serif';
    ts.textAlign = 'center';
    ts.textBaseline = 'middle';
    ts.fillStyle = '#fff6e8';
    ts.shadowColor = '#04030c';
    ts.shadowBlur = 12;
    l.forEach((n, i) => {
      for (let k = 0; k < 2; k++) ts.fillText(n, tc.width / 2 + (i - (l.length - 1) / 2) * FACH, 48);
    });
    tb.needsUpdate = true;
  };
  const _x = new V(),
    _y = new V(),
    _z = new V(),
    _m = new THREE.Matrix4(),
    quer = new V(),
    finger = new V(),
    _t = new V(),
    seite = new THREE.Quaternion();
  const ort = new V(),
    dreh = new THREE.Quaternion(),
    aussen = new V(),
    hin = new V(),
    oben = new V(),
    mitte = new V(),
    farbe = new THREE.Color(),
    gemeldet = new Set();
  let blickt = 0,
    offen = false,
    klar = 1,
    nimmt = false,
    war = -1,
    wartet = 0,
    tippt = false,
    weilt = 0,
    ruf = 0,
    brummt = 0,
    erst = true;
  return {
    ring,
    worte,
    tasten,
    mitte,
    hoert: 0,
    /* how loud he is while the watch listens, 0 = it does not */ still: false,
    leise: false,
    hell: false,
    /* hell: he stands in the white room */ echt: { gelenk: null, finger: null }, // echt: the real joints of bare hands, once somebody knows them: gelenk { ort, aussen, arm } of the wearing hand, finger = tip of the other one
    get offen() {
      return offen;
    },
    get da() {
      return u.da.value;
    },
    get nimmt() {
      return nimmt;
    },
    orte: tp,
    // hand = the hand or controller that wears the watch, puls = lets it hum, ruht = nothing may open now (the panel is open, something is held), kopf = { text, wartet } the first line, tipper = the other hand, punkte = the quick reach [{ id, name, an, tu }]
    bild(dt, kamera, gast, blick, lage, imVR, hand, puls, ruht = false, kopf = null, tipper = null, punkte = [], haupt = null) {
      u.uhr.value = (u.uhr.value + dt) % 6283.18;
      const da = imVR && hand.da,
        frisch = lage.arbeiten.filter((a) => a.zustand === 'braucht').map((a) => a.id + '|' + a.was);
      for (const f of frisch)
        if (!gemeldet.has(f)) {
          if (da) {
            gemeldet.add(f);
            ruf = 5;
            brummt = 2;
          }
        }
      for (const f of gemeldet) if (!frisch.includes(f)) gemeldet.delete(f);
      if (!da) {
        offen = false;
        blickt = 0;
        ruf = 0;
        brummt = 0;
        u.da.value = zu(u.da.value, 0, dt, 12);
        u.ruf.value = 0;
        ring.visible = worte.visible = tasten.visible = schild.visible = grund.visible = mitteWort.visible = nimmt = false;
        return;
      }
      if (brummt > 0 && ruf < 5 - (2 - brummt) * 0.28) {
        if (!this.leise) puls(hand, 0.22, 45);
        brummt--;
      } // leise: the being itself is already calling, two calls at once would be one too many
      ruf -= dt;
      const halt = welt.player.gripSpaces[SEITE];
      halt.getWorldPosition(ort);
      halt.getWorldQuaternion(dreh);
      aussen.set(AUSSEN, 0, 0).applyQuaternion(dreh);
      const e = this.echt.gelenk;
      if (e) {
        aussen.copy(e.aussen);
        _x.copy(e.aussen).multiplyScalar(AUSSEN);
        _y.copy(e.arm).addScaledVector(_x, -e.arm.dot(_x)).normalize();
        dreh.setFromRotationMatrix(_m.makeBasis(_x, _y, _z.crossVectors(_x, _y)));
        mitte.copy(e.ort).addScaledVector(aussen, 0.028).addScaledVector(e.arm, 0.02);
      } else mitte.copy(GELENK).applyQuaternion(dreh).add(ort);
      hin.subVectors(gast, mitte);
      const weit = hin.length();
      hin.divideScalar(Math.max(weit, 0.01));
      // opens within 45 degrees of the back of the wrist and 24 of the gaze, stays a little longer than it opens, so that it never flickers at the edge
      const zeigt = aussen.dot(hin),
        schaut = -blick.dot(hin),
        sieht = weit < 0.75 && (offen ? zeigt > 0.5 && schaut > 0.8 : zeigt > 0.7 && schaut > 0.91 && !hand.druck && !ruht);
      blickt = sieht ? Math.min(0.3, blickt + dt) : Math.max(0, blickt - dt * (offen ? 1 : 3));
      if (!offen && blickt > 0.22) {
        offen = true;
        blickt = 0.3;
        ruf = Math.min(ruf, 0.4);
      } else if (offen && blickt <= 0) offen = false;
      if (ruht && !offen) blickt = 0;
      u.da.value = zu(u.da.value, offen ? 1 : 0, dt, offen ? 9 : 11);
      u.ruf.value = zu(u.ruf.value, ruf > 0 && !offen ? 1 : 0, dt, 4);
      u.verbunden.value = zu(u.verbunden.value, lage.stimme || this.hoert ? 1 : 0, dt, this.hoert ? 9 : 3);
      u.laut.value = zu(u.laut.value, this.hoert, dt, 14);
      ring.visible = Math.max(u.da.value, u.ruf.value) > 0.01;
      ring.position.copy(mitte);
      ring.quaternion.copy(dreh);
      for (let i = 0; i < PLAETZE; i++) {
        const a = lage.arbeiten[i],
          w = u.farbe.value[i];
        if (a) (farbe.set(TON[a.zustand]), w.set(farbe.r, farbe.g, farbe.b, 1));
        else w.w = 0;
      }
      klar = zu(klar, this.still ? 0 : 1, dt, 9);
      uw.da.value = u.da.value * klar;
      worte.visible = uw.da.value > 0.01;
      if (offen) schreibe(lage, kopf); // while the overview stands in the room, the words here rest
      if (worte.visible) {
        const gross = klemm(weit / 0.42, 0.75, 1.6);
        oben.set(0, 1, 0).applyQuaternion(kamera.getWorldQuaternion(worte.quaternion));
        worte.scale.setScalar(gross);
        worte.position
          .copy(mitte)
          .addScaledVector(hin, 0.03)
          .addScaledVector(oben, (0.036 + ((BREIT * H) / W) * 0.5) * gross);
      }
      // the row of sparks, upright for the eyes like the words
      const da2 = u.da.value > 0.01,
        n2 = Math.min(TASTEN, punkte.length);
      tasten.visible = da2 && (n2 > 0 || !!haupt);
      schild.visible = da2 && n2 > 0;
      mitteWort.visible = da2 && !!haupt;
      grund.visible = tasten.visible && this.hell;
      uw.hell.value = this.hell ? 1 : 0;
      nimmt = false;
      if (!tasten.visible) {
        war = -1;
        return;
      }
      const g2 = klemm(weit / 0.42, 0.8, 1.5);
      kamera.getWorldQuaternion(seite);
      quer.set(1, 0, 0).applyQuaternion(seite);
      oben.set(0, 1, 0).applyQuaternion(seite);
      beschrifte(punkte.slice(0, n2).map((p) => p.name));
      schild.quaternion.copy(seite);
      schild.scale.setScalar(g2);
      schild.position
        .copy(mitte)
        .addScaledVector(hin, 0.03)
        .addScaledVector(oben, -0.092 * g2);
      grund.quaternion.copy(seite);
      grund.scale.set((ENG * n2 + 0.03) * g2, 0.07 * g2, 1);
      grund.position
        .copy(mitte)
        .addScaledVector(hin, 0.029)
        .addScaledVector(oben, -0.08 * g2);
      let wahl = -1,
        best = 1,
        beruehrt = false;
      const frei = offen && tipper?.da && !tipper.haelt && !tipper.schafft;
      if (frei) {
        if (this.echt.finger) finger.copy(this.echt.finger);
        else if (tipper.hand) welt.player.indexTipSpaces[SEITE === 'left' ? 'right' : 'left'].getWorldPosition(finger);
        else finger.copy(tipper.ort).addScaledVector(tipper.richt, 0.05);
      }
      for (let i = 0; i < n2; i++) {
        tp[i]
          .copy(mitte)
          .addScaledVector(hin, 0.03)
          .addScaledVector(quer, (i - (n2 - 1) / 2) * ENG * g2)
          .addScaledVector(oben, -0.07 * g2);
        if (!frei) continue;
        const nah = finger.distanceTo(tp[i]);
        if (nah < 0.026 && nah < best) {
          best = nah;
          wahl = i;
          beruehrt = true;
        }
        if (!beruehrt) {
          _t.subVectors(tp[i], tipper.ort);
          const v = _t.dot(tipper.richt);
          if (v > 0.05 && v < 0.9) {
            const d = _t.addScaledVector(tipper.richt, -v).length();
            if (d < 0.024 && d < best) {
              best = d;
              wahl = i;
            }
          }
        }
      }
      if (haupt) {
        const p = tp[TASTEN].copy(mitte).addScaledVector(hin, 0.03);
        benenne(haupt.name);
        mitteWort.quaternion.copy(seite);
        mitteWort.scale.setScalar(g2);
        mitteWort.position.copy(p).addScaledVector(oben, -0.03 * g2);
        if (frei) {
          const nah = finger.distanceTo(p);
          if (nah < 0.026 && nah < best) {
            best = nah;
            wahl = TASTEN;
            beruehrt = true;
          }
          if (!beruehrt) {
            _t.subVectors(p, tipper.ort);
            const v = _t.dot(tipper.richt);
            if (v > 0.05 && v < 0.9) {
              const d = _t.addScaledVector(tipper.richt, -v).length();
              if (d < 0.024 && d < best) {
                best = d;
                wahl = TASTEN;
              }
            }
          }
        }
      }
      nimmt = wahl >= 0 || (frei && finger.distanceTo(mitte) < 0.13);
      wartet = Math.max(0, wartet - dt);
      if (wahl !== war && wahl >= 0) puls(tipper, 0.12, 15);
      weilt = beruehrt && wahl === war ? weilt + dt : 0;
      if (!beruehrt) tippt = false; // a finger that only passes over a spark means nothing, one that rests on it for a moment does
      if (wahl >= 0 && wartet === 0 && (tipper.start || (weilt > 0.14 && !tippt))) {
        wartet = 0.6;
        tippt = beruehrt;
        puls(tipper, 0.45, 35);
        (wahl === TASTEN ? haupt : punkte[wahl]).tu();
      }
      war = wahl;
      for (let i = 0; i <= TASTEN; i++) {
        const a = tu.art.value[i],
          p = i === TASTEN ? haupt : punkte[i];
        a.x = i < n2 || (i === TASTEN && haupt) ? 1 : 0;
        a.y = zu(a.y, i === wahl ? 1 : 0, dt, 14);
        a.z = zu(a.z, p?.an?.() ? 1 : 0, dt, 8);
      }
    },
  };
}
