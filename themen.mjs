// The topics of a study room, and the ways a source comes in without leaving the headset. On the side of the little server.
// A topic is a room of its own (field `topic`: the study room it belongs to). So its sources, questions, conversation and picture are kept apart by themselves. The study room itself is the first topic: the example lies in it.
//   beispiele/quellen/<name>/    an example: de/ and en/ with its files, thema.json with its title. It becomes a topic when it is opened for the first time
//   meine-quellen/               the one folder that can be seen from inside the room. Files put here on the computer hang ready in the headset; what is taken is copied, the original stays
import fs from 'node:fs';
import { join, extname } from 'node:path';
import { createHash } from 'node:crypto';
import { liesRaum, alleRaeume, gibHinein, neuesThema, tauf, raeumeWeg } from './raeume.mjs';
import { DATEI, kurz, kennung } from './raum-daten.mjs';
import { lese } from './tuer.mjs';
import { saetze } from './gespraech.mjs';
import { ladePdf } from './papiere.mjs';
import { putz } from './stellen.mjs';
import { sterne, sterneAus, merke, lies as ansichtVon } from './darstellung.mjs';
export const ORDNER = 'meine-quellen';
const NAME = /^[\w-]{1,50}$/,
  GROSS = 25 * 1024 * 1024,
  B = (h) => join(h, 'beispiele', 'quellen');
const deutsch = (h) => {
  let s = '';
  try {
    s = fs.readFileSync(join(h, 'sprache.txt'), 'utf8').trim();
  } catch {}
  return /^de/i.test(s || Intl.DateTimeFormat().resolvedOptions().locale);
};
const beispiele = (h) => {
    try {
      return fs
        .readdirSync(B(h))
        .filter((n) => NAME.test(n) && fs.existsSync(join(B(h), n, 'de')))
        .sort();
    } catch {
      return [];
    }
  },
  titelVon = (h, n) => {
    try {
      const d = lese(fs.readFileSync(join(B(h), n, 'thema.json'), 'utf8'));
      return kurz(deutsch(h) ? d.de : d.en, 40) || n;
    } catch {
      return n;
    }
  };
export const grundVon = (h, r) => (r.topic && liesRaum(h, r.topic)?.type === 'study' ? r.topic : r.id);
const alle = (h, g) => alleRaeume(h).filter((r) => r.type === 'study' && !r.guest && (r.id === g || r.topic === g)),
  nurBeispiel = (r) => !!r.sample && r.inputs.length > 0 && r.inputs.every((i) => i.by === 'room');
const weggelegt = (h, r) => (r.topic ? r.archived === true : ansichtVon(h, r.id).away === true);

// put away, never deleted. The study room itself stays a room, only its example leaves the overview
const legeWeg = (h, g, x, on) => (x.id === g ? merke(h, g, { away: on }) : raeumeWeg(h, x.id, on));

export function uebersicht(h, r) {
  const g = grundVon(h, r),
    l = alle(h, g).filter((x) => (x.id !== g || x.inputs.length) && (!x.unnamed || x.inputs.length || x.id === r.id)),
    da = new Set(l.map((x) => x.sample).filter(Boolean));
  const topics = l.map((x) => {
    const n = x.inputs.filter((i) => i.ref || i.url).length,
      b = nurBeispiel(x);
    return {
      id: x.id,
      title: x.id === g && x.sample && b ? titelVon(h, x.sample) : x.title,
      unnamed: x.unnamed === true,
      sources: n,
      asks: saetze(h, x.id).filter((s) => s.by === 'visitor').length,
      opened: x.opened,
      ...(b ? { example: true } : {}),
      ...(weggelegt(h, x) ? { away: true } : {}),
      stars: sterne(h, x),
    };
  });
  topics.sort((a, b) => !!a.example - !!b.example || b.opened.localeCompare(a.opened));
  for (const n of beispiele(h))
    if (!da.has(n) && n !== liesRaum(h, g)?.sample)
      topics.push({
        id: 'beispiel:' + n,
        title: titelVon(h, n),
        sources: fs.readdirSync(join(B(h), n, 'de')).length,
        asks: 0,
        example: true,
        stars: sterneAus(join(B(h), n, deutsch(h) ? 'de' : 'en')),
      });
  return { base: g, topics: topics.slice(0, 60), folder: ordner(h, r) };
}

// what he does with topics: { do: 'new', title? } | { do: 'open', id } → { room } to walk into | { do: 'name', id, title } | { do: 'away', id, on }
export function tu(h, r, v) {
  const g = grundVon(h, r),
    meins = (id) => {
      const x = alle(h, g).find((x) => x.id === id);
      if (!x) throw new Error('Dieses Thema gibt es nicht');
      return x;
    };
  if (v.do === 'new') {
    const titel = putz(v.title, 40),
      leer = !titel && alle(h, g).find((x) => x.topic && x.unnamed && !x.inputs.length && !saetze(h, x.id).length);
    return { room: (leer || neuesThema(h, g, titel)).id };
  }
  if (v.do === 'open') {
    const n = /^beispiel:([\w-]{1,50})$/.exec(String(v.id ?? ''))?.[1];
    if (n) {
      if (!beispiele(h).includes(n)) throw new Error('Dieses Beispiel gibt es nicht');
      return { room: (alle(h, g).find((x) => x.sample === n) ?? neuesThema(h, g, titelVon(h, n), n)).id };
    }
    const x = meins(v.id);
    if (weggelegt(h, x)) legeWeg(h, g, x, false);
    return { room: x.id };
  }
  if (v.do === 'name') {
    const t = putz(v.title, 40);
    if (!t) throw new Error('Kein Name');
    const x = meins(v.id);
    if (x.id === g) throw new Error('Der Studienraum behält seinen Namen');
    tauf(h, x.id, t);
    return { room: x.id };
  }
  if (v.do === 'away') {
    legeWeg(h, g, meins(v.id), v.on !== false);
    return {};
  }
  throw new Error('Das geht hier nicht');
}

// ---- the folder. Only files that lie in it, one step of folders deep; no links that lead somewhere else, no path ever comes from outside
const kenn = (p) => createHash('sha256').update(p).digest('hex').slice(0, 16);
function dateien(h) {
  const o = join(h, ORDNER),
    aus = [];
  try {
    fs.mkdirSync(o, { recursive: true });
    if (!fs.lstatSync(o).isDirectory()) return [];
  } catch {
    return [];
  }
  const schau = (d, vor) => {
    let l = [];
    try {
      l = fs.readdirSync(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const f of l.slice(0, 500)) {
      if (f.name.startsWith('.')) continue;
      if (f.isDirectory() && !vor) {
        schau(join(d, f.name), f.name);
        continue;
      }
      const a = extname(f.name).slice(1).toLowerCase();
      if (!f.isFile() || !Object.hasOwn(DATEI, a)) continue;
      const p = join(d, f.name),
        s = fs.lstatSync(p, { throwIfNoEntry: false });
      if (!s?.isFile() || !s.size || s.size > GROSS) continue;
      aus.push({ id: kenn(vor + '/' + f.name), name: f.name, in: vor, art: a, p, size: s.size, at: Math.round(s.mtimeMs) });
    }
  };
  schau(o, '');
  return aus.sort((a, b) => b.at - a.at).slice(0, 60);
}
export const ordner = (h, r) => ({
  name: ORDNER,
  files: dateien(h).map((f) => ({
    id: f.id,
    title: kurz(f.name.replace(/\.\w+$/, ''), 60),
    in: kurz(f.in, 40),
    art: f.art,
    here: r.inputs.some((i) => i.title === kurz(f.name, 60)),
  })),
});
const freier = (o, name, a) => {
    const b = kennung(name) || 'datei';
    let ref = `${b}.${a}`;
    for (let i = 2; fs.existsSync(join(o, ref)) || fs.existsSync(join(o, 'weg', ref)); i++) ref = `${b}-${i}.${a}`;
    return ref;
  },
  ein = (h, id) => {
    const o = join(h, 'raeume', id, 'ein');
    fs.mkdirSync(o, { recursive: true });
    return o;
  };
const legeAb = (h, id, name, a, daten, titel) => {
  const o = ein(h, id),
    ref = freier(o, name, a),
    halb = join(o, '.' + ref + '.neu');
  if (typeof daten === 'function') daten(halb);
  else fs.writeFileSync(halb, daten);
  fs.renameSync(halb, join(o, ref));
  const x = gibHinein(h, id, { kind: DATEI[a], ref, title: kurz(titel, 60) });
  if (liesRaum(h, id)?.unnamed) tauf(h, id, kurz(titel.replace(/\.\w{2,4}$/, ''), 40));
  return x;
};
export function nimmDatei(h, r, id) {
  const f = /^[0-9a-f]{16}$/.test(id) && dateien(h).find((f) => f.id === id);
  if (!f) throw new Error('Diese Datei liegt nicht mehr im Ordner');
  if (r.inputs.some((i) => i.title === kurz(f.name, 60))) throw new Error('Diese Datei liegt schon hier');
  const fd = fs.openSync(f.p, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0));
  let b;
  try {
    const s = fs.fstatSync(fd);
    if (!s.isFile() || s.size > GROSS) throw new Error('Größer als 25 MB');
    b = fs.readFileSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  const k = b.subarray(0, 12).toString('latin1'),
    echt =
      {
        pdf: k.startsWith('%PDF'),
        png: k.startsWith('\x89PNG'),
        jpg: k.startsWith('\xff\xd8'),
        jpeg: k.startsWith('\xff\xd8'),
        webp: k.slice(8, 12) === 'WEBP',
      }[f.art] ?? !b.subarray(0, 12).includes(0);
  if (!echt) throw new Error('Der Inhalt passt nicht zur Endung');
  return legeAb(h, r.id, f.name.slice(0, -f.art.length - 1), f.art, b, f.name);
}

// ---- a page that is open in a portal: its words come in as a text, with the address they were taken from. A PDF comes in as it is
export async function nimmSeite(h, id, portal, seite) {
  if (!/^[\w-]{1,60}$/.test(portal)) throw new Error('Diese Seite ist nicht mehr offen');
  const s = await seite(portal);
  if (!s) throw new Error('Diese Seite ist nicht mehr offen');
  const r = liesRaum(h, id),
    titel = putz(s.title, 90) || putz(new URL(s.url).hostname, 60);
  if (!r || r.guest) throw new Error('Dieses Thema ist nicht mehr offen');
  if (s.pdf) return legeAb(h, id, titel, 'pdf', await ladePdf(s.url), titel);
  const text = String(s.text ?? '')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, '')
    .slice(0, 400000)
    .trim();
  if (text.replace(/\s/g, '').length < 120) throw new Error('Auf dieser Seite steht zu wenig Text');
  const de = deutsch(h),
    wann = new Date().toLocaleDateString(de ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return legeAb(
    h,
    id,
    titel,
    'md',
    `# ${titel}\n\n${de ? 'Quelle' : 'Source'}: ${putz(s.url, 400)} (${de ? 'geholt am' : 'taken on'} ${wann})\n\n${text}\n`,
    titel,
  );
}
