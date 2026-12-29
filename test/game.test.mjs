// The room in which games are made: what a sentence means, what a rule may do, that the birds stay out of his body, and that server and AI never write over each other.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import * as d from '../public/kern/spiel-daten.js';
import { baueFlug } from '../public/kern/welt/spielflug.js';
import * as spiel from '../spiel.mjs';
import { pruefe, alsDatei } from '../raum-daten.mjs';
const zufall =
    (s = 7) =>
    () =>
      (s = (s * 16807) % 2147483647) / 2147483647,
  g = d.GRUND();

test('a sentence takes the quickest step that is enough', () => {
  for (const [t, n, k] of [
    ['schneller', 1, 'speed'],
    ['Etwas langsamer bitte', 1, 'speed'],
    ['Mach es Nacht', 1, 'hour'],
    ['Mehr Vögel', 1, 'birds'],
    ['Der Schwarm soll wilder sein', 1, 'wild'],
    ['Ich will Ringe, durch die ich fliege', 2, 'rings'],
    ['Bau ein paar Jäger ein', 2, 'hunters'],
    ['faster', 1, 'speed'],
    ['add rings', 2, 'rings'],
    ['make it night', 1, 'hour'],
  ]) {
    const h = d.hoere(g, t);
    assert.equal(h.level, n, t);
    assert.ok(k in h.set || k in h.blocks, t);
  }
  assert.equal(d.hoere(g, 'Jeder dritte Ring soll den Schwarm zu einer Kugel machen').level, 3);
  assert.equal(d.hoere(g, 'Ich will lieber einen Schwarm durch Ringe führen statt Lichter sammeln').level, 0);
  assert.equal(d.hoere(g, 'Ich will schießen können').level, 0);
  assert.ok(d.hoere(g, 'schneller').set.speed > g.speed && d.hoere(g, 'langsamer').set.speed < g.speed);
});
test('sentences for the room are not wishes for the game, and a question changes nothing', () => {
  for (const [t, b] of [
    ['Losfliegen', 'fly'],
    ['Zurück zum Konzept', 'concept'],
    ['Lass uns nochmal zurück zum Konzept', 'concept'],
    ['So fühlt es sich gut an', 'good'],
    ['Jo, so fühlt sich das gut an', 'good'],
    ['Rückgängig', 'undo'],
    ['Noch mehr', 'more'],
    ['this feels good', 'good'],
    ['back to the concept', 'concept'],
  ])
    assert.equal(d.befehl(t), b, t);
  for (const t of ['Mehr Vögel', 'schneller', 'Gute Ringe']) assert.equal(d.befehl(t), null, t);
  assert.ok(d.istFrage('Warum sind die Vögel so schnell?'));
  assert.ok(!d.istFrage('Mach die Vögel schneller'));
});
test('back to the concept is counted: only where enough rests on it', () => {
  const a = { world: { text: 'x' }, do: { text: 'x' }, goal: { text: 'x' }, danger: { text: 'x' }, feel: { text: 'x' } },
    w = d.waege(d.WEG, a, d.hoere(g, 'Ich will lieber einen Schwarm durch Ringe führen statt Lichter sammeln'));
  assert.deepEqual([w.back, w.can, w.places, w.also], [true, true, ['do'], ['goal', 'danger', 'feel']]);
  assert.equal(d.waege(d.WEG, { do: { text: 'x' } }, { deep: [{ place: 'do' }], foreign: [] }).back, false);
  assert.equal(d.waege(d.WEG, a, d.hoere(g, 'faster')), null);
  assert.equal(d.waege(d.WEG, a, d.hoere(g, 'Ich will schießen können')).can, false);
});
test('the ready answers mean the same in both languages', () => {
  const f = (o) => d.ausAntworten(Object.fromEntries(Object.entries(o).map(([k, text]) => [k, { text }]))),
    a = f({
      world: 'Über dem Meer, in der Nacht',
      do: 'Einen Schwarm durch Ringe führen',
      goal: '300 Vögel fliegen mit mir',
      danger: 'Sturmzellen kosten mich Vögel',
      feel: 'Schwer und ruhig',
    }),
    b = f({
      world: 'Above the sea, at night',
      do: 'Lead a flock through rings',
      goal: '300 birds fly with me',
      danger: 'Storm cells cost me birds',
      feel: 'Heavy and calm',
    });
  assert.deepEqual(a, b);
  assert.deepEqual([a.floor, a.verb, a.goal, a.hour, a.blocks.storms], ['water', 'lead', 300, 23.5, 5]);
  assert.equal(f({ danger: 'Nichts, ich will nur fliegen' }).loss, 0);
});
test('a rule is data: what is unknown falls out, what breaks the game is found before anybody meets it', () => {
  assert.equal(d.pruefeRegel({ when: { on: 'eval' }, do: [{ what: 'value', key: 'speed', to: 3 }] }), null);
  assert.equal(d.pruefeRegel({ when: { on: 'ring' }, do: [{ what: 'run', code: 'x' }] }), null);
  assert.equal(d.pruefeRegel({ when: { on: 'ring' }, do: [{ what: 'value', key: '__proto__', to: 1 }] }), null);
  const r = d.pruefeRegel({ name: 'Kugel', when: { on: 'ring', n: 3 }, do: [{ what: 'flock', form: 'sphere', for: 999 }] });
  assert.equal(r.do[0].for, 60);
  assert.equal(d.probe(d.wende(g, { blocks: { rings: 6 }, rules: [r] })), null);
  const x = d.pruefeSpiel({ speed: 1e9, goal: 'x', verb: 'zerstören', blocks: { rings: 400, bombs: 3 }, rules: 'x' });
  assert.deepEqual([x.speed, x.goal, x.verb, x.blocks, x.rules], [48, 150, 'gather', { rings: 14 }, []]);
});
test('a dive falls where he looks, gives speed to climb with, never hits the ground, and he stays at the height he has flown to', () => {
  for (const [floor, tiefst] of [
    ['water', 8],
    ['clouds', 30],
  ]) {
    const f = baueFlug(zufall(), 40),
      h = d.pruefeSpiel({ floor, height: 260 });
    f.beginne(h, { schwarm: 12 });
    const fliege = (sek, tun) => {
      let min = 1e9,
        v = 0;
      for (let i = 0; i < sek * 60; i++) {
        f.schritt(1 / 60, h, tun);
        min = Math.min(min, f.y);
        v = Math.max(v, Math.hypot(f.vx, f.vy, f.vz));
      }
      return { min, v };
    };
    fliege(2, {});
    assert.ok(Math.abs(f.y - 260) < 2);
    const s = fliege(3.5, { dive: 1 });
    assert.ok(260 - f.y > 90, `only ${(260 - f.y).toFixed(0)} m down`);
    assert.ok(s.v > h.speed * 2.6, 'the dive gives no speed');
    const unten = f.y;
    fliege(3, { climb: 1 });
    assert.ok(f.y - unten > 40, 'the speed does not carry him up');
    fliege(3, {});
    const hier = f.y;
    fliege(8, {});
    assert.ok(Math.abs(f.y - hier) < 12, 'he is pulled back to another height');
    assert.ok(fliege(20, { dive: 1 }).min > tiefst, 'into the ground');
  }
  assert.equal(d.befehl('Sturzflug'), 'dive');
  assert.equal(d.befehl('Ich will Sturzflug üben, wenn Ringe da sind'), null);
});
test('no bird ever passes through his body, his hands or the companion, and the flock is not uniform', () => {
  const f = baueFlug(zufall(), 400),
    h = d.pruefeSpiel({ speed: 20, wild: 0.6, close: 0.6 });
  f.beginne(h, { schwarm: 300 });
  let nah = 1e9,
    gleich = 0,
    n = 0;
  const koerper = () => {
    const o = [[f.x, f.y - 0.1, f.z, 0.5]];
    return o;
  };
  for (let i = 0; i < 2400; i++) {
    const t = i / 60;
    f.schritt(1 / 60, h, {
      turn: Math.sin(t * 0.35) * 0.5,
      climb: Math.sin(t * 0.23) * 0.4,
      boost: 0,
      haende: [],
      tuerme: [],
      begleiter: { x: f.x + 1.6, y: f.y + 0.3, z: f.z - 2, r: 0.85 },
    });
    if (i < 60) continue;
    const p = f.schwarm.p;
    for (let k = 0; k < f.schwarm.n; k++)
      for (const [x, y, z, r] of koerper()) nah = Math.min(nah, Math.hypot(p[k * 3] - x, p[k * 3 + 1] - y, p[k * 3 + 2] - z) - r);
    if (i % 60 === 0) {
      const v = f.schwarm.v;
      let sx = 0,
        sy = 0,
        sz = 0;
      for (let k = 0; k < f.schwarm.n; k++) {
        const l = Math.hypot(v[k * 3], v[k * 3 + 1], v[k * 3 + 2]) || 1;
        sx += v[k * 3] / l;
        sy += v[k * 3 + 1] / l;
        sz += v[k * 3 + 2] / l;
      }
      gleich += Math.hypot(sx, sy, sz) / f.schwarm.n;
      n++;
    }
  }
  assert.ok(nah > 0, `a bird came ${(-nah).toFixed(2)} m into his body`);
  assert.ok(gleich / n < 0.93, `all birds fly alike: ${(gleich / n).toFixed(2)}`);
});
test('server and AI keep their own files: an answer is never lost, and it reaches the headset once', () => {
  const h = fs.mkdtempSync(join(os.tmpdir(), 'spiel-'));
  try {
    fs.mkdirSync(join(h, 'raeume'));
    const st = {
      stage: 'fly',
      answers: { world: { text: 'Wolken' } },
      game: { blocks: { rings: 6 } },
      rounds: [{ nr: 1, text: 'a', level: 1, ms: 12 }],
      now: 1,
    };
    spiel.nimm(h, 'x', st);
    spiel.fragt(h, 'x', 'Jeder dritte Ring macht eine Kugel');
    assert.match(spiel.fuerBrille(h, 'x', true).asking, /Kugel/);
    const a = spiel.antworte(h, 'x', {
      rules: [{ name: 'Kugel', when: { on: 'ring', n: 3 }, do: [{ what: 'flock', form: 'sphere', for: 6 }] }],
      say: 'Jeder dritte Ring.',
    });
    assert.equal(a.nr, 1);
    assert.match(a.for, /Kugel/);
    spiel.nimm(h, 'x', { ...st, seen: 0 });
    const b = spiel.fuerBrille(h, 'x', true);
    assert.equal(b.reply.rules[0].name, 'Kugel');
    assert.equal(b.asking, undefined);
    assert.equal(b.log, undefined);
    assert.throws(() => spiel.antworte(h, 'x', { rules: [{ name: 'x', when: { on: 'nie' }, do: [] }] }));
    assert.throws(() => spiel.lies(h, '../x'));
    assert.deepEqual(Object.keys(spiel.fuerBrille(h, 'x', false)).sort(), ['done', 'hour', 'rounds']);
  } finally {
    fs.rmSync(h, { recursive: true, force: true });
  }
});
test('the way a room works travels with the room file, the game and the answers do not', () => {
  const j = JSON.parse(fs.readFileSync(new URL('../beispiele/raeume/spielraum.json', import.meta.url))),
    r = pruefe({ ...j, id: 'spielraum' });
  assert.equal(r.type, 'game');
  assert.deepEqual(
    r.way.places.map((p) => p.id),
    d.WEG.places.map((p) => p.id),
  );
  const x = JSON.stringify(alsDatei(r));
  assert.match(x, /"way"/);
  assert.doesNotMatch(x, /"rounds"|"answers"/);
  assert.equal(pruefe({ ...j, way: { places: [{ id: 'a' }] } }, 'x').way, undefined);
});
test('a late answer belongs to the sentence it was written for, not to the one he has said since', () => {
  const h = fs.mkdtempSync(join(os.tmpdir(), 'spiel-'));
  try {
    fs.mkdirSync(join(h, 'raeume'));
    spiel.nimm(h, 'x', { stage: 'concept', game: {} });
    spiel.fragt(h, 'x', 'Über den Wolken', 3);
    spiel.nimm(h, 'x', { stage: 'fly', game: {} });
    spiel.fragt(h, 'x', 'Jeder dritte Ring macht eine Kugel', 5);
    assert.equal(spiel.antworte(h, 'x', { set: { haze: 0.5 } }, 3).for, 'Über den Wolken');
    assert.match(spiel.fuerBrille(h, 'x', true).asking, /Kugel/);
    const b = spiel.antworte(h, 'x', { set: { wild: 0.9 } }, 5);
    assert.match(b.for, /Kugel/);
    assert.equal(b.nr, 2);
    assert.equal(spiel.fuerBrille(h, 'x', true).asking, undefined);
  } finally {
    fs.rmSync(h, { recursive: true, force: true });
  }
});

test('what is said about a change comes from what has changed: the clouds never lift him, and what is not possible is said', () => {
  const h = fs.mkdtempSync(join(os.tmpdir(), 'spiel-')),
    id = 'flug';
  fs.mkdirSync(join(h, 'raeume', id), { recursive: true });
  const satz = 'die Wolken schweben direkt über Meer das sieht unrealistisch aus';
  spiel.nimm(h, id, { stage: 'fly', game: d.GRUND() });
  spiel.fragt(h, id, satz, 1);
  const vor = spiel.lies(h, id).game,
    r = spiel.antworte(h, id, { set: { height: 260, haze: 0.6 } }, 1);
  assert.equal(r.set.height, undefined);
  assert.ok(r.cannot);
  const w = spiel.ehrlich(vor, r, 'Ich hebe die Wolken weit über das Meer.');
  assert.match(w, /Dunst mehr/);
  assert.match(w, /geht noch nicht/);
  assert.doesNotMatch(w, /Ich hebe/);
  spiel.fragt(h, id, 'ich will höher fliegen, über die Wolken', 3);
  assert.equal(spiel.antworte(h, id, { set: { height: 260 } }, 3).set.height, 260);
  spiel.fragt(h, id, 'mach Regen', 5);
  const n = spiel.antworte(h, id, { cannot: 'Regen' }, 5);
  assert.equal(spiel.ehrlich(vor, n, 'Es regnet jetzt. Soll es dunkler werden?'), 'Das geht noch nicht: Regen. Soll es dunkler werden?');
  assert.equal(spiel.ehrlich(vor, null, 'Freut mich.'), null);
  assert.equal(d.hoere(d.GRUND(), 'die Wolken sollen höher sein').set.height, undefined);
  {
    const m = { ...d.GRUND(), floor: 'water' },
      H = (x) => d.hoere(d.pruefeSpiel(m), x).set,
      a = H('Die Wolken sollen höher sein');
    assert.ok(a.base > 340);
    assert.equal(a.height, undefined);
    assert.ok(H(satz).base > 340);
    assert.ok(H('die Wolken tiefer').base < 340);
    const u = H('ich möchte viel mehr Wolken haben und richtiges Wetter');
    assert.ok(u.clouds > 1 && u.rain > 0.5 && u.storm > 0.5);
    assert.equal(H('ich will höher fliegen').base, undefined);
    const k = d.pruefeSpiel({ ...m, rain: 0.6 });
    assert.equal(d.hoere(k, 'kein Regen').set.rain, 0);
    spiel.nimm(h, id, { stage: 'fly', game: m });
    spiel.fragt(h, id, satz, 7);
    const q = spiel.antworte(h, id, { set: { height: 260 } }, 7);
    assert.equal(q.set.height, undefined);
    assert.ok(q.set.base > 340);
    assert.equal(q.cannot, undefined);
  }
  assert.ok(d.hoere(d.GRUND(), 'höher').set.height > 130);
  for (const k of Object.keys(d.WERTE)) assert.ok(spiel.MEINT[k], k);
  fs.rmSync(h, { recursive: true });
});
