// The game of a room of the kind "game", on the side of the little server: raeume/<id>/spiel.json holds the answers of the concept, the running game and its rounds. What a game is and what may be changed stands in public/kern/spiel-daten.js, the same file the headset uses.
//   node spiel.mjs show <room>              what the game looks like, and how it is changed
//   node spiel.mjs change <room> '<json>'   { "set": { "speed": 20 }, "blocks": { "rings": 6 }, "rules": [ … ], "drop": [ … ], "say": "…" }: goes into the game that is running, without landing
// An AI can only change numbers, building blocks and rules here. A rule is data ("when, then"), it is checked and flown through once before it gets to the visitor; none of it is ever run as a program.
import fs from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  pruefeSpiel,
  pruefeRegel,
  pruefeWeg,
  wende,
  probe,
  unterschied,
  eigeneHoehe,
  GRUND,
  WERTE,
  WORT,
  BAUSTEINE,
  WANN,
  TUT,
  FORM,
  VERBEN,
} from './public/kern/spiel-daten.js';
import { NAME, kurz } from './raum-daten.mjs';
const ORT = (h, id) => {
    if (!NAME.test(id ?? '')) throw new Error('Diesen Raum gibt es nicht');
    return join(h, 'raeume', id);
  },
  P = (h, id) => join(ORT(h, id), 'spiel.json'),
  K = (h, id) => join(ORT(h, id), 'spiel-ki.json'),
  klar = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}),
  ganz = (x, a, b) => (Number.isFinite(x) ? Math.round(Math.max(a, Math.min(b, x))) : a);
const roh = (p) => {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
};
// two files, so that two programs never write over each other: spiel.json belongs to the server (what the headset says), spiel-ki.json to the AI (what it answered, and how long that took)
export const lies = (h, id) => klar(roh(P(h, id)));
const schreibe = (h, id, d, p = P(h, id)) => {
  fs.mkdirSync(ORT(h, id), { recursive: true });
  fs.writeFileSync(p + '.neu', JSON.stringify(d));
  fs.renameSync(p + '.neu', p);
  try {
    fs.writeFileSync(join(h, 'raeume', 'puls'), '');
  } catch {}
  return d;
};
const antworten = (x) => {
  const a = {};
  for (const [k, v] of (Array.isArray(x) ? x.map((v) => [String(v?.place ?? ''), v]) : Object.entries(klar(x))).slice(0, 7))
    if (NAME.test(k) && kurz(v?.text, 160)) a[k] = { text: kurz(v.text, 160) };
  return a;
};
// what the headset says about its state. The AI's side of the file (what was asked, what it answered) stays as it is
export function nimm(h, id, x) {
  const d = lies(h, id),
    s = klar(x);
  return schreibe(h, id, {
    stage: ['concept', 'fly', 'done'].includes(s.stage) ? s.stage : 'concept',
    answers: antworten(s.answers),
    game: pruefeSpiel(s.game),
    rounds: (Array.isArray(s.rounds) ? s.rounds : [])
      .slice(-24)
      .map((r, i) => ({
        nr: ganz(r?.nr ?? i + 1, 1, 9999),
        text: kurz(r?.text, 90),
        level: ganz(r?.level, 0, 3),
        ms: Number.isFinite(r?.ms) ? ganz(r.ms, 0, 36e5) : null,
        game: pruefeSpiel(r?.game),
      })),
    now: ganz(s.now, 0, 9999),
    redo: (Array.isArray(s.redo) ? s.redo : []).filter((k) => NAME.test(k)).slice(0, 7),
    done: s.done === true,
    seen: ganz(s.seen, 0, 1e9),
    ...(d.asks ? { asks: d.asks } : {}),
  });
}
// a sentence goes to the AI: remembered with its time, so that later can be seen how long the answer took. Private, it stays in the folder of the room
// nr is its number in the conversation. An answer that comes late must not be taken for the answer to what he has said since
export function fragt(h, id, text, nr) {
  const d = lies(h, id),
    l = d.asks ?? [];
  d.asks = [...l, { nr: nr ?? (l.at(-1)?.nr ?? 0) + 1, text: kurz(text, 200), at: Date.now() }].slice(-8);
  return schreibe(h, id, d);
}
// bis: the number of the last sentence that the AI had read when it began to think
export function antworte(h, id, x, bis = Infinity) {
  const d = lies(h, id),
    k = klar(roh(K(h, id))),
    t = (d.asks ?? []).findLast((a) => a.nr <= bis && a.nr > (k.answered ?? 0)),
    fertig = (o) => schreibe(h, id, { ...k, answered: Math.max(k.answered ?? 0, t?.nr ?? 0), ...o }, K(h, id)),
    g = pruefeSpiel(d.game ?? {}),
    s = klar(x),
    o = { set: {}, blocks: {}, rules: [], drop: [] };
  for (const [k, v] of Object.entries(klar(s.set)))
    if ((Object.hasOwn(WERTE, k) && Number.isFinite(v)) || (Object.hasOwn(WORT, k) && WORT[k].includes(v))) o.set[k] = v;
  if (kurz(s.cannot, 60)) o.cannot = kurz(s.cannot, 60);
  if (t && Object.hasOwn(o.set, 'height') && !eigeneHoehe(t.text)) {
    delete o.set.height;
    if (/wolke|cloud/i.test(t.text) && g.floor === 'water')
      o.set.base ??= Math.min(900, Math.max(120, Math.round(g.base * (s.set.height > g.height ? 1.4 : 0.72))));
    else if (/wolke|cloud/i.test(t.text))
      o.cannot ??= /[äöüß]|\b(?:die|der|das|ich|und)\b/i.test(t.text) ? 'die Wolken vom Boden lösen' : 'lifting the clouds off the ground';
  }
  /* never move him because of something he said about the clouds */ for (const [k, v] of Object.entries(klar(s.blocks)))
    if (Object.hasOwn(BAUSTEINE, k) && Number.isFinite(v)) o.blocks[k] = v;
  for (const r of (Array.isArray(s.rules) ? s.rules : []).slice(0, 4)) {
    const q = pruefeRegel(r, g.rules.length + o.rules.length + 1);
    if (!q) throw new Error('A rule does not fit. Look at: node spiel.mjs show ' + id);
    o.rules.push(q);
  }
  o.drop = (Array.isArray(s.drop) ? s.drop : []).map(String).filter((k) => g.rules.some((r) => r.id === k));
  const wie = probe(wende(g, o));
  if (wie) throw new Error('Tried out and not usable: ' + wie);
  if (kurz(s.say, 90)) o.say = kurz(s.say, 90);
  {
    const a = klar(s.advice),
      l = (Array.isArray(a.places) ? a.places : []).filter((k) => NAME.test(k)).slice(0, 3);
    if (l.length && kurz(a.why, 140)) o.advice = { places: l, why: kurz(a.why, 140) };
  }
  {
    const a = antworten(s.answers);
    if (Object.keys(a).length) o.answers = a;
  }
  if (
    !Object.keys(o.set).length &&
    !Object.keys(o.blocks).length &&
    !o.rules.length &&
    !o.drop.length &&
    !o.say &&
    !o.advice &&
    !o.answers &&
    !o.cannot
  ) {
    fertig({});
    return null;
  }
  const nr = (k.nr ?? 0) + 1,
    log = [
      ...(k.log ?? []),
      ...(t
        ? [
            {
              at: new Date().toISOString(),
              text: t.text,
              ms: Date.now() - t.at,
              how: o.rules.length
                ? 'rule'
                : Object.keys(o.blocks).length
                  ? 'block'
                  : Object.keys(o.set).length
                    ? 'value'
                    : o.cannot
                      ? 'cannot'
                      : 'said',
            },
          ]
        : []),
    ].slice(-60);
  const reply = { nr, ...(t ? { for: t.text } : {}), ...o };
  fertig({ nr, reply, log });
  return reply;
}
// what is said about a change while he flies comes from what has really changed, never from what the AI believes it has done. null = nothing to put right, its own words stay
const RICHTUNG = (u) =>
  u.key === 'hour'
    ? ['anders', 'different']
    : u.block
      ? u.n
        ? [String(u.n), String(u.n)]
        : ['weg', 'gone']
      : u.rule
        ? u.up
          ? ['neu', 'new']
          : ['weg', 'gone']
        : u.up === undefined
          ? ['anders', 'different']
          : u.up
            ? ['mehr', 'more']
            : ['weniger', 'less'];
export function ehrlich(vor, reply, wort, { deutsch = true, worte = {} } = {}) {
  if (!reply) return null;
  const g = pruefeSpiel(vor),
    u = unterschied(g, wende(g, reply)),
    i = deutsch ? 0 : 1,
    name = (x) => {
      const n = { floor: 'Untergrund', verb: 'Was du tust', steer: 'Lenkung' }[x.name] ?? x.name;
      return i ? (worte[n] ?? n) : n;
    };
  if (!u.length && !reply.cannot) return null;
  const frage = /[^.!?]*\?\s*$/.exec(wort)?.[0].trim() ?? '';
  return [
    u.length
      ? (i ? 'Changed: ' : 'Geändert: ') +
        u
          .slice(0, 4)
          .map((x) => `${name(x)} ${RICHTUNG(x)[i]}`)
          .join(', ') +
        '.'
      : '',
    reply.cannot ? (i ? 'Not possible yet: ' : 'Das geht noch nicht: ') + reply.cannot.replace(/[.!]+$/, '') + '.' : '',
    frage,
  ]
    .filter(Boolean)
    .join(' ');
}
// what the headset gets. Only the room he stands in brings its whole game along
export function fuerBrille(h, id, ganzes) {
  const d = lies(h, id);
  if (!ganzes) return { rounds: (d.rounds ?? []).length, done: d.done === true, hour: pruefeSpiel(d.game ?? {}).hour };
  const { asks, ...x } = d,
    k = klar(roh(K(h, id))),
    asking = asks?.at(-1);
  return {
    ...x,
    ...(k.reply ? { reply: k.reply } : {}),
    ...(asking && asking.nr > (k.answered ?? 0) && Date.now() - asking.at < 18e4 ? { asking: asking.text } : {}),
  };
}
// for the AI that works in this room: how the game stands and what it may do with it. English, because it is read by a model
export const REGELN = `
In a room where a game is made (the task then has a section "The game")
The person is thinking out a small flying game, or is flying in it right now while you read this. Never make them wait or land.
- While they are in the concept: ask for the place that is still open, one short question. If a sentence of theirs also answers another open place, put it into "game.answers", in their words. You may refine "game.set", "game.blocks" and "game.rules" so that the first flight feels like what they said.
- While they fly: do what they asked for with "game". A number in "set" or a building block in "blocks" if that is enough, otherwise a rule: "when" one thing happens, "do" up to six others. "answer" is then at most twelve words, they are flying.
- If it cannot be done with numbers, blocks and rules, or if it turns the idea of the game around, do not build half of it: use "game.advice" with the places of the concept that have to be thought over and one plain reason. They decide.
- Never claim a change that you do not make with "game". What has no number, block or rule below cannot be done yet. Over the sea the clouds hang at a height of their own (base), apart from the height at which the person flies (height); with the floor "clouds" they always rise out of it. The shape of a single cloud, snow and visible wind cannot be changed. Then name what is missing in "game.cannot", in their language, at most six words, and change nothing in its place unless it really brings them closer to what they asked for.
- "height" is how high the person themselves flies, not where the clouds are. Change it only when they speak about their own flight.
- Never say how long something will take.`;
// what every number means. Without this an AI guesses from the name alone, and "height" once lifted the visitor instead of the clouds
export const MEINT = {
  speed: 'How fast the person flies, metres per second',
  turn: 'How quickly the flight turns',
  weight: 'How heavy the flight feels',
  height: 'How high the PERSON flies above the clouds or the sea, metres. Not the height of the clouds',
  hour: 'Time of day',
  storm: 'Lightning that burns inside the clouds and a darker sky. Rain is a number of its own',
  base: 'How high the CLOUDS hang above the sea, metres. Only over the sea',
  rain: 'Rain, 0 none. Not in empty space',
  haze: 'Mist in the distance',
  clouds: 'How many clouds there are, above 1 they close to a cover',
  lights: 'How many lights there are to collect',
  size: 'Size of these lights',
  drift: 'How much the lights evade',
  birds: 'Birds that come with every light',
  wild: 'How lively the flock moves',
  close: 'Distance of the flock',
  goal: 'Birds needed to reach the goal',
  loss: 'Birds lost with a hit',
  music: 'Loudness of the music',
};
export const AGENTFORM = {
  type: 'object',
  additionalProperties: false,
  description: 'Only in a room where a game is made (the task then has a section "The game"). What changes in the running game',
  properties: {
    set: {
      type: 'object',
      additionalProperties: false,
      properties: {
        ...Object.fromEntries(
          Object.entries(WERTE).map(([k, w]) => [k, { type: 'number', description: `${MEINT[k]}. ${w[0]} to ${w[1]}` }]),
        ),
        ...Object.fromEntries(Object.entries(WORT).map(([k, l]) => [k, { enum: l }])),
      },
    },
    blocks: {
      type: 'object',
      additionalProperties: false,
      description: 'How many there are at the same time, 0 = none',
      properties: Object.fromEntries(Object.entries(BAUSTEINE).map(([k, b]) => [k, { type: 'integer', description: `0 to ${b.n[1]}` }])),
    },
    rules: {
      type: 'array',
      maxItems: 4,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'when', 'do'],
        properties: {
          id: { type: 'string', description: 'Of an existing rule, to replace it. Otherwise empty' },
          name: { type: 'string', description: 'At most four words, in their language' },
          when: {
            type: 'object',
            additionalProperties: false,
            required: ['on'],
            properties: {
              on: { enum: WANN },
              n: {
                type: 'number',
                description:
                  'every: seconds. light, ring, hit: every n-th one. above, below: metres above the clouds. flock: number of birds. fast: metres per second',
              },
            },
          },
          do: {
            type: 'array',
            maxItems: 6,
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['what'],
              properties: {
                what: { enum: TUT },
                key: { enum: Object.keys(WERTE), description: 'value: which number' },
                to: { type: 'number' },
                add: { type: 'number', description: 'value: added to it. birds: how many come or go' },
                times: { type: 'number' },
                for: { type: 'number', description: 'value and flock: seconds it lasts' },
                form: { enum: FORM, description: 'flock: the figure it takes' },
                block: { enum: ['light', 'ring', 'star'], description: 'spawn' },
                n: { type: 'number', description: 'spawn: how many' },
                strength: { type: 'number' },
                note: { type: 'number', description: 'tone: MIDI number' },
                up: { type: 'number', description: 'push: metres per second' },
                ahead: { type: 'number', description: 'push: metres per second' },
              },
            },
          },
        },
      },
    },
    cannot: {
      type: 'string',
      description: 'What of their wish cannot be done yet, at most six words, in their language. Empty if everything could be done',
    },
    drop: { type: 'array', maxItems: 6, items: { type: 'string' }, description: 'Ids of rules that go' },
    answers: {
      type: 'array',
      maxItems: 7,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['place', 'text'],
        properties: { place: { type: 'string', description: 'The id of the place' }, text: { type: 'string' } },
      },
      description: 'Open places of the concept that their sentence answers as well',
    },
    advice: {
      type: 'object',
      additionalProperties: false,
      required: ['places', 'why'],
      description: 'Recommend going back to the concept',
      properties: {
        places: { type: 'array', maxItems: 3, items: { type: 'string' } },
        why: { type: 'string', description: 'One sentence, at most 20 words, in their language' },
      },
    },
  },
};
export function auftrag(h, r) {
  if (r?.type !== 'game') return [];
  const d = lies(h, r.id),
    g = pruefeSpiel(d.game ?? {}),
    w = pruefeWeg(r.way),
    a = klar(d.answers);
  return [
    '',
    '## The game',
    `The person is ${d.stage === 'concept' || !d.stage ? 'in the concept' : 'flying right now'}. Rounds so far: ${(d.rounds ?? []).length}.`,
    'Places of the concept:',
    ...w.places.map(
      (p) =>
        `- ${p.id} (${p.title}): ${a[p.id]?.text ? '“' + a[p.id].text + '”' : 'open. ' + p.ask}${(d.redo ?? []).includes(p.id) ? ' (to be thought over)' : ''}`,
    ),
    `What one does: ${VERBEN[g.verb].kreis.join(' → ')}.`,
    'The numbers now: ' + JSON.stringify(Object.fromEntries([...Object.keys(WERTE), ...Object.keys(WORT)].map((k) => [k, g[k]]))),
    'Building blocks now: ' + JSON.stringify(g.blocks),
    'Rules now: ' + (g.rules.length ? JSON.stringify(g.rules) : 'none'),
    ...((d.rounds ?? []).length
      ? [
          'The last rounds: ' +
            d.rounds
              .slice(-5)
              .map((x) => `${x.nr} “${x.text}”`)
              .join(', '),
        ]
      : []),
  ];
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const [, , was, id, text] = process.argv,
    H = import.meta.dirname;
  try {
    if (was === 'show') {
      const r = roh(join(H, 'raeume', id + '.json'));
      if (r?.type !== 'game') throw new Error('In diesem Raum entsteht kein Spiel');
      console.log(
        [
          ...auftrag(H, r),
          '',
          `Change it: node spiel.mjs change ${id} '{"set":{"speed":20},"blocks":{"rings":6},"rules":[{"name":"…","when":{"on":"ring","n":3},"do":[{"what":"flock","form":"sphere","for":6}]}],"say":"…"}'`,
          'Numbers: ' +
            Object.entries(WERTE)
              .map(([k, w]) => `${k} ${w[0]}..${w[1]}`)
              .join(', '),
          'Blocks: ' + Object.keys(BAUSTEINE).join(', '),
          `when.on: ${WANN.join(', ')} · do.what: ${TUT.join(', ')} · form: ${FORM.join(', ')}`,
        ]
          .join('\n')
          .trim(),
      );
    } else if (was === 'change') {
      if (roh(join(H, 'raeume', id + '.json'))?.type !== 'game') throw new Error('In diesem Raum entsteht kein Spiel');
      const a = antworte(H, id, JSON.parse(text));
      console.log(a ? `In the game (${a.nr})` : 'Nothing in it');
    } else {
      console.log("node spiel.mjs show <room> | change <room> '<json>'");
      process.exitCode = 2;
    }
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
