// A change that grows too large: he is asked first, nothing is lost, and nothing is built behind his back
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import * as w from '../werden.mjs';
import * as r from '../raeume.mjs';
import * as u from '../umbau.mjs';
const LOOK = { background: '#101010', surface: '#202020', ink: '#ffffff', soft: '#aaaaaa', accent: '#70b0ff' },
  P = (id, again = false) => ({ id, title: id.toUpperCase(), what: 'was ' + id, where: 'main', again }),
  plan = (l, rework = '') => ({ title: 'Regenpause', look: LOOK, parts: l, rework }),
  teil = (n) => ({ html: `<p>${n} steht hier</p>`, css: '', js: '' });
const los = () => {
  const h = fs.mkdtempSync(join(os.tmpdir(), 'umbau-'));
  for (const o of ['raeume', 'konzept', 'portale']) fs.mkdirSync(join(h, o));
  fs.writeFileSync(join(h, 'sprache.txt'), 'de');
  const x = r.neuerRaum(h, {});
  r.betritt(h, x.id);
  r.frage(h, x.id, 'Eine Handy-App, die Regenpausen zeigt');
  const e = {
    h,
    id: x.id,
    map: x.map,
    raum: () => r.liesRaum(h, x.id),
    werk: () => w.liesWerk(h, x.id),
    sieht: () => r.uebersicht(h).rooms.find((y) => y.id === x.id),
    reift: () => {
      const t = new Date(Date.now() - 60000);
      fs.utimesSync(join(h, 'konzept', x.map + '.jsonl'), t, t);
      return r.bauSchritt(h);
    },
    denkt: (s) => {
      w.denke(h, e.raum(), s);
      return e.reift();
    },
    fertig: (n) => {
      for (let a, i = 0; i < 20 && (a = r.bauSchritt(h)) && a.job !== 'plan'; i++) r.bauNimm(h, a, teil(n));
    },
    worte: () => fs.readFileSync(join(h, 'raeume', x.id, 'gespraech.jsonl'), 'utf8'),
  };
  r.bauNimm(h, e.reift(), plan(['a', 'b', 'c', 'd'].map((x) => P(x))));
  e.fertig('alt');
  assert.equal(e.sieht().work.stage, 'ready');
  return e;
};
const GROSS = plan([P('a', true), P('b', true), P('c', true), P('d')], 'Aus dem Wecker wird ein Spiel');

test('small changes are simply built', () => {
  const e = los();
  assert.equal(
    r.bauNimm(e.h, e.denkt('Der Wind ist wichtig'), plan([P('a', true), P('b', true), P('c'), P('d'), P('wind')])).rework,
    undefined,
  );
  assert.equal(e.sieht().rework, undefined);
  assert.equal(e.werk().parts.filter((p) => p.state === 'planned').length, 3);
});
test('a large one is asked about first: number, reason, and everything stays as it is', () => {
  const e = los(),
    a = e.denkt('Es soll ein Spiel werden');
  assert.equal(r.bauNimm(e.h, a, GROSS).rework, true);
  const s = e.sieht();
  assert.deepEqual(s.rework, { why: 'Aus dem Wecker wird ein Spiel', parts: ['A', 'B', 'C'], of: 4 });
  assert.equal(s.work.stage, 'ready');
  assert.equal(s.work.asks, 'Zurück zum Konzept, oder trotzdem hier umbauen?');
  assert.match(e.worte(), /3 von 4 Teilen/);
  assert.equal(e.reift(), null);
  // the same once more: asked only once. If it shrinks, the question is gone
  assert.equal(r.bauNimm(e.h, e.denkt('Mit Punkten'), GROSS).fresh, false);
  assert.equal(e.worte().match(/3 von 4 Teilen/g).length, 1);
  r.bauNimm(e.h, e.denkt('Doch nur ein Zähler'), plan([P('a', true), P('b'), P('c'), P('d')]));
  assert.equal(e.sieht().rework, undefined);
});
test('it is counted, not believed', () => {
  const e = los();
  assert.equal(r.bauNimm(e.h, e.denkt('Alles anders'), { ...GROSS, rework: undefined }).rework, true);
  const f = los();
  assert.equal(
    r.bauNimm(f.h, f.denkt('Alles anders'), plan([P('x'), P('y'), P('z'), P('d')])).rework,
    true,
    'parts that make way for others',
  );
  const g = los();
  assert.equal(r.bauNimm(g.h, g.denkt('Nur noch die Uhr zeigen'), plan([P('a')])).rework, undefined, 'leaving parts out is no building');
  const k = los();
  assert.equal(
    r.bauNimm(k.h, k.denkt('Die Knöpfe in Rot'), plan([P('a', true), P('b'), P('c'), P('d')], 'Große Worte')).rework,
    undefined,
    'a reason alone is not enough',
  );
});
test('rebuild it all the same, and then the old version comes back, and the new one again', () => {
  const e = los();
  r.bauNimm(e.h, e.denkt('Es soll ein Spiel werden'), GROSS);
  assert.equal(r.frage(e.h, e.id, 'Ja, mach es trotzdem').did, 'anyway');
  assert.equal(e.sieht().rework, undefined);
  assert.equal(e.werk().parts.filter((p) => p.state === 'planned').length, 3);
  e.fertig('neu');
  assert.match(e.werk().parts[0].html, /neu/);
  assert.equal(r.frage(e.h, e.id, 'Hol die alte Fassung zurück').did, 'before');
  assert.match(e.werk().parts[0].html, /alt/);
  assert.match(fs.readFileSync(join(e.h, 'portale', e.id + '-werk.html'), 'utf8'), /alt steht/);
  assert.equal(e.reift(), null, 'it does not begin again by itself');
  r.entscheide(e.h, e.id, 'before');
  assert.match(e.werk().parts[0].html, /neu/);
});
test('back to the concept: building stops, sentences are gathered, and the plan comes from the whole concept', () => {
  const e = los(),
    a = e.denkt('Es soll ein Spiel werden');
  r.bauNimm(e.h, a, GROSS);
  assert.equal(r.frage(e.h, e.id, 'Nee, lass uns nochmal grundsätzlich zurück zum Konzept').did, 'concept');
  assert.equal(e.werk().paused, true);
  assert.equal(JSON.parse(fs.readFileSync(join(e.h, 'stufe.json'))).stufe, 'konzept');
  assert.match(e.werk().parts[0].html, /alt/);
  assert.equal(e.denkt('Der Kern ist Springen von Pfütze zu Pfütze'), null);
  assert.match(w.fuerGespraech(e.h, e.raum(), []), /zurück im Konzept/);
  assert.equal(r.bauNimm(e.h, a, GROSS).late, true, 'a plan that was still on its way');
  assert.equal(r.frage(e.h, e.id, 'Okay, bau jetzt weiter').did, 'build');
  const b = e.reift();
  assert.equal(b.job, 'plan');
  assert.match(b.text, /Pfütze/);
  assert.match(b.text, /as if you began today/);
  assert.equal(r.bauNimm(e.h, b, GROSS).rework, undefined);
  assert.equal(e.werk().replan, undefined);
  assert.equal(e.sieht().before, true);
});
test('in quiet nobody asks, the question waits; once decided, it is gone', () => {
  const e = los();
  r.stelleRuhe(e.h, true);
  r.bauNimm(e.h, e.denkt('Es soll ein Spiel werden'), GROSS);
  assert.equal(e.werk().later.length, 1);
  assert.doesNotMatch(fs.existsSync(join(e.h, 'raeume', e.id, 'gespraech.jsonl')) ? e.worte() : '', /3 von 4/);
  r.entscheide(e.h, e.id, 'anyway');
  assert.equal(e.werk().later.length, 0);
});
test('after the old version is back, the room still hears every news, and keeps the questions that wait', () => {
  const e = los();
  r.bauNimm(e.h, e.denkt('Es soll ein Spiel werden'), GROSS);
  r.entscheide(e.h, e.id, 'anyway');
  e.fertig('neu');
  w.spaeter(e.h, e.id, ['Auch am Morgen?']);
  const n = e.werk().news.at(-1).n;
  r.entscheide(e.h, e.id, 'before');
  assert.equal(e.werk().news.at(-1).n, n);
  assert.deepEqual(e.werk().later, ['Auch am Morgen?']);
  r.bauNimm(e.h, e.denkt('Der Wind ist wichtig'), plan([P('a', true), P('b'), P('c'), P('d')]));
  assert.ok(e.werk().news.at(-1).n > n);
});
test('words', () => {
  for (const s of ['Zurück zum Konzept', 'Lassen Sie es nochmal grundsätzlich zurück zum Konzept.', 'Back to the concept'])
    assert.equal(u.wort(s), 'concept', s);
  for (const s of ['Ich will nicht zurück zum Konzept', 'Trotzdem', 'Konzept', 'Die alte Version', 'Das Konzept soll zurück'])
    assert.equal(u.wort(s), null, s);
  assert.equal(u.wort('Bau es trotzdem um', { offen: true }), 'anyway');
  assert.equal(u.wort('Trotzdem soll man die Zeit sehen', { offen: true }), null);
});
test('only files of the room itself', () => {
  const e = los();
  assert.throws(() => u.hebeAuf(e.h, e.id, ['../x.json']));
  assert.throws(() => u.hebeAuf(e.h, '../x', ['werk.json']));
});
test.after(() => setTimeout(() => process.exit(process.exitCode ?? 0), 50));
