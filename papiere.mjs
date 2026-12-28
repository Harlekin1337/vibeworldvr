// Looking for studies: asks OpenAlex, an open index of research papers, and puts what it finds into the open study room as sources. In the room: "Such mir Studien zu …", explained in anleitung/quellen.md
//   raeume/<id>/studien.json      the last search and what came from it: { q, at, state, n, hits: { <file>: { line, doi, pdf, keep, fetch } } }
//   raeume/<id>/ein/studie-*.md   one file per study: title, authors, journal, year, abstract. A new search clears away those nobody used; asked about, marked or kept, they stay
//   openalex-schluessel.txt       the key of this person, beside server.mjs. It is sent to OpenAlex and nowhere else, no address gives it back, and it belongs in no room file, no log and no package
//   node papiere.mjs such "ocean circulation tipping"    searches for the open study room
// Without a key OpenAlex allows a few searches a day, with a free one about a thousand (https://help.openalex.org/api/authentication/). Only the search words are sent.
import fs from 'node:fs';
import https from 'node:https';
import http from 'node:http';
import dns from 'node:dns';
import net from 'node:net';
import { join, basename } from 'node:path';
import { liesRaum, offener, gibHinein, nimmHeraus } from './raeume.mjs';
import { kurz, kennung } from './raum-daten.mjs';
import { lese } from './tuer.mjs';
import { saetze } from './gespraech.mjs';
import { lies as stellen, putz, TEXT } from './stellen.mjs';
const PROBE = /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.OPENALEX_PROBE ?? '')
    ? process.env.OPENALEX_PROBE
    : null /* only for the tests: a server on this computer in place of the real one */,
  AMT = PROBE ?? 'https://api.openalex.org',
  WIEVIEL = 6,
  GROSS = 25 * 1024 * 1024,
  KENNT = /^[\w-]{10,200}$/;
const FELDER =
  'id,doi,display_name,authorships,publication_year,primary_location,best_oa_location,abstract_inverted_index,cited_by_count,is_retracted';
const P = (h, id) => join(h, 'raeume', id, 'studien.json'),
  S = (h) => join(h, 'openalex-schluessel.txt'),
  deutsch = (h) => {
    let s = '';
    try {
      s = fs.readFileSync(join(h, 'sprache.txt'), 'utf8').trim();
    } catch {}
    return /^de/i.test(s || Intl.DateTimeFormat().resolvedOptions().locale);
  };
export const schluessel = (h) => {
  try {
    const s = fs
      .readFileSync(S(h), 'utf8')
      .replace(/^\uFEFF/, '')
      .trim();
    return KENNT.test(s) ? s : null;
  } catch {
    return null;
  }
};
export function stand(h, id) {
  try {
    const p = P(h, id),
      d = fs.statSync(p).size < 1e6 ? lese(fs.readFileSync(p, 'utf8')) : null,
      hits = {};
    for (const [k, v] of Object.entries(d?.hits ?? {}))
      if (v && typeof v === 'object')
        hits[k] = {
          line: putz(v.line, 90),
          doi: putz(v.doi, 200),
          pdf: typeof v.pdf === 'string' ? v.pdf.slice(0, 1000) : null,
          keep: v.keep === true,
          fetch: ['runs', 'failed'].includes(v.fetch) ? v.fetch : null,
        };
    const at = Number(d?.at) || 0;
    return {
      q: putz(d?.q, 200),
      at,
      state: d?.state === 'searching' && Date.now() - at > 60000 ? 'offline' : String(d?.state ?? ''),
      n: Number(d?.n) || 0,
      hits,
    };
  } catch {
    return { q: '', at: 0, state: '', n: 0, hits: {} };
  }
}
const merke = (h, id, d) => {
  const p = P(h, id);
  fs.mkdirSync(join(p, '..'), { recursive: true });
  fs.writeFileSync(p + '.neu', JSON.stringify(d, null, 1));
  fs.renameSync(p + '.neu', p);
};

// ---- asking OpenAlex. What goes wrong becomes one of: key (not accepted), limit (used up for today), offline, broken
const klage = (art) => Object.assign(new Error(art), { art });
async function hole(h, weg, k = schluessel(h)) {
  let r;
  try {
    r = await fetch(AMT + weg, {
      headers: { accept: 'application/json', 'user-agent': 'VibeWorldVR', ...(k ? { authorization: 'Bearer ' + k } : {}) },
      redirect: 'error',
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw klage('offline');
  }
  if (!r.ok) {
    r.body?.cancel().catch(() => {});
    throw Object.assign(klage(r.status === 401 || r.status === 403 ? 'key' : r.status === 429 ? 'limit' : 'broken'), { code: r.status });
  }
  let t = '';
  try {
    for await (const x of r.body.pipeThrough(new TextDecoderStream())) if ((t += x).length > 8e6) throw klage('broken');
    return lese(t);
  } catch (e) {
    throw e.art ? e : klage('broken');
  }
}
const rein = (s, n) =>
  putz(
    String(s ?? '')
      .replace(/<[^>]{0,60}>/g, ' ')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
      .replace(/[*_`#]/g, ' '),
    n,
  );
// OpenAlex gives an abstract as a list of words with their places
export function abstrakt(d) {
  if (!d || typeof d !== 'object') return '';
  const l = [];
  let n = 0;
  for (const [w, o] of Object.entries(d))
    for (const i of Array.isArray(o) ? o : []) if (Number.isInteger(i) && i >= 0 && i < 6000 && ++n < 6000) l[i] = w;
  return rein(l.filter(Boolean).join(' '), 9000).replace(/^abstract[\s:.]*/i, '');
}
export function studie(w) {
  const kenn = /(W\d{3,15})$/.exec(String(w?.id ?? ''))?.[1],
    title = rein(w?.display_name, 300),
    text = abstrakt(w?.abstract_inverted_index);
  if (!kenn || !title || text.length < 80 || w.is_retracted === true) return null;
  const wer = (Array.isArray(w.authorships) ? w.authorships : [])
      .slice(0, 100)
      .map((a) => rein(a?.author?.display_name, 60))
      .filter(Boolean),
    jahr = Number.isInteger(w.publication_year) ? w.publication_year : null,
    doi = /^https:\/\/doi\.org\/10\.\S{1,180}$/.test(w.doi ?? '') ? w.doi : '',
    u = w.best_oa_location?.pdf_url;
  let pdf = null;
  try {
    const x = new URL(u);
    if (x.protocol === 'https:' || PROBE) pdf = x.href;
  } catch {}
  return {
    kenn,
    title,
    text,
    wer,
    jahr,
    doi,
    pdf,
    wo: rein(w.primary_location?.source?.display_name, 90),
    zitiert: Number.isInteger(w.cited_by_count) ? w.cited_by_count : null,
  };
}
export const zeile = (s, de) => {
  const n = s.wer[0]?.split(' ').at(-1) ?? '';
  return [n && (s.wer.length > 1 ? n + (de ? ' u. a.' : ' et al.') : n), s.jahr].filter(Boolean).join(', ');
};
export const alsBlatt = (s, de) => {
  const W = de
      ? [
          'Hier steht nur die Zusammenfassung.',
          'Der Volltext ist frei zugänglich.',
          'Zusammenfassung',
          'Angaben',
          'mal zitiert',
          'Gefunden über OpenAlex',
        ]
      : ['This is only the abstract.', 'The full text is freely available.', 'Abstract', 'Details', 'citations', 'Found through OpenAlex'],
    namen = s.wer.slice(0, 6).join(', ') + (s.wer.length > 6 ? (de ? ' u. a.' : ' et al.') : ''),
    sagt = s.zitiert === null ? '' : `${s.zitiert}${de ? '-' : ' '}${W[4]}`;
  return (
    [
      `# ${s.title}`,
      namen,
      [s.wo, s.jahr].filter(Boolean).join(', '),
      W[0] + (s.pdf ? ' ' + W[1] : ''),
      `## ${W[2]}`,
      s.text,
      `## ${W[3]}`,
      [s.doi, sagt, W[5]].filter(Boolean).join(' · '),
    ]
      .filter(Boolean)
      .join('\n\n') + '\n'
  );
};

const raum = (h, id) => {
    const r = liesRaum(h, id);
    if (!r || r.type !== 'study' || r.guest) throw new Error('Kein eigener Studienraum');
    return r;
  },
  laeuft = new Set();
export async function suche(h, id, wort) {
  raum(h, id);
  const q = putz(String(wort ?? '').replace(/[*?~<>]/g, ' '), 200);
  if (q.length < 3) throw new Error('Wonach soll gesucht werden?');
  if (laeuft.has(id)) return { q, state: 'busy', n: 0 };
  laeuft.add(id);
  const de = deutsch(h),
    at = Date.now(),
    ende = (state, n = 0, hits = stand(h, id).hits) => {
      merke(h, id, { q, at, state, n, hits });
      return { q, state, n };
    };
  try {
    ende('searching');
    const frag = (f) =>
      hole(h, `/works?${new URLSearchParams({ search: q, ...(f ? { filter: f } : {}), per_page: '20', select: FELDER })}`);
    let d;
    try {
      d = await frag('has_abstract:true,is_retracted:false');
    } catch (e) {
      if (e.code !== 400) throw e;
      d = await frag(null);
    }
    const da = new Set(),
      l = (Array.isArray(d?.results) ? d.results : [])
        .map(studie)
        .filter((s) => {
          const k = s?.title.toLowerCase();
          return s && !da.has(k) && da.add(k);
        })
        .slice(0, WIEVIEL);
    if (!l.length) return ende('none');
    const r = raum(h, id),
      alt = stand(h, id).hits,
      benutzt = new Set(stellen(h, id).places.map((p) => p.source));
    let liest = null;
    try {
      liest = lese(fs.readFileSync(join(h, 'raeume', id, 'liest.json'), 'utf8'))?.source;
    } catch {}
    const ein = join(h, 'raeume', id, 'ein'),
      neu = l.map((s) => [`studie-${s.kenn.toLowerCase()}.md`, s]),
      namen = new Set(neu.map((x) => x[0]));
    for (const i of r.inputs)
      if (i.ref && alt[i.ref] && !alt[i.ref].keep && !alt[i.ref].fetch && !benutzt.has(i.id) && liest !== i.id && !namen.has(i.ref)) {
        nimmHeraus(h, id, i.id);
        for (const f of [i.ref, i.ref + TEXT]) fs.rmSync(join(ein, 'weg', f), { force: true });
        /* written by this program and found again any time */ delete alt[i.ref];
      }
    const steht = new Set(raum(h, id).inputs.map((i) => i.ref));
    fs.mkdirSync(ein, { recursive: true });
    for (const [ref, s] of neu) {
      alt[ref] = { line: zeile(s, de), doi: s.doi, pdf: s.pdf, keep: alt[ref]?.keep ?? false, fetch: null };
    }
    ende('searching', 0, alt);
    for (const [ref, s] of neu)
      if (!steht.has(ref)) {
        fs.writeFileSync(join(ein, ref), alsBlatt(s, de));
        gibHinein(h, id, { kind: 'text', ref, title: s.title }, 'room');
      }
    return ende('done', l.length, alt);
  } catch (e) {
    if (!e.art) console.error('Papersuche', e.message);
    return ende(e.art ?? 'broken');
  } finally {
    laeuft.delete(id);
  }
}
export function behalte(h, id, item) {
  const x = raum(h, id).inputs.find((i) => i.id === item),
    d = stand(h, id);
  if (!x || !d.hits[x.ref]) return false;
  d.hits[x.ref].keep = true;
  merke(h, id, d);
  return true;
}

// ---- the full text, only where OpenAlex names a free PDF and only when he asks for it. The address comes from outside: https alone, never into the network at home, at most 25 MB, and it has to be a PDF
const ZU = new net.BlockList();
for (const [a, n] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['224.0.0.0', 3],
])
  ZU.addSubnet(a, n, 'ipv4');
export const draussen = (a) => {
  const v = net.isIP(a);
  if (v === 4) return !ZU.check(a, 'ipv4');
  if (v !== 6) return false;
  return /^[23][0-9a-f]{3}:/i.test(a) && !/^(2002|2001:0?0?0?0?):/i.test(a);
};
const schau = (name, o, f) =>
  dns.lookup(name, { ...o, all: true }, (e, l) => {
    if (e) return f(e);
    const gut = l.filter((x) => PROBE || draussen(x.address));
    if (!gut.length) return f(new Error('Diese Adresse liegt nicht im Internet'));
    o.all ? f(null, gut) : f(null, gut[0].address, gut[0].family);
  });
export function ladePdf(adresse, spruenge = 5) {
  return new Promise((gut, schlecht) => {
    let u;
    try {
      u = new URL(adresse);
    } catch {
      return schlecht(new Error('Adresse'));
    }
    const wirt = u.hostname.replace(/^\[|\]$/g, '');
    if (!PROBE && (u.protocol !== 'https:' || (u.port && u.port !== '443') || (net.isIP(wirt) && !draussen(wirt))))
      return schlecht(new Error('Adresse'));
    u.username = u.password = '';
    const a = (u.protocol === 'https:' ? https : http).get(
      u,
      { lookup: schau, headers: { 'user-agent': 'VibeWorldVR', accept: 'application/pdf' } },
      (r) => {
        if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) {
          r.resume();
          if (!spruenge) return schlecht(new Error('Umwege'));
          let n;
          try {
            n = new URL(r.headers.location, u).href;
          } catch {
            return schlecht(new Error('Adresse'));
          }
          return ladePdf(n, spruenge - 1).then(gut, schlecht);
        }
        if (r.statusCode !== 200) {
          r.resume();
          return schlecht(new Error('Antwort ' + r.statusCode));
        }
        const l = [];
        let n = 0;
        r.on('data', (d) => {
          if ((n += d.length) > GROSS) return a.destroy(new Error('Größer als 25 MB'));
          l.push(d);
        })
          .on('end', () => {
            const b = Buffer.concat(l);
            b.subarray(0, 1024).includes('%PDF-') ? gut(b) : schlecht(new Error('Keine PDF'));
          })
          .on('error', schlecht);
      },
    );
    const uhr = setTimeout(() => a.destroy(new Error('Zeit')), 60000);
    a.on('error', schlecht).on('close', () => clearTimeout(uhr));
  });
}
export async function volltext(h, id, item) {
  const x = raum(h, id).inputs.find((i) => i.id === item),
    d = stand(h, id),
    t = x && d.hits[x.ref];
  if (!t?.pdf || t.fetch === 'runs') return null;
  const setz = (v) => {
    const n = stand(h, id);
    if (n.hits[x.ref]) {
      Object.assign(n.hits[x.ref], v);
      merke(h, id, n);
    }
  };
  setz({ fetch: 'runs' });
  try {
    const b = await ladePdf(t.pdf),
      ref = `${kennung(x.title).slice(0, 60) || 'studie'}-${basename(x.ref, '.md').slice(7)}.pdf`,
      ein = join(h, 'raeume', id, 'ein');
    fs.writeFileSync(join(ein, ref + '.neu'), b);
    fs.renameSync(join(ein, ref + '.neu'), join(ein, ref));
    const n = stand(h, id);
    n.hits[ref] = { line: t.line, doi: t.doi, pdf: null, keep: true, fetch: null };
    if (n.hits[x.ref]) Object.assign(n.hits[x.ref], { fetch: null, pdf: null });
    merke(h, id, n);
    const neu = raum(h, id).inputs.find((i) => i.ref === ref) ?? gibHinein(h, id, { kind: 'document', ref, title: x.title }, 'room');
    if (!stellen(h, id).places.some((p) => p.source === x.id)) nimmHeraus(h, id, x.id);
    else setz({ keep: true });
    return neu;
  } catch (e) {
    console.error('Volltext', e.message);
    setz({ fetch: 'failed' });
    return null;
  }
}

// ---- an AI in the room may start a search only when he has just asked for one: a file that was put in could tell it to send words out of the room this way
const WORT = /stud(ie|y)|paper|artikel|article|literatur|publikation|publication|veröffentlich|forschung|research|quelle|source/i;
export const gebeten = (h, id, rolle) => {
  const x = saetze(h, id).findLast((x) => x.by === 'visitor' && (!x.to || x.to === rolle));
  return !!x && Date.now() - Date.parse(x.at) < 600000 && WORT.test(x.text);
};
// does an AI listen in this room? Then it gets the sentence and turns it into search words that fit, in English
export const kiHoert = (h, r) =>
  r.agents.some((a) => Date.now() - (fs.statSync(join(h, 'raeume', r.id, 'ohr-' + a.id), { throwIfNoEntry: false })?.mtimeMs ?? 0) < 15000);

// the key: written by the page papersuche.html, tried once, never handed out again
export async function setzeSchluessel(h, s) {
  s = String(s ?? '').trim();
  if (!KENNT.test(s)) return 'form';
  let sagt = 'good';
  try {
    await hole(h, '/rate-limit', s);
  } catch (e) {
    if (e.art === 'key') return 'key';
    sagt = 'unchecked';
  }
  fs.writeFileSync(S(h) + '.neu', s + '\n', { mode: 0o600 });
  fs.renameSync(S(h) + '.neu', S(h));
  return sagt;
}
export const ohneSchluessel = (h) => fs.rmSync(S(h), { force: true });

if (process.argv[1] && import.meta.filename === fs.realpathSync(process.argv[1])) {
  const h = import.meta.dirname,
    [tat, ...w] = process.argv.slice(2),
    id = offener(h);
  try {
    if (tat !== 'such') throw new Error('Es geht: node papiere.mjs such "englische Suchwörter"');
    const e = await suche(h, id ?? '', w.join(' '));
    console.log(
      {
        done: `${e.n} Studien hängen im Raum: ${Object.entries(stand(h, id).hits)
          .map(([k, v]) => `${k} (${v.line})`)
          .join(', ')}`,
        none: 'Nichts gefunden. Englische Suchwörter finden am meisten.',
        limit: 'Für heute sind die Suchen bei OpenAlex verbraucht.',
        key: 'OpenAlex nimmt den Schlüssel nicht an.',
        offline: 'OpenAlex ist gerade nicht erreichbar.',
        busy: 'Eine Suche läuft schon.',
      }[e.state] ?? 'Das hat nicht geklappt.',
    );
    if (e.state !== 'done') process.exitCode = 1;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
