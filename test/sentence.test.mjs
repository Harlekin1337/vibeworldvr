import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { deute, leer } from '../szene-daten.mjs';
const arten = (t) =>
  deute(t, leer())
    .ops.map((o) => o.kind)
    .sort();
// the pure parts of the two browser files, without a browser: the lines are taken from the files themselves
const aus = (datei, namen) => {
  const t = fs.readFileSync(new URL('../public/kern/' + datei, import.meta.url), 'utf8'),
    z = [...t.matchAll(/^export (const [\s\S]*?;)(?=\r?\n(?![\s)}\]])|\s*$)/gm)].map((x) => x[1]).join('\n');
  return new Function('klemm', `${z}\nreturn { ${namen} };`)((x, a = 0, b = 1) => Math.max(a, Math.min(b, x)));
};

test('the first sentences somebody says name what they need', () => {
  assert.deepEqual(arten('Ein Bergsee im Mondschein'), ['moon', 'mountains', 'water']);
  assert.deepEqual(arten('A mountain lake in the moonlight'), ['moon', 'mountains', 'water']);
  assert.deepEqual(arten('Ein See im Mondlicht mit Bergen'), ['moon', 'mountains', 'water']);
  assert.deepEqual(arten('Ein kleiner Garten, in dem ich abends lesen kann'), ['flowers', 'trees']);
  assert.equal(deute('Build me a landscape').land, true);
});
test('the guide goes on only when something has really happened, and ends at once when he wants it', () => {
  const { weiter, vorschlag, AENDERN } = aus('einstieg.js', 'weiter, vorschlag, AENDERN');
  let s = 'sagen';
  assert.equal(weiter(s, 'fertig'), 'sagen');
  for (const [e, n] of [
    ['gesagt', 'waechst'],
    ['fertig', 'aendern'],
    ['gesagt', 'wandelt'],
    ['stumm', 'aendern'],
    ['gesagt', 'wandelt'],
    ['fertig', 'schluss'],
    ['zeit', 'aus'],
  ])
    assert.equal((s = weiter(s, e)), n);
  for (const x of ['sagen', 'waechst', 'aendern', 'wandelt', 'schluss']) assert.equal(weiter(x, 'ende'), 'aus');
  assert.equal(vorschlag([]), 'Lass es schneien');
  assert.notEqual(vorschlag(['snow']), 'Lass es schneien');
  for (const [k, satz] of AENDERN) assert.deepEqual(arten(satz), [k], satz); /* every example works without an AI */
});
test('one state at a time: hearing before growing, done only after something has grown', () => {
  const { lageAus, LESEZEIT } = aus('satz.js', 'lageAus, LESEZEIT');
  assert.equal(lageAus({ hoert: true, baut: true }), 'hoert');
  assert.equal(lageAus({ baut: true, warBau: true }), 'baut');
  assert.equal(lageAus({ warBau: true }), 'fertig');
  assert.equal(lageAus({}), 'nichts');
  assert.ok(LESEZEIT('Ein See') < LESEZEIT('Ein See mit Bergen, Mond und Nordlichtern') && LESEZEIT('x'.repeat(900)) <= 2.6);
});
test('the examples exist in both languages and mean the same', async () => {
  const { worte } = await import('../public/kern/sprachen/en.js');
  for (const s of ['Ein Bergsee im Mondschein', 'Lass es schneien', 'Lass Glühwürmchen fliegen', 'Zeig mir die Sterne'])
    assert.deepEqual(arten(worte[s]), arten(s), s);
});
