// The words of a source: paragraphs from the loose pieces of a PDF, plain text on pages, and above all that a quotation only counts when it really stands there.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bloecke, setze, tabelle, finde, alsText, ausText } from '../public/kern/quellen-text.js';
import { merke, zuSatz, belege, mitAntworten, lies, weg, TEXT } from '../stellen.mjs';
import { schreib } from '../gespraech.mjs';
const zeile = (str, x, y, w, h = 10) => ({ str, width: w, height: h, transform: [h, 0, 0, h, x, y] });

test('two columns stay two columns, a word cut at the end of a line is one word again', () => {
  const l = bloecke(
    [
      zeile('The left column be-', 50, 700, 200),
      zeile('The right column', 320, 700, 180),
      zeile('gins here and goes on', 50, 688, 200),
      zeile('stands beside it', 320, 688, 180),
    ],
    600,
    800,
  );
  assert.deepEqual(
    l.map((b) => b.text),
    ['The left column begins here and goes on', 'The right column stands beside it'],
  );
  for (const b of l) assert.ok(b.box.every((v) => v >= 0 && v <= 1));
  assert.ok(l[0].box[0] + l[0].box[2] < l[1].box[0]);
});
test('a heading is a paragraph of its own', () => {
  assert.equal(
    bloecke(
      [zeile('Heading', 50, 700, 90, 18), zeile('Text below it goes on', 50, 684, 200), zeile('for a second line', 50, 672, 160)],
      600,
      800,
    ).length,
    2,
  );
});
test('plain text is set on pages, nothing gets lost', () => {
  const t =
      '# Title\n\n' +
      Array.from({ length: 60 }, (_, i) => `Paragraph ${i} with **some** words that fill a line or two of the page.`).join('\n\n'),
    s = setze(t, (x, g) => x.length * g * 0.5);
  assert.ok(s.length > 1);
  const w = s.flatMap((p) => p.bloecke.map((b) => b.text));
  assert.equal(w[0], 'Title');
  assert.equal(
    w.slice(1).join(' '),
    Array.from({ length: 60 }, (_, i) => `Paragraph ${i} with some words that fill a line or two of the page.`).join(' '),
  );
  for (const p of s) for (const b of p.bloecke) assert.ok(b.box[1] + b.box[3] <= 1);
});
test('tables with semicolons, quotes and commas', () => {
  assert.deepEqual(tabelle('a;b\n"x;1";2'), [
    ['a', 'b'],
    ['x;1', '2'],
  ]);
  assert.deepEqual(tabelle('a,b\n"say ""hi""",2')[1], ['say "hi"', '2']);
});
test('a quotation counts only when the words stand there', () => {
  const l = [{ text: 'The floor drops to 5,600 m below sea level.' }, { text: 'It rises again near Af-' }, { text: 'rica, slowly.' }];
  assert.equal(finde(l, '“The floor drops to 5,600 m”'), 0);
  assert.equal(finde(l, 'floor drops … sea level'), 0);
  assert.equal(finde(l, 'near Africa, slowly'), 1);
  assert.equal(finde(l, 'The floor drops to 6,500 m'), -1);
  assert.equal(finde(l, 'floor'), -1);
  assert.equal(finde(l, ''), -1);
  assert.equal(finde(l, '… …'), -1);
});
test('the text for an AI can be read back page by page', () => {
  const s = [[{ text: 'one' }, { text: 'two' }], [], [{ text: 'three' }]];
  assert.deepEqual(ausText(alsText('T', s)), s);
});
test('a question keeps its place, the answer finds back to it, and a false proof is not shown', () => {
  const h = fs.mkdtempSync(join(tmpdir(), 'quellen-')),
    r = { id: 'r', inputs: [{ id: 'e1', ref: 'a.pdf', title: 'a.pdf', kind: 'document' }] };
  try {
    fs.mkdirSync(join(h, 'raeume/r/ein'), { recursive: true });
    fs.writeFileSync(
      join(h, 'raeume/r/ein/a.pdf' + TEXT),
      alsText('a', [
        [{ text: 'First page of it.' }],
        [{ text: 'Before this.' }, { text: 'Cells are counted, not areas.' }, { text: 'After that.' }],
      ]),
    );
    const f = schreib(h, 'r', { by: 'visitor', to: 'researcher', text: 'Why?' });
    merke(h, r, { source: 'e1', page: 2, box: [0, 0, 1, 1], text: 'Cells are counted, not areas.' }, { ask: { nr: f.nr, text: 'Why?' } });
    const w = zuSatz(h, r, f.nr);
    assert.deepEqual([w.file, w.page, w.before, w.after], ['a.pdf', 2, 'Before this.', 'After that.']);
    schreib(h, 'r', { by: 'researcher', auf: f.nr, text: 'Because.' });
    assert.equal(mitAntworten(h, 'r').places[0].asks[0].a, 'Because.');
    const b = belege(h, r, 'researcher', [
      { file: 'a.pdf', page: 1, quote: 'counted, not areas' },
      { file: 'a.pdf', page: 2, quote: 'areas are counted' },
      { file: '../../x', page: 1, quote: 'First page of it' },
    ]);
    assert.equal(b.found.length, 1);
    assert.equal(b.found[0].page, 2);
    assert.equal(b.missing, 2);
    assert.equal(merke(h, r, { source: 'e9', page: 1, text: 'x' }), null);
    assert.ok(weg(h, 'r', 's1'));
    assert.equal(lies(h, 'r').places.length, 1);
  } finally {
    fs.rmSync(h, { recursive: true, force: true });
  }
});

test('an answer brings its proof into the room, and a wrong proof never keeps the answer back', async () => {
  const { antworte } = await import('../agent.mjs'),
    hier = fs.mkdtempSync(join(tmpdir(), 'vibe-')),
    id = 'probe',
    ein = join(hier, 'raeume', id, 'ein');
  fs.mkdirSync(ein, { recursive: true });
  fs.writeFileSync(
    join(hier, 'raeume', id + '.json'),
    JSON.stringify({
      format: 'room/1',
      id,
      title: 'Probe',
      type: 'study',
      agents: [{ id: 'researcher', takes: ['speech'], gives: [] }],
      inputs: [{ id: 'e1', kind: 'text', ref: 'a.md', title: 'a.md' }],
    }),
  );
  fs.writeFileSync(join(ein, 'a.md' + TEXT), alsText('a', [[{ text: 'Cells are counted, not areas.' }]]));
  const gesagt = [],
    sag = async (t) => {
      gesagt.push(t);
    },
    rede = (evidence) => antworte(hier, id, 'researcher', 'Frage', async () => ({ answer: 'Zwei Sätze.', evidence }), sag);
  try {
    await rede([{ file: 'a.md', page: 1, quote: 'counted, not areas' }]);
    assert.deepEqual(
      lies(hier, id).places.map((p) => [p.source, p.page]),
      [['e1', 1]],
    );
    for (const falsch of [[{ file: 'a.md', page: 1, quote: 'das steht nirgends in der Quelle' }], 'x', null, [null, 7]]) await rede(falsch);
    assert.equal(gesagt.length, 5);
    assert.equal(lies(hier, id).places.length, 1);
  } finally {
    fs.rmSync(hier, { recursive: true, force: true });
  }
});
