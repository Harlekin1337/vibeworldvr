// When a change grows too large: the AI does not just begin, it says so first. How much would have to be built anew, why, and then the person decides: back to the concept, or rebuild it here all the same.
// Until then everything stays as it is. Before a rebuild the version that stands is put aside; it can be brought back, and the newer one then lies in its place, so that nothing is ever lost.
// Every way of building can use it (werden.mjs for apps, websites and rooms, others for their own things). It knows nothing about what is being built, only how many parts there are and which files hold it.
//   raeume/<id>/umbau.json       { why, parts: [titles], of, at, plan, stamp }   the question that is open. plan and stamp belong to whoever asked and are handed back to him
//   raeume/<id>/vorher/          the version before the last rebuild: its files and stand.json { title, at, files }
import fs from 'node:fs';
import { join } from 'node:path';
import { kurz, NAME } from './raum-daten.mjs';
const O = (h, id) => {
    if (!NAME.test(id ?? '')) throw new Error('Diesen Raum gibt es nicht');
    return join(h, 'raeume', id);
  },
  U = (h, id) => join(O(h, id), 'umbau.json'),
  V = (h, id) => join(O(h, id), 'vorher');
const lies = (p) => {
    try {
      return fs.statSync(p).size > 4e6 ? null : JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch {
      return null;
    }
  },
  schreibe = (p, t) => {
    fs.mkdirSync(join(p, '..'), { recursive: true });
    const n = `${p}.${process.pid}.neu`;
    fs.writeFileSync(n, t);
    fs.renameSync(n, p);
  };
const DATEI = /^[a-z][a-z0-9-]{0,40}\.json$/;

// too large: more than half of what has been built, and at least three parts of it. If the AI itself says that the idea has changed, two are enough. again = parts to be built anew, of = parts that have been built
export const zuGross = (again, of, why = '') => (again >= 3 && again * 2 > of) || (!!why && again >= 2);

export const liesUmbau = (h, id) => {
  if (!NAME.test(id ?? '')) return null;
  const u = lies(U(h, id));
  return u && Array.isArray(u.parts) && u.of > 0 ? u : null;
};
// puts the question. true: it is new and has to be said; false: it was open already and has only been brought up to date
export function schlageVor(h, id, { why = '', parts, of, plan = null, stamp = null }) {
  const war = !!liesUmbau(h, id);
  schreibe(
    U(h, id),
    JSON.stringify({
      why: kurz(why, 140),
      parts: parts.map((x) => kurz(x, 32)).slice(0, 12),
      of,
      at: new Date().toISOString(),
      plan,
      stamp,
    }),
  );
  return !war;
}
export const erledigt = (h, id) => {
  const u = liesUmbau(h, id);
  fs.rmSync(U(h, id), { force: true });
  return u;
};
// the question itself. The last sentence is what the door and the watch show
export const FRAGE = (de) => (de ? 'Zurück zum Konzept, oder trotzdem hier umbauen?' : 'Back to the concept, or rebuild it here anyway?');
export const alsSatz = (u, de) =>
  `${de ? `Das wäre ein großer Umbau, ${u.parts.length} von ${u.of} Teilen neu.` : `That would be a large rebuild, ${u.parts.length} of ${u.of} parts anew.`}${u.why ? ' ' + u.why.replace(/[?.!\s]*$/, '.') : ''} ${FRAGE(de)}`;
export const fuerBrille = (h, id) => {
  const u = liesUmbau(h, id);
  return u ? { why: u.why, parts: u.parts, of: u.of } : null;
};

// ---- the version before. files = names in raeume/<id>/ that hold the thing; one that does not exist is remembered as missing
export const hatVorher = (h, id) => {
  const v = NAME.test(id ?? '') && lies(join(V(h, id), 'stand.json'));
  return v && Array.isArray(v.files) ? { title: kurz(v.title, 40), at: v.at } : null;
};
const inhalt = (h, id, files) =>
  files.map((f) => {
    if (!DATEI.test(f)) throw new Error('Diese Datei gehört nicht dazu');
    try {
      return [f, fs.readFileSync(join(O(h, id), f), 'utf8')];
    } catch (e) {
      if (e.code !== 'ENOENT') throw e;
      return [f, null];
    }
  });
const lege = (h, id, l, title) => {
  for (const [f, t] of l) t === null ? fs.rmSync(join(V(h, id), f), { force: true }) : schreibe(join(V(h, id), f), t);
  schreibe(join(V(h, id), 'stand.json'), JSON.stringify({ title, at: new Date().toISOString(), files: l.map((x) => x[0]) }));
};
export const hebeAuf = (h, id, files, title = '') => lege(h, id, inhalt(h, id, files), title);
// brings it back; what stood until now takes its place
export function tausche(h, id, title = '') {
  const v = lies(join(V(h, id), 'stand.json'));
  if (!Array.isArray(v?.files)) throw new Error('Es gibt keine alte Fassung');
  const jetzt = inhalt(h, id, v.files),
    alt = v.files.map((f) => {
      try {
        return [f, fs.readFileSync(join(V(h, id), f), 'utf8')];
      } catch (e) {
        if (e.code !== 'ENOENT') throw e;
        return [f, null];
      }
    });
  if (alt.every((x) => x[1] === null)) throw new Error('Es gibt keine alte Fassung');
  lege(h, id, jetzt, title);
  for (const [f, t] of alt) t === null ? fs.rmSync(join(O(h, id), f), { force: true }) : schreibe(join(O(h, id), f), t);
  return true;
}

// ---- words that decide it. offen = the question is open, alt = there is a version before
export function wort(satz, { offen = false, alt = false } = {}) {
  const s = String(satz ?? '')
    .toLowerCase()
    .replace(/[.!?,;:„“"]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:(?:okay|ok|so|gut|ja|nein|nee|ne|also|dann|bitte|jetzt|hey|claude|please|now|well|yes|no) )+/, '');
  if (
    !/(?<!\p{L})(?:nicht|kein\p{L}*|not|don't)(?!\p{L})/u.test(s) &&
    (/^(?:[\p{L}']+ ){0,7}zurück (?:zum|ins|in das) konzept(?: gehen| bitte| jetzt)*$/u.test(s) ||
      /^(?:[\p{L}']+ ){0,4}(?:nochmal|noch mal|noch einmal) (?:grundsätzlich|ganz|von grund auf) (?:neu |anders )?(?:überdenken|durchdenken|denken|planen)$/u.test(
        s,
      ) ||
      /^(?:[\p{L}']+ ){0,4}back to the concept(?: please| now)*$/u.test(s) ||
      (offen && /^(?:zum |ins )?konzept$|^(?:the )?concept$/.test(s)))
  )
    return 'concept';
  if (
    offen &&
    (/^(?:(?:mach|mache|bau|baue) (?:es |das |sie |alles )?)?trotzdem(?: hier| um| umbauen| weiter| weiterbauen| bauen| machen)*$/.test(
      s,
    ) ||
      /^(?:(?:bau|baue) (?:es |das )?(?:hier )?um|(?:hier )?umbauen|(?:rebuild|build|do) it (?:here )?anyway|anyway)$/.test(s))
  )
    return 'anyway';
  if (
    alt &&
    /^(?:(?:hol|hole|nimm|zeig|gib) (?:mir )?(?:wieder )?)?(?:die |den )?(?:alte|alten|vorige|vorigen|vorherige|vorherigen|frühere|früheren) (?:fassung|version|stand)(?: bitte| wieder| zurück| her| holen| zurückholen)*$|^(?:bring |get )?(?:back )?the (?:old|previous) version(?: back| please)*$/.test(
      s,
    )
  )
    return 'before';
  return null;
}
