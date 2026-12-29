// The call: The visitor touches "Suchen" and says it. The room listens for this one sentence only, never otherwise, and the words are recognised on this PC alone; no sound leaves it.
// Chrome brings the recogniser along (processLocally); the German words for it are loaded once. Where that is missing, nothing is sent to a service on the net: the portal says so, and the visitor tells Claude instead.
import { T, SAETZE, SPRACHEN, sprache } from './sprache.js';
const klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  SPRACHE = SPRACHEN[sprache].hoert,
  WAHL = { langs: [SPRACHE], processLocally: true };
const glatt = (t) =>
  t
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?…]+$/, '')
    .trim();
// what a sentence means. `gelernt` = functions of the other parts, each gets the sentence and returns what to do or null; asked first; whatever fits nothing is a question to the net
export function deute(satz, gelernt = []) {
  const t = glatt(satz);
  if (!t) return null;
  for (const f of gelernt) {
    const tu = f(t);
    if (tu) return { art: 'befehl', tu, t };
  }
  if (SAETZE.zu.some((x) => x.test(t))) return { art: 'zu', t };
  if (SAETZE.nichts.test(t)) return { art: 'nichts', t };
  const seite = SAETZE.seite.exec(t),
    wo = seite?.[1]
      .toLowerCase()
      .replace(new RegExp(`\\s*(?<![\\p{L}])${SAETZE.punkt}(?![\\p{L}])\\s*`, 'gu'), '.')
      .replace(/\s+/g, '');
  if (wo && /^([a-z0-9äöüß-]+\.)+[a-z]{2,}(\/\S*)?$/.test(wo)) return { art: 'seite', seite: 'https://' + wo, t };
  const s = SAETZE.suche.exec(t);
  return { art: 'suche', suche: s ? s[1] : t, t };
}
// The room's own ear for one sentence. Chrome's cleaned-up microphone let almost nothing of the visitor's voice through while music and Claude were heard (level .018, 27 Dec 2026), so the plain sound is taken and lifted here until speech is as loud as a recogniser wants it.
// v gets the numbers: pegel = the plain microphone, sauber = what Chrome's clean-up leaves of it, hebt = how much it was lifted
const TON = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
async function horche(geraet, v) {
  const wo = geraet ? { deviceId: { exact: geraet } } : {},
    medien = navigator.mediaDevices,
    roh = await medien.getUserMedia({ audio: { ...TON, ...wo } }),
    eins = roh.getAudioTracks()[0];
  v.mikro = eins.label;
  v.stumm = !!eins.muted;
  let ac = null,
    uhr = 0,
    zweit = null,
    zu = false;
  const ende = () => {
    if (zu) return;
    zu = true;
    clearInterval(uhr);
    for (const x of [roh, zweit]) x?.getTracks().forEach((y) => y.stop());
    ac?.close().catch(() => {});
  };
  try {
    ac = new AudioContext();
    await ac.resume();
    const q = ac.createMediaStreamSource(roh),
      tief = ac.createBiquadFilter(),
      hebt = ac.createGain(),
      deckel = ac.createWaveShaper(),
      raus = ac.createMediaStreamDestination(),
      ohr = ac.createAnalyser(),
      ohr2 = ac.createAnalyser(),
      d = new Float32Array(2048);
    tief.type = 'highpass';
    tief.frequency.value = 90;
    hebt.gain.value = 4;
    deckel.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.6) * 0.9);
    ohr.fftSize = ohr2.fftSize = 2048;
    q.connect(tief).connect(hebt).connect(deckel).connect(raus);
    tief.connect(ohr);
    /* what was said is kept in memory for a moment: if no words come out of it, it is listened to once more, louder. It never leaves this page */ const ring =
      new Float32Array(Math.round(ac.sampleRate * 16));
    let lauf = 0;
    const band = ac.createScriptProcessor(4096, 1, 1),
      still = ac.createGain();
    still.gain.value = 0;
    band.onaudioprocess = (e) => {
      const x = e.inputBuffer.getChannelData(0);
      for (let i = 0; i < x.length; i++) ring[(lauf + i) % ring.length] = x[i];
      lauf += x.length;
    };
    tief.connect(band).connect(still).connect(ac.destination);
    v.pegel = v.sauber = 0;
    v.hebt = 4;
    let spitze = 0.05,
      jetzt = 0;
    const lies = (a) => {
      a.getFloatTimeDomainData(d);
      let m = 0;
      for (const x of d) m = Math.max(m, Math.abs(x));
      return m;
    };
    uhr = setInterval(() => {
      const m = lies(ohr);
      v.pegel = Math.max(v.pegel, +m.toFixed(3));
      if (zweit) v.sauber = Math.max(v.sauber, +lies(ohr2).toFixed(3));
      spitze = m > spitze ? spitze + (m - spitze) * 0.6 : Math.max(0.01, spitze * 0.995);
      const g = klemm(0.45 / spitze, 1, 20);
      hebt.gain.setTargetAtTime(g, ac.currentTime, 0.08);
      v.hebt = +g.toFixed(1);
      jetzt = klemm(m * g * 1.6);
    }, 40);
    medien.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, ...wo } }).then(
      (s) => {
        if (zu) return s.getTracks().forEach((y) => y.stop());
        zweit = s;
        ac.createMediaStreamSource(s).connect(ohr2);
      },
      () => {},
    );
    return {
      spur: raus.stream.getAudioTracks()[0],
      ende,
      laut: () => (zu ? 0 : jetzt),
      // the last seconds once more, as a track of its own and as loud as a recogniser wants them. null = there is nothing in it
      nochmal(sek) {
        const n = Math.min(ring.length, lauf, Math.round(sek * ac.sampleRate));
        if (zu || n < ac.sampleRate * 0.4) return null;
        const b = ac.createBuffer(1, n + Math.round(ac.sampleRate * 1.9), ac.sampleRate),
          x = b.getChannelData(0),
          vor = Math.round(ac.sampleRate * 0.7);
        let m = 0;
        for (let i = 0; i < n; i++) {
          const w = ring[(lauf - n + i + ring.length) % ring.length];
          x[vor + i] = w;
          m = Math.max(m, Math.abs(w));
        }
        if (m < 0.004) return null;
        const g = Math.min(40, 0.8 / m);
        for (let i = 0; i < n; i++) x[vor + i] *= g;
        const quelle = ac.createBufferSource(),
          da = ac.createMediaStreamDestination();
        quelle.buffer = b;
        quelle.connect(da);
        return { spur: da.stream.getAudioTracks()[0], los: () => quelle.start(), dauer: b.duration * 1000 };
      },
    };
  } catch (x) {
    ende();
    throw x;
  }
}
// the same ear for listening along (mithoeren.js). Never asks for a permission: null as long as he has not touched "Sprechen" once
export async function ohrDazu() {
  if (
    (await navigator.permissions?.query({ name: 'microphone' }).then(
      (p) => p.state,
      () => 'granted',
    )) !== 'granted'
  )
    return null;
  let weg = null;
  try {
    weg = localStorage.getItem('zuruf-weg');
  } catch {}
  if (weg === 'chrome') return { ende() {} };
  const brille = (await navigator.mediaDevices.enumerateDevices()).find(
    (x) => x.kind === 'audioinput' && !['default', 'communications'].includes(x.deviceId) && /virtual desktop|oculus|quest/i.test(x.label),
  );
  return horche(brille?.deviceId, {});
}
export function baueZuruf(
  portal,
  klang,
  laut = () => 0,
  { Erkenner = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition } = {},
) {
  const gelernt = [],
    merke = () => {
      try {
        return localStorage.getItem('zuruf-weg');
      } catch {
        return null;
      }
    };
  let r = null,
    gang = 0,
    ruhe = 0,
    tot = false,
    schluss = null,
    stimme = 0,
    eigen = null,
    fuer = null;
  /* fuer = another part wants one sentence for itself, see satz() */ const zeig = (wort, titel = T('Ich höre zu'), ist = false) =>
      fuer
        ? fuer.zeig?.(wort, ist)
        : portal.leg({
            id: 'zuruf',
            art: 'horcht',
            titel,
            wort,
            laut: () => {
              const l = laut();
              stimme = Math.max(stimme, l);
              return klemm(0.25 + Math.max(l, eigen?.laut() ?? 0)); /* he sees at once whether his voice arrives here */
            },
          }),
    halt = (z, text, ms = 3800) => {
      if (fuer) {
        const f = fuer;
        fuer = null;
        if (gang === z) gang++;
        f.leer?.(text);
        return;
      }
      zeig(text, ' ');
      setTimeout(() => {
        if (gang === z) {
          gang++;
          portal.lass('zuruf');
        }
      }, ms);
    };
  let schliesst = null,
    kann = true; // schliesst: ends the sentence now, with what was heard; kann: false once it is known that this browser cannot listen at all
  const api = {
    gelernt,
    get lauscht() {
      return !!r;
    },
    get kann() {
      return kann;
    },
    get laut() {
      return eigen?.laut() ?? 0;
    },
    zeiten: null,
    // he is done speaking (the arm went down): the words already on their way are still waited for, nothing new is listened to
    fertig() {
      if (schliesst) schliesst();
      else api.ende();
    },
    // one sentence for another part of the room: { zeig(words, reallyHeard), bereit(), fertig(sentence), leer(why) }. Nothing is searched, no command is carried out
    satz(f) {
      if (r) api.ende();
      fuer = f;
      return api.sprich(true);
    },
    ende() {
      const f = fuer;
      fuer = null;
      f?.leer?.();
      gang++;
      clearTimeout(ruhe);
      schliesst = null;
      schluss?.();
      schluss = null;
      const x = r;
      r = null;
      try {
        x?.abort();
      } catch {}
      portal.lass('zuruf');
    },
    async sprich(satz_ = false) {
      if (!satz_ && fuer) api.ende();
      if (r || tot) {
        api.ende();
        return false;
      }
      const z = ++gang,
        noch = () => z === gang && !tot;
      zeig(T('Moment …'), ' ');
      if (!Erkenner?.available) {
        kann = false;
        halt(z, T('Der Raum kann hier nicht selbst zuhören. Sag es mir einfach im Gespräch.'));
        return false;
      }
      const erlaubt = await navigator.permissions?.query({ name: 'microphone' }).then(
        (p) => p.state,
        () => 'granted',
      );
      if (!noch()) return false;
      if (erlaubt === 'denied' || (erlaubt === 'prompt' && document.hidden)) {
        kann = false;
        halt(z, T('Das Mikrofon ist für den Raum noch nicht erlaubt.'));
        return false;
      }
      let da = 'unavailable';
      try {
        da = await Erkenner.available(WAHL);
      } catch {}
      if (!noch()) return false;
      if (da === 'unavailable') {
        kann = false;
        halt(z, T('Deutsch versteht der Raum hier noch nicht. Sag es mir einfach im Gespräch.'));
        return false;
      }
      kann = true;
      if (da !== 'available') {
        zeig(T('Ich lade einmalig die deutsche Spracherkennung auf diesen PC …'), ' ');
        const ok = await Promise.race([Erkenner.install(WAHL).catch(() => false), new Promise((f) => setTimeout(f, 180000, false))]);
        if (!noch()) return false;
        if (!ok) {
          halt(z, T('Das Laden hat nicht geklappt. Sag es mir einfach im Gespräch.'));
          return false;
        }
        zeig(T('Moment …'), ' ');
      }
      // two ways to the microphone: 'chrome' lets the recogniser open it itself, 'spur' hands it the room's own track. Which one hears the visitor depends on the PC, so a deaf one gives way to the other, and the one that worked goes first next time
      const geraete =
        (await navigator.mediaDevices?.enumerateDevices?.().then(
          (l) => l.filter((x) => x.kind === 'audioinput'),
          () => [],
        )) ?? [];
      if (!noch()) return false;
      const brille = geraete.find(
        (x) => !['default', 'communications'].includes(x.deviceId) && /virtual desktop|oculus|quest/i.test(x.label),
      ); // Chrome would take the PC's ordinary microphone, but the visitor wears the headset
      stimme = 0;
      const t = (api.zeiten = { an: performance.now() }),
        wege = merke() === 'chrome' ? ['chrome', 'spur'] : ['spur', 'chrome'],
        spuren = [],
        bericht = { da, erlaubt, mikros: geraete.map((x) => x.label), versuche: spuren };
      let satz = '',
        fertig = false,
        strom = null;
      const ms = () => Math.round(performance.now() - t.an),
        aufraeumen = () => {
          const x = strom;
          strom = eigen = null;
          if (!x) return;
          if (!x.benutzt || spuren.at(-1)?.start !== undefined || spuren.at(-1)?.end !== undefined) x.ende();
          else setTimeout(x.ende, 15000);
        }; // a track stopped before the recogniser has begun with it leaves the recogniser hanging
      const melde = (wie) => {
        if (bericht.ende) return;
        bericht.ende = wie;
        bericht.ms = ms();
        bericht.anruf_hoert = +stimme.toFixed(2);
        aufraeumen();
        fetch('./leistung', { method: 'POST', body: JSON.stringify({ zuruf: bericht }) }).catch(() => {});
      }; // what happened, never what was said
      schluss = () => melde('abgebrochen');
      const nichts = (da = false) => {
        r = null;
        clearTimeout(ruhe);
        melde('nichts gehört');
        const P = spuren.map((x) => x.pegel).filter((x) => x !== undefined);
        halt(
          z,
          da
            ? T('Ich habe dich gehört, aber die Worte nicht verstanden. Sag es bitte noch einmal, etwas lauter.')
            : P.length && Math.max(...P) < 0.03
              ? T('Von deinem Mikrofon kommt hier fast kein Ton an. Sag es mir einfach im Gespräch.')
              : T('Ich habe dich nicht verstanden. Tipp noch einmal auf Suchen oder sag es mir im Gespräch.'),
          5000,
        );
      };
      const fuehre = async (e) => {
        if (fertig || !noch()) return;
        fertig = true;
        clearTimeout(ruhe);
        r = null;
        try {
          e.stop();
        } catch {}
        try {
          localStorage.setItem('zuruf-weg', spuren.at(-1).weg);
        } catch {}
        melde('verstanden');
        schliesst = null;
        if (fuer) {
          const f = fuer;
          fuer = null;
          gang++;
          f.fertig(satz);
          return;
        }
        const d = deute(satz, gelernt);
        t.verstanden = performance.now();
        if (!d || d.art === 'nichts') return api.ende();
        if (d.art === 'zu') {
          api.ende();
          return portal.zu();
        }
        if (d.art === 'befehl') {
          api.ende();
          return d.tu();
        }
        zeig(d.t, T('Ich sehe nach'));
        portal.folgt('zuruf', 'nachsehen');
        if (!(await portal.oeffne(d.art === 'seite' ? { seite: d.seite } : { suche: d.suche }))) {
          portal.folgt(null);
          halt(z, T('Das ließ sich gerade nicht öffnen.'));
        }
      };
      const nocheinmal = (n, v) => {
        const b =
          v.weg === 'spur' && v.speechstart !== undefined && !v.nochmal ? strom?.nochmal((ms() - v.speechstart) / 1000 + 0.8) : null;
        if (!b) return false;
        v.nochmal = true;
        clearTimeout(ruhe);
        zeig(T('Moment …'), ' ');
        const e = new Erkenner();
        e.lang = SPRACHE;
        e.processLocally = true;
        e.interimResults = true;
        e.continuous = false;
        e.maxAlternatives = 1;
        r = e;
        const gilt = () => r === e && noch() && !fertig,
          aus = () => {
            if (!gilt()) return;
            if (satz) {
              v.beimZweiten = true;
              fuehre(e);
            } else weiter(n, e);
          };
        e.onresult = (x) => {
          if (!gilt()) return;
          satz = glatt([...x.results].map((y) => y[0].transcript).join(' '));
          if (satz) zeig(satz, undefined, true);
          if ([...x.results].at(-1)?.isFinal && satz) aus();
        };
        e.onerror = aus;
        e.onend = aus;
        e.addEventListener('audiostart', b.los, { once: true });
        schliesst = () => {};
        try {
          e.start(b.spur);
        } catch {
          return false;
        }
        ruhe = setTimeout(aus, b.dauer + 4000);
        return true;
      };
      const hoere = async (n) => {
        const weg = wege[n],
          v = { weg };
        spuren.push(v);
        let spur = null;
        if (weg === 'spur') {
          try {
            strom = await horche(brille?.deviceId, v);
            spur = strom.spur;
            eigen = strom;
          } catch (x) {
            v.fehler = x.name;
          }
          if (!noch()) {
            aufraeumen();
            return false;
          }
          if (!spur) return weiter(n);
        }
        const e = new Erkenner();
        e.lang = SPRACHE;
        e.processLocally = true;
        e.interimResults = true;
        e.continuous = false;
        e.maxAlternatives = 1;
        const gilt = () => r === e && noch() && !fertig;
        let zuEnde = false;
        const geduld = (x) => {
          if (zuEnde) return;
          clearTimeout(ruhe);
          ruhe = setTimeout(() => {
            if (gilt()) {
              if (satz) fuehre(e);
              else if (fuer?.leise && !v.speechstart && !(v.pegel > 0.1)) api.ende(); /* he only looked at the watch and said nothing */
              else {
                v.taub = true;
                weiter(n, e);
              }
            }
          }, x);
        };
        schliesst = () => {
          if (!gilt() || zuEnde) return;
          if (!satz && v.speechstart === undefined) return api.ende();
          zuEnde = true;
          clearTimeout(ruhe);
          ruhe = setTimeout(() => {
            if (gilt()) satz ? fuehre(e) : api.ende();
          }, 1500);
          try {
            e.stop();
          } catch {}
        };
        for (const x of ['start', 'audiostart', 'soundstart', 'speechstart', 'speechend', 'audioend', 'end'])
          e.addEventListener(x, () => {
            v[x] ??= ms();
            if (x === 'audiostart' && gilt() && !satz) {
              fuer?.bereit?.();
              zeig(n ? T('Ich höre jetzt anders zu. Sag es bitte noch einmal.') : T('Was möchtest du nachsehen?'));
              if (!fuer?.stumm) klang?.auf?.();
              geduld(fuer?.geduld ?? (n && !fuer?.leise ? 9000 : 7000));
            }
            if (x === 'speechstart' && gilt() && !satz) geduld(6000);
          });
        e.onresult = (x) => {
          if (!gilt()) return;
          satz = glatt([...x.results].map((y) => y[0].transcript).join(' '));
          v.ergebnisse = (v.ergebnisse ?? 0) + 1;
          if (satz) {
            t.erstes ??= performance.now();
            zeig(satz, undefined, true);
          }
          if ([...x.results].at(-1)?.isFinal && satz) fuehre(e);
          else geduld(1500);
        }; // some last results never come: a second and a half of silence counts as the end
        e.onerror = (x) => {
          v.fehler ??= x.error;
          if (!gilt()) return;
          if (x.error === 'not-allowed') {
            r = null;
            clearTimeout(ruhe);
            melde('nicht erlaubt');
            kann = false;
            halt(z, T('Das Mikrofon ist für den Raum noch nicht erlaubt.'));
          } else if (satz) fuehre(e);
          else if (zuEnde) api.ende();
          else weiter(n, e);
        };
        e.onend = () => {
          if (!gilt()) return;
          if (satz) fuehre(e);
          else if (zuEnde) api.ende();
          else weiter(n, e);
        };
        r = e;
        try {
          if (spur) {
            strom.benutzt = true;
            e.start(spur);
          } else e.start();
        } catch (x) {
          v.fehler = x.name;
          return weiter(n, e);
        }
        geduld(15000);
        return true;
      }; // the first start after loading the words can take seconds; the patience for the visitor's words begins when it really listens
      const weiter = (n, e = null) => {
        const v = spuren.at(-1);
        r = null;
        clearTimeout(ruhe);
        try {
          e?.abort();
        } catch {}
        if (e && nocheinmal(n, v)) return true;
        aufraeumen();
        if (v?.weg === 'spur' && v.speechstart !== undefined) {
          nichts(true);
          return false;
        }
        /* the voice does arrive on this way: the other one would not hear it better */ if (n + 1 >= wege.length) {
          nichts();
          return false;
        }
        zeig(T('Ich höre noch nichts. Moment …'), ' ');
        r = { abort() {} };
        return hoere(n + 1);
      };
      return hoere(0);
    },
    raus() {
      api.ende();
      tot = true;
    },
  };
  portal.aufAbbruch = () => {
    if (r) api.ende();
    else gang++;
  };
  return api;
}
// the short commands of the room: to a place, the two stages, panel and overview. Names need not be exact, a word of the place is enough
export const befehle = ({ orte, stufe, menue, threads, zeige }) => {
  const klein = (x) =>
      x
        .toLowerCase()
        .replace(/[^\p{L}\p{N} ]/gu, '')
        .trim(),
    welcher = (w) => {
      const l = orte.liste();
      return w.length < 3
        ? null
        : (l.find((o) => klein(o.name) === w) ??
            l.find((o) =>
              klein(o.name)
                .split(' ')
                .some((x) => x.length > 2 && x !== 'und' && x !== 'and' && w.split(' ').includes(x)),
            ));
    };
  return [
    (t) => {
      const m = SAETZE.zeigAuf.exec(t),
        o = zeige && m && welcher(klein(m[1]));
      return o ? () => zeige(o.id) : null;
    },
    (t) => {
      const m = SAETZE.reise.exec(t),
        o = m && welcher(klein(m[1]));
      return o ? () => orte.reise(o.id) : null;
    },
    (t) =>
      !stufe.da()
        ? null
        : SAETZE.konzept.test(t)
          ? () => stufe.setze('konzept')
          : SAETZE.entwickeln.test(t)
            ? () => stufe.setze('entwickeln')
            : null,
    (t) => (SAETZE.menue.test(t) ? menue : null),
    (t) => (SAETZE.threads.test(t) ? threads : null),
  ];
};
