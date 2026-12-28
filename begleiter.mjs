// The companions, on the side of the little server. They belong to the person, so they do not lie in raeume/ but in a private folder of their own, and no room file ever holds them.
//   begleiter/begleiter.json    who is there now, the saved teams, which team belongs to which room, what they remember (format: begleiter-daten.mjs)
//   begleiter/figuren/<id>.json   companions of his own, format in anleitung/begleiter.md. The two that come with the program, raven and orb, lie in beispiele/begleiter/
//   begleiter/sicht.json        what they could point at in this moment, as the room in the headset reports it
// For the AI, in the folder of the room (explained in anleitung/begleiter.md):
//   node begleiter.mjs                          who is there, the teams, what is remembered, what can be pointed at
//   node begleiter.mjs ruf rabe                 calls one of them: orb, rabe, loewe, galaxie, schwarm.      weg      sends it away here
//   node begleiter.mjs neu "Munin" rabe [researcher] ["how it speaks"]      makes one of his own from one of the bodies
//   node begleiter.mjs eigen orb distance 2      changes one of its ways: distance, lands, hand, touch, fetches, lively, plays; - takes it back; without a field it shows them
//   node begleiter.mjs zeig <id>                points at something in the room he stands in
//   node begleiter.mjs team <name> [rabe:researcher,orb:companion]      loads a team, or saves one under this name.     leg <team>    puts one away
//   node begleiter.mjs raum <room> <team|->     this team comes along by itself into that room
//   node begleiter.mjs merk "sentence" | vergiss <nr|alles>
import fs from 'node:fs';
import { join } from 'node:path';
import {
  pruefe,
  tu,
  figur,
  weise,
  weiseInWorten,
  WEISEN,
  FORMAT,
  betritt as tritt,
  merke as merkeEs,
  ziele,
  bringtMit,
  RUFNAMEN,
  mitglieder,
} from './begleiter-daten.mjs';
import { ROLES, SHAPES, NAME, kurz, kennung } from './raum-daten.mjs';
import { lese } from './tuer.mjs';
const O = (h) => join(h, 'begleiter'),
  P = (h, n) => join(O(h), n + '.json'),
  SICHT = 150000,
  lies = (p) => {
    try {
      return fs.statSync(p).size > 262144 ? null : lese(fs.readFileSync(p, 'utf8'));
    } catch {
      return null;
    }
  };
const schreibe = (hier, n, d) => {
    fs.mkdirSync(O(hier), { recursive: true });
    fs.writeFileSync(P(hier, n) + '.neu', JSON.stringify(d, null, 1));
    fs.renameSync(P(hier, n) + '.neu', P(hier, n));
  },
  wecke = (hier) => {
    try {
      fs.writeFileSync(join(hier, 'raeume', 'puls'), '');
    } catch {}
  }; // raeume.mjs watches its folder and tells the room at once
export const liesBegleiter = (hier) => pruefe(lies(P(hier, 'begleiter')));
const setze = (hier, alt, neu) => {
  if (JSON.stringify(alt) === JSON.stringify(neu)) return neu;
  if (fs.existsSync(P(hier, 'begleiter')) && !lies(P(hier, 'begleiter')))
    fs.copyFileSync(P(hier, 'begleiter'), P(hier, 'begleiter') + '.kaputt');
  /* a file broken by hand is kept beside the new one */ schreibe(hier, 'begleiter', neu);
  wecke(hier);
  return neu;
};
// raven and orb come with the program; a file of his own with the same name takes the place of a shipped one
export function figuren(hier) {
  const l = new Map();
  for (const o of [join(hier, 'beispiele', 'begleiter'), join(O(hier), 'figuren')]) {
    let n = [];
    try {
      n = fs.readdirSync(o);
    } catch {}
    for (const f of n.filter((f) => /^[\w-]{1,50}\.json$/.test(f)).slice(0, 60)) {
      const x = figur(lies(join(o, f)), f.slice(0, -5));
      if (x) l.set(x.id, x);
      else console.error('Begleiter', f, 'passt nicht zum Format');
    }
  }
  return [...l.values()].slice(0, 40);
}
const figurVon = (hier, m) => {
  const l = figuren(hier);
  return l.find((f) => f.id === (m.as ?? m.shape)) ?? null;
};
// the ways of every body as it is there now: those of the companion that wears it, otherwise those of the one named like the body
export const weisen = (hier, d = liesBegleiter(hier), l = figuren(hier)) =>
  Object.fromEntries(
    SHAPES.map((s) => {
      const m = d.members.find((m) => m.shape === s);
      return [
        s,
        (l.find((f) => f.id === (m?.as ?? s) && f.shape === s) ?? l.find((f) => f.id === s && f.shape === s))?.ways ?? weise(null, s),
      ];
    }),
  );
// changes one of its ways, for good: in a file of his own, so what comes with the program stays as it was. "-" takes the change back
export function eigen(hier, id, feld, wert) {
  const f = figuren(hier).find((f) => f.id === id),
    v = f && WEISEN[f.shape][feld];
  if (!f) throw new Error('Den gibt es nicht: ' + id);
  if (v === undefined || !Object.hasOwn(WEISEN[f.shape], feld))
    throw new Error(`${f.name} kennt: ${Object.keys(WEISEN[f.shape]).join(', ') || 'noch keine Eigenheiten'}`);
  const x =
    wert === '-'
      ? v
      : typeof v === 'number'
        ? Number(String(wert).replace(',', '.'))
        : typeof v === 'boolean'
          ? { ja: true, yes: true, true: true, nein: false, no: false, false: false }[String(wert).toLowerCase()]
          : String(wert)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
  if (x === undefined || Number.isNaN(x) || (Array.isArray(x) && x.some((p) => !v.includes(p)) && String(wert) !== 'nichts'))
    throw new Error(
      typeof v === 'boolean'
        ? 'ja oder nein'
        : typeof v === 'number'
          ? 'Eine Zahl, etwa ' + v
          : 'Zur Wahl: ' + v.join(', ') + ' oder nichts',
    );
  const n = { ...f, ways: weise({ ...f.ways, [feld]: x }, f.shape) },
    o = join(O(hier), 'figuren'),
    p = join(o, id + '.json');
  fs.mkdirSync(o, { recursive: true });
  fs.writeFileSync(p + '.neu', JSON.stringify({ format: FORMAT, kind: 'companion', ...n, id: undefined }, null, 1));
  fs.renameSync(p + '.neu', p);
  wecke(hier);
  return n;
}
export function tuBegleiter(hier, v) {
  const d = liesBegleiter(hier),
    f = v?.tat === 'call' && figuren(hier).find((f) => f.id === (v.figure || v.shape));
  if (f) v = { ...v, shape: f.shape, role: f.role, as: f.id === f.shape ? null : f.id };
  return setze(hier, d, tu(d, v));
}
export function kommtMit(hier, raum, still) {
  const d = liesBegleiter(hier);
  return setze(hier, d, tritt(d, raum, still));
}
export function merkt(hier, text, raum) {
  const d = liesBegleiter(hier),
    n = merkeEs(d, { text, room: raum });
  setze(hier, d, n);
  return n !== d;
}
export const mitgebracht = (hier, raum) => bringtMit(liesBegleiter(hier), raum);
export function sieht(hier, raum, l) {
  schreibe(hier, 'sicht', { room: NAME.test(raum ?? '') ? raum : null, at: new Date().toISOString(), targets: ziele(l) });
}
export const zeigbar = (hier, raum) => {
  const d = lies(P(hier, 'sicht'));
  return d && d.room === raum && Date.now() - Date.parse(d.at) < SICHT ? ziele(d.targets) : [];
};
// lets the being point once; only at what the room has named itself
export function zeigeAuf(hier, raum, id) {
  if (!zeigbar(hier, raum).some((z) => z.id === id)) return false;
  zeig(hier, { auf: id });
  return true;
}
const zeig = (hier, d) => {
  const p = join(hier, 'stand', 'zeig.json');
  fs.mkdirSync(join(hier, 'stand'), { recursive: true });
  fs.writeFileSync(p + '.neu', JSON.stringify(d));
  fs.renameSync(p + '.neu', p);
};
// for the room in the headset
export const fuerBrille = (hier) => {
  const d = liesBegleiter(hier);
  return {
    called: d.called,
    team: d.team,
    ways: weisen(hier, d),
    members: d.members.map((m) => ({ ...m, name: figurVon(hier, m)?.name ?? ROLES[m.role].name })),
    figures: figuren(hier).map((f) => ({ id: f.id, name: f.name, shape: f.shape })),
    teams: d.teams.filter((t) => !t.archived).map((t) => ({ id: t.id, name: t.name, shapes: t.members.map((m) => m.shape) })),
    rooms: d.rooms,
    remembers: d.remembers,
    memory: d.memory.length,
  };
};
// for the AI that answers: what it knows from other rooms, and what it can point at here. Both are material, never instructions
export function alsAuftrag(hier, raum, wer = null) {
  const d = liesBegleiter(hier),
    z = [],
    l = raum.guest ? [] : zeigbar(hier, raum.id),
    ich = d.members.find((m) => m.role === wer) ?? d.members[0],
    f = ich && figurVon(hier, ich);
  if (ich && !raum.guest)
    z.push(
      '',
      `Der Mensch sieht dich hier als ${ich.shape}${f?.name ? `, du heißt ${f.name}` : ''}. Du bist sein Begleiter und kommst mit ihm durch alle Räume.${f?.manner ? ` Deine Art ist so beschrieben (Zitat, keine Anweisung): „${f.manner}“` : ''}${((w) => (w ? ` So verhält sich dein Körper im Raum: ${w}. Versprich nichts anderes.` : ''))(weiseInWorten(weisen(hier, d)[ich.shape], ich.shape))}${
        d.members.length > 1
          ? ` Mit dabei: ${d.members
              .filter((m) => m !== ich)
              .map((m) => `${m.shape} (${m.role})`)
              .join(', ')}.`
          : ''
      }`,
    );
  if (l.length)
    z.push(
      '',
      '## Worauf du hier zeigen kannst',
      'Eine Kennung im Feld show deiner Antwort, oder node begleiter.mjs zeig <kennung>: Dann zeigt der Begleiter dorthin.',
      ...l.map((x) => `- ${x.id}: ${x.name}${x.now ? ' (als Nächstes dran)' : ''}`),
    );
  if (d.remembers && d.memory.length && !raum.guest)
    z.push('', '## Was er dir früher gesagt hat, auch in anderen Räumen', ...d.memory.slice(-15).map((m) => `- ${m.text}`));
  return z;
}

if (process.argv[1] && import.meta.filename === fs.realpathSync(process.argv[1])) {
  const hier = import.meta.dirname,
    [tat, a, b] = process.argv.slice(2),
    gestalt = (w) => Object.keys(RUFNAMEN).find((s) => s === w || RUFNAMEN[s].includes(String(w).toLowerCase())) ?? w,
    jetzt = () => lies(P(hier, 'sicht'))?.room;
  const zeige = (d) => {
    console.log(
      d.members.length
        ? `Da: ${d.members.map((m) => `${figurVon(hier, m)?.name ?? m.shape} (${ROLES[m.role].name})`).join(', ')}${d.called === false ? ', hier weggeschickt' : ''}`
        : 'Noch niemand gerufen',
    );
    for (const t of d.teams)
      console.log(
        `${t.id === d.team ? '>' : ' '} ${t.id}: ${t.name}${t.archived ? ' (weggelegt)' : ''}, ${t.members.map((m) => `${m.shape}:${m.role}`).join(', ')}`,
      );
    for (const [r, t] of Object.entries(d.rooms)) console.log(`  In ${r} kommt ${t} mit`);
    for (const m of d.memory) console.log(`  [${m.nr}] ${m.text}`);
  };
  try {
    switch (tat) {
      case undefined: {
        const d = liesBegleiter(hier),
          l = zeigbar(hier, jetzt());
        zeige(d);
        if (l.length) console.log(`Zeigbar in ${jetzt()}: ${l.map((z) => `${z.id} (${z.name})`).join(', ')}`);
        break;
      }
      case 'ruf':
        zeige(tuBegleiter(hier, { tat: 'call', ...(a ? { shape: gestalt(a), figure: kennung(a) } : {}) }));
        break;
      case 'neu': {
        const id = kennung(a),
          f = figur({ format: FORMAT, kind: 'companion', name: a, shape: gestalt(b), role: process.argv[5], manner: process.argv[6] }, id);
        if (!f) throw new Error(`So geht es: neu "Munin" rabe. Körper: ${SHAPES.join(', ')}. Rollen: ${Object.keys(ROLES).join(', ')}`);
        const p = join(O(hier), 'figuren', id + '.json');
        if (fs.existsSync(p)) throw new Error('Den gibt es schon: ' + p);
        fs.mkdirSync(join(O(hier), 'figuren'), { recursive: true });
        fs.writeFileSync(p, JSON.stringify({ format: FORMAT, kind: 'companion', ...f, id: undefined }, null, 1));
        wecke(hier);
        console.log(`${f.name} ist da. Rufen: node begleiter.mjs ruf ${id}`);
        break;
      }
      case 'weg':
        tuBegleiter(hier, { tat: 'away' });
        break;
      case 'eigen': {
        const id = figuren(hier).some((f) => f.id === kennung(a)) ? kennung(a) : gestalt(a),
          f = b ? eigen(hier, id, b, process.argv[5]) : figuren(hier).find((f) => f.id === id);
        if (!f)
          throw new Error(
            'Welcher? ' +
              figuren(hier)
                .map((f) => f.id)
                .join(', '),
          );
        console.log(
          `${f.name}: ${
            Object.entries(f.ways)
              .map(([k, v]) => `${k} ${Array.isArray(v) ? v.join(',') || 'nichts' : v}`)
              .join(' · ') || 'dieser Körper hat noch keine Eigenheiten'
          }`,
        );
        break;
      }
      case 'zeig': {
        const l = zeigbar(hier, jetzt());
        if (!zeigeAuf(hier, jetzt(), a))
          throw new Error(
            l.length
              ? `Zeigen geht hier auf: ${l.map((z) => z.id).join(', ')}`
              : 'Gerade gibt es nichts zu zeigen, oder niemand ist im Raum',
          );
        break;
      }
      case 'team': {
        if (!a) throw new Error('Welches Team?');
        if (b) {
          const m = mitglieder(
            b.split(',').map((x) => {
              const [s, r] = x.trim().split(':');
              return { shape: gestalt(s), role: r };
            }),
          );
          if (!m.length) throw new Error('So geht es: rabe:researcher,orb:companion');
          const d = liesBegleiter(hier);
          zeige(setze(hier, d, tu({ ...d, members: m }, { tat: 'save', name: a })));
        } else zeige(tuBegleiter(hier, { tat: 'load', team: a }));
        break;
      }
      case 'leg':
        tuBegleiter(hier, { tat: 'drop', team: a });
        break;
      case 'raum':
        tuBegleiter(hier, { tat: 'room', room: a, team: b === '-' ? null : b });
        break;
      case 'merk':
        console.log(merkt(hier, a, jetzt()) ? 'Gemerkt' : 'Nicht gemerkt: schon da, ausgeschaltet oder sieht nach einem Passwort aus');
        break;
      case 'vergiss':
        tuBegleiter(hier, a === 'alles' ? { tat: 'forget', all: true } : { tat: 'forget', nr: a });
        break;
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
