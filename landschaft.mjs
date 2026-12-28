// Landscapes, on the side of the little server: which description stands in the room, and what the visitor does with it. What a description may hold: public/kern/landschaft-daten.js, how to use it: anleitung/landschaft.md
//   landschaft/<name>.json   one description, numbers and words only
//   landschaft/jetzt.json    { "show": "<name>" | null, … } what stands in the room (written here; whoever can only write files may write { "show": "<name>" })
//   landschaft/aendern.json  a letter box for whoever can only write files: { "change": {…}, "say": "…", "at": "<id>", "time": 3, "look": "<id>" }, taken away once read
//   landschaft/blick.json    what the visitor is pointing at right now (written here)
//   node landschaft.mjs show <file.json | table.csv | name> [--name x]     check it, keep it, let it grow in the room
//   node landschaft.mjs change '<json>' | <file> | -                        only what is different: { "hills": [{ "id": "power", "value": 80 }] }
//   node landschaft.mjs say "text" [--at id]                                an answer, right at the thing it is about
//   node landschaft.mjs time <step | name of the step> | play              turn the time
//   node landschaft.mjs look <id>                                           turn it so that this thing is in front
//   node landschaft.mjs off                                                 let it sink back
//   node landschaft.mjs state                                               what stands there and what the visitor points at
//   node landschaft.mjs check <file>                                        only check
//   node landschaft.mjs demo <steps.json>                                   plays prepared steps, for trying it out without an AI
// Questions and assumptions of the visitor come out through the same line as everything else: node runde.mjs warte
import fs from 'node:fs';
import { join, basename, resolve, extname } from 'node:path';
import { check, change, assume, fromCsv, slug, say as alsWert, between } from './public/kern/landschaft-daten.js';
import { melde, hoertZu } from './runde.mjs';
import { nimm, lese } from './tuer.mjs';
const NAME = /^[\w-]{1,60}$/,
  EIGEN = new Set(['jetzt', 'blick', 'aendern']),
  MAX = 1048576,
  kurz = (s, n) =>
    String(s ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, n),
  P = (h, f) => join(h, 'landschaft', f);
const lies = (p) => {
  try {
    return fs.statSync(p).size > MAX ? null : lese(fs.readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
};
const schreibe = (p, d, eng) => {
  fs.mkdirSync(join(p, '..'), { recursive: true });
  fs.writeFileSync(p + '.neu', eng ? JSON.stringify(d) : JSON.stringify(d, null, 1));
  fs.renameSync(p + '.neu', p);
};
const gut = (n) => NAME.test(n ?? '') && !EIGEN.has(n),
  jetzt = (h) => {
    const j = lies(P(h, 'jetzt.json'));
    return j && typeof j === 'object' ? j : { show: null };
  },
  naechste = (h) => {
    const j = jetzt(h);
    return Math.max(Date.now(), (j.nr ?? 0) + 1);
  };
const setze = (h, x) => {
  const j = { ...jetzt(h), ...x, nr: naechste(h) };
  schreibe(P(h, 'jetzt.json'), j);
  return j;
};

// ---- for the other parts of the room
export const listeVon = (h) => {
  try {
    return fs
      .readdirSync(P(h, ''))
      .filter((f) => f.endsWith('.json') && gut(f.slice(0, -5)))
      .map((f) => {
        const d = lies(P(h, f));
        return { name: f.slice(0, -5), title: kurz(d?.title, 70), source: kurz(d?.source, 140), real: d?.real === true };
      });
  } catch {
    return [];
  }
};
// reads a description or a table, checks it and keeps it. Returns { name, d, notes }
export function lege(h, datei, { name = null } = {}) {
  const s = fs.statSync(datei);
  if (s.size > MAX) throw new Error('At most 1 MB. Average neighbouring lines first');
  const text = fs.readFileSync(datei, 'utf8'),
    roh = /\.(csv|tsv|txt)$/i.test(datei) ? fromCsv(text, basename(datei)) : lese(text),
    { d, notes } = check(roh);
  let n = name ?? slug(basename(datei, extname(datei)));
  if (!gut(n)) throw new Error('name: only letters, digits, - and _; not jetzt, blick or aendern');
  schreibe(P(h, n + '.json'), roh, !!roh.grid);
  return { name: n, d, notes };
}
export const oeffne = (h, name) => {
  if (!gut(name)) throw new Error('name: only letters, digits, - and _');
  if (!fs.existsSync(P(h, name + '.json'))) {
    const b = join(h, 'beispiele', 'landschaft', name + '.json');
    if (fs.existsSync(b)) lege(h, b, { name });
  }
  const roh = lies(P(h, name + '.json'));
  if (!roh) throw new Error(`There is no landschaft/${name}.json`);
  const { d } = check(roh);
  setze(h, { show: name, say: null, look: null, time: null });
  return d;
};
export const schliesse = (h) => {
  if (jetzt(h).show) setze(h, { show: null, say: null, look: null, time: null });
};
export function tu(h, x) {
  const j = jetzt(h),
    da = () => {
      const roh = j.show && lies(P(h, j.show + '.json'));
      if (!roh) throw new Error('No landscape stands in the room. First: node landschaft.mjs show <file>');
      return roh;
    },
    notes = [];
  if (x.change) {
    const roh = change(da(), x.change),
      r = check(roh);
    notes.push(...r.notes);
    schreibe(P(h, j.show + '.json'), roh, !!roh.grid);
  }
  const { d } = check(da()),
    neu = {},
    wen = (id) => {
      const q = [...d.hills, ...d.streams, ...d.marks].find((y) => y.id === id || y.name.toLowerCase() === String(id).toLowerCase());
      if (!q)
        throw new Error(`There is no "${kurz(id, 40)}". There are: ${[...d.hills, ...d.streams, ...d.marks].map((y) => y.id).join(', ')}`);
      return q.id;
    };
  if (x.say) neu.say = { text: kurz(x.say, 400), at: x.at ? wen(x.at) : null, nr: naechste(h), when: Date.now() };
  if (x.look) neu.look = { id: wen(x.look), nr: naechste(h) };
  if (x.time !== undefined) {
    if (!d.time) throw new Error('This landscape has no time');
    const s = d.time.steps,
      i =
        x.time === 'play'
          ? 0
          : typeof x.time === 'number'
            ? x.time
            : s.findIndex((y) => y.toLowerCase() === String(x.time).toLowerCase()) >= 0
              ? s.findIndex((y) => y.toLowerCase() === String(x.time).toLowerCase())
              : -1;
    if (i < 0 || i >= s.length) throw new Error(`time: one of ${s.join(', ')}`);
    neu.time = { at: i, play: x.time === 'play', nr: naechste(h) };
  }
  setze(h, neu);
  return notes;
}

export function landschaft(hier) {
  fs.mkdirSync(P(hier, ''), { recursive: true });
  const hoerer = new Set();
  let steht = '';
  if (Date.now() - (jetzt(hier).nr ?? 0) > 6 * 3600000) schliesse(hier); // what stood here yesterday does not wait in front of the door today
  const stempel = () => {
    const j = jetzt(hier),
      s = gut(j.show) ? fs.statSync(P(hier, j.show + '.json'), { throwIfNoEntry: false }) : null;
    return { j, stamp: s ? `${j.show}-${Math.round(s.mtimeMs)}-${s.size}` : null };
  };
  const kasten = () => {
    const p = P(hier, 'aendern.json'),
      l = lies(p);
    if (!l) return;
    try {
      fs.renameSync(p, P(hier, 'aendern.gelesen'));
    } catch {
      return;
    }
    for (const x of [l].flat().slice(0, 20))
      try {
        tu(hier, x);
      } catch (e) {
        try {
          fs.writeFileSync(P(hier, 'fehler.txt'), new Date().toISOString() + ' ' + e.message + '\n');
        } catch {}
      }
  };
  const schau = () => {
    kasten();
    const { j, stamp } = stempel(),
      n = JSON.stringify([stamp, j.nr ?? 0, j.show ?? null]);
    if (n === steht) return;
    steht = n;
    for (const r of hoerer) r.write(`event: landschaft\ndata: ${n}\n\n`);
  };
  let warte = null;
  try {
    fs.watch(P(hier, ''), (_, f) => {
      if (f === 'blick.json' || f?.endsWith('.neu')) return;
      clearTimeout(warte);
      warte = setTimeout(schau, 60);
    }).on('error', () => {});
  } catch {}
  setInterval(schau, 3000).unref();
  schau();
  const sende = (r, c, x) => {
    r.writeHead(c, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    r.end(JSON.stringify(x));
  };
  return (weg, q, r) => {
    if (weg === '/landschaft.json' && q.method === 'GET') {
      const { j, stamp } = stempel(),
        roh = stamp && lies(P(hier, j.show + '.json'));
      let gutes = null;
      if (roh)
        try {
          check(roh);
          gutes = roh;
        } catch (e) {
          try {
            fs.writeFileSync(P(hier, 'fehler.txt'), `${new Date().toISOString()} ${j.show}: ${e.message}\n`);
          } catch {}
        }
      sende(
        r,
        200,
        gutes
          ? {
              show: j.show,
              stamp,
              description: gutes,
              say: j.say ?? null,
              look: j.look ?? null,
              time: j.time ?? null,
              listens: hoertZu(hier),
            }
          : { show: null, listens: hoertZu(hier) },
      );
      return true;
    }
    if (weg === '/landschaft' && q.method === 'GET') {
      r.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
      r.write(`event: landschaft\ndata: ${steht}\n\n`);
      hoerer.add(r);
      q.on('close', () => hoerer.delete(r));
      return true;
    }
    if (weg !== '/landschaft' || q.method !== 'POST') return false;
    // out of the room come only: what is pointed at, a question, an assumption, a sentence, „go in here“, and „close“
    nimm(q, r, 4096, (v) => {
      const j = jetzt(hier),
        roh = gut(j.show) ? lies(P(hier, j.show + '.json')) : null,
        b = lies(P(hier, 'blick.json')) ?? {},
        ding = (id) =>
          typeof id === 'string' &&
          [...(roh?.hills ?? []), ...(roh?.streams ?? []), ...(roh?.marks ?? [])].find((y) => (y.id ?? slug(y.name)) === id);
      try {
        if (v.looks && typeof v.looks === 'object') {
          const l = v.looks;
          schreibe(P(hier, 'blick.json'), {
            show: gut(l.show) ? l.show : null,
            step: l.step === null ? null : kurz(l.step, 24),
            at: NAME.test(l.at ?? '') ? l.at : null,
            name: kurz(l.name, 120) || null,
            cell: Array.isArray(l.cell) ? l.cell.slice(0, 2).map(Number) : null,
            value: Number.isFinite(l.value) ? l.value : null,
            when: new Date().toISOString(),
          });
          return sende(r, 200, {});
        }
        if (v.close === true) {
          schliesse(hier);
          sende(r, 200, {});
          return schau();
        }
        if (typeof v.open === 'string') {
          oeffne(hier, v.open);
          sende(r, 200, {});
          return schau();
        }
        if ('assume' in v) {
          if (v.assume !== null && (!ding(v.assume) || !(v.value === null || Number.isFinite(v.value)))) return sende(r, 400, {});
          if (roh)
            schreibe(
              P(hier, j.show + '.json'),
              assume(
                roh,
                v.assume,
                v.value ?? null,
                v.step === null || v.step === undefined ? null : (roh.time?.steps?.map(String).find((x) => x === String(v.step)) ?? null),
              ),
              !!roh.grid,
            );
          melde(hier, {
            art: 'landschaft',
            was: v.assume === null ? 'annahmen zurück' : 'annahme',
            landschaft: j.show ?? null,
            ding: v.assume,
            wert: v.value ?? null,
            schritt: v.step === null ? null : kurz(v.step, 24),
          });
          return sende(r, 200, { listens: hoertZu(hier) });
        }
        if ('ask' in v || typeof v.text === 'string') {
          const cell = Array.isArray(v.cell) ? v.cell.slice(0, 2).map(Number).filter(Number.isInteger) : null;
          if (v.ask && !ding(v.ask)) return sende(r, 400, {});
          melde(hier, {
            art: 'landschaft',
            was: 'frage',
            landschaft: j.show ?? null,
            ding: v.ask ?? null,
            name: ding(v.ask)?.name ?? (cell ? (b.name ?? null) : null),
            ...(cell?.length === 2 ? { zelle: cell } : {}),
            schritt: b.step ?? null,
            wert: b.value ?? null,
            satz: kurz(v.text, 300),
          });
          return sende(r, 200, { listens: hoertZu(hier) });
        }
        sende(r, 400, {});
      } catch (e) {
        sende(r, 400, { error: e.message });
      }
    });
    return true;
  };
}

export function alsText(h) {
  const j = jetzt(h),
    roh = j.show && lies(P(h, j.show + '.json'));
  if (!roh)
    return (
      'No landscape stands in the room.' +
      (listeVon(h).length
        ? ' Kept: ' +
          listeVon(h)
            .map((l) => l.name)
            .join(', ')
        : '')
    );
  const { d } = check(roh),
    b = lies(P(h, 'blick.json')),
    frisch = b?.show === j.show && Date.now() - Date.parse(b.when) < 120000,
    s = d.time ? Math.max(0, d.time.steps.indexOf(frisch && b.step ? b.step : d.time.steps[d.time.at])) : 0;
  return [
    `${j.show}: ${d.title} (${d.real ? 'measured' : 'example'}: ${d.source})`,
    d.time && `${d.time.name || 'time'}: ${d.time.steps[s]} of ${d.time.steps[0]} to ${d.time.steps.at(-1)}`,
    d.assumed.size &&
      `The visitor assumes: ${[...d.assumed].map(([id, a]) => `${id} = ${alsWert(d, a.value)}${d.time ? ' from ' + d.time.steps[a.step] : ''}`).join(', ')}`,
    d.grid && `ground of ${d.grid.cols} x ${d.grid.rows} numbers`,
    ...d.hills.map((x) => `  hill ${x.id} "${x.name}" ${alsWert(d, between(x.value, s))}`),
    ...d.streams.map((x) => `  stream ${x.id} "${x.name}" ${between(x.value, s).toFixed(2)}`),
    ...d.marks.map((x) => `  mark ${x.id} "${x.name}"`),
    frisch && b.name
      ? `The visitor points at: ${b.name}${b.value !== null ? ` (${alsWert(d, b.value)})` : ''}${b.step ? `, step ${b.step}` : ''}`
      : 'The visitor points at nothing.',
  ]
    .filter(Boolean)
    .join('\n');
}

// ---- from the command line
if (process.argv[1] && import.meta.filename === fs.realpathSync(process.argv[1])) {
  const hier = import.meta.dirname,
    [tat, ...rest] = process.argv.slice(2),
    frei = [],
    o = {};
  for (let i = 0; i < rest.length; i++)
    if (rest[i].startsWith('--')) o[rest[i].slice(2)] = rest[++i];
    else frei.push(rest[i]);
  const json = async (s) =>
    s === '-'
      ? lese(
          await new Promise((r) => {
            let t = '';
            process.stdin
              .on('data', (x) => {
                t += x;
              })
              .on('end', () => r(t));
          }),
        )
      : /^\s*[[{]/.test(s ?? '')
        ? lese(s)
        : lese(fs.readFileSync(resolve(s), 'utf8'));
  const einer = (x) => {
    if (x.show) {
      if (/\.(json|csv|tsv|txt)$/i.test(x.show)) {
        const l = lege(hier, resolve(x.show), { name: x.name });
        oeffne(hier, l.name);
        return l.notes;
      }
      oeffne(hier, x.show);
      return [];
    }
    if (x.off) {
      schliesse(hier);
      return [];
    }
    return tu(hier, x);
  };
  try {
    let notes = [];
    if (tat === 'show' && frei[0]) notes = einer({ show: frei[0], name: o.name });
    else if (tat === 'change' && frei[0]) notes = einer({ change: await json(frei[0]) });
    else if (tat === 'say' && frei[0]) notes = einer({ say: frei[0], at: o.at });
    else if (tat === 'time' && frei[0]) {
      const { d } = check(lies(P(hier, jetzt(hier).show + '.json')) ?? {});
      notes = einer({ time: d.time?.steps.includes(frei[0]) || !/^\d+$/.test(frei[0]) ? frei[0] : Number(frei[0]) });
    } else if (tat === 'play') notes = einer({ time: 'play' });
    else if (tat === 'look' && frei[0]) notes = einer({ look: frei[0] });
    else if (tat === 'off') einer({ off: true });
    else if (tat === 'check' && frei[0]) {
      const t = fs.readFileSync(resolve(frei[0]), 'utf8'),
        r = check(/\.(csv|tsv|txt)$/i.test(frei[0]) ? fromCsv(t, basename(frei[0])) : lese(t));
      console.log('Fine.', ...r.notes);
      process.exit(0);
    } else if (tat === 'demo' && frei[0]) {
      const l = await json(frei[0]);
      for (const [i, x] of l.entries()) {
        await new Promise((r) => setTimeout(r, (x.after ?? (i ? 6 : 0)) * 1000));
        einer(x);
        console.log(`${i + 1}/${l.length}`, x.show ?? x.say ?? Object.keys(x).join(' '));
      }
    } else if (tat && tat !== 'state') {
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
    console.log([alsText(hier), ...notes].join('\n'));
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
