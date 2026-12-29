// A game as plain data: what the concept consists of, which numbers and building blocks the program knows, and how a sentence changes them. Runs in the browser and in Node, without files and without a server.
// The point of it: whoever flies through the game and says "faster" must not wait. Therefore three steps, always the quickest one that is enough:
//   1 value    a number of the running game                        at once, no AI, in the same picture
//   2 block    something the program can do already is switched on   at once, no AI, in the same picture
//   3 rule     new behaviour: the AI writes it as "when, then"        beside the game, which goes on until the new rule takes its place
//   0 concept  it touches what the game rests on                      the room says why and recommends going back; the person decides
// A rule is data as well, never a program: that is why it can be tried out before anybody meets it, taken back, and handed on with the room.
const klemm = (x, a, b) => Math.max(a, Math.min(b, x)),
  hat = (o, k) => Object.hasOwn(o, k),
  zahl = (x, sonst) => (Number.isFinite(x) ? x : sonst);
const kurz = (s, n) => {
  const t = String(s ?? '')
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return t.length <= n ? t : t.slice(0, n - 1).trimEnd() + '…';
};

// ---- how a room of this kind works. This is the standard; a room file may bring its own (look at `pruefeWeg`), so that somebody can have a room that asks other things
// touches: which other places rest on this one. An answer that changes there makes them questionable, and that is what the recommendation to go back is made of
export const WEG = {
  places: [
    { id: 'world', title: 'Welt', ask: 'Wo spielt es, und wie fühlt es sich dort an?', touches: ['goal', 'danger'] },
    { id: 'do', title: 'Was du tust', ask: 'Was tust du dort immer wieder?', touches: ['goal', 'danger', 'feel'] },
    { id: 'goal', title: 'Ziel', ask: 'Woran merkst du, dass du es geschafft hast?', touches: ['danger'] },
    { id: 'danger', title: 'Gefahr', ask: 'Was kann schiefgehen? Es darf auch nichts sein.', touches: [] },
    { id: 'feel', title: 'Gefühl', ask: 'Wie soll sich die Bewegung anfühlen?', touches: [] },
  ],
  back: 2 /* so many places have to be thought over anew before the room recommends going back */,
};
const NAME = /^[a-z][a-z0-9-]{0,23}$/;
export function pruefeWeg(x) {
  if (!x || typeof x !== 'object') return WEG;
  const da = new Set(),
    l = (Array.isArray(x.places) ? x.places : [])
      .slice(0, 7)
      .map((p) => {
        const id = String(p?.id ?? '');
        if (!NAME.test(id) || da.has(id) || !kurz(p.title, 24)) return null;
        da.add(id);
        return { id, title: kurz(p.title, 24), ask: kurz(p.ask, 120), touches: Array.isArray(p.touches) ? p.touches.map(String) : [] };
      })
      .filter(Boolean);
  if (l.length < 2) return WEG;
  for (const p of l) p.touches = [...new Set(p.touches)].filter((t) => da.has(t) && t !== p.id);
  return { places: l, back: klemm(Math.round(zahl(x.back, 2)), 1, 6) };
}

// ---- the numbers. [smallest, largest, start, word]
export const WERTE = {
  speed: [4, 48, 17, 'Tempo'],
  turn: [0.3, 2.4, 1, 'Wendigkeit'],
  weight: [0, 1, 0.12, 'Schwere'],
  height: [40, 420, 130, 'Deine Flughöhe'],
  hour: [0, 24, 18.9, 'Tageszeit'],
  storm: [0, 1, 0, 'Gewitter'],
  haze: [0, 1, 0.3, 'Dunst'],
  clouds: [0, 2, 0.55, 'Wolken'],
  base: [120, 900, 340, 'Höhe der Wolken'],
  rain: [0, 1, 0, 'Regen'],
  lights: [4, 70, 22, 'Lichter'],
  size: [0.5, 3.5, 1.2, 'Größe der Lichter'],
  drift: [0, 1, 0.15, 'Lichter weichen aus'],
  birds: [1, 14, 5, 'Vögel je Licht'],
  wild: [0, 1, 0.5, 'Lebhaftigkeit des Schwarms'],
  close: [0.4, 3, 1, 'Abstand des Schwarms'],
  goal: [10, 500, 150, 'Vögel bis zum Ziel'],
  loss: [0, 20, 6, 'Vögel, die ein Treffer kostet'],
  music: [0, 1, 0.6, 'Musik'],
};
export const WORT = { floor: ['clouds', 'water', 'none'], verb: ['gather', 'lead', 'dodge'], steer: ['wings', 'look'] };
// ---- the building blocks: ready made, only switched on. n = how many are around at the same time, speed = how lively
export const BAUSTEINE = {
  rings: { name: 'Ringe', n: [0, 14], start: 6 },
  storms: { name: 'Sturmzellen', n: [0, 14], start: 5 },
  winds: { name: 'Aufwinde', n: [0, 12], start: 5 },
  hunters: { name: 'Jäger', n: [0, 8], start: 3 },
  trail: { name: 'Lichtspur', n: [0, 1], start: 1 },
  stars: { name: 'Sternschnuppen', n: [0, 12], start: 5 },
};
export const VERBEN = {
  gather: { name: 'Sammeln', kreis: ['Licht erreichen', 'Es wird ein Vogel', 'Dein Schwarm wächst'] },
  lead: { name: 'Führen', kreis: ['Ring ansteuern', 'Der Schwarm folgt', 'Der Weg geht weiter'] },
  dodge: { name: 'Ausweichen', kreis: ['Der Sturm kommt', 'Du weichst aus', 'Es wird enger'] },
};

// ---- rules: when, then
export const WANN = ['start', 'light', 'ring', 'hit', 'every', 'above', 'below', 'flock', 'fast', 'turn'],
  TUT = ['value', 'flock', 'birds', 'spawn', 'flash', 'tone', 'push'],
  FORM = ['sphere', 'ring', 'arrow', 'scatter', 'spiral', 'follow'];
const wert = (k, x) => klemm(x, WERTE[k][0], WERTE[k][1]);
export function pruefeRegel(r, n = 1) {
  if (!r || typeof r !== 'object' || !WANN.includes(r.when?.on)) return null;
  const tu = (Array.isArray(r.do) ? r.do : [])
    .slice(0, 6)
    .map((d) => {
      if (!TUT.includes(d?.what)) return null;
      const lang = klemm(zahl(d.for, 4), 0.2, 60);
      switch (d.what) {
        case 'value': {
          if (!hat(WERTE, d.key ?? '') || !['to', 'add', 'times'].some((k) => Number.isFinite(d[k]))) return null;
          const o = { what: 'value', key: d.key, for: lang };
          if (Number.isFinite(d.to)) o.to = wert(d.key, d.to);
          else if (Number.isFinite(d.add)) o.add = klemm(d.add, -WERTE[d.key][1], WERTE[d.key][1]);
          else o.times = klemm(d.times, 0.1, 5);
          return o;
        }
        case 'flock':
          return FORM.includes(d.form) ? { what: 'flock', form: d.form, for: lang } : null;
        case 'birds':
          return Number.isFinite(d.add) ? { what: 'birds', add: Math.round(klemm(d.add, -30, 30)) } : null;
        case 'spawn':
          return ['light', 'ring', 'star'].includes(d.block)
            ? { what: 'spawn', block: d.block, n: Math.round(klemm(zahl(d.n, 1), 1, 12)) }
            : null;
        case 'flash':
          return { what: 'flash', strength: klemm(zahl(d.strength, 0.5), 0.1, 1) };
        case 'tone':
          return { what: 'tone', note: Math.round(klemm(zahl(d.note, 64), 36, 88)) };
        case 'push':
          return { what: 'push', up: klemm(zahl(d.up, 0), -30, 40), ahead: klemm(zahl(d.ahead, 0), -10, 40) };
      }
    })
    .filter(Boolean);
  if (!tu.length) return null;
  const on = r.when.on,
    von = {
      every: [1, 120, 10],
      above: [20, 800, 250],
      below: [5, 400, 40],
      flock: [1, 600, 50],
      fast: [4, 80, 30],
      light: [1, 50, 1],
      ring: [1, 50, 1],
      hit: [1, 20, 1],
      turn: [0.2, 3, 1],
      start: [0, 0, 0],
    }[on];
  return {
    id: NAME.test(r.id ?? '') ? r.id : 'rule-' + n,
    name: kurz(r.name, 40) || 'Regel',
    when: { on, n: klemm(zahl(r.when.n, von[2]), von[0], von[1]) },
    do: tu,
  };
}

// ---- the game itself. Whatever comes in, something playable comes out
export function pruefeSpiel(x) {
  const g = { v: Math.max(0, Math.round(zahl(x?.v, 0))) };
  for (const [k, w] of Object.entries(WERTE)) g[k] = klemm(zahl(x?.[k], w[2]), w[0], w[1]);
  for (const [k, l] of Object.entries(WORT)) g[k] = l.includes(x?.[k]) ? x[k] : l[0];
  g.blocks = {};
  for (const [k, b] of Object.entries(BAUSTEINE)) {
    const n = zahl(x?.blocks?.[k], 0);
    if (n > 0) g.blocks[k] = Math.round(klemm(n, 1, b.n[1]));
  }
  g.rules = [];
  for (const [i, r] of (Array.isArray(x?.rules) ? x.rules : []).slice(0, 12).entries()) {
    const q = pruefeRegel(r, i + 1);
    if (q && !g.rules.some((y) => y.id === q.id)) g.rules.push(q);
  }
  return g;
}
export const GRUND = () => pruefeSpiel({});
// d = { set: { speed: 20 }, blocks: { rings: 6 | 0 }, rules: [ … ], drop: ['rule-1'] }  → the game afterwards. Nothing else can be changed from outside
export function wende(g, d) {
  const n = { ...g, blocks: { ...g.blocks, ...(d?.blocks ?? {}) }, rules: [...g.rules] };
  for (const [k, v] of Object.entries(d?.set ?? {})) if (hat(WERTE, k) || hat(WORT, k)) n[k] = v;
  for (const id of d?.drop ?? []) n.rules = n.rules.filter((r) => r.id !== id);
  for (const r of d?.rules ?? []) {
    const q = pruefeRegel(r, n.rules.length + 1);
    if (!q) continue;
    const i = n.rules.findIndex((y) => y.id === q.id);
    if (i >= 0) n.rules[i] = q;
    else n.rules.push(q);
  }
  n.v = g.v + 1;
  return pruefeSpiel(n);
}

// ---- what a sentence means for a running game, without any AI. Everything found is done at once; what is left over goes to the AI
const Z = {
  null: 0,
  ein: 1,
  eine: 1,
  einen: 1,
  zwei: 2,
  drei: 3,
  vier: 4,
  fünf: 5,
  sechs: 6,
  sieben: 7,
  acht: 8,
  neun: 9,
  zehn: 10,
  zwanzig: 20,
  fünfzig: 50,
  hundert: 100,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  eight: 8,
  ten: 10,
  twenty: 20,
  fifty: 50,
};
const L = '(?<![\\p{L}\\d])',
  E = '(?![\\p{L}\\d])',
  re = (s) => new RegExp(L + '(?:' + s + ')' + E, 'iu');
const SEHR = re('viel|deutlich|richtig|sehr|stark|doppelt so|much|a lot|way|far|really|twice as'),
  WENIG = re('etwas|bisschen|leicht|minimal|kleines|bit|slightly|little|tad'),
  NEIN = re('ohne|kein|keine|keinen|keinem|weg|raus|nicht mehr|entfern\\p{L}*|no|without|remove|no more|gone|drop'),
  MEHR = re('mehr|more|zusätzlich\\p{L}*|weitere|noch'),
  WENIGER = re('weniger|fewer|less|zu viele?|too many|too much'),
  ZUSEHR = re('zu|too');
const ART = [
  // word, value, direction, factor (or absolute steps for values that count in hours)
  ['schneller|flotter|rasanter|faster|quicker', 'speed', 1],
  ['langsamer|gemächlicher|slower', 'speed', -1],
  ['(?:zu|too) (?:schnell|fast)', 'speed', -1],
  ['nicht (?:mehr )?(?:so|ganz so) schnell|not (?:so|as|that) fast', 'speed', -1],
  ['(?:zu|too) (?:langsam|slow|träge)', 'speed', 1],
  ['mehr tempo|mehr geschwindigkeit|more speed', 'speed', 1],
  ['weniger tempo|weniger geschwindigkeit|less speed', 'speed', -1],
  ['wendiger|direkter|enger\\p{L}* kurven|more agile|nimbler|sharper turns', 'turn', 1],
  ['träger|weiter\\p{L}* kurven|weicher\\p{L}* (?:kurven|steuerung|lenkung)|smoother turns|wider turns|less twitchy', 'turn', -1],
  ['(?:zu|too) (?:empfindlich|nervös|zappelig|twitchy|sensitive)', 'turn', -1],
  ['schwerer(?= fliegen| sein)|mehr gewicht|mehr schwerkraft|more gravity|heavier', 'weight', 1],
  ['schwerelos\\p{L}*|leichter fliegen|weniger schwerkraft|less gravity|weightless|lighter(?: flight)?', 'weight', -1],
  ['höher|weiter oben|weiter hinauf|higher', 'height', 1],
  ['tiefer|niedriger|näher an (?:den|die) wolken|weiter unten|lower|closer to the clouds', 'height', -1],
  ['mehr nebel|mehr dunst|nebliger|dunstiger|foggier|more fog|hazier', 'haze', 1],
  ['weniger nebel|weniger dunst|klarer\\p{L}*|less fog|clearer', 'haze', -1],
  [
    'wolken (?:\\p{L}+ ){0,4}(?:direkt|knapp|zu nah|dicht) (?:über|überm|am|auf)|wolken (?:\\p{L}+ ){0,6}(?:höher|weiter oben|weiter hinauf|zu tief)|höhere wolken|clouds (?:\\p{L}+ ){0,6}(?:higher|too low)|higher clouds',
    'base',
    1,
  ],
  [
    'wolken (?:\\p{L}+ ){0,6}(?:tiefer|niedriger|zu hoch)|tiefere wolken|clouds (?:\\p{L}+ ){0,6}(?:lower|too high)|lower clouds',
    'base',
    -1,
  ],
  ['weniger regen|less rain', 'rain', -1],
  ['mehr regen|stärker\\p{L}* regen|regnen|regen|regnet|more rain|rain', 'rain', 1],
  ['mehr (?:\\p{L}+ )?(?:wolken|wolkentürme|türme)|more (?:clouds|towers)|größere wolken|bigger clouds', 'clouds', 1],
  ['weniger (?:wolken|wolkentürme|türme)|fewer (?:clouds|towers)', 'clouds', -1],
  ['mehr lichter|mehr licht(?= zum| zu )|more lights', 'lights', 1],
  ['weniger lichter|fewer lights', 'lights', -1],
  ['(?:zu|too) (?:viele|many) (?:lichter|lights)', 'lights', -1],
  ['(?:zu|too) (?:wenige?|few) (?:lichter|lights)', 'lights', 1],
  [
    'größere lichter|lichter (?:\\p{L}+ ){0,3}größer|bigger lights|larger lights|lights (?:\\p{L}+ ){0,3}(?:bigger|larger)|lichter (?:\\p{L}+ ){0,2}zu klein|lights (?:\\p{L}+ ){0,2}too small',
    'size',
    1,
  ],
  [
    'kleinere lichter|lichter (?:\\p{L}+ ){0,3}kleiner|smaller lights|lights (?:\\p{L}+ ){0,3}smaller|lichter (?:\\p{L}+ ){0,2}zu groß|lights (?:\\p{L}+ ){0,2}too big',
    'size',
    -1,
  ],
  ['mehr vögel|more birds|größerer schwarm|bigger (?:flock|swarm)|bigger flock', 'birds', 1],
  ['weniger vögel|fewer birds|kleinerer schwarm|smaller (?:flock|swarm)', 'birds', -1],
  ['(?:zu|too) (?:viele|many) (?:vögel|birds)', 'birds', -1],
  ['(?:zu|too) (?:wenige?|few) (?:vögel|birds)', 'birds', 1],
  [
    'lebendiger\\p{L}*|lebhafter\\p{L}*|dynamischer\\p{L}*|wilder\\p{L}*|chaotischer\\p{L}*|livelier|wilder|more dynamic|more alive',
    'wild',
    1,
  ],
  ['ruhiger\\p{L}*|geordneter\\p{L}*|calmer|quieter|more orderly', 'wild', -1],
  ['enger (?:zusammen|beieinander)|dichter(?:er schwarm| zusammen| beieinander)|closer together|tighter', 'close', -1],
  ['weiter auseinander|lockerer\\p{L}*|further apart|looser', 'close', 1],
  ['kürzer\\p{L}*|shorter', 'goal', -1],
  ['länger\\p{L}*|longer', 'goal', 1],
  ['schwieriger|schwerer|anspruchsvoller|harder|more difficult|tougher|(?:zu|too) (?:leicht|einfach|easy)', '*', 1],
  ['einfacher|leichter|easier|(?:zu|too) (?:schwer|schwierig|hard|difficult)', '*', -1],
  ['lauter|louder', 'music', 1],
  ['leiser|softer music|musik (?:\\p{L}+ )?leiser', 'music', -1],
  ['mehr (?:gewitter|sturm|blitze)|stürmischer|stormier|more (?:lightning|storm)', 'storm', 1],
  ['weniger (?:gewitter|sturm|blitze)|less (?:lightning|storm)|fewer lightning', 'storm', -1],
].map(([w, k, r]) => [re(w), k, r]);
const STUNDE = [
  ['sonnenaufgang|morgen(?:s|licht|rot|dämmerung)?|früh am morgen|dawn|sunrise|morning', 6.6],
  ['mittags?|mittagssonne|noon|midday', 12.5],
  ['tag|tags(?:über)?|heller tag|tageslicht|day|daytime|daylight', 11],
  ['nachmittags?|afternoon', 15.5],
  ['sonnenuntergang|abend(?:s|licht|rot|sonne|dämmerung)?|letztes licht|goldene stunde|dusk|sunset|evening|last light|golden hour', 18.9],
  ['nachts?|sternenhimmel|mitternacht|night|midnight|starry', 23.5],
].map(([w, h]) => [re(w), h]);
const BLOCK = [
  ['rings', 'ringe?n?|tore?n?|reifen|rings?|gates?|hoops?'],
  ['storms', 'sturmzellen?|gewitterwolken?|gewitterzellen?|dunkle\\p{L}* wolken?|storm ?cells?|dark clouds?|thunderclouds?'],
  ['winds', 'aufwinde?n?|thermik|windkanäle?n?|wind(?:strom|ströme)?|updrafts?|thermals?|wind'],
  [
    'hunters',
    'jäger\\p{L}*|gegner\\p{L}*|feinde?n?|raubvögel\\p{L}*|raubvogel|falken?|verfolger|hunters?|enem(?:y|ies)|falcons?|hawks?|predators?',
  ],
  ['trail', 'licht(?:spur|schweif)|spur(?: aus licht)?|schweif|light trail|trail'],
  ['stars', 'sternschnuppen?|meteore?n?|shooting stars?|meteors?'],
].map(([k, w]) => [k, re(w)]);
const STURM = re('gewitter|sturm|stürme|blitze?|thunderstorms?|storms?|lightning'),
  WETTER = re('kein (?:gewitter|sturm)|no storm|gutes wetter|clear sky|klarer himmel'),
  UNWETTER = re('(?:richtig\\p{L}*|echt\\p{L}*|schlecht\\p{L}*|mehr|real|bad|proper|more) (?:\\p{L}+ )?(?:wetter|weather)|unwetter');
// what a game rests on. Found while the game already runs, it is a matter for the concept
const TIEF = {
  verb: [
    ['lead', 'führen|hindurchführen|leiten|parcours|rennen|wettrennen|race|racing|guide|lead'],
    ['dodge', 'ausweichen|überleben|fliehen|flüchten|dodge|survive|escape|avoid'],
    ['gather', 'sammeln|einsammeln|aufsammeln|collect|gather'],
  ],
  floor: [
    ['water', 'meer|ozean|see|wasser|sea|ocean|lake|water'],
    ['none', 'weltall|weltraum|all|im nichts|space|outer space'],
    ['clouds', 'wolken|wolkenmeer|clouds|sky|himmel'],
  ],
};
for (const l of Object.values(TIEF)) for (const x of l) x[1] = re(x[1]);
// these the program cannot do at all, however it is asked: said honestly instead of building half of it
const FREMD = [
  [re('schießen|schieß\\p{L}*|waffen?|kämpfen|kampf|shoot\\p{L}*|weapons?|guns?|fight\\p{L}*|combat'), 'do'],
  [re('mehrspieler|multiplayer|zu zweit|mit freunden|mit anderen spielen|with friends|co-?op'), 'do'],
  [re('bauen(?! wir)|häuser bauen|stadt bauen|build (?:a )?(?:city|houses?|base)|craft\\p{L}*'), 'do'],
  [re('(?:zu fuß|laufen|rennen am boden|klettern|on foot|walking|climb\\p{L}*)'), 'do'],
  [re('unter wasser|unterwasser\\p{L}*|tauchen|underwater|dive|diving'), 'world'],
  [re('wald|dschungel|stadt|wüste|höhle|forest|jungle|city|desert|cave'), 'world'],
  [re('rätsel\\p{L}*|puzzles?|geschichte erzählen|story|dialoge?'), 'do'],
];

const schritt = { speed: 1.35, turn: 1.4, birds: 1.5, lights: 1.45, size: 1.35, close: 1.4, goal: 1.5, height: 1.5, base: 1.4 },
  plus = { weight: 0.2, storm: 0.35, haze: 0.25, clouds: 0.4, rain: 0.5, wild: 0.25, drift: 0.2, music: 0.2 };
const rueck = (g, k, r, kraft) =>
    hat(schritt, k)
      ? wert(k, g[k] * (r > 0 ? 1 + (schritt[k] - 1) * kraft : 1 / (1 + (schritt[k] - 1) * kraft)))
      : wert(k, g[k] + r * plus[k] * kraft),
  rund = (k, x) => (['birds', 'lights', 'goal'].includes(k) ? Math.round(x) : Math.round(x * 100) / 100);
// "every third ring …", "when I dive …": that is behaviour and no number, a rule has to be written for it
const WENN = re(
  'jede[rsnm]? (?:mal|\\p{L}+(?:te|ten|tes|ter)|licht|ring|vogel|treffer)|jedes ?mal|immer wenn|wenn (?:ich|man|der|die|das|ein|eine|es)|sobald|falls|alle \\p{L}+ sekunden|every (?:time|\\p{L}+)|whenever|when (?:i|you|the|a|it)|as soon as',
);
// → { set, blocks, deep: [{ place, key, to }], foreign: [place], level: 0..3, rest: true when nothing was understood }
export function hoere(g, satz) {
  const s =
      ' ' +
      String(satz ?? '')
        .toLowerCase()
        .replace(/\s+/g, ' ') +
      ' ',
    set = {},
    blocks = {},
    deep = [],
    foreign = [],
    bedingt = WENN.test(s),
    kraft = SEHR.test(s) ? 2.2 : WENIG.test(s) ? 0.5 : 1,
    nein = NEIN.test(s);
  for (const [w, p] of FREMD) if (w.test(s) && !nein) foreign.push(p);
  if (bedingt && !foreign.length) return { set, blocks, deep, foreign, level: 3, rest: true, when: true };
  for (const [w, k, r] of ART) {
    if (!w.test(s) || (k === 'height' && !eigeneHoehe(s))) continue;
    if (k === '*') {
      if (hat(set, 'weight') || (/fliegen|flight/.test(s) && /leichter|lighter/.test(s))) continue;
      for (const [a, b] of [
        ['speed', 0.5],
        ['goal', 0.5],
        ['size', -0.6],
        ['drift', 1],
      ])
        if (!hat(set, a)) set[a] = rund(a, rueck(g, a, r * Math.sign(b), kraft * Math.abs(b)));
      if (g.blocks.storms || g.verb === 'dodge') blocks.storms = klemm((g.blocks.storms ?? 4) + r * 2, 1, 14);
      if (g.blocks.hunters) blocks.hunters = klemm(g.blocks.hunters + r, 1, 8);
    } else if (!hat(set, k)) set[k] = rund(k, rueck(g, k, r, kraft));
  }
  // "ruhiger" said about the weather or the whole is still about the flock; the time of day counts only where it is wished for, not in "am Ende des Tages"
  if (/heller|brighter/.test(s) && !/lichter/.test(s))
    set.hour = g.hour > 14 ? wert('hour', Math.max(12, g.hour - 3)) : wert('hour', Math.min(12, g.hour + 3));
  else if (/dunkler|darker|düsterer/.test(s))
    set.hour = g.hour >= 12 ? wert('hour', Math.min(23.5, g.hour + 2.2)) : wert('hour', Math.max(0.5, g.hour - 2.2));
  else
    for (const [w, h] of STUNDE)
      if (w.test(s) && !nein) {
        set.hour = h;
        break;
      }
  for (const [k, w] of BLOCK) {
    if (!w.test(s)) continue;
    const m = new RegExp(L + '(\\d{1,2}|' + Object.keys(Z).join('|') + ')' + '\\s+(?:\\p{L}+\\s+)?' + w.source.slice(L.length), 'iu').exec(
        s,
      ),
      n = m ? (hat(Z, m[1]) ? Z[m[1]] : +m[1]) : null,
      da = g.blocks[k] ?? 0,
      b = BAUSTEINE[k];
    if (k === 'winds' && /gegenwind|windstill/.test(s)) continue;
    blocks[k] = nein
      ? 0
      : n > 1
        ? klemm(n, 1, b.n[1])
        : WENIGER.test(s)
          ? Math.max(0, Math.floor(da * 0.5))
          : da
            ? klemm(Math.ceil(da * (MEHR.test(s) || n ? 1.6 : 1)), 1, b.n[1])
            : b.start;
  }
  if (hat(set, 'base')) {
    delete set.height;
    if (g.floor !== 'water') delete set.base;
  }
  if (g.floor === 'none') delete set.rain; // "the clouds higher" is about the clouds, not about him
  if (hat(set, 'rain') && nein && !/nicht mehr/.test(s)) set.rain = 0;
  if (UNWETTER.test(s) && !nein) {
    set.storm ??= Math.max(g.storm, 0.6);
    set.rain ??= Math.max(g.rain, 0.7);
    set.haze ??= Math.max(g.haze, 0.45);
    set.clouds ??= Math.max(g.clouds, 1.5);
  } // "real weather" is one wish with four numbers, and it counts beside "more clouds" in the same sentence
  if (WETTER.test(s)) {
    set.storm = 0;
    set.rain = 0;
  } else if (!hat(set, 'storm') && !hat(blocks, 'storms') && STURM.test(s)) set.storm = nein ? 0 : Math.max(g.storm, 0.7);
  if (/mit den armen|flügeln|flügel(?! )|with my arms|like wings/.test(s) && !nein) set.steer = 'wings';
  else if (/mit dem (?:blick|kopf)|wohin ich (?:schaue|gucke|sehe)|where i look|with my (?:head|eyes)/.test(s)) set.steer = 'look';
  {
    const m = /(\d{2,3})\s*(?:vögel|birds)/.exec(s);
    if (m && /(?:ziel|bis|erreich|goal|until|reach|geschafft)/.test(s)) set.goal = wert('goal', +m[1]);
  }
  // the deep things only when they are plainly said to be different: "statt", "lieber", "über dem Meer"
  const anders = /statt(?:dessen)?|lieber|anstatt|nicht mehr|sondern|ganz ander|komplett|instead|rather|completely|different/.test(s);
  if (
    anders ||
    /(?:über|auf|im|am) (?:dem |einem |das )?(?:meer|ozean|weltall|weltraum|wasser)|(?:over|in|above) (?:the |outer )?(?:sea|ocean|water|space)/.test(
      s,
    )
  )
    for (const [to, w] of TIEF.floor)
      if (to !== g.floor && w.test(s) && !(to === 'clouds' && /wolken/.test(s) && !anders)) {
        deep.push({ place: 'world', key: 'floor', to });
        break;
      }
  if (anders)
    for (const [to, w] of TIEF.verb)
      if (to !== g.verb && w.test(s)) {
        deep.push({ place: 'do', key: 'verb', to });
        break;
      }
  const gemeint = Object.keys(set).length + Object.keys(blocks).length > 0;
  for (const k of Object.keys(set)) if (set[k] === g[k]) delete set[k];
  for (const k of Object.keys(blocks)) if (blocks[k] === (g.blocks[k] ?? 0)) delete blocks[k];
  const leise = Object.keys(set).length,
    neu = Object.keys(blocks).length;
  return {
    set,
    blocks,
    deep,
    foreign,
    level: deep.length || foreign.length ? 0 : neu ? 2 : leise ? 1 : 3,
    rest: !deep.length && !foreign.length && !neu && !leise && !gemeint,
    same: gemeint && !neu && !leise && !deep.length && !foreign.length,
  };
}

// ---- the few sentences that are meant for the room and not for the game
const NUR = (s) =>
  new RegExp(
    '^(?:(?:ja|jo|nein|nee|okay|ok|so|gut|bitte|mal|komm|dann|jetzt|also|yes|okay|please|now|then)[, ]+)*(?:' + s + ')[ .!]*$',
    'iu',
  );
const BEFEHL = [
  [
    'dive',
    NUR('(?:in den |geh in den |mach (?:einen |nen )?|ich will (?:einen |in den )?)?sturzflug(?: machen)?|(?:lets |let us )?(?:nose)?dive'),
  ],
  [
    'undo',
    NUR('(?:(?:mach|nimm) )?(?:das |es )?(?:wieder |nochmal )?(?:zurück|rückgängig)(?: machen| nehmen)?|(?:undo|take (?:that|it) back)'),
  ],
  ['more', NUR('(?:noch )?(?:mehr|weiter|ein bisschen mehr|mehr davon|nochmal|noch etwas)|more|again|a bit more')],
  [
    'concept',
    NUR(
      '(?:lass uns |wir (?:gehen|müssen) |geh |ich (?:will|möchte|muss) )?(?:(?:noch ?mal |wieder |grundsätzlich |lieber )*)zurück (?:zum|ins) konzept(?: gehen)?|(?:let us go |lets go |go )?back to the concept',
    ),
  ],
  [
    'good',
    NUR(
      '(?:so |das |es )?(?:fühlt (?:es |das )?sich (?:das |es )?(?:so )?(?:richtig |sehr |echt )?gut(?: an)?|passt(?: so| alles)?|ist (?:es |das )?(?:so )?(?:gut|perfekt|fertig)|perfekt|gefällt mir(?: so| sehr)?|(?:das spiel ist )?fertig)|(?:that |this |it )?(?:feels (?:good|right|great)|is (?:good|perfect|done)|perfect|done)',
    ),
  ],
  [
    'fly',
    NUR(
      '(?:lass uns |wir (?:können |wollen )?|ich will |ich möchte )?(?:los ?fliegen|fliegen(?: wir)?(?: los)?|flieg(?:en)? los|abheben|starten|los(?: ?gehts| geht.?s)?|losspielen|spielen)(?: wir)?|(?:lets |let us )?(?:fly|start|take off|go|play)',
    ),
  ],
  [
    'again',
    NUR('(?:von vorne?|noch einmal von vorne?|neu starten|noch ?mal von vorne?|von anfang an)|start over|from the beginning|restart'),
  ],
  [
    'stay',
    NUR(
      '(?:trotzdem|hier)(?: weiter| ändern| versuchen| weiterfliegen| so)*|weiterfliegen|so lassen|(?:anyway|try it anyway|keep flying|leave it)',
    ),
  ],
  [
    'skip',
    NUR(
      '(?:passt noch|bleibt so|weiter|überspringen|nächste frage|egal|weiß nicht|weiß ich nicht|keine ahnung)|(?:still fits|skip|next|no idea|i don.?t know)',
    ),
  ],
];
export const befehl = (satz) => {
  const s = String(satz ?? '')
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  for (const [k, w] of BEFEHL) if (w.test(s)) return k;
  return null;
};
// a question is no wish: "are the birds faster now?" changes nothing
export const istFrage = (satz) => {
  const s = String(satz ?? '')
    .toLowerCase()
    .trim();
  return (
    /^(?:(?:und|aber|sag mal|du),? )?(?:warum|wieso|weshalb|was|wie|wer|wo|wann|welche[rsn]?|ist|sind|hat|haben|gibt es|bin ich|why|what|how|who|where|when|which|is|are|does|do i|did)(?!\p{L})/u.test(
      s,
    ) && !/^wie wärs?|^wie wäre|^how about|^what about/.test(s)
  );
};
// which places of the concept a longer sentence speaks about, beside the one that was asked for
const ORT = {
  world: re(
    'wolken\\p{L}*|meer|ozean|himmel|weltraum|weltall|nacht|abend\\p{L}*|morgen\\p{L}*|sonnen\\p{L}*|clouds?|sea|sky|space|night|evening',
  ),
  do: re(
    'sammel\\p{L}*|einsammel\\p{L}*|erreich\\p{L}*|wird (?:zu )?(?:ein|einem) vogel|führ\\p{L}*|ausweich\\p{L}*|collect\\p{L}*|reach\\p{L}*|becomes? a bird|guide|dodge|avoid',
  ),
  goal: re('ziel|geschafft|gewonnen|bis (?:ich|der|man|zu)|\\d{2,3} (?:vögel|birds)|goal|until|won'),
  danger: re('gefahr|gefährlich|gewitter|sturm|stürme|gegner|jäger|verlier\\p{L}*|danger|storms?|enemies|hunters?|lose'),
  feel: re('fühl\\p{L}*|schwerelos|ruhig|sanft|leicht|schwer|wild|feels?|calm|gentle|weightless'),
};
export const spricht = (satz) => {
  const s = ' ' + String(satz ?? '').toLowerCase() + ' ';
  return Object.keys(ORT).filter((k) => ORT[k].test(s));
};

// ---- round or back to the concept? Counted, not felt: which places rest on what is to change
export function waege(weg, antworten, h, dauer = []) {
  const orte = new Set([...h.deep.map((d) => d.place), ...h.foreign]);
  if (!orte.size) return null;
  const w = pruefeWeg(weg),
    mit = new Set();
  for (const id of orte)
    for (const t of w.places.find((p) => p.id === id)?.touches ?? []) if (!orte.has(t) && antworten?.[t]?.text) mit.add(t);
  const kann = !h.foreign.length,
    back = !kann || orte.size + mit.size >= w.back;
  return {
    places: [...orte].filter((id) => w.places.some((p) => p.id === id)),
    also: [...mit],
    can: kann,
    back,
    usual: dauer.length ? Math.round(dauer.reduce((a, b) => a + b, 0) / dauer.length / 1000) : null,
  };
}
// the first game out of the answers, without an AI: only what he said is set, everything else stays as the room begins
export function ausAntworten(antworten, g = GRUND()) {
  const t = (k) => ' ' + String(antworten?.[k]?.text ?? '').toLowerCase() + ' ';
  const erste = (k, l) => {
    let best = null,
      wo = 1e9;
    for (const [to, w] of l) {
      const i = t(k).search(w);
      if (i >= 0 && i < wo) {
        wo = i;
        best = to;
      }
    }
    return best;
  };
  let d = { set: {}, blocks: {} };
  for (const k of ['world', 'do', 'goal', 'danger', 'feel']) {
    const h = hoere(g, t(k));
    Object.assign(d.set, h.set);
    if (k !== 'goal') Object.assign(d.blocks, h.blocks);
  }
  const floor = erste('world', TIEF.floor);
  if (floor) d.set.floor = floor;
  const verb = erste('do', TIEF.verb);
  if (verb) d.set.verb = verb;
  {
    const n = /(\d{2,3})/.exec(t('goal')),
      w = Object.keys(Z)
        .filter((k) => Z[k] >= 10)
        .sort((a, b) => b.length - a.length)
        .find((k) => new RegExp(L + k, 'iu').test(t('goal')));
    if (n) d.set.goal = +n[1];
    else if (w) d.set.goal = Z[w];
  }
  if (antworten?.danger?.text && /(?<!\p{L})(?:nichts|keine?|nothing|none|no)(?!\p{L})/iu.test(t('danger'))) {
    d.set.loss = 0;
    d.blocks.storms = d.blocks.hunters = 0;
    d.set.storm = 0;
  }
  {
    const f = t('feel'),
      hat_ = (w) => re(w).test(f),
      setz = (k, v) => {
        d.set[k] ??= v;
      };
    if (hat_('leicht|schwerelos|gleiten|light|weightless')) {
      setz('weight', 0);
    }
    if (hat_('schwer|wuchtig|heavy')) {
      setz('weight', 0.5);
      setz('turn', 0.65);
    }
    if (hat_('schnell|rasant|fast|rush')) {
      setz('speed', 27);
      setz('turn', 1.3);
    }
    if (hat_('ruhig|sanft|langsam|gemütlich|calm|gentle|slow')) {
      setz('speed', 12);
      setz('wild', 0.3);
      setz('turn', 0.8);
    }
    if (hat_('wild|lebendig|frei|alive')) {
      setz('wild', 0.85);
      setz('turn', 1.3);
    }
  }
  if (d.set.verb === 'lead' && !d.blocks.rings) d.blocks.rings = 8;
  if (d.set.verb === 'dodge' && !d.blocks.storms) d.blocks.storms = 7;
  return wende(g, d);
}

// "the clouds should be higher" is not about how high he himself flies. That is only changed when he speaks about his own flight
export const eigeneHoehe = (satz) => {
  const s = ' ' + String(satz ?? '').toLowerCase() + ' ',
    fliegt = /flieg|flug|fly|flight/.test(s) || /(?:über|näher an|above|over|closer to) (?:den |die |the )?(?:wolken|clouds)/.test(s);
  return (
    fliegt ||
    (!/wolke|himmel|nebel|dunst|cloud|sky|fog|haze/.test(s) &&
      /höhe|höher|hoch|tief|niedrig|oben|unten|hinauf|hinunter|steig|sink|altitude|height|high|low|climb|descend|\bup\b|\bdown\b/.test(s))
  );
};
// what has changed, as pieces for the display: [{ name, from, to }]
export const unterschied = (a, b) => [
  ...Object.keys(WERTE)
    .filter((k) => Math.abs(a[k] - b[k]) > 1e-6)
    .map((k) => ({ key: k, name: WERTE[k][3], up: b[k] > a[k] })),
  ...Object.keys(BAUSTEINE)
    .filter((k) => (a.blocks[k] ?? 0) !== (b.blocks[k] ?? 0))
    .map((k) => ({ key: k, name: BAUSTEINE[k].name, block: true, up: (b.blocks[k] ?? 0) > (a.blocks[k] ?? 0), n: b.blocks[k] ?? 0 })),
  ...Object.keys(WORT)
    .filter((k) => a[k] !== b[k])
    .map((k) => ({ key: k, name: k, to: b[k] })),
  ...b.rules
    .filter((r) => JSON.stringify(r) !== JSON.stringify(a.rules.find((x) => x.id === r.id)))
    .map((r) => ({ key: r.id, name: r.name, rule: true, up: true })),
  ...a.rules.filter((r) => !b.rules.some((x) => x.id === r.id)).map((r) => ({ key: r.id, name: r.name, rule: true, up: false })),
];

// ---- the running of rules, the same in the room and in the trial run. ereignis: [{ on, n }] of this picture. Gives back what is to be done, and keeps the changed values for as long as they last
export function regelwerk() {
  let zeit = 0;
  const seit = new Map(),
    zaehlt = new Map(),
    wirkt = [];
  return {
    lauf(g, dt, was, lage) {
      zeit += dt;
      const tun = [];
      for (const r of g.rules) {
        const on = r.when.on,
          n = r.when.n;
        let los = false;
        if (on === 'every') {
          const s = seit.get(r.id) ?? zeit;
          if (!seit.has(r.id)) seit.set(r.id, s);
          if (zeit - s >= n) {
            seit.set(r.id, zeit);
            los = true;
          }
        } else if (['above', 'below', 'flock', 'fast', 'turn'].includes(on)) {
          const x =
            on === 'above'
              ? lage.height > n
              : on === 'below'
                ? lage.height < n
                : on === 'flock'
                  ? lage.flock >= n
                  : on === 'fast'
                    ? lage.speed > n
                    : Math.abs(lage.turn) > n;
          if (x && !zaehlt.get(r.id)) los = zeit - (seit.get(r.id) ?? -99) > 2;
          if (los) seit.set(r.id, zeit);
          zaehlt.set(r.id, x);
        } else
          for (const w of was)
            if (w === on) {
              const c = (zaehlt.get(r.id) ?? 0) + 1;
              zaehlt.set(r.id, c % Math.max(1, Math.round(n)));
              if (c >= Math.max(1, Math.round(n))) los = true;
            }
        if (los)
          for (const d of r.do)
            if (d.what === 'value') {
              const i = wirkt.findIndex((x) => x.d === d);
              if (i >= 0) wirkt[i].bis = zeit + d.for;
              else wirkt.push({ d, bis: zeit + d.for });
            } else tun.push({ ...d, rule: r.id });
      }
      for (let i = wirkt.length - 1; i >= 0; i--)
        if (wirkt[i].bis < zeit || !g.rules.some((r) => r.do.includes(wirkt[i].d))) wirkt.splice(i, 1);
      return tun;
    },
    werte(g) {
      if (!wirkt.length) return g;
      const n = { ...g };
      for (const { d } of wirkt) n[d.key] = wert(d.key, d.to ?? (d.times ? n[d.key] * d.times : n[d.key] + d.add));
      return n;
    },
  };
}
// a rule is tried out before anybody meets it: ten minutes of flight in a moment. null = fine, otherwise the reason
export function probe(g) {
  const w = regelwerk();
  let n = 0,
    flock = 0;
  for (let t = 0, i = 0; t < 600; t += 0.1, i++) {
    const was = [];
    if (!i) was.push('start');
    if (i % 37 === 0) was.push('light');
    if (i % 90 === 0) was.push('ring');
    if (i % 400 === 0) was.push('hit');
    const tun = w.lauf(g, 0.1, was, {
      height: 130 + 120 * Math.sin(t / 9),
      flock,
      speed: g.speed * (1 + 0.4 * Math.sin(t / 5)),
      turn: Math.sin(t / 3) * 1.5,
    });
    n += tun.length;
    if (tun.length > 24) return 'too much at once';
    for (const d of tun) if (d.what === 'birds') flock = klemm(flock + d.add, 0, 600);
    flock = Math.min(600, flock + (was.includes('light') ? g.birds : 0));
    const x = w.werte(g);
    for (const k of Object.keys(WERTE)) if (!Number.isFinite(x[k])) return 'not a number: ' + k;
  }
  return n > 6000 ? 'never rests' : null;
}
