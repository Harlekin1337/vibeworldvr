// The threads of the project, on the side of the little server. The one source is threads.json in the room folder: the project's own list of threads, copied by a Claude that can read it,
// together with the moment it was read. Nothing is guessed: what the list does not say is not shown, and an old list stops claiming that somebody is working.
//   threads.json       { "gelesen": "<time>", "sessions": [{ "thread_id", "title", "state", "resolved", "last_activity_at", "braucht"?, "satz"?, "ergebnis"? }] }   `satz`, `ergebnis` = the thread's last result, only if it was really read in the thread
//   threads-orte.json  { "<thread_id>": "<id of a place>" }   a thread without an entry gets no light at a place, it is only in the overview
// Threads that belong to a place become ordinary files in `stand` (thread-….json), so that the wire, the watch and the workshop show them like any other work.
import fs from 'node:fs';
import { join } from 'node:path';
import { lese } from './tuer.mjs';
const MIN = 60000,
  FRISCH = 15 * MIN,
  SINKT = 30 * MIN,
  kurz = (s, n) => {
    const t = String(s ?? '')
      .replace(/\s+/g, ' ')
      .trim();
    return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
  };
const ZUSTAND = { working: 'arbeitet', blocked: 'offen', review_ready: 'ansehen', done: 'fertig', failed: 'gescheitert', stopped: 'ruht' };
const lies = (p) => {
  try {
    return fs.statSync(p).size > 65536 ? null : lese(fs.readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
};
const datei = (id) => 'thread-' + id.slice(-12) + '.json';
export function liesThreads(hier, jetzt = Date.now()) {
  const d = lies(join(hier, 'threads.json')),
    gelesen = Date.parse(d?.gelesen),
    orte = lies(join(hier, 'threads-orte.json')) ?? {};
  if (!Array.isArray(d?.sessions) || !(gelesen <= jetzt + MIN)) return { gelesen: null, frisch: false, threads: [] };
  // `blocked` in the list only says that a thread ended with something open, often just "have a look when you like". Orange calls the visitor, so it needs a named reason: `braucht`, or the thread's own report
  const da = new Set(),
    threads = [];
  for (const s of d.sessions) {
    const id = String(s?.thread_id ?? ''),
      grund = kurz(s?.braucht, 60),
      zustand = s?.resolved ? 'erledigt' : s?.state === 'blocked' && grund ? 'braucht' : ZUSTAND[s?.state];
    if (!/^[\w-]{12,120}$/.test(id) || da.has(id) || !zustand || !kurz(s.title, 60)) continue;
    da.add(id);
    const t = Date.parse(s.last_activity_at);
    threads.push({
      id,
      titel: kurz(s.title, 60),
      zustand,
      ort: /^[\w-]{1,40}$/.test(orte[id]) ? orte[id] : null,
      satz: zustand === 'braucht' ? grund : kurz(s.satz, 90),
      ergebnis: s.ergebnis && typeof s.ergebnis === 'object' ? s.ergebnis : null,
      zuletzt: Number.isNaN(t) ? null : t,
    });
  }
  return { gelesen, frisch: jetzt - gelesen < FRISCH, threads };
}
export function threads(hier) {
  const ordner = join(hier, 'stand');
  fs.mkdirSync(ordner, { recursive: true });
  // what the threads report themselves is nearer to the truth than the list: it wins, and there is never a second light
  const eigene = () => {
    const m = new Map();
    for (const f of fs.readdirSync(ordner)) {
      if (!f.endsWith('.json') || f.startsWith('thread-')) continue;
      const d = lies(join(ordner, f)),
        t = fs.statSync(join(ordner, f), { throwIfNoEntry: false })?.mtimeMs;
      if (
        d?.thread &&
        t &&
        ['arbeitet', 'fertig', 'braucht'].includes(d.zustand) &&
        Date.now() - t < (d.zustand === 'arbeitet' ? 12 : d.zustand === 'fertig' ? 30 : 720) * MIN
      )
        m.set(String(d.thread), { zustand: d.zustand, was: kurz(d.was, 60), seit: t });
    }
    return m;
  };
  const blick = () => {
    const l = liesThreads(hier),
      e = eigene();
    for (const t of l.threads) {
      const s = e.get(t.id);
      t.selbst = !!s && s.seit > (l.gelesen ?? 0) - 12 * MIN;
      if (t.selbst) {
        t.zustand = s.zustand;
        t.satz = s.was || t.satz;
        t.zuletzt = s.seit;
      }
    }
    return l;
  };
  const gleiche = () => {
    try {
      const l = blick(),
        jetzt = Date.now(),
        soll = new Map();
      for (const t of l.threads) {
        if (!t.ort || t.selbst) continue;
        const z = t.zustand === 'ansehen' ? 'fertig' : t.zustand,
          wann = z === 'fertig' ? t.zuletzt : l.gelesen;
        if (
          !['arbeitet', 'braucht', 'fertig'].includes(z) ||
          !wann ||
          jetzt - wann > (z === 'fertig' ? SINKT : z === 'braucht' ? 60 * MIN : 12 * MIN)
        )
          continue;
        soll.set(datei(t.id), [
          JSON.stringify({
            titel: kurz(t.titel, 30),
            zustand: z,
            was: t.satz,
            ort: t.ort,
            thread: t.id,
            ...(z === 'fertig' && t.ergebnis ? { ergebnis: t.ergebnis } : {}),
          }),
          wann,
        ]);
      }
      for (const f of fs.readdirSync(ordner))
        if (/^thread-[\w-]+\.json$/.test(f) && !soll.has(f)) fs.rmSync(join(ordner, f), { force: true });
      for (const [f, [text, wann]] of soll) {
        const p = join(ordner, f),
          s = fs.statSync(p, { throwIfNoEntry: false });
        if (s && Math.abs(s.mtimeMs - wann) < 2000 && fs.readFileSync(p, 'utf8') === text) continue;
        fs.writeFileSync(p, text);
        fs.utimesSync(p, new Date(wann), new Date(wann));
      }
    } catch (e) {
      console.error('Threads', e.message);
    }
  };
  gleiche();
  let warte = null;
  try {
    fs.watch(hier, (_, f) => {
      if (!/^threads(-orte)?\.json$/.test(f ?? '')) return;
      clearTimeout(warte);
      warte = setTimeout(gleiche, 200);
    }).on('error', () => {});
  } catch {}
  setInterval(gleiche, 20000).unref();
  return (weg, q, r) => {
    if (weg !== '/threads' || q.method !== 'GET') return false;
    r.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    r.end(JSON.stringify(blick()));
    return true;
  };
}
