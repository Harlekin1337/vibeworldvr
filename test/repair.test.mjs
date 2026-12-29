// What the room turns down goes back to the AI with the reason, and it may correct it once: never more, never without a reason, and switched off everything is as it was
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import * as N from '../nachbessern.mjs';
import * as R from '../raeume.mjs';
import * as A from '../agent.mjs';
import * as w from '../werden.mjs';
import * as Z from '../szene.mjs';
import * as spiel from '../spiel.mjs';
import { saetze } from '../gespraech.mjs';
import { tue, leer as leereSzene, MAX } from '../szene-daten.mjs';
const leer = () => {
    const h = fs.mkdtempSync(join(os.tmpdir(), 'nach-'));
    for (const o of ['raeume', 'konzept', 'portale']) fs.mkdirSync(join(h, o));
    fs.writeFileSync(join(h, 'sprache.txt'), 'de');
    return h;
  },
  raum = (s = 'Ein kleiner Wald am See') => {
    const h = leer(),
      x = R.neuerRaum(h, {});
    R.betritt(h, x.id);
    R.frage(h, x.id, s);
    return { h, id: x.id };
  };
const LOOK = { background: '#101010', surface: '#202020', ink: '#ffffff', soft: '#aaaaaa', accent: '#70b0ff' },
  PLAN = {
    title: 'Regen',
    rework: '',
    look: LOOK,
    parts: [{ id: 'jetzt', title: 'Jetzt', what: 'die Lücke', where: 'main', again: false }],
  },
  TEIL = { html: '<p>Hallo</p>', css: 'p{color:red}', js: 'el.onclick=()=>1' };
const HAUS = { op: 'add', kind: 'shape', name: 'Haus', parts: [{ p: 'box', at: [0, 0, 0], size: [1, 1, 1] }] },
  LEER = { op: 'add', kind: 'shape', name: 'Haus' },
  dinge = (x) => Z.liesSzene(x.h, x.id).things.map((t) => t.kind);
const app = () => {
    const x = raum('Ich will eine App, die Regenpausen zeigt'),
      a = { room: x.id, kind: 'app', job: 'plan', stamp: 's', text: 'AUFGABE' };
    return { ...x, a, teil: { room: x.id, kind: 'app', job: 'rough', part: 'jetzt', v: 0, text: 'AUFGABE' } };
  },
  ki = (...l) => {
    const f = async (t) => {
      f.t.push(t);
      const x = l[Math.min(f.t.length, l.length) - 1];
      if (x instanceof Error) throw x;
      return x;
    };
    f.t = [];
    return f;
  };

test('every step that is not taken has its reason, and the others go in', () => {
  const s = leereSzene(),
    weg = [],
    g = tue(
      s,
      [
        { op: 'add', kind: 'trees' },
        { op: 'add', kind: 'dragon' },
        LEER,
        { op: 'add', kind: 'words' },
        { op: 'change', id: 'haus-9', size: 2 },
        { op: 'remove', id: 'haus-9' },
        { op: 'fly' },
        null,
      ],
      'agent',
      weg,
    );
  assert.equal(g.length, 1);
  assert.deepEqual(
    weg.map((x) => x.nr),
    [1, 2, 3, 4, 5, 6, 7],
  );
  for (const [i, r] of [
    /dragon.*trees/,
    /parts/,
    /text/,
    /nothing with this id.*trees/,
    /nothing like this/,
    /op must be/,
    /not a step/,
  ].entries())
    assert.match(weg[i].why, r);
});
test('a full room and too many steps at once are said as well', () => {
  const s = leereSzene();
  for (let i = 0; i < 2; i++) tue(s, Array(24).fill({ op: 'add', kind: 'fire' }));
  assert.equal(s.things.length, MAX);
  let weg = [];
  tue(s, [{ op: 'add', kind: 'fire' }], 'agent', weg);
  assert.match(weg[0].why, /full/);
  weg = [];
  tue(leereSzene(), Array(26).fill({ op: 'add', kind: 'fire' }), 'agent', weg);
  assert.equal(weg.length, 2);
});
test('trying out changes nothing', () => {
  const x = raum(),
    vor = JSON.stringify(Z.liesSzene(x.h, x.id));
  assert.equal(Z.probiere(x.h, x.id, [HAUS]).length, 0);
  assert.equal(Z.probiere(x.h, x.id, [LEER]).length, 1);
  assert.equal(Z.probiere(x.h, x.id, undefined).length, 1);
  assert.equal(JSON.stringify(Z.liesSzene(x.h, x.id)), vor);
});
test('what is wrong with a part and a plan', () => {
  const t = (m, k = 'rough') =>
    w
      .maengel({ ...TEIL, ...m }, { job: k, kind: 'app' })
      .map((x) => x.why)
      .join();
  assert.equal(t({}), '');
  assert.equal(t({ css: '', js: '' }), '');
  assert.match(t({ css: 'p{color:red' }), /braces/);
  assert.match(t({ js: 'if (' }), /js cannot be read/);
  assert.match(t({ html: ' ' }), /empty/);
  assert.match(t({ html: '<p>Hallo</p><script>1</script>' }), /script/);
  globalThis.lief = 0;
  t({ js: 'globalThis.lief=1' });
  assert.equal(globalThis.lief, 0);
  const p = (m) =>
    w
      .maengel({ ...PLAN, ...m }, { job: 'plan', kind: 'app' })
      .map((x) => x.why)
      .join();
  assert.equal(p({}), '');
  assert.match(p({ look: { ...LOOK, ink: '#222222' } }), /contrast 1/);
  assert.match(p({ look: { ...LOOK, ink: 'white' } }), /#rrggbb: ink/);
  assert.match(p({ parts: [] }), /no part/);
  assert.equal(w.maengel({ ...PLAN, look: {} }, { job: 'plan', kind: 'room' }).length, 0);
});

test('nothing turned down: one run, the task word for word', async () => {
  const x = app(),
    f = ki(TEIL);
  assert.equal(await N.einmal(x.h, x.teil, f), TEIL);
  assert.deepEqual(f.t, ['AUFGABE']);
});
test('turned down: one more run with the answer and the reason, and the better one counts', async () => {
  const x = app(),
    f = ki({ ...TEIL, js: 'if (', session: 'geheim' }, TEIL);
  assert.equal(await N.einmal(x.h, x.teil, f), TEIL);
  assert.equal(f.t.length, 2);
  assert.match(f.t[1], /^AUFGABE[^]*Hallo[^]*could not be taken\n- js cannot be read/);
  assert.doesNotMatch(f.t[1], /geheim/);
});
test('still wrong: never a third run, the first answer stays unless the second is better, and a later try knows the reason', async () => {
  const x = app(),
    eins = { ...TEIL, css: 'p{' },
    f = ki(eins, { ...TEIL, css: 'q{' }, TEIL);
  assert.equal(await N.einmal(x.h, x.teil, f), eins);
  assert.equal(f.t.length, 2);
  await N.einmal(x.h, x.teil, f);
  assert.equal(f.t.length, 3);
  assert.match(f.t[2], /earlier answer[^]*braces/);
  const y = app(),
    leeres = { html: '', css: '', js: '' },
    zwei = { ...TEIL, js: 'if (', css: 'p{' };
  assert.equal(await N.einmal(y.h, y.teil, ki(leeres, zwei)), zwei);
});
test('the second run fails, or there is no room for one: the first answer is used', async () => {
  const eins = { ...TEIL, css: 'p{' },
    x = app(),
    f = ki(eins, new Error('weg'));
  assert.equal(await N.einmal(x.h, x.teil, f), eins);
  const y = app(),
    g = ki(eins, TEIL);
  assert.equal(await N.einmal(y.h, y.teil, g, () => false), eins);
  assert.equal(g.t.length, 1);
});
test('a part of a room: what was good stays, only the rest comes from the second run', async () => {
  const x = raum(),
    a = { room: x.id, kind: 'room', job: 'rough', part: 'haus', v: 0, text: 'T' },
    baum = { op: 'add', kind: 'trees' },
    r = await N.einmal(x.h, a, ki({ build: [baum, LEER] }, { build: [HAUS] }));
  assert.deepEqual(r.build, [baum, HAUS]);
});
test('switched off: one run, no reason, no look at it', async () => {
  const x = app(),
    eins = { ...TEIL, js: 'if (' },
    f = ki(eins, TEIL);
  fs.writeFileSync(join(x.h, 'agent.json'), '{"model":"opus"}');
  N.stelle(x.h, false);
  assert.deepEqual(JSON.parse(fs.readFileSync(join(x.h, 'agent.json'))), { model: 'opus', repair: false });
  assert.equal(await N.einmal(x.h, x.teil, f), eins);
  await N.einmal(x.h, x.teil, f);
  assert.deepEqual(f.t, ['AUFGABE', 'AUFGABE']);
  N.merke(x.h, x.id, [{ why: 'x' }]);
  assert.equal(N.nachricht(x.h, x.id), '');
});
test('the whole way of a piece: agent, correction, thing', async () => {
  const x = app(),
    f = ki(PLAN);
  let n = 0;
  const alt = (p) => {
    const t = new Date(Date.now() - 60000);
    fs.utimesSync(p, t, t);
  };
  alt(join(x.h, 'konzept', R.liesRaum(x.h, x.id).map + '.jsonl'));
  await A.baue(
    x.h,
    R.bauSchritt(x.h),
    () => (_, t) => f(t),
    () => true,
  );
  const l = [
    { ...TEIL, css: 'p{', js: '' },
    { ...TEIL, js: '' },
  ];
  await A.baue(
    x.h,
    R.bauSchritt(x.h),
    () => async () => l[n++],
    () => true,
  );
  assert.equal(n, 2);
  assert.equal(w.liesWerk(x.h, x.id).parts[0].css, TEIL.css);
});

const sage = (x, a, bessere) =>
  A.antworte(
    x.h,
    x.id,
    R.liesRaum(x.h, x.id).agents[0].id,
    'AUFGABE',
    async (id, t) => {
      x.t = t;
      return { answer: 'Da ist es.', points: [], ...a };
    },
    async () => {},
    'claude',
    bessere,
  );
test('in the conversation: the answer first, the correction after it', async () => {
  const x = raum();
  let c = null;
  await sage(x, { build: [LEER, { op: 'add', kind: 'stars' }] }, (y) => {
    c = y;
  });
  assert.ok(dinge(x).includes('stars'));
  assert.equal(c.weg.length, 1);
  assert.equal(
    await N.danach(x.h, x.id, 'companion', c, async (was, t) => {
      assert.equal(was, 'scene');
      assert.match(t, /Wald am See[^]*parts/);
      return { build: [HAUS] };
    }),
    true,
  );
  assert.ok(dinge(x).includes('shape'));
  assert.equal(N.nachricht(x.h, x.id), '');
});
test('nobody could see it: the room says so instead of what the AI believes to have done', async () => {
  const x = raum();
  Z.aendere(x.h, x.id, [{ op: 'add', kind: 'mountains', detail: 3 }]);
  let c = null;
  const r = await sage(x, { answer: 'Ich habe die Berge verbreitert.', build: [{ op: 'change', id: 'mountains', spread: 40 }] }, (y) => {
    c = y;
  });
  assert.match(r.wort, /Das kann ich hier nicht ändern.*Größe.*Feiner|I cannot change that here.*size.*finely/);
  assert.equal(c, null);
  const s = await sage(x, { answer: 'Sie sind höher.', build: [{ op: 'change', id: 'mountains', size: 26 }] });
  assert.equal(s.wort, 'Sie sind höher.');
}); // the room itself had already done what he said: the same number again is no failure
test('what he says while the AI still looks at a file stays open', () => {
  const x = raum('Was meinst du dazu?'),
    wer = R.liesRaum(x.h, x.id).agents[0].id,
    nr = saetze(x.h, x.id).findLast((s) => s.by === 'visitor').nr,
    beantwortet = () => saetze(x.h, x.id).some((s) => s.by === wer && s.auf === nr);
  R.antworte(x.h, x.id, wer, 'In der Datei steht etwas.', 0);
  assert.equal(beantwortet(), false);
  R.antworte(x.h, x.id, wer, 'Dazu meine ich dies.', nr);
  assert.equal(beantwortet(), true);
  assert.match(fs.readFileSync(join(import.meta.dirname, '..', 'agent.mjs'), 'utf8'), /'--von', rolle, '--auf', nr\)/);
});
test('it does not work out, or he has gone on: nothing is forced, and the AI hears it once with his next sentence', async () => {
  const x = raum(),
    c = { ops: [LEER], weg: [{ step: LEER, why: 'GRUND' }] };
  assert.equal(await N.danach(x.h, x.id, 'companion', c, async () => ({ build: [LEER] })), false);
  await sage(x, {});
  assert.match(x.t, /^AUFGABE\n\n[^]*parts/);
  await sage(x, {});
  assert.equal(x.t, 'AUFGABE');
  assert.equal(
    await N.danach(x.h, x.id, 'companion', c, async () => {
      R.frage(x.h, x.id, 'Nein, lass das Haus weg');
      return { build: [HAUS] };
    }),
    false,
  );
  assert.ok(!dinge(x).includes('shape'));
  await assert.rejects(
    N.danach(x.h, x.id, 'companion', c, async () => {
      throw new Error('weg');
    }),
  );
  assert.match(N.nachricht(x.h, x.id), /GRUND/);
});
test('a change of the running game that is not usable comes back corrected, for the same sentence', async () => {
  const x = raum(),
    p = join(x.h, 'raeume', x.id + '.json');
  fs.writeFileSync(p, JSON.stringify({ ...JSON.parse(fs.readFileSync(p)), type: 'game' }));
  spiel.nimm(x.h, x.id, { stage: 'fly', game: { blocks: { rings: 6 } }, now: 1 });
  spiel.fragt(x.h, x.id, 'Jeder dritte Ring macht eine Kugel', 3);
  const regel = (on) => ({ rules: [{ name: 'Kugel', when: { on, n: 3 }, do: [{ what: 'flock', form: 'sphere', for: 6 }] }] });
  let c = null;
  await sage(x, { game: regel('nie') }, (y) => {
    c = y;
  });
  assert.match(c.weg[0].why, /rule/i);
  assert.doesNotMatch(c.weg[0].why, /node/);
  assert.equal(
    await N.danach(x.h, x.id, 'companion', c, async (was, t) => {
      assert.equal(was, 'game');
      assert.match(t, /The game[^]*Kugel[^]*rule/);
      return { game: regel('ring') };
    }),
    true,
  );
  assert.match(spiel.fuerBrille(x.h, x.id, true).reply.rules[0].name, /Kugel/);
});
test.after(() => setTimeout(() => process.exit(process.exitCode ?? 0), 50));
