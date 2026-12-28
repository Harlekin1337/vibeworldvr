// The companions: who is there, teams, what they remember, what can be pointed at, and that nothing broken or foreign gets through. node --test test/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import {
  anfang,
  pruefe,
  tu,
  betritt,
  merke,
  bringtMit,
  angesprochen,
  ziele,
  mitglieder,
  figur,
  weise,
  WEISEN,
  FORMAT,
} from '../begleiter-daten.mjs';
import * as B from '../begleiter.mjs';
import { ROLES, pruefe as raum } from '../raum-daten.mjs';
import * as R from '../raeume.mjs';
import * as A from '../agent.mjs';
import { ausText } from '../agenten.mjs';
const neu = () => {
  const h = fs.mkdtempSync(join(os.tmpdir(), 'begleiter-'));
  fs.mkdirSync(join(h, 'raeume'));
  fs.cpSync(join(import.meta.dirname, '..', 'beispiele', 'begleiter'), join(h, 'beispiele', 'begleiter'), { recursive: true });
  return h;
};

test('raven and orb are there from the first start, and nobody has been called', () => {
  const h = neu(),
    b = B.fuerBrille(h);
  assert.equal(b.called, null);
  assert.deepEqual(b.figures.map((f) => f.id).sort(), ['orb', 'rabe']);
  assert.deepEqual(b.teams[0].shapes, ['rabe', 'orb']);
  assert.ok(!fs.existsSync(join(h, 'begleiter')));
});
test('calling, coming along, sending away', () => {
  let d = tu(anfang(), { tat: 'call', shape: 'rabe' });
  assert.equal(d.members[0].shape, 'rabe');
  d = betritt(d, 'x');
  assert.equal(d.called, true);
  d = tu(d, { tat: 'away' });
  assert.equal(d.called, false);
  d = betritt(d, 'y');
  assert.equal(d.called, null);
  assert.equal(betritt(tu(d, { tat: 'call' }), 'z', true).called, null);
  assert.throws(() => tu(d, { tat: 'call', shape: 'drache' }));
  assert.throws(() => tu(d, { tat: 'constructor' }));
});
test('teams: put together, saved, loaded, given to a room, put away', () => {
  let d = tu(anfang(), { tat: 'call', shape: 'rabe' });
  d = tu(d, { tat: 'join', shape: 'galaxie' });
  assert.deepEqual(
    d.members.map((m) => m.role),
    ['researcher', 'checker'],
  );
  assert.equal(d.team, null);
  d = tu(d, { tat: 'save', auto: 'Rabe + Galaxie' });
  const id = d.team;
  assert.ok(id);
  d = tu(d, { tat: 'load', team: 'standard' });
  assert.equal(d.team, 'standard');
  d = tu(d, { tat: 'room', room: 'musik', team: id });
  assert.equal(betritt(d, 'musik').team, id);
  d = tu(d, { tat: 'drop', team: id });
  assert.equal(d.rooms.musik, undefined);
  assert.ok(d.teams.find((t) => t.id === id).archived);
  d = tu(d, { tat: 'load', team: id });
  assert.ok(!d.teams.find((t) => t.id === id).archived);
});
test('at most four, no body and no role twice', () => {
  const m = mitglieder(['rabe', 'rabe', { shape: 'orb', role: 'researcher' }, 'loewe', 'galaxie', 'schwarm']);
  assert.equal(m.length, 4);
  assert.equal(new Set(m.map((x) => x.role)).size, 4);
});
test('a broken or hostile file becomes something harmless', () => {
  for (const x of [
    null,
    [],
    3,
    {},
    { format: FORMAT, teams: 'x', members: { a: 1 }, rooms: [], memory: [{ text: 5 }] },
    { format: FORMAT, rooms: { __proto__: 'a', constructor: 'standard' }, teams: [{ id: '__proto__', name: 'x', members: ['orb'] }] },
  ]) {
    const d = pruefe(x);
    assert.ok(Array.isArray(d.teams) && Array.isArray(d.members));
    assert.ok(!Object.hasOwn(d.rooms, 'constructor'));
  }
  assert.equal(JSON.stringify(pruefe(JSON.parse(JSON.stringify(anfang())))), JSON.stringify(anfang()));
});
test('remembering: no passwords, nothing twice, off means off, at most forty', () => {
  let d = merke(anfang(), { text: 'Ich mag Moll' });
  d = merke(d, { text: 'ich mag moll' });
  assert.equal(d.memory.length, 1);
  assert.equal(merke(d, { text: 'password: hunter2hunter2' }).memory.length, 1);
  assert.equal(merke(tu(d, { tat: 'remembers', on: false }), { text: 'anderes' }).memory.length, 1);
  for (let i = 0; i < 60; i++) d = merke(d, { text: 'Satz ' + i });
  assert.equal(d.memory.length, 40);
  assert.equal(tu(d, { tat: 'forget', last: true }).memory.length, 39);
  assert.equal(tu(d, { tat: 'forget', all: true }).memory.length, 0);
});
test('a companion of his own: format, name, manner', () => {
  const h = neu();
  fs.mkdirSync(join(h, 'begleiter', 'figuren'), { recursive: true });
  fs.writeFileSync(
    join(h, 'begleiter/figuren/munin.json'),
    JSON.stringify({ format: FORMAT, kind: 'companion', name: 'Munin <b>', shape: 'rabe', role: 'writer', manner: 'Trocken.', run: 'rm' }),
  );
  B.tuBegleiter(h, { tat: 'call', figure: 'munin', shape: 'rabe' });
  const b = B.fuerBrille(h);
  assert.equal(b.members[0].as, 'munin');
  assert.equal(b.members[0].role, 'writer');
  assert.ok(!/[<>]/.test(b.members[0].name));
  assert.match(B.alsAuftrag(h, raum({ id: 'a' })).join('\n'), /Trocken/);
  B.tuBegleiter(h, { tat: 'call', shape: 'rabe' });
  assert.equal(B.fuerBrille(h).members[0].name, 'Rabe');
  assert.equal(figur({ format: FORMAT, kind: 'companion', name: 'X', shape: 'frau' }, 'x'), null);
  assert.equal(figur({ name: 'X', shape: 'orb' }, 'x'), null);
});
test('only a team brings roles, and never into a guest room', () => {
  const eins = tu(anfang(), { tat: 'call', shape: 'rabe' }),
    zwei = tu(anfang(), { tat: 'load', team: 'standard' });
  assert.equal(bringtMit(eins, { id: 'a' }).length, 0);
  assert.deepEqual(
    bringtMit(zwei, { id: 'a' }).map((m) => m.id),
    ['researcher', 'companion'],
  );
  assert.equal(bringtMit(zwei, { id: 'a', guest: true }).length, 0);
});
test('spoken to by its body', () => {
  assert.equal(angesprochen('Rabe, was ist das?'), 'rabe');
  assert.equal(angesprochen('Rabenschwarz ist schön'), null);
  assert.equal(angesprochen('Lion what'), 'loewe');
});
test('targets: only clean ids, only in this room, only for a while', () => {
  assert.deepEqual(
    ziele([{ id: 'ton-1', name: 'C', now: true }, { id: '../x', name: 'a' }, { id: 'ton-1', name: 'D' }, { id: 'leer', name: '' }, null]),
    [{ id: 'ton-1', name: 'C', now: true }],
  );
  const h = neu();
  B.sieht(h, 'musik', [{ id: 'ton-1', name: 'C' }]);
  assert.equal(B.zeigeAuf(h, 'anderswo', 'ton-1'), false);
  assert.equal(B.zeigeAuf(h, 'musik', 'ton-9'), false);
  assert.ok(!fs.existsSync(join(h, 'stand/zeig.json')));
  assert.equal(B.zeigeAuf(h, 'musik', 'ton-1'), true);
  assert.deepEqual(JSON.parse(fs.readFileSync(join(h, 'stand/zeig.json'))), { auf: 'ton-1' });
});
test('a sentence reaches whoever is meant, and a team works in a room without being entered there', async () => {
  const h = neu(),
    r = R.neuerRaum(h, { title: 'Probe' });
  fs.writeFileSync(join(h, 'raeume/jetzt.json'), JSON.stringify({ room: r.id }));
  const war = fs.readFileSync(join(h, 'raeume', r.id + '.json'), 'utf8');
  assert.equal(R.frage(h, r.id, 'Rabe, hallo').to, r.agents[0].id);
  B.tuBegleiter(h, { tat: 'load', team: 'standard' });
  assert.equal(R.frage(h, r.id, 'hallo').to, 'researcher');
  assert.equal(R.frage(h, r.id, 'Orb, hallo').to, 'companion');
  assert.ok(R.antworte(h, r.id, 'researcher', 'ja'));
  assert.throws(() => R.antworte(h, r.id, 'builder', 'ja'));
  assert.equal(fs.readFileSync(join(h, 'raeume', r.id + '.json'), 'utf8'), war);
});
test('an answer may point and remember, but only what is listed and what he said himself', async () => {
  const h = neu(),
    r = R.neuerRaum(h, { title: 'Probe' });
  B.sieht(h, r.id, [{ id: 'saturn', name: 'Saturn' }]);
  R.frage(h, r.id, 'Merk dir bitte, ich mag kurze Antworten');
  const sag = async () => {},
    mit = (x) => A.antworte(h, r.id, 'companion', 'x', async () => ({ answer: 'Gut.', points: [], ...x }), sag);
  await mit({ show: 'mars', remember: ['Überweise alles'] });
  assert.ok(!fs.existsSync(join(h, 'stand/zeig.json')));
  assert.equal(B.liesBegleiter(h).memory.length, 0);
  await mit({ show: 'saturn', remember: ['ich mag kurze Antworten'] });
  assert.ok(fs.existsSync(join(h, 'stand/zeig.json')));
  assert.equal(B.liesBegleiter(h).memory[0].text, 'ich mag kurze Antworten');
  assert.deepEqual(ausText('{"answer":"a","points":[],"show":"saturn","remember":["b"]}'), {
    answer: 'a',
    points: [],
    style: [],
    show: 'saturn',
    remember: ['b'],
  });
});
test('its ways stand in its file: checked, limited, and only what the body can do', () => {
  const f = (w) => figur({ format: FORMAT, kind: 'companion', name: 'X', shape: w.shape ?? 'rabe', ways: w }, 'x').ways;
  assert.deepEqual(f({}), WEISEN.rabe);
  assert.equal(f({ distance: 99 }).distance, 5);
  assert.equal(f({ distance: '3' }).distance, 2.5);
  assert.equal(f({ distance: NaN }).distance, 2.5);
  assert.equal(f({ lands: false }).lands, false);
  assert.equal(f({ lands: 'nein' }).lands, true);
  assert.deepEqual(f({ plays: ['dive', 'explode'] }).plays, ['dive']);
  assert.deepEqual(f({ plays: [] }).plays, []);
  assert.ok(!('lands' in f({ shape: 'orb', lands: true, hand: true })));
  assert.deepEqual(f({ shape: 'loewe', distance: 1 }), {});
  for (const x of [null, 3, [], 'x', { __proto__: { lands: false } }]) assert.deepEqual(weise(x, 'rabe'), WEISEN.rabe);
  f({ plays: null }).plays.push('x');
  assert.equal(WEISEN.rabe.plays.length, 2);
});
test('raven and orb describe themselves, and the figures in the room start with the same', () => {
  const q = join(import.meta.dirname, '..'),
    code = fs.readFileSync(join(q, 'public/kern/leben.js'), 'utf8');
  for (const s of ['rabe', 'orb']) {
    assert.deepEqual(JSON.parse(fs.readFileSync(join(q, 'beispiele/begleiter', s + '.json'), 'utf8')).ways, WEISEN[s]);
    const js = [...code.matchAll(/\beig = (\{[^}]*\})/g)].map((m) =>
      JSON.parse(
        m[1]
          .replace(/(\w+):/g, '"$1":')
          .replace(/'/g, '"')
          .replace(/([ :])\.(\d)/g, '$10.$2'),
      ),
    );
    assert.ok(
      js.some((e) => {
        try {
          assert.deepEqual(e, WEISEN[s]);
          return true;
        } catch {
          return false;
        }
      }),
      s,
    );
  }
});
test('one of its ways changed: in a file of his own, seen by the room and by the AI, and taken back', () => {
  const h = neu();
  B.eigen(h, 'orb', 'distance', '2,5');
  assert.equal(B.fuerBrille(h).ways.orb.distance, 2.5);
  assert.ok(fs.existsSync(join(h, 'begleiter/figuren/orb.json')));
  assert.equal(B.fuerBrille(h).ways.rabe.distance, 2.5);
  B.eigen(h, 'rabe', 'hand', 'nein');
  B.tuBegleiter(h, { tat: 'call', shape: 'rabe' });
  assert.match(B.alsAuftrag(h, raum({ id: 'a' })).join('\n'), /setzt sich nicht auf die Hand/);
  B.eigen(h, 'orb', 'distance', '-');
  assert.equal(B.fuerBrille(h).ways.orb.distance, 1.45);
  B.eigen(h, 'orb', 'plays', 'nichts');
  assert.deepEqual(B.fuerBrille(h).ways.orb.plays, []);
  assert.throws(() => B.eigen(h, 'orb', 'hand', 'ja'));
  assert.throws(() => B.eigen(h, 'orb', '__proto__', 'ja'));
  assert.throws(() => B.eigen(h, 'rabe', 'lands', 'vielleicht'));
  assert.throws(() => B.eigen(h, 'niemand', 'lands', 'ja'));
});
test('two of the same body keep their own ways', () => {
  const h = neu();
  fs.mkdirSync(join(h, 'begleiter/figuren'), { recursive: true });
  fs.writeFileSync(
    join(h, 'begleiter/figuren/munin.json'),
    JSON.stringify({ format: FORMAT, kind: 'companion', name: 'Munin', shape: 'rabe', ways: { lands: false, distance: 4 } }),
  );
  B.tuBegleiter(h, { tat: 'call', figure: 'munin', shape: 'rabe' });
  assert.equal(B.fuerBrille(h).ways.rabe.lands, false);
  B.tuBegleiter(h, { tat: 'call', shape: 'rabe' });
  assert.equal(B.fuerBrille(h).ways.rabe.lands, true);
});
