// What the room could not take, and why, goes back to the AI, and it may correct it: exactly once. Until now such a step was left out without a word, and the AI went on believing that it stood there.
//   node nachbessern.mjs              how the switch stands
//   node nachbessern.mjs an | aus     on (as it comes) or off. Off = as before, takes effect at once, nothing has to be started anew. In agent.json: "repair"
// Never more than one further run of the AI for each piece that is built, only when something was really turned down, and only while enough of the hour is left for talking (perHour).
// What is still turned down after that is told to the AI with his next sentence, so that it does not claim that it is there. Kept in memory only.
import fs from 'node:fs';
import { join } from 'node:path';
import { lese } from './tuer.mjs';
import { saetze } from './gespraech.mjs';
import { liesRaum } from './raeume.mjs';
import * as werden from './werden.mjs';
import * as szene from './szene.mjs';
import * as spiel from './spiel.mjs';

const lies = (p) => {
    try {
      return lese(fs.readFileSync(p, 'utf8'));
    } catch {
      return null;
    }
  },
  W = (h) => join(h, 'agent.json'),
  wo = (h, k) => `${h} ${k}`,
  knapp = (x, n) => {
    const t = typeof x === 'string' ? x : (JSON.stringify(x) ?? '');
    return t.length > n ? t.slice(0, n) + ' …' : t;
  };
export const an = (hier) => lies(W(hier))?.repair !== false;
export function stelle(hier, ja) {
  const p = W(hier),
    w = lies(p);
  if (!w && fs.existsSync(p)) throw new Error('agent.json ist nicht lesbar, ich ändere nichts daran');
  fs.writeFileSync(p + '.neu', JSON.stringify({ ...w, repair: ja }, null, 2) + '\n');
  fs.renameSync(p + '.neu', p);
  return ja;
}
const liste = (weg) =>
  weg
    .slice(0, 12)
    .map((w) => `- ${w.step ? knapp(w.step, 400) + ': ' : ''}${w.why}`)
    .join('\n');

// ---- a piece of what is being built (werden.mjs). It is looked at before it is put into place
const dran = new Map(),
  schluessel = (h, a) => wo(h, `${a.room} ${a.job} ${a.part ?? ''} ${a.stamp ?? a.v ?? ''}`),
  stein = (a) => a.kind === 'room' && a.job !== 'plan'; // piece → why it was turned down last
const maengel = (h, a, x) => (stein(a) ? szene.probiere(h, a.room, x?.build) : werden.maengel(x, a)),
  schwer = (l) => l.reduce((n, w) => n + (w.all ? 100 : 1), 0);
// frage(text) = one run of the AI; darf() = may there be a further one? Gives back the answer that is to be used
export async function einmal(hier, a, frage, darf = () => true) {
  const k = schluessel(hier, a),
    ja = an(hier),
    vor = ja ? dran.get(k) : null,
    erst = await frage(vor ? `${a.text}\n\n## An earlier answer to this was turned down\n${liste(vor)}` : a.text);
  if (!ja) return erst;
  const weg = maengel(hier, a, erst);
  if (!weg.length) {
    dran.delete(k);
    return erst;
  }
  if (dran.size > 200) dran.clear();
  dran.set(k, weg);
  if (vor || !darf()) return erst; // it has had its second run
  const { session, ...alt } = erst ?? {};
  let zweit;
  try {
    zweit = await frage(
      `${a.text}\n\n## Your last answer to this\n${knapp(alt, 60000)}\n\n## What of it could not be taken\n${liste(weg)}\n\n${stein(a) ? 'Give back in "build" only these steps, corrected. The other steps are taken already, do not repeat them.' : 'Give the whole answer again with this corrected. Keep everything else as it was.'}`,
    );
  } catch {
    return erst;
  }
  if (stein(a)) {
    const raus = new Set(weg.map((w) => w.nr)),
      gut = (Array.isArray(erst?.build) ? erst.build : []).filter((_, i) => !raus.has(i)),
      neu = Array.isArray(zweit?.build) ? zweit.build : [];
    zweit = { ...zweit, build: [...gut, ...neu].slice(0, 24) };
  }
  const rest = maengel(hier, a, zweit);
  if (rest.length) dran.set(k, rest);
  else dran.delete(k);
  return stein(a) || schwer(rest) < schwer(weg) ? zweit : erst;
}

// ---- a step that came along with an answer in the conversation. The answer is there already, the correction comes after it
const sagen = new Map(),
  letzter = (h, id) => saetze(h, id).findLast((s) => s.by === 'visitor');
export const merke = (hier, id, weg) => {
  if (an(hier) && weg.length) sagen.set(wo(hier, id), weg);
};
export function nachricht(hier, id) {
  const k = wo(hier, id),
    weg = sagen.get(k);
  sagen.delete(k);
  return weg && an(hier)
    ? `\n\nWas der Raum von deinem letzten Bau nicht übernehmen konnte. Behaupte nicht, dass es dasteht, und mach es jetzt richtig, falls es noch gewünscht ist:\n${liste(weg)}`
    : '';
}
// x: { ops | game, weg, bis }; frage(was, text) with was 'scene' or 'game' = one run of the AI. → true when everything is in place now
export async function danach(hier, id, rolle, x, frage) {
  const r = liesRaum(hier, id),
    satz = letzter(hier, id);
  if (!r) return false;
  const wer = `# ${r.title}\nThe person said: “${knapp(satz?.text ?? '', 600)}”`,
    fehlt = `## What the room could not take\n${liste(x.weg)}`;
  let y;
  try {
    y = await frage(
      x.game ? 'game' : 'scene',
      x.game
        ? [
            wer,
            ...spiel.auftrag(hier, r),
            '## Your last change',
            knapp(x.game, 8000),
            fehlt,
            '## Your task\nGive back the whole change in "game", corrected.',
          ].join('\n\n')
        : [
            wer + szene.alsAuftrag(hier, id),
            fehlt,
            '## Your task\nGive back in "build" only these steps, corrected, so that what the person wanted is there. Everything else has been taken and stands above: do not add it again. Leave out a step that is not needed any more.',
          ].join('\n\n'),
    );
  } catch (e) {
    merke(hier, id, x.weg);
    throw e;
  }
  if (letzter(hier, id)?.nr !== satz?.nr) {
    merke(hier, id, x.weg);
    return false;
  } // he has gone on: his new sentence counts, not the old step
  if (x.game) {
    try {
      if (!Object.values(y?.game ?? {}).some((w) => w && (typeof w === 'string' || Object.keys(w).length))) return false;
      /* given back empty: that is no correction */ spiel.antworte(hier, id, y.game, x.bis);
      return true;
    } catch (e) {
      merke(hier, id, [{ why: grund(e) }]);
      return false;
    }
  }
  if (!Array.isArray(y?.build) || !y.build.length) return true;
  const { weg } = szene.aendere(hier, id, y.build, rolle);
  merke(hier, id, weg);
  return !weg.length;
}
export const grund = (e) => String(e?.message ?? e).replace(/ Look at: .*$/, '');

if (process.argv[1] && import.meta.filename === fs.realpathSync(process.argv[1])) {
  const h = import.meta.dirname,
    tat = process.argv[2];
  try {
    if (['an', 'aus'].includes(tat)) stelle(h, tat === 'an');
    else if (tat !== undefined) throw new Error('node nachbessern.mjs [an | aus]');
    console.log(`Einmal nachbessern: ${an(h) ? 'an' : 'aus'}`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
