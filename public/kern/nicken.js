// Yes and no with the head. The headset knows the posture of the head exactly and at once, so a nod is an answer without hands and without waiting.
//   baueNicken() -> { bild(dt, blick, hoert) -> 'ja' | 'nein' | null, zuletzt }
// It only listens while somebody really waits for an answer (hoert): otherwise every friendly nod while listening would count. For things that can be undone only, like "go on".
const GRAD = 180 / Math.PI,
  dreh = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// JA: down-up-down (or the other way round), or one clear nod down and up again. NEIN: to and fro at least three times. All in degrees and seconds; estimated, every answer is written to leistung.log to set them right
export const MASS = { ja: 5, jaEins: 7, jaMax: 32, nein: 9, neinMax: 50, zug: 0.55, jaZeit: 1.5, einsZeit: 1.0, neinZeit: 2.0 };

// turning points of one angle: a new one counts as soon as the head has come back by more than `mass` from the furthest point
function wendungen(mass) {
  let p = [],
    ext = null,
    sinn = 0;
  return {
    leer() {
      p = [];
      ext = null;
      sinn = 0;
    },
    get p() {
      return p;
    },
    nimm(t, x) {
      if (!ext) {
        ext = { t, x, ab: t };
        p = [{ t, x }];
        return;
      }
      if (!sinn) {
        const a = p[0];
        if (Math.abs(x - a.x) < mass * 0.35) {
          a.t = t;
          a.x += (x - a.x) * 0.1;
        } else if (Math.abs(x - a.x) >= mass) sinn = Math.sign(x - a.x);
        ext = { t, x };
        return;
      }
      if ((x - ext.x) * sinn >= 0) {
        ext = { t, x };
        return;
      }
      if ((ext.x - x) * sinn >= mass) {
        p.push(ext);
        if (p.length > 8) p.shift();
        sinn = -sinn;
        ext = { t, x };
      }
    },
    // the swings up to now, the running one included
    zuege() {
      const q = ext && sinn ? [...p, ext] : p,
        z = [];
      for (let i = 1; i < q.length; i++) z.push({ von: q[i - 1].t, bis: q[i].t, weit: q[i].x - q[i - 1].x, x: q[i - 1].x });
      return z;
    },
  };
}

export function baueNicken() {
  const hoch = wendungen(MASS.ja),
    quer = wendungen(MASS.nein);
  let t = 0,
    g0 = null,
    gier = 0,
    spur = [],
    ruhe = 0;
  const leer = () => {
      hoch.leer();
      quer.leer();
      spur = [];
      g0 = null;
    },
    spanne = (ab, k) => {
      let a = 1e9,
        b = -1e9;
      for (const s of spur)
        if (s.t >= ab) {
          a = Math.min(a, s[k]);
          b = Math.max(b, s[k]);
        }
      return b - a;
    };
  const api = {
    zuletzt: null,
    leer,
    bild(dt, blick, hoert) {
      t += dt;
      ruhe -= dt;
      if (!hoert || ruhe > 0) {
        if (spur.length) leer();
        return null;
      }
      const n = Math.asin(Math.max(-1, Math.min(1, blick.y))) * GRAD,
        g = Math.atan2(-blick.x, -blick.z);
      gier = g0 === null ? 0 : gier + dreh(g - g0) * GRAD;
      g0 = g;
      spur.push({ t, n, g: gier });
      while (spur.length && spur[0].t < t - 2.2) spur.shift();
      hoch.nimm(t, n);
      quer.nimm(t, gier);
      const wie = (was, z) => {
        const ab = z[0].von,
          a = { was, grad: +Math.max(...z.map((q) => Math.abs(q.weit))).toFixed(1), dauer: +(t - ab).toFixed(2), zuege: z.length };
        api.zuletzt = a;
        leer();
        ruhe = 0.8;
        return was;
      };
      const zh = hoch.zuege(),
        zq = quer.zuege(),
        flott = (z) => z.every((q) => q.bis - q.von < MASS.zug);
      const n3 = zq.slice(-3);
      if (
        n3.length === 3 &&
        t - n3[0].von < MASS.neinZeit &&
        flott(n3) &&
        n3.every((q) => Math.abs(q.weit) >= MASS.nein && Math.abs(q.weit) < MASS.neinMax) &&
        spanne(n3[0].von, 'n') < 0.5 * spanne(n3[0].von, 'g')
      )
        return wie('nein', n3);
      const j3 = zh.slice(-3);
      if (
        j3.length === 3 &&
        t - j3[0].von < MASS.jaZeit &&
        flott(j3) &&
        j3.every((q) => Math.abs(q.weit) >= MASS.ja && Math.abs(q.weit) < MASS.jaMax) &&
        spanne(j3[0].von, 'g') < 0.5 * spanne(j3[0].von, 'n')
      )
        return wie('ja', j3);
      // a single nod: down and back to where it began, then still for a moment. A look down at the watch goes deeper and stays there
      const j2 = zh.slice(-2);
      if (
        j2.length === 2 &&
        j2[0].weit < 0 &&
        t - j2[0].von < MASS.einsZeit + 0.25 &&
        j2[1].bis - j2[0].von < MASS.einsZeit &&
        t - j2[1].bis > 0.12 &&
        j2.every((q) => Math.abs(q.weit) >= MASS.jaEins && Math.abs(q.weit) < MASS.jaMax) &&
        Math.abs(j2[0].weit + j2[1].weit) < 0.4 * Math.abs(j2[0].weit) &&
        spanne(j2[0].von, 'g') < 0.5 * spanne(j2[0].von, 'n')
      )
        return wie('ja', j2);
      return null;
    },
  };
  return api;
}
