// The workshop, on the side of the little server. Two folders carry everything, so that any Claude that can write a file can ask:
//   fragen/<id>.json     a question to the visitor with two to four options   (written by Claude)
//   antworten/<id>.json  what the visitor chose                               (written here, or by Claude when the visitor said it aloud)
//   projekte/<app>.json  the areas of the app the visitor works on: every area is a place in the room   (written by Claude after reading the project)
//   stufe.json           { "stufe": "konzept" | "entwickeln" }: which of the two stages the room shows   (written here, or by Claude when the visitor said it aloud)
// A place may hold `aufgaben`: planned and not begun. A file in stand/ that names one of them as `aufgabe` has begun it.
// A question, a piece of work: both may carry `ort`, the id of the place they belong to. The state of a place is never written down, it follows from them.
// Pictures that belong to a question or a result lie in fragen/bilder. It is for choices only: no permission for a tool and nothing that cannot be undone goes this way.
import fs from 'node:fs';
import { join } from 'node:path';
import * as tuer from './tuer.mjs';
const { lese } = tuer;
import { fuerRaum, auftragVon, melde, hoertZu } from './runde.mjs';
const kurz = (s, n) =>
    String(s ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, n),
  NAME = /^[\w-]{1,60}$/,
  BILD = /^[\w-]{1,60}\.(jpg|png|webp)$/,
  ART = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const STUNDE = 3600000,
  FRAGE_GILT = 12 * STUNDE,
  STAND_GILT = { arbeitet: STUNDE / 5, fertig: 24 * STUNDE, braucht: 12 * STUNDE }; // a finished piece of work stays on the bench for a day
const zeit = (p) => fs.statSync(p, { throwIfNoEntry: false })?.mtimeMs,
  namen = (d) => {
    try {
      return fs.readdirSync(d).filter((f) => f.endsWith('.json') && NAME.test(f.slice(0, -5)));
    } catch {
      return [];
    }
  };
const lies = (p) => {
  try {
    return fs.statSync(p).size > 16384 ? null : lese(fs.readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
};
const schreibe = (p, d) => {
  fs.writeFileSync(p + '.neu', JSON.stringify(d, null, 1));
  fs.renameSync(p + '.neu', p);
}; // whoever waits for the file never reads half of it

// one slip in one file costs that file, not the whole workshop; said once in the window of the server
const gemeldet = new Set(),
  klage = (f, e) => {
    const t = `${f}: ${e.message}`;
    if (!gemeldet.has(t)) {
      gemeldet.add(t);
      console.error('Werkstatt', t);
    }
  };

export function liesFragen(hier, jetzt = Date.now()) {
  const aus = [];
  for (const f of namen(join(hier, 'fragen')))
    try {
      const id = f.slice(0, -5),
        p = join(hier, 'fragen', f),
        t = zeit(p),
        a = zeit(join(hier, 'antworten', f));
      if (!t || jetzt - t > FRAGE_GILT) continue;
      const beantwortet = a !== undefined && a >= t;
      if (beantwortet && jetzt - a > 15000) continue; // just answered: still told for a moment, so that the room can show which one it was
      const d = lies(p),
        v = Array.isArray(d?.varianten)
          ? d.varianten
              .slice(0, 4)
              .map((x) => (typeof x === 'string' ? { titel: x } : (x ?? {})))
              .map((x) => ({
                titel: kurz(x.titel, 34),
                satz: kurz(x.satz, 110),
                farbe: /^#[0-9a-f]{6}$/i.test(x.farbe) ? x.farbe : null,
                bild: BILD.test(x.bild) ? x.bild : null,
                folgen: (Array.isArray(x.folgen) ? x.folgen : [])
                  .slice(0, 4)
                  .map((f) => ({
                    id: NAME.test(f?.id ?? '') ? f.id : null,
                    was: kurz(f?.was, 28),
                    wie: ['leichter', 'schwerer', 'neu', 'faellt'].includes(f?.wie) ? f.wie : 'neu',
                    satz: kurz(f?.satz, 80),
                  }))
                  .filter((f) => f.id || f.was),
              }))
              .filter((x) => x.titel)
          : []; /* folgen = what this choice changes elsewhere: shown while the visitor points at it */
      if (!kurz(d?.frage, 110) || v.length < 2) continue;
      const wahl = beantwortet ? lies(join(hier, 'antworten', f))?.wahl : undefined;
      aus.push({
        id,
        frage: kurz(d.frage, 110),
        von: kurz(d.von, 30),
        ort: NAME.test(d.ort) ? d.ort : null,
        punkt: NAME.test(d.punkt) ? d.punkt : null,
        steht: d.steht === true,
        empfohlen: Number.isInteger(d.empfohlen) && d.empfohlen >= 0 && d.empfohlen < v.length ? d.empfohlen : -1,
        varianten: v,
        seit: Math.round(t),
        wahl: Number.isInteger(wahl) ? wahl : beantwortet ? -1 : null,
      });
    } catch (e) {
      klage('fragen/' + f, e);
    }
  return aus.sort((a, b) => a.seit - b.seit).slice(0, 5); // the oldest first, one after the other
}
// the same small files that already feed the lights around the being, with two more things: the real steps and the result
export function liesArbeiten(hier, jetzt = Date.now()) {
  const aus = [];
  for (const f of namen(join(hier, 'stand')))
    try {
      const p = join(hier, 'stand', f),
        t = zeit(p),
        d = lies(p);
      if (!d || !STAND_GILT[d.zustand] || !kurz(d.titel, 30) || jetzt - t > STAND_GILT[d.zustand]) continue;
      const s = Array.isArray(d.schritte)
          ? d.schritte
              .slice(0, 12)
              .map((x) => ({ was: kurz(x?.was ?? x, 48), fertig: x?.fertig === true }))
              .filter((x) => x.was)
          : [],
        e = d.ergebnis ?? {};
      aus.push({
        id: f.slice(0, -5),
        titel: kurz(d.titel, 30),
        was: kurz(d.was, 60),
        ort: NAME.test(d.ort) ? d.ort : null,
        aufgabe: NAME.test(d.aufgabe) ? d.aufgabe : null,
        zustand: d.zustand,
        schritte: s,
        ergebnis: d.ergebnis
          ? {
              satz: kurz(e.satz, 140),
              bild: BILD.test(e.bild) ? e.bild : null,
              adresse: /^https?:\/\/[^\s"'<>]{3,300}$/.test(e.adresse ?? '') ? e.adresse : null,
              geprueft: e.geprueft === true,
              offen: kurz(e.offen, 110),
            }
          : null,
        runde: d.zustand === 'fertig' ? fuerRaum(hier, f.slice(0, -5)) : null,
        seit: Math.round(t),
      });
    } catch (e) {
      klage('stand/' + f, e);
    }
  return aus.sort((a, b) => b.seit - a.seit).slice(0, 8);
}
// kinds of places: known ones get a look of their own, every other one is `sonst`
export const ARTEN = [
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
export function liesProjekt(hier, fragen, arbeiten) {
  const st = lies(join(hier, 'stufe.json')),
    app = st?.app + '.json';
  const alle = namen(join(hier, 'projekte'))
    .map((f) => ({
      f,
      t: Math.max(zeit(join(hier, 'projekte', f)) ?? 0, zeit(join(hier, 'konzept', f + 'l')) ?? 0),
      d: lies(join(hier, 'projekte', f)),
    }))
    .filter((x) => Array.isArray(x.d?.orte) && (!st?.raum || x.f === app))
    .sort((a, b) => (b.f === app) - (a.f === app) || b.t - a.t); // the app that stufe.json names, otherwise the one whose map or places were touched last: the same one the map of thoughts shows
  const x = alle[0];
  if (!x) return null;
  const da = new Set(),
    orte = [];
  for (const o of x.d.orte) {
    const id = kurz(o?.id, 40),
      name = kurz(o?.name, 24);
    if (!NAME.test(id) || !name || da.has(id) || orte.length >= 9) continue;
    da.add(id);
    orte.push({
      id,
      name,
      art: ARTEN.includes(o.art) ? o.art : 'sonst',
      satz: kurz(o.satz, 110),
      hier: kurz(o.hier, 110),
      verbunden: Array.isArray(o.verbunden) ? o.verbunden.map(String).filter((v) => v !== id) : [],
      themen: Array.isArray(o.themen)
        ? o.themen
            .map(String)
            .filter((t) => NAME.test(t))
            .slice(0, 9)
        : [],
    });
  }
  const begonnen = new Set(arbeiten.map((a) => a.aufgabe));
  for (const o of orte) {
    const roh = x.d.orte.find((q) => kurz(q?.id, 40) === o.id).aufgaben,
      schon = new Set();
    o.aufgaben = (Array.isArray(roh) ? roh : [])
      .map((a) => ({
        id: kurz(a?.id, 60),
        titel: kurz(a?.titel, 30),
        satz: kurz(a?.satz, 110),
        dran: !!a?.dran,
        auftrag: auftragVon(hier, kurz(a?.id, 60)),
      }))
      .filter((a) => NAME.test(a.id) && a.titel && !begonnen.has(a.id) && !schon.has(a.id) && schon.add(a.id))
      .sort((a, b) => b.dran - a.dran)
      .slice(0, 12);
    o.verbunden = o.verbunden.filter((v) => da.has(v));
    o.arbeiten = arbeiten.filter((a) => a.ort === o.id).map((a) => a.id);
    o.fragen = fragen.filter((f) => f.ort === o.id && f.wahl === null).map((f) => f.id);
    const z = arbeiten.filter((a) => a.ort === o.id).map((a) => a.zustand);
    o.stand =
      o.fragen.length || z.includes('braucht')
        ? 'braucht'
        : z.includes('arbeitet')
          ? 'arbeitet'
          : z.includes('fertig')
            ? 'fertig'
            : 'ruhig';
  }
  return { id: x.f.slice(0, -5), app: kurz(x.d.app, 40) || x.f.slice(0, -5), orte };
}
export const STUFEN = ['konzept', 'entwickeln'],
  liesStufe = (hier) => {
    const s = lies(join(hier, 'stufe.json'))?.stufe;
    return STUFEN.includes(s) ? s : 'entwickeln';
  };
// trage = writes steps of thinking into the map (konzept.mjs): a choice may bring its own along, then the map knows of the decision at once
export function werkstatt(hier, { trage = null } = {}) {
  for (const o of ['projekte', 'fragen', 'fragen/bilder', 'antworten', 'stand', 'runden']) fs.mkdirSync(join(hier, o), { recursive: true });
  const hoerer = new Set(),
    projekt = (f, a) => {
      try {
        return liesProjekt(hier, f, a);
      } catch (e) {
        klage('projekte', e);
        return null;
      }
    };
  let steht = '',
    brille = false;
  const jetzt = () => {
      const fragen = liesFragen(hier),
        arbeiten = liesArbeiten(hier);
      return JSON.stringify({ stufe: liesStufe(hier), projekt: projekt(fragen, arbeiten), fragen, arbeiten, hoert: hoertZu(hier) });
    },
    schau = () => {
      if (!hoerer.size) return;
      const n = jetzt();
      if (n === steht) return;
      steht = n;
      for (const r of hoerer) r.write(`event: werkstatt\ndata: ${n}\n\n`);
    };
  let warte = null;
  for (const o of ['projekte', 'fragen', 'antworten', 'stand', 'runden'])
    try {
      fs.watch(join(hier, o), () => {
        clearTimeout(warte);
        warte = setTimeout(schau, 120);
      }).on('error', () => {});
    } catch {}
  try {
    fs.watch(hier, (_, f) => {
      if (f === 'stufe.json' || f === 'eingang-gelesen.json') {
        clearTimeout(warte);
        warte = setTimeout(schau, 120);
      }
    }).on('error', () => {});
  } catch {}
  setInterval(schau, 3000).unref();
  const sende = (r, c, d) => {
    r.writeHead(c, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    r.end(JSON.stringify(d));
  };
  const nimm = (q, r, tu) => tuer.nimm(q, r, 4096, tu);
  // gast.json: where the visitor is in the room, what he looks at, what is open before him. Only here on his PC, always just the present, no diary. null = he took the headset off or closed the room
  let hierSeit = null,
    ortWar;
  const merke = (d) => {
    const o = d?.ort && NAME.test(d.ort.id) ? { id: d.ort.id, name: kurz(d.ort.name, 40) } : null,
      zeit = new Date().toISOString();
    if (!d) {
      try {
        schreibe(join(hier, 'gast.json'), { zeit, imRaum: false });
      } catch {}
      ortWar = undefined;
      return;
    }
    if ((o?.id ?? null) !== ortWar) {
      ortWar = o?.id ?? null;
      hierSeit = zeit;
    }
    try {
      schreibe(join(hier, 'gast.json'), {
        zeit,
        imRaum: true,
        ort: o,
        seit: hierSeit,
        reist: d.reist === true,
        stufe: STUFEN.includes(d.stufe) ? d.stufe : null,
        sieht: kurz(d.sieht, 80) || null,
        offen: kurz(d.offen, 120) || null,
        wartet: (Array.isArray(d.wartet) ? d.wartet : []).slice(0, 5).map((x) => kurz(x, 120)),
      });
    } catch (e) {
      console.error('Wo', e.message);
    }
  };
  const antworte = (weg, q, r) => {
    if (weg === '/werkstatt' && q.method === 'GET') {
      r.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
      steht = jetzt();
      r.write(`event: werkstatt\ndata: ${steht}\n\n`);
      hoerer.add(r);
      const puls = setInterval(() => r.write(': da\n\n'), 20000);
      q.on('close', () => {
        hoerer.delete(r);
        clearInterval(puls);
        if (!hoerer.size && brille) {
          brille = false;
          merke(null);
        }
      });
      return true;
    }
    if (weg === '/werkstatt/da' && q.method === 'GET') {
      sende(r, 200, { raum: hoerer.size > 0, brille });
      return true;
    } // is there anybody who could see a question?
    if (weg === '/werkstatt/da' && q.method === 'POST') {
      nimm(q, r, (d) => {
        const war = brille;
        brille = d.brille === true;
        if (war && !brille) merke(null);
        sende(r, 200, {});
      });
      return true;
    }
    if (weg === '/werkstatt/wo' && q.method === 'POST') {
      nimm(q, r, (d) => {
        merke(d);
        sende(r, 200, {});
      });
      return true;
    }
    if (weg === '/werkstatt/stufe' && q.method === 'POST') {
      nimm(q, r, (d) => {
        if (!STUFEN.includes(d.stufe)) return sende(r, 400, {});
        try {
          schreibe(join(hier, 'stufe.json'), { ...lies(join(hier, 'stufe.json')), stufe: d.stufe, zeit: new Date().toISOString() });
        } catch (e) {
          console.error('Stufe', e.message);
          return sende(r, 500, {});
        }
        sende(r, 200, {});
        schau();
      });
      return true;
    }
    if (weg === '/werkstatt/antwort' && q.method === 'POST') {
      nimm(q, r, (d) => {
        const f = liesFragen(hier).find((x) => x.id === d.id);
        if (!f || !Number.isInteger(d.wahl) || !f.varianten[d.wahl]) return sende(r, 404, {});
        if (f.wahl !== null) return sende(r, 409, { wahl: f.wahl });
        try {
          schreibe(join(hier, 'antworten', f.id + '.json'), {
            frage: f.frage,
            wahl: d.wahl,
            titel: f.varianten[d.wahl].titel,
            weg: ['hand', 'controller', 'maus'].includes(d.weg) ? d.weg : 'raum',
            zeit: new Date().toISOString(),
          });
        } catch (e) {
          console.error('Antwort', e.message);
          return sende(r, 500, {});
        }
        const roh = lies(join(hier, 'fragen', f.id + '.json')),
          v = roh?.varianten?.[d.wahl];
        let inKarte = false;
        if (trage && Array.isArray(v?.karte))
          try {
            const e = trage(hier, roh.karte ?? liesProjekt(hier, [], [])?.id, v.karte, { quelle: `${f.id}-${f.seit}`.slice(-80) });
            inKarte = e.ok;
            if (!e.ok) console.error('Karte', e.fehler.join(' · '));
          } catch (e) {
            console.error('Karte', e.message);
          }
        /* the choice brings its steps of thinking along: the map knows of it at once and shows what has to be checked again */ if (
          !f.id.startsWith('haken-')
        )
          melde(hier, { art: 'antwort', frage: f.id, text: f.frage, wahl: d.wahl, titel: f.varianten[d.wahl].titel, inKarte });
        sende(r, 200, {});
        schau();
      });
      return true;
    }
    const b = /^\/werkstatt\/bild\/(.+)$/.exec(weg);
    if (b && q.method === 'GET') {
      if (!BILD.test(b[1])) {
        sende(r, 404, {});
        return true;
      }
      fs.readFile(join(hier, 'fragen', 'bilder', b[1]), (e, d) => {
        if (e) return sende(r, 404, {});
        r.writeHead(200, { 'content-type': ART[b[1].split('.').pop()], 'cache-control': 'no-cache' });
        r.end(d);
      });
      return true;
    }
    return false;
  };
  return Object.assign(antworte, { schau });
}
