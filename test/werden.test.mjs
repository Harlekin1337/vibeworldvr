// From a sentence to a point, to parts, to the thing: without any AI, with prepared answers of one, and with answers that try to do harm
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import * as w from '../werden.mjs';
import * as r from '../raeume.mjs';
import { falte } from '../konzept.mjs';
const leer = () => {
    const h = fs.mkdtempSync(join(os.tmpdir(), 'werden-'));
    for (const o of ['raeume', 'konzept', 'portale']) fs.mkdirSync(join(h, o));
    fs.writeFileSync(join(h, 'sprache.txt'), 'de');
    return h;
  },
  karte = (h, x) => falte(fs.readFileSync(join(h, 'konzept', x.map + '.jsonl'), 'utf8').split('\n'), x.map).punkte,
  alt = (p) => {
    const t = new Date(Date.now() - 60000);
    fs.utimesSync(p, t, t);
  };
const raumMitIdee = () => {
  const h = leer(),
    x = r.neuerRaum(h, {});
  r.betritt(h, x.id);
  r.frage(h, x.id, 'Ich will eine Handy-App, die mir sagt, wann es eine Regenpause gibt.');
  alt(join(h, 'konzept', x.map + '.jsonl'));
  return { h, id: x.id, map: x.map };
};
const LOOK = { background: '#101010', surface: '#202020', ink: '#ffffff', soft: '#aaaaaa', accent: '#70b0ff' },
  PLAN = {
    title: 'Regenpause',
    look: LOOK,
    parts: [
      { id: 'jetzt', title: 'Jetzt los?', what: 'die Lücke', where: 'main', again: false },
      { id: 'knopf', title: 'Bescheid', what: 'ein Knopf', where: 'bottom', again: false },
    ],
  };
const teil = (n = 'Hallo') => ({
  html: `<button class="k">${n}</button>`,
  css: '.k{color:var(--ink)}',
  js: 'el.onclick=()=>app.set("x",1)',
});

test('a sentence becomes a title that can be read from afar', () => {
  for (const [s, t, art] of [
    ['Die App soll auf einen Blick zeigen, ob ich jetzt trocken nach Hause komme.', 'Trocken nach Hause', 'idee'],
    ['Sie soll mir eine Nachricht schicken, zehn Minuten bevor der Regen aufhört.', 'Nachricht schicken', 'idee'],
    ['Auf keinen Fall Werbung.', 'Auf keinen Fall Werbung', 'entscheidung'],
    ['Für wen ist das eigentlich?', 'Für wen ist das eigentlich', 'frage'],
  ]) {
    const p = w.punktAus(s);
    assert.equal(p.titel, t);
    assert.equal(p.art, art);
    assert.ok(p.titel.length <= 32);
  }
});
test('wanting a place to build in is no idea yet', () => {
  assert.equal(w.hatIdee('Ich brauche einen Raum, um Handy-Apps zu bauen.'), false);
  assert.equal(w.hatIdee('Eine Stoppuhr-App zum Kochen'), true);
});
test('words that steer the way, and those that only sound like it', () => {
  assert.deepEqual(w.befehl('Ich will gerade Ruhe.'), { was: 'ruhe', an: true });
  assert.deepEqual(w.befehl('Du kannst wieder reden'), { was: 'ruhe', an: false });
  assert.deepEqual(w.befehl('Okay, bau daraus eine Website'), { was: 'baue', art: 'page' });
  assert.equal(w.befehl('Ruhe vor dem Sturm'), null);
  assert.equal(w.befehl('Bau mir einen Wald'), null);
});
test('a name that he says is the name', () => {
  assert.equal(w.nameAus('Eine App namens Regenlücke, die Regenpausen zeigt', 'app'), 'Regenlücke');
  assert.equal(w.nameAus('Die App heißt Trockenzeit.', 'app'), 'Trockenzeit');
});

test('the first sentence in an empty room: a point, an outline and a phone, before any AI', () => {
  const { h, id, map } = raumMitIdee(),
    x = r.liesRaum(h, id),
    s = w.liesWerk(h, id);
  assert.equal(x.title, 'Regenpause');
  assert.equal(s.kind, 'app');
  assert.equal(s.parts.length, 1);
  assert.equal(karte(h, { map }).length, 2);
  const p = JSON.parse(fs.readFileSync(join(h, 'portale', `${id}-werk.json`)));
  assert.equal(p.gross, true);
  assert.equal(p.form, 'hoch');
  assert.ok(fs.existsSync(join(h, 'portale', p.seite)));
  assert.ok(
    !fs.existsSync(join(h, 'raeume', id, 'szene.json')) ||
      JSON.parse(fs.readFileSync(join(h, 'raeume', id, 'szene.json'))).things.length === 0,
    'the word rain does not make it rain in the room',
  );
});
test('in the concept every sentence is a point, and the map begins with nothing but its middle', () => {
  const h = leer(),
    x = r.neuerRaum(h, {});
  r.betritt(h, x.id);
  assert.equal(karte(h, x).length, 1);
  fs.writeFileSync(join(h, 'stufe.json'), JSON.stringify({ stufe: 'konzept', app: x.map, raum: x.id }));
  r.frage(h, x.id, 'Ein kleiner Laden für Honig');
  r.frage(h, x.id, 'Man soll Gläser mit Namen bestellen können');
  assert.equal(karte(h, x).length, 3);
  assert.equal(w.liesWerk(h, x.id), null);
  assert.equal(r.frage(h, x.id, 'Bau daraus eine Website').did, 'build');
  assert.equal(w.liesWerk(h, x.id).kind, 'page');
  assert.equal(w.liesWerk(h, x.id).parts.length, 2);
  assert.equal(JSON.parse(fs.readFileSync(join(h, 'stufe.json'))).stufe, 'entwickeln');
});
test('things for the room are still created with words, and in a room with an app only when he means the room', () => {
  const h = leer(),
    x = r.neuerRaum(h, {});
  r.betritt(h, x.id);
  assert.ok(r.frage(h, x.id, 'Ein kleiner Wald am See').grew.length);
  const { h: g, id } = raumMitIdee();
  assert.equal(r.frage(g, id, 'Eine Karte mit Wolken').grew, undefined);
  assert.ok(r.frage(g, id, 'Bau hier im Raum einen Wald').grew.length);
});

test('plan, rough, finished: one part after the other, two at once, and what he says meanwhile comes first', () => {
  const { h, id, map } = raumMitIdee(),
    x = r.liesRaum(h, id);
  let a = r.bauSchritt(h);
  assert.equal(a.job, 'plan');
  assert.match(a.text, /Regenpause gibt/);
  assert.equal(r.bauSchritt(h, new Set([`${id} plan`])), null);
  r.bauNimm(h, a, PLAN);
  assert.equal(w.lage(h, x).stage, 'building');
  a = r.bauSchritt(h);
  const b = r.bauSchritt(h, new Set([`${id} ${a.part}`]));
  assert.deepEqual([a.job, a.part, b.job, b.part], ['rough', 'jetzt', 'rough', 'knopf']);
  r.bauNimm(h, a, teil());
  assert.equal(r.bauNimm(h, b, teil()).base, true);
  assert.equal(w.lage(h, x).stage, 'base');
  assert.equal(r.liesRaum(h, id).outputs.filter((o) => o.kind === 'page').length, 1);
  w.denke(h, r.liesRaum(h, id), 'Auch der Wind ist wichtig');
  alt(join(h, 'konzept', map + '.jsonl'));
  a = r.bauSchritt(h);
  assert.equal(a.job, 'plan');
  assert.match(a.text, /Wind/);
  r.bauNimm(h, a, {
    ...PLAN,
    parts: [{ ...PLAN.parts[0], again: true }, PLAN.parts[1], { id: 'wind', title: 'Wind', what: 'woher', where: 'main', again: false }],
  });
  const s = w.liesWerk(h, id);
  assert.deepEqual(
    s.parts.map((p) => p.state),
    ['planned', 'rough', 'planned'],
  );
  assert.ok(s.parts[0].html, 'what was there stays until something better is there');
  for (let i = 0; i < 12 && (a = r.bauSchritt(h)); i++) r.bauNimm(h, a, teil('Neu'));
  assert.equal(w.lage(h, x).stage, 'ready');
  assert.equal(r.bauSchritt(h), null);
});
test('an answer from before he changed his mind is thrown away', () => {
  const { h, id, map } = raumMitIdee();
  r.bauNimm(h, r.bauSchritt(h), PLAN);
  const a = r.bauSchritt(h);
  r.bauNimm(h, a, teil('eins'));
  const f = { ...a, job: 'rough' };
  assert.equal(r.bauNimm(h, f, teil('zwei')).late, true);
  assert.match(w.liesWerk(h, id).parts[0].html, /eins/);
});
test('nothing that an AI writes gets out of its part', () => {
  const x = w.reinige({
    html: '<img src="https://a.b/c.png"><script>1</script><iframe src=x></iframe><a href="http://x.y">Link</a><svg><use href="#a"/></svg>',
    css: '@import "x";.a{background:url(https://x.y/z)}',
    js: '</script><script>x',
  });
  assert.doesNotMatch(x.html, /https?:|<script|<iframe/);
  assert.match(x.html, /href="#a"/);
  assert.doesNotMatch(x.css, /https?:|@import/);
  assert.doesNotMatch(x.js, /<\/script/);
  assert.equal(w.reinige({ css: '.a{} } body{display:none}' }).css, '');
  const { h, id } = raumMitIdee();
  r.bauNimm(h, r.bauSchritt(h), PLAN);
  r.bauNimm(h, r.bauSchritt(h), { html: '<b>Text</b>', css: '', js: 'const a="</scr"+"ipt><!--"' });
  const s = fs.readFileSync(join(h, 'portale', `${id}-werk.html`), 'utf8');
  assert.equal((s.match(/<script/g) ?? []).length, 1);
  assert.match(s, /default-src 'none'/);
  assert.throws(() => r.bauNimm(h, r.bauSchritt(h), { html: '<div></div>' }));
});
test('colours that nobody could read are not taken', () => {
  const { h, id } = raumMitIdee();
  r.bauNimm(h, r.bauSchritt(h), { ...PLAN, look: { ...LOOK, ink: '#222222' } });
  assert.deepEqual(w.liesWerk(h, id).look, {});
});

test('told at the doors: it is built without him, the door says how far it is, and he finds it standing there', () => {
  const h = leer(),
    x = r.neuerRaum(h, {});
  r.frage(h, x.id, 'Eine App, die Regenpausen zeigt');
  assert.equal(r.offener(h), null);
  assert.ok(!fs.existsSync(join(h, 'portale', `${x.id}-werk.json`)));
  alt(join(h, 'konzept', x.map + '.jsonl'));
  let a;
  for (let i = 0; i < 3; i++) r.bauNimm(h, (a = r.bauSchritt(h)), a.job === 'plan' ? PLAN : teil());
  let u = r.uebersicht(h).rooms.find((y) => y.id === x.id);
  assert.equal(u.needs.kind, 'done');
  assert.match(u.needs.text, /Grundstufe/);
  assert.equal(u.work.stage, 'base');
  r.antworte(h, x.id, u.agents[0].id, 'Gut. Für wen ist sie?');
  u = r.uebersicht(h).rooms.find((y) => y.id === x.id);
  assert.equal(u.needs.kind, 'answer');
  assert.equal(u.work.asks, 'Für wen ist sie?');
  r.betritt(h, x.id);
  assert.ok(fs.existsSync(join(h, 'portale', `${x.id}-werk.json`)));
  r.inHalle(h);
  assert.equal(JSON.parse(fs.readFileSync(join(h, 'portale', `${x.id}-werk.json`))).zu, true);
});
test('quiet: no question at the door, what it wanted to ask is kept and comes afterwards', () => {
  const { h, id } = raumMitIdee();
  assert.equal(r.frage(h, id, 'Ich brauche Ruhe').did, 'quiet');
  assert.equal(r.uebersicht(h).quiet, true);
  assert.match(w.fuerGespraech(h, r.liesRaum(h, id), []), /Stell keine Frage/);
  w.spaeter(h, id, ['Auch am Morgen?']);
  assert.ok(r.bauSchritt(h), 'building goes on');
  r.stelleRuhe(h, false);
  const z = fs
    .readFileSync(join(h, 'raeume', id, 'gespraech.jsonl'), 'utf8')
    .trim()
    .split('\n')
    .map(JSON.parse)
    .at(-1);
  assert.equal(z.text, 'Auch am Morgen?');
  assert.equal(z.note, true);
});
test('a guest and other kinds of rooms are left alone', () => {
  const h = leer(),
    x = r.neuerRaum(h, { title: 'Lesen' });
  fs.writeFileSync(join(h, 'raeume', x.id + '.json'), JSON.stringify({ ...x, type: 'study' }));
  r.frage(h, x.id, 'Was steht da über Apps?');
  assert.equal(w.liesWerk(h, x.id), null);
  assert.throws(() => r.baue(h, x.id, 'app'));
});
test.after(() => setTimeout(() => process.exit(process.exitCode ?? 0), 50));

test('what stands on ground wants ground, what floats does not, and he can say that it stays empty', async () => {
  const { stehtAuf, willLeere, pruefe, tue } = await import('../szene-daten.mjs');
  const s = pruefe(null);
  tue(s, [
    { op: 'add', kind: 'stars' },
    { op: 'add', kind: 'moon' },
  ]);
  assert.equal(stehtAuf(s), false);
  tue(s, [{ op: 'add', kind: 'trees' }]);
  assert.equal(stehtAuf(s), true);
  assert.equal(willLeere('Ein Baum im Nichts'), true);
  assert.equal(willLeere('Es soll dunkel bleiben'), true);
  assert.equal(willLeere('Mach mir Boden und Licht'), false);
  assert.equal(willLeere('Ein dunkler Wald'), null);
  assert.equal(willLeere('Ein Haus am See'), null);
});

test('a name without the building', () => {
  assert.equal(w.nameAus('Ich möchte eine Website für ein Café bauen', 'page'), 'Café');
});

test('a question to the AI is talk and becomes no point', () => {
  for (const s of ['Was kann ich hier genau machen?', 'Womit fange ich an', 'Kannst du mich hören?', 'What can I do here'])
    assert.equal(w.anDich(s), true, s);
  for (const s of [
    'Wie genau ist die Vorhersage?',
    'Kannst du mir eine App bauen, die Regen meldet?',
    'Es soll zu Fuß gehen',
    'Ich will nicht jedes Mal reinschauen',
  ])
    assert.equal(w.anDich(s), false, s);
});

test('a no stays a no in the short title', () => {
  for (const [s, t] of [
    ['Die ganzen Balken brauche ich nicht.', 'Ohne die ganzen Balken'],
    ['Ich brauche die Balken nicht.', 'Ohne die Balken'],
    ['Vergiss die Uhrzeit nicht', 'Vergiss die Uhrzeit nicht'],
    ['Die Benachrichtigungen sollen am Wochenende nicht kommen', 'Benachrichtigungen am Wochenende nicht'],
    ['Ich will in der App auf dem ersten Bild keine Werbung', 'In der App auf dem ersten Bild keine Werbung'],
    ['Die App soll mir sagen, wann es nicht regnet', 'Wann es nicht regnet'],
    ['Sie soll nicht nur den Regen zeigen, sondern auch den Wind', 'Nicht nur den Regen zeigen'],
    ["I don't need the bars", 'Without the bars'],
  ])
    assert.equal(w.punktAus(s).titel, t, s);
  for (const [s, a] of [
    ['Die ganzen Balken brauche ich nicht.', 'entscheidung'],
    ['Sie soll nachts nicht klingeln', 'entscheidung'],
    ['Die App soll mir sagen, wann es nicht regnet', 'idee'],
    ['Sie soll nicht nur den Regen zeigen, sondern auch den Wind', 'idee'],
  ])
    assert.equal(w.punktAus(s).art, a, s);
});

test('a guessed name gives way to that of the first plan, a said one never does', () => {
  const { h, id } = raumMitIdee();
  assert.equal(w.liesWerk(h, id).guessed, true);
  alt(join(h, 'konzept', r.liesRaum(h, id).map + '.jsonl'));
  let a = r.bauSchritt(h);
  assert.match(a.text, /has not named it/);
  r.bauNimm(h, a, { ...PLAN, title: 'Trockenzeit' });
  assert.equal(r.liesRaum(h, id).title, 'Trockenzeit');
  assert.equal(w.liesWerk(h, id).title, 'Trockenzeit');
  assert.ok(!w.liesWerk(h, id).guessed);
  r.frage(h, id, 'Die App heißt Himmelblick.');
  alt(join(h, 'konzept', r.liesRaum(h, id).map + '.jsonl'));
  a = r.bauSchritt(h);
  if (a?.job === 'plan') {
    assert.match(a.text, /has its name already/);
    r.bauNimm(h, a, { ...PLAN, title: 'Anders' });
  }
  assert.equal(r.liesRaum(h, id).title, 'Himmelblick');
});

test('a lake for the room is no wish for the app', () => {
  const { h, id, map } = raumMitIdee(),
    vor = karte(h, { map }).length;
  r.frage(h, id, 'Mach hier einen See hin');
  assert.equal(karte(h, { map }).length, vor);
  r.frage(h, id, 'Mach hier einen Knopf hin');
  assert.equal(karte(h, { map }).length, vor + 1);
});
