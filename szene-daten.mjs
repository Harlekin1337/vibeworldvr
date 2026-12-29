// What stands in a room that somebody creates out of nothing, as plain data, and how a spoken sentence becomes such data without any AI.
// No files, no server, no browser: everything here can be tested by itself. The drawing is done by public/kern/erschaffen.js, files and commands by szene.mjs.
//   scene = { nr, last, things: [thing] }
//   thing = { id, kind, at: [right, ahead] or [right, up, ahead] in metres from where he stood, count, size, spread, color, speed, glow, form, parts, text, by }
// A scene is never a program. An AI describes, the room draws; whatever does not fit is bent into shape or left out.
import { kurz, GEHEIM } from './raum-daten.mjs';

// ---- what there is. one = there is only one of it, a second wish changes the first. Numbers: usual value, smallest, largest
const K = (name, en, o) => ({ name, en, count: [1, 1, 1], size: [1, 0.1, 10], spread: [6, 0.5, 60], at: [0, 6], ...o });
export const KINDS = {
  trees: K('Bäume', 'trees', {
    fine: true,
    count: [22, 1, 90],
    size: [4.6, 0.4, 16],
    spread: [15, 1, 60],
    at: [0, 9],
    forms: ['mixed', 'fir', 'leaf'],
  }),
  fireflies: K('Glühwürmchen', 'fireflies', { count: [70, 1, 400], size: [1, 0.3, 4], spread: [9, 1, 40], at: [0, 4] }),
  water: K('Wasser', 'water', { one: true, size: [1, 0.2, 4], spread: [7, 1, 40], at: [0, 9], forms: ['lake', 'river', 'fall'] }),
  moon: K('Mond', 'moon', { one: true, size: [9, 1, 40], at: [-18, 34, 62] }),
  sun: K('Sonne', 'sun', { one: true, size: [8, 1, 40], at: [20, 12, 80] }),
  planet: K('Planet', 'planet', { count: [1, 1, 5], size: [9, 0.3, 40], at: [22, 22, 62] }),
  stars: K('Sterne', 'stars', { one: true, count: [2600, 50, 6000] }),
  aurora: K('Nordlicht', 'northern lights', { one: true, size: [1, 0.3, 3], at: [0, 90] }),
  snow: K('Schnee', 'snow', { one: true, count: [2600, 100, 6000] }),
  rain: K('Regen', 'rain', { one: true, count: [3000, 100, 6000] }),
  mist: K('Nebel', 'mist', { one: true, count: [70, 5, 140], spread: [18, 3, 60] }),
  fire: K('Feuer', 'fire', { count: [1, 1, 8], size: [1, 0.2, 5], spread: [3, 0.5, 20], at: [0.9, 3.2] }),
  lanterns: K('Laternen', 'lanterns', { count: [16, 1, 80], size: [0.42, 0.1, 3], spread: [12, 1, 50], at: [0, 8] }),
  flowers: K('Blumen', 'flowers', { count: [110, 1, 320], size: [0.42, 0.1, 4], spread: [5, 0.5, 30], at: [0, 4] }),
  grass: K('Gras', 'grass', { one: true, count: [2600, 100, 5000], size: [0.34, 0.05, 2], spread: [9, 1, 30], at: [0, 3] }),
  mountains: K('Berge', 'mountains', { one: true, fine: true, size: [26, 4, 90], at: [0, 120] }),
  butterflies: K('Schmetterlinge', 'butterflies', { count: [14, 1, 80], size: [0.16, 0.05, 3], spread: [4, 1, 30], at: [0, 1.4, 3.4] }),
  birds: K('Vögel', 'birds', { count: [16, 1, 80], size: [0.7, 0.1, 8], spread: [16, 2, 60], at: [0, 8, 14] }),
  fish: K('Fische', 'fish', { count: [22, 1, 120], size: [0.4, 0.05, 14], spread: [6, 1, 40], at: [0, 1.6, 6] }),
  words: K('Worte', 'words', { count: [1, 1, 1], size: [0.16, 0.04, 3], at: [0, 1.6, 2.4] }),
  shape: K('Form', 'shape', { fine: true, count: [1, 1, 12], size: [1.6, 0.1, 40], spread: [4, 0.5, 60], at: [0, 5] }),
};
// numbers that change nothing one could see at this kind: mountains stand all around at a fixed distance, stars have no place. A wish that only moves these is not done, and nobody may say that it is
export const STUMM = {
  mountains: ['count', 'spread', 'at', 'speed'],
  stars: ['size', 'spread', 'at'],
  snow: ['size', 'spread', 'at'],
  rain: ['size', 'spread', 'at'],
  moon: ['count', 'spread'],
  sun: ['count', 'spread'],
  aurora: ['count', 'spread'],
  mist: ['size'],
  words: ['count', 'spread'],
};
const TUT = ['size', 'count', 'spread', 'at', 'color', 'speed', 'glow', 'form', 'detail'],
  kann = (kind) =>
    TUT.filter(
      (f) =>
        !(STUMM[kind] ?? []).includes(f) &&
        (f !== 'form' || KINDS[kind].forms) &&
        (f !== 'detail' || KINDS[kind].fine) &&
        (f !== 'count' || !KINDS[kind].one || KINDS[kind].count[2] > 1),
    );
// what of a change nobody would see
const umsonst = (alt, n) => {
  const f = [...TUT, 'text', 'parts', 'name', 'turn', 'spin'].filter((k) => JSON.stringify(alt[k]) !== JSON.stringify(n[k]));
  return f.length > 0 && f.every((k) => (STUMM[alt.kind] ?? []).includes(k));
};
export const FEINSTE = 3; // how finely mountains, trees and shapes can be drawn
export const PARTS = ['sphere', 'box', 'cylinder', 'cone', 'pyramid', 'disc', 'ring', 'line', 'arch', 'spiral', 'heart', 'star', 'wave'],
  MAX = 40;
const zahl = (x, [s, a, b]) => (Number.isFinite(x) ? Math.max(a, Math.min(b, x)) : s),
  rund = (x) => +x.toFixed(3),
  FARBE = /^#[0-9a-f]{6}$/i,
  grenze = (x, w) => Math.max(-w, Math.min(w, Number.isFinite(x) ? x : 0)),
  ID = /^[a-z0-9-]{1,30}$/;
const teil = (p) => {
  if (!p || typeof p !== 'object' || !PARTS.includes(p.p)) return null;
  const v = (x, s, w) =>
    (Array.isArray(x) ? x : [])
      .concat(s)
      .slice(0, 3)
      .map((n, i) => rund(grenze(Number.isFinite(n) ? n : s[i], w)));
  return {
    p: p.p,
    at: v(p.at, [0, 0, 0], 20),
    size: (Number.isFinite(p.size) ? [p.size, p.size, p.size] : v(p.size, [1, 1, 1], 20)).map((x) =>
      Math.max(0.005, Math.min(20, Math.abs(x))),
    ),
    ...(p.turn ? { turn: v(p.turn, [0, 0, 0], 720) } : {}),
    ...(FARBE.test(p.color ?? '') ? { color: p.color.toLowerCase() } : {}),
  };
};
// any description, however broken, becomes a thing that can be drawn, or null
export function ding(x) {
  if (!x || typeof x !== 'object' || !Object.hasOwn(KINDS, x.kind ?? '')) return null;
  const k = KINDS[x.kind],
    d = { id: ID.test(x.id ?? '') ? x.id : null, kind: x.kind };
  const a = Array.isArray(x.at) && x.at.length >= 2 && x.at.every(Number.isFinite) ? x.at.slice(0, 3) : k.at;
  d.at = a.map((n) => rund(grenze(n, 160)));
  d.count = Math.round(zahl(x.count, k.count));
  d.size = rund(zahl(x.size, k.size));
  d.spread = rund(zahl(x.spread, k.spread));
  d.speed = rund(zahl(x.speed, [1, 0, 4]));
  d.glow = rund(zahl(x.glow, [1, 0.1, 3]));
  if (k.fine && x.detail > 1)
    d.detail = Math.min(FEINSTE, Math.round(x.detail)); /* how finely it is drawn: 1 as the room puts it down, up to 3 */
  if (FARBE.test(x.color ?? '')) d.color = x.color.toLowerCase();
  if (k.forms) d.form = k.forms.includes(x.form) ? x.form : k.forms[0];
  if (x.kind === 'shape') {
    d.parts = (Array.isArray(x.parts) ? x.parts : []).slice(0, 48).map(teil).filter(Boolean);
    if (!d.parts.length) return null;
  }
  if (x.name) d.name = kurz(x.name, 30);
  if (Number.isFinite(x.turn)) d.turn = Math.round(x.turn % 360);
  if (x.spin) d.spin = rund(grenze(Number(x.spin), 2));
  if (x.kind === 'words') {
    d.text = kurz(x.text, 120);
    if (!d.text || GEHEIM.test(d.text)) return null;
  }
  d.by = kurz(x.by, 30) || 'visitor';
  return d;
}
// why ding() gives back null
const warum = (x) =>
  !Object.hasOwn(KINDS, x.kind ?? '')
    ? `kind “${kurz(x.kind, 30)}” does not exist. There is: ${Object.keys(KINDS).join(', ')}`
    : x.kind === 'shape'
      ? `a shape needs “parts”, each with p (${PARTS.join(', ')}), at and size`
      : x.kind === 'words' && !kurz(x.text, 120)
        ? 'words need “text”'
        : 'this text looks like a password or a key and is not shown';
export const leer = () => ({ nr: 0, last: null, things: [], before: [] });
export function pruefe(roh) {
  const s = leer();
  if (!roh || typeof roh !== 'object') return s;
  s.nr = Number.isInteger(roh.nr) && roh.nr > 0 ? roh.nr : 0;
  const da = new Set(),
    liste = (l) =>
      (Array.isArray(l) ? l : [])
        .slice(0, MAX)
        .map(ding)
        .filter((d) => d?.id);
  s.things = liste(roh.things).filter((d) => !da.has(d.id) && da.add(d.id));
  s.last = da.has(roh.last) ? roh.last : null;
  s.before = (Array.isArray(roh.before) ? roh.before : []).slice(-6).map(liste);
  if (roh.ideas === true) s.ideas = true;
  for (const k of ['void', 'grown']) if (roh[k] === true) s[k] = true;
  return s;
}
// what stands on ground and looks lost in the black: with the first of it ground and light come along (szene.mjs). Not when he has said that it shall stay empty (s.void)
const STEHT = new Set(['trees', 'flowers', 'grass', 'mountains', 'water', 'fire']);
export const stehtAuf = (s) => s.things.some((d) => STEHT.has(d.kind) || (d.kind === 'shape' && d.at.length < 3));
export const willLeere = (satz) =>
  /(?<![\p{L}])(?:(?:im|ins) (?:reinen |leeren )?nichts|im dunk(?:eln|len)|(?:es |alles )?(?:bleibt|soll|lass|lassen)[^.!?]{0,24} (?:dunkel|schwarz|leer)|ohne (?:boden|licht)|kein(?:en)? (?:boden|licht)|in the (?:void|dark)|without (?:ground|light)|keep it dark|no (?:ground|light))(?![\p{L}])/iu.test(
    satz,
  )
    ? true
    : /(?<![\p{L}])(?:mit|mach|gib|ich will|with|add)[^.!?]{0,20} (?:boden|licht|ground|light)(?![\p{L}])/iu.test(satz)
      ? false
      : null;

// ---- changing it. Every way goes through here: his words, his hand, an AI. ops: { op: 'add', … } { op: 'change', id, … } { op: 'remove', id } { op: 'clear' } { op: 'undo' } { op: 'ideas', on }
// weg: a list that is filled with what could not be done and why, for the AI (nachbessern.mjs)
// gives back what has become of it: [{ was: 'add' | 'change' | 'remove' | 'clear' | 'undo', id, kind }]
export function tue(s, ops, by = 'visitor', weg = []) {
  const nein = (nr, step, why, mehr = {}) => weg.push({ nr, step, why, ...mehr }),
    da = () => s.things.map((d) => d.id).join(', ') || 'nothing',
    getan = [],
    vorher = structuredClone(s.things),
    finde = (o) =>
      s.things.find((d) => d.id === o.id) ??
      (o.id && Object.hasOwn(KINDS, o.id) ? s.things.findLast((d) => d.kind === o.id) : null) ??
      (!o.id && Object.hasOwn(KINDS, o.kind ?? '') ? s.things.findLast((d) => d.kind === o.kind) : null);
  for (const [nr, o] of (Array.isArray(ops) ? ops : []).entries()) {
    if (nr >= 24) {
      nein(nr, o, 'too many steps at once, 24 at most');
      continue;
    }
    if (!o || typeof o !== 'object') {
      nein(nr, o, 'not a step');
      continue;
    }
    const { op, ...x } = o;
    delete x.by;
    if (op === 'add') {
      const alt = s.things.find((d) => d.id === x.id) ?? (KINDS[x.kind]?.one ? s.things.find((d) => d.kind === x.kind) : null),
        n = ding({ ...(alt ?? {}), ...x, by });
      if (!n) {
        nein(nr, o, warum(x));
        continue;
      }
      if (alt) {
        n.id = alt.id;
        s.things[s.things.indexOf(alt)] = n;
      } else {
        if (s.things.length >= MAX) {
          nein(nr, o, `the room is full, ${MAX} things at most: change or remove one of ${da()}`);
          continue;
        }
        n.id = null;
        let i = 1;
        do n.id = `${n.kind}${i > 1 ? '-' + i : ''}`;
        while (s.things.some((d) => d.id === n.id) && i++);
        s.things.push(n);
      }
      s.last = n.id;
      getan.push({ was: alt ? 'change' : 'add', id: n.id, kind: n.kind });
    } else if (op === 'change') {
      const alt = finde(x);
      if (!alt) {
        nein(nr, o, `there is nothing with this id. There is: ${da()}`);
        continue;
      }
      const n = ding({ ...alt, ...x, id: alt.id, kind: alt.kind, by });
      if (!n) {
        nein(nr, o, warum({ ...alt, ...x, kind: alt.kind }));
        continue;
      }
      if (umsonst(alt, n)) {
        nein(
          nr,
          o,
          `nobody would see this change at ${alt.id}: ${alt.kind} can only be changed in ${kann(alt.kind).join(', ')}${KINDS[alt.kind].fine && (alt.detail ?? 1) >= FEINSTE ? ', and detail is already at its finest' : ''}. If that does not give what the person wants, say openly that it cannot be done here`,
          { stumm: alt.kind },
        );
        continue;
      }
      s.things[s.things.indexOf(alt)] = n;
      s.last = n.id;
      getan.push({ was: 'change', id: n.id, kind: n.kind });
    } else if (op === 'remove') {
      const l = x.all ? s.things.filter((d) => d.kind === x.kind) : [finde(x)].filter(Boolean);
      if (!l.length) nein(nr, o, `there is nothing like this to remove. There is: ${da()}`);
      for (const d of l) {
        s.things.splice(s.things.indexOf(d), 1);
        getan.push({ was: 'remove', id: d.id, kind: d.kind });
      }
      if (!s.things.some((d) => d.id === s.last)) s.last = s.things.at(-1)?.id ?? null;
    } else if (op === 'clear') {
      if (s.things.length) getan.push({ was: 'clear' });
      s.things = [];
      s.last = null;
    } else if (op === 'undo') {
      const v = s.before.pop();
      if (v) {
        s.things = v;
        s.last = v.at(-1)?.id ?? null;
        s.nr++;
        return [{ was: 'undo' }];
      }
    } else if (op === 'ideas') {
      s.ideas = x.on !== false;
      if (!s.ideas) delete s.ideas;
      getan.push({ was: 'ideas' });
    } else nein(nr, o, 'op must be add, change or remove');
  }
  if (getan.length) {
    s.nr++;
    if (JSON.stringify(vorher) !== JSON.stringify(s.things)) s.before = [...s.before, vorher].slice(-6);
  }
  return getan;
}

// ---- the forms the room knows by itself, so that a house is there before any AI has answered. Rough on purpose
const B = (at, size, mehr = {}) => ({ p: 'box', at, size, ...mehr }),
  P = (p, at, size, mehr = {}) => ({ p, at, size, ...mehr });
export const FORMEN = {
  haus: {
    name: 'Haus',
    size: 3,
    parts: [
      B([0, 0.3, 0], [1, 0.6, 0.8]),
      P('pyramid', [0, 0.82, 0], [1.16, 0.46, 0.96], { color: '#ff9a5c' }),
      B([0, 0.19, 0.41], [0.2, 0.38, 0.02], { color: '#ffd9a0' }),
      B([-0.3, 0.34, 0.41], [0.18, 0.18, 0.02], { color: '#ffe9b8' }),
      B([0.3, 0.34, 0.41], [0.18, 0.18, 0.02], { color: '#ffe9b8' }),
    ],
  },
  turm: {
    name: 'Turm',
    size: 7,
    parts: [
      P('cylinder', [0, 0.42, 0], [0.26, 0.84, 0.26]),
      P('cone', [0, 0.95, 0], [0.36, 0.24, 0.36], { color: '#ff9a5c' }),
      P('ring', [0, 0.84, 0], [0.34, 0.34, 0.34], { turn: [90, 0, 0] }),
      P('sphere', [0, 0.78, 0], [0.1, 0.1, 0.1], { color: '#ffe9b8' }),
    ],
  },
  burg: {
    name: 'Burg',
    size: 7,
    at: [0, 14],
    parts: [
      ...[-1, 1].flatMap((x) =>
        [-1, 1].flatMap((z) => [
          P('cylinder', [x * 0.5, 0.32, z * 0.4], [0.2, 0.64, 0.2]),
          P('cone', [x * 0.5, 0.74, z * 0.4], [0.27, 0.24, 0.27], { color: '#ff9a5c' }),
        ]),
      ),
      B([0, 0.2, 0.4], [0.82, 0.4, 0.06]),
      B([0, 0.2, -0.4], [0.82, 0.4, 0.06]),
      B([0.5, 0.2, 0], [0.06, 0.4, 0.64]),
      B([-0.5, 0.2, 0], [0.06, 0.4, 0.64]),
      P('cylinder', [0, 0.45, 0], [0.3, 0.9, 0.3]),
      P('cone', [0, 1.05, 0], [0.4, 0.34, 0.4], { color: '#ff9a5c' }),
      P('arch', [0, 0.12, 0.44], [0.2, 0.24, 0.1], { color: '#ffe9b8' }),
    ],
  },
  bruecke: {
    name: 'Brücke',
    size: 7,
    parts: [
      P('arch', [0, 0.12, 0.12], [1, 0.34, 0.1]),
      P('arch', [0, 0.12, -0.12], [1, 0.34, 0.1]),
      P('wave', [0, 0.32, 0], [1.1, 0.02, 0.26]),
    ],
  },
  pyramide: { name: 'Pyramide', size: 6, at: [0, 11], parts: [P('pyramid', [0, 0.4, 0], [1.2, 0.8, 1.2])] },
  kugel: { name: 'Kugel', size: 1.2, at: [0, 1.4, 3], spin: 0.15, parts: [P('sphere', [0, 0, 0], [1, 1, 1])] },
  wuerfel: { name: 'Würfel', size: 1, at: [0, 1.4, 3], spin: 0.2, parts: [B([0, 0, 0], [1, 1, 1])] },
  ring: { name: 'Ring', size: 2, at: [0, 1.6, 4], spin: 0.2, parts: [P('ring', [0, 0, 0], [1, 1, 0.08])] },
  herz: { name: 'Herz', size: 1.2, at: [0, 1.5, 3], spin: 0.3, color: '#ff5a6e', parts: [P('heart', [0, 0, 0], [1, 1, 0.4])] },
  stern: { name: 'Stern', size: 1.2, at: [0, 1.6, 3], spin: 0.3, color: '#ffe08a', parts: [P('star', [0, 0, 0], [1, 1, 0.3])] },
  spirale: { name: 'Spirale', size: 3, at: [0, 1.5, 5], spin: 0.35, parts: [P('spiral', [0, 0, 0], [0.6, 1, 0.6])] },
  tor: {
    name: 'Tor',
    size: 3.4,
    at: [0, 6],
    parts: [P('arch', [0, 0.5, 0], [0.8, 1, 0.1]), P('arch', [0, 0.5, 0], [0.68, 0.94, 0.06], { color: '#8fd3ff' })],
  },
  boot: {
    name: 'Boot',
    size: 3,
    parts: [
      P('wave', [0, 0.1, 0], [1.1, 0.16, 0.34]),
      P('line', [0, 0.55, 0], [0.02, 0.9, 0.02]),
      P('pyramid', [0.2, 0.56, 0], [0.44, 0.7, 0.03], { color: '#f4ead8' }),
    ],
  },
  rakete: {
    name: 'Rakete',
    size: 5,
    at: [0, 10],
    parts: [
      P('cylinder', [0, 0.5, 0], [0.22, 0.6, 0.22]),
      P('cone', [0, 0.92, 0], [0.22, 0.26, 0.22], { color: '#ff7a5c' }),
      P('pyramid', [0.17, 0.2, 0], [0.16, 0.3, 0.02]),
      P('pyramid', [-0.17, 0.2, 0], [0.16, 0.3, 0.02]),
      P('sphere', [0, 0.62, 0.1], [0.09, 0.09, 0.05], { color: '#8fd3ff' }),
      P('cone', [0, 0.08, 0], [0.16, 0.2, 0.16], { color: '#ffb45a', turn: [180, 0, 0] }),
    ],
  },
  stadt: {
    name: 'Stadt',
    size: 40,
    at: [0, 60],
    parts: Array.from({ length: 26 }, (_, i) => {
      const w = Math.sin(i * 12.9898) * 43758.5453,
        z = w - Math.floor(w),
        w2 = Math.sin(i * 78.233) * 12543.123,
        z2 = w2 - Math.floor(w2),
        h = 0.1 + 0.5 * z * z * (1 - Math.abs(i - 12.5) / 20);
      return B([(i - 12.5) * 0.085, h / 2, (z2 - 0.5) * 0.5], [0.055 + 0.03 * z2, h, 0.06], i % 4 ? {} : { color: '#ffd08a' });
    }),
  },
  schneemann: {
    name: 'Schneemann',
    size: 1.9,
    at: [0, 4],
    color: '#eaf2ff',
    parts: [
      P('sphere', [0, 0.24, 0], [0.52, 0.5, 0.52]),
      P('sphere', [0, 0.62, 0], [0.38, 0.36, 0.38]),
      P('sphere', [0, 0.9, 0], [0.26, 0.26, 0.26]),
      P('cone', [0, 0.9, 0.18], [0.05, 0.16, 0.05], { color: '#ff8a3c', turn: [90, 0, 0] }),
      P('cylinder', [0, 1.09, 0], [0.2, 0.16, 0.2], { color: '#7a86a8' }),
    ],
  },
};

// ---- his sentence. German and English side by side, so that no setting is needed
const W = (re, kind, mehr = {}) => ({ re: new RegExp(`(?<![\\p{L}])(?:${re})(?![\\p{L}])`, 'giu'), kind, ...mehr }),
  G = '[\\p{L}]*';
const WORTE = [
  W(
    `(?:\\p{L}*?)(?:nadelwald|tannenwald|tannen|tanne|tannenbaum|tannenbäume|fichten?|kiefern?)|fir ?(?:trees?|forest)?|pines?|pine (?:trees?|forest)`,
    'trees',
    { form: 'fir' },
  ),
  W(`(?:laubwald|birkenwald|birken|eichen|birke|eiche|kirschbäume|kirschbaum|kirschblüten)|birch(?:es)?|oaks?|cherry trees?`, 'trees', {
    form: 'leaf',
  }),
  W(
    `(?:zauber|märchen|winter|regen|ur|herbst|nacht|kiefern|geister)?(?:wald|wälder|wäldchen|wäldern|dschungel)|hain|baum|bäume?n?|bäumchen|forests?|woods?|jungle|trees?`,
    'trees',
  ),
  W(`glühwürmchen|leuchtkäfer|glühwurm|irrlichter|lichtpunkte|fireflies|firefly|glow ?worms?`, 'fireflies'),
  W(`wasserfall|wasserfälle|waterfalls?`, 'water', { form: 'fall' }),
  W(`bergsee`, 'water', { form: 'lake', dazu: 'mountains' }),
  W(`(?:blumen|obst|rosen|gemüse|bauern)?g(?:arten|ärtchen)|garden`, 'flowers', { dazu: 'trees' }),
  W(`fluss|bach|bächlein|flüsschen|flüsse|river|stream|creek`, 'water', { form: 'river' }),
  W(`(?:berg|wald|spiegel)?see|teich|meer|ozean|wasser|tümpel|lake|pond|sea|ocean|water`, 'water', { form: 'lake' }),
  W(`(?:voll|halb)?mond(?:schein|licht)?s?|(?:full |half )?moon(?:light)?`, 'moon'),
  W(`sonne|sonnenuntergang|sonnenaufgang|sun|sunset|sunrise`, 'sun'),
  W(`planet(?:en)?|saturn|jupiter|planets?`, 'planet'),
  W(`sterne|sternen(?:himmel|zelt)|milchstraße|stars?|starry sky|milky way`, 'stars'),
  W(`nordlicht(?:ern?)?|polarlicht(?:ern?)?|aurora|northern lights`, 'aurora'),
  W(`schnee|schneefall|schneeflocken|schneien|schneit|snow|snowfall|snowflakes|snowing`, 'snow'),
  W(`regen|regnen|regnet|regentropfen|rain|raining`, 'rain'),
  W(`nebel|dunst|nebelschwaden|fog|mist`, 'mist'),
  W(`(?:lager)?feuer|feuerstelle|flammen?|(?:camp|bon)?fire|flames?`, 'fire'),
  W(`(?:himmels)?laternen?|lampions?|lichter|kerzen?|lanterns?|candles?|lights`, 'lanterns'),
  W(`blumen(?:wiese|meer|feld)?|blume|blüten|rosen|tulpen|sonnenblumen|mohn|lavendel|flowers?|roses?|tulips?|blossoms?`, 'flowers'),
  W(`gras|wiese|wiesen|rasen|schilf|grass|meadow|lawn|reeds?`, 'grass'),
  W(`berge?n?|gebirge|bergkette|gipfel|alpen|mountains?|peaks?`, 'mountains'),
  W(`schmetterlinge?n?|falter|butterfl(?:y|ies)|moths?`, 'butterflies'),
  W(`vogelschwarm|vögeln?|vogel|möwen|kraniche|schwalben|birds?|gulls?|cranes`, 'birds'),
  W(`wale?n?|walfisch|whales?`, 'fish', { name: 'Wal', size: 9, count: 1, at: [0, 7, 20], spread: 14, speed: 0.45, color: '#8fb8ff' }),
  W(`fisch(?:e|en|schwarm)?|aquarium|fish(?:es)?|school of fish`, 'fish'),
  ...[
    ['häus(?:er|chen)|haus|hütte|houses?|cabin|hut', 'haus'],
    ['leuchtturm|türme?|turm|lighthouse|towers?', 'turm'],
    ['burg|schloss|castle', 'burg'],
    ['brücke|brücken|bridge', 'bruecke'],
    ['pyramiden?|pyramids?', 'pyramide'],
    ['kugeln?|spheres?|balls?|orbs?', 'kugel'],
    ['würfel|cubes?', 'wuerfel'],
    ['ringe?|rings?', 'ring'],
    ['herz(?:en)?|hearts?', 'herz'],
    ['stern|star shape', 'stern'],
    ['spiralen?|spirals?|helix', 'spirale'],
    ['tor|torbogen|portal|bogen|gate|archway', 'tor'],
    ['boote?|segelboot|schiff|boats?|ships?', 'boot'],
    ['raketen?|rockets?', 'rakete'],
    ['(?:groß)?stadt|skyline|hochhäuser|city|skyscrapers?', 'stadt'],
    ['schneemann|schneemänner|snow ?man|snowmen', 'schneemann'],
  ].map(([re, f]) => W(re, 'shape', { forme: f })),
];
const ZAHL = {
  ein: 1,
  eine: 1,
  einen: 1,
  einem: 1,
  einer: 1,
  a: 1,
  an: 1,
  one: 1,
  zwei: 2,
  two: 2,
  drei: 3,
  three: 3,
  vier: 4,
  four: 4,
  fünf: 5,
  five: 5,
  sechs: 6,
  six: 6,
  sieben: 7,
  seven: 7,
  acht: 8,
  eight: 8,
  neun: 9,
  nine: 9,
  zehn: 10,
  ten: 10,
  zwölf: 12,
  twelve: 12,
  zwanzig: 20,
  twenty: 20,
  dreißig: 30,
  thirty: 30,
  fünfzig: 50,
  fifty: 50,
  hundert: 100,
  hundred: 100,
};
const FARBEN = [
  ['rot|rote[nrms]?|red', '#ff5548'],
  ['orange[nrms]?', '#ff9438'],
  ['gelb|gelbe[nrms]?|yellow', '#ffd84a'],
  ['gold|golden|goldene[nrms]?', '#ffc66b'],
  ['grün|grüne[nrms]?|green', '#63e07a'],
  ['türkis|türkise[nrms]?|turquoise|cyan', '#4fe0d2'],
  ['blau|blaue[nrms]?|blue', '#5a9bff'],
  ['lila|violett|violette[nrms]?|purple|violet', '#a878ff'],
  ['rosa|pink|pinke[nrms]?', '#ff8fc4'],
  ['weiß|weiße[nrms]?|white', '#f4f6ff'],
  ['silber|silbern|silberne[nrms]?|silver', '#c8d4ea'],
].map(([re, c]) => [new RegExp(`(?<!\\p{L})(?:${re})(?!\\p{L})`, 'iu'), c]);
const M = (re, s = '') => new RegExp(`(?<![\\p{L}])(?:${re})(?![\\p{L}])`, 'iu' + s),
  GR = [
    [M('riesig\\p{L}*|gigantisch\\p{L}*|gewaltig\\p{L}*|huge|giant|gigantic'), 2.4],
    [M('groß|große[nrms]?|hoh?e?[nrms]?|hoch|big|large|tall'), 1.6],
    [M('winzig\\p{L}*|tiny'), 0.3],
    [M('klein|kleine[nrms]?|niedrig\\p{L}*|small|little'), 0.6],
  ],
  ML = [
    [M('ganz viele|unzählige|tausende?|massenhaft|countless|thousands'), 3],
    [M('viele[nr]?|dichte[nrms]?|dicht|many|dense|lots of'), 1.9],
    [M('ein paar|einige|wenige|vereinzelte?|a few|some|several'), 0.35],
  ];
const FERN = M('in der ferne|weit weg|am horizont|hinten|in the distance|far away|on the horizon'),
  NAHE = M('ganz nah|direkt vor mir|vor mir|nah bei mir|right in front|close to me|next to me'),
  LINKS = M('links|left'),
  RECHTS = M('rechts|right'),
  UM = M('um mich herum|um mich|rundherum|ringsum|around me');
export const BAUT = M(
  `bau|baue|baust|bauen|gebaut|erschaff\\p{L}*|schaff\\p{L}*|erzeug\\p{L}*|mach|mache|machen|stell|stelle|setz|setze|pflanz\\p{L}*|zauber\\p{L}*|leg|lege|füg\\p{L}*|lass|lasst|zeig|gib|ich (?:möchte|will|hätte|brauche|wünsche)|noch (?:ein|eine|einen|mehr)|build|make|create|add|put|plant|grow|let|show|give|i (?:want|would like|need)`,
);
const WEG = M('ohne|kein|keine[nrms]?|weg|entfern\\p{L}*|lösch\\p{L}*|nimm|without|no|remove|delete|away'),
  AENDERT = [
    [M('dichter|mehr|voller|denser|more'), (d) => ({ count: d.count * 1.7 })],
    [M('lichter|weniger|dünner|sparser|fewer|less'), (d) => ({ count: Math.max(1, d.count * 0.55) })],
    [M('viel größer|viel höher|much bigger|much larger'), (d) => ({ size: d.size * 2.2 })],
    [M('größer|höher|bigger|larger|taller|higher'), (d) => ({ size: d.size * 1.45 })],
    [M('kleiner|niedriger|smaller|lower'), (d) => ({ size: d.size * 0.68 })],
    [M('heller|leuchtender|kräftiger|brighter|stronger'), (d) => ({ glow: d.glow * 1.5 })],
    [M('dunkler|schwächer|dezenter|sanfter|blasser|darker|dimmer|softer|fainter'), (d) => ({ glow: d.glow * 0.6 })],
    [M('schneller|lebhafter|faster|livelier'), (d) => ({ speed: Math.max(0.3, d.speed) * 1.7 })],
    [M('langsamer|ruhiger|slower|calmer'), (d) => ({ speed: d.speed * 0.55 })],
    [
      M('weiter(?!\\s+(?:weg|raus|hinaus|hinten|vorne?|links|rechts|oben|unten))|breiter|wider|broader'),
      (d) => ({ spread: d.spread * 1.5 }),
    ],
    [M('enger|schmaler|narrower|tighter'), (d) => ({ spread: d.spread * 0.65 })],
    [
      M('weiter weg|weiter hinten|ferner|farther|further away'),
      (d) => ({ at: [d.at[0] * 1.5, ...d.at.slice(1, -1), d.at.at(-1) + Math.max(2, Math.abs(d.at.at(-1)) * 0.5)], spread: d.spread }),
    ],
    [
      M('näher|nähe?r heran|closer|nearer'),
      (d) => ({ at: [d.at[0] * 0.7, ...d.at.slice(1, -1), Math.max(d.kind === 'trees' ? 5 : 1.4, d.at.at(-1) * 0.62)] }),
    ],
    [M('nach links|weiter links|to the left'), (d) => ({ at: [d.at[0] - Math.max(1.5, Math.abs(d.at.at(-1)) * 0.35), ...d.at.slice(1)] })],
    [
      M('nach rechts|weiter rechts|to the right'),
      (d) => ({ at: [d.at[0] + Math.max(1.5, Math.abs(d.at.at(-1)) * 0.35), ...d.at.slice(1)] }),
    ],
    [
      M('nach oben|weiter oben|höher in die luft|up'),
      (d) => ({
        at: d.at.length > 2 ? [d.at[0], d.at[1] + Math.max(0.4, d.size * 0.5), d.at[2]] : [d.at[0], Math.max(0.5, d.size * 0.5), d.at[1]],
      }),
    ],
  ];
// „Definier die Berge weiter aus“ is neither wider nor more of them: it wants the same thing drawn finer
const FEINER = M(
  `(?:noch\\s+)?(?:viel\\s+|etwas\\s+|weiter\\s+)?(?:aus|heraus)?(?:definier\\p{L}*|zuarbeiten|arbeite\\p{L}*|gearbeitet\\p{L}*|gestalte\\p{L}*)(?:\\s+(?:weiter|besser|genauer|mehr))?|weiter\\s+aus|(?:mehr|weitere)\\s+(?:details?|einzelheiten|struktur|kontur\\p{L}*)|(?:viel\\s+)?(?:detaillierter|detailreicher|genauer|feiner|schärfer|plastischer|realistischer|schöner|deutlicher)\\p{L}*|(?:more\\s+)?(?:details?|detailed|defined|realistic|refined)|(?:flesh|work)(?:\\s+(?:it|them))?\\s+out|out\\s+further|(?:re|further\\s+)?define|elaborate|refine|further(?!\\s+(?:away|back|left|right|up|down|apart|to))|finer|sharper`,
  'g',
);
// „weiter weg“ is a place, not „weg“: what he only wants farther off must never vanish
const ORT = M(
  '(?:weit(?:er)?|noch weiter|ein (?:stück|bisschen) weiter|etwas weiter)\\s+(?:weg|raus|draußen|hinaus)|(?:far|further|farther|a bit|a little)\\s+(?:away|out)',
  'g',
);
const STIMMUNG = [
  [M('nacht|nachts|abend|dunkelheit|night|evening'), 'nacht'],
  [M('nebelig|neblig|foggy|misty'), 'nebel'],
  [M('nordlicht\\p{L}*|polarlicht\\p{L}*|northern lights|aurora'), 'polar'],
  [M('sternen\\p{L}*|weltraum|weltall|all|starry sky|space|milky way'), 'sterne'],
];
const LAND = M('landschaft|hügel|hügelland|hügelig\\p{L}*|täler|tal|landscape|hills?|valleys?'),
  ZURUECK = M('rückgängig|nimm das zurück|mach das zurück|zurücknehmen|doch nicht|undo|take that back'),
  ALLES = M(
    'alles weg|alles löschen|alles leer|von vorn|leer(?:e|en)? (?:den|das|the)?\\s*(?:raum|room)?|mach (?:es )?leer|raum leeren|neu anfangen|clear (?:the room|everything|all)|remove everything|start over',
  );
const FRAGE =
  /^\s*(?:was|wer|wie|warum|wieso|wo|wann|welche\p{L}*|kannst du mir (?:sagen|erklären)|what|who|how|why|where|when|which)(?!\p{L})/iu;

// deute(sentence, scene, { frei }) → { ops, mood, land, unknown }. frei = this is an empty room to create in: naming a thing is enough, elsewhere he has to say that it should be built.
// unknown = he wants something built that the room does not know by itself: that is work for an AI, and the room says so
export function deute(satz, s = leer(), { frei = true } = {}) {
  const t =
      ' ' +
      String(satz ?? '')
        .replace(/[\u0000-\u001f]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 600) +
      ' ',
    ops = [],
    aus = { ops, mood: null, land: false, unknown: false, words: [] };
  if (t.length < 4) return aus;
  if (ZURUECK.test(t) && t.length < 60) {
    ops.push({ op: 'undo' });
    return aus;
  }
  if (ALLES.test(t) && t.length < 60) {
    ops.push({ op: 'clear' });
    return aus;
  }
  const wort = t.match(
    /^\s*(?:bitte\s+)?(?:schreibe?|write)\s+(?:bitte\s+|mir\s+|hier\s+|das wort\s+|the word\s+)*[„“"]?(.{1,80}?)[“”"]?(?:\s+(?:hin|in die luft|in the air))?[.!]?\s*$/iu,
  );
  if (wort && !/^(?:(?:mir|hier|bitte)\s+)*(?:eine?[nmr]?|an?)\s/iu.test(wort[1]) && !GEHEIM.test(wort[1])) {
    ops.push({ op: 'add', kind: 'words', text: wort[1] });
    return aus;
  }
  const baut = BAUT.test(t),
    frage = FRAGE.test(t) || (/\?\s*$/.test(t) && !/^\s*(?:kannst|könntest|baust|machst|can|could|would)(?!\p{L})/iu.test(t));
  if (frage || (!frei && !baut)) return aus;
  // words that were found, each at its place; a longer word swallows the shorter one inside it ("Wasserfall" is no "Wasser")
  const funde = [];
  for (const w of WORTE) for (const m of t.matchAll(w.re)) funde.push({ w, von: m.index, bis: m.index + m[0].length, wort: m[0] });
  funde.sort((a, b) => a.von - b.von || b.bis - a.bis);
  const l = [];
  for (const f of funde) if (!l.length || f.von >= l.at(-1).bis) l.push(f);
  // "bei Mondschein", "im Regen" describe; what they need is there anyway. A word right after "wie" is only a comparison
  let grenze_ = false;
  const ohne_ = (x) => x.replace(ORT, ' '),
    nach = (f) => {
      const i = l.indexOf(f),
        a = i ? l[i - 1].bis : 0,
        davor = t.slice(a, f.von),
        schnitt = Math.max(
          davor.lastIndexOf(','),
          davor.lastIndexOf(' und '),
          davor.lastIndexOf(' and '),
          davor.lastIndexOf(' mit '),
          davor.lastIndexOf(' with '),
          davor.lastIndexOf('.'),
        );
      return {
        davor: schnitt >= 0 ? davor.slice(schnitt) : davor,
        danach: t.slice(f.bis, l[i + 1]?.von ?? t.length).split(/[,.;]| und | and | mit | with /)[0],
      };
    };
  for (const f of l) {
    const { davor, danach } = nach(f),
      k = KINDS[f.w.kind],
      um = davor + ' ' + danach;
    if (M('wie(?: ein\\p{L}*)?|like(?: an?)?').test(davor.slice(-9))) continue;
    const steht = s.things.findLast((d) => d.kind === f.w.kind && (f.w.kind !== 'shape' || d.name === FORMEN[f.w.forme].name)),
      weg = WEG.test(ohne_(davor)) || M('weg|raus|entfernen|löschen|away').test(ohne_(danach));
    if (weg) {
      if (steht) ops.push(f.w.kind === 'shape' ? { op: 'remove', id: steht.id } : { op: 'remove', kind: f.w.kind, all: true });
      continue;
    }
    const farbe = FARBEN.find(([re]) => re.test(um))?.[1],
      gr = GR.find(([re]) => re.test(davor))?.[1],
      ml = ML.find(([re]) => re.test(davor))?.[1],
      zw = davor
        .toLowerCase()
        .match(/(?<!\p{L})(\p{L}+|\d+)(?!\p{L})/gu)
        ?.findLast((x) => /^\d+$/.test(x) || ZAHL[x] > 1 || ZAHL[x] === 1),
      zn = zw ? (/^\d+$/.test(zw) ? Number(zw) : ZAHL[zw]) : null,
      einzeln =
        /^(?:\p{L}*baum|bäumchen|tree|eiche|birke|tanne|fichte|kiefer|pine|oak|glühwurm|blume|flower|vogel|bird|fisch|laterne|kerze|lantern|candle|schmetterling|butterfly|falter)$/iu.test(
          f.wort,
        );
    const fein = um.search(FEINER) >= 0,
      rest = um.replace(FEINER, ' '),
      aend = AENDERT.filter(([re]) => re.test(rest));
    if (steht && fein) {
      if (k.fine && (steht.detail ?? 1) < FEINSTE) aend.push([null, (d) => ({ detail: (d.detail ?? 1) + 1 })]);
      else if (!aend.length && !farbe) {
        grenze_ = true;
        continue;
      }
    }
    /* as fine as it gets: that is for an AI to say or to solve, the room does not pretend */ if (
      steht &&
      (aend.length || (farbe && !M('noch|weitere\\p{L}*|another|more').test(davor)))
    ) {
      const v = { op: 'change', id: steht.id, ...(farbe ? { color: farbe } : {}) };
      for (const [, g] of aend) Object.assign(v, g({ ...steht, ...v }));
      ops.push(v);
      continue;
    }
    const x = { op: 'add', kind: f.w.kind };
    for (const n of ['form', 'name', 'size', 'count', 'at', 'spread', 'speed', 'color']) if (f.w[n] !== undefined) x[n] = f.w[n];
    if (f.w.forme) {
      const { name, ...g } = FORMEN[f.w.forme];
      Object.assign(x, structuredClone(g), { name });
    }
    if (farbe) x.color = farbe;
    if (gr) x.size = (x.size ?? k.size[0]) * gr;
    if (ml) x.count = Math.round((x.count ?? k.count[0]) * ml);
    if (k.count[2] > 1 && (zn > 1 || (zn === 1 && einzeln) || (einzeln && !ml))) {
      x.count = Math.min(k.count[2], zn ?? 1);
      if (x.count < 4 && f.w.kind === 'trees') {
        x.size = (x.size ?? k.size[0]) * 1.15;
        x.at = [0, 6];
        x.spread = x.count > 1 ? 5 : 1;
      }
    }
    if (gr < 1 && /wald|wood|forest|see|teich|lake|pond/iu.test(f.wort)) {
      delete x.size;
      if (gr) x.spread = (x.spread ?? k.spread[0]) * 0.62;
      if (f.w.kind === 'trees') {
        x.count = Math.round((x.count ?? k.count[0]) * 0.7);
        x.size = k.size[0] * 0.85;
      }
    } // "ein kleiner Wald" is a small wood, not one of small trees
    const at = [...(x.at ?? k.at)],
      z = at.length - 1;
    if (FERN.test(um) && !['moon', 'sun', 'stars', 'aurora', 'mountains'].includes(f.w.kind))
      at[z] = Math.max(16, at[z] < 30 ? at[z] * 2.6 : at[z] * 1.2);
    else if (NAHE.test(um)) at[z] = f.w.kind === 'trees' ? 5 : Math.min(at[z], 2.6);
    if (LINKS.test(um)) at[0] -= Math.max(2, Math.abs(at[z]) * 0.6);
    else if (RECHTS.test(um)) at[0] += Math.max(2, Math.abs(at[z]) * 0.6);
    if (UM.test(um) || (UM.test(t) && ['trees', 'flowers', 'grass', 'fireflies', 'lanterns'].includes(f.w.kind))) {
      at[0] = 0;
      at[z] = 0;
    }
    if (at.some((n, i) => n !== (x.at ?? k.at)[i])) x.at = at;
    if (steht && !k.one && f.w.kind !== 'shape' && !zn) {
      ops.push({
        op: 'change',
        id: steht.id,
        ...x,
        op: 'change',
        kind: undefined,
        count: steht.count * (M('noch|mehr|weitere\\p{L}*|more|another').test(davor) ? 1.6 : 1),
        at: x.at ?? steht.at,
      });
      continue;
    }
    if (f.w.dazu && !s.things.some((d) => d.kind === f.w.dazu) && !l.some((y) => y.w.kind === f.w.dazu))
      ops.push({ op: 'add', kind: f.w.dazu, ...(f.w.dazu === 'trees' ? { count: 5, form: 'leaf' } : {}) });
    /* a mountain lake lies between mountains */ ops.push(x);
    if (aus.words.length < 3)
      aus.words.push(f.wort.toLowerCase().replace(/n$/, '') === k.name.toLowerCase() ? k.name : f.wort[0].toUpperCase() + f.wort.slice(1));
  }
  // "größer", "etwas dunkler", "in blau": the last thing is meant, or everything
  if (!l.length && s.things.length) {
    const d = s.things.find((d) => d.id === s.last) ?? s.things.at(-1),
      farbe = FARBEN.find(([re]) => re.test(t))?.[1],
      fein = t.search(FEINER) >= 0,
      rest = t.replace(FEINER, ' '),
      aend = AENDERT.filter(([re]) => re.test(rest)),
      alle = M('alles|insgesamt|everything|all of it').test(t);
    const mehr = (y) => fein && KINDS[y.kind].fine && (y.detail ?? 1) < FEINSTE;
    if (aend.length || (farbe && t.length < 60) || (fein && t.length < 80 && (alle ? s.things : [d]).some(mehr)))
      for (const y of alle ? s.things : [d]) {
        const v = { op: 'change', id: y.id, ...(farbe ? { color: farbe } : {}), ...(mehr(y) ? { detail: (y.detail ?? 1) + 1 } : {}) };
        if (!aend.length && !farbe && !v.detail) continue;
        for (const [, g] of aend) Object.assign(v, g({ ...y, ...v }));
        ops.push(v);
      }
    else if (fein && t.length < 80) grenze_ = true;
    else if (WEG.test(ohne_(t)) && t.length < 40 && M('das|es|den|die|that|it|this').test(t)) ops.push({ op: 'remove', id: d.id });
  }
  for (let i = ops.length - 1; i >= 0; i--) {
    const o = ops[i],
      d = o.op === 'change' && s.things.find((d) => d.id === o.id);
    if (!d) continue;
    for (const f of STUMM[d.kind] ?? []) delete o[f];
    if (!Object.keys(o).some((f) => !['op', 'id', 'kind'].includes(f))) {
      ops.splice(i, 1);
      grenze_ = true;
    }
  }
  if (grenze_ && !ops.length) {
    aus.unknown = true;
    return aus;
  }
  const st = STIMMUNG.find(([re]) => re.test(t));
  if (st && (l.length || baut || frei)) aus.mood = st[1];
  if (
    aus.mood === 'nacht' &&
    ops.some((o) => o.op === 'add') &&
    !ops.some((o) => ['stars', 'sun'].includes(o.kind)) &&
    !s.things.some((d) => d.kind === 'stars')
  )
    ops.push({ op: 'add', kind: 'stars' });
  if (LAND.test(t) && !WEG.test(t)) aus.land = true;
  aus.unknown =
    !ops.length &&
    !aus.land &&
    !aus.mood &&
    baut &&
    !/^\s*(?:ich (?:möchte|will|würde)|i (?:want|would like) to)(?!.*(?:bau|erschaff|build|creat))/iu.test(t);
  return aus;
}
// all that was sent would change nothing one could see: then the room says this instead of what the AI believed to have done. weg = from tue(), n = how many steps there were
const HEISST = {
  size: ['Größe', 'size'],
  count: ['Anzahl', 'number'],
  spread: ['Umkreis', 'spread'],
  at: ['Ort', 'place'],
  color: ['Farbe', 'color'],
  speed: ['Tempo', 'speed'],
  glow: ['Helligkeit', 'brightness'],
  form: ['Form', 'form'],
  detail: ['Feinheit', 'detail'],
};
export function ehrlich(s, weg, n, en = false) {
  if (!n || weg.length < n || !weg.every((w) => w.stumm)) return null;
  const kind = weg[0].stumm,
    voll = (s.things.findLast((d) => d.kind === kind)?.detail ?? 1) >= FEINSTE,
    l = kann(kind)
      .filter((f) => f !== 'detail' || !voll)
      .map((f) => HEISST[f][en ? 1 : 0]),
    was = l.length > 1 ? `${l.slice(0, -1).join(', ')} ${en ? 'and' : 'und'} ${l.at(-1)}` : l[0];
  return en
    ? `I cannot change that here. For “${KINDS[kind].en}” I can change ${was}.${voll ? ' They are drawn as finely as it goes.' : ''}`
    : `Das kann ich hier nicht ändern. Bei „${KINDS[kind].name}“ gehen ${was}.${voll ? ' Feiner zeichnen kann ich sie nicht.' : ''}`;
}
// in few words, for the line under what he said and for the reply to an AI
export const benenne = (getan, s, en = false) => [
  ...new Set(
    getan
      .filter((g) => g.kind)
      .map((g) => {
        const d = s.things.find((d) => d.id === g.id),
          k = KINDS[g.kind];
        return d?.name ?? (en ? k.en : k.name);
      }),
  ),
];
export const inWorten = (s) =>
  s.things
    .map(
      (d) =>
        `${d.id}: ${d.name ?? KINDS[d.kind].name}${d.form && d.form !== 'mixed' ? ` (${d.form})` : ''}, Anzahl ${d.count}, Größe ${d.size}, Umkreis ${d.spread}, Ort ${JSON.stringify(d.at)}${d.color ? `, ${d.color}` : ''}${d.speed !== 1 ? `, Tempo ${d.speed}` : ''}${d.glow !== 1 ? `, Helligkeit ${d.glow}` : ''}${KINDS[d.kind].fine ? `, Feinheit ${d.detail ?? 1} von ${FEINSTE}` : ''}${d.text ? `, „${d.text}“` : ''}${d.parts ? `, ${d.parts.length} Teile` : ''}, von ${d.by}`,
    )
    .join('\n');
