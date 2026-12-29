// The second way to read a sentence, before the AI decides: what waits, what goes on, what is recorded, and that switched off everything is as it was
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import * as I from '../absicht.mjs';
import * as R from '../raeume.mjs';
import * as A from '../agent.mjs';
import * as w from '../werden.mjs';
import { ausText } from '../agenten.mjs';
import { liesSzene } from '../szene.mjs';
const leer = () => {
    const h = fs.mkdtempSync(join(os.tmpdir(), 'absicht-'));
    for (const o of ['raeume', 'konzept', 'portale']) fs.mkdirSync(join(h, o));
    fs.writeFileSync(join(h, 'sprache.txt'), 'de');
    return h;
  },
  sag = (h) => async () => {};
const intent = (act, mehr = {}) => ({
    reading: 'Eine Berglandschaft, in der man steht',
    other: 'Ein Modell davon auf dem Tisch',
    minutesLost: 8,
    act,
    ...mehr,
  }),
  STERNE = [{ op: 'add', kind: 'stars' }],
  FRAGE = 'Willst du darin stehen oder ein Modell davon sehen?';
const raum = (s = 'Ein kleiner Wald am See') => {
  const h = leer(),
    x = R.neuerRaum(h, {});
  R.betritt(h, x.id);
  R.frage(h, x.id, s);
  return { h, id: x.id, r: () => R.liesRaum(h, x.id) };
};
const sage = (x, a) =>
  A.antworte(
    x.h,
    x.id,
    x.r().agents[0].id,
    'x',
    async () => ({ points: [], ...a }),
    async (t) => {
      R.antworte(x.h, x.id, x.r().agents[0].id, t);
    },
  );
const dinge = (x) => liesSzene(x.h, x.id).things.map((t) => t.kind);

test('without a word in agent.json: the second reading is on, recording is off', () => {
  const h = leer();
  assert.deepEqual(I.stand(h), { think: true, keep: false });
  assert.deepEqual(I.stelle(h, { keepMistakes: true }), { think: true, keep: true });
  assert.deepEqual(I.stelle(h, { intent: false }), { think: false, keep: false });
});
test('the switches leave alone what else stands in agent.json, and a broken file stays as it is', () => {
  const h = leer(),
    p = join(h, 'agent.json');
  fs.writeFileSync(p, '{"model":"opus","perHour":20}');
  I.stelle(h, { intent: false });
  assert.deepEqual(JSON.parse(fs.readFileSync(p)), { model: 'opus', perHour: 20, intent: false });
  fs.writeFileSync(p, '{kaputt');
  assert.throws(() => I.stelle(h, { intent: true }));
  assert.equal(fs.readFileSync(p, 'utf8'), '{kaputt');
});
test('the reading comes first in the form, and the form from before is not touched', () => {
  const vor = JSON.stringify(A.FORM),
    f = I.mitForm(A.FORM);
  assert.equal(Object.keys(f.properties)[0], 'intent');
  assert.deepEqual(f.required, ['intent', 'answer', 'points']);
  assert.equal(f.properties.intent.properties.corrects, undefined);
  assert.ok(I.mitForm(A.FORM, true).properties.intent.required.includes('corrects'));
  assert.equal(JSON.stringify(A.FORM), vor);
});
test('only where something is built from words', () => {
  const h = leer(),
    r = R.neuerRaum(h, { title: 'Probe' });
  assert.equal(I.gilt(h, r), true);
  for (const type of ['quiet', 'game', 'study', 'music']) assert.equal(I.gilt(h, { ...r, type }), false, type);
  assert.equal(I.gilt(h, { ...r, guest: true }), false);
  assert.equal(I.gilt(h, null), false);
  I.stelle(h, { intent: false });
  assert.equal(I.gilt(h, r), false);
});

test('it asks: nothing of its own goes into the room, and after his word it does', async () => {
  const x = raum();
  await sage(x, { answer: FRAGE, build: STERNE, intent: intent('ask') });
  assert.ok(!dinge(x).includes('stars'));
  assert.equal(I.wartet(x.h, x.id), true);
  R.frage(x.h, x.id, 'Ich will darin stehen');
  await sage(x, { answer: 'Dann stehst du darin.', build: STERNE, intent: intent('build') });
  assert.ok(dinge(x).includes('stars'));
});
test('a remark builds nothing', async () => {
  const x = raum();
  await sage(x, { answer: 'Ja.', build: STERNE, intent: intent('nothing') });
  assert.ok(!dinge(x).includes('stars'));
});
test('an AI that does not know the field is treated as before', async () => {
  const x = raum();
  await sage(x, { answer: 'Sterne.', build: STERNE });
  assert.ok(dinge(x).includes('stars'));
});
test('programs that answer in plain text hand the reading on as well', () => {
  const a = ausText('Here it is: ' + JSON.stringify({ intent: intent('ask'), answer: FRAGE, points: [] }));
  assert.equal(a.intent.act, 'ask');
  assert.equal('intent' in ausText('{"answer":"Gut.","intent":null}'), false);
});
test('asking twice in a row, asking without a question and asking in the quiet hold nothing up', async () => {
  const x = raum();
  await sage(x, { answer: FRAGE, intent: intent('ask') });
  R.frage(x.h, x.id, 'Weiß nicht');
  await sage(x, { answer: FRAGE, build: STERNE, intent: intent('ask') });
  assert.ok(dinge(x).includes('stars'));
  assert.equal(I.wartet(x.h, x.id, Date.now() + 3000), false);
  const y = raum();
  await sage(y, { answer: 'Ich baue es.', build: STERNE, intent: intent('ask') });
  assert.ok(dinge(y).includes('stars'));
  const z = raum();
  w.setzeRuhe(z.h, true);
  await sage(z, { answer: FRAGE, build: STERNE, intent: intent('ask') });
  assert.ok(dinge(z).includes('stars'));
  assert.equal(I.wartet(z.h, z.id, Date.now() + 3000), false);
});

test('a new plan waits for the answer and for his word, but not for ever, and other rooms go on', async () => {
  const x = raum('Ich will eine App, die Regenpausen zeigt'),
    t = Date.now(),
    plan = { room: x.id, job: 'plan', text: 'T' },
    andere = { room: 'anderer', job: 'plan', text: 'A' },
    schritt = (s) => (!s.has(`${x.id} plan`) ? plan : !s.has('anderer plan') ? andere : null),
    hier = (z = t) => I.naechster(x.h, [], schritt, z)?.room;
  assert.equal(hier(), x.id);
  I.hoert(x.h, x.r(), t);
  assert.equal(hier(), 'anderer');
  assert.equal(hier(t + 26000), x.id); // the AI never answers
  I.hoert(x.h, x.r(), t);
  I.nimm(x.h, x.r(), { intent: intent('ask') }, FRAGE, t);
  I.frei(x.h, x.id, t);
  assert.equal(hier(t + 60000), 'anderer');
  assert.equal(hier(t + 121000), x.id); // he says nothing: the likelier reading
  I.hoert(x.h, x.r(), t);
  I.nimm(x.h, x.r(), { intent: intent('build') }, 'Gut.', t);
  assert.equal(hier(t + 1000), 'anderer');
  assert.equal(hier(t + 1600), x.id);
  I.hoert(x.h, x.r(), t);
  I.frei(x.h, x.id, t);
  assert.equal(hier(t + 1600), x.id); // it failed
  const teil = { room: x.id, job: 'rough', part: 'a' };
  I.hoert(x.h, x.r(), t);
  assert.equal(
    I.naechster(x.h, [], () => teil, t),
    teil,
  );
  I.stelle(x.h, { intent: false });
  assert.equal(hier(), x.id);
});
test('the plan hears the reading, as a reading and not as his words', () => {
  const x = raum('Ich will eine App, die Regenpausen zeigt'),
    a = { room: x.id, job: 'plan', text: 'T' };
  assert.equal(I.zumPlan(x.h, a), 'T');
  I.nimm(x.h, x.r(), { intent: intent('build') }, 'Gut.');
  assert.match(I.zumPlan(x.h, a), /^T\n\n[^]*Berglandschaft[^]*Modell[^]*not a sentence of the person/);
  assert.equal(I.zumPlan(x.h, { ...a, job: 'rough' }), 'T');
  I.stelle(x.h, { intent: false });
  assert.equal(I.zumPlan(x.h, a), 'T');
});

const verlauf = async (x) => {
  await sage(x, { answer: FRAGE, intent: intent('ask') });
  R.frage(x.h, x.id, 'Darin stehen');
  await sage(x, { answer: 'Gut.', intent: intent('build', { corrects: false }) });
  R.frage(x.h, x.id, 'Nein, ich meinte echte Berge');
  await sage(x, { answer: 'Echte Berge.', intent: intent('build', { reading: 'Echte Berge', corrects: true }) });
};
test('without his yes nothing is recorded', async () => {
  const x = raum();
  await verlauf(x);
  assert.deepEqual(I.gemerkt(x.h), []);
  assert.ok(!fs.existsSync(join(x.h, 'raeume', x.id, 'absicht.jsonl')));
});
test('with his yes: the answer to a question and the contradiction, readable, and gone when he wants it gone', async () => {
  const x = raum();
  I.stelle(x.h, { keepMistakes: true });
  await verlauf(x);
  const l = I.gemerkt(x.h);
  assert.deepEqual(
    l.map((z) => z.kind),
    ['answered', 'corrected'],
  );
  assert.equal(l[0].asked, FRAGE);
  assert.equal(l[1].said, 'Nein, ich meinte echte Berge');
  assert.match(I.alsText(l), /Willst du darin stehen[^]*Darin stehen[^]*Echte Berge/);
  assert.throws(() => I.gemerkt(x.h, '../x'));
  assert.equal(I.loesche(x.h, 'gibt-es-nicht'), 0);
  assert.equal(I.loesche(x.h, x.id), 2);
  assert.deepEqual(I.gemerkt(x.h), []);
  assert.ok(R.liesRaum(x.h, x.id));
});
test('a file that comes in after a question is no answer of his', async () => {
  const x = raum();
  I.stelle(x.h, { keepMistakes: true });
  await sage(x, { answer: FRAGE, intent: intent('ask') });
  await sage(x, { answer: 'Ich habe es gelesen.', intent: intent('build') });
  assert.deepEqual(I.gemerkt(x.h), []);
});
test.after(() => setTimeout(() => process.exit(process.exitCode ?? 0), 50));
