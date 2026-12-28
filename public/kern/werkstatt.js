// The workshop: what Claude wants to know and what is being worked on, as things of light one can take hold of.
// A question leaves the AI as a seed of sparks, comes before the visitor and opens into two to four globes. Pointing brings one nearer, holding closes a ring around it: chosen.
// The chosen globe flies back into the AI, that is the answer. The data come from the little server (werkstatt.mjs), nothing here is invented.
import { THREE } from '../vendor/iwsdk.js';
import { baueAnlass } from './anlass.js';
import { geteilt, mobil, wuerfler, wieStoff, AUSGABE } from './luft.js';
import { worte, baueKugel } from './lichtkugel.js';
import { baueBank } from './werkbank.js';
import { baueStufen } from './stufen.js';
import { baueWo } from './wo.js';
import { baueZeichen } from './zeichen.js';
import { baueRunde } from './runde.js';
import { baueAnkunft, baueSchleier } from './ankunft.js';
import { T } from './sprache.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  weich = (x) => x * x * (3 - 2 * x),
  VIEL = 4,
  JE = mobil ? 420 : 1500,
  HALTEN = 1.0,
  WEIT = 1.3;

// draht = the one line to the server, it brings our data along; orte = the places, karte = the map of thoughts. Without the map there is only one stage, without the places the bench stands beside the entrance.
export function baueWerkstatt(szene, klang, draht, { orte = null, karte = null } = {}) {
  const daten = { projekt: null, fragen: [], arbeiten: [] },
    kugeln = Array.from({ length: VIEL }, (_, i) => baueKugel(szene, i)),
    tafeln = kugeln.map(() => worte(szene, 0.47, 0.31, 1900)),
    titel = worte(szene, 1.2, 0.27, 1500),
    spaeter = worte(szene, 0.26, 0.05, 1900),
    wink = worte(szene, 1.2, 0.05, 1500),
    ankunft = baueAnkunft(szene),
    schleier = baueSchleier(szene, 2.3, 1.5),
    wo = baueWo();
  const zeichen = baueZeichen(szene),
    runde = baueRunde(szene, klang, zeichen),
    folgeWort = Array.from({ length: 4 }, () => worte(szene, 0.52, 0.17, 1500)),
    FOLGE = { leichter: '#8fffc4', schwerer: '#ffbe6b', neu: '#a9c9ff', faellt: '#ff8a7a' },
    folgeSatz = folgeWort.map(() => '');
  let folgeVon = -1;
  const bank = baueBank(szene, klang),
    stufen = baueStufen({
      karte,
      orte,
      klang,
      ortVon: (id) => {
        const l = daten.projekt?.orte ?? [];
        return (l.find((o) => o.id === id) ?? l.find((o) => o.themen?.includes(id)))?.id ?? id;
      },
    });
  spaeter.schreibe([{ text: T('Später'), px: 56, dick: 500, farbe: '#b9b4cc' }]);
  // ---- all sparks of a question in one cloud; ort = place and size, farbe, lage = open · near · ring · dissolved
  const z = wuerfler(515),
    n = VIEL * JE,
    wer = new Float32Array(n * 4),
    g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) wer.set([Math.floor(i / JE), z(), z(), z()], i * 4);
  g.setAttribute('wer', new THREE.BufferAttribute(wer, 4));
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const vier = () => Array.from({ length: VIEL }, () => new THREE.Vector4()),
    u = {
      zeit: geteilt.zeit,
      pix: geteilt.pix,
      saat: { value: new V() },
      quer: { value: new V(1, 0, 0) },
      ort: { value: vier() },
      farbe: { value: vier() },
      lage: { value: vier() },
      da: { value: 0 },
      unten: { value: 0 },
    };
  const stoff = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: u,
    vertexShader: `attribute vec4 wer; uniform float zeit,pix,da,unten; uniform vec3 saat,quer; uniform vec4 ort[${VIEL}],farbe[${VIEL}],lage[${VIEL}]; varying vec3 f;
    void main(){ int i=int(wer.x+.5); vec4 O=ort[i],F=farbe[i],L=lage[i]; float w=wer.w, a=wer.y*6.28318, y=wer.z*2.-1., R=O.w, hier=clamp(L.x*1.6-.6*w,0.,1.); hier=hier*hier*(3.-2.*hier);
      float tempo=(.10+.22*w)*(1.+1.2*L.y), art=fract(wer.y*37.1+wer.z*11.3); vec3 p; float h=1.,gr=1.; vec3 c=F.rgb;
      if(art<.26){ float w1=fract(wer.y*7.77), dick=(wer.z-.5)*.10*(1.-.6*step(w1,L.z)); float al=w1*6.28318; p=(quer*sin(al)+vec3(0.,cos(al),0.))*(1.24+dick+.012*sin(al*6.+zeit*2.)); float zu=smoothstep(L.z+.012,L.z-.012,w1); h=mix(.16+.5*L.y,3.4,zu*step(.001,L.z)); c=mix(c,vec3(1.,.93,.80),zu*.75); gr=1.+.5*zu; }
      else { float s=sqrt(1.-y*y); a+=zeit*tempo+y*2.4; p=vec3(cos(a)*s,y,sin(a)*s); float lose=step(.72,art); float weit=1.01+.05*sin(a*3.+zeit*.8+w*9.)*w+lose*(.10+.75*w*w)*(1.-.55*L.y); p*=weit; p.y+=lose*.12*sin(zeit*.6+w*40.); h=mix(.75,.55*(1.-.5*w),lose)*(.8+.7*L.y); gr=1.+lose*.3*w; c=mix(c,vec3(1.,.95,.88),.35*step(.9,w)); }
      float sr=.012+.075*w*w*w+.010*sin(zeit*1.4+w*30.), sw=sqrt(1.-y*y), sa=wer.y*6.28318+zeit*(1.6-1.1*w); vec3 frei=saat+vec3(cos(sa)*sw,y,sin(sa)*sw)*sr; vec3 P=mix(frei,O.xyz+p*R,hier); P+=vec3(sin(w*50.+zeit),cos(wer.z*41.),cos(w*33.+zeit*.7))*.16*hier*(1.-hier)*4.*w;
      float weg=clamp(L.w*1.5-.5*w,0.,1.); P+=(p*(.25+.5*w)*R*2.+vec3(0.,.30+.5*w,0.))*weg*weg; h*=(1.-weg)*(1.+2.*weg); h*=mix(.26,1.,hier)*(.72+.28*sin(zeit*(3.+5.*w)+wer.y*60.)); c=mix(vec3(1.,.74,.42),c,.25+.75*hier);
      if(unten>.5){ P.y=-P.y; h*=.30; } vec4 e=viewMatrix*vec4(P,1.); gl_Position=projectionMatrix*e; float px=(.0026+.0034*pow(w,4.))*gr*projectionMatrix[1][1]*pix/max(-e.z,.05); gl_PointSize=clamp(px,1.35,26.); f=c*h*F.a*da*min(1.,px*px/1.8)*1.35*smoothstep(.06,.25,-e.z); if(f.r+f.g+f.b<.004) gl_Position=vec4(0.,0.,9.,1.); }`,
    fragmentShader: `varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(f*(exp(-d*22.)*.7+exp(-d*110.)*.95),1.); ${AUSGABE} }`,
  });
  const wolke = new THREE.Points(g, stoff),
    spiegel = mobil ? null : new THREE.Points(g, wieStoff(stoff, { unten: { value: 1 } }));
  for (const [o, r] of [
    [wolke, 6.6],
    [spiegel, -9.8],
  ])
    if (o) {
      o.renderOrder = r;
      o.frustumCulled = false;
      o.visible = false;
      o.raycast = () => {};
      szene.add(o);
    }
  if (spiegel) spiegel.material.depthTest = false;

  // ---- one question at a time
  const S = Array.from({ length: VIEL }, () => ({ platz: new V(), ort: new V(), r: 0.13, nah: 0, halt: 0, weg: 0, da: 0, blitz: 0 })),
    saat = new V(),
    ziel = new V(),
    mitte = new V(),
    von = new V(),
    _a = new V(),
    _b = new V(),
    _r = new V(),
    fertig = new Set(),
    anlass = baueAnlass(),
    nebenan = new V(),
    blickW = new V(0, 0, -1);
  let missachtet = 0,
    grossBild = 0,
    F = null,
    phase = 'nichts',
    uhr = 0,
    auf = 0,
    wahl = -1,
    ueber = -1,
    kurz = 0,
    breite = 0,
    offenVorher = null,
    mahnt = '',
    dreh = 0;
  const griff = { z: null, i: -1 };
  let winkt = '',
    geoeffnet = null,
    gezeigt = null;
  const gewaehlt = () => {
    try {
      return Number(localStorage.getItem('vibeworldvr.gewaehlt') ?? 0);
    } catch {
      return 0;
    }
  };
  let konnte = gewaehlt(); // how to choose is written below the globes until the visitor has done it three times
  const winke = (mitHand) => {
    const t = mitHand
      ? T('Zeig auf eine Kugel, kneif und halte eine Sekunde')
      : T('Zeig auf eine Kugel und halte den Trigger eine Sekunde');
    if (t === winkt) return;
    winkt = t;
    wink.schreibe([{ text: t, px: 48, dick: 500, farbe: '#ffc587' }]);
  };
  winke(false);
  const beschrifte = () => {
    titel.schreibe(
      [
        { text: F.von, px: 44, dick: 600, farbe: '#ffc587' },
        { text: mahnt || F.frage, px: 66, dick: 600, farbe: '#fff6ea', zeilen: 2, luft: 4 },
      ],
      true,
    );
    F.varianten.forEach((v, i) =>
      tafeln[i].schreibe([
        { text: v.titel, px: 60, dick: 600, farbe: '#fff6ea', zeilen: 2 },
        { text: i === F.empfohlen ? T('mein Vorschlag') : '', px: 42, dick: 600, farbe: '#ffc587' },
        { text: v.satz, px: 45, dick: 400, farbe: '#d9d5e6', zeilen: 4, luft: 8 },
      ]),
    );
  };
  const beginne = (f) => {
    F = f;
    missachtet = 0;
    mahnt = '';
    phase = 'kommt';
    uhr = 0;
    auf = 0;
    wahl = -1;
    ueber = -1;
    saat.copy(von);
    f.varianten.forEach((v, i) => {
      kugeln[i].male(v.farbe, v.bild);
      Object.assign(S[i], { nah: 0, halt: 0, weg: 0, da: 0, blitz: 0 });
    });
    beschrifte();
    klang?.ton?.(74, 0.1);
    klang?.ton?.(81, 0.07, 0, 0.16);
  };
  const vorGast = (gast, blick, seite = 0) => {
    const w = Math.atan2(blick.x, blick.z) + seite;
    ziel.set(gast.x + Math.sin(w) * WEIT, Math.max(0.9, gast.y - 0.16), gast.z + Math.cos(w) * WEIT);
  };
  const oeffne = (gast) => {
    phase = 'offen';
    uhr = 0;
    mitte.copy(saat);
    dreh = Math.atan2(mitte.x - gast.x, mitte.z - gast.z);
    const N = F.varianten.length,
      winkel = N > 3 ? 0.355 : 0.39;
    const R = Math.hypot(mitte.x - gast.x, mitte.z - gast.z);
    F.varianten.forEach((v, i) => {
      const w = dreh - ((i - (N - 1) / 2) * winkel * WEIT) / Math.max(R, 0.8);
      S[i].platz.set(gast.x + Math.sin(w) * R, mitte.y, gast.z + Math.cos(w) * R);
      S[i].ort.copy(mitte);
    });
    breite = N;
    klang?.auf?.();
  };
  const breitDa = () => ['offen', 'fragt', 'gewaehlt', 'geht'].includes(phase);
  const loese = () => {
    phase = 'geht';
    uhr = 0;
    griff.z = null;
  };
  const antworte = async (i, z) => {
    wahl = i;
    phase = 'fragt';
    uhr = 0;
    S[i].blitz = 1;
    for (const j of [62, 69, 76]) klang?.ton?.(j, 0.12, 0, (j - 62) * 0.012);
    const id = F.id;
    let ok = false;
    try {
      const r = await fetch('./werkstatt/antwort', {
        method: 'POST',
        body: JSON.stringify({ id, wahl: i, weg: z.seite === 'maus' ? 'maus' : z.hand ? 'hand' : 'controller' }),
      });
      ok = r.ok || r.status === 409;
    } catch {}
    if (F?.id !== id || phase !== 'fragt') return;
    if (ok) {
      fertig.add(id + F.seit);
      phase = 'gewaehlt';
      uhr = 0;
      konnte++;
      try {
        localStorage.setItem('vibeworldvr.gewaehlt', konnte);
      } catch {}
    } else {
      mahnt = T('Die Antwort kam nicht an. Bitte noch einmal wählen.');
      wahl = -1;
      phase = 'offen';
      uhr = 0;
      beschrifte();
    }
  };
  const treffer = (z, i) => {
    const s = S[i];
    _a.subVectors(s.ort, z.ort);
    const l = _a.length();
    if (z.seite !== 'maus' && l < s.r + 0.07) return 0.02;
    const t = _a.dot(z.richt);
    if (t < 0.1) return null;
    const q = _a.addScaledVector(z.richt, -t).length();
    return q < s.r * 1.25 + t * 0.012 ? t : null;
  };
  const aufKlein = (z, p, r) => {
    _a.subVectors(p, z.ort);
    const t = _a.dot(z.richt);
    return t > 0.1 && _a.addScaledVector(z.richt, -t).length() < r + t * 0.012 ? t : null;
  };
  bank.runde = runde;
  bank.zeichen = zeichen;
  // what a choice changes elsewhere, seen while he points at it: above the question, with a strand of light to each. In the map the points themselves show it (karte.folgen).
  const folgen = (dt, gast, i) => {
    const l = i >= 0 ? (F.varianten[i].folgen ?? []) : [],
      o = i >= 0 ? S[i].ort : null,
      inKarte = stufen.stufe === 'konzept' && karte?.folgen;
    if (inKarte) {
      if (folgeVon !== i) {
        folgeVon = i;
        api.gezeigteFolgen = karte.folgen(l.length ? l.map((f) => ({ ...f, titel: f.was || undefined })) : null, o) ?? 0;
      }
    } else if (folgeVon >= 0 && karte?.folgen) {
      karte.folgen(null);
    }
    folgeVon = inKarte ? folgeVon : -1;
    const hier = inKarte && api.gezeigteFolgen ? [] : l;
    folgeWort.forEach((w, k) => {
      const f = hier[k];
      if (f) {
        const name = f.was || daten.projekt?.orte.find((x) => x.id === f.id)?.name || karte?.punkte?.get(f.id)?.titel || f.id,
          j = f.wie + name + f.satz;
        if (folgeSatz[k] !== j) {
          folgeSatz[k] = j;
          w.schreibe([
            { text: name, px: 54, dick: 600, farbe: '#fff6ea' },
            {
              text:
                T({ leichter: 'wird leichter', schwerer: 'wird schwerer', neu: 'kommt dazu', faellt: 'fällt weg' }[f.wie]) +
                (f.satz ? ': ' + f.satz : ''),
              px: 42,
              dick: 500,
              farbe: FOLGE[f.wie],
              zeilen: 3,
            },
          ]);
        }
        w.m.position.copy(mitte).addScaledVector(u.quer.value, (k - (hier.length - 1) / 2) * 0.54);
        w.m.position.y += 0.33;
        w.m.lookAt(gast);
        _r.copy(w.m.position);
        _r.y -= 0.07;
        zeichen.strang('f' + k, o, _r, FOLGE[f.wie], { bogen: 0.05, hell: 0.9 });
        if (orte?.orte?.some((x) => x.id === f.id) && stufen.stufe !== 'konzept') {
          _r.y += 0.16;
          zeichen.strang('g' + k, _r, orte.platz(f.id).licht, FOLGE[f.wie], { bogen: 0.04, hell: 0.7 });
        }
      }
      w.u.da.value = zu(w.u.da.value, f ? 1 : 0, dt, f ? 8 : 12);
      w.m.visible = w.u.da.value > 0.01;
    });
  };
  const api = {
    daten,
    bank,
    runde,
    zeichen,
    folgeWort,
    stufen,
    ankunft,
    wink,
    schleier,
    wo,
    wolke,
    kugeln,
    tafeln,
    titel,
    S,
    get phase() {
      return phase;
    },
    get frage() {
      return F;
    },
    get offen() {
      return phase === 'offen' || phase === 'fragt';
    },
    get haelt() {
      return !!griff.z;
    },
    anlass,
    // the stop hand: is there something to put back, and put it back. A question then waits at the side, it is not answered
    get zuZu() {
      return (phase === 'offen' && !griff.z) || bank.nah >= 0;
    },
    schliesse() {
      if (phase === 'offen' && !griff.z) {
        phase = 'ruht';
        uhr = 0;
        klang?.waehlt?.();
      } else bank.lasse();
    },
    // beside the open question, for a being that would otherwise float in front of it
    neben: (x) =>
      x && !F && bank.nah >= 0 && !runde.offen && bank.D[bank.nah].heran > 0.2
        ? nebenan
            .copy(bank.D[bank.nah].ort)
            .addScaledVector(_r.set(-blickW.z, 0, blickW.x), x * 0.72)
            .setY(bank.D[bank.nah].ort.y + 0.22)
        : ['offen', 'fragt'].includes(phase) && x
          ? nebenan
              .copy(mitte)
              .addScaledVector(u.quer.value, x + (F.varianten.length - 3) * 0.22)
              .setY(mitte.y + 0.3)
          : null,
    nimm(d) {
      if (d.projekt?.orte)
        d = {
          ...d,
          projekt: { ...d.projekt, orte: d.projekt.orte.map((o) => ({ ...o, name: T(o.name), satz: T(o.satz), hier: T(o.hier) })) },
        };
      /* the room's own places are in the word list, anybody else's stay as they were written */ Object.assign(daten, d);
      if (F) {
        const f = daten.fragen.find((x) => x.id === F.id && x.seit === F.seit);
        if (!f) {
          if (phase !== 'gewaehlt' && phase !== 'geht') loese();
        } else if (f.wahl !== null && ['kommt', 'wartet', 'offen', 'ruht'].includes(phase)) {
          fertig.add(F.id + F.seit);
          if (f.wahl < 0 || auf < 0.3) loese();
          else {
            wahl = f.wahl;
            griff.z = null;
            phase = 'gewaehlt';
            uhr = 0;
            S[wahl].blitz = 1;
          }
        } /* said aloud: the globe answers all the same */
      }
      bank.nimm(
        [
          ...daten.arbeiten,
          ...(daten.projekt?.orte ?? []).flatMap((o) =>
            (o.aufgaben ?? []).map((a) => ({
              id: 'aufgabe-' + a.id,
              titel: a.titel,
              was: a.satz,
              ort: o.id,
              zustand: 'geplant',
              dran: a.dran,
              auftrag: a.auftrag,
              schritte: [],
              ergebnis: null,
            })),
          ),
        ],
        !!daten.hoert,
      );
      runde.nimm(daten.arbeiten);
      orte?.nimm?.((daten.projekt?.orte ?? []).map((o) => ({ ...o, arbeiten: daten.arbeiten.filter((a) => a.ort === o.id) })));
      stufen.nimm(daten.stufe);
    },
    // what a hand or a controller does with it: null, or how far the ray goes
    bediene: (z) => api.frageHand(z) ?? (phase === 'fragt' || griff.z || stufen.stufe === 'konzept' ? null : bank.bediene(z)),
    frageHand(z) {
      if (z.da && phase === 'offen' && z.seite !== 'maus') winke(!!z.hand);
      if (griff.z === z) {
        const s = S[griff.i];
        if (!z.da || z.ende || !z.druck || phase !== 'offen') {
          griff.z = null;
          return z.da ? { weit: 0 } : null;
        }
        if (s.halt >= 1) {
          griff.z = null;
          antworte(griff.i, z);
          return { weit: 0, puls: [0.8, 80] };
        }
        return { weit: 0, puls: [0.06 + 0.22 * s.halt, 12] };
      }
      if (phase === 'ruht' || phase === 'wartet') {
        const t = aufKlein(z, saat, 0.09);
        if (t === null) return null;
        kurz = 1;
        if (z.start && uhr > 0.3) {
          phase = 'kommt';
          uhr = 0;
          ziel.copy(offenVorher ?? ziel);
          api.ruft = true;
          return { weit: t, puls: [0.4, 25] };
        }
        return { weit: t };
      }
      if (phase !== 'offen' || griff.z || auf < 0.75) return null;
      let i = -1,
        weit = 1e9;
      for (let j = 0; j < F.varianten.length; j++) {
        const t = treffer(z, j);
        if (t !== null && t < weit) {
          weit = t;
          i = j;
        }
      }
      if (i < 0) {
        const t = aufKlein(z, spaeter.m.position, 0.07);
        if (t === null) return null;
        spaeter.zeigt = true;
        if (z.start) {
          phase = 'ruht';
          uhr = 0;
          klang?.waehlt?.();
        }
        return { weit: t };
      }
      const neu = z.ueber !== i;
      z.ueber = i;
      ueber = i;
      if (neu) klang?.tipp?.();
      if (z.start) {
        griff.z = z;
        griff.i = i;
        klang?.waehlt?.();
      }
      return { weit, puls: z.start ? [0.5, 30] : neu ? [0.15, 10] : null };
    },
    bild(dt, gast, blick, ki, opt = {}) {
      zeichen.bild(dt);
      this.male(dt, gast, blick, ki, opt);
      runde.bild(dt, gast, blick, ki);
      if (!F && folgeWort.some((w) => w.m.visible)) folgen(dt, gast, -1);
    },
    male(
      dt,
      gast,
      blick,
      ki,
      { belegt = false, drin = true, spricht = false, rede = false, tempo = 0, gezielt = false, angekommen, portal = null } = {},
    ) {
      uhr += dt;
      belegt ||= !!portal?.offen.length;
      const unterwegs = !!orte?.reist || !!globalThis.raum?.flug?.fliegt;
      /* any flight, also the one to the map and back */ von.copy(ki);
      bank.bild(dt, gast, blick, {
        drin,
        still: phase === 'offen' || phase === 'fragt',
        orte,
        portal,
        redet: spricht,
        fort: stufen.stufe === 'konzept' || unterwegs,
      });
      _a.subVectors(ki, gast);
      const zurKi = _a.length(),
        schautKi = _a.normalize().dot(blick) > 0.93;
      anlass.bild(dt, daten.fragen, daten.arbeiten, {
        brille: drin,
        spricht,
        rede,
        hand: belegt || !!griff.z,
        tempo,
        bemerkt: gezielt || schautKi || spricht || phase === 'offen',
        nah: angekommen ?? zurKi < 2.2,
      });
      // at a place: it says what it is, and a question that belongs here opens by itself, he has come for it
      const hier = stufen.stufe !== 'konzept' && drin && !unterwegs ? (orte?.hier ?? null) : null,
        da = hier && daten.projekt?.orte.find((o) => o.id === hier),
        offene = da ? daten.fragen.filter((f) => f.wahl === null && f.ort === hier && !fertig.has(f.id + f.seit)) : [];
      ankunft.bild(dt, gast, blick, da || null, da && orte.platz(hier), bank.liegt, offene, {
        weg: belegt || bank.nah >= 0 || (!!F && phase !== 'ruht'),
        zeigt: bank.zeigt >= 0,
        ruht: phase === 'ruht',
      });
      if (drin) {
        const bei = bank.nah >= 0 ? bank.D[bank.nah].a : null,
          R_ = globalThis.raum,
          portalAuf = portal?.offen[0];
        blickW.set(blick.x, 0, blick.z).normalize();
        wo.bild(dt, gast, blick, {
          ort: da || null,
          reist: unterwegs,
          stufe: stufen.stufe,
          offen:
            phase === 'offen'
              ? 'Frage: ' + F.frage
              : runde.offen
                ? `Ergebnis: ${daten.arbeiten.find((a) => a.id === runde.arbeit)?.titel ?? ''} (${runde.marken.length} Stellen markiert)`
                : portalAuf
                  ? 'Portal: ' + (portalAuf.titel || portalAuf.wo || '')
                  : bei
                    ? 'Arbeit: ' + bei.titel
                    : R_?.menue?.offen
                      ? 'Bedienfeld'
                      : null,
          wartet: offene
            .map((f) => 'Frage: ' + f.frage)
            .concat(
              da
                ? bank.liegt
                    .filter((a) => a.zustand === 'braucht' || a.zustand === 'fertig')
                    .map((a) => `${a.titel} (${a.zustand === 'braucht' ? 'braucht den Gast' : 'fertig'})`)
                : [],
            )
            .slice(0, 5),
          dinge: [
            phase === 'offen' && ['die Frage', mitte, 0.93],
            ...bank.D.filter((d) => d.a && !d.geht).map((d) => ['Arbeit: ' + d.a.titel, d.ort, 0.985]),
            ['Claude, die Gestalt', ki, 0.975],
            ankunft.tafel.m.visible && ['die Schrift am Ort', ankunft.tafel.m.position, 0.965],
            ...(stufen.stufe === 'konzept' ? [] : (orte?.orte ?? [])).map((o) => ['Ort: ' + o.name, orte.platz(o.id).licht, 0.975]),
          ].filter(Boolean),
        });
      }
      // whoever is there with the visitor points at what is waiting or finished, once per visit
      if (!da) gezeigt = null;
      else if (gezeigt !== hier && ankunft.seit > 1.6 && !offene.length && !F && !belegt) {
        gezeigt = hier;
        const d = bank.D.find((d) => d.a?.zustand === 'braucht') ?? bank.D.find((d) => d.a?.zustand === 'fertig');
        if (d) globalThis.raum?.ki?.zeige?.((v) => v.copy(d.ort));
      }
      if (!da) geoeffnet = null;
      else if (offene.length && geoeffnet !== hier && ankunft.seit > 2.4 && !belegt) {
        if (!F || (phase === 'ruht' && F.ort !== hier)) {
          geoeffnet = hier;
          beginne(offene[0]);
          vorGast(gast, blick);
        } else {
          geoeffnet = hier;
          if (phase === 'ruht') {
            phase = 'kommt';
            uhr = 0;
            api.ruft = true;
          }
        }
      }
      if (!F) {
        const f = !belegt && daten.fragen.find((f) => f.wahl === null && !fertig.has(f.id + f.seit) && anlass.darf(f));
        if (f) {
          beginne(f);
          vorGast(gast, blick);
        }
      }
      schleier.zeige(
        F && breitDa()
          ? klemm(auf) * u.da.value * 0.8 * (phase === 'gewaehlt' ? 1 - klemm(uhr) : phase === 'geht' ? 1 - klemm(uhr / 0.5) : 1)
          : 0,
      );
      if (schleier.m.visible) {
        schleier.m.position.copy(mitte).addScaledVector(_r.subVectors(mitte, gast).normalize(), 0.25);
        schleier.m.position.y += 0.02;
        schleier.m.lookAt(gast);
      }
      if (!F) {
        if (wolke.visible) {
          wolke.visible = false;
          if (spiegel) spiegel.visible = false;
        }
        return;
      }
      const N = F.varianten.length,
        sieht = _a
          .subVectors(phase === 'offen' ? mitte : saat, gast)
          .setY(0)
          .normalize()
          .dot(_b.copy(blick).setY(0).normalize());
      if (api.ruft) {
        api.ruft = false;
        vorGast(gast, blick);
      }
      if (phase === 'kommt') {
        const e = weich(klemm(uhr / 1.5));
        if (uhr < dt * 2) _r.copy(saat);
        if (Math.hypot(ziel.x - gast.x, ziel.z - gast.z) > 2.2) vorGast(gast, blick);
        saat.lerp(_a.copy(ziel).setY(ziel.y + 0.25 * Math.sin(Math.PI * e)), 1 - Math.exp(-dt * (1 + 7 * e)));
        if (uhr > 1.5) {
          phase = 'wartet';
          uhr = 0;
        }
      } else if (phase === 'wartet') {
        saat.lerp(ziel, 1 - Math.exp(-dt * 5));
        if (_a.subVectors(ziel, gast).setY(0).length() > 2.4) {
          vorGast(gast, blick);
          phase = 'kommt';
          uhr = 0.4;
        }
        if (!belegt && sieht > 0.82) oeffne(gast);
      } // it opens when the visitor looks its way, never behind the panel or with full hands
      else if (phase === 'ruht') {
        const w = Math.atan2(blick.x, blick.z);
        if (uhr < dt * 2 || _a.subVectors(ziel, gast).setY(0).length() > 2.6 || _a.length() < 0.8)
          ziel.set(gast.x + Math.sin(w + 0.95) * 1.5, gast.y - 0.42, gast.z + Math.cos(w + 0.95) * 1.5);
        saat.lerp(ziel, 1 - Math.exp(-dt * 2.2));
      } else if (phase === 'offen') {
        if (_a.subVectors(mitte, gast).length() > 3.4) {
          phase = 'kommt';
          uhr = 0;
          saat.copy(mitte);
          vorGast(gast, blick);
        }
      }
      // nobody looks at it: it folds up and waits at the side, quietly
      if (phase === 'offen' || phase === 'wartet') {
        missachtet = sieht > 0.72 || ueber >= 0 || griff.z ? 0 : missachtet + dt;
        if (missachtet > 14) {
          phase = 'ruht';
          uhr = missachtet = 0;
        }
      }
      const breit = ['offen', 'fragt', 'gewaehlt', 'geht'].includes(phase);
      auf = klemm(auf + dt * (breit ? 1 / 1.1 : -1 / 0.6));
      if (!breit && phase !== 'kommt') for (const s of S) s.halt = 0;
      const gemeint = griff.z ? griff.i : ueber;
      ueber = -1;
      folgen(dt, gast, phase === 'offen' ? gemeint : phase === 'fragt' ? wahl : -1);
      if (phase === 'gewaehlt' && uhr > 0.55) saat.copy(ki);
      u.saat.value.copy(saat);
      _a.subVectors(gast, breit ? mitte : saat)
        .setY(0)
        .normalize();
      u.quer.value.set(_a.z, 0, -_a.x);
      u.da.value = zu(u.da.value, 1, dt, 4);
      kurz = zu(kurz, 0, dt, 4);
      grossBild = 0;
      for (let i = 0; i < VIEL; i++) {
        const s = S[i],
          k = kugeln[i],
          t = tafeln[i];
        if (i >= N) {
          u.farbe.value[i].w = 0;
          k.m.visible = k.p.visible = t.m.visible = false;
          continue;
        }
        const an = phase === 'offen' && gemeint === i,
          fest = griff.z && griff.i === i;
        s.nah = zu(s.nah, an || (phase === 'gewaehlt' && wahl === i) ? 1 : 0, dt, 8);
        s.halt = fest ? Math.min(1, s.halt + dt / HALTEN) : phase === 'offen' ? zu(s.halt, 0, dt, 7) : s.halt;
        if (s.halt < 0.004) s.halt = 0;
        s.blitz = zu(s.blitz, 0, dt, 2.2);
        const e = weich(klemm(auf * 1.25 - (0.25 * Math.abs(i - (N - 1) / 2)) / N));
        _a.copy(mitte).lerp(s.platz, e);
        _a.y += 0.012 * Math.sin(geteilt.zeit.value * 0.9 + i * 2.1) * e;
        const zuL = _b.subVectors(gast, _a).normalize();
        _a.addScaledVector(zuL, 0.1 * s.nah);
        if (fest) {
          const h = griff.z;
          _r.copy(h.ort).addScaledVector(h.richt, h.seite === 'maus' ? 1.0 : 0.3);
          _a.lerp(_r, 0.55 * weich(s.halt));
        } // held, it comes towards the hand
        let r = 0.128 * (1 + 0.2 * s.nah),
          fort = 0,
          sicht = breit ? e : e * auf;
        if (phase === 'gewaehlt' && wahl === i) {
          const w = weich(klemm((uhr - 0.55) / 1.1));
          _a.lerp(ki, w);
          r *= 1 + 0.12 * Math.sin(Math.PI * klemm(uhr / 0.5)) - 0.72 * w;
          fort = klemm((uhr - 1.35) / 0.6);
          sicht *= 1 - fort;
        } else if (phase === 'gewaehlt' || phase === 'geht') {
          fort = klemm(uhr / 1.3);
          sicht *= 1 - klemm(uhr / 0.6);
        }
        s.ort.lerp(_a, 1 - Math.exp(-dt * (phase === 'gewaehlt' ? 14 : 11)));
        if (auf < 0.02) s.ort.copy(saat);
        s.r = zu(s.r, r, dt, 12);
        s.weg = fort;
        s.da = sicht;
        k.m.visible = sicht > 0.01;
        k.m.position.copy(s.ort);
        k.m.scale.setScalar(s.r * (0.35 + 0.65 * e));
        k.u.da.value = sicht;
        k.u.nah.value = s.nah;
        k.u.blitz.value = s.blitz;
        k.u.dunkel.value = zu(k.u.dunkel.value, k.mitBild ? 1 : 0, dt, 5);
        const bildDa = k.u.dunkel.value * sicht * klemm(e * 3 - 2);
        k.p.visible = bildDa > 0.01 && !!k.b.bild.value;
        if (k.p.visible) {
          k.b.da.value = bildDa;
          const gross = weich(klemm(s.nah * 1.2 - 0.2)) * (phase === 'gewaehlt' ? 1 - klemm(uhr / 0.5) : 1);
          k.b.auf.value = gross;
          k.p.position.copy(s.ort).addScaledVector(zuL, 0.02 + s.r * 0.6 * gross);
          k.p.position.y += 0.065 * gross;
          k.p.lookAt(gast);
          const m = s.r * (0.98 + 0.42 * gross);
          grossBild = Math.max(grossBild, gross * bildDa);
          k.p.scale.set(m * 1.6, m, 1);
        }
        const c = k.u.f1.value;
        u.farbe.value[i].set(c.r, c.g, c.b, phase === 'ruht' ? 0.5 + 0.6 * kurz : 1);
        u.ort.value[i].set(s.ort.x, s.ort.y, s.ort.z, s.r * (1 + (k.mitBild ? 1.05 * s.nah : 0)));
        u.lage.value[i].set(e, s.nah, s.halt, fort);
        const td =
          klemm(auf * 3 - 2) *
          (phase === 'offen'
            ? 1
            : phase === 'fragt' || phase === 'gewaehlt'
              ? wahl === i
                ? 1 - klemm((uhr - 0.4) / 0.4)
                : 1 - klemm(uhr / 0.3)
              : phase === 'geht'
                ? 1 - klemm(uhr / 0.3)
                : 0) *
          (gemeint >= 0 && gemeint !== i && phase === 'offen' ? 0.78 : 1);
        t.u.da.value = zu(t.u.da.value, td, dt, 12);
        t.u.hell.value = s.nah;
        t.m.visible = t.u.da.value > 0.01;
        if (t.m.visible) {
          t.m.position.copy(s.platz).addScaledVector(zuL, 0.05 + 0.1 * s.nah);
          t.m.position.y -= 0.128 * (1.32 + 0.3 * s.nah) + 0.155;
          t.m.lookAt(gast);
        }
      }
      const tt =
        klemm(auf * 3 - 1.6) *
        (phase === 'offen' ? 1 - Math.max(grossBild, folgeWort[0].u.da.value) : phase === 'fragt' && !folgeWort[0].m.visible ? 0.7 : 0);
      titel.u.da.value = zu(titel.u.da.value, tt, dt, tt ? 7 : 12);
      titel.m.visible = titel.u.da.value > 0.01;
      if (titel.m.visible) {
        titel.m.position.copy(mitte);
        titel.m.position.y += konnte < 3 ? 0.385 : 0.36;
        titel.m.lookAt(gast);
      }
      const st = phase === 'offen' && !griff.z ? klemm(auf * 3 - 2) * (spaeter.zeigt ? 1 : 0.6) : 0;
      spaeter.u.da.value = zu(spaeter.u.da.value, st, dt, 9);
      spaeter.u.hell.value = spaeter.zeigt ? 1 : 0;
      spaeter.m.visible = spaeter.u.da.value > 0.01;
      if (spaeter.m.visible) {
        spaeter.m.position.copy(mitte);
        spaeter.m.position.y -= 0.56;
        spaeter.m.lookAt(gast);
      }
      spaeter.zeigt = false;
      wink.u.da.value = zu(
        wink.u.da.value,
        phase === 'offen' && konnte < 3 ? klemm(auf * 3 - 2) * (1 - folgeWort[0].u.da.value) : 0,
        dt,
        9,
      );
      wink.m.visible = wink.u.da.value > 0.01;
      if (wink.m.visible) {
        wink.m.position.copy(mitte);
        wink.m.position.y += 0.205;
        wink.m.lookAt(gast);
      }
      wolke.visible = true;
      if (spiegel) spiegel.visible = true;
      if ((phase === 'geht' && uhr > 1.5) || (phase === 'gewaehlt' && uhr > 2.1)) {
        F = null;
        phase = 'nichts';
        auf = 0;
      }
    },
  };
  const nimm = (d) => api.nimm(d);
  draht.aufWerkstatt = nimm;
  if (draht.werkstatt) api.nimm(draht.werkstatt);
  // whoever asks must know whether anybody is there to see it; said again now and then, because the server may have been started anew
  let gemeldet = null,
    wann = 0;
  api.brille = (da, dt) => {
    if (da === gemeldet && (wann -= dt) > 0) return;
    gemeldet = da;
    wann = 20;
    fetch('./werkstatt/da', { method: 'POST', body: JSON.stringify({ brille: da }) }).catch(() => {});
  };
  api.raus = () => {
    if (draht.aufWerkstatt === nimm) draht.aufWerkstatt = null;
    for (const k of kugeln) k.b.bild.value?.dispose();
    runde.raus();
    bank.raus();
  };
  return api;
}
