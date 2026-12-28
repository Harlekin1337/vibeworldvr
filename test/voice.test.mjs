// Speaking and reading aloud, as far as that works without a microphone. The last test needs the folder stimme/ (docs/voice.md) and is skipped without it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import { sprechbar, vorhanden, wav } from '../stimme.mjs';
import { pruefstand } from '../werkzeug/pruefstand.mjs';
import { baueHeben } from '../public/kern/heben.js';

const HIER = join(import.meta.dirname, '..');
const uhr = () => {
  const rufe = [];
  const ohr = {
    hoert: false,
    gehoert: false,
    sprich: () => (rufe.push('open'), (ohr.hoert = true)),
    fertig: () => (rufe.push('send'), (ohr.hoert = false)),
    still: () => (rufe.push('forget'), (ohr.hoert = false)),
  };
  const heben = baueHeben({ ohr });
  const lauf = (sek, x) => {
    for (let t = 0; t < sek; t += 0.05) heben.bild(0.05, { offen: true, nah: false, darf: true, ...x });
  };
  return { rufe, ohr, lauf };
};
test('lifting the wrist opens the ear, lowering it sends the sentence, a short look does nothing', () => {
  const { rufe, ohr, lauf } = uhr();
  lauf(0.25);
  lauf(0.5, { offen: false });
  assert.deepEqual(rufe, []);
  lauf(1);
  ohr.gehoert = true;
  lauf(0.2, { offen: false });
  assert.deepEqual(rufe, ['open', 'send']);
});
test('nothing is sent when the other hand reaches for the watch, and no ear opens where nobody listens', () => {
  const a = uhr();
  a.lauf(1);
  a.lauf(0.1, { nah: true });
  assert.deepEqual(a.rufe, ['open', 'forget']);
  const b = uhr();
  b.lauf(2, { darf: false });
  assert.deepEqual(b.rufe, []);
});
test('signs and addresses are not read aloud', () => {
  assert.equal(sprechbar('**The** “soup” is\nat https://x.example/a?b=1 [here]'), 'The soup is at here');
  assert.equal(sprechbar('x'.repeat(900)).length, 400);
  const w = wav(new Float32Array([0, 0.5, -2]), 44100);
  assert.deepEqual([w.toString('latin1', 0, 4), w.length, w.readUInt32LE(24), w.readInt16LE(48)], ['RIFF', 50, 44100, -32767]);
});
test('without the voice the server says so', () => {
  const leer = fs.mkdtempSync(join(os.tmpdir(), 'voice-'));
  assert.equal(vorhanden(leer), false);
  fs.rmSync(leer, { recursive: true });
});
test(
  'the voice speaks a German and an English sentence',
  { skip: !vorhanden(HIER) && 'no voice installed, see docs/voice.md', timeout: 120000 },
  async () => {
    const raum = await pruefstand();
    fs.symlinkSync(join(HIER, 'stimme'), join(raum.ordner, 'stimme'), 'junction');
    try {
      for (const [lang, text] of [
        ['de', 'Der Raum liest dir die Antwort vor.'],
        ['en', 'The room reads the answer to you.'],
      ]) {
        const beginn = Date.now();
        const a = await fetch(`http://127.0.0.1:${raum.port}/stimme`, {
          method: 'POST',
          body: JSON.stringify({ text, lang, shape: 'rabe' }),
        });
        assert.equal(a.status, 200, `${lang}: ${raum.klage()}`);
        const w = Buffer.from(await a.arrayBuffer()),
          rate = w.readUInt32LE(24),
          n = (w.length - 44) / 2;
        let laut = 0;
        for (let i = 0; i < n; i++) laut = Math.max(laut, Math.abs(w.readInt16LE(44 + i * 2)));
        console.log(
          `${lang}: ${(n / rate).toFixed(1)} s of sound at ${rate} Hz, made in ${((Date.now() - beginn) / 1000).toFixed(1)} s, loudest ${(laut / 32767).toFixed(2)}`,
        );
        assert.ok(n / rate > 1 && n / rate < 15, 'as long as a sentence');
        assert.ok(laut > 3000, 'not silent');
      }
    } finally {
      await raum.zu();
    }
  },
);
