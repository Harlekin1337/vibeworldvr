// Bare hands: the measures fit the size of the hand, and a recording that is played again gives the same as before. The hands are built here, no real ones.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import { miss, folge, GRENZEN, NORM } from '../public/kern/handmass.js';
import { baueSpur, liesSpur, zurZeit, GELENKE, FORM, STAND, bildGilt } from '../public/kern/handspur.js';
import * as S from '../handspur.mjs';
import { spiele } from '../werkzeug/handspur-spielen.mjs';
const NR = new Map(GELENKE.map((n, i) => [n, i]));
// a hand held up in front of the face, fingers to the front; gap = the way between thumb and index finger, all in metres
function hand(gap, s = 1, [x, y, z] = [0.12, 1.35, -0.35]) {
  const o = {},
    F = { index: -0.0306, middle: -0.01, ring: 0.0105, pinky: 0.0306 };
  o.wrist = [0, 0, 0];
  for (const [f, q] of Object.entries(F))
    ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].forEach((t, i) => {
      o[`${f}-finger-${t}`] = [q, 0, -[0.03, 0.0932, 0.13, 0.152, 0.172][i]];
    });
  o['index-finger-tip'] = [-0.045, -0.012, -0.15];
  o['thumb-metacarpal'] = [-0.02, -0.01, -0.03];
  o['thumb-phalanx-proximal'] = [-0.035, -0.02, -0.06];
  o['thumb-phalanx-distal'] = [-0.043, -0.025, -0.09];
  o['thumb-tip'] = [-0.045, -0.012 - gap / s, -0.15];
  return GELENKE.flatMap((n) => o[n].map((v, i) => Math.round((v * s + [x, y, z][i]) * 1e4)));
}
const matrizen = (g) => {
  const m = new Float32Array(400);
  g.forEach((v, i) => {
    m[Math.floor(i / 3) * 16 + 12 + (i % 3)] = v / 1e4;
  });
  return m;
};
// weg(t) -> gap in metres, or null where the hand is not seen
const spur = (sek, weg, { s = 1, brille = () => 0, redet = 0 } = {}) => ({
  form: FORM,
  stand: STAND,
  bilder: Array.from({ length: Math.round(sek * 30) + 1 }, (_, i) => {
    const t = i / 30,
      g = weg(t);
    return {
      t: Math.round(t * 1000),
      k: [0, 15500, 0, 0, 0, 0, 10000],
      h: [null, g === null ? null : { g: hand(g, s), o: [1200, 13500, -4000], r: [0, 0, -10000], b: brille(t) }],
      s: redet,
    };
  }),
});
const zu =
  (von, bis, eng, offen = 0.07) =>
  (t) => {
    const r = 0.1;
    return t < von - r || t > bis + r
      ? offen
      : t < von
        ? eng + ((offen - eng) * (von - t)) / r
        : t > bis
          ? eng + ((offen - eng) * (t - bis)) / r
          : eng;
  };

test('the size is measured on bones that do not change, and is 1 for an average hand', () => {
  for (const s of [0.8, 1, 1.25]) for (const gap of [0.01, 0.07]) assert.ok(Math.abs(miss(matrizen(hand(gap, s)), NR) - s) < 0.01, `${s}`);
  assert.equal(miss(new Float32Array(400), NR), null);
  assert.ok(NORM.quer < NORM.lang);
});
test('the size follows slowly, keeps its limits and stands still during a pinch', () => {
  let g = 1;
  for (let i = 0; i < 400; i++) g = folge(g, 1.6, 1 / 72, false);
  assert.ok(Math.abs(g - GRENZEN.gross) < 0.01);
  for (let i = 0; i < 400; i++) g = folge(g, 0.6, 1 / 72, false);
  assert.ok(Math.abs(g - GRENZEN.klein) < 0.01);
  assert.equal(folge(1, 1.3, 1, true), 1);
  assert.equal(folge(1.1, null, 1, false), 1.1);
});
test('a short pinch, a long one, and none', async () => {
  const a = await spiele(spur(5, zu(2.5, 2.6, 0.008)));
  assert.deepEqual([a.kniffe, a.kurz, a.gehalten], [1, 1, 0]);
  const b = await spiele(spur(5, zu(2.5, 3.8, 0.008)));
  assert.deepEqual([b.kniffe, b.kurz, b.gehalten], [1, 0, 1]);
  assert.equal((await spiele(spur(5, () => 0.07))).kniffe, 0);
});
test('a large hand is understood where fixed measures missed it, and a small one is not taken too early', async () => {
  const gross = await spiele(spur(6, zu(4, 4.1, 0.02), { s: 1.25 })),
    mittel = await spiele(spur(6, zu(4, 4.1, 0.02)));
  assert.equal(gross.kniffe, 1);
  assert.equal(mittel.kniffe, 0);
  assert.ok(gross.groesse.right > 1.2);
  const klein = await spiele(spur(6, zu(4, 4.1, 0.0158), { s: 0.8 }));
  assert.equal(klein.kniffe, 0);
  assert.equal((await spiele(spur(6, zu(4, 4.1, 0.0158)))).kniffe, 1);
});
test('the pinch of the headset counts further out, and what only the headset saw is named', async () => {
  const b = (t) => (t > 3.95 && t < 4.2 ? 1 : 0);
  assert.equal((await spiele(spur(6, zu(4, 4.15, 0.026), { brille: b }))).kniffe, 1);
  const n = await spiele(spur(6, zu(4, 4.15, 0.04), { brille: b }));
  assert.deepEqual([n.kniffe, n.nurBrille], [0, 1]);
});
test('a hand that is lost for a moment keeps hold', async () => {
  const w = zu(2, 4, 0.008),
    a = await spiele(spur(6, (t) => (t > 2.8 && t < 2.95 ? null : w(t))));
  assert.deepEqual([a.kniffe, a.gehalten, a.verloren], [1, 1, 1]);
});
test('playing again gives the same, tries other measures and leaves the real ones alone', async () => {
  const { MASS } = await import('../public/kern/hand.js'),
    vor = { ...MASS },
    s = spur(6, zu(4, 4.1, 0.02));
  assert.deepEqual(await spiele(s), await spiele(s));
  assert.equal((await spiele(s, { zu: 0.022 })).kniffe, 1);
  assert.deepEqual({ ...MASS }, vor);
  await assert.rejects(spiele(s, { quatsch: 1 }), /kein Maß/);
  await assert.rejects(spiele(s, { zu: NaN }), /kein Maß/);
});
test('between two pictures places lie in between, a pinch does not', () => {
  const s = spur(1, (t) => 0.01 + t * 0.03, { brille: (t) => (t >= 0.5 ? 1 : 0) }).bilder,
    x = zurZeit(s, 0.4833);
  assert.equal(x.hand[1].b, false);
  assert.ok(x.hand[1].g[13] > zurZeit(s, 0.5).hand[1].g[13]);
  assert.equal(zurZeit(s, 99).i, s.length - 1);
});

const H = () => {
    const h = (q) => ({
      da: true,
      nr: NR,
      m: matrizen(hand(0.05)),
      rohOrt: { toArray: () => [0, 1, 0] },
      rohRicht: { toArray: () => [0, 0, -1] },
    });
    return { left: { da: false }, right: h() };
  },
  kopf = { toArray: () => [0, 1.6, 0] },
  kq = { toArray: () => [0, 0, 0, 1] },
  ruhe = () => new Promise((r) => setTimeout(r, 2));
test('nothing is kept unless it was switched on, and a room without this server is asked once', async () => {
  let gefragt = 0;
  const weg = [];
  for (const antwort of [{ an: false }, null]) {
    gefragt = 0;
    const s = baueSpur({
        hole: async () => {
          gefragt++;
          return antwort;
        },
        sende: async (d) => weg.push(d),
      }),
      h = H();
    for (let i = 0; i < 1500; i++) {
      s.bild(1 / 72, true, h, { left: false, right: false }, kopf, kq, false);
      if (i % 300 === 0) await ruhe();
    }
    await ruhe();
    assert.equal(s.an, false);
    assert.equal(gefragt, antwort ? 3 : 1);
  }
  assert.equal(weg.length, 0);
});
test('switched on it keeps thirty pictures a second plus every change of the pinch, and ends with the visit', async () => {
  const weg = [],
    s = baueSpur({
      hole: async () => ({ an: true, id: 'x' }),
      sende: async (d) => {
        weg.push(d);
        return true;
      },
    }),
    h = H();
  s.bild(1 / 72, true, h, {}, kopf, kq, false);
  await ruhe();
  assert.ok(s.nimmNeu());
  assert.ok(!s.nimmNeu());
  for (let i = 0; i < 720; i++) s.bild(1 / 72, true, h, { left: false, right: i === 360 }, kopf, kq, i > 300);
  s.bild(1 / 72, false, h, {}, kopf, kq, false);
  await ruhe();
  const b = weg.flatMap((d) => d.bilder);
  assert.ok(b.length > 230 && b.length < 310, String(b.length));
  assert.ok(b.every(bildGilt));
  assert.equal(b.filter((x) => x.h[1].b).length, 1);
  assert.equal(b[0].h[0], null);
  assert.equal(s.an, false);
});
test('the files: only while wanted, only what belongs there, gone when deleted', () => {
  const h = fs.mkdtempSync(join(os.tmpdir(), 'spur-'));
  try {
    const b = spur(1, () => 0.05).bilder;
    assert.equal(S.wunsch(h), null);
    assert.equal(S.trage(h, { id: 'x', bilder: b }), false);
    const { id } = S.an(h, 99);
    assert.ok(S.wunsch(h).bis - Date.now() <= 30 * 60000);
    assert.equal(S.trage(h, { id: '../x', bilder: b }), false);
    assert.ok(S.trage(h, { id, bilder: [...b, { t: 1 }, null, { ...b[0], t: 1100, mehr: 'geheim' }] }));
    const text = fs.readFileSync(join(h, 'handspuren', id + '.jsonl'), 'utf8');
    assert.ok(!text.includes('geheim'));
    assert.equal(liesSpur(text).bilder.length, b.length + 1);
    assert.equal(liesSpur(text + '{"t":12').bilder.length, b.length + 1);
    assert.throws(() => liesSpur('{}'), /keine Aufzeichnung/);
    assert.equal(S.wunsch(h, Date.now() + 31 * 60000), null);
    S.aus(h);
    assert.equal(S.trage(h, { id, bilder: b }), false);
    assert.deepEqual(S.liste(h), [id]);
    assert.deepEqual(S.loesche(h, '../an'), []);
    assert.deepEqual(S.loesche(h, 'alle'), [id]);
    assert.deepEqual(S.liste(h), []);
  } finally {
    fs.rmSync(h, { recursive: true, force: true });
  }
});
