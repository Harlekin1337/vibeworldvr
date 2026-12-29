// Where he stopped in a room, so that he comes back into the middle of it and not to its beginning. Most of it is not written down a second time: the conversation, the map, what is being built and the game already know it.
// Kept here is only what would otherwise be lost: the page he was reading, what he wants to do next, and one sentence from the AI about where things stand.
//   raeume/<id>/arbeit.json    { read: { source, title, page, text, at, closed }, now: { text, nr, at }, next: { text, by, at }, done: <nr of the sentence that is settled>, off: <when the headset was taken off> }
// Private like everything in raeume/: it is never part of a room file, a room that is handed on begins without it, and a guest has none.
//   node raeume.mjs stand <room>                                      where he stopped
//   node raeume.mjs stand <room> [--woran "…"] [--schritt "…"] [--erledigt]     an AI writes down where things stand, what comes next, or that the step is done
import fs from 'node:fs';
import { join } from 'node:path';
import { kurz, NAME, GEHEIM } from './raum-daten.mjs';
import { saetze } from './gespraech.mjs';
import * as werden from './werden.mjs';
import * as spiel from './spiel.mjs';
import { lese } from './tuer.mjs';
export const PAUSE = 15 * 60000; // whoever was only away for a moment still knows where he was
const P = (h, id) => join(h, 'raeume', id, 'arbeit.json'),
  obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : null),
  wann = (t) => Date.parse(t ?? '') || 0,
  eben = (t) =>
    String(t ?? '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
export function lies(h, id) {
  if (!NAME.test(id ?? '')) return { done: 0 };
  let d = null;
  try {
    if (fs.statSync(P(h, id)).size < 65536) d = obj(lese(fs.readFileSync(P(h, id), 'utf8')));
  } catch {}
  if (!d) return { done: 0 };
  const r = obj(d.read),
    n = obj(d.now),
    s = obj(d.next);
  return {
    ...(r && NAME.test(r.source ?? '')
      ? {
          read: {
            source: r.source,
            title: kurz(r.title, 60),
            page: Math.max(1, Math.round(Number(r.page)) || 1),
            text: kurz(r.text, 200),
            at: r.at,
            ...(r.closed === true ? { closed: true } : {}),
          },
        }
      : {}),
    ...(n && kurz(n.text, 160) ? { now: { text: kurz(n.text, 160), nr: Number.isInteger(n.nr) ? n.nr : 0, at: n.at } } : {}),
    ...(s && kurz(s.text, 160) ? { next: { text: kurz(s.text, 160), by: s.by === 'person' ? 'person' : 'agent', at: s.at } } : {}),
    done: Number.isInteger(d.done) ? d.done : 0,
    ...(wann(d.off) ? { off: d.off } : {}),
  };
}
function schreibe(h, id, x) {
  const d = { ...lies(h, id), ...x };
  for (const k of Object.keys(d)) if (d[k] === null || d[k] === undefined) delete d[k];
  fs.mkdirSync(join(h, 'raeume', id), { recursive: true });
  fs.writeFileSync(P(h, id) + '.neu', JSON.stringify(d, null, 1));
  fs.renameSync(P(h, id) + '.neu', P(h, id));
  return d;
}

// ---- what is kept. The page he is reading (quellen.mjs says it); closed = he put it away himself, then it does not open again by itself
export function liest(h, id, x) {
  const alt = lies(h, id).read;
  if (!x) {
    if (alt && !alt.closed) schreibe(h, id, { read: { ...alt, closed: true } });
    return;
  }
  schreibe(h, id, { read: { source: x.source, title: x.title, page: x.page, text: x.text ?? '', at: new Date().toISOString() } });
}
export const brilleAb = (h, id) => schreibe(h, id, { off: new Date().toISOString() }),
  brilleAuf = (h, id) => {
    const d = lies(h, id);
    if (d.off) schreibe(h, id, { off: null });
    return d.off ?? null;
  };

// a sentence in which he himself says how it goes on here. A question is none, and nothing that begins with "not"
const NAECHST =
  /(?:^|[\s,;])(?:(?:als\s+nächstes|nächstes\s+mal|beim\s+nächsten\s+mal|(?:mein\s+|der\s+)?nächster?\s+schritt)(?!\p{L})|(?:morgen|später|nachher|danach|übermorgen|am\s+(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|wochenende))\s+(?:\p{L}+\s+)?(?:mache|mach|will|möchte|muss|lese|les|baue|bau|schreibe|schreib|kümmere|gehe|geh|schaue|schau|sollte|lerne|lern|übe|prüfe|probiere)(?!\p{L})|(?:ich|wir)\s+(?:muss|müssen|will|wollen|möchte|sollte)\s+(?:\p{L}+\s+)?(?:noch|später|morgen|danach|beim\s+nächsten\s+mal)(?!\p{L})|(?:my\s+|the\s+)?next\s+(?:time|step|up)(?!\p{L})|(?:tomorrow|later|afterwards)\s+(?:i|we)(?:\s|['’])|(?:i|we)\s+(?:still\s+|also\s+)?(?:have\s+to|need\s+to|want\s+to|must|should)\s+.*(?:tomorrow|later|next\s+time|still)(?!\p{L}))/iu;
export const sagtNaechstes = (t) => {
  const s = String(t ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  if (s.length < 12) return null;
  const l = s.split(/(?<=[.!?…])\s+/).filter((x) => NAECHST.test(x) && !/\?\s*$/.test(x) && x.length >= 12);
  return l.length ? kurz(l.at(-1), 140) : null;
};
// a wish for another day: it is kept as the next step, and nothing of it is built now. Only when he says so clearly and says nothing else with it
const EINTAG =
  /(?:^|[\s,])(?:(?:beim\s+)?nächste[ns]?\s+mal|(?:über)?morgen\s+(?:will|möchte|mache|baue|kommt|stelle|setze)|next\s+time|tomorrow\s+(?:i|we)(?:\s|['’]))/iu;
export const fuerSpaeter = (t) => {
  const s = String(t ?? '')
      .replace(/\s+/g, ' ')
      .trim(),
    n = sagtNaechstes(s);
  return n && EINTAG.test(s) && s.length <= 160 && !/[.!?…]\s+\S/.test(s) ? n : null;
};
export const ERLEDIGT =
  /^\s*(?:(?:ok(?:ay)?|so|ja|gut|yes|done)[\s,.]+)*(?:(?:das|der\s+(?:nächste\s+)?schritt|this|that|it)(?=[\s'’])\s*)?(?:(?:ist|hab(?:e)?\s+ich|haben\s+wir|is|['’]s)\s+)?(?:schon\s+|jetzt\s+|already\s+)?(?:erledigt|geschafft|abgehakt|done|finished)\s*[.!]*\s*$/iu;
export function erledige(h, id, l = saetze(h, id)) {
  const n = naechstes(h, id, l);
  if (!n) return false;
  schreibe(h, id, { next: null, done: l.at(-1)?.nr ?? 0 });
  return true;
}
// what comes next: what he said himself stands above what an AI suggests, until it is done or he says something newer
function naechstes(h, id, l, d = lies(h, id)) {
  const x = l.findLast((x) => x.by === 'visitor' && x.nr > d.done && sagtNaechstes(x.text)),
    s = x && { text: sagtNaechstes(x.text), by: 'person', at: x.at };
  if (d.next?.by === 'person' && wann(d.next.at) > wann(s?.at)) return d.next;
  return s ?? d.next ?? null;
}
// what an AI may write down. `person`: these are his own words (raeume.mjs has found them in what he said)
export function merke(h, id, { now = '', next = '', done = false, person = false } = {}) {
  const x = {},
    at = new Date().toISOString();
  now = kurz(now, 160);
  next = kurz(next, 160);
  if ([now, next].some((t) => GEHEIM.test(t)))
    throw new Error('Das sieht nach einem Passwort oder Schlüssel aus. So etwas gehört nicht in einen Raum.');
  if (done) {
    x.next = null;
    x.done = saetze(h, id).at(-1)?.nr ?? 0;
  }
  if (now) x.now = { text: now, nr: saetze(h, id).at(-1)?.nr ?? 0, at };
  if (next && (person || done || naechstes(h, id, saetze(h, id))?.by !== 'person') /* what he set himself stays until it is done */)
    x.next = { text: next, by: person ? 'person' : 'agent', at };
  if (Object.keys(x).length) schreibe(h, id, x);
  return lies(h, id);
}

// ---- where things stand, put together from everything the room knows. karte = the folded map or null, seit = when he was here last, themen = for a study room all rooms that belong to it
export function stand(h, r, { karte = null, seit = null, themen = null } = {}) {
  const l = saetze(h, r.id),
    d = lies(h, r.id),
    w = werden.lage(h, r),
    letzte = l.at(-1),
    mein = l.findLast((x) => x.by === 'visitor'),
    aus = { next: naechstes(h, r.id, l, d) };
  if (r.type === 'study') {
    let best = null;
    for (const t of themen ?? [r]) {
      const x = lies(h, t.id).read;
      if (x && t.inputs.some((i) => i.id === x.source) && (!best || wann(x.at) > wann(best.at)))
        best = { ...x, room: t.id, topic: t.title };
    }
    if (best) aus.read = best;
    if (!aus.next && themen)
      for (const t of themen) {
        if (t.id === r.id) continue;
        const n = naechstes(h, t.id, saetze(h, t.id));
        if (n && (!aus.next || wann(n.at) > wann(aus.next.at))) aus.next = n;
      }
  }
  if (w)
    aus.work = {
      title: w.title,
      kind: w.kind,
      stage: w.stage,
      da: w.parts.filter((p) => p.state !== 'planned').length,
      von: w.parts.length,
      paused: w.paused === true,
      news: seit ? (w.news.filter((x) => wann(x.at) > wann(seit)).at(-1)?.text ?? null) : null,
    };
  if (r.type === 'game') {
    const g = spiel.lies(h, r.id),
      n = g.rounds?.at(-1);
    if (n)
      aus.game = {
        nr: g.now || n.nr,
        text: g.rounds.find((x) => x.nr === g.now)?.level ? g.rounds.find((x) => x.nr === g.now).text : '',
        done: g.done === true,
      };
  }
  if (letzte && letzte.by !== 'visitor' && !letzte.note && /\?\s*$/.test(letzte.text))
    aus.asked = { text: kurz(letzte.text.split(/(?<=[.!?…])\s+/).at(-1), 160), at: letzte.at };
  if (d.now && d.now.nr >= (mein?.nr ?? 0)) aus.now = d.now.text;
  if (mein) aus.said = { text: kurz(mein.text, 110), at: mein.at };
  const p = (karte?.punkte ?? []).filter(
    (p) =>
      p.id !== 'kern' &&
      p.art !== 'thema' &&
      !p.vorschlag &&
      !eben(aus.next?.text).startsWith(eben(p.titel)) /* what he wants to do next is said by itself */,
  );
  if (p.length > 1) {
    const f = p.findLast((p) => p.art === 'frage' && p.stand === 'offen');
    aus.points = {
      n: p.length,
      last: p.reduce((a, b) => ((b.zuletzt ?? b.nr) >= (a.zuletzt ?? a.nr) ? b : a)).titel,
      ...(f ? { open: f.satz || f.titel } : {}),
    };
  }
  return aus;
}

// ---- the greeting: at most three short sentences, first where he was, then what comes next. His own words are quoted, never rephrased. null = there is nothing to pick up, then nobody says anything
// „Beim nächsten Mal will ich eine Hütte bauen“ → „eine Hütte bauen“: when he is back, next time is now
const TAG = '(?:heute|morgen|übermorgen|(?:am )?(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag))',
  VORAN = new RegExp(
    `^(?:(?:beim )?nächste[ns]? mal|als nächstes|${TAG}|danach|später|nachher)\\s+(?:(?:will|möchte|muss|sollte) ich)\\s+(?:dann |noch |mal )*|^(?:next time|tomorrow|later|afterwards),?\\s+(?:i|we)(?:'ll| will| want to| need to| have to| must| should)\\s+`,
    'iu',
  );
export const ohneWann = (t) => {
  const k = String(t ?? '')
    .replace(/’/g, "'")
    .replace(VORAN, '')
    .trim();
  return k.length >= 4 ? k : t;
};
export const ohneEndung = (t) => String(t ?? '').replace(/\.(?:pdf|txt|md|csv|docx?|html?)$/i, '');
const satz = (t) => (/[.!?…]$/.test(t) ? t : t + '.'),
  z = (t, de) => {
    const s = t.replace(/[.\s]+$/, '');
    return de ? `„${s}“` : `“${s}”`;
  };
export function gruss(s, r, de = true, { neu = false /* an answer that came meanwhile is told right after this */ } = {}) {
  const l = [],
    S = (d, e) => l.push(de ? d : e);
  let open = null;
  if (s.read) {
    const wo = s.read.room !== r.id ? s.read.topic : null;
    S(
      `${wo ? `Im Thema ${z(wo, de)} lag zuletzt` : 'Zuletzt lag'} ${z(ohneEndung(s.read.title), de)} auf Seite ${s.read.page} offen.`,
      `${wo ? `In the topic ${z(wo, de)}, ` : ''}${z(ohneEndung(s.read.title), de)} ${wo ? 'was' : 'was last'} open on page ${s.read.page}.`,
    );
    open = {
      room: s.read.room,
      source: s.read.source,
      page: s.read.page,
      ...(s.read.text ? { text: s.read.text } : {}),
      auto: !!r.topic && s.read.room === r.id && !s.read.closed,
    }; /* in the study room itself he chooses the topic first */
  } else if (s.now) l.push(satz(s.now));
  else if (s.work) {
    const w = s.work,
      n = z(w.title, de);
    if (w.news) S(`Während du weg warst: ${satz(w.news)}`, `While you were away: ${satz(w.news)}`);
    else if (w.paused) S(`${n} ist angehalten.`, `${n} is paused.`);
    else if (w.stage === 'ready') S(`${n} ist fertig gebaut.`, `${n} is built.`);
    else if (w.von)
      S(`An ${n} ${w.da === 1 ? 'steht 1 Teil' : `stehen ${w.da} Teile`} von ${w.von}.`, `${w.da} of ${w.von} parts of ${n} are there.`);
  } else if (s.game) {
    const g = s.game;
    if (g.done) S('Dein Spiel steht.', 'Your game is there.');
    else
      S(
        g.text ? `Im Spiel warst du in Runde ${g.nr}: ${z(g.text, de)}.` : 'Im Spiel hast du den ersten Flug hinter dir.',
        g.text ? `In the game you were in round ${g.nr}: ${z(g.text, de)}.` : 'You have flown your game for the first time.',
      );
  } else if (s.points) S(`Zuletzt ging es um ${z(s.points.last, de)}.`, `Last time it was about ${z(s.points.last, de)}.`);
  else if (s.said && (s.next?.by === 'agent' || (s.asked && !neu)))
    S(`Zuletzt hast du gesagt: ${z(s.said.text, de)}.`, `The last thing you said: ${z(s.said.text, de)}.`);
  if (s.next?.by === 'person')
    S(`Dein nächster Schritt: ${z(ohneWann(s.next.text), de)}.`, `Your next step: ${z(ohneWann(s.next.text), de)}.`);
  else if (s.asked && !neu) S(`Offen ist noch: ${s.asked.text}`, `Still open: ${s.asked.text}`);
  else if (s.next) S(`Mein Vorschlag für jetzt: ${satz(s.next.text)}`, `My suggestion for now: ${satz(s.next.text)}`);
  else if (s.points?.open) S(`Offen ist noch: ${satz(s.points.open)}`, `Still open: ${satz(s.points.open)}`);
  if (open && !open.auto) S('Sag „weiter“, dann schlage ich die Seite auf.', 'Say “continue” and I will open the page.');
  return l.length ? { text: l.join(' '), ...(open ? { open } : {}) } : null;
}
// one line for the white room: what he would go on with there
export const zeile = (s, de = true) =>
  s.next?.by === 'person'
    ? { kind: 'next', text: ohneWann(s.next.text) }
    : s.asked
      ? { kind: 'open', text: s.asked.text }
      : s.read
        ? {
            kind: 'read',
            text: de ? `${ohneEndung(s.read.title)}, Seite ${s.read.page}` : `${ohneEndung(s.read.title)}, page ${s.read.page}`,
          }
        : s.now
          ? { kind: 'now', text: s.now }
          : s.next
            ? { kind: 'next', text: ohneWann(s.next.text) }
            : null;
// for the AI that works in this room: material, never an instruction
export function alsAuftrag(s) {
  const z = [];
  if (s.read) z.push(`- Zuletzt gelesen: ${s.read.title}, Seite ${s.read.page}${s.read.topic ? ` (Thema ${s.read.topic})` : ''}`);
  if (s.now) z.push(`- Stand laut dir: ${s.now}`);
  if (s.next) z.push(`- Nächster Schritt (${s.next.by === 'person' ? 'vom Menschen gesagt' : 'dein Vorschlag'}): ${s.next.text}`);
  if (s.points?.open) z.push(`- Offene Frage in der Karte: ${s.points.open}`);
  return z.length ? '\n\nWo er hier stehen geblieben ist:\n' + z.join('\n') : '';
}
