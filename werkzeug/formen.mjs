// Sculpts the light creatures: soft bodies out of rounded cones, turned into one skin, with bones attached by nearness.
// node werkzeug/formen.mjs [name…]   -> public/figuren/<name>.funken + .json (spark clouds) and <name>.nebel (the soft body of mist inside)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
const { sqrt, min, max, abs, hypot, exp } = Math,
  L = (a, b, t) => a + (b - a) * t;
const spiegel = (p) => [-p[0], p[1], p[2]];
class Figur {
  knochen = [];
  teile = [];
  straehnen = [];
  federn = [];
  augen = [];
  k(name, eltern, x, y, z) {
    this.knochen.push({ name, eltern, ort: [x, y, z] });
    return this;
  }
  // rounded cone a..b with radii ra, rb; s squeezes the section [x, y, z]; w = softness of the join; ab = cut away instead of adding
  t(bein, a, b, ra, rb = ra, o = {}) {
    const mach = (n, a, b) => this.teile.push({ bein: n, a, b, ra, rb, s: o.s ?? [1, 1, 1], w: o.w ?? 0.05, ab: !!o.ab });
    mach(bein, a, b);
    if (o.zwei) mach(bein.replace(/L$/, 'R'), spiegel(a), spiegel(b));
    return this;
  }
  paar(name, eltern, x, y, z) {
    this.k(name + 'L', eltern.replace(/L$/, 'L'), x, y, z);
    this.k(name + 'R', eltern.replace(/L$/, 'R'), -x, y, z);
    return this;
  }
}
function kegel(p, q) {
  const s = q.s,
    m = min(s[0], s[1], s[2]),
    ax = q.a[0] / s[0],
    ay = q.a[1] / s[1],
    az = q.a[2] / s[2],
    bx = q.b[0] / s[0] - ax,
    by = q.b[1] / s[1] - ay,
    bz = q.b[2] / s[2] - az,
    x = p[0] / s[0] - ax,
    y = p[1] / s[1] - ay,
    z = p[2] / s[2] - az,
    l = bx * bx + by * by + bz * bz;
  let t = l > 1e-9 ? (x * bx + y * by + z * bz) / l : 0;
  t = max(0, min(1, t));
  return (hypot(x - bx * t, y - by * t, z - bz * t) - L(q.ra, q.rb, t)) * m;
}
const weich = (a, b, k) => {
    const h = max(k - abs(a - b), 0) / k;
    return min(a, b) - h * h * k * 0.25;
  },
  schnitt = (a, b, k) => -weich(-a, b, k);
function felder(f) {
  const T = f.teile.map((q) => {
    const r = max(q.ra, q.rb) * max(...q.s) + q.w + 0.03;
    return { ...q, lo: [0, 1, 2].map((i) => min(q.a[i], q.b[i]) - r), hi: [0, 1, 2].map((i) => max(q.a[i], q.b[i]) + r) };
  });
  return {
    T,
    feld: (p) => {
      let d = 0.5;
      for (const q of T) {
        if (p[0] < q.lo[0] || p[1] < q.lo[1] || p[2] < q.lo[2] || p[0] > q.hi[0] || p[1] > q.hi[1] || p[2] > q.hi[2]) continue;
        const e = kegel(p, q);
        d = q.ab ? schnitt(d, e, q.w) : weich(d, e, q.w);
      }
      return d;
    },
  };
}
const locke = (p, f) =>
  [
    Math.sin(p[0] * 31 * f + p[1] * 17 * f) + Math.sin(p[2] * 27 * f - p[1] * 9 * f),
    Math.sin(p[1] * 29 * f - p[2] * 19 * f),
    Math.sin(p[2] * 33 * f + p[0] * 23 * f + p[1] * 11 * f),
  ].map((x) => x * 0.5);
const wuerfel = (s) => () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  norm = (v) => {
    const l = hypot(...v) || 1;
    return v.map((x) => x / l);
  },
  kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const ZAHL = 120000,
  WEG = 0.8; // sparks per creature; longest way a spark drifts (metres)
// Fills a creature with sparks: most just under the skin, some deep inside, extra ones for face, eyes, hair and feathers. Every spark gets a way to drift along.
function wolke(name, f, zahl = ZAHL) {
  const { feld } = felder(f),
    z = wuerfel(7),
    kn = f.knochen.map((b) => b.name),
    aus = [],
    E = 0.002,
    neig = (p) =>
      norm(
        [0, 1, 2].map((i) => {
          const a = [...p],
            b = [...p];
          a[i] += E;
          b[i] -= E;
          return feld(a) - feld(b);
        }),
      );
  const gewicht = (p) => {
    const d = kn.map(() => 9);
    for (const q of f.teile)
      if (!q.ab) {
        const b = kn.indexOf(q.bein);
        d[b] = min(d[b], kegel(p, q));
      }
    const m = min(...d),
      w = d
        .map((x, b) => [exp(-(x - m) / 0.028), b])
        .sort((a, b) => b[0] - a[0])
        .slice(0, 4),
      s = w.reduce((a, x) => a + x[0], 0);
    return w.map(([x, b]) => [b, x / s]);
  };
  const mal = (p, g) => {
    const h = (r) => max(0, min(1, feld(p.map((x, i) => x + g[i] * r)) / r));
    return (0.12 + 0.88 * Math.pow(h(0.012) * 0.4 + h(0.045) * 0.6, 1.6)) * (f.mal?.(p) ?? 1);
  };
  const nimm = (p, n, d, hell, tiefe, art, w) => (art !== 5 && art !== 2 && f.frei?.(p)) || aus.push({ p, n, d, hell, tiefe, art, w });
  // feathers: a vane with a shaft, bent a little; the sparks run from the root to the tip
  for (const e of f.federn) {
    const b = kn.indexOf(e.bein);
    if (b < 0) throw Error('Feder ohne Knochen ' + e.bein);
    const quer = norm(kreuz(e.n, e.d));
    for (let i = 0; i < e.zahl; i++) {
      const t = Math.pow(z(), 0.85),
        seite = z() * 2 - 1,
        q = Math.sign(seite) * Math.pow(abs(seite), 0.55),
        br = e.breit * Math.pow(Math.sin(Math.PI * min(1, 0.12 + t * 0.86)), 0.55) * (q > 0 ? 0.62 : 1),
        rand = Math.pow(abs(q), 3),
        kiel = z() < 0.16,
        x = kiel ? 0 : q * br,
        l = t * e.lang;
      const p = [0, 1, 2].map((k) => e.a[k] + e.d[k] * l + quer[k] * x - e.n[k] * (e.bogen ?? 0.05) * t * t * e.lang);
      nimm(
        p,
        norm(e.n.map((v, k) => v + quer[k] * q * 0.5)),
        e.d.map((v, k) => v * (0.1 + 0.1 * z()) + quer[k] * Math.sign(q) * 0.02),
        kiel ? 0.8 : 0.42 + 0.45 * rand + 0.25 * t,
        0,
        5,
        [[b, 1]],
      );
    }
  }
  // hair: roots on the skin, sparks flow along the strand
  for (const h of f.straehnen) {
    const lo = h.lo,
      hi = h.hi;
    let n = 0;
    for (let v = 0; n < h.zahl && v < h.zahl * 400; v++) {
      const p = lo.map((l, i) => l + z() * (hi[i] - l)),
        d = feld(p);
      if (abs(d) > 0.02) continue;
      const g = neig(p);
      for (let i = 0; i < 3; i++) p[i] -= g[i] * d;
      const r = h.weg(p, g, z);
      if (!r) continue;
      const w = gewicht(p),
        no = norm(r.map((x, i) => g[i] * 0.8 + x * 0.3)),
        he = (h.hell ?? 0.6) * (0.45 + 1.0 * z());
      for (let k = 0; k < (h.je ?? 11); k++) {
        nimm(
          p.map((x) => x + (z() - 0.5) * 0.005),
          no,
          r.map((x) => x + (z() - 0.5) * 0.018),
          he,
          h.fall ?? 0.5,
          1,
          w,
        );
        n++;
      }
    }
  }
  for (const [bein, p, r, zahl] of f.augen)
    for (let i = 0; i < zahl; i++) {
      const u = norm([z() - 0.5, z() - 0.5, z() - 0.5]),
        q = p.map((x, k) => x + u[k] * r * Math.cbrt(z()));
      nimm(
        q,
        u,
        u.map((x) => x * 0.004),
        f.augenHell ?? 1,
        0,
        2,
        [[kn.indexOf(bein), 1]],
      );
    }
  f.nachher?.(nimm);
  // body
  const lo = [9, 9, 9],
    hi = [-9, -9, -9];
  for (const q of f.teile)
    if (!q.ab)
      for (const [p, r] of [
        [q.a, q.ra],
        [q.b, q.rb],
      ])
        for (let i = 0; i < 3; i++) {
          lo[i] = min(lo[i], p[i] - r * q.s[i] - 0.02);
          hi[i] = max(hi[i], p[i] + r * q.s[i] + 0.02);
        }
  const nebel = Math.round(zahl * 0.02 * (f.dunst ?? 1));
  let nn = 0,
    dran = null;
  const waehle = () => {
    let r = z();
    for (const e of f.anteile) if ((r -= e[2]) < 0) return e;
    return 0;
  }; // with f.anteile every part gets its fixed share of sparks, however small it is
  while (aus.length < zahl) {
    let p = lo.map((l, i) => l + z() * (hi[i] - l));
    if (f.anteile) dran ??= nn < nebel ? 0 : waehle();
    const fein = f.anteile ? dran !== 0 : z() < (f.feinTeil ?? 0.12) && f.fein;
    if (fein) {
      const e = dran || f.fein[Math.floor(z() * f.fein.length)];
      p = e[0].map((x, i) => x + (z() + z() - 1) * e[1][i]);
    }
    const d = feld(p);
    if (d > 0 || f.ohne?.(p, z)) continue;
    if (nn < nebel) {
      if (d > -0.03) continue;
      const g = neig(p);
      nimm(p, g, [0, 0.06, -0.05], (0.5 + 0.5 * z()) * (f.dunst ?? 1), 1, 3, gewicht(p));
      nn++;
      dran = null;
      continue;
    }
    if (d < -0.022 && z() > 0.07) continue;
    dran = null;
    const g = neig(p),
      tief = d < -0.022;
    if (!tief) for (let i = 0; i < 3; i++) p[i] -= g[i] * (d + 0.003);
    const s = 2.1,
      w = [
        Math.sin(p[1] * s * 3 + p[2] * 2) + 0.3,
        Math.sin(p[2] * s * 2.3 + p[0] * 4) * 0.9 + 0.15,
        -0.9 + 0.8 * Math.sin(p[0] * s * 3 + p[1] * 3),
      ],
      t0 = norm(w.map((x, i) => x - g[i] * punkt(w, g))),
      kl = f.klein?.(p) ?? 1,
      l = (0.07 + 0.17 * z()) * kl,
      w1 = gewicht(p),
      he = (0.35 + 0.65 * z() * z() + 0.1) * (fein ? (f.feinHell ?? 0.5) : 1) * (tief ? 1 : (f.hautHell ?? 1)) * (tief ? 1 : mal(p, g));
    for (let k = 0; k < (f.je ?? 6); k++)
      nimm(
        p.map((x) => x + (z() - 0.5) * 0.007),
        g,
        t0.map((x, i) => x * l),
        he,
        tief ? 1 : 0,
        0,
        w1,
      );
  }
  // neighbours in the list are neighbours in space, so that a change of shape pours over in streams
  const m = f.reihe ?? ((p) => p[2] * 0.6 + p[1]);
  for (const a of aus) a.r = m(a.p) + (z() - 0.5) * 0.1;
  aus.sort((a, b) => a.r - b.r);
  aus.length = zahl;
  const A = new Float32Array(zahl * 4),
    B = new Int8Array(zahl * 4),
    C = new Int8Array(zahl * 4),
    D = new Uint8Array(zahl * 4),
    G = new Uint8Array(zahl * 4);
  const r8 = (x) => max(-127, min(127, Math.round(x * 127)));
  aus.forEach((a, i) => {
    A.set([...a.p, a.tiefe], i * 4);
    B.set([...a.n.map(r8), a.art], i * 4);
    C.set([...a.d.map((x) => r8(x / WEG)), r8(a.hell)], i * 4);
    a.w.forEach(([b, x], c) => {
      D[i * 4 + c] = b;
      G[i * 4 + c] = Math.round(x * 255);
    });
  });
  const ziel = join(import.meta.dirname, '..', 'public', 'figuren', name);
  writeFileSync(ziel + '.funken', Buffer.concat([A, B, C, D, G].map((a) => Buffer.from(a.buffer))));
  writeFileSync(ziel + '.json', JSON.stringify({ zahl, weg: WEG, knochen: f.knochen }));
  const arten = [0, 0, 0, 0, 0, 0];
  for (const a of aus) arten[a.art]++;
  console.log(name, 'Funken', arten.join(' / '), '(Körper / Haar / Auge / Nebel / - / Federn)');
}
// one skin around the given parts
function haut(f, teile, zelle) {
  const { feld, T } = felder({ teile }),
    lo = [9, 9, 9],
    hi = [-9, -9, -9];
  for (const q of teile)
    if (!q.ab)
      for (const [p, r] of [
        [q.a, q.ra],
        [q.b, q.rb],
      ])
        for (let i = 0; i < 3; i++) {
          lo[i] = min(lo[i], p[i] - r * q.s[i] - 0.06);
          hi[i] = max(hi[i], p[i] + r * q.s[i] + 0.06);
        }
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / zelle) + 1),
    W = new Float32Array(n[0] * n[1] * n[2]),
    p = [0, 0, 0];
  for (let k = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++) {
        p[0] = lo[0] + i * zelle;
        p[1] = lo[1] + j * zelle;
        p[2] = lo[2] + k * zelle;
        W[i + n[0] * (j + n[1] * k)] = feld(p);
      }
  // surface nets: one point per cell that the skin crosses, then pulled exactly onto it
  const nr = new Int32Array(W.length).fill(-1),
    P = [],
    idx = [],
    ST = [1, n[0], n[0] * n[1]];
  const at = (i, j, k) => i + n[0] * (j + n[1] * k);
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        const b = at(i, j, k);
        let m = 0;
        for (let c = 0; c < 8; c++) if (W[b + (c & 1) + ((c >> 1) & 1) * ST[1] + (c >> 2) * ST[2]] < 0) m |= 1 << c;
        if (m === 0 || m === 255) continue;
        let x = 0,
          y = 0,
          z = 0,
          c = 0;
        for (let e = 0; e < 3; e++)
          for (let q = 0; q < 8; q++)
            if (!((q >> e) & 1)) {
              const u = q,
                v = q | (1 << e),
                a = W[b + (u & 1) + ((u >> 1) & 1) * ST[1] + (u >> 2) * ST[2]],
                w = W[b + (v & 1) + ((v >> 1) & 1) * ST[1] + (v >> 2) * ST[2]];
              if (a < 0 === w < 0) continue;
              const t = a / (a - w);
              x += (u & 1) + (e === 0 ? t : 0);
              y += ((u >> 1) & 1) + (e === 1 ? t : 0);
              z += (u >> 2) + (e === 2 ? t : 0);
              c++;
            }
        nr[b] = P.length;
        P.push([lo[0] + (i + x / c) * zelle, lo[1] + (j + y / c) * zelle, lo[2] + (k + z / c) * zelle]);
      }
  for (let k = 1; k < n[2] - 1; k++)
    for (let j = 1; j < n[1] - 1; j++)
      for (let i = 1; i < n[0] - 1; i++) {
        const b = at(i, j, k);
        for (let e = 0; e < 3; e++) {
          const a = W[b] < 0,
            c = W[b + ST[e]] < 0;
          if (a === c) continue;
          const u = ST[(e + 1) % 3],
            v = ST[(e + 2) % 3],
            q = [nr[b], nr[b - u], nr[b - u - v], nr[b - v]];
          if (q.some((x) => x < 0)) continue;
          a ? idx.push(q[0], q[1], q[2], q[0], q[2], q[3]) : idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
        }
      }
  const N = [],
    E = 0.0015,
    neig = (p) => {
      const g = [0, 1, 2].map((i) => {
          const a = [...p],
            b = [...p];
          a[i] += E;
          b[i] -= E;
          return feld(a) - feld(b);
        }),
        l = hypot(...g) || 1;
      return g.map((x) => x / l);
    };
  for (const p of P) {
    for (let r = 0; r < 2; r++) {
      const d = feld(p),
        g = neig(p);
      if (abs(d) < zelle * 2) for (let i = 0; i < 3; i++) p[i] -= g[i] * d * 0.9;
    }
    N.push(neig(p));
  }
  const kn = f.knochen.map((b) => b.name),
    SI = new Uint8Array(P.length * 4),
    SW = new Uint8Array(P.length * 4);
  P.forEach((p, i) => {
    const d = kn.map(() => 9);
    for (const q of teile)
      if (!q.ab) {
        const b = kn.indexOf(q.bein);
        if (b < 0) throw Error('Knochen fehlt: ' + q.bein);
        d[b] = min(d[b], kegel(p, q));
      }
    const m = min(...d),
      w = d
        .map((x, b) => [exp(-(x - m) / 0.028), b])
        .sort((a, b) => b[0] - a[0])
        .slice(0, 4),
      s = w.reduce((a, x) => a + x[0], 0);
    w.forEach(([x, b], c) => {
      SI[i * 4 + c] = b;
      SW[i * 4 + c] = Math.round((x / s) * 255);
    });
  });
  return { P, N, idx, SI, SW, feld, kn };
}
function baue(name, f, zelle) {
  const { P, N, idx, SI: SI0, SW: SW0, feld, kn } = haut(f, f.teile, zelle);
  let SI = SI0,
    SW = SW0,
    wolkeAb = P.length;
  if (f.wolken) {
    const w = haut(f, f.wolken, 0.04),
      n = P.length;
    P.push(...w.P);
    N.push(...w.N);
    idx.push(...w.idx.map((i) => i + n));
    SI = new Uint8Array(P.length * 4);
    SI.set(SI0);
    SI.set(w.SI, n * 4);
    SW = new Uint8Array(P.length * 4);
    SW.set(SW0);
    SW.set(w.SW, n * 4);
  }
  const F = (p, n, w, dunkel) => {
      P.push(p);
      N.push(n);
      extra.push(w);
      if (dunkel) innen.push(P.length - 1);
      return P.length - 1;
    },
    extra = [],
    innen = [],
    haut0 = P.length;
  for (const e of f.federn) {
    const quer = norm(kreuz(e.n, e.d)),
      b = kn.indexOf(e.bein),
      r = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6,
        br = e.breit * Math.pow(Math.sin(Math.PI * min(1, 0.12 + t * 0.87)), 0.55);
      r.push(
        [-1, 0, 1].map((q) =>
          F(
            [0, 1, 2].map(
              (k) => e.a[k] + e.d[k] * t * e.lang + quer[k] * q * br * (q > 0 ? 0.62 : 1) - e.n[k] * (e.bogen ?? 0.05) * t * t * e.lang,
            ),
            norm(e.n.map((v, k) => v + quer[k] * q * 0.5)),
            [[b, 1]],
          ),
        ),
      );
    }
    for (let i = 0; i < 6; i++)
      for (let q = 0; q < 2; q++) idx.push(r[i][q], r[i + 1][q], r[i][q + 1], r[i][q + 1], r[i + 1][q], r[i + 1][q + 1]);
  }
  f.gewand?.(F, idx);
  const pos = new Float32Array(P.flat()),
    SI2 = new Uint8Array(P.length * 4),
    SW2 = new Uint8Array(P.length * 4);
  SI2.set(SI);
  SW2.set(SW);
  extra.forEach((w, i) =>
    w.forEach(([b, x], c) => {
      SI2[(haut0 + i) * 4 + c] = b;
      SW2[(haut0 + i) * 4 + c] = Math.round(x * 255);
    }),
  );
  const nor = new Int8Array(P.length * 4);
  N.forEach((v, i) => {
    if (i >= wolkeAb && i < haut0) nor[i * 4 + 3] = 127;
    else if (i < haut0) {
      const h = (r) => max(0, min(1, feld(P[i].map((x, c) => x + v[c] * r)) / r));
      nor[i * 4 + 3] = 127 * min((0.12 + 0.88 * Math.pow(h(0.012) * 0.4 + h(0.045) * 0.6, 1.6)) * (f.mal?.(P[i]) ?? 1) * 0.8, 0.86);
    } else nor[i * 4 + 3] = 100;
    for (let c = 0; c < 3; c++) nor[i * 4 + c] = Math.round(v[c] * 127);
  });
  for (const i of innen) nor[i * 4 + 3] = -127;
  const ix = new Uint32Array(idx);
  const ziel = join(import.meta.dirname, '..', 'public', 'figuren', name);
  writeFileSync(ziel + '.nebel', Buffer.concat([pos, nor, SI2, SW2, ix].map((a) => Buffer.from(a.buffer))));
  writeFileSync(ziel + '.nebel.json', JSON.stringify({ punkte: P.length, ecken: ix.length }));
  console.log(name, P.length, 'Punkte', ix.length / 3, 'Dreiecke');
}

export const FORMEN = {
  loewe() {
    const f = new Figur();
    f.k('wurzel', null, 0, 0.98, -0.1)
      .k('huefte', 'wurzel', 0, 1.0, -0.55)
      .k('brust', 'wurzel', 0, 1.02, 0.3)
      .k('hals', 'brust', 0, 1.18, 0.6)
      .k('kopf', 'hals', 0, 1.36, 0.86)
      .k('kiefer', 'kopf', 0, 1.27, 0.92)
      .paar('ohr', 'kopf', 0.104, 1.452, 0.822);
    f.paar('schulter', 'brust', 0.19, 0.92, 0.42)
      .paar('ellbogen', 'schulterL', 0.2, 0.62, 0.33)
      .paar('hand', 'ellbogenL', 0.195, 0.2, 0.43)
      .paar('zehen', 'handL', 0.195, 0.07, 0.47);
    f.paar('ober', 'huefte', 0.17, 0.88, -0.62)
      .paar('knie', 'oberL', 0.205, 0.56, -0.47)
      .paar('sprung', 'knieL', 0.195, 0.3, -0.8)
      .paar('ballen', 'sprungL', 0.195, 0.07, -0.72);
    f.k('schwanz1', 'huefte', 0, 1.02, -0.86)
      .k('schwanz2', 'schwanz1', 0, 0.86, -1.1)
      .k('schwanz3', 'schwanz2', 0, 0.62, -1.24)
      .k('schwanz4', 'schwanz3', 0, 0.42, -1.42)
      .k('schwanz5', 'schwanz4', 0, 0.4, -1.64);
    // trunk: deep chest, tucked belly
    f.t('huefte', [0, 0.93, -0.62], [0, 0.95, -0.42], 0.215, 0.205, { s: [0.88, 1, 1], w: 0.12 })
      .t('wurzel', [0, 0.95, -0.42], [0, 0.93, 0.02], 0.205, 0.235, { s: [0.88, 1, 1], w: 0.12 })
      .t('brust', [0, 0.93, 0.02], [0, 0.93, 0.42], 0.245, 0.275, { s: [0.84, 1.04, 1], w: 0.12 })
      .t('brust', [0, 0.82, 0.46], [0, 0.95, 0.58], 0.2, 0.19, { s: [0.95, 1, 1], w: 0.12 });
    f.t('wurzel', [0, 1.1, -0.6], [0, 1.13, 0.3], 0.075, 0.09, { w: 0.14 }).t('brust', [0.1, 1.13, 0.34], [0.12, 1.04, 0.44], 0.09, 0.11, {
      zwei: true,
      w: 0.12,
    });
    f.t('hals', [0, 1.02, 0.5], [0, 1.24, 0.74], 0.205, 0.165, { s: [0.92, 1, 1], w: 0.13 });
    // head: broad skull, long flat nose, square muzzle, strong chin
    f.t('kopf', [0, 1.385, 0.83], [0, 1.385, 0.9], 0.128, 0.122, { s: [1.06, 0.95, 1], w: 0.08 })
      .t('kopf', [0, 1.415, 0.93], [0, 1.365, 1.115], 0.062, 0.05, { s: [1.05, 1, 1], w: 0.055 })
      .t('kopf', [0.028, 1.318, 1.085], [0.032, 1.31, 1.14], 0.056, 0.05, { zwei: true, s: [1, 0.92, 1], w: 0.035 })
      .t('kopf', [0.078, 1.335, 0.95], [0.055, 1.325, 1.03], 0.062, 0.05, { zwei: true, w: 0.06 });
    f.t('kopf', [0.052, 1.425, 0.985], [0.082, 1.418, 0.955], 0.024, 0.022, { zwei: true, w: 0.035 })
      .t('kopf', [0, 1.352, 1.168], [0, 1.352, 1.172], 0.026, 0.024, { s: [1.35, 0.78, 0.8], w: 0.016 })
      .t('kopf', [0, 1.335, 1.17], [0, 1.312, 1.178], 0.01, 0.008, { w: 0.012 });
    f.t('kiefer', [0, 1.262, 0.97], [0, 1.252, 1.085], 0.058, 0.043, { s: [1.15, 0.85, 1], w: 0.035 }).t(
      'kiefer',
      [0, 1.243, 1.1],
      [0, 1.238, 1.115],
      0.037,
      0.032,
      { s: [1.1, 0.95, 1], w: 0.03 },
    );
    f.t('kopf', [0.06, 1.392, 1.03], [0.066, 1.391, 1.012], 0.017, 0.017, { zwei: true, ab: true, w: 0.022 })
      .t('kopf', [0.0645, 1.3915, 1.004], [0.0645, 1.3915, 1.004], 0.0175, 0.0175, { zwei: true, w: 0.004 })
      .t('kopf', [0.014, 1.348, 1.192], [0.02, 1.35, 1.186], 0.0065, 0.005, { zwei: true, ab: true, w: 0.008 });
    f.t('kopf', [0, 1.283, 1.185], [0.062, 1.274, 1.06], 0.0055, 0.006, { zwei: true, ab: true, w: 0.01 });
    f.t('ohrL', [0.108, 1.475, 0.815], [0.128, 1.505, 0.8], 0.05, 0.04, { zwei: true, s: [1, 1, 0.55], w: 0.03 }).t(
      'ohrL',
      [0.118, 1.492, 0.842],
      [0.13, 1.512, 0.832],
      0.03,
      0.022,
      { zwei: true, ab: true, s: [1, 1, 0.6], w: 0.015 },
    );
    // fore legs
    const z = { zwei: true };
    f.t('schulterL', [0.145, 1.06, 0.36], [0.185, 0.84, 0.44], 0.105, 0.115, { ...z, s: [0.75, 1, 1], w: 0.1 })
      .t('schulterL', [0.185, 0.82, 0.42], [0.2, 0.63, 0.34], 0.098, 0.074, { ...z, w: 0.05 })
      .t('ellbogenL', [0.2, 0.64, 0.33], [0.198, 0.42, 0.39], 0.072, 0.058, { ...z, w: 0.012 })
      .t('ellbogenL', [0.198, 0.42, 0.39], [0.195, 0.2, 0.425], 0.057, 0.046, { ...z, w: 0.008 })
      .t('handL', [0.195, 0.2, 0.425], [0.195, 0.09, 0.455], 0.046, 0.052, { ...z, w: 0.008 });
    // hind legs
    f.t('oberL', [0.12, 0.92, -0.62], [0.19, 0.6, -0.5], 0.165, 0.098, { ...z, s: [0.72, 1, 1], w: 0.1 })
      .t('oberL', [0.15, 0.82, -0.7], [0.19, 0.58, -0.56], 0.12, 0.08, { ...z, s: [0.75, 1, 1], w: 0.08 })
      .t('knieL', [0.198, 0.56, -0.5], [0.195, 0.33, -0.775], 0.08, 0.042, { ...z, w: 0.05 })
      .t('sprungL', [0.195, 0.34, -0.8], [0.195, 0.1, -0.745], 0.04, 0.042, { ...z, w: 0.04 })
      .t('sprungL', [0.195, 0.36, -0.82], [0.195, 0.33, -0.815], 0.034, 0.03, { ...z, w: 0.03 });
    for (const [bein, zeh, zz] of [
      ['handL', 'zehenL', 0.475],
      ['sprungL', 'ballenL', -0.7],
    ]) {
      f.t(zeh, [0.195, 0.062, zz], [0.195, 0.058, zz + 0.06], 0.06, 0.05, { ...z, s: [1.15, 0.85, 1], w: 0.04 });
      for (const q of [-0.054, -0.019, 0.019, 0.054])
        f.t(zeh, [0.195 + q, 0.042, zz + 0.07], [0.195 + q * 1.12, 0.034, zz + 0.118 - abs(q) * 0.45], 0.027, 0.024, { ...z, w: 0.016 });
    }
    const S = [
        [0, 1.02, -0.8],
        [0, 0.99, -0.92],
        [0, 0.86, -1.1],
        [0, 0.62, -1.24],
        [0, 0.42, -1.42],
        [0, 0.4, -1.64],
        [0, 0.46, -1.76],
      ],
      B = ['schwanz1', 'schwanz1', 'schwanz2', 'schwanz3', 'schwanz4', 'schwanz5'],
      R = [0.045, 0.036, 0.029, 0.025, 0.022, 0.02, 0.02];
    for (let i = 0; i < 6; i++) f.t(B[i], S[i], S[i + 1], R[i], R[i + 1], { w: 0.006 });
    f.t('schwanz5', [0, 0.42, -1.68], [0, 0.48, -1.82], 0.04, 0.014, { w: 0.03 });
    f.augen.push(['kopf', [0.066, 1.392, 1.02], 0.015, 150], ['kopf', [-0.066, 1.392, 1.02], 0.015, 150]);
    // Heavier in front than behind, as a male lion is: big head, deep chest, thick fore legs, broad paws.
    const PK = [0, 1.36, 0.86],
      GK = 1.17,
      gross = (p) => p.map((x, i) => PK[i] + (x - PK[i]) * GK);
    for (const q of f.teile) {
      if (/^(kopf|kiefer|ohr[LR])$/.test(q.bein)) {
        q.a = gross(q.a);
        q.b = gross(q.b);
        q.ra *= GK;
        q.rb *= GK;
        q.w *= GK;
      } else if (/^(schulter|ellbogen|hand)/.test(q.bein)) {
        q.ra *= 1.17;
        q.rb *= 1.2;
      } else if (/^(zehen|ballen)/.test(q.bein)) {
        q.ra *= 1.13;
        q.rb *= 1.13;
      }
    }
    for (const k of f.knochen) if (/^(kiefer|ohr)/.test(k.name)) k.ort = gross(k.ort);
    for (const e of f.augen) {
      e[1] = gross(e[1]);
      e[2] *= 1.0;
      e[3] = 80;
    }
    f.t('brust', [0, 0.84, 0.2], [0, 0.83, 0.46], 0.215, 0.225, { s: [0.88, 1, 1], w: 0.12 }).t(
      'wurzel',
      [0, 0.88, -0.25],
      [0, 0.85, 0.2],
      0.185,
      0.205,
      { s: [0.9, 1, 1], w: 0.12 },
    );
    // The mane is what makes the lion: it takes most of the sparks. Four layers that stream one over the other: a bright wreath around the face, the long hair over neck and shoulders, the crest along the back of the neck, the beard down to the chest.
    // Every strand belongs to a lock; the locks part and overlap, so that it falls in flames and not like fur.
    // the glow the mane hangs in: a soft cloud around neck and chest (only mist, no skin)
    f.wolken = [
      ['hals', [0, 1.42, 0.8], [0, 1.24, 0.62], 0.36, 0.45],
      ['hals', [0, 1.24, 0.62], [0, 1.02, 0.4], 0.45, 0.44],
      ['brust', [0, 1.02, 0.66], [0, 0.78, 0.48], 0.35, 0.3],
      ['brust', [0, 1.1, 0.38], [0, 1.0, 0.02], 0.38, 0.26],
    ].map(([bein, a, b, ra, rb]) => ({ bein, a, b, ra, rb, s: [0.95, 1, 1], w: 0.14 }));
    const OHR = gross([0.118, 1.495, 0.808]),
      rk = (p) => [p[0], p[1] - 1.37],
      maehne = (lo, hi, zahl, hell, fall, wo, wie, wild = 0.3, fein = 0.9) =>
        f.straehnen.push({
          lo,
          hi,
          zahl,
          fall,
          hell,
          je: 9,
          weg: (p, g, z) => {
            if (hypot(abs(p[0]) - OHR[0], p[1] - OHR[1], p[2] - OHR[2]) < 0.075 || !wo(p, g, z)) return;
            const q = locke(p, fein),
              [a, l] = wie(p, g, z, q);
            return norm(a.map((x, i) => x + q[i] * wild + (z() - 0.5) * 0.16)).map((x) => x * l * (0.72 + 0.38 * q[1] + 0.35 * z()));
          },
        });
    const gesicht = (p) => p[2] > (p[1] > 1.5 ? 0.93 : p[1] > 1.4 ? 0.9 : p[1] > 1.24 ? 0.955 : 0.89); // what stays free: the face itself
    maehne(
      [-0.34, 1.08, 0.74],
      [0.34, 1.62, 0.97],
      17000,
      0.95,
      0.12,
      (p) => !gesicht(p) && !(p[1] > 1.5 && abs(p[0]) > 0.1 && p[2] > 0.84),
      (p, g, z) => {
        const [x, y] = rk(p),
          r = norm([x, y, 0]);
        const oben = max(0, r[1]);
        return [
          [r[0], r[1] * 0.95 * (1 - 0.1 * oben) + 0.02, 0.12 - 0.4 * z() - 0.5 * oben],
          (0.25 + 0.1 * z()) * (y < -0.05 ? 1.35 : 1.12 - 0.42 * oben * oben),
        ];
      },
      0.24,
      1.1,
    );
    maehne(
      [-0.36, 0.8, 0.28],
      [0.36, 1.5, 0.86],
      19000,
      0.9,
      0.6,
      (p, g, z) => abs(g[0]) > 0.25 && p[2] < 0.84 && z() < 0.35 + 1.1 * max(0, p[2] - 0.28) * 2,
      (p, g, z) => [[g[0] * 0.95, 0.1 - 0.5 * z(), -0.62], 0.34 + 0.2 * z()],
      0.34,
      0.8,
    );
    maehne(
      [-0.16, 1.12, 0.2],
      [0.16, 1.6, 0.86],
      9000,
      0.9,
      0.35,
      (p, g) => g[1] > 0.35 && p[2] < 0.85,
      (p, g, z) => [[g[0] * 1.3 + (z() - 0.5) * 0.9, 0.42, -0.95], 0.3 + 0.16 * z()],
      0.3,
      1.0,
    );
    maehne(
      [-0.3, 0.62, 0.34],
      [0.3, 1.26, 1.0],
      17000,
      1.0,
      0.55,
      (p, g) => (g[2] > 0.15 || g[1] < -0.35) && !(p[1] > 1.17 && p[2] > 0.9),
      (p, g, z) => [[g[0] * 0.55 + (z() - 0.5) * 0.3, -0.8, g[2] * 0.62 + 0.1], (0.26 + 0.2 * z()) * (p[1] < 0.8 ? 0.7 : 1)],
      0.3,
      0.9,
    );
    maehne(
      [-0.16, 0.6, 0.1],
      [0.16, 0.8, 0.45],
      1200,
      0.5,
      0.3,
      (p, g) => g[1] < -0.6,
      () => [[0, -0.9, -0.35], 0.15],
      0.3,
    );
    f.straehnen.push({
      lo: [-0.1, 0.3, -1.95],
      hi: [0.1, 0.62, -1.62],
      zahl: 1800,
      fall: 0.35,
      hell: 0.85,
      je: 9,
      weg: (p, g, z) => norm([g[0] * 0.3, g[1] * 0.3 - 0.12, -1]).map((x) => x * (0.1 + 0.15 * z())),
    });
    const G2 = (b) => [gross(b[0]), b[1].map((x) => x * GK)];
    f.dunst = 0.35;
    f.je = 2;
    f.ohne = (p, z) => p[2] > 0.28 && p[2] < 0.84 && p[1] > 0.72 && z() < 0.75;
    f.anteile = [
      [[0, 1.35, 1.06], [0.15, 0.16, 0.18], 0.15],
      [[0, 1.33, 1.12], [0.11, 0.1, 0.1], 0.07],
      [[0, 1.43, 0.95], [0.15, 0.11, 0.12], 0.04],
      ...[1, -1].flatMap((s) => [[[s * 0.092, 1.33, 0.95], [0.05, 0.1, 0.09], 0.012]]),
      ...[1, -1].flatMap((s) => [[[s * 0.12, 1.48, 0.82], [0.06, 0.07, 0.05], 0.012]]),
    ]
      .map(([m, r, n]) => [...G2([m, r]), n])
      .concat(
        [1, -1].flatMap((s) => [
          [[s * 0.195, 0.42, 0.38], [0.12, 0.34, 0.14], 0.045],
          [[s * 0.19, 0.6, -0.58], [0.13, 0.3, 0.22], 0.045],
          [[s * 0.195, 0.24, -0.78], [0.08, 0.16, 0.1], 0.025],
          [[s * 0.195, 0.06, 0.52], [0.1, 0.07, 0.13], 0.026],
          [[s * 0.195, 0.06, -0.66], [0.1, 0.07, 0.13], 0.022],
        ]),
        [[[0, 0.72, -1.24], [0.06, 0.36, 0.46], 0.035]],
      );
    f.hautHell = 1.2;
    const nah = (p, q, r) => {
      const o = p.map((x, i) => PK[i] + (x - PK[i]) / GK);
      return exp(-((abs(o[0]) - q[0]) ** 2 + (o[1] - q[1]) ** 2 + (o[2] - q[2]) ** 2) / r / r);
    };
    f.klein = (p) => (p[2] > 0.86 && p[1] > 1.14 ? 0.14 : p[1] < 0.5 ? 0.55 : 1);
    f.mal = (p) =>
      (1 - 0.95 * nah(p, [0, 1.352, 1.185], 0.032)) *
      (1 - 0.88 * nah(p, [0.066, 1.392, 1.012], 0.026)) *
      (1 - 0.7 * nah(p, [0.045, 1.445, 0.99], 0.02)) *
      (1 + 1.9 * nah(p, [0.04, 1.312, 1.14], 0.034)) *
      (1 + 1.5 * nah(p, [0, 1.41, 1.02], 0.03)) *
      (1 + 1.2 * nah(p, [0.055, 1.44, 0.97], 0.022)) *
      (1 + 0.9 * nah(p, [0, 1.245, 1.1], 0.03)) *
      (1 - 0.92 * nah(p, [0.05, 1.281, 1.14], 0.017)) *
      (1 - 0.9 * nah(p, [0, 1.29, 1.18], 0.016)) *
      (p[1] > 1.1 && p[2] > 0.84 ? (p[1] < 1.36 && p[2] > 1.02 ? 1.7 : 0.95) : p[1] < 0.2 ? 0.62 : 1);
    f.feinHell = 1.0;
    return [f, 0.014];
  },
  // a raven larger than life; the wings are built spread, folding happens while it lives
  rabe() {
    const f = new Figur(),
      z = { zwei: true };
    f.k('wurzel', null, 0, 0.62, 0)
      .k('hals', 'wurzel', 0, 0.86, 0.2)
      .k('kopf', 'hals', 0, 1.06, 0.32)
      .k('schnabel', 'kopf', 0, 1.055, 0.42)
      .k('schwanz', 'wurzel', 0, 0.45, -0.36);
    f.paar('bein', 'wurzel', 0.1, 0.44, 0.0)
      .paar('lauf', 'beinL', 0.115, 0.25, -0.075)
      .paar('zehen', 'laufL', 0.115, 0.035, -0.01)
      .paar('oberarm', 'wurzel', 0.15, 0.8, 0.12)
      .paar('unterarm', 'oberarmL', 0.52, 0.8, 0.12)
      .paar('hand', 'unterarmL', 0.94, 0.8, 0.12);
    f.t('wurzel', [0, 0.47, -0.32], [0, 0.6, -0.06], 0.1, 0.205, { s: [0.95, 1, 1], w: 0.08 })
      .t('wurzel', [0, 0.6, -0.06], [0, 0.74, 0.12], 0.205, 0.2, { s: [0.95, 1, 1], w: 0.08 })
      .t('hals', [0, 0.76, 0.14], [0, 0.97, 0.25], 0.175, 0.118, { w: 0.1 });
    f.t('kopf', [0, 1.08, 0.27], [0, 1.092, 0.35], 0.106, 0.094, { s: [0.92, 1, 1], w: 0.07 }).t(
      'kopf',
      [0, 1.098, 0.37],
      [0, 1.092, 0.43],
      0.074,
      0.056,
      { s: [0.86, 1, 1], w: 0.06 },
    );
    // the beak of a raven: as long as the head, deep at its root, the ridge runs out of the forehead in one long arc and ends in a small hook. Upper and lower half belong to one bone each, so that it opens cleanly.
    const bez = (P, t) => {
      const u = 1 - t,
        a = u * u * u,
        b = 3 * u * u * t,
        c = 3 * u * t * t,
        d = t * t * t;
      return [P[0][0] * a + P[1][0] * b + P[2][0] * c + P[3][0] * d, P[0][1] * a + P[1][1] * b + P[2][1] * c + P[3][1] * d];
    };
    const FIRST = [
        [0.385, 1.146],
        [0.52, 1.156],
        [0.672, 1.132],
        [0.7, 1.036],
      ],
      KANTE = [
        [0.385, 1.08],
        [0.5, 1.07],
        [0.62, 1.078],
        [0.692, 1.037],
      ],
      KANTE2 = [
        [0.385, 1.076],
        [0.5, 1.067],
        [0.6, 1.072],
        [0.664, 1.059],
      ],
      KIEL = [
        [0.385, 1.028],
        [0.5, 1.024],
        [0.59, 1.03],
        [0.668, 1.057],
      ],
      breite = (t) => 0.052 * Math.pow(1 - t, 0.62) * (1 - 0.25 * t) + 0.0035;
    // q = 0 at the cutting edge, 1 at the ridge; s = side
    const halb = (oben, t, q, s) => {
        const [z0, y0] = bez(oben ? KANTE : KANTE2, t),
          [z1, y1] = bez(oben ? FIRST : KIEL, t),
          x = breite(t) * (oben ? 1 : 0.86) * Math.sqrt(Math.max(0, 1 - Math.pow(q, oben ? 1.7 : 2.2)));
        return [s * x, y0 + (y1 - y0) * q, z0 + (z1 - z0) * q];
      },
      normale = (oben, q, s, t) => norm([s * (1.15 - q), (oben ? 1 : -1) * (0.12 + q * q * 1.1), 0.15 + 0.5 * t * t]);
    const wz = wuerfel(21),
      KO = 2,
      SC = 3;
    f.nachher = (nimm) => {
      for (const [oben, zahl] of [
        [true, 5600],
        [false, 2700],
      ])
        for (let i = 0; i < zahl; i++) {
          const t = Math.pow(wz(), 0.86) * 0.995,
            art = wz(),
            q = art < 0.13 ? 1 - 0.22 * wz() * wz() : art < 0.27 ? 0.16 * wz() * wz() : Math.pow(wz(), 0.8),
            s = wz() < 0.5 ? -1 : 1,
            p = halb(oben, t, q, s),
            b = halb(oben, min(1, t + 0.06), q, s),
            licht = (art < 0.13 ? 0.2 : art < 0.27 ? 0.19 : 0.1 + 0.09 * q) * (0.55 + 0.45 * min(1, t * 3)),
            nn = normale(oben, q, s, t),
            ab = 0.01 * Math.pow(wz(), 4);
          for (let k = 0; k < 3; k++) p[k] += nn[k] * ab;
          nimm(
            p,
            nn,
            b.map((x, k) => (x - p[k]) * 0.9),
            licht * (0.75 + 0.5 * wz()),
            0,
            5,
            [[oben ? KO : SC, 1]],
          );
        }
      for (let i = 0; i < 420; i++) {
        const s = i & 1 ? 1 : -1,
          a = wz(),
          p = winkel(a, 1 - 0.12 * wz() * wz(), s),
          q = winkel(min(1, a + 0.15), 1, s);
        nimm(
          p,
          [s * 0.9, 0, 0.4],
          q.map((x, k) => (x - p[k]) * 0.8),
          0.12 + 0.1 * wz(),
          0,
          5,
          dehnt(a),
        );
      }
      // bristles: they grow out of the forehead and lie over the root of the beak
      for (let i = 0; i < 1500; i++) {
        const t = 0.01 + 0.16 * wz() * wz(),
          q = 0.3 + 0.72 * wz(),
          s = wz() < 0.5 ? -1 : 1,
          p = halb(true, t, min(1, q), s),
          n = normale(true, min(1, q), s, 0),
          l = 0.055 + 0.065 * wz();
        for (let k = 0; k < 3; k++) p[k] += n[k] * 0.004;
        nimm(p, n, [n[0] * l * 0.1, -l * (0.14 + 0.18 * wz()), l], 0.07 + 0.13 * wz(), 0, 5, [[KO, 1]]);
      }
    };
    // the open mouth is empty: no spark of head or throat lives in it, and palate and floor are a dark lining that hides whatever lies behind
    f.frei = (p) => abs(p[0]) < 0.062 && p[2] > 0.365 && p[1] > 0.985 && p[1] < 1.098;
    // the corners of the mouth: a dark skin that stretches between both halves when they part, with a thin line of light along its edge
    const winkel = (a, u, s) => {
        const t = u * (0.5 - 0.2 * Math.sin(Math.PI * a)),
          o = halb(true, t, 0, s),
          v = halb(false, t, 0, s);
        return o.map((x, k) => x + (v[k] - x) * a);
      },
      dehnt = (a) => {
        const e = a * a * (3 - 2 * a);
        return [
          [KO, 1 - e],
          [SC, e],
        ];
      };
    f.gewand = (F, idx) => {
      for (const s of [-1, 1]) {
        const R = [];
        for (let i = 0; i <= 5; i++) {
          const z = [];
          for (let j = 0; j <= 8; j++) z.push(F(winkel(j / 8, i / 5, s * 0.97), [s, 0, 0], dehnt(j / 8), true));
          R.push(z);
        }
        for (let i = 0; i < 5; i++)
          for (let j = 0; j < 8; j++) idx.push(R[i][j], R[i + 1][j], R[i][j + 1], R[i][j + 1], R[i + 1][j], R[i + 1][j + 1]);
      }
      {
        const R = [],
          ecke = (oben, x) => {
            const a = halb(oben, 0.13, 0, x),
              m = halb(oben, 0.13, (oben ? 0.45 : 0.55) * (1 - x * x), 0);
            return [a[0] * 1.01, m[1], a[2]];
          };
        for (let i = 0; i <= 6; i++) {
          const x = i / 3 - 1,
            o = ecke(true, x),
            v = ecke(false, x),
            z = [];
          for (let j = 0; j <= 6; j++)
            z.push(
              F(
                o.map((q, k) => q + ((v[k] - q) * j) / 6),
                [0, 0, 1],
                dehnt(j / 6),
                true,
              ),
            );
          R.push(z);
        }
        for (let i = 0; i < 6; i++)
          for (let j = 0; j < 6; j++) idx.push(R[i][j], R[i + 1][j], R[i][j + 1], R[i][j + 1], R[i + 1][j], R[i + 1][j + 1]);
      } // the throat behind
      for (const [oben, b, w] of [
        [true, KO, 0.45],
        [false, SC, 0.55],
      ]) {
        const R = [];
        for (let i = 0; i <= 14; i++) {
          const t = (i / 14) * 0.97,
            z = [];
          for (let j = 0; j <= 6; j++) {
            const x = j / 3 - 1,
              a = halb(oben, t, 0, x),
              m = halb(oben, t, w * (1 - x * x), 0);
            z.push(F([a[0] * 1.01, m[1], a[2]], [0, oben ? -1 : 1, 0], [[b, 1]], true));
          }
          R.push(z);
        }
        for (let i = 0; i < 14; i++)
          for (let j = 0; j < 6; j++) idx.push(R[i][j], R[i + 1][j], R[i][j + 1], R[i][j + 1], R[i + 1][j], R[i + 1][j + 1]);
      }
      for (const [oben, b] of [
        [true, KO],
        [false, SC],
      ]) {
        const R = [];
        for (let i = 0; i <= 14; i++) {
          const t = i / 14,
            z = [];
          for (let j = 0; j <= 8; j++) {
            const s = j < 4 ? -1 : 1,
              q = 1 - abs(j - 4) / 4,
              p = halb(oben, t, q, s);
            z.push(F(p, normale(oben, q, j === 4 ? 0 : s, t), [[b, 1]]));
          }
          R.push(z);
        }
        for (let i = 0; i < 14; i++)
          for (let j = 0; j < 8; j++) idx.push(R[i][j], R[i + 1][j], R[i][j + 1], R[i][j + 1], R[i + 1][j], R[i + 1][j + 1]);
      }
    };
    f.t('beinL', [0.085, 0.5, 0.01], [0.115, 0.27, -0.06], 0.098, 0.045, { ...z, w: 0.06 }).t(
      'laufL',
      [0.115, 0.27, -0.07],
      [0.115, 0.05, -0.01],
      0.02,
      0.017,
      { ...z, w: 0.02 },
    );
    for (const [x, zz, l] of [
      [-0.055, 0.15, 1],
      [0.005, 0.175, 1],
      [0.065, 0.145, 1],
      [0.0, -0.12, 1],
    ])
      f.t('zehenL', [0.115, 0.032, 0], [0.115 + x * 0.7, 0.034, zz * 0.62], 0.017, 0.015, { ...z, w: 0.014 }).t(
        'zehenL',
        [0.115 + x * 0.7, 0.034, zz * 0.62],
        [0.115 + x, 0.01, zz],
        0.014,
        0.006,
        { ...z, w: 0.012 },
      );
    f.t('oberarmL', [0.12, 0.79, 0.12], [0.52, 0.8, 0.12], 0.062, 0.04, { ...z, w: 0.06 })
      .t('unterarmL', [0.52, 0.8, 0.12], [0.94, 0.8, 0.12], 0.038, 0.026, { ...z, w: 0.03 })
      .t('handL', [0.94, 0.8, 0.12], [1.2, 0.8, 0.1], 0.026, 0.012, { ...z, w: 0.02 });
    const grad = Math.PI / 180,
      hoch = [0, 1, 0];
    for (const [s, S] of [
      [1, 'L'],
      [-1, 'R'],
    ]) {
      const feder = (name, eltern, x, w, lang, breit, zahl, y = 0.79) => {
        const a = [s * x, y, 0.11],
          d = [s * Math.cos(w * grad), -0.02, -Math.sin(w * grad)];
        if (name) f.k(name, eltern, ...a);
        f.federn.push({ bein: name ?? eltern, a, d: norm(d), n: hoch, lang, breit, zahl, bogen: 0.07 });
      };
      const P = [0.62, 0.8, 0.93, 0.98, 0.95, 0.87, 0.79, 0.73, 0.68, 0.64];
      P.forEach((l, i) => feder(`schwinge${S}${i}`, 'hand' + S, 1.2 - i * 0.029, 14 + i * 7.2, l, i < 5 ? 0.052 : 0.066, 620));
      for (let i = 0; i < 11; i++) feder(`arm${S}${i}`, 'unterarm' + S, 0.92 - i * 0.04, 80 + i * 1.6, 0.6 - i * 0.006, 0.072, 480);
      for (let i = 0; i < 5; i++) feder(`arm${S}${11 + i}`, 'oberarm' + S, 0.46 - i * 0.062, 92 + i * 2, 0.52 - i * 0.035, 0.08, 330); // tertials
      for (let r = 0; r < 3; r++)
        for (let i = 0; i < 17; i++) {
          const x = 1.12 - i * 0.058,
            b =
              x > 0.94
                ? 'schwinge' + S + min(9, Math.round((1.2 - x) / 0.029))
                : x > 0.5
                  ? 'arm' + S + min(10, Math.round((0.92 - min(0.92, x)) / 0.04))
                  : 'arm' + S + min(15, 11 + Math.round(max(0, 0.46 - x) / 0.062));
          feder(
            null,
            b,
            x,
            42 + min(1, i / 6) * 46,
            [0.36, 0.23, 0.13][r] * (i < 3 ? 0.8 : 1),
            0.055,
            [130, 95, 70][r],
            0.8 + 0.01 * (r + 1),
          );
        }
    }
    // wedge tail: the middle feathers are the longest
    for (let i = -5; i <= 5; i++) {
      const w = i * 5.2 * grad,
        l = 0.66 - abs(i) * 0.042,
        a = [i * 0.012, 0.45 - abs(i) * 0.003, -0.36];
      f.k('steuer' + (i + 5), 'schwanz', ...a);
      f.federn.push({
        bein: 'steuer' + (i + 5),
        a,
        d: norm([Math.sin(w), -0.3, -Math.cos(w)]),
        n: norm([0, 1, -0.3]),
        lang: l,
        breit: 0.06,
        zahl: 640,
        bogen: 0.04,
      });
    }
    f.augen.push(['kopf', [0.078, 1.118, 0.372], 0.013, 90], ['kopf', [-0.078, 1.118, 0.372], 0.013, 90]);
    // shaggy throat and a cape of small feathers
    f.straehnen.push(
      {
        lo: [-0.2, 0.68, 0.15],
        hi: [0.2, 1.06, 0.46],
        zahl: 3600,
        fall: 0.35,
        hell: 0.55,
        weg: (p, g, z) => (g[2] < 0.1 ? null : norm([g[0] * 0.5, -0.85, g[2] * 0.45]).map((x) => x * (0.09 + 0.08 * z()))),
      },
      {
        lo: [-0.24, 0.4, -0.4],
        hi: [0.24, 1.18, 0.4],
        zahl: 7000,
        fall: 0.15,
        hell: 0.5,
        weg: (p, g, z) => norm([g[0] * 0.25, -0.45 + g[1] * 0.1, -0.8]).map((x) => x * (0.07 + 0.06 * z())),
      },
    );
    f.fein = [
      [
        [0, 1.09, 0.34],
        [0.13, 0.13, 0.16],
      ],
      [
        [0.115, 0.1, 0.02],
        [0.08, 0.12, 0.16],
      ],
      [
        [-0.115, 0.1, 0.02],
        [0.08, 0.12, 0.16],
      ],
    ];
    f.klein = (p) => (p[2] > 0.36 && p[1] > 0.98 ? 0.3 : p[1] < 0.3 ? 0.4 : 1);
    f.reihe = (p) => p[2] * 0.6 + p[1] * 0.5 - abs(p[0]) * 0.3;
    f.feinTeil = 0.15;
    f.feinHell = 0.34;
    f.hautHell = 1.5;
    f.dunst = 0.35;
    return [f, 0.0125];
  },
  // a being of light: calm face, long hair, a robe that turns into mist. Bones named and posed like the motion recordings (arms out).
  wesen() {
    const f = new Figur(),
      z = { zwei: true };
    f.k('Hips', null, 0, 0.96, 0)
      .k('LowerBack', 'Hips', 0, 0.96, 0)
      .k('Spine', 'LowerBack', 0, 1.09, -0.01)
      .k('Spine1', 'Spine', 0, 1.24, -0.012)
      .k('Neck1', 'Spine1', 0, 1.44, -0.005)
      .k('Head', 'Neck1', 0, 1.525, 0.005)
      .k('kiefer', 'Head', 0, 1.555, 0.03);
    f.paar('Schulter', 'Spine1', 0.02, 1.385, -0.01)
      .paar('Arm', 'SchulterL', 0.165, 1.385, -0.02)
      .paar('Unterarm', 'ArmL', 0.445, 1.385, -0.02)
      .paar('Hand', 'UnterarmL', 0.695, 1.385, -0.02)
      .paar('Finger', 'HandL', 0.785, 1.385, -0.02);
    f.paar('Bein', 'Hips', 0.078, 0.9, 0.01)
      .paar('Unterschenkel', 'BeinL', 0.212, 0.53, 0.01)
      .paar('Fuss', 'UnterschenkelL', 0.35, 0.145, 0.01);
    f.k('gewand0', 'Hips', 0, 0.92, 0);
    for (let i = 1; i < 5; i++) f.k('gewand' + i, 'gewand' + (i - 1), 0, 0.92 - i * 0.21, 0);
    // torso
    f.t('Hips', [0.045, 0.93, 0], [0.05, 0.98, -0.01], 0.102, 0.098, { ...z, s: [1, 1, 0.84], w: 0.06 })
      .t('LowerBack', [0, 1.0, 0], [0, 1.12, 0.0], 0.108, 0.1, { s: [1.08, 1, 0.78], w: 0.07 })
      .t('Spine', [0, 1.12, 0], [0, 1.24, 0.0], 0.1, 0.118, { s: [1.1, 1, 0.8], w: 0.07 })
      .t('Spine1', [0, 1.25, 0.0], [0, 1.34, -0.01], 0.12, 0.105, { s: [1.22, 1, 0.8], w: 0.07 })
      .t('SchulterL', [0.05, 1.375, -0.015], [0.155, 1.388, -0.02], 0.05, 0.047, { ...z, w: 0.06 })
      .t('Spine1', [0.055, 1.265, 0.055], [0.06, 1.285, 0.05], 0.05, 0.045, { ...z, w: 0.06 });
    f.t('Neck1', [0, 1.38, -0.012], [0, 1.52, 0.003], 0.056, 0.049, { w: 0.045 });
    // head and face
    f.t('Head', [0, 1.655, -0.012], [0, 1.645, 0.01], 0.093, 0.088, { s: [0.86, 1.08, 1.04], w: 0.04 })
      .t('Head', [0, 1.6, 0.04], [0, 1.56, 0.052], 0.058, 0.04, { s: [0.98, 1, 1], w: 0.05 })
      .t('kiefer', [0, 1.552, 0.062], [0, 1.545, 0.07], 0.028, 0.024, { w: 0.035 })
      .t('kiefer', [0.04, 1.575, 0.018], [0.018, 1.548, 0.06], 0.026, 0.022, { ...z, w: 0.035 })
      .t('Head', [0.038, 1.612, 0.062], [0.044, 1.616, 0.045], 0.022, 0.02, { ...z, w: 0.035 });
    f.t('Head', [0, 1.648, 0.092], [0, 1.608, 0.113], 0.0085, 0.0135, { w: 0.022 })
      .t('Head', [0.01, 1.604, 0.101], [0.011, 1.604, 0.098], 0.0085, 0.008, { ...z, w: 0.01 })
      .t('Head', [0.013, 1.664, 0.087], [0.042, 1.666, 0.07], 0.01, 0.009, { ...z, w: 0.022 })
      .t('Head', [0.031, 1.642, 0.092], [0.033, 1.642, 0.088], 0.0135, 0.013, { ...z, ab: true, w: 0.022 })
      .t('Head', [0.0315, 1.641, 0.0735], [0.0315, 1.641, 0.0735], 0.0135, 0.0135, { ...z, w: 0.004 });
    f.t('Head', [0, 1.579, 0.0955], [0.016, 1.577, 0.088], 0.0058, 0.0038, { ...z, w: 0.009 })
      .t('kiefer', [0, 1.5695, 0.0935], [0.013, 1.57, 0.087], 0.0068, 0.004, { ...z, w: 0.009 })
      .t('Head', [0, 1.5745, 0.104], [0.019, 1.5745, 0.09], 0.0022, 0.0018, { ...z, ab: true, w: 0.004 });
    // arms, hands with fingers
    f.t('ArmL', [0.16, 1.385, -0.02], [0.3, 1.385, -0.02], 0.046, 0.039, { ...z, w: 0.05 })
      .t('ArmL', [0.3, 1.385, -0.02], [0.445, 1.385, -0.02], 0.039, 0.031, { ...z, w: 0.02 })
      .t('UnterarmL', [0.445, 1.385, -0.02], [0.53, 1.385, -0.02], 0.033, 0.034, { ...z, w: 0.02 })
      .t('UnterarmL', [0.53, 1.385, -0.02], [0.695, 1.385, -0.02], 0.034, 0.02, { ...z, w: 0.02 })
      .t('HandL', [0.7, 1.385, -0.02], [0.765, 1.384, -0.02], 0.021, 0.025, { ...z, s: [1, 0.55, 1.35], w: 0.02 });
    [
      [0.028, 0.078],
      [0.01, 0.088],
      [-0.009, 0.082],
      [-0.027, 0.064],
    ].forEach(([q, l]) =>
      f
        .t('FingerL', [0.775, 1.384, -0.02 + q], [0.775 + l * 0.55, 1.382, -0.02 + q * 1.15], 0.0098, 0.0085, { ...z, w: 0.007 })
        .t('FingerL', [0.775 + l * 0.55, 1.382, -0.02 + q * 1.15], [0.775 + l, 1.376, -0.02 + q * 1.2], 0.0085, 0.0062, { ...z, w: 0.005 }),
    );
    f.t('HandL', [0.715, 1.382, 0.002], [0.752, 1.374, 0.034], 0.0125, 0.0095, { ...z, w: 0.012 }).t(
      'HandL',
      [0.752, 1.374, 0.034],
      [0.782, 1.37, 0.046],
      0.0095,
      0.007,
      { ...z, w: 0.006 },
    );
    f.augen.push(['Head', [0.0315, 1.641, 0.0855], 0.0058, 34], ['Head', [-0.0315, 1.641, 0.0855], 0.0058, 34]);
    const haar = (p, g) => p[1] > 1.6 && !(p[2] > 0.045 && p[1] < 1.705) && !(abs(p[0]) > 0.05 && p[2] > 0.02 && p[1] < 1.67);
    f.straehnen.push({
      lo: [-0.12, 1.58, -0.13],
      hi: [0.12, 1.78, 0.12],
      zahl: 24000,
      fall: 0.9,
      hell: 0.6,
      weg: (p, g, z) =>
        haar(p, g)
          ? (() => {
              const q = locke(p, 1.6),
                o = max(0, g[1] - 0.35);
              return norm([
                g[0] * 0.36 + q[0] * 0.12 + Math.sign(p[0] - 0.012) * o * 0.7,
                -0.86 + g[1] * 0.22 + o * 0.9,
                -0.34 + g[2] * 0.22 + q[2] * 0.12 - o * 0.3,
              ]).map((x) => x * (0.2 + 0.44 * z()) * (1 - 0.4 * o));
            })()
          : null,
    });
    // robe: rings that widen and thin out towards the ground
    const w = wuerfel(3);
    const kb = (n) => f.knochen.findIndex((q) => q.name === n);
    f.gewand = (F, idx) => {
      const R = [];
      for (let i = 0; i <= 26; i++) {
        const t = i / 26,
          b = min(3.999, t * 4.4),
          k = Math.floor(b),
          e = b - k,
          z = [];
        for (let j = 0; j <= 84; j++) {
          const a = (j / 84) * 6.28319,
            c = Math.cos(a),
            s = Math.sin(a),
            falte = 1 + 0.16 * Math.sin(a * 7 + t * 2) + 0.07 * Math.sin(a * 13),
            r = (0.128 + 0.3 * Math.pow(t, 1.25)) * falte,
            d = -(1.12 * Math.cos(a * 7 + t * 2) + 0.9 * Math.cos(a * 13)) * 0.6;
          z.push(
            F([c * r * 1.05, 0.99 - t * 0.93, s * r * 0.88], norm([c + d * -s, 0.25, s + d * c]), [
              [kb('gewand' + k), 1 - e],
              [kb('gewand' + min(4, k + 1)), e],
            ]),
          );
        }
        R.push(z);
      }
      for (let i = 0; i < 26; i++)
        for (let j = 0; j < 84; j++) idx.push(R[i][j], R[i][j + 1], R[i + 1][j], R[i + 1][j], R[i][j + 1], R[i + 1][j + 1]);
    };
    f.nachher = (nimm) => {
      for (let i = 0; i < 30000; i++) {
        const t = Math.pow(w(), 1.15),
          a = w() * 6.2832,
          y = 0.99 - t * 0.93,
          falte = 1 + 0.16 * Math.sin(a * 7 + t * 2) + 0.07 * Math.sin(a * 13),
          r = (0.128 + 0.3 * Math.pow(t, 1.25)) * falte,
          c = Math.cos(a),
          s = Math.sin(a),
          b = min(3.999, t * 4.4),
          k = Math.floor(b),
          e = b - k;
        nimm(
          [c * r * 1.05, y, s * r * 0.88],
          norm([c, 0.25, s]),
          [c * 0.03 - s * 0.05, -0.16 - 0.12 * w(), s * 0.03 + c * 0.05],
          (0.5 + 0.35 * Math.cos(a * 7 + t * 2)) * (1 - 0.55 * t),
          0,
          0,
          k < 4
            ? [
                [f.knochen.findIndex((q) => q.name === 'gewand' + k), 1 - e],
                [f.knochen.findIndex((q) => q.name === 'gewand' + min(4, k + 1)), e],
              ]
            : [],
        );
      }
      for (let i = 0; i < 8000; i++) {
        const l = Math.pow(w(), 0.8),
          a = w() * 6.2832,
          s = w() < 0.5 ? 1 : -1,
          x = 0.2 + l * 0.46,
          r = 0.05 + l * 0.06,
          h = -Math.max(0, Math.cos(a)) * l * 0.2;
        if (Math.cos(a) > 0.93) continue;
        nimm(
          [s * x, 1.385 - Math.cos(a) * r + h, -0.02 + Math.sin(a) * r],
          norm([0, -Math.cos(a), Math.sin(a)]),
          [s * 0.09, -0.05, 0],
          0.45 * (1 - 0.3 * l),
          0,
          0,
          [[f.knochen.findIndex((q) => q.name === (x < 0.445 ? 'Arm' : 'Unterarm') + (s > 0 ? 'L' : 'R')), 1]],
        );
      }
    }; // wide sleeves
    f.fein = [
      [
        [0, 1.62, 0.07],
        [0.075, 0.1, 0.06],
      ],
      [
        [0, 1.62, 0.05],
        [0.1, 0.13, 0.1],
      ],
      [
        [0, 1.6, 0.06],
        [0.09, 0.12, 0.09],
      ],
      [
        [0.77, 1.383, -0.01],
        [0.1, 0.03, 0.06],
      ],
      [
        [-0.77, 1.383, -0.01],
        [0.1, 0.03, 0.06],
      ],
    ];
    f.klein = (p) => (p[1] > 1.5 && p[2] > 0.0 ? 0.07 : abs(p[0]) > 0.68 ? 0.1 : 0.8);
    const nah = (p, q, r) => exp(-((abs(p[0]) - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2) / r / r);
    f.mal = (p) =>
      (1 - 0.7 * nah(p, [0.032, 1.652, 0.088], 0.013)) *
      (1 - 0.8 * nah(p, [0.008, 1.5745, 0.098], 0.01)) *
      (1 - 0.5 * nah(p, [0.034, 1.673, 0.083], 0.009));
    f.feinHell = 0.2;
    f.augenHell = 0.4;
    return [f, 0.009];
  },
};

const wahl = process.argv.slice(2);
for (const n of wahl.length ? wahl : Object.keys(FORMEN)) {
  const [f, z] = FORMEN[n]();
  wolke(n, f);
  baue(n, f, z);
}
