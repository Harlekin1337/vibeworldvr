// The ear during a call, with a recogniser that says what the test wants. No microphone, no browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baueMithoeren, MASS } from '../public/kern/mithoeren.js';
function ohr({ da = 'available', antwort = (t) => ({ an: /Berge/.test(t) ? 'raum' : 'anruf' }), opt = {} } = {}) {
  const o = { alle: [], genommen: [], gefragt: [], offen: 0, meldung: null };
  class Erkenner {
    static available = async (w) => {
      o.wahl = w;
      return da;
    };
    constructor() {
      o.alle.push(this);
      this.l = [];
    }
    start(s) {
      this.lauft = true;
      this.spur = s;
      queueMicrotask(() => this.onaudiostart?.());
    }
    abort() {
      this.lauft = false;
    }
    sagt(t, isFinal = true) {
      if (this.l.length && !this.l.at(-1).isFinal) this.l.pop();
      const r = [{ transcript: t }];
      r.isFinal = isFinal;
      this.l.push(r);
      this.onresult({ resultIndex: this.l.length - 1, results: this.l });
    }
    endet() {
      this.lauft = false;
      this.onend();
    }
  }
  o.m = baueMithoeren({
    Erkenner,
    oeffne: async () => {
      o.offen++;
      return {
        spur: 'spur',
        ende() {
          o.offen--;
        },
      };
    },
    wem: async (t) => {
      o.gefragt.push(t);
      return antwort(t);
    },
    nimm: (t) => o.genommen.push(t),
    melde: (z) => {
      o.meldung = z;
    },
    ...opt,
  });
  o.lauf = async (s, x = {}) => {
    for (let t = 0; t < s; t += 0.05) {
      o.m.bild(0.05, { darf: true, rede: 0, ...x });
      await new Promise((f) => setImmediate(f));
    }
  };
  Object.defineProperty(o, 'e', { get: () => o.alle.at(-1) });
  return o;
}
test('it listens only while a call is on, and only with words recognised on this computer', async () => {
  const o = ohr();
  await o.lauf(2, { darf: false });
  assert.equal(o.alle.length, 0);
  await o.lauf(1);
  assert.equal(o.m.stand, 'hoert');
  assert.equal(o.wahl.processLocally, true);
  assert.equal(o.e.processLocally, true);
  assert.equal(o.offen, 1);
  await o.lauf(0.1, { darf: false });
  assert.equal(o.e.lauft, false);
  assert.equal(o.offen, 0);
});
test('a wish goes to the room, the rest is forgotten', async () => {
  const o = ohr();
  await o.lauf(1);
  o.e.sagt('Mach die Berge höher');
  await o.lauf(1.2);
  o.e.sagt('Wie weit ist der Film');
  await o.lauf(1.2);
  assert.deepEqual(o.genommen, ['Mach die Berge höher']);
  assert.equal(o.m.wort, '');
  await o.lauf(0.1, { darf: false });
  assert.deepEqual(Object.keys(o.meldung).sort(), ['abbrueche', 'echo', 'raum', 'saetze', 'sekunden']);
  assert.ok(!/Berge|Film/.test(JSON.stringify(o.meldung)));
});
test('a breath in the middle does not cut the sentence', async () => {
  const o = ohr();
  await o.lauf(1);
  o.e.sagt('Mach die Berge');
  await o.lauf(0.6);
  o.e.sagt('ein bisschen höher');
  await o.lauf(1.2);
  assert.deepEqual(o.gefragt, ['Mach die Berge ein bisschen höher']);
});
test('the voice of the call builds nothing', async () => {
  const o = ohr();
  await o.lauf(1);
  for (const t of ['Ich mache', 'Ich mache die', 'Ich mache die Berge höher']) {
    o.e.sagt(t, false);
    await o.lauf(0.3, { rede: 0.5 });
  }
  o.e.sagt('Ich mache die Berge höher');
  await o.lauf(1.5);
  assert.deepEqual(o.gefragt, []);
  assert.deepEqual(o.genommen, []);
});
test('he speaks after the voice of the call has ended', async () => {
  const o = ohr();
  await o.lauf(1);
  await o.lauf(2, { rede: 0.5 });
  await o.lauf(0.6);
  o.e.sagt('Mach die Berge höher', false);
  await o.lauf(0.3);
  o.e.sagt('Mach die Berge höher');
  await o.lauf(1.2);
  assert.equal(o.genommen.length, 1);
});
test('the recogniser ends by itself: it begins again, and gives way when it breaks off all the time', async () => {
  const o = ohr();
  await o.lauf(4);
  o.e.endet();
  assert.equal(o.offen, 0);
  await o.lauf(1);
  assert.equal(o.alle.length, 2);
  assert.equal(o.offen, 1);
  for (let i = 0; i < MASS.oft; i++) {
    if (o.e.lauft) o.e.endet();
    await o.lauf(0.8);
  }
  assert.equal(o.m.stand, 'taub');
  const n = o.alle.length;
  await o.lauf(5);
  assert.equal(o.alle.length, n);
});
test('words that were heard before it broke off still count', async () => {
  const o = ohr();
  await o.lauf(4);
  o.e.sagt('Mach die Berge höher');
  o.e.endet();
  await o.lauf(1);
  assert.deepEqual(o.genommen, ['Mach die Berge höher']);
});
test('without the words on this computer it stays shut and loads nothing', async () => {
  const o = ohr({ da: 'downloadable' });
  await o.lauf(3);
  assert.equal(o.m.stand, 'taub');
  assert.equal(o.alle.length, 0);
  assert.equal(o.offen, 0);
});
test('without the microphone it asks for nothing and looks again later', async () => {
  let da = null;
  const o = ohr({ opt: { oeffne: async () => da } });
  await o.lauf(2);
  assert.equal(o.m.stand, 'taub');
  assert.equal(o.alle.length, 0);
  da = { spur: 'spur', ende() {} };
  await o.lauf(31);
  assert.equal(o.m.stand, 'hoert');
});
