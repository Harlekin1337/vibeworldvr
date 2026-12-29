// Does the room really open in Chrome, and does a portal show a drawing? Skipped where there is no Chrome. PORTAL_CHROME=<path> names another one.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { bis, pruefstand, schlaf, weg } from '../werkzeug/pruefstand.mjs';
import { chromePfad } from '../portal.mjs';

const chrome = chromePfad(),
  skip = chrome ? false : 'no Chrome found';
let raum, browser, profil;
before(async () => {
  if (!skip) raum = await pruefstand();
});
const schliesse = async () => {
  if (browser && browser.exitCode === null && browser.signalCode === null)
    await new Promise((r) => (browser.once('exit', r), browser.kill()));
};
after(async () => {
  await schliesse();
  await raum?.zu();
  if (profil) await weg(profil);
});
const hole = async (weg) => JSON.parse((await raum.frag(weg)).text);
// while Chrome draws without a graphics card, a slow test machine may leave one request lying. The time limit of `bis` decides, not a single answer
const versuch = (weg) => hole(weg).catch(() => null);

test('the room opens and reports no error', { skip, timeout: 120000 }, async () => {
  profil = fs.mkdtempSync(join(os.tmpdir(), 'room-chrome-'));
  // an agent has put something there before anybody opened the room
  fs.writeFileSync(
    join(raum.ordner, 'portale', 'early.svg'),
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 6"><circle cx="4" cy="3" r="2" fill="#fff"/></svg>',
  );
  fs.writeFileSync(join(raum.ordner, 'portale', 'early.json'), '{"titel":"Early","seite":"early.svg"}');
  // drawn by the processor, because test machines have no graphics card
  const schalter = [
    '--headless=new',
    '--no-first-run',
    '--mute-audio',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--window-size=320,200',
  ];
  browser = spawn(chrome, [...schalter, `--user-data-dir=${profil}`, `http://localhost:${raum.port}/`], { stdio: 'ignore' });
  assert.ok(await bis(async () => (await versuch('/werkstatt/da'))?.raum, 90), 'the room does not open its line to the server');
  await schlaf(3000);
  const log = join(raum.ordner, 'fehler.log');
  assert.equal(fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : '', '');
});
test('a portal shows a drawing of the agent, with the files that belong to it', { skip, timeout: 60000 }, async () => {
  const lege = (f, t) => fs.writeFileSync(join(raum.ordner, 'portale', f), t);
  lege('plan-data.json', '{"n":1}');
  lege(
    'plan.html',
    `<title>wait</title><script>fetch('plan-data.json').then((r) => r.json()).then((d) => (document.title = 'ready ' + d.n))</script>`,
  );
  lege('plan.json', '{"seite":"plan.html"}');
  const p = await bis(async () => (await versuch('/portale'))?.find((x) => x.id === 'plan' && x.titel === 'ready 1'), 40);
  const lage = async () => ({
    portals: await hole('/portale'),
    room: await hole('/werkstatt/da'),
    chrome: [browser?.exitCode, browser?.signalCode],
    server: raum.klage(),
    log: fs
      .readdirSync(raum.ordner)
      .filter((f) => f.endsWith('.log'))
      .map((f) => fs.readFileSync(join(raum.ordner, f), 'utf8').slice(-600)),
  });
  assert.ok(p, JSON.stringify(await lage(), null, 1));
  assert.equal((await raum.frag('/portale/bild/plan?n=0')).status, 200);
});
test('an app that an AI has built reaches nobody', { skip, timeout: 90000 }, async () => {
  const kam = [];
  const fremd = http.createServer((q, r) => (kam.push(q.url), r.end('x'))).listen(0, '127.0.0.1');
  await new Promise((r) => fremd.once('listening', r));
  const da = `http://127.0.0.1:${fremd.address().port}/`;
  // the same page twice, without the rules that the program puts into its head: only the one that is marked as built has to be held back
  const seite = (n) =>
    `<title>wait</title><body><script>new Image().src='${da}${n}-img';fetch('${da}${n}-fetch',{mode:'no-cors'}).catch(()=>{});setTimeout(()=>{document.title='sent';location.href='${da}${n}-go'},1500)</script>`;
  const lege = (f, t) => fs.writeFileSync(join(raum.ordner, 'portale', f), t);
  try {
    lege('free.html', seite('free'));
    lege('app-werk.html', seite('built'));
    lege('free.json', '{"seite":"free.html"}');
    lege('app-werk.json', '{"seite":"app-werk.html","werk":true}');
    assert.ok(
      await bis(() => kam.includes('/free-img') && kam.includes('/free-go'), 45),
      'the other page should get through, else this test shows nothing: ' + kam,
    );
    assert.ok(await bis(async () => (await versuch('/portale'))?.some((x) => x.id === 'app-werk'), 20));
    await schlaf(5000);
    assert.deepEqual(
      kam.filter((u) => u.startsWith('/built')),
      [],
    );
  } finally {
    fremd.closeAllConnections();
    fremd.close();
    for (const f of ['free', 'app-werk']) lege(f + '.json', '{"zu":true}');
  }
});
test('a portal that was there before the room opened is not closed by the opening', { skip, timeout: 90000 }, async () => {
  // the white room stands only after everything is loaded, and that takes long without a graphics card
  const hin = join(raum.ordner, 'portale', 'early.json');
  for (const ende = Date.now() + 20000; Date.now() < ende; await schlaf(500))
    assert.notEqual(JSON.parse(fs.readFileSync(hin, 'utf8')).zu, true, 'the room has closed it');
  assert.ok(await bis(async () => (await versuch('/portale'))?.some((x) => x.id === 'early'), 20));
});
test('Windows: the level meter starts and reports', { skip: process.platform !== 'win32' && 'Windows only', timeout: 60000 }, async () => {
  await schliesse(); // nobody has to look, and its drawing takes the whole machine
  let text = '';
  const r = await fetch(`http://127.0.0.1:${raum.port}/draht`, { signal: AbortSignal.timeout(50000) });
  for await (const d of r.body) {
    text += Buffer.from(d).toString('utf8');
    if (/event: pegel\ndata: \[[01],/.test(text)) break;
  }
  assert.match(text, /event: pegel/);
  assert.doesNotMatch(raum.klage(), /Draht:/);
});
