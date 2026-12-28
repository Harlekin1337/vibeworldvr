// Does the little server start, hand out the room, and carry news between room and agent? Who is kept out: door.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { HIER, pruefstand } from '../werkzeug/pruefstand.mjs';

let raum, ordner, frag;
before(async () => ({ ordner, frag } = raum = await pruefstand()));
after(() => raum?.zu());

test('hands out the room and all of its modules', async () => {
  const stand = JSON.parse((await frag('/stand.json')).text);
  assert.ok(stand.fassung);
  for (const weg of ['/', '/' + stand.raum, '/' + stand.tausch, '/klang/wind.ogg', '/figuren/rabe.funken', '/vendor/iwsdk.js'])
    assert.equal((await frag(weg.replace('/./', '/'))).status, 200, weg);
});
test('does not hand out files beside public', async () => {
  for (const weg of ['/../server.mjs', '/%2e%2e/server.mjs', '/..%2fserver.mjs', '/eigene/..%2fserver.mjs'])
    assert.notEqual((await frag(weg)).status, 200, weg);
});
test('hands tasks and marks from the room to the agent', async () => {
  const runde = (...a) => execFileSync(process.execPath, [join(ordner, 'runde.mjs'), ...a], { encoding: 'utf8' });
  const post = (weg, d) => frag(weg, { method: 'POST', body: JSON.stringify(d) });
  assert.equal((await post('/runde/los', { aufgabe: 'add-a-note', titel: 'Add a note' })).status, 200);
  const auftrag = JSON.parse(runde('neu'));
  assert.deepEqual([auftrag.art, auftrag.aufgabe], ['auftrag', 'add-a-note']);
  const datei = join(ordner, 'round.json'),
    bild = join(HIER, 'docs/mindmap.jpg');
  fs.writeFileSync(datei, JSON.stringify({ titel: 'Note', was: 'First sketch', fassungen: [{ satz: 'A sketch', bild }] }));
  runde('zeig', 'note', datei);
  assert.equal(
    (await post('/runde/zurueck', { arbeit: 'note', nr: 1, wahl: 'a', marken: [{ x: 0.5, y: 0.25, text: 'Larger' }] })).status,
    200,
  );
  const rueck = JSON.parse(runde('warte', '5'));
  assert.deepEqual([rueck.art, rueck.urteil, rueck.marken[0].text], ['rueckmeldung', 'anders', 'Larger']);
});
test('the quiet room: a question, a thought in the mind map, and "next" back to the agent', async () => {
  const stille = (...a) => execFileSync(process.execPath, [join(ordner, 'stille.mjs'), ...a], { encoding: 'utf8' });
  const jetzt = async () => JSON.parse((await frag('/stille.json')).text);
  stille('an', 'salon', 'Salon', '--frage', 'When did this last happen?');
  stille('zug', '--halte', 'Hands in the dye', '--satz', 'Four people called.', '--frage', 'What has kept you from it?');
  let d = await jetzt();
  assert.deepEqual([d.an, d.frage.text, d.gehalten[0].satz], [true, 'What has kept you from it?', 'Four people called.']);
  assert.match(fs.readFileSync(join(ordner, 'konzept/salon.jsonl'), 'utf8'), /Four people called/);
  assert.equal((await frag('/stille', { method: 'POST', body: '{"was":"weiter"}' })).status, 200);
  assert.equal((await jetzt()).frage, null);
  assert.match(fs.readFileSync(join(ordner, 'eingang.jsonl'), 'utf8'), /"art":"stille".*"was":"weiter"/);
  stille('fertig', '--satz', 'They book, I decide how long it takes.');
  assert.equal((await jetzt()).schluss.satz, 'They book, I decide how long it takes.');
});
test('every place on the list exists and can be built', () => {
  const folder = join(HIER, 'public/kern/umgebung'),
    list = fs.readFileSync(join(folder, 'places.js'), 'utf8');
  const files = [...list.matchAll(/load: \(\) => import\('\.\/([\w-]+\.js)'\)/g)].map((m) => m[1]);
  assert.ok(files.length > 0);
  for (const f of files)
    assert.match(fs.readFileSync(join(folder, f), 'utf8'), /export (default|(async )?function baueOrt|const baueOrt)/, f);
});
