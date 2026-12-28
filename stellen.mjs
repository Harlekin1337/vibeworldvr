// Places in the sources of a room: where he pointed when he asked, what was answered there, and which sentences of a source an answer rests on. Only files, no server in here; quellen.mjs and raeume.mjs use it.
//   raeume/<id>/stellen.json          { nr, places: [{ id, source, page, box, text, by, at, asks: [{ nr, q, a, by }], for }] }
//   raeume/<id>/ein/<file>.text.txt   the words of a PDF, page by page, written by the room as soon as it has read the file. An AI reads this faster than the PDF, and it is what a quotation is checked against
import fs from 'node:fs';
import { join, basename } from 'node:path';
import { saetze } from './gespraech.mjs';
import { lese } from './tuer.mjs';
import { ausText, finde } from './public/kern/quellen-text.js';
const NAME = /^[\w-]{1,60}$/,
  HOECHST = 120,
  P = (h, id) => join(h, 'raeume', id, 'stellen.json');
export const TEXT = '.text.txt',
  putz = (s, n) => {
    const t = String(s ?? '')
      .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return t.length <= n ? t : t.slice(0, n - 1).trimEnd() + '…';
  };
const kasten = (b) =>
    Array.isArray(b) && b.length === 4 && b.every((x) => Number.isFinite(x) && x >= 0 && x <= 1) ? b.map((x) => +x.toFixed(4)) : null,
  seite = (n) => (Number.isInteger(n) && n > 0 && n <= 5000 ? n : 1);
export function lies(h, id) {
  try {
    const p = P(h, id);
    if (fs.statSync(p).size > 2e6) return { nr: 0, places: [] };
    const d = lese(fs.readFileSync(p, 'utf8'));
    return {
      nr: Number.isInteger(d?.nr) ? d.nr : 0,
      places: (Array.isArray(d?.places) ? d.places : [])
        .filter((x) => x && NAME.test(x.id ?? '') && NAME.test(x.source ?? ''))
        .slice(-HOECHST)
        .map((x) => ({
          id: x.id,
          source: x.source,
          page: seite(x.page),
          box: kasten(x.box),
          text: putz(x.text, 1200),
          by: putz(x.by, 40) || 'visitor',
          at: String(x.at ?? ''),
          asks: (Array.isArray(x.asks) ? x.asks : [])
            .filter((a) => Number.isInteger(a?.nr))
            .slice(-8)
            .map((a) => ({ nr: a.nr, q: putz(a.q, 600), a: a.a ? putz(a.a, 1200) : null, by: a.by ? putz(a.by, 40) : null })),
          ...(Number.isInteger(x.for) ? { for: x.for } : {}),
        })),
    };
  } catch {
    return { nr: 0, places: [] };
  }
}
const schreibe = (h, id, d) => {
  const p = P(h, id);
  fs.mkdirSync(join(p, '..'), { recursive: true });
  d.places = d.places.slice(-HOECHST);
  fs.writeFileSync(p + '.neu', JSON.stringify(d, null, 1));
  fs.renameSync(p + '.neu', p);
};

// a place he marks or asks about. The same paragraph is one place, however often he comes back to it
export function merke(h, r, wo, { ask = null } = {}) {
  const x = r.inputs.find((i) => i.id === wo?.source);
  if (!x) return null;
  const d = lies(h, r.id),
    text = putz(wo.text, 1200),
    page = seite(wo.page);
  let s = d.places.find((p) => p.by === 'visitor' && p.source === x.id && p.page === page && p.text === text);
  if (!s) {
    s = { id: 's' + ++d.nr, source: x.id, page, box: kasten(wo.box), text, by: 'visitor', at: new Date().toISOString(), asks: [] };
    d.places.push(s);
  }
  if (ask) s.asks.push({ nr: ask.nr, q: putz(ask.text, 600), a: null, by: null });
  schreibe(h, r.id, d);
  return s;
}
export function weg(h, id, wer) {
  const d = lies(h, id),
    n = d.places.length;
  d.places = d.places.filter((p) => p.id !== wer);
  if (d.places.length !== n) schreibe(h, id, d);
  return d.places.length !== n;
}
// what he pointed at with sentence `nr`: for the task of the agent, with the paragraphs around it if the words of the source are known
const worte = (h, id, x) => {
  try {
    const p = join(h, 'raeume', id, 'ein', basename(x.ref)),
      t = fs.existsSync(p + TEXT) ? p + TEXT : null;
    return t && fs.statSync(t).size < 2e7 ? ausText(fs.readFileSync(t, 'utf8')) : null;
  } catch {
    return null;
  }
};
export function zuSatz(h, r, nr) {
  const s = lies(h, r.id).places.find((p) => p.asks.some((a) => a.nr === nr)),
    x = s && r.inputs.find((i) => i.id === s.source);
  if (!x) return null;
  const l = worte(h, r.id, x)?.[s.page - 1] ?? [],
    i = s.text ? finde(l, s.text) : -1;
  return {
    file: x.ref ?? x.title,
    title: x.title,
    page: s.page,
    text: s.text,
    before: i > 0 ? putz(l[i - 1].text, 500) : '',
    after: i >= 0 && l[i + 1] ? putz(l[i + 1].text, 500) : '',
    whole: s.text ? '' : putz(l.map((b) => b.text).join(' '), 2500),
  };
}
// the answers are written down where the question was asked. The conversation itself only keeps its last part in reach, this stays
export function mitAntworten(h, id) {
  const d = lies(h, id);
  if (!d.places.some((p) => p.asks.some((a) => !a.a))) return d;
  const l = saetze(h, id);
  let neu = false;
  for (const p of d.places)
    for (const a of p.asks)
      if (!a.a) {
        const w = l.find((x) => x.by !== 'visitor' && x.auf === a.nr);
        if (w) {
          a.a = putz(w.text, 1200);
          a.by = w.by;
          neu = true;
        }
      }
  if (neu) schreibe(h, id, d);
  return d;
}

// what an answer rests on: [{ file, page, quote }]. A quotation is only shown when these words really stand in the source; a wrong page number is put right. Returns how many were found
export function belege(h, r, rolle, liste) {
  const aus = [],
    d = lies(h, r.id),
    frage = saetze(h, r.id).findLast((x) => x.by === 'visitor')?.nr;
  let fehlt = 0;
  for (const b of (Array.isArray(liste) ? liste : []).slice(0, 4)) {
    const n = basename(String(b?.file ?? '').replace(/\\/g, '/'))
        .replace(TEXT, '')
        .toLowerCase(),
      q = putz(b?.quote, 600),
      x = r.inputs.find((i) => i.ref && (i.ref.toLowerCase() === n || i.title.toLowerCase() === n || i.id === n));
    if (!x || q.length < 8) {
      fehlt++;
      continue;
    }
    const w = worte(h, r.id, x);
    if (!w) {
      fehlt++;
      continue;
    }
    const wahl = seite(b.page) - 1,
      reihe = [wahl, ...w.keys()].filter((v, i, l) => v < w.length && l.indexOf(v) === i),
      s = reihe.find((i) => finde(w[i], q) >= 0);
    if (s === undefined) {
      fehlt++;
      continue;
    }
    if (aus.some((y) => y.source === x.id && y.text === q)) continue;
    aus.push({
      id: 's' + ++d.nr,
      source: x.id,
      page: s + 1,
      box: null,
      text: q,
      by: rolle,
      at: new Date().toISOString(),
      asks: [],
      ...(frage ? { for: frage } : {}),
    });
  }
  if (aus.length) {
    d.places.push(...aus);
    schreibe(h, r.id, d);
  }
  return { found: aus, missing: fehlt };
}
