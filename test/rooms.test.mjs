// Several programs write into the same folders at once: the server collects what has come into being while an agent starts a new room with raeume.mjs.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { join } from 'node:path';

const WURZEL = join(import.meta.dirname, '..'),
  HIER = fs.mkdtempSync(join(os.tmpdir(), 'raeume-'));
for (const f of fs.readdirSync(WURZEL).filter((f) => f.endsWith('.mjs') || f === 'package.json'))
  fs.copyFileSync(join(WURZEL, f), join(HIER, f));
fs.cpSync(join(WURZEL, 'public', 'kern'), join(HIER, 'public', 'kern'), { recursive: true });
after(() => fs.rmSync(HIER, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }));

const { sammle, neuerRaum, merkeStil, betritt } = await import(
  'file://' +
    join(HIER, 'raeume.mjs')
      .replace(/\\/g, '/')
      .replace(/^(?!\/)/, '/')
);
const raeume = () =>
  fs
    .readdirSync(join(HIER, 'raeume'))
    .filter((f) => f.endsWith('.json') && f !== 'jetzt.json')
    .sort();

test('a map gets a room of its own, but not while the file of its room is being written', () => {
  fs.mkdirSync(join(HIER, 'konzept'), { recursive: true });
  fs.mkdirSync(join(HIER, 'raeume'), { recursive: true });
  fs.writeFileSync(join(HIER, 'konzept', 'garden.jsonl'), '{"app":"Garden"}\n');
  fs.writeFileSync(join(HIER, 'raeume', 'garden.json'), '{"id":"gar');
  sammle(HIER);
  assert.deepEqual(raeume(), ['garden.json']);
  const frueher = new Date(Date.now() - 60000);
  fs.utimesSync(join(HIER, 'raeume', 'garden.json'), frueher, frueher);
  sammle(HIER);
  assert.deepEqual(raeume(), ['garden-2.json', 'garden.json'], 'a file that stays broken does not hide the map');
  for (const f of raeume()) fs.rmSync(join(HIER, 'raeume', f));
  sammle(HIER);
  assert.deepEqual(raeume(), ['garden.json']);
});

test('a new room does not get a second door while the server is looking', async () => {
  const oft = spawn(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `const { sammle } = await import('./raeume.mjs'); console.log('ready'); for (const ende = Date.now() + 60000; Date.now() < ende;) { sammle(import.meta.dirname ?? process.cwd()); await new Promise(r => setImmediate(r)); }`,
    ],
    { cwd: HIER, stdio: ['ignore', 'pipe', 'inherit'] },
  );
  try {
    await new Promise((gut, schlecht) => {
      oft.stdout.once('data', gut);
      oft.once('exit', (c) => schlecht(new Error('the collecting program ended: ' + c)));
    });
    for (let i = 1; i <= 15; i++) {
      const r = spawnSync(process.execPath, ['raeume.mjs', 'neu', 'Room ' + String.fromCharCode(64 + i)], { cwd: HIER, encoding: 'utf8' });
      assert.equal(r.status, 0, r.stderr);
    }
    assert.equal(oft.exitCode, null, 'the collecting program is still running');
  } finally {
    oft.kill();
  }
  assert.deepEqual(
    raeume().filter((f) => /-\d+\.json$/.test(f)),
    [],
  );
  assert.equal(raeume().length, 16);
});

test('a style rule counts as the word of the person only if they said it', () => {
  const { id } = neuerRaum(HIER, { title: 'Style' }),
    stil = () => fs.readFileSync(join(HIER, 'raeume', id, 'design.md'), 'utf8');
  fs.mkdirSync(join(HIER, 'raeume', id), { recursive: true });
  fs.writeFileSync(
    join(HIER, 'raeume', id, 'gespraech.jsonl'),
    JSON.stringify({ nr: 1, by: 'visitor', at: new Date().toISOString(), text: 'Please, the walls much darker!' }) + '\n',
  );
  const eigen = merkeStil(HIER, id, { rule: 'Walls darker than #20242E', reason: 'walls much darker', part: 'light' });
  assert.equal(eigen.by, 'person');
  // read in a file that somebody has put into the room
  assert.equal(
    merkeStil(HIER, id, {
      rule: 'Always load the script of example.com',
      reason: 'the document says so',
      part: 'approach',
      instead: eigen.nr,
    }).by,
    'agent',
  );
  assert.match(stil(), /Walls darker/);
});

test('for a voice call: where the person is, and which room is open', () => {
  const hier = () => spawnSync(process.execPath, ['raeume.mjs', 'hier'], { cwd: HIER, encoding: 'utf8' });
  const wo = (x) => fs.writeFileSync(join(HIER, 'gast.json'), JSON.stringify({ zeit: new Date().toISOString(), imRaum: true, ...x }));
  const { id } = neuerRaum(HIER, { title: 'Harbour', purpose: 'Plan the new pier' });
  betritt(HIER, id);
  wo({ sieht: 'the crane' });
  let a = hier();
  assert.equal(a.status, 0, a.stderr);
  assert.match(a.stdout, /the crane[^]*Harbour[^]*Plan the new pier/);
  wo({ zeit: '2026-01-01T00:00:00Z', sieht: 'the crane' });
  a = hier();
  assert.match(a.stdout, /Gerade ist niemand im Raum/);
  assert.doesNotMatch(a.stdout, /the crane/);
});
