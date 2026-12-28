// Everything the visitor hears. Built-in music that is composed while it plays (so it has no loop), his own files, radio stations, and the sounds of the lake.
// All sound comes from real recordings (public/klang, sources in QUELLEN.md): piano, harp, violins and double bass; water, wind, crickets, fire, chimes, a singing bowl.
// Rules: nothing starts suddenly, no single sharp sounds, everything gets quieter while the AI speaks.
import { mobil, wuerfler } from './luft.js';
const klemm = (x, a, b) => Math.max(a, Math.min(b, x)),
  hz = (m) => 440 * 2 ** ((m - 69) / 12);
// chords as open voicings (MIDI), each with the ones it likes to go to and the notes a melody may use
const AKKORDE = [
  { b: 38, t: [50, 57, 64, 66, 69], m: [62, 66, 69, 73, 74, 76, 78, 81], zu: [1, 2, 3, 5] }, // Dmaj9
  { b: 35, t: [47, 54, 61, 62, 66], m: [61, 62, 66, 69, 71, 73, 78], zu: [2, 4, 0] }, // Bm9
  { b: 31, t: [50, 55, 59, 66, 69], m: [62, 66, 67, 69, 71, 74, 78, 81], zu: [0, 3, 4, 1] }, // Gmaj9
  { b: 33, t: [52, 57, 62, 64, 71], m: [62, 64, 69, 71, 74, 76, 81], zu: [0, 1, 5] }, // Asus
  { b: 40, t: [52, 59, 62, 66, 67], m: [62, 66, 67, 71, 74, 76, 78], zu: [3, 2, 0] }, // Em9
  { b: 42, t: [49, 57, 61, 64, 69], m: [61, 64, 66, 69, 73, 76, 81], zu: [2, 1] },
]; // F#m7
export async function baueMusik() {
  const ac = new (window.AudioContext ?? window.webkitAudioContext)({ latencyHint: 'interactive' }),
    G = (v, ...zu) => {
      const g = ac.createGain();
      g.gain.value = v;
      zu.forEach((z) => g.connect(z));
      return g;
    },
    z = wuerfler(Date.now() % 1e6);
  let kennung = {};
  try {
    kennung = JSON.parse(localStorage.getItem('klang') ?? '{}');
  } catch {}
  const st = { art: 'innen', laut: 0.6, natur: 0.6, effekt: 0.5, sender: 0, ...kennung, an: false, meldung: '', titel: '' },
    merke = () => {
      try {
        localStorage.setItem(
          'klang',
          JSON.stringify({
            art: st.art,
            laut: st.laut,
            natur: st.natur,
            effekt: st.effekt,
            sender: st.sender,
            zuletzt: st.zuletzt,
            datei: st.datei,
          }),
        );
      } catch {}
    };
  const ende = ac.createDynamicsCompressor();
  ende.threshold.value = -14;
  ende.ratio.value = 4;
  ende.connect(ac.destination);
  const haupt = G(0, ende),
    innen = G(0, haupt),
    natur = G(0, haupt),
    effekt = G(0, haupt);
  // a wide, dark hall
  const halle = ac.createConvolver(),
    n = Math.floor(ac.sampleRate * (mobil ? 2.6 : 5)),
    ir = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let tp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n,
        a = 0.5 * Math.pow(1 - t, 3) + 0.02;
      tp += (Math.random() * 2 - 1 - tp) * a;
      d[i] = tp * Math.pow(1 - t, 2.6) * Math.min(1, i / 900);
    }
  }
  halle.buffer = ir;
  const hall = G(1.5, innen),
    hallE = G(1.1, effekt);
  halle.connect(hall);
  const halle2 = ac.createConvolver();
  halle2.buffer = ir;
  halle2.connect(hallE);
  // the recordings: each instrument every few half tones, the ones between by speed
  const hol = async (n) => {
    try {
      return await ac.decodeAudioData(await (await fetch(`./klang/${n}.ogg`)).arrayBuffer());
    } catch (e) {
      console.error('Klang', n, e);
      return ac.createBuffer(1, 480, 48000);
    }
  };
  // a loop without a seam: the end melts into the beginning
  const ring = (b, s = 3) => {
    const x = b.getChannelData(0),
      k = Math.min(Math.floor(s * b.sampleRate), x.length >> 2),
      n = x.length - k,
      o = ac.createBuffer(1, n, b.sampleRate),
      y = o.getChannelData(0);
    y.set(x.subarray(0, n));
    for (let i = 0; i < k; i++) {
      const a = ((i / k) * Math.PI) / 2;
      y[i] = x[i] * Math.sin(a) + x[n + i] * Math.cos(a);
    }
    return o;
  };
  const T = {},
    S = {};
  const bereit = (async () => {
    const l = await (await fetch('./klang/toene.json')).json();
    await Promise.all([
      ...Object.entries(l).map(async ([k, a]) => {
        T[k] = await Promise.all(a.map(async ([m, n, c]) => ({ m, c, b: await hol(n) })));
      }),
      ...['ufer', 'wind', 'feuer'].map(async (n) => {
        S[n] = ring(await hol(n));
      }),
      ...['spiel-1', 'spiel-2', 'spiel-3', 'spiel-4', 'schale', 'tropfen-1', 'tropfen-2', 'boe'].map(async (n) => {
        S[n] = await hol(n);
      }),
    ]);
  })();
  const nimm = (ins, m) => {
    let b = T[ins][0];
    for (const x of T[ins]) if (Math.abs(x.m - m) < Math.abs(b.m - m)) b = x;
    const q = ac.createBufferSource();
    q.buffer = b.b;
    q.playbackRate.value = 2 ** ((m - b.m) / 12 - b.c / 1200);
    return q;
  };
  // one plucked or struck note
  const saite = (m, t, v, pan, wohin = innen, nass = halle, ins = 'klavier') => {
    const q = nimm(ins, m),
      g = G(v * 2.1),
      p = ac.createStereoPanner(),
      f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1500 + 7000 * v;
    p.pan.value = pan;
    q.connect(f).connect(g).connect(p);
    const tr = G(0.62, wohin);
    p.connect(tr);
    p.connect(nass);
    q.start(t);
    q.onended = () => {
      p.disconnect();
      tr.disconnect();
    };
  };
  // a held note: long bow strokes that melt into each other, so it can last as long as the chord wants
  const strich = (ins, m, t, dauer, wohin, v, pan) => {
    const p = ac.createStereoPanner();
    p.pan.value = pan;
    p.connect(wohin);
    const lang = 6.4,
      blende = 2.6;
    let letzter = null;
    for (let u = 0; u < dauer; u += lang - blende) {
      const q = nimm(ins, m),
        g = G(0, p),
        n = new Float32Array(24),
        k = v * (0.88 + 0.24 * z());
      for (let i = 0; i < 24; i++) n[i] = k * Math.sin(((Math.PI / 2) * i) / 23);
      q.detune.value = (z() - 0.5) * 7;
      g.gain.setValueCurveAtTime(n, t + u, blende);
      g.gain.setValueCurveAtTime(n.slice().reverse(), t + u + lang - blende + 0.01, blende);
      q.connect(g);
      q.start(t + u, 0.25 + z() * 1.2);
      q.stop(t + u + lang + 0.05);
      letzter = q;
    }
    if (letzter) letzter.onended = () => p.disconnect();
  };
  // strings: two players for every note, behind a filter that opens and closes slowly
  const flaeche = (noten, t, dauer, v) => {
    const f = ac.createBiquadFilter(),
      g = G(0),
      an = Math.min(5, dauer * 0.45),
      aus = 6;
    f.type = 'lowpass';
    f.Q.value = 0.3;
    f.frequency.setValueAtTime(700, t);
    f.frequency.linearRampToValueAtTime(1500 + 900 * z(), t + dauer * 0.55);
    f.frequency.linearRampToValueAtTime(650, t + dauer + aus);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + an);
    g.gain.setValueAtTime(v, t + dauer);
    g.gain.linearRampToValueAtTime(0, t + dauer + aus);
    f.connect(g);
    const tr = G(0.4, innen),
      na = G(0.75, halle);
    g.connect(tr);
    g.connect(na);
    for (const [i, m] of noten.entries())
      for (const s of mobil ? [0] : [-1, 1])
        strich(m < 54 ? 'bass' : 'geige', m, t, dauer + aus, f, m < 54 ? 0.55 : 0.42, klemm((i - 2) * 0.24 + s * 0.22, -1, 1));
    setTimeout(
      () => {
        g.disconnect();
        f.disconnect();
        tr.disconnect();
        na.disconnect();
      },
      (t - ac.currentTime + dauer + aus + 9) * 1000,
    );
  };
  const tief = (m, t, dauer, v) => {
    const g = G(0, innen),
      f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 420;
    f.connect(g);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v * 3.2, t + 4);
    g.gain.setValueAtTime(v * 3.2, t + dauer);
    g.gain.linearRampToValueAtTime(0, t + dauer + 5);
    strich('bass', m, t, dauer + 5, f, 0.6, 0);
    setTimeout(() => g.disconnect(), (t - ac.currentTime + dauer + 14) * 1000);
  };
  let akk = 0,
    naechster = 0,
    takt = 0,
    motiv = [0, 2, 1, 4],
    letzte = 3;
  const komponiere = () => {
    while (naechster < ac.currentTime + 3) {
      const A = AKKORDE[akk],
        t = Math.max(naechster, ac.currentTime + 0.1),
        d = 9.5 + z() * 5.5;
      flaeche(A.t.slice(0, takt % 5 === 4 ? 3 : 5), t, d, 0.3 + 0.07 * z());
      tief(A.b + (A.b < 34 ? 12 : 0), t, d, 0.2);
      const welle = z(),
        schlag = d / (welle < 0.5 ? 8 : 12);
      if (takt > 0 && !api.still && welle < 0.74) {
        let u = t + schlag * (1 + Math.floor(z() * 2));
        const auf = z() < 0.6;
        const Q = [...A.t.slice(1), ...A.t.slice(1).map((x) => x + 12)];
        for (let i = 0; i < (welle < 0.4 ? 5 : 8); i++) {
          if (z() < 0.14) {
            u += schlag;
            continue;
          }
          saite(
            Q[auf ? i % Q.length : (Q.length - 1 - i + 64) % Q.length],
            u + z() * 0.035,
            0.16 + 0.1 * z(),
            (z() - 0.5) * 0.9,
            innen,
            halle,
            'harfe',
          );
          u += schlag * (z() < 0.16 ? 2 : 1);
        }
      } // broken chords
      if (takt > 1 && z() < (api.still ? 0.22 : 0.66)) {
        if (z() < 0.35) motiv = motiv.map((x) => klemm(x + Math.round((z() - 0.5) * 3), 0, 5));
        let u = t + d * (0.18 + 0.25 * z());
        for (const [i, s] of motiv.entries()) {
          if (i && z() < 0.12) break;
          letzte = klemm(s + (z() < 0.3 ? 1 : 0), 0, A.m.length - 1);
          saite(A.m[letzte], u, 0.3 + 0.12 * z() - i * 0.02, 0.15 * Math.sin(takt));
          if (z() < 0.22) saite(A.m[letzte] + 12, u + 0.02, 0.09, -0.4);
          u += [0.9, 1.3, 1.8, 2.6][Math.floor(z() * 4)] * (i === motiv.length - 2 ? 1.5 : 1);
        }
      } // a small melody that remembers itself
      naechster = t + d;
      takt++;
      akk = A.zu[Math.floor(z() * z() * A.zu.length)];
    }
  };
  // ---- the lake: water at the shore and under the jetty, wind in the firs, crickets far away; placed in space
  const im = (x, y, zz, weit = 6) => {
    const p = ac.createPanner();
    p.panningModel = mobil ? 'equalpower' : 'HRTF';
    p.distanceModel = 'inverse';
    p.refDistance = weit;
    p.rolloffFactor = 1;
    p.positionX.value = x;
    p.positionY.value = y;
    p.positionZ.value = zz;
    p.connect(natur);
    return p;
  };
  const schleife = (n, wohin, tempo = 1, ab = Math.random()) => {
    const q = ac.createBufferSource();
    q.buffer = S[n];
    q.loop = true;
    q.playbackRate.value = tempo;
    q.connect(wohin);
    q.start(0, ab * S[n].duration);
    return q;
  };
  let winde = [],
    feuerG = null,
    feuerP = null,
    wuhr = 0;
  const see = () => {
    [
      [-7, 0, -10, 0.55, 0.95],
      [2, 0.2, 13, 0.6, 1],
      [10, 0, -12, 0.5, 0.91],
    ].forEach(([x, y, w, v, r], i) => schleife('ufer', G(v, im(x, y, w, 5)), r, i / 3));
    winde = [
      [-14, 7, -2, 0.97],
      [15, 8, 4, 1.04],
    ].map(([x, y, w, r], i) => {
      const g = G(0.1, im(x, y, w, 12));
      schleife('wind', g, r, i / 2 + 0.1);
      return g;
    });
    feuerP = im(0, 0, 0, 1.1);
    feuerG = G(0, feuerP);
    schleife('feuer', feuerG);
  };
  const wetter = (dt, feuer) => {
    if (!feuerG) return;
    const t = ac.currentTime;
    if (feuer) {
      feuerP.positionX.setTargetAtTime(feuer.x, t, 0.05);
      feuerP.positionY.setTargetAtTime(feuer.y + 0.2, t, 0.05);
      feuerP.positionZ.setTargetAtTime(feuer.z, t, 0.05);
    }
    feuerG.gain.setTargetAtTime(feuer ? 1.5 : 0, t, 0.8);
    if ((wuhr -= dt) > 0) return;
    wuhr = 0.5;
    for (const [i, g] of winde.entries()) {
      const k = 0.5 + 0.5 * Math.sin(t * 0.061 + i * 2) * Math.sin(t * 0.023 + 1);
      g.gain.setTargetAtTime(0.1 + 0.55 * k * k, t, 3);
    }
  };
  // ---- files and stations: simple players that fade into each other
  const player = [0, 1].map(() => {
    const a = new Audio();
    a.preload = 'none';
    a.v = 0;
    a.soll = 0;
    return a;
  });
  let fehlt = 0,
    ich = 0,
    eigene = [],
    sender = [],
    wache = 0,
    gehtNicht = false;
  const holen = async (u) => {
    try {
      return await (await fetch(u)).json();
    } catch {
      return [];
    }
  };
  sender = await holen('./sender.json');
  const liesEigene = async () => {
    eigene = await holen('./eigene.json');
    return eigene;
  };
  await liesEigene();
  const spiele = (url, titel) => {
      player[ich].soll = 0;
      api.ruht = false;
      ich = 1 - ich;
      const a = player[ich];
      a.src = url;
      a.soll = 1;
      a.v = 0;
      a.volume = 0;
      st.titel = titel;
      st.meldung = '';
      gehtNicht = false;
      wache = 9;
      a.play().catch(() => {});
    },
    halt = () => {
      player.forEach((a) => {
        a.soll = 0;
      });
    };
  // his own files follow each other in the order of the list he sees, and after the last comes the first again
  const spieleDatei = (f) => {
      st.art = st.zuletzt = 'eigene';
      st.datei = f;
      spiele('./eigene/' + encodeURIComponent(f), f.replace(/\.\w+$/, ''));
      merke();
    },
    folge = () => [...eigene].sort((a, b) => a.localeCompare(b, 'de', { numeric: true }));
  const lied = (weiter = true) => {
    const l = folge();
    if (!l.length) {
      st.meldung = 'Noch keine eigene Musik im Ordner';
      return;
    }
    const i = l.indexOf(st.datei);
    spieleDatei(l[i < 0 ? 0 : (i + (weiter ? 1 : 0)) % l.length]);
  };
  for (const a of player) {
    a.addEventListener('playing', () => {
      if (a === player[ich]) {
        wache = 0;
        fehlt = 0;
        gehtNicht = false;
        st.meldung = '';
      }
    });
    a.addEventListener('error', () => {
      if (a === player[ich] && a.soll) {
        gehtNicht = true;
        wache = 0;
        st.meldung = st.art === 'radio' ? 'Sender gerade nicht erreichbar' : 'Datei lässt sich nicht abspielen';
        if (st.art === 'eigene' && fehlt++ < eigene.length) setTimeout(() => st.art === 'eigene' && lied(), 1500);
      }
    });
    a.addEventListener('ended', () => {
      if (a === player[ich] && st.art === 'eigene') lied();
    });
  }
  // a recording, played once and softly; `ein` and `aus` are its fades
  const einmal = (n, v, { tempo = 1, ab = 0, dauer = 20, ein = 0.02, aus = 1, tief = 20000, nass = 0.5 } = {}) => {
    if (!st.an || !S[n]) return;
    const t = ac.currentTime + 0.01,
      q = ac.createBufferSource(),
      g = G(0, effekt),
      h = G(nass, halle2),
      f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = tief;
    q.buffer = S[n];
    q.playbackRate.value = tempo;
    const d = Math.min(dauer, (S[n].duration - ab) / tempo);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + ein);
    g.gain.setValueAtTime(v, Math.max(t + ein, t + d - aus));
    g.gain.linearRampToValueAtTime(0, t + d);
    q.connect(f).connect(g);
    g.connect(h);
    q.start(t, ab);
    q.stop(t + d + 0.05);
    q.onended = () => {
      g.disconnect();
      h.disconnect();
    };
  };
  let spiel = 0;
  const klang = {
    // soft sounds for what happens in the room
    ton(m, v, x = 0, spaet = 0, ins = 'harfe') {
      if (st.an && T[ins]) saite(m, ac.currentTime + 0.02 + spaet, v, x, effekt, halle2, ins);
    },
    wandel(ort, wer) {
      einmal('boe', 0.6, { ein: 0.8, aus: 2, tempo: 0.9 });
      einmal('schale', 0.26, {
        ein: 0.5,
        aus: 5,
        dauer: 9,
        tempo: { rabe: 1.12, loewe: 0.75, galaxie: 1.33, orb: 1, schwarm: 1.5 }[wer] ?? 1,
      });
      const w = {
        rabe: [50, 57, 62, 69],
        loewe: [38, 45, 50, 57],
        galaxie: [62, 69, 74, 78],
        orb: [57, 62, 66, 74],
        schwarm: [69, 73, 76, 81],
      }[wer] ?? [57, 62];
      w.forEach((m, i) => klang.ton(m, 0.3, (i - 1.5) * 0.3, 0.35 + i * 0.34));
    },
    schaffe() {
      spiel = (spiel % 4) + 1;
      einmal('spiel-' + spiel, 0.3, { ein: 0.5, aus: 3 });
    },
    fertig() {
      [62, 69, 78].forEach((m, i) => klang.ton(m, 0.2, 0, i * 0.13));
    },
    loese() {
      spiel = (spiel % 4) + 1;
      einmal('spiel-' + spiel, 0.2, { ein: 0.3, aus: 2, dauer: 3.5, tempo: 0.8 });
    },
    stoss(p, v, s) {
      if (klang.zuletzt > ac.currentTime - 0.12) return;
      klang.zuletzt = ac.currentTime;
      klang.ton({ kristall: 86, kugel: 78, boot: 62, pilz: 57 }[s] ?? 45, 0.05 + 0.2 * v);
    },
    platsch(p, v) {
      einmal('tropfen-' + (Math.random() < 0.5 ? 1 : 2), 0.2 + 0.5 * v, { tempo: 0.85 + 0.3 * Math.random(), aus: 0.8 });
    },
    sprung() {
      einmal('boe', 0.45, { ab: 1.2, dauer: 1.1, ein: 0.25, aus: 0.7, tempo: 1.3 });
    },
    tipp() {
      klang.ton(69, 0.022);
    },
    waehlt() {
      klang.ton(62, 0.045);
    },
    auf() {
      [57, 64].forEach((m, i) => klang.ton(m, 0.045, 0, i * 0.09));
    },
  };
  let duck = 1,
    ruhe = 1,
    laeuft = 1;
  const api = {
    ruht: false,
    /* a room makes its own music: files and stations stand still and go on afterwards, a file where it was. Choosing something new ends it */ still: false,
    /* the quiet room is closed around the visitor: long tones only, much softer, no lake. His own settings are not touched */ st,
    ac,
    bereit,
    ende,
    T,
    S,
    klang,
    haupt,
    spieleDatei,
    get sender() {
      return sender;
    },
    get eigene() {
      return eigene;
    },
    liesEigene,
    async an() {
      await ac.resume();
      if (st.an) return;
      st.an = true;
      haupt.gain.setTargetAtTime(1, ac.currentTime, 1.2);
      await bereit;
      see();
      naechster = ac.currentTime + 0.4;
      setInterval(() => {
        if (innen.gain.value > 0.002 || innenSoll() > 0) komponiere();
      }, 700);
      if (st.art !== 'innen') api.waehle(st.art);
    },
    waehle(art, richtung = 0) {
      st.art = art;
      if (art === 'radio' && sender.length) {
        st.sender = (st.sender + richtung + sender.length) % sender.length;
        if (st.an) spiele(sender[st.sender].url, sender[st.sender].name);
        st.titel = sender[st.sender].name;
      } else if (art === 'eigene') {
        liesEigene().then(() => {
          if (st.art === 'eigene') lied(false);
        });
        st.titel = 'Deine Musik';
      } else {
        halt();
        st.titel = art === 'innen' ? 'Seemusik' : 'Musik aus';
        st.meldung = '';
      }
      if (art !== 'aus') st.zuletzt = art;
      if (innenSoll() > 0) naechster = Math.max(naechster, ac.currentTime + 0.2);
      merke();
    },
    regle(was, x) {
      st[was] = klemm(Math.round(x * 50) / 50, 0, 1);
      clearTimeout(api.merkt);
      api.merkt = setTimeout(merke, 300);
    }, // was = laut, natur or effekt; 0 is truly silent
    bild(dt, kamera, rede, feuer = null) {
      if (!st.an) return;
      duck += (1 - 0.62 * klemm(rede * 3, 0, 1) - duck) * (1 - Math.exp(-dt * (rede > 0.05 ? 5 : 0.9)));
      ruhe += ((api.still ? 0 : 1) - ruhe) * (1 - Math.exp(-dt * 0.5));
      const t = ac.currentTime,
        k = st.laut * st.laut * (0.3 + 0.7 * ruhe);
      innen.gain.setTargetAtTime(innenSoll() * k * duck * 1.3, t, 1.4);
      effekt.gain.setTargetAtTime(st.effekt * st.effekt * 2, t, 0.05);
      natur.gain.setTargetAtTime(ruhe * st.natur * st.natur * (0.45 + 0.55 * duck) * 1.6, t, 0.4);
      laeuft = klemm(laeuft + (api.ruht ? -dt / 1.2 : dt / 2), 0, 1);
      for (const a of player) {
        const src = a.getAttribute('src');
        if (src && a.soll) {
          if (laeuft <= 0 && !a.haelt) {
            a.haelt = true;
            a.pause();
            wache = 0;
          } else if (!api.ruht && a.haelt) {
            a.haelt = false;
            wache = 9;
            if (st.art === 'radio') a.src = src;
            /* a station goes on with what is on now */ a.play().catch(() => {});
          }
        } else a.haelt = false;
        a.v += klemm(a.soll - a.v, -dt / 3, dt / 3);
        const v = klemm(a.v * k * duck * laeuft, 0, 1);
        if (Math.abs(a.volume - v) > 0.004) a.volume = v;
        if (!a.soll && a.v <= 0 && a.getAttribute('src')) {
          a.pause();
          a.removeAttribute('src');
          a.load();
        }
      }
      if (wache > 0 && (wache -= dt) <= 0) {
        gehtNicht = true;
        st.meldung = st.art === 'radio' ? 'Sender gerade nicht erreichbar' : 'Datei lässt sich nicht abspielen';
      }
      const L = ac.listener,
        e = kamera.matrixWorld.elements;
      if (L.positionX) {
        const s = (p, v) => p.setTargetAtTime(v, t, 0.03);
        s(L.positionX, e[12]);
        s(L.positionY, e[13]);
        s(L.positionZ, e[14]);
        s(L.forwardX, -e[8]);
        s(L.forwardY, -e[9]);
        s(L.forwardZ, -e[10]);
        s(L.upX, e[4]);
        s(L.upY, e[5]);
        s(L.upZ, e[6]);
      }
      wetter(dt, feuer);
    },
  };
  const innenSoll = () => (st.art === 'innen' || (st.art !== 'aus' && (gehtNicht || (st.art === 'eigene' && !eigene.length))) ? 1 : 0);
  st.titel = { innen: 'Seemusik', eigene: 'Deine Musik', radio: sender[st.sender]?.name ?? 'Radio', aus: 'Musik aus' }[st.art];
  return api;
}
