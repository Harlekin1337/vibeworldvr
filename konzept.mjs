// The concept map, on the side of the little server. One file per idea: konzept/<name>.jsonl, every line one small step of thinking, only ever added to.
// From these lines the whole map is calculated anew each time, always in the same order: so every point keeps its place, and the way an idea grew can be read again later.
//   node konzept.mjs <map> <kind> "Title" [--zu "Point"] [--satz "…"] [--text "…"] [--vorschlag]     add or strengthen a point
//   node konzept.mjs <map> weg "A" braucht|passt|widerspricht "B" --weil "…"                          connect two points
//   node konzept.mjs <map> passt-noch|fraglich "Point" --weil "…"                                      the outcome of a counter-check
//   node konzept.mjs <map> entschieden|offen|weg-damit|hier|zeig|baue "Point"      node konzept.mjs <map>   (prints the map as text)
import fs from 'node:fs';
import { join } from 'node:path';
export const ARTEN = ['thema', 'idee', 'frage', 'entscheidung', 'huerde'],
  WIE = ['braucht', 'passt', 'widerspricht'],
  GRENZE = 90,
  THEMEN = 9;
const BEREICHE = [
  'oberflaeche',
  'daten',
  'anmeldung',
  'logik',
  'server',
  'bild',
  'klang',
  'bewegung',
  'figur',
  'verbindung',
  'pruefung',
  'inhalt',
  'sonst',
];
const kurz = (s, n) => {
  const t = String(s ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  return t.length <= n ? t : t.slice(0, n - 1).trimEnd() + '…';
};
export const kennung = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
// What makes a strand of sparks thick. One of these is in force per map ({"staerke":"…"}), a new measure is one more line here. a, b = the two points, h = how much hangs on it (1 a detail, 2 clearly, 3 would have to be thought anew)
export const STAERKE = {
  abhaengigkeit: (a, b, h) => h / 3,
  besprochen: (a, b) => Math.min(1, (a.mal + b.mal) / 8),
  ausgearbeitet: (a, b) => Math.min(a.ausbau.hat / a.ausbau.von, b.ausbau.hat / b.ausbau.von),
};
// how a point unfolds from close by: bogen = short sheets around it, tafel = everything on one sheet
export const ANSICHT = ['bogen', 'tafel'];
const HAENGT = { braucht: 2, passt: 1, widerspricht: 2 },
  haengt = (x, sonst) => ([1, 2, 3].includes(x) ? x : sonst);
const zufall = (s) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// ---- where a new point goes. It looks for the freest spot near the point it belongs to and then never moves again; nothing that is already there makes way.
const ab = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] - b[2]) * 0.6);
const zurStrecke = (p, a, b) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1,
    t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / l));
  return ab(p, [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t]);
};
const kreuzt = (a, b, c, d) => {
  const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0;
};
export function suchePlatz(id, mutter, alle, straenge) {
  const z = zufall(id),
    wahl = [];
  if (!mutter) return [0, 0, 0];
  const m = mutter.ort,
    kern = mutter.art === 'kern';
  if (kern)
    for (let i = 0; i < 48; i++)
      for (const r of [2.0, 2.5]) {
        const w = (i / 48) * 6.2832 + z() * 0.1;
        wahl.push([Math.cos(w) * r * 1.18, Math.sin(w) * r * 0.56, (z() - 0.5) * 1.5]);
      }
  else {
    const v = mutter.von ?? [0, 0, 0],
      a = [m[0] - v[0], m[1] - v[1], m[2] - v[2]],
      l = Math.hypot(...a) || 1;
    for (let i = 0; i < 240; i++) {
      const h = 1 - (2 * (i + 0.5)) / 240,
        w = i * 2.39996 + z() * 0.3,
        q = Math.sqrt(1 - h * h),
        d = [Math.cos(w) * q, h, Math.sin(w) * q],
        vor = (d[0] * a[0] + d[1] * a[1] + d[2] * a[2]) / l;
      if (vor < -0.25) continue;
      const r = [0.72, 0.92, 1.15, 1.4][i % 4];
      wahl.push([m[0] + d[0] * r, m[1] + d[1] * r * 0.85, m[2] + d[2] * r * 0.7, vor, r]);
    }
  }
  let best = null,
    wert = -1e9;
  for (const p of wahl) {
    if (p[1] < -1.4 || p[1] > 2.1) continue;
    let nah = 9,
      flach = 9;
    for (const o of alle) {
      nah = Math.min(nah, ab(p, o.ort));
      if (o !== mutter) flach = Math.min(flach, Math.hypot(p[0] - o.ort[0], (p[1] - o.ort[1]) * 1.5));
    } // flat distance counts too: seen from the front no name may cover another one
    let s = Math.min(nah, kern ? 9 : 0.9) * 2.2 + Math.min(flach, kern ? 9 : 0.75) * 3;
    for (const [a, b] of straenge) {
      if (a !== mutter && b !== mutter) {
        s += Math.min(zurStrecke(p, a.ort, b.ort), 0.5) * 0.9 - 0.45;
        if (kreuzt(m, p, a.ort, b.ort)) s -= 1.1;
      }
    }
    for (const o of alle) if (o !== mutter) s -= Math.max(0, 0.35 - zurStrecke(o.ort, m, p)) * 2.5;
    if (!kern) s += p[3] * 0.5 - p[4] * 0.55;
    else s -= Math.abs(p[2]) * 0.1;
    if (s > wert) {
      wert = s;
      best = p;
    }
  }
  return (best ?? [m[0] + 0.8, m[1], m[2]]).slice(0, 3).map((x) => +x.toFixed(3));
}

// ---- from the lines to the map
export function falte(zeilen, name = 'konzept') {
  const punkte = new Map(),
    wege = new Map(),
    hinweise = [],
    um = new Map(),
    straenge = [];
  let app = '',
    mass = 'abhaengigkeit',
    ansicht = 'bogen',
    hier = null,
    zeig = null,
    nr = 0;
  const kern = {
    id: 'kern',
    titel: '',
    art: 'kern',
    satz: '',
    text: '',
    zu: null,
    thema: null,
    mal: 1,
    vorschlag: false,
    stand: 'offen',
    ort: [0, 0, 0],
    nr: 0,
  };
  punkte.set('kern', kern);
  const finde = (s) => {
    if (s === undefined || s === null || s === '') return null;
    if (s === 'kern' || kennung(s) === kennung(app)) return kern;
    let k = kennung(s);
    for (let i = 0; um.has(k) && i < 20; i++) k = um.get(k);
    return punkte.get(k) ?? null;
  };
  const setze = (p, mutter) => {
    p.zu = mutter.id;
    p.von = mutter.ort;
    if (!p.fest)
      p.ort = suchePlatz(
        p.id,
        mutter,
        [...punkte.values()].filter((x) => x !== p && x.ort),
        straenge,
      );
    p.strang = [mutter, p];
    straenge.push(p.strang);
  };
  const nachkommen = (p) => [...punkte.values()].filter((x) => x.zu === p.id);
  // Counter-checking. When something is said anew about a point, everything that leans on it is marked: is that still right? The mark stays until somebody has really looked and written down the outcome.
  const marke = (p, durch) => {
    if (!p || p === kern || p === durch || p.art === 'thema' || (!p.satz && !p.text)) return;
    if (p.pruefung?.ist === 'fraglich') return;
    p.pruefung = { ist: 'offen', durch: durch.id, weil: '', nr };
  };
  const welle = (p, tief = 2, war = new Set([p])) => {
    if (!tief || p.vorschlag) return;
    for (const w of wege.values()) {
      const x = w.wie === 'braucht' ? (w.nach === p.id ? w.von : null) : w.von === p.id ? w.nach : w.nach === p.id ? w.von : null,
        o = x && punkte.get(x);
      if (!o || war.has(o)) continue;
      war.add(o);
      marke(o, p);
      if (w.wie === 'braucht') welle(o, tief - 1, war);
    }
  };
  for (const roh of zeilen) {
    nr++;
    let v = roh;
    if (typeof roh === 'string') {
      if (!roh.trim()) continue;
      try {
        v = JSON.parse(roh.replace(/^\uFEFF/, ''));
      } catch {
        hinweise.push(`Zeile ${nr} ist nicht lesbar`);
        continue;
      }
    }
    if (!v || typeof v !== 'object') continue;
    const brauche = (s, was) => {
      const p = finde(s);
      if (!p) hinweise.push(`Zeile ${nr}: „${kurz(s, 30)}“ gibt es nicht (${was})`);
      return p;
    };
    if (v.app) {
      app = kurz(v.app, 28);
      kern.titel = app;
      if (v.satz) kern.satz = kurz(v.satz, 150);
      if (v.text) kern.text = kurz(v.text, 600);
    }
    if (STAERKE[v.staerke]) mass = v.staerke;
    if (ANSICHT.includes(v.ansicht)) ansicht = v.ansicht;
    if (v.punkt) {
      let p = finde(v.punkt);
      const mutter = v.zu !== undefined ? brauche(v.zu, 'zu') : null;
      if (!p) {
        const id = kennung(v.punkt);
        if (!id) continue;
        if (punkte.size > GRENZE) {
          hinweise.push(`„${kurz(v.punkt, 30)}“ passt nicht mehr hinein: höchstens ${GRENZE} Punkte, bitte zusammenfassen`);
          continue;
        }
        let art = ARTEN.includes(v.art) ? v.art : v.zu === undefined ? 'thema' : 'idee';
        if (art === 'thema' && [...punkte.values()].filter((x) => x.art === 'thema').length >= THEMEN) {
          art = 'idee';
          hinweise.push(`„${kurz(v.punkt, 30)}“ wäre das ${THEMEN + 1}. Thema und wurde zur Idee`);
        }
        p = {
          id,
          titel: kurz(v.punkt, 32),
          art,
          satz: '',
          text: '',
          mal: 0,
          vorschlag: v.vorschlag === true,
          stand: art === 'entscheidung' ? 'entschieden' : 'offen',
          nr,
        };
        if (Array.isArray(v.ort)) {
          p.ort = v.ort.map(Number);
          p.fest = true;
        }
        setze(p, art === 'thema' ? kern : (mutter ?? finde(hier) ?? kern));
        punkte.set(id, p);
      } else if (mutter && p !== kern && mutter.id !== p.zu && p.art !== 'thema') {
        let o = mutter;
        while (o && o !== p) o = punkte.get(o.zu);
        if (!o) {
          straenge.splice(straenge.indexOf(p.strang), 1);
          setze(p, mutter);
        }
      } // it moves to another point, but never below itself
      const vorher = p.mal ? p.satz + '|' + p.text + '|' + p.art : null;
      p.mal++;
      p.zuletzt = nr;
      if (v.haengt) p.haengt = haengt(v.haengt, 2);
      if (v.titel) p.titel = kurz(v.titel, 32);
      if (v.satz) p.satz = kurz(v.satz, 150);
      if (v.text) p.text = kurz(v.text, 600);
      if (v.warum) p.warum = kurz(v.warum, 320);
      if (v.schritt !== undefined) p.schritt = kurz(v.schritt, 200);
      if (BEREICHE.includes(v.bereich)) p.bereich = v.bereich;
      if (v.vorschlag !== true) p.vorschlag = false;
      if (v.art && p.mal > 1 && ARTEN.includes(v.art) && v.art !== 'thema' && p.art !== 'thema' && p.art !== 'kern') {
        if (v.art !== p.art) p.stand = v.art === 'entscheidung' ? 'entschieden' : 'offen';
        p.art = v.art;
      }
      if (vorher !== null && vorher !== p.satz + '|' + p.text + '|' + p.art) welle(p);
      if (v.vorschlag !== true) hier = p.id;
    }
    if (v.weg) {
      const [a, b] = [brauche(v.weg[0], 'Weg'), brauche(v.weg[1], 'Weg')];
      if (a && b && a !== b) {
        const wie = WIE.includes(v.wie) ? v.wie : 'passt',
          k = wie === 'braucht' ? [a.id, b.id] : [a.id, b.id].sort(),
          id = k.join('>'),
          alt = wege.get(id);
        if (!v.weil && !alt?.weil) hinweise.push(`${a.titel} ${wie} ${b.titel}: Es fehlt das Weil`);
        if (wie === 'braucht') wege.delete([...k].sort().join('>'));
        wege.set(id, {
          von: k[0],
          nach: k[1],
          wie,
          weil: kurz(v.weil, 90) || alt?.weil || '',
          haengt: haengt(v.haengt, alt?.haengt ?? HAENGT[wie]),
          nr: alt?.nr ?? nr,
        });
        if (!alt && !a.vorschlag && !b.vorschlag) {
          const [neu, da] = a.nr >= b.nr ? [a, b] : [b, a];
          marke(da, neu);
        }
      }
    }
    if (v.loese) {
      const [a, b] = v.loese.map(finde);
      if (a && b) for (const k of [a.id + '>' + b.id, b.id + '>' + a.id]) wege.delete(k);
    }
    if (v.geprueft) {
      for (const n of [v.geprueft].flat()) {
        const p = brauche(n, 'geprueft');
        if (!p) continue;
        const durch = finde(v.durch)?.id ?? p.pruefung?.durch ?? null;
        if (v.ergebnis === 'fraglich') {
          p.pruefung = { ist: 'fraglich', durch, weil: kurz(v.weil, 110), nr };
          if (!v.weil) hinweise.push(`${p.titel} ist fraglich: Es fehlt das Weil`);
        } else p.pruefung = { ist: 'passt', durch, weil: kurz(v.weil, 110), nr };
      }
    }
    if (v.stand) {
      const p = brauche(v.stand, 'Stand');
      if (p && p !== kern) {
        p.stand = ['entschieden', 'gebaut', 'offen'].includes(v.ist) ? v.ist : 'entschieden';
        p.standNr = nr;
        if (p.stand !== 'offen') {
          p.vorschlag = false;
          if (p.pruefung?.ist === 'fraglich') p.pruefung = null;
        }
        p.zuletzt = nr;
      }
    }
    if (v.eins) {
      const [a, b] = v.eins.map(finde);
      if (a && b && a !== b && b !== kern) {
        let o = a;
        while (o && o !== b) o = punkte.get(o.zu);
        if (o) {
          hinweise.push(`„${b.titel}“ kann nicht in etwas aufgehen, das darunter liegt`);
        } else {
          for (const x of nachkommen(b)) {
            x.zu = a.id;
            x.strang[0] = a;
          }
          a.mal += b.mal;
          a.satz ||= b.satz;
          a.text ||= b.text;
          um.set(b.id, a.id);
          entferne(b);
          for (const [k, w] of [...wege])
            if (w.von === b.id || w.nach === b.id) {
              wege.delete(k);
              const n = { ...w, von: w.von === b.id ? a.id : w.von, nach: w.nach === b.id ? a.id : w.nach };
              if (n.von !== n.nach) wege.set(n.von + '>' + n.nach, n);
            }
        }
      }
    }
    if (v.weg_damit) {
      const p = finde(v.weg_damit);
      if (p && p !== kern) {
        const mutter = punkte.get(p.zu) ?? kern;
        for (const x of nachkommen(p)) {
          x.zu = mutter.id;
          x.strang[0] = mutter;
        }
        entferne(p);
        for (const [k, w] of [...wege]) if (w.von === p.id || w.nach === p.id) wege.delete(k);
      }
    }
    // The visitor laid a point into the workshop with his own hand (um = when), or took it out again
    if (v.dran) {
      const p = brauche(v.dran, 'Werkstatt');
      if (p && p !== kern && p.art === 'idee') {
        p.dran = v.ist === false ? null : String(v.um ?? 'jetzt').slice(0, 30);
        if (p.dran) p.vorschlag = false;
      }
    }
    if (v.platz && v.ort === null) {
      const p = finde(v.platz),
        m = p && punkte.get(p.zu);
      if (m) {
        p.fest = false;
        p.von = m.ort;
        p.ort = suchePlatz(
          p.id,
          m,
          [...punkte.values()].filter((x) => x !== p && x.ort),
          straenge.filter((s) => s !== p.strang),
        );
      }
    }
    if (v.platz && Array.isArray(v.ort)) {
      const p = finde(v.platz),
        o = v.ort.map(Number);
      if (p && p !== kern && o.length === 3 && o.every(Number.isFinite)) {
        p.ort = o.map((x) => +Math.max(-6, Math.min(6, x)).toFixed(3));
        p.fest = true;
      }
    }
    if (v.hier !== undefined) hier = v.hier ? (brauche(v.hier, 'hier')?.id ?? hier) : null;
    if (v.zeig !== undefined) {
      const p = v.zeig === null || v.zeig === 'alles' ? null : brauche(v.zeig, 'zeig');
      if (p !== null || v.zeig === null || v.zeig === 'alles') zeig = { id: p?.id ?? null, nr };
    }
    if (v.baue) {
      const l = v.baue === 'alles' ? [...punkte.values()].filter((x) => x.art === 'thema') : [brauche(v.baue, 'bauen')];
      for (const t of l)
        if (t?.art === 'thema') t.bauen = true;
        else if (t) hinweise.push(`„${t.titel}“ ist kein Thema, nur Themen werden zu Orten`);
    }
  }
  function entferne(p) {
    punkte.delete(p.id);
    const i = straenge.indexOf(p.strang);
    if (i >= 0) straenge.splice(i, 1);
    if (hier === p.id) hier = p.zu;
  }
  const l = [...punkte.values()],
    w = [...wege.values()],
    thema = (p) => {
      let o = p,
        i = 0;
      while (o && o.art !== 'thema' && o !== kern && i++ < 90) o = punkte.get(o.zu);
      return o?.art === 'thema' ? o.id : null;
    };
  for (const p of l) {
    const n = w.filter((x) => x.von === p.id || x.nach === p.id);
    p.thema = thema(p);
    p.gewicht = +Math.min(
      1,
      0.12 + 0.13 * (p.mal - 1) + 0.07 * nachkommen(p).length + 0.06 * n.length + (p.art === 'thema' ? 0.3 : 0),
    ).toFixed(2);
  }
  // how far a point is worked out: things that are there or not there, counted. An open question under it or an open doubt takes one away again.
  for (const p of l) {
    const k = nachkommen(p).filter((x) => !x.vorschlag),
      frage = k.some((x) => (x.art === 'frage' || x.art === 'huerde') && x.stand === 'offen'),
      fest = p.stand !== 'offen';
    const da =
      p.art === 'frage' || p.art === 'huerde'
        ? [!!p.satz, fest, fest]
        : p.art === 'entscheidung'
          ? [true, !!p.satz, !!(p.warum || p.text)]
          : [!!p.satz, !!p.text, k.length > 0 || w.some((x) => x.von === p.id || x.nach === p.id), fest];
    const was =
      p.art === 'frage'
        ? ['Erklärung', '', 'Antwort']
        : p.art === 'huerde'
          ? ['Erklärung', '', 'Ausweg']
          : p.art === 'entscheidung'
            ? ['', 'Erklärung', 'Begründung']
            : ['Erklärung', 'Einzelheiten', 'Verbindung', 'Entscheidung'];
    p.ausbau = {
      hat: Math.max(0, da.filter(Boolean).length - (frage ? 1 : 0) - (p.pruefung?.ist === 'fraglich' ? 1 : 0)),
      von: da.length,
      fehlt: [...was.filter((x, i) => x && !da[i]), ...(frage ? ['offene Frage darunter'] : [])],
    };
  }
  for (const t of l)
    if (t.art === 'thema' || t === kern) {
      const k = l.filter((x) =>
        t === kern ? x.art !== 'thema' && x !== kern && !x.vorschlag : x.thema === t.id && x !== t && !x.vorschlag,
      );
      t.ausbau = { hat: k.reduce((a, x) => a + x.ausbau.hat, 0), von: k.reduce((a, x) => a + x.ausbau.von, 0) || 1 };
    }
  for (const x of w) x.stark = +STAERKE[mass](punkte.get(x.von), punkte.get(x.nach), x.haengt).toFixed(2);
  for (const p of l) if (p.zu) p.strang = +STAERKE[mass](p, punkte.get(p.zu), p.haengt ?? 2).toFixed(2);
  // how ripe a subject is: only what can be counted. It is ripe when something is decided in it and nothing in it is still open.
  for (const t of l.filter((x) => x.art === 'thema')) {
    const k = l.filter((x) => x.thema === t.id && x !== t && !x.vorschlag),
      streit = w.filter((x) => x.wie === 'widerspricht' && k.some((p) => p.id === x.von || p.id === x.nach)),
      klar = k.filter((x) => x.stand !== 'offen'),
      fehlt = k.filter((x) => x.stand === 'offen' && x.art !== 'idee');
    t.reife = {
      punkte: k.length,
      klar: klar.length,
      offen: fehlt.length + streit.length,
      reif: klar.length > 0 && klar.length === k.length && !streit.length && !k.some((x) => x.pruefung?.ist === 'fraglich'),
    };
  }
  // what is done goes home into the point of its subject: built, or a question answered, and nothing open or doubtful hanging below it. fertig = the line that finished it, heim = where it goes
  const erledigt = (p) =>
    (p.stand === 'gebaut' || (p.stand !== 'offen' && (p.art === 'frage' || p.art === 'huerde'))) &&
    p.pruefung?.ist !== 'fraglich' &&
    nachkommen(p).every(erledigt);
  for (const p of l) {
    p.fertig = 0;
    p.heim = null;
    if (p !== kern && p.art !== 'thema' && !p.vorschlag && erledigt(p)) {
      p.fertig = Math.max(p.standNr ?? p.nr, ...nachkommen(p).map((x) => x.standNr ?? x.nr));
      p.heim = p.thema ?? 'kern';
    }
  }
  const wort = (s) =>
    new Set(
      kennung(s)
        .split('-')
        .filter((x) => x.length > 3),
    );
  for (let i = 1; i < l.length; i++)
    for (let j = i + 1; j < l.length; j++) {
      const a = wort(l[i].titel),
        b = wort(l[j].titel),
        g = [...a].filter((x) => b.has(x)).length;
      if (g && g / Math.max(a.size, b.size) > 0.6)
        hinweise.push(`Ähnlich: „${l[i].titel}“ und „${l[j].titel}“. Ist es derselbe Gedanke, dann zusammenlegen (eins)`);
    }
  return {
    id: name,
    app: app || name,
    punkte: l.map(
      ({
        id,
        titel,
        art,
        satz,
        text,
        zu,
        thema,
        gewicht,
        vorschlag,
        stand,
        ort,
        nr,
        zuletzt,
        reife,
        bereich,
        bauen,
        ausbau,
        pruefung,
        strang,
        warum,
        schritt,
        fertig,
        heim,
        dran,
      }) => ({
        id,
        titel,
        art,
        satz,
        text,
        zu,
        thema,
        gewicht,
        vorschlag,
        stand,
        ort,
        nr,
        zuletzt,
        reife,
        bereich,
        bauen,
        ausbau,
        pruefung: pruefung ?? null,
        strang,
        warum: warum ?? '',
        schritt: schritt ?? '',
        fertig,
        heim,
        dran,
      }),
    ),
    wege: w,
    mass,
    ansicht,
    hier,
    zeig,
    nr,
    hinweise: hinweise.slice(-12),
  };
}

// ---- from a ripe concept to the places and tasks of the workshop. What is already there stays as it is; only missing places and tasks are added.
export function alsProjekt(karte, alt = null) {
  const orte = (alt?.orte ?? []).map((o) => ({ ...o })),
    gibt = new Map(orte.map((o) => [o.id, o])),
    ortVon = (id) => gibt.get(id) ?? orte.find((o) => Array.isArray(o.themen) && o.themen.includes(id)),
    regeln = new Map(),
    von = new Map(karte.punkte.map((p) => [p.id, p]));
  for (const t of karte.punkte.filter((p) => p.art === 'thema' && p.bauen)) {
    let o = ortVon(t.id);
    if (!o) {
      if (orte.length >= 9) continue;
      o = { id: t.id, name: kurz(t.titel, 24), art: t.bereich ?? 'sonst', satz: kurz(t.satz, 110), verbunden: [] };
      orte.push(o);
      gibt.set(o.id, o);
    }
    const da = new Set((o.aufgaben ?? []).map((a) => a.id));
    o.aufgaben = [
      ...(o.aufgaben ?? []),
      ...karte.punkte
        .filter((p) => p.thema === t.id && p.art === 'idee' && !p.vorschlag && p.stand !== 'gebaut' && !da.has(p.id))
        .map((p) => ({ id: p.id, titel: kurz(p.titel, 30), satz: kurz(p.satz, 110) })),
    ];
    if (!regeln.has(o)) regeln.set(o, []);
    regeln
      .get(o)
      .push(
        ...karte.punkte
          .filter((p) => p.thema === t.id && p.art === 'entscheidung' && !p.vorschlag)
          .map((p) => kurz(p.satz ? p.titel + ': ' + p.satz : p.titel, 150)),
      );
  }
  // a single idea that the visitor laid into the workshop himself: the task at the place of its subject gets `dran`. Taken out again, only what the laying had brought goes away.
  for (const p of karte.punkte) {
    if (p.dran === undefined || p.art !== 'idee') continue;
    let o = ortVon(p.thema);
    const t = von.get(p.thema);
    if (!o && p.dran && t && orte.length < 9) {
      o = { id: t.id, name: kurz(t.titel, 24), art: t.bereich ?? 'sonst', satz: kurz(t.satz, 110), verbunden: [], aufgaben: [] };
      orte.push(o);
      gibt.set(o.id, o);
    }
    if (!o) continue;
    const l = (o.aufgaben ?? []).map((a) => ({ ...a })),
      i = l.findIndex((a) => a.id === p.id);
    if (p.dran) {
      if (i < 0) l.push({ id: p.id, titel: kurz(p.titel, 30), satz: kurz(p.satz, 110), dran: p.dran, ausGriff: true });
      else l[i].dran = p.dran;
    } else if (i >= 0) {
      if (l[i].ausGriff) l.splice(i, 1);
      else delete l[i].dran;
    }
    o.aufgaben = l;
  }
  // several subjects may belong to one place. ausKarte remembers which rules came from the map, so that those written by hand stay and changed ones do not pile up
  for (const [o, l] of regeln) {
    const war = new Set(o.ausKarte ?? []),
      neu = [...new Set(l)];
    o.regeln = [...new Set([...(o.regeln ?? []).filter((x) => !war.has(x)), ...neu])];
    o.ausKarte = neu;
  }
  for (const w of karte.wege) {
    const a = ortVon(von.get(w.von)?.thema),
      b = ortVon(von.get(w.nach)?.thema);
    if (a && b && a !== b && w.wie !== 'widerspricht') {
      a.verbunden ??= [];
      if (!a.verbunden.includes(b.id) && !b.verbunden?.includes(a.id)) a.verbunden.push(b.id);
    }
  }
  return { ...(alt ?? {}), app: alt?.app ?? karte.app, orte };
}

// ---- the map as text, for whoever writes the next line
export function alsText(k) {
  const n = new Map(k.punkte.map((p) => [p.id, p])),
    z = [`# ${k.app}`, n.get('kern').satz].filter(Boolean),
    zeig = (p, t) => {
      z.push(
        `${'  '.repeat(t)}- ${p.titel} [${p.art}${p.vorschlag ? ', Vorschlag' : ''}${p.stand !== 'offen' ? ', ' + p.stand : ''}${p.art !== 'thema' ? `, ausgearbeitet ${p.ausbau.hat}/${p.ausbau.von}` : ''}${p.pruefung?.ist === 'fraglich' ? ', FRAGLICH' : ''}${p.reife ? `, ${p.reife.klar} von ${p.reife.punkte} geklärt${p.reife.reif ? ', reif' : ''}` : ''}${p.fertig ? ', abgearbeitet' : ''}${p.dran ? ', vom Gast in die Werkstatt gelegt' : ''}]${p.satz ? ': ' + p.satz : ''}${p.schritt && !p.fertig ? ' Nächster Schritt: ' + p.schritt : ''}`,
      );
      if (t < 12) for (const c of k.punkte) if (c.zu === p.id) zeig(c, t + 1);
    };
  for (const p of k.punkte) if (p.zu === 'kern') zeig(p, 0);
  const o = k.punkte.filter((p) => p.pruefung?.ist === 'offen'),
    f = k.punkte.filter((p) => p.pruefung?.ist === 'fraglich');
  if (o.length)
    z.push(
      '',
      'Noch gegenzuprüfen: Passt der Punkt noch, seit sich der andere geändert hat?',
      ...o.map((p) => `- ${p.titel} (wegen ${n.get(p.pruefung.durch)?.titel ?? '?'})`),
    );
  if (f.length) z.push('', 'Fraglich geworden', ...f.map((p) => `- ${p.titel}: ${p.pruefung.weil}`));
  if (k.wege.length)
    z.push(
      '',
      'Verbindungen',
      ...k.wege.map(
        (w) => `- ${n.get(w.von).titel} ${w.wie} ${n.get(w.nach).titel}${w.weil ? ', weil ' + w.weil : ''} (Gewicht ${w.haengt} von 3)`,
      ),
    );
  const duenn = k.punkte.filter((p) => p.art !== 'kern' && !p.fertig && !p.text && !p.warum);
  if (duenn.length) z.push('', 'Nur ein Satz, aus der Nähe steht dort noch nichts: ' + duenn.map((p) => p.titel).join(', '));
  if (k.hinweise.length) z.push('', 'Hinweise', ...k.hinweise.map((h) => '- ' + h));
  return z.join('\n') + '\n';
}

const NAME = /^[\w-]{1,50}$/,
  zeilenVon = (p) => {
    const t = fs.readFileSync(p, 'utf8');
    return t.length > 2e6 ? [] : t.split(/\r?\n/);
  };
export function liesKarte(hier) {
  const d = join(hier, 'konzept'),
    zeit = (p) => {
      try {
        return fs.statSync(p).mtimeMs;
      } catch {
        return 0;
      }
    };
  let l = [],
    app = null;
  try {
    app = JSON.parse(fs.readFileSync(join(hier, 'stufe.json'), 'utf8').replace(/^\uFEFF/, ''))?.app + '.jsonl';
  } catch {}
  try {
    l = fs
      .readdirSync(d)
      .filter((f) => f.endsWith('.jsonl') && NAME.test(f.slice(0, -6)))
      .map((f) => ({ f, t: Math.max(zeit(join(d, f)), zeit(join(hier, 'projekte', f.slice(0, -1)))) }))
      .sort((a, b) => (b.f === app) - (a.f === app) || b.t - a.t);
  } catch {}
  if (!l.length) return null;
  try {
    return falte(zeilenVon(join(d, l[0].f)), l[0].f.slice(0, -6));
  } catch (e) {
    console.error('Konzept', e.message);
    return null;
  }
} // the app that stufe.json names, otherwise the one whose map or places were touched last: the same choice as in werkstatt.mjs
const haenge = (hier, name, v) => {
  const p = join(hier, 'konzept', name + '.jsonl');
  let vor = '';
  try {
    const s = fs.statSync(p).size;
    if (s) {
      const h = fs.openSync(p, 'r'),
        b = Buffer.alloc(1);
      fs.readSync(h, b, 0, 1, s - 1);
      fs.closeSync(h);
      if (b[0] !== 10) vor = '\n';
    }
  } catch {}
  fs.appendFileSync(p, vor + v.map((x) => JSON.stringify(x)).join('\n') + '\n');
};

// ---- For the workshop: after the visitor has chosen, the decision writes itself into the map. All lines or none; every point that is named must exist or come earlier in the same list.
// Not allowed here is what only his own word may do (bauen, in die Werkstatt legen, hinfliegen) and what says that something is built.
// quelle = the question it comes from: the same one is never written twice. probe = only look: what would have to be checked again? Write a question only when its probe is ok.
// Gives { ok, fehler, geschrieben, neu: [ids], zuPruefen: [ids], fraglich: [ids] }.
const ERLAUBT = {
  punkt: ['art', 'zu', 'titel', 'satz', 'text', 'warum', 'schritt', 'bereich', 'haengt', 'vorschlag'],
  weg: ['wie', 'weil', 'haengt'],
  loese: [],
  stand: ['ist'],
  geprueft: ['ergebnis', 'durch', 'weil'],
  weg_damit: [],
};
export function trage(hier, karte, schritte, { quelle = null, probe = false } = {}) {
  const fehler = [],
    aus = { ok: false, fehler, geschrieben: 0, neu: [], zuPruefen: [], fraglich: [] },
    p = NAME.test(karte ?? '') ? join(hier, 'konzept', karte + '.jsonl') : null;
  let alt;
  if (!p) {
    fehler.push('Name der Karte ungültig');
    return aus;
  }
  try {
    alt = zeilenVon(p);
  } catch {
    fehler.push('Diese Karte gibt es nicht');
    return aus;
  }
  if (!alt.length) {
    fehler.push('Die Karte ist zu groß');
    return aus;
  }
  if (!Array.isArray(schritte) || !schritte.length || schritte.length > 24) {
    fehler.push('1 bis 24 Schritte');
    return aus;
  }
  if (quelle !== null && !/^[\w-]{1,80}$/.test(quelle)) {
    fehler.push('quelle ungültig');
    return aus;
  }
  if (
    quelle &&
    alt.some((z) => {
      try {
        return JSON.parse(z).quelle === quelle;
      } catch {
        return false;
      }
    })
  ) {
    fehler.push('Steht schon in der Karte');
    aus.schon = true;
    return aus;
  }
  const vor = falte(alt, karte),
    namen = new Set(['kern', kennung(vor.app)]);
  for (const x of vor.punkte) {
    namen.add(x.id);
    namen.add(kennung(x.titel));
  }
  for (const z of alt)
    try {
      const v = JSON.parse(z);
      if (v.eins) namen.add(kennung(v.eins[1]));
    } catch {}
  const gibt = (s) => typeof s === 'string' && namen.has(kennung(s)),
    l = [];
  schritte.forEach((v, i) => {
    const sag = (m) => fehler.push(`Schritt ${i + 1}: ${m}`),
      tat = v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(ERLAUBT).filter((k) => v[k] !== undefined) : [];
    if (tat.length !== 1) return sag('genau eines von ' + Object.keys(ERLAUBT).join(', '));
    const [k] = tat,
      w = v[k],
      fremd = Object.keys(v).filter((x) => x !== k && !ERLAUBT[k].includes(x));
    if (fremd.length) return sag('nicht erlaubt: ' + fremd.join(', '));
    for (const x of ERLAUBT[k])
      if (v[x] !== undefined && !['haengt', 'vorschlag'].includes(x) && (typeof v[x] !== 'string' || v[x].length > 700))
        return sag(`${x} muss ein Text sein`);
    if (k === 'weg' || k === 'loese') {
      if (!Array.isArray(w) || w.length !== 2 || !w.every(gibt) || kennung(w[0]) === kennung(w[1])) return sag('zwei vorhandene Punkte');
      if (k === 'weg' && (!WIE.includes(v.wie) || !v.weil?.trim())) return sag('wie (' + WIE.join(', ') + ') und weil');
    } else if (k === 'punkt') {
      if (typeof w !== 'string' || !kennung(w)) return sag('Titel fehlt');
      if (v.zu !== undefined && !gibt(v.zu)) return sag(`„${v.zu}“ gibt es nicht`);
      if (v.art !== undefined && !ARTEN.includes(v.art)) return sag('Art unbekannt');
      if (!gibt(w) && ((v.zu === undefined && v.art !== 'thema') || !v.satz)) return sag('ein neuer Punkt braucht zu und satz');
      namen.add(kennung(w));
    } else {
      if (!gibt(w)) return sag(`„${w}“ gibt es nicht`);
      if (kennung(w) === 'kern' || kennung(w) === kennung(vor.app)) return sag('nicht am Kern');
      if (k === 'stand' && !['entschieden', 'offen'].includes(v.ist)) return sag('ist: entschieden oder offen');
      if (k === 'geprueft' && (!['passt', 'fraglich'].includes(v.ergebnis) || !v.weil?.trim() || (v.durch !== undefined && !gibt(v.durch))))
        return sag('ergebnis (passt, fraglich) und weil');
      if (k === 'weg_damit') namen.delete(kennung(w));
    }
    l.push({ ...v, ...(quelle ? { quelle } : {}) });
  });
  if (fehler.length) return aus;
  const nach = falte([...alt, ...l], karte),
    war = new Map(vor.punkte.map((x) => [x.id, x.pruefung?.ist]));
  {
    const neu = nach.hinweise.filter((h) => !vor.hinweise.includes(h));
    if (neu.length) {
      fehler.push(...neu);
      return aus;
    }
  }
  aus.neu = nach.punkte.filter((x) => !war.has(x.id)).map((x) => x.id);
  for (const [feld, ist] of [
    ['zuPruefen', 'offen'],
    ['fraglich', 'fraglich'],
  ])
    aus[feld] = nach.punkte.filter((x) => x.pruefung?.ist === ist && war.get(x.id) !== ist).map((x) => x.id);
  if (!probe) {
    haenge(hier, karte, l);
    aus.geschrieben = l.length;
  }
  aus.ok = true;
  return aus;
}

export function konzept(hier) {
  const d = join(hier, 'konzept'),
    ein = join(d, 'eingang');
  fs.mkdirSync(ein, { recursive: true });
  fs.mkdirSync(join(d, 'eingang-alt'), { recursive: true });
  const hoerer = new Set();
  let steht = 'null',
    gelesen = '';
  // whoever can only write whole files puts {"karte":"name","schritte":[…]} into konzept/eingang; it is taken over in the order of arrival
  const nimmEin = () => {
    let l = [];
    try {
      l = fs
        .readdirSync(ein)
        .filter((f) => /^[\w.-]+\.json$/.test(f))
        .map((f) => ({ f, t: fs.statSync(join(ein, f)).mtimeMs }))
        .filter((x) => Date.now() - x.t > 80)
        .sort((a, b) => a.t - b.t || (a.f < b.f ? -1 : 1));
    } catch {}
    for (const { f } of l)
      try {
        const v = JSON.parse(fs.readFileSync(join(ein, f), 'utf8').replace(/^\uFEFF/, ''));
        const n = NAME.test(v.karte) ? v.karte : liesKarte(hier)?.id;
        if (!n || !Array.isArray(v.schritte)) throw new Error('karte oder schritte fehlt');
        fs.renameSync(join(ein, f), join(d, 'eingang-alt', Date.now() + '-' + f));
        haenge(hier, n, v.schritte);
      } catch (e) {
        if (fs.existsSync(join(ein, f)) && Date.now() - fs.statSync(join(ein, f)).mtimeMs > 5000) {
          console.error('Konzept', f, e.message);
          try {
            fs.renameSync(join(ein, f), join(d, 'eingang-alt', 'fehler-' + f));
          } catch {}
        }
      }
  };
  const schau = () => {
    nimmEin();
    const k = liesKarte(hier),
      n = JSON.stringify(k);
    if (n === gelesen) return;
    gelesen = steht = n;
    if (k) {
      try {
        fs.writeFileSync(join(d, k.id + '.lies.md'), alsText(k));
      } catch {}
      if (k.punkte.some((p) => p.bauen || p.dran !== undefined))
        try {
          const p = join(hier, 'projekte', k.id + '.json');
          let alt = null;
          try {
            alt = JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
          } catch (e) {
            if (e.code !== 'ENOENT') throw e;
          }
          const neu = alsProjekt(k, alt);
          if (JSON.stringify(neu) !== JSON.stringify(alt)) {
            fs.mkdirSync(join(hier, 'projekte'), { recursive: true });
            fs.writeFileSync(p + '.neu', JSON.stringify(neu, null, 1));
            fs.renameSync(p + '.neu', p);
          }
        } catch (e) {
          console.error('Konzept zu Projekt', e.message);
        }
    }
    for (const r of hoerer) r.write(`event: konzept\ndata: ${steht}\n\n`);
  };
  let warte = null;
  for (const o of [d, ein])
    try {
      fs.watch(o, (_, f) => {
        if (f?.endsWith('.lies.md')) return;
        clearTimeout(warte);
        warte = setTimeout(schau, 130);
      }).on('error', () => {});
    } catch {}
  setInterval(schau, 3000).unref();
  schau();
  const sende = (r, c, x) => {
    r.writeHead(c, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    r.end(JSON.stringify(x));
  };
  return (weg, q, r) => {
    if (weg === '/konzept' && q.method === 'GET') {
      r.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
      r.write(`event: konzept\ndata: ${steht}\n\n`);
      hoerer.add(r);
      q.on('close', () => hoerer.delete(r));
      return true;
    }
    if (weg === '/konzept' && q.method === 'POST') {
      if (q.headers.origin && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(q.headers.origin)) {
        sende(r, 403, {});
        return true;
      }
      let t = '';
      q.on('data', (x) => {
        t += x;
        if (t.length > 16384) q.destroy();
      });
      q.on('end', () => {
        let v;
        try {
          v = JSON.parse(t);
        } catch {
          return sende(r, 400, {});
        }
        const k = liesKarte(hier);
        if (!k) return sende(r, 404, {});
        const gibt = (id) => k.punkte.some((p) => p.id === id);
        // from inside the room only two things come: The visitor put a point somewhere else, and which point he is at (so that „das hier“ has a meaning in the conversation)
        // (mit = what hangs below it and came along; ort null = back to the place the map itself gives)
        const ortGut = (o) => o === null || (Array.isArray(o) && o.length === 3 && o.every(Number.isFinite));
        if (gibt(v?.platz) && ortGut(v.ort)) {
          const mit = (Array.isArray(v.mit) ? v.mit : []).filter((x) => Array.isArray(x) && gibt(x[0]) && ortGut(x[1])).slice(0, 60);
          haenge(
            hier,
            k.id,
            [[v.platz, v.ort], ...mit].map(([platz, ort]) => ({ platz, ort })),
          );
          sende(r, 200, {});
          return schau();
        }
        // two points laid on one another: a link by hand, still without its reason. The same again takes it away, but only such a one.
        if (Array.isArray(v?.verknuepfe) && v.verknuepfe.length === 2 && v.verknuepfe.every(gibt) && v.verknuepfe[0] !== v.verknuepfe[1]) {
          haenge(hier, k.id, [v.an === false ? { loese: v.verknuepfe } : { weg: v.verknuepfe, wie: 'passt', durch: 'Hand im Raum' }]);
          sende(r, 200, {});
          return schau();
        }
        if (gibt(v?.dran) && k.punkte.find((p) => p.id === v.dran).art === 'idee') {
          haenge(hier, k.id, [{ dran: v.dran, ist: v.an !== false, um: new Date().toISOString() }]);
          sende(r, 200, {});
          return schau();
        }
        if (v && 'blick' in v && (v.blick === null || gibt(v.blick))) {
          const p = k.punkte.find((x) => x.id === v.blick);
          try {
            fs.writeFileSync(
              join(d, 'blick.txt'),
              p ? `Gast ist bei: ${p.titel} (${p.art}), Karte ${k.app}, seit ${new Date().toISOString()}\n` : 'Gast ist bei keinem Punkt\n',
            );
          } catch {}
          return sende(r, 200, {});
        }
        sende(r, 400, {});
      });
      return true;
    }
    return false;
  };
}

// ---- from the command line
if (process.argv[1] && import.meta.filename === fs.realpathSync(process.argv[1])) {
  const [name, tat, ...rest] = process.argv.slice(2),
    hier = import.meta.dirname,
    frei = [],
    o = {};
  for (let i = 0; i < rest.length; i++)
    if (rest[i].startsWith('--')) {
      const k = rest[i].slice(2);
      o[k] = rest[i + 1] === undefined || rest[i + 1].startsWith('--') ? true : rest[++i];
    } else frei.push(rest[i]);
  if (!NAME.test(name ?? '')) {
    console.log(
      'node konzept.mjs <karte> app|thema|idee|frage|entscheidung|huerde "Titel" [--zu "Punkt"] [--satz "…"] [--text "…"] [--warum "…"] [--schritt "…"] [--vorschlag]\nnode konzept.mjs <karte> weg "A" braucht|passt|widerspricht "B" --weil "…" [--haengt 1|2|3]\nnode konzept.mjs <karte> passt-noch|fraglich "Punkt" [--durch "Punkt"] --weil "…"\nnode konzept.mjs <karte> entschieden|offen|fertig|hier|zeig|baue|werkstatt|platz-frei|weg-damit "Punkt"\nnode konzept.mjs <karte> ansicht bogen|tafel\nnode konzept.mjs <karte> eins "bleibt" "geht darin auf"\nnode konzept.mjs <karte>',
    );
    process.exit(1);
  }
  fs.mkdirSync(join(hier, 'konzept'), { recursive: true });
  const p = join(hier, 'konzept', name + '.jsonl'),
    t = frei[0];
  let v = null;
  if (tat === 'app') v = { app: t, satz: o.satz, text: o.text };
  else if (ARTEN.includes(tat))
    v = {
      punkt: t,
      art: tat,
      zu: o.zu,
      satz: o.satz,
      text: o.text,
      warum: o.warum,
      schritt: o.schritt,
      bereich: o.bereich,
      vorschlag: o.vorschlag === true || undefined,
    };
  else if (tat === 'weg') v = { weg: [t, frei[2]], wie: frei[1], weil: o.weil, haengt: Number(o.haengt) || undefined };
  else if (['passt-noch', 'fraglich'].includes(tat))
    v = { geprueft: t, ergebnis: tat === 'fraglich' ? 'fraglich' : 'passt', durch: o.durch, weil: o.weil };
  else if (tat === 'staerke') v = { staerke: t };
  else if (tat === 'ansicht') v = { ansicht: t };
  else if (['entschieden', 'offen', 'gebaut'].includes(tat)) v = { stand: t, ist: tat };
  else if (tat === 'werkstatt') v = { dran: t, um: new Date().toISOString() };
  else if (tat === 'platz-frei') v = { platz: t, ort: null };
  else if (tat === 'fertig') v = { stand: t, ist: 'gebaut' };
  else if (tat === 'eins') v = { eins: [t, frei[1]] };
  else if (tat === 'weg-damit') v = { weg_damit: t };
  else if (['hier', 'zeig', 'baue'].includes(tat)) v = { [tat]: t };
  else if (tat) {
    console.error('Unbekannt: ' + tat);
    process.exit(1);
  }
  if (v) {
    if (t === undefined) {
      console.error('Der Titel fehlt');
      process.exit(1);
    }
    haenge(hier, name, [v]);
  }
  console.log(fs.existsSync(p) ? alsText(falte(zeilenVon(p), name)) : 'Diese Karte ist noch leer.');
}
