// Live updates, on the side of the little server: every module of the room gets an address that contains the fingerprint of itself and of everything it builds on.
// The language counts like a change of kern/sprache.js, so choosing another one is a live update too. sprache.txt in the room folder (one word: de, en) sets the language of this house.
// What has not changed keeps its address, so the browser keeps the very same module; only what is new is loaded again. Each state is kept in memory, half copied files never get out.
import fs from 'node:fs';
import { join, dirname, posix } from 'node:path';
import { createHash } from 'node:crypto';
const BEZUG = /(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.{1,2}\/[^'"]+\.js)\2/g;
export function tauschlager(oeffentlich) {
  const lager = new Map(),
    jetzt = new Map();
  const lies = (salz) => {
    const roh = new Map(),
      geh = (ordner) => {
        for (const e of fs.readdirSync(join(oeffentlich, ordner), { withFileTypes: true })) {
          const w = posix.join(ordner, e.name);
          if (e.isDirectory()) geh(w);
          else if (e.name.endsWith('.js')) roh.set(w, fs.readFileSync(join(oeffentlich, w), 'utf8'));
        }
      };
    geh('kern');
    const fertig = new Map(),
      offen = new Set(),
      marke = (w) => {
        if (fertig.has(w)) return fertig.get(w);
        if (offen.has(w)) throw new Error('Kreis in den Bausteinen: ' + w);
        offen.add(w);
        const text = roh.get(w).replace(BEZUG, (ganz, vor, q, ziel) => {
            const z = posix.join(dirname(w), ziel);
            return roh.has(z) ? `${vor}${q}${ziel}?t=${marke(z)}${q}` : ganz;
          }),
          t = createHash('sha256')
            .update(w + '\0' + text + (w === 'kern/sprache.js' ? '\0' + salz : ''))
            .digest('hex')
            .slice(0, 12);
        lager.set(`/${w}?t=${t}`, Buffer.from(text));
        fertig.set(w, t);
        return t;
      };
    const raum = marke('kern/raum.js'),
      tausch = marke('kern/tausch.js');
    let info = {},
      haus = null;
    try {
      haus =
        /^[a-z]{2,3}/.exec(
          fs
            .readFileSync(join(oeffentlich, '..', 'sprache.txt'), 'utf8')
            .trim()
            .toLowerCase(),
        )?.[0] ?? null;
    } catch {}
    try {
      info = JSON.parse(fs.readFileSync(join(oeffentlich, 'fassung.json'), 'utf8'));
    } catch {}
    return JSON.stringify({
      raum: `./kern/raum.js?t=${raum}`,
      tausch: `./kern/tausch.js?t=${tausch}`,
      sprache: haus,
      fassung: info.fassung ?? null,
      neues: String(info.neues ?? '').slice(0, 60),
    });
  };
  const stand = (salz) => {
    try {
      jetzt.set(salz, lies(salz));
    } catch (e) {
      console.error('tausch', e.message);
    }
    return jetzt.get(salz);
  };
  return (q, r) => {
    if (q.method !== 'GET') return false;
    const frage = /^\/stand\.json(?:\?sprache=([a-z]{0,8}))?$/.exec(q.url);
    if (frage) {
      const s = stand(frage[1] ?? '');
      if (!s) return false;
      r.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      r.end(s);
      return true;
    }
    const b = lager.get(q.url);
    if (!b) return false;
    r.writeHead(200, {
      'content-type': 'text/javascript; charset=utf-8',
      'cache-control': 'public, max-age=31536000, immutable',
      'content-length': b.length,
    });
    r.end(b);
    return true;
  };
}
