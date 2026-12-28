// The saved rooms, on the side of the little server: which there are, which one is open, what lies in each, who works there.
//   raeume/<id>.json        one room (format: raum-daten.mjs, explained in anleitung/raeume.md)
//   raeume/<id>/ein/        files that somebody gave into it      raeume/<id>/aus/   how a finished thing is opened again
//   raeume/jetzt.json       { "room": "<id>" }: the open one. Whatever comes into being while it is open is entered in it by itself
// For the AI, in the folder of the room:
//   node raeume.mjs                                                       all rooms
//   node raeume.mjs neu "Title" [--worum "…"] [--in a,b] [--out a,b] [--wie <room>]      make one (it is not opened)
//   node raeume.mjs nenne <room> "Title" [--art map|workshop|quiet|landscape] [--worum "…"] [--in a,b] [--out a,b]            its name, what it is about, what goes in and comes out
//   node raeume.mjs hier                                                 where he is right now, what he sees, and all about the open room (for a voice call)
//   node raeume.mjs lies <room> [<role>]                                  everything that is needed to go on there, as text
//   node raeume.mjs warte <room> <role> [seconds]                         waits until something comes for this role, prints the task; code 3 = nothing came. Run it in the background
//   node raeume.mjs sag <room> "answer" [--von <role>] [--auf <nr>]        answers him in the room, `denkt <room> --von <role>` keeps the sign on during longer work (gespraech.mjs)
//   node raeume.mjs gib <room> <file|address|"text"> [--titel "…"] [--von <role>]        give something in
//   node raeume.mjs fertig <room> <kind> [<ref|address>] --titel "…" [--von <role>] [--aus <id;id>] [--stand draft|approved|published] [--ziel "…"]     something has come out
//   node raeume.mjs agent <room> <role> [--name "…"] [--aufgabe "…"] [--gestalt orb] [--nimmt a,b] [--gibt a,b] [--weg]
//   node raeume.mjs skill <room> "Name" [--quelle "folder or address"] [--weg]     node raeume.mjs anbindung <room> "Name" [--weg]
//   node raeume.mjs stil <room>                                           how things look and are made there (raeume/<id>/design.md, stil.mjs)
//   node raeume.mjs stil <room> regel "…" [--weil "his words"] [--teil light] [--statt <nr>] [--von person]      one rule more, or in place of another.   stil <room> weg <nr>
//   node raeume.mjs stil <room> wert colors.primary=#… typography.h1.fontFamily=…      exact values.   stil <room> nimm <DESIGN.md>      take over one that exists
//   node raeume.mjs stil <room> pruef <file.html|file.css>                compares a page with it, code 1 = something does not fit
//   node raeume.mjs gibweiter <room> <file.json> [--als "your name"] [--lizenz CC-BY-4.0]      how this room works, as a file for somebody else (never what lies in it)
//   node raeume.mjs nimmauf <file.json>                                  adds a room from such a file, as a guest
//   node raeume.mjs verknuepfe <room> <other> --weil "…"                   node raeume.mjs suche "words"
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import { join, extname, basename, resolve } from 'node:path';
import {
  pruefe,
  wie,
  errate,
  titelAus,
  besetze,
  weckt,
  alsAuftrag,
  alsDatei,
  ausDatei,
  eigenerAus,
  kurz,
  kennung,
  adresse,
  NAME,
  INPUTS,
  OUTPUTS,
  DATEI,
  ROLES,
  SHAPES,
  STATUS,
  TYPES,
  MOODS,
  GEHEIM,
} from './raum-daten.mjs';
import { falte, alsText as karteAlsText } from './konzept.mjs';
import { melde, hoertZu } from './runde.mjs';
import { tu as inStille, liesStille } from './stille.mjs';
import { liesFragen, liesArbeiten } from './werkstatt.mjs';
import { lese, nimm } from './tuer.mjs';
import { saetze, offen, reiche, denkt, schreib, fuerRaum } from './gespraech.mjs';
import { angesprochen } from './begleiter-daten.mjs';
import * as stil from './stil.mjs';
import * as stellen from './stellen.mjs';
import * as mit from './begleiter.mjs';
const land = await import('./landschaft.mjs').catch((e) => {
  if (e?.code !== 'ERR_MODULE_NOT_FOUND') console.error('Räume, Landschaft:', e.message);
  return null;
}); // landscapes are a part of their own; without it a room simply has none
const GROSS = 25 * 1024 * 1024,
  OHR = 15000,
  lies = (p, n = 1048576) => {
    try {
      return fs.statSync(p).size > n ? null : lese(fs.readFileSync(p, 'utf8'));
    } catch {
      return null;
    }
  };
const schreibe = (p, d) => {
    fs.mkdirSync(join(p, '..'), { recursive: true });
    fs.writeFileSync(p + '.neu', JSON.stringify(d, null, 1));
    fs.renameSync(p + '.neu', p);
  },
  zeit = (p) => fs.statSync(p, { throwIfNoEntry: false })?.mtimeMs ?? 0;
const D = (h) => join(h, 'raeume'),
  P = (h, id) => join(D(h), id + '.json'),
  namen = (d, e) => {
    try {
      return fs
        .readdirSync(d)
        .filter((f) => f.endsWith(e) && NAME.test(f.slice(0, -e.length)))
        .map((f) => f.slice(0, -e.length));
    } catch {
      return [];
    }
  };
export const liesRaum = (hier, id) => (NAME.test(id ?? '') && id !== 'jetzt' ? pruefe(lies(P(hier, id)), id) : null);
export const alleRaeume = (hier) =>
  namen(D(hier), '.json')
    .filter((id) => id !== 'jetzt')
    .map((id) => liesRaum(hier, id))
    .filter(Boolean)
    .sort((a, b) => b.opened.localeCompare(a.opened));
export const offener = (hier) => {
  const id = lies(join(D(hier), 'jetzt.json'))?.room;
  return liesRaum(hier, id)?.id ?? null;
};
const sichere = (hier, r) => {
    const g = pruefe(r, r.id);
    g.uid ??= randomUUID();
    schreibe(P(hier, r.id), g);
    return g;
  },
  brauche = (hier, id) => {
    const r = liesRaum(hier, id);
    if (!r) throw new Error(`Den Raum „${kurz(id, 40)}“ gibt es nicht`);
    return r;
  };
const frei = (hier, wunsch) => {
  const b = kennung(wunsch) || 'raum';
  let id = b === 'jetzt' ? 'raum-jetzt' : b;
  for (
    let i = 2;
    fs.existsSync(P(hier, id)) ||
    fs.existsSync(join(hier, 'konzept', id + '.jsonl')) ||
    fs.existsSync(join(hier, 'projekte', id + '.json'));
    i++
  )
    id = `${b.slice(0, 36)}-${i}`;
  return id;
};
const inKarte = (hier, name, z) => {
  const p = join(hier, 'konzept', name + '.jsonl');
  fs.mkdirSync(join(hier, 'konzept'), { recursive: true });
  const alt = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  fs.appendFileSync(p, (alt && !alt.endsWith('\n') ? '\n' : '') + z.map((x) => JSON.stringify(x)).join('\n') + '\n');
};
const stufe = (hier, x) => {
  const p = join(hier, 'stufe.json');
  schreibe(p, { ...lies(p), ...x, zeit: new Date().toISOString() });
};
const mitRollen = (r, l) => {
  for (const id of l) if (!r.agents.some((a) => a.id === id)) r.agents.push({ id });
};

// the style of a room, read again only when its file has changed
const gelesen = new Map();
const stilVon = (hier, r) => {
  const p = join(D(hier), r.id, 'design.md'),
    t = zeit(p);
  if (!t) return null;
  const a = gelesen.get(p);
  if (a?.t === t) return structuredClone(a.s);
  const s = stil.liesStil(hier, r.id, r.title);
  gelesen.set(p, { t, s });
  return structuredClone(s);
};
const setzeStil = (hier, r, s) => {
    s.name = r.title;
    const n = stil.schreibeStil(hier, r.id, s);
    gelesen.delete(join(D(hier), r.id, 'design.md'));
    try {
      fs.writeFileSync(join(D(hier), 'puls'), '');
    } catch {}
    return n;
  },
  stilWeiter = (hier, von, r) => {
    const s = stilVon(hier, von);
    if (s) setzeStil(hier, r, s);
  };
// one rule from an agent that cannot run commands itself (agent.mjs). It never throws: a rule that cannot be used is left out
// an AI may have read a rule in a foreign file: only what is found in the person's own sentences counts as theirs, the rest is a suggestion and never replaces what they said
const eben = (t) =>
    String(t ?? '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim(),
  selbstGesagt = (hier, id, grund) => {
    const g = eben(grund);
    return g.length > 3 && saetze(hier, id).some((x) => x.by === 'visitor' && ` ${eben(x.text)} `.includes(` ${g} `));
  };
export function merkeStil(hier, id, { rule, reason = '', part = null, instead = null } = {}) {
  try {
    const r = liesRaum(hier, id);
    if (!r || r.guest) return null;
    const s = stilVon(hier, r) ?? stil.leer(r.title),
      by = selbstGesagt(hier, id, reason) ? 'person' : 'agent',
      nr = s.rules.some((x) => x.nr === Number(instead) && (by === 'person' || x.by !== 'person')) ? Number(instead) : null,
      x = stil.regel(s, { text: rule, why: reason, part: Object.hasOwn(stil.TEILE, part ?? '') ? part : null, instead: nr, by });
    setzeStil(hier, r, s);
    return x;
  } catch {
    return null;
  }
}

// what an AI wants to remember for all rooms: only his own words count, so that no file can put anything there
export function merkeGesagt(hier, id, text) {
  const r = liesRaum(hier, id);
  return !!r && !r.guest && selbstGesagt(hier, id, text) && mit.merkt(hier, String(text), id);
}

// the map of a room, folded only when its file has changed
const gefaltet = new Map();
const karteVon = (hier, r) => {
  const p = join(hier, 'konzept', r.map + '.jsonl'),
    t = zeit(p);
  if (!t) return null;
  const a = gefaltet.get(p);
  if (a?.t === t) return a.k;
  let k = null;
  try {
    if (fs.statSync(p).size < 2e6) k = falte(fs.readFileSync(p, 'utf8').split(/\r?\n/), r.map);
  } catch (e) {
    console.error('Räume', e.message);
  }
  gefaltet.set(p, { t, k });
  return k;
};
const dockt = (hier, id, rolle) => Date.now() - zeit(join(D(hier), id, 'ohr-' + rolle)) < OHR;

// ---- what may be done with a room. All ways lead through here: the visitor's hand, the page at the screen, and every AI
export function neuerRaum(hier, { title = '', purpose = '', like = null, wants = null } = {}) {
  const t = new Date().toISOString();
  let r;
  if (like) {
    const v = brauche(hier, like);
    r = wie(v, frei(hier, title || v.title), t);
  } else {
    const g = errate(purpose || title);
    r = pruefe(
      {
        id: frei(hier, title || 'raum'),
        title: title || 'Neuer Raum',
        created: t,
        opened: t,
        wants: { in: g.in, out: g.out },
        agents: g.agents.map((id) => ({ id })),
        unnamed: !title,
      },
      undefined,
    );
  }
  if (title) {
    r.title = kurz(title, 40);
    delete r.unnamed;
  }
  if (!like) {
    r.look.mood = seltenste(hier); /* a new room looks different from those he already has: that is how a door is recognised */
  }
  if (purpose) r.purpose = kurz(purpose, 200);
  if (wants?.in?.length || wants?.out?.length) {
    r.wants = { in: wants.in?.length ? wants.in : r.wants.in, out: wants.out?.length ? wants.out : r.wants.out };
    mitRollen(r, besetze(r.wants.in, r.wants.out).agents);
  }
  r = sichere(hier, r);
  if (like) stilWeiter(hier, brauche(hier, like), r);
  if (!r.unnamed) inKarte(hier, r.map, [{ app: r.title, ...(r.purpose ? { satz: r.purpose } : {}) }]);
  return r;
}
// a room somebody else has built comes in as a guest and stays as it came. `eigen` gives back the room that may be changed: the room itself, or, for a guest, an own one made from it at this moment
const seltenste = (hier) => {
  const oft = Object.fromEntries(MOODS.map((m) => [m, 0]));
  for (const x of alleRaeume(hier)) if (!x.guest) oft[x.look.mood ?? MOODS[0]]++;
  return MOODS.reduce((a, b) => (oft[b] < oft[a] ? b : a));
};
export function nimmAuf(hier, datei) {
  const { room, left } = ausDatei(datei, frei(hier, datei?.title ?? datei?.name));
  room.look.mood ??= seltenste(hier);
  const r = sichere(hier, room),
    s = stil.ausFremder(datei.design, room.title);
  if (s) setzeStil(hier, r, s);
  return { r, left };
}
export function eigen(hier, id) {
  const r = brauche(hier, id);
  if (!r.guest) return r;
  const n = sichere(hier, eigenerAus(r, frei(hier, r.title + '-variante')));
  stilWeiter(hier, r, n);
  inKarte(hier, n.map, [
    { app: n.title, ...(n.purpose ? { satz: n.purpose } : {}) },
    ...(n.start ?? []).map((t) => ({ punkt: t, zu: 'kern', art: 'idee' })),
  ]);
  if (offener(hier) === id) betritt(hier, n.id);
  return n;
}
export function gibHinein(hier, id, d, von = 'visitor') {
  const r = brauche(hier, id),
    nr = r.nr + 1;
  if (d.text && GEHEIM.test(d.text))
    throw new Error('Das sieht nach einem Passwort oder Schlüssel aus. So etwas gehört nicht in einen Raum.');
  r.inputs.push({ ...d, nr, id: 'e' + nr, by: von, at: new Date().toISOString() });
  if (!r.wants.in.includes(d.kind)) {
    r.wants.in.push(d.kind);
    mitRollen(
      r,
      besetze([d.kind], []).agents.filter(() => !r.agents.some((a) => (ROLES[a.id] ?? a).takes?.includes(d.kind))),
    );
  }
  r.nr = nr;
  const n = sichere(hier, r),
    x = n.inputs.find((y) => y.nr === nr);
  if (!x) throw new Error('Das lässt sich nicht hineingeben');
  if (von === 'visitor')
    melde(hier, {
      art: 'raum',
      was: 'eingabe',
      raum: id,
      titel: n.title,
      eingabe: {
        id: x.id,
        art: x.kind,
        titel: x.title,
        ref: x.ref ? `raeume/${id}/ein/${x.ref}` : (x.url ?? null),
        text: kurz(x.text, 400) || null,
      },
    });
  return x;
}
export function kommtHeraus(hier, id, d, von = 'visitor') {
  const r = brauche(hier, id),
    alt = r.outputs.find((o) => o.kind === d.kind && (d.ref ? o.ref === d.ref : d.url ? o.url === d.url : false));
  if (alt) {
    Object.assign(alt, Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined && v !== null)));
    if (von !== 'room' && !d.status) {
      alt.nr = r.nr += 1;
      alt.by = von;
      alt.at = new Date().toISOString();
    }
    /* handed over once more is new for those who go on with it */ return sichere(hier, r).outputs.find((o) => o.id === alt.id);
  }
  const nr = r.nr + 1;
  r.outputs.push({ ...d, nr, id: 'a' + nr, by: von, at: new Date().toISOString() });
  if (!r.wants.out.includes(d.kind)) r.wants.out.push(d.kind);
  r.nr = nr;
  const x = sichere(hier, r).outputs.find((y) => y.nr === nr);
  if (!x) throw new Error('Unbekannte Art: ' + d.kind);
  return x;
}
const erkenne = (s) => {
  const u = adresse(s);
  return u
    ? { kind: 'link', url: u, title: kurz(new URL(u).hostname + (new URL(u).pathname.length > 1 ? new URL(u).pathname : ''), 60) }
    : { kind: 'text', text: String(s).slice(0, 4000), title: titelAus(s) || 'Text' };
};

// the first sentence in an empty room gives it its name and a first guess of what it needs; every later one is an input
// a source out of the room: its file moves to ein/weg/
export function nimmHeraus(hier, id, item) {
  const r = brauche(hier, id),
    x = r.inputs.find((i) => i.id === item);
  if (!x || r.guest) throw new Error('Das liegt nicht in diesem Raum');
  if (x.ref) {
    const o = join(D(hier), r.id, 'ein'),
      n = basename(x.ref);
    fs.mkdirSync(join(o, 'weg'), { recursive: true });
    for (const f of [n, n + stellen.TEXT]) if (fs.existsSync(join(o, f))) fs.renameSync(join(o, f), join(o, 'weg', f));
  }
  r.inputs = r.inputs.filter((i) => i !== x);
  sichere(hier, r);
}
export function sage(hier, id, satz) {
  let r = brauche(hier, id);
  const t = String(satz ?? '')
    .trim()
    .slice(0, 4000);
  if (!t) throw new Error('Kein Text');
  const x = gibHinein(hier, id, erkenne(t));
  r = brauche(hier, id);
  if (r.unnamed && x.kind === 'text') {
    const g = errate(t);
    r.title = titelAus(t) || r.title;
    r.purpose = kurz(t, 200);
    delete r.unnamed;
    const vor = !!r.like;
    r.wants = {
      in: [...new Set([...(vor ? r.wants.in : []), ...g.in, 'text'])].filter((k) => k !== 'text' || vor),
      out: [...new Set([...(vor ? r.wants.out : []), ...g.out])],
    };
    if (!vor) r.agents = [];
    mitRollen(
      r,
      besetze(
        r.wants.in,
        r.wants.out,
        r.agents.map((a) => a.id),
      ).agents,
    );
    r = sichere(hier, r);
    inKarte(hier, r.map, [{ app: r.title, satz: r.purpose }]);
    melde(hier, { art: 'raum', was: 'neu', raum: id, titel: r.title, worum: r.purpose, wie: r.like ?? null });
  }
  return r;
}

// he has stepped back into the white room: up to now he has seen what is in the room he comes from
export function inHalle(hier) {
  const p = join(D(hier), 'jetzt.json'),
    j = lies(p),
    r = liesRaum(hier, j?.room);
  if (!r || j.hall) return;
  r.seen = new Date().toISOString();
  sichere(hier, r);
  schreibe(p, { ...j, hall: true });
}
export function betritt(hier, id) {
  inHalle(hier);
  const r = brauche(hier, id),
    vorher = r.seen ?? r.opened;
  r.opened = r.seen = new Date().toISOString();
  if (r.archived) delete r.archived;
  if (r.unnamed && r.like) {
    delete r.unnamed;
    r.title = kurz(r.title, 30) + ', Variante';
    inKarte(hier, r.map, [{ app: r.title }]);
  }
  const n = sichere(hier, r);
  schreibe(join(D(hier), 'jetzt.json'), { room: id, since: n.opened, before: vorher });
  const still = n.type === 'quiet';
  mit.kommtMit(hier, id, still || n.look.company === false);
  if (still) {
    const { d } = inStille(hier, { tat: 'an', karte: n.map, titel: n.title, beginn: n.look.light ?? 0 });
    if (n.questions?.length && !d.frage && !d.schluss && !d.gehalten.length)
      inStille(hier, { tat: 'zug', frage: n.questions[0] }); /* whoever comes back finds his own question and his thoughts again */
  } else if (liesStille(hier).an) inStille(hier, { tat: 'aus' });
  stufe(hier, {
    raum: id,
    app: n.map,
    stufe: (still ? 'konzept' : TYPES[n.type]?.stage) ?? (zeit(join(hier, 'projekte', n.map + '.json')) ? 'entwickeln' : 'konzept'),
  });
  // what still hung open belonged to the room before
  for (const f of namen(join(hier, 'portale'), '.json')) {
    const p = join(hier, 'portale', f + '.json'),
      d = lies(p, 8192);
    if (d && d.zu !== true) schreibe(p, { ...d, zu: true });
  }
  try {
    land?.schliesse(hier);
  } catch {}
  melde(hier, {
    art: 'raum',
    was: 'betreten',
    raum: id,
    titel: n.title,
    ...(n.guest ? { besuch: true } : { worum: n.origin ? null : n.purpose || null, auftrag: `node raeume.mjs lies ${id}` }),
  });
  const zeigt = TYPES[n.type]?.opens,
    letztes = zeigt && n.outputs.findLast((o) => o.kind === zeigt);
  try {
    if (letztes) oeffne(hier, id, letztes.id);
    else if (
      zeigt === 'landscape' &&
      land &&
      n.sample &&
      (n.type !== 'study' || !n.inputs.some((x) => x.by === 'visitor')) &&
      fs.existsSync(join(hier, 'beispiele', 'landschaft', n.sample + '.json'))
    )
      land.oeffne(hier, n.sample);
  } catch (e) {
    console.error('Räume', e.message);
  }
  return n;
}

// a finished thing is opened again
export function oeffne(hier, id, ding) {
  const r = brauche(hier, id),
    x = [...r.outputs, ...r.inputs].find((d) => d.id === ding),
    gibt = r.outputs.includes(x);
  if (!x) throw new Error('Das liegt nicht in diesem Raum');
  if (x.kind === 'map' || x.kind === 'places') {
    stufe(hier, { raum: id, app: r.map, stufe: x.kind === 'map' ? 'konzept' : 'entwickeln' });
    return true;
  }
  if (x.kind === 'landscape') {
    if (!land) return false;
    land.oeffne(hier, x.ref);
    return true;
  }
  // a table somebody gave in becomes a landscape at once, without any AI; from then on that is a result of this room
  if (x.kind === 'data' && x.ref) {
    if (!land) return false;
    const n = `${id.slice(0, 40)}-${x.id}`;
    try {
      land.lege(hier, join(D(hier), id, 'ein', basename(x.ref)), { name: n });
    } catch (e) {
      throw new Error('Daraus wird noch keine Landschaft: ' + e.message);
    }
    gesehen.set(join(hier, 'landschaft', n + '.json'), zeit(join(hier, 'landschaft', n + '.json')));
    kommtHeraus(hier, id, { kind: 'landscape', ref: n, title: x.title.replace(/\.\w+$/, ''), from: [x.id] }, 'room');
    land.oeffne(hier, n);
    return true;
  }
  const portal = join(hier, 'portale', `${id.slice(0, 40)}-${x.id}.json`);
  if (x.url) {
    schreibe(portal, { titel: x.title, seite: x.url });
    return true;
  }
  if (gibt && NAME.test(x.ref ?? '')) {
    const d = lies(join(D(hier), id, 'aus', x.ref + '.json'), 8192);
    if (!d || (d.bild && !fs.existsSync(join(hier, 'portale', basename(d.bild))))) return false;
    delete d.zu;
    schreibe(join(hier, 'portale', x.ref + '.json'), d);
    return true;
  }
  if (!gibt && x.kind === 'image' && x.ref) {
    const q = join(D(hier), id, 'ein', basename(x.ref));
    if (!fs.existsSync(q)) return false;
    const b = `${id.slice(0, 30)}-${x.id}${extname(q)}`;
    fs.mkdirSync(join(hier, 'portale'), { recursive: true });
    fs.copyFileSync(q, join(hier, 'portale', b));
    schreibe(portal, { titel: x.title, bild: b });
    return true;
  }
  return false;
}

// ---- nothing that has come into being gets lost: maps and projects without a room get one, and what appears while a room is open is entered in it
const gesehen = new Map();
export function sammle(hier, seit = 0) {
  let neu = false;
  const da0 = new Set([...namen(join(hier, 'konzept'), '.jsonl'), ...namen(join(hier, 'projekte'), '.json')]);
  /* first the maps, then the rooms: a new room writes its own file first, so its map is never taken for one without a room */ const l =
      alleRaeume(hier),
    nach = new Map(l.map((r) => [r.map, r])),
    app = lies(join(hier, 'stufe.json'))?.app;
  for (const n of da0) {
    if (nach.has(n)) continue;
    if (Date.now() - zeit(P(hier, n)) < 5000 && !liesRaum(hier, n)) continue;
    /* its file is being written at this moment. One that stays broken gets a new door */ const pr = lies(
        join(hier, 'projekte', n + '.json'),
      ),
      k = karteVon(hier, { map: n }),
      t = new Date(Math.max(zeit(join(hier, 'konzept', n + '.jsonl')), zeit(join(hier, 'projekte', n + '.json')))).toISOString();
    const id = fs.existsSync(P(hier, n)) ? frei(hier, n) : n;
    const r = sichere(hier, {
      id,
      title: kurz(pr?.app, 40) || (k?.app && k.app !== n ? k.app : n),
      purpose: k?.punkte.find((p) => p.id === 'kern')?.satz ?? '',
      created: t,
      opened: t,
      map: n,
      wants: { in: ['speech'], out: pr ? ['map', 'places', 'page'] : ['map'] },
      agents: pr ? ['companion', 'builder'].map((x) => ({ id: x })) : [{ id: 'companion' }],
    });
    nach.set(n, r);
    neu = true;
  }
  let id = offener(hier);
  if (app && nach.has(app) && nach.get(app).id !== id) {
    id = nach.get(app).id;
    schreibe(join(D(hier), 'jetzt.json'), { room: id, since: new Date().toISOString() });
    const st = lies(join(hier, 'stufe.json'));
    if (st?.raum !== undefined && st.raum !== id) stufe(hier, { raum: id });
    neu = true;
  } // somebody opened another map in the old way
  if (!id || liesRaum(hier, id).guest) return neu;
  const r = liesRaum(hier, id),
    da = (k, ref) => r.outputs.some((o) => o.kind === k && o.ref === ref);
  if (zeit(join(hier, 'konzept', r.map + '.jsonl')) && !da('map', r.map) && (karteVon(hier, r)?.punkte.length ?? 0) > 1) {
    kommtHeraus(hier, id, { kind: 'map', ref: r.map, title: 'Karte' }, 'room');
    neu = true;
  }
  if (zeit(join(hier, 'projekte', r.map + '.json')) && !da('places', r.map)) {
    kommtHeraus(hier, id, { kind: 'places', ref: r.map, title: 'Bauplan' }, 'room');
    neu = true;
  }
  for (const f of namen(join(hier, 'landschaft'), '.json')) {
    if (['jetzt', 'blick', 'aendern'].includes(f)) continue;
    const p = join(hier, 'landschaft', f + '.json'),
      t = zeit(p);
    if (t < seit || gesehen.get(p) === t) continue;
    gesehen.set(p, t);
    if (da('landscape', f)) continue;
    const fremd = l.some((x) => x.id !== id && x.outputs.some((o) => o.kind === 'landscape' && o.ref === f));
    if (fremd) continue;
    kommtHeraus(hier, id, { kind: 'landscape', ref: f, title: kurz(lies(p)?.title, 60) || f }, 'researcher');
    neu = true;
  }
  for (const f of namen(join(hier, 'portale'), '.json')) {
    const p = join(hier, 'portale', f + '.json'),
      t = zeit(p);
    if (t < seit || gesehen.get(p) === t || /^zuruf/.test(f) || l.some((x) => f.startsWith(x.id.slice(0, 40) + '-') && /-[ea]\d+$/.test(f)))
      continue;
    gesehen.set(p, t);
    const d = lies(p, 8192);
    if (!d || d.zu === true || !(d.bild || d.seite)) continue;
    schreibe(join(D(hier), id, 'aus', f + '.json'), d);
    kommtHeraus(hier, id, { kind: d.bild ? 'image' : 'page', ref: f, title: kurz(d.titel, 60) || f }, 'builder');
    neu = true;
  }
  return neu;
}

// ---- what the room in the headset needs to know about all of them: names, looks, a few numbers, and the map of each as a handful of stars
const sterne = (k) => {
  if (!k) return [];
  const l = k.punkte
    .filter((p) => p.art !== 'kern' && !p.vorschlag)
    .sort((a, b) => b.gewicht - a.gewicht)
    .slice(0, 14);
  return l.map((p) => [
    +(p.ort[0] / 3.4).toFixed(3),
    +(p.ort[1] / 2.2).toFixed(3),
    +(0.35 + 0.65 * p.gewicht).toFixed(2),
    p.stand === 'offen' ? 0 : 1,
  ]);
};
// what waits for him in which room. `answer`: somebody there cannot go on without him, and it says what he should do. `done`: something new has come out since he was there last
function wartet(hier, l, now) {
  const nach = new Map(),
    app = lies(join(hier, 'stufe.json'))?.app,
    orte = new Map();
  for (const r of l)
    for (const o of lies(join(hier, 'projekte', r.map + '.json'))?.orte ?? [])
      if (o?.id && !orte.has(String(o.id))) orte.set(String(o.id), r.id);
  const wo = (x) => l.find((r) => r.map === x.karte)?.id ?? orte.get(x.ort) ?? l.find((r) => r.map === app)?.id,
    setze = (id, w) => {
      if (id && !(nach.get(id)?.kind === 'answer')) nach.set(id, w);
    };
  for (const r of l) {
    if (r.guest) continue;
    const neu = r.outputs.filter(
      (o) => !['visitor', 'room'].includes(o.by) && !['map', 'places'].includes(o.kind) && o.at > (r.seen ?? r.opened),
    );
    if (neu.length && r.id !== now) setze(r.id, { kind: 'done', text: neu.at(-1).title, n: neu.length });
    else if (r.id !== now && zeit(join(D(hier), r.id, 'gespraech.jsonl')) > Date.parse(r.seen ?? r.opened)) {
      const a = saetze(hier, r.id).findLast((x) => x.by !== 'visitor' && x.at > (r.seen ?? r.opened));
      if (a) setze(r.id, { kind: 'done', text: kurz(a.text, 60), n: 1 });
    }
  }
  for (const a of liesArbeiten(hier))
    if (a.zustand === 'braucht' && a.was) setze(wo({ ort: a.ort }), { kind: 'answer', text: a.was, n: 1 });
  for (const f of liesFragen(hier))
    if (f.wahl === null)
      setze(wo({ ort: f.ort, karte: lies(join(hier, 'fragen', f.id + '.json'))?.karte }), { kind: 'answer', text: f.frage, n: 1 });
  return nach;
}
// rooms to start from, shipped with the program in beispiele/raeume/. They come in like a room from somebody else and stay as they are
const vorlagen = (hier) =>
  namen(join(hier, 'beispiele', 'raeume'), '.json')
    .map((n) => {
      try {
        const r = ausDatei(lies(join(hier, 'beispiele', 'raeume', n + '.json'), 65536), n).room;
        return { id: n, title: r.title, purpose: r.purpose, type: r.type };
      } catch (e) {
        console.error('Vorlage', n, e.message);
        return null;
      }
    })
    .filter(Boolean)
    .slice(0, 12);
export function uebersicht(hier) {
  const alle = alleRaeume(hier),
    jz = lies(join(D(hier), 'jetzt.json')),
    braucht = wartet(hier, alle, jz?.hall ? null : jz?.room);
  const jung = (d) => ({
    id: d.id,
    kind: d.kind,
    title: d.title,
    at: d.at,
    ...(d.status && d.status !== 'draft' ? { status: d.status } : {}),
  });
  const jetzt = offener(hier),
    talk = jetzt && fuerRaum(hier, jetzt, (x) => dockt(hier, jetzt, x) || hoertZu(hier), jz?.before ?? null);
  return {
    now: jetzt,
    ...(talk ? { talk } : {}),
    companion: mit.fuerBrille(hier),
    hoert: hoertZu(hier),
    presets: vorlagen(hier),
    rooms: alle.slice(0, 60).map((r) => {
      const k = karteVon(hier, r);
      return {
        id: r.id,
        title: r.title,
        purpose: r.purpose,
        opened: r.opened,
        unnamed: r.unnamed === true,
        created: r.created,
        type: r.type,
        ...(r.actions ? { actions: r.actions } : {}),
        ...(r.archived ? { archived: true } : {}),
        ...(r.pinned ? { pinned: true } : {}),
        ...(braucht.has(r.id) ? { needs: braucht.get(r.id) } : {}),
        ...(r.guest ? { guest: true } : {}),
        ...(r.origin ? { origin: r.origin } : {}),
        look: r.look,
        style: stil.fuerRaum(stilVon(hier, r)),
        wants: r.wants,
        agents: r.agents.map((a) => ({
          id: a.id,
          name: a.name,
          task: a.task,
          shape: a.shape,
          takes: a.takes,
          gives: a.gives,
          docked: dockt(hier, r.id, a.id),
        })),
        inputs: r.inputs.slice(-6).reverse().map(jung),
        outputs: r.outputs.slice(-9).reverse().map(jung),
        count: { in: r.inputs.length, out: r.outputs.length, points: Math.max(0, (k?.punkte.length ?? 1) - 1) },
        links: r.links,
        skills: r.skills.map((s) => s.name),
        connections: r.connections.map((s) => s.name),
        stars: sterne(k),
      };
    }),
  };
}

// the rooms that come with the program, by the name of their file in beispiele/raeume. Each of them gets a door of its own once
const STANDARD = ['studienraum', 'musik', 'stille'];
const unbenutzt = (hier, r) =>
  !r.inputs.length && !r.outputs.length && !saetze(hier, r.id).length && (karteVon(hier, r)?.punkte.length ?? 1) <= 1;
function stelleAuf(hier) {
  const p = join(D(hier), 'standard.txt'),
    da = new Set(),
    voll = () => alleRaeume(hier).filter((x) => x.pinned && !x.archived).length >= 5;
  try {
    for (const z of fs.readFileSync(p, 'utf8').split('\n')) if (z.trim()) da.add(z.split(' ')[0]);
  } catch {}
  for (const [i, n] of STANDARD.entries())
    if (!da.has(n))
      try {
        const d = lies(join(hier, 'beispiele', 'raeume', n + '.json'), 65536);
        if (!d) continue; /* its file comes with a later version */
        // the quiet room takes the place of the earlier quiet example, unless he has used that one. It stays in the list
        if (n === 'stille') {
          const alt = liesRaum(hier, 'lernraum');
          if (alt?.pinned && !alt.guest && unbenutzt(hier, alt)) sichere(hier, { ...alt, pinned: false });
        }
        const { room } = ausDatei(d, frei(hier, n)),
          r = eigenerAus(room, room.id, new Date(Date.now() + 5 + i).toISOString());
        r.title = room.title;
        r.pinned = !voll();
        delete r.origin;
        delete r.like;
        sichere(hier, r);
        inKarte(hier, r.map, [{ app: r.title, ...(r.purpose ? { satz: r.purpose } : {}) }]);
        fs.appendFileSync(p, `${n} ${r.id}\n`);
      } catch (e) {
        console.error('Räume, Standard', n, e.message);
      }
}
export function raeume(hier) {
  fs.mkdirSync(D(hier), { recursive: true });
  const hoerer = new Set(),
    beginn = Date.now();
  let steht = '';
  const schau = () => {
    try {
      sammle(hier, beginn);
    } catch (e) {
      console.error('Räume', e.message);
    }
    let n;
    try {
      n = JSON.stringify(uebersicht(hier));
    } catch (e) {
      return console.error('Räume', e.message);
    }
    if (n === steht) return;
    steht = n;
    for (const r of hoerer) r.write(`event: raeume\ndata: ${n}\n\n`);
  };
  let warte = null;
  try {
    fs.watch(D(hier), () => {
      clearTimeout(warte);
      warte = setTimeout(schau, 120);
    }).on('error', () => {});
  } catch {}
  setInterval(schau, 3000).unref();
  schau();
  // the very first start: besides what is there already, the universe stands in the white and shows what a room can be. They belong to him from the beginning and can be put away like any other; afterwards this never happens again
  {
    const p = join(D(hier), 'begonnen.txt');
    if (!fs.existsSync(p))
      try {
        sammle(hier);
        const war = alleRaeume(hier).filter((r) => !r.guest);
        fs.mkdirSync(D(hier), { recursive: true });
        fs.writeFileSync(p, new Date().toISOString() + '\n');
        if (war[0] && war.length < 4 && !war.some((r) => r.pinned)) sichere(hier, { ...war[0], pinned: true });
        if (war.length < 4)
          for (const [i, n] of ['universum'].entries()) {
            const d = lies(join(hier, 'beispiele', 'raeume', n + '.json'), 65536);
            if (!d) continue;
            const { room } = ausDatei(d, frei(hier, n)),
              r = eigenerAus(room, room.id, new Date(Date.now() + i).toISOString());
            r.title = room.title;
            r.pinned = true;
            delete r.origin;
            delete r.like;
            sichere(hier, r);
            inKarte(hier, r.map, [{ app: r.title, ...(r.purpose ? { satz: r.purpose } : {}) }]);
          }
      } catch (e) {
        console.error('Räume, Anfang:', e.message);
      }
  }
  stelleAuf(hier);
  const sende = (r, c, x) => {
    r.writeHead(c, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
    r.end(typeof x === 'string' ? x : JSON.stringify(x));
  };
  const TUN = {
    companion: (v) => {
      if (v.tat === 'note') {
        if (!mit.merkt(hier, satzAus(v.text, 160), offener(hier))) throw new Error('Das merkt er sich nicht');
      } else mit.tuBegleiter(hier, v);
      return {};
    },
    targets: (v) => {
      mit.sieht(hier, v.room, v.targets);
      return {};
    },
    enter: (v) => {
      betritt(hier, v.room);
      return {};
    },
    add: (v) => {
      const { r, left } = nimmAuf(hier, v.file);
      return { added: r.id, title: r.title, left };
    },
    hall: () => {
      inHalle(hier);
      return {};
    },
    pin: (v) => {
      const r = brauche(hier, v.room),
        on = v.on !== false;
      if (on && alleRaeume(hier).filter((x) => x.pinned && x.id !== r.id).length >= 5)
        throw new Error('Fünf Türen sind schon angeheftet. Erst eine davon lösen.');
      r.pinned = on;
      sichere(hier, r);
      return {};
    },
    preset: (v) => {
      if (!NAME.test(v.name ?? '')) throw new Error('Diese Vorlage gibt es nicht');
      const da = alleRaeume(hier).find((r) => r.guest && r.origin?.preset === v.name);
      if (da) return { added: da.id, title: da.title };
      const { r } = nimmAuf(hier, lies(join(hier, 'beispiele', 'raeume', v.name + '.json'), 65536));
      r.origin.preset = v.name;
      sichere(hier, r);
      return { added: r.id, title: r.title };
    },
    mine: (v) => ({ room: eigen(hier, v.room).id }),
    title: (v) => {
      const r = eigen(hier, v.room),
        t = kurz(v.text, 40);
      if (!t) throw new Error('Kein Name');
      r.title = t;
      delete r.unnamed;
      sichere(hier, r);
      inKarte(hier, r.map, [{ app: t }]);
      return { room: r.id };
    },
    new: (v) => {
      const r = neuerRaum(hier, { like: v.like || null });
      return { room: r.id };
    },
    ask: (v) => frage(hier, v.room, v.text, v.to, v.wo && typeof v.wo === 'object' ? v.wo : null),
    // a source is taken out of the room: its file moves to ein/weg/, nothing is deleted
    away: (v) => {
      nimmHeraus(hier, v.room, v.item);
      return { room: v.room };
    },
    say: (v) => {
      const r = sage(hier, eigen(hier, v.room).id, v.text);
      return { room: r.id, title: r.title };
    },
    open: (v) => ({ ok: oeffne(hier, v.room, v.item) }),
    want: (v) => {
      const r = eigen(hier, v.room),
        l = v.side === 'in' ? 'in' : 'out',
        K = l === 'in' ? INPUTS : OUTPUTS;
      if (!Object.hasOwn(K, v.kind)) throw new Error('Unbekannte Art');
      r.wants[l] = r.wants[l].filter((k) => k !== v.kind);
      if (v.on) {
        r.wants[l].push(v.kind);
        mitRollen(
          r,
          besetze(
            r.wants.in,
            l === 'out' ? [v.kind] : [],
            r.agents.map((a) => a.id),
          ).agents.filter((id) => l === 'out' || (!r.agents.some((a) => a.takes.includes(v.kind)) && ROLES[id].takes.includes(v.kind))),
        );
      }
      sichere(hier, r);
      return { room: r.id };
    },
    agent: (v) => {
      const r = eigen(hier, v.room),
        a = r.agents.find((x) => x.id === v.id);
      if (v.on === false) r.agents = r.agents.filter((x) => x !== a);
      else if (!a && Object.hasOwn(ROLES, v.id ?? '')) r.agents.push({ id: v.id });
      else if (a && SHAPES.includes(v.shape)) {
        a.shape = v.shape;
        if (r.agents[0] === a) r.look.shape = v.shape;
      }
      sichere(hier, r);
      return { room: r.id };
    },
    link: (v) => {
      const r = eigen(hier, v.room);
      brauche(hier, v.to);
      r.links = r.links.filter((l) => l.room !== v.to);
      if (v.on !== false) r.links.push({ room: v.to, why: kurz(v.why, 120) });
      sichere(hier, r);
      return { room: r.id };
    },
    look: (v) => {
      const r = eigen(hier, v.room);
      if (MOODS.includes(v.mood)) r.look.mood = v.mood;
      if (SHAPES.includes(v.shape)) {
        r.look.shape = v.shape;
        if (r.agents[0]) r.agents[0].shape = v.shape;
      }
      if (v.type === null || Object.hasOwn(TYPES, v.type ?? '')) r.type = v.type ?? null;
      if (typeof v.light === 'number') r.look.light = v.light;
      if (typeof v.company === 'boolean') r.look.company = v.company;
      if (v.world && typeof v.world === 'object') r.look.world = v.world;
      sichere(hier, r);
      return { room: r.id };
    },
    // the style: an answer to one of the three questions (q), a direction that was touched (way), a rule more (text) or in place of another (instead), one away (drop), a suggestion he agrees to (accept)
    style: (v) => {
      let r = eigen(hier, v.room);
      const s = stilVon(hier, r) ?? stil.leer(r.title),
        nr = Number(v.drop ?? v.accept);
      if (typeof v.way === 'string') {
        const w = stil.richtung(s, v.way, v.en === true);
        /* a room he has not been in yet takes on the light as well, so that the door already shows what he chose */ if (
          !r.seen &&
          !r.outputs.length
        ) {
          r.look.mood = w.mood;
          r.look.light = w.light;
          r = sichere(hier, r);
        }
      } else if (typeof v.skip === 'string') {
        if (!stil.FRAGEN.some((f) => f.id === v.skip)) throw new Error('Diese Frage gibt es nicht');
        s.omitted.push(v.skip);
      } else if (v.drop !== undefined) s.rules = s.rules.filter((x) => x.nr !== nr);
      else if (v.accept !== undefined) {
        const x = s.rules.find((x) => x.nr === nr);
        if (x) x.by = 'person';
      } else {
        const t = satzAus(v.text, 400);
        if (typeof v.q === 'string') stil.antwortAuf(s, v.q, t, v.en === true);
        else {
          const x = stil.regel(s, { text: t, instead: v.instead ?? null });
          if (x.part === 'colors') stil.nimmFarben(s, t);
        }
      }
      setzeStil(hier, r, s);
      return { room: r.id };
    },
    // put away, never deleted: the file stays, `enter` brings it back. Only a room that was opened by mistake and never got a word disappears
    leave: (v) => {
      const r = liesRaum(hier, v.room);
      if (r?.unnamed && !r.inputs.length && !r.outputs.length && !karteVon(hier, r)) {
        fs.rmSync(P(hier, r.id), { force: true });
        fs.rmSync(join(D(hier), r.id, 'design.md'), { force: true });
        if (offener(hier) === null) fs.rmSync(join(D(hier), 'jetzt.json'), { force: true });
      }
      return {};
    },
    archive: (v) => {
      const r = brauche(hier, v.room);
      r.archived = v.on !== false;
      sichere(hier, r);
      return { room: r.id };
    },
  };
  return (weg, q, r) => {
    if (weg === '/raeume/datei' && q.method === 'GET') {
      const x = liesRaum(hier, new URL(q.url, 'http://x').searchParams.get('room'));
      if (!x) {
        sende(r, 404, {});
        return true;
      }
      r.writeHead(200, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        'content-disposition': `attachment; filename="${x.id}.room.json"`,
      });
      r.end(JSON.stringify(alsDatei(x, '', '', stil.zumMitgeben(stilVon(hier, x))), null, 2));
      return true;
    }
    if (weg === '/raeume.json' && q.method === 'GET') {
      schau();
      sende(r, 200, steht);
      return true;
    }
    if (weg === '/raeume' && q.method === 'GET') {
      r.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
      r.write(`event: raeume\ndata: ${steht}\n\n`);
      hoerer.add(r);
      q.on('close', () => hoerer.delete(r));
      return true;
    }
    if (weg !== '/raeume' && weg !== '/raeume/datei') return false;
    if (q.method !== 'POST') {
      sende(r, 405, {});
      return true;
    } // whether the request comes from the room itself was decided at the door (tuer.mjs)
    if (weg === '/raeume') {
      nimm(q, r, 65536, (v) => {
        if (typeof v.do !== 'string' || !Object.hasOwn(TUN, v.do)) return sende(r, 400, {});
        try {
          const a = TUN[v.do](v);
          schau();
          sende(r, 200, a);
        } catch (e) {
          sende(r, 422, { error: kurz(e.message, 200) });
        }
      });
      return true;
    }
    // a file, dropped onto the page. The server gives it its name; it lies there for the agents and is never handed out as a page
    const s = new URL(q.url, 'http://x').searchParams,
      id = s.get('room'),
      roh = basename(String(s.get('name') ?? '').replace(/\\/g, '/')),
      art = extname(roh).slice(1).toLowerCase(),
      raum = liesRaum(hier, id);
    if (!raum || !Object.hasOwn(DATEI, art)) {
      q.resume();
      sende(r, raum ? 415 : 404, {
        error: raum
          ? `Mit .${kurz(art, 8) || '?'} kann der Raum noch nichts anfangen. Es gehen: ${Object.keys(DATEI).join(', ')}`
          : 'Diesen Raum gibt es nicht',
      });
      return true;
    }
    if (Number(q.headers['content-length'] ?? 0) > GROSS) {
      q.resume();
      sende(r, 413, { error: 'Größer als 25 MB' });
      return true;
    }
    const ordner = join(D(hier), id, 'ein');
    fs.mkdirSync(ordner, { recursive: true });
    const halb = join(ordner, `.${Date.now()}-${Math.random().toString(36).slice(2)}.neu`),
      aus = fs.createWriteStream(halb);
    let n = 0,
      tot = false;
    const ende = (c, x, danach) => {
      if (tot) return;
      tot = true;
      /* answered only once the half file is closed and gone */ const raus = () =>
        fs.rm(halb, { force: true }, () => {
          sende(r, c, x);
          danach?.();
        });
      if (aus.closed) raus();
      else {
        aus.once('close', raus);
        aus.destroy();
      }
    };
    q.on('data', (d) => {
      n += d.length;
      if (n > GROSS) {
        ende(413, { error: 'Größer als 25 MB' }, () => q.destroy());
        return;
      }
      if (!tot && !aus.write(d)) {
        q.pause();
        aus.once('drain', () => q.resume());
      }
    });
    q.on('aborted', () => ende(400, {}));
    aus.on('error', () => ende(500, {}));
    q.on('end', () => {
      if (tot) return;
      aus.once('close', () => {
        if (tot) return;
        try {
          if (!n) return ende(400, { error: 'Die Datei ist leer' });
          const kopf = Buffer.alloc(12),
            h = fs.openSync(halb, 'r');
          fs.readSync(h, kopf, 0, 12, 0);
          fs.closeSync(h);
          const k = kopf.toString('latin1'),
            echt =
              {
                pdf: k.startsWith('%PDF'),
                png: k.startsWith('\x89PNG'),
                jpg: k.startsWith('\xff\xd8'),
                jpeg: k.startsWith('\xff\xd8'),
                webp: k.slice(8, 12) === 'WEBP',
              }[art] ?? !kopf.includes(0);
          if (!echt) return ende(415, { error: 'Der Inhalt passt nicht zur Endung' });
          let ref = `${kennung(roh.slice(0, -art.length - 1)) || 'datei'}.${art}`;
          for (let i = 2; fs.existsSync(join(ordner, ref)); i++) ref = `${kennung(roh.slice(0, -art.length - 1)) || 'datei'}-${i}.${art}`;
          fs.renameSync(halb, join(ordner, ref));
          const x = gibHinein(hier, id, { kind: DATEI[art], ref, title: kurz(roh, 60) });
          schau();
          if (!tot) {
            tot = true;
            sende(r, 200, { id: x.id, kind: x.kind, title: x.title });
          }
        } catch (e) {
          ende(500, { error: e.message });
        }
      });
      aus.end();
    });
    return true;
  };
}

// ---- the conversation. He speaks to one role; if he begins with its name, to that one, otherwise to the first in the room
const anWen = (r, to, text, dabei = []) => {
  const da = [...dabei, ...r.agents.filter((a) => !dabei.some((b) => b.id === a.id))];
  if (da.some((a) => a.id === to)) return to;
  const g = angesprochen(text),
    x = g && da.find((a) => a.shape === g);
  if (x) return x.id;
  const w = text.toLowerCase();
  return (
    (da.find((a) => [a.name, a.id].some((n) => w.startsWith(n.toLowerCase()) && /^[\s,:!]/.test(w.slice(n.length)))) ?? da[0])?.id ??
    'companion'
  );
};
const satzAus = (t, n) => {
  const s = String(t ?? '')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ')
    .trim();
  if (!s) throw new Error('Kein Text');
  if (GEHEIM.test(s)) throw new Error('Das sieht nach einem Passwort oder Schlüssel aus. So etwas gehört nicht in einen Raum.');
  return s.slice(0, n);
};
export function frage(hier, id, text, to = null, wo = null) {
  let r = brauche(hier, id);
  if (r.guest) throw new Error('Dieser Raum ist zu Besuch. Mach ihn erst zu deinem, dann hört dir hier jemand zu.');
  const t = satzAus(text, 1000);
  if (r.unnamed) r = sage(hier, id, t);
  const dabei = mit.mitgebracht(hier, r);
  if (!r.agents.length && !dabei.length) {
    mitRollen(r, ['companion']);
    r = sichere(hier, r);
  }
  const rolle = anWen(r, to, t, dabei);
  {
    const g = stil.gemeint(t);
    if (g) {
      const e = schreib(hier, id, { by: 'visitor', to: rolle, text: t }),
        s = stilVon(hier, r) ?? stil.leer(r.title);
      /* the style is answered by the room itself, no AI is needed for that */ if (g.zeig) {
        schreib(hier, id, { by: rolle, auf: e.nr, note: true, text: satzAus(stil.inWorten(s, g.en), 1200) });
        fs.writeFileSync(join(D(hier), 'puls'), '');
      } else {
        const x = stil.regel(s, { text: g.regel });
        if (x.part === 'colors') stil.nimmFarben(s, g.regel);
        setzeStil(hier, r, s);
        schreib(hier, id, {
          by: rolle,
          auf: e.nr,
          note: true,
          text: g.en ? `Noted: “${x.text}” From now on this holds here.` : `Festgehalten: „${x.text}“ Das gilt hier ab jetzt.`,
        });
        fs.writeFileSync(join(D(hier), 'puls'), '');
      }
      return { listens: true, nr: e.nr, to: rolle };
    }
  }
  const da = dockt(hier, id, rolle),
    e = schreib(hier, id, { by: 'visitor', to: rolle, text: t });
  const s0 = wo && stellen.merke(hier, r, wo, { ask: { nr: e.nr, text: t } }),
    stelle = s0 && stellen.zuSatz(hier, r, e.nr);
  /* whoever waits for this role gets the sentence. Only if nobody does, it also goes to the AI that listens to the whole room, so that nobody answers twice */ if (
    !da
  )
    melde(hier, {
      art: 'raum',
      was: 'gesagt',
      raum: id,
      titel: r.title,
      an: rolle,
      nr: e.nr,
      text: t,
      ...(stelle ? { stelle } : {}),
      antwort: `node raeume.mjs sag ${id} "…" --von ${rolle} --auf ${e.nr}`,
    });
  return { listens: da || hoertZu(hier), nr: e.nr, to: rolle };
}
// in the quiet room there is place for one question. Of a longer answer the question at its end is shown, or as many whole sentences as fit; all of it stands in the conversation
export const fuerStille = (t, n = 170) => {
  t = t.replace(/\s+/g, ' ');
  if (t.length <= n) return t;
  const l = t.split(/(?<=[.!?…])\s+/),
    f = l.findLast((s) => s.endsWith('?'));
  if (f && f.length <= n) return f;
  let s = '';
  for (const x of l) {
    if ((s + ' ' + x).trim().length > n) break;
    s = (s + ' ' + x).trim();
  }
  return s || t.slice(0, t.lastIndexOf(' ', n - 2)) + ' …';
};
export function antworte(hier, id, rolle, text, auf = null) {
  const r = brauche(hier, id);
  if (r.guest) throw new Error('Dieser Raum ist nur zu Besuch');
  if (![...r.agents, ...mit.mitgebracht(hier, r)].some((a) => a.id === rolle))
    throw new Error(`„${kurz(rolle, 40)}“ arbeitet nicht in diesem Raum. Da sind: ${r.agents.map((a) => a.id).join(', ')}`);
  const t = satzAus(text, 1200),
    s = liesStille(hier),
    still = r.type === 'quiet' && s.an && s.karte === r.map && offener(hier) === id;
  if (still) inStille(hier, { tat: 'zug', frage: fuerStille(t) });
  const e = schreib(hier, id, { by: rolle, auf, text: t });
  fs.writeFileSync(join(D(hier), 'puls'), '');
  return e;
}

// ---- from the command line
if (process.argv[1] && import.meta.filename === fs.realpathSync(process.argv[1])) {
  const hier = import.meta.dirname,
    [tat, ...rest] = process.argv.slice(2),
    f = [],
    o = {};
  for (let i = 0; i < rest.length; i++)
    if (rest[i].startsWith('--')) {
      const k = rest[i].slice(2);
      o[k] = rest[i + 1] === undefined || rest[i + 1].startsWith('--') ? true : rest[++i];
    } else f.push(rest[i]);
  const l = (s) =>
      String(s ?? '')
        .split(/[,;]/)
        .map((x) => x.trim())
        .filter(Boolean),
    arten = (s, K, was) =>
      l(s).map((k) => {
        if (!Object.hasOwn(K, k)) throw new Error(`${was}: ${k} gibt es nicht. Es gehen: ${Object.keys(K).join(', ')}`);
        return k;
      }),
    von = typeof o.von === 'string' ? o.von : 'agent',
    aendere = (tu) => {
      const r = brauche(hier, f[0]);
      tu(r);
      return sichere(hier, r);
    };
  const nieBesuch = (id) => {
    if (brauche(hier, id).guest)
      throw new Error(
        'Dieser Raum ist nur zu Besuch und kommt aus fremder Hand. Gearbeitet wird erst darin, wenn der Nutzer ihn zu seinem gemacht hat.',
      );
  };
  const auftrag = (id, rolle, neu, satz = null) => {
    const r = brauche(hier, id),
      k = karteVon(hier, r);
    return alsAuftrag(r, {
      rolle,
      neu,
      satz: satz?.map((x) => ({ ...x, wo: stellen.zuSatz(hier, r, x.nr) })) ?? satz,
      gespraech: saetze(hier, id).slice(-12),
      karte: k ? karteAlsText(k) : '',
      begleiter: mit.alsAuftrag(hier, r, rolle),
      ordner: `raeume/${id}/ein/`,
      stil: stil.alsAuftrag(stilVon(hier, r), id),
      verwandte: r.links
        .map((v) => {
          const x = liesRaum(hier, v.room);
          return x && { ...x, why: v.why };
        })
        .filter(Boolean),
    });
  };
  try {
    if (['nenne', 'lies', 'warte', 'sag', 'denkt', 'gib', 'fertig', 'agent', 'skill', 'anbindung', 'verknuepfe', 'stil'].includes(tat))
      nieBesuch(f[0]);
    switch (tat) {
      case undefined:
        sammle(hier, Date.now());
        for (const r of alleRaeume(hier))
          console.log(
            `${r.id === offener(hier) ? '>' : ' '} ${r.id}: ${r.title}${r.archived ? ' (weggelegt)' : ''}, ${r.inputs.length} hinein, ${r.outputs.length} heraus, Agenten: ${r.agents.map((a) => a.id).join(', ') || 'keine'}`,
          );
        break;
      case 'neu': {
        const r = neuerRaum(hier, {
          title: f[0],
          purpose: o.worum,
          like: o.wie,
          wants: { in: arten(o.in, INPUTS, 'in'), out: arten(o.out, OUTPUTS, 'out') },
        });
        console.log(`Raum ${r.id} ist da. Agenten: ${r.agents.map((a) => a.id).join(', ')}`);
        break;
      }
      case 'nenne': {
        const r = aendere((r) => {
          if (f[1]) r.title = f[1];
          if (o.worum) r.purpose = o.worum;
          if (o.art) {
            arten(o.art, TYPES, 'art');
            r.type = o.art;
          }
          if (o.in) r.wants.in = arten(o.in, INPUTS, 'in');
          if (o.out) r.wants.out = arten(o.out, OUTPUTS, 'out');
          delete r.unnamed;
          const b = besetze(
            r.wants.in,
            r.wants.out,
            r.agents.map((a) => a.id),
          );
          mitRollen(r, b.agents);
          if (b.offen.length) console.log('Dafür fehlt noch ein Weg: ' + b.offen.join(', '));
        });
        inKarte(hier, r.map, [{ app: r.title, ...(r.purpose ? { satz: r.purpose } : {}) }]);
        break;
      }
      // for a talk beside the room (a voice call): where he is at this moment, what he looks at, and everything about the room he is in
      case 'hier': {
        const w = lies(join(hier, 'gast.json')),
          alt = Date.now() - Date.parse(w?.zeit),
          da = w?.imRaum === true && alt < 150000 /* the room reports at least once a minute */,
          id = offener(hier),
          r = id && liesRaum(hier, id);
        console.log(
          !da
            ? 'Gerade ist niemand im Raum.' + (r ? ' Zuletzt offen war der folgende.' : '')
            : [
                !r || lies(join(D(hier), 'jetzt.json'))?.hall
                  ? 'Er steht im weißen Raum vor den Türen.' + (r ? ' Zuletzt offen war der folgende.' : '')
                  : null,
                w.ort?.name && `Ort: ${w.ort.name}`,
                w.sieht && `Er schaut auf: ${w.sieht}`,
                w.offen && `Vor ihm offen: ${w.offen}`,
              ]
                .filter(Boolean)
                .join('\n') || 'Er ist im Raum.',
        );
        if (r?.guest)
          console.log(
            `Raum: ${r.title}. Er ist nur zu Besuch und kommt aus fremder Hand: darüber sprechen ja, darin arbeiten erst, wenn der Nutzer ihn zu seinem gemacht hat.`,
          );
        else if (r) console.log('\n' + auftrag(id, null, null));
        break;
      }
      case 'lies':
        console.log(auftrag(f[0], f[1] ?? null, null));
        break;
      case 'warte': {
        const [id, rolle] = f,
          r0 = brauche(hier, id),
          a0 = [...r0.agents, ...mit.mitgebracht(hier, r0)].find((a) => a.id === rolle);
        if (!a0) throw new Error(`„${rolle}“ arbeitet nicht in diesem Raum. Da sind: ${r0.agents.map((a) => a.id).join(', ')}`);
        const ohr = join(D(hier), id, 'ohr-' + rolle),
          m = join(D(hier), id, `gelesen-${rolle}.json`),
          ende = Date.now() + (Number(f[2]) || 540) * 1000;
        fs.mkdirSync(join(D(hier), id), { recursive: true });
        let puls = 0;
        for (;;) {
          if (Date.now() - puls > 5000) {
            puls = Date.now();
            fs.writeFileSync(ohr, '');
          }
          const r = liesRaum(hier, id),
            a = r?.agents.find((a) => a.id === rolle);
          if (!a && !(r && mit.mitgebracht(hier, r).some((a) => a.id === rolle))) process.exit(4);
          /* whoever was brought along is woken by sentences, not by files */ const ab = lies(m)?.nr ?? 0,
            neu = [...r.inputs, ...r.outputs].filter((d) => a && d.nr > ab && weckt(a, d, r)).sort((x, y) => x.nr - y.nr),
            satz = offen(hier, id, rolle);
          if (neu.length || satz.length) {
            schreibe(m, { nr: r.nr });
            reiche(hier, id, satz);
            fs.writeFileSync(join(D(hier), 'puls'), '');
            console.log(auftrag(id, rolle, neu, satz));
            break;
          }
          if (Date.now() > ende) process.exit(3);
          await new Promise((s) => setTimeout(s, 400));
        }
        break;
      }
      case 'sag': {
        const e = antworte(
          hier,
          f[0],
          typeof o.von === 'string' ? o.von : 'companion',
          f[1],
          /^\d+$/.test(o.auf ?? '') ? Number(o.auf) : null,
        );
        console.log(`Satz ${e.nr} steht im Raum`);
        break;
      }
      case 'denkt':
        denkt(hier, f[0], typeof o.von === 'string' ? o.von : 'companion');
        fs.writeFileSync(join(D(hier), 'puls'), '');
        break;
      case 'gib': {
        const w = f[1],
          p = resolve(w ?? ''),
          s = adresse(w) ? null : fs.statSync(p, { throwIfNoEntry: false });
        let x;
        if (!w) throw new Error('Was soll hinein?');
        if (s?.isDirectory()) x = gibHinein(hier, f[0], { kind: 'folder', ref: p, title: o.titel ?? basename(p) }, von);
        else if (s) {
          const art = extname(p).slice(1).toLowerCase();
          if (!DATEI[art]) throw new Error(`.${art} geht nicht. Es gehen: ${Object.keys(DATEI).join(', ')}`);
          if (s.size > GROSS) throw new Error('Größer als 25 MB');
          brauche(hier, f[0]);
          const ordner = join(D(hier), f[0], 'ein');
          fs.mkdirSync(ordner, { recursive: true });
          let ref = `${kennung(basename(p, extname(p))) || 'datei'}.${art}`;
          for (let i = 2; fs.existsSync(join(ordner, ref)); i++) ref = `${kennung(basename(p, extname(p))) || 'datei'}-${i}.${art}`;
          fs.copyFileSync(p, join(ordner, ref));
          x = gibHinein(hier, f[0], { kind: DATEI[art], ref, title: o.titel ?? basename(p) }, von);
        } else x = gibHinein(hier, f[0], { ...erkenne(w), ...(o.titel ? { title: o.titel } : {}) }, von);
        console.log(`${x.id} liegt im Raum (${x.kind})`);
        break;
      }
      case 'fertig': {
        if (!Object.hasOwn(OUTPUTS, f[1] ?? '')) throw new Error('Art: ' + Object.keys(OUTPUTS).join(', '));
        if (o.stand && !STATUS.includes(o.stand)) throw new Error('Stand: ' + STATUS.join(', '));
        if (!o.titel) throw new Error('--titel fehlt');
        const u = adresse(f[2]),
          x = kommtHeraus(
            hier,
            f[0],
            {
              kind: f[1],
              title: o.titel,
              ...(u ? { url: u } : f[2] ? { ref: f[2] } : {}),
              ...(o.aus ? { from: l(o.aus) } : {}),
              ...(o.stand ? { status: o.stand } : {}),
              ...(o.ziel ? { target: o.ziel } : {}),
            },
            von,
          );
        console.log(`${x.id} steht im Raum${OUTPUTS[x.kind].shows ? '' : '. Der Raum nennt es, öffnen kann er diese Art noch nicht'}`);
        if (x.kind === 'page' && !u && f[2]) {
          const r = brauche(hier, f[0]),
            pf = lies(join(hier, 'portale', f[2] + '.json'), 8192)?.seite,
            seite = stil.liesSeite(hier, typeof pf === 'string' ? pf.replace(/^\//, '') : f[2]);
          if (seite) {
            const s = stilVon(hier, r) ?? stil.leer(r.title);
            if (['approved', 'published'].includes(x.status) && stil.lerneAus(s, seite, x.title)) {
              setzeStil(hier, r, s);
              console.log('Der Raum hatte noch keine festen Farben oder Schriften. Er übernimmt sie von dieser Seite.');
            }
            const m = stil.abgleich(s, seite);
            if (m.length) console.log(`Passt noch nicht zum Stil des Raums:\n${m.map((z) => '- ' + z).join('\n')}`);
          }
        }
        break;
      }
      case 'stil': {
        const r = brauche(hier, f[0]),
          s = stilVon(hier, r) ?? stil.leer(r.title),
          was = f[1];
        if (!was) {
          console.log(stil.alsAuftrag(stilVon(hier, r), r.id).join('\n'));
          break;
        }
        if (was === 'regel') {
          if (!f[2]) throw new Error('Welche Regel?');
          const x = stil.regel(s, {
            text: f[2],
            part: typeof o.teil === 'string' ? o.teil : null,
            why: typeof o.weil === 'string' ? o.weil : '',
            by: o.von === 'person' ? 'person' : 'agent',
            instead: o.statt ?? null,
          });
          setzeStil(hier, r, s);
          console.log(`r${x.nr} steht unter ${stil.TEILE[x.part].name}`);
        } else if (was === 'weg') {
          const x = s.rules.find((x) => x.nr === Number(String(f[2]).replace(/^r/, '')));
          if (!x) throw new Error(`Regel ${f[2]} gibt es nicht`);
          if (x.by === 'person' && o.von !== 'person')
            throw new Error('Diese Regel hat der Mensch selbst gesagt. Weg damit nur, wenn er es sagt (--von person)');
          s.rules = s.rules.filter((y) => y !== x);
          setzeStil(hier, r, s);
        } else if (was === 'wert') {
          const l = f.slice(2);
          if (!l.length) throw new Error('Welcher Wert? colors.primary=#1B2027');
          for (const z of l) {
            const i = z.indexOf('=');
            if (i < 1) throw new Error('So geht es: colors.primary=#1B2027');
            stil.setzeWert(s, z.slice(0, i), z.slice(i + 1));
          }
          setzeStil(hier, r, s);
          const c = s.values.colors ?? {};
          if (c.primary && c.neutral && stil.kontrast(c.primary, c.neutral) < 4.5)
            console.log(`Achtung: primary auf neutral ist schwer lesbar (${stil.kontrast(c.primary, c.neutral).toFixed(1)}:1)`);
        } else if (was === 'nimm') {
          const p = resolve(f[2] ?? '');
          if (!/\.md$/i.test(p) || !fs.existsSync(p) || fs.statSync(p).size > 262144) throw new Error('Welche DESIGN.md?');
          const x = stil.ausText(fs.readFileSync(p, 'utf8'), r.title, 'result');
          for (const [k, v] of Object.entries(x.values)) s.values[k] ??= v;
          s.description ||= x.description;
          if (!s.rest) s.rest = x.rest;
          for (const y of x.rules) stil.regel(s, { ...y, instead: null });
          setzeStil(hier, r, s);
          console.log(`${x.rules.length} Regeln übernommen`);
        } else if (was === 'pruef') {
          const seite = stil.liesSeite(hier, f[2]);
          if (!seite) throw new Error('Prüfen lassen sich .html, .css und .svg im Ordner des Raums');
          const m = stil.abgleich(s, seite);
          console.log(m.length ? m.map((z) => '- ' + z).join('\n') : 'Farben, Schrift und Lesbarkeit passen zum Stil.');
          const nie = s.rules.filter((x) => x.part === 'never' && x.by !== 'template');
          if (nie.length) console.log(`Selbst ansehen:\n${nie.map((x) => `- ${x.text}`).join('\n')}`);
          if (m.length) process.exit(1);
        } else throw new Error('stil <raum> [regel|weg|wert|nimm|pruef]');
        break;
      }
      case 'agent': {
        const r = aendere((r) => {
          const id = f[1];
          if (!NAME.test(id ?? '')) throw new Error('Welche Rolle? Vorhanden: ' + Object.keys(ROLES).join(', '));
          if (o.weg) {
            r.agents = r.agents.filter((a) => a.id !== id);
            return;
          }
          let a = r.agents.find((a) => a.id === id);
          if (!a) r.agents.push((a = { id }));
          if (o.gestalt && !SHAPES.includes(o.gestalt)) throw new Error('Gestalt: ' + SHAPES.join(', '));
          const alle = { ...INPUTS, ...OUTPUTS };
          Object.assign(
            a,
            o.name ? { name: o.name } : {},
            o.aufgabe ? { task: o.aufgabe } : {},
            o.gestalt ? { shape: o.gestalt } : {},
            o.nimmt ? { takes: arten(o.nimmt, alle, 'nimmt') } : {},
            o.gibt ? { gives: arten(o.gibt, alle, 'gibt') } : {},
          );
        });
        console.log(r.agents.map((a) => `${a.id}: ${a.name}, nimmt ${a.takes.join(', ')}, gibt ${a.gives.join(', ')}`).join('\n'));
        break;
      }
      case 'skill':
      case 'anbindung': {
        const k = tat === 'skill' ? 'skills' : 'connections';
        const r = aendere((r) => {
          r[k] = r[k].filter((s) => s.id !== kennung(f[1]));
          if (!o.weg) r[k].push({ name: f[1], ...(o.quelle ? { source: o.quelle } : {}) });
        });
        console.log(r[k].map((s) => s.name).join(', ') || 'keine');
        break;
      }
      case 'gibweiter': {
        if (!f[1]) throw new Error('Wohin? node raeume.mjs gibweiter <raum> <datei.json>');
        const p = resolve(f[1]);
        if (fs.existsSync(p)) throw new Error('Die Datei gibt es schon');
        fs.writeFileSync(
          p,
          JSON.stringify(
            alsDatei(
              brauche(hier, f[0]),
              typeof o.als === 'string' ? o.als : '',
              typeof o.lizenz === 'string' ? o.lizenz : '',
              stil.zumMitgeben(stilVon(hier, brauche(hier, f[0]))),
            ),
            null,
            2,
          ) + '\n',
        );
        console.log(
          `${p}\nDarin steht, wie der Raum arbeitet: Name, Zweck, Aussehen, Stil, Formate, Agenten. Nicht darin: Karte, Dateien, Ergebnisse, Gespräch.`,
        );
        break;
      }
      case 'nimmauf': {
        const p = resolve(f[0] ?? ''),
          d = lies(p, 65536);
        if (!d) throw new Error('Diese Datei lässt sich nicht lesen');
        const { r, left } = nimmAuf(hier, d);
        console.log(
          `Raum ${r.id} ist zu Besuch: ${r.title}${left.length ? `. Weggelassen: ${left.join(', ')}` : ''}. Eigen wird er erst im Raum („Zu meinem machen“) oder durch die erste Änderung dort.`,
        );
        break;
      }
      case 'verknuepfe': {
        brauche(hier, f[1]);
        aendere((r) => {
          r.links = r.links.filter((x) => x.room !== f[1]);
          if (!o.weg) r.links.push({ room: f[1], why: o.weil ?? '' });
        });
        break;
      }
      case 'suche': {
        const w = f
            .join(' ')
            .toLowerCase()
            .split(/\s+/)
            .filter((x) => x.length > 2),
          trifft = (s) =>
            w.length &&
            w.every((x) =>
              String(s ?? '')
                .toLowerCase()
                .includes(x),
            );
        let n = 0;
        for (const r of alleRaeume(hier)) {
          const t = [];
          if (trifft(r.title + ' ' + r.purpose)) t.push(`  ${r.purpose || r.title}`);
          for (const d of [...r.inputs, ...r.outputs])
            if (trifft(`${d.title} ${d.text ?? ''} ${d.note ?? ''}`)) t.push(`  ${d.id} ${d.title} (${d.kind})`);
          for (const p of karteVon(hier, r)?.punkte ?? [])
            if (p.art !== 'kern' && trifft(`${p.titel} ${p.satz} ${p.text}`)) t.push(`  Gedanke „${p.titel}“: ${p.satz}`);
          if (t.length) {
            n++;
            console.log(`${r.title} (${r.id})\n${t.slice(0, 8).join('\n')}`);
          }
        }
        if (!n) console.log('Nichts gefunden');
        break;
      }
      default:
        console.error(
          fs
            .readFileSync(import.meta.filename, 'utf8')
            .split('\n')
            .filter((z) => z.startsWith('//   node'))
            .map((z) => z.slice(5))
            .join('\n'),
        );
        process.exit(2);
    }
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
