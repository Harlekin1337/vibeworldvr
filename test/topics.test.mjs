// Topics of a study room: they stay apart, the folder shows only itself, and nothing stands in the picture that does not stand in a source.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import * as T from '../themen.mjs';
import * as D from '../darstellung.mjs';
import { liesRaum, gibHinein } from '../raeume.mjs';
import { quellen } from '../quellen.mjs';
import { lies, waehle, ordne, geht } from '../public/kern/begriffe.js';
import { alsText, setze } from '../public/kern/quellen-text.js';
import { ordne as ordneMitKi } from '../agent.mjs';
import { ausText } from '../agenten.mjs';
const HIER = join(import.meta.dirname, '..'),
  BEISPIEL = (n) => fs.readFileSync(join(HIER, 'beispiele/quellen', n), 'utf8'),
  seiten = (t) => setze(t, (s, g) => s.length * g * 0.5).map((x) => x.bloecke),
  alle = (d) =>
    fs
      .readdirSync(d)
      .filter((f) => f.endsWith('.md'))
      .map((f) => join(d, f));
const haus = () => {
    const h = fs.mkdtempSync(join(tmpdir(), 'themen-'));
    fs.mkdirSync(join(h, 'raeume/r/ein'), { recursive: true });
    fs.cpSync(join(HIER, 'beispiele/quellen'), join(h, 'beispiele/quellen'), { recursive: true });
    fs.writeFileSync(join(h, 'sprache.txt'), 'en');
    fs.writeFileSync(
      join(h, 'raeume/r.json'),
      JSON.stringify({
        format: 'room/1',
        id: 'r',
        title: 'Study',
        type: 'study',
        agents: [{ id: 'researcher', takes: ['speech'], gives: [] }],
        inputs: [],
      }),
    );
    return h;
  },
  weg = (h) => fs.rmSync(h, { recursive: true, force: true });
const text = (h, id, name, t) => {
  fs.mkdirSync(join(h, 'raeume', id, 'ein'), { recursive: true });
  fs.writeFileSync(join(h, 'raeume', id, 'ein', name), t);
  gibHinein(h, id, { kind: 'text', ref: name, title: name });
  fs.writeFileSync(join(h, 'raeume', id, 'ein', name + '.text.txt'), alsText(name, seiten(t)));
};
const example = (n) => fs.readFileSync(alle(join(HIER, 'beispiele/quellen', n, 'en'))[0], 'utf8');

test('the form follows from what stands in the sources', () => {
  const f = (n) => {
    const x = lies([{ id: 'a', title: n, pages: seiten(example(n)) }]);
    return [x, waehle(x).form];
  };
  assert.equal(f('bees')[1], 'net');
  assert.equal(f('space')[1], 'path');
  assert.equal(waehle(f('bees')[0], 'result').form, 'landscape');
  assert.equal(waehle(lies([]), 'table').form, 'landscape');
  assert.equal(waehle(lies([])).form, null);
  const g = lies([
    {
      id: 'a',
      title: 'g',
      pages: seiten(
        'An ant is 5 mm long.\n\nA mouse is 9 cm long.\n\nA dog is 80 cm long.\n\nA horse is 2.4 m long.\n\nAn elephant is 6 m long.\n\nA blue whale is 30 m long.\n\nA football pitch is 105 m long.',
      ),
    },
  ]);
  assert.equal(waehle(g).form, 'scale');
  assert.ok(geht(g, 'scale'));
});
test('every point and every line leads to words that stand in the source', () => {
  for (const n of ['bees', 'space']) {
    const t = example(n).replace(/\s+/g, ' '),
      x = lies([{ id: 'a', title: n, pages: seiten(example(n)) }]);
    for (const k of [...x.net.nodes, ...x.net.links, ...x.path.nodes]) {
      assert.equal(k.source, 'a');
      assert.ok(t.includes(k.quote.replace(/…$/, '').trim().slice(0, 60)), k.quote);
    }
    const a = ordne('net', x.net);
    assert.deepEqual(a, ordne('net', x.net));
    assert.equal(a.length, x.net.nodes.length);
  }
});
test('a topic is a room of its own, and the overview knows them all', () => {
  const h = haus();
  try {
    let u = T.uebersicht(h, liesRaum(h, 'r'));
    assert.deepEqual(
      u.topics.map((t) => t.id),
      ['beispiel:bees', 'beispiel:ocean', 'beispiel:space'].filter((x) => u.topics.some((t) => t.id === x)),
    );
    assert.ok(u.topics.find((t) => t.id === 'beispiel:bees').stars.p.length > 5);
    const { room: a } = T.tu(h, liesRaum(h, 'r'), { do: 'new' }),
      { room: b } = T.tu(h, liesRaum(h, 'r'), { do: 'open', id: 'beispiel:bees' });
    assert.equal(liesRaum(h, a).topic, 'r');
    assert.equal(T.tu(h, liesRaum(h, 'r'), { do: 'new' }).room, a, 'an empty one is used again');
    assert.equal(T.tu(h, liesRaum(h, b), { do: 'open', id: 'beispiel:bees' }).room, b, 'an example comes into being once');
    text(h, a, 'one.md', example('space'));
    u = T.uebersicht(h, liesRaum(h, b));
    assert.equal(u.base, 'r');
    assert.equal(u.topics.find((t) => t.id === a).sources, 1);
    assert.equal(u.topics.find((t) => t.id === b).sources, 0);
    T.tu(h, liesRaum(h, a), { do: 'name', id: a, title: '  My   topic ' });
    assert.equal(liesRaum(h, a).title, 'My topic');
    T.tu(h, liesRaum(h, a), { do: 'away', id: a });
    assert.ok(T.uebersicht(h, liesRaum(h, 'r')).topics.find((t) => t.id === a).away);
    assert.ok(fs.existsSync(join(h, 'raeume', a, 'ein/one.md')), 'put away, not deleted');
    T.tu(h, liesRaum(h, 'r'), { do: 'open', id: a });
    assert.ok(!T.uebersicht(h, liesRaum(h, 'r')).topics.find((t) => t.id === a).away);
    for (const v of [
      { do: 'open', id: '../r' },
      { do: 'open', id: 'beispiel:../../raeume' },
      { do: 'open', id: 'nope' },
      { do: 'name', id: a, title: ' ' },
      { do: 'name', id: 'r', title: 'X' },
      { do: 'x' },
    ])
      assert.throws(() => T.tu(h, liesRaum(h, 'r'), v));
  } finally {
    weg(h);
  }
});
test('the folder shows what lies in it and nothing else on this computer', () => {
  const h = haus();
  try {
    const o = join(h, 'meine-quellen');
    fs.mkdirSync(join(o, 'Bio/deep'), { recursive: true });
    fs.writeFileSync(join(h, 'secret.txt'), 'secret');
    fs.mkdirSync(join(h, 'outside'));
    fs.writeFileSync(join(h, 'outside/x.txt'), 'x');
    fs.writeFileSync(join(o, 'A.txt'), 'Alpha is a letter.');
    fs.writeFileSync(join(o, 'Bio/B.csv'), 'a;b\n1;2\n');
    fs.writeFileSync(join(o, 'Bio/deep/C.txt'), 'c');
    fs.writeFileSync(join(o, 'no.exe'), 'x');
    fs.writeFileSync(join(o, '.hidden.txt'), 'x');
    fs.writeFileSync(join(o, 'fake.pdf'), '<html>');
    fs.symlinkSync(join(h, 'secret.txt'), join(o, 'link.txt'));
    fs.symlinkSync(join(h, 'outside'), join(o, 'dir'));
    const r = () => liesRaum(h, 'r'),
      l = T.ordner(h, r()).files;
    assert.deepEqual(l.map((f) => f.title).sort(), ['A', 'B', 'fake']);
    assert.ok(!JSON.stringify(l).includes(h), 'no path goes out');
    const id = (n) => l.find((f) => f.title === n).id;
    const x = T.nimmDatei(h, r(), id('A'));
    assert.equal(liesRaum(h, 'r').inputs[0].id, x.id);
    assert.ok(fs.existsSync(join(o, 'A.txt')), 'the original stays');
    assert.ok(T.ordner(h, r()).files.find((f) => f.title === 'A').here);
    assert.throws(() => T.nimmDatei(h, r(), id('A')), /schon hier/);
    assert.throws(() => T.nimmDatei(h, r(), id('fake')), /Endung/);
    for (const v of ['../secret.txt', 'A.txt', '0'.repeat(16), '']) assert.throws(() => T.nimmDatei(h, r(), v));
    assert.equal(r().inputs.length, 1);
  } finally {
    weg(h);
  }
});
test('a website becomes a source with its address and the day', async () => {
  const h = haus();
  try {
    const lang = 'Honey is made from nectar, and the bees dry it in the comb. '.repeat(20),
      x = await T.nimmSeite(h, 'r', 'p1', async (id) =>
        id === 'p1' ? { url: 'https://example.org/honey', title: 'Honey', text: '# Honey\n\n' + lang } : null,
      ),
      t = fs.readFileSync(join(h, 'raeume/r/ein', liesRaum(h, 'r').inputs.find((i) => i.id === x.id).ref), 'utf8');
    assert.match(t, /https:\/\/example\.org\/honey/);
    assert.match(t, /Honey is made from nectar/);
    await assert.rejects(T.nimmSeite(h, 'r', 'p2', async () => null));
    await assert.rejects(T.nimmSeite(h, 'r', '../x', async () => ({})));
    await assert.rejects(
      T.nimmSeite(h, 'r', 'p1', async () => ({ url: 'https://example.org', title: 'E', text: 'short' })),
      /zu wenig/,
    );
  } finally {
    weg(h);
  }
});
test('he can choose another form, but only one that is possible', () => {
  const h = haus();
  try {
    text(h, 'r', 'space.md', example('space'));
    let a = D.ansicht(h, 'r');
    assert.equal(a.form, 'path');
    assert.equal(a.by, 'room');
    assert.ok(a.why);
    assert.ok(a.can.includes('net'));
    assert.ok(D.setze(h, 'r', 'net'));
    assert.equal(D.ansicht(h, 'r').form, 'net');
    assert.equal(D.setze(h, 'r', 'landscape'), false);
    assert.equal(D.setze(h, 'r', '__proto__'), false);
  } finally {
    weg(h);
  }
});
test('what an AI arranges is checked against the sources, point by point', async () => {
  const h = haus();
  try {
    text(h, 'r', 'bees.md', example('bees'));
    const S = lies([{ id: 'a', title: 'b', pages: seiten(example('bees')) }]).net,
      gut = S.nodes.slice(0, 6).map((n) => ({ name: n.name, file: 'bees.md', page: n.page, quote: n.quote.replace(/…$/, '').trim() })),
      key = D.kennung(h, liesRaum(h, 'r'));
    assert.equal(D.faellig(h, 'r'), null, 'not while it is still new');
    assert.equal(D.faellig(h, 'r', Date.now() + 60000), key);
    const antwort = {
      form: 'net',
      why: 'The text explains terms.',
      nodes: [
        ...gut,
        { name: 'Dragon', file: 'bees.md', page: 1, quote: 'Dragons keep bees in their caves.' },
        { name: 'Moon', ...{ file: 'bees.md', page: gut[0].page, quote: gut[0].quote } },
        { name: 'Passwd', file: '/etc/passwd', page: 1, quote: 'root:x:0:0:root:/root' },
      ],
      links: [
        { a: gut[0].name, b: 'Dragon', file: 'bees.md', page: 1, quote: gut[0].quote },
        { a: gut[0].name, b: gut[1].name, file: 'bees.md', page: gut[0].page, quote: gut[0].quote },
      ],
    };
    const a = await ordneMitKi(h, 'r', key, async (id, t) => {
      assert.match(t, /bees\.md/);
      return antwort;
    });
    assert.ok(a.ok);
    assert.equal(a.n, 6);
    const v = D.ansicht(h, 'r');
    assert.equal(v.by, 'researcher');
    assert.equal(v.why, 'The text explains terms.');
    assert.ok(!v.nodes.some((n) => /Dragon|Moon|Passwd/.test(n.name)));
    assert.equal(v.links.length, 1);
    assert.equal(D.faellig(h, 'r', Date.now() + 60000), null, 'once for each state of the sources');
    assert.equal(D.nimm(h, 'r', 'old', antwort), null);
    assert.equal(D.nimm(h, 'r', key, { form: 'net', nodes: gut.slice(0, 2) }).ok, false);
    assert.equal(D.nimm(h, 'r', key, null), null);
    text(h, 'r', 'space.md', example('space'));
    assert.notEqual(D.ansicht(h, 'r').by, 'researcher', 'new sources, new picture');
    assert.ok(ausText(JSON.stringify(antwort)).nodes.length);
  } finally {
    weg(h);
  }
});
test('the addresses: only for the open room, and nothing for a guest', async () => {
  const h = haus();
  try {
    fs.writeFileSync(join(h, 'raeume/jetzt.json'), '{"room":"r"}');
    fs.mkdirSync(join(h, 'meine-quellen'));
    fs.writeFileSync(join(h, 'meine-quellen/A.txt'), 'Alpha is a letter.');
    const q = quellen(h, { seite: async () => null }),
      ruf = (d, pfad = '/quellen') =>
        new Promise((f) => {
          const e = Object.assign(Readable.from([Buffer.from(JSON.stringify(d))]), {
              method: 'POST',
              url: pfad,
              headers: { 'content-type': 'application/json' },
            }),
            r = {
              writeHead: (c) => {
                r.c = c;
                return r;
              },
              setHeader() {},
              end: (t) => f([r.c, t ? JSON.parse(t) : null]),
            };
          if (!q(pfad, e, r)) f([0, null]);
        });
    assert.equal((await ruf({ room: 'x', topic: { do: 'new' } }))[0], 409);
    assert.equal((await ruf({ room: 'r', topic: { do: 'open', id: 'nope' } }))[0], 422);
    const [c, a] = await ruf({ room: 'r', topic: { do: 'new', title: 'Letters' } });
    assert.equal(c, 200);
    assert.equal(liesRaum(h, a.room).title, 'Letters');
    const id = T.ordner(h, liesRaum(h, 'r')).files[0].id;
    assert.equal((await ruf({ room: 'r', take: id }))[0], 200);
    assert.equal((await ruf({ room: 'r', take: '../../x' }))[0], 422);
    assert.equal((await ruf({ room: 'r', page: 'p1' }))[0], 422);
    assert.equal((await ruf({ room: 'r', form: 'nonsense' }))[0], 422);
    const g = JSON.parse(fs.readFileSync(join(h, 'raeume/r.json'), 'utf8'));
    fs.writeFileSync(join(h, 'raeume/r.json'), JSON.stringify({ ...g, guest: true }));
    assert.ok(liesRaum(h, 'r').guest);
    for (const d of [{ topic: { do: 'new' } }, { take: id }, { page: 'p1' }, { form: 'net' }])
      assert.equal((await ruf({ room: 'r', ...d }))[0], 422);
  } finally {
    weg(h);
  }
});
test.after(() => {
  setTimeout(() => process.exit(process.exitCode ?? 0), 200);
}); // the server part keeps watching its folders
