// The sources of a study room, on the side of the little server: which files lie in the open room, their words, and the places that were asked about. How they look in the room: public/kern/quellen.js, explained in anleitung/quellen.md
//   raeume/<id>/ein/          a file put in here with the file manager is a source as well: PDF, text, table, picture
//   raeume/<id>/liest.json    what he is reading right now (written here)
//   meine-quellen/            the one folder of this computer that can be reached from inside the room: „Quelle holen“ takes a copy out of it (themen.mjs)
//   node quellen.mjs                                             the sources of the open room, what he reads, where he asked
//   node quellen.mjs lies <source> [page]                        the words of a source, or of one page
//   node quellen.mjs zeig <source> <page> ["quotation"]          opens the page in front of him, the quotation lights up. Only if these words stand there
//   node quellen.mjs beleg <source> <page> "quotation" [--von <role>]    what an answer rests on: the place lights up, he opens it himself
import fs from 'node:fs';
import { join, extname, basename } from 'node:path';
import { liesRaum, offener, gibHinein, tauf, imWeissen } from './raeume.mjs';
import * as arbeit from './arbeit.mjs';
import * as themen from './themen.mjs';
import * as darstellung from './darstellung.mjs';
import { DATEI, kurz } from './raum-daten.mjs';
import { nimm, lese } from './tuer.mjs';
import { hoertZu } from './runde.mjs';
import { lies, merke, weg, mitAntworten, belege, putz, TEXT } from './stellen.mjs';
import { ausText, alsText, finde } from './public/kern/quellen-text.js';
import * as papiere from './papiere.mjs';
const NAME = /^[\w-]{1,60}$/,
  GROSS = 25 * 1024 * 1024,
  E = (h, id) => join(h, 'raeume', id, 'ein'),
  ART = { document: 'pdf', text: 'text', data: 'data', image: 'image' },
  TYP = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };
const schreibe = (p, d) => {
    fs.mkdirSync(join(p, '..'), { recursive: true });
    fs.writeFileSync(p + '.neu', JSON.stringify(d));
    fs.renameSync(p + '.neu', p);
  },
  liesJson = (p) => {
    try {
      return fs.statSync(p).size > 65536 ? null : lese(fs.readFileSync(p, 'utf8'));
    } catch {
      return null;
    }
  };
const deutsch = (h) => {
  let s = '';
  try {
    s = fs.readFileSync(join(h, 'sprache.txt'), 'utf8').trim();
  } catch {}
  return /^de/i.test(s || Intl.DateTimeFormat().resolvedOptions().locale);
};
const raumVon = (h) => {
  const id = offener(h),
    r = id && liesRaum(h, id);
  return r && r.type === 'study' ? r : null;
};

// the example comes in once, as files of this room, so that an AI can read them like any other. Put away, they stay away
function beispiel(h, r) {
  if (r.guest || !r.sample) return false;
  const m = join(h, 'raeume', r.id, 'beispiel.txt'),
    von = join(h, 'beispiele', 'quellen', r.sample, deutsch(h) ? 'de' : 'en');
  if (fs.existsSync(m) || !fs.existsSync(von)) return false;
  fs.mkdirSync(E(h, r.id), { recursive: true });
  fs.writeFileSync(m, new Date().toISOString() + '\n');
  if (r.inputs.length) return false;
  for (const f of fs.readdirSync(von).sort()) {
    const a = extname(f).slice(1).toLowerCase();
    if (!Object.hasOwn(DATEI, a)) continue;
    fs.copyFileSync(join(von, f), join(E(h, r.id), f));
    gibHinein(h, r.id, { kind: DATEI[a], ref: f, title: kurz(f, 60) }, 'room');
  }
  return true;
}
// files laid into the folder by hand. One that is still being copied waits until its size stays the same
const gross = new Map();
function ausOrdner(h, r) {
  if (r.guest) return false;
  let l;
  try {
    l = fs.readdirSync(E(h, r.id), { withFileTypes: true });
  } catch {
    return false;
  }
  let neu = false;
  for (const f of l) {
    const a = extname(f.name).slice(1).toLowerCase();
    if (
      !f.isFile() ||
      f.name.startsWith('.') ||
      f.name.endsWith(TEXT) ||
      /^studie-w\d+\.md$/.test(f.name) /* on its way in, papiere.mjs */ ||
      !Object.hasOwn(DATEI, a) ||
      r.inputs.some((i) => i.ref === f.name)
    )
      continue;
    const p = join(E(h, r.id), f.name),
      s = fs.statSync(p, { throwIfNoEntry: false });
    if (!s?.size || s.size > GROSS || Date.now() - s.mtimeMs < 0) continue;
    if (gross.get(p) !== s.size) {
      gross.set(p, s.size);
      continue;
    }
    gross.delete(p);
    try {
      gibHinein(h, r.id, { kind: DATEI[a], ref: f.name, title: kurz(f.name, 60) });
      neu = true;
    } catch (e) {
      console.error('Quellen', e.message);
    }
  }
  return neu;
}

const quelleVon = (r, wort) => {
  const w = String(wort ?? '').toLowerCase();
  return (
    r.inputs.find((i) => i.id === w) ??
    r.inputs.find((i) => (i.ref ?? '').toLowerCase() === w || i.title.toLowerCase() === w) ??
    r.inputs.find((i) => w.length > 2 && i.title.toLowerCase().includes(w)) ??
    null
  );
};
const textVon = (h, r, x) => {
  const p = x.ref && join(E(h, r.id), basename(x.ref));
  try {
    return ausText(fs.readFileSync(p + TEXT, 'utf8'));
  } catch {
    return null;
  }
};
export function uebersicht(h) {
  const r = raumVon(h);
  if (!r) return { room: null };
  const da = r.inputs.filter((i) => (i.ref && ART[i.kind]) || i.url).slice(-24),
    d = mitAntworten(h, r.id),
    z = liesJson(join(h, 'raeume', r.id, 'zeig.json')),
    st = papiere.stand(h, r.id),
    fund = (i) => {
      const t = i.ref && st.hits[i.ref];
      return t ? { find: { line: t.line, pdf: !!t.pdf, keep: t.keep, fetch: t.fetch } } : {};
    };
  return {
    room: r.id,
    guest: !!r.guest,
    listens: hoertZu(h),
    title: r.title,
    unnamed: r.unnamed === true,
    sources: da.map((i) => ({
      id: i.id,
      art: i.url ? 'link' : ART[i.kind],
      title: i.title.replace(/\.(pdf|txt|md|csv|json|png|jpe?g|webp)$/i, ''),
      by: i.by,
      nr: i.nr,
      read: !!i.ref && fs.existsSync(join(E(h, r.id), basename(i.ref)) + TEXT),
      ...fund(i),
    })),
    ...(st.state ? { search: { q: st.q, at: st.at, state: st.state, n: st.n, key: !!papiere.schluessel(h) } } : {}),
    places: d.places.filter((p) => da.some((i) => i.id === p.source)).slice(-60),
    ...(z && Date.now() - z.at < 60000 ? { show: z } : {}),
    ...(r.guest ? {} : { ...themen.uebersicht(h, r), view: darstellung.ansicht(h, r) }),
  };
}
export function zeig(h, wort, seite, zitat = '') {
  const r = raumVon(h);
  if (!r) throw new Error('Kein Studienraum ist offen');
  const x = quelleVon(r, wort);
  if (!x) throw new Error(`Diese Quelle liegt nicht hier. Da sind: ${r.inputs.map((i) => i.title).join(', ') || 'keine'}`);
  let n = Number(seite) || 1;
  if (zitat) {
    const w = textVon(h, r, x);
    if (w) {
      const da = [n - 1, ...w.keys()].find((i) => w[i] && finde(w[i], zitat) >= 0);
      if (da === undefined) throw new Error('Diese Worte stehen nicht in der Quelle');
      n = da + 1;
    }
  }
  schreibe(join(h, 'raeume', r.id, 'zeig.json'), { source: x.id, page: n, text: putz(zitat, 600), at: Date.now() });
  return { title: x.title, page: n };
}

export function quellen(hier, { seite = null } = {}) {
  const hoerer = new Set();
  let steht = '',
    wache = null,
    wo = null,
    warte = null;
  const bald = () => {
    clearTimeout(warte);
    warte = setTimeout(schau, 90);
  };
  const schau = () => {
    let n;
    try {
      let r = raumVon(hier);
      if (r) {
        if (beispiel(hier, r) || ausOrdner(hier, r)) r = raumVon(hier);
        if (wo !== r.id) {
          wache?.close();
          wache = null;
          wo = r.id;
          fs.mkdirSync(E(hier, r.id), { recursive: true });
          try {
            wache = fs
              .watch(join(hier, 'raeume', r.id), (_, f) => {
                if (!/\.neu$|^liest|^ohr|^agent/.test(f ?? '')) bald();
              })
              .on('error', () => {});
          } catch {}
        }
      }
      n = JSON.stringify(uebersicht(hier));
    } catch (e) {
      return console.error('Quellen', e.message);
    }
    if (n === steht) return;
    steht = n;
    for (const r of hoerer) r.write(`event: quellen\ndata: ${n}\n\n`);
  };
  try {
    fs.mkdirSync(join(hier, 'raeume'), { recursive: true });
    fs.watch(join(hier, 'raeume'), bald).on('error', () => {});
  } catch {}
  setInterval(schau, 2500).unref();
  schau();
  const sende = (r, c, x) => {
    r.writeHead(c, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    r.end(JSON.stringify(x));
  };
  return (pfad, q, r) => {
    if (pfad === '/quellen.json' && q.method === 'GET') {
      schau();
      sende(r, 200, JSON.parse(steht || '{"room":null}'));
      return true;
    }
    if (pfad === '/quellen' && q.method === 'GET') {
      r.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
      r.write(`event: quellen\ndata: ${steht}\n\n`);
      hoerer.add(r);
      q.on('close', () => hoerer.delete(r));
      return true;
    }
    // the file itself, only for the reader of the room: never as a page that could run something
    if (pfad === '/quellen/datei' && q.method === 'GET') {
      const s = new URL(q.url, 'http://x').searchParams,
        w = liesRaum(hier, s.get('room')),
        x = w?.inputs.find((i) => i.id === s.get('id') && i.ref && ART[i.kind]),
        p = x && join(E(hier, w.id), basename(x.ref)),
        st = p && fs.statSync(p, { throwIfNoEntry: false });
      if (!st?.isFile()) {
        sende(r, 404, {});
        return true;
      }
      r.writeHead(200, {
        'content-type': TYP[extname(p).slice(1).toLowerCase()] ?? 'text/plain; charset=utf-8',
        'content-length': st.size,
        'cache-control': 'no-store',
        'content-disposition': 'attachment',
        'content-security-policy': "default-src 'none'; sandbox",
      });
      fs.createReadStream(p)
        .on('error', () => r.destroy())
        .pipe(r);
      return true;
    }
    // the key for looking up studies: whether there is one, never which
    if (pfad === '/quellen/schluessel' && q.method === 'GET') {
      sende(r, 200, { key: !!papiere.schluessel(hier) });
      return true;
    }
    if (pfad === '/quellen/schluessel' && q.method === 'POST') {
      nimm(q, r, 1024, async (v) => {
        if (v.away === true) papiere.ohneSchluessel(hier);
        const said = v.away === true ? 'away' : await papiere.setzeSchluessel(hier, v.key);
        sende(r, 200, { said, key: !!papiere.schluessel(hier) });
        schau();
      });
      return true;
    }
    if (!['/quellen', '/quellen/text', '/quellen/schluessel'].includes(pfad)) return false;
    if (q.method !== 'POST') {
      sende(r, 405, {});
      return true;
    }
    if (pfad === '/quellen/text') {
      nimm(q, r, 12e6, (v) => {
        const w = liesRaum(hier, v.room),
          x = w?.inputs.find((i) => i.id === v.id && i.ref && ART[i.kind]);
        if (!x || w.guest || !Array.isArray(v.pages) || v.pages.length > 1000) return sende(r, 400, {});
        const l = v.pages.map((s) =>
          (Array.isArray(s) ? s : [])
            .slice(0, 600)
            .map((t) => ({ text: putz(t, 8000) }))
            .filter((b) => b.text),
        );
        fs.writeFileSync(join(E(hier, w.id), basename(x.ref)) + TEXT, alsText(putz(x.title, 80), l));
        sende(r, 200, {});
        schau();
      });
      return true;
    }
    nimm(q, r, 16384, (v) => {
      const w = raumVon(hier);
      if (!w || v.room !== w.id) return sende(r, 409, {});
      if (v.looks !== undefined) {
        const l = v.looks,
          x = l && w.inputs.find((i) => i.id === l.source);
        schreibe(
          join(hier, 'raeume', w.id, 'liest.json'),
          x ? { source: x.id, title: x.title, page: Number(l.page) || 1, text: putz(l.text, 600), at: new Date().toISOString() } : null,
        );
        if (!w.guest && (x || !imWeissen(hier)))
          arbeit.liest(hier, w.id, x ? { source: x.id, title: x.title, page: Number(l.page) || 1, text: putz(l.text, 200) } : null);
        /* going out closes the sheet as well, that is not putting it away */ return sende(r, 200, {});
      }
      if (typeof v.view === 'boolean') {
        darstellung.stelle(hier, w, v.view);
        return sende(r, 200, {});
      }
      if (w.guest) return sende(r, 422, {});
      if (v.topic && typeof v.topic === 'object') {
        try {
          const a = themen.tu(hier, w, v.topic);
          sende(r, 200, a);
        } catch (e) {
          sende(r, 422, { error: kurz(e.message, 200) });
        }
        return schau();
      }
      if (typeof v.form === 'string') {
        const ok = darstellung.setze(hier, w.id, v.form);
        if (ok) darstellung.stelle(hier, w);
        sende(r, ok ? 200 : 422, {});
        return schau();
      }
      if (typeof v.take === 'string') {
        try {
          const x = themen.nimmDatei(hier, w, v.take);
          sende(r, 200, { id: x.id, title: x.title });
        } catch (e) {
          sende(r, 422, { error: kurz(e.message, 200) });
        }
        return schau();
      }
      if (typeof v.page === 'string') {
        if (!seite) return sende(r, 404, {});
        themen
          .nimmSeite(hier, w.id, v.page, seite)
          .then(
            (x) => sende(r, 200, { id: x.id, title: x.title }),
            (e) => sende(r, 422, { error: kurz(e.message, 200) }),
          )
          .finally(schau);
        return;
      }
      if (v.mark) {
        const s = merke(hier, w, v.mark);
        sende(r, s ? 200 : 400, s ? { id: s.id } : {});
        return schau();
      }
      if (typeof v.search === 'string') {
        if (!v.direct && papiere.kiHoert(hier, w)) return sende(r, 200, { ai: true });
        if (putz(v.search, 200).length < 3) return sende(r, 400, {});
        if (w.unnamed) tauf(hier, w.id, putz(v.search, 40));
        papiere.suche(hier, w.id, v.search).then(schau, (e) => console.error('Papersuche', e.message));
        schau();
        return sende(r, 200, { ai: false });
      }
      if (typeof v.keep === 'string') {
        sende(r, 200, { ok: papiere.behalte(hier, w.id, v.keep) });
        return schau();
      }
      if (typeof v.full === 'string') {
        papiere.volltext(hier, w.id, v.full).then(
          (x) => {
            if (x) schreibe(join(hier, 'raeume', w.id, 'zeig.json'), { source: x.id, page: 1, text: '', at: Date.now() });
            schau();
          },
          (e) => console.error('Volltext', e.message),
        );
        schau();
        return sende(r, 200, {});
      }
      if (typeof v.unmark === 'string') {
        sende(r, 200, { ok: weg(hier, w.id, v.unmark) });
        return schau();
      }
      sende(r, 400, {});
    });
    return true;
  };
}

if (process.argv[1] && import.meta.filename === fs.realpathSync(process.argv[1])) {
  const hier = import.meta.dirname,
    [tat, ...rest] = process.argv.slice(2),
    f = [],
    o = {};
  for (let i = 0; i < rest.length; i++)
    if (rest[i].startsWith('--')) o[rest[i].slice(2)] = rest[++i];
    else f.push(rest[i]);
  try {
    const r = raumVon(hier);
    if (!r) throw new Error('Kein Studienraum ist offen');
    if (!tat) {
      const u = uebersicht(hier),
        l = liesJson(join(hier, 'raeume', r.id, 'liest.json'));
      console.log(
        [
          `Raum ${r.id}: ${r.title}`,
          ...u.sources.map((s) => `  ${s.id} ${s.title} (${s.art}${s.read ? ', gelesen' : ''})`),
          l?.source
            ? `Er liest gerade: ${l.title}, Seite ${l.page}${l.text ? `, die Stelle „${kurz(l.text, 300)}“` : ''}`
            : 'Er liest gerade nichts.',
          ...u.places.map(
            (p) =>
              `  Stelle ${p.id}, ${u.sources.find((s) => s.id === p.source)?.title}, Seite ${p.page}, von ${p.by}: „${kurz(p.text, 120)}“${p.asks.map((a) => `\n    Frage: ${a.q}\n    Antwort: ${a.a ?? 'noch keine'}`).join('')}`,
          ),
        ].join('\n'),
      );
    } else if (tat === 'lies') {
      const x = quelleVon(r, f[0]);
      if (!x) throw new Error('Diese Quelle liegt nicht hier');
      const w = textVon(hier, r, x);
      if (!w) throw new Error('Der Raum hat sie noch nicht gelesen. Die Datei liegt in ' + join(E(hier, r.id), x.ref ?? ''));
      console.log(f[1] ? (w[f[1] - 1] ?? []).map((b) => b.text).join('\n\n') : alsText(x.title, w));
    } else if (tat === 'zeig') {
      const z = zeig(hier, f[0], f[1], f[2]);
      console.log(`Vor ihm steht: ${z.title}, Seite ${z.page}`);
    } else if (tat === 'beleg') {
      const b = belege(hier, r, o.von ?? 'researcher', [{ file: quelleVon(r, f[0])?.ref, page: Number(f[1]), quote: f[2] }]);
      if (!b.found.length) throw new Error('Diese Worte stehen nicht in der Quelle');
      console.log(`Belegt: Seite ${b.found[0].page}`);
    } else throw new Error('Es gehen: lies, zeig, beleg');
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
