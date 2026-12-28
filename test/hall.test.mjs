// Hiding a room, putting it into the bin and back: nothing is lost on the way, and never more doors are pinned than stand there.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { raeume, neuerRaum, liesRaum } from '../raeume.mjs';
import { alsDatei } from '../raum-daten.mjs';
const h = fs.mkdtempSync(join(tmpdir(), 'hall-'));
fs.mkdirSync(join(h, 'raeume'));
fs.writeFileSync(join(h, 'sprache.txt'), 'en');
fs.writeFileSync(join(h, 'raeume/begonnen.txt'), 'x\n');
const ids = Array.from({ length: 8 }, (_, i) => neuerRaum(h, { title: 'Room ' + i }).id),
  leitung = raeume(h);
const tu = (x) =>
  new Promise((f) => {
    const q = Object.assign(Readable.from([Buffer.from(JSON.stringify(x))]), {
        method: 'POST',
        url: '/raeume',
        headers: { 'content-type': 'application/json' },
      }),
      a = {
        writeHead(c) {
          a.c = c;
          return a;
        },
        setHeader() {},
        end: (t) => f([a.c, JSON.parse(t || '{}')]),
      };
    leitung('/raeume', q, a);
  });
const raum = (id) => liesRaum(h, id);

test('hidden and back: the room is still there, with its door', async () => {
  assert.equal((await tu({ do: 'pin', room: ids[0] }))[0], 200);
  const war = raum(ids[0]);
  assert.equal((await tu({ do: 'hide', room: ids[0] }))[0], 200);
  assert.equal(raum(ids[0]).hidden, true);
  assert.ok(fs.existsSync(join(h, 'raeume', ids[0] + '.json')));
  assert.equal((await tu({ do: 'hide', room: ids[0], on: false }))[1].pinned, true);
  assert.deepEqual({ ...raum(ids[0]), opened: 0 }, { ...war, opened: 0 });
  assert.equal((await tu({ do: 'hide', room: '../x' }))[0], 422);
});
test('a hidden or a deleted room leaves its place, and comes back without one when all seven are taken', async () => {
  for (const i of [1, 2, 3, 4, 5, 6]) assert.equal((await tu({ do: 'pin', room: ids[i] }))[0], 200);
  assert.equal((await tu({ do: 'pin', room: ids[7] }))[0], 422);
  await tu({ do: 'hide', room: ids[0] });
  assert.equal((await tu({ do: 'pin', room: ids[7] }))[0], 200);
  assert.equal((await tu({ do: 'hide', room: ids[0], on: false }))[1].pinned, false);
  assert.ok(!raum(ids[0]).hidden);
  await tu({ do: 'archive', room: ids[1] });
  assert.equal(raum(ids[1]).archived, true);
  assert.equal((await tu({ do: 'pin', room: ids[0] }))[0], 200);
  await tu({ do: 'archive', room: ids[1], on: false });
  assert.ok(!raum(ids[1]).archived && !raum(ids[1]).pinned);
});
test('pinning brings a hidden room back, and a file for somebody else says nothing of it', async () => {
  await tu({ do: 'pin', room: ids[2], on: false });
  await tu({ do: 'hide', room: ids[2] });
  assert.ok(!('hidden' in alsDatei(raum(ids[2]))));
  await tu({ do: 'pin', room: ids[2] });
  assert.ok(!raum(ids[2]).hidden);
});
test('taken back at once, everything is as it was, also where more doors are pinned than fit', async () => {
  const f = join(h, 'raeume', ids[1] + '.json'),
    offen = () => ids.filter((i) => raum(i).pinned && !raum(i).hidden && !raum(i).archived).length;
  for (const i of ids) {
    const r = raum(i);
    delete r.hidden;
    fs.writeFileSync(join(h, 'raeume', i + '.json'), JSON.stringify({ ...r, archived: false, pinned: true }));
  }
  assert.equal(offen(), 8);
  assert.ok(fs.existsSync(f));
  for (const was of ['hide', 'archive']) {
    await tu({ do: was, room: ids[1] });
    assert.equal(offen(), 7);
    await tu({ do: was, room: ids[1], on: false, undo: true });
    assert.equal(offen(), 8);
  }
});
test.after(() => {
  fs.rmSync(h, { recursive: true, force: true, maxRetries: 5 });
  setTimeout(() => process.exit(process.exitCode ?? 0), 200);
});
