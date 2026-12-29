import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import { deute, ding, leer, tue, pruefe } from '../szene-daten.mjs';
import { aendere, liesSzene, postfach } from '../szene.mjs';
import { raeume, liesRaum, alleRaeume, uebersicht, erschaffe, frage, betritt, inHalle } from '../raeume.mjs';
const ordner = () => {
    const h = fs.mkdtempSync(join(tmpdir(), 'create-'));
    fs.mkdirSync(join(h, 'raeume'), { recursive: true });
    return h;
  },
  arten = (t, s) => deute(t, s).ops.map((o) => `${o.op}:${o.kind ?? o.id}`);
// the room as the headset talks to it: one wish in, one answer out
const tuer = (h) => {
  const w = raeume(h);
  return (x) =>
    new Promise((ja, nein) => {
      const q = Object.assign(Readable.from([Buffer.from(JSON.stringify(x))]), {
          method: 'POST',
          url: '/raeume',
          headers: { 'content-type': 'application/json' },
        }),
        r = Object.assign(new EventEmitter(), {
          c: 0,
          writeHead(c) {
            this.c = c;
            return this;
          },
          end(t) {
            const a = JSON.parse(t || '{}');
            this.c === 200 ? ja(a) : nein(new Error(a.error ?? String(this.c)));
          },
        });
      w('/raeume', q, r);
    });
};
const inDerListe = (h, id) => {
  const r = uebersicht(h).rooms.find((r) => r.id === id);
  return !!r && !r.blank && !r.archived;
};

test('a sentence becomes things, in German and in English, without any AI', () => {
  assert.deepEqual(arten('Bau mir einen kleinen Wald mit Glühwürmchen bei Nacht.'), ['add:trees', 'add:fireflies', 'add:stars']);
  assert.deepEqual(arten('Build me a small forest with fireflies at night'), ['add:trees', 'add:fireflies', 'add:stars']);
  assert.deepEqual(arten('Ein See mit Bergen, Mond und Nordlichtern'), ['add:water', 'add:mountains', 'add:moon', 'add:aurora']);
  assert.equal(deute('Was ist ein Wald?').ops.length, 0);
  assert.equal(deute('Bau mir eine Quietscheente').unknown, true);
});
test('what stands there can be changed, taken back and cleared', () => {
  const s = leer();
  tue(s, deute('Ein Baum', s).ops);
  const g = s.things[0].size;
  tue(s, deute('Mach ihn größer', s).ops);
  assert.ok(s.things[0].size > g);
  tue(s, [{ op: 'undo' }]);
  assert.equal(s.things[0].size, g);
  tue(s, deute('alles weg', s).ops);
  assert.equal(s.things.length, 0);
  tue(s, [{ op: 'undo' }]);
  assert.equal(s.things.length, 1);
});
test('"define it further" draws the same thing finer, and what cannot be seen is not done', () => {
  const s = leer(),
    sag = (t) => {
      const d = deute(t, s);
      tue(s, d.ops);
      return d;
    };
  sag('Berge mit Nebel im Tal und ein Mond');
  const berg = () => s.things.find((d) => d.kind === 'mountains'),
    vorher = berg();
  for (const t of [
    'Mach die Berge genauer',
    'Zeig mir mehr Details an den Bergen',
    'Arbeite die Berge besser aus',
    'Give the mountains more detail',
  ])
    assert.deepEqual(deute(t, s).ops, [{ op: 'change', id: 'mountains', detail: 2 }], t);
  sag('Definier die Berge weiter aus');
  assert.deepEqual({ ...berg(), by: 0 }, { ...vorher, by: 0, detail: 2 });
  sag('Definier die Berge weiter aus');
  assert.equal(berg().detail, 3); // nothing else has moved
  for (const t of ['Definier die Berge weiter aus', 'Mach die Berge breiter', 'Bring die Berge näher', 'Definier den Mond weiter aus']) {
    const d = deute(t, s);
    assert.equal(d.ops.length, 0, t);
    assert.equal(d.unknown, true, t);
  }
  assert.ok(deute('Mach die Berge höher', s).ops[0].size > berg().size);
  assert.ok(deute('Mach den Nebel dichter', s).ops[0].count > 70);
  const weg = [];
  assert.equal(tue(s, [{ op: 'change', id: 'mountains', spread: 40 }], 'agent', weg).length, 0);
  assert.match(weg[0].why, /nobody would see.*size, color, glow, detail.*finest.*openly/);
  assert.equal(ding({ kind: 'moon', detail: 3 }).detail, undefined);
  assert.equal(ding({ kind: 'trees', detail: 99 }).detail, 3);
});
test('"further away" moves a thing and never takes it away', () => {
  const s = leer();
  tue(s, deute('Berge mit Bäumen und ein Mond', s).ops);
  for (const t of [
    'Schieb die Bäume weiter weg',
    'Mach die Bäume weit weg',
    'Die Bäume ein bisschen weiter weg',
    'Move the trees further away',
  ]) {
    const o = deute(t, s).ops;
    assert.equal(o.length, 1, t);
    assert.equal(o[0].op, 'change', t);
    assert.ok(o[0].at.at(-1) > 9, t);
  }
  for (const t of ['Mach die Bäume weg', 'Bäume raus', 'Take the trees away'])
    assert.deepEqual(deute(t, s).ops, [{ op: 'remove', kind: 'trees', all: true }], t);
  for (const t of ['Define the mountains further', 'Work the mountains out further', 'Flesh out the mountains'])
    assert.deepEqual(deute(t, s).ops, [{ op: 'change', id: 'mountains', detail: 2 }], t);
});
test('a description is data: odd values are bent into shape, secrets and unknown things stay out', () => {
  assert.equal(ding({ kind: 'constructor' }), null);
  assert.equal(ding({ kind: 'trees', count: 1e9 }).count, 90);
  assert.equal(ding({ kind: 'trees', size: 'x' }).size, 4.6);
  assert.equal(ding({ kind: 'words', text: 'password: hunter2secret' }), null);
  assert.equal(ding({ kind: 'shape', parts: [{ p: 'script' }] }), null);
  assert.deepEqual(pruefe('x').things, []);
});
test('a room in which something was made is found again; one in which nothing happened is not', async () => {
  const h = ordner(),
    tu = tuer(h),
    { room } = await tu({ do: 'new' });
  await tu({ do: 'enter', room });
  assert.equal(inDerListe(h, room), false);
  await tu({ do: 'hall' });
  assert.equal(inDerListe(h, room), false);
  assert.equal((await tu({ do: 'new' })).room, room); // the empty one is used again
  await tu({ do: 'enter', room });
  aendere(h, room, [{ op: 'add', kind: 'moon' }], 'agent');
  await tu({ do: 'hall' });
  const r = uebersicht(h).rooms.find((r) => r.id === room);
  assert.equal(r.title, 'Mond');
  assert.equal(r.keep, 'ask');
  assert.equal(r.unnamed, false);
  assert.ok(inDerListe(h, room));
  assert.notEqual((await tu({ do: 'new' })).room, room);
});
test('rooms without a name from before are given one', () => {
  const h = ordner(),
    z = '2026-12-28T15:26:00.000Z';
  fs.writeFileSync(
    join(h, 'raeume', 'raum.json'),
    JSON.stringify({ format: 'room/1', id: 'raum', title: 'Neuer Raum', unnamed: true, created: z, opened: z }),
  );
  fs.mkdirSync(join(h, 'landschaft'));
  fs.writeFileSync(join(h, 'landschaft', 'umgebung-raum.json'), JSON.stringify({ world: { room: 'raum', ground: true, hills: true } }));
  raeume(h);
  assert.equal(liesRaum(h, 'raum').title, 'Berglandschaft');
  assert.ok(inDerListe(h, 'raum'));
});
test('keep, later, discard: nothing is deleted, and no answer counts as later', async () => {
  const h = ordner(),
    tu = tuer(h),
    neu = async (satz) => {
      const { room } = await tu({ do: 'new' });
      await tu({ do: 'enter', room });
      await tu({ do: 'ask', room, text: satz });
      await tu({ do: 'hall' });
      return room;
    };
  const a = await neu('Ein Wald'),
    b = await neu('Ein Haus');
  assert.equal(liesRaum(h, a).keep, 'later');
  assert.equal(liesRaum(h, b).keep, 'ask');
  const voll = alleRaeume(h).filter((r) => r.pinned).length >= 5;
  assert.equal((await tu({ do: 'keep', room: b, how: 'keep' })).pinned, !voll);
  assert.equal(liesRaum(h, b).keep, undefined);
  await tu({ do: 'keep', room: a, how: 'bin' });
  assert.equal(inDerListe(h, a), false);
  assert.ok(liesRaum(h, a));
  await tu({ do: 'archive', room: a, on: false });
  assert.ok(inDerListe(h, a));
  assert.equal(liesSzene(h, a).things.length, 1);
});
test('the picture of a room is a small JPEG and nothing else', async () => {
  const h = ordner(),
    tu = tuer(h),
    { room } = await tu({ do: 'new' }),
    j = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(400)]).toString('base64');
  await tu({ do: 'picture', room, data: 'data:image/jpeg;base64,' + j });
  assert.ok(uebersicht(h).rooms.find((r) => r.id === room).pic > 0);
  await assert.rejects(tu({ do: 'picture', room, data: Buffer.alloc(500).toString('base64') }));
  await assert.rejects(tu({ do: 'picture', room: '../x', data: j }));
});
test('somebody who can only write files builds into the open room', async () => {
  const h = ordner(),
    tu = tuer(h),
    { room } = await tu({ do: 'new' });
  await tu({ do: 'enter', room });
  fs.writeFileSync(join(h, 'raeume', 'bau', 'a.json'), JSON.stringify({ say: 'ein kleiner Wald am See' }));
  fs.writeFileSync(join(h, 'raeume', 'bau', 'b.json'), JSON.stringify({ ops: [{ op: 'add', kind: 'fire' }] }));
  for (let i = 0; i < 40 && !(fs.existsSync(join(h, 'raeume', 'bau', 'a.txt')) && fs.existsSync(join(h, 'raeume', 'bau', 'b.txt'))); i++)
    await new Promise((r) => setTimeout(r, 100));
  assert.deepEqual(
    liesSzene(h, room)
      .things.map((d) => d.kind)
      .sort(),
    ['fire', 'trees', 'water'],
  );
  assert.match(fs.readFileSync(join(h, 'raeume', 'bau', 'a.txt'), 'utf8'), /trees/);
  assert.equal(fs.existsSync(join(h, 'raeume', 'bau', 'a.json')), false);
});
test('"write …" hangs words, writing a text does not', () => {
  assert.deepEqual(deute('Schreib Willkommen').ops, [{ op: 'add', kind: 'words', text: 'Willkommen' }]);
  assert.equal(deute('Schreib „Gute Nacht“ in die Luft.').ops[0].text, 'Gute Nacht');
  assert.equal(
    deute('Schreib mir eine App').ops.some((o) => o.kind === 'words'),
    false,
  );
});
test('the topics of a study room are neither named, nor asked about, nor used as an empty room', async () => {
  const h = ordner(),
    tu = tuer(h),
    z = '2026-12-28T15:26:00.000Z';
  fs.writeFileSync(
    join(h, 'raeume', 'thema.json'),
    JSON.stringify({ format: 'room/1', id: 'thema', title: 'Neues Thema', unnamed: true, topic: 'studium', created: z, opened: z }),
  );
  if (liesRaum(h, 'thema').topic) assert.notEqual((await tu({ do: 'new' })).room, 'thema');
  assert.equal(liesRaum(h, 'thema').title, 'Neues Thema');
  assert.equal(liesRaum(h, 'thema').keep, undefined);
});
test.after(() => {
  setTimeout(() => process.exit(), 300).unref();
}); // the watchers of the rooms would keep the test alive
