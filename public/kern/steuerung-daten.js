// What can be done in which kind of room, and what stays the same everywhere. Pure data and pure functions: runs in the browser and in Node.
// The idea is the one of OpenXR: a room names ACTIONS and only suggests inputs for them, the core decides which button, gesture or key it becomes.
// The words are German keys like everywhere in the code, translated in sprachen/en.js.

export const DEVICES = ['controller', 'hand', 'desk'];

// Belongs to the core. No room, no kind of room and no file can take these away or give them another meaning.
export const FIXED = [
  { id: 'select', name: 'Auswählen', controller: 'trigger', hand: 'pinch', desk: 'click' },
  { id: 'take', name: 'Greifen', controller: 'trigger-hold', hand: 'pinch-hold', desk: 'click-hold' },
  { id: 'stop', name: 'Anhalten, schließen', controller: 'b-y', hand: 'palm' },
  { id: 'pause', name: 'Pause', controller: 'watch-face', hand: 'watch-face', desk: 'Escape' },
  { id: 'pause-2', name: 'Pause ohne Uhr', controller: 'stick-hold', hand: 'palm-hold' },
];
// names that a file or a kind of room can never use for something of its own
export const RESERVED = ['pause', 'pause-2', 'back', 'continue', 'controls', 'menu', 'help', 'leave', 'select', 'take', 'stop'];

// Moving is offered by the core as well, but a kind of room may leave parts of it out. What it leaves out is free for its actions.
export const MOVEMENT = {
  move: { name: 'Gehen', controller: 'stick-left', hand: 'pull', desk: 'keys-move' },
  turn: { name: 'Umsehen', controller: 'stick-right-x', desk: 'drag-right' },
  jump: { name: 'Springen', controller: 'stick-right-up' },
  fly: { name: 'Fliegen', controller: 'a-x', hand: 'pull', desk: 'keys-fly' },
};
const TAKES = {
  'stick-right-up': ['stick-right-y'],
  'a-x': ['a', 'x'],
  'keys-move': ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft'],
  'keys-fly': ['Space', 'KeyC'],
};

// What a room may ask for, by kind of action. boolean = pressed or not, float = a speed from -1 to 1, factor = two hands (larger, smaller, turned)
export const INPUTS = {
  boolean: { controller: ['a', 'x', 'point', 'watch', 'stick-press-left', 'stick-press-right'], hand: ['point', 'watch'], desk: ['point'] },
  float: {
    controller: ['stick-right-y', 'stick-right-x', 'stick-left-x', 'stick-left-y', 'triggers'],
    hand: ['two-hands', 'two-hands-turn'],
    desk: ['wheel', 'keys-qe', 'keys-rf'],
  },
};
export const PAIRS = { 'keys-qe': ['KeyQ', 'KeyE'], 'keys-rf': ['KeyF', 'KeyR'] }; // minus, plus
const KEY = /^(Key[A-Z]|Digit[1-9]|Page(Up|Down)|Home|End|Enter|Tab|Delete)$/,
  ALWAYS = ['KeyX', 'Delete', 'KeyM']; // the last ones: letting go of what is held, the map of places
const MANY = ['point', 'watch', 'triggers', 'two-hands', 'two-hands-turn']; // these may serve more than one action without getting in each other's way
const WATCH = 5;

// The kinds of room. `own` = the older parts of the room read this input themselves; the core only keeps it free and shows it.
const LAKE = {
  movement: ['move', 'turn', 'jump', 'fly'],
  actions: [
    { id: 'travel', name: 'Zu einem Ort reisen', kind: 'boolean', controller: ['point'], hand: ['point'], desk: ['point'], own: true },
    {
      id: 'panel',
      name: 'Bedienfeld öffnen',
      kind: 'boolean',
      controller: ['stick-press-left'],
      hand: ['watch-menu'],
      desk: ['figure'],
      own: true,
    },
    {
      id: 'scale-map',
      name: 'Karte größer, kleiner',
      kind: 'float',
      controller: ['triggers'],
      hand: ['two-hands'],
      desk: ['wheel'],
      own: true,
    },
    { id: 'dissolve', name: 'Gehaltenes auflösen', kind: 'boolean', controller: ['b-y'], hand: ['shake'], desk: ['KeyX'], own: true },
    { id: 'shape', name: 'Gestalt wechseln', kind: 'boolean', controller: ['stick-press-right'], own: true, extra: true },
  ],
};
export const KINDS = {
  map: LAKE,
  workshop: LAKE,
  quiet: {
    movement: ['move', 'turn'],
    actions: [
      { id: 'answer', name: 'Weiter oder genug', kind: 'boolean', controller: ['point'], hand: ['point'], desk: ['point'], own: true },
    ],
  },
  landscape: {
    movement: ['move', 'turn', 'fly'],
    actions: [
      {
        id: 'raise',
        name: 'Hügel ziehen, drehen',
        kind: 'boolean',
        controller: ['trigger-hold'],
        hand: ['pinch-hold'],
        desk: ['click-hold'],
        own: true,
      },
      { id: 'zoom', name: 'Größer, kleiner', kind: 'float', controller: ['triggers'], hand: ['two-hands'], desk: ['wheel'], own: true },
    ],
  },
  study: {
    movement: ['move', 'turn'],
    actions: [
      { id: 'read', name: 'Quelle öffnen', kind: 'boolean', controller: ['point'], hand: ['point'], desk: ['point'], own: true },
      { id: 'next-page', name: 'Nächste Seite', kind: 'boolean', controller: ['a'], hand: ['watch'], desk: ['PageDown'] },
      { id: 'previous-page', name: 'Vorige Seite', kind: 'boolean', controller: ['x'], hand: ['watch'], desk: ['PageUp'] },
      {
        id: 'raise',
        name: 'Hügel ziehen, drehen',
        kind: 'boolean',
        controller: ['trigger-hold'],
        hand: ['pinch-hold'],
        desk: ['click-hold'],
        own: true,
      },
      { id: 'zoom', name: 'Größer, kleiner', kind: 'float', controller: ['triggers'], hand: ['two-hands'], desk: ['wheel'], own: true },
    ],
  },
  universe: {
    movement: ['move', 'turn'],
    actions: [
      {
        id: 'zoom',
        name: 'Hinein und hinaus',
        kind: 'float',
        controller: ['stick-right-y', 'triggers'],
        hand: ['two-hands'],
        desk: ['wheel'],
      },
      { id: 'fly-to', name: 'Hinfliegen', kind: 'boolean', controller: ['point'], hand: ['point'], desk: ['point'] },
      { id: 'home-scale', name: 'Zurück zur Anfangsgröße', kind: 'boolean', controller: ['a'], hand: ['watch'], desk: ['Home'] },
      { id: 'turn-world', name: 'Welt drehen', kind: 'float', controller: ['triggers'], hand: ['two-hands-turn'], desk: ['keys-qe'] },
      { id: 'next-scale', name: 'Nächste Größe', kind: 'boolean', desk: ['PageUp'], extra: true },
      { id: 'previous-scale', name: 'Vorige Größe', kind: 'boolean', desk: ['PageDown'], extra: true },
    ],
  },
  music: {
    movement: ['move', 'turn'],
    actions: [
      { id: 'play', name: 'Saite spielen', kind: 'boolean', controller: ['point'], hand: ['point'], desk: ['point'] },
      { id: 'instrument', name: 'Instrument wechseln', kind: 'boolean', controller: ['a'], hand: ['point'], desk: ['KeyI'] },
      { id: 'listen', name: 'Anhören', kind: 'boolean', controller: ['x'], hand: ['watch'], desk: ['KeyL'] },
      { id: 'undo', name: 'Letzten Ton zurück', kind: 'boolean', controller: ['stick-press-right'], hand: ['watch'], desk: ['KeyU'] },
      { id: 'fresh', name: 'Neu beginnen', kind: 'boolean', controller: ['point'], hand: ['point'], desk: ['point'] },
    ],
  },
  hall: {
    movement: ['move', 'turn'],
    actions: [
      { id: 'enter', name: 'Durch die Tür gehen', kind: 'boolean', controller: ['point'], hand: ['point'], desk: ['point'], own: true },
    ],
  },
};
export const kindOf = (type) => (Object.hasOwn(KINDS, type) ? KINDS[type] : { movement: ['move', 'turn'], actions: [] });

// ---- what a room FILE may say about actions: another word for one, or that it is not wanted here. Never a button, never a new action.
const CORE_WORDS = new Set(
  [
    ...FIXED.map((f) => f.name),
    'Weiter',
    'Fortsetzen',
    'Steuerung',
    'Weißer Raum',
    'VR verlassen',
    'Startseite',
    'Zurück',
    'Noch einmal versuchen',
    'Ohne diesen Teil weiter',
    'Select',
    'Grab',
    'Stop, close',
    'Pause without the watch',
    'Continue',
    'Controls',
    'White room',
    'Leave VR',
    'Start page',
    'Back',
    'Try again',
    'Go on without this part',
  ].map((w) => w.toLowerCase()),
);
export function checkActions(type, given) {
  const out = {};
  if (!given || typeof given !== 'object' || Array.isArray(given)) return out;
  for (const a of kindOf(type).actions) {
    const g = Object.hasOwn(given, a.id) ? given[a.id] : null;
    if (!g || typeof g !== 'object') continue;
    const o = {};
    if (typeof g.label === 'string') {
      const l = g.label
        .replace(/[^\p{L}\p{M}\p{N} ,.'’!?()&+/-]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 24)
        .trim();
      if (l && !CORE_WORDS.has(l.toLowerCase())) o.label = l;
    }
    if (g.off === true) o.off = true;
    if (Object.keys(o).length) out[a.id] = o;
  }
  return out;
}

// ---- which input each action really gets on one device. First suggestion that is free wins; a boolean without one goes to the watch, at the screen to a number key.
export function bind(type, given, device) {
  const kind = kindOf(type),
    said = checkActions(type, given),
    taken = new Set(ALWAYS);
  let sparks = 0,
    digit = 1;
  for (const m of kind.movement) {
    const i = MOVEMENT[m][device];
    if (!i) continue;
    taken.add(i);
    for (const t of TAKES[i] ?? []) taken.add(t);
  }
  const rows = [],
    missing = [];
  for (const a of kind.actions) {
    if (said[a.id]?.off) continue;
    let input = null;
    for (const w of a[device] ?? []) {
      if (a.own) {
        input = w;
        break;
      }
      if (!(INPUTS[a.kind][device].includes(w) || (device === 'desk' && a.kind === 'boolean' && KEY.test(w)))) continue;
      if (w === 'watch' && sparks >= WATCH) continue;
      if (!MANY.includes(w) && (taken.has(w) || PAIRS[w]?.some((k) => taken.has(k)))) continue;
      input = w;
      break;
    }
    if (!input && !a.extra && !a.own && a.kind === 'boolean') {
      if (device === 'desk') {
        while (digit < 10 && taken.has('Digit' + digit)) digit++;
        if (digit < 10) input = 'Digit' + digit;
      } else if (sparks < WATCH) input = 'watch';
    }
    if (!input) {
      if (!a.extra) missing.push(a.id);
      continue;
    }
    if (input === 'watch') sparks++;
    taken.add(input);
    for (const k of PAIRS[input] ?? []) taken.add(k);
    rows.push({
      id: a.id,
      name: a.name,
      label: said[a.id]?.label ?? null,
      kind: a.kind,
      input,
      more: a.kind === 'float' && !a.own ? (a[device] ?? []).filter((w) => w !== input && MANY.includes(w)) : [],
      own: !!a.own,
    });
  }
  return { rows, missing };
}
export const moves = (type, device) => {
  const seen = new Set();
  return kindOf(type)
    .movement.map((m) => ({ id: m, name: MOVEMENT[m].name, input: MOVEMENT[m][device] }))
    .filter((m) => m.input && !seen.has(m.input) && seen.add(m.input));
};
export const fixed = (device) => FIXED.filter((f) => f[device]).map((f) => ({ id: f.id, name: f.name, input: f[device] }));

// ---- how an input is called, in words a visitor understands
const WORDS = {
  controller: {
    trigger: 'Trigger',
    'trigger-hold': 'Trigger halten',
    'b-y': 'B oder Y',
    'watch-face': 'Uhr ansehen und antippen',
    'stick-hold': 'Stick eindrücken und halten',
    'stick-left': 'linker Stick',
    'stick-right-x': 'rechter Stick zur Seite',
    'stick-right-y': 'rechter Stick vor und zurück',
    'stick-left-x': 'linker Stick zur Seite',
    'stick-left-y': 'linker Stick vor und zurück',
    'stick-right-up': 'rechter Stick nach vorn',
    'a-x': 'A oder X halten',
    a: 'A',
    x: 'X',
    point: 'darauf zeigen, Trigger',
    watch: 'Funke an der Uhr',
    'stick-press-left': 'linken Stick eindrücken',
    'stick-press-right': 'rechten Stick eindrücken',
    triggers: 'beide Trigger halten',
  },
  hand: {
    pinch: 'kurz kneifen',
    'pinch-hold': 'kneifen und halten',
    palm: 'rechte Hand flach nach vorn',
    'palm-hold': 'rechte Hand flach stehen lassen',
    'watch-face': 'linken Handrücken ansehen, Uhr antippen',
    pull: 'ins Leere kneifen und ziehen',
    point: 'darauf zeigen, kneifen',
    watch: 'Funke an der Uhr',
    'watch-menu': 'Funke „Menü“ an der Uhr',
    'two-hands': 'mit beiden Händen kneifen, ziehen',
    'two-hands-turn': 'mit beiden Händen kneifen, drehen',
    shake: 'schütteln',
  },
  desk: {
    click: 'Klick',
    'click-hold': 'Maustaste halten',
    Escape: 'Esc',
    'keys-move': 'W A S D',
    'drag-right': 'rechte Maustaste ziehen',
    'keys-fly': 'Leertaste und C',
    point: 'anklicken',
    figure: 'die Gestalt anklicken',
    wheel: 'Mausrad',
    'keys-qe': 'Q und E',
    'keys-rf': 'R und F',
    PageUp: 'Bild auf',
    PageDown: 'Bild ab',
    Home: 'Pos1',
    End: 'Ende',
    Enter: 'Eingabetaste',
    Tab: 'Tab',
    Delete: 'Entf',
  },
};
export const inputWord = (device, input) => WORDS[device][input] ?? (/^(Key|Digit)/.test(input) ? 'Taste {0}' : input);
export const inputMark = (input) => (/^(Key|Digit)/.test(input) ? input.replace(/^(Key|Digit)/, '') : null); // what goes into {0}
export const allWords = () => [
  ...new Set([
    ...DEVICES.flatMap((d) => Object.values(WORDS[d])),
    'Taste {0}',
    ...FIXED.map((f) => f.name),
    ...Object.values(MOVEMENT).map((m) => m.name),
    ...Object.values(KINDS).flatMap((k) => k.actions.flatMap((a) => a.name)),
  ]),
];
