import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { setze, steht, STUFEN } from '../umgebung.mjs';
import { check } from '../public/kern/landschaft-daten.js';
const neu = () => fs.mkdtempSync(join(tmpdir(), 'umgebung-'));
test('a surrounding grows stage by stage and belongs to one room', async () => {
  const h = neu(),
    l = [];
  assert.equal(steht(h, 'a'), null);
  await setze(h, 'a', 'empty');
  assert.deepEqual(steht(h, 'a'), []);
  await setze(h, 'a', 'grass');
  await setze(h, 'a', 'boden');
  assert.deepEqual(steht(h, 'a'), ['ground', 'grass']);
  await setze(h, 'a', 'no-grass');
  assert.deepEqual(steht(h, 'a'), ['ground']);
  assert.equal(steht(h, 'b'), null);
  await setze(h, 'a', 'all', { takt: 0, sage: (x) => l.push(x) });
  assert.equal(l.length, STUFEN.length);
  assert.deepEqual(steht(h, 'a'), STUFEN);
});
test('the server accepts what is written, and odd names stay inside the folder', async () => {
  const h = neu();
  await setze(h, '../../x', 'ground');
  const f = fs.readdirSync(join(h, 'landschaft')).filter((x) => x.startsWith('umgebung-'));
  assert.equal(f.length, 1);
  const d = JSON.parse(fs.readFileSync(join(h, 'landschaft', f[0]), 'utf8'));
  check(d);
  assert.equal(d.world.ground, true);
  await assert.rejects(setze(h, 'a', 'jungle'), /There is no/);
  await setze(h, '../../x', 'off');
  assert.equal(steht(h, '../../x'), null);
});
