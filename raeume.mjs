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
//   node raeume.mjs finde "Ich muss lernen"                               which of his rooms fits what he needs (anliegen.mjs)
//   node raeume.mjs stand <room> [--woran "…"] [--schritt "…"] [--erledigt]     where he stopped there and what comes next (arbeit.mjs). Private, never part of a room file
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
import * as verlauf from './verlauf.mjs'; // what he has made, found again
import * as szene from './szene.mjs'; // rooms in which one creates with words
import * as spiel from './spiel.mjs'; // the room in which games are made
import * as arbeit from './arbeit.mjs';
import { anliegen, passt, vorschlag } from './anliegen.mjs'; // where he stopped in a room, and which room fits what he needs
import * as anrede from './anrede.mjs';
import * as umbau from './umbau.mjs';
import * as werden from './werden.mjs'; // from an idea to the thing: points, parts, app, website or room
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
// a topic of a study room: a room of its own that belongs to it, with the same light and the same helpers. Without a name it takes that of its first source
export function neuesThema(hier, von, titel = '', beispiel = null) {
  const v = brauche(hier, von),
    t = new Date().toISOString(),
    name = kurz(titel, 40);
  if (v.type !== 'study' || v.guest) throw new Error('Themen gibt es nur in deinem Studienraum');
  let r = pruefe(
    {
      id: frei(hier, name || 'thema'),
      title: name || 'Neues Thema',
      created: t,
      opened: t,
      type: 'study',
      topic: v.id,
      sample: beispiel,
      actions: v.actions,
      look: v.look,
      wants: v.wants,
      agents: v.agents,
      skills: v.skills,
      connections: v.connections,
      unnamed: !name,
    },
    undefined,
  );
  r = sichere(hier, r);
  stilWeiter(hier, v, r);
  if (name) inKarte(hier, r.map, [{ app: name }]);
  return r;
}
export function tauf(hier, id, titel) {
  const r = brauche(hier, id),
    t = kurz(titel, 40);
  if (!t || r.guest) return r;
  r.title = t;
  delete r.unnamed;
  const n = sichere(hier, r);
  inKarte(hier, n.map, [{ app: t }]);
  return n;
}
// how many places the pinned doors take: what is hidden or in the bin takes none
const FEST = 7;
/* so many doors stand in the white room (halle.js, TUEREN) beside the empty one. By itself the program pins only five, so that new rooms find a place */ const feste =
  (hier, ohne = null) => alleRaeume(hier).filter((x) => x.pinned && !x.archived && !x.hidden && x.id !== ohne).length;
export function raeumeWeg(hier, id, weg = true) {
  const r = brauche(hier, id);
  r.archived = weg;
  return sichere(hier, r);
}
// a word that only answers („Das genügt mir.“, "Next question, please.", „Danke“) says nothing about what a room is for: it names no room. The buttons of the quiet room say such sentences too
const ANTWORT = new Set(
  (
    'ja nein doch ok okay gut schön super prima toll danke dankeschön bitte weiter fertig genug genügt reicht stopp stop halt moment warte alles klar das es ist war mir uns für heute jetzt erstmal erst mal so und nächste frage hallo hi hey hm äh ähm ' +
    'yes yeah no nope fine great thanks thank you please continue go on next question done enough that is it for me us now today wait hello well'
  ).split(' '),
);
export const nurAntwort = (t) => {
  const w = String(t ?? '')
    .toLowerCase()
    .replace(/['’]s\b/g, ' is')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  return w.length > 0 && w.length <= 10 && w.every((x) => ANTWORT.has(x));
};
export function sage(hier, id, satz) {
  let r = brauche(hier, id);
  const t = String(satz ?? '')
    .trim()
    .slice(0, 4000);
  if (!t) throw new Error('Kein Text');
  const x = gibHinein(hier, id, erkenne(t));
  r = brauche(hier, id);
  if (r.unnamed && x.kind === 'text' && !nurAntwort(t)) {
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
const inhalt = (hier, r) => verlauf.hatInhalt(hier, r, saetze(hier, r.id), karteVon(hier, r)?.punkte.length ?? 0);
// a room in which something has come into being is never without a name: only so does he see it again
const benenne = (hier, r) => {
  if (!r?.unnamed || r.like || r.guest || r.topic /* a topic takes the name of its first source */ || !inhalt(hier, r)) return r;
  r.title = verlauf.nameFuer(hier, r, saetze(hier, r.id), alleRaeume(hier));
  delete r.unnamed;
  r.keep ??= 'later';
  r = sichere(hier, r);
  inKarte(hier, r.map, [{ app: r.title }]);
  return r;
};
// where things stand in a room, read again only when something in it has changed
const stehtDa = new Map();
const themenVon = (hier, r, alle = null) =>
  r.type === 'study' && !r.topic ? [r, ...(alle ?? alleRaeume(hier)).filter((x) => x.topic === r.id && !x.archived)] : null;
const standVon = (hier, r, { seit = null, alle = null } = {}) =>
  arbeit.stand(hier, r, { karte: karteVon(hier, r), seit, themen: themenVon(hier, r, alle) });
const zeileVon = (hier, r, alle) => {
  if (r.guest || r.unnamed) return null;
  const von = [r, ...(themenVon(hier, r, alle) ?? []).slice(1)],
    t =
      von
        .map((x) =>
          [
            zeit(P(hier, x.id)),
            ...['gespraech.jsonl', 'arbeit.json', 'werk.json', 'spiel.json'].map((f) => zeit(join(D(hier), x.id, f))),
          ].join(),
        )
        .join() + zeit(join(hier, 'konzept', r.map + '.jsonl')),
    a = stehtDa.get(r.id);
  if (a?.t === t) return a.z;
  let z = null;
  try {
    z = arbeit.zeile(standVon(hier, r, { alle }), werden.deutsch(hier));
  } catch (e) {
    console.error('Arbeitsstand', e.message);
  }
  stehtDa.set(r.id, { t, z });
  return z;
};
export const imWeissen = (hier) => lies(join(D(hier), 'jetzt.json'))?.hall === true;
// when he was really here last. A headset that was taken off, or a computer that was switched off, leaves no step into the white room: then the last trace counts
const zuletztDa = (hier, r, j) => {
  const ab = arbeit.lies(hier, r.id).off;
  if (ab) return ab;
  const jetzt = Date.now(),
    spur = Math.max(
      Date.parse(j.since) || 0,
      Date.parse(saetze(hier, r.id).at(-1)?.at) || 0,
      Date.parse(arbeit.lies(hier, r.id).read?.at) || 0,
    );
  return new Date(jetzt - spur > 6 * 36e5 ? spur : jetzt).toISOString();
};
// what the companion says when he comes back into a room, or null. Never in the quiet room (his own question stands there), never when he wants quiet, never to a guest
function holAb(hier, r, vorher) {
  if (r.guest || r.type === 'quiet') return null;
  try {
    const l = saetze(hier, r.id),
      neu = l.some((x) => x.by !== 'visitor' && vorher && x.at > vorher),
      g = arbeit.gruss(standVon(hier, r, { seit: vorher }), r, werden.deutsch(hier), { neu });
    if (!g) return null;
    const kurzWeg = !vorher || Date.now() - Date.parse(vorher) < arbeit.PAUSE,
      still = werden.ruhe(hier);
    if (!kurzWeg && !still) return g;
    return g.open?.auto ? { open: g.open } : null; /* the page he left open lies there again, without a word */
  } catch (e) {
    console.error('Arbeitsstand', e.message);
    return null;
  }
}
// the headset is taken off inside a room, and put on again there
export function brille(hier, an) {
  const p = join(D(hier), 'jetzt.json'),
    j = lies(p),
    r = liesRaum(hier, j?.room);
  if (!r || j.hall) return;
  if (!an) {
    arbeit.brilleAb(hier, r.id);
    return;
  }
  const ab = arbeit.brilleAuf(hier, r.id);
  if (!ab) return;
  r.seen = new Date().toISOString();
  sichere(hier, r);
  const back = holAb(hier, r, ab);
  schreibe(p, { ...j, since: r.seen, before: ab, back });
}
export function wieStehts(hier, id) {
  const r = brauche(hier, id);
  return standVon(hier, r);
}
// an AI writes down where things stand. What it calls his own step has to be found in his own words
export function merkeStand(hier, id, { now = '', next = '', done = false, person = false } = {}) {
  const r = liesRaum(hier, id);
  if (!r || r.guest) return null;
  try {
    return arbeit.merke(hier, id, { now, next, done, person: person || (!!next && selbstGesagt(hier, id, next)) });
  } catch {
    return null;
  }
}
// what he needs → the rooms that fit, best first, or an offer. null = the sentence is meant for something else
export function finde(hier, satz) {
  const s = String(satz ?? '').slice(0, 400),
    a = anliegen(s, { bau: !!werden.vorhaben(s) || szene.istDing(s) });
  if (!a) return null;
  const alle = alleRaeume(hier).filter((r) => !r.archived && !(r.unnamed && !inhalt(hier, r))),
    tuer = (r) => (r.topic && alle.some((x) => x.id === r.topic) ? r.topic : r.id),
    als = (r, why) => ({
      id: tuer(r),
      ...(tuer(r) !== r.id ? { enter: r.id, topic: r.title } : {}),
      title: liesRaum(hier, tuer(r)).title,
      why,
    });
  if (a.was === 'last') {
    const da = alle.filter((r) => r.seen && !r.guest),
      j = lies(join(D(hier), 'jetzt.json')),
      r = da.find((r) => r.id === j?.room) ?? da[0];
    return r ? { was: 'last', rooms: [als(r, 'last')] } : null;
  }
  const g = passt(
    s,
    alle.map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      purpose: r.purpose,
      worte: [
        ...r.inputs.map((i) => i.title),
        ...(karteVon(hier, r)?.punkte ?? []).filter((p) => p.id !== 'kern').map((p) => p.titel),
        ...beispielWorte(hier, r),
      ].join(' '),
      gesagt: saetze(hier, r.id)
        .filter((x) => x.by === 'visitor')
        .slice(-12)
        .map((x) => x.text)
        .join(' '),
      opened: r.opened,
      hidden: r.hidden === true,
      guest: r.guest === true,
    })),
  );
  const rooms = [];
  for (const x of g.rooms) {
    const y = als(liesRaum(hier, x.id), x.why);
    if (!rooms.some((z) => z.id === y.id)) rooms.push(y);
  }
  if (rooms.length) return { was: 'need', rooms };
  if (!a.offen) return null;
  const v = vorschlag(a.kreise);
  return {
    was: 'need',
    rooms: [],
    offer:
      v && fs.existsSync(join(hier, 'beispiele', 'raeume', v + '.json'))
        ? { preset: v, title: lies(join(hier, 'beispiele', 'raeume', v + '.json'), 65536)?.title ?? '' }
        : {},
  };
}
// the example in a study room has its name in both languages, and he may use either
const beispielWorte = (hier, r) => {
  if (!r.sample || !NAME.test(r.sample)) return [];
  const d = lies(join(hier, 'beispiele', 'quellen', r.sample, 'thema.json'), 8192);
  return d ? [d.de, d.en].filter((x) => typeof x === 'string') : [];
};
export function inHalle(hier) {
  const p = join(D(hier), 'jetzt.json'),
    j = lies(p),
    r = liesRaum(hier, j?.room);
  if (!r || j.hall) return;
  r.seen = zuletztDa(hier, r, j);
  benenne(hier, sichere(hier, r));
  schreibe(p, { ...j, hall: true });
  werden.verberge(hier, r.id);
}
export function betritt(hier, id) {
  let erst = false;
  inHalle(hier);
  for (const x of alleRaeume(hier)) if (x.keep === 'ask' && x.id !== id) sichere(hier, { ...x, keep: 'later' });
  /* no answer counts as later */ const r = brauche(hier, id),
    vorher = r.seen ?? r.opened,
    war = !!r.seen;
  r.opened = r.seen = new Date().toISOString();
  if (r.archived) delete r.archived;
  if (r.unnamed && !r.like && !r.type && !r.guest && !szene.hatSzene(hier, id)) {
    szene.beginne(hier, id);
    erst = true;
  }
  const werk = werden.liesWerk(hier, id);
  if (werk && !r.type && !szene.hatSzene(hier, id)) {
    szene.beginne(hier, id);
    erst = true;
  }
  if (r.unnamed && r.like) {
    delete r.unnamed;
    r.title = kurz(r.title, 30) + ', Variante';
    inKarte(hier, r.map, [{ app: r.title }]);
  }
  const n = sichere(hier, r);
  arbeit.brilleAuf(hier, id);
  const back = war ? holAb(hier, n, vorher) : null;
  if (zumErschaffen(hier, n)) werden.mitte(hier, n);
  /* the map of this room is there from the beginning, with nothing but its middle */ schreibe(join(D(hier), 'jetzt.json'), {
    room: id,
    since: n.opened,
    before: vorher,
    ...(back ? { back } : {}),
  });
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
    stufe:
      (still ? 'konzept' : szene.hatSzene(hier, id) && (!n.type || n.type === 'map') ? 'entwickeln' : TYPES[n.type]?.stage) ??
      (zeit(join(hier, 'projekte', n.map + '.json')) ? 'entwickeln' : 'konzept'),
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
  if (erst) szene.umgebung(hier, id, 'empty');
  else szene.umgebungZurueck(hier, id); // what is created begins in the dark
  if (werk) werden.zeige(hier, id); // what is being built here stands in front of him again
  melde(hier, {
    art: 'raum',
    was: 'betreten',
    raum: id,
    titel: n.title,
    ...(n.guest ? { besuch: true } : { worum: n.origin ? null : n.purpose || null, auftrag: `node raeume.mjs lies ${id}` }),
  });
  const zeigt =
      n.type === 'study' && !n.guest
        ? null
        : TYPES[n.type]?.opens /* in an own study room he chooses the topic first, quellen.mjs opens what belongs to it */,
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
  {
    const j = lies(join(D(hier), 'jetzt.json'));
    for (const r of l)
      if (r.unnamed && !r.like && !r.topic && (r.id !== j?.room || j.hall) && benenne(hier, r).title !== 'Neuer Raum') neu = true;
  } // rooms from before this rule, and those an AI has filled while nobody was in them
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
    if (['jetzt', 'blick', 'aendern'].includes(f) || f.startsWith('umgebung-')) continue;
    /* the surrounding is no result */ const p = join(hier, 'landschaft', f + '.json'),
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
    if (
      t < seit ||
      gesehen.get(p) === t ||
      /^zuruf/.test(f) ||
      werden.istWerk(f) ||
      l.some((x) => f.startsWith(x.id.slice(0, 40) + '-') && /-[ea]\d+$/.test(f))
    )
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
const fragtNoch = (hier, id) => {
  const x = saetze(hier, id).at(-1);
  return x && x.by !== 'visitor' && /\?\s*$/.test(x.text) ? kurz(x.text.split(/(?<=[.!?…])\s+/).at(-1), 120) : '';
};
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
  const still = werden.ruhe(hier);
  for (const r of l) {
    if (r.guest) continue;
    const w = werden.lage(hier, r);
    if (w && r.id !== now) {
      const vor = r.seen ?? r.created,
        a = still ? '' : fragtNoch(hier, r.id),
        x = w.news.filter((x) => x.at > vor && (!still || ['base', 'ready'].includes(x.kind))).at(-1);
      if (w.trouble) setze(r.id, { kind: 'answer', text: w.trouble, n: 1 });
      else if (a) setze(r.id, { kind: 'answer', text: a, n: 1 });
      else if (x) setze(r.id, { kind: 'done', text: x.text.replace(/[.]$/, ''), n: 1 });
      if (w.trouble || a || x || still) continue;
    }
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
    sz = jetzt && szene.fuerBrille(hier, jetzt),
    talk = jetzt && fuerRaum(hier, jetzt, (x) => dockt(hier, jetzt, x) || hoertZu(hier), jz?.before ?? null);
  return {
    now: jetzt,
    ...(sz ? { scene: sz, ...(szene.hatUmgebung() ? { surrounding: true } : {}) } : {}),
    ...(talk ? { talk } : {}),
    ...(jz?.back && jz.room === jetzt && !jz.hall ? { back: { ...jz.back, key: jz.since } } : {}),
    quiet: werden.ruhe(hier),
    along: anrede.stand(hier).an,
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
        ...(r.unnamed && (r.like || !inhalt(hier, r)) ? { blank: true } : {}),
        ...(r.keep && (r.type || inhalt(hier, r)) ? { keep: r.keep } : {}),
        ...(verlauf.bildZeit(hier, r.id) ? { pic: verlauf.bildZeit(hier, r.id) } : {}),
        unnamed: r.unnamed === true,
        created: r.created,
        type: r.type,
        ...(r.topic ? { topic: r.topic } : {}),
        ...(r.actions ? { actions: r.actions } : {}),
        ...(r.type === 'game'
          ? {
              ...(r.id === jetzt ? { game: spiel.fuerBrille(hier, r.id, true) } : { made: spiel.fuerBrille(hier, r.id, false) }),
              ...(r.way ? { way: r.way } : {}),
            }
          : {}),
        ...(r.archived ? { archived: true } : {}),
        ...(r.hidden ? { hidden: true } : {}),
        ...(r.pinned ? { pinned: true } : {}),
        ...((z) => (z ? { left: z } : {}))(zeileVon(hier, r, alle)),
        ...(braucht.has(r.id) ? { needs: braucht.get(r.id) } : {}),
        ...((w) => (w ? { work: { ...w, asks: fragtNoch(hier, r.id) } } : {}))(werden.lage(hier, r)),
        ...((u) => (u ? { rework: u } : {}))(umbau.fuerBrille(hier, r.id)),
        ...(umbau.hatVorher(hier, r.id) ? { before: true } : {}),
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
const STANDARD = ['studienraum', 'musik', 'stille', 'sternenmeer', 'spielraum'];
const unbenutzt = (hier, r) =>
  !r.inputs.length && !r.outputs.length && !saetze(hier, r.id).length && (karteVon(hier, r)?.punkte.length ?? 1) <= 1;
function stelleAuf(hier) {
  const p = join(D(hier), 'standard.txt'),
    da = new Set(),
    voll = () => feste(hier) >= 5;
  try {
    for (const z of fs.readFileSync(p, 'utf8').split('\n')) if (z.trim()) da.add(z.split(' ')[0]);
  } catch {}
  // two servers can start in the same moment (a new one is tried out beside the old one): whoever makes the mark first sets the room up, so that no door ever stands there twice
  const marke = (n) => join(D(hier), `standard-${n}.marke`),
    frei1 = (n) => {
      try {
        fs.rmSync(marke(n), { force: true });
      } catch {}
    },
    steht = (n) => {
      try {
        return fs
          .readFileSync(p, 'utf8')
          .split('\n')
          .some((z) => z.split(' ')[0] === n);
      } catch {
        return false;
      }
    };
  const meins = (n) => {
    if (Date.now() - zeit(marke(n)) > 60000) frei1(n);
    try {
      fs.writeFileSync(marke(n), '', { flag: 'wx' });
    } catch {
      return false;
    }
    if (!steht(n)) return true;
    frei1(n);
    return false;
  };
  for (const [i, n] of STANDARD.entries())
    if (!da.has(n))
      try {
        const d = lies(join(hier, 'beispiele', 'raeume', n + '.json'), 65536);
        if (!d) continue;
        /* its file comes with a later version */ if (!meins(n)) continue;
        try {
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
        } finally {
          frei1(n);
        }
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
  szene.postfach(
    hier,
    () => offener(hier),
    (id, satz) => erschaffe(hier, id, satz, 'agent'),
  );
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
    game: (v) => {
      const r = eigen(hier, v.room);
      if (r.type !== 'game') throw new Error('In diesem Raum entsteht kein Spiel');
      spiel.nimm(hier, r.id, v.state);
      return { room: r.id };
    },
    find: (v) => finde(hier, v.text) ?? { rooms: null },
    headset: (v) => {
      brille(hier, v.on === true);
      return {};
    },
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
      if (on && feste(hier, r.id) >= FEST) throw new Error('Sieben Türen sind schon angeheftet. Erst eine davon lösen.');
      r.pinned = on;
      if (on) delete r.hidden;
      sichere(hier, r);
      return {};
    },
    // out of sight, or back again
    hide: (v) => {
      const r = brauche(hier, v.room);
      if (v.on !== false) r.hidden = true;
      else {
        delete r.hidden;
        if (
          r.pinned &&
          v.undo !== true /* taken back at once: everything is as it was, also where more are pinned than fit */ &&
          feste(hier, r.id) >= FEST
        )
          r.pinned = false;
      }
      sichere(hier, r);
      return { room: r.id, pinned: r.pinned === true };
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
      if (!v.like) {
        const leer = alleRaeume(hier).find((x) => x.unnamed && !x.like && !x.topic && !x.guest && !inhalt(hier, x));
        if (leer) return { room: sichere(hier, { ...leer, keep: 'ask', opened: new Date().toISOString() }).id };
      }
      /* one empty room is enough, it is used until something stands in it */ const r = neuerRaum(hier, { like: v.like || null });
      if (!v.like) sichere(hier, { ...r, keep: 'ask' });
      return { room: r.id };
    },
    // the question in the white room: keep (a door of its own, if there is place), later (it stays in the history), bin (put away, and it can always be brought back)
    keep: (v) => {
      const r = brauche(hier, v.room);
      if (v.how === 'keep') {
        delete r.keep;
        delete r.hidden;
        r.pinned ||= feste(hier, r.id) < FEST;
      } else {
        r.keep = 'later';
        if (v.how === 'bin') {
          r.archived = true;
          r.pinned = false;
        }
      }
      sichere(hier, r);
      return { room: r.id, pinned: r.pinned === true };
    },
    picture: (v) => {
      brauche(hier, v.room);
      verlauf.nimmBild(hier, v.room, v.data);
      return {};
    },
    ask: (v) => frage(hier, v.room, v.text, v.to, v.wo && typeof v.wo === 'object' ? v.wo : null),
    // during a call: was this sentence meant for the room? · may the room listen along at all
    whom: (v) => {
      const ich = anrede.stand(hier);
      return ich.an ? anrede.wem(hier, v.text) : { an: 'anruf' };
    },
    along: (v) => {
      anrede.setze(hier, v.on === true);
      return {};
    },
    // a source is taken out of the room: its file moves to ein/weg/, nothing is deleted
    away: (v) => {
      nimmHeraus(hier, v.room, v.item);
      return { room: v.room };
    },
    build: (v) => ({ kind: baue(hier, v.room, v.kind) }),
    rework: (v) => ({ did: entscheide(hier, v.room, v.how) }),
    quiet: (v) => {
      stelleRuhe(hier, v.on !== false);
      return {};
    },
    show: (v) => ({ ok: werden.zeige(hier, brauche(hier, v.room).id) }),
    say: (v) => {
      const alt = eigen(hier, v.room),
        leer = alt.unnamed && !alt.like;
      if (werden.befehl(v.text)?.was === 'ruhe' || werden.liesWerk(hier, alt.id) || (leer && aufDemWeg(hier, alt, String(v.text ?? '')))) {
        const a = frage(hier, alt.id, v.text);
        return { room: alt.id, title: liesRaum(hier, alt.id).title, ...(a.work ? { work: true } : {}) };
      }
      const r = sage(hier, alt.id, v.text);
      if (leer && !r.type && !szene.hatSzene(hier, r.id)) {
        szene.beginne(hier, r.id);
        szene.umgebung(hier, r.id, 'empty');
      }
      const g = leer ? erschaffe(hier, r.id, v.text) : null;
      if (g) taufe(hier, r.id, g.words);
      return { room: r.id, title: r.title, ...(g?.names.length ? { grew: g.names } : {}), ...(g?.unknown ? { unknown: true } : {}) };
    },
    // his hand: something put there, taken back, or another surrounding. The first thing gives an unnamed room its name
    scene: (v) => {
      let r = eigen(hier, v.room);
      if (!zumErschaffen(hier, r)) throw new Error('In diesem Raum wird anders gearbeitet');
      const g = Array.isArray(v.ops) ? szene.aendere(hier, r.id, v.ops, 'visitor').getan : [];
      if (MOODS.includes(v.mood) && v.mood !== r.look.mood) {
        r = liesRaum(hier, r.id);
        r.look.mood = v.mood;
        r = sichere(hier, r);
      }
      if (v.around) szene.umgebung(hier, r.id, v.around);
      const n = szene.namen(hier, r.id, g);
      if (r.unnamed && n.length) {
        r = liesRaum(hier, r.id);
        r.title = kurz(n.join(', '), 40);
        delete r.unnamed;
        r = sichere(hier, r);
        inKarte(hier, r.map, [{ app: r.title }]);
      }
      return { room: r.id, did: g.map((x) => x.was) };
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
      if (r?.unnamed && (r.like ? !r.inputs.length && !r.outputs.length && !karteVon(hier, r) : !inhalt(hier, r))) {
        fs.rmSync(P(hier, r.id), { force: true });
        fs.rmSync(join(D(hier), r.id, 'design.md'), { force: true });
        szene.vergiss(hier, r.id);
        if (offener(hier) === null) fs.rmSync(join(D(hier), 'jetzt.json'), { force: true });
      }
      return {};
    },
    archive: (v) => {
      const r = brauche(hier, v.room);
      r.archived = v.on !== false;
      if (!r.archived && r.pinned && v.undo !== true && feste(hier, r.id) >= FEST) r.pinned = false;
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
    if (weg === '/raeume/bild' && q.method === 'GET') {
      const b = verlauf.liesBild(hier, new URL(q.url, 'http://x').searchParams.get('room'));
      if (!b) {
        sende(r, 404, {});
        return true;
      }
      r.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' });
      r.end(b);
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
const zumErschaffen = (hier, r) => !r.guest && (!r.type || r.type === 'map');
// one of his sentences, heard as something to create: { names, unknown, undone, … } or null when it has nothing to do with that. In a room made for it naming a thing is enough, in others he has to say that it should be built
export function erschaffe(hier, id, satz, by = 'visitor', frei = null) {
  const r = liesRaum(hier, id);
  if (!r || !zumErschaffen(hier, r)) return null;
  try {
    const g = szene.hoere(hier, id, satz, { frei: frei ?? szene.hatSzene(hier, id), by });
    if (g?.mood && g.mood !== r.look.mood) {
      const x = liesRaum(hier, id);
      x.look.mood = g.mood;
      sichere(hier, x);
    }
    return g;
  } catch (e) {
    console.error('Szene', e.message);
    return null;
  }
}
// "Wald, Glühwürmchen" is a better name on a door than the first words of "Bau mir einen …"
const taufe = (hier, id, w) => {
  let r = liesRaum(hier, id);
  if (w?.length) {
    r.title = kurz(w.join(', '), 40);
    r = sichere(hier, r);
    inKarte(hier, r.map, [{ app: r.title }]);
  }
  return r;
};
// ---- the way from an idea to the thing (werden.mjs). A sentence belongs to it when something is being built here, when he is in the concept, or when he says that it shall become an app or a website
const imKonzept = (hier, id) => {
    const j = lies(join(D(hier), 'jetzt.json'));
    return j?.room === id && !j.hall && lies(join(hier, 'stufe.json'))?.stufe === 'konzept';
  },
  KULISSE = /\b(?:hier im raum|im raum|um mich(?: herum)?|umgebung|landschaft|am himmel|in the room|around me|surrounding|in the sky)\b/i,
  HIERHIN = /\bhier(?:hin|her)\b|\bhier\b.*\bhin\b|\b(?:put|place|build|make)\b.*\bhere\b/i,
  WILL =
    /\b(?:ich|wir|bau|baue|mach|mache|entwickel\w*|programmier\w*|erstell\w*|brauch\w*|will|wollen|möchte\w*|i|we|build|make|want|need|create)\b/i;
const aufDemWeg = (hier, r, t) => {
  if (!zumErschaffen(hier, r)) return null;
  const w = werden.liesWerk(hier, r.id),
    art = werden.vorhaben(t);
  if (w && w.kind !== 'room') return KULISSE.test(t) || (HIERHIN.test(t) && szene.istDing(t)) ? null : { art: w.kind };
  if (imKonzept(hier, r.id)) return { art };
  return art && (r.unnamed || WILL.test(t)) ? { art } : null;
};
const NAMENLOS = /^(?:Neue App|Neue Website|New app|New website|Neuer Raum|Deine Idee|Your idea)(?: \d+)?$/,
  heisst = (hier, id, titel) => {
    const r = liesRaum(hier, id);
    if (!titel || r.title === kurz(titel, 40)) return r;
    r.title = kurz(titel, 40);
    delete r.unnamed;
    const n = sichere(hier, r);
    inKarte(hier, n.map, [{ app: n.title }]);
    return n;
  };
// his sentence becomes points, and with the first idea the thing begins to be built. neu = the room had no name yet
function denkeMit(hier, r, t, weg, neu) {
  const de = werden.deutsch(hier),
    w = werden.liesWerk(hier, r.id),
    art = weg.art ?? w?.kind ?? null,
    sagtName = !!werden.gesagterName(t),
    geraten = (neu || NAMENLOS.test(r.title)) && !sagtName;
  if (neu || NAMENLOS.test(r.title) || sagtName) {
    const n = werden.nameAus(t, art);
    if (n || neu)
      r = heisst(
        hier,
        r.id,
        n ?? (art === 'page' ? (de ? 'Neue Website' : 'New website') : art === 'app' ? (de ? 'Neue App' : 'New app') : r.title),
      );
  }
  const punkte = werden.denke(hier, r, t);
  if (!w && weg.art) werden.beginne(hier, r, weg.art);
  else if (w) {
    if (!w.planned) werden.umrisse(hier, r);
    else if (w.title !== r.title) werden.heisse(hier, r);
  }
  if (geraten || sagtName) werden.geraten(hier, r.id, geraten);
  return { r, punkte };
}
// words that steer the way: quiet, or build it now. Gives back the answer for the room, or null
// a rebuild that is too large: he decides. how = concept (back to it, building stops), anyway (rebuild it here), before (the version before the last rebuild)
export function entscheide(hier, id, how) {
  const r = brauche(hier, id);
  if (r.guest) throw new Error('Dieser Raum ist nur zu Besuch');
  if (how === 'concept') {
    werden.zurueck(hier, r);
    if (offener(hier) === id) stufe(hier, { raum: id, app: r.map, stufe: 'konzept' });
  } else if (how === 'anyway') {
    if (!werden.trotzdem(hier, r)) throw new Error('Gerade steht kein Umbau an');
  } else if (how === 'before') {
    werden.vorige(hier, r);
    if (offener(hier) === id) {
      stufe(hier, { raum: id, app: r.map, stufe: 'entwickeln' });
      werden.zeige(hier, id);
    }
  } else throw new Error('concept, anyway oder before');
  fs.writeFileSync(join(D(hier), 'puls'), '');
  return how;
}
function lenke(hier, r, t) {
  if (werden.liesWerk(hier, r.id)) {
    const how = umbau.wort(t, { offen: !!umbau.liesUmbau(hier, r.id), alt: !!umbau.hatVorher(hier, r.id) });
    if (how) return { listens: true, nr: 0, to: null, did: entscheide(hier, r.id, how) };
  }
  if (/\b(?:wo|where)\b/i.test(t) && anliegen(t)?.was === 'last')
    return {
      listens: true,
      nr: 0,
      to: null,
      did: 'where',
      say: r.type === 'quiet' ? '' : (arbeit.gruss(standVon(hier, r), r, werden.deutsch(hier))?.text ?? ''),
    };
  if (arbeit.ERLEDIGT.test(t) && (themenVon(hier, r) ?? [r]).some((x) => arbeit.erledige(hier, x.id)))
    return { listens: true, nr: 0, to: null, did: 'settled' };
  /* the step he had set himself is done */ {
    const n = r.unnamed || r.type === 'quiet' ? null : arbeit.fuerSpaeter(t);
    if (n && merkeStand(hier, r.id, { next: n, person: true })) return { listens: true, nr: 0, to: null, did: 'noted' };
  }
  const b = werden.befehl(t);
  if (!b) return null;
  if (b.was === 'ruhe') {
    stelleRuhe(hier, b.an);
    return { listens: true, nr: 0, to: null, did: 'quiet' };
  }
  if (!zumErschaffen(hier, r)) return null;
  const w = werden.liesWerk(hier, r.id),
    l = karteVon(hier, r)?.punkte.filter((p) => p.id !== 'kern') ?? [];
  if (!l.length) return imKonzept(hier, r.id) ? { listens: true, nr: 0, to: null, did: 'nothing' } : null;
  if (!w && !imKonzept(hier, r.id) && !b.art) return null;
  baue(hier, r.id, b.art ?? w?.kind ?? werden.vorhaben([r.purpose, ...l.map((p) => p.satz)].join(' ')) ?? 'room');
  return { listens: true, nr: 0, to: null, did: 'build' };
}
export function baue(hier, id, art) {
  const r = brauche(hier, id);
  if (r.guest || !zumErschaffen(hier, r)) throw new Error('In diesem Raum wird anders gearbeitet');
  if (art === 'room' && !szene.hatSzene(hier, id)) szene.beginne(hier, id);
  werden.beginne(hier, r, art);
  if (offener(hier) === id) {
    stufe(hier, { raum: id, app: r.map, stufe: 'entwickeln' });
    werden.zeige(hier, id);
  }
  fs.writeFileSync(join(D(hier), 'puls'), '');
  return art;
}
// quiet is over: what the AI wanted to ask meanwhile comes now, one question, not all of them
export function stelleRuhe(hier, an) {
  const id = offener(hier),
    war = werden.ruhe(hier);
  werden.setzeRuhe(hier, an);
  if (!an && war && id) {
    const l = werden.holeSpaeter(hier, id),
      r = liesRaum(hier, id);
    if (l.length && r?.agents[0]) schreib(hier, id, { by: r.agents[0].id, note: true, text: l[0] });
    if (l.length > 1) werden.spaeter(hier, id, l.slice(1));
  }
}
// for agent.mjs: the next piece of building work, in whichever room there is some. The room he is in comes first. taken: which pieces are under way, 'room part'
export function bauSchritt(hier, taken = new Set()) {
  const jetzt = offener(hier),
    l = alleRaeume(hier)
      .filter((r) => !r.guest && !r.archived && zumErschaffen(hier, r) && fs.existsSync(join(D(hier), r.id, 'werk.json')))
      .sort((a, b) => (b.id === jetzt) - (a.id === jetzt) || b.opened.localeCompare(a.opened));
  for (const r of l) {
    const hat = new Set([...taken].filter((x) => x.startsWith(r.id + ' ')).map((x) => x.slice(r.id.length + 1))),
      a = werden.naechstes(hier, r, hat);
    if (!a) continue;
    const s = stilVon(hier, r);
    return {
      ...a,
      room: r.id,
      kind: werden.liesWerk(hier, r.id).kind,
      text:
        werden.auftrag(hier, r, a, { gesagt: saetze(hier, r.id).slice(-8), stil: stil.alsAuftrag(s, r.id) }) +
        (werden.liesWerk(hier, r.id).kind === 'room' ? szene.alsAuftrag(hier, r.id) : ''),
    };
  }
  return null;
}
export function bauNimm(hier, a, antwort) {
  const r = brauche(hier, a.room);
  if (a.job === 'plan') {
    const g = werden.nimmPlan(hier, r, antwort, a.stamp);
    if (g?.late) return g;
    if (g?.rework) {
      if (g.fresh) {
        const de = werden.deutsch(hier),
          t = umbau.alsSatz(umbau.liesUmbau(hier, r.id), de);
        if (werden.ruhe(hier)) werden.spaeter(hier, r.id, [umbau.alsSatz({ ...umbau.liesUmbau(hier, r.id), why: '' }, de)]);
        else if (r.agents[0]) schreib(hier, r.id, { by: r.agents[0].id, note: true, text: t });
        fs.writeFileSync(join(D(hier), 'puls'), '');
      }
      return g;
    }
    const n = kurz(antwort.title, 30),
      w = werden.liesWerk(hier, r.id);
    /* only a guessed name gives way to a better one, and only once */ if (w?.guessed) {
      if (n.length > 1 && w.title === r.title && n !== r.title) werden.heisse(hier, heisst(hier, r.id, n));
      werden.geraten(hier, r.id, false);
    }
    return g;
  }
  if (a.kind === 'room') {
    const g = szene.aendere(hier, r.id, Array.isArray(antwort?.build) ? antwort.build : [], 'builder').getan;
    if (!g.length) throw new Error('nichts gebaut');
    return werden.nimmTeil(hier, r, null, a, { done: true });
  }
  const n = werden.nimmTeil(hier, r, antwort, a),
    ref = `${r.id.slice(0, 40)}-werk`;
  if ((n?.base || n?.ready) && !r.outputs.some((o) => o.ref === ref)) {
    const w = werden.liesWerk(hier, r.id);
    schreibe(join(D(hier), r.id, 'aus', ref + '.json'), {
      titel: w.title,
      seite: ref + '.html',
      form: w.kind === 'app' ? 'hoch' : 'breit',
      gross: true,
      werk: true,
    });
    kommtHeraus(hier, r.id, { kind: 'page', ref, title: w.title }, 'room');
  }
  return n;
}
export const bauKlemmt = (hier, id, wort) => werden.klemmt(hier, id, wort);
export function frage(hier, id, text, to = null, wo = null) {
  let r = brauche(hier, id);
  if (r.guest) throw new Error('Dieser Raum ist zu Besuch. Mach ihn erst zu deinem, dann hört dir hier jemand zu.');
  const t = satzAus(text, 1000);
  const gelenkt = lenke(hier, r, t);
  if (gelenkt) return gelenkt;
  const blos = r.unnamed && nurAntwort(t),
    ohneNamen = r.unnamed && !blos && !werden.anDich(t),
    weg = blos ? null : aufDemWeg(hier, r, t),
    stilwort = weg && ohneNamen ? null : stil.gemeint(t);
  /* a word about the style creates nothing */ if (ohneNamen) r = sage(hier, id, t);
  let punkte = null;
  if (weg && !stilwort) ({ r, punkte } = denkeMit(hier, r, t, weg, ohneNamen));
  const wuchs = weg || stilwort ? null : erschaffe(hier, id, t, 'visitor', werden.liesWerk(hier, id) ? false : null);
  if (wuchs) r = ohneNamen ? taufe(hier, id, wuchs.words) : liesRaum(hier, id);
  const dabei = mit.mitgebracht(hier, r);
  if (!r.agents.length && !dabei.length) {
    mitRollen(r, ['companion']);
    r = sichere(hier, r);
  }
  const rolle = anWen(r, to, t, dabei);
  {
    const g = wuchs || punkte ? null : stil.gemeint(t);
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
  if (r.type === 'game') spiel.fragt(hier, id, t, e.nr);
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
  return {
    listens: da || hoertZu(hier),
    nr: e.nr,
    to: rolle,
    ...(wuchs ? { grew: wuchs.names, ...(wuchs.unknown ? { unknown: true } : {}) } : {}),
    ...(weg ? { ...(punkte?.length ? { points: punkte } : {}), ...(werden.liesWerk(hier, id) ? { work: true } : {}) } : {}),
  };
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
    return (
      alsAuftrag(r, {
        rolle,
        neu,
        satz: satz?.map((x) => ({ ...x, wo: stellen.zuSatz(hier, r, x.nr) })) ?? satz,
        gespraech: saetze(hier, id).slice(-12),
        karte: k ? karteAlsText(k) : '',
        begleiter: [...mit.alsAuftrag(hier, r, rolle), ...spiel.auftrag(hier, r)],
        ordner: `raeume/${id}/ein/`,
        stil: stil.alsAuftrag(stilVon(hier, r), id),
        verwandte: r.links
          .map((v) => {
            const x = liesRaum(hier, v.room);
            return x && { ...x, why: v.why };
          })
          .filter(Boolean),
      }) +
      (werden.liesWerk(hier, id)?.kind === 'app' || werden.liesWerk(hier, id)?.kind === 'page' ? '' : szene.alsAuftrag(hier, id)) +
      werden.fuerGespraech(hier, r, saetze(hier, id)) +
      (r.guest ? '' : arbeit.alsAuftrag(standVon(hier, r)))
    );
  };
  try {
    if (['nenne', 'lies', 'warte', 'sag', 'denkt', 'gib', 'fertig', 'agent', 'skill', 'anbindung', 'verknuepfe', 'stil'].includes(tat))
      nieBesuch(f[0]);
    switch (tat) {
      case undefined:
        sammle(hier, Date.now());
        for (const r of alleRaeume(hier))
          console.log(
            `${r.id === offener(hier) ? '>' : ' '} ${r.id}: ${r.title}${r.archived ? ' (weggelegt)' : r.hidden ? ' (versteckt)' : ''}, ${r.inputs.length} hinein, ${r.outputs.length} heraus, Agenten: ${r.agents.map((a) => a.id).join(', ') || 'keine'}`,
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
        {
          const l = anrede.frisch(hier);
          if (l.length) console.log('\nVom Raum schon genommen, darauf nicht antworten: ' + l.map((x) => `„${x.text}“`).join(', '));
        }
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
      case 'stand': {
        const w = (x) => (typeof x === 'string' ? x : '');
        if (o.woran || o.schritt || o.erledigt) {
          const x = merkeStand(hier, brauche(hier, f[0]).id, { now: w(o.woran), next: w(o.schritt), done: !!o.erledigt });
          if (!x) throw new Error('Das lässt sich nicht festhalten');
          fs.writeFileSync(join(D(hier), 'puls'), '');
        }
        console.log(
          arbeit.gruss(wieStehts(hier, f[0]), brauche(hier, f[0]), true)?.text ?? 'Hier ist noch nichts, woran man anknüpfen könnte.',
        );
        break;
      }
      case 'finde': {
        const g = finde(hier, f.join(' '));
        console.log(
          !g
            ? 'Das klingt nicht nach einem Anliegen.'
            : g.rooms.length
              ? g.rooms.map((x) => `${x.title} (${x.enter ?? x.id})${x.topic ? ', Thema: ' + x.topic : ''}`).join('\n')
              : `Dafür gibt es noch keinen Raum.${g.offer.title ? ' Passende Vorlage: ' + g.offer.title : ''}`,
        );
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
