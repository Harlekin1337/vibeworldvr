// Recording the hands and playing it again: public/kern/handspur.js says what is kept. Off by default, switched on here for some minutes, and it switches itself off. The files stay in handspuren/ on this PC and are never packed.
//   node handspur.mjs an [Minuten, höchstens 30]     from the next look of the room on (at most ten seconds, or on entering VR)
//   node handspur.mjs aus                            node handspur.mjs liste            node handspur.mjs loesche <Name | alle>
//   node handspur.mjs spiele <Name | neueste> [zu=.020 auf=.036 …]     plays it through hand.js and says what was recognised, beside it the same with other measures
import fs from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { nimm } from './tuer.mjs';
import { FORM, STAND, bildGilt, liesSpur } from './public/kern/handspur.js';
const NAME = /^\d{4}-\d\d-\d\d-\d{6}$/,
  HOECHSTENS = 60e6,
  D = (h) => join(h, 'handspuren'),
  AN = (h) => join(D(h), 'an.json'),
  P = (h, n) => join(D(h), n + '.jsonl');
const lies = (p) => {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
};
export const wunsch = (h, jetzt = Date.now()) => {
  const a = lies(AN(h));
  return a && NAME.test(a.id ?? '') && Number.isFinite(a.bis) && a.bis > jetzt ? a : null;
};
export function an(h, minuten = 10, jetzt = Date.now()) {
  const m = Math.max(1, Math.min(30, Number(minuten) || 10)),
    id = new Date(jetzt).toISOString().replace(/T(\d\d):(\d\d):(\d\d).*/, '-$1$2$3');
  fs.mkdirSync(D(h), { recursive: true });
  fs.writeFileSync(AN(h), JSON.stringify({ id, bis: jetzt + m * 60000 }));
  return { id, minuten: m };
}
export const aus = (h) => fs.rmSync(AN(h), { force: true });
export const liste = (h) => {
  try {
    return fs
      .readdirSync(D(h))
      .filter((f) => f.endsWith('.jsonl') && NAME.test(f.slice(0, -6)))
      .map((f) => f.slice(0, -6))
      .sort();
  } catch {
    return [];
  }
};
export function loesche(h, was) {
  const l = was === 'alle' ? liste(h) : liste(h).filter((n) => n === was);
  for (const n of l) fs.rmSync(P(h, n), { force: true });
  return l;
}
export function trage(h, d) {
  const w = wunsch(h);
  if (!w || d.id !== w.id || !Array.isArray(d.bilder)) return false;
  const p = P(h, w.id),
    s = fs.statSync(p, { throwIfNoEntry: false })?.size ?? 0;
  if (s > HOECHSTENS) {
    aus(h);
    return false;
  }
  const l = d.bilder
    .slice(0, 200)
    .filter(bildGilt)
    .map(({ t, k, h: x, s: r }) => JSON.stringify({ t, k, h: x.map((y) => y && { g: y.g, o: y.o, r: y.r, b: y.b }), s: r }));
  if (l.length) fs.appendFileSync(p, (s ? '' : JSON.stringify({ form: FORM, stand: STAND, id: w.id }) + '\n') + l.join('\n') + '\n');
  return true;
}
export const handspur = (h) => (weg, q, r) => {
  if (weg !== '/handspur') return false;
  const gib = (c, d) => {
    if (r.headersSent) return;
    r.writeHead(c, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    r.end(JSON.stringify(d));
  };
  if (q.method === 'GET') {
    const w = wunsch(h);
    gib(200, w ? { an: true, id: w.id } : { an: false });
  } else if (q.method === 'POST') nimm(q, r, 262144, (d) => gib(trage(h, d) ? 200 : 409, {}));
  else gib(405, {});
  return true;
};

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const h = import.meta.dirname,
    [was, ...rest] = process.argv.slice(2);
  try {
    if (was === 'an') {
      const a = an(h, rest[0]);
      console.log(
        `Aufzeichnung an, höchstens ${a.minuten} Minuten: handspuren/${a.id}.jsonl. Sie bleibt auf diesem PC. Aus: node handspur.mjs aus`,
      );
    } else if (was === 'aus') {
      aus(h);
      console.log('Aufzeichnung aus.');
    } else if (was === 'liste')
      console.log(
        liste(h)
          .map((n) => `${n}  ${(fs.statSync(P(h, n)).size / 1e6).toFixed(1)} MB`)
          .join('\n') || 'Keine Aufzeichnung da.',
      );
    else if (was === 'loesche') {
      if (!rest[0]) throw new Error('Welche? Ein Name aus der Liste oder „alle“');
      console.log('Gelöscht: ' + (loesche(h, rest[0]).join(', ') || 'nichts'));
    } else if (was === 'spiele') {
      const n = !rest[0] || rest[0] === 'neueste' ? liste(h).at(-1) : rest[0];
      if (!n || !NAME.test(n) || !fs.existsSync(P(h, n))) throw new Error('Diese Aufzeichnung gibt es nicht. node handspur.mjs liste');
      const { spiele, bericht } = await import('./werkzeug/handspur-spielen.mjs');
      const anders = {};
      for (const x of rest.slice(1)) {
        const [k, v] = x.split('=');
        anders[k] = Number(v);
      }
      const spur = liesSpur(fs.readFileSync(P(h, n), 'utf8'));
      console.log(bericht(await spiele(spur), Object.keys(anders).length ? await spiele(spur, anders) : null, anders));
    } else
      console.log(
        fs
          .readFileSync(fileURLToPath(import.meta.url), 'utf8')
          .split('\n')
          .filter((z) => z.startsWith('//'))
          .map((z) => z.slice(3))
          .join('\n'),
      );
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
