// A recording of the hands, so that a gesture that went wrong can be looked at again and the measures in hand.js can be tried on it. Off by default. It stays on this PC: handspur.mjs switches it on for a few minutes and keeps the file.
// Kept are places only: the 25 joints of each hand, the ray, the head, whether the headset reports a pinch, and whether somebody speaks. No sound, no words, no picture.
//
// The way of recording (thirty pictures a second plus every change of the pinch, pauses cut out) and of reading in between two pictures follows
// XR Blocks, src/addons/session-replay (SessionRecorder.ts, SessionRecording.ts), Copyright 2025 XR Blocks Authors, Apache License 2.0, see CREDITS.md and docs/licenses/Apache-2.0.txt.
// Changed for this room: places instead of whole poses, whole numbers in tenths of a millimetre, sent in pieces, our own form and names.
export const FORM = 'vibeworld-handspur',
  STAND = 1,
  GELENKE = [
    'wrist',
    'thumb-metacarpal',
    'thumb-phalanx-proximal',
    'thumb-phalanx-distal',
    'thumb-tip',
    ...['index', 'middle', 'ring', 'pinky'].flatMap((f) =>
      ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map((t) => `${f}-finger-${t}`),
    ),
  ];
const TAKT = 1 / 30,
  PAUSE = 0.5,
  MM = 1e4,
  SEITEN = ['left', 'right'],
  rund = (x) => Math.round(x * MM);

// ---- in the room. hole() asks whether it is wanted: { an, id }, sende(d) takes a piece away
export function baueSpur({
  hole = () => fetch('./handspur').then((r) => (r.ok ? r.json() : null)),
  sende = (d) => fetch('./handspur', { method: 'POST', body: JSON.stringify(d) }).then((r) => r.ok),
} = {}) {
  let id = null,
    t = 0,
    zuletzt = -9,
    stueck = [],
    frage = 0,
    war = false,
    gibts = true,
    fragt = false,
    druckWar = '',
    neu = false;
  const weg = () => {
    if (!stueck.length || !id) return;
    const d = { id, bilder: stueck };
    stueck = [];
    Promise.resolve()
      .then(() => sende(d))
      .then(
        (ok) => {
          if (!ok) id = null;
        },
        () => {
          id = null;
        },
      );
  };
  const ende = () => {
    weg();
    id = null;
  };
  return {
    get an() {
      return id !== null;
    },
    nimmNeu() {
      const n = neu;
      neu = false;
      return n;
    },
    ende,
    // h = { left, right } of hand.js, brille = what the headset said about the pinch, kopf and kq = the head, everything in the space of the rig
    bild(dt, imVR, h, brille, kopf, kq, redet) {
      if (!imVR) {
        if (war) ende();
        war = false;
        return;
      }
      frage -= dt;
      if (!war) frage = 0;
      war = true;
      if (gibts && !fragt && frage <= 0) {
        frage = 10;
        fragt = true;
        Promise.resolve()
          .then(hole)
          .then(
            (a) => {
              fragt = false;
              if (a === null) {
                gibts = false;
                return ende();
              }
              /* a room without this server */ if (!war) return;
              /* he has left VR in the meantime */ if (a.an && id !== a.id) {
                weg();
                id = a.id;
                t = 0;
                zuletzt = -9;
                neu = true;
              } else if (!a.an) ende();
            },
            () => {
              fragt = false;
              gibts = false;
              ende();
            },
          );
      }
      if (!id) return;
      if (dt > PAUSE) dt = TAKT;
      t += dt;
      const d = `${brille.left}${brille.right}`;
      if (t - zuletzt < TAKT - 0.001 && d === druckWar) return;
      zuletzt = t;
      druckWar = d;
      const seite = (s) => {
        const x = h[s];
        if (!x.da) return null;
        const g = [];
        for (const n of GELENKE) {
          const i = x.nr.get(n) * 16 + 12;
          g.push(rund(x.m[i]), rund(x.m[i + 1]), rund(x.m[i + 2]));
        }
        return { g, o: x.rohOrt.toArray().map(rund), r: x.rohRicht.toArray().map(rund), b: brille[s] ? 1 : 0 };
      };
      stueck.push({ t: Math.round(t * 1000), k: [...kopf.toArray(), ...kq.toArray()].map(rund), h: SEITEN.map(seite), s: redet ? 1 : 0 });
      if (stueck.length >= 45) weg();
    },
  };
}

// ---- reading it again
const zahlen = (l, n) => Array.isArray(l) && l.length === n && l.every(Number.isFinite),
  HAND = (x) => x === null || (!!x && zahlen(x.g, GELENKE.length * 3) && zahlen(x.o, 3) && zahlen(x.r, 3) && (x.b === 0 || x.b === 1));
export const bildGilt = (b) =>
  !!b &&
  Number.isFinite(b.t) &&
  b.t >= 0 &&
  zahlen(b.k, 7) &&
  Array.isArray(b.h) &&
  b.h.length === 2 &&
  b.h.every(HAND) &&
  (b.s === 0 || b.s === 1);
// one line for the head, one for every picture. A line that was cut off at the end does not spoil the rest
export function liesSpur(text) {
  const l = text.split('\n').filter(Boolean);
  let kopf;
  try {
    kopf = JSON.parse(l[0]);
  } catch {}
  if (kopf?.form !== FORM || kopf.stand !== STAND) throw new Error('Das ist keine Aufzeichnung der Hände');
  const bilder = [];
  let vor = -1;
  for (const z of l.slice(1)) {
    let b;
    try {
      b = JSON.parse(z);
    } catch {
      continue;
    }
    if (!bildGilt(b) || b.t < vor) continue;
    vor = b.t;
    bilder.push(b);
  }
  return { ...kopf, bilder };
}
const misch = (a, b, k) => a.map((x, i) => (x + (b[i] - x) * k) / MM),
  laenge = (l) => {
    const n = Math.hypot(...l) || 1;
    return l.map((x) => x / n);
  };
// what was there at a moment (seconds), in metres. Places lie between two pictures, a pinch and a hand that comes or goes count from the picture on in which they stand
export function zurZeit(bilder, sek, ab = 0) {
  const ms = sek * 1000;
  let i = ab;
  while (i + 1 < bilder.length && bilder[i + 1].t <= ms) i++;
  const a = bilder[i],
    b = bilder[Math.min(i + 1, bilder.length - 1)],
    k = b.t > a.t ? Math.max(0, Math.min(1, (ms - a.t) / (b.t - a.t))) : 0;
  const q = b.k.slice(3),
    gleich = a.k.slice(3).reduce((s, x, j) => s + x * q[j], 0) < 0 ? q.map((x) => -x) : q;
  return {
    i,
    kopf: misch(a.k.slice(0, 3), b.k.slice(0, 3), k),
    dreh: laenge(misch(a.k.slice(3), gleich, k)),
    redet: !!a.s,
    hand: a.h.map((x, s) => {
      if (!x) return null;
      const y = b.h[s] ?? x;
      return { g: misch(x.g, y.g, k), o: misch(x.o, y.o, k), r: laenge(misch(x.r, y.r, k)), b: !!x.b };
    }),
  };
}
