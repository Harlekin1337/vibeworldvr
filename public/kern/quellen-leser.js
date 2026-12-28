// The reader: opens the sources of a study room and draws their pages, in a thread of its own, so that the picture in the headset never waits for a page.
//   { tu: 'oeffne', id, url, art, titel }   → { was: 'offen', id, seiten, masse } and, page by page, { was: 'text', id, seite, bloecke, bilder }, at the end { was: 'gelesen', id }
//   { tu: 'seite', id, seite, breit }       → strips of the page as pictures { was: 'streifen', id, seite, breit, hoch, y, bild }, from the top, the last one with `ende`
//   { tu: 'zu', id }                        everything goes wrong with { was: 'fehler', id, grund: 'schloss' | 'kaputt' | 'weg' }
// PDFs are read by pdf.js (Mozilla, Apache-2.0). It draws in here and takes the file apart in a second thread; scripts inside a PDF are never carried out.
import { bloecke, setze, tabelle, SEITE } from './quellen-text.js';
const HAUS = new URL('../vendor/pdfjs/', import.meta.url).href,
  STREIFEN = 256,
  HOECHST = 400,
  SCHRIFT = '"Segoe UI", system-ui, sans-serif';
let pdf = null;
const da = new Map(),
  melde = (d, l = []) => postMessage(d, l);
class Leinwand {
  create(b, h) {
    const canvas = new OffscreenCanvas(Math.max(1, Math.ceil(b)), Math.max(1, Math.ceil(h)));
    return { canvas, context: canvas.getContext('2d') };
  }
  reset(c, b, h) {
    c.canvas.width = Math.max(1, Math.ceil(b));
    c.canvas.height = Math.max(1, Math.ceil(h));
  }
  destroy(c) {
    if (c.canvas) c.canvas.width = c.canvas.height = 0;
    c.canvas = c.context = null;
  }
  getNoAlphaContext(canvas) {
    return canvas.getContext('2d', { alpha: false });
  }
}
class Filter {
  addFilter() {
    return 'none';
  }
  addHCMFilter() {
    return 'none';
  }
  addAlphaFilter() {
    return 'none';
  }
  addLuminosityFilter() {
    return 'none';
  }
  addKnockoutFilter() {
    return 'none';
  }
  addHighlightHCMFilter() {
    return 'none';
  }
  addSelectionHCMFilter() {
    return 'none';
  }
  addSelectionFilter() {
    return 'none';
  }
  createSelectionStyle() {
    return null;
  }
  destroy() {}
}
const holPdf = () =>
  (pdf ??= import(HAUS + 'pdf.min.mjs').then((P) => {
    P.GlobalWorkerOptions.workerPort = new Worker(HAUS + 'pdf.worker.min.mjs', { type: 'module' });
    return P;
  }));
const miss = (() => {
  const g = new OffscreenCanvas(8, 8).getContext('2d');
  return (t, n, dick) => {
    g.font = `${dick ? 600 : 400} ${n}px ${SCHRIFT}`;
    return g.measureText(t).width;
  };
})();

// where pictures stand on a PDF page: they keep their own colours, only writing and lines become light. A picture that fills the page is a scan, there the writing is the picture
async function bilderVon(P, seite, v) {
  const o = await seite.getOperatorList(),
    O = P.OPS,
    stapel = [],
    aus = [];
  let m = [...v.transform];
  const mal = (a, b) => [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ];
  o.fnArray.forEach((f, i) => {
    const a = o.argsArray[i];
    if (f === O.save) stapel.push(m);
    else if (f === O.restore) m = stapel.pop() ?? m;
    else if (f === O.transform) m = mal(m, a);
    else if (f === O.paintFormXObjectBegin) {
      stapel.push(m);
      if (a?.[0]) m = mal(m, a[0]);
    } else if (f === O.paintFormXObjectEnd) m = stapel.pop() ?? m;
    else if (f === O.paintImageXObject || f === O.paintInlineImageXObject || f === O.paintJpegXObject) {
      const x = [m[4], m[4] + m[0], m[4] + m[2], m[4] + m[0] + m[2]],
        y = [m[5], m[5] + m[1], m[5] + m[3], m[5] + m[1] + m[3]],
        b = [
          Math.min(...x) / v.width,
          Math.min(...y) / v.height,
          (Math.max(...x) - Math.min(...x)) / v.width,
          (Math.max(...y) - Math.min(...y)) / v.height,
        ].map((q) => +q.toFixed(4));
      if (b.every(Number.isFinite) && b[2] * b[3] > 0.004) aus.push(b);
    }
  });
  return aus.some((b) => b[2] * b[3] > 0.8) ? [] : aus.sort((a, b) => b[2] * b[3] - a[2] * a[3]).slice(0, 6);
}

const ARTEN = {
  async pdf(id, antwort, q) {
    const P = await holPdf();
    const last = P.getDocument({
        data: new Uint8Array(await antwort.arrayBuffer()),
        CanvasFactory: Leinwand,
        FilterFactory: Filter,
        ownerDocument: { fonts: self.fonts, createElement: () => new OffscreenCanvas(1, 1) },
        disableFontFace: true,
        useSystemFonts: false,
        useWorkerFetch: true,
        disableWorkerRendering: true,
        isEvalSupported: false,
        enableXfa: false,
        stopAtErrors: false,
        verbosity: 0,
        standardFontDataUrl: HAUS + 'standard_fonts/',
        cMapUrl: HAUS + 'cmaps/',
        cMapPacked: true,
        wasmUrl: HAUS + 'wasm/',
      }),
      d = await last.promise;
    q.weg = () => last.destroy();
    q.seiten = Math.min(d.numPages, HOECHST);
    const erste = (await d.getPage(1)).getViewport({ scale: 1 });
    q.masse = [erste.width, erste.height];
    q.text = async (n) => {
      const s = await d.getPage(n),
        v = s.getViewport({ scale: 1 }),
        t = await s.getTextContent();
      return {
        bloecke: bloecke(v.rotation ? [] : t.items, v.width, v.height),
        bilder: await bilderVon(P, s, v).catch(() => []),
        mass: [v.width, v.height],
      };
    };
    q.male = async (n, breit) => {
      const s = await d.getPage(n),
        v0 = s.getViewport({ scale: 1 }),
        v = s.getViewport({ scale: breit / v0.width }),
        c = new OffscreenCanvas(breit, Math.round(v.height));
      await s.render({
        canvas: c,
        canvasContext: c.getContext('2d', { alpha: false }),
        viewport: v,
        intent: 'print',
        background: '#fff',
        annotationMode: 1,
      }).promise;
      return c;
    };
  },
  async text(id, antwort, q) {
    const l = setze(await antwort.text(), miss);
    q.seiten = Math.min(l.length, HOECHST);
    q.masse = [SEITE.b, SEITE.h];
    q.text = async (n) => ({ bloecke: l[n - 1].bloecke, bilder: [], mass: q.masse });
    q.male = async (n, breit) => {
      const k = breit / SEITE.b,
        c = new OffscreenCanvas(breit, Math.round(SEITE.h * k)),
        g = c.getContext('2d', { alpha: false });
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = '#000';
      g.textBaseline = 'top';
      for (const z of l[n - 1].zeilen) {
        g.font = `${z.dick ? 600 : 400} ${z.g * k}px ${SCHRIFT}`;
        g.fillText(z.s, z.x * k, (z.y + z.g * 0.14) * k);
      }
      return c;
    };
  },
  // a table is a sheet as large as its lines need, the letters as large as its columns allow
  async data(id, antwort, q) {
    const l = tabelle(await antwort.text(), 18),
      sp = Math.max(1, ...l.map((z) => z.length)),
      B = SEITE.b,
      rand = 26,
      je = (B - 2 * rand) / sp,
      g = Math.max(10, Math.min(19, je / 5.2)),
      hoch = g * 1.75,
      H = Math.max(B * 0.5, 2 * rand + l.length * hoch);
    q.seiten = 1;
    q.masse = [B, H];
    q.text = async () => ({
      bloecke: l.map((z, i) => ({
        text: z.join(' · '),
        box: [rand / B, (rand + i * hoch) / H, 1 - (2 * rand) / B, hoch / H].map((v) => +v.toFixed(4)),
      })),
      bilder: [],
      mass: q.masse,
    });
    q.male = async (n, breit) => {
      const k = breit / B,
        c = new OffscreenCanvas(breit, Math.round(H * k)),
        x = c.getContext('2d', { alpha: false });
      x.fillStyle = '#fff';
      x.fillRect(0, 0, c.width, c.height);
      x.textBaseline = 'middle';
      l.forEach((z, i) =>
        z.forEach((s, j) => {
          x.fillStyle = i ? '#1a1a1a' : '#000';
          x.font = `${i ? 400 : 600} ${g * k}px ${SCHRIFT}`;
          let t = s;
          while (t.length > 1 && x.measureText(t).width > (je - 8) * k) t = t.slice(0, -1);
          x.fillText(t, (rand + j * je) * k, (rand + (i + 0.5) * hoch) * k);
        }),
      );
      x.fillStyle = '#888';
      x.fillRect(rand * k, (rand + hoch) * k, (B - 2 * rand) * k, k);
      return c;
    };
  },
  async image(id, antwort, q) {
    const b = await createImageBitmap(await antwort.blob());
    q.seiten = 1;
    q.masse = [b.width, b.height];
    q.weg = () => b.close();
    q.text = async () => ({ bloecke: [], bilder: [[0, 0, 1, 1]], mass: q.masse });
    q.male = async (n, breit) => {
      const c = new OffscreenCanvas(breit, Math.max(1, Math.round((b.height * breit) / b.width)));
      c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
      return c;
    };
  },
};

const warum = (e) => (/password/i.test(e?.name + e?.message) ? 'schloss' : e?.message === 'weg' ? 'weg' : 'kaputt');
async function oeffne({ id, url, art }) {
  const q = { zu: false };
  da.set(id, q);
  q.bereit = (async () => {
    const r = await fetch(url);
    if (!r.ok) throw new Error('weg');
    await ARTEN[art](id, r, q);
  })();
  try {
    await q.bereit;
  } catch (e) {
    da.delete(id);
    return melde({ was: 'fehler', id, grund: warum(e), text: String(e?.message ?? e).slice(0, 160) });
  }
  if (q.zu) return q.weg?.();
  melde({ was: 'offen', id, seiten: q.seiten, masse: q.masse });
  for (let n = 1; n <= q.seiten && !q.zu; n++) {
    await frei();
    if (q.zu) return;
    try {
      melde({ was: 'text', id, seite: n, ...(await q.text(n)) });
    } catch {
      melde({ was: 'text', id, seite: n, bloecke: [], bilder: [], mass: q.masse });
    }
  }
  if (!q.zu) melde({ was: 'gelesen', id });
}
// a page that is waited for goes before the reading of all the others
const auftraege = [];
let malt = false;
const frei = async () => {
  while (malt || auftraege.length) await new Promise((r) => setTimeout(r, 15));
};
async function male() {
  if (malt) return;
  malt = true;
  try {
    for (let a; (a = auftraege.shift());) {
      const q = da.get(a.id);
      if (!q) continue;
      try {
        await q.bereit;
        const c = await q.male(a.seite, a.breit),
          h = c.height;
        for (let y = 0; y < h; y += STREIFEN) {
          const bild = await createImageBitmap(c, 0, y, c.width, Math.min(STREIFEN, h - y), {
            premultiplyAlpha: 'none',
            colorSpaceConversion: 'none',
          });
          melde({ was: 'streifen', id: a.id, seite: a.seite, breit: c.width, hoch: h, y, bild, ende: y + STREIFEN >= h }, [bild]);
        }
        c.width = c.height = 0;
      } catch (e) {
        melde({ was: 'fehler', id: a.id, seite: a.seite, grund: warum(e), text: String(e?.message ?? e).slice(0, 160) });
      }
    }
  } finally {
    malt = false;
  }
}
onmessage = ({ data: a }) => {
  if (a.tu === 'oeffne') oeffne(a);
  else if (a.tu === 'seite') {
    const alt = auftraege.findIndex((x) => x.id === a.id && x.breit === a.breit && x.breit > 600);
    if (alt >= 0) auftraege.splice(alt, 1);
    auftraege[a.breit > 600 ? 'unshift' : 'push'](a);
    male();
  } else if (a.tu === 'zu') {
    const q = da.get(a.id);
    if (q) {
      q.zu = true;
      da.delete(a.id);
      q.weg?.();
    }
  }
};
