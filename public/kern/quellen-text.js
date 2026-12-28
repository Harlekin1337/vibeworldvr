// Text of a source, as pure functions: runs in the reader (a worker of the browser), in the room, in the server and in the tests. No page, no files, no PDF library in here.
//   bloecke(items, breite, hoehe)   the loose pieces of text of one PDF page → paragraphs in reading order, [{ text, box: [x, y, w, h] }], box in shares of the page, y from the top
//   setze(text, miss, mass)         plain text or simple Markdown → pages of lines with their paragraphs, for the same kind of page
//   tabelle(text)                   the first lines of a table as cells
//   finde(bloecke, zitat)           which paragraph holds these words → index or -1. It decides whether a statement about a source is really in it
//   alsText(titel, seiten)          everything as one text with a mark before every page, for an AI
const eben = (s) =>
  String(s ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/(\p{L})-\s+(?=\p{Ll})/gu, '$1')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

export function bloecke(items, breite, hoehe) {
  const z = [];
  for (const i of items) {
    const s = i.str;
    if (!s || !s.trim()) continue;
    const [a, b, , , x, y] = i.transform,
      h = i.height || Math.hypot(i.transform[2], i.transform[3]) || 8;
    if (Math.abs(b) > Math.abs(a) * 0.3) continue;
    /* turned text at the edge is no paragraph */ z.push({ s, x, y: hoehe - y - h, w: i.width, h });
  }
  if (!z.length) return [];
  // pieces that stand on one line and touch each other, or are only a word gap apart, are one run; a wider gap is the space between two columns
  const reihen = [];
  for (const p of z) {
    const r = reihen.findLast(
      (r) =>
        Math.abs(r.y + r.h - p.y - p.h) < Math.max(2, 0.45 * Math.min(r.h, p.h)) &&
        p.x > r.x - 1 &&
        p.x - (r.x + r.w) < 1.4 * Math.max(r.h, p.h) &&
        p.x - (r.x + r.w) > -0.5 * r.h - 2,
    );
    if (r) {
      const luecke = p.x - (r.x + r.w);
      r.s += (luecke > 0.12 * p.h && !/\s$/.test(r.s) && !/^\s/.test(p.s) ? ' ' : '') + p.s;
      const u = Math.max(r.y + r.h, p.y + p.h);
      r.y = Math.min(r.y, p.y);
      r.h = u - r.y;
      r.w = Math.max(r.x + r.w, p.x + p.w) - r.x;
      r.g = Math.max(r.g, p.h);
    } else reihen.push({ ...p, g: p.h });
  }
  // runs below each other with the same size and a common edge are one paragraph
  const l = [];
  for (const r of reihen) {
    let b = null;
    for (const q of l) {
      const u = q.letzte,
        ab = r.y - (u.y + u.h);
      if (
        ab > -0.4 * r.g &&
        ab < 0.75 * Math.max(r.g, u.g) &&
        Math.abs(r.g - q.g) < 0.18 * q.g &&
        Math.min(r.x + r.w, q.x + q.w) - Math.max(r.x, q.x) > 0.5 * Math.min(r.w, q.w)
      ) {
        b = q;
        break;
      }
    }
    // a new paragraph begins with an indented line, or after a short line that ended a sentence
    if (
      b &&
      b.zeilen > 1 &&
      ((r.x - b.x > 0.8 * r.g && b.letzte.x - b.x < 0.4 * r.g && r.x - b.x < 4 * r.g) ||
        (b.letzte.w < 0.72 * b.w && /[.!?:]["”“)]?\s*$/.test(b.letzte.s)))
    )
      b = null;
    if (!b) {
      l.push({ text: r.s.trim(), x: r.x, y: r.y, w: r.w, h: r.h, g: r.g, zeilen: 1, letzte: r });
      continue;
    }
    b.text = /\p{L}-$/u.test(b.text) && /^\p{Ll}/u.test(r.s.trim()) ? b.text.slice(0, -1) + r.s.trim() : b.text + ' ' + r.s.trim();
    const re = Math.max(b.x + b.w, r.x + r.w),
      un = Math.max(b.y + b.h, r.y + r.h);
    b.x = Math.min(b.x, r.x);
    b.y = Math.min(b.y, r.y);
    b.w = re - b.x;
    b.h = un - b.y;
    b.zeilen++;
    b.letzte = r;
  }
  return l
    .map((b) => ({
      text: b.text.replace(/\s+/g, ' '),
      box: [b.x / breite, b.y / hoehe, b.w / breite, b.h / hoehe].map((v) => +Math.max(0, Math.min(1, v)).toFixed(4)),
    }))
    .filter((b) => b.text.length > 1);
}

// `miss(text, size, bold)` gives the width. Units are points on a page of 420 x 594, so that the letters come out large
export const SEITE = { b: 420, h: 594, rand: 40, unten: 44 };
export function setze(text, miss, { b, h, rand, unten } = SEITE) {
  const teile = [];
  let absatz = [];
  const fertig = () => {
    if (absatz.length) teile.push({ art: 'text', t: absatz.join(' ') });
    absatz = [];
  };
  for (const roh of String(text)
    .replace(/\r\n?/g, '\n')
    .replace(/^\uFEFF/, '')
    .split('\n')) {
    const z = roh.trim(),
      k = /^(#{1,4})\s+(.+)/.exec(z),
      p = /^(?:[-*•]|\d{1,3}[.)])\s+(.+)/.exec(z);
    if (!z || /^[-*_=]{3,}$/.test(z)) fertig();
    else if (k) {
      fertig();
      teile.push({ art: 'kopf', stufe: k[1].length, t: k[2] });
    } else if (p) {
      fertig();
      teile.push({ art: 'punkt', t: p[1], vor: /^\d/.test(z) ? z.match(/^\d+/)[0] + '.' : '•' });
    } else absatz.push(z.replace(/^>\s?/, ''));
  }
  fertig();
  const rein = (t) =>
      t
        .replace(/!?\[([^\]]*)\]\(([^)]*)\)/g, '$1')
        .replace(/(\*\*|__|`)(.+?)\1/g, '$2')
        .replace(/(^|\s)[*_](\S.*?\S)[*_](?=\s|[.,;:!?)]|$)/g, '$1$2'),
    seiten = [{ zeilen: [], bloecke: [] }];
  let y = rand;
  const platz = (n) => {
    if (y + n <= h - unten) return;
    seiten.push({ zeilen: [], bloecke: [] });
    y = rand;
  };
  for (const p of teile) {
    const g = p.art === 'kopf' ? [21, 16.5, 14, 13][p.stufe - 1] : 12.6,
      hoch = g * 1.46,
      dick = p.art === 'kopf',
      x = p.art === 'punkt' ? rand + 16 : rand,
      max = b - rand - x,
      worte = rein(p.t).split(/\s+/);
    if (y > rand) y += dick ? g * 0.9 : p.art === 'punkt' ? 3 : 8;
    const l = [];
    let z = '';
    for (let w of worte) {
      while (miss(w, g, dick) > max && w.length > 8) {
        const n = Math.max(6, Math.floor((w.length * max) / miss(w, g, dick)) - 1);
        if (z) {
          l.push(z);
          z = '';
        }
        l.push(w.slice(0, n));
        w = w.slice(n);
      }
      const n = z ? z + ' ' + w : w;
      if (z && miss(n, g, dick) > max) {
        l.push(z);
        z = w;
      } else z = n;
    }
    if (z) l.push(z);
    if (dick) platz(hoch * l.length + 30);
    let bl = null;
    l.forEach((s, i) => {
      const vorher = seiten.length;
      platz(hoch);
      const se = seiten.at(-1);
      if (!bl || seiten.length !== vorher) {
        bl = { zl: [], x, y, h: 0 };
        se.bloecke.push(bl);
      }
      if (!i && p.vor) se.zeilen.push({ s: p.vor, x: rand + 2, y, g, dick });
      se.zeilen.push({ s, x, y, g, dick });
      bl.zl.push(s);
      y += hoch;
      bl.h = y - bl.y;
    });
  }
  return seiten.map((s) => ({
    zeilen: s.zeilen,
    bloecke: s.bloecke.map((k) => ({
      text: k.zl.join(' '),
      box: [k.x / b, k.y / h, (b - rand - k.x) / b, k.h / h].map((v) => +v.toFixed(4)),
    })),
  }));
}

export function tabelle(text, zeilen = 24) {
  const l = String(text)
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((z) => z.trim())
    .slice(0, zeilen);
  if (!l.length) return [];
  const t = [';', '\t', ','].map((c) => [c, l[0].split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  return l.map((z) => {
    const aus = [];
    let s = '',
      q = false;
    for (let i = 0; i < z.length; i++) {
      const c = z[i];
      if (c === '"') {
        if (q && z[i + 1] === '"') {
          s += '"';
          i++;
        } else q = !q;
      } else if (c === t && !q) {
        aus.push(s.trim());
        s = '';
      } else s += c;
    }
    aus.push(s.trim());
    return aus.slice(0, 7);
  });
}

// the words must really stand there: whole, or cut at "…". Hyphens, line ends, quotation marks and capitals do not count
export function finde(l, zitat) {
  const teile = String(zitat ?? '')
    .split(/…|\.\.\.|\[[^\]]*\]/)
    .map(eben)
    .filter((t) => t.length > 2);
  if (!teile.length || teile.join(' ').length < 8) return -1;
  const t = l.map((b) => ' ' + eben(b.text) + ' ');
  const ganz = t.findIndex((x) => teile.every((z) => x.includes(' ' + z + ' ')));
  if (ganz >= 0) return ganz;
  for (let i = 0; i + 1 < t.length; i++) {
    const x = ' ' + eben(l[i].text + ' ' + l[i + 1].text) + ' ';
    if (teile.every((z) => x.includes(' ' + z + ' '))) return i;
  }
  return -1;
}

export const alsText = (titel, seiten) =>
  `${titel}\n` + seiten.map((s, i) => `\n--- ${i + 1} ---\n${s.map((b) => b.text).join('\n\n')}\n`).join('');
export const ausText = (t) =>
  String(t)
    .split(/\n--- \d+ ---\n/)
    .slice(1)
    .map((s) =>
      s
        .split(/\n\n+/)
        .map((x) => ({ text: x.trim() }))
        .filter((x) => x.text),
    );
