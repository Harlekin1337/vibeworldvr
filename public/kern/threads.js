// The overview: all threads of the project as small lights, only on request. The visitor touches "Threads" on the watch, the lights leave the wrist and stand still in the room before him;
// a second touch, walking away or looking away for a while, and they fly back. No window: lights and words, behind them a breath of dark mist.
// Finished threads are folded away; one light below the list brings them in and out. With more rows than fit, the list rolls: stick, or hold the trigger (or a pinch) on it and pull.
// It says only what the project's list says, and since when that is known.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, wuerfler, AUSGABE } from './luft.js';
import { T, sprache } from './sprache.js';
const V = THREE.Vector3,
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  weich = (x) => x * x * (3 - 2 * x);
const TON = {
    braucht: '#ff9a1f',
    gescheitert: '#ff6a4a',
    arbeitet: '#5c9dff',
    ansehen: '#4dffa0',
    fertig: '#4dffa0',
    erledigt: '#4dffa0',
    offen: '#8a86a0',
    ruht: '#8a86a0',
  },
  SCHRIFT = {
    braucht: '#ffbe6b',
    gescheitert: '#ff9d86',
    arbeitet: '#a9c9ff',
    ansehen: '#8fffc4',
    fertig: '#8fffc4',
    erledigt: '#8fffc4',
    offen: '#b7b2c8',
    ruht: '#b7b2c8',
  };
const SAGT = {
    braucht: T('wartet auf dich'),
    gescheitert: T('ist abgebrochen'),
    arbeitet: T('arbeitet'),
    ansehen: T('fertig zum Ansehen'),
    offen: T('Rückmeldung offen, nicht dringend'),
    ruht: T('ruht'),
    fertig: T('fertig'),
    erledigt: T('abgeschlossen'),
  },
  FOLGE = Object.keys(SAGT);
const REIHEN = 8,
  FUNKEN = 46,
  W = 2048,
  BREIT = 1.42,
  ZEILE = 146,
  OBEN = 70,
  LINKS = 210,
  FUSS = 250,
  H = OBEN + REIHEN * ZEILE + FUSS,
  HOCH = (BREIT * H) / W,
  SLOTS = REIHEN + 2,
  SCHALTER = SLOTS - 1,
  FERTIG = new Set(['fertig', 'erledigt']);
// the canvas holds every row at once, so that rolling only moves the look at it: MAL = its pixels per unit, BLATT = its height in units, the foot lies at its very end
const MAX = 22,
  MAL = 0.75,
  BLATT = MAX * ZEILE + FUSS;
export function baueThreads(szene) {
  const z = wuerfler(11),
    n = SLOTS * FUNKEN,
    g = new THREE.BufferGeometry(),
    wer = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) wer.set([Math.floor(i / FUNKEN), i % FUNKEN, z(), z()], i * 4);
  g.setAttribute('wer', new THREE.BufferAttribute(wer, 4));
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const u = {
    ...geteilt,
    zeit: { value: 0 },
    platz: { value: Array.from({ length: SLOTS }, () => new THREE.Vector4()) },
    farbe: { value: Array.from({ length: SLOTS }, () => new THREE.Vector4()) },
  };
  // one light = a bright core and sparks wandering around it; w of platz says how far it is on its way, on the way the sparks trail behind
  const lichter = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      uniforms: u,
      vertexShader: `attribute vec4 wer; uniform float pix,zeit; uniform vec4 platz[${SLOTS}],farbe[${SLOTS}]; varying vec3 f; void main(){ int i=int(wer.x+.5); vec4 k=farbe[i],q=platz[i]; bool kern=wer.y<.5; float lebt=k.a, a=wer.z*6.28318+zeit*(.25+1.1*lebt)*(.4+wer.w), b=wer.w*6.28318+zeit*.31, r=(.014+.026*fract(wer.z*13.7))*mix(.5,1.,q.w);
      vec3 P=q.xyz+(kern?vec3(0.):vec3(cos(a)*cos(b),sin(b)*.8,sin(a)*cos(b))*r); vec4 e=viewMatrix*vec4(P,1.); gl_Position=projectionMatrix*e; float h=kern?1.9:.95*(.55+.45*sin(zeit*(1.+2.*lebt)+wer.y)); gl_PointSize=clamp((kern?.040:.0062)*projectionMatrix[1][1]*pix/max(-e.z,.15),1.5,60.); f=k.rgb*h; if(dot(f,f)<1e-5) gl_Position=vec4(0.,0.,9.,1.); }`,
      fragmentShader: `varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(f*(exp(-d*22.)*.7+exp(-d*110.)),1.); ${AUSGABE} }`,
    }),
  );
  lichter.frustumCulled = false;
  lichter.renderOrder = 81;
  lichter.visible = false;
  lichter.raycast = () => {};
  szene.add(lichter);
  const c = document.createElement('canvas');
  c.width = W * MAL;
  c.height = BLATT * MAL;
  const s = c.getContext('2d'),
    bild = new THREE.CanvasTexture(c);
  bild.colorSpace = THREE.SRGBColorSpace;
  bild.anisotropy = 8;
  bild.generateMipmaps = true;
  bild.minFilter = THREE.LinearMipmapLinearFilter;
  const uw = {
      t: { value: bild },
      da: { value: 0 },
      bis: { value: 0 },
      hoch: { value: 1 },
      rolle: { value: 0 },
      reihen: { value: 0 },
      alle: { value: 0 },
      zeigt: { value: 0 },
    },
    worte = new THREE.Mesh(
      new THREE.PlaneGeometry(BREIT, HOCH),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        uniforms: uw,
        vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        // y runs down in units; the rows are seen through an opening that fades at both ends when there is more, the foot below it stands still. At the right a fine line of light says where one is
        fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float da,bis,hoch,rolle,reihen,alle,zeigt; const float H=${H}.,Z=${ZEILE}.,O=${OBEN}.,B=${BLATT}.,F=${FUSS}.; void main(){ float v=1.-u.y, y=v*H, ende=O+reihen*Z, inL=step(y,ende); float py=mix(B-F+(y-ende),y-O+rolle*Z,inL);
      vec4 b=texture2D(t,vec2(u.x,1.-py/B)); float mehrO=clamp(rolle,0.,1.), mehrU=clamp(alle-reihen-rolle,0.,1.); b*=mix(1.,mix(1.,smoothstep(O-10.,O+90.,y),mehrO)*mix(1.,smoothstep(ende,ende-110.,y),mehrU)*step(O-20.*(1.-mehrO),y),inL); b*=step(y,ende+F)*step(0.,py)*smoothstep(3.,9.,abs(y-ende)); // at the seam between rows and foot the card would pick a far too coarse picture
     
      float lang=reihen/max(alle,1.), wo=(y-O)/max(reihen*Z,1.), a0=rolle/max(alle,1.), x=(u.x-.955)*${W}., strich=exp(-x*x/18.)*step(.5,alle-reihen)*smoothstep(0.,.03,wo)*smoothstep(1.,.97,wo)*(.16+.75*smoothstep(a0-.01,a0+.01,wo)*smoothstep(a0+lang+.01,a0+lang-.01,wo))*(.65+.35*zeigt); vec4 l=vec4(vec3(1.,.95,.86)*strich,strich); b=b+l*(1.-b.a);
      b*=smoothstep(v-.10,v+.02,bis*1.15); vec2 q=vec2((u.x-.5)*2.,(v-hoch*.5)/(hoch*.5)); float dunst=.80*smoothstep(1.,.45,abs(q.x))*smoothstep(1.10,.62,abs(q.y)); float a=max(b.a,dunst); gl_FragColor=vec4(mix(vec3(.004,.005,.014),b.rgb/max(b.a,.001),b.a),a*da); ${AUSGABE} }`,
      }),
    );
  worte.renderOrder = 80;
  worte.frustumCulled = false;
  worte.visible = false;
  worte.raycast = () => {};
  szene.add(worte);
  const passt = (t, breit) => {
    if (s.measureText(t).width <= breit) return t;
    while (t.length > 1 && s.measureText(t + ' …').width > breit) t = t.slice(0, -1);
    return t.trimEnd() + ' …';
  };
  const uhrzeit = (t) => new Date(t).toLocaleTimeString(sprache === 'en' ? 'en-GB' : sprache, { hour: '2-digit', minute: '2-digit' }),
    NAME = '600 58px "Segoe UI", system-ui, sans-serif',
    SATZ = '500 46px "Segoe UI", system-ui, sans-serif';
  let daten = null,
    reihen = [],
    steht = '',
    orte = new Map(),
    mitFertigen = false,
    rolle = 0,
    will = 0,
    fertige = 0;
  try {
    mitFertigen = localStorage.getItem('threads-fertige') === '1';
  } catch {}
  const sichtbar = () => Math.min(REIHEN, reihen.length),
    grenze = () => Math.max(0, reihen.length - REIHEN);
  const schreibe = () => {
    const alt = daten && !daten.frisch,
      l = [...(daten?.threads ?? [])].sort(
        (a, b) => FOLGE.indexOf(a.zustand) - FOLGE.indexOf(b.zustand) || (b.zuletzt ?? 0) - (a.zuletzt ?? 0),
      );
    fertige = l.filter((t) => FERTIG.has(t.zustand)).length;
    const alle = l.filter((t) => mitFertigen || !FERTIG.has(t.zustand));
    reihen = alle.slice(0, MAX);
    will = Math.min(will, grenze());
    const zeilen = reihen.map((t) => {
      const o = orte.get(t.ort),
        sagt = alt && t.zustand === 'arbeitet' && !t.selbst ? T('arbeitete zuletzt') : SAGT[t.zustand];
      return { t: t.titel, w: [sagt, t.satz || o].filter(Boolean).join(' · '), c: SCHRIFT[t.zustand] };
    });
    const mehr = alle.length - reihen.length,
      fuss = !daten
        ? T('Der Stand der Threads ist nicht erreichbar')
        : !daten.gelesen
          ? T('Der Stand der Threads wurde noch nicht geholt')
          : (!alle.length ? T('Gerade ist nichts offen') + ' · ' : mehr ? T('+ {0} weitere', mehr) + ' · ' : '') +
            T(alt ? 'Zuletzt nachgesehen um {0} Uhr' : 'Stand von {0} Uhr', uhrzeit(daten.gelesen)),
      knopf = fertige ? `${mitFertigen ? T('Fertige ausblenden') : T('Fertige einblenden')} (${fertige})` : '',
      j = JSON.stringify([zeilen, fuss, knopf]);
    if (j === steht) return;
    steht = j;
    s.setTransform(MAL, 0, 0, MAL, 0, 0);
    s.clearRect(0, 0, W, BLATT);
    s.textBaseline = 'alphabetic';
    s.shadowColor = '#04030c';
    s.shadowBlur = 12;
    const platz = W - LINKS - 170;
    zeilen.forEach((x, i) => {
      const y = i * ZEILE;
      s.font = NAME;
      s.fillStyle = '#fff6e8';
      s.fillText(passt(x.t, platz), LINKS, y + 58);
      s.font = SATZ;
      s.fillStyle = x.c;
      s.fillText(passt(x.w, platz), LINKS, y + 114);
    });
    const y = BLATT - FUSS;
    s.font = '600 52px "Segoe UI", system-ui, sans-serif';
    s.fillStyle = '#fff6e8';
    if (knopf) s.fillText(knopf, LINKS, y + 82);
    s.font = SATZ;
    s.fillStyle = '#c4bfd2';
    s.fillText(passt(fuss, platz), LINKS, y + (knopf ? 164 : 76));
    bild.needsUpdate = true;
  };
  const sicht = {};
  let arbeiten = null,
    von = null,
    zusatz = [],
    frage = 0,
    offen = false,
    auf = 0,
    uhrT = 0,
    naechst = 0,
    sah = false,
    weg = 0,
    holt = false;
  const farbe = new THREE.Color(),
    rechts = new V(),
    hoch = new V(0, 1, 0),
    ziel = new V(),
    start = new V(),
    steh = new V(),
    mitte = new V(),
    _a = new V();
  const hole = async () => {
    if (holt) return;
    holt = true;
    try {
      const a = await fetch('./threads');
      daten = a.ok ? await a.json() : null;
    } catch {
      daten = null;
    }
    holt = false;
    if (offen) schreibe();
  };
  // the list keeps its middle at the eyes, whatever its length
  const hochZiel = () => (OBEN + sichtbar() * ZEILE + (fertige ? 215 : 130)) / H,
    hoeheZiel = () => mitte.y - HOCH * (1 - hochZiel()) * 0.5;
  let zieht = null,
    y0 = 0,
    r0 = 0,
    gezogen = false,
    amSchalter = 0,
    war = null,
    strahltT = 0;
  const _p = new V(),
    _n = new V();
  const schalte = (an = !mitFertigen) => {
    mitFertigen = an;
    try {
      localStorage.setItem('threads-fertige', an ? '1' : '0');
    } catch {}
    will = 0;
    schreibe();
  };
  const api = {
    lichter,
    worte,
    get offen() {
      return offen;
    },
    get daten() {
      return daten;
    },
    get reihen() {
      return reihen;
    },
    nimmOrte(l) {
      orte = new Map((l ?? []).map((o) => [o.id, T(o.name)]));
    },
    async oeffne(gast, blick) {
      await hole();
      if (offen) return;
      will = rolle = 0;
      schreibe();
      uw.hoch.value = hochZiel();
      offen = true;
      weg = 0;
      naechst = 6;
      _a.set(blick.x, 0, blick.z);
      if (_a.lengthSq() < 1e-4) _a.set(0, 0, -1);
      _a.normalize();
      steh.copy(gast);
      rechts.set(-_a.z, 0, _a.x);
      mitte.copy(gast).addScaledVector(_a, 1.45);
      mitte.y = gast.y + 0.02;
      worte.position.copy(mitte);
      worte.position.y = hoeheZiel();
      worte.quaternion.setFromAxisAngle(hoch, Math.atan2(-_a.x, -_a.z));
    },
    schliesse() {
      offen = false;
    },
    fertige: schalte,
    get mitFertigen() {
      return mitFertigen;
    },
    get rolle() {
      return rolle;
    },
    haelt: (h) => zieht === h,
    // where on the list a hand points, in units; null = past it
    trifft(h) {
      if (!offen || auf < 0.6) return null;
      _n.set(0, 0, 1).applyQuaternion(worte.quaternion);
      const nenner = h.richt.dot(_n);
      if (nenner > -0.05) return null;
      const weit = _p.subVectors(worte.position, h.ort).dot(_n) / nenner;
      if (!(weit > 0.05 && weit < 6)) return null;
      _p.copy(h.ort).addScaledVector(h.richt, weit).sub(worte.position);
      return { weit, x: (_p.dot(rechts) / BREIT + 0.5) * W, y: (0.5 - _p.y / HOCH) * H };
    },
    // one hand on the list: trigger on the switch folds, holding and pulling rolls, the stick rolls too (and then does not move the visitor). true with the distance = the pointer is used up
    bediene(h, dt, { puls, tipp, sperre } = {}) {
      const q = api.trifft(h);
      if (zieht === h) {
        if (h.ende || !h.druck || !offen) {
          zieht = null;
          return { weit: q?.weit ?? 0 };
        }
        if (q) {
          const d = (y0 - q.y) / ZEILE;
          if (Math.abs(d) > 0.2) gezogen = true;
          if (gezogen) will = klemm(r0 + d, 0, grenze());
        }
        return { weit: q?.weit ?? 0 };
      }
      const drin = q && q.x > 60 && q.x < W - 40 && q.y > 0 && q.y < hochZiel() * H;
      if (!drin) {
        if (war === h) war = null;
        return null;
      }
      strahltT = 0.15;
      const y = OBEN + sichtbar() * ZEILE,
        knopf = fertige > 0 && q.y > y + 15 && q.y < y + 112 && q.x < W * 0.62;
      if (knopf) {
        amSchalter = 0.1;
        if (war !== h) {
          puls?.(h, 0.15, 10);
          war = h;
        }
      } else if (war === h) war = null;
      if (grenze() && h.stick) {
        if (h.seite !== 'maus' && sperre) sperre[h.seite] = true;
        if (Math.abs(h.stick.y) > 0.3) will = klemm(will + Math.sign(h.stick.y) * (Math.abs(h.stick.y) - 0.3) * 12 * dt, 0, grenze());
      }
      if (h.start) {
        if (knopf) {
          schalte();
          puls?.(h, 0.5, 30);
          tipp?.();
        } else {
          zieht = h;
          y0 = q.y;
          r0 = will;
          gezogen = false;
        }
      }
      return { weit: q.weit };
    },
    // for the watch: what the wire reports, and beside it the threads that have neither a report nor a place of their own
    fuer(lage) {
      if (lage.arbeiten !== arbeiten || daten !== von) {
        arbeiten = lage.arbeiten;
        von = daten;
        zusatz = daten?.frisch
          ? daten.threads
              .filter((t) => !t.selbst && !t.ort && (t.zustand === 'arbeitet' || t.zustand === 'braucht'))
              .map((t) => ({ id: t.id, titel: t.titel, was: t.satz, zustand: t.zustand, seit: t.zuletzt ?? 0 }))
          : [];
        zusatz = [...arbeiten, ...zusatz].sort((a, b) => (b.zustand === 'braucht') - (a.zustand === 'braucht') || b.seit - a.seit);
      }
      sicht.arbeiten = zusatz;
      sicht.verbunden = lage.verbunden;
      sicht.stimme = lage.stimme;
      return sicht;
    },
    // the first line on the watch: how many threads work, and whether one waits. Only from a list that is still fresh, otherwise it says when somebody last looked
    kopf(lage) {
      const l = daten?.threads,
        zahl = (z) => l.filter((t) => t.zustand === z).length;
      if (!l?.length || !daten.gelesen) return lage.arbeiten.length ? null : { text: T('Keine Arbeit gemeldet'), wartet: false };
      const w = zahl('braucht');
      if (!daten.frisch) return { text: T('Threads zuletzt gesehen um {0} Uhr', uhrzeit(daten.gelesen)), wartet: false };
      const n = zahl('arbeitet');
      return {
        text:
          (n === 1 ? T('1 Thread arbeitet') : n ? T('{0} Threads arbeiten', n) : T('Keine Threads arbeiten')) +
          (w ? ' · ' + T(w === 1 ? '{0} wartet auf dich' : '{0} warten auf dich', w) : ''),
        wartet: w > 0,
      };
    },
    // uhr = the watch it starts from, ruht = the panel is open
    bild(dt, kamera, gast, blick, uhr, ruht) {
      u.zeit.value = (u.zeit.value + dt) % 6283.18;
      if (!Number.isNaN(uhr.mitte.x)) start.copy(uhr.mitte);
      if ((frage -= dt) < 0 || (uhr.offen && !sah)) {
        frage = 20;
        hole();
      }
      sah = uhr.offen;
      if (offen) {
        _a.subVectors(mitte, gast);
        const w = _a.length();
        weg = _a.divideScalar(Math.max(w, 0.01)).dot(blick) < 0.55 && !uhr.offen ? weg + dt : 0;
        if (ruht || weg > 3 || steh.distanceTo(gast) > 1.6) offen = false;
        naechst -= dt;
        if (naechst < 0) {
          naechst = 6;
          hole();
        }
      }
      amSchalter -= dt;
      strahltT -= dt;
      if (!offen) zieht = null;
      rolle = Math.abs(will - rolle) < 0.002 ? will : zu(rolle, will, dt, 14);
      uw.zeigt.value = zu(uw.zeigt.value, strahltT > 0 ? 1 : 0, dt, 8);
      uw.rolle.value = rolle;
      uw.reihen.value = zu(uw.reihen.value, sichtbar(), dt, auf < 0.1 ? 99 : 9);
      if (Math.abs(uw.reihen.value - sichtbar()) < 0.01) uw.reihen.value = sichtbar();
      uw.alle.value = reihen.length;
      if (offen) {
        uw.hoch.value = zu(uw.hoch.value, hochZiel(), dt, 9);
        worte.position.y = zu(worte.position.y, hoeheZiel(), dt, 9);
      }
      uhr.still = offen;
      auf = klemm(auf + (offen ? dt / 1.1 : -dt / 0.6));
      const da = auf > 0.001;
      lichter.visible = worte.visible = da;
      if (!da) return;
      uw.da.value = weich(klemm(auf * 1.6 - 0.45));
      uw.bis.value = klemm(auf * 1.7 - 0.6);
      // every row keeps its own light while the list rolls: light number = row modulo the number of lights
      const erste = Math.floor(rolle),
        n = REIHEN + 1,
        setze = (q, y, x) => {
          ziel.copy(worte.position).addScaledVector(rechts, (135 / W - 0.5) * BREIT);
          ziel.y += (0.5 - y / H) * HOCH;
          _a.lerpVectors(start, ziel, x);
          _a.y += Math.sin(x * Math.PI) * 0.12;
          q.set(_a.x, _a.y, _a.z, x);
        };
      for (let j = 0; j < n; j++) {
        const i = erste + ((((j - erste) % n) + n) % n),
          t = reihen[i],
          k = u.farbe.value[j],
          lage = i - rolle;
        if (!t || lage > REIHEN - 0.3) {
          k.set(0, 0, 0, 0);
          continue;
        }
        setze(u.platz.value[j], OBEN + lage * ZEILE + 66, weich(klemm(auf * 1.7 - (klemm(lage, 0, REIHEN) * 0.7) / REIHEN)));
        const rand = klemm(lage + 1) * klemm(REIHEN - 0.3 - lage) * klemm(uw.reihen.value - lage),
          matt = daten && !daten.frisch && !t.selbst ? 0.35 : 1,
          lebt = t.zustand === 'arbeitet' || t.zustand === 'braucht' ? matt : 0;
        farbe.set(TON[t.zustand]).multiplyScalar(rand * klemm(auf * 5) * (lebt ? 0.5 + 0.5 * matt : 0.55));
        k.set(farbe.r, farbe.g, farbe.b, lebt);
      }
      const k = u.farbe.value[SCHALTER];
      if (!fertige) k.set(0, 0, 0, 0);
      else {
        setze(u.platz.value[SCHALTER], OBEN + uw.reihen.value * ZEILE + 66, weich(klemm(auf * 1.7 - 0.7)));
        farbe.set(mitFertigen ? '#ffc27a' : '#b9b6e6').multiplyScalar(klemm(auf * 5) * (amSchalter > 0 ? 1.25 : 0.5));
        k.set(farbe.r, farbe.g, farbe.b, amSchalter > 0 ? 0.8 : 0);
      }
    },
  };
  return api;
}
