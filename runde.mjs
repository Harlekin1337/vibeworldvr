// The rounds of a piece of work, and the way back from the room to the AI.
// So far a result only hung there. Now the visitor answers it where he sees it: a mark on the very spot, one sentence to it, or "fine like this". The next round then hangs beside the last one.
//   runden/<work>.json     every round with its one to three versions, and what the visitor said to it    (written here)
//   eingang.jsonl          what came out of the room, one line each, only ever added to             (written by the server)
//   eingang-gelesen.json   up to which line an AI has read, so that the room can say truthfully whether anybody has it
// For the AI, in the folder of the room:
//   node runde.mjs warte [seconds]              waits until something comes out of the room, prints it, one JSON per line; code 3 = nothing came. This is what wakes an AI: run it in the background
//   node runde.mjs neu                          the same without waiting
//   node runde.mjs beginne <work> "Title" [--ort place] [--aufgabe task] [--was "…"]      it has begun: seen at its place at once
//   node runde.mjs zeig <work> <round.json>     { titel, ort?, aufgabe?, was, fassungen: [{ titel?, satz, bild | adresse, geprueft?, offen? }], zu?: [{ marke: 1, satz, x?, y?, fassung? }] }
//   node runde.mjs gesagt <work> <mark> "…"     the visitor said it in the conversation while his mark stood there
//   node runde.mjs stand <work>                 all rounds as text
import fs from 'node:fs';
import { join, extname, resolve } from 'node:path';
const kurz = (s, n) =>
    String(s ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, n),
  NAME = /^[\w-]{1,60}$/,
  BILD = /^[\w-]{1,60}\.(jpg|png|webp)$/,
  KENN = 'abc',
  schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
const lies = (p) => {
  try {
    return fs.statSync(p).size > 262144 ? null : JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
};
const schreibe = (p, d) => {
  fs.writeFileSync(p + '.neu', JSON.stringify(d, null, 1));
  fs.renameSync(p + '.neu', p);
};
const P = {
  runde: (h, a) => join(h, 'runden', a + '.json'),
  log: (h) => join(h, 'eingang.jsonl'),
  gelesen: (h) => join(h, 'eingang-gelesen.json'),
  ohr: (h) => join(h, 'eingang-ohr'),
  stand: (h, a) => join(h, 'stand', a + '.json'),
};
const eins = (x) => {
  const n = Number(x);
  return Number.isFinite(n) && n >= 0 && n <= 1 ? +n.toFixed(4) : null;
};

// ---- what came out of the room
let merker = { t: -1, g: -1, l: [] };
export function liesEingang(hier) {
  const s = fs.statSync(P.log(hier), { throwIfNoEntry: false });
  if (!s) return [];
  if (s.mtimeMs === merker.t && s.size === merker.g && merker.h === hier) return merker.l;
  const l = [];
  for (const z of fs.readFileSync(P.log(hier), 'utf8').split('\n'))
    if (z.trim())
      try {
        l.push(JSON.parse(z));
      } catch {}
  merker = { t: s.mtimeMs, g: s.size, h: hier, l };
  return l;
}
const gelesenBis = (hier) => lies(P.gelesen(hier))?.nr ?? 0;
export const melde = (hier, d) => {
  const l = liesEingang(hier),
    e = { nr: (l.at(-1)?.nr ?? 0) + 1, zeit: new Date().toISOString(), ...d };
  fs.appendFileSync(P.log(hier), JSON.stringify(e) + '\n');
  return e;
};
// is an AI listening right now? The waiting command touches a file every few seconds. Without it the room says that nobody listens, instead of promising something
export const hoertZu = (hier, jetzt = Date.now()) => jetzt - (fs.statSync(P.ohr(hier), { throwIfNoEntry: false })?.mtimeMs ?? 0) < 15000;

// ---- the rounds
export const liesRunden = (hier, arbeit) => {
  const d = lies(P.runde(hier, arbeit));
  return Array.isArray(d?.runden) ? d : null;
};
const marken = (l) =>
  (Array.isArray(l) ? l : [])
    .slice(0, 4)
    .map((m, i) => ({
      nr: i + 1,
      fassung: KENN.includes(m?.fassung) && m.fassung ? m.fassung : 'a',
      x: eins(m?.x),
      y: eins(m?.y),
      text: kurz(m?.text, 160),
    }))
    .filter((m) => m.x !== null && m.y !== null);
// what the room needs of it: the last round, the one before with the marks that led to this one, and how far the answer has come
export function fuerRaum(hier, arbeit) {
  const d = liesRunden(hier, arbeit),
    n = d?.runden.length;
  if (!n) return null;
  const r = d.runden[n - 1],
    v = d.runden[n - 2],
    f = (x) => ({
      kenn: x.kenn,
      titel: x.titel,
      satz: x.satz,
      bild: x.bild,
      adresse: x.adresse,
      form: x.form ?? null,
      geprueft: x.geprueft,
      offen: x.offen,
    });
  const weg = r.rueck
    ? { urteil: r.rueck.urteil, wahl: r.rueck.wahl ?? null, marken: r.rueck.marken, gelesen: r.rueck.nr <= gelesenBis(hier) }
    : null;
  return {
    nr: r.nr,
    was: r.was,
    fassungen: r.fassungen.map(f),
    zu: r.zu ?? [],
    entwurf: r.entwurf ?? [],
    rueck: weg,
    vorher: v
      ? { nr: v.nr, fassung: f(v.fassungen.find((x) => x.kenn === v.rueck?.wahl) ?? v.fassungen[0]), marken: v.rueck?.marken ?? [] }
      : null,
  };
}
// a task that the visitor has given from the room, as long as nobody has begun it: null | 'offen' | 'gelesen'
export const auftragVon = (hier, id) => {
  const a = liesEingang(hier).findLast((e) => e.art === 'auftrag' && e.aufgabe === id);
  return a && Date.now() - Date.parse(a.zeit) < 86400000 ? (a.nr <= gelesenBis(hier) ? 'gelesen' : 'offen') : null;
};

const MASS = {
  jpg: (b) => {
    for (let i = 2; i < b.length - 9;) {
      if (b[i] !== 255) {
        i++;
        continue;
      }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
    return null;
  },
  png: (b) => (b.toString('latin1', 1, 4) === 'PNG' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null),
  webp: (b) =>
    b.toString('latin1', 12, 16) === 'VP8X'
      ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]
      : b.toString('latin1', 12, 16) === 'VP8 '
        ? [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383]
        : null,
};
// a new round. The pictures are copied under a name of their own, so that an older round never changes afterwards
export async function zeig(hier, arbeit, r, knips = null) {
  if (!NAME.test(arbeit)) throw new Error('Name der Arbeit: nur Buchstaben, Ziffern, - und _');
  const bilder = join(hier, 'fragen', 'bilder');
  for (const o of ['runden', 'stand']) fs.mkdirSync(join(hier, o), { recursive: true });
  fs.mkdirSync(bilder, { recursive: true });
  const d = liesRunden(hier, arbeit) ?? { arbeit, runden: [] },
    nr = (d.runden.at(-1)?.nr ?? 0) + 1,
    roh = (Array.isArray(r.fassungen) ? r.fassungen : [r]).slice(0, 3),
    fassungen = [];
  for (const [i, x] of roh.entries()) {
    const kenn = KENN[i],
      adresse = /^https?:\/\/[^\s"'<>]{3,300}$/.test(x.adresse ?? '') ? x.adresse : null;
    let bild = null,
      form = null;
    let quelle = x.bild ? (BILD.test(x.bild) && fs.existsSync(join(bilder, x.bild)) ? join(bilder, x.bild) : resolve(x.bild)) : null;
    if (!quelle && adresse && knips) {
      quelle = join(bilder, `${arbeit.slice(0, 44)}-r${nr}${kenn}.jpg`);
      await knips(hier, adresse, quelle);
    }
    if (quelle) {
      const art = extname(quelle).slice(1).toLowerCase().replace('jpeg', 'jpg');
      if (!MASS[art]) throw new Error('Bild: nur jpg, png oder webp');
      bild = `${arbeit.slice(0, 44)}-r${nr}${kenn}.${art}`;
      if (quelle !== join(bilder, bild)) fs.copyFileSync(quelle, join(bilder, bild));
      const m = MASS[art](fs.readFileSync(join(bilder, bild)));
      form = m && m[1] ? +(m[0] / m[1]).toFixed(3) : null;
    }
    if (!bild && !adresse) throw new Error('Jede Fassung braucht bild oder adresse');
    fassungen.push({
      kenn,
      titel: kurz(x.titel, 34),
      satz: kurz(x.satz, 140),
      bild,
      form,
      adresse,
      geprueft: x.geprueft === true,
      offen: kurz(x.offen, 110),
    });
  }
  // zu = the answer to each mark of the round before: what was done about it, and where in the new picture one sees it. Without a place it stands where the mark was
  const alte = d.runden.at(-1)?.rueck?.marken ?? [],
    zu = (Array.isArray(r.zu) ? r.zu : [])
      .map((z) => {
        const m = alte.find((m) => m.nr === z.marke);
        return m && kurz(z.satz, 90)
          ? {
              marke: m.nr,
              satz: kurz(z.satz, 90),
              fassung: fassungen.some((f) => f.kenn === z.fassung) ? z.fassung : 'a',
              x: eins(z.x) ?? m.x,
              y: eins(z.y) ?? m.y,
            }
          : null;
      })
      .filter(Boolean),
    fehlt = alte.filter((m) => !zu.some((z) => z.marke === m.nr));
  d.titel = kurz(r.titel ?? d.titel ?? arbeit, 30);
  d.runden.push({ nr, zeit: new Date().toISOString(), was: kurz(r.was, 140), fassungen, zu });
  schreibe(P.runde(hier, arbeit), d);
  const alt = lies(P.stand(hier, arbeit)) ?? {},
    e = fassungen[0];
  schreibe(P.stand(hier, arbeit), {
    ...alt,
    titel: d.titel,
    zustand: 'fertig',
    was: kurz(r.was, 60),
    ...(r.ort ? { ort: r.ort } : {}),
    ...(r.aufgabe ? { aufgabe: r.aufgabe } : {}),
    ergebnis: {
      satz: e.satz || kurz(r.was, 140),
      bild: e.bild,
      adresse: e.bild ? null : e.adresse,
      geprueft: fassungen.every((f) => f.geprueft),
      offen: e.offen,
    },
  });
  return { nr, fehlt };
}

export function runde(hier, { trage = null, nachher = () => {} } = {}) {
  fs.mkdirSync(join(hier, 'runden'), { recursive: true });
  const sende = (r, c, d) => {
    r.writeHead(c, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    r.end(JSON.stringify(d));
  };
  return (weg, q, r) => {
    if (!weg.startsWith('/runde/') || q.method !== 'POST') return false;
    if (q.headers.origin && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(q.headers.origin)) {
      sende(r, 403, {});
      return true;
    }
    let t = '';
    q.on('data', (x) => {
      t += x;
      if (t.length > 8192) q.destroy();
    });
    q.on('end', () => {
      let v;
      try {
        v = JSON.parse(t) ?? {};
      } catch {
        return sende(r, 400, {});
      }
      try {
        if (weg === '/runde/los') {
          if (!NAME.test(v.aufgabe ?? '')) return sende(r, 400, {});
          if (!auftragVon(hier, v.aufgabe))
            melde(hier, {
              art: 'auftrag',
              aufgabe: v.aufgabe,
              titel: kurz(v.titel, 60),
              satz: kurz(v.satz, 110),
              ort: NAME.test(v.ort ?? '') ? v.ort : null,
            });
          sende(r, 200, { hoert: hoertZu(hier) });
          return nachher();
        }
        const d = NAME.test(v.arbeit ?? '') ? liesRunden(hier, v.arbeit) : null,
          l = d?.runden.at(-1);
        if (!l || l.nr !== v.nr) return sende(r, 404, {});
        if (weg === '/runde/entwurf') {
          if (l.rueck) return sende(r, 409, {});
          l.entwurf = marken(v.marken);
          schreibe(P.runde(hier, v.arbeit), d);
          sende(r, 200, {});
          return nachher();
        }
        if (weg === '/runde/zurueck') {
          if (l.rueck) return sende(r, 409, {});
          const m = marken(v.marken),
            wahl = l.fassungen.some((f) => f.kenn === v.wahl) ? v.wahl : null,
            urteil = m.length ? 'anders' : 'passt',
            f = l.fassungen.find((f) => f.kenn === wahl) ?? (l.fassungen.length === 1 ? l.fassungen[0] : null),
            s = lies(P.stand(hier, v.arbeit)) ?? {};
          const e = melde(hier, {
            art: 'rueckmeldung',
            arbeit: v.arbeit,
            titel: d.titel,
            runde: l.nr,
            urteil,
            wahl: f ? { kenn: f.kenn, titel: f.titel, bild: f.bild } : null,
            marken: m,
            ort: s.ort ?? null,
            aufgabe: s.aufgabe ?? null,
          });
          delete l.entwurf;
          l.rueck = { zeit: e.zeit, nr: e.nr, urteil, wahl, marken: m };
          schreibe(P.runde(hier, v.arbeit), d);
          sende(r, 200, { hoert: hoertZu(hier) });
          return nachher();
        }
        sende(r, 404, {});
      } catch (e) {
        console.error('Runde', e.message);
        sende(r, 500, {});
      }
    });
    return true;
  };
}

// ---- from the command line
if (process.argv[1] && import.meta.filename === fs.realpathSync(process.argv[1])) {
  const hier = import.meta.dirname,
    [tat, arbeit, ...rest] = process.argv.slice(2),
    frei = [],
    o = {};
  for (let i = 0; i < rest.length; i++)
    if (rest[i].startsWith('--')) o[rest[i].slice(2)] = rest[++i];
    else frei.push(rest[i]);
  const hole = () => {
    const ab = gelesenBis(hier),
      l = liesEingang(hier).filter((e) => e.nr > ab);
    if (!l.length) return false;
    for (const e of l) console.log(JSON.stringify(e));
    schreibe(P.gelesen(hier), { nr: l.at(-1).nr, zeit: new Date().toISOString() });
    return true;
  };
  if (tat === 'neu') {
    if (!hole()) console.log('Nichts Neues aus dem Raum');
  } else if (tat === 'warte') {
    const ende = Date.now() + Number(arbeit ?? 540) * 1000;
    let puls = 0;
    for (;;) {
      if (Date.now() - puls > 5000) {
        puls = Date.now();
        fs.writeFileSync(P.ohr(hier), '');
      }
      if (hole()) break;
      if (Date.now() > ende) process.exit(3);
      await schlaf(400);
    }
  } else if (tat === 'beginne' && NAME.test(arbeit ?? '') && frei[0]) {
    fs.mkdirSync(join(hier, 'stand'), { recursive: true });
    const alt = lies(P.stand(hier, arbeit)) ?? {};
    schreibe(P.stand(hier, arbeit), {
      titel: kurz(frei[0], 30),
      zustand: 'arbeitet',
      was: kurz(o.was ?? 'angefangen', 60),
      ...((o.ort ?? alt.ort) ? { ort: o.ort ?? alt.ort } : {}),
      ...((o.aufgabe ?? alt.aufgabe) ? { aufgabe: o.aufgabe ?? alt.aufgabe } : {}),
      schritte: [],
    });
  } else if (tat === 'zeig' && arbeit && frei[0]) {
    let knips = null;
    try {
      knips = (await import('./portal.mjs')).knips ?? null;
    } catch {}
    const { nr, fehlt } = await zeig(
      hier,
      arbeit,
      lies(resolve(frei[0])) ??
        (() => {
          throw new Error('Datei nicht lesbar: ' + frei[0]);
        })(),
      knips,
    );
    console.log(`Runde ${nr} hängt im Raum`);
    if (fehlt.length) console.log('Ohne Antwort geblieben: ' + fehlt.map((m) => `Marke ${m.nr} (${m.text || 'ohne Worte'})`).join(', '));
  } else if (tat === 'gesagt' && arbeit) {
    const d = liesRunden(hier, arbeit),
      l = d?.runden.at(-1),
      m = (l?.entwurf ?? l?.rueck?.marken)?.find((m) => m.nr === Number(frei[0]));
    if (!m) {
      console.error('Diese Marke gibt es nicht');
      process.exit(2);
    }
    m.text = kurz(frei[1], 160);
    schreibe(P.runde(hier, arbeit), d);
  } else if (tat === 'stand' && arbeit) {
    const d = liesRunden(hier, arbeit);
    if (!d) {
      console.log('Keine Runden');
      process.exit(0);
    }
    for (const r of d.runden) {
      console.log(`Runde ${r.nr}: ${r.was}`);
      for (const f of r.fassungen) console.log(`  ${f.kenn} ${f.titel} ${f.satz} [${f.bild ?? f.adresse}]`);
      const x = r.rueck;
      console.log(
        x
          ? `  the visitor: ${x.urteil === 'passt' ? 'passt so' : 'soll anders werden'}${x.wahl ? ', gewählt ' + x.wahl : ''}`
          : '  noch keine Rückmeldung',
      );
      for (const m of x?.marken ?? r.entwurf ?? [])
        console.log(
          `    ${m.nr}. in ${m.fassung} bei ${Math.round(m.x * 100)} % von links, ${Math.round(m.y * 100)} % von oben: ${m.text || '(noch ohne Worte)'}`,
        );
    }
  } else {
    console.error(
      fs
        .readFileSync(import.meta.filename, 'utf8')
        .split('\n')
        .filter((z) => z.startsWith('//   node'))
        .map((z) => z.slice(5))
        .join('\n'),
    );
    process.exit(2);
  }
}
