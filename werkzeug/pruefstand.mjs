// For the tests: a copy of the room in a folder of its own, with its server on a free port. Nothing in your own folder is touched.
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
export const HIER = join(import.meta.dirname, '..');
export const schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
// asks until the answer is true, at most `sek` seconds
export const bis = async (frage, sek) => {
  for (const ende = Date.now() + sek * 1000; Date.now() < ende; await schlaf(150)) {
    const a = await frage();
    if (a) return a;
  }
  return null;
};
// a browser that has just been closed writes on for a moment
export const weg = (ordner) =>
  bis(() => {
    try {
      fs.rmSync(ordner, { recursive: true, force: true });
      return true;
    } catch {
      return false;
    }
  }, 10);
const freierPort = () =>
  new Promise((ja) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => ja(port));
    });
  });
export async function pruefstand() {
  // a space and an umlaut in the path, because folders on real PCs have them
  const ordner = fs.mkdtempSync(join(os.tmpdir(), 'room tést ')),
    port = await freierPort();
  for (const f of fs.readdirSync(HIER))
    if (/\.(mjs|ps1)$/.test(f) || ['package.json', 'public', 'projekte', 'beispiele'].includes(f))
      fs.cpSync(join(HIER, f), join(ordner, f), { recursive: true });
  let klage = '';
  const server = spawn(process.execPath, [join(ordner, 'server.mjs')], {
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  server.stderr.on('data', (d) => (klage += d));
  // node:http instead of fetch, because the tests also have to send a foreign Host and Origin. The limit is generous: beside a Chrome that draws without a graphics card a small test machine may let a program wait for many seconds
  const frag = (weg, { method = 'GET', headers = {}, body, strom = false } = {}) =>
    new Promise((ja, nein) => {
      const q = http.request({ host: '127.0.0.1', port, path: weg, method, headers, timeout: 30000 }, (r) => {
        let text = '';
        const fertig = () => ja({ status: r.statusCode, kopf: r.headers, text });
        r.setEncoding('utf8');
        r.on('data', (d) => {
          text += d;
          if (!strom) return;
          fertig(); // a line that stays open: the first news are enough
          q.destroy();
        });
        r.on('end', fertig);
      });
      q.on('timeout', () => q.destroy(new Error(`no answer: ${method} ${weg}`)));
      q.on('error', nein);
      q.end(body);
    });
  const zu = async () => {
    if (server.exitCode === null) await new Promise((r) => (server.once('exit', r), server.kill()));
    await weg(ordner);
  };
  const da = await bis(
    () =>
      server.exitCode !== null ||
      frag('/').then(
        () => true,
        () => false,
      ),
    10,
  );
  if (!da || server.exitCode !== null) {
    await zu();
    throw new Error('server does not start: ' + klage);
  }
  return { ordner, port, frag, zu, lebt: () => server.exitCode === null, klage: () => klage };
}
