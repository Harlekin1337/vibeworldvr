// The conversation in a room: what he says there to the agent of this room, and what the agent answers. raeume.mjs is the only one that uses this file, the commands and addresses are there.
//   raeume/<id>/gespraech.jsonl   one line per sentence: { nr, at, by: 'visitor' | <role>, to: <role> | null, auf: <nr of the sentence that is answered> | null, text }
//   raeume/<id>/gereicht.json     { "<nr>": { n, at } }: which of his sentences an agent has been given, how often and when
// A sentence that has not been answered is given again when an agent waits anew (it may have been stopped in between), but at most twice: an agent that never answers must not be woken for ever.
import fs from 'node:fs';
import { join } from 'node:path';
const TEIL = 128 * 1024,
  NAME = /^[a-z0-9][\w-]{0,47}$/i,
  DENKT = 6 * 60e3,
  OFT = 2;
const ort = (hier, id, n) => join(hier, 'raeume', id, n);
export function saetze(hier, id) {
  const p = ort(hier, id, 'gespraech.jsonl');
  let t = '';
  try {
    const h = fs.openSync(p, 'r');
    try {
      const n = fs.fstatSync(h).size,
        b = Buffer.alloc(Math.min(n, TEIL));
      fs.readSync(h, b, 0, b.length, n - b.length);
      t = b.toString('utf8');
      if (n > TEIL) t = t.slice(t.indexOf('\n') + 1);
    } finally {
      fs.closeSync(h);
    }
  } catch {
    return [];
  }
  return t
    .split('\n')
    .map((z) => {
      try {
        const x = JSON.parse(z);
        return Number.isInteger(x?.nr) && typeof x.text === 'string' && NAME.test(x.by ?? '') && !Number.isNaN(Date.parse(x.at))
          ? {
              nr: x.nr,
              at: x.at,
              by: x.by,
              to: NAME.test(x.to ?? '') ? x.to : null,
              auf: Number.isInteger(x.auf) ? x.auf : null,
              ...(x.note === true ? { note: true } : {}),
              text: x.text.slice(0, 1200),
            }
          : null;
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}
const gereicht = (hier, id) => {
  try {
    const d = JSON.parse(fs.readFileSync(ort(hier, id, 'gereicht.json'), 'utf8'));
    return d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  } catch {
    return {};
  }
};
const merke = (hier, id, d) => {
  const p = ort(hier, id, 'gereicht.json');
  fs.writeFileSync(p + '.neu', JSON.stringify(d));
  fs.renameSync(p + '.neu', p);
};
const beantwortet = (l, x) => l.some((a) => a.by === x.to && a.nr > x.nr && (a.auf ?? a.nr) >= x.nr);
// his sentences to this role that still wait for an answer
export const offen = (hier, id, rolle) => {
  const l = saetze(hier, id),
    g = gereicht(hier, id);
  return l.filter((x) => x.by === 'visitor' && x.to === rolle && !beantwortet(l, x) && (g[x.nr]?.n ?? 0) < OFT);
};
export function reiche(hier, id, l) {
  if (!l.length) return;
  const g = gereicht(hier, id),
    at = new Date().toISOString();
  for (const x of l) g[x.nr] = { n: (g[x.nr]?.n ?? 0) + 1, at };
  merke(hier, id, Object.fromEntries(Object.entries(g).slice(-60)));
}
// a longer piece of work: the sign in the room stays on while the agent says that it is still at it
export function denkt(hier, id, rolle) {
  const l = saetze(hier, id),
    x = l.findLast((x) => x.by === 'visitor' && x.to === rolle);
  if (!x || beantwortet(l, x)) throw new Error('Hier wartet gerade kein Satz auf eine Antwort');
  const g = gereicht(hier, id);
  g[x.nr] = { n: g[x.nr]?.n ?? 1, at: new Date().toISOString() };
  merke(hier, id, g);
}
export function schreib(hier, id, { by, to = null, auf = null, note = false, text }) {
  const l = saetze(hier, id);
  fs.mkdirSync(ort(hier, id, ''), { recursive: true });
  if (by !== 'visitor' && auf === null) {
    const g = gereicht(hier, id);
    auf =
      (l.findLast((x) => x.by === 'visitor' && x.to === by && g[x.nr]) ?? l.findLast((x) => x.by === 'visitor' && x.to === by))?.nr ?? null;
  }
  const e = { nr: (l.at(-1)?.nr ?? 0) + 1, at: new Date().toISOString(), by, to, auf, ...(note ? { note: true } : {}), text };
  fs.appendFileSync(ort(hier, id, 'gespraech.jsonl'), JSON.stringify(e) + '\n');
  return e;
}
// how it stands with his last sentence: null = answered, or there is none · 'thinks' = an agent has it · 'waits' = one is listening and will get it in a moment · 'nobody' = nobody listens · 'late' = an agent had it, and nothing came
export function zustand(l, g, hoert, jetzt = Date.now()) {
  const x = l.findLast((x) => x.by === 'visitor');
  if (!x || beantwortet(l, x)) return null;
  const h = g[x.nr];
  if (h && jetzt - Date.parse(h.at) < DENKT) return 'thinks';
  return hoert(x.to) ? 'waits' : h ? 'late' : 'nobody';
}
// for the room: only the last few sentences. since = up to when he had seen this room before he came in
export const fuerRaum = (hier, id, hoert, since = null) => {
  const l = saetze(hier, id);
  return l.length
    ? { state: zustand(l, gereicht(hier, id), hoert), last: l.findLast((x) => x.by === 'visitor')?.nr ?? 0, since, lines: l.slice(-4) }
    : null;
};
