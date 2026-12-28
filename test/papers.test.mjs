// Looking for studies, against a small server on this computer that answers the way OpenAlex describes its answers. The real service is never asked here.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
const words = (t) => {
    const d = {};
    t.split(' ').forEach((w, i) => (d[w] ??= []).push(i));
    return d;
  },
  LANG = 'The overturning circulation of the Atlantic carries warm water to the north, and the models here ask when it could weaken.';
const werk = (n, mehr = {}) => ({
  id: 'https://openalex.org/W100' + n,
  doi: `https://doi.org/10.1000/x${n}`,
  display_name: `Study <i>number</i> ${n}`,
  authorships: ['Ada Example', 'Ben Sample', 'Cy Third'].map((display_name) => ({ author: { display_name } })),
  publication_year: 2020 + n,
  primary_location: { source: { display_name: 'Journal of Tests' } },
  best_oa_location: null,
  abstract_inverted_index: words(LANG),
  cited_by_count: n,
  is_retracted: false,
  ...mehr,
});
let antwort = () => [200, { results: [] }];
const gefragt = [],
  amt = http.createServer((q, r) => {
    gefragt.push({ url: q.url, auth: q.headers.authorization ?? null, agent: q.headers['user-agent'] });
    if (q.url === '/a.pdf') {
      r.writeHead(302, { location: '/b.pdf' });
      return r.end();
    }
    if (q.url === '/b.pdf') return r.end('%PDF-1.4\nprobe');
    if (q.url === '/html') return r.end('<html>');
    const [c, d] = antwort(q);
    r.writeHead(c, { 'content-type': 'application/json' });
    r.end(JSON.stringify(d));
  });
amt.listen(0, '127.0.0.1');
await once(amt, 'listening');
const HAUS = `http://127.0.0.1:${amt.address().port}`;
process.env.OPENALEX_PROBE = HAUS;
const P = await import('../papiere.mjs'),
  { liesRaum } = await import('../raeume.mjs'),
  { merke } = await import('../stellen.mjs'),
  { schreib } = await import('../gespraech.mjs');
test.after(() => amt.close());
const haus = () => {
    const h = fs.mkdtempSync(join(tmpdir(), 'papiere-'));
    fs.mkdirSync(join(h, 'raeume/r/ein'), { recursive: true });
    fs.writeFileSync(join(h, 'sprache.txt'), 'en');
    fs.writeFileSync(
      join(h, 'raeume/r.json'),
      JSON.stringify({
        format: 'room/1',
        id: 'r',
        title: 'R',
        type: 'study',
        wants: { in: ['text', 'document'] },
        agents: [{ id: 'researcher', takes: ['speech'], gives: [] }],
        inputs: [],
      }),
    );
    return h;
  },
  weg = (h) => fs.rmSync(h, { recursive: true, force: true });

test('an abstract is put back together, markup and withdrawn papers stay out', () => {
  assert.equal(P.abstrakt({ world: [1], hello: [0], x: 'no', y: [-1, 1e9] }), 'hello world');
  assert.equal(P.abstrakt(null), '');
  const s = P.studie(werk(1));
  assert.equal(s.title, 'Study number 1');
  assert.equal(s.text, LANG);
  assert.equal(P.zeile(s, true), 'Example u. a., 2021');
  assert.equal(P.studie(werk(1, { is_retracted: true })), null);
  assert.equal(P.studie(werk(1, { abstract_inverted_index: null })), null);
  for (const x of [
    null,
    7,
    {},
    { id: 'W1' },
    werk(1, { authorships: null, primary_location: null, publication_year: null, doi: 'javascript:1' }),
  ])
    assert.doesNotThrow(() => P.studie(x));
  assert.match(P.alsBlatt(s, false), /only the abstract/);
});
test('finds become sources, a new search clears away only what nobody used', async () => {
  const h = haus();
  try {
    antwort = () => [200, { results: [werk(1), werk(2), werk(2), werk(3)] }];
    assert.deepEqual(await P.suche(h, 'r', 'atlantic* overturning'), { q: 'atlantic overturning', state: 'done', n: 3 });
    const q = new URL(gefragt.at(-1).url, HAUS).searchParams;
    assert.equal(q.get('search'), 'atlantic overturning');
    assert.equal(gefragt.at(-1).auth, null);
    assert.equal(gefragt.at(-1).agent, 'VibeWorldVR');
    const i = liesRaum(h, 'r').inputs;
    assert.deepEqual(
      i.map((x) => x.ref),
      ['studie-w1001.md', 'studie-w1002.md', 'studie-w1003.md'],
    );
    merke(h, liesRaum(h, 'r'), { source: i[0].id, page: 1, text: 'when it could weaken' });
    assert.ok(P.behalte(h, 'r', i[1].id));
    antwort = () => [200, { results: [werk(4)] }];
    await P.suche(h, 'r', 'something else');
    assert.deepEqual(
      liesRaum(h, 'r').inputs.map((x) => x.ref),
      ['studie-w1001.md', 'studie-w1002.md', 'studie-w1004.md'],
    );
    assert.ok(!fs.existsSync(join(h, 'raeume/r/ein/studie-w1003.md')));
    assert.ok(!P.stand(h, 'r').hits['studie-w1003.md']);
    antwort = () => [200, { results: [] }];
    assert.equal((await P.suche(h, 'r', 'nothing there')).state, 'none');
    assert.equal(liesRaum(h, 'r').inputs.length, 3);
  } finally {
    weg(h);
  }
});
test('every refusal has a name, and a filter that is not known is left out', async () => {
  const h = haus();
  try {
    for (const [c, was] of [
      [401, 'key'],
      [403, 'key'],
      [429, 'limit'],
      [500, 'broken'],
    ]) {
      antwort = () => [c, {}];
      assert.equal((await P.suche(h, 'r', 'sleep memory')).state, was);
    }
    antwort = () => [200, 'x'];
    assert.equal((await P.suche(h, 'r', 'sleep memory')).state, 'none');
    antwort = (q) => (/filter=/.test(q.url) ? [400, {}] : [200, { results: [werk(5), werk(6, { is_retracted: true })] }]);
    assert.equal((await P.suche(h, 'r', 'sleep memory')).n, 1);
    await assert.rejects(P.suche(h, 'r', ' '));
    await assert.rejects(P.suche(h, 'nowhere', 'sleep'));
  } finally {
    weg(h);
  }
});
test('the key goes to OpenAlex and into its own file, nowhere else', async () => {
  const h = haus(),
    K = 'geheim-1234567890';
  try {
    antwort = () => [401, {}];
    assert.equal(await P.setzeSchluessel(h, K), 'key');
    assert.equal(P.schluessel(h), null);
    assert.equal(await P.setzeSchluessel(h, 'x y'), 'form');
    antwort = () => [200, { results: [werk(7)] }];
    assert.equal(await P.setzeSchluessel(h, K), 'good');
    await P.suche(h, 'r', 'sleep memory');
    assert.equal(gefragt.at(-1).auth, 'Bearer ' + K);
    assert.ok(gefragt.every((x) => !x.url.includes(K)));
    const alle = (d) =>
      fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? alle(join(d, f.name)) : [join(d, f.name)]));
    assert.deepEqual(
      alle(h).filter((f) => fs.readFileSync(f, 'utf8').includes(K)),
      [join(h, 'openalex-schluessel.txt')],
    );
    P.ohneSchluessel(h);
    assert.equal(P.schluessel(h), null);
  } finally {
    weg(h);
  }
});
test('a full text comes in only when it is a PDF, and never from the network at home', async () => {
  const h = haus();
  try {
    antwort = () => [
      200,
      {
        results: [werk(1, { best_oa_location: { pdf_url: HAUS + '/a.pdf' } }), werk(2, { best_oa_location: { pdf_url: HAUS + '/html' } })],
      },
    ];
    await P.suche(h, 'r', 'sleep memory');
    const [a, b] = liesRaum(h, 'r').inputs,
      x = await P.volltext(h, 'r', a.id);
    assert.match(x.ref, /^study-number-1-w1001\.pdf$/);
    assert.equal(x.kind, 'document');
    assert.ok(!liesRaum(h, 'r').inputs.some((i) => i.id === a.id));
    assert.equal(await P.volltext(h, 'r', b.id), null);
    assert.equal(P.stand(h, 'r').hits[b.ref].fetch, 'failed');
    for (const [adr, gut] of [
      ['8.8.8.8', true],
      ['10.0.0.1', false],
      ['127.0.0.1', false],
      ['192.168.178.1', false],
      ['169.254.169.254', false],
      ['::1', false],
      ['::ffff:10.0.0.1', false],
      ['fd00::1', false],
      ['2a00:1450::1', true],
    ])
      assert.equal(P.draussen(adr), gut, adr);
  } finally {
    weg(h);
  }
});
test('an AI may search only after the person asked for it', () => {
  const h = haus();
  try {
    assert.equal(P.gebeten(h, 'r', 'researcher'), false);
    schreib(h, 'r', { by: 'visitor', to: 'researcher', text: 'Was steht hier?' });
    assert.equal(P.gebeten(h, 'r', 'researcher'), false);
    schreib(h, 'r', { by: 'visitor', to: 'researcher', text: 'Such mir Studien dazu' });
    assert.equal(P.gebeten(h, 'r', 'researcher'), true);
  } finally {
    weg(h);
  }
});
test('sentences that ask for studies', async () => {
  const de = await import('../public/kern/sprachen/de.js'),
    en = await import('../public/kern/sprachen/en.js'),
    f = (m) =>
      Object.values(m)
        .map((x) => x?.studien ?? x?.saetze?.studien ?? x?.SAETZE?.studien)
        .find(Boolean);
  for (const [s, t] of [
    ['Such mir Studien zu Schlaf und Gedächtnis', 'Schlaf und Gedächtnis'],
    ['Finde Paper über Wale', 'Wale'],
    ['Gibt es Studien zur Atlantikströmung', 'Atlantikströmung'],
    ['Such mir Studien dazu', 'dazu'],
  ])
    assert.equal(f(de).exec(s)?.[1], t);
  assert.equal(f(de).exec('Such nach Walen'), null);
  assert.equal(f(en).exec('Find me some studies on sleep')?.[1], 'sleep');
});
