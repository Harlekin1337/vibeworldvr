// Coming back into the middle of a room, and finding a room by what one needs. The rules are in arbeit.mjs and anliegen.mjs, the wiring in raeume.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import * as r from '../raeume.mjs';
import * as arbeit from '../arbeit.mjs';
import * as sz from '../szene.mjs';
import { anliegen, passt, gleich } from '../anliegen.mjs';
import { ausText } from '../agenten.mjs';
import { alsDatei } from '../raum-daten.mjs';
const HIER = join(import.meta.dirname, '..');
const neu = (sprache = 'de') => {
  const h = fs.mkdtempSync(join(os.tmpdir(), 'vw-'));
  fs.cpSync(join(HIER, 'beispiele'), join(h, 'beispiele'), { recursive: true });
  fs.writeFileSync(join(h, 'sprache.txt'), sprache);
  return h;
};
const alt = (h, id, stunden = 48) => {
  const p = join(h, 'raeume', id + '.json'),
    d = JSON.parse(fs.readFileSync(p)),
    t = new Date(Date.now() - stunden * 36e5).toISOString();
  d.opened = d.seen = t;
  fs.writeFileSync(p, JSON.stringify(d));
  return t;
};
const jetzt = (h) => JSON.parse(fs.readFileSync(join(h, 'raeume', 'jetzt.json'))),
  raum = (h, title, o = {}) => {
    const x = r.neuerRaum(h, { title });
    const p = join(h, 'raeume', x.id + '.json');
    fs.writeFileSync(p, JSON.stringify({ ...JSON.parse(fs.readFileSync(p)), ...o }));
    return x.id;
  };
const wieder = (h, id, stunden) => {
  r.inHalle(h);
  alt(h, id, stunden);
  r.betritt(h, id);
  return jetzt(h).back ?? null;
};

test('his own next step is said when he comes back, and not again once it is done', () => {
  const h = neu(),
    id = raum(h, 'Brettspiel');
  r.betritt(h, id);
  assert.equal(jetzt(h).back, undefined, 'the first time there is nothing to pick up');
  r.frage(h, id, 'Es geht um Bienen, die Wege bauen');
  r.frage(h, id, 'Beim nächsten Mal will ich die Karten zeichnen.');
  const b = wieder(h, id);
  assert.match(b.text, /Dein nächster Schritt: „die Karten zeichnen“/);
  assert.equal(r.frage(h, id, 'Das ist erledigt.').did, 'settled');
  assert.doesNotMatch(wieder(h, id)?.text ?? '', /Karten zeichnen/);
  r.frage(h, id, 'Morgen mache ich die Rückseite');
  assert.match(wieder(h, id).text, /Rückseite/);
});
test('away for a moment, or wanting quiet: nobody says anything', () => {
  const h = neu(),
    id = raum(h, 'Brettspiel');
  r.betritt(h, id);
  r.frage(h, id, 'Als nächstes zeichne ich die Karten');
  assert.equal(wieder(h, id, 0.1), null);
  assert.ok(wieder(h, id, 5));
  r.stelleRuhe(h, true);
  assert.equal(wieder(h, id, 5), null);
});
test('the page he was reading: known, open again in the topic, offered in the study room', () => {
  const h = neu(),
    g = raum(h, 'Studienraum', { type: 'study' }),
    t = r.neuesThema(h, g, 'Atlantik').id,
    x = r.gibHinein(h, t, { kind: 'text', text: 'Warmes Wasser fließt nach Norden', title: 'Strömung.txt' });
  r.betritt(h, g);
  r.betritt(h, t);
  arbeit.liest(h, t, { source: x.id, title: x.title, page: 4 });
  let b = wieder(h, t);
  assert.match(b.text, /„Strömung“ auf Seite 4 offen/);
  assert.deepEqual([b.open.source, b.open.page, b.open.auto], [x.id, 4, true]);
  assert.equal(wieder(h, t, 0.1).text, undefined, 'after a moment the page lies there again without a word');
  assert.equal(jetzt(h).back.open.page, 4);
  b = wieder(h, g);
  assert.match(b.text, /Im Thema „Atlantik“.*Seite 4 offen.*Sag „weiter“/);
  assert.equal(b.open.room, t);
  assert.equal(b.open.auto, false);
  r.betritt(h, t);
  arbeit.liest(h, t, null);
  b = wieder(h, t);
  assert.equal(b.open.auto, false, 'what he has put away himself does not open again');
  r.nimmHeraus(h, t, x.id);
  assert.doesNotMatch(wieder(h, t)?.text ?? '', /Seite 4/);
});
test('an AI may write down where things stand, but not put words into his mouth', () => {
  const h = neu(),
    id = raum(h, 'Vortrag');
  r.betritt(h, id);
  r.frage(h, id, 'Ich brauche einen Anfang, der sitzt');
  r.merkeStand(h, id, { now: 'Wir suchen den ersten Satz für deinen Vortrag.', next: 'Zwei Anfänge laut lesen und einen wählen' });
  let b = wieder(h, id);
  assert.match(b.text, /^Wir suchen den ersten Satz/);
  assert.match(b.text, /Mein Vorschlag für jetzt: Zwei Anfänge/);
  r.frage(h, id, 'Morgen will ich den Schluss schreiben');
  r.merkeStand(h, id, { next: 'Bilder suchen' });
  b = wieder(h, id);
  assert.match(b.text, /Dein nächster Schritt: „den Schluss schreiben“/);
  assert.doesNotMatch(b.text, /Bilder/, 'what he said himself counts more');
  assert.equal(r.merkeStand(h, id, { now: 'password: hunter2hunter2' }), null);
});
test('guests and the quiet room are left alone, and nothing of it goes into a room that is handed on', () => {
  const h = neu(),
    id = raum(h, 'Vortrag');
  r.betritt(h, id);
  r.frage(h, id, 'Als nächstes kommt der geheime Schluss');
  assert.ok(!JSON.stringify(alsDatei(r.liesRaum(h, id), '', '', null)).includes('geheime'));
  const { r: gast } = r.nimmAuf(h, alsDatei(r.liesRaum(h, id), 'x', '', null));
  r.betritt(h, gast.id);
  assert.equal(wieder(h, gast.id), null);
  assert.equal(r.merkeStand(h, gast.id, { now: 'x y z' }), null);
  const s = raum(h, 'Still', { type: 'quiet' });
  r.betritt(h, s);
  assert.equal(wieder(h, s), null);
});
test('the headset is taken off inside the room and put on again the next day', () => {
  const h = neu(),
    id = raum(h, 'Vortrag');
  r.betritt(h, id);
  r.frage(h, id, 'Als nächstes übe ich den Schluss');
  r.brille(h, false);
  const p = join(h, 'raeume', id, 'arbeit.json'),
    d = JSON.parse(fs.readFileSync(p));
  d.off = new Date(Date.now() - 20 * 36e5).toISOString();
  fs.writeFileSync(p, JSON.stringify(d));
  r.brille(h, true);
  assert.match(jetzt(h).back.text, /übe ich den Schluss/);
  r.brille(h, false);
  r.brille(h, true);
  assert.equal(jetzt(h).back ?? null, null);
  d.off = new Date(Date.now() - 30 * 36e5).toISOString();
  fs.writeFileSync(p, JSON.stringify(d));
  r.inHalle(h);
  assert.equal(r.liesRaum(h, id).seen, d.off, 'what came after that is still new to him');
});
test('English', () => {
  const h = neu('en'),
    id = raum(h, 'Talk');
  r.betritt(h, id);
  r.frage(h, id, 'Next time I want to write the ending.');
  assert.match(wieder(h, id).text, /Your next step: “write the ending”/);
});
test('a broken file does no harm', () => {
  const h = neu(),
    id = raum(h, 'Vortrag');
  r.betritt(h, id);
  fs.mkdirSync(join(h, 'raeume', id), { recursive: true });
  for (const x of ['{', '[]', '{"read":5,"next":{"text":7},"done":"x"}', 'null']) {
    fs.writeFileSync(join(h, 'raeume', id, 'arbeit.json'), x);
    r.betritt(h, id);
  }
  assert.equal(r.liesRaum(h, id).id, id);
});
test('a wish for next time is noted and not built now', () => {
  const h = neu(),
    id = raum(h, 'Wald');
  r.betritt(h, id);
  const n = () => JSON.stringify(sz.fuerBrille(h, id) ?? null);
  r.frage(h, id, 'Ein Wald bei Nacht mit einem See');
  const vor = n();
  assert.equal(r.frage(h, id, 'Beim nächsten Mal will ich eine Hütte ans Ufer stellen.').did, 'noted');
  assert.equal(n(), vor);
  r.merkeStand(h, id, { next: 'Etwas ganz anderes' });
  assert.match(wieder(h, id).text, /Hütte ans Ufer/, 'an AI does not write over it');
  assert.equal(arbeit.fuerSpaeter('Als Nächstes kommt der Mond über den See'), null, 'that means now');
  assert.equal(arbeit.fuerSpaeter('Morgen regnet es in Hamburg'), null);
});
test('what is a next step and what is not', () => {
  for (const s of [
    'Morgen will ich weitermachen mit Kapitel drei',
    'Ich muss noch die Quellen prüfen',
    'Next step is the cover',
    'I still have to call her tomorrow',
  ])
    assert.ok(arbeit.sagtNaechstes(s), s);
  for (const s of ['Was kommt als nächstes?', 'Morgen regnet es in Hamburg', 'Mach den See größer', 'Später Herbst im Wald'])
    assert.equal(arbeit.sagtNaechstes(s), null, s);
  for (const s of ['Erledigt', 'Das ist geschafft.', "That's done", 'Done!']) assert.ok(arbeit.ERLEDIGT.test(s), s);
  assert.ok(!arbeit.ERLEDIGT.test('Das Spiel ist fertig, bau es um'));
});

// ---- finding a room by what one needs
const haus = (sprache = 'de') => {
    const h = neu(sprache);
    for (const n of ['studienraum', 'musik', 'stille', 'sternenmeer', 'spielraum', 'universum']) {
      const d = JSON.parse(fs.readFileSync(join(h, 'beispiele', 'raeume', n + '.json')));
      const { r: x } = r.nimmAuf(h, d),
        p = join(h, 'raeume', x.id + '.json'),
        y = JSON.parse(fs.readFileSync(p));
      delete y.guest;
      delete y.origin;
      fs.writeFileSync(p, JSON.stringify(y));
    }
    return h;
  },
  erst = (h, s) => {
    const g = r.finde(h, s),
      x = g?.rooms?.[0];
    return x ? (r.liesRaum(h, x.id).type ?? 'map') : g ? 'offer' : null;
  };
test('he says what he needs, the door that fits comes forward', () => {
  const h = haus();
  for (const [s, art] of [
    ['I need to understand the Atlantic.', 'study'],
    ['I need quiet.', 'quiet'],
    ['I want to play.', 'game'],
    ['Ich muss lernen', 'study'],
    ['Ich habe in drei Wochen Biologieprüfung', 'study'],
    ['Prüfung in drei Wochen', 'study'],
    ['Sonntagabend, Kopf leer', 'quiet'],
    ['Ich brauche Ruhe', 'quiet'],
    ['Ich möchte Musik machen', 'music'],
    ['I want to see the planets', 'universe'],
    ['Ich muss eine Bewerbung schreiben', 'offer'],
    ['Ich muss meine Steuer machen', 'offer'],
    ['Ich brauche einen Raum, um Handy-Apps zu bauen', 'offer'],
    ['Ich habe eine Idee, bevor sie weg ist', 'offer'],
  ])
    assert.equal(erst(h, s), art, s);
  assert.equal(r.finde(h, 'Ich muss eine Bewerbung schreiben').offer.preset, 'schreiben');
});
test('what is meant for something else stays untouched', () => {
  const h = haus();
  for (const s of [
    'Bau mir einen Wald',
    'Build me a landscape.',
    'Ein stiller See im Nebel',
    'I need an app that finds the next dry hour',
    'Ich will einen Drachen',
    'Was kann ich hier machen?',
    'Mach es dunkler',
    'Zeig mir alle Räume',
    'Ich will einen Wald mit Glühwürmchen',
    '',
  ])
    assert.equal(r.finde(h, s), null, s);
});
test('his own words find his own room, also a topic, also a hidden one, never one from the bin', () => {
  const h = haus(),
    id = raum(h, 'Wald, Glühwürmchen'),
    g = r.finde(h, 'Ich will zurück in den Wald');
  assert.equal(g.rooms[0].id, id);
  const st = r.alleRaeume(h).find((x) => x.type === 'study' && !x.topic).id,
    t = r.neuesThema(h, st, 'Biologie').id,
    b = r.finde(h, 'Ich habe morgen Biologieprüfung').rooms[0];
  assert.deepEqual([b.id, b.enter, b.topic], [st, t, 'Biologie']);
  const p = join(h, 'raeume', id + '.json'),
    d = JSON.parse(fs.readFileSync(p));
  fs.writeFileSync(p, JSON.stringify({ ...d, hidden: true }));
  assert.equal(r.finde(h, 'Ich will zurück in den Wald').rooms[0].id, id);
  fs.writeFileSync(p, JSON.stringify({ ...d, archived: true }));
  assert.ok(!r.finde(h, 'Ich will zurück in den Wald')?.rooms.length);
});
test('where was I: the room he used last', () => {
  const h = haus(),
    l = r.alleRaeume(h);
  assert.equal(r.finde(h, 'Wo war ich?'), null, 'he has not been anywhere yet');
  r.betritt(h, l[2].id);
  r.inHalle(h);
  for (const s of ['Wo war ich?', 'Where was I?', 'Wo waren wir stehen geblieben?', 'Mach weiter'])
    assert.equal(r.finde(h, s).rooms[0].id, l[2].id, s);
});
test('of two that fit equally well the one he used last', () => {
  const R = [
    { id: 'a', type: 'study', title: 'Physik', opened: '2026-01-01T00:00:00Z' },
    { id: 'b', type: 'study', title: 'Chemie', opened: '2026-06-01T00:00:00Z' },
  ];
  assert.deepEqual(
    passt('Ich muss lernen', R, Date.parse('2026-06-02')).rooms.map((x) => x.id),
    ['b', 'a'],
  );
  assert.equal(passt('Ich muss Physik lernen', R, Date.parse('2026-06-02')).rooms[0].id, 'a');
});
test('words', () => {
  assert.ok(gleich('atlantic', 'atlantiks'));
  assert.ok(gleich('biologieprüfung', 'biologie'));
  assert.ok(!gleich('wald', 'waldemar'));
  assert.ok(!gleich('haus', 'maus'));
  assert.equal(anliegen('x'.repeat(400)), null);
});
test('Codex, OpenCode: the state comes through', () =>
  assert.deepEqual(ausText('{"answer":"ok","points":[],"state":{"now":"a","next":"b","done":false}}').state, {
    now: 'a',
    next: 'b',
    done: false,
  }));
