// To whom is he talking? During a call with an AI two hear him at once: the call and this room. He should not have to say who is meant, so the sentence itself decides.
// The rule in one line: what this room can do or what stands in it goes to the room, everything else belongs to the call. When in doubt it is the call, because it can pass a wish on (`weiter`),
// while a remark that the room takes for a wish makes things grow that nobody asked for.
// Nothing of a sentence that belongs to the call is kept: neither its words nor that it was said. What the room took stands for a while in ohr.json, so that the call does not answer it a second time.
//   node anrede.mjs                what the room has taken in the last two minutes (for the agent in the call)
//   node anrede.mjs weiter "…"     hands a wish to the room that it has not taken itself. Says so when it already has it
//   node anrede.mjs wem "…"        only shows how a sentence would be decided
//   node anrede.mjs an | aus       may the room listen by itself during a call
import fs from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { deute, KINDS, BAUT } from './szene-daten.mjs';
import { nurAntwort, offener, liesRaum, imWeissen } from './raeume.mjs';
import * as szene from './szene.mjs';
import * as spiel from './spiel.mjs';
import { hoere as imSpiel, befehl as spielBefehl, pruefeSpiel } from './public/kern/spiel-daten.js';
import { saetze as gespraech } from './gespraech.mjs';
import { saetze as DE } from './public/kern/sprachen/de.js';
import { saetze as EN } from './public/kern/sprachen/en.js';

const M = (s) => new RegExp(`(?<![\\p{L}])(?:${s})(?![\\p{L}])`, 'iu');
export const GEFRAGT = 30,
  GILT = 120,
  FOLGT = 8; // seconds: how long a question of the room waits for him · how long a taken sentence is shown to the call · within which an "Und …" still belongs to the sentence before
const NAME = /^(?:(?:hey|hallo|hi|okay|ok)[\s,]+)?(?:raum|room|vibe ?world)[\s,:]+/iu; // the room itself needs no name in front of the wish; the being beside him does, it listens to its own
const FUELL = /^(?:(?:also|und|okay|ok|ja|gut|so|hey|hallo|äh|ähm|hm|bitte|komm|dann|jetzt|and|well|so|please|now|then)[\s,]+)+/iu;
// named by name: then nothing has to be guessed. "Claude" is the call, because that is whom he is talking to there
const RAUM =
    /^(?:(?:hey|hallo|hi|okay|ok)[\s,]+)?(?:lieber\s+)?(?:raum|rabe|kolkrabe|orb|löwe|vibe ?world|room|raven)(?:[\s,:]+(?:bitte\s+)?(?=\S))/iu,
  ANRUF = /^(?:(?:hey|hallo|hi|okay|ok)[\s,]+)?(?:claude)(?:[\s,:]+|$)/iu;
// what only the call can do or know: the project, its films, its programs, planning together
const PROJEKT = M(
  String.raw`threads?|github|gitarre projekt|repositor\p{L}*|repo|commits?|pull request|youtube|tiktok|videos?|filme?|trailer|shorts?|fassung(?:en)?|version(?:en)?|updates?|updaten|uploads?|hochlad\p{L}*|veröffentlich\p{L}*|projekte?s?|programm\p{L}*|code|quelltext|funktion(?:en)?|logik|feature\p{L}*|fehler|bugs?|konzept|notier\p{L}*|merk dir|recherchier\p{L}*|internet|browser|pc|computer|brille|mikro\p{L}*|anruf|gespräch|chat|einbau\p{L}*|eingebaut|project|release|publish|software|headset|microphone`,
);
const EINBAU = /(?<!\p{L})bau\p{L}*(?!\p{L}).*\s(?:ein|um|aus)\s*[.!]?$/iu,
  WIR = M(
    "wir (?:müssen|sollten|könnten|können|haben|brauchen)|(?:müssen|sollten|könnten|können|wollen) wir|lass(?:t)? uns|was meinst du|was denkst du|findest du|glaubst du|ich (?:glaube|denke|finde|meine|weiß nicht|frage mich)|vielleicht|irgendwann|später|let us|let's|what do you think|i (?:think|guess|wonder)|maybe|later",
  );
const FRUEHER = M('früher|gestern|damals|neulich|vorhin|letztens|hatten?|war|waren|gesehen|gemacht|gesagt|used to|yesterday|had|was|were');
// said like an order to build, and yet nothing that could stand in a room
const ABSTRAKT = M(
    'pausen?|gedanken?|überblick|liste|zusammenfassung|vorschl[aä]g\\p{L}*|termin|foto|screenshot|notiz|break|list|summary|note|screenshot',
  ),
  GESTALT = M('(?:der|den|dem|dein|the|your) (?:orb|raben?|kolkrabe|löwen?|raven|lion)');
const FRAGT =
  /^(?:was|wer|wie|warum|wieso|weshalb|wo|wann|woher|welche\p{L}*|ist|sind|hast|bist|weißt|gibt es|what|who|how|why|where|when|which|is|are|have|did|do|does)(?!\p{L})/iu;
// asks for something: an order, or a comparison that wants something otherwise ("die Berge höher")
const WILL = M(
  String.raw`mach\p{L}*|bau|baue|stell|stelle|setz\p{L}*|pflanz\p{L}*|zauber\p{L}*|hinzauber\p{L}*|füg\p{L}*|lass|lasse|zeig|zeige|gib|nimm|entfern\p{L}*|lösch\p{L}*|definier\p{L}*|gestalt\p{L}*|arbeite|form|forme|male|färb\p{L}*|änder\p{L}*|veränder\p{L}*|verschieb\p{L}*|dreh\p{L}*|rück|rücke|erschaff\p{L}*|ich (?:möchte|will|hätte|brauche|wünsche)|noch (?:ein|eine|einen|mehr|etwas)|soll|sollen|sollte|kannst du|könntest du|make|build|create|add|put|plant|let|show|give|remove|delete|change|turn|paint|move|refine|i (?:want|would like|need)|should|can you|could you`,
);
const ANDERS = M(
  String.raw`mehr|weniger|größer|kleiner|höher|niedriger|breiter|schmaler|dichter|lichter|heller|dunkler|schneller|langsamer|näher|weiter|detaillierter|realistischer|feiner|schärfer|weicher|kräftiger|sanfter|weg|more|less|fewer|bigger|larger|smaller|higher|lower|wider|denser|brighter|darker|faster|slower|closer|further|finer|sharper|softer|away`,
);
// an unknown thing ("Bau mir einen Drachen") only when it is said plainly as an order to build
const BAUMIR =
  /^(?:kannst du |könntest du |can you |could you )?(?:(?:mir|uns)\s+)?(?:bau|baue|zauber|zaubere|erschaff|erschaffe|erzeug|erzeuge|stell|stelle|setz|setze|mach|mache|mal|male|build|make|create|put|draw)\s+(?:(?:mir|uns|bitte|doch|mal|hier|da|jetzt|me|us|here)\s+)*(?:ein\p{L}*|zwei|drei|ein paar|viele|an?|some|two|three)\s+\p{L}{3,}/iu;
const BAUTMIR =
  /(?<!\p{L})(?:mir|uns)\s+(?:hier\s+)?(?:bitte\s+)?ein\p{L}*\s+(?:\p{L}+\s+){1,4}(?:bauen|zaubern|hinzauber\p{L}*|erschaffen|hinstellen|machen|hinstellst|baust|zauberst)(?!\p{L})/iu;
const SCHLUSS =
  /^(?:(?:du |claude )?(?:musst|brauchst) (?:du )?(?:jetzt |gerade |grad |mal )*nicht zu(?:zu)?hören|nicht du|hör (?:mal )?(?:kurz )?weg|ich rede (?:gerade |grad |jetzt )*mit)/iu;
const IGNORIER = /(?<!\p{L})(?:ignorier\p{L}*|halt dich raus|ignore)(?!\p{L})/iu,
  UND = /^(?:und|oder|aber|außerdem|dazu|and|or|but|also)(?!\p{L})/iu;
const worte = (t) => t.split(/\s+/).filter(Boolean).length;
// the short orders of the room, only those that can hardly be meant otherwise. One single word is never enough: "Konzept" or "zu" also falls in a talk
const ORDER = [DE, EN].flatMap((S) => {
  const b = S.begleiter ?? {},
    wer = Object.values(b.wer ?? {}),
    nenntIhn = (m) => !m[1] || wer.some((r) => r.test(m[1].toLowerCase()));
  return [
    ...(b.ruf ?? []).map((r) => [r, nenntIhn]),
    ...(b.weg ?? []).map((r) => [r]),
    ...(b.team ? [[b.team]] : []),
    ...['menue', 'raeume', 'neuerRaum', 'raum', 'landschaftZu', 'quelleVor', 'quelleZurueck', 'quelleSeite', 'einstieg']
      .filter((k) => S[k])
      .map((k) => [S[k]]),
    ...(S.rundgang ?? []).map((r) => [r]),
    ...(S.zu ?? []).map((r) => [r]),
  ];
});
const AUFHAND = M('(?:auf|zu) (?:meine[rnm]?|die) (?:hand|schulter|arm)|on my (?:hand|arm)');

// fuerWen(sentence, lage) → { an: 'raum' | 'anruf', weil }. lage: { scene: what stands here, frei: things can be created here, halle: he stands in the white room, spiel: the game that is being made here, gefragt: seconds since this room asked him something, or null, folgt: seconds since the room took a sentence, or null, handgriff: he has raised the wrist or touched "Sprechen" }
export function fuerWen(
  satz,
  { scene = undefined, frei = false, halle = false, spiel = null, gefragt = null, folgt = null, handgriff = false } = {},
) {
  const ganz = String(satz ?? '')
      .replace(/\s+/g, ' ')
      .trim(),
    raum = (weil) => ({ an: 'raum', weil }),
    anruf = (weil) => ({ an: 'anruf', weil });
  if (!/\p{L}{2}/u.test(ganz)) return anruf('kein Wort');
  if (handgriff) return raum('Handgriff');
  if (RAUM.test(ganz)) return raum('Name');
  if (SCHLUSS.test(ganz.replace(FUELL, '')) || IGNORIER.test(ganz) || ANRUF.test(ganz)) return anruf('Name');
  const t = ganz.replace(FUELL, '').trim() || ganz,
    n = worte(t),
    frage = FRAGT.test(t) || (/\?\s*$/.test(t) && !/^(?:kannst|könntest|can|could)(?!\p{L})/iu.test(t)),
    meta = PROJEKT.test(t) || (EINBAU.test(t) && !/(?<!\p{L})aus\s*[.!]?$/iu.test(t));
  // the room has just asked him: what sounds like an answer is one. Whoever asks back or talks about the project does not answer
  if (gefragt !== null && gefragt <= GEFRAGT && !frage && !meta && !WIR.test(t) && n <= 14) return raum('Antwort');
  if (nurAntwort(ganz)) return anruf('nur ein Wort');
  if (
    (n > 1 &&
      ORDER.some(([r, ja]) => {
        const m = r.exec(t.replace(/[.!?…]+$/, ''));
        return m && (!ja || ja(m));
      })) ||
    (AUFHAND.test(t) && n < 9 && !frage)
  )
    return raum('Befehl');
  if (folgt !== null && folgt <= FOLGT && UND.test(ganz) && !frage && !meta && !WIR.test(t) && n <= 9) return raum('gehört zum Satz davor');
  if (spiel && !frage && !meta && !WIR.test(t) && !GESTALT.test(t)) {
    if (['fly', 'undo', 'concept', 'again'].includes(spielBefehl(ganz))) return raum('Befehl');
    /* „gefällt mir“ or „weiter“ is as often said to the call */ const g = imSpiel(spiel, ganz);
    if ((Object.keys(g.set).length || Object.keys(g.blocks).length) && (WILL.test(t) || ANDERS.test(t))) return raum('kann das Spiel');
  }
  if (frage) return anruf('Frage');
  if (meta || ABSTRAKT.test(t)) return anruf('Projekt');
  if (GESTALT.test(t)) return anruf('über die Gestalt');
  if (!frei && !halle) return anruf('nichts zu erschaffen');
  const d = deute(t, scene, { frei: true }),
    ding = d.ops.length > 0 || d.land,
    steht = (scene?.things ?? []).some((x) => d.ops.some((o) => o.id === x.id || o.kind === x.kind)),
    will = WILL.test(t) || BAUT.test(t),
    anders = ANDERS.test(t);
  if (d.ops.some((o) => o.op === 'clear')) return anruf('zu viel auf einmal');
  /* everything away: never from half a sentence that was only overheard */ if (d.ops.some((o) => o.op === 'undo')) return raum('zurück');
  if (WIR.test(t) || (FRUEHER.test(t) && !/^(?:mach|bau|lass|stell|setz|zeig|gib|make|build|let|put)/iu.test(t))) return anruf('Gedanke');
  if (ding && will) return raum(steht ? 'steht hier' : 'kann der Raum');
  if (steht && anders && n <= 12) return raum('steht hier');
  if (d.ops.length && !steht && scene?.things?.length && anders && n <= 5) return raum('steht hier');
  if (d.mood && will && n <= 6) return raum('Stimmung');
  if (BAUMIR.test(t) || BAUTMIR.test(t)) return raum('Bauwunsch');
  return anruf('kein Raumwunsch');
}

// ---- what this room knows about the moment
const lies = (p) => {
    try {
      return JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch {
      return null;
    }
  },
  P = (h) => join(h, 'ohr.json'),
  schreibe = (h, d) => {
    fs.writeFileSync(P(h) + '.neu', JSON.stringify(d));
    fs.renameSync(P(h) + '.neu', P(h));
  };
// off until he switches it on: an ear that stays open is his decision
export const stand = (h) => {
  const d = lies(P(h));
  return {
    an: d?.an === true,
    genommen: (Array.isArray(d?.genommen) ? d.genommen : []).filter(
      (x) => typeof x?.text === 'string' && Number.isFinite(Date.parse(x.at)),
    ),
  };
};
export const setze = (h, an) => schreibe(h, { ...stand(h), an });
export const frisch = (h, jetzt = Date.now(), s = GILT) => stand(h).genommen.filter((x) => jetzt - Date.parse(x.at) < s * 1000);
// the last thing that was said in the open room, if it was a question of the AI there
export function gefragtVor(h, id, jetzt = Date.now()) {
  const x = gespraech(h, id).at(-1);
  return x && x.by !== 'visitor' && /\?["”“»)]?\s*$/.test(x.text) ? (jetzt - Date.parse(x.at)) / 1000 : null;
}
export function lage(h, jetzt = Date.now()) {
  const id = offener(h),
    r = id ? liesRaum(h, id) : null,
    halle = imWeissen(h) || !r;
  const letzter = frisch(h, jetzt, FOLGT).at(-1);
  return {
    room: r?.id ?? null,
    halle,
    spiel: r && !halle && r.type === 'game' ? pruefeSpiel(spiel.lies(h, r.id).game ?? {}) : null,
    folgt: letzter ? (jetzt - Date.parse(letzter.at)) / 1000 : null,
    frei: !!r && !halle && !r.guest && szene.hatSzene(h, r.id),
    scene: r && !halle && szene.hatSzene(h, r.id) ? szene.fuerBrille(h, r.id) : undefined,
    gefragt: r && !halle ? gefragtVor(h, r.id, jetzt) : null,
  };
}
// two hear the same sentence, but never quite the same words
const kern = (t) =>
  new Set(
    String(t ?? '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .match(/[\p{L}\p{N}]{3,}/gu) ?? [],
  );
export function gleich(a, b) {
  const x = kern(a),
    y = kern(b);
  if (!x.size || !y.size) return false;
  let n = 0;
  for (const w of x)
    if ([...y].some((v) => v === w || (v.length > 4 && w.length > 4 && v.startsWith(w.slice(0, 5)) && w.startsWith(v.slice(0, 5))))) n++;
  return n / Math.min(x.size, y.size) >= 0.7 && n / Math.max(x.size, y.size) >= 0.45;
}
export function merke(h, text, { von = 'raum', weil = '', room = null } = {}, jetzt = Date.now()) {
  const s = stand(h);
  if (s.genommen.some((x) => x.von === von && jetzt - Date.parse(x.at) < 15e3 && gleich(x.text, text))) return;
  /* it came in by ear and now goes its usual way */ schreibe(h, {
    an: s.an,
    genommen: [
      ...s.genommen.filter((x) => jetzt - Date.parse(x.at) < 600e3),
      { at: new Date(jetzt).toISOString(), text: String(text).slice(0, 400), von, weil, room },
    ].slice(-8),
  });
}
// for the room: he has said something while the call was on. The answer is all that leaves this function; only a sentence that the room takes is written down
export function wem(h, text, { handgriff = false } = {}, jetzt = Date.now()) {
  const s = String(text ?? '').slice(0, 1000),
    l = lage(h, jetzt),
    a = fuerWen(s, { ...l, handgriff });
  if (a.an !== 'raum') return a;
  if (frisch(h, jetzt, 45).some((x) => x.von === 'anruf' && gleich(x.text, s))) return { an: 'anruf', weil: 'schon weitergereicht' };
  merke(h, s, { weil: a.weil, room: l.room }, jetzt);
  return { ...a, satz: s.replace(NAME, '').trim() || s };
}

async function befehl_() {
  const h = import.meta.dirname,
    [was, ...rest] = process.argv.slice(2),
    text = rest.join(' ').trim();
  const schau = () => {
    const l = frisch(h);
    console.log(
      l.length
        ? 'Das hat der Raum schon genommen, darauf nicht antworten und es nicht weitergeben:\n' +
            l
              .map(
                (x) =>
                  `  vor ${Math.round((Date.now() - Date.parse(x.at)) / 1000)} s: „${x.text}“${x.von === 'anruf' ? ' (von dir weitergereicht)' : ''}`,
              )
              .join('\n')
        : 'In den letzten zwei Minuten hat der Raum nichts genommen.',
    );
    if (!stand(h).an) console.log('Der Raum hört im Anruf nicht von selbst zu (node anrede.mjs an).');
  };
  if (!was) schau();
  else if (was === 'an' || was === 'aus') {
    setze(h, was === 'an');
    try {
      fs.writeFileSync(join(h, 'raeume', 'puls'), '');
    } catch {}
    /* an open room learns of it at once */ console.log(
      was === 'an' ? 'Der Raum hört im Anruf von selbst zu.' : 'Der Raum hört im Anruf nur noch auf das Handgelenk und „Sprechen“.',
    );
  } else if (was === 'wem' && text) {
    const a = fuerWen(text, lage(h));
    console.log(`${a.an === 'raum' ? 'Raum' : 'Anruf'} (${a.weil})`);
  } else if (was === 'weiter' && text) {
    const l = lage(h),
      da = frisch(h, Date.now(), 45).find((x) => gleich(x.text, text));
    if (da) console.log(`Hat der Raum schon: „${da.text}“. Nichts weitergegeben.`);
    else if (!l.room || l.halle) console.log('Er steht im weißen Raum. Von dort legt nur er selbst einen neuen Raum an.');
    else {
      const { frage } = await import('./raeume.mjs');
      merke(h, text, { von: 'anruf', weil: 'weitergereicht', room: l.room });
      const a = frage(h, l.room, text);
      console.log(
        a.grew?.length
          ? `Im Raum entsteht: ${a.grew.join(', ')}`
          : a.listens
            ? 'Liegt bei der KI des Raums.'
            : 'Liegt im Raum, aber gerade hört dort keine KI zu.',
      );
    }
  } else {
    console.log('node anrede.mjs [weiter "…" | wem "…" | an | aus]');
    process.exitCode = 1;
  }
}
// not awaited here: raeume.mjs loads this file, and each would wait for the other for ever
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href)
  befehl_().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
