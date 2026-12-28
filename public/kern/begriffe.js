// What stands in the sources, made visible without any AI: terms that belong together, times, quantities. Pure functions, run in the server and in the tests.
// Nothing here is invented: every node and every connection carries a passage that stands word for word in a source, and the room opens it there.
//   lies(quellen, de)      quellen: [{ id, title, pages: [[{ text }]] }]  →  { net: { nodes, links }, path: { nodes }, scale: { nodes, unit } }
//   waehle(formen, land)   which form fits, and why in one sentence → { form, why } (why is a German key like every text of the room)
//   ordne(form, bild)      where every node stands → [[x, y, z]], metres around the middle
export const FORMEN = ['net', 'path', 'scale', 'landscape'],
  VIELE = 16;
const menge = (s) => new Set(s.split(' '));
const LEER = {
  de: menge(
    'aber alle allem allen aller alles als also am an andere anderen anderer anderes auch auf aus bei beim bereits bin bis bisher da dabei dadurch dafür dagegen daher damit danach dann daran darauf daraus darin darüber darum das dass davon dazu dem den denen denn der deren des deshalb dessen die dies diese diesem diesen dieser dieses doch dort du durch ein eine einem einen einer eines einige einigen er es etwa etwas euch für gegen gibt hat hatte hatten hier hin hinter ich ihm ihn ihnen ihr ihre ihrem ihren ihrer im in indem ins ist ja jede jedem jeden jeder jedes jedoch jene kann kannst kein keine keinen können könnte lassen lege machen man manche mehr mein mit muss müssen nach nicht nichts noch nun nur ob oben oder ohne schon sehr sei sein seine seinem seinen seiner seit sich sie sind so sogar solche soll sollte sondern sonst sowie statt über um und uns unter vom von vor während war waren warum was weil weiter welche wenn wer werden wie wieder will wir wird wo worauf wurde wurden zu zum zur zwar zwei drei vier fünf zwischen beide beiden viel viele vielen wenig direkt etwa rund knapp fast heute meist oft erst direkte diejenigen',
  ),
  en: menge(
    'a about above after again against all also although am an and any are around as at be because been before being below between both but by can cannot could did do does doing down during each either else enough even ever every few for from further had has have having he her here hers him his how however i if in instead into is it its itself just least less like made make many may me might more most much must my near never no nor not now of off often on once one only or other others our out over own per perhaps quite rather same say see seem she should show shown shows since so some still such than that the their them then there therefore these they this those three through thus to together too toward two under until up upon us use used uses using very via was we well were what when where whether which while who whom whose why will with within without would yet you your first second new called known found given',
  ),
};
// words that say nothing about the subject, because they stand in every text
const BLASS = {
  de: menge(
    'west ost nord süd westen osten norden süden jahrhundert jahrhunderts jahrzehnt jahrtausend schritt schritte schritten feld felder feldern raster schnitt abschnitt richtung stelle stellen seite seiten jahr jahre jahren beispiel teil seite ende anfang zeit zusammenfassung abbildung tabelle quelle quellen ergebnis ergebnisse studie studien text frage fragen art fall fälle grund menschen dinge ding stelle weise angaben angabe autor autoren kapitel abschnitt prozent meter kilometer grad tage tag uhr stunden minuten millionen milliarden million milliarde zahl zahlen reihe original originale daten datei fachleute worte wort januar februar märz april mai juni juli august september oktober november dezember',
  ),
  en: menge(
    'west east north south northern southern western eastern century step steps field grid section cut year years example part page end beginning time summary abstract figure table source sources result results study studies text question questions case cases reason people thing things place author authors chapter section percent meter meters metre metres kilometer kilometers degree degrees day days hour hours minute minutes million millions billion number numbers data file words word paper papers analysis significant effect effects january february march april june july august september october november december based different important including possible several large small high higher low lower great good long short',
  ),
};
const VERBEN = menge(
  'become becomes became come comes came give gives gave take takes took keep keeps kept help helps need needs grow grows grew move moves moved change changes changed begin begins began lead leads led remain remains happen happens measure measured increase increased decrease decreased suggest suggests allow allows compared reported observed estimated expected means mean lies lie live lives rises rise falls fall fell reach reaches turn turns turned form forms formed carry carries carried shape shapes shaped works work worked',
);
export const istDeutsch = (t) => {
  let a = 0,
    b = 0;
  for (const w of String(t)
    .slice(0, 20000)
    .toLowerCase()
    .match(/\p{L}+/gu) ?? []) {
    if (LEER.de.has(w)) a++;
    if (LEER.en.has(w)) b++;
  }
  return a >= b;
};

// ---- sentences, each one exactly as it stands in the paragraph
const KURZ = /(?:^|[\s(])(?:\p{L}|\d{1,2}|ca|bzw|vgl|Nr|Dr|Prof|St|etc|al|Fig|Abb|vs|Jh|Chr|Mio|Mrd|evtl|sog|approx|No|Mt)\.$/iu;
export function saetze(text) {
  const aus = [];
  let s = '';
  for (const t of String(text).split(/(?<=[.!?…]["”“»)\]]?)\s+/)) {
    s = s ? s + ' ' + t : t;
    if (KURZ.test(s)) continue;
    aus.push(s);
    s = '';
  }
  if (s) aus.push(s);
  return aus;
}
const VERWEIS = /\bdoi\b|https?:|www\.|\bet al\b|^\s*(?:quellen?|sources?|references|literatur)\s*:/i,
  kurzer = (s, n = 300) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n))),
  eben = (w) => w.toLowerCase().replaceAll('ä', 'a').replaceAll('ö', 'o').replaceAll('ü', 'u').replaceAll('ß', 'ss');
export const stamm = (w, de) => {
  const s = eben(w);
  if (de) {
    const k = s.replace(/(?:ern|em|en|er|es|e|s|n)$/, '');
    return k.length >= 4 ? k : s;
  }
  return s.length < 5
    ? s
    : /ies$/.test(s)
      ? s.slice(0, -3) + 'y'
      : /(?:s|x|ch|sh)es$/.test(s)
        ? s.slice(0, -2)
        : /[^su]s$/.test(s)
          ? s.slice(0, -1)
          : s;
};
const NOMEN = /(?:tion|sion|ment|ness|ity|ism|ist|ance|ence|ship|hood|ure|age|ogy|phy|sis|cy|dom|or|er|al|oma)$/;

// all sentences of all sources with the place they stand at
function alle(quellen) {
  const l = [];
  for (const q of quellen) {
    let platz = 300000;
    for (const [i, s] of q.pages.entries())
      for (const [j, b] of s.entries()) {
        if ((platz -= b.text.length) < 0) break;
        const kopf = b.text.length < 70 && !/[.!?:,;]$/.test(b.text);
        for (const t of saetze(b.text))
          l.push({ t, source: q.id, page: i + 1, block: `${q.id}/${i}/${j}`, kopf, verweis: VERWEIS.test(t) });
      }
  }
  return l;
}
function begriffe(l, de) {
  const mitten = new Set(),
    von = new Map(),
    hell = LEER[de ? 'de' : 'en'],
    blass = BLASS[de ? 'de' : 'en'];
  const zerlegt = l.map((x) =>
    x.verweis
      ? []
      : [...x.t.matchAll(/\p{L}[\p{L}\p{M}\p{N}'’-]*\p{L}/gu)].map((m, i) => ({
          w: m[0],
          i: m.index,
          erst: !i || /[.!?:„“"»(]\s*$/.test(x.t.slice(0, m.index)),
        })),
  );
  for (const z of zerlegt) for (const x of z) if (!x.erst && /^\p{Lu}/u.test(x.w)) mitten.add(eben(x.w));
  const nimm = (k, w, n, satz, gewicht) => {
    let b = von.get(k);
    if (!b) von.set(k, (b = { k, n: 0, g: 0, worte: new Map(), saetze: new Set(), bloecke: new Set(), laenge: n }));
    b.n++;
    b.g += gewicht;
    b.worte.set(w, (b.worte.get(w) ?? 0) + 1);
    b.saetze.add(satz);
    b.bloecke.add(l[satz].block);
  };
  zerlegt.forEach((z, s) => {
    const kopf = l[s].kopf ? 1.8 : 1,
      gut = z.map((x) => {
        const k = x.w.toLowerCase();
        if ((x.w.length < 4 && !/^\p{Lu}{2,}$/u.test(x.w)) || hell.has(k) || blass.has(k)) return false;
        if (de) return /^\p{Lu}/u.test(x.w) && (!x.erst || mitten.has(eben(x.w)));
        return !VERBEN.has(k) && !/(?:ly|ing|ed)$/.test(k) && (NOMEN.test(k) || k.length > 4 || /^\p{Lu}/u.test(x.w));
      });
    z.forEach((x, i) => {
      if (gut[i]) nimm(stamm(x.w, de), x.w, 1, s, kopf * (de || NOMEN.test(x.w.toLowerCase()) || mitten.has(eben(x.w)) ? 1 : 0.7));
      if (gut[i] && gut[i + 1] && /^[ -]$/.test(l[s].t.slice(x.i + x.w.length, z[i + 1].i)))
        nimm(stamm(x.w, de) + ' ' + stamm(z[i + 1].w, de), x.w + ' ' + z[i + 1].w, 2, s, kopf * 1.5);
    });
  });
  for (const [k, b] of von)
    if (b.laenge === 2) {
      if (b.n < 2) {
        von.delete(k);
        continue;
      }
      for (const t of k.split(' ')) {
        const e = von.get(t);
        if (e && e.n <= b.n * 1.34) von.delete(t);
      }
    }
  const aus = [...von.values()]
    .filter((b) => b.n > 1 || (b.g > 1 && b.laenge === 1))
    .map((b) => ({ ...b, wert: Math.pow(b.g, 0.8) * (1 + 0.4 * Math.log2(b.bloecke.size)) * (b.k.length > 6 ? 1.15 : 1) }))
    .sort((a, b) => b.wert - a.wert || (a.k < b.k ? -1 : 1));
  if (aus.length < 7)
    aus.push(
      ...[...von.values()]
        .filter((b) => b.n === 1 && b.g <= 1 && b.k.length > 6)
        .map((b) => ({ ...b, wert: 0.5 }))
        .slice(0, 9 - aus.length),
    );
  return aus.map((b) => {
    const [w] = [...b.worte].sort((x, y) => y[1] - x[1] || x[0].length - y[0].length)[0];
    return { ...b, name: !de && !mitten.has(eben(w)) && [...b.worte.keys()].some((x) => x === x.toLowerCase()) ? w.toLowerCase() : w };
  });
}

function netz(l, de) {
  const top = begriffe(l, de).slice(0, VIELE),
    SAGT = de
      ? /\b(?:ist|sind|heißt|heißen|nennt|nennen|bedeutet|besteht|entsteht|bezeichnet)\b/i
      : /\b(?:is|are|means|called|consists|refers|describes)\b/i,
    mit = new Map();
  top.forEach((b, i) => b.saetze.forEach((s) => mit.set(s, [...(mit.get(s) ?? []), i])));
  const nodes = top.map((b, i) => {
    const s = [...b.saetze]
        .map((s) => ({
          s,
          p:
            (SAGT.test(l[s].t) ? 2.4 : 0) +
            Math.min(3, mit.get(s).length) * 0.7 +
            (l[s].kopf ? -4 : 0) +
            (l[s].t.length > 45 && l[s].t.length < 260 ? 1.2 : 0) -
            s * 1e-4,
        }))
        .sort((a, b) => b.p - a.p)[0].s,
      x = l[s];
    return {
      id: 'n' + i,
      name: b.name,
      weight: +(b.wert / top[0].wert).toFixed(3),
      count: b.n,
      source: x.source,
      page: x.page,
      quote: kurzer(x.t),
    };
  });
  const paar = new Map(),
    zu = (a, b, n, t, x) => {
      const k = a < b ? `${a} ${b}` : `${b} ${a}`,
        p = paar.get(k);
      if (p) {
        p.n += n;
        if (n > p.best) Object.assign(p, { best: n, t, x });
      } else paar.set(k, { a: Math.min(a, b), b: Math.max(a, b), n, best: n, t, x });
    };
  l.forEach((x, s) => {
    const m = mit.get(s) ?? [];
    if (x.kopf) return;
    for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) zu(m[i], m[j], 1, x.t, x);
    const y = l[s + 1];
    if (y && y.block === x.block && !y.verweis)
      for (const a of m)
        for (const b of mit.get(s + 1) ?? []) if (a !== b && x.t.length + y.t.length < 290) zu(a, b, 0.4, `${x.t} ${y.t}`, x);
  });
  const stark = [...paar.values()]
      .filter((p) => p.t.length <= 420)
      .map((p) => ({ ...p, w: p.n / Math.sqrt(top[p.a].n * top[p.b].n) }))
      .sort((a, b) => b.w - a.w || a.a - b.a || a.b - b.b),
    gr = top.map((_, i) => i),
    wurzel = (i) => (gr[i] === i ? i : (gr[i] = wurzel(gr[i]))),
    grad = top.map(() => 0),
    links = [];
  const nimm = (p) => {
    links.push({
      a: 'n' + p.a,
      b: 'n' + p.b,
      weight: +Math.min(1, p.w).toFixed(3),
      source: p.x.source,
      page: p.x.page,
      quote: kurzer(p.t, 420),
    });
    grad[p.a]++;
    grad[p.b]++;
    p.da = true;
  };
  for (const p of stark)
    if (wurzel(p.a) !== wurzel(p.b)) {
      gr[wurzel(p.a)] = wurzel(p.b);
      nimm(p);
    }
  for (const p of stark) if (!p.da && links.length < top.length * 1.35 && grad[p.a] < 5 && grad[p.b] < 5) nimm(p);
  return { nodes, links };
}

// the best name for something that stands in a sentence: the strongest term in it, at best near the place
const nennt = (l, s, liste, ort) => {
  let best = null,
    p0 = -1;
  for (const b of liste)
    if (b.saetze.has(s)) {
      const i = Math.min(
          ...[...b.worte.keys()].map((w) => {
            const i = l[s].t.indexOf(w);
            return i < 0 ? 999 : Math.abs(i - ort);
          }),
        ),
        p = b.wert / (1 + i / 60);
      if (p > p0) {
        p0 = p;
        best = b.name;
      }
    }
  return best;
};
const MONAT =
  '(?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|January|February|March|May|June|July|October|December)';
// a name in a sentence: words with capitals side by side, or one with its number (Voyager 1). It says more about a moment than the subject of the whole text
const eigenname = (t) => {
  let erst = null;
  for (const m of t.matchAll(
    /(?<![\p{L}-])\p{Lu}[\p{L}’'-]+(?:\s+(?:\p{Lu}[\p{L}’'-]+|\d{1,3}(?![\d.])))+|(?<![\p{L}-])\p{Lu}\p{L}+(?:-\p{Lu}\p{L}+)+/gu,
  )) {
    let w = m[0].split(/\s+/);
    while (w.length && (LEER.de.has(w[0].toLowerCase()) || LEER.en.has(w[0].toLowerCase()) || new RegExp('^' + MONAT + '$').test(w[0])))
      w = w.slice(1);
    if (w.length > 2 && /^\d/.test(w.at(-1))) w = w.slice(-2);
    /* „startet die Sowjetunion Sputnik 1“ */ const n = w.join(' ');
    if ((w.length > 1 && !/^\d/.test(n)) || /-/.test(n)) {
      const gut = n.length > 34 ? w.slice(0, 2).join(' ') : n;
      if (/ \d+$/.test(gut)) return gut;
      erst ??= gut;
    }
  }
  return erst;
};
export function zeiten(l, liste) {
  const da = new Map(),
    nimm = (when, label, s, ort) => {
      const k = label.toLowerCase(),
        alt = da.get(k);
      if (alt) return;
      const x = l[s];
      da.set(k, { when, label, name: eigenname(x.t) ?? nennt(l, s, liste, ort) ?? '', source: x.source, page: x.page, quote: kurzer(x.t) });
    };
  l.forEach((x, s) => {
    if (x.verweis || (x.kopf && x.t.length < 12)) return;
    const t = x.t;
    for (const m of t.matchAll(
      /(?<![\d.,–-])(1[0-9]{3}|20[0-9]{2})(?![\d.,]*\d|\s*(?:%|km|m\b|kg|g\b|Meter|Kilometer|Grad|°|Euro|Dollar|Menschen|people|meters|metres|miles|Jahre|years|[A-Z]?Hz|W\b))/g,
    )) {
      const vor = t.slice(0, m.index);
      if (/[(,]\s*$/.test(vor) && /^\s*[),;]/.test(t.slice(m.index + 4))) continue;
      const chr = /^\s*(?:v\.\s?(?:Chr|u)|BC)/.test(t.slice(m.index + 4));
      if (chr) nimm(-m[1], m[0] + (/BC/.test(t.slice(m.index)) ? ' BC' : ' v. Chr.'), s, m.index);
      else nimm(+m[1], m[0], s, m.index);
    }
    for (const m of t.matchAll(
      /\bvor\s+(?:etwa |rund |ungefähr |ca\. |mehr als |fast )?(\d[\d.,]*)\s*(Millionen|Milliarden|Mio\.|Mrd\.)?\s*Jahren\b|\b(?:about |around |some |more than |nearly )?(\d[\d.,]*)\s*(million|billion)?\s*years ago\b/gi,
    )) {
      const n = zahl(m[1] ?? m[3], !!m[1]),
        f = /^milli?ion|^mio/i.test(m[2] ?? m[4] ?? '') ? 1e6 : m[2] || m[4] ? 1e9 : 1;
      if (n * f > 30) nimm(2026 - n * f, m[0].trim(), s, m.index);
    }
    for (const m of t.matchAll(/\b(\d{1,2})\.\s*Jahrhundert\b(\s+v\.)?|\b(\d{1,2})(?:st|nd|rd|th)\s+century\b(\s+BC)?/gi)) {
      const n = +(m[1] ?? m[3]);
      if (n > 0 && n < 22) nimm((m[2] || m[4] ? -1 : 1) * (n * 100 - 50), m[0], s, m.index);
    }
  });
  return [...da.values()].sort((a, b) => a.when - b.when);
}
export const zahl = (s, de = true) => {
  let t = String(s).replace(/[.,]$/, '');
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(t) && de) t = t.replaceAll('.', '').replace(',', '.');
  else if (/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(t)) t = t.replaceAll(',', '');
  else t = t.replace(',', '.');
  return Number(t);
};
// what can be laid on one ruler: factor to the first unit of its kind
const MASSE = {
  length: [
    'm',
    {
      nm: 1e-9,
      µm: 1e-6,
      μm: 1e-6,
      mikrometer: 1e-6,
      nanometer: 1e-9,
      nanometers: 1e-9,
      mm: 1e-3,
      millimeter: 1e-3,
      cm: 0.01,
      zentimeter: 0.01,
      centimeters: 0.01,
      m: 1,
      meter: 1,
      metern: 1,
      meters: 1,
      metres: 1,
      km: 1e3,
      kilometer: 1e3,
      kilometern: 1e3,
      kilometers: 1e3,
      kilometres: 1e3,
      lichtjahre: 9.46e15,
      lichtjahren: 9.46e15,
      'light-years': 9.46e15,
    },
  ],
  mass: [
    'kg',
    { mg: 1e-6, g: 1e-3, gramm: 1e-3, grams: 1e-3, kg: 1, kilogramm: 1, kilograms: 1, t: 1e3, tonnen: 1e3, tons: 1e3, tonnes: 1e3 },
  ],
  span: [
    's',
    {
      ms: 1e-3,
      millisekunden: 1e-3,
      milliseconds: 1e-3,
      sekunden: 1,
      seconds: 1,
      minuten: 60,
      minutes: 60,
      stunden: 3600,
      hours: 3600,
      tage: 86400,
      tagen: 86400,
      days: 86400,
      wochen: 604800,
      weeks: 604800,
      monate: 2.63e6,
      monaten: 2.63e6,
      months: 2.63e6,
      jahre: 3.156e7,
      jahren: 3.156e7,
      years: 3.156e7,
    },
  ],
  share: ['%', { '%': 1, prozent: 1, percent: 1 }],
  warmth: ['°C', { '°c': 1 }],
  energy: ['Wh', { wh: 1, kwh: 1e3, mwh: 1e6, gwh: 1e9, twh: 1e12 }],
};
const EINHEIT = new Map(Object.entries(MASSE).flatMap(([art, [, e]]) => Object.entries(e).map(([k, f]) => [k, [art, f]]))),
  MASS = new RegExp(
    String.raw`(?<![\d.,\p{L}])(\d[\d.,]*)(\s*(?:Millionen|Milliarden|Mio\.|Mrd\.|million|billion))?\s*(${[...EINHEIT.keys()].sort((a, b) => b.length - a.length).join('|')})(?![\p{L}\d²³/])`,
    'giu',
  );
export function groessen(l, liste, de) {
  const nach = {};
  l.forEach((x, s) => {
    if (x.verweis) return;
    for (const m of x.t.matchAll(MASS)) {
      if (/^[a-zµμ]$/i.test(m[3]) && m[3] !== m[3].toLowerCase()) continue;
      const [art, f] = EINHEIT.get(m[3].toLowerCase()),
        n = zahl(m[1], de) * f * (/mill?ion|mio/i.test(m[2] ?? '') ? 1e6 : m[2] ? 1e9 : 1);
      if (!(n > 0) || (art === 'span' && /\b(?:vor|ago)\b/i.test(x.t.slice(Math.max(0, m.index - 25), m.index + m[0].length + 6))))
        continue;
      const g = (nach[art] ??= []),
        label = m[0].trim(),
        name = nennt(l, s, liste, m.index) ?? '';
      if (g.some((y) => y.label === label && y.name === name)) continue;
      g.push({ value: n, label, name, source: x.source, page: x.page, quote: kurzer(x.t) });
    }
  });
  const best = Object.entries(nach)
    .map(([art, g]) => [art, g, Math.log10(Math.max(...g.map((x) => x.value)) / Math.min(...g.map((x) => x.value)))])
    .filter(([, g]) => g.length > 3)
    .sort((a, b) => b[1].length * (1 + b[2]) - a[1].length * (1 + a[2]))[0];
  return best
    ? { nodes: best[1].sort((a, b) => a.value - b.value), unit: MASSE[best[0]][0], span: best[2] }
    : { nodes: [], unit: '', span: 0 };
}
// at most n of a sorted row, spread over the whole of it; the ones with a name first
const duenne = (l, n) => {
  while (l.length > n) {
    let k = 1,
      p0 = 1e9;
    for (let i = 1; i < l.length - 1; i++) {
      const p =
        (l[i].name ? 1 : 0) +
        Math.min(
          1,
          (Math.abs((l[i + 1].when ?? Math.log(l[i + 1].value)) - (l[i - 1].when ?? Math.log(l[i - 1].value))) /
            Math.max(1e-9, Math.abs((l.at(-1).when ?? Math.log(l.at(-1).value)) - (l[0].when ?? Math.log(l[0].value))))) *
            4,
        );
      if (p < p0) {
        p0 = p;
        k = i;
      }
    }
    l = l.filter((_, i) => i !== k);
  }
  return l;
};
const anfang = (t) => {
  const k = t
    .replace(/^[\s,.;:–-]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
  return k.length < 30 ? k : k.slice(0, k.lastIndexOf(' ', 28)) + ' …';
};
export function lies(quellen, de = istDeutsch(quellen.map((q) => q.pages[0]?.map((b) => b.text).join(' ') ?? '').join(' '))) {
  const l = alle(quellen),
    liste = begriffe(l, de),
    z = zeiten(l, liste),
    g = groessen(l, liste, de),
    nr = (n, i) => ({ id: 'n' + i, weight: 0.6, ...n, name: n.name || anfang(n.quote.replace(n.label, ' ')) });
  return {
    sentences: l.filter((x) => !x.verweis && !x.kopf).length,
    net: netz(l, de),
    path: { nodes: duenne(z, VIELE).map(nr), n: z.length },
    scale: { nodes: duenne(g.nodes, 12).map(nr), n: g.nodes.length, unit: g.unit, span: g.span },
  };
}

export const geht = (f, k) =>
  k === 'net' ? f.net.nodes.length > 2 : k === 'path' ? f.path.nodes.length > 3 : k === 'scale' ? f.scale.nodes.length > 3 : false;
export function waehle(f, land = null) {
  const viel = Math.max(6, f.sentences * 0.22);
  if (land === 'result') return { form: 'landscape', why: 'Hier gibt es schon eine Landschaft, deshalb steht sie vorn.' };
  if (land === 'table' && !geht(f, 'net'))
    return { form: 'landscape', why: 'Die Quelle ist eine Tabelle, deshalb werden ihre Zahlen zu Hügeln.' };
  if (geht(f, 'path') && f.path.n >= viel)
    return { form: 'path', why: 'In den Quellen stehen viele Zeitangaben, deshalb liegen sie an einem Zeitweg.' };
  if (geht(f, 'scale') && f.scale.n >= viel && f.scale.span >= 2)
    return { form: 'scale', why: 'In den Quellen stehen viele Größen, deshalb liegen sie an einem Maßstab.' };
  return geht(f, 'net') ? { form: 'net', why: 'Verbunden ist, was in den Quellen zusammen in einem Satz steht.' } : { form: null, why: '' };
}

// ---- where things stand. The same input always gives the same picture, so that a topic is recognised again
export const breite = (n) => Math.min(0.92, 0.1 + 0.034 * Math.max(...umbruch(n.name).map((z) => z.length))),
  umbruch = (t, max = 20) => {
    const w = String(t).split(' '),
      z = [''];
    for (const x of w) {
      if (z.at(-1) && (z.at(-1) + ' ' + x).length > max) z.push(x);
      else z[z.length - 1] += (z.at(-1) ? ' ' : '') + x;
    }
    return z.slice(0, 2);
  };
export function ordne(form, bild, B = 1.45, H = 0.56) {
  const n = bild.nodes.length;
  if (!n) return [];
  const zufall = (i) => {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  if (form === 'path')
    return bild.nodes.map((_, i) => {
      const t = n < 2 ? 0.5 : i / (n - 1);
      return [
        (t * 2 - 1) * B,
        (n > 10 ? [0.36, 0.02, -0.32][i % 3] : i % 2 ? -0.3 : 0.24) + (n > 10 ? 0.06 : 0.1) * Math.sin(t * 5),
        -0.42 * Math.pow(t * 2 - 1, 2) * -1,
      ];
    });
  if (form === 'scale') {
    const a = Math.log(bild.nodes[0].value),
      b = Math.log(bild.nodes.at(-1).value),
      x = bild.nodes.map((k, i) => {
        const t = b > a ? (Math.log(k.value) - a) / (b - a) : 0.5;
        return (t * 0.55 + (n < 2 ? 0.5 : i / (n - 1)) * 0.45) * 2 - 1;
      });
    return x.map((v, i) => [v * B, [-0.34, 0.1, 0.4][i % 3] * 0.9, 0.42 * v * v]);
  }
  const nr = new Map(bild.nodes.map((k, i) => [k.id, i])),
    p = bild.nodes.map((k, i) => {
      const w = i * 2.39996,
        r = Math.sqrt(i / n);
      return [Math.cos(w) * r * B, Math.sin(w) * r * H];
    }),
    b = bild.nodes.map(breite),
    e = (bild.links ?? []).map((l) => [nr.get(l.a), nr.get(l.b), l.weight ?? 0.5]).filter((x) => x[0] !== undefined && x[1] !== undefined);
  for (let r = 0; r < 420; r++) {
    const k = 1 - r / 420,
      v = p.map(() => [0, 0]);
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        let dx = p[i][0] - p[j][0],
          dy = (p[i][1] - p[j][1]) * 2.1;
        const d = Math.max(0.02, dx * dx + dy * dy),
          f = 0.016 / d;
        v[i][0] += dx * f;
        v[j][0] -= dx * f;
        v[i][1] += dy * f * 0.5;
        v[j][1] -= dy * f * 0.5;
      }
    for (const [i, j, w] of e) {
      const dx = p[j][0] - p[i][0],
        dy = p[j][1] - p[i][1],
        d = Math.hypot(dx, dy) || 0.01,
        f = (d - 0.42) * (0.25 + 0.3 * w);
      v[i][0] += (dx / d) * f;
      v[i][1] += (dy / d) * f;
      v[j][0] -= (dx / d) * f;
      v[j][1] -= (dy / d) * f;
    }
    for (let i = 0; i < n; i++) {
      p[i][0] += Math.max(-0.08, Math.min(0.08, v[i][0] * 0.22)) * (0.25 + k) - p[i][0] * 0.012;
      p[i][1] += Math.max(-0.08, Math.min(0.08, v[i][1] * 0.22)) * (0.25 + k) - p[i][1] * 0.02;
    }
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const ux = (b[i] + b[j]) / 2 + 0.05 - Math.abs(p[i][0] - p[j][0]),
          uy = 0.205 - Math.abs(p[i][1] - p[j][1]);
        if (ux > 0 && uy > 0) {
          if (ux * 0.45 < uy) {
            const s = Math.sign(p[i][0] - p[j][0] || zufall(i) - 0.5) * ux * 0.5;
            p[i][0] += s;
            p[j][0] -= s;
          } else {
            const s = Math.sign(p[i][1] - p[j][1] || zufall(j) - 0.5) * uy * 0.5;
            p[i][1] += s;
            p[j][1] -= s;
          }
        }
      }
    for (let i = 0; i < n; i++) {
      p[i][0] = Math.max(-B, Math.min(B, p[i][0]));
      p[i][1] = Math.max(-H, Math.min(H, p[i][1]));
    }
  }
  return p.map(([x, y], i) => [x, y, 0.16 * (x / B) ** 2 + (zufall(i + 3) - 0.5) * 0.22]);
}
