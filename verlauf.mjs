// Nothing he has made gets lost. What a room without a name is called, whether anything has come into being in it at all, and the small picture by which he recognises it.
//   raeume/<id>/bild.jpg     taken by the headset at the moment he leaves (public/kern/schnappschuss.js). Private like everything in raeume/, it is never part of a room file
import fs from 'node:fs';
import { join } from 'node:path';
import { liesSzene, namen } from './szene.mjs';
import { kurz, NAME, titelAus } from './raum-daten.mjs';
const P = (h, id) => join(h, 'raeume', id, 'bild.jpg');
const welt = (h, id) => {
  try {
    const w = JSON.parse(
      fs.readFileSync(join(h, 'landschaft', 'umgebung-' + id.replace(/[^\w-]/g, '').slice(0, 40) + '.json'), 'utf8'),
    ).world;
    return Object.keys(w ?? {}).filter((k) => k !== 'room' && w[k] === true);
  } catch {
    return [];
  }
};
export const nimmBild = (h, id, roh) => {
  if (!NAME.test(id ?? '')) throw new Error('Diesen Raum gibt es nicht');
  const b = Buffer.from(String(roh ?? '').replace(/^data:image\/jpeg;base64,/, ''), 'base64');
  if (b.length < 200 || b.length > 45000 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) throw new Error('Das ist kein kleines Bild');
  fs.mkdirSync(join(P(h, id), '..'), { recursive: true });
  fs.writeFileSync(P(h, id) + '.neu', b);
  fs.renameSync(P(h, id) + '.neu', P(h, id));
};
export const bildZeit = (h, id) => Math.round(fs.statSync(P(h, id), { throwIfNoEntry: false })?.mtimeMs ?? 0),
  liesBild = (h, id) => {
    if (!NAME.test(id ?? '')) return null;
    try {
      return fs.readFileSync(P(h, id));
    } catch {
      return null;
    }
  };
// has anything happened here? `saetze`: what was said in it, `punkte`: how many thoughts its map has
export const hatInhalt = (h, r, saetze, punkte) =>
  r.inputs.length > 0 || r.outputs.length > 0 || punkte > 1 || saetze.length > 0 || liesSzene(h, r.id).nr > 0 || welt(h, r.id).length > 0;
// a name by which he finds it again: what stands in it, else the land around, else what he said first
export function nameFuer(h, r, saetze, alle = []) {
  const s = liesSzene(h, r.id),
    dinge = namen(
      h,
      r.id,
      s.things.map((d) => ({ was: 'add', id: d.id, kind: d.kind })),
    ).slice(0, 3),
    w = welt(h, r.id),
    satz = saetze.find((x) => x.by === 'visitor')?.text;
  const n = kurz(
      dinge.length
        ? dinge.join(', ')
        : w.includes('hills')
          ? 'Berglandschaft'
          : w.length
            ? 'Landschaft'
            : (satz && titelAus(satz)) || r.outputs[0]?.title || r.inputs[0]?.title || 'Ohne Namen',
      36,
    ),
    da = new Set(alle.filter((x) => x.id !== r.id).map((x) => x.title));
  if (!da.has(n)) return n;
  for (let i = 2; ; i++) if (!da.has(`${n} ${i}`)) return `${n} ${i}`;
}
