// Who may ask the little server, and does it survive what others write? tuer.mjs, SECURITY.md
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { HIER, pruefstand, schlaf } from '../werkzeug/pruefstand.mjs';

let raum, ordner, frag;
before(async () => {
  ({ ordner, frag } = raum = await pruefstand());
  fs.cpSync(join(HIER, 'examples/photo-wall.jsonl'), join(ordner, 'konzept/photo-wall.jsonl'));
});
after(() => raum?.zu());

const LESEN = [
  '/',
  '/stand.json',
  '/threads',
  '/werkstatt/da',
  '/portale',
  '/stille.json',
  '/eigene.json',
  '/kern/raum.js',
  '/landschaft.json',
  '/raeume.json',
  '/stimme',
  '/quellen.json',
  '/quellen/schluessel',
  '/handspur',
];
const LEITUNGEN = ['/draht', '/ereignisse', '/werkstatt', '/konzept', '/stille', '/landschaft', '/raeume', '/quellen'];
const SCHREIBEN = [
  ...['/leistung', '/fehler', '/werkstatt/da', '/werkstatt/wo', '/werkstatt/stufe', '/werkstatt/antwort', '/runde/los', '/runde/entwurf'],
  ...[
    '/runde/zurueck',
    '/portale/tu',
    '/portale/zu',
    '/portale/auf',
    '/portale/sprache',
    '/konzept',
    '/stille',
    '/landschaft',
    '/raeume',
    '/stimme',
    '/quellen',
    '/quellen/text',
    '/quellen/schluessel',
    '/handspur',
  ],
];
// how much is too much: a page of a source and a recording of the hands are larger than the rest
const GROSS = { '/quellen/text': 13e6, '/handspur': 300000 };
const status = async (...a) => (await frag(...a)).status;

test('nobody in the same network reaches the server', async () => {
  const netz = Object.values(os.networkInterfaces())
    .flat()
    .filter((a) => !a.internal && a.family === 'IPv4');
  for (const { address } of netz) {
    const offen = await new Promise((ja) => {
      const s = net.connect({ host: address, port: raum.port, timeout: 3000 }, () => (s.destroy(), ja(true)));
      s.on('timeout', () => (s.destroy(), ja(false)));
      s.on('error', () => ja(false));
    });
    assert.equal(offen, false, address);
  }
});
test('a foreign name for this PC is refused (DNS rebinding)', async () => {
  for (const host of ['example.com', 'localhost.example.com', `127.0.0.1.example.com:${raum.port}`])
    assert.equal(await status('/', { headers: { host } }), 403, host);
});
test('a page from elsewhere cannot change anything, not even one on another port of this PC', async () => {
  const fremd = [
    'https://example.com',
    'null',
    'http://localhost:1',
    `https://localhost:${raum.port}`,
    `http://localhost:${raum.port}.example.com`,
  ];
  for (const weg of SCHREIBEN)
    for (const origin of fremd)
      assert.equal(await status(weg, { method: 'POST', headers: { origin }, body: '{}' }), 403, `${weg} ${origin}`);
  assert.equal(await status('/portale/auf', { method: 'POST', headers: { 'sec-fetch-site': 'cross-site' }, body: '{"suche":"x"}' }), 403);
});
test('a page from elsewhere cannot read or embed anything, but a link into the room works', async () => {
  for (const weg of [...LESEN, ...LEITUNGEN]) {
    assert.equal(await status(weg, { headers: { origin: 'https://example.com' } }), 403, weg);
    for (const site of ['cross-site', 'same-site'])
      assert.equal(
        await status(weg, { headers: { 'sec-fetch-site': site, 'sec-fetch-mode': 'no-cors', 'sec-fetch-dest': 'script' } }),
        403,
        weg,
      );
  }
  const link = (dest) => ({ headers: { 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': dest } });
  assert.equal(await status('/', link('document')), 200);
  assert.equal(await status('/', link('iframe')), 403);
});
test('the room reads its open lines under the second name of this PC', async () => {
  const origin = `http://localhost:${raum.port}`;
  for (const weg of ['/draht', '/ereignisse']) {
    const a = await frag(weg, { headers: { origin, 'sec-fetch-site': 'cross-site' }, strom: true });
    assert.deepEqual([a.status, a.kopf['access-control-allow-origin']], [200, origin], weg);
  }
});
test('the files of a portal are only for the browser that shows them', async () => {
  fs.writeFileSync(join(ordner, 'portale/secret.json'), '{"titel":"what I searched for"}');
  for (const weg of ['/portale/datei/secret.json', `/portale/datei/${'0'.repeat(32)}/secret.json`]) {
    const a = await frag(weg, { headers: { origin: 'https://example.com' } });
    assert.equal(a.status, 404);
    assert.doesNotMatch(a.text, /searched/);
  }
});
test('a file in a study room is handed out, never run as a page', async () => {
  const raeume = join(ordner, 'raeume'),
    ein = join(raeume, 'desk', 'ein');
  fs.mkdirSync(ein, { recursive: true });
  fs.writeFileSync(join(raeume, 'secret.txt'), 'not in this room');
  fs.writeFileSync(join(ein, 'a.md'), '<script>alert(1)</script>');
  const inputs = [
    { id: 'e1', kind: 'text', ref: 'a.md', title: 'a.md' },
    { id: 'e2', kind: 'text', ref: '../../secret.txt', title: 'b.txt' },
  ];
  fs.writeFileSync(join(raeume, 'desk.json'), JSON.stringify({ format: 'room/1', id: 'desk', title: 'Desk', type: 'study', inputs }));
  const hol = (id, headers) => frag(`/quellen/datei?room=desk&id=${id}`, { headers }),
    { status: s, kopf } = await hol('e1');
  assert.deepEqual([s, kopf['content-disposition'], kopf['x-content-type-options']], [200, 'attachment', 'nosniff']);
  assert.match(kopf['content-security-policy'], /default-src 'none'; sandbox/);
  assert.doesNotMatch((await hol('e2')).text, /not in this room/);
  for (const odd of ['e9', '..%2F..%2Fsecret.txt', '']) assert.equal((await hol(odd)).status, 404, odd);
  assert.equal((await hol('e1', { origin: 'https://example.com' })).status, 403);
});
test('the key for looking up studies is never given back', async () => {
  const datei = join(ordner, 'openalex-schluessel.txt'),
    geheim = 'not-a-real-key-123';
  fs.writeFileSync(datei, geheim);
  const a = await frag('/quellen/schluessel');
  assert.deepEqual(JSON.parse(a.text), { key: true });
  for (const weg of ['/openalex-schluessel.txt', '/..%2Fopenalex-schluessel.txt', '/quellen.json', '/raeume.json'])
    assert.ok(!(await frag(weg)).text.includes(geheim), weg);
  fs.rmSync(datei);
});
test('every answer says what it is and who may use it', async () => {
  for (const weg of ['/', '/kern/raum.js', '/klang/wind.ogg', '/threads']) {
    const { kopf } = await frag(weg);
    assert.deepEqual([kopf['x-content-type-options'], kopf['cross-origin-resource-policy']], ['nosniff', 'same-origin'], weg);
  }
});
test('the page runs only its own scripts', async () => {
  const { text, kopf } = await frag('/'),
    regel = kopf['content-security-policy'];
  assert.match(regel, /frame-ancestors 'none'/);
  assert.doesNotMatch(/script-src ([^;]*)/.exec(regel)[1], /unsafe-inline|unsafe-eval'(?<!wasm-unsafe-eval')|https?:|\*/);
  const [, innen] = /<script type="module">([\s\S]*?)<\/script>/.exec(text);
  const summe = createHash('sha256').update(innen.replace(/\r\n?/g, '\n')).digest('base64');
  assert.ok(regel.includes(`'sha256-${summe}'`));
});
test('too much, unreadable or odd input gets an answer and the server goes on', async () => {
  const krumm = { toString: 1, valueOf: 1 };
  const felder = [
    'id',
    'suche',
    'seite',
    'sprache',
    'stufe',
    'aufgabe',
    'arbeit',
    'was',
    'an',
    'platz',
    'blick',
    'dran',
    'wahl',
    'ort',
    'brille',
  ];
  for (const weg of SCHREIBEN) {
    for (const body of ['', 'x', '5', 'null', '[]', '"x"'])
      assert.equal(await status(weg, { method: 'POST', body }), 400, `${weg} ${body}`);
    assert.equal(await status(weg, { method: 'POST', body: JSON.stringify({ x: 'x'.repeat(GROSS[weg] ?? 70000) }) }), 413, weg);
    for (const f of felder) assert.ok((await status(weg, { method: 'POST', body: JSON.stringify({ [f]: krumm }) })) < 500, `${weg} ${f}`);
  }
  assert.ok(raum.lebt(), raum.klage());
});
test('a broken file from an agent does not end the server', async () => {
  const k = { toString: 1, valueOf: 1 };
  const dateien = {
    'fragen/bad1.json': { frage: k, varianten: [k, k] },
    'fragen/bad2.json': { frage: 'x', varianten: [{ titel: k }, { titel: 'a', folgen: [{ id: k, wie: k }, null] }] },
    'stand/bad1.json': { titel: k, zustand: 'arbeitet' },
    'stand/bad2.json': { titel: 'x', zustand: 'fertig', schritte: [{ was: k }, null], ergebnis: { adresse: k, bild: k } },
    'stand/zeig.json': { hole: k },
    'projekte/bad1.json': { app: k, orte: [{ id: k, name: k }, null, 5] },
    'projekte/bad2.json': { app: 'x', orte: [{ id: 'a', name: 'b', verbunden: [k], themen: [k], aufgaben: [{ id: k }, null] }] },
    'portale/bad.json': { titel: k, bild: k },
    'runden/bad2.json': { runden: [null] },
    'konzept/bad.jsonl': { thema: k },
    'konzept/eingang/bad.json': { karte: k, schritte: [k] },
    'stille/zug.json': { tat: k },
    'stufe.json': { app: k, stufe: k },
    'threads.json': { gelesen: new Date(), sessions: [{ thread_id: k }, null] },
  };
  for (const [name, inhalt] of Object.entries(dateien)) fs.writeFileSync(join(ordner, name), JSON.stringify(inhalt) + '\n');
  for (const name of ['fragen/half.json', 'stand/half.json', 'portale/half.json', 'projekte/half.json'])
    fs.writeFileSync(join(ordner, name), '{"titel":');
  await schlaf(600); // the server watches the folders and looks by itself
  for (const weg of [...LESEN, ...LEITUNGEN])
    assert.equal(await status(weg, { strom: LEITUNGEN.includes(weg) }).catch((e) => e.message + raum.klage()), 200, weg);
  assert.ok(raum.lebt(), raum.klage());
});
test('the picture of a room is for the room only, and the folder for sources is not on the server', async () => {
  const { room } = JSON.parse((await frag('/raeume', { method: 'POST', body: '{"do":"new"}' })).text);
  const bild = (r) => '/raeume/bild?room=' + encodeURIComponent(r);
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(400)]).toString('base64');
  assert.equal(await status(bild(room)), 404);
  assert.equal(await status('/raeume', { method: 'POST', body: JSON.stringify({ do: 'picture', room, data: jpeg }) }), 200);
  const a = await frag(bild(room));
  assert.deepEqual([a.status, a.kopf['content-type'], a.kopf['x-content-type-options']], [200, 'image/jpeg', 'nosniff']);
  assert.equal(await status(bild(room), { headers: { origin: 'https://example.com' } }), 403);
  for (const r of ['../stand', '..', '', 'x/../' + room]) assert.equal(await status(bild(r)), 404, r);
  fs.mkdirSync(join(ordner, 'meine-quellen'), { recursive: true });
  fs.writeFileSync(join(ordner, 'meine-quellen', 'diary.txt'), 'secret');
  for (const weg of ['/meine-quellen/diary.txt', '/../meine-quellen/diary.txt', '/%2e%2e/meine-quellen/diary.txt'])
    assert.notEqual(await status(weg), 200, weg);
});
test('no script is loaded from elsewhere', () => {
  const alle = (d) =>
    fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? alle(join(d, e.name)) : [join(d, e.name)]));
  for (const f of [...alle(join(HIER, 'public/kern')), join(HIER, 'public/index.html')])
    assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /(\bfrom|\bimport)\s*\(?\s*['"`]https?:|<script[^>]+src=/, f);
});
