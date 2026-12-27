// The round: a finished piece of work hangs before the visitor and he answers it right there. Up to three versions side by side; after a second round the last one hangs beside the new one.
// The trigger on a picture sets a mark: here something shall be different. The room listens for one sentence to it, or the visitor says it in the conversation. Holding a light below gives everything back to the AI.
// From each mark of the last round a strand of sparks leads to the spot in the new picture where it was answered. The pictures themselves are portals (portal.js), this only arranges them and writes on them.
import { THREE } from '../vendor/iwsdk.js';
import { worte } from './lichtkugel.js';
import { baueSchleier } from './ankunft.js';
import { T } from './sprache.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  HALTEN = 0.9,
  TIEF = 0.13,
  MARKEN = 4;
const TON = { marke: '#ffa53c', alt: '#b98cff', gut: '#4dffa0', zurueck: '#ffb45e', wahl: '#4fe3cf', probe: '#5c9dff' };
export function baueRunde(szene, klang, zeichen, { portal = () => globalThis.raum?.portal, zuruf = () => globalThis.raum?.zuruf } = {}) {
  let A = null,
    mal = 0,
    phase = 'nichts',
    uhr = 0,
    blaetter = [],
    marken = [],
    heim = new V(),
    hoert = false,
    gibtUhr = 0,
    urteil = '',
    fehler = '',
    horcht = null,
    tipp = 0;
  const griff = { z: null, k: null, halt: 0 },
    ki = new V(),
    gastOrt = new V(),
    blickR = new V(0, 0, -1),
    _a = new V(),
    _b = new V(),
    _o = new V(),
    _d = new V(),
    _i = new THREE.Matrix4();
  const saetze = Array.from({ length: MARKEN * 2 }, () => worte(szene, 0.56, 0.2, 1300)),
    knopfWort = Array.from({ length: 4 }, () => worte(szene, 0.56, 0.08, 1300)),
    hinweis = worte(szene, 1.7, 0.1, 1100),
    oben = worte(szene, 1.9, 0.12, 1100),
    schleier = [baueSchleier(szene, 1.9, 0.55), ...[0, 1, 2].map(() => baueSchleier(szene, 0.9, 0.42))],
    gesagt = new Map(),
    dunkel = new Map(
      saetze.map((w) => {
        const s = baueSchleier(szene, 0.74, 0.33);
        s.m.renderOrder = 8.3;
        return [w, s];
      }),
    ); // dunkel = the dark breath behind a sentence, because it stands on a picture of any brightness; gesagt = what stands on each sheet of words, so that it is only painted anew when it changes
  const schreib = (w, teile) => {
    const j = JSON.stringify(teile);
    if (gesagt.get(w) !== j) {
      gesagt.set(w, j);
      w.schreibe(teile);
    }
  };
  const sende = (weg, d) =>
    fetch('./runde/' + weg, { method: 'POST', body: JSON.stringify(d) }).then(
      (r) => (r.ok || r.status === 409 ? r.json().catch(() => ({})) : null),
      () => null,
    );
  const blattVon = (b) => portal()?.plaetze.find((p) => p.id === b.id && p.ziel);
  // a spot in the picture (x, y from the upper left corner, 0 to 1) and the same spot in the room
  const inWelt = (p, x, y, aus) => {
    const h = p.u.halb.value,
      l = p.u.lupe.value;
    return p.g.localToWorld(aus.set((x - 0.5 - l.x) * l.z * 2 * h.x * 1.02, (0.5 - y - l.y) * l.z * 2 * h.y * 1.02, -TIEF));
  };
  const imBild = (p, z) => {
    _i.copy(p.g.matrixWorld).invert();
    _o.copy(z.ort).applyMatrix4(_i);
    _d.copy(z.richt).transformDirection(_i);
    if (_o.z < 0.02 || _d.z > -0.05) return null;
    const h = p.u.halb.value,
      l = p.u.lupe.value,
      t0 = _o.z / -_d.z,
      t = (_o.z + TIEF) / -_d.z,
      X = _o.x + _d.x * t0,
      Y = _o.y + _d.y * t0;
    if (Math.abs(X) > h.x - 0.03 || Math.abs(Y) > h.y - 0.03) return null;
    const x = (((_o.x + _d.x * t) / (h.x * 1.02)) * 0.5) / l.z + 0.5 + l.x,
      y = 0.5 - (((_o.y + _d.y * t) / (h.y * 1.02)) * 0.5) / l.z - l.y;
    return x > 0.005 && x < 0.995 && y > 0.005 && y < 0.995 ? { x, y, weit: t } : null;
  };
  const lang = (z, p, r) => {
    _a.subVectors(p, z.ort);
    if (z.seite !== 'maus' && _a.length() < r + 0.04) return 0.02;
    const t = _a.dot(z.richt);
    return t > 0.1 && _a.addScaledVector(z.richt, -t).length() < r + t * 0.012 ? t : null;
  };
  const offeneMarken = () => (A.runde.rueck ? A.runde.rueck.marken : marken);
  const merke = () =>
    sende('entwurf', { arbeit: A.id, nr: A.runde.nr, marken: marken.map(({ fassung, x, y, text }) => ({ fassung, x, y, text })) });
  const ruhe = () => {
    if (horcht) {
      horcht = null;
      zuruf()?.ende?.();
    }
  };
  // one sentence to the mark that was just set. Where the room cannot listen, the mark waits for what the visitor says in the conversation
  const lausche = (m) => {
    const o = zuruf();
    ruhe();
    if (!o?.satz) {
      m.stumm = true;
      return;
    }
    horcht = m;
    m.stumm = false;
    o.satz({
      zeig: (t, ist) => {
        if (horcht === m && ist) m.vorlaeufig = t;
      },
      bereit: () => {
        if (horcht === m) m.hoert = true;
      },
      fertig: (t) => {
        m.vorlaeufig = m.hoert = null;
        if (horcht === m) horcht = null;
        if (marken.includes(m)) {
          m.text = t;
          klang?.ton?.(76, 0.07);
          merke();
        }
      },
      leer: () => {
        m.vorlaeufig = m.hoert = null;
        m.stumm = true;
        if (horcht === m) horcht = null;
      },
    });
  };
  const setze = (b, x, y) => {
    if (marken.length >= MARKEN) {
      fehler = T('Höchstens vier Stellen auf einmal');
      tipp = 3;
      return;
    }
    fehler = '';
    const m = { nr: marken.length + 1, fassung: b.f.kenn, x: +x.toFixed(4), y: +y.toFixed(4), text: '', puls: 1 };
    marken.push(m);
    klang?.ton?.(69 + marken.length * 2, 0.1);
    merke();
    lausche(m);
  };
  const nimmWeg = (m) => {
    if (horcht === m) ruhe();
    marken = marken.filter((x) => x !== m);
    marken.forEach((x, i) => {
      x.nr = i + 1;
    });
    klang?.ton?.(57, 0.08);
    merke();
  };
  const knoepfe = () => {
    if (!A || phase !== 'offen' || A.runde.rueck) return [];
    const l = [],
      n = A.runde.fassungen.length,
      neue = blaetter.filter((b) => b.neu);
    for (const b of neue) {
      const eigene = marken.filter((m) => m.fassung === b.f.kenn).length;
      if (n > 1)
        l.push({
          k: 'wahl-' + b.f.kenn,
          b,
          wort: eigene ? T('Diese, mit deinen Stellen') : T('Diese'),
          ton: eigene ? TON.zurueck : TON.wahl,
          tu: () => gibZurueck(b.f.kenn),
        });
    }
    if (n < 2)
      l.push(
        marken.length
          ? { k: 'zurueck', b: neue[0], wort: T('So zurückgeben'), ton: TON.zurueck, tu: () => gibZurueck('a') }
          : { k: 'passt', b: neue[0], wort: T('Passt so'), ton: TON.gut, tu: () => gibZurueck('a') },
      );
    const probe = neue.find((b) => b.f.adresse && b.f.bild);
    if (probe)
      l.push({
        k: 'probe',
        b: probe,
        seite: 1,
        wort: T('Selbst ausprobieren'),
        ton: TON.probe,
        tu: () => {
          const { adresse } = probe.f,
            { titel } = A,
            wo = heim.clone();
          schliesse();
          portal()?.zeige({ adresse, titel, von: wo });
        },
      });
    return l;
  };
  async function gibZurueck(wahl) {
    ruhe();
    phase = 'gibt';
    gibtUhr = 0;
    const mit = marken.filter((m) => A.runde.fassungen.length < 2 || m.fassung === wahl);
    urteil = mit.length ? 'anders' : 'passt';
    for (const j of [62, 69, 76]) klang?.ton?.(j, 0.11, 0, (j - 62) * 0.012);
    const id = A.id,
      r = await sende('zurueck', {
        arbeit: id,
        nr: A.runde.nr,
        wahl,
        marken: mit.map(({ fassung, x, y, text }) => ({ fassung, x, y, text })),
      });
    if (A?.id !== id) return;
    if (!r) {
      phase = 'offen';
      fehler = T('Das kam nicht an. Bitte noch einmal.');
      tipp = 5;
      return;
    }
    marken = mit;
    hoert = !!r.hoert;
  }
  const schliesse = () => {
    ruhe();
    const p = portal();
    for (const b of blaetter) p?.lass(b.id);
    blaetter = [];
    A = null;
    phase = 'nichts';
    griff.z = null;
  };
  const quelle = (f) => './werkstatt/bild/' + f.bild;
  const api = {
    get offen() {
      return phase !== 'nichts';
    },
    get phase() {
      return phase === 'offen'
        ? horcht
          ? 'hört'
          : marken.length
            ? 'markiert'
            : A.runde.vorher && A.runde.fassungen.length < 2
              ? 'vergleicht'
              : 'offen'
        : phase;
    },
    get haelt() {
      return !!griff.z;
    },
    get arbeit() {
      return A?.id ?? null;
    },
    get marken() {
      return marken;
    },
    get blaetter() {
      return blaetter;
    },
    knoepfe,
    // where things hang in the room, for whoever films or tests: sheets, marks, lights to hold
    get orte() {
      const o = { blaetter: {}, marken: {}, vorher: {}, knoepfe: {} };
      for (const b of blaetter) {
        const p = blattVon(b);
        if (p) o.blaetter[b.id] = p.g.position.clone();
      }
      for (const m of A ? offeneMarken() : []) if (m.wo) o.marken[m.nr] = m.wo.clone();
      for (const m of A?.runde.vorher?.marken ?? []) if (m.wo) o.vorher[m.nr] = m.wo.clone();
      for (const k of knoepfe()) if (kOrt.get(k.k)) o.knoepfe[k.k] = kOrt.get(k.k).clone();
      return o;
    },
    punkt(kenn, x, y) {
      const b = blaetter.find((b) => b.neu && b.f.kenn === kenn),
        p = b && blattVon(b);
      return p ? inWelt(p, x, y, new V()) : null;
    },
    oeffne(a, von) {
      schliesse();
      const p = portal();
      if (!p || !a.runde?.fassungen.some((f) => f.bild)) return false;
      A = a;
      heim.copy(von);
      phase = 'offen';
      uhr = 0;
      fehler = '';
      hoert = false;
      marken = (a.runde.entwurf ?? []).map((m) => ({ ...m, stumm: !m.text }));
      const n = a.runde.fassungen.length,
        l = a.runde.fassungen.filter((f) => f.bild).map((f) => ({ f, neu: true }));
      if (n < 2 && a.runde.vorher?.fassung.bild) l.unshift({ f: a.runde.vorher.fassung, neu: false });
      blaetter = l.map((b, i) => ({ ...b, id: `runde-${a.id}-${b.neu ? a.runde.nr : a.runde.vorher.nr}-${b.f.kenn}`, i }));
      const seit = Date.now();
      blaetter.forEach((b, i) =>
        p.leg({
          id: b.id,
          art: 'bild',
          quelle: quelle(b.f),
          stand: b.f.bild,
          form: b.f.form ?? 1.5,
          seit: seit + i,
          von: von.clone(),
          titel: b.neu ? (n > 1 ? b.f.titel || T('Fassung {0}', 'ABC'[i]) : l.length > 1 ? T('Jetzt') : a.titel) : T('Vorher'),
          wo: b.neu ? (b.f.geprueft ? '' : T('noch nicht geprüft')) : T('Runde {0}', a.runde.vorher.nr),
        }),
      );
      api.frisch = true;
      mal++;
      return true;
    },
    schliesse,
    nimm(l) {
      if (!A) return;
      const a = l.find((x) => x.id === A.id);
      if (!a?.runde || a.runde.nr !== A.runde.nr) {
        if (phase === 'offen' && a?.runde) {
          api.oeffne(a, heim);
        }
        return;
      }
      const war = A.runde;
      A = a;
      if (!a.runde.rueck)
        for (const e of a.runde.entwurf ?? []) {
          const m = marken.find((m) => m.nr === e.nr && Math.abs(m.x - e.x) < 0.001);
          if (m && e.text && m.text !== e.text) {
            m.text = e.text;
            if (horcht === m) ruhe();
            m.stumm = false;
          }
        }
      /* said in the conversation, written to the mark by the AI */ for (const m of a.runde.rueck?.marken ?? [])
        m.wo ??= war.rueck?.marken.find((x) => x.nr === m.nr)?.wo;
    },
    // one pointer in one picture: null = not meant, then the portal has it
    bediene(z) {
      if (phase !== 'offen' || !z.da) {
        if (griff.z === z) griff.z = null;
        return null;
      }
      if (z.hand && z.start && globalThis.raum?.haende?.redet) return null;
      if (griff.z === z) {
        const k = knoepfe().find((k) => k.k === griff.k);
        if (!z.druck || z.ende || !k) {
          griff.z = null;
          return { weit: 0 };
        }
        if (griff.halt >= 1) {
          griff.z = null;
          griff.halt = 0;
          k.tu();
          return { weit: 0, puls: [0.8, 80] };
        }
        return { weit: 0, puls: [0.06 + 0.22 * griff.halt, 12] };
      }
      if (griff.z) return null;
      for (const k of knoepfe()) {
        const o = kOrt.get(k.k),
          t = o && lang(z, o, 0.055);
        if (t === null || !o) continue;
        const neu = z.rundeUeber !== k.k;
        z.rundeUeber = k.k;
        zeigtK = k.k;
        if (neu) klang?.tipp?.();
        if (z.start) {
          griff.z = z;
          griff.k = k.k;
          griff.halt = 0;
          klang?.waehlt?.();
        }
        return { weit: t, puls: z.start ? [0.5, 30] : neu ? [0.15, 10] : null };
      }
      z.rundeUeber = null;
      if (A.runde.rueck) return null;
      if (z.nahmWeg) {
        if (z.sinkt) return { weit: z.nahmWeg, puls: null };
        z.nahmWeg = 0;
      } // the same press must not go on to the portal behind the mark and close it
      for (const m of marken) {
        const t = m.wo && lang(z, m.wo, 0.034);
        if (t === null || !m.wo) continue;
        m.gezielt = 0.1;
        if (z.sinkt && !z.rundeB) {
          z.rundeB = z.keinSinken = true;
          z.nahmWeg = t;
          nimmWeg(m);
          return { weit: t, puls: [0.5, 60] };
        }
        z.rundeB = z.sinkt;
        if (z.start) lausche(m);
        return { weit: t, puls: z.start ? [0.5, 30] : null };
      }
      for (const b of blaetter)
        if (b.neu) {
          const p = blattVon(b),
            q = p && p.klar > 0.9 && imBild(p, z);
          if (!q) continue;
          if (z.start) {
            setze(b, q.x, q.y);
            return { weit: q.weit, puls: [0.6, 45] };
          }
          if (Math.abs(z.stick?.y ?? 0) > 0.2 || z.sinkt) return null;
          p.zeigt = 0.15;
          return { weit: q.weit };
        }
      return null;
    },
    bild(dt, gast, blick, kiOrt, drin = true) {
      uhr += dt;
      tipp -= dt;
      gastOrt.copy(gast);
      if (Math.hypot(blick.x, blick.z) > 0.2) blickR.set(blick.x, 0, blick.z).normalize();
      ki.copy(kiOrt);
      const p = portal(),
        blaetterDa = blaetter.map(blattVon);
      if (phase === 'nichts') {
        still(dt);
        return;
      }
      if (uhr > 0.3 && phase === 'offen' && blaetterDa.some((x) => !x) && !(p && !p.darf)) {
        schliesse();
        still(dt);
        return;
      } // one of them was put away: all of it goes
      if (phase === 'gibt') {
        gibtUhr += dt;
        if (gibtUhr > 3.4 && urteil) {
          schliesse();
          still(dt);
          return;
        }
      }
      // the arrangement: next to each other on a bow round the visitor, all of one height as far as it goes
      const n = blaetter.length,
        weit = n > 1 ? 1.9 : 1.7,
        breit = n === 1 ? 1.35 : n === 2 ? 1.12 : 0.92;
      if (api.frisch && blaetterDa.every(Boolean)) {
        api.frisch = false;
        api.w = Math.atan2(blickR.x, blickR.z);
        api.o = gast.clone();
      }
      let summe = 0;
      const maße = blaetter.map((b) => {
          const s = klemm(b.f.form ?? 1.5, 0.45, 2.6),
            h = Math.min(breit / s, n > 1 ? 0.92 : 1.15),
            w = h * s;
          summe += w;
          return { w, h };
        }),
        luecke = 0.1;
      let x = -(summe + luecke * (n - 1)) / 2;
      blaetter.forEach((b, i) => {
        const q = blaetterDa[i],
          m = maße[i];
        x += m.w / 2;
        if (q && api.o) {
          q.halbZiel?.set(m.w / 2 + 0.012, m.h / 2 + 0.012);
          if (q.rundeSteht !== mal) {
            q.rundeSteht = mal;
            const w = api.w - x / weit;
            q.g.position.set(api.o.x + Math.sin(w) * weit, Math.max(api.o.y - 0.02, 0.95), api.o.z + Math.cos(w) * weit);
            q.g.rotation.set(0, Math.atan2(api.o.x - q.g.position.x, api.o.z - q.g.position.z), 0);
            q.g.updateMatrixWorld(true);
          }
          if (!b.neu && q.licht) q.licht = Math.min(q.licht, 0.62);
        }
        x += m.w / 2 + luecke;
      });
      const wortBei = (w, ort, dy, teile, da, hell = 0) => {
        schreib(w, teile);
        w.u.da.value = zu(w.u.da.value, da, dt, da ? 7 : 12);
        w.u.hell.value = hell;
        w.m.visible = w.u.da.value > 0.01;
        if (w.m.visible) {
          w.m.position.copy(ort);
          w.m.position.y += dy;
          _b.subVectors(gast, ort).normalize();
          w.m.position.addScaledVector(_b, 0.04);
          w.m.lookAt(gast);
        }
        const d = dunkel.get(w);
        if (d) {
          d.zeige(w.u.da.value * 0.95);
          if (d.m.visible) {
            d.m.position.copy(w.m.position);
            d.m.position.y += (0.2 - Math.min(0.2, w.hoehe)) / 2;
            d.m.scale.y = 0.55 + w.hoehe * 2.6;
            d.m.quaternion.copy(w.m.quaternion);
          }
        }
      };
      let si = 0;
      const bereit = (b) => {
          const q = b && blattVon(b);
          return q && q.klar > 0.6 ? q : null;
        },
        alt = blaetter.find((b) => !b.neu),
        neu = blaetter.find((b) => b.neu);
      const flug = phase === 'gibt' ? klemm((gibtUhr - 0.25) / 1.2) : 0,
        eile = flug * flug * (3 - 2 * flug);
      for (const m of offeneMarken()) {
        const q = bereit(blaetter.find((b) => b.neu && b.f.kenn === m.fassung));
        m.gezielt = (m.gezielt ?? 0) - dt;
        m.puls = zu(m.puls ?? 0, 0, dt, 3);
        if (!q) {
          si++;
          continue;
        }
        m.wo = inWelt(q, m.x, m.y, m.wo ?? new V());
        if (eile) {
          m.wo.lerp(ki, eile);
          m.wo.y += 0.25 * Math.sin(Math.PI * eile);
        }
        const h = horcht === m ? 1 + 0.25 * Math.sin(uhr * 5) : 1;
        if (flug < 1)
          zeichen.ring('m' + m.nr, m.wo, 0.046 * h * (1 + 0.6 * m.puls) * (1 - 0.6 * eile), TON.marke, {
            hell: 2 + 0.8 * (m.gezielt > 0) + m.puls,
          });
        const t = m.vorlaeufig || m.text,
          sagt =
            t || A.runde.rueck
              ? { text: `${m.nr}  ${t ?? ''}`, px: 62, dick: 600, farbe: '#fff6ea', zeilen: 3 }
              : {
                  text:
                    `${m.nr}  ` +
                    (horcht === m
                      ? m.hoert
                        ? T('Ich höre. Was soll hier anders sein?')
                        : T('Moment …')
                      : T('Sag im Gespräch, was hier anders sein soll')),
                  px: 54,
                  dick: 600,
                  farbe: '#ffd9a6',
                  zeilen: 3,
                };
        wortBei(saetze[si++], m.wo, m.y > 0.78 ? 0.155 : -0.155, [sagt], flug ? 0 : 1, m.gezielt > 0 ? 1 : 0.3);
      }
      if (alt && phase !== 'gibt')
        for (const m of A.runde.vorher.marken) {
          const q = bereit(alt),
            r = bereit(neu),
            z = A.runde.zu.find((z) => z.marke === m.nr);
          if (!q || si >= saetze.length) continue;
          m.wo = inWelt(q, m.x, m.y, m.wo ?? new V());
          zeichen.ring('a' + m.nr, m.wo, 0.044, TON.alt, { hell: 1.9 });
          if (z && r) {
            z.wo = inWelt(r, z.x, z.y, z.wo ?? new V());
            zeichen.ring('z' + m.nr, z.wo, 0.05, TON.gut, { hell: 2.1 });
            zeichen.strang('w' + m.nr, m.wo, z.wo, TON.gut, { bogen: 0.1, hell: 1.7 });
            if (!marken.length)
              wortBei(
                saetze[si++],
                z.wo,
                z.y > 0.78 ? 0.165 : -0.165,
                [{ text: `${m.nr}  ${z.satz}`, px: 62, dick: 600, farbe: '#d8ffe9', zeilen: 3 }],
                1,
                0.3,
              );
            if (si < saetze.length)
              wortBei(
                saetze[si++],
                m.wo,
                m.y > 0.78 ? 0.155 : -0.155,
                [{ text: `${m.nr}  ${m.text}`, px: 58, dick: 600, farbe: '#eadfff', zeilen: 3 }],
                0.95,
              );
          } else if (si < saetze.length)
            wortBei(
              saetze[si++],
              m.wo,
              m.y > 0.78 ? 0.155 : -0.155,
              [
                { text: `${m.nr}  ${m.text}`, px: 58, dick: 600, farbe: '#eadfff', zeilen: 3 },
                { text: T('noch nicht beantwortet'), px: 34, dick: 600, farbe: '#ffbe6b' },
              ],
              1,
            );
        }
      for (; si < saetze.length; si++) aus(saetze[si], dt);
      // the lights below: held for a moment they close their ring, then it counts
      griff.halt = griff.z ? Math.min(1, griff.halt + dt / HALTEN) : zu(griff.halt, 0, dt, 7);
      const l = knoepfe();
      l.forEach((k, i) => {
        const q = bereit(k.b);
        if (!q || i >= knopfWort.length) return;
        const paar = l.filter((x) => x.b === k.b),
          j = paar.indexOf(k),
          o = q.g.localToWorld(
            (kOrt.get(k.k) ?? kOrt.set(k.k, new V()).get(k.k)).set((j - (paar.length - 1) / 2) * 0.46, -q.u.halb.value.y - 0.235, 0.03),
          ),
          an = griff.k === k.k && griff.halt > 0.02,
          nah = zeigtK === k.k || an;
        zeichen.ring('k' + k.k, o, 0.052 * (nah ? 1.15 : 1), k.ton, { voll: an ? griff.halt : 0, hell: nah ? 2.6 : 1.8, kern: 1 });
        wortBei(
          knopfWort[i],
          o,
          -0.1,
          [{ text: an ? T('halten …') : k.wort, px: 54, dick: 600, farbe: nah ? '#ffffff' : '#fff0dc' }],
          1,
          nah ? 1 : 0,
        );
      });
      for (let i = l.length; i < knopfWort.length; i++) aus(knopfWort[i], dt);
      zeigtK = null;
      const m0 = blaetterDa.find(Boolean);
      if (m0 && api.o) {
        _a.set(
          api.o.x + Math.sin(api.w) * weit,
          Math.max(api.o.y - 0.02, 0.95) + Math.max(...maße.map((m) => m.h)) / 2,
          api.o.z + Math.cos(api.w) * weit,
        );
        const r = A.runde,
          antwort =
            phase === 'gibt'
              ? urteil === 'passt'
                ? T('Danke. Das bleibt so.')
                : hoert
                  ? T('Zurückgegeben. Claude hört zu und nimmt es auf.')
                  : T('Aufgehoben. Gerade hört keine KI zu, sag im Gespräch Bescheid.')
              : r.rueck
                ? r.rueck.urteil === 'passt'
                  ? T('Von dir bestätigt')
                  : r.rueck.gelesen
                    ? T('Claude hat deine Rückmeldung gelesen')
                    : T('Deine Rückmeldung wartet, bis eine KI sie liest')
                : '';
        const text =
          tipp > 0 && fehler
            ? fehler
            : antwort || (marken.length ? '' : T('Etwas soll anders sein? Zeig auf die Stelle und drück den Trigger.'));
        wortBei(
          oben,
          _a,
          0.215,
          [{ text: r.was, px: 62, dick: 600, farbe: '#fff6ea', zeilen: 1 }],
          r.was && phase !== 'gibt' && m0.klar > 0.5 ? 1 : 0,
        );
        if (text) letzterText = [text, tipp > 0 && fehler ? '#ffbe6b' : antwort ? '#8fffc4' : '#ffc587'];
        _b.subVectors(gast, _a).setY(0).normalize();
        const sl = (s, ort, da) => {
          s.zeige(da);
          if (s.m.visible) {
            s.m.position.copy(ort).addScaledVector(_b, -0.12);
            s.m.lookAt(gast);
          }
        };
        _d.copy(_a).setY(_a.y + 0.17);
        sl(schleier[0], _d, 0.85);
        const unten = blaetter.filter((b) => b.neu);
        for (let i = 0; i < 3; i++) {
          const q = unten[i] && phase === 'offen' && !A.runde.rueck ? bereit(unten[i]) : null;
          if (q) {
            q.g.localToWorld(_o.set(0, -q.u.halb.value.y - 0.25, 0));
            sl(schleier[i + 1], _o, 0.8);
          } else schleier[i + 1].zeige(0);
        }
        wortBei(
          hinweis,
          _a,
          r.was ? 0.115 : 0.14,
          [{ text: letzterText[0], px: 52, dick: 500, farbe: letzterText[1], zeilen: 1 }],
          text && (m0.klar > 0.5 || phase === 'gibt') ? 1 : 0,
        );
      }
    },
    raus: schliesse,
  };
  const kOrt = new Map(),
    aus = (w, dt) => {
      w.u.da.value = zu(w.u.da.value, 0, dt, 12);
      w.m.visible = w.u.da.value > 0.01;
      dunkel.get(w)?.zeige(w.u.da.value);
    },
    still = (dt) => {
      for (const s of schleier) s.zeige(0);
      for (const w of [...saetze, ...knopfWort, hinweis, oben]) if (w.m.visible) aus(w, dt);
    };
  let zeigtK = null,
    letzterText = ['', '#ffc587'];
  return api;
}
