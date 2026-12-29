// What does he mean? Before the AI in the room decides, it names a second way to read the sentence and what a mistake would cost. Then it builds, asks, or leaves it. Part of the same answer: no further call, no second model.
//   node absicht.mjs                     how the two switches stand, and how much is recorded
//   node absicht.mjs an | aus            the second reading. Off = form and rules are exactly the ones from before. Takes effect with the next sentence, nothing has to be started anew
//   node absicht.mjs merken an | aus     record where the AI had misunderstood. OFF until the person has said yes to it. Stays on this computer, no AI gets to read it
//   node absicht.mjs zeig [room]         everything that is recorded, in plain words
//   node absicht.mjs loesche [room]      delete it, for one room or for all of them
// Both switches stand in agent.json ("intent", "keepMistakes"). What is recorded lies in raeume/<id>/absicht.jsonl, beside the conversation of that room, and is as private as that.
// Tried out with 60 sentences (29 December 2026): the second reading first was right in 23 of 24, deciding at once in 21 of 24. How sure an AI says it is was worth nothing, so nobody asks it and no number decides here.
import fs from 'node:fs';
import { join } from 'node:path';
import { saetze } from './gespraech.mjs';
import * as werden from './werden.mjs';
import { kurz } from './raum-daten.mjs';
import { lese } from './tuer.mjs';

const MASS = { DENKT: 25000, FRAGT: 120000, NACH: 1500, HOECHSTENS: 200 }; // ms that a new plan waits: for the answer of the AI, for his word on a question (after that the likelier reading is built), for a sentence said in the same breath
const lies = (p) => {
    try {
      return lese(fs.readFileSync(p, 'utf8'));
    } catch {
      return null;
    }
  },
  W = (h) => join(h, 'agent.json'),
  P = (h, id) => join(h, 'raeume', id, 'absicht.jsonl');

// ---- the two switches
export function stand(hier) {
  const w = lies(W(hier));
  return { think: w?.intent !== false, keep: w?.intent !== false && w?.keepMistakes === true };
}
export function stelle(hier, x) {
  const p = W(hier),
    w = lies(p);
  if (!w && fs.existsSync(p)) throw new Error('agent.json ist nicht lesbar, ich ändere nichts daran');
  fs.writeFileSync(p + '.neu', JSON.stringify({ ...w, ...x }, null, 2) + '\n');
  fs.renameSync(p + '.neu', p);
  return stand(hier);
}
// only where something is built from what he says. The quiet room and the game room have rules of their own for asking, the study room builds nothing
export const gilt = (hier, r) => !!r && !r.guest && (!r.type || r.type === 'map') && stand(hier).think;

// ---- what the AI is asked for. The order is the point: first the readings, then the decision, then the answer
const FELD = {
  reading: { type: 'string', description: 'What the person most likely wants, one sentence, in their language' },
  other: { type: 'string', description: 'The likeliest other reading that would make you build or do something different, or empty' },
  minutesLost: {
    type: 'number',
    description:
      'Minutes lost until it is right again if you start with "reading" and "other" was meant. 0.1 for small things undone at once, 5 to 10 for building a draft anew, 0 without another reading',
  },
  act: {
    enum: ['build', 'ask', 'nothing'],
    description:
      'build: begin now, or simply answer. ask: first the one question that separates the two readings. nothing: no task for you',
  },
};
const IRRTUM = {
  corrects: {
    type: 'boolean',
    description: 'true only when the last sentence of the person says that you had understood them wrongly before',
  },
};
export const mitForm = (form, keep = false) => {
  const p = keep ? { ...FELD, ...IRRTUM } : FELD;
  return {
    ...form,
    required: ['intent', ...form.required],
    properties: {
      intent: {
        type: 'object',
        additionalProperties: false,
        required: Object.keys(p),
        properties: p,
        description: 'Fill this in first, before you decide anything. The person never sees it',
      },
      ...form.properties,
    },
  };
};
export const REGELN = `

Before you decide
- Fill in "intent" before everything else, from the situation and the last sentence: what they most likely want, the likeliest other reading that would make you build something different, and how many minutes a mistake would cost them. A place they want to stand in and a model of it on a table are two readings.
- "build": there is no other reading, or being wrong is undone at once, or they left the choice to you. Build, and say in your sentence how you understood it. A question about a detail along the way is still "build".
- "ask": both readings are possible, and the wrong one would cost them minutes. Then "answer" ends with the one question that separates the two, at most 15 words, naming both. Leave "build" empty: what is built waits for their word.
- "nothing": a remark, thinking aloud, talk with somebody else. Build nothing, one short sentence at most.
- Never ask about the same thing twice. If the task says that they want quiet or that enough has been asked, take the likelier reading, "build", and say how you understood it.`;

// ---- what follows from it. Kept in memory only: after a new start nothing waits any longer
const offen = new Map(),
  wo = (h, id) => `${h} ${id}`; // room → { bis, frage, reading, other, asked, nr = his sentence it was about }
export function hoert(hier, r, jetzt = Date.now()) {
  if (gilt(hier, r)) offen.set(wo(hier, r.id), { ...offen.get(wo(hier, r.id)), bis: jetzt + MASS.DENKT, frage: false });
}
export function frei(hier, id, jetzt = Date.now()) {
  const o = offen.get(wo(hier, id));
  if (o && !o.frage) o.bis = Math.min(o.bis, jetzt + MASS.NACH);
}
// → { build }: may the things for the room go in that came with this answer? An answer without "intent" is treated as before
export function nimm(hier, r, a, wort, jetzt = Date.now()) {
  const x = a?.intent;
  if (!x || typeof x !== 'object' || !gilt(hier, r)) {
    frei(hier, r?.id, jetzt);
    return { build: true };
  }
  const vor = offen.get(wo(hier, r.id)) ?? {},
    still = werden.ruhe(hier),
    fragt = x.act === 'ask' && /\?/.test(wort) && !vor.asked && !still,
    n = { reading: kurz(x.reading, 200), other: kurz(x.other, 200), nr: letzter(hier, r.id)?.nr ?? 0 }; // twice in a row nothing waits, and in the quiet nobody would see the question
  try {
    merke(hier, r, x, vor, n);
  } catch (e) {
    console.error('Absicht', e.message);
  }
  offen.set(wo(hier, r.id), { ...n, asked: fragt ? letzteFrage(wort) : '', frage: fragt, bis: jetzt + (fragt ? MASS.FRAGT : MASS.NACH) });
  return { build: x.act === 'ask' ? !fragt : x.act !== 'nothing' };
}
export const wartet = (hier, id, jetzt = Date.now()) => stand(hier).think && (offen.get(wo(hier, id))?.bis ?? 0) > jetzt;
// the next piece of building work. Only a new plan waits for his word, and only in that room: pieces of a plan that holds go on
export function naechster(hier, taken, schritt, jetzt = Date.now()) {
  const t = new Set(taken);
  for (;;) {
    const a = schritt(t);
    if (a?.job !== 'plan' || t.has(`${a.room} plan`) || !wartet(hier, a.room, jetzt)) return a;
    t.add(`${a.room} plan`);
  }
}
// the one that plans hears how the one that talks has understood him
export function zumPlan(hier, a) {
  const o = a.job === 'plan' && stand(hier).think ? offen.get(wo(hier, a.room)) : null;
  return o?.reading
    ? `${a.text}\n\n## How the one who talks with the person has understood the last sentence\n${o.reading}${o.other ? `\nIt could also have meant: ${o.other}` : ''}\nThis is a reading, not a sentence of the person. Their own words above count for more.`
    : a.text;
}

const letzter = (h, id) => saetze(h, id).findLast((s) => s.by === 'visitor');

// ---- where it had misunderstood: only with the second switch, only on this computer
const letzteFrage = (t) =>
  kurz(
    String(t)
      .split(/(?<=[.!?…])\s+/)
      .filter((s) => /\?/.test(s))
      .at(-1) ?? '',
    200,
  );
function merke(hier, r, x, vor, n) {
  if (!stand(hier).keep) return;
  const s = letzter(hier, r.id),
    satz = kurz(s?.text, 300);
  if (!satz || s.nr === vor.nr) return; // a file that came in is no word of his
  const e = vor.asked
    ? { kind: 'answered', asked: vor.asked, readings: [vor.reading, vor.other], said: satz, now: n.reading }
    : x.corrects === true
      ? { kind: 'corrected', before: vor.reading ?? '', said: satz, now: n.reading }
      : null;
  if (!e) return;
  const p = P(hier, r.id),
    alt = zeilen(p).slice(1 - MASS.HOECHSTENS);
  fs.mkdirSync(join(hier, 'raeume', r.id), { recursive: true });
  fs.writeFileSync(p, [...alt, { at: new Date().toISOString(), ...e }].map((z) => JSON.stringify(z)).join('\n') + '\n');
}
const zeilen = (p) => {
  try {
    return fs
      .readFileSync(p, 'utf8')
      .split('\n')
      .filter(Boolean)
      .flatMap((z) => {
        try {
          return [JSON.parse(z)];
        } catch {
          return [];
        }
      });
  } catch {
    return [];
  }
};
const orte = (hier, id) => {
  if (id !== undefined && !/^[\w-]+$/.test(id)) throw new Error('So heißt kein Raum');
  try {
    return fs
      .readdirSync(join(hier, 'raeume'), { withFileTypes: true })
      .filter((d) => d.isDirectory() && (id === undefined || d.name === id) && fs.existsSync(P(hier, d.name)))
      .map((d) => d.name);
  } catch {
    return [];
  }
};
export const gemerkt = (hier, id) => orte(hier, id).flatMap((o) => zeilen(P(hier, o)).map((z) => ({ room: o, ...z })));
export function loesche(hier, id) {
  const n = gemerkt(hier, id).length;
  for (const o of orte(hier, id)) fs.rmSync(P(hier, o), { force: true });
  return n;
}
export const alsText = (l) =>
  l
    .map((z) =>
      [
        `${z.at.slice(0, 16).replace('T', ' ')} UTC, Raum ${z.room}: ${z.kind === 'answered' ? 'auf eine Rückfrage geantwortet' : 'einem Irrtum widersprochen'}`,
        ...(z.asked ? [`  Gefragt:       ${z.asked}`] : []),
        ...(z.before ? [`  Vorher:        ${z.before}`] : []),
        `  Du hast gesagt: ${z.said}`,
        `  Jetzt gilt:    ${z.now}`,
      ].join('\n'),
    )
    .join('\n\n');

if (process.argv[1] && import.meta.filename === fs.realpathSync(process.argv[1])) {
  const h = import.meta.dirname,
    [tat, was] = process.argv.slice(2),
    ja = { an: true, aus: false };
  const sage = () => {
    const s = stand(h);
    console.log(
      `Zweite Deutung vor jeder Entscheidung: ${s.think ? 'an' : 'aus'}\nIrrtümer aufzeichnen: ${s.keep ? 'an' : 'aus'}\nAufgezeichnet: ${gemerkt(h).length}`,
    );
  };
  try {
    if (tat === undefined) sage();
    else if (Object.hasOwn(ja, tat)) {
      stelle(h, { intent: ja[tat] });
      sage();
    } else if (tat === 'merken' && Object.hasOwn(ja, was ?? '')) {
      stelle(h, { keepMistakes: ja[was] });
      sage();
    } else if (tat === 'zeig') console.log(alsText(gemerkt(h, was)) || 'Nichts aufgezeichnet.');
    else if (tat === 'loesche') console.log(`Gelöscht: ${loesche(h, was)}`);
    else throw new Error('node absicht.mjs [an | aus | merken an | merken aus | zeig [Raum] | loesche [Raum]]');
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
