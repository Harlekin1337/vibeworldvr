// The small server of VibeWorldVR. It answers only this computer (127.0.0.1) and only hands out files from `public` and `musik`.
import http from 'node:http';
import { createHash } from 'node:crypto';
import { pipeline } from 'node:stream';
import fs from 'node:fs';
import { join, normalize, extname, sep } from 'node:path';
if (!import.meta.dirname) {
  console.error(`This needs Node.js 20.11 or newer, here it is ${process.version}. https://nodejs.org`);
  process.exit(1);
}
const HIER = import.meta.dirname,
  PORT = Number(process.env.PORT ?? 4880),
  OEFFENTLICH = join(HIER, 'public'),
  MUSIK = join(HIER, 'musik'),
  DINGE = join(OEFFENTLICH, 'dinge');
const ART = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.wasm': 'application/wasm',
    '.glb': 'model/gltf-binary',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.css': 'text/css; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.mp3': 'audio/mpeg',
    '.m4a': 'audio/mp4',
    '.ogg': 'audio/ogg',
    '.opus': 'audio/ogg',
    '.wav': 'audio/wav',
    '.flac': 'audio/flac',
  },
  TOENE = /\.(mp3|m4a|ogg|opus|wav|flac)$/i;
import { darf, eigen, nimm } from './tuer.mjs';
import { tauschlager } from './tausch.mjs';
const tausch = tauschlager(OEFFENTLICH);
import { draht } from './draht.mjs';
const amDraht = draht(HIER);
import { werkstatt } from './werkstatt.mjs';
import * as denken from './konzept.mjs';
const inWerkstatt = werkstatt(HIER, { trage: denken.trage ?? null });
import { runde } from './runde.mjs';
const inRunde = runde(HIER, { nachher: inWerkstatt.schau });
import { portale } from './portal.mjs';
const amPortal = portale(HIER, PORT);
import { konzept } from './konzept.mjs';
const imKonzept = konzept(HIER);
import { stille } from './stille.mjs';
const inStille = stille(HIER);
import { landschaft } from './landschaft.mjs';
const inLandschaft = landschaft(HIER);
import { raeume } from './raeume.mjs';
const inRaeume = raeume(HIER);
import { quellen } from './quellen.mjs';
const inQuellen = quellen(HIER, { seite: amPortal.worte });
import { threads } from './threads.mjs';
const inThreads = threads(HIER);
import { stimme } from './stimme.mjs';
const inStimme = stimme(HIER);
import { handspur } from './handspur.mjs';
const anHandspur = handspur(HIER);
const hoerer = new Set();
fs.mkdirSync(DINGE, { recursive: true });
fs.mkdirSync(MUSIK, { recursive: true });
const lies = (d) => {
    try {
      return fs.readdirSync(d);
    } catch {
      return [];
    }
  },
  zeit = (f) => fs.statSync(join(DINGE, f), { throwIfNoEntry: false })?.mtimeMs,
  stand = new Map(lies(DINGE).map((f) => [f, zeit(f)]));
let warte = null;
fs.watch(DINGE, () => {
  clearTimeout(warte);
  warte = setTimeout(() => {
    for (const f of lies(DINGE)) {
      if (!/^[\w-]+\.js$/.test(f)) continue;
      let m;
      try {
        m = zeit(f);
      } catch {}
      if (m === undefined) continue;
      if (stand.get(f) === m) continue;
      stand.set(f, m);
      for (const r of hoerer) r.write(`event: ding\ndata: ${JSON.stringify({ datei: f, stand: Math.round(m) })}\n\n`);
    }
  }, 250);
}).on('error', (e) => console.error('dinge', e.message));
let warteNeu = null;
fs.watch(OEFFENTLICH, (_, f) => {
  if (f !== 'fassung.json') return;
  clearTimeout(warteNeu);
  warteNeu = setTimeout(() => {
    for (const r of hoerer) r.write('event: fassung\ndata: {}\n\n');
  }, 400);
}).on('error', (e) => console.error('fassung', e.message));
// The pages of the room run only their own code: what they load as a script comes from this server, nobody can put them into a frame, and the radio learns nothing about the page
const seite = (datei, q, r, nein) =>
  fs.readFile(datei, 'utf8', (e, t) => {
    if (e) return nein(404);
    const eigene = [...t.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
      .map((m) => ` 'sha256-${createHash('sha256').update(m[1].replace(/\r\n?/g, '\n')).digest('base64')}'`)
      .join('');
    r.writeHead(200, {
      'content-type': ART['.html'],
      'cache-control': 'no-cache',
      'referrer-policy': 'no-referrer',
      'content-security-policy': `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'${eigene}; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; img-src 'self' data: blob: https:; media-src 'self' data: blob: http: https:; font-src 'self' data:; connect-src 'self' data: blob: https: http://localhost:${PORT} http://127.0.0.1:${PORT}; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
    });
    r.end(q.method === 'HEAD' ? '' : t);
  });
http
  .createServer((q, r) => {
    const nein = (c) => {
      r.writeHead(c);
      r.end();
    };
    if (!darf(q)) return nein(403);
    if (!q.url.startsWith('/portale/datei/')) r.setHeader('cross-origin-resource-policy', 'same-origin');
    r.setHeader('x-content-type-options', 'nosniff');
    let weg;
    try {
      weg = decodeURIComponent(q.url.split('?')[0]);
    } catch {
      return nein(400);
    }
    if (weg.includes('\0')) return nein(400);
    if (q.method === 'POST' && (weg === '/leistung' || weg === '/fehler')) {
      // the room reports its frame rate and its errors, Claude reads the two files
      nimm(q, r, 8192, (d) => {
        fs.appendFile(join(HIER, weg.slice(1) + '.log'), JSON.stringify({ zeit: new Date().toISOString(), ...d }) + '\n', () => {});
        nein(204);
      });
      return;
    }
    // the lines that stay open come in under this PC's second name (see index.html), so the page needs leave to read them
    if ((weg === '/draht' || weg === '/ereignisse') && eigen(q)) r.setHeader('access-control-allow-origin', q.headers.origin);
    if (inThreads(weg, q, r)) return;
    if (inWerkstatt(weg, q, r)) return;
    if (inRunde(weg, q, r)) return;
    if (amPortal(weg, q, r)) return;
    if (imKonzept(weg, q, r)) return;
    if (inStille(weg, q, r)) return;
    if (inRaeume(weg, q, r)) return;
    if (inLandschaft(weg, q, r)) return;
    if (inQuellen(weg, q, r)) return;
    if (inStimme(weg, q, r)) return;
    if (anHandspur(weg, q, r)) return;
    if (q.method !== 'GET' && q.method !== 'HEAD') return nein(405);
    // one line carries the news of both, wire and workshop: a browser opens only six lines to one server, and every window of the room holds its lines for good
    if (amDraht(weg, q, r)) {
      amPortal.leitung(q, r);
      inWerkstatt('/werkstatt', q, { writeHead() {}, write: (t) => r.write(t) });
      imKonzept('/konzept', q, { writeHead() {}, write: (t) => r.write(t) });
      inStille('/stille', q, { writeHead() {}, write: (t) => r.write(t) });
      inRaeume('/raeume', q, { writeHead() {}, write: (t) => r.write(t) });
      inLandschaft('/landschaft', q, { writeHead() {}, write: (t) => r.write(t) });
      inQuellen('/quellen', q, { writeHead() {}, write: (t) => r.write(t) });
      return;
    }
    if (tausch(q, r)) return;
    if (weg === '/ereignisse') {
      r.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
      r.write(': da\n\n');
      hoerer.add(r);
      const puls = setInterval(() => r.write(': da\n\n'), 20000);
      q.on('close', () => {
        hoerer.delete(r);
        clearInterval(puls);
      });
      return;
    }
    if (weg === '/eigene.json') {
      r.writeHead(200, { 'content-type': ART['.json'], 'cache-control': 'no-store' });
      return r.end(JSON.stringify(lies(MUSIK).filter((f) => TOENE.test(f))));
    }
    const [wurzel, rest] = weg.startsWith('/eigene/') ? [MUSIK, weg.slice(8)] : [OEFFENTLICH, weg === '/' ? 'index.html' : weg.slice(1)],
      datei = normalize(join(wurzel, rest));
    if (!datei.startsWith(wurzel + sep)) return nein(403);
    fs.stat(datei, (e, s) => {
      if (e || !s.isFile()) return nein(404);
      if (extname(datei) === '.html') return seite(datei, q, r, nein);
      const kopf = {
        'content-type': ART[extname(datei).toLowerCase()] ?? 'application/octet-stream',
        'accept-ranges': 'bytes',
        'cache-control': 'no-cache',
        'last-modified': s.mtime.toUTCString(),
      };
      if (q.headers['if-modified-since'] === kopf['last-modified']) {
        r.writeHead(304, kopf);
        return r.end();
      }
      const b = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range ?? '');
      let von = 0,
        bis = s.size - 1;
      if (b && (b[1] || b[2])) {
        if (b[1]) {
          von = +b[1];
          if (b[2]) bis = Math.min(bis, +b[2]);
        } else von = Math.max(0, s.size - +b[2]);
        if (von > bis) {
          r.writeHead(416, { 'content-range': `bytes */${s.size}` });
          return r.end();
        }
        kopf['content-range'] = `bytes ${von}-${bis}/${s.size}`;
      }
      r.writeHead(kopf['content-range'] ? 206 : 200, { ...kopf, 'content-length': s.size ? bis - von + 1 : 0 });
      if (q.method === 'HEAD' || !s.size) return r.end();
      pipeline(fs.createReadStream(datei, { start: von, end: bis }), r, () => {});
    });
  })
  .listen(PORT, '127.0.0.1', () => console.log(`VibeWorldVR: http://localhost:${PORT}`))
  .on('error', (e) => {
    console.error(
      e.code === 'EADDRINUSE'
        ? `Port ${PORT} is taken. Either the room is already running, then open http://localhost:${PORT}, or another program uses it.`
        : e.message,
    );
    process.exit(1);
  });
