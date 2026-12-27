// The landmarks: one shape for each kind of place, drawn only with loose sparks. Metres, the foot at y = 0, the front looks along +z (towards the middle of the lake).
// Every spark: place, zug (where it is carried), bew = [turning round the axis, way of moving (0 swings, 1 flows, 2 twinkles, 3 is a string of the music), phase, pace], hell = brightness.
import { THREE } from '../../vendor/iwsdk.js';
import { wuerfler } from '../luft.js';
const V = THREE.Vector3,
  F = (...x) => new V(...x),
  PI = Math.PI,
  O = F();
function stift(n, saat) {
  const z = wuerfler(saat),
    l = [];
  const s = {
    z,
    l,
    n,
    punkt(p, { zug = O, dreh = 0, art = 0, phase = 0, tempo = 1, hell = 1, streu = 0.05 } = {}) {
      const r = () => (z() + z() + z() - 1.5) * streu;
      l.push([p.x + r(), p.y + r(), p.z + r(), zug.x, zug.y, zug.z, dreh, art, phase, tempo, hell]);
    },
    // along a line; `fliesst` lets the sparks run along it without a seam
    linie(a, b, n, o = {}) {
      const d = b.clone().sub(a),
        k = 6;
      for (let i = 0; i < n; i++) {
        const t = z();
        s.punkt(
          a.clone().addScaledVector(d, t),
          o.fliesst ? { ...o, art: 1, zug: d.clone().divideScalar(k), phase: Math.floor(z() * 9) / 9 } : o,
        );
      }
    },
    kurve(f, n, o = {}) {
      for (let i = 0; i < n; i++) {
        const t = z(),
          p = f(t);
        s.punkt(p, o.fliesst ? { ...o, art: 1, zug: f(t + 0.02).sub(p), phase: z() } : o);
      }
    },
    flaeche(f, n, o = {}) {
      for (let i = 0; i < n; i++) {
        const a = z(),
          b = z();
        s.punkt(f(a, b), typeof o === 'function' ? o(a, b) : o);
      }
    },
  };
  return s;
}
const MACH = {
  // sheets of light, staggered in depth: windows
  oberflaeche(s) {
    const P = [
      [-7.2, 6.4, -2.5, 6.2, 8.6, 0.3],
      [0, 9.6, 0, 8.4, 11.5, 0],
      [7.4, 6.8, -2.2, 6.2, 9.2, -0.3],
      [-3.9, 16.2, -5, 6, 4.6, 0.12],
      [4.6, 16.6, -5, 6.4, 4.2, -0.14],
    ];
    P.forEach(([x, y, z, w, h, a], i) => {
      const o = { zug: F(0, 0.45, 0), phase: i * 0.21, tempo: 0.5 },
        q = (u, v) => F(x + (Math.cos(a) * u * w) / 2, y + (v * h) / 2, z - (Math.sin(a) * u * w) / 2),
        L = (a1, b1, a2, b2, n, hell) => s.linie(q(a1, b1), q(a2, b2), n, { ...o, hell, streu: 0.06 }),
        m = (s.n * w * h) / 280 / 3.2;
      L(-1, -1, 1, -1, m * 0.3, 1.5);
      L(-1, 1, 1, 1, m * 0.34, 1.7);
      L(-1, -1, -1, 1, m * 0.36, 1.5);
      L(1, -1, 1, 1, m * 0.36, 1.5);
      L(-1, 0.78, 1, 0.78, m * 0.16, 0.8);
      s.flaeche((u, v) => q(u * 2 - 1, v * 2 - 1), m * 0.62, { ...o, hell: 0.22 });
      if (h > 5) {
        s.flaeche((u, v) => q(-0.82 + u * 1.64, 0.12 + v * 0.52), m * 0.42, { ...o, hell: 0.75 });
        for (let k = 0; k < 4; k++) L(-0.82, -0.14 - k * 0.2, -0.82 + [1.6, 1.2, 1.45, 0.7][k], -0.14 - k * 0.2, m * 0.1, 1.1);
      }
    });
  },
  // five wheels above each other, what falls between them is counted into the next
  daten(s) {
    for (let i = 0; i < 5; i++) {
      const y = 2 + i * 3.7,
        d = (i % 2 ? -1 : 1) * (0.1 + 0.02 * i),
        r = 7 - 0.28 * i;
      s.kurve((t) => F(Math.cos(t * 2 * PI) * r, y, Math.sin(t * 2 * PI) * r), s.n * 0.085, { dreh: d, hell: 1.5, streu: 0.14 });
      s.kurve((t) => F(Math.cos(t * 2 * PI) * r, y + 0.75, Math.sin(t * 2 * PI) * r), s.n * 0.035, { dreh: d, hell: 1.1, streu: 0.08 });
      for (let k = 0; k < 36; k++)
        if (s.z() < 0.72) {
          const a = (k / 36) * 2 * PI;
          s.linie(F(Math.cos(a) * r * 0.5, y, Math.sin(a) * r * 0.5), F(Math.cos(a) * r * 0.94, y, Math.sin(a) * r * 0.94), s.n * 0.0016, {
            dreh: d,
            hell: 0.55,
            streu: 0.06,
          });
        }
    }
    s.flaeche(
      (u, v) => {
        const a = (Math.floor(u * 22) / 22) * 2 * PI;
        return F(Math.cos(a) * 6.3, 2 + v * 14.8, Math.sin(a) * 6.3);
      },
      s.n * 0.16,
      () => ({ art: 1, zug: F(0, -3.7, 0), tempo: 0.7, phase: s.z(), hell: 0.8, streu: 0.05 }),
    );
  },
  // one gate behind the other, a curtain of light in the last
  anmeldung(s) {
    for (let i = 0; i < 5; i++) {
      const k = 1 - i * 0.13,
        z = -i * 2.6,
        b = 6.4 * k,
        h = 9.5 * k,
        f = (t) => {
          const q = Math.abs(t * 2 - 1),
            se = t < 0.5 ? -1 : 1;
          if (q > 0.52) return F(se * b, h * (1 - (q - 0.52) / 0.48), z);
          const w = q / 0.52;
          return F(se * b * Math.sin((w * PI) / 2) ** 0.85, h + 9 * k * (1 - w ** 1.55), z);
        };
      s.kurve(f, s.n * 0.13 * (1 - i * 0.08), { hell: 1.6 - i * 0.12, streu: 0.22 });
      s.kurve((t) => f(t).multiply(F(1.13, 1.05, 1)), s.n * 0.035, { hell: 0.8, streu: 0.08 });
    }
    s.flaeche(
      (u, v) => {
        const x = (u * 2 - 1) * 2.9;
        return F(x, v * (11 - Math.abs(x) * 1.6), -10.4);
      },
      s.n * 0.24,
      () => ({ art: 1, zug: F(0, -1.6, 0), tempo: 0.5, phase: s.z(), hell: 1.1 }),
    );
  },
  // a crown of paths: every fork is a decision, sparks run outwards to the glowing ends
  logik(s) {
    const ast = (a, r, l, t) => {
      const b = a.clone().addScaledVector(r, l);
      s.linie(a, b, s.n * [0.1, 0.05, 0.026, 0.013, 0.0066, 0.0034][t], {
        fliesst: true,
        tempo: 0.8,
        hell: 1.35 - t * 0.1,
        streu: [0.34, 0.22, 0.14, 0.09, 0.06, 0.05][t],
      });
      if (t === 5) {
        for (let i = 0; i < s.n * 0.0021; i++) s.punkt(b, { art: 2, phase: s.z(), tempo: 1, hell: 2, streu: 0.34 });
        return;
      }
      const n = t === 0 ? 4 : 2,
        w0 = s.z() * 6.28;
      for (let i = 0; i < n; i++) {
        const w = w0 + (i / n) * 2 * PI + (s.z() - 0.5) * 0.5,
          q = r
            .clone()
            .multiplyScalar(1.05)
            .add(F(Math.cos(w) * 0.8, 0.12, Math.sin(w) * 0.8))
            .normalize();
        ast(b, q, l * (t ? 0.78 : 0.64) * (0.9 + 0.2 * s.z()), t + 1);
      }
    };
    ast(F(0, 0, 0), F(0, 1, 0), 6.2, 0);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.28;
      s.kurve((t) => F(Math.cos(a + t) * (0.4 + t * 4.5), 0.15 + 0.7 * (1 - t) ** 3, Math.sin(a + t) * (0.4 + t * 4.5)), s.n * 0.012, {
        hell: 0.8,
        streu: 0.1,
      });
    }
  },
  // a tall lattice, turning slowly into itself
  server(s) {
    const e = (i, k) => {
      const a = i * 0.17 + (k * PI) / 2,
        r = 4.6 - i * 0.16;
      return F(Math.cos(a) * r, 0.6 + i * 1.75, Math.sin(a) * r);
    };
    for (let i = 0; i < 12; i++)
      for (let k = 0; k < 4; k++) {
        s.linie(e(i, k), e(i, k + 1), s.n * 0.0125, { hell: 1.2, streu: 0.07 });
        if (i < 11) {
          s.linie(e(i, k), e(i + 1, k), s.n * 0.0055, { hell: 1.5, streu: 0.08 });
          for (let j = 0; j < 3; j++) {
            const p = e(i, k)
              .lerp(e(i, k + 1), 0.25 + j * 0.25)
              .add(F(0, 0.8, 0));
            if (s.z() < 0.75)
              for (let q = 0; q < s.n * 0.001; q++) s.punkt(p, { art: 2, phase: s.z(), tempo: 0.6, hell: 1.9, streu: 0.12 });
          }
        }
      }
  },
  // a water lily of light, opening on the lake
  bild(s) {
    const blatt = (n, w0, lang, breit, auf, hell, anteil, ph) => {
      for (let i = 0; i < n; i++) {
        const w = w0 + (i / n) * 2 * PI,
          r = F(Math.sin(w), 0, Math.cos(w)),
          q = F(r.z, 0, -r.x),
          o = { phase: ph, tempo: 0.45 },
          f = (t, e) => {
            const b = breit * Math.sin(Math.min(1, t * 1.02) ** 0.72 * PI) * (1 - 0.25 * t),
              h = Math.sin(t * auf) * lang * 0.92,
              v = (1 - Math.cos(t * auf * 0.92)) * lang * 0.62 + t * lang * (1.2 - auf * 0.55);
            return r
              .clone()
              .multiplyScalar(1.1 + v - 0.1 * e * e * b)
              .addScaledVector(q, e * b)
              .setY(0.8 + h - 0.22 * (1 - e * e) * b * 0.6);
          },
          zug = (t) =>
            r
              .clone()
              .multiplyScalar(1.1 * t * t)
              .setY(-0.55 * t * t),
          m = (s.n * anteil) / n;
        for (let k = 0; k < m; k++) {
          const t = s.z() ** 0.85,
            u = s.z();
          let e, h;
          if (u < 0.52) {
            e = s.z() < 0.5 ? -1 : 1;
            h = 1.7;
          } else if (u < 0.78) {
            e = Math.round((s.z() * 2 - 1) * 3) / 4;
            h = 0.75;
          } else {
            e = s.z() * 2 - 1;
            h = 0.35 + 0.5 * t;
          }
          s.punkt(f(t, e), { ...o, zug: zug(t), hell: hell * h * (0.7 + 0.6 * t), streu: u < 0.52 ? 0.07 : 0.05 });
        }
      }
    };
    blatt(11, 0, 12.5, 2.5, 0.62, 0.95, 0.34, 0);
    blatt(9, 0.35, 13.6, 2.5, 1.02, 1.1, 0.32, 0.12);
    blatt(6, 0.1, 13.2, 2.1, 1.34, 1.2, 0.2, 0.24);
    for (let i = 0; i < s.n * 0.1; i++) {
      const w = s.z() * 6.28,
        r = Math.sqrt(s.z()) * 1.7;
      s.punkt(F(Math.cos(w) * r, 1.5 + s.z() * 5.5, Math.sin(w) * r), {
        art: 1,
        zug: F(0, 7, 0),
        tempo: 0.22,
        phase: s.z(),
        hell: 1.7,
        streu: 0.1,
      });
    }
    s.kurve((t) => F(Math.cos(t * 6.283) * 10.5, 0.15, Math.sin(t * 6.283) * 10.5), s.n * 0.03, { hell: 0.8, streu: 0.5 });
  },
  // a half circle of strings that rise and fall like music. The movement is a slow wave of its own; the music sets its pace and lifts it (art 3, dreh = number of the string)
  klang(s) {
    const n = 25;
    for (let i = 0; i < n; i++) {
      const t = (i / (n - 1)) * 2 - 1,
        a = t * 1.15,
        x = Math.sin(a) * 11.5,
        z = 5 - Math.cos(a) * 9,
        h = 5.5 + 16 * Math.exp(-t * t * 3.2) * (0.62 + 0.38 * Math.cos(i * 2.4));
      for (let k = 0; k < s.n * 0.036; k++) {
        const v = Math.floor(s.z() * 26) / 26,
          w = s.z() * 6.28;
        s.punkt(F(x + Math.cos(w) * 0.2, 0.4 + v * h, z + Math.sin(w) * 0.2), {
          zug: F(0, -v * h * 0.42, 0),
          dreh: i,
          art: 3,
          phase: (i * 0.37) % 1,
          tempo: 1.5 + (i % 3) * 0.5,
          hell: 0.45 + 1.5 * v * v,
          streu: 0.09,
        });
      }
    }
  },
  // one ribbon without an end, flowing
  bewegung(s) {
    for (let b = -4; b <= 4; b++)
      s.kurve(
        (t) => {
          const a = t * 2 * PI,
            w = b * 0.3,
            n = a * 1;
          return F(
            Math.sin(a) * 10.5 + Math.cos(n) * w * 0.5,
            10 + Math.sin(2 * a) * 5.4 + Math.cos(a) * w * 1.1,
            Math.cos(a) * 4 + Math.sin(n) * w,
          );
        },
        s.n * 0.105,
        { fliesst: true, tempo: 1.1, hell: Math.abs(b) === 4 ? 1.5 : 0.62, streu: 0.05 },
      );
  },
  // a raven passing by, seen from the side, wings high
  figur(s) {
    const M = F(0, 8.4, 0),
      T = 1.0,
      sl = (p, r, e) => ({ zug: F(-0.9 * r * r, -4.6 * r ** 1.5, e * 1.5 * r * r), phase: -0.1 * r, tempo: T, ...p });
    // body along x: tail left, beak right
    s.flaeche(
      (u, v) => {
        const t = v * 2 - 1,
          r = 1.55 * Math.sqrt(1 - t * t) * (1 + 0.15 * t),
          a = u * 6.283;
        return F(t * 4.6, Math.sin(a) * r * 0.82 + 0.25 * t, Math.cos(a) * r).add(M);
      },
      s.n * 0.13,
      { hell: 0.8 },
    );
    s.flaeche(
      (u, v) => {
        const t = v * 2 - 1,
          r = 1.12 * Math.sqrt(1 - t * t),
          a = u * 6.283;
        return F(5.2 + t * 1.45, 0.75 + Math.sin(a) * r, Math.cos(a) * r * 0.8).add(M);
      },
      s.n * 0.05,
      { hell: 1.15 },
    );
    for (const y of [0.35, -0.05])
      s.kurve((t) => F(6.4 + t * 2.0, 0.95 + y * (1 - t) - 0.55 * t * t, 0).add(M), s.n * 0.013, { hell: 1.9, streu: 0.07 });
    for (let i = -3; i <= 3; i++)
      s.linie(F(-4.2, 0, i * 0.12).add(M), F(-8.6 + Math.abs(i) * 0.5, -0.5 + i * 0.25, i * 0.62).add(M), s.n * 0.013, {
        hell: 0.95,
        streu: 0.11,
      });
    for (const e of [-1, 1]) {
      const arm = (t) => F(1.6 - 1.2 * t + 1.7 * Math.sin(t * PI) - 1.2 * t * t, 1 + 9.6 * t - 1.2 * t * t, e * (1.0 + 5.6 * t)).add(M);
      s.kurve(arm, 0);
      for (let i = 0; i < s.n * 0.055; i++) {
        const t = s.z();
        s.punkt(arm(t), sl({ hell: 1.6, streu: 0.24 }, t, e));
      }
      for (let i = 0; i < 20; i++) {
        const t = 0.05 + (i / 19) * 0.95,
          a = arm(t),
          l = 3.6 + 3.9 * Math.sin(Math.min(1, t * 1.1) * 1.75),
          w = PI + 0.55 - 1.55 * t ** 1.8,
          d = F(Math.cos(w), Math.sin(w) * 0.9, e * 0.18).normalize();
        for (let k = 0; k < s.n * 0.0155; k++) {
          const q = s.z() ** 0.85;
          s.punkt(
            a
              .clone()
              .addScaledVector(d, l * q)
              .add(F(0, (s.z() - 0.5) * 0.3 * (1 - q * 0.5), 0)),
            sl({ hell: 1.05 - 0.45 * q + (s.z() < 0.08 ? 0.9 : 0), streu: 0.05 }, t, e),
          );
        }
      }
    }
  },
  // two rings that hold each other
  verbindung(s) {
    const R = 5.7,
      k = (M, u, v) => {
        s.kurve(
          (t) => {
            const a = t * 2 * PI;
            return M.clone()
              .addScaledVector(u, Math.cos(a) * R)
              .addScaledVector(v, Math.sin(a) * R);
          },
          s.n * 0.28,
          { fliesst: true, tempo: 0.7, hell: 1.15, streu: 0.62 },
        );
        s.kurve(
          (t) => {
            const a = t * 2 * PI,
              w = a * 9,
              r = R + Math.cos(w) * 0.62;
            return M.clone()
              .addScaledVector(u, Math.cos(a) * r)
              .addScaledVector(v, Math.sin(a) * r)
              .addScaledVector(u.clone().cross(v), Math.sin(w) * 0.62);
          },
          s.n * 0.2,
          { hell: 1.5, streu: 0.05 },
        );
      };
    k(F(-3.1, 9.2, 0), F(1, 0.0, 0.12).normalize(), F(0, 1, 0));
    k(F(3.1, 9.2, 0), F(0.55, 0, -0.83).normalize(), F(0.0, 1, 0));
  },
  // a cut stone, and a plane of light that checks it from top to bottom
  pruefung(s) {
    const n = 6,
      e = (r, y, o) =>
        Array.from({ length: n }, (_, i) => F(Math.cos(((i + o) / n) * 2 * PI) * r, y, Math.sin(((i + o) / n) * 2 * PI) * r)),
      a = e(3.6, 17.2, 0.5),
      b = e(7.2, 12.6, 0),
      c = F(0, 1.2, 0),
      o = { hell: 1.45, streu: 0.06 },
      d = s.n * 0.021;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      s.linie(a[i], a[j], d * 0.7, o);
      s.linie(b[i], b[j], d, o);
      s.linie(a[i], b[i], d, o);
      s.linie(a[i], b[j], d, o);
      s.linie(b[i], c, d * 1.7, o);
      s.flaeche(
        (u, v) => {
          if (u + v > 1) {
            u = 1 - u;
            v = 1 - v;
          }
          return b[i]
            .clone()
            .multiplyScalar(1 - u - v)
            .addScaledVector(b[j], u)
            .addScaledVector(c, v);
        },
        d * 0.8,
        { hell: 0.3 },
      );
    }
    s.flaeche(
      (u, v) => {
        const w = u * 6.28,
          r = 8.3 * Math.sqrt(0.75 + 0.25 * v);
        return F(Math.cos(w) * r, 9.6, Math.sin(w) * r);
      },
      s.n * 0.14,
      { zug: F(0, 7.4, 0), tempo: 0.5, hell: 1.3, streu: 0.06 },
    );
  },
  // an open book, its pages breathe
  inhalt(s) {
    for (const e of [-1, 1])
      for (let k = 0; k < 4; k++) {
        const f = (u, v) =>
            F(
              e * (0.2 + u * 8.6),
              5 + 2.3 * Math.sin(u * 2.5) * (1 - k * 0.22) + (v - 0.5) * 9.5 * 0.82 + k * 0.1,
              -(v - 0.5) * 9.5 * 0.5 - k * 0.6,
            ),
          o = { zug: F(0, 0.3, 0), phase: k * 0.1, tempo: 0.5 };
        if (!k)
          for (let r = 0; r < 9; r++) {
            const w = 0.92 - 0.35 * ((r * 7) % 5 === 0);
            s.kurve((t) => f(0.1 + t * (w - 0.1), 0.9 - r * 0.098), s.n * 0.017, { ...o, hell: 1, streu: 0.05 });
          }
        s.kurve((t) => f(t, 0), s.n * 0.02, { ...o, hell: 1.5 });
        s.kurve((t) => f(t, 1), s.n * 0.02, { ...o, hell: 1.5 });
        s.kurve((t) => f(1, t), s.n * 0.022, { ...o, hell: 1.5 });
        if (!k) s.flaeche(f, s.n * 0.06, { ...o, hell: 0.3 });
      }
  },
  sonst(s) {
    for (let i = 1; i < 12; i++) {
      const h = (i / 12) * PI;
      s.kurve(
        (t) => F(Math.cos(t * 6.283) * 7 * Math.sin(h), 9 + 7 * Math.cos(h), Math.sin(t * 6.283) * 7 * Math.sin(h)),
        s.n * 0.085 * Math.sin(h) + 40,
        { dreh: 0.06 * (i % 2 ? 1 : -1), hell: 1.1, streu: 0.1 },
      );
    }
  },
};
export const ARTEN = Object.keys(MACH);
// Returns exactly n sparks in mixed order, so that the first tenth already shows the whole shape (that is what the little map draws).
export function form(art, n) {
  const s = stift(n, 11 + ARTEN.indexOf(art));
  (MACH[art] ?? MACH.sonst)(s);
  const l = s.l;
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(s.z() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  const m = l.length;
  while (l.length < n) l.push(l[Math.floor(s.z() * m)]);
  l.length = n;
  return l;
}
