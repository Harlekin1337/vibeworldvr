// The quiet room, on the side of the little server: which question stands in it, and which thoughts the visitor has said so far.
// The AI leads the way, the content comes from the person. The talk itself runs in the AI app; this only shows it. How to ask: anleitung/stille.md
//   stille/stand.json      what the room shows (written here). Every thought is also written into the concept map, so nothing has to be carried over later
//   stille/zug.json        for whoever can only write whole files: { "tat": "zug", … } with the same names as the options below, or a list of such steps
//   node stille.mjs an <map> ["Title of the project"] [--frage "…"]       go into the quiet room; without --frage the room's own first question stands there
//   node stille.mjs zug [--halte "Title" --satz "in their words"] [--art idee|entscheidung|annahme|frage|huerde] [--zu "Thought"] [--frage "…"] [--bezug "Thought;Thought"] [--licht 0..1]
//   node stille.mjs berichtige "Thought" [--titel "…"] [--satz "…"]       it was understood wrongly
//   node stille.mjs vergiss "Thought"                                     it was never meant
//   node stille.mjs fertig --satz "the core in one sentence" [--annahme "…"] [--schritt "…"]
//   node stille.mjs karte | aus                                           on to the concept map, or back to the room as it was
//   node stille.mjs spiel <file.json> [seconds]                           plays prepared steps one after the other, for trying it out without an AI
//   node stille.mjs                                                       what stands there now
import fs from 'node:fs';
import { join } from 'node:path';
import { lese, nimm as nimmAn } from './tuer.mjs';
import { kennung } from './konzept.mjs';
import { melde, hoertZu } from './runde.mjs';
const kurz = (s, n) =>
    String(s ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, n),
  NAME = /^[\w-]{1,50}$/,
  HOECHSTENS = 12,
  GILT = 3 * 3600e3,
  ARTEN = { idee: 'idee', entscheidung: 'entscheidung', annahme: 'frage', frage: 'frage', huerde: 'huerde' };
const ort = (h) => join(h, 'stille', 'stand.json'),
  lies = (p) => {
    try {
      return fs.statSync(p).size > 131072 ? null : lese(fs.readFileSync(p, 'utf8'));
    } catch {
      return null;
    }
  };
const schreibe = (p, d) => {
  fs.mkdirSync(join(p, '..'), { recursive: true });
  fs.writeFileSync(p + '.neu', JSON.stringify(d, null, 1));
  fs.renameSync(p + '.neu', p);
};
const LEER = { an: false, karte: null, titel: '', nr: 0, frage: null, gehalten: [], schluss: null, licht: null, beginn: 0 },
  merk = (h, karte) => join(h, 'stille', 'karten', karte + '.json');
export const liesStille = (hier) => ({ ...LEER, ...lies(ort(hier)) });
const inKarte = (hier, name, zeilen) => {
  if (!NAME.test(name ?? '')) return;
  const p = join(hier, 'konzept', name + '.jsonl');
  fs.mkdirSync(join(hier, 'konzept'), { recursive: true });
  const alt = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  fs.appendFileSync(p, (alt && !alt.endsWith('\n') ? '\n' : '') + zeilen.map((z) => JSON.stringify(z)).join('\n') + '\n');
};
const stufe = (hier, x) => {
  const p = join(hier, 'stufe.json');
  schreibe(p, { ...lies(p), ...x, zeit: new Date().toISOString() });
};

// one step. Returns what the AI should know about it; throws when something is not possible
export function tu(hier, s) {
  const d = liesStille(hier),
    sag = [],
    finde = (t) => {
      const k = kennung(t);
      return d.gehalten.find((g) => g.id === k || kennung(g.titel) === k) ?? null;
    };
  const brauche = (t) => {
    const g = finde(t);
    if (!g)
      throw new Error(
        `„${kurz(t, 40)}“ steht nicht im Raum. Da sind: ${d.gehalten.map((g) => g.titel).join(', ') || 'noch keine Gedanken'}`,
      );
    return g;
  };
  const frage = (t) => {
    const text = kurz(t, 170);
    if (!text) return;
    d.frage = {
      nr: ++d.nr,
      text,
      bezug: (Array.isArray(s.bezug) ? s.bezug : String(s.bezug ?? '').split(';'))
        .filter((x) => String(x).trim())
        .slice(0, 2)
        .map((x) => brauche(x).id),
    };
    d.schluss = null;
    d.neu = false;
    if ((text.match(/\?/g) ?? []).length > 1) sag.push('Das sind mehrere Fragen. Eine genügt.');
    if (text.split(' ').length > 20) sag.push('Über 20 Wörter, im Raum wird das schwer zu lesen.');
  };
  switch (s.tat ?? 'zug') {
    case 'an': {
      if (!NAME.test(s.karte ?? '')) throw new Error('Name der Karte: nur Buchstaben, Ziffern, - und _');
      if (d.karte !== s.karte || s.neu) {
        if (d.karte && NAME.test(d.karte)) schreibe(merk(hier, d.karte), d);
        /* another quiet room: what was said here waits until he comes back */ const war = s.neu ? null : lies(merk(hier, s.karte));
        Object.assign(d, LEER, { gehalten: [], neu: true }, war?.karte === s.karte ? { neu: false, ...war } : {}, { nr: d.nr });
      }
      d.an = true;
      if (s.beginn !== undefined) {
        d.beginn = Math.max(0, Math.min(1, Number(s.beginn) || 0));
        d.licht = null;
      }
      d.karte = s.karte;
      if (s.titel) {
        d.titel = kurz(s.titel, 28);
        inKarte(hier, d.karte, [{ app: d.titel }]);
      }
      stufe(hier, { app: d.karte });
      if (s.frage) frage(s.frage);
      break;
    }
    case 'zug': {
      d.an = true;
      const satz = kurz(s.satz, 150),
        titel = kurz(s.halte, 32);
      if (titel) {
        if (!satz) throw new Error('Zu --halte gehört --satz: der Gedanke in den Worten des Menschen');
        const id = kennung(titel);
        if (!id) throw new Error('Titel fehlt');
        const art = ARTEN[s.art] ? s.art : 'idee',
          zu = s.zu ? brauche(s.zu) : null,
          alt = finde(titel);
        if (alt) Object.assign(alt, { satz, art: s.art ? art : alt.art });
        else {
          if (d.gehalten.length >= HOECHSTENS)
            throw new Error(`Mehr als ${HOECHSTENS} Gedanken sind kein stiller Raum mehr. Zeit für den Abschluss (fertig).`);
          d.gehalten.push({ id, titel, satz, art });
        }
        inKarte(hier, d.karte, [
          {
            punkt: alt?.id ?? titel,
            ...(alt ? {} : { zu: zu?.id ?? 'kern' }),
            art: ARTEN[art],
            satz,
            ...(art === 'entscheidung' ? {} : {}),
          },
        ]);
        if (!d.karte) sag.push('Noch keine Karte: mit "an <karte>" beginnen, sonst geht der Gedanke verloren.');
      }
      if (s.frage) frage(s.frage);
      else if (titel) d.frage = null;
      if (s.licht !== undefined) d.licht = s.licht === null || s.licht === 'null' ? null : Math.max(0, Math.min(1, Number(s.licht) || 0));
      if (d.nr >= 6 && d.nr % 3 === 0 && s.frage)
        sag.push(`Das war Frage ${d.nr}. Sag, was noch offen ist, und lass den Menschen entscheiden, ob es weitergeht.`);
      break;
    }
    // two of his own sentences beside the question that already stands there
    case 'neben': {
      const b = (s.bezug ?? [])
        .map(finde)
        .filter(Boolean)
        .map((g) => g.id);
      if (d.frage && b.length === 2 && b[0] !== b[1]) d.frage.bezug = b;
      break;
    }
    case 'berichtige': {
      const g = brauche(s.was);
      if (s.titel) g.titel = kurz(s.titel, 32);
      if (s.satz) g.satz = kurz(s.satz, 150);
      inKarte(hier, d.karte, [{ punkt: g.id, titel: g.titel, satz: g.satz }]);
      break;
    }
    case 'vergiss': {
      const g = brauche(s.was);
      d.gehalten = d.gehalten.filter((x) => x !== g);
      if (d.frage) d.frage.bezug = d.frage.bezug.filter((x) => x !== g.id);
      inKarte(hier, d.karte, [{ weg_damit: g.id }]);
      break;
    }
    case 'fertig': {
      if (!kurz(s.satz, 170)) throw new Error('--satz fehlt: worum es geht, in einem Satz, in den Worten des Menschen');
      d.an = true;
      d.frage = null;
      d.schluss = { satz: kurz(s.satz, 170), annahme: kurz(s.annahme, 130), schritt: kurz(s.schritt, 130) };
      inKarte(hier, d.karte, [{ app: d.titel || d.karte, satz: d.schluss.satz }]);
      break;
    }
    case 'karte':
      d.an = false;
      stufe(hier, { stufe: 'konzept', ...(d.karte ? { app: d.karte } : {}) });
      break;
    case 'aus':
      d.an = false;
      break;
    default:
      throw new Error('Unbekannt: ' + s.tat);
  }
  d.wann = Date.now();
  schreibe(ort(hier), d);
  return { d, sag };
}
export const alsText = (d) =>
  [
    `${d.an ? 'Im stillen Raum' : 'Nicht im stillen Raum'}${d.titel ? ': ' + d.titel : ''} (Karte ${d.karte ?? 'keine'})`,
    d.frage ? `Frage ${d.frage.nr}: ${d.frage.text}` : 'Gerade steht keine Frage da.',
    ...d.gehalten.map((g) => `- ${g.titel} [${g.art}]: ${g.satz}`),
    d.schluss ? `Abschluss: ${d.schluss.satz}` : '',
  ]
    .filter(Boolean)
    .join('\n');

export function stille(hier) {
  const ordner = join(hier, 'stille'),
    hoerer = new Set();
  fs.mkdirSync(ordner, { recursive: true });
  let steht = '';
  const jetzt = () => {
    const d = liesStille(hier);
    if (Date.now() - (d.wann ?? 0) > GILT) d.an = false;
    /* a talk that somebody forgot to end does not catch him the next day */ delete d.wann;
    return JSON.stringify({ ...d, hoert: hoertZu(hier) });
  };
  const nimm = () => {
    const p = join(ordner, 'zug.json'),
      l = lies(p);
    if (!l) return;
    try {
      fs.renameSync(p, join(ordner, 'zug-alt.json'));
    } catch {
      return;
    }
    for (const s of [l].flat().slice(0, 20))
      try {
        tu(hier, s);
      } catch (e) {
        console.error('Stille', e.message);
        try {
          fs.writeFileSync(join(ordner, 'fehler.txt'), new Date().toISOString() + ' ' + e.message + '\n');
        } catch {}
      }
  };
  const schau = () => {
    nimm();
    const n = jetzt();
    if (n === steht) return;
    steht = n;
    for (const r of hoerer) r.write(`event: stille\ndata: ${n}\n\n`);
  };
  let warte = null;
  try {
    fs.watch(ordner, () => {
      clearTimeout(warte);
      warte = setTimeout(schau, 90);
    }).on('error', () => {});
  } catch {}
  setInterval(schau, 3000).unref();
  schau();
  const sende = (r, c, x) => {
    r.writeHead(c, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    r.end(typeof x === 'string' ? x : JSON.stringify(x));
  };
  return (weg, q, r) => {
    if (weg === '/stille.json' && q.method === 'GET') {
      schau();
      sende(r, 200, steht);
      return true;
    }
    if (weg === '/stille' && q.method === 'GET') {
      r.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
      r.write(`event: stille\ndata: ${steht || jetzt()}\n\n`);
      hoerer.add(r);
      q.on('close', () => hoerer.delete(r));
      return true;
    }
    if (weg !== '/stille' || q.method !== 'POST') return false;
    // out of the room come only four things: he went in, he went out, "weiter" (not this question), "genug" (stop asking)
    nimmAn(q, r, 2048, (v) => {
      const d = liesStille(hier);
      try {
        if (typeof v.an === 'boolean') {
          schreibe(ort(hier), { ...d, an: v.an, wann: Date.now() });
          if (v.an) melde(hier, { art: 'stille', was: 'hinein', karte: d.karte });
        } else if (['weiter', 'genug'].includes(v.was)) {
          melde(hier, { art: 'stille', was: v.was, frage: d.frage?.text ?? null, karte: d.karte });
          schreibe(ort(hier), { ...d, frage: null, wann: Date.now() });
        } else return sende(r, 400, {});
      } catch (e) {
        console.error('Stille', e.message);
        return sende(r, 500, {});
      }
      sende(r, 200, { hoert: hoertZu(hier) });
      schau();
    });
    return true;
  };
}

// ---- from the command line
if (process.argv[1] && import.meta.filename === fs.realpathSync(process.argv[1])) {
  const hier = import.meta.dirname,
    [tat, ...rest] = process.argv.slice(2),
    frei = [],
    o = {};
  for (let i = 0; i < rest.length; i++)
    if (rest[i].startsWith('--')) {
      const k = rest[i].slice(2);
      o[k] = rest[i + 1] === undefined || rest[i + 1].startsWith('--') ? true : rest[++i];
    } else frei.push(rest[i]);
  try {
    if (tat === 'spiel') {
      const l = [lese(fs.readFileSync(frei[0], 'utf8'))].flat(),
        sek = Number(frei[1]) || 12;
      for (const [i, s] of l.entries()) {
        if (i) await new Promise((r) => setTimeout(r, (s.nach ?? sek) * 1000));
        tu(hier, s);
        console.log(`${i + 1}/${l.length}`, s.frage ?? s.satz ?? s.tat);
      }
    } else {
      let sag = [];
      if (tat)
        ({ sag } = tu(hier, { tat, ...(tat === 'an' ? { karte: frei[0], titel: frei[1] } : frei[0] ? { was: frei[0] } : {}), ...o }));
      console.log(alsText(liesStille(hier)) + (sag.length ? '\n\n' + sag.join('\n') : ''));
    }
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
