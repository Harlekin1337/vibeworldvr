// Plays a recording of the hands (handspur.mjs) through the real public/kern/hand.js, without a headset and without a browser, and counts what it recognises. The same recording always gives the same answer.
import { liesSpur, zurZeit, GELENKE } from '../public/kern/handspur.js';
globalThis.navigator ??= { userAgent: '' }; // Node 20 has none
const laut = console.log;
console.log = () => {};
const { THREE } = await import('../public/vendor/iwsdk.js'),
  { baueHaende, MASS } = await import('../public/kern/hand.js');
console.log = laut;
const SEITEN = ['left', 'right'],
  V = THREE.Vector3;
export { liesSpur };
export async function spiele(spur, anders = {}, { bilder = 72 } = {}) {
  const l = spur.bilder;
  if (!l.length) throw new Error('Die Aufzeichnung ist leer');
  for (const [k, v] of Object.entries(anders))
    if (!Object.hasOwn(MASS, k) || !Number.isFinite(v)) throw new Error(`„${k}“ ist kein Maß. Es gibt: ${Object.keys(MASS).join(', ')}`);
  const vorher = { ...MASS },
    holen = globalThis.fetch;
  Object.assign(MASS, anders);
  globalThis.fetch = async () => ({ ok: false }); // nothing of a replay may end up in the log of the room
  try {
    let jetzt = null;
    const quelle = Object.fromEntries(SEITEN.map((s) => [s, { hand: new Map(GELENKE.map((n, i) => [n, i])), profiles: ['spur'] }])),
      seite = { left: 0, right: 1 },
      kamera = new THREE.Object3D();
    let welche = null;
    const bild = {
      fillPoses(orte, raum, m) {
        const x = jetzt.hand[seite[welche]];
        if (!x) return false;
        for (let i = 0; i < GELENKE.length; i++) {
          m.fill(0, i * 16, i * 16 + 16);
          m[i * 16] = m[i * 16 + 5] = m[i * 16 + 10] = m[i * 16 + 15] = 1;
          for (let j = 0; j < 3; j++) m[i * 16 + 12 + j] = x.g[i * 3 + j];
        }
        return true;
      },
    };
    const welt = {
      renderer: { xr: { getFrame: () => bild, getReferenceSpace: () => ({}) } },
      input: {
        xr: {
          getPrimaryInputSource: (s) => {
            welche = s;
            return jetzt.hand[seite[s]] ? quelle[s] : null;
          },
        },
      },
      player: new THREE.Object3D(),
      camera: kamera,
    };
    const haende = baueHaende(welt, new THREE.Scene(), null, { spur: false }),
      z = Object.fromEntries(
        SEITEN.map((s) => [
          s,
          {
            seite: s,
            da: false,
            hand: true,
            druck: false,
            start: false,
            ende: false,
            haelt: null,
            ort: new V(),
            richt: new V(0, 0, -1),
            spitze: new V(),
            schwung: new V(),
            drehschwung: new V(),
            stick: null,
          },
        ]),
      );
    const e = {
        dauer: l.at(-1).t / 1000,
        kniffe: 0,
        kurz: 0,
        gehalten: 0,
        verschluckt: 0,
        flattern: 0,
        nurBrille: 0,
        halt: 0,
        karte: 0,
        verloren: 0,
        groesse: {},
        liste: [],
      },
      merk = { left: {}, right: {} };
    let i = 0,
      halt = 0,
      karteWar = false;
    const dt = 1 / bilder;
    for (let t = l[0].t / 1000; t <= e.dauer + 1e-6; t += dt) {
      jetzt = zurZeit(l, t, i);
      i = jetzt.i;
      kamera.position.fromArray(jetzt.kopf);
      kamera.quaternion.fromArray(jetzt.dreh);
      kamera.updateMatrixWorld(true);
      for (const s of SEITEN) {
        const x = jetzt.hand[seite[s]],
          a = z[s],
          m = merk[s];
        a.start = a.ende = false;
        if (m.da && !x) e.verloren++;
        m.da = !!x;
        a.da = !!x;
        a.hand = true;
        a.druck = !!x?.b;
        if (x) {
          a.ort.fromArray(x.o);
          a.richt.fromArray(x.r);
        }
      }
      haende.bild(dt, z, { imVR: true, redet: jetzt.redet, halte: [{ id: 'spur', geht: () => true, tu: () => halt++ }] });
      for (const s of SEITEN) {
        const a = z[s],
          h = haende.H[s],
          m = merk[s],
          x = jetzt.hand[seite[s]];
        const melde = (was) => e.liste.push({ t: +t.toFixed(2), hand: s, was, mm: +(h.enge * 1000).toFixed(1) });
        if (h.zu && !m.zu && h.dumm) {
          e.verschluckt++;
          melde('verschluckt');
        }
        if (a.start) {
          e.kniffe++;
          if (m.los !== undefined && t - m.los < 0.15) {
            e.flattern++;
            melde('sofort wieder zu');
          } else melde('kneift');
          m.seit = t;
        }
        if (a.ende) {
          a.kurz ? e.kurz++ : e.gehalten++;
          m.los = t;
        }
        // the headset is sure of a pinch and we never took it
        if (x?.b) {
          m.brille = (m.brille ?? 0) + dt;
          m.nahm ||= h.zu;
        } else {
          if (m.brille > 0.06 && !m.nahm) {
            e.nurBrille++;
            melde('nur die Brille');
          }
          m.brille = 0;
          m.nahm = false;
        }
        m.zu = h.zu;
        if (h.da) e.groesse[s] = +h.groesse.toFixed(2);
      }
      if (haende.karte && !karteWar) e.karte++;
      karteWar = haende.karte;
      e.halt = halt;
    }
    haende.raus();
    return e;
  } finally {
    Object.assign(MASS, vorher);
    globalThis.fetch = holen;
  }
}
const ZEILEN = [
  ['kniffe', 'Kneifen erkannt'],
  ['kurz', '  davon kurz (wählen)'],
  ['gehalten', '  davon gehalten'],
  ['verschluckt', 'als Gestikulieren verworfen'],
  ['nurBrille', 'nur von der Brille gemeldet'],
  ['flattern', 'losgelassen und sofort wieder zu'],
  ['halt', 'flache Hand: Halt'],
  ['karte', 'Handfläche nach oben: Karte'],
  ['verloren', 'Hand aus dem Bild verloren'],
];
export function bericht(a, b = null, anders = {}) {
  const g = Object.entries(a.groesse)
    .map(([s, x]) => `${s === 'left' ? 'links' : 'rechts'} ${x}`)
    .join(', ');
  return [
    `${a.dauer.toFixed(1)} s, Handgröße (1 = Durchschnitt): ${g || 'keine Hand zu sehen'}`,
    b
      ? `${''.padEnd(36)}heute  ${Object.entries(anders)
          .map(([k, v]) => `${k}=${v}`)
          .join(' ')}`
      : '',
    ...ZEILEN.map(([k, w]) => w.padEnd(36) + String(a[k]).padStart(5) + (b ? '  ' + String(b[k]).padStart(5) : '')),
    ...a.liste
      .slice(0, 40)
      .map((x) => `  ${x.t.toFixed(2).padStart(7)} s  ${x.hand === 'left' ? 'links ' : 'rechts'}  ${x.was}  ${x.mm} mm`),
  ]
    .filter(Boolean)
    .join('\n');
}
