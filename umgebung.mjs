// The surrounding of a room, grown out of nothing while the visitor looks. No model, no real place: ground to the horizon, light, far hills, grass of light, life.
//   node umgebung.mjs all [--every 10]        everything, one stage after the other, that many seconds apart
//   node umgebung.mjs ground|light|hills|grass|life     add one stage (say `no-grass` to take one away)
//   node umgebung.mjs empty                   only darkness, before anything is there
//   node umgebung.mjs off                     back to the usual place
// It belongs to the room that is open, other rooms keep their look. In German: alles, boden, licht, huegel, gras, leben, leer, weg.
// From other programs: await setze(folder, room, 'all', { takt: 10, sage: line => {} })
import fs from 'node:fs';
import { join } from 'node:path';
import { oeffne, schliesse } from './landschaft.mjs';
export const STUFEN = ['ground', 'light', 'hills', 'grass', 'life'];
const DE = {
    alles: 'all',
    boden: 'ground',
    licht: 'light',
    huegel: 'hills',
    hügel: 'hills',
    gras: 'grass',
    leben: 'life',
    leer: 'empty',
    weg: 'off',
  },
  lies = (p) => {
    try {
      return JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch {
      return null;
    }
  };
export const offenerRaum = (hier) => lies(join(hier, 'raeume', 'jetzt.json'))?.room ?? null;
const nameFuer = (raum) => 'umgebung-' + (String(raum ?? '').replace(/[^\w-]/g, '') || 'raum').slice(0, 40),
  ort = (hier, raum) => join(hier, 'landschaft', nameFuer(raum) + '.json');
// which stages stand in this room; null = it has no surrounding of its own
export const steht = (hier, raum) => {
  const w = lies(ort(hier, raum))?.world;
  return w ? STUFEN.filter((s) => w[s]) : null;
};
const zeige = (hier, raum, da) => {
  const p = ort(hier, raum);
  fs.mkdirSync(join(p, '..'), { recursive: true });
  fs.writeFileSync(
    p + '.neu',
    JSON.stringify(
      {
        title: 'Umgebung',
        source: 'frei erfunden',
        real: false,
        hills: [{ name: 'Boden', value: 1 }],
        world: { ...(raum ? { room: raum } : {}), ...Object.fromEntries(da.map((s) => [s, true])) },
      },
      null,
      1,
    ),
  );
  fs.renameSync(p + '.neu', p);
  oeffne(hier, nameFuer(raum));
};
export async function setze(hier, raum, was, { takt = 10, sage = () => {} } = {}) {
  const tat = DE[String(was).toLowerCase()] ?? String(was).toLowerCase(),
    da = steht(hier, raum) ?? [],
    neu = (l) => {
      zeige(hier, raum, l);
      sage(l.join(', ') || 'empty');
      return l;
    };
  if (tat === 'off') {
    fs.rmSync(ort(hier, raum), { force: true });
    schliesse(hier);
    sage('off');
    return null;
  }
  if (tat === 'empty') return neu([]);
  if (STUFEN.includes(tat)) return neu(STUFEN.filter((s) => s === tat || da.includes(s)));
  if (tat.startsWith('no-') && STUFEN.includes(tat.slice(3))) return neu(da.filter((s) => s !== tat.slice(3)));
  if (tat !== 'all')
    throw new Error(`There is no "${String(was).slice(0, 40)}". There are: all, ${STUFEN.join(', ')}, no-<stage>, empty, off`);
  for (let i = 1; i <= STUFEN.length; i++) {
    if (i > 1) await new Promise((r) => setTimeout(r, Math.max(1, takt) * 1000));
    neu(STUFEN.slice(0, i));
  }
  return STUFEN;
}
if (process.argv[1] && import.meta.filename === fs.realpathSync(process.argv[1])) {
  const [was, ...rest] = process.argv.slice(2),
    n = rest.indexOf('--every');
  if (!was) {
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
  await setze(import.meta.dirname, offenerRaum(import.meta.dirname), was, {
    takt: n >= 0 ? Number(rest[n + 1]) || 10 : 10,
    sage: (s) => console.log(new Date().toTimeString().slice(0, 8), s),
  }).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
