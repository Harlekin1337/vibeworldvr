// The game itself, without a picture: he flies, reaches lights, passes through rings, keeps away from storms, and a flock grows. Pure numbers, so that a test can fly it too (test/game.test.mjs).
// All of it reads the numbers of the running game `g` in every step (spiel-daten.js). That is why a spoken "faster" is there in the same picture: nothing is built anew, nothing starts from the beginning.
//   const f = baueFlug(zufall); f.beginne(g); f.schritt(dt, g, { turn: -1..1, climb: -1..1, boost: 0..1, blick }) → f.was = what has just happened: ['light', 'ring', 'hit', 'goal', …]
// Metres and seconds. y = 0 is the sea of clouds, -z is where the sun stands. yaw = where he flies to, 0 = -z, positive = to the left.
import { baueSchwarm } from './schwarm.js';
import { regelwerk } from '../spiel-daten.js';
const klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  zu = (x, z, dt, k) => x + (z - x) * (1 - Math.exp(-dt * k));
export function baueFlug(z = Math.random, max = 600) {
  const f = {
    x: 0,
    y: 130,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    lenkt: 0,
    steigt: 0,
    tempo: 0,
    schub: 0,
    zeit: 0,
    sturz: 0 /* 0 = wings carry, 1 = wings folded, he falls */,
    wucht: 0 /* speed that he brought along out of a dive, he can climb on it */,
    ruhe: 130 /* the height he comes to rest at: where he has flown to himself */,
    was: [],
    lichter: [],
    ringe: [],
    stuerme: [],
    winde: [],
    jaeger: [],
    sterne: [],
    spur: [],
    funkt: [] /* bursts for the picture: { x, y, z, n, art } */,
    geschafft: false,
    gefangen: 0,
    treffer: 0,
    laeuft: true,
    form: null,
    formBis: 0,
    helle: 0,
    toene: [],
    regeln: regelwerk(),
    schwarm: baueSchwarm(max, z),
    koerper: [],
    ich: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 },
  };
  let kette = null,
    spurZeit = 0,
    zahl = 0,
    seitTreffer = 9;
  const S = f.schwarm;
  const vorn = (weit, seit, hoch) => {
    const c = Math.cos(f.yaw),
      s = Math.sin(f.yaw);
    return { x: f.x - s * weit + c * seit, y: f.y + hoch, z: f.z - c * weit - s * seit };
  };
  // lights do not lie about anywhere: they come in lines that curve, so that one light already points to the next
  const neuesLicht = (g, nah = false) => {
    if (!kette || kette.n <= 0) {
      const seite = (z() - 0.5) * (nah ? 1 : 1.5);
      kette = {
        n: 3 + Math.floor(z() * 5),
        w: seite,
        d: nah ? 60 + 60 * z() : 150 + 260 * z(),
        b: (z() - 0.5) * 0.28,
        h: (z() - 0.45) * 40,
        s: (z() - 0.5) * 9,
      };
    }
    const k = kette,
      p = vorn(Math.cos(k.w) * k.d, Math.sin(k.w) * k.d, 0);
    k.n--;
    k.d += 34 + 10 * z();
    k.w += k.b * 0.4;
    k.h += k.s;
    return { x: p.x, y: Math.max(28, f.ruhe + k.h), z: p.z, a: 0, u: z() * 9, dx: 0, dz: 0 };
  };
  const neuerRing = (g, letzter) => {
    const d = letzter ? 95 + 50 * z() : 120,
      w = letzter ? klemm(letzter.w + (z() - 0.5) * 0.9, -1.1, 1.1) : 0,
      p = letzter
        ? { x: letzter.x - Math.sin(letzter.yaw + w * 0.5) * d, z: letzter.z - Math.cos(letzter.yaw + w * 0.5) * d }
        : vorn(d, 0, 0);
    return {
      x: p.x,
      z: p.z,
      y: Math.max(34, f.ruhe + (z() - 0.5) * 60),
      yaw: letzter ? letzter.yaw + w : f.yaw,
      w,
      r: 11,
      a: 0,
      auf: 0,
      vorn: null,
    };
  };
  const neuerSturm = (g, nah) => {
    const lockt = g.verb === 'dodge',
      w = (z() - 0.5) * (lockt ? 0.9 : 2),
      p = vorn(Math.cos(w) * (nah ? 260 : 420 + 260 * z()), Math.sin(w) * 420, 0),
      r = 24 + 16 * z(),
      t = lockt ? 7 + g.speed * 0.35 : 3;
    return {
      x: p.x,
      y: Math.max(40, f.ruhe + (z() - 0.5) * (lockt ? 30 : 60)),
      z: p.z,
      r,
      a: 0,
      u: z() * 9,
      vx: Math.sin(f.yaw) * t + (z() - 0.5) * 4,
      vz: Math.cos(f.yaw) * t + (z() - 0.5) * 4,
      v: 1 + Math.floor(z() * 4),
      nah: 0,
    };
  };
  const neuerWind = (g) => {
    const w = (z() - 0.5) * 1.6,
      d = 160 + 260 * z(),
      p = vorn(Math.cos(w) * d, Math.sin(w) * d, 0);
    return { x: p.x, z: p.z, r: 20, a: 0, u: z() * 9 };
  };
  const neuerJaeger = () => {
    const p = vorn(-60 + 200 * z(), (z() < 0.5 ? -1 : 1) * 130, 40);
    return { ...p, vx: 0, vy: 0, vz: 0, a: 0, satt: 2 + 3 * z(), u: z() * 9, scheu: 0 };
  };
  const neuerStern = (g) => {
    const p = vorn(260 + 240 * z(), (z() - 0.5) * 380, 90 + 70 * z());
    return { ...p, vx: (z() - 0.5) * 26, vy: -15 - 9 * z(), vz: (z() - 0.5) * 26, a: 0, u: z() * 9 };
  };
  const bringt = (n, x, y, zz) => {
    const vor = S.n;
    S.werde(Math.min(n, max - S.n), x, y, zz, [f.vx, f.vy, f.vz], 7);
    f.funkt.push({ x, y, z: zz, n, art: 'vogel' });
    return S.n - vor;
  };
  const verliert = (n, wo) => {
    if (n <= 0) return 0;
    const k = S.verliere(Math.min(n, S.bleiben), wo);
    return k;
  };
  const halte = (l, n, neu, weg) => {
      for (let i = l.length - 1; i >= 0; i--) if (weg(l[i])) l.splice(i, 1);
      while (l.length < n) l.push(neu(l.at(-1)));
      if (l.length > n) l.length = n;
    },
    hinten = (o, d) => {
      const dx = o.x - f.x,
        dz = o.z - f.z;
      return -(dx * -Math.sin(f.yaw) + dz * -Math.cos(f.yaw)) > d || dx * dx + dz * dz > 900 * 900;
    };
  f.lage = () => ({ height: f.y, flock: zahl, speed: f.tempo, turn: f.lenkt });
  f.beginne = (g, { schwarm = 0 } = {}) => {
    Object.assign(f, {
      x: 0,
      y: g.height,
      z: 0,
      yaw: 0,
      lenkt: 0,
      steigt: 0,
      vy: 0,
      tempo: g.speed,
      vx: 0,
      vz: -g.speed,
      zeit: 0,
      geschafft: false,
      gefangen: 0,
      treffer: 0,
      schub: 0,
      sturz: 0,
      wucht: 0,
      ruhe: g.height,
      form: null,
      helle: 0,
      regeln: regelwerk(),
    });
    hoeheAlt = g.height;
    for (const l of [f.lichter, f.ringe, f.stuerme, f.winde, f.jaeger, f.sterne, f.spur, f.funkt, f.was, f.toene]) l.length = 0;
    kette = null;
    S.leer();
    S.stelle(0, g.height + 5, -20);
    if (schwarm) S.werde(schwarm, 0, g.height + 4, -22, [0, 0, -g.speed], 8);
    zahl = schwarm;
    f.was.push('start');
    start = true;
  };
  let start = true,
    hoeheAlt = 130;
  f.schritt = (dt, spiel, tun = {}) => {
    if (!(dt > 0)) return f;
    dt = Math.min(dt, 0.05);
    if (!start) f.was.length = 0;
    start = false;
    f.funkt.length = f.toene.length = 0;
    f.zeit += dt;
    seitTreffer += dt;
    const g = f.regeln.werte(spiel);
    f.g = g;
    // ---- flying. The hands say where to, the numbers say how: turn = how quickly it follows, weight = how much climbing costs and diving gives
    f.lenkt = zu(f.lenkt, klemm(tun.turn ?? 0, -1, 1), dt, 2.2 + 2.2 * g.turn);
    f.steigt = zu(f.steigt, klemm(tun.climb ?? 0, -1, 1), dt, 2.4 + 1.4 * g.turn);
    f.schub = Math.max(0, f.schub - dt / 3.2);
    f.yaw -= f.lenkt * g.turn * 0.85 * dt;
    let hub = 0;
    for (const w of f.winde) {
      const d = Math.hypot(w.x - f.x, w.z - f.z);
      if (d < w.r) {
        hub = 1 - (d / w.r) * 0.5;
        if (!w.nah) f.was.push('wind');
        w.nah = 1;
      } else w.nah = 0;
    }
    const frei = f.steigt * (12 + g.speed * 0.62) + hub * 24 - g.weight * 7 * klemm(1.15 - f.tempo / g.speed, 0, 1),
      mitte = Math.abs(f.steigt) < 0.12 && !hub && f.wucht < 3 ? klemm((f.ruhe - f.y) * 0.16, -7, 7) : 0,
      grund = g.floor === 'water' ? 9 : 34;
    // the dive, as a falcon does it: wings to the body, and where he looks is where he falls. What he gains in speed stays with him when he spreads them again, and carries him up
    f.sturz = zu(f.sturz, klemm(tun.dive ?? 0) * klemm((f.y - grund - 6) / 45), dt, tun.dive > f.sturz ? 2.6 : 3.6);
    const neig = f.sturz * 1.12,
      faellt = Math.sin(neig);
    f.wucht = klemm(
      f.wucht + (24 * faellt - f.wucht * (0.1 + 0.22 * (1 - f.sturz)) - Math.max(0, f.vy) * 0.55 * (1 - f.sturz)) * dt,
      0,
      16 + g.speed * 1.9,
    );
    if (g.height !== hoeheAlt) {
      f.ruhe = hoeheAlt = g.height;
    } else if (Math.abs(f.steigt) > 0.12 || f.sturz > 0.15 || hub || f.wucht > 3) f.ruhe = klemm(f.y, grund + 12, 560);
    f.vy = zu(
      f.vy,
      (frei + mitte + Math.max(0, f.steigt) * f.wucht * 0.85) * (1 - f.sturz) - faellt * (g.speed + f.wucht),
      dt,
      1.7 + 1.6 * f.sturz,
    );
    f.vy += klemm(tun.flap ?? 0) * 26 * dt;
    {
      const tief = -Math.sqrt(Math.max(0, 2 * 26 * (f.y - grund)));
      if (f.vy < tief) f.vy = tief;
    }
    /* nobody ever crashes: the air above the ground carries him out of it */ if (f.y < grund && f.vy < 4) f.vy = zu(f.vy, 4, dt, 5);
    if (f.y > 620 && f.vy > 0) f.vy = zu(f.vy, -3, dt, 3);
    f.tempo =
      zu(
        f.tempo,
        (g.speed * (1 + 0.55 * f.schub + 0.4 * klemm(tun.boost ?? 0, -0.7, 1)) + f.wucht) * Math.cos(neig) -
          f.vy * g.weight * 1.1 * (1 - f.sturz),
        dt,
        1.3 + 1.2 * f.sturz,
      ) +
      klemm(tun.flap ?? 0) * 9 * dt;
    f.tempo = Math.max(2, f.tempo);
    let ax = -Math.sin(f.yaw) * f.tempo,
      az = -Math.cos(f.yaw) * f.tempo;
    for (const t of tun.tuerme ?? []) {
      const dx = f.x - t.x,
        dz = f.z - t.z,
        r = t.w * 0.3,
        d = Math.hypot(dx, dz) || 1;
      if (d < r && f.y < t.w * 0.62) {
        const k = ((r - d) / r) * 26;
        ax += (dx / d) * k;
        az += (dz / d) * k;
      }
    }
    f.vx = zu(f.vx, ax, dt, 6);
    f.vz = zu(f.vz, az, dt, 6);
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.z += f.vz * dt;
    // ---- what is in the air
    halte(
      f.lichter,
      g.verb === 'dodge' ? Math.min(6, Math.round(g.lights / 3)) : Math.round(g.lights),
      () => neuesLicht(g, f.zeit < 1 && f.lichter.length < 6),
      (o) => o.weg || hinten(o, 45),
    );
    const greif = 4.5 + 3.4 * g.size;
    for (const l of f.lichter) {
      l.a = Math.min(1, l.a + dt * 0.8);
      const dx = f.x - l.x,
        dy = f.y - l.y,
        dz = f.z - l.z,
        d = Math.hypot(dx, dy, dz);
      if (g.drift > 0 && d < 70) {
        const k = g.drift * (1 - d / 70) * 26 * dt,
          q = Math.hypot(dx, dz) || 1;
        l.x += (-dz / q) * k * (l.u > 4.5 ? 1 : -1);
        l.z += (dx / q) * k * (l.u > 4.5 ? 1 : -1);
      }
      l.y += Math.sin(f.zeit * 0.9 + l.u) * 0.6 * dt;
      if (d < 26 && d > greif) {
        const k = (dt * 9 * (1 - d / 26)) / d;
        l.x += dx * k;
        l.y += dy * k;
        l.z += dz * k;
      }
      /* the last bit it comes by itself: nobody likes to miss by a hand */ if (d < greif) {
        l.weg = true;
        f.gefangen++;
        f.was.push('light');
        f.schub = Math.min(1, f.schub + 0.28);
        if (g.verb !== 'dodge' || true) bringt(Math.round(g.birds), l.x, l.y, l.z);
      }
    }
    const nR = Math.max(g.blocks.rings ?? 0, g.verb === 'lead' ? 5 : 0);
    halte(
      f.ringe,
      nR,
      (a) => neuerRing(g, a),
      (o) => o.auf > 1.6 || hinten(o, 70),
    );
    for (const r of f.ringe) {
      r.a = Math.min(1, r.a + dt * 0.7);
      if (r.auf) {
        r.auf += dt;
        continue;
      }
      const nx = -Math.sin(r.yaw),
        nz = -Math.cos(r.yaw),
        s = (f.x - r.x) * nx + (f.z - r.z) * nz;
      if (r.vorn !== null && r.vorn < 0 && s >= 0) {
        const q = Math.hypot(f.x - r.x - nx * s, f.y - r.y, f.z - r.z - nz * s);
        if (q < r.r) {
          r.auf = 0.01;
          f.was.push('ring');
          f.schub = 1;
          f.funkt.push({ x: r.x, y: r.y, z: r.z, n: 30, art: 'ring' });
          if (g.verb === 'lead') bringt(Math.round(g.birds * 1.4), r.x, r.y, r.z);
        }
      }
      r.vorn = s;
    }
    const nS = Math.max(g.blocks.storms ?? 0, g.verb === 'dodge' ? 4 : 0) + (g.verb === 'dodge' ? Math.min(6, Math.floor(f.zeit / 25)) : 0);
    halte(
      f.stuerme,
      nS,
      () => neuerSturm(g, false),
      (o) => hinten(o, 90),
    );
    for (const s of f.stuerme) {
      s.a = Math.min(1, s.a + dt * 0.4);
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      const d = Math.hypot(s.x - f.x, s.y - f.y, s.z - f.z);
      s.nah = klemm(1 - (d - s.r) / 60);
      if (d < s.r * 0.78 && s.a > 0.6 && seitTreffer > 1.6) {
        seitTreffer = 0;
        f.treffer++;
        f.was.push('hit');
        f.helle = 1;
        f.schub = 0;
        f.tempo *= 0.6;
        f.funkt.push({ x: f.x, y: f.y, z: f.z, n: verliert(Math.round(g.loss), [f.x, f.y, f.z]), art: 'treffer' });
      }
    }
    halte(
      f.winde,
      g.blocks.winds ?? 0,
      () => neuerWind(g),
      (o) => hinten(o, 60),
    );
    for (const w of f.winde) w.a = Math.min(1, w.a + dt * 0.6);
    halte(
      f.sterne,
      g.blocks.stars ?? 0,
      () => neuerStern(g),
      (o) => o.weg || o.y < 5 || hinten(o, 80),
    );
    for (const s of f.sterne) {
      s.a = Math.min(1, s.a + dt);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (Math.hypot(s.x - f.x, s.y - f.y, s.z - f.z) < greif + 5) {
        s.weg = true;
        f.was.push('light');
        f.gefangen++;
        bringt(Math.round(g.birds * 2), s.x, s.y, s.z);
      }
    }
    // hunters go for the flock and shy away from the one who flies at them
    halte(f.jaeger, g.blocks.hunters ?? 0, neuerJaeger, () => false);
    for (const j of f.jaeger) {
      j.a = Math.min(1, j.a + dt * 0.5);
      j.satt -= dt;
      j.scheu -= dt;
      let zx = f.x,
        zy = f.y + 12,
        zz = f.z;
      if (j.satt < 0 && S.n) {
        const i = Math.floor(j.u * 97) % S.n;
        zx = S.p[i * 3];
        zy = S.p[i * 3 + 1];
        zz = S.p[i * 3 + 2];
      } else {
        const w = f.zeit * 0.35 + j.u;
        zx += Math.cos(w) * 70;
        zz += Math.sin(w) * 70;
        zy += 14;
      }
      const dx = zx - j.x,
        dy = zy - j.y,
        dz = zz - j.z,
        d = Math.hypot(dx, dy, dz) || 1,
        mx = j.x - f.x,
        my = j.y - f.y,
        mz = j.z - f.z,
        m = Math.hypot(mx, my, mz) || 1;
      if (m < 16 && j.scheu < 0) {
        j.scheu = 3.5;
        j.satt = 5;
        f.was.push('scare');
      }
      const v = j.scheu > 0 ? 30 : 12 + g.speed * 0.5,
        sx = j.scheu > 0 ? mx / m : dx / d,
        sy = j.scheu > 0 ? 0.3 : dy / d,
        sz = j.scheu > 0 ? mz / m : dz / d;
      j.vx = zu(j.vx, f.vx + sx * v, dt, 1.6);
      j.vy = zu(j.vy, sy * v, dt, 1.6);
      j.vz = zu(j.vz, f.vz + sz * v, dt, 1.6);
      j.x += j.vx * dt;
      j.y += j.vy * dt;
      j.z += j.vz * dt;
      if (d < 3.5 && j.satt < 0) {
        j.satt = 6 + 4 * z();
        j.u = z() * 9;
        if (verliert(Math.max(1, Math.round(g.loss / 2)), [j.x, j.y, j.z])) {
          f.treffer++;
          f.was.push('hit');
        }
      }
    }
    if (g.verb === 'dodge' && f.zeit > 3 && Math.floor(f.zeit / 4) !== Math.floor((f.zeit - dt) / 4)) {
      const p = vorn(30, (z() - 0.5) * 30, 8);
      bringt(Math.round(g.birds), p.x, p.y, p.z);
    }
    spurZeit += dt;
    if (g.blocks.trail && spurZeit > 0.05) {
      spurZeit = 0;
      f.spur.push({ x: f.x, y: f.y - 0.5, z: f.z, t: f.zeit, l: f.lenkt });
      if (f.spur.length > 150) f.spur.shift();
    } else if (!g.blocks.trail && f.spur.length) f.spur.shift();
    // ---- the rules that were written for this game
    zahl = S.bleiben;
    for (const d of f.regeln.lauf(spiel, dt, f.was, f.lage()))
      switch (d.what) {
        case 'flock':
          f.form = d.form;
          f.formBis = f.zeit + d.for;
          break;
        case 'birds':
          if (d.add > 0) {
            const p = vorn(24, (z() - 0.5) * 20, 4);
            bringt(d.add, p.x, p.y, p.z);
          } else verliert(-d.add, null);
          break;
        case 'spawn':
          if (d.block === 'light')
            for (let i = 0; i < d.n; i++) {
              const w = (i / d.n) * 6.28,
                p = vorn(70 + 20 * z(), Math.cos(w) * 22, Math.sin(w) * 14);
              f.lichter.unshift({ ...p, a: 0, u: z() * 9 });
            }
          else if (d.block === 'star') for (let i = 0; i < d.n; i++) f.sterne.unshift(neuerStern(g));
          else if (d.block === 'ring') f.ringe.unshift(neuerRing(g, null));
          break;
        case 'flash':
          f.helle = Math.max(f.helle, d.strength);
          break;
        case 'tone':
          f.toene.push(d.note);
          break;
        case 'push':
          f.vy += d.up;
          f.tempo += d.ahead;
          f.schub = Math.min(1, f.schub + d.ahead / 20);
          break;
      }
    if (f.formBis < f.zeit) f.form = null;
    f.helle = Math.max(0, f.helle - dt * 1.6);
    // ---- the flock: it flies with him, and nothing of it ever flies through him. He is one ball from the hips to above the head and one at each hand
    Object.assign(f.ich, { x: f.x, y: f.y, z: f.z, vx: f.vx, vy: f.vy, vz: f.vz });
    const K = f.koerper;
    K.length = 0;
    K.push({ x: f.x, y: f.y, z: f.z, r: 1.35 });
    for (const h of tun.haende ?? [])
      K.push({ x: h.x, y: h.y, z: h.z, r: 1.1 }); /* half a wing longer than the hand: no feather goes through it */
    if (tun.begleiter) K.push(tun.begleiter);
    for (const s of f.stuerme)
      if (s.a > 0.5 && Math.hypot(s.x - f.x, s.z - f.z) < 130) K.push({ x: s.x, y: s.y, z: s.z, r: s.r * 0.8, fest: 1 });
    S.schritt(dt, f.ich, {
      koerper: K,
      wild: g.wild,
      nah: g.close,
      form: f.form,
      unten: g.floor === 'water' ? 3 : 12,
      angst: f.jaeger.map((j) => ({ x: j.x, y: j.y, z: j.z, r: 5 })),
    });
    zahl = S.bleiben;
    if (!f.geschafft && zahl >= g.goal) {
      f.geschafft = true;
      f.was.push('goal');
    }
    return f;
  };
  Object.defineProperty(f, 'zahl', { get: () => zahl });
  return f;
}
