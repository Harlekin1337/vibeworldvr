// What the music is doing right now, for the landmark of music. The visitor wants it calm: no single strings that twitch, but one soft swell with the beat, and a slow measure of how much is going on.
//   baueHoeren(musik) -> { hub: Float32Array(25) 0..1 for each string, puls, kraft 0..1, wach 0..1, bild(dt, dort), raus() }
// Only what is really heard is shown. Where the browser may not look into the sound (a station that does not allow it), wach goes to 0 and the landmark only hovers.
// musik.js stays as it is, it never changes while the room runs. Its two players and the bus of the built-in music are found by what they do, once, and remembered in musik.st.
export const SAITEN = 25;
const BAENDER = 24,
  WEG = 0.016; // the swell begins in the middle and needs this long from string to string
const TIEF = 38,
  HOCH = 13000,
  GRENZEN = [
    [TIEF, 230],
    [230, 2100],
    [2100, HOCH],
  ],
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const RAENDER = GRENZEN.flatMap(([a, b]) => Array.from({ length: 8 }, (_, i) => [a * (b / a) ** (i / 8), a * (b / a) ** ((i + 1) / 8)]));
const SICHT = 0.045; // seconds a picture needs until it is seen; what the sound needs longer than that, the bands wait

export function baueHoeren(musik) {
  const { st, ac } = musik,
    fund = (st.fund ??= { spieler: new Set(), innen: null, darf: {}, geprueft: 0 }),
    kehr = [];
  const lang = ac.createAnalyser(),
    kurz = ac.createAnalyser(),
    ein = ac.createGain();
  lang.fftSize = 4096;
  kurz.fftSize = 1024;
  for (const a of [lang, kurz]) {
    a.smoothingTimeConstant = 0;
    a.minDecibels = -120;
    ein.connect(a);
  }
  const dL = new Float32Array(lang.frequencyBinCount),
    dK = new Float32Array(kurz.frequencyBinCount),
    hub = new Float32Array(SAITEN),
    roh = new Float32Array(BAENDER),
    hell = new Float32Array(BAENDER).fill(-60),
    mittel = new Float32Array(BAENDER),
    schlange = [],
    spur = [];
  try {
    Object.assign(fund.darf, JSON.parse(localStorage.getItem('sender-darf') ?? '{}'));
  } catch {}

  // ---- finding what musik.js does not hand out: its players carry `soll`, and its bus is the one that is steered with the time 1.4
  const ersetze = (wo, was, neu) => {
    const alt = Object.getOwnPropertyDescriptor(wo, was),
      d = neu(alt);
    Object.defineProperty(wo, was, d);
    const weg = () => {
      const j = Object.getOwnPropertyDescriptor(wo, was);
      if (j && (j.set ?? j.value) === (d.set ?? d.value)) Object.defineProperty(wo, was, alt);
    };
    kehr.push(weg);
    return weg;
  };
  const M = HTMLMediaElement.prototype,
    quelleSetzen = Object.getOwnPropertyDescriptor(M, 'src'),
    hier = (u) => {
      try {
        return new URL(u, location.href).origin === location.origin;
      } catch {
        return false;
      }
    };
  // a station is loaded so that its sound may be read, but only if it allows that; without the leave it plays exactly as before
  const merkeSpieler = (a) => {
    if (fund.spieler.has(a)) return;
    fund.spieler.add(a);
    const setze = quelleSetzen.set;
    const leser = (u) => {
      const frei = !hier(u) && fund.darf[u] === true;
      if (frei) a.crossOrigin = 'anonymous';
      else a.removeAttribute('crossorigin');
      a.lesbar = frei || hier(u);
      a.quelle = u;
    };
    Object.defineProperty(a, 'src', {
      configurable: true,
      get: () => quelleSetzen.get.call(a),
      set: (u) => {
        leser(u);
        setze.call(a, u);
      },
    });
    // the leave was withdrawn: play it the ordinary way, the music comes first
    a.addEventListener('error', () => {
      const u = a.quelle;
      if (!a.soll || a.crossOrigin === null || !u || hier(u)) return;
      fund.darf[u] = false;
      a.src = u;
      a.play().catch(() => {});
    });
  };
  const spielerSuchen = () => {
    if (fund.spieler.size > 1) return;
    const fertig = () => {
      if (fund.spieler.size > 1) {
        w1();
        w2();
      }
    };
    const w1 = ersetze(M, 'src', (alt) => ({
      ...alt,
      set(u) {
        if (typeof this.soll === 'number' && !fund.spieler.has(this)) {
          merkeSpieler(this);
          this.src = u;
          fertig();
          return;
        }
        alt.set.call(this, u);
      },
    }));
    const w2 = ersetze(M, 'volume', (alt) => ({
      ...alt,
      set(v) {
        if (typeof this.soll === 'number' && !fund.spieler.has(this)) {
          merkeSpieler(this);
          this.quelle = this.currentSrc || quelleSetzen.get.call(this);
          this.lesbar = hier(this.quelle);
          fertig();
        }
        alt.set.call(this, v);
      },
    }));
  };
  const busSuchen = () => {
    if (fund.innen) return;
    let regler = null;
    const w1 = ersetze(AudioParam.prototype, 'setTargetAtTime', (alt) => ({
      ...alt,
      value: function (v, t, k) {
        if (k === 1.4 && !regler) {
          regler = this;
          queueMicrotask(() => w1());
        }
        return alt.value.call(this, v, t, k);
      },
    }));
    const w2 = ersetze(AudioNode.prototype, 'connect', (alt) => ({
      ...alt,
      value: function (z, ...r) {
        if (regler && z?.gain === regler) {
          fund.innen = z;
          queueMicrotask(() => w2());
        }
        return alt.value.call(this, z, ...r);
      },
    }));
  };
  spielerSuchen();
  busSuchen();

  // ---- which stations allow it: asked once a day, one after the other, only the first bytes
  let raus = false;
  const TAG = 864e5;
  const frage = async () => {
    let l = {};
    try {
      l = JSON.parse(localStorage.getItem('sender-darf-wann') ?? '{}');
    } catch {}
    for (const s of [...(musik.sender ?? [])]) {
      if (raus) return;
      if (hier(s.url) || (s.url in fund.darf && Date.now() - (l[s.url] ?? 0) < TAG)) continue;
      const halt = new AbortController(),
        uhr = setTimeout(() => halt.abort(), 8000);
      try {
        const r = await fetch(s.url, { mode: 'cors', cache: 'no-store', credentials: 'omit', signal: halt.signal });
        fund.darf[s.url] = r.ok;
        l[s.url] = Date.now();
      } catch {
        if (navigator.onLine && !halt.signal.aborted) {
          fund.darf[s.url] = false;
          l[s.url] = Date.now();
        }
      }
      clearTimeout(uhr);
      halt.abort();
    }
    try {
      localStorage.setItem('sender-darf', JSON.stringify(fund.darf));
      localStorage.setItem('sender-darf-wann', JSON.stringify(l));
    } catch {}
    melde();
  };
  const melde = () => {
    const n = (musik.sender ?? []).filter((s) => fund.darf[s.url] === false).map((s) => s.name);
    fetch('./leistung', {
      method: 'POST',
      body: JSON.stringify({
        equalizer: api.woher,
        ausgabe_ms: Math.round((ac.outputLatency || 0) * 1000),
        wartet_ms: Math.round(api.warte * 1000),
        ohne_erlaubnis: n,
      }),
    }).catch(() => {});
  };

  // ---- the sound that is on: the built-in music, a file, a station
  let folge = 0,
    geholt = false,
    an = null,
    knoten = null,
    uhr = 0,
    stumm = 0,
    gestupst = 0,
    gefragt = false,
    gemeldet = '';
  const loese = () => {
    if (!knoten) return;
    try {
      knoten.disconnect(ein);
    } catch {}
    knoten = null;
    an = null;
  };
  const verbinde = () => {
    const art = st.art,
      a = [...fund.spieler].find((a) => a.soll && !a.paused && a.readyState > 2),
      innen = art === 'innen' || (!a && art !== 'aus' && musik.st.meldung);
    if (innen) {
      if (an === 'innen' || !fund.innen) {
        if (an !== 'innen') loese();
        return;
      }
      loese();
      knoten = fund.innen;
      knoten.connect(ein);
      an = 'innen';
      return;
    }
    if (!a || !a.lesbar || art === 'aus') {
      loese();
      return;
    }
    const j = a.currentSrc;
    if (an === j) return;
    loese();
    try {
      const s = a.captureStream();
      if (!s.getAudioTracks().length) return;
      knoten = ac.createMediaStreamSource(s);
      knoten.connect(ein);
      an = j;
    } catch (e) {
      a.lesbar = false;
      console.warn('Equalizer', e.message);
    }
  };
  const pegel = (d, breit, a, b) => {
    const i = a / breit,
      j = b / breit;
    let s = 0;
    const von = Math.max(1, Math.floor(i)),
      bis = Math.max(von, Math.ceil(j) - 1);
    for (let k = von; k <= bis; k++) s += 10 ** (d[k] / 10);
    return 10 * Math.log10(s / (bis - von + 1) + 1e-13);
  };

  const api = {
    hub,
    puls: 0,
    kraft: 0,
    wach: 0,
    warte: 0,
    get woher() {
      return an === 'innen' ? 'Standard' : an ? (hier(an) ? 'Datei' : 'Sender') : 'nichts';
    },
    fund,
    bild(dt, dort = false) {
      if (dt <= 0) return;
      if (!gefragt && st.an) {
        gefragt = true;
        setTimeout(() => !raus && frage(), 4000);
      }
      if ((uhr -= dt) <= 0) {
        uhr = 0.2;
        verbinde();
        if (an && api.woher !== gemeldet) {
          gemeldet = api.woher;
          setTimeout(() => !raus && melde(), 3000);
        }
        // came in while a piece was already playing: the player shows itself when its volume moves, and a hundredth is not heard
        if (st.an && !fund.spieler.size && ['radio', 'eigene'].includes(st.art) && gestupst < 20) {
          gestupst++;
          const war = st.laut;
          st.laut = klemm(war + (war > 0.5 ? -0.02 : 0.02));
          setTimeout(() => {
            if (Math.abs(st.laut - war) < 0.03) st.laut = war;
          }, 150);
        }
        // this station was already on before anyone asked for the leave: once the visitor stands here it is loaded again, the two players melt into each other
        const a = [...fund.spieler].find((a) => a.soll && !a.paused && a.readyState > 2);
        if (
          dort &&
          !geholt &&
          st.art === 'radio' &&
          a &&
          !a.lesbar &&
          fund.darf[a.quelle] === true &&
          musik.sender?.[st.sender]?.url === a.quelle
        ) {
          geholt = true;
          musik.waehle('radio', 0);
        }
      }
      let da = false;
      if (an) {
        const f = ac.sampleRate;
        lang.getFloatFrequencyData(dL);
        kurz.getFloatFrequencyData(dK);
        let max = -200;
        for (let i = 0; i < BAENDER; i++) {
          const [a, b] = RAENDER[i];
          roh[i] = i < 8 ? pegel(dL, f / 4096, a, b) : pegel(dK, f / 1024, a, b) + 1;
          max = Math.max(max, roh[i]);
        }
        da = max > -88;
      }
      stumm = da ? 0 : stumm + dt;
      const wach = da || (an && stumm < 1.2) ? 1 : 0;
      api.wach += (wach - api.wach) * (1 - Math.exp(-dt * (wach ? 3 : 1.5)));
      // every band is measured against its own loudest of the last seconds, and none against less than what the whole piece gives: so a hiss does not dance
      let schlag = 0,
        viel = 0;
      if (da) {
        let ganz = -200,
          tief = 0,
          alle = 0;
        for (let i = 0; i < BAENDER; i++) {
          hell[i] = Math.max(roh[i], hell[i] - dt * 2.2);
          ganz = Math.max(ganz, hell[i]);
        }
        for (let i = 0; i < BAENDER; i++) {
          const h = Math.max(hell[i], ganz - 38),
            x = klemm((roh[i] - (h - 24)) / 24) ** 1.7;
          mittel[i] += (x - mittel[i]) * (1 - Math.exp(-dt * 0.9));
          const n = klemm(0.45 * x + 1.3 * (x - mittel[i]));
          if (i < 8) tief += n / 8;
          alle += n / BAENDER;
          viel += x / BAENDER;
        }
        schlag = klemm(Math.max(tief * 1.25, alle * 1.35));
      }
      // the sound still has a way to go to the ear; the swell waits as long as it does
      const t = performance.now() / 1000;
      api.warte +=
        (klemm((ac.outputLatency || ac.baseLatency || 0) + (an && an !== 'innen' ? -0.01 : 0) - SICHT, 0, 0.3) - api.warte) *
        Math.min(1, dt);
      schlange.push([t, schlag]);
      while (schlange.length > 1 && schlange[1][0] <= t - api.warte) schlange.shift();
      const s = schlange[0][1];
      // up within a tenth of a second, down within a good half; twice softened, so that neither edge is sharp
      folge += (s - folge) * (1 - Math.exp(-dt * (s > folge ? 22 : 2.6)));
      api.puls += (folge - api.puls) * (1 - Math.exp(-dt * 20));
      api.kraft += (klemm(viel * 1.6) - api.kraft) * (1 - Math.exp(-dt * 0.8));
      spur.push([t, api.puls]);
      while (spur.length > 2 && spur[1][0] < t - 0.3) spur.shift();
      let k = spur.length - 1;
      for (let r = 0; r <= 12; r++) {
        const z = t - r * WEG;
        while (k > 0 && spur[k][0] > z) k--;
        const [t0, a] = spur[k],
          [t1, b] = spur[Math.min(k + 1, spur.length - 1)],
          v = (a + (b - a) * klemm(t1 > t0 ? (z - t0) / (t1 - t0) : 0)) * (1 - 0.022 * r);
        hub[12 - r] = hub[12 + r] = v;
      }
    },
    raus() {
      raus = true;
      for (const f of kehr) f();
      loese();
      ein.disconnect();
    },
  };
  return api;
}
