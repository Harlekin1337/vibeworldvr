// What he needs → the door that fits. He does not look for a room by its name, he says what is on his mind („Ich muss lernen“, "I need quiet"), and the rooms he has are measured against that.
// Plain data in, plain data out: no files, no AI, so it answers at once and also when no AI is signed in. raeume.mjs gathers the words of every room (`worte`) and tells the white room (halle.js) which door steps forward.
//   anliegen(satz)            what kind of sentence it is: { was: 'last' | 'need', kreise, offen } or null, when it is meant for something else (creating, a command, a chat)
//   passt(satz, rooms, now)   { rooms: [{ id, score, why }], kreise } best first; `why` says whether his words or only the kind of the room fitted

// ---- the circles of life a room can stand for. `t` = the kinds of room made for it, `v` = a preset that can be offered when he has none, `r` = his words for it, German and English
const V = String.raw`(?<![\p{L}\p{N}])`,
  W = (w) => new RegExp(V + '(?:' + w + ')', 'iu');
export const KREISE = {
  learn: {
    t: ['study'],
    v: 'studienraum',
    r: W(
      String.raw`lern\p{L}*|(?:\p{L}*)prüfung\p{L}*|\p{L}*klausur\p{L}*|examen|abi(?:tur)?(?!\p{L})|studier\p{L}*|versteh\p{L}*|vokabel\p{L}*|hausarbeit|referat|nachlesen|einlesen|forsch\p{L}*|recherch\p{L}*|quellen?(?!\p{L})|unterlagen|learn\p{L}*|study\p{L}*|exams?|understand\p{L}*|homework|research\p{L}*|read up|sources?(?!\p{L})`,
    ),
  },
  quiet: {
    t: ['quiet'],
    v: 'stille',
    r: W(
      String.raw`ruhe(?!\p{L})|stille(?!\p{L})|nach(?:zu)?denken|gedanken|kopf\s+(?:ist\s+|so\s+|ganz\s+|zu\s+)*(?:leer|voll|zu|müde)|(?:leerer|voller|müder)\s+kopf|runterkommen|abschalten|durchatmen|überfordert|gestresst|stress|klar(?:er|heit)?\s+(?:werden|sehen|kriegen|bekommen)|sortieren|entscheid\p{L}*|quiet|silence|calm(?:\s+down)?|think\p{L}*|clear my (?:head|mind)|(?:head|mind)\s+is\s+(?:so\s+)?(?:full|empty)|overwhelmed|stressed|decide|decision|wind down`,
    ),
  },
  play: {
    t: ['game'],
    and: ['stars'],
    v: 'spielraum',
    r: W(String.raw`spielen|zocken|gezockt|spiele?(?!\p{L})|play(?:ing)?(?!\p{L})|games?(?!\p{L})`),
  },
  music: {
    t: ['music'],
    v: 'musik',
    r: W(
      String.raw`musik\p{L}*|melodie\p{L}*|lied(?:er)?(?!\p{L})|song\p{L}*|kompon\p{L}*|klimper\p{L}*|music|melod\p{L}*|tunes?(?!\p{L})|compos\p{L}*`,
    ),
  },
  space: {
    t: ['universe'],
    v: 'universum',
    r: W(
      String.raw`universum|weltall|kosmos|planeten?|galaxien?|sonnensystem|universe|outer space|cosmos|planets?|galax\p{L}*|solar system`,
    ),
  },
  stars: {
    t: ['stars'],
    v: 'sternenmeer',
    r: W(String.raw`sterne?(?!\p{L})|sternbild\p{L}*|sternenhimmel|stars?(?!\p{L})|constellation\p{L}*|träumen|dream(?:ing)?(?!\p{L})`),
  },
  write: {
    t: [],
    v: 'schreiben',
    r: W(
      String.raw`schreib\p{L}*|roman|geschichte\s+schreiben|bewerbung|brief(?!\p{L})|rede\s|vortrag|writ(?:e|ing)(?!\p{L})|novel|essay|letter|speech`,
    ),
  },
  make: {
    t: ['workshop'],
    v: null,
    r: W(String.raw`(?:handy-?)?apps?(?!\p{L})|web ?sites?|web ?seiten?|programmier\p{L}*|entwickeln|cod(?:e|ing)(?!\p{L})|develop\p{L}*`),
    p: /(?<!\p{L})(?:(?:handy-?)?apps|websites?|webseiten)(?!\p{L})|werkstatt|workshop|programmieren|develop/iu /* a room for building apps, not every room that holds one */,
  },
  idea: {
    t: [],
    v: null,
    r: W(String.raw`idee\p{L}*|einf(?:all|älle)\p{L}*|notier\p{L}*|festhalten|ideas?(?!\p{L})|jot\s+down`),
    p: /(?<!\p{L})(?:ideen|ideas|notizen|notes)(?!\p{L})/iu,
  },
};
const LETZTER =
  /(?:^|\s)(?:wo\s+(?:war|waren|bin|sind)\s+(?:ich|wir)(?:\s+(?:gerade|zuletzt|eben|denn|nochmal|noch|stehen\s?geblieben|vorhin))*|wo\s+(?:haben\s+wir|hab(?:e)?\s+ich)\s+aufgehört|(?:mach(?:en\s+wir)?|lass\s+uns)\s+(?:da\s+)?weiter(?:machen)?(?:\s*,?\s*wo\s+.*)?|ich\s+(?:will|möchte|muss)\s+(?:da\s+)?weiter(?:machen|arbeiten)|(?:zurück|weiter)\s+(?:zu\s+)?(?:dem|da(?:hin)?)?,?\s*wo\s+(?:ich|wir)\s+.*|zurück\s+in\s+(?:den|meinen)\s+letzten\s+raum|where\s+(?:was|were|did)\s+(?:i|we)(?:\s+(?:leave\s+off|stop|again))?|(?:pick\s+up|continue|go\s+on|carry\s+on)\s+where\s+(?:i|we)\s+.*|let(?:'|’)?s\s+(?:continue|go\s+on)|(?:back\s+to\s+)?(?:my|the)\s+last\s+room)\s*[.!?…]*$/iu;
// what he is asking for is a state or a task of his, not a thing that shall stand there
const MUSS = /(?:^|\s)(?:muss|müssen|sollte|have to|need to|must|should|got to)(?!\p{L})/iu,
  ANDICH = /(?:^|\s)(?:du|dir|dich|kannst|you|can you|hier|here)(?!\p{L})/iu,
  BRAUCHT = /(?:^|[^\p{L}])(?:ich|mir|mich|mein\p{L}*|wir|uns|unser\p{L}*|i|i['’]m|i['’]ve|my|me|we|our)(?:[^\p{L}]|$)/iu,
  ZEIT =
    /(?:^|\s)(?:prüfung|klausur|examen|kopf|exam|heute|morgen|sonntag|montag|dienstag|mittwoch|donnerstag|freitag|samstag|tonight|tomorrow|sunday|monday)/iu;
const BAUT =
    /^\s*(?:(?:ok(?:ay)?|so|also|bitte|komm|jetzt|und|please|now|and|hey)[\s,]+)*(?:bau\p{L}*|mach(?:e)?\s+(?:mir|uns|aus|ein\p{L}*|da\p{L}*|hier|es)|erschaff\p{L}*|erstell\p{L}*|zeig\p{L}*|show|setz\p{L}*|stell\p{L}*|pflanz\p{L}*|lass\s+(?:es|hier|\p{L}+\s+(?:wachsen|regnen|entstehen))|build|make|create|put|place|plant|grow|add|let\s+(?:it|there))(?!\p{L})/iu,
  ZURUECK =
    /(?:^|\s)(?:zurück|wieder|weiter|sehen|ansehen|anschauen|besuchen|back|again|continue|visit|to\s+see|see\s+(?:the|my))(?!\p{L})/iu,
  RAUM = /(?:^|\s)(?:\p{L}*raum\p{L}*|\p{L}*räume\p{L}*|rooms?|tür|door)(?!\p{L})/iu;
export const kreiseIn = (satz) => Object.keys(KREISE).filter((k) => KREISE[k].r.test(String(satz ?? '')));
// `bau` = the rest of the program already understands this sentence as something to build (an app, a forest)
export function anliegen(satz, { bau = false } = {}) {
  const s = String(satz ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  if (s.length < 4 || s.length > 300) return null;
  if (LETZTER.test(s)) return { was: 'last', kreise: [] };
  if (BAUT.test(s) || ANDICH.test(s)) return null;
  const kreise = kreiseIn(s),
    zurueck = ZURUECK.test(s),
    raum = RAUM.test(s);
  if (bau && !raum && !zurueck) return null;
  if (!BRAUCHT.test(s) && !(ZEIT.test(s) && kreise.length) && !zurueck) return null;
  return {
    was: 'need',
    kreise,
    /* a need of his even when no room fits: then a new one is offered. Everything else without a room goes on as a wish for something to be created */ offen:
      kreise.length > 0 || raum || MUSS.test(s),
  };
}

// ---- comparing words. German puts words together, English does not, and both change their endings: so a shared beginning or a word inside another counts
const LEER = new Set(
  (
    'ich mir mich mein meine meinen meiner meinem wir uns unser unsere der die das den dem des ein eine einen einem einer und oder aber auch noch mal bitte jetzt heute morgen gerade eben hier also dann doch schon sehr ganz etwas was wie wo wer wann warum für mit von vom zum zur zu in im an am auf aus bei über unter nach vor um es ist sind war waren bin bist hat habe haben hatte will wollen möchte möchten muss müssen soll sollen kann können darf brauche brauchen brauch mache machen mach tun gehen geh geht komm kommen wieder weiter zurück raum räume zimmer tür neuen neuer neues nicht kein keine einfach endlich drei zwei wochen woche tage tag stunde stunden abend sonntag montag dienstag mittwoch donnerstag freitag samstag lernen verstehen arbeiten ' +
    'the a an and here or but my me we our you your it is are was were be been have has had want wants need needs would like can could should must let lets please now today tomorrow tonight for with from of to in on at by about into over some something what how where when why who room rooms door new again back go get take do does make made thing things learn understand study work think week weeks day days hour evening sunday monday'
  ).split(' '),
);
export const wortliste = (t) => [
  ...new Set(
    String(t ?? '')
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w.length > 2 && !LEER.has(w)),
  ),
];
const glatt = (w) => w.replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss');
export function gleich(a, b) {
  a = glatt(a);
  b = glatt(b);
  if (a === b) return true;
  const [k, l] = a.length < b.length ? [a, b] : [b, a];
  if (k.length >= 5 && l.includes(k)) return true;
  if (k.length < 5) return k.length >= 4 && l.startsWith(k) && l.length - k.length <= 2;
  let n = 0;
  while (n < k.length && k[n] === l[n]) n++;
  return n >= Math.max(5, Math.ceil(k.length * 0.75));
}
const treffer = (woerter, text) => {
  const l = wortliste(text);
  return woerter.filter((w) => l.some((x) => gleich(w, x))).length;
};

// rooms: [{ id, type, title, purpose, worte (sources, topic, points), gesagt (what he said there), opened, hidden, guest }]. Never one from the bin
export const SCHWELLE = 3;
export function passt(satz, rooms, now = Date.now()) {
  const a = kreiseIn(satz),
    w = wortliste(satz).filter((x) => !a.some((k) => KREISE[k].r.test(x))),
    l = [];
  for (const r of rooms) {
    const wort =
      4 * Math.min(2, treffer(w, r.title)) +
      3 * Math.min(2, treffer(w, r.purpose)) +
      3 * Math.min(2, treffer(w, r.worte)) +
      Math.min(2, treffer(w, r.gesagt));
    let art = 0;
    for (const k of a) {
      const K = KREISE[k];
      if (K.t.includes(r.type)) art = Math.max(art, 4);
      else if (K.and?.includes(r.type)) art = Math.max(art, 3);
      else if ((K.p ?? K.r).test(r.title ?? '')) art = Math.max(art, 4);
      else if ((K.p ?? K.r).test(r.purpose ?? '')) art = Math.max(art, 3);
    }
    const score = wort + art;
    if (score < SCHWELLE) continue;
    const alter = Math.max(0, now - (Date.parse(r.opened) || 0)) / 864e5;
    l.push({
      id: r.id,
      score: +(
        score +
        0.9 / (1 + alter) /* of two that fit equally well the one he used last */ -
        (r.hidden ? 1 : 0) -
        (r.guest ? 0.5 : 0)
      ).toFixed(3),
      why: wort >= 3 ? 'words' : 'kind',
    });
  }
  l.sort((x, y) => y.score - x.score);
  /* what only just fits does not stand beside what fits well */ return {
    rooms: l.filter((x) => x.score >= l[0].score * 0.5).slice(0, 3),
    kreise: a,
  };
}
// what to offer when there is none: a room that comes with the program and is made for this, otherwise an empty one that grows from his sentence
export const vorschlag = (kreise) => kreise.map((k) => KREISE[k].v).find(Boolean) ?? null;
