// What gives a room its name, and what does not
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import * as r from '../raeume.mjs';
import { saetze } from '../gespraech.mjs';
const neu = () => {
  const h = fs.mkdtempSync(join(os.tmpdir(), 'vw-'));
  fs.writeFileSync(join(h, 'sprache.txt'), 'de');
  const x = r.neuerRaum(h, {});
  r.betritt(h, x.id);
  return [h, x.id];
};
test('a word that only answers names no room, but it is still heard', () => {
  for (const s of [
    'Das genügt mir.',
    'That is enough for me.',
    "That's enough for me",
    'Nächste Frage, bitte.',
    'Next question, please.',
    'Danke',
    'Ja',
    'Weiter',
    'Okay, fertig',
    'Genug für heute',
  ]) {
    const [h, id] = neu(),
      vor = r.liesRaum(h, id);
    r.frage(h, id, s);
    const n = r.liesRaum(h, id);
    assert.equal(n.unnamed, true, s);
    assert.equal(n.title, vor.title, s);
    assert.equal(saetze(h, id).at(-1).text.replace('.', ''), s.replace('.', ''), s);
  }
});
test('the next real sentence names it', () => {
  const [h, id] = neu();
  r.frage(h, id, 'Das genügt mir.');
  r.frage(h, id, 'Es geht um Bienen, die Wege bauen');
  const n = r.liesRaum(h, id);
  assert.ok(!n.unnamed);
  assert.match(n.title, /Bienen/);
});
test('a sentence with content still names the room', () => {
  for (const s of ['Schach', 'Ein Wald', 'Weiter geht es mit dem Roman', 'Danke für nichts, ein Theaterstück', 'Eine Frage der Ehre']) {
    const [h, id] = neu();
    r.frage(h, id, s);
    assert.ok(!r.liesRaum(h, id).unnamed, s);
  }
});
test('a name he gave stays', () => {
  const [h, id] = neu();
  r.frage(h, id, 'Ein Theaterstück über Bienen');
  const t = r.liesRaum(h, id).title;
  r.frage(h, id, 'Das genügt mir.');
  assert.equal(r.liesRaum(h, id).title, t);
});
