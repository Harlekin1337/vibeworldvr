// A room that is created on the fly: what stands in it, where that is kept, and every way to change it. The rules and the words are in szene-daten.mjs, the drawing in public/kern/erschaffen.js.
//   raeume/<id>/szene.json        what stands there (scene in szene-daten.mjs)
//   raeume/bau/<name>.json        a wish from somebody who can only write files into this folder (a thread in the cloud, for one):
//                                 { "say": "ein kleiner Wald" } or { "ops": [ … ] }, "room": "<id>" if not the open one. It is taken within a second; the answer stands in raeume/bau/<name>.txt
// For an AI, in the folder of the room. Without --raum it is always the room that is open at this moment:
//   node szene.mjs                                    what stands there, with ids
//   node szene.mjs sag "ein kleiner Wald am See"      the way his own sentences go: quick and rough, no AI needed
//   node szene.mjs tu '[{"op":"add","kind":"trees","form":"fir","count":30}]'      exact. Also a file: node szene.mjs tu wunsch.json
//   node szene.mjs arten                              all kinds, parts and values, with an example of a form made of parts
//   node szene.mjs zurueck                            the last step back          node szene.mjs leer      everything away (zurueck brings it back)
import fs from 'node:fs';
import { join } from 'node:path';
import { pruefe, tue, deute, benenne, inWorten, stehtAuf, willLeere, KINDS, PARTS, FORMEN, MAX } from './szene-daten.mjs';
import { NAME, MOODS } from './raum-daten.mjs';
import { lese } from './tuer.mjs';
const P = (h, id) => join(h, 'raeume', id, 'szene.json'),
  zeit = (p) => fs.statSync(p, { throwIfNoEntry: false })?.mtimeMs ?? 0,
  lies = (p, n = 262144) => {
    try {
      return fs.statSync(p).size > n ? null : lese(fs.readFileSync(p, 'utf8'));
    } catch {
      return null;
    }
  };
const schreibe = (p, d) => {
    fs.mkdirSync(join(p, '..'), { recursive: true });
    fs.writeFileSync(p + '.neu', JSON.stringify(d));
    fs.renameSync(p + '.neu', p);
  },
  puls = (h) => {
    try {
      fs.writeFileSync(join(h, 'raeume', 'puls'), '');
    } catch {}
  };
const merk = new Map();
export function liesSzene(h, id) {
  if (!NAME.test(id ?? '')) return pruefe(null);
  const p = P(h, id),
    t = zeit(p);
  if (!t) return pruefe(null);
  const a = merk.get(p);
  if (a?.t === t) return structuredClone(a.s);
  const s = pruefe(lies(p));
  merk.set(p, { t, s });
  return structuredClone(s);
}
export const hatSzene = (h, id) => NAME.test(id ?? '') && zeit(P(h, id)) > 0;

// the surrounding (ground, light, hills …) is a part of its own (umgebung.mjs); without it a room has only what is put there
const umg = await import('./umgebung.mjs').then(
    (m) => (m.setze && m.steht ? m : null),
    (e) => {
      if (e?.code !== 'ERR_MODULE_NOT_FOUND') console.error('Umgebung', e.message);
      return null;
    },
  ),
  UMG = ['empty', 'all', 'off'];
export const hatUmgebung = () => !!umg;
export const umgebung = (h, id, was) => {
  if (!umg || !UMG.includes(was)) return false;
  umg.setze(h, id, was, { takt: 9 }).catch((e) => console.error('Umgebung', e.message));
  return true;
};
// a room that is entered again gets its own surrounding back; it was closed when he left
export const umgebungZurueck = (h, id) => {
  const l = umg?.steht(h, id);
  if (l)
    umg
      .setze(h, id, l.at(-1) ?? 'empty')
      .then(() => gedeihe(h, id))
      .catch((e) => console.error('Umgebung', e.message));
};
// the first thing that stands on ground brings it along: first the ground, a few seconds later the light. When nothing stands there any more, both go again, unless more has been added since.
// Only while he is in the room: elsewhere it would lay itself over what he is looking at. It is made up for when he comes in
const LICHT = 5000,
  darin = (h, id) => {
    const j = lies(join(h, 'raeume', 'jetzt.json'));
    return j?.room === id && !j.hall;
  };
export function gedeihe(h, id) {
  const l = umg?.steht(h, id);
  if (!l || !darin(h, id)) return null;
  const s = liesSzene(h, id),
    da = stehtAuf(s),
    merke = (an) => {
      const s = liesSzene(h, id);
      if (an) s.grown = true;
      else delete s.grown;
      schreibe(P(h, id), s);
      merk.delete(P(h, id));
    },
    setze = (was) => umg.setze(h, id, was).catch((e) => console.error('Umgebung', e.message));
  if (da && !s.void && !s.grown && !l.includes('ground')) {
    merke(true);
    setze('ground');
    setTimeout(() => {
      const n = liesSzene(h, id);
      if (n.grown && !n.void && darin(h, id) && umg.steht(h, id)?.includes('ground')) setze('light');
    }, LICHT).unref();
    return 'ground';
  }
  if (da && !s.void && s.grown && l.includes('ground') && !l.includes('light')) {
    setTimeout(() => {
      if (liesSzene(h, id).grown && darin(h, id) && umg.steht(h, id)?.includes('ground')) setze('light');
    }, LICHT).unref();
    return null;
  } /* he had left before the light came */
  if ((!da || s.void) && s.grown) {
    merke(false);
    if (l.every((x) => x === 'ground' || x === 'light')) {
      setze('empty');
      return 'empty';
    }
  }
  return null;
}
// a room becomes one to create in: from now on naming a thing is enough there
export const beginne = (h, id) => {
    if (!hatSzene(h, id)) schreibe(P(h, id), pruefe(null));
  },
  vergiss = (h, id) => {
    fs.rmSync(P(h, id), { force: true });
    merk.delete(P(h, id));
  },
  namen = (h, id, getan, en = false) => benenne(getan, liesSzene(h, id), en);

export function aendere(h, id, ops, by = 'agent') {
  const weg = [],
    s = liesSzene(h, id),
    g = tue(s, ops, by, weg);
  if (g.length) {
    schreibe(P(h, id), s);
    merk.delete(P(h, id));
    gedeihe(h, id);
    puls(h);
  }
  return { getan: g, szene: s, weg };
}
// tried out on a copy: what of these steps would the room not take, and why (nachbessern.mjs)
export function probiere(h, id, ops, by = 'builder') {
  const weg = [],
    g = tue(liesSzene(h, id), ops, by, weg);
  return g.length || weg.length ? weg : [{ why: 'no step came, nothing would be built' }];
}
// one sentence of his. frei: this is a room to create in, so naming a thing is enough. Gives back null when the sentence has nothing to do with it
export function hoere(h, id, satz, { frei = true, by = 'visitor', en = false } = {}) {
  const leere = frei && by === 'visitor' ? willLeere(satz) : null,
    s = liesSzene(h, id);
  if (leere !== null && leere !== !!s.void) {
    if (leere) s.void = true;
    else delete s.void;
    schreibe(P(h, id), s);
    merk.delete(P(h, id));
    gedeihe(h, id);
  }
  const d = deute(satz, s, { frei });
  if (!d.ops.length && !d.mood && !d.land) {
    if (s.ideas && by === 'visitor') {
      const n = s.things.filter((x) => x.kind === 'words').length,
        w = ((n % 7) - 3) * 0.42 * (n % 2 ? 1 : -1),
        r = 2.7 + 0.25 * (n % 3);
      const a = aendere(
        h,
        id,
        [
          {
            op: 'add',
            kind: 'words',
            text: satz,
            size: 0.12,
            at: [Math.sin(w) * r, 1.15 + 0.28 * (Math.floor(n / 7) % 4) + 0.1 * (n % 3), Math.cos(w) * r],
            spread: 1,
          },
        ],
        by,
      );
      return { names: [], ideas: true, szene: a.szene };
    }
    return d.unknown ? { names: [], unknown: true } : null;
  }
  const a = aendere(h, id, d.ops, by);
  let land = false;
  if (d.land) {
    land = umgebung(h, id, 'all');
    if (!land)
      Object.assign(
        a,
        aendere(
          h,
          id,
          [
            { op: 'add', kind: 'mountains' },
            { op: 'add', kind: 'grass' },
          ],
          by,
        ),
      );
  }
  return {
    words: d.words,
    names: [...benenne(a.getan, a.szene, en), ...(land ? [en ? 'landscape' : 'Landschaft'] : [])],
    undone: a.getan.some((g) => g.was === 'undo'),
    cleared: a.getan.some((g) => g.was === 'clear'),
    mood: MOODS.includes(d.mood) ? d.mood : null,
  };
}
// for the headset: everything but the steps before
// „Mach hier einen See hin“: does the sentence name something the room itself can put there? Words and plain shapes do not count, they may well belong to an app
export const istDing = (satz) => {
  const d = deute(satz);
  return d.land || d.ops.some((o) => o.op === 'add' && !['words', 'shape'].includes(o.kind));
};
export const fuerBrille = (h, id) => {
  if (!hatSzene(h, id)) return null;
  const { before, ...s } = liesSzene(h, id);
  return { ...s, back: before.length > 0 };
};
// for an AI that works in this room
export const alsAuftrag = (h, id) => {
  if (!hatSzene(h, id)) return '';
  const s = liesSzene(h, id);
  return `\n\nWas hier gerade steht (der Mensch erschafft in diesem Raum mit Worten; der Raum selbst setzt aus jedem Satz sofort etwas Grobes hin, du machst es besser):\n${inWorten(s) || 'noch nichts'}${s.last ? `\nZuletzt entstanden: ${s.last}` : ''}`;
};

// ---- wishes that arrive as files
export function postfach(h, offen, naenne) {
  const d = join(h, 'raeume', 'bau'),
    seit = new Map();
  let laeuft = false;
  const schau = () => {
    if (laeuft) return;
    laeuft = true;
    try {
      for (const f of fs.readdirSync(d)) {
        if (!f.endsWith('.json') || !NAME.test(f.slice(0, -5))) continue;
        const p = join(d, f),
          t = zeit(p);
        if (seit.get(f) !== t) {
          seit.set(f, t);
          continue;
        }
        /* looked at twice: it is written to the end */ const x = lies(p, 65536),
          n = f.slice(0, -5);
        let wort;
        try {
          const id = x?.room ?? offen();
          if (!x) throw new Error('Die Datei lässt sich nicht lesen');
          if (!id || !NAME.test(id) || !fs.existsSync(join(h, 'raeume', id + '.json'))) throw new Error('Gerade ist kein Raum offen');
          if (lies(join(h, 'raeume', id + '.json'))?.guest) throw new Error('Dieser Raum ist nur zu Besuch');
          let r = null;
          if (typeof x.say === 'string') r = naenne(id, x.say);
          const a = Array.isArray(x.ops) ? aendere(h, id, x.ops, 'agent') : null;
          wort = `Raum ${id}: ${a ? a.getan.map((g) => `${g.was} ${g.id ?? ''}`.trim()).join(', ') || 'nichts geändert' : r?.names?.length ? 'da ist ' + r.names.join(', ') : 'nichts erkannt, bitte mit ops beschreiben (node szene.mjs arten)'}\n\n${inWorten(liesSzene(h, id))}\n`;
        } catch (e) {
          wort = 'Fehler: ' + e.message + '\n';
        }
        try {
          fs.writeFileSync(join(d, n + '.txt'), wort);
          fs.rmSync(p, { force: true });
          seit.delete(f);
        } catch (e) {
          console.error('Szene', e.message);
        }
      }
    } catch (e) {
      if (e.code !== 'ENOENT') console.error('Szene', e.message);
    } finally {
      laeuft = false;
    }
  };
  fs.mkdirSync(d, { recursive: true });
  return setInterval(schau, 350).unref();
}

export const ARTEN_TEXT = () => `Arten (Anzahl, Größe in Metern, Umkreis in Metern; in Klammern üblich, kleinster, größter Wert):
${Object.entries(KINDS)
  .map(
    ([k, v]) =>
      `  ${k.padEnd(12)} ${v.name}${v.one ? ', nur einmal' : ''}: count ${v.count.join('/')}, size ${v.size.join('/')}, spread ${v.spread.join('/')}${v.forms ? `, form ${v.forms.join('|')}` : ''}`,
  )
  .join('\n')}
Immer dazu: at [rechts, voraus] oder [rechts, hoch, voraus] in Metern von dort, wo der Mensch hereinkam; color "#rrggbb"; speed 0..4; glow .1..3; name. Berge, Bäume und Formen: detail 1..3 (wie fein gezeichnet).
Schritte: {"op":"add","kind":…} {"op":"change","id":…} {"op":"remove","id":…} {"op":"clear"} {"op":"undo"}. Höchstens ${MAX} Dinge.
Alles andere ist kind "shape" aus Teilen (höchstens 48), p = ${PARTS.join('|')}; at und size der Teile gelten im Maßstab der Form (1 = size der Form), y = 0 ist der Boden, turn in Grad.
Beispiel Haus: ${JSON.stringify({ op: 'add', kind: 'shape', name: 'Haus', size: 3, at: [0, 6], parts: FORMEN.haus.parts })}`;

if (process.argv[1] && import.meta.filename === fs.realpathSync(process.argv[1])) {
  const h = import.meta.dirname,
    a = process.argv.slice(2),
    i = a.indexOf('--raum'),
    id = i >= 0 ? a.splice(i, 2)[1] : lies(join(h, 'raeume', 'jetzt.json'))?.room,
    [tat, was] = a;
  try {
    if (tat === 'arten') {
      console.log(ARTEN_TEXT());
      process.exit(0);
    }
    const r = NAME.test(id ?? '') && lies(join(h, 'raeume', id + '.json'));
    if (!r) throw new Error('Gerade ist kein Raum offen. Mit --raum <name> einen nennen, node raeume.mjs zeigt alle');
    if (tat && r.guest)
      throw new Error('Dieser Raum ist nur zu Besuch. Gebaut wird erst darin, wenn der Nutzer ihn zu seinem gemacht hat.');
    const zeig = (g) =>
      console.log(
        `${g.length ? g.map((x) => `${x.was} ${x.id ?? ''}`.trim()).join(', ') : 'nichts geändert'}\n${inWorten(liesSzene(h, id))}`,
      );
    if (!tat) console.log(`Raum ${id}: ${r.title}\n${inWorten(liesSzene(h, id)) || 'Hier steht noch nichts.'}`);
    else if (tat === 'sag') {
      const x = hoere(h, id, was, { by: 'agent' });
      if (!x || x.unknown)
        throw new Error('Das kennt der Raum nicht von selbst. Beschreibe es genau: node szene.mjs arten, dann node szene.mjs tu …');
      if (x.mood) console.log(`Stimmung dazu: ${x.mood} (setzt der Raum nur aus den Sätzen des Nutzers)`);
      console.log('Da ist: ' + x.names.join(', ') + '\n' + inWorten(liesSzene(h, id)));
    } else if (tat === 'tu') {
      let o = null;
      try {
        o = lese(/^\s*[[{]/.test(was ?? '') ? was : fs.readFileSync(was, 'utf8'));
      } catch {
        throw new Error('Das ist kein lesbares JSON und keine Datei');
      }
      const l = Array.isArray(o) ? o : (o.ops ?? [o]),
        g = aendere(h, id, l, 'agent').getan;
      zeig(g);
      if (!g.length) process.exit(1);
    } else if (tat === 'zurueck') zeig(aendere(h, id, [{ op: 'undo' }]).getan);
    else if (tat === 'leer') zeig(aendere(h, id, [{ op: 'clear' }]).getan);
    else {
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
