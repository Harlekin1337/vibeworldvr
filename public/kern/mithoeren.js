// During a call the room listens along, so that he never has to say who shall listen. The words are recognised on this PC alone (processLocally), no sound leaves it. Every finished sentence goes to the small server on this PC,
// which only answers whether it was meant for this room (anrede.mjs). If not, it is forgotten here at once: not shown, not kept, not reported.
//   m.bild(dt, { darf, rede })   darf: a call is on, he is in the room, and no other ear is open · rede: how loud the voice of the call is (0..1). What is heard while that voice speaks is its own echo, not he
//   m.stand                       'aus' | 'startet' | 'hoert' | 'taub' (this browser cannot, or the recogniser kept breaking off)
// Everything runs on the clock of the room, nothing on the clock of the computer.
export const MASS = { pause: 0.9, echo: 0.4, hall: 0.5, neu: 0.5, kurz: 2, oft: 4, ruht: 45, lang: 25 }; // seconds; echo is a share
const glatt = (t) =>
  String(t ?? '')
    .replace(/\s+/g, ' ')
    .trim();
export function baueMithoeren({
  Erkenner = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition,
  sprache = 'de-DE',
  oeffne = null,
  wem,
  nimm,
  melde = () => {},
}) {
  let e = null,
    strom = null,
    gang = 0,
    phase = 'aus',
    warte = 0,
    lief = 0,
    kurz = 0,
    fertige = [],
    offen = '',
    still = 0,
    sagt = 0,
    fremd = 0,
    hall = 0,
    zahl = { saetze: 0, raum: 0, echo: 0, abbrueche: 0, sekunden: 0 },
    seit = 0;
  const leere = () => {
      fertige = [];
      offen = '';
      still = sagt = fremd = 0;
    },
    zu = () => {
      gang++;
      const x = e,
        s = strom;
      e = strom = null;
      try {
        x?.abort();
      } catch {}
      s?.ende?.();
      leere();
    };
  const aus = (p, w = 0) => {
      zu();
      phase = p;
      warte = w;
    },
    brach = () => {
      if (!e) return;
      zahl.abbrueche++;
      kurz = lief < MASS.kurz ? kurz + 1 : 0;
      const viel = kurz >= MASS.oft;
      if (viel) kurz = 0;
      const rest = text();
      if (rest) schliesse();
      aus(viel ? 'taub' : 'wartet', viel ? MASS.ruht : MASS.neu);
    };
  const text = () => glatt([...fertige, offen].join(' '));
  // one sentence is over. Whose was it? The voice of the call comes back through the microphone, so most of it spoken while that voice was talking means: not his
  const schliesse = async () => {
    const t = text(),
      echo = fremd > sagt * MASS.echo;
    leere();
    if (!t) return;
    zahl.saetze++;
    if (echo) {
      zahl.echo++;
      return;
    }
    let a = null;
    try {
      a = await wem(t);
    } catch {}
    if (a?.an !== 'raum') return;
    zahl.raum++;
    nimm(a.satz || t);
  };
  const beginne = async () => {
    const g = ++gang;
    phase = 'startet';
    lief = 0;
    let da = 'unavailable';
    const WAHL = { langs: [sprache], processLocally: true };
    try {
      da = await Erkenner.available(WAHL);
    } catch {}
    if (g !== gang) return;
    if (da !== 'available') {
      aus('taub', 1e9);
      return;
    } /* nothing is downloaded and no permission is asked for from here: that belongs to the moment he touches "Sprechen" */
    let s = null;
    try {
      s = await oeffne?.();
    } catch {}
    if (g !== gang) {
      s?.ende?.();
      return;
    }
    if (oeffne && !s) {
      aus('taub', 30);
      return;
    }
    /* the microphone is not allowed, or not there: ask nothing, look again later */ strom = s;
    const x = new Erkenner();
    x.lang = sprache;
    x.processLocally = true;
    x.interimResults = true;
    x.continuous = true;
    x.maxAlternatives = 1;
    const gilt = () => e === x;
    x.onresult = (r) => {
      if (!gilt()) return;
      for (let i = r.resultIndex ?? 0; i < r.results.length; i++) if (r.results[i].isFinal) fertige.push(r.results[i][0].transcript);
      const l = r.results[r.results.length - 1];
      offen = l.isFinal ? '' : l[0].transcript;
      still = 0;
    };
    x.onerror = (y) => {
      if (!gilt()) return;
      if (['not-allowed', 'service-not-allowed', 'language-not-supported'].includes(y.error)) aus('taub', 1e9);
    };
    x.onend = () => {
      if (gilt()) brach();
    };
    x.onaudiostart = () => {
      if (gilt()) phase = 'hoert';
    };
    e = x;
    try {
      if (s?.spur) x.start(s.spur);
      else x.start();
    } catch {
      brach();
    }
  };
  return {
    MASS,
    get stand() {
      return phase;
    },
    get wort() {
      return text();
    },
    bild(dt, { darf, rede = 0 }) {
      hall = rede > 0.12 ? MASS.hall : hall - dt;
      seit += dt;
      if (!darf) {
        if (phase !== 'aus') {
          aus('aus');
          kurz = 0;
          if (zahl.sekunden > 1) melde({ ...zahl, sekunden: Math.round(zahl.sekunden) });
          zahl = { saetze: 0, raum: 0, echo: 0, abbrueche: 0, sekunden: 0 };
        }
        return;
      }
      if (!Erkenner?.available) {
        phase = 'taub';
        return;
      }
      if (phase === 'aus') {
        phase = 'wartet';
        warte = MASS.neu;
      }
      if (phase === 'wartet' || phase === 'taub') {
        if ((warte -= dt) < 0) beginne();
        return;
      }
      if (!e) return;
      lief += dt;
      zahl.sekunden += dt;
      if (!text()) return;
      still += dt;
      if (still < 0.35) {
        sagt += dt;
        if (hall > 0) fremd += dt;
      }
      /* only while words are coming */ if ((still > MASS.pause && !(offen && still < MASS.pause * 2)) || sagt > MASS.lang) schliesse();
    },
    raus() {
      aus('aus');
    },
  };
}
