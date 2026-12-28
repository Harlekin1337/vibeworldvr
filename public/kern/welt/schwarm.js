// A flock that is alive: no picture, only the birds and what they do. Every bird has its own temper, small groups have their own mind, they split and find each other again.
// The one hard rule: no bird is ever inside a body (the visitor, the wings, the companion, a storm). They see it coming and go round it; and should one still get too near, it is put outside in the same step.
// Pure numbers without a scene, so that it can be tested by itself (test/game.test.mjs). Metres and seconds, y is up.
const klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  TAU = 6.2831853;
export const GRUPPEN = 9;
export function baueSchwarm(max = 600, z = Math.random) {
  const p = new Float32Array(max * 3),
    v = new Float32Array(max * 3),
    art = new Float32Array(max * 4) /* temper: pace, boldness, wilfulness, chance */,
    bild = new Float32Array(max * 4) /* roll, phase of the wing, how strongly it beats, age (0 just born .. 1) */,
    gruppe = new Uint8Array(max),
    nach = new Float32Array(max),
    geht = new Float32Array(max); /* > 0: it is leaving, seconds left */
  const sinn = Array.from({ length: GRUPPEN }, (_, i) => ({
    a: (i / GRUPPEN) * TAU,
    h: 0,
    w: 14,
    u: z() * 9,
    x: 0,
    y: 0,
    z: 0,
    wa: 0,
    neu: 0,
    kx: 0,
    kz: -1,
  }));
  let n = 0,
    zeit = 0,
    naehe = 1e9,
    kx = 0,
    kz = -1,
    alt = null;
  const netz = new Map(),
    kopf = new Int32Array(max);
  const setz = (i, x, y, zz, vx, vy, vz) => {
    p[i * 3] = x;
    p[i * 3 + 1] = y;
    p[i * 3 + 2] = zz;
    v[i * 3] = vx;
    v[i * 3 + 1] = vy;
    v[i * 3 + 2] = vz;
  };
  const kopiere = (a, b) => {
    for (const [f, k] of [
      [p, 3],
      [v, 3],
      [art, 4],
      [bild, 4],
    ])
      for (let j = 0; j < k; j++) f[b * k + j] = f[a * k + j];
    gruppe[b] = gruppe[a];
    nach[b] = nach[a];
    geht[b] = geht[a];
  };
  const s = {
    p,
    v,
    bild,
    art,
    max,
    get n() {
      return n;
    },
    get bleiben() {
      let k = 0;
      for (let i = 0; i < n; i++) if (!geht[i]) k++;
      return k;
    },
    get naehe() {
      return naehe;
    } /* how close the nearest bird came to the surface of a body in the last step: never below 0 */,
    leer() {
      n = 0;
      alt = null;
    },
    // k birds are born at one place and burst apart
    werde(k, x, y, zz, um = [0, 0, 0], weit = 6) {
      for (let j = 0; j < k && n < max; j++) {
        const i = n++,
          a = z() * TAU,
          h = z() * 1.6 - 0.5,
          q = Math.sqrt(Math.max(0, 1 - h * h)),
          w = weit * (0.5 + z());
        setz(
          i,
          x + Math.cos(a) * q * 0.6,
          y + h * 0.6,
          zz + Math.sin(a) * q * 0.6,
          um[0] + Math.cos(a) * q * w,
          um[1] + h * w,
          um[2] + Math.sin(a) * q * w,
        );
        art.set([0.82 + 0.4 * z(), z(), 0.3 + 0.9 * z(), z()], i * 4);
        bild.set([0, z() * TAU, 1, 0], i * 4);
        gruppe[i] = Math.floor(z() * GRUPPEN);
        nach[i] = 3 + 9 * z();
        geht[i] = 0;
      }
    },
    // k birds leave for good: those nearest to a place, or any
    verliere(k, wo = null) {
      const l = [];
      for (let i = 0; i < n; i++)
        if (!geht[i]) l.push([wo ? (p[i * 3] - wo[0]) ** 2 + (p[i * 3 + 1] - wo[1]) ** 2 + (p[i * 3 + 2] - wo[2]) ** 2 : z(), i]);
      l.sort((a, b) => a[0] - b[0]);
      const weg = l.slice(0, k);
      for (const [, i] of weg) geht[i] = 1.6 + z();
      return weg.length;
    },
    // um: { x, y, z, vx, vy, vz } the one they follow · koerper: [{ x, y, z, r }] · wild 0..1 · nah: distance between them · form: null or one of FORM · unten: height they never go below · angst: [{x,y,z,r}] hunters
    schritt(dt, um, { koerper = [], wild = 0.5, nah = 1, form = null, unten = -1e9, angst = [] } = {}) {
      if (!(dt > 0)) return;
      dt = Math.min(dt, 0.05);
      zeit += dt;
      naehe = 1e9;
      const grenzeA = 60 * dt,
        dvx = klemm(um.vx - (alt?.x ?? um.vx), -grenzeA, grenzeA),
        dvy = klemm(um.vy - (alt?.y ?? um.vy), -grenzeA, grenzeA),
        dvz = klemm(um.vz - (alt?.z ?? um.vz), -grenzeA, grenzeA);
      alt = { x: um.vx, y: um.vy, z: um.vz };
      const V0 = Math.hypot(um.vx, um.vy, um.vz),
        fx = V0 > 0.5 ? um.vx / V0 : 0,
        fz = V0 > 0.5 ? um.vz / V0 : -1,
        fl = Math.hypot(fx, fz) || 1,
        sanft = 1 - Math.exp(-dt / 1.6);
      kx += (fx / fl - kx) * sanft;
      kz += (fz / fl - kz) * sanft;
      const kl = Math.hypot(kx, kz) || 1,
        hx = kx / kl,
        hz = kz / kl;
      // every group wanders on a way of its own around the visitor, mostly where he can see it; now and then one changes its mind
      const weit = (8.5 + 0.95 * Math.sqrt(n)) * nah * (0.8 + 0.5 * wild);
      for (const [k, g] of sinn.entries()) {
        g.u += dt;
        {
          /* every group takes its own time to follow a turn, some at once, some late: otherwise the flock would swing round the visitor like one board */ const e =
            1 - Math.exp(-dt / (0.45 + 2.1 * ((k * 0.618) % 1)));
          g.kx += (fx / fl - g.kx) * e;
          g.kz += (fz / fl - g.kz) * e;
        }
        const gl = Math.hypot(g.kx, g.kz) || 1,
          hx = g.kx / gl,
          hz = g.kz / gl;
        if ((g.neu -= dt) < 0) {
          g.neu = 3 + (7 * z()) / (0.4 + wild);
          g.wa = (0.25 + z()) * (0.35 + 0.7 * wild) * (z() < 0.5 ? -1 : 1);
          g.w = weit * (0.55 + 0.95 * z());
          g.h = (z() - 0.45) * weit * 0.72;
        }
        g.a += g.wa * dt;
        const vorn = Math.cos(g.a);
        g.x += (um.x + (hx * (vorn * 0.62 + 0.86) + -hz * Math.sin(g.a)) * g.w - g.x) * klemm(dt * 1.6);
        g.z += (um.z + (hz * (vorn * 0.62 + 0.86) + hx * Math.sin(g.a)) * g.w - g.z) * klemm(dt * 1.6);
        g.y += (um.y + g.h + Math.sin(g.u * 0.7 + k) * 3 - g.y) * klemm(dt * 1.4);
        g.x += um.vx * dt * 0.92;
        g.y += um.vy * dt * 0.92;
        g.z += um.vz * dt * 0.92;
      }
      const zelle = Math.max(1.5, 3.4 * nah);
      netz.clear();
      const key = (x, y, zz) =>
        ((Math.floor(x / zelle) * 73856093) ^ (Math.floor(y / zelle) * 19349663) ^ (Math.floor(zz / zelle) * 83492791)) | 0;
      for (let i = 0; i < n; i++) {
        const q = key(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
        kopf[i] = netz.get(q) ?? -1;
        netz.set(q, i);
      }
      for (let i = 0; i < n; i++) {
        const o = i * 3,
          x = p[o],
          y = p[o + 1],
          zz = p[o + 2],
          eig = art[i * 4 + 2],
          mut = art[i * 4 + 1],
          g = sinn[gruppe[i]];
        let ax = 0,
          ay = 0,
          az = 0;
        if ((nach[i] -= dt) < 0) {
          nach[i] = (4 + 12 * z()) / (0.35 + wild);
          if (z() < 0.25 + 0.55 * wild) gruppe[i] = Math.floor(z() * GRUPPEN);
        }
        if (geht[i]) {
          geht[i] -= dt;
          if (geht[i] <= 0) {
            n--;
            if (i !== n) kopiere(n, i);
            i--;
            continue;
          }
          ay += 5;
          ax += (x - um.x) * 0.5;
          az += (zz - um.z) * 0.5;
          bild[i * 4 + 3] = klemm(geht[i] / 1.4, 0, bild[i * 4 + 3]);
        }
        // the neighbours it sees, never more than ten: keep apart, fly along, stay together
        let k = 0,
          sx = 0,
          sy = 0,
          sz = 0,
          mx = 0,
          my = 0,
          mz = 0,
          wx = 0,
          wy = 0,
          wz = 0;
        const eng = 1.55 * nah * (0.8 + 0.5 * mut);
        for (let a = -1; a < 2 && k < 10; a++)
          for (let b = -1; b < 2 && k < 10; b++)
            for (let c = -1; c < 2 && k < 10; c++)
              for (let j = netz.get(key(x + a * zelle, y + b * zelle, zz + c * zelle)) ?? -1; j >= 0 && k < 10; j = kopf[j]) {
                if (j === i || j >= n) continue;
                const dx = p[j * 3] - x,
                  dy = p[j * 3 + 1] - y,
                  dz = p[j * 3 + 2] - zz,
                  d2 = dx * dx + dy * dy + dz * dz;
                if (d2 > zelle * zelle * 2.2 || d2 < 1e-9) continue;
                const d = Math.sqrt(d2);
                k++;
                if (gruppe[j] === gruppe[i]) {
                  mx += dx;
                  my += dy;
                  mz += dz;
                  wx += v[j * 3] - v[o];
                  wy += v[j * 3 + 1] - v[o + 1];
                  wz += v[j * 3 + 2] - v[o + 2];
                }
                if (d < eng) {
                  const f = (eng - d) / eng / d;
                  sx -= dx * f;
                  sy -= dy * f;
                  sz -= dz * f;
                }
              }
        if (k) {
          const f = 1 / k,
            al = 1.1 - 0.8 * wild;
          ax += sx * 26 + wx * f * al + mx * f * 0.9;
          ay += sy * 26 + wy * f * al + my * f * 0.9;
          az += sz * 26 + wz * f * al + mz * f * 0.9;
        }
        // where it wants to be: with its group, or in the figure that a rule asks for
        let tx = g.x,
          ty = g.y,
          tz = g.z,
          zug = 0.9 + 0.5 * mut,
          F = form;
        if (F) {
          const q = art[i * 4 + 3],
            r = (5 + 0.55 * Math.sqrt(n)) * nah,
            w = q * TAU + zeit * 0.9;
          let lx = 0,
            ly = 0,
            lz = 0;
          if (F === 'ring') {
            lx = Math.cos(w) * r * 1.5;
            ly = Math.sin(w) * r * 1.5;
            lz = 12;
          } else if (F === 'sphere') {
            const h = 1 - 2 * ((q * 61.8) % 1),
              e = Math.sqrt(1 - h * h);
            lx = Math.cos(w) * e * r;
            ly = h * r;
            lz = 20 + Math.sin(w) * e * r;
          } else if (F === 'arrow') {
            const e = (q * 37.7) % 1,
              m = q < 0.5 ? -1 : 1;
            lx = m * e * r * 2.4;
            ly = 2.5;
            lz = 26 - e * r * 2;
          } else if (F === 'spiral') {
            const e = (q * 53.3) % 1;
            lx = Math.cos(w * 1 + e * 9) * r * (0.7 + 0.5 * e);
            ly = (e - 0.35) * r * 4;
            lz = 14 + Math.sin(w + e * 9) * r * (0.7 + 0.5 * e);
          } else if (F === 'follow') {
            lx = Math.sin(q * 50) * 5;
            ly = 1.5 + Math.cos(q * 90) * 3;
            lz = 7 + 12 * ((q * 17) % 1);
          } else if (F === 'scatter') {
            lx = (x - um.x) * 1.6;
            ly = (y - um.y) * 1.3;
            lz = 0;
          }
          tx = um.x - hz * lx + hx * lz;
          tz = um.z + hx * lx + hz * lz;
          ty = um.y + ly;
          zug = 1.7;
        }
        const dx = tx - x,
          dy = ty - y,
          dz = tz - zz,
          dd = Math.hypot(dx, dy, dz) || 1,
          ruf = zug * Math.min(1, dd / 7) * (dd > 60 ? 2.4 : 1) * 11;
        ax += (dx / dd) * ruf;
        ay += (dy / dd) * ruf;
        az += (dz / dd) * ruf;
        // its own head: slow, wide swings that no other bird has
        const e1 = zeit * (0.5 + 0.7 * eig) + art[i * 4 + 3] * 97,
          e2 = zeit * (0.34 + 0.5 * eig) + art[i * 4 + 3] * 41,
          sw = eig * (2 + 13 * wild);
        ax += (Math.sin(e1) + 0.6 * Math.sin(e1 * 2.3 + 1)) * sw;
        ay += (Math.sin(e2 * 1.3 + 2) + 0.5 * Math.sin(e1 * 1.7)) * sw * 0.55;
        az += (Math.cos(e2) + 0.6 * Math.sin(e2 * 2.1 + 4)) * sw;
        for (const h of angst) {
          const ex = x - h.x,
            ey = y - h.y,
            ez = zz - h.z,
            d = Math.hypot(ex, ey, ez) || 1,
            r = h.r + 9;
          if (d < r) {
            const f = (((r - d) / r) * 70) / d;
            ax += ex * f;
            ay += ey * f;
            az += ez * f;
          }
        }
        if (y < unten + 4) ay += (unten + 4 - y) * 8;
        // a body on its way: seen early, passed at the side where it is already
        const rx = v[o] - um.vx,
          ry = v[o + 1] - um.vy,
          rz = v[o + 2] - um.vz;
        for (const b of koerper) {
          const bx = b.x - x,
            by = b.y - y,
            bz = b.z - zz,
            r = b.r + 0.7 + 0.5 * mut,
            d = Math.hypot(bx, by, bz) || 1e-3;
          if (d > r + 14) continue;
          const fest = b.fest ? 1 : 0,
            ux = fest ? v[o] : rx,
            uy = fest ? v[o + 1] : ry,
            uz = fest ? v[o + 2] : rz,
            uu = ux * ux + uy * uy + uz * uz,
            t = uu > 0.01 ? klemm((bx * ux + by * uy + bz * uz) / uu, 0, 1.5) : 0;
          let qx = ux * t - bx,
            qy = uy * t - by,
            qz = uz * t - bz,
            q = Math.hypot(qx, qy, qz);
          if (q < 1e-3) {
            qx = -uz;
            qy = 0.3;
            qz = ux;
            q = Math.hypot(qx, qy, qz) || 1;
          }
          if (q < r) {
            const f = (((r - q) / r) * 85) / (1 + t * 1.6) / q;
            ax += qx * f;
            ay += qy * f;
            az += qz * f;
          }
          if (d < r) {
            const f = (((r - d) / r) * 120) / d;
            ax -= bx * f;
            ay -= by * f;
            az -= bz * f;
          }
        }
        const al = Math.hypot(ax, ay, az),
          am = 34 + 26 * wild;
        if (al > am) {
          ax *= am / al;
          ay *= am / al;
          az *= am / al;
        }
        // it never stands in the air: relative to the one it follows it has a pace of its own
        const mit = 0.55 + (0.45 * art[i * 4]) / 1.22;
        /* it sees him turn and goes along, one more, one less: nobody would keep up otherwise */ let nx = v[o] + ax * dt + dvx * mit,
          ny = v[o + 1] + ay * dt + dvy * mit,
          nz = v[o + 2] + az * dt + dvz * mit,
          qx = nx - um.vx,
          qy = ny - um.vy,
          qz = nz - um.vz;
        const q = Math.hypot(qx, qy, qz) || 1e-3,
          soll = (4.5 + 5 * wild) * art[i * 4],
          grenze = dd > 60 ? 26 : 13 + 6 * wild,
          neu = Math.min(grenze, q + (Math.max(q * 0.985, soll) - q) * klemm(dt * 3));
        qx *= neu / q;
        qy *= neu / q;
        qz *= neu / q;
        nx = um.vx + qx;
        ny = um.vy + qy * 0.985;
        nz = um.vz + qz;
        const lx = v[o],
          lz = v[o + 2];
        v[o] = nx;
        v[o + 1] = ny;
        v[o + 2] = nz;
        let X = x + nx * dt,
          Y = y + ny * dt,
          Zz = zz + nz * dt;
        for (let mal = 0; mal < 3; mal++)
          for (const b of koerper) {
            const bx = X - b.x,
              by = Y - b.y,
              bz = Zz - b.z,
              d = Math.hypot(bx, by, bz) || 1e-4;
            if (d >= b.r) continue;
            const f = (b.r + 0.002) / d;
            X = b.x + bx * f;
            Y = b.y + by * f;
            Zz = b.z + bz * f;
            const ein =
              ((v[o] - (b.fest ? 0 : um.vx)) * bx + (v[o + 1] - (b.fest ? 0 : um.vy)) * by + (v[o + 2] - (b.fest ? 0 : um.vz)) * bz) / d;
            if (ein < 0) {
              v[o] -= (bx / d) * ein;
              v[o + 1] -= (by / d) * ein;
              v[o + 2] -= (bz / d) * ein;
            }
          }
        if (Y < unten + 0.5) {
          Y = unten + 0.5;
          v[o + 1] = Math.max(0, v[o + 1]);
        }
        p[o] = X;
        p[o + 1] = Y;
        p[o + 2] = Zz;
        for (const b of koerper) naehe = Math.min(naehe, Math.hypot(X - b.x, Y - b.y, Zz - b.z) - b.r);
        // how it looks: leaning into the curve, beating when it climbs or hurries, gliding when it sinks
        const w = Math.hypot(nx, nz) || 1,
          quer = ((nx - lx) * -nz + (nz - lz) * nx) / w / dt,
          m = i * 4;
        bild[m] += (klemm(-quer / 16, -1.15, 1.15) - bild[m]) * klemm(dt * 5);
        const muehe = klemm(0.45 + ny * 0.16 + (al - 16) * 0.02 + 0.35 * Math.sin(zeit * (0.4 + 0.5 * eig) + m));
        bild[m + 2] += (muehe - bild[m + 2]) * klemm(dt * 2.4);
        bild[m + 1] = (bild[m + 1] + dt * (5.5 + 8 * bild[m + 2]) * (0.85 + 0.35 * art[m])) % TAU;
        if (!geht[i]) bild[m + 3] = Math.min(1, bild[m + 3] + dt * 1.1);
      }
    },
    // the whole world moves on by a piece, so that numbers never grow too large
    versetze(dx, dz) {
      for (let i = 0; i < n; i++) {
        p[i * 3] += dx;
        p[i * 3 + 2] += dz;
      }
      for (const g of sinn) {
        g.x += dx;
        g.z += dz;
      }
    },
    stelle(x, y, zz) {
      for (const g of sinn) {
        g.x = x;
        g.y = y;
        g.z = zz;
      }
    },
    // how alike they fly: 1 = all in the same direction at the same moment, 0 = everybody for himself
    gleich(um) {
      let x = 0,
        y = 0,
        zz = 0;
      for (let i = 0; i < n; i++) {
        const a = v[i * 3] - um.vx,
          b = v[i * 3 + 1] - um.vy,
          c = v[i * 3 + 2] - um.vz,
          l = Math.hypot(a, b, c) || 1;
        x += a / l;
        y += b / l;
        zz += c / l;
      }
      return n ? Math.hypot(x, y, zz) / n : 0;
    },
  };
  return s;
}
