// How the shapes live: walking, flying, looking at the visitor, listening, talking with the body. Every shape shares the same moods, so any of them can take over at any time.
import { THREE } from '../vendor/iwsdk.js';
import { boden, hoehe } from './gelaende.js';
const V = THREE.Vector3,
  Q = THREE.Quaternion,
  E = THREE.Euler,
  M = THREE.Matrix4,
  _q = new Q(),
  _q2 = new Q(),
  _q3 = new Q(),
  _e = new E(),
  _v = new V(),
  _w = new V(),
  _u = new V(),
  _m = new M(),
  _m2 = new M(),
  _m3 = new M(),
  X = new V(1, 0, 0),
  Y = new V(0, 1, 0);
const zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  klemm = (x, a, b) => Math.max(a, Math.min(b, x)),
  weich = (x) => {
    x = klemm(x, 0, 1);
    return x * x * (3 - 2 * x);
  },
  winkel = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  PI = Math.PI;
const dreh = (o, x = 0, y = 0, z = 0, folge = 'YXZ') => {
  o.quaternion.setFromEuler(_e.set(x, y, z, folge));
  return o;
};
// a value with weight: f = [value, speed]; it starts and stops softly and never overshoots, at any frame time
const feder = (f, ziel, dt, w) => {
  const n = 1 + w * dt;
  f[1] = (f[1] + w * w * dt * (ziel - f[0])) / (n * n);
  return (f[0] += f[1] * dt);
};
// the same with a little swing left in it (d < 1)
const schwing = (f, ziel, dt, w, d) => {
  f[1] = (f[1] + w * w * dt * (ziel - f[0])) / (1 + 2 * d * w * dt + w * w * dt * dt);
  return (f[0] += f[1] * dt);
};

// a lift that begins and ends without a jerk
const bogen = (s) => Math.pow(Math.max(0, Math.sin(PI * s)), 1.5);

// turns a head towards a point, never further than a neck can; s = how eager
class Blick {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.fa = [0, 0];
    this.fb = [0, 0];
  }
  get a() {
    return this.fa[0];
  }
  get b() {
    return this.fb[0];
  }
  folge(gruppe, kopfhoehe, ziel, dt, s = 4, aus = 0, nick = 0) {
    gruppe.worldToLocal(_v.copy(ziel));
    const a = Math.atan2(_v.x, _v.z),
      b = -Math.atan2(_v.y - kopfhoehe, Math.hypot(_v.x, _v.z));
    feder(this.fa, (Math.abs(a) > 2.5 ? 0 : klemm(a, -this.w, this.w)) + aus, dt, s);
    feder(this.fb, klemm(b, -this.h, this.h) + nick, dt, s);
  }
}
// a wandering value that never repeats
const wander = (t, s) => Math.sin(t * 0.37 + s) * 0.5 + Math.sin(t * 0.83 + s * 2.3) * 0.3 + Math.sin(t * 1.71 + s * 4.1) * 0.2;

// Feet that stay where they were put. A clock of steps lifts them one after the other and sets each down where the body is about to be; a foot on the ground does not move at all.
// folge = when in the round each foot steps, hx/hz = its place under the body, auf = how far through the air (-1: it stands), last = how much weight it carries
class Fuesse {
  constructor(folge, grund) {
    const n = (this.n = folge.length);
    this.folge = folge;
    this.grund = grund;
    this.ort = folge.map(() => new V());
    this.von = folge.map(() => new V());
    this.hx = new Float32Array(n);
    this.hz = new Float32Array(n);
    this.auf = new Float32Array(n).fill(-1);
    this.ab = new Float32Array(n);
    this.last = new Float32Array(n).fill(1);
    this.uhr = 0;
    this.laeuft = false;
    this.steht = false;
  }
  heim(i, ort, a, aus = _u) {
    const s = Math.sin(a),
      c = Math.cos(a);
    aus.set(ort.x + c * this.hx[i] + s * this.hz[i], 0, ort.z - s * this.hx[i] + c * this.hz[i]);
    aus.y = this.grund(aus.x, aus.z);
    return aus;
  }
  stelle(ort, a) {
    for (let i = 0; i < this.n; i++) {
      this.heim(i, ort, a, this.ort[i]);
      this.auf[i] = -1;
      this.last[i] = 1;
    }
    this.laeuft = false;
    this.steht = true;
  }
  fehler(i, ort, a) {
    this.heim(i, ort, a);
    return Math.hypot(_u.x - this.ort[i].x, _u.z - this.ort[i].z);
  }
  // tempo along a, om = turning speed, f = rounds per second, stand = share of the round on the ground, hub = lift, tol = what may stay crooked when standing still
  schreite(dt, ort, a, tempo, om, f, stand, hub, tol) {
    let schlimm = 0,
      wer = 0,
      luft = false;
    for (let i = 0; i < this.n; i++) {
      const e = this.fehler(i, ort, a);
      if (e > 1.3) {
        this.stelle(ort, a);
        return;
      }
      if (e + (i % 2 ? 0 : 0.02) > schlimm) {
        schlimm = e;
        wer = i;
      }
      luft ||= this.auf[i] >= 0;
    }
    const geht = tempo > 0.05 || Math.abs(om) > 0.1,
      noetig = geht || luft || schlimm > tol;
    if (noetig && !this.laeuft) this.uhr = stand + 0.001 - this.folge[wer];
    this.laeuft = noetig;
    if (noetig) this.uhr += f * dt;
    for (let i = 0; i < this.n; i++) {
      const p = (((this.uhr + this.folge[i]) % 1) + 1) % 1,
        o = this.ort[i];
      if (this.auf[i] < 0 && noetig && p > stand && p < stand + 0.35 * (1 - stand) && (geht || this.fehler(i, ort, a) > tol * 0.6)) {
        this.auf[i] = 0;
        this.ab[i] = p;
        this.von[i].copy(o);
      }
      if (this.auf[i] >= 0) {
        const da = p < stand,
          rest = da ? 0 : (1 - p) / f,
          halb = (stand / f) * 0.5,
          w = a + klemm(om * (rest + halb), -0.6, 0.6),
          vor = tempo * (rest + halb),
          s = da ? 1 : Math.max(this.auf[i], (p - this.ab[i]) / (1 - this.ab[i])),
          e = weich((s - 0.06) / 0.88);
        this.heim(i, ort, w);
        _u.x += Math.sin(w) * vor;
        _u.z += Math.cos(w) * vor;
        const v = this.von[i],
          weit = Math.hypot(_u.x - v.x, _u.z - v.z);
        o.set(v.x + (_u.x - v.x) * e, 0, v.z + (_u.z - v.z) * e);
        const g = this.grund(_u.x, _u.z);
        o.y = v.y + (g - v.y) * e + hub * Math.min(1, 0.35 + weit * 1.6) * bogen(Math.pow(s, 0.85));
        this.auf[i] = s;
        if (da) {
          o.y = g;
          this.auf[i] = -1;
        }
      }
      this.last[i] = zu(this.last[i], this.auf[i] >= 0 || (noetig && geht && p > stand - 0.07) ? 0 : 1, dt, 10);
    }
  }
}
// One leg, solved from the foot upwards. Bones: hip, knee, ankle, toes (toes may be missing); knick = 1 bends the middle joint backwards, -1 forwards.
class Bein {
  constructor(k, ob, un, pf, ze, knick) {
    this.ob = k[ob];
    this.un = k[un];
    this.pf = k[pf];
    this.ze = ze ? k[ze] : null;
    const a = this.un.userData.ruhe,
      b = this.pf.userData.ruhe,
      c = this.ze?.userData.ruhe;
    this.la = Math.hypot(a.y, a.z);
    this.lb = Math.hypot(b.y, b.z);
    this.lc = c ? Math.hypot(c.y, c.z) : 0;
    this.wa = Math.atan2(a.z, a.y);
    this.wb = Math.atan2(b.z, b.y);
    this.wc = c ? Math.atan2(c.z, c.y) : 0;
    this.knick = knick;
    this.x = a.x + b.x + (c?.x ?? 0);
  }
  // fuss = where the foot is, in the space of the bone the leg hangs on; neig = tilt of the foot, zeh = tilt of the toes there
  beuge(fuss, neig, zeh) {
    const h = this.ob.position,
      dx = fuss.x - h.x - this.x,
      dy = Math.min(-0.02, fuss.y - h.y),
      roll = klemm(Math.atan2(dx, -dy), -0.7, 0.7),
      y = -Math.hypot(dx, dy) - this.lc * Math.cos(this.wc + neig),
      z = fuss.z - h.z - this.lc * Math.sin(this.wc + neig),
      { la, lb } = this,
      d = klemm(Math.hypot(y, z), Math.abs(la - lb) + 0.03, (la + lb) * 0.998),
      w = Math.atan2(z, y);
    const w1 = w + this.knick * Math.acos(klemm((la * la + d * d - lb * lb) / (2 * la * d), -1, 1)),
      t1 = w1 - this.wa,
      t2 = Math.atan2(d * Math.sin(w) - la * Math.sin(w1), d * Math.cos(w) - la * Math.cos(w1)) - this.wb;
    dreh(this.ob, t1, 0, roll, 'ZXY');
    dreh(this.un, t2 - t1);
    dreh(this.pf, neig - t2);
    if (this.ze) dreh(this.ze, zeh - neig);
  }
}

// How the lion holds itself: [height, forward, pitch of the middle, of the hips, of the chest, of the neck, fore feet forward, hind feet forward, fore paws laid down, hind paws laid down, then the tilt of the five tail bones]
const HALTUNG = {
  steh: [-0.02, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.1, 0.1],
  geh: [-0.055, 0, 0.02, 0, 0.02, 0.16, 0, 0, 0, 0, 0.16, 0.1, 0.16, 0.3, 0.5],
  sitz: [-0.268, 0.05, -0.56, -0.2, 0.12, 0.04, -0.02, 0.47, 0, -1.2, -0.18, 0.74, 0.86, 0.1, 0.1],
  lieg: [-0.55, 0, -0.09, -0.08, 0.02, 0.02, 0.45, 0.24, -1.22, -1.24, -0.25, 0.45, 0.84, 0.1, 0.1],
  streck: [-0.17, -0.13, 0.34, -0.05, 0.1, -0.42, 0.33, -0.02, -0.25, 0, 0.55, 0.45, 0.5, 0.7, 0.9],
};
const DAUER = { streck: 4.2, schuettel: 1.5, gaehn: 3 };
// What the body makes of a voice. The measured loudness has a long tail that swallows the gaps between syllables; that tail is taken off again, so the mouth opens and closes with each syllable, however quiet or loud the voice is.
// offen = mouth 0..1 · da = is talking, fades slowly · schlag = a stressed word, as a soft swell and never as a kick · betont > 0 only in the picture where a stressed word begins · beginnt = a new sentence starts
class Stimme {
  constructor(flink = false) {
    this.flink = flink;
    this.hoch = this.tief = 0;
    this.alt = this.schnell = this.lang = this.offen = this.da = this.schlag = this.betont = this.kraft = this.halt = 0;
    this.gipfel = 0.4;
    this.seit = this.stumm = 9;
    this.beginnt = false;
    this.fo = [0, 0];
    this.fd = [0, 0];
    this.fs = [0, 0];
  }
  bild(dt, rede) {
    if (!(dt > 0)) return;
    const d = (rede - this.alt) / dt,
      roh = klemm(rede + d / (d > 0 ? 22 : 5.5), 0, 1);
    this.alt = rede;
    this.gipfel = Math.max(0.28, roh, this.gipfel * (1 - 0.22 * dt));
    const laut = rede < 0.04 ? 0 : roh / this.gipfel,
      silbe0 = laut < 0.1 ? 0 : Math.pow(laut, 0.75);
    let silbe = silbe0;
    // flink = a light beak: every syllable opens and shuts it. What counts is how far the voice stands above its own last dip, not how loud it is; a sentence never falls silent between its syllables
    if (this.flink) {
      this.hoch = Math.max(laut, this.hoch - (this.hoch - this.tief) * 3.2 * dt);
      this.tief = Math.min(laut, this.tief + (this.hoch - this.tief) * 3.2 * dt);
      const k = klemm((laut - this.tief) / Math.max(0.12, this.hoch - this.tief), 0, 1);
      silbe = laut < 0.07 ? 0 : k * k * (3 - 2 * k) * (0.45 + 0.55 * Math.sqrt(this.hoch));
    }
    this.offen = klemm(feder(this.fo, silbe, dt, this.flink ? (silbe > this.offen ? 62 : 48) : silbe > this.offen ? 38 : 27), 0, 1);
    this.schnell = zu(this.schnell, laut, dt, 9);
    this.lang = zu(this.lang, laut, dt, 1.2);
    const schwieg = this.stumm > 0.4;
    this.stumm = laut > 0.1 ? 0 : this.stumm + dt;
    this.beginnt = schwieg && !this.stumm;
    this.da = feder(this.fd, this.stumm < 0.4 ? 1 : 0, dt, 3.2);
    this.seit += dt;
    this.betont = 0;
    if (!this.stumm && this.schnell - this.lang > 0.13 && this.seit > 0.55) {
      this.betont = klemm((this.schnell - this.lang) * 2.6, 0.45, 1);
      this.seit = 0;
      this.kraft = this.betont;
      this.halt = 0.17;
    }
    this.schlag = feder(this.fs, (this.halt -= dt) > 0 ? this.kraft : 0, dt, 12);
  }
}
// Is somebody talking to it? A short noise only makes it look up (horcht). Real speech, or Claude beginning to speak, calls it (ruf), and it stays with the visitor (bei) as long as the talk goes on and a while after.
class Gehoer {
  constructor() {
    this.lang = this.sprach = this.uhr = 0;
    this.horcht = this.ruf = this.bei = this.neu = false;
  }
  bild(dt, ki) {
    this.horcht = ki.hoert > 0.35 || ki.ansprache > 0.5;
    this.lang = ki.hoert > 0.4 ? this.lang + dt : Math.max(0, this.lang - 2 * dt);
    this.sprach = ki.rede > 0.12 ? Math.min(1, this.sprach + dt) : Math.max(0, this.sprach - 0.7 * dt);
    this.ruf = (ki.ansprache === undefined ? this.lang > 1.5 : ki.ansprache > 0.5) || this.sprach > 0.45;
    const vorher = this.bei;
    this.uhr = this.ruf
      ? 20
      : vorher && this.horcht
        ? Math.max(this.uhr, 6)
        : vorher && ki.denkt > 0.5
          ? Math.max(this.uhr, 4)
          : this.uhr - dt;
    this.anlass = ki.anlass?.phase ?? null;
    this.bei = this.uhr > 0 || !!this.anlass;
    /* a reason of its own to come (see anlass.js) works like a quiet call */ this.neu = this.bei && !vorher;
  }
}
// a place near the visitor and in his sight, on the side from which it comes
// where the raven stands to show something close to the visitor: beside it and a little behind, so that the wing ends next to it instead of covering it
const zeigPlatz = (z, gast, o, aus) => {
  const x = z.x - gast.x,
    y = z.z - gast.z,
    l = Math.hypot(x, y);
  if (l < 0.9 || l > 3.4) return false;
  const r = Math.max(2.6, l + 0.9),
    a = klemm(Math.acos(klemm((r * r + l * l - 2.9) / (2 * r * l), -1, 1)), 0.46, 0.72),
    w = Math.atan2(x, y),
    s = winkel(Math.atan2(o.x - gast.x, o.z - gast.z) - w) < 0 ? -1 : 1;
  aus.set(gast.x + Math.sin(w + s * a) * r, 0, gast.z + Math.cos(w + s * a) * r);
  return true;
};
const beiGast = (o, ki, r, aus) => {
  const w = ki.blickrichtung,
    min = ki.zeigt ? 0.62 : 0.2;
  let d = klemm(winkel(Math.atan2(ki.stand.x - o.x, ki.stand.z - o.z) - w), -0.55, 0.55);
  if (Math.abs(d) < min) d = d < 0 ? -min : min;
  if (ki.nurRechts) d = -0.74;
  return aus.set(ki.stand.x - Math.sin(w + d) * r, 0, ki.stand.z - Math.cos(w + d) * r);
};
// how far beside the visitor's line of sight something is (0 = straight ahead)
const seitab = (o, ki) => Math.abs(winkel(Math.atan2(ki.stand.x - o.x, ki.stand.z - o.z) - ki.blickrichtung));
// Talking with the body: one calm gesture after the other, begun by a stressed word, ended by the pause. Each value runs on its own spring, so nothing follows the loudness itself.
class Gesten {
  constructor(tafel, w, dauer, pause) {
    Object.assign(this, { tafel, w, dauer, pause, was: null, letzte: '', uhr: 0, frei: 0, s: 1 });
    this.f = {};
    this.x = {};
    for (const g of Object.values(tafel))
      for (const k in g)
        if (k !== 'nur') {
          this.f[k] = [0, 0];
          this.x[k] = 0;
        }
  }
  // spiele = play one out on purpose, also in silence
  spiele(name, dauer = 1.4) {
    if (!this.tafel[name]) return false;
    this.was = this.letzte = name;
    this.uhr = this.gewollt = dauer;
    this.s = Math.random() < 0.5 ? -1 : 1;
    return true;
  }
  bild(dt, st) {
    this.uhr -= dt;
    this.frei -= dt;
    this.gewollt = (this.gewollt ?? 0) - dt;
    if (this.was && (this.uhr < 0 || (st.stumm > 0.5 && this.gewollt < 0))) {
      this.was = null;
      this.frei = this.pause * (0.5 + Math.random());
    }
    if (!this.was && (st.beginnt || (st.betont && this.frei < 0))) {
      const n = Object.keys(this.tafel).filter((k) => k !== this.letzte && !this.tafel[k].nur);
      this.was = this.letzte = n[Math.floor(Math.random() * n.length)];
      this.uhr = this.dauer * (0.7 + 0.8 * Math.random());
      if (Math.random() < 0.65) this.s = -this.s;
    }
    const g = this.was ? this.tafel[this.was] : null;
    for (const k in this.x) {
      const v = g?.[k] ?? 0;
      this.x[k] = feder(this.f[k], k === 'gier' || k === 'roll' ? v * this.s : v, dt, this.w);
    }
    return this.x;
  }
}
const RABE = {
  neigt: { roll: 0.46, gier: 0.14, nick: 0.04 },
  wendet: { gier: 0.72, roll: 0.14 },
  straeubt: { kehl: 1, nick: 0.16, lehn: 0.08 },
  zuckt: { fluegel: 0.8, kehl: 0.35, nick: -0.1 },
  verbeugt: { lehn: 0.26, nick: 0.12, kehl: 1, fluegel: 0.45, schwanz: 0.3 },
  reckt: { nick: -0.24, lehn: -0.09, gier: 0.18, kehl: 0.25 },
  erklaert: { hand: 0.62, nick: 0.05, gier: 0.16 },
  breitet: { fluegel: 1.5, lehn: -0.05, kehl: 0.4 },
  vertraut: { lehn: 0.34, nick: -0.2, roll: 0.22 },
  sinnt: { gier: 0.95, nick: -0.24, roll: 0.12 },
  gruesst: { nur: 1, lehn: 0.34, nick: 0.2, fluegel: 1.1, kehl: 1, schwanz: 0.45 },
  fragt: { nur: 1, roll: 0.62, nick: -0.16, lehn: 0.14, kehl: 0.3 },
  denkt: { nur: 1, gier: 0.85, nick: -0.3, roll: 0.2 },
  freut: { nur: 1, fluegel: 2.0, lehn: -0.12, nick: -0.22, kehl: 1, schwanz: 0.35 },
  ernst: { nur: 1, lehn: 0.16, nick: 0.16, kehl: 0.15 },
  nickt: { nur: 1, nick: 0.34, lehn: 0.1 },
  laedt: { nur: 1, hand: 0.8, lehn: 0.12, roll: 0.18 },
};
const LOEWE = {
  hebt: { nick: -0.2, gier: 0.06 },
  senkt: { nick: 0.17, roll: 0.05 },
  neigt: { roll: 0.19, gier: 0.1, nick: 0.03 },
  schaut: { gier: 0.36, nick: -0.05 },
  lehnt: { nick: 0.06, vor: 0.05 },
};

export class Loewe {
  constructor(g) {
    this.g = g;
    this.k = g.k;
    this.tempo = 0;
    this.ort = new V(-3.2, 0, -3);
    this.a = 0;
    this.blick = new Blick(1.15, 0.5);
    this.ziel = new V();
    this.uhr = 0;
    this.maul = 0;
    g.gruppe.scale.setScalar(1.22);
    this.sprung = null;
    const k = g.k;
    // lion's walk: the feet of one side follow each other, hind before fore, a quarter of the round apart; the faster, the more they pair up crosswise into a trot
    this.fuesse = new Fuesse([0, 0.25, 0.5, 0.75], boden);
    this.beine = [
      new Bein(k, 'oberL', 'knieL', 'sprungL', 'ballenL', -1),
      new Bein(k, 'schulterL', 'ellbogenL', 'handL', 'zehenL', 1),
      new Bein(k, 'oberR', 'knieR', 'sprungR', 'ballenR', -1),
      new Bein(k, 'schulterR', 'ellbogenR', 'handR', 'zehenR', 1),
    ];
    this.schub = 0;
    this.om = [0, 0];
    this.lage = 'steh';
    this.lageUhr = 7;
    this.tun = null;
    this.tunT = 0;
    this.sitz = [0, 0];
    this.lieg = [0, 0];
    this.streck = [0, 0];
    this.h = new Float32Array(15);
    this.schwanz = Array.from({ length: 5 }, () => [0, 0]);
    this.zuck = 0;
    this.vorn = [0, 0];
    this.hint = [0, 0];
    this.rollt = [0, 0];
    this.schau = new V();
    this.schauUhr = 0;
    this.schautGast = true;
    this.wach = [0, 0];
    this.puste = 0;
    this.atem = 0;
    this.betont = 0;
    this.satz = 0;
    this.wahl = 0;
    this.seite = 1;
    this.schwung = [0, 0];
    this.stimme = new Stimme();
    this.gehoer = new Gehoer();
    this.gesten = new Gesten(LOEWE, 3.4, 2.2, 1.1);
    this.kieferF = [0, 0];
    this.ohrF = [0, 0];
    this.ohrZuck = [0, 0];
    this.kommUhr = 0;
  }
  hoehe = 1.65;
  art = 'loewe';
  setze(p, a) {
    this.ort.set(p.x, boden(p.x, p.z), p.z);
    this.a = a;
    this.sprung = null;
    this.fuesse.steht = false;
    this.lage = 'steh';
    this.lageUhr = 6;
    this.tun = null;
    this.schub = this.puste = 0;
    for (const f of [this.om, this.sitz, this.lieg, this.streck, this.vorn, this.hint, this.rollt, ...this.schwanz]) f[0] = f[1] = 0;
  }
  // what it does by itself while nothing calls: sits or lies down, stretches, yawns, shakes itself
  einfall() {
    const r = Math.random(),
      l = this.lage;
    this.lageUhr = 6 + Math.random() * 7;
    if (l === 'steh') {
      if (r < 0.32) {
        this.lage = 'sitz';
        this.lageUhr = 9 + Math.random() * 10;
      } else if (r < 0.56) {
        this.lage = 'lieg';
        this.lageUhr = 14 + Math.random() * 14;
      } else this.tue(r < 0.72 ? 'streck' : r < 0.86 ? 'schuettel' : 'gaehn');
    } else if (r < 0.34) this.tue('gaehn');
    else if (l === 'sitz' && r < 0.62) {
      this.lage = 'lieg';
      this.lageUhr = 14 + Math.random() * 12;
    } else {
      this.lage = 'steh';
      this.lageUhr = 2.6;
    }
    this.seite = Math.random() < 0.5 ? -1 : 1;
  }
  tue(was) {
    this.tun = was;
    this.tunT = 0;
  }
  bild(dt, t, ki, gast) {
    const { k, g, fuesse: F, stimme: st, gehoer: hr } = this;
    st.bild(dt, ki.rede);
    hr.bild(dt, ki);
    const ge = this.gesten.bild(dt, st),
      ruhig = ki.rede < 0.05 && !hr.horcht && !hr.bei; // where to stand: a few steps away, at its own spot, now and then at another one
    if (ki.reise?.fern) {
      this.reist = true;
      const x = gast.x - this.ort.x,
        z = gast.z - this.ort.z,
        d = Math.hypot(x, z),
        zieht = Math.max(0, d - 7) / Math.max(d, 0.1);
      if (zieht) {
        this.ort.x += x * zieht;
        this.ort.z += z * zieht;
        for (const l of [F.ort, F.von])
          for (const f of l) {
            f.x += x * zieht;
            f.z += z * zieht;
          }
      }
    } else if (this.reist) {
      this.reist = false;
      this.uhr = 0;
    } // on a journey it runs behind him on a leash of light
    this.uhr -= this.lage === 'steh' ? dt : dt * 0.4;
    this.wahl -= dt;
    _v.set(this.ort.x - gast.x, 0, this.ort.z - gast.z);
    const weit = _v.length();
    this.kommUhr -= dt;
    if (hr.bei) {
      // called: it comes to him and stays
      this.uhr = Math.max(this.uhr, 8);
      if (
        this.kommUhr < 0 &&
        (weit > 3.7 || weit < 1.6 || seitab(this.ort, ki) > 0.95) &&
        Math.hypot(this.ziel.x - ki.stand.x, this.ziel.z - ki.stand.z) > (hr.neu ? 0 : 3.2)
      ) {
        beiGast(this.ort, ki, 2.7, this.ziel);
        this.kommUhr = 1.5;
      }
      if (this.lage === 'lieg') {
        this.lage = 'sitz';
        this.lageUhr = 9;
      }
    } else if (this.uhr < 0 || (this.wahl < 0 && (weit > 7.5 || weit < 1.7))) {
      const r = 2.9 + Math.random() * 1.9,
        w = ki.blickrichtung + (ki.nurRechts || Math.random() < 0.5 ? -1 : 1) * (0.2 + Math.random() * 0.9);
      this.ziel.set(ki.stand.x - Math.sin(w) * r, 0, ki.stand.z - Math.cos(w) * r);
      this.uhr = weit > 7.5 ? 3 : 26 + Math.random() * 30;
      this.wahl = weit > 7.5 ? 1.2 : 4;
    }
    const zx = this.ziel.x - this.ort.x,
      zz = this.ziel.z - this.ort.z,
      rest = Math.hypot(zx, zz),
      geht = rest > (this.tempo > 0.05 ? 0.22 : 0.9),
      unten = Math.max(this.sitz[0], this.lieg[0], this.streck[0]);
    if (geht && (this.lage !== 'steh' || this.tun === 'streck')) {
      this.lage = 'steh';
      if (this.tun === 'streck') this.tun = null;
    }
    // turning and walking have weight: speed grows and fades slowly, and it waits until the body has come round
    const will = geht ? Math.atan2(zx, zz) : Math.atan2(gast.x - this.ort.x, gast.z - this.ort.z),
      da = winkel(will - this.a),
      dreht = Math.abs(da) > (geht ? 0.02 : this.lage !== 'steh' ? 1.5 : this.dreht ? 0.14 : 0.75);
    if (dreht && !geht && this.lage !== 'steh') {
      this.lage = 'steh';
      this.lageUhr = 5;
    }
    this.dreht = dreht && !geht && unten < 0.3;
    const frei = unten < 0.22;
    feder(this.om, frei && (geht || this.dreht) ? klemm(da * 1.7, -1, 1) * (geht ? 1.15 : 0.85) : 0, dt, 5);
    this.a += this.om[0] * dt;
    const om = this.om[0];
    const soll =
      geht && frei
        ? Math.min(weit > 9 ? 3.4 : weit > 6 ? (hr.bei ? 2.4 : 1.6) : hr.bei ? 1.35 : 1.0, Math.sqrt(1.3 * Math.max(0, rest - 0.12))) *
          klemm(Math.cos(da) * 1.25, 0.12, 1)
        : 0;
    this.schub = zu(this.schub, klemm((soll - this.tempo) * 2.6, -1.5, 1.1), dt, 7);
    this.tempo = Math.max(0, this.tempo + this.schub * dt);
    if (!soll && this.tempo < 0.02) this.tempo = this.schub = 0;
    const v = this.tempo,
      eil = Math.max(v, Math.abs(om) * 0.55),
      an = weich(eil / 0.55),
      trab = weich((v - 1.3) / 1.2);
    this.puste = zu(this.puste, klemm(v / 2.5, 0, 1), dt, v > 1.2 ? 0.3 : 0.08);
    const s = Math.sin(this.a),
      c = Math.cos(this.a);
    this.ort.x += s * v * dt;
    this.ort.z += c * v * dt;
    this.ort.y = zu(this.ort.y, boden(this.ort.x, this.ort.z), dt, 7);
    // its own ideas, only while it is quiet
    if (ruhig && !geht && !this.dreht && v < 0.02 && !this.tun && !F.laeuft && (this.lageUhr -= dt) < 0) this.einfall();
    if (this.tun) {
      this.tunT += dt;
      if (this.tunT > DAUER[this.tun] || (!ruhig && this.tun !== 'schuettel')) this.tun = null;
    }
    const tut = this.tun,
      tT = this.tunT;
    const nSitz = this.lage === 'sitz' ? 1 : 0,
      nLieg = this.lage === 'lieg' ? 1 : 0,
      nStreck = tut === 'streck' && tT < 2.7 ? 1 : 0;
    feder(this.sitz, nSitz, dt, 2.9);
    feder(this.lieg, nLieg, dt, 2.5);
    feder(this.streck, nStreck, dt, 3.2);
    const H = this.h,
      wS = this.sitz[0],
      wL = this.lieg[0],
      wR = this.streck[0],
      wG = an * (1 - klemm(wS + wL + wR, 0, 1)),
      w0 = 1 - wS - wL - wR - wG;
    for (let i = 0; i < 15; i++)
      H[i] = HALTUNG.steh[i] * w0 + HALTUNG.geh[i] * wG + HALTUNG.sitz[i] * wS + HALTUNG.lieg[i] * wL + HALTUNG.streck[i] * wR;
    // the feet: under the body, closer to the middle line while walking; when it sits or lies down they step to their new places
    const G = 1.22,
      eng = 1 - 0.42 * weich(v / 0.8),
      vorn = feder(
        this.vorn,
        (HALTUNG.sitz[6] * (nSitz + wS) + HALTUNG.lieg[6] * (nLieg + wL) + HALTUNG.streck[6] * (nStreck + wR)) * 0.5,
        dt,
        9,
      ),
      hint = feder(
        this.hint,
        (HALTUNG.sitz[7] * (nSitz + wS) + HALTUNG.lieg[7] * (nLieg + wL) + HALTUNG.streck[7] * (nStreck + wR)) * 0.5,
        dt,
        9,
      );
    for (let i = 0; i < 4; i++) {
      const v = i & 1;
      F.hx[i] = (i < 2 ? 1 : -1) * G * (0.195 * eng + (v ? 0 : 0.05 * Math.max(wS, wL)));
      F.hz[i] = G * (v ? 0.445 + vorn : -0.72 + hint);
    }
    F.folge[1] = 0.25 + 0.25 * trab;
    F.folge[3] = 0.75 + 0.25 * trab;
    if (!F.steht) F.stelle(this.ort, this.a);
    const takt = 0.55 + 0.36 * eil + 0.35 * (1 - an) * (nSitz || nLieg || nStreck || unten > 0.05 ? 1 : 0),
      stand = v > 1 ? 0.64 - 0.22 * weich((v - 1) / 2.2) : 0.78 - 0.14 * weich(eil / 0.8);
    F.schreite(dt, this.ort, this.a, v, om, takt, stand, 0.115 + 0.05 * trab, 0.1);
    const L = F.last,
      ph = F.uhr * 2 * PI,
      sp = this.sprung;
    // ground under fore and hind legs tilts the body
    const nei = Math.atan2(boden(this.ort.x - s * 0.6, this.ort.z - c * 0.6) - boden(this.ort.x + s * 0.6, this.ort.z + c * 0.6), 1.2);
    this.nei = zu(this.nei ?? 0, klemm(nei, -0.35, 0.35), dt, 4);
    g.gruppe.position.copy(this.ort);
    g.gruppe.rotation.set(0, this.a, 0);
    g.gruppe.rotateX(this.nei);
    let kipp = this.nei,
      p = 0;
    if (sp) {
      p = Math.min(1, (sp.t += dt / 1.0));
      const h = Math.sin((p * PI) / 2),
        duck = Math.sin(Math.min(1, p / 0.3) * PI) * 0.12,
        x = -0.62 * weich(p / 0.45) + 0.3 * h * p;
      g.gruppe.position.y += h * h * 1.7 - duck;
      g.gruppe.rotateX(x);
      kipp += x;
      this.ort.x += s * dt * 2.6 * h;
      this.ort.z += c * dt * 2.6 * h;
    }
    // the back: shoulders and hips rise over the leg that carries, the weight leans to the standing side, the spine bends into the turn
    this.atem += dt * (1.05 + 2.4 * this.puste);
    const atem = Math.sin(this.atem),
      schuett = tut === 'schuettel' ? Math.pow(Math.sin(PI * klemm(tT / 1.45, 0, 1)), 0.7) : 0,
      sf = tT * 30,
      hebV = 0.017 * an * Math.cos(2 * (ph + PI * (2 * F.folge[1] - stand))),
      hebH = 0.015 * an * Math.cos(2 * (ph - PI * stand)),
      still = (1 - an) * (1 - 0.7 * unten),
      lastX = (this.lastX = zu(this.lastX ?? 0, 0.03 * wander(t * 0.45, 3) * still + 0.016 * (L[0] + L[1] - L[2] - L[3]), dt, 5));
    const wx = H[2] + 0.6 * ge.vor + 0.01 * atem + (hebH - hebV) * 0.9 + klemm(-this.schub, -1.2, 1.2) * -0.018;
    dreh(k.wurzel, wx, 0, 0.5 * lastX + 0.05 * schuett * Math.sin(sf - 1.5));
    k.wurzel.position.set(lastX, 0.98 + H[0] + (hebV + hebH) * 0.5 + 0.006 * atem - 0.02 * Math.min(1, Math.abs(om)) * an, -0.1 + H[1]);
    const z0 = this.voraus(0, s, c),
      z1 = this.voraus(1, s, c),
      z2 = this.voraus(2, s, c),
      z3 = this.voraus(3, s, c),
      hx = H[3],
      bx = H[4] + 0.012 * atem;
    dreh(
      k.huefte,
      hx,
      -0.13 * (z0 - z2) - 0.12 * om,
      0.055 * (L[0] - L[2]) * (1 - unten) + 0.2 * schuett * Math.sin(sf - 2.1) - 0.5 * lastX,
    );
    dreh(k.brust, bx, -0.11 * (z1 - z3) + 0.16 * om, 0.04 * (L[1] - L[3]) * (1 - unten) + 0.17 * schuett * Math.sin(sf - 1.1));
    k.brust.scale.set(1 + 0.013 * atem, 1 + 0.009 * atem, 1);
    // the legs hang between the back and the feet; shoulder blades slide with the step and stand out over the leg that carries
    g.gruppe.updateMatrix();
    k.wurzel.updateMatrix();
    _m.multiplyMatrices(g.gruppe.matrix, k.wurzel.matrix);
    k.brust.updateMatrix();
    k.huefte.updateMatrix();
    _m2.multiplyMatrices(_m, k.brust.matrix).invert();
    _m3.multiplyMatrices(_m, k.huefte.matrix).invert();
    for (let i = 0; i < 4; i++) {
      const v = i & 1,
        z = i === 0 ? z0 : i === 1 ? z1 : i === 2 ? z2 : z3,
        B = this.beine[i],
        r = B.ob.userData.ruhe,
        auf = F.auf[i],
        sw = auf < 0.5 ? 0 : bogen(auf * 2 - 1),
        x = z / 0.33,
        welt = kipp + wx + (v ? bx : hx);
      B.ob.position.set(r.x, r.y + (v ? 0.034 * (L[i] - 0.5) * (1 - wL) : 0), r.z + (v ? 0.3 * z : 0));
      _w.copy(F.ort[i]);
      _w.y += 0.07 * G;
      if (sp) {
        const ab = weich((p - (v ? 0.1 : 0.34)) / 0.3);
        _u.set((i < 2 ? 1 : -1) * 0.17, v ? 0.58 : 0.5, v ? 0.86 : -1.18).applyMatrix4(g.gruppe.matrix);
        _w.lerp(_u, ab);
      }
      // the paw rolls: set down almost flat, the heel lifts first, then the toes; in the air it hangs loose and opens again before it lands
      const rolle = x > 0 ? -0.16 * x : (v ? 0.62 : 0.5) * x * x,
        lege = v ? H[8] : H[9],
        fall = auf < 0 ? 0 : bogen(Math.pow(auf, 0.75));
      B.beuge(
        _w.applyMatrix4(v ? _m2 : _m3),
        rolle * (1 - unten) + lege + (v ? 0.88 : 0.55) * fall * (1 - 0.5 * unten) + (sp ? 0.6 * weich(p * 2 - 0.4) : 0) - welt,
        (v ? 0.75 : 0.7) * fall - 0.22 * sw - welt,
      );
    }
    // head: looks at the visitor, looks around by itself, tilts when listening, nods with the voice, the jaw follows the real loudness
    if ((this.schauUhr -= dt) < 0) {
      this.schautGast = Math.random() < (geht ? 0.35 : 0.55);
      this.schauUhr = this.schautGast ? 4 + Math.random() * 6 : 1.8 + Math.random() * 3;
      const w = this.a + (Math.random() - 0.5) * 2.3,
        r = 6 + 20 * Math.random();
      this.schau.set(this.ort.x + Math.sin(w) * r, 0.3 + 3 * Math.random(), this.ort.z + Math.cos(w) * r);
    }
    const zg = ki.zeigt;
    if (zg) zg.t += dt;
    const hin = this.schautGast || !ruhig;
    if (zg && (zg.t < 1.4 || zg.t > 2.3)) _w.copy(zg.ziel);
    else if (hin) _w.copy(gast);
    else if (geht) _w.copy(this.ort).add(_u.set(s * 8, 1.1, c * 8));
    else _w.copy(this.schau);
    feder(this.wach, ruhig ? 0 : 1, dt, 3.5);
    const kh = 1.36 + H[0] * 0.8 + (wS > 0.02 ? 0.12 * wS : 0);
    this.blick.folge(g.gruppe, kh, _w, dt, 3.4 + 1.6 * this.wach[0], 0.04 * wander(t, 1) + 0.22 * om, 0.04 * wander(t * 0.8, 5));
    const b = this.blick,
      gaehn =
        tut === 'gaehn'
          ? weich(tT / 1.1) * weich((3 - tT) / 0.8)
          : tut === 'streck'
            ? weich((tT - 1.1) / 0.7) * weich((3.4 - tT) / 0.7)
            : 0;
    this.betont = st.schlag;
    this.maul = Math.max(0, feder(this.kieferF, st.offen, dt, 24));
    const nick = an * (0.05 * Math.cos(2 * (ph + PI * (2 * F.folge[1] - stand)) + 0.9) - 0.03 * trab),
      wohl = this.wach[0],
      gleich = -(wx + bx) * 0.75,
      tief = H[5] + gleich * (1 - wR) - 0.12 * wohl * (1 - wL) - (hin && geht ? 0.08 : 0);
    dreh(
      k.hals,
      b.b * 0.4 + tief + nick + ge.nick * 0.5 + 0.5 * ge.vor + 0.1 * this.betont - 0.2 * gaehn,
      b.a * 0.5 + ge.gier * 0.4,
      0.5 * lastX + 0.16 * schuett * Math.sin(sf - 0.5),
    );
    dreh(
      k.kopf,
      b.b * 0.55 - H[5] * 0.55 - nick * 0.7 - 0.05 * this.maul + ge.nick * 0.5 + 0.09 * this.betont - 0.34 * gaehn,
      b.a * 0.5 + ge.gier * 0.6,
      ge.roll + 0.2 * ki.hoert * Math.sin(t * 0.4 + 1) + 0.04 * wander(t, 9) + 0.1 * gaehn * this.seite + 0.42 * schuett * Math.sin(sf),
    );
    dreh(k.kiefer, Math.max(0.52 * this.maul, 0.8 * gaehn) + 0.03 + 0.07 * this.puste * (1 + Math.sin(this.atem * 2)), 0, 0);
    // ears: they hang a little outwards, turn forward to whoever speaks, and now and then one of them flicks
    if (k.ohrL) {
      const o = feder(this.ohrF, ruhig ? 0 : 1, dt, 9);
      for (let i = 0; i < 2; i++) {
        if (Math.random() < dt * (ruhig ? 0.1 : 0.05)) this.ohrZuck[i] = 1;
        const q = (this.ohrZuck[i] = Math.max(0, this.ohrZuck[i] - dt * 3.2)),
          s = i ? -1 : 1,
          z = Math.sin(q * PI * 3) * q;
        dreh(
          k[i ? 'ohrR' : 'ohrL'],
          0.16 - 0.3 * o + 0.1 * gaehn,
          s * (0.5 - 0.62 * o + 0.5 * z + 0.1 * wander(t * 0.9, 5 * i)),
          s * (-0.24 + 0.3 * o - 0.3 * gaehn - 0.25 * z),
        );
      }
    }
    // tail: every bone runs after the one before it, so a turn or a swing travels down to the tip; now and then the tip flicks
    if (!this.zuck && Math.random() < dt * 0.16) this.zuck = 1;
    this.zuck = Math.max(0, this.zuck - dt * 1.3);
    const lebt = (0.13 + 0.08 * st.da + 0.05 * ki.hoert) * (1 - 0.55 * wL),
      fegt =
        lebt * Math.sin(t * 1.05) + 0.1 * wander(t * 0.7, 8) - 0.34 * om + 0.1 * an * Math.sin(ph) + 0.5 * schuett * Math.sin(sf * 0.5),
      roll = feder(this.rollt, this.seite * 0.42 * Math.max(nSitz, nLieg), dt, 2.2);
    let gier = 0;
    k.schwanz1.quaternion.identity();
    _q.multiplyQuaternions(k.wurzel.quaternion, k.huefte.quaternion);
    for (let i = 0; i < 5; i++) {
      const f = this.schwanz[i];
      schwing(f, i ? this.schwanz[i - 1][0] * 1.08 : fegt, dt, 8.5 - i, 0.42);
      gier += f[0] * (0.55 + 0.16 * i) + roll * (i ? 0.8 : 0.3) + (i > 2 ? 0.5 * Math.sin(this.zuck * PI * 2) * this.zuck : 0);
      _q2.setFromEuler(
        _e.set(H[10 + i] + 0.04 * Math.sin(t * 0.8 - i * 0.7) * (1 - unten) - 0.05 * i * ki.hoert * (1 - unten), gier, 0, 'YXZ'),
      );
      k['schwanz' + (i + 1)].quaternion.copy(_q.invert()).multiply(_q2);
      _q.copy(_q2);
    }
    this.mitte(ki);
    ki.angekommen = v < 0.05 && !geht && weit < 3.8;
  }
  // how far a foot is ahead of its place under the body
  voraus(i, s, c) {
    const F = this.fuesse,
      o = F.ort[i];
    return klemm(((o.x - this.ort.x) * s + (o.z - this.ort.z) * c - F.hz[i]) / 1.22, -0.4, 0.4);
  }
  mitte(ki) {
    this.k.kopf.getWorldPosition(ki.kopf);
    this.k.brust.getWorldPosition(ki.mitte);
  }
}

const SEITEN = [
  ['L', 1],
  ['R', -1],
];
const KLEIN = 0.3,
  AUF = { sitzt: true }; // its size on a hand, about that of a real raven
// round the visitor, never over his head: close to him, speed towards him turns into speed past him
const umGast = (v, ort, gast, hin, dt) => {
  if (Math.abs(winkel(Math.atan2(hin.x - gast.x, hin.z - gast.z) - Math.atan2(ort.x - gast.x, ort.z - gast.z))) < 0.8) return;
  const x = ort.x - gast.x,
    z = ort.z - gast.z,
    weit = Math.max(0.05, Math.hypot(x, z));
  if (weit > 2.6) return;
  const nx = x / weit,
    nz = z / weit,
    rein = v.x * nx + v.z * nz,
    stark = weich((2.6 - weit) / 1.0);
  if (rein < 0) {
    const qu = v.x * nz - v.z * nx < 0 ? -1 : 1,
      um = -rein * stark;
    v.x += nx * um + nz * qu * um;
    v.z += nz * um - nx * qu * um;
  }
  if (weit < 1.5) {
    const f = (1.5 - weit) * Math.min(1, dt * 8);
    ort.x += nx * f;
    ort.z += nz * f;
  }
};
export class Rabe {
  constructor(g) {
    this.g = g;
    const k = (this.k = g.k);
    this.ort = new V(-1.8, 2, -3);
    this.a = 0;
    this.v = new V();
    this.spann = 0;
    this.schlag = 0;
    this.kraft = 0;
    this.zeigS = this.zeigW = this.zeigH = this.kw = this.kh = 0;
    this.zeigK = 1;
    this.blick = new Blick(1.5, 0.9);
    this.zustand = 'sitzt';
    this.uhr = 14;
    this.kipp = 0;
    this.steig = 0;
    this.ruck = [0, 0, 0];
    this.ruckZiel = [0, 0, 0];
    this.ruckUhr = 0;
    this.maul = 0;
    this.platz = new V();
    this.huepf = 0;
    this.runde = 0;
    g.gruppe.scale.setScalar(1.15);
    this.federn = {};
    for (const S of ['L', 'R']) {
      this.federn[S] = [];
      for (let i = 0; i < 10; i++) this.federn[S].push([g.k[`schwinge${S}${i}`], 14 + i * 7.2, 'hand', i]);
      for (let i = 0; i < 11; i++) this.federn[S].push([g.k[`arm${S}${i}`], 80 + i * 1.6, 'arm', i]);
      for (let i = 0; i < 5; i++) this.federn[S].push([g.k[`arm${S}${11 + i}`], 92 + i * 2, 'arm', 11 + i]);
    }
    this.fuesse = new Fuesse([0, 0.5], (x, z) => (this.auf ? Math.max(this.platz.y, boden(x, z)) : boden(x, z)));
    this.beine = [new Bein(k, 'beinL', 'laufL', 'zehenL', null, 1), new Bein(k, 'beinR', 'laufR', 'zehenR', null, 1)];
    this.haftet = 0;
    this.tempo = 0;
    this.om = [0, 0];
    this.hocke = [0, 0];
    this.neig = [0, 0];
    this.plus = [0, 0];
    this.putz = [0, 0];
    this.reck = { L: [0, 0], R: [0, 0] };
    this.tun = null;
    this.tunT = 0;
    this.tunUhr = 3;
    this.seite = 1;
    this.geh = new V();
    this.hx = this.hz = 0;
    this.kurs = 0;
    this.gleit = 0;
    this.schlaegt = true;
    this.flF = [0, 0];
    this.spF = [0, 0];
    this.kF = [0, 0];
    this.sF = [0, 0];
    this.vf = [0, 0];
    this.vh = [0, 0];
    this.krF = [0, 0];
    this.muster = [];
    this.dreht = this.hochS = 0;
    this.stimme = new Stimme(true);
    this.gehoer = new Gehoer();
    this.gesten = new Gesten(RABE, 7.5, 1.35, 0.7);
    this.schauF = [0, 0];
    this.kommUhr = 0;
    this.kehlF = [0, 0];
    this.halbF = [0, 0];
    this.buF = [0, 0];
    this.hiF = [0, 0];
    this.weF = [0, 0];
    this.rolle = null;
    this.rollUhr = 5;
  }
  hoehe = 1.25;
  art = 'rabe';
  eig = { distance: 2.5, lands: true, hand: true, touch: true, fetches: true, lively: 0.5, plays: ['roll', 'dive'] }; // its ways, from its file: see begleiter-daten.mjs
  mass = 1;
  massF = [1, 0];
  auf = null;
  kleiner = new M();
  // On the visitor's hand. In its own world nothing changes: it stands on its feet at full size, and everything it knows about (the visitor, hands, targets) is moved away from its feet by as much as it is drawn smaller. So looks, gestures and speech stay the same.
  bild(dt, t, ki, gast) {
    const s = ki.sitz,
      echt = this.auf;
    if (s?.z && !echt) {
      this.auf = s;
      this.zustand = this.zustand === 'sitzt' ? 'duckt' : 'arm';
      if (this.zustand === 'duckt') {
        this.uhr = 0.3;
        this.runde = 0;
        this.tun = null;
        this.holt = true;
        this.abflug = false;
        this.huepf = 0;
      }
      this.auf0 = s.ort.clone();
    }
    if (echt && !s?.z) {
      this.auf = null;
      if (this.zustand === 'sitzt' || this.zustand === 'arm') {
        this.zustand = 'kehrt';
        this.geduld = 9;
        this.kommUhr = 0;
        this.abUhr = 0.5;
        this.fuesse.steht = false;
        this.neuOrt = 0;
        this.tun = null;
        const x = this.ort.x - gast.x,
          z = this.ort.z - gast.z,
          l = Math.max(0.05, Math.hypot(x, z)),
          wurf = s?.ab === 'geworfen' && s.v ? 1 : 0;
        this.v.set((x / l) * 2.2, 1.7, (z / l) * 2.2);
        if (wurf) this.v.addScaledVector(s.v, 0.7).clampLength(0, 6);
        this.platz.y = boden(this.ort.x, this.ort.z);
        this.vf[0] = Math.hypot(this.v.x, this.v.z);
        this.vh[0] = this.v.y;
        this.vf[1] = this.vh[1] = 0;
        this.zug?.set(0, 0, 0);
        this.hocke[1] = -1;
      }
    }
    const sitzt = this.auf && this.zustand === 'sitzt',
      weit = Math.hypot(this.ort.x - gast.x, this.ort.y + 0.3 - gast.y, this.ort.z - gast.z);
    if (this.auf || this.mass < 0.999) {
      feder(this.massF, KLEIN + (1 - KLEIN) * (sitzt ? 0 : weich((weit - 0.9) / 1.6)), dt, sitzt ? 9 : 7);
      this.mass = klemm(this.massF[0], KLEIN * 0.9, 1);
      if (!this.auf && this.mass > 0.995) {
        this.mass = this.massF[0] = 1;
        this.massF[1] = 0;
      }
    }
    if (sitzt) {
      const h = this.auf.ort,
        d = _s.subVectors(h, this.auf0).clone();
      if (d.length() < 60) {
        this.ort.add(d);
        this.platz.add(d);
        this.geh.add(d);
        for (const f of this.fuesse.ort) f.add(d);
        for (const f of this.fuesse.von) f.add(d);
      }
      this.scheu = 0.3;
      this.nahUhr = 0;
      this.uhr = Math.max(this.uhr, 6);
      if (this.huepf <= 0) {
        const x = h.x - this.ort.x,
          z = h.z - this.ort.z,
          e = 1 - Math.exp(-dt * 6);
        this.ort.x += x * e;
        this.ort.z += z * e;
        for (const f of this.fuesse.ort) {
          f.x += x * e;
          f.z += z * e;
          f.y += (h.y - f.y) * e;
        }
        this.platz.copy(h);
      }
    }
    this.auf0?.copy(this.auf?.ort ?? this.auf0);
    if (!sitzt) {
      this.tue(dt, t, ki, gast);
    } else {
      const m = this.mass,
        o = this.ort,
        fern = (v) => v.clone().sub(o).divideScalar(m).add(o),
        zg = ki.zeigt,
        zZiel = zg?.ziel.clone(),
        k = Object.create(ki);
      if (zg) zg.ziel.copy(fern(zg.ziel));
      Object.assign(k, {
        reise: null,
        trage: null,
        hol: null,
        vor: null,
        stand: fern(ki.stand),
        spiel: ki.spiel ?? AUF,
        umfeld: null,
        mitschau: null,
        tast: ki.tast && { ...ki.tast, wink: 0, hart: false, ort: fern(ki.tast.ort) },
      });
      const schon = { ...k };
      try {
        this.tue(dt, t, k, fern(gast));
      } finally {
        if (zg) zg.ziel.copy(zZiel);
      }
      for (const n of Object.keys(k)) if (k[n] !== schon[n]) ki[n] = k[n];
    }
    if (this.mass < 1) {
      this.g.kleiner = this.kleiner
        .makeScale(this.mass, this.mass, this.mass)
        .setPosition(this.ort.x * (1 - this.mass), this.ort.y * (1 - this.mass), this.ort.z * (1 - this.mass));
      ki.kopf.applyMatrix4(this.kleiner);
      ki.mitte.applyMatrix4(this.kleiner);
    } else this.g.kleiner = null;
    if (this.auf) ki.angekommen = sitzt;
  }
  setze(p, a) {
    this.auf = null;
    this.mass = this.massF[0] = 1;
    this.massF[1] = 0;
    this.g.kleiner = null;
    this.ort.copy(p);
    this.a = a;
    this.fuesse.steht = false;
    this.haftet = -1;
    this.huepf = this.tempo = this.kipp = this.steig = 0;
    this.tun = null;
    this.abflug = false;
    this.rolle = null;
    this.dreh2 = 0;
    this.tunUhr = 3;
    this.spann = this.kraft = this.flug = 0;
    for (const f of [
      this.om,
      this.hocke,
      this.neig,
      this.plus,
      this.putz,
      this.reck.L,
      this.reck.R,
      this.flF,
      this.spF,
      this.kF,
      this.sF,
      this.vf,
      this.vh,
      this.krF,
      this.buF,
      this.hiF,
      this.weF,
    ])
      f[0] = f[1] = 0;
  }
  // What carries it: the ground or the water that really is there, and only near the visitor. null = nothing does (the visitor is high up, or there is no ground in this room at all, ki.leer): then it stays on the wing. A hand carries it too, see bild
  traegt(ki, gast, x, z, hoch = 4) {
    if (ki.leer || !this.eig.lands) return null;
    const b = boden(x, z);
    return gast.y - b > hoch ? null : b;
  }
  // on the wing beside the visitor at once, for when it appears where nothing carries it
  inDieLuft(gast) {
    this.ort.y = gast.y - 1;
    this.zustand = 'schwebt';
    this.uhr = 6;
    this.haftet = 0;
    this.spann = this.flug = 1;
    this.v.set(0, 0, 0);
  }
  // near the visitor and ready: it sits, or where nothing carries it, it holds itself in the air beside him
  get bereit() {
    return this.zustand === 'sitzt' || (this.zustand === 'schwebt' && this.dabei === true);
  }
  sitzplatz(gast, ki, mal = 0) {
    const w =
        ki.blickrichtung +
        (ki.nurRechts || Math.random() < 0.5 ? -1 : 1) * ((ki.nurRechts ? 0.68 : 0.15) + (ki.nurRechts ? 0.25 : 0.8) * Math.random()),
      r = this.eig.distance * (0.88 + 0.44 * Math.random());
    this.platz.set(ki.stand.x - Math.sin(w) * r, 0, ki.stand.z - Math.cos(w) * r);
    const b = this.traegt(ki, gast, this.platz.x, this.platz.z);
    if (b === null) return mal < 5 ? this.sitzplatz(gast, ki, mal + 1) : null;
    this.platz.y = b;
    return this.platz;
  }
  // with the visitor right before its beak it first hops round, then it goes: no bird starts into a face
  // how far a hand is from its feathers: head, neck, body
  flaeche(p, ki) {
    _w.lerpVectors(ki.kopf, ki.mitte, 0.5);
    const m = this.mass;
    return Math.min(p.distanceTo(ki.kopf) - 0.13 * m, p.distanceTo(_w) - 0.16 * m, p.distanceTo(ki.mitte) - 0.25 * m);
  }
  fliege(holt = false) {
    if (this.zustand === 'sitzt' && !this.abflug) {
      this.holt = holt;
      const p = this.gast,
        da = p ? winkel(this.a - Math.atan2(p.x - this.ort.x, p.z - this.ort.z)) : 3;
      if (Math.abs(da) < 1.35 && this.huepf <= 0 && Math.hypot(p.x - this.ort.x, p.z - this.ort.z) < 6) {
        this.abflug = true;
        this.tun = null;
        this.springe(0, 0, (da < 0 ? -1 : 1) * Math.min(1.25, 1.75 - Math.abs(da)), 0.09);
        return;
      }
      this.abflug = false;
      this.zustand = 'duckt';
      this.uhr = 0.42;
      this.runde = 0;
      this.tun = null;
    }
  }
  // the folded wing: where every bone and feather lies along the flank, worked out once
  falten() {
    const k = this.k,
      aus = new Map(),
      welt = new Map(),
      m = new M(),
      w0 = this.g.ruhe.wurzel;
    const lege = (o, pos, vonX, hin, aussen) => {
      // turns the resting frame (direction vonX, upper side up) onto (hin, aussen)
      const rahmen = (d, n) => {
          d = d.clone().normalize();
          n = n.clone().addScaledVector(d, -n.dot(d)).normalize();
          return new Q().setFromRotationMatrix(m.makeBasis(d, n, new V().crossVectors(d, n)));
        },
        q = rahmen(hin, aussen).multiply(rahmen(vonX, Y).invert());
      welt.set(o, { p: pos, q });
      const e = welt.get(o.parent) ?? { p: w0, q: new Q() },
        qi = e.q.clone().invert();
      aus.set(o, { p: pos.clone().sub(e.p).applyQuaternion(qi), q: qi.multiply(q) });
    };
    for (const [S, s] of [
      ['L', 1],
      ['R', -1],
    ]) {
      const n = new V(s, 0.3, 0),
        sch = new V(s * 0.135, 0.81, 0.13),
        elb = new V(s * 0.175, 0.62, -0.16),
        hgl = new V(s * 0.185, 0.745, 0.235),
        spitze = new V(s * 0.19, 0.66, 0.0),
        quer = new V(s, 0, 0);
      lege(k['oberarm' + S], sch, quer, elb.clone().sub(sch), n);
      lege(k['unterarm' + S], elb, quer, hgl.clone().sub(elb), n);
      lege(k['hand' + S], hgl, quer, spitze.clone().sub(hgl), n);
      for (const [b, grad, wo, i] of this.federn[S]) {
        const w = (grad * PI) / 180,
          d0 = new V(s * Math.cos(w), -0.02, -Math.sin(w));
        if (wo === 'hand')
          lege(
            b,
            new V(s * (0.186 - i * 0.0012), 0.655 + i * 0.01, 0.02 + 0.008 * i),
            d0,
            new V(-s * 0.115, -0.3 + i * 0.012, -0.94),
            new V(s, 0.22, 0),
          );
        else
          lege(
            b,
            new V()
              .lerpVectors(hgl, elb, Math.min(0.8 + (i - 10) * 0.03, i * 0.08))
              .add(new V(s * (0.02 + 0.0018 * i), 0.012 + 0.0085 * i, 0)),
            d0,
            new V(-s * (0.1 + 0.012 * i), -0.52 + 0.026 * i, -0.86),
            new V(s, 0.18 + 0.05 * i, 0),
          );
      }
    }
    return aus;
  }
  // what it does on the ground by itself: walks a few steps, hops, preens, puffs itself up, stretches one wing, drinks from the lake, wipes its beak, pecks at a spark, stands tall and looks around
  // what it plays out by itself, from what really happens: a greeting when the visitor turns to it after a while, a bow when he keeps looking, thought while Claude thinks, a nod when the visitor has finished, a tilted head after Claude's last word (it waits for the answer), joy when something is done
  spiele(dt, ki, be, st, hr) {
    const ge = this.gesten,
      sitzt = this.zustand === 'sitzt' && this.huepf <= 0;
    this.pauseG = (this.pauseG ?? 0) - dt;
    this.gruss = (this.gruss ?? 0) - dt;
    if (this.neuOrt > 0 && sitzt) {
      if (ki.zeigt || ki.reise) this.neuOrt = 0;
      else if (this.neuOrt === 1.1) {
        this.neuOrt -= dt;
        if (!hr.horcht && st.stumm > 0.5) {
          ge.spiele('gruesst', 1.5);
          this.gruss = 90;
          this.pauseG = 3;
        }
      } else if (ge.was !== 'gruesst' && (this.neuOrt -= dt) <= 0 && !hr.horcht && st.stumm > 0.5) {
        this.tun = 'schaut';
        this.tunT = 0;
        this.zuletzt = 'schaut';
      }
    }
    /* a new place: a greeting, then a look around */ const wunsch = ki.geste && sitzt ? ki.geste.name : null;
    if (wunsch) {
      ki.geste = null;
      ge.spiele(wunsch, wunsch === 'nickt' ? 0.4 : wunsch === 'freut' ? 1.1 : 1.9);
      this.pauseG = 3;
    }
    const war = (this.warG ??= { stumm: 9, hoert: 0, freude: 0, denkt: 0, sprach: 0 });
    war.sprach = st.stumm < 0.3 ? war.sprach + dt : war.sprach;
    const frei = sitzt && this.pauseG < 0 && !ki.zeigt,
      tu = (n, d, p = 3) => {
        ge.spiele(n, d);
        this.pauseG = p;
      };
    if (frei) {
      if ((ki.freude ?? 0) > 0.9 && war.freude < 0.9) tu('freut', 1.1, 4);
      else if (ki.hoert > 0.5 && war.hoert <= 0.5) war.zu = 0;
      else if (ki.hoert <= 0.4 && war.hoert > 0.4 && (war.zu ?? 0) > 0.8) tu('nickt', 0.36, 1);
      else if ((ki.denkt ?? 0) > 0.6 && (war.denkt += dt) > 0.5) {
        tu('denkt', 1.6 + Math.random(), 4 + 2 * Math.random());
        war.denkt = -1;
      } else if (st.stumm > 0.75 && war.stumm <= 0.75 && war.sprach > 1.5) {
        tu(Math.random() < 0.6 ? 'fragt' : 'laedt', 1.5);
        war.sprach = 0;
      } else if (be?.an && be.dauer > 0.5 && this.gruss < 0 && st.stumm > 1 && ki.hoert < 0.3) {
        tu('gruesst', 1.0, 6);
        this.gruss = 90;
      }
    }
    if (ki.hoert > 0.5) war.zu = (war.zu ?? 0) + dt;
    war.stumm = st.stumm;
    war.hoert = ki.hoert;
    war.freude = ki.freude ?? 0;
    if ((ki.denkt ?? 0) < 0.3) war.denkt = 0;
  }
  einfall(ki) {
    const r = ki.betrachtet?.an ? 0.47 + 0.13 * Math.random() : Math.random();
    this.tunUhr = (2 + Math.random() * 4) / (0.3 + 1.4 * this.eig.lively);
    this.tunT = 0;
    this.seite = Math.random() < 0.5 ? -1 : 1;
    if (r < 0.34) {
      const w = Math.random() * 6.2832,
        d = 0.25 + 0.45 * Math.random();
      this.geh.set(this.platz.x + Math.sin(w) * d, 0, this.platz.z + Math.cos(w) * d);
      this.tun = r < 0.2 ? 'geht' : 'huepft';
    } else
      this.tun =
        r < 0.47
          ? 'putzt'
          : r < 0.54
            ? 'plustert'
            : r < 0.61
              ? 'reckt'
              : r < 0.72
                ? 'trinkt'
                : r < 0.79
                  ? 'wetzt'
                  : r < 0.86
                    ? 'pickt'
                    : 'schaut';
    if (this.tun === this.zuletzt) this.tun = 'schaut';
    this.zuletzt = this.tun;
  }
  springe(vx, vz, w, h) {
    this.huepf = 0.4;
    this.hx = vx;
    this.hz = vz;
    this.dreht = w;
    this.hochS = h;
    const F = this.fuesse;
    for (let i = 0; i < 2; i++) {
      F.von[i].copy(F.ort[i]);
      F.auf[i] = -1;
    }
    F.laeuft = false;
  }
  tue(dt, t, ki, gast) {
    const { k, g, fuesse: F, ort, stimme: st, gehoer: hr } = this;
    st.bild(dt, ki.rede);
    hr.bild(dt, ki);
    const ge = this.gesten.bild(dt, st),
      be = ki.betrachtet,
      gesehen = !!be?.an,
      schaut = feder(
        this.schauF,
        hr.horcht || hr.bei || gesehen || this.zustand === 'vor' || this.zustand === 'kehrt' || (this.fuehrt && ki.reise?.anteil < 0.45)
          ? 1
          : 0,
        dt,
        7,
      );
    if (be?.neu && be.weg > 2.5) {
      this.stutzt = 1.5;
      this.stutzS = Math.random() < 0.5 ? -1 : 1;
      if (this.tun === 'putzt' || this.tun === 'pickt' || this.tun === 'wetzt' || this.tun === 'schaut') this.tun = null;
      this.tunUhr = Math.max(this.tunUhr, 2.5);
    }
    this.stutzt = (this.stutzt ?? 0) - dt;
    const stutzt = feder((this.stF ??= [0, 0]), this.stutzt > 0 ? this.stutzS : 0, dt, 13);
    /* looked at: it stops short, tilts its head and looks back */ this.kommUhr -= dt;
    this.gast = gast;
    if (this.abflug && this.huepf <= 0) {
      this.abflug = false;
      if (this.zustand === 'sitzt' && (!hr.bei || this.holt)) {
        this.zustand = 'duckt';
        this.uhr = 0.42;
        this.runde = 0;
        this.tun = null;
      }
    }
    this.falte ??= this.falten();
    this.spiele(dt, ki, be, st, hr);
    this.uhr -= dt;
    const weit = Math.hypot(ort.x - gast.x, ort.z - gast.z),
      ruhig = ki.rede < 0.05 && !hr.horcht && !hr.bei && !ki.spiel;
    let spannSoll = 0,
      kraftSoll = 0,
      hoch = 0,
      hockt = 0,
      lehnt = 0,
      plustert = 0.22 * st.da + 0.35 * ge.kehl,
      takt = 9.5;
    F.hx[0] = 0.118 * 1.15;
    F.hx[1] = -F.hx[0];
    F.hz[0] = F.hz[1] = 0;
    if (this.haftet < 0) this.haftet = this.zustand === 'steigt' ? 0 : 1;
    const amBoden = this.zustand === 'sitzt' || this.zustand === 'duckt';
    let om = 0,
      vorT = 0;
    // pointing: it comes near, turns so that the target lies at its side and the visitor still sees its face, then the wing goes out
    const zg = ki.zeigt;
    let zA = null,
      zeigtAn = false;
    if (zg) {
      hr.uhr = Math.max(hr.uhr, 5);
      if (this.zg !== zg) {
        this.zg = zg;
        this.zeigA = null;
        this.kw = this.kh = 0;
        const lx = zg.ziel.x - gast.x,
          lz = zg.ziel.z - gast.z,
          nahe = zeigPlatz(zg.ziel, gast, ort, _s);
        if (nahe) this.kommUhr = 0;
        if (nahe && this.zustand === 'sitzt') {
          if (weit < 5 && Math.hypot(_s.x - ort.x, _s.z - ort.z) > 0.45) {
            this.geh.copy(_s);
            this.platz.set(_s.x, boden(_s.x, _s.z), _s.z);
            this.tun = 'huepft';
            this.tunT = -2;
            this.huepf = 0;
          }
        } else if (Math.hypot(lx, lz) < 7 && this.zustand === 'sitzt') {
          const w = Math.atan2(-lx, -lz),
            d = winkel(Math.atan2(gast.x - ort.x, gast.z - ort.z) - w);
          if (Math.abs(d) < 0.52 && weit < 5) {
            const n = w + (d < 0 ? -0.66 : 0.66);
            this.geh.set(gast.x - Math.sin(n) * 2.35, 0, gast.z - Math.cos(n) * 2.35);
            this.platz.set(this.geh.x, boden(this.geh.x, this.geh.z), this.geh.z);
            this.tun = 'huepft';
            this.tunT = -2;
            this.huepf = 0;
          }
        } /* it does not stand in the way of what it shows */
      }
      const x = zg.ziel.x - ort.x,
        z = zg.ziel.z - ort.z,
        T = Math.atan2(x, z);
      if (this.zustand === 'sitzt' && this.tun !== 'huepft' && weit < 5) {
        if (this.zeigA === null) {
          const L = Math.atan2(gast.x - ort.x, gast.z - ort.z),
            v = winkel(T - L);
          this.zeigS = v > 0 ? 1 : -1;
          this.zeigA = this.zeigS * klemm(Math.abs(v), 0.85, 1.95);
          this.zeigN = Math.abs(v) < 0.7 && Math.hypot(x, z) < 4 ? 0.66 : 1;
        }
        this.zeigK = klemm((Math.hypot(x, z, zg.ziel.y - ort.y - 0.9) - 0.12 - 0.56) / 1.95, 0.46, 1);
        /* the wing reaches out only so far that its tip stays a hand's breadth away */ zA = T - this.zeigA;
        /* as much of its face towards the visitor as the wing allows */ if (Math.abs(winkel(zA - this.a)) < 0.42 && this.huepf <= 0) {
          zg.t += dt;
          zeigtAn = zg.t < zg.dauer - 0.35;
        }
        this.tun = null;
      }
      if (zeigtAn) {
        const S = this.zeigS > 0 ? 'L' : 'R';
        if (this.zeF && this.zeF[0] > 0.8 && dt > 0) {
          k['schwinge' + S + '0'].getWorldPosition(_v);
          k['oberarm' + S].getWorldPosition(_w);
          _v.sub(_w);
          _w.subVectors(zg.ziel, _w);
          this.kw = klemm(this.kw + winkel(Math.atan2(_w.x, _w.z) - Math.atan2(_v.x, _v.z)) * this.zeigS * dt * 5, -0.9, 0.9);
          this.kh = klemm(
            this.kh + (Math.atan2(_w.y, Math.hypot(_w.x, _w.z)) - Math.atan2(_v.y, Math.hypot(_v.x, _v.z))) * dt * 5,
            -0.7,
            0.7,
          );
        } // it corrects its aim by eye
        this.zeigW = klemm(winkel(T - this.a) * this.zeigS, 0.5, 2.1) + this.kw;
        this.zeigH = klemm(Math.atan2(zg.ziel.y - ort.y - 0.92, Math.hypot(x, z)), -0.45, 0.95) + this.kh;
      }
    } else this.zg = null;
    // without words. The visitor's hand comes near: it looks at the hand and stretches towards it. He comes very close: a hop back. He gazes at something for a while: it looks there too, then at him again
    const leise = !hr.horcht && st.stumm > 0.8 && !zg;
    let hand = null;
    if (ki.umfeld && this.zustand === 'sitzt')
      for (const q of ki.umfeld.haende)
        if (q.da && q.ort.y > ort.y + 0.5) {
          const d = Math.hypot(q.ort.x - ort.x, q.ort.y - ort.y - 1.25, q.ort.z - ort.z);
          if (d < 0.95 && (!hand || d < hand.d)) hand = { d, ort: q.ort };
        }
    const neugier = feder((this.neuF ??= [0, 0]), hand && leise ? klemm((0.95 - hand.d) / 0.4, 0, 1) : 0, dt, 4);
    if (
      this.zustand === 'sitzt' &&
      weit < 1.05 &&
      !hand &&
      !(this.nahUhr > 0) &&
      this.huepf <= 0 &&
      !zg &&
      (this.scheu = (this.scheu ?? 0) - dt) < 0
    ) {
      const x = (ort.x - gast.x) / Math.max(weit, 0.05),
        z = (ort.z - gast.z) / Math.max(weit, 0.05);
      this.springe(x * 0.5, z * 0.5, 0, 0.12);
      this.platz.set(ort.x + x * 0.5, boden(ort.x, ort.z), ort.z + z * 0.5);
      this.scheu = 0.7;
      this.tun = null;
      this.gesten.spiele('zuckt', 0.5);
    }
    // Touched. First it looks at the hand, a moment later at the visitor's face (that order reads as trust), leans into the palm, throat feathers up, eyes half shut; if it goes on it fluffs up all over
    const ta = ki.tast,
      sm = feder((this.smF ??= [0, 0]), ta?.an ? 1 : ta && ta.weg < 0.5 ? 0.6 : 0, dt, ta?.an ? 5 : 2.4),
      traut = !!ta && ta.weg < 1 && ta.dauer > 0.9,
      tr = feder((this.trF ??= [0, 0]), traut ? 1 : 0, dt, 3.5);
    if (ta && this.zustand === 'sitzt') {
      if (ta.hart && this.huepf <= 0 && !this.tun) {
        const x = ort.x - ta.ort.x,
          z = ort.z - ta.ort.z,
          l = Math.max(0.05, Math.hypot(x, z));
        this.springe((x / l) * 0.5, (z / l) * 0.5, 0, 0.16);
        this.platz.set(ort.x + (x / l) * 0.5, boden(ort.x, ort.z), ort.z + (z / l) * 0.5);
        this.gesten.spiele('straeubt', 0.8);
      }
      if (ta.an) {
        this.uhr = Math.max(this.uhr, 8);
        this.tunUhr = Math.max(this.tunUhr, 3);
        if (this.tun !== 'huepft') this.tun = null;
        this.nahUhr = 6;
        if (sm > 0.3) {
          _w.copy(ta.ort).sub(ort).applyAxisAngle(Y, -this.a);
          this.smS = zu(this.smS ?? 0, klemm(_w.x * 5, -1, 1), dt, 4);
        }
      }
      // a hand held out to it: it hops over, close enough to be touched, and stays there until he has been without a hand for a while
      if (ta.wink > 0.9 && !zg && !ki.hol && !ki.vor && weit > 1.5 && weit < 5.5 && this.huepf <= 0 && this.tun !== 'huepft') {
        const w = Math.atan2(ta.winkOrt.x - gast.x, ta.winkOrt.z - gast.z),
          r = Math.hypot(ta.winkOrt.x - gast.x, ta.winkOrt.z - gast.z) + 0.54;
        this.geh.set(gast.x + Math.sin(w) * r, 0, gast.z + Math.cos(w) * r);
        this.platz.set(this.geh.x, boden(this.geh.x, this.geh.z), this.geh.z);
        this.tun = 'huepft';
        this.tunT = -3;
        this.nahUhr = 6;
        this.uhr = Math.max(this.uhr, 10);
      }
      if (this.nahUhr > 0) {
        this.scheu = Math.max(this.scheu ?? 0, 0.3);
        if (!hand && !ta.an && ta.wink < 0.1 && this.tun !== 'huepft') {
          this.nahUhr -= dt;
          if (this.nahUhr <= 0 && weit < 1.7 && !hr.bei) {
            const w = Math.atan2(ort.x - gast.x, ort.z - gast.z);
            this.geh.set(gast.x + Math.sin(w) * 2.2, 0, gast.z + Math.cos(w) * 2.2);
            this.platz.set(this.geh.x, boden(this.geh.x, this.geh.z), this.geh.z);
            this.tun = 'huepft';
            this.tunT = -2;
          }
        }
      }
    }
    ki.lid = 0.85 * sm * (traut ? 1 : 0.35);
    const ms = ki.mitschau;
    if ((this.mitUhr = (this.mitUhr ?? 4) - dt) < 0 && leise && !gesehen && ms && ms.alt > 1.4 && ms.alt < 6) {
      this.mitUhr = 7 + 6 * Math.random();
      this.mitBis = 1.9;
    }
    this.mitBis = (this.mitBis ?? 0) - dt;
    const mitS = this.mitBis > 0 && leise && !gesehen && ms ? ms.ort : null;
    const zw = klemm(feder((this.zeF ??= [0, 0]), zeigtAn ? this.zeigN : 0, dt, 6.5), 0, 1),
      zumZiel = zg && zg.t > 0 && (zg.t < 1.15 || (zg.t > 2.1 && zg.t < zg.dauer - 0.7)); // it looks there, back to the visitor, there again
    if ((ki.vor || ki.hol?.phase === 'hin') && !ki.reise && this.zustand === 'sitzt' && this.huepf <= 0) {
      this.zustand = 'duckt';
      this.uhr = ki.hol?.jagd ? 0.24 : 0.4;
      this.runde = 0;
      this.holt = true;
      this.tun = null;
      this.abflug = false;
    } // it leads: off first, the visitor comes after
    if (ki.reise?.fern && this.zustand === 'sitzt') {
      this.zustand = 'duckt';
      this.uhr = 0.15;
      this.runde = 0;
      this.holt = true;
      this.tun = null;
      this.abflug = false;
      this.huepf = 0;
    }
    if (ki.reise?.fern && this.zustand === 'duckt') {
      ort.addScaledVector(ki.trage, 0.85);
      for (const f of F.ort) f.addScaledVector(ki.trage, 0.85);
      this.trug = 0.85;
    } // The visitor is off on a journey: up at once and along with him
    if (amBoden) {
      const grund = this.auf ? Math.max(this.platz.y, boden(ort.x, ort.z)) : boden(ort.x, ort.z);
      if (!this.auf && this.zustand === 'sitzt') {
        // nothing under it any more: up. The ground sank or went: wings open, down to what is there now. The visitor rose high: after him
        const faellt = this.huepf <= 0 && ort.y > grund + 0.6;
        this.fernUhr = this.traegt(ki, gast, ort.x, ort.z, 4.6) === null ? (this.fernUhr ?? 0) + dt : 0;
        if (ki.leer || !this.eig.lands || faellt) {
          this.zustand = 'kehrt';
          this.geduld = 9;
          this.kommUhr = 0;
          this.abUhr = 0.5;
          F.steht = false;
          this.tun = null;
          this.abflug = false;
          this.huepf = 0;
          this.v.set(Math.sin(this.a) * 1.6, 1.2, Math.cos(this.a) * 1.6);
          this.vf[0] = 1.6;
          this.vh[0] = 1.2;
          this.vf[1] = this.vh[1] = 0;
          this.zug?.set(0, 0, 0);
          this.hocke[1] = -1;
        } else if (this.fernUhr > 1.2 && this.huepf <= 0 && !this.abflug) this.fliege(true);
      }
      if (this.zustand === 'kehrt' || (this.zustand === 'duckt' && this.uhr < 0.17));
      else if (ort.y > grund + 0.6) {
        ort.y = zu(ort.y, grund, dt, 6);
      } else ort.y = zu(ort.y, grund, dt, 14);
      const br = Math.exp(-dt * 7);
      this.v.x *= br;
      this.v.z *= br;
      this.v.y = 0;
      ort.x += this.v.x * dt;
      ort.z += this.v.z * dt;
      this.steig = feder(this.sF, 0, dt, 7);
      feder(this.kF, 0, dt, 7);
      this.kipp = -this.kF[0] * 1.15;
      if (!F.steht) F.stelle(ort, this.a);
      if (this.zustand === 'duckt' && hr.bei && !this.holt && this.uhr > 0.2) {
        this.zustand = 'sitzt';
        this.uhr = 9;
      } // spoken to in the very moment it wants to leave: it stays
      if (this.zustand === 'duckt') {
        // crouches, looks where it wants to go, wings half open, then the legs throw it up
        const p = 1 - this.uhr / 0.42;
        hockt = 0.1 * weich(p * 1.6);
        lehnt = 0.42 * weich(p * 1.3);
        spannSoll = p > 0.25 ? 0.85 : 0;
        this.schlag = 1.45;
        kraftSoll = p > 0.25 ? 1.1 : 0;
        if (this.uhr < 0.16) {
          const q = weich(1 - this.uhr / 0.16);
          hockt = 0.1 * (1 - q);
          this.v.set(Math.sin(this.a) * 2.1 * q, 3.1 * q, Math.cos(this.a) * 2.1 * q);
          ort.addScaledVector(this.v, dt);
        }
        if (this.uhr < 0) {
          this.zustand = 'steigt';
          this.uhr = 1.3;
          if (ki.reise?.fern) {
            this.haftet = 0;
            F.steht = false;
            const q = winkel(Math.atan2(gast.x - ort.x, gast.z - ort.z) - ki.blickrichtung);
            this.seite2 = q > 0 ? -1 : 1;
          }
          const weg = Math.atan2(ort.x - gast.x, ort.z - gast.z);
          this.kurs = this.a + klemm(winkel(weg - this.a), -1.7, 1.7);
          this.v.set(Math.sin(this.a) * 2.1, 3.1, Math.cos(this.a) * 2.1);
          this.hocke[1] = -1.2;
        }
      } else {
        if (ruhig && !this.tun && this.huepf <= 0 && (this.tunUhr -= dt) < 0) this.einfall(ki);
        if (!ruhig && this.tun !== 'geht' && this.tun !== 'huepft') this.tun = null;
        this.tunT += dt;
        const tun = this.tun,
          T = this.tunT,
          gx = this.geh.x - ort.x,
          gz = this.geh.z - ort.z,
          gd = Math.hypot(gx, gz),
          unterwegs = tun === 'geht' || tun === 'huepft',
          da = winkel(
            unterwegs
              ? Math.atan2(gx, gz) - this.a
              : (zA ??
                  (neugier > 0.15 && hand && !traut
                    ? Math.atan2(hand.ort.x - ort.x, hand.ort.z - ort.z)
                    : Math.atan2(gast.x - ort.x, gast.z - ort.z) - 0.72 * this.blickseite())) - this.a,
          );
        if (hr.bei) {
          this.uhr = Math.max(this.uhr, 7);
          if (this.kommUhr < 0 && this.huepf <= 0 && !unterwegs && (weit > this.eig.distance + 1.1 || seitab(ort, ki) > 1.2)) {
            this.kommUhr = 2.5;
            if (weit < this.eig.distance + 3 && seitab(ort, ki) < 1.2) {
              beiGast(ort, ki, this.eig.distance, this.geh);
              this.platz.set(this.geh.x, boden(this.geh.x, this.geh.z), this.geh.z);
              this.tun = 'huepft';
              this.tunT = -4;
            } else this.fliege(true);
          }
        } // called from afar: it hops nearer, or flies over
        if (unterwegs && (gd < 0.1 || T > 6)) this.tun = null;
        else if (
          (tun === 'putzt' && T > 4.2) ||
          (tun === 'plustert' && T > 2.6) ||
          (tun === 'reckt' && T > 2.8) ||
          T > ({ trinkt: 5.4, wetzt: 2.7, pickt: 2.3, schaut: 4.6 }[tun] ?? 99)
        )
          this.tun = null;
        if (this.huepf <= 0) {
          if (tun === 'huepft') {
            if (Math.abs(da) > 0.5) this.springe(0, 0, klemm(da, -1, 1), 0.07);
            else {
              const l = Math.min(0.26, gd);
              this.springe(Math.sin(this.a + da) * l, Math.cos(this.a + da) * l, da, 0.1);
            }
          } else if (tun === 'geht') {
            om = klemm(da * 3, -2.4, 2.4);
            vorT = klemm(gd * 2.2, 0.1, 0.36) * klemm(Math.cos(da) * 1.3, 0, 1);
          } else if (Math.abs(da) > (zA === null ? (neugier > 0.15 ? 0.25 : 0.55) : zw > 0.1 ? 0.6 : 0.3))
            this.springe(0, 0, klemm(da, -0.8, 0.8), 0.08);
        }
        if (tun === 'putzt') lehnt = -0.1;
        if (neugier > 0.05) lehnt = 0.3 * neugier * (1 - 0.95 * sm);
        if (tun === 'schaut') lehnt = -0.12;
        if (tun === 'plustert') plustert = weich(T / 0.7) * weich((2.6 - T) / 0.8);
        if (hr.bei) lehnt = 0.05 * (1 - st.da);
        plustert = Math.max(plustert, sm * (0.35 + 0.35 * weich((ta?.dauer ?? 0) / 5)));
        if (this.uhr < 0 && ruhig && this.huepf <= 0) {
          if (Math.random() < (gesehen ? 0.3 : 0.9) * this.eig.lively && !ki.bleib) this.fliege();
          else this.uhr = 9 + Math.random() * 14;
        }
        if (weit > 9 && this.huepf <= 0) this.fliege(hr.bei);
      }
      // on foot: steps with planted feet, or a hop with both feet together
      feder(this.om, om, dt, 9);
      this.a += this.om[0] * dt;
      this.tempo = zu(this.tempo, vorT, dt, 7);
      if (!vorT && this.tempo < 0.01) this.tempo = 0;
      ort.x += Math.sin(this.a) * this.tempo * dt;
      ort.z += Math.cos(this.a) * this.tempo * dt;
      if (this.huepf > 0) {
        const vorher = this.huepf;
        this.huepf -= dt;
        const p = 1 - Math.max(0, this.huepf) / 0.4,
          luft = klemm((p - 0.28) / 0.6, 0, 1),
          dL = luft - klemm((1 - vorher / 0.4 - 0.28) / 0.6, 0, 1);
        hockt = p < 0.28 ? 0.055 : p > 0.86 ? 0.05 : 0;
        this.a += this.dreht * dL;
        ort.x += this.hx * dL;
        ort.z += this.hz * dL;
        hoch = this.hochS * 4 * luft * (1 - luft);
        for (let i = 0; i < 2; i++) {
          const o = F.ort[i],
            v = F.von[i],
            e = weich(luft),
            r = 1 - luft;
          F.heim(i, ort, this.a + this.dreht * r, _w);
          _w.x += this.hx * r;
          _w.z += this.hz * r;
          o.set(v.x + (_w.x - v.x) * e, 0, v.z + (_w.z - v.z) * e);
          o.y = v.y + (_w.y - v.y) * e + (hoch * 1.0 + 0.035 * Math.sin(PI * luft));
        }
        if (this.huepf <= 0) {
          this.hocke[1] += 0.35;
          for (let i = 0; i < 2; i++) F.ort[i].y = F.grund(F.ort[i].x, F.ort[i].z);
        }
      } else if (this.zustand === 'sitzt') F.schreite(dt, ort, this.a, this.tempo, this.om[0], 1.5 + 1.6 * this.tempo, 0.6, 0.075, 0.05);
      this.haftet = zu(this.haftet, 1, dt, 14);
      this.gang = zu(this.gang ?? 0, klemm(this.tempo / 0.15 + Math.abs(this.om[0]) * 0.4, 0, 1), dt, 6);
    } else {
      spannSoll = 1;
      this.gang = 0; // flight: climbs, circles over the lake, comes back and lands beside the visitor
      // It steers like a bird: first it leans, and the lean carries it round. The way ahead is taken from where it is, never from a point that runs ahead by the clock (that made it catch up, stall and swerve).
      let eile = 7,
        z = this.zustand,
        will = this.kurs,
        vy = 2.2,
        eng = 0,
        hinter = false;
      const sw = ki.blickrichtung;
      if (z === 'steigt') {
        if (this.haftet <= 0) this.kurs = will = this.a;
        eile = 5.2;
        vy = 2.4;
        if (this.uhr < 0) {
          this.zustand = z = 'kreist';
          this.uhr = 15 + Math.random() * 9;
          this.geduld = 14;
          this.mx = NaN;
          const da = winkel(Math.atan2(ki.stand.x - Math.sin(sw) * 13 - ort.x, ki.stand.z - Math.cos(sw) * 13 - ort.z) - this.a);
          this.sinn = da > 0 ? 1 : -1;
        }
      }
      // called: it breaks off whatever it is doing, leans into a tighter curve and comes in, from any point of the flight
      if (hr.bei && (z === 'kreist' || (z === 'steigt' && this.uhr < 0.7 && this.haftet < 0.02))) {
        this.zustand = z = 'kommt';
        this.sucht = false;
        this.geduld = 9;
        this.kommUhr = 0;
      }
      if (ki.vor && !ki.reise && z !== 'vor' && this.haftet < 0.35) {
        this.zustand = z = 'vor';
        this.rolle = null;
        this.sucht = false;
        this.vorW = undefined;
      }
      if (z === 'vor' && !ki.vor && (!ki.reise?.fern || this.haftet >= 0.6)) {
        this.zustand = z = 'kommt';
        this.geduld = 9;
        this.kommUhr = 0;
      }
      if (z !== 'reist' && z !== 'vor') this.fuehrt = false;
      if (this.auf && z !== 'arm' && this.haftet < 0.35) {
        this.zustand = z = 'arm';
        this.rolle = null;
        this.sucht = false;
      }
      if (ki.hol?.phase === 'hin' && !ki.vor && !ki.reise && z !== 'holt' && this.haftet < 0.35) {
        this.zustand = z = 'holt';
        this.rolle = null;
        this.sucht = false;
      }
      if (
        z === 'holt' &&
        (!ki.hol || (!ki.reise && ki.hol.phase === 'her' && Math.hypot(ki.hol.platz.x - ort.x, ki.hol.platz.z - ort.z) < 6.5))
      ) {
        this.zustand = z = 'kehrt';
        this.geduld = 9;
        this.kommUhr = 0;
      }
      if (ki.reise?.fern && z !== 'reist' && this.haftet < 0.6) {
        this.fuehrt = z === 'vor';
        if (!this.trug || !this.seite2) this.seite2 = winkel(Math.atan2(gast.x - ort.x, gast.z - ort.z) - ki.blickrichtung) > 0 ? -1 : 1;
        this.zustand = z = 'reist';
        this.rolle = null;
        this.sucht = false;
        this.mit ??= [
          [0, 0],
          [0, 0],
          [0, 0],
        ];
        for (let i = 0; i < 3; i++) {
          const c = 'xyz'[i];
          this.mit[i][0] = ort[c] - gast[c] + ki.trage[c];
          this.mit[i][1] = this.v[c] - (dt > 0 ? ki.trage[c] / dt : 0) * (1 - (this.trug ?? 0));
        }
        this.trug = 0;
      }
      if (z === 'reist' && !ki.reise) {
        this.neuOrt = 1.1;
        this.zustand = z = 'kehrt';
        this.geduld = 9;
        this.kommUhr = 0;
        const h = Math.hypot(this.v.x, this.v.z);
        if (h > 8) {
          this.v.x *= 8 / h;
          this.v.z *= 8 / h;
        }
        this.v.y = klemm(this.v.y, -2, 2);
        beiGast(ort, ki, this.eig.distance, this.platz);
        this.platz.y = boden(this.platz.x, this.platz.z);
        const px = this.platz.x - ort.x,
          pz = this.platz.z - ort.z;
        if (Math.hypot(px, pz) > 1.2 && Math.abs(winkel(Math.atan2(px, pz) - this.a)) < 0.9) this.zustand = z = 'landet';
      } // the place already lies before it: straight down
      if (z === 'kehrt') {
        this.geduld -= dt;
        if (this.kommUhr <= 0 || ki.hol) {
          if (ki.hol) this.platz.copy(ki.hol.platz);
          else beiGast(ort, ki, this.eig.distance, this.platz);
          if (ki.zeigt && !ki.hol) zeigPlatz(ki.zeigt.ziel, gast, ort, this.platz);
          this.platz.y = boden(this.platz.x, this.platz.z);
          this.kommUhr = 60;
        }
        const d = Math.hypot(this.platz.x - ort.x, this.platz.z - ort.z);
        this.abUhr = (this.abUhr ?? 0) - dt;
        if (d < 2.4 && this.abUhr < 0 && Math.hypot(this.v.x, this.v.z) < (ki.spiel ? 3.4 : 5.5)) this.zustand = z = 'landet';
        else if (this.geduld < 0 || d > 25) {
          this.zustand = z = 'kommt';
          this.geduld = 9;
          this.kommUhr = 0;
        }
      }
      if (z === 'kommt') {
        const px0 = this.platz.x - ki.stand.x,
          pz0 = this.platz.z - ki.stand.z;
        if (this.kommUhr <= 0 || Math.hypot(px0, pz0) > this.eig.distance + 1.7) {
          beiGast(ort, ki, this.eig.distance, this.platz);
          if (ki.zeigt) zeigPlatz(ki.zeigt.ziel, gast, ort, this.platz);
          this.platz.y = boden(this.platz.x, this.platz.z);
          this.kommUhr = 60;
        }
        this.geduld -= dt;
        const px = this.platz.x - ort.x,
          pz = this.platz.z - ort.z,
          d = Math.hypot(px, pz),
          hin = Math.atan2(px, pz),
          da = winkel(hin - this.a),
          h = Math.max(1, Math.hypot(this.v.x, this.v.z)),
          R = (h * Math.max(4.5, h)) / (9.8 * Math.tan(0.92) * 0.85),
          s = da > 0 ? 1 : -1,
          innen = Math.hypot(px - Math.cos(this.a) * s * R, pz + Math.sin(this.a) * s * R) < R * 1.12;
        eng = 1;
        will = innen && Math.abs(da) > 0.35 ? this.a : hin;
        eile = klemm(4.2 + 0.42 * d, 5.4, 9.2) - 1.2 * Math.min(1, Math.abs(da));
        vy = klemm((this.platz.y + 0.7 + 0.3 * d - ort.y) * 1.3, -2.4, 1.8);
        hinter = weit > d + 1; // a place inside its own curve cannot be reached: then it first flies on a little
        if ((d < 9 && d > 3.4 && Math.abs(da) < 0.45) || (this.geduld < 0 && d > 2)) {
          this.zustand = z = 'landet';
          ki.ruf = false;
        }
      }
      if (z === 'kreist') {
        // wide rounds out over the lake; the middle of the rounds drifts along when the visitor walks on
        const seit = (ki.leer || !this.eig.lands) && ki.nurRechts,
          cw = sw - (seit ? (ki.platz ?? 0.74) + 0.24 : 0),
          cr = seit ? 8.5 : 13,
          cx = ki.stand.x - Math.sin(cw) * cr,
          cz = ki.stand.z - Math.cos(cw) * cr;
        if (!(Math.abs(this.mx - cx) < 60)) {
          this.mx = cx;
          this.mz = cz;
        }
        this.mx = zu(this.mx, cx, dt, 0.4);
        this.mz = zu(this.mz, cz, dt, 0.4);
        const r = seit ? 3.5 + 0.3 * Math.sin(t * 0.23) : 10.5 + 2.5 * Math.sin(t * 0.23) + 1.2 * Math.sin(t * 0.51),
          w = Math.atan2(ort.x - this.mx, ort.z - this.mz) + this.sinn * 0.62;
        will = Math.atan2(this.mx + Math.sin(w) * r - ort.x, this.mz + Math.cos(w) * r - ort.z);
        eile = 7 - 0.5 * this.v.y;
        {
          const h = Math.max(gast.y, 1.7) + (seit ? 0.3 : 2.6) + (seit ? 0.5 : 1.7) * Math.sin(t * 0.37) - ort.y;
          vy = klemm(h * 0.7, h < -5 ? -4.5 : -1.3, h > 5 ? 5.5 : 1.5);
        }
        if (seit) eile = 4.4;
        // it comes down only when the place lies ahead of it
        if (this.uhr < 0 || ki.ruf) {
          if (!this.sucht) {
            this.sucht = true;
            this.geduld = ki.ruf ? 7 : 14;
            if (!this.sitzplatz(gast, ki)) {
              this.sucht = false;
              if (ki.ruf) {
                this.zustand = z = 'schwebt';
                this.uhr = 8;
                this.platz.copy(ki.stand);
              } else this.uhr = 9 + 8 * Math.random();
            }
          }
          this.geduld -= dt;
          const px = this.platz.x - ort.x,
            pz = this.platz.z - ort.z,
            d = Math.hypot(px, pz),
            quer = Math.abs(winkel(Math.atan2(px, pz) - this.a));
          if (this.sucht && ((d > 6.5 && d < 15 && quer < 0.75) || (this.geduld < 0 && d > 4))) {
            this.zustand = z = 'landet';
            this.sucht = false;
            ki.ruf = false;
          }
        } else this.sucht = false;
      }
      if (z === 'kommt' || z === 'kehrt' || z === 'landet') {
        const b = this.traegt(ki, gast, this.platz.x, this.platz.z);
        if (b === null) {
          this.zustand = z = 'schwebt';
          this.uhr = 8;
          this.sucht = false;
        } else if (z === 'landet') this.platz.y = b;
      }
      if (z !== 'schwebt') this.dabei = false;
      let nah = 0;
      if (z === 'arm') {
        // to the hand: straight in, slower and slower, a little from above, wings wide for the last stretch
        const h = this.auf?.ort ?? this.platz;
        _v.subVectors(h, ort);
        const d = Math.hypot(_v.x, _v.z),
          hoch = 0.3 * weich((d - 0.1) / 0.9);
        _v.y += hoch;
        const l = _v.length();
        nah = weich((1.25 - d) / 0.9);
        _v.multiplyScalar(klemm(l * 2.6, 0.45, 4.6) / Math.max(0.02, l));
        _v.sub(this.v).multiplyScalar(1 - Math.exp(-dt * (4 + 5 * nah)));
        if (_v.length() > 16 * dt) _v.setLength(16 * dt);
        this.v.add(_v);
        ort.addScaledVector(this.v, dt);
        ort.add(_s.subVectors(h, this.auf0 ?? h).multiplyScalar(nah));
        const v = Math.hypot(this.v.x, this.v.z),
          da = winkel((v > 0.7 ? Math.atan2(this.v.x, this.v.z) : this.a) - this.a);
        feder(this.om, klemm(da * 6, -5, 5), dt, 11);
        this.a += this.om[0] * dt;
        feder(this.kF, klemm(this.om[0] * 0.14, -0.6, 0.6), dt, 6);
        this.vf[0] = v;
        this.vf[1] = 0;
        this.vh[0] = klemm(this.v.y, -2, 2);
        this.vh[1] = 0;
        this.zug?.set(0, 0, 0);
        if (this.auf && d < 0.09 && Math.abs(h.y - ort.y) < 0.1) {
          this.zustand = 'sitzt';
          this.v.set(0, 0, 0);
          this.uhr = 14;
          this.tun = null;
          this.platz.copy(h);
          this.hocke[1] = 0.7;
          this.om[0] = this.om[1] = this.tempo = 0;
          F.hz[0] = F.hz[1] = 0.06;
          F.stelle(ort, this.a);
          this.blickseite(true);
        }
      }
      if (z === 'landet') {
        // glides in, rears up, brakes with wide wings and beats, feet first
        _v.subVectors(this.platz, ort);
        const d = Math.hypot(_v.x, _v.z),
          h = ort.y - this.platz.y;
        nah = weich((4.2 - d) / 3.2);
        eile = Math.min(7.2, 0.55 + Math.sqrt(2 * 3.4 * Math.max(0, d - 0.1)));
        const s = eile / Math.max(0.05, d);
        _v.set(_v.x * s, klemm((Math.min(3.6, 0.34 * Math.max(0, d - 0.35)) - h) * 2.4, -2.6, 1.6), _v.z * s);
        const folgt = 1.8 + 4 * nah;
        if ((d < 0.34 && h < 0.09) || (d < 0.9 && h < 0.03)) {
          this.zustand = 'sitzt';
          this.uhr = 14 + Math.random() * 12;
          this.tunUhr = 1.4;
          this.tun = null;
          this.platz.x = ort.x;
          this.platz.z = ort.z;
          this.hocke[1] = 0.75;
          this.om[0] = this.om[1] = this.tempo = 0;
          F.hz[0] = F.hz[1] = 0.06;
          F.stelle(ort, this.a);
          this.blickseite(true);
        }
      }
      if (z === 'arm');
      else if (z === 'reist') {
        // beside him and a little ahead; towards the end it shoots forward, looks at the place first, and turns back to him
        const r = ki.reise,
          fu = this.fuehrt ? 1 - weich(r.anteil * 1.7) : 0,
          sw = ki.blickrichtung + (fu ? winkel(Math.atan2(gast.x - r.ziel.x, gast.z - r.ziel.z) - ki.blickrichtung) * fu : 0),
          /* whoever leads keeps to the way itself, not to where the visitor happens to look */ vorab =
            weich((r.anteil - 0.55) / 0.42) * (this.fuehrt ? 0.3 : 1),
          v = 2.9 + 2.6 * fu + 0.5 * Math.sin(t * 1.3) + (this.v.x * Math.sin(sw) + this.v.z * Math.cos(sw) > 0 ? 2.6 : 3.6) * vorab,
          n = this.seite2 * (1 - 0.45 * fu) * (1.55 + 0.35 * Math.sin(t * 1.9) + 0.6 * vorab),
          soll = [-Math.sin(sw) * v - Math.cos(sw) * n, 0.25 + 0.3 * Math.sin(t * 1.1) + 1.1 * vorab, -Math.cos(sw) * v + Math.sin(sw) * n],
          m = this.mit;
        {
          const s = Math.sin(r.dreh * (1 - fu)),
            c = Math.cos(r.dreh * (1 - fu));
          for (const j of [0, 1]) {
            const x = m[0][j],
              q = m[2][j];
            m[0][j] = c * x + s * q;
            m[2][j] = c * q - s * x;
          }
        }
        for (let i = 0; i < 3; i++) feder(m[i], soll[i], dt, 3.4);
        const l = Math.hypot(m[0][0], m[2][0]);
        if (l < 1.5) {
          const s = ((1.5 - l) * Math.min(1, dt * 12)) / Math.max(l, 0.05);
          m[0][0] += m[0][0] * s;
          m[2][0] += m[2][0] * s;
        }
        _v.set(gast.x + m[0][0], gast.y + m[1][0], gast.z + m[2][0]).sub(ort);
        ort.add(_v);
        if (dt > 0) this.v.copy(_v.divideScalar(dt));
        const h = Math.hypot(this.v.x, this.v.z),
          da = h > 1 ? winkel(Math.atan2(this.v.x, this.v.z) - this.a) : 0;
        feder(this.om, klemm(da * 7, -7, 7), dt, 12);
        this.a += this.om[0] * dt;
        feder(this.kF, klemm(this.om[0] * 0.16 + 0.22 * wander(t * 1.4, 3), -0.8, 0.8), dt, 6);
        this.vf[0] = Math.min(h, 8);
        this.vf[1] = 0;
        this.vh[0] = klemm(this.v.y, -2, 2);
        this.vh[1] = 0;
        this.zug?.set(0, 0, 0);
      } else if (z === 'vor') {
        // ahead of the visitor towards the goal: round him, never through him, out to seven metres, there it hovers and looks back for him
        const soll = Math.atan2(ki.vor.ziel.x - gast.x, ki.vor.ziel.z - gast.z),
          jetzt = Math.atan2(ort.x - gast.x, ort.z - gast.z),
          fehlt = winkel(soll - jetzt),
          w = jetzt + klemm(fehlt, -0.95, 0.95),
          r = 7 - 3.6 * Math.min(1, Math.abs(fehlt) / 1.6);
        _v.set(gast.x + Math.sin(w) * r, Math.max(gast.y, 1.5) + 0.55 + 0.12 * Math.sin(t * 2.1), gast.z + Math.cos(w) * r).sub(ort);
        const d = _v.length();
        _v.multiplyScalar(Math.min(9.5, d * 2.4) / Math.max(0.01, d));
        _v.sub(this.v).multiplyScalar(1 - Math.exp(-dt * 3.4));
        if (_v.length() > 24 * dt) _v.setLength(24 * dt);
        this.v.add(_v);
        if (weit < 1.5) {
          const q = (1.5 - weit) * 6;
          this.v.x += Math.sin(jetzt) * q * dt * 8;
          this.v.z += Math.cos(jetzt) * q * dt * 8;
        }
        ort.addScaledVector(this.v, dt);
        const h = Math.hypot(this.v.x, this.v.z),
          da = winkel((h > 1.2 ? Math.atan2(this.v.x, this.v.z) : soll + 0.9 * this.blickseite()) - this.a);
        feder(this.om, klemm(da * 6, -6, 6), dt, 11);
        this.a += this.om[0] * dt;
        feder(this.kF, klemm(this.om[0] * 0.15, -0.8, 0.8), dt, 6);
        this.vf[0] = h;
        this.vf[1] = 0;
        this.vh[0] = klemm(this.v.y, -2, 2);
        this.vh[1] = 0;
        this.zug?.set(0, 0, 0);
        if (Math.abs(fehlt) < 0.5 && weit > 4.6) ki.vor.da = true;
      } else if (z === 'schwebt') {
        // nothing here carries it: beating its wings it holds itself in the air beside the visitor as long as it is needed (he speaks to it, it shows or brings something), then it goes back to circling
        const zg = ki.zeigt;
        if (zg || hr.bei || ki.hol || ki.spiel || st.stumm < 1.5) this.uhr = Math.max(this.uhr, 3);
        if (ki.hol) _w.copy(ki.hol.platz);
        else if (zg) {
          const l = Math.hypot(zg.ziel.x - gast.x, zg.ziel.z - gast.z),
            w = Math.atan2(zg.ziel.x - gast.x, zg.ziel.z - gast.z),
            s = ki.nurRechts || winkel(Math.atan2(ort.x - gast.x, ort.z - gast.z) - w) < 0 ? -1 : 1,
            q = w + s * 0.8,
            r = klemm(l - 0.6, 2.2, 3.1) + 0.4 * Math.sin(PI * klemm(zg.t / 1.1, 0, 1));
          _w.set(gast.x + Math.sin(q) * r, 0, gast.z + Math.cos(q) * r);
        } else beiGast(ort, ki, this.eig.distance + 0.4, _w); /* its open wings need room: beside what it shows, never before it */
        this.platz.copy(_w);
        if (this.traegt(ki, gast, _w.x, _w.z, 3.6) !== null && !ki.reise) {
          this.zustand = 'kommt';
          this.geduld = 9;
          this.kommUhr = 0;
        }
        this.platz.y = gast.y - 1.0;
        _v.set(this.platz.x, this.platz.y + 0.09 * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 3.7), this.platz.z).sub(ort);
        const d = _v.length();
        this.dabei = d < 0.8;
        if (this.dabei) ki.ruf = false;
        _v.multiplyScalar(Math.min(7.5, d * 2.2) / Math.max(0.01, d))
          .sub(this.v)
          .multiplyScalar(1 - Math.exp(-dt * 3.2));
        if (_v.length() > 20 * dt) _v.setLength(20 * dt);
        this.v.add(_v);
        umGast(this.v, ort, gast, this.platz, dt);
        {
          const x = (ort.x - gast.x) / Math.max(weit, 0.05),
            y = (ort.z - gast.z) / Math.max(weit, 0.05),
            rein = this.v.x * x + this.v.z * y,
            s = weich((2.3 - weit) / 0.7);
          if (rein < 0) {
            this.v.x -= x * rein * s;
            this.v.z -= y * rein * s;
          }
          if (weit < 1.6) {
            const f = Math.min((1.6 - weit) * dt * 9, dt * 3);
            ort.x += x * f;
            ort.z += y * f;
          }
        }
        ort.addScaledVector(this.v, dt); /* never through him */
        const h = Math.hypot(this.v.x, this.v.z),
          los = this.uhr < 1 && this.zustand === 'schwebt',
          weg = Math.atan2(ort.x - gast.x, ort.z - gast.z),
          hin = los
            ? weg
            : zg
              ? Math.atan2(zg.ziel.x - ort.x, zg.ziel.z - ort.z)
              : Math.atan2(gast.x - ort.x, gast.z - ort.z) + 0.6 * this.blickseite(),
          da = winkel((h > 1.6 ? Math.atan2(this.v.x, this.v.z) : hin) - this.a);
        if (zg && this.dabei && Math.abs(da) < 0.5) zg.t += dt;
        if (los && this.uhr < 0 && Math.abs(winkel(weg - this.a)) < 0.6) {
          this.zustand = 'kreist';
          this.uhr = 12 + 8 * Math.random();
          this.mx = NaN;
          this.sinn = Math.random() < 0.5 ? -1 : 1;
        }
        /* first it turns away from him, then it goes */ feder(this.om, klemm(da * 5, -5, 5), dt, 9);
        this.a += this.om[0] * dt;
        feder(this.kF, klemm(this.om[0] * 0.13, -0.6, 0.6), dt, 6);
        this.vf[0] = h;
        this.vf[1] = 0;
        this.vh[0] = klemm(this.v.y, -2, 2);
        this.vh[1] = 0;
        this.zug?.set(0, 0, 0);
        nah = 0.33 * weich((2.2 - h) / 1.4);
      } else if (z === 'holt') {
        // off over the lake for something, small rounds out there, and back with full strokes; round the visitor, never through him
        const q0 = ki.hol,
          her = ki.hol.phase === 'her',
          q = her ? ki.hol.platz : ki.hol.ziel;
        _v.set(q.x, her ? Math.max(gast.y, 1.5) + 0.6 : q.y, q.z);
        if (!her && !q0.jagd) {
          const f = weich((12 - Math.hypot(q.x - ort.x, q.z - ort.z)) / 8);
          _v.x += Math.sin(t * 0.95) * 4.2 * f;
          _v.z += Math.cos(t * 0.95) * 4.2 * f;
          _v.y += 0.7 * Math.sin(t * 0.6) * f;
        }
        _v.sub(ort);
        const d = _v.length(),
          f = Math.min(13.5, 2.5 + d * 1.5) / Math.max(0.05, d);
        _v.multiplyScalar(f);
        if (!her && q0.jagd) _v.add(q0.jagd).clampLength(0, 15);
        _v.y = klemm(_v.y, -4.5, q0.jagd ? 5 : 3.4);
        const l = winkel(Math.atan2(gast.x - ort.x, gast.z - ort.z) - Math.atan2(_v.x, _v.z)),
          nahL = weich((3.2 - weit) / 1.5);
        if (nahL && Math.abs(l) < 1.3) {
          const s = (l > 0 ? -1 : 1) * nahL * 1.2,
            c = Math.cos(s),
            p = Math.sin(s),
            x = _v.x;
          _v.x = c * x + p * _v.z;
          _v.z = c * _v.z - p * x;
        }
        {
          const flink = q0.jagd && !her;
          _v.sub(this.v).multiplyScalar(1 - Math.exp(-dt * (flink ? 6 : 2.4)));
          const gr = (flink ? 30 : 15) * dt;
          if (_v.length() > gr) _v.setLength(gr);
        }
        this.v.add(_v);
        if (q0.jagd) umGast(this.v, ort, gast, q, dt);
        ort.addScaledVector(this.v, dt);
        const h = Math.hypot(this.v.x, this.v.z),
          da = h > 0.8 ? winkel(Math.atan2(this.v.x, this.v.z) - this.a) : 0;
        feder(this.om, klemm(da * 6, -4.5, 4.5), dt, 10);
        this.a += this.om[0] * dt;
        feder(this.kF, klemm(Math.atan((this.om[0] * h) / 9.8) * 0.75, -0.95, 0.95), dt, 6);
        this.vf[0] = Math.min(h, 9);
        this.vf[1] = 0;
        this.vh[0] = klemm(this.v.y, -3, 3);
        this.vh[1] = 0;
        this.zug?.set(0, 0, 0);
      } else if (z === 'kehrt') {
        // the journey is over: wings wide, it brakes, turns on the spot like ravens do and comes back to the visitor's side
        _v.subVectors(this.platz, ort);
        const d = Math.hypot(_v.x, _v.z),
          f = klemm(d * 1.5, 1.6, 6.5) / Math.max(0.05, d);
        _v.set(_v.x * f, klemm((this.platz.y + 0.5 + 0.28 * d - ort.y) * 1.8, -2.6, 1.6), _v.z * f);
        const l = winkel(Math.atan2(gast.x - ort.x, gast.z - ort.z) - Math.atan2(_v.x, _v.z)),
          nahL = weich((2.4 - weit) / 1.2);
        if (nahL && Math.abs(l) < 1.2) {
          const s = (l > 0 ? -1 : 1) * nahL * 1.1,
            c = Math.cos(s),
            q = Math.sin(s),
            x = _v.x;
          _v.x = c * x + q * _v.z;
          _v.z = c * _v.z - q * x;
        } // round the visitor, not through him
        _v.sub(this.v).multiplyScalar(1 - Math.exp(-dt * 3.0));
        if (_v.length() > 17 * dt) _v.setLength(17 * dt);
        this.v.add(_v);
        if (ki.spiel) umGast(this.v, ort, gast, this.platz, dt);
        ort.addScaledVector(this.v, dt);
        const h = Math.hypot(this.v.x, this.v.z),
          da = h > 0.8 ? winkel(Math.atan2(this.v.x, this.v.z) - this.a) : 0;
        feder(this.om, klemm(da * 5, -4.5, 4.5), dt, 9);
        this.a += this.om[0] * dt;
        feder(this.kF, klemm(this.om[0] * 0.2, -0.85, 0.85), dt, 6);
        this.vf[0] = h;
        this.vf[1] = 0;
        this.vh[0] = this.v.y;
        this.vh[1] = 0;
        this.zug?.set(0, 0, 0);
      } else if (z === 'landet' || this.zustand === 'sitzt') {
        // the last stretch: the speed itself is led to the spot, the body follows it
        const folgt = 1.8 + 4 * nah;
        if (this.zustand !== 'sitzt') {
          _v.sub(this.v).multiplyScalar(1 - Math.exp(-dt * folgt));
          const zug = _v.length(),
            grenz = 9 * dt;
          if (zug > grenz) _v.multiplyScalar(grenz / zug);
          _w.lerpVectors((this.zug ??= new V()), _v.divideScalar(dt), 1 - Math.exp(-dt * 9));
          this.zug.copy(_w);
          this.v.addScaledVector(this.zug, dt);
        }
        ort.addScaledVector(this.v, dt);
        const h = Math.hypot(this.v.x, this.v.z),
          da = h > 0.25 ? winkel(Math.atan2(this.v.x, this.v.z) - this.a) : 0;
        feder(this.om, klemm(da * 5, -2.2, 2.2), dt, 7);
        this.a += this.om[0] * dt;
        feder(this.kF, klemm(Math.atan((this.om[0] * h) / 9.8), -0.7, 0.7) * (1 - 0.85 * nah), dt, 6);
        this.vf[0] = h;
        this.vf[1] = 0;
        this.vh[0] = this.v.y;
        this.vh[1] = 0;
      } else {
        this.zug?.set(0, 0, 0);
        if (this.haftet > 0 && z === 'steigt' && this.uhr > 1.29) {
          this.vf[0] = Math.hypot(this.v.x, this.v.z);
          this.vh[0] = this.v.y;
          this.vf[1] = 3;
          this.vh[1] = 0;
        } else if (Math.abs(this.vf[0] - Math.hypot(this.v.x, this.v.z)) > 0.5) {
          this.vf[0] = Math.hypot(this.v.x, this.v.z);
          this.vf[1] = 0;
          this.vh[0] = this.v.y;
          this.vh[1] = 0;
        }
        if (weit < 5 && !hinter) {
          const l = winkel(Math.atan2(gast.x - ort.x, gast.z - ort.z) - will),
            frei = Math.atan(1.25 / Math.max(0.3, weit));
          if (Math.abs(l) < frei) will += (l > 0 ? -1 : 1) * (frei - Math.abs(l));
          if (weit < 2.4) {
            eng = 1;
            if (ort.y < gast.y + 1.1) vy = Math.max(vy, 2.4);
          }
        } // around the visitor, never through him
        if (this.rolle?.was === 'sturz' && z === 'kreist') {
          const q = this.rolle.t;
          vy = q < 1 ? (ort.y > gast.y + 0.7 ? -3.6 : 0) : 2.6;
          eile += q < 1.2 ? 2.2 : 0;
        }
        const da = winkel(will - this.a),
          h = feder(this.vf, eile, dt, 1.7 + 0.6 * eng);
        feder(this.vh, vy, dt, 2.2);
        feder(this.kF, klemm(da * (1.05 + 0.55 * eng), -0.72 - 0.2 * eng, 0.72 + 0.2 * eng), dt, 3.6 + 1.0 * eng);
        this.om[0] = ((9.8 * Math.tan(this.kF[0])) / Math.max(4.5, h)) * 0.85;
        this.om[1] = 0;
        this.a += this.om[0] * dt;
        this.v.set(Math.sin(this.a) * h, this.vh[0], Math.cos(this.a) * h);
        ort.addScaledVector(this.v, dt);
      }
      const bod = boden(ort.x, ort.z);
      if (ort.y < bod) ort.y = bod;
      const h = Math.hypot(this.v.x, this.v.z);
      this.kipp = -this.kF[0] * 1.15 + 0.04 * wander(t * 1.6, 2) * (1 - nah);
      feder(this.sF, klemm(-Math.atan2(this.v.y, Math.max(1, h)) * 0.9, -0.7, 0.5) * (1 - nah) - 0.74 * nah, dt, 5.5);
      this.steig = this.sF[0];
      // ravens play in the air: a half roll onto the back and round again, or wings drawn in, a dive and up again. Only high up, and never when somebody calls
      if (
        z === 'kreist' &&
        !this.rolle &&
        (this.rollUhr -= dt * (gesehen && be.dauer > 0.8 ? 4 : 1)) < 0 &&
        ort.y > gast.y + 1.4 &&
        weit > 4 &&
        this.eig.plays.length
      ) {
        const s = this.kF[0] > 0 ? -1 : 1,
          p = this.eig.plays;
        this.rolle = { was: p.includes('roll') && (Math.random() < 0.6 || !p.includes('dive')) ? 'rolle' : 'sturz', t: 0, s };
        this.rollUhr = 6 + Math.random() * 9;
      }
      let eng2 = 0,
        rz = 0;
      const R = this.rolle;
      if (R) {
        R.t += dt;
        if (R.was === 'rolle') {
          rz = PI * R.s * weich(R.t / 0.62) * (1 - weich((R.t - 0.92) / 0.66));
          eng2 = weich(R.t / 0.2) * weich((1.6 - R.t) / 0.3);
          if (R.t > 1.6) this.rolle = null;
        } else {
          eng2 = weich(R.t / 0.3) * weich((1.25 - R.t) / 0.35);
          if (R.t > 2.4 || hr.bei) this.rolle = null;
        }
      }
      this.dreh2 = rz;
      if (eng2 > 0) spannSoll = 1 - 0.42 * eng2;
      const pfeil = z === 'reist' ? weich((ki.reise.anteil - 0.04) / 0.16) * weich((0.93 - ki.reise.anteil) / 0.2) : 0;
      if (pfeil) spannSoll = 1 - 0.3 * pfeil; // full strokes to get away, then wings drawn back like an arrow
      // beats in bouts and glides between them; climbing and braking take full strokes
      if ((this.gleit -= dt) < 0) {
        this.schlaegt = !this.schlaegt;
        this.gleit = this.schlaegt ? 1.6 + Math.random() * 2 : 1.3 + Math.random() * 2.2;
      }
      kraftSoll =
        z === 'steigt'
          ? 1.2
          : nah > 0.25
            ? 0.75 + 0.35 * nah
            : klemm((this.schlaegt ? 0.62 : 0) + Math.max(0, this.v.y) * 0.4 - Math.max(0, -this.v.y - 0.4) * 0.5, 0, 1) *
              (1 - Math.min(1, eng2 * 1.4));
      if (z === 'reist') kraftSoll = 1.2 - 0.85 * pfeil;
      if (z === 'vor') kraftSoll = 1.05;
      if (z === 'kehrt') kraftSoll = 0.9;
      if (z === 'schwebt') kraftSoll = 1;
      if (z === 'arm') kraftSoll = 0.95;
      if (z === 'holt') kraftSoll = ki.hol?.phase === 'her' && this.v.y < -1.5 ? 0.35 : Math.hypot(this.v.x, this.v.z) < 7.5 ? 0.55 : 1.05;
      takt =
        z === 'holt'
          ? 15
          : z === 'steigt' || z === 'reist' || z === 'vor'
            ? 17
            : z === 'kehrt'
              ? 14
              : z === 'arm' || z === 'schwebt'
                ? 15
                : 11.5 + 5.5 * nah;
      this.vorn = zu(this.vorn ?? 0, nah > 0.35 ? 1 : 0, dt, 5);
      if (F.steht) {
        let los = z !== 'steigt';
        const r = Math.hypot(ort.x - F.ort[0].x, ort.z - F.ort[0].z, ort.y + 0.3);
        if (r > 0.52) los = true;
        if (los || z === 'reist') F.steht = false;
      }
      if (!F.steht) this.haftet = zu(this.haftet, 0, dt, 9);
    }
    const flug = amBoden ? 0 : 1;
    this.flF[0] = this.flug ?? 0;
    const fl = (this.flug = feder(this.flF, flug, dt, this.zustand === 'steigt' ? 8 : 10)),
      bo = amBoden || F.steht ? Math.max(this.haftet, 0.0) : this.haftet;
    if (amBoden) this.vorn = zu(this.vorn ?? 0, 0, dt, 6);
    if (this.auf && this.zustand === 'sitzt') spannSoll = Math.max(spannSoll, 0.85 * weich((this.auf.tempo - 0.45) / 1.1)); // it keeps its balance: the faster the hand moves, the wider the wings
    this.spF[0] = this.spann;
    this.spann = feder(this.spF, spannSoll, dt, spannSoll > this.spann ? 15 : 7);
    this.krF[0] = this.kraft;
    this.kraft = feder(this.krF, kraftSoll, dt, 6);
    this.schlag += dt * (this.zustand !== 'duckt' && (kraftSoll > 0.05 || this.kraft > 0.1) ? takt : 0);
    const o = weich(this.spann),
      kr = this.kraft * o,
      th = this.schlag,
      hub = Math.sin(th),
      nach = Math.sin(th - 0.95),
      auf = Math.max(0, Math.cos(th - 0.3)),
      beuge = auf * auf * (3 - 2 * auf) * Math.min(1, kr * 1.35),
      still = o * fl * (1 - Math.min(1, this.kraft * 1.4));
    // the body: crouches and springs back, leans, heaves against the beat of the wings, puffs up its feathers
    const tun = amBoden ? this.tun : null,
      T = this.tunT,
      hk = schwing(this.hocke, hockt, dt, 19, 0.62),
      ln = feder(this.neig, lehnt, dt, 11),
      pl = feder(this.plus, plustert, dt, 5),
      pz = feder(this.putz, tun === 'putzt' && T < 3.6 ? 1 : 0, dt, 6),
      watschel = amBoden ? (F.last[0] - F.last[1]) * this.gang : 0,
      sch = tun === 'plustert' && T > 0.9 && T < 2 ? Math.sin(T * 46) * Math.sin(((T - 0.9) / 1.1) * PI) : 0;
    g.gruppe.position.copy(ort);
    g.gruppe.position.y += hoch;
    if (amBoden) this.dreh2 = 0;
    g.gruppe.rotation.set(this.steig * fl, this.a, this.kipp + (this.dreh2 ?? 0) * fl, 'YXZ');
    // bent down to the water (bu), head thrown back (hi), beak drawn from side to side (we)
    let bu = 0,
      hi = 0,
      we = 0;
    if (tun === 'trinkt') {
      const q = T % 2.5;
      bu = T < 5 && q > 0.1 && q < 1.35 ? 1 : 0;
      hi = T < 5 && q > 1.6 && q < 2.35 ? 1 : 0;
    } else if (tun === 'wetzt') {
      bu = T < 2.3 ? 0.9 : 0;
      we = T > 0.5 && T < 2.2 ? Math.sin((T - 0.5) * 11) : 0;
    } else if (tun === 'pickt') bu = T < 1.9 ? (T % 0.62 < 0.34 ? 0.98 : 0.66) : 0;
    else if (tun === 'schaut') hi = T > 2.9 && T < 4.1 ? 0.55 : 0;
    bu = feder(this.buF, bu, dt, tun === 'pickt' ? 17 : 7.5);
    hi = feder(this.hiF, hi, dt, 8);
    we = feder(this.weF, we, dt, 22);
    const wach = 1 - Math.min(1, bu * 1.3 + hi);
    // sitting it stands upright, flying the body lies flat in the air
    const atem = Math.sin(t * 1.9),
      wx = fl * 0.72 + 0.92 * bu - 0.06 * hi + 0.012 * atem + ln + ge.lehn * (1 - fl) + 0.05 * watschel * watschel,
      hebt = Math.min(hk + 0.12 * bu, 0.17);
    dreh(k.wurzel, wx, -0.06 * watschel, 0.055 * watschel + 0.1 * sch + 0.06 * pz * this.seite);
    k.wurzel.position.set(
      0.018 * watschel + 0.02 * we,
      0.605 - hebt + 0.004 * atem - fl * 0.085 * hub * this.kraft,
      ((ln + ge.lehn) * 0.1 - 0.05 * bu) * (1 - fl),
    );
    k.wurzel.scale.set(1 + 0.11 * pl, 1 + 0.03 * pl, 1 + 0.08 * pl);
    g.gruppe.updateMatrix();
    k.wurzel.updateMatrix();
    _m.multiplyMatrices(g.gruppe.matrix, k.wurzel.matrix).invert();
    for (let i = 0; i < 2; i++) {
      const B = this.beine[i],
        S = i ? 'R' : 'L',
        auf = F.auf[i],
        hebt = this.huepf > 0 ? klemm(hoch * 8, 0, 0.7) : auf < 0 ? 0 : bogen(auf);
      if (bo > 0.002) {
        _w.copy(F.ort[i]);
        _w.y += 0.035 * 1.15;
        B.beuge(_w.applyMatrix4(_m), (this.huepf > 0 ? 0.75 : 0.38) * hebt - wx, 0);
      }
      if (bo < 0.998) {
        const v = this.vorn;
        _q.setFromAxisAngle(X, 1.15 - 1.95 * v);
        B.ob.quaternion.slerp(_q, 1 - bo);
        _q.setFromAxisAngle(X, 0.5 - 0.25 * v);
        B.un.quaternion.slerp(_q, 1 - bo);
        _q.setFromAxisAngle(X, 0.9 - 0.75 * v);
        B.pf.quaternion.slerp(_q, 1 - bo);
      }
    }
    for (const [S, s] of SEITEN) {
      // the wing folds in its own plane, and that plane swings from flat (spread) to upright (at the body). Down: stretched, front edge low; up: elbow and wrist bend, the hand feathers close
      const reckt =
          feder(this.reck[S], tun === 'reckt' && s === this.seite && T < 2 ? 0.92 : tun === 'putzt' && s === this.seite ? 0.16 : 0, dt, 5) +
          (0.34 * ge.fluegel + (s === this.handS ? 0.8 * ge.hand : 0)) * (1 - fl),
        zS = s === this.zeigS ? zw * (1 - fl) : 0,
        vS = zS ? (PI / 2 - this.zeigW) * zS : 0,
        os = Math.max(o, weich(reckt), weich(zS * 1.15)),
        zuS = 1 - os,
        ko = still * 0.05 * wander(t * 2.1, 4 + s * 2),
        vorn = this.vorn * fl,
        stei = Math.cos(th) * kr;
      k['oberarm' + S].scale.setScalar(1 - (1 - this.zeigK) * zS);
      this.lege(
        dreh(
          k['oberarm' + S],
          -fl * (0.62 - 0.42 * vorn) - 0.2 * stei + ko * 1.5 - 0.62 * zS,
          s * (-0.8 * vS + 0.34 * beuge - 0.1 * vorn - 0.06 * (1 - beuge) * kr),
          s * (0.15 + 0.07 * still + 0.72 * (hub + 0.1) * kr + ko + 0.24 * vorn + (this.zeigH * 0.85 + 0.06) * zS),
          'XZY',
        ),
        zuS,
      );
      this.lege(
        dreh(k['unterarm' + S], 0, -s * (0.1 * (1 - zS) + 0.8 * beuge + 0.12 * vS), s * (0.26 * nach * kr - 0.06 - 0.07 * still), 'XZY'),
        zuS,
      );
      this.lege(
        dreh(
          k['hand' + S],
          -0.1 * stei,
          s * (0.14 * (1 - zS) - 0.08 * vS + 0.92 * beuge - 0.1 * vorn),
          s * (0.38 * nach * kr + 0.04 - 0.06 * still + ko),
          'XZY',
        ),
        zuS,
      );
      const spreiz = (0.1 + 0.1 * vorn) * (1 - beuge),
        biege = 0.13 * nach * kr + 0.1 * still;
      for (const [b, , wo, i] of this.federn[S]) {
        if (wo === 'hand') {
          const f = 1 - i / 9;
          dreh(
            b,
            0.12 * nach * kr * f + 0.02 * still * Math.sin(t * 9 + i * 1.3) * f,
            s * ((0.5 * beuge - spreiz) * f - 0.42 * zS * (1 - f)),
            s * (biege + 0.05) * f * (1 + 0.25 * f),
            'XYZ',
          );
        } else dreh(b, 0.09 * nach * kr, s * ((i < 11 ? 0.42 : -0.22) * beuge - (i < 11 ? 0.3 : 0) * zS));
        this.lege(b, zuS);
      }
    }
    const faech = this.zustand === 'landet' ? this.vorn : 0;
    for (let i = 0; i < 11; i++)
      dreh(
        k['steuer' + i],
        0,
        (i - 5) * (-0.062 * (1 - o * 0.9 - 0.3 * pl) + 0.05 * o * (1 + 0.8 * faech + 0.25 * Math.abs(this.kipp))),
        (i - 5) * 0.012,
      );
    dreh(
      k.schwanz,
      -0.26 +
        0.05 * Math.sin(t * 0.7) -
        0.22 * faech * fl -
        ge.schwanz * (1 - fl) -
        0.05 * st.schlag * (1 - fl) -
        0.5 * hebt -
        0.1 * hoch * 4 +
        0.06 * nach * kr,
      0.12 * sch,
      fl * (this.kipp * -0.4 + 0.1 * still * wander(t * 1.9, 7)),
    );
    // head: quick, precise jerks like a real raven, tilted when it listens; preening it reaches back into the wing
    if ((this.ruckUhr -= dt) < 0) {
      this.ruckUhr = hr.horcht ? 1.6 + Math.random() * 2 : 0.5 + Math.random() * 2.2;
      const s = hr.horcht ? 0.25 : st.stumm < 0.5 ? 0.3 : 1;
      this.ruckZiel[0] = (Math.random() - 0.5) * 0.35 * s;
      if (tun === 'schaut') this.ruckUhr = 0.55 + 0.5 * Math.random();
      this.ruckZiel[1] =
        (zg || neugier > 0.15 ? 0.2 : 1) * (Math.random() - 0.5) * (tun === 'schaut' ? 2.6 : gesehen ? 0.35 : ruhig ? 1.3 : 0.8) * s;
      this.ruckZiel[2] = hr.horcht ? 0.42 * (Math.random() < 0.5 ? -1 : 1) : (Math.random() - 0.5) * 0.35;
    }
    this.ruckF ??= [
      [0, 0],
      [0, 0],
      [0, 0],
    ];
    for (let i = 0; i < 3; i++) this.ruck[i] = feder(this.ruckF[i], this.ruckZiel[i], dt, 24);
    this.blick.folge(
      g.gruppe,
      1.1,
      zumZiel
        ? zg.ziel
        : neugier > 0.15 && hand && !traut
          ? _w
              .subVectors(hand.ort, ki.kopf)
              .normalize()
              .multiplyScalar(4)
              .add(ort)
              .setY(_w.y + 1.1)
          : (mitS ?? gast),
      dt,
      11,
    );
    if (ge.hand < 0.02) this.handS = this.gesten.s;
    const b = this.blick,
      ru = this.ruck,
      si = (1 - fl) * (1 - pz) * wach,
      gl = -(ln + ge.lehn * 0.8) * 0.8 * (1 - fl),
      knabb = pz * (0.1 * Math.sin(t * 17) * Math.max(0, Math.sin(t * 2.6)) + 0.12 * Math.sin(t * 1.9)),
      schieb = 0.13 * this.gang * Math.sin(4 * PI * F.uhr + 0.6);
    this.maul = st.offen;
    const kehl = feder(this.kehlF, Math.min(1.1, 0.25 * st.da + 0.75 * ge.kehl + 0.25 * st.schlag + 0.75 * sm) * (1 - 0.6 * fl), dt, 10),
      nk = (ge.nick + 0.15 * st.schlag) * si,
      halb =
        feder(this.halbF, (traut ? 0.62 : hr.horcht ? 0.14 : gesehen ? 0.26 : 0.46) * this.blickseite() * (1 - zw) * (1 - neugier), dt, 6) *
        si,
      /* while the visitor speaks it looks straight at him; otherwise, like every raven, with one eye */ auf2 = Math.max(
        0,
        Math.cos(this.dreh2 ?? 0),
      ),
      blickt = b.a * (0.3 + 0.6 * schaut) * auf2;
    const ps = pz * this.seite;
    dreh(
      k.hals,
      0.74 * bu -
        0.22 * hi -
        fl * (0.3 + this.steig * 0.3) +
        si * b.b * 0.3 +
        nk * 0.55 +
        gl * 0.5 +
        schieb +
        0.25 * pz +
        fl * schaut * auf2 * b.b * 0.2,
      si * (b.a * 0.45 + ge.gier * 0.35) - halb * 0.4 + ps * 1.25 + 0.42 * we + fl * (this.om[0] * 0.1 * (1 - schaut) + blickt * 0.4),
      0.16 * sch,
    );
    dreh(
      k.kopf,
      0.26 * bu -
        0.5 * hi -
        fl * (0.4 + this.steig * 0.45) +
        si * (b.b * 0.6 + ru[0] * (1 - 0.8 * sm) + tr * sm * (-0.3 + 0.09 * Math.sin(t * 1.9))) -
        0.03 * this.maul +
        nk * 0.45 +
        fl * schaut * auf2 * b.b * 0.5 +
        gl * 0.5 -
        schieb * 0.8 +
        pz * 0.55 +
        knabb,
      si * (b.a * 0.5 + ru[1] + ge.gier * 0.65) - halb * 0.6 + fl * blickt * 0.6 + ps * 1.15 + 0.34 * we + knabb * 0.5,
      si *
        (ru[2] * (1 - 0.8 * Math.min(1, Math.abs(ge.roll) * 3)) * (1 - 0.8 * sm) +
          ge.roll +
          0.42 * stutzt * (1 - st.da) -
          sm * (this.smS ?? 0) * (0.34 + 0.1 * Math.sin(t * 2.6))) -
        0.5 * fl * this.kipp +
        0.25 * sch +
        0.75 * we * bu,
    );
    dreh(
      k.schnabel,
      Math.max(
        0.62 * this.maul,
        pz * 0.14 * (1 + Math.sin(t * 17)),
        tun === 'trinkt'
          ? 0.13 * bu + 0.1 * hi * (1 + Math.sin(T * 13))
          : tun === 'pickt'
            ? 0.3 * (1 - bu) * wach + 0.5 * Math.max(0, 0.9 - bu) * bu
            : 0,
      ),
      0,
      0,
    );
    k.hals.scale.set(1 + 0.1 * pl + 0.2 * kehl, 1 + 0.1 * pl + 0.05 * kehl, 1 + 0.1 * pl + 0.24 * kehl);
    k.kopf.scale.set(1 / (1 + 0.2 * kehl), 1 / (1 + 0.05 * kehl), 1 / (1 + 0.24 * kehl));
    this.k.kopf.getWorldPosition(ki.kopf);
    this.k.wurzel.getWorldPosition(ki.mitte);
    ki.mitte.y += 0.15;
    ki.angekommen = this.bereit && weit < this.eig.distance + 1.2 && this.huepf <= 0 && !this.abflug && this.tun !== 'huepft';
  }
  // it likes to stand half turned away and look at the visitor with one eye; which one changes from landing to landing
  lege(b, zu) {
    if (zu < 0.001) {
      b.position.copy(b.userData.ruhe);
      return;
    }
    const f = this.falte.get(b);
    b.position.lerpVectors(b.userData.ruhe, f.p, zu);
    b.quaternion.slerp(f.q, zu);
  }
  blickseite(neu) {
    return neu ? (this.halb = Math.random() < 0.5 ? -1 : 1) : (this.halb ??= 1);
  }
}

// ---- the free flyers. They have weight: they lean into curves, shoot a little past the place where they brake, and nothing they do is a straight line.
// Speed is braked against the visitor's own speed (`mit` = how much of it they take over), so in fast flight they stay at his side without being tied to him.
const _z = new V(),
  _s = new V(),
  HOCH = new V(0, 1, 0);
const RUHT = new V(),
  gleite = (o, ziel, dt, w, d, ki, mit = 0.9) => {
    _w.subVectors(ziel, o.ort);
    const weit = _w.length();
    if (weit > 25) {
      o.ort.copy(ziel).addScaledVector(_w, -3 / weit);
      o.v.set(0, 0, 0);
      return;
    }
    if (weit > 3) w *= Math.min(1.7, weit / 3);
    const lv = ki.trage ? RUHT : ki.gastV,
      k = 2 * d * w;
    if (ki.trage) {
      o.ort.add(ki.trage);
      if (o.gast) {
        const x = o.ort.x - o.gast.x,
          q = o.ort.z - o.gast.z,
          s = Math.sin(ki.reise.dreh),
          c = Math.cos(ki.reise.dreh);
        o.ort.x = o.gast.x + c * x + s * q;
        o.ort.z = o.gast.z + c * q - s * x;
      }
    }
    o.v.x += (_w.x * w * w - (o.v.x - lv.x * mit) * k) * dt;
    o.v.y += (_w.y * w * w - (o.v.y - lv.y * mit) * k) * dt;
    o.v.z += (_w.z * w * w - (o.v.z - lv.z * mit) * k) * dt;
    o.v.clampLength(0, 26);
    o.ort.addScaledVector(o.v, dt);
  };
// never into the visitor's face, never into the water
const abstand = (o, gast, min, dt) => {
  _w.subVectors(o.ort, gast);
  const l = _w.length();
  if (l < min && l > 0.01) {
    _w.divideScalar(l);
    o.ort.addScaledVector(_w, (min - l) * Math.min(1, dt * 9));
    const n = o.v.dot(_w);
    if (n < 0) o.v.addScaledVector(_w, -n);
  }
  const b = boden(o.ort.x, o.ort.z) + 0.32;
  if (o.ort.y < b) {
    o.ort.y += (b - o.ort.y) * Math.min(1, dt * 8);
    if (o.v.y < 0) o.v.y *= 0.8;
  }
};

// room around the visitor for those that never touch him: a column from his head down to his hips, and a tube along each arm. p is moved out of it, the shortest way; true if it had to move
const _r = new V(),
  _rh = new V(),
  SEITE = 0.16,
  raeume_ = (p, gast, haende, leib, arm) => {
    let weg = false;
    const y = Math.max(gast.y - 1.05, Math.min(gast.y + 0.05, p.y));
    _r.set(p.x - gast.x, p.y - y, p.z - gast.z);
    let l = _r.length();
    if (l < leib) {
      if (l < 0.02) (_r.set(1, 0, 0), (l = 1));
      p.addScaledVector(_r, (leib - l) / l);
      weg = true;
    }
    if (arm > 0)
      for (const h of haende) {
        if (!h.da) continue;
        const hx = h.ort.x - gast.x,
          hz = h.ort.z - gast.z,
          hl = Math.hypot(hx, hz) || 1,
          sx = gast.x + (hx / hl) * Math.min(SEITE, hl),
          sy = gast.y - 0.28,
          sz = gast.z + (hz / hl) * Math.min(SEITE, hl);
        _rh.set(h.ort.x - sx, h.ort.y - sy, h.ort.z - sz);
        const k = klemm(((p.x - sx) * _rh.x + (p.y - sy) * _rh.y + (p.z - sz) * _rh.z) / Math.max(1e-4, _rh.lengthSq()), 0, 1);
        _r.set(p.x - sx - _rh.x * k, p.y - sy - _rh.y * k, p.z - sz - _rh.z * k);
        l = _r.length();
        if (l < arm) {
          if (l < 0.02) (_r.set(hx / hl, 0.3, hz / hl), (l = _r.length()));
          p.addScaledVector(_r, (arm - l) / l);
          weg = true;
        }
      }
    return weg;
  };
// from one side of the visitor to the other it goes around him, never through him
const herum = (o, ziel, gast, r) => {
  const ox = o.x - gast.x,
    oz = o.z - gast.z,
    zx = ziel.x - gast.x,
    zz = ziel.z - gast.z,
    lo = Math.hypot(ox, oz),
    lz = Math.hypot(zx, zz);
  if (lo > 4 || lz > 4) return;
  const a = Math.atan2(ox, oz),
    d = winkel(Math.atan2(zx, zz) - a);
  if (Math.abs(d) < 1.1) return;
  const w = a + Math.sign(d),
    R = Math.max(r, Math.min(lo, 2));
  ziel.x = gast.x + Math.sin(w) * R;
  ziel.z = gast.z + Math.cos(w) * R;
};

// The orb is the curious one. In company it hovers at the visitor's side, about a metre away; now and then it circles a thing, loops around him or darts off and back. It never lands and never nestles: it gives way to his head, his body and his arms, and comes nearer only when it is called (ki.nahe, seconds).
// When he flies it overtakes, waits, falls behind and winds around his path. While he speaks to it, or points at it, it holds still.
const ORB = {
  hin: { vor: 0.15, y: -0.03 },
  seit: { x: 0.17, y: 0.05 },
  hoch: { y: 0.13, vor: 0.03 },
  kreist: { kreis: 0.1 },
  weit: { weit: 0.16, vor: -0.05 },
  wiegt: { wieg: 0.1 },
};
const ORBSPIEL = { runde: 'around', husch: 'dart', looping: 'loop', spaeht: 'peek', ding: 'things' };
export class Orb {
  eig = { distance: 1.45, fetches: true, lively: 0.5, plays: ['around', 'loop', 'peek', 'dart', 'things'] }; // its ways, from its file: see begleiter-daten.mjs
  constructor(g) {
    this.g = g;
    this.ort = new V(0.9, 1.5, -1.5);
    this.v = new V();
    this.uhr = 9;
    this.w = -0.52;
    this.r = this.eig.distance;
    this.tut = 'bei';
    this.p = 0;
    this.ruhe = 0;
    this.s = 1;
    this.punkt = new V();
    this.dreh = 0;
    this.stimme = new Stimme();
    this.gehoer = new Gehoer();
    this.gesten = new Gesten(ORB, 5.5, 1.5, 0.5);
    this.zeig = new V(); // where it is seen: its place plus its gestures
    this.E = Array.from({ length: 6 }, () => [0, 0]);
    this.zugF = [
      [0, 0],
      [0, 0],
      [0, 0],
    ];
    this.zug = new V();
    this.herzF = [
      [0, 0],
      [0, 0],
      [0, 0],
    ];
    this.herz = new V();
    this.roll = new Q();
    this.form = new M();
    this.kern = new M();
    this.dk = [0, 0];
    this.nickF = [0, 0];
    this.nickt = 0;
    this.nickUhr = 3;
    this.nahF = [0, 0];
    this.hol = 0;
    this.holR = new V();
    this.froh = 0;
    this.kippF = [
      [0, 0],
      [0, 0],
    ];
    g.gruppe.matrixAutoUpdate = false;
    g.zug = this.zug;
  }
  hoehe = 0;
  art = 'orb';
  setze(p) {
    this.ort.copy(p);
    this.v.set(0, 0, 0);
    this.w = this.w < 0 ? -0.52 : 0.52;
    this.r = this.eig.distance;
    this.uhr = 7;
    this.tut = 'bei';
    this.hol = 0;
    for (const f of [...this.E, ...this.zugF, ...this.herzF, ...this.kippF, this.dk, this.nickF, this.nahF]) f[0] = f[1] = 0;
  }
  flaeche(p) {
    return p.distanceTo(this.zeig) - 0.13;
  }
  // what next? only things that are really there
  denkAus(ki, gast) {
    const wahl = ['runde', 'husch', 'looping', 'spaeht', 'platz', 'platz'],
      u = ki.umfeld;
    this.wen = null;
    if (u) {
      const nah = u.dinge.filter((d) => d.zustand === 'da' && !d.halter.length && d.g.position.distanceTo(gast) < 7 && d.g.position.y > -1);
      if (nah.length) {
        this.ding = nah[Math.floor(Math.random() * nah.length)];
        wahl.push('ding', 'ding', 'ding');
      }
    }
    this.p = 0;
    this.s = Math.random() < 0.5 ? -1 : 1;
    const darf = wahl.filter((n) => !ORBSPIEL[n] || this.eig.plays.includes(ORBSPIEL[n]));
    return darf[Math.floor(Math.random() * darf.length)];
  }
  // before it darts off it draws itself together the other way, like something that jumps
  aushol(x, y, z) {
    this.hol = 0.24;
    this.holR.set(x, y, z).normalize();
  }
  bild(dt, t, ki, gast) {
    const st = this.stimme,
      hr = this.gehoer;
    this.gast = gast;
    if (ki.reise) this.fuhr = true;
    else if (this.fuhr) {
      this.fuhr = false;
      this.tut = 'bei';
      this.w = this.w < 0 ? -0.52 : 0.52;
      this.r = this.eig.distance;
      this.uhr = 7 + 3 * Math.random();
    }
    st.bild(dt, ki.rede);
    hr.bild(dt, ki);
    const ge = this.gesten.bild(dt, st),
      tempo = ki.gastV.length(),
      zielt = (this.zielT = ki.gezielt ? (this.zielT ?? 0) + dt : 0) > 0.35,
      /* a ray that only brushes past does not stop it */ still = Math.max(
        ki.hoert,
        zielt ? 1 : 0,
        st.da,
        hr.bei ? 0.75 : 0,
        0.8 * (ki.denkt ?? 0),
      );
    this.ruhe = zu(this.ruhe, still, dt, still > this.ruhe ? 5 : 0.8);
    const frei = 1 - this.ruhe;
    if (this.tut !== 'reise' && tempo > 1.5) {
      this.tut = 'reise';
      this.p = Math.random() * 6;
    } else if (this.tut === 'reise' && tempo < 0.7) {
      this.tut = 'bei';
      if (!ki.reise && this.uhr < 5) {
        this.uhr = 3 + Math.random() * 4;
        this.w = -this.w;
      }
    }
    if (this.ruhe > 0.4 && this.tut !== 'reise' && !(this.tut === 'looping' && this.froh)) {
      this.tut = 'bei';
      this.uhr = Math.max(this.uhr, 4);
    }
    if (hr.neu) {
      _w.subVectors(gast, this.ort);
      const d = _w.length();
      if (d > 1.6 || seitab(this.ort, ki) > 0.7) this.aushol(_w.x, _w.y, _w.z);
    }
    if (hr.bei && (Math.abs(this.w) > 0.62 || Math.abs(this.w) < 0.44)) this.w = (this.w < 0 ? -1 : 1) * 0.52;
    if ((ki.freude ?? 0) > 0.9 && !this.froh) {
      this.froh = 1;
      if (this.tut !== 'reise' && this.eig.plays.includes('loop')) {
        this.tut = 'looping';
        this.p = 0;
        this.aushol(0, 1, 0);
      }
    } else if ((ki.freude ?? 0) < 0.3 && this.tut !== 'looping') this.froh = 0; // something got finished: a loop of joy
    if (this.tut === 'bei' && !hr.bei && (this.uhr -= dt * (0.6 + ki.eifer) * (0.3 + 1.4 * this.eig.lively)) < 0) {
      this.tut = this.denkAus(ki, gast);
      if (this.tut === 'platz') {
        this.w = (this.w < 0 ? 1 : -1) * (0.45 + Math.random() * 0.55);
        this.r = this.eig.distance * (0.93 + 0.48 * Math.random());
        this.tut = 'bei';
        this.uhr = 5 + Math.random() * 8;
      }
      if (this.tut === 'runde') {
        this.p0 = Math.atan2(this.ort.x - gast.x, this.ort.z - gast.z);
        this.aushol(Math.cos(this.p0) * this.s, 0, -Math.sin(this.p0) * this.s);
      }
      if (this.tut === 'looping') this.aushol(0, 1, 0);
      if (this.tut === 'spaeht') {
        this.g0 = undefined;
        this.s = this.w < 0 ? -1 : 1;
      }
    }
    const nah = feder(this.nahF, hr.bei || ki.hoert > 0.4 ? 1 : 0, dt, 2.4),
      w = ki.blickrichtung + this.w,
      r =
        this.r +
        ((hr.anlass === 'wartet' ? 2.1 : hr.anlass ? 1.45 : this.eig.distance * 0.86) - this.r) * nah -
        0.05 * st.da -
        0.31 * this.eig.distance * (this.naehe = zu(this.naehe ?? 0, ki.nahe > 0 ? 1 : 0, dt, 3)),
      wei = 0.35 + 0.65 * frei;
    let we = 1.75,
      d = 0.52,
      mit = 0.9;
    const heim = _z.set(
      ki.stand.x - Math.sin(w) * r + 0.17 * wei * wander(t * 0.6, 1),
      ki.stand.y - 0.2 + 0.06 * nah + 0.06 * Math.sin(t * 0.62) * wei + (0.13 * Math.sin(t * 0.23) + 0.05 * wander(t, 5)) * wei,
      ki.stand.z - Math.cos(w) * r + 0.17 * wei * wander(t * 0.6, 3),
    );
    const fertig = () => {
      this.tut = 'bei';
      this.uhr = 3 + Math.random() * 6;
    };
    let schaut = null;
    if (hr.bei && this.tut === 'bei' && this.ort.distanceTo(heim) > 0.7) {
      we = 3.3;
      d = 0.5;
    }
    if (this.tut === 'reise') {
      this.p += dt * (0.55 + 0.35 * wander(t * 0.3, 8));
      _s.copy(ki.gastV).divideScalar(Math.max(0.01, tempo));
      const eng = 1 - 0.55 * nah,
        vor = 1.5 + 2.1 * Math.sin(this.p) * eng,
        q = this.s * (1.5 + 0.3 * Math.sin(this.p * 1.7 + 1) * eng),
        weit = Math.min(0.45, 0.1 + 0.07 * tempo) * eng,
        a = t * 2.3;
      _u.crossVectors(_s, HOCH);
      if (_u.lengthSq() < 0.02) _u.set(1, 0, 0);
      _u.normalize();
      heim
        .copy(gast)
        .addScaledVector(_s, vor)
        .addScaledVector(_u, q + Math.cos(a) * weit);
      heim.y += -0.12 + Math.sin(a) * weit;
      if (ki.reise) {
        // carried away together: it stays before him at his side, where he can see it
        const b = ki.blickrichtung,
          v = 1.75 + 0.3 * Math.sin(this.p),
          n = (this.w < 0 ? -1 : 1) * (0.8 + 0.18 * Math.sin(this.p * 1.7));
        heim.set(gast.x - Math.sin(b) * v - Math.cos(b) * n, gast.y - 0.1 + 0.16 * Math.sin(a), gast.z - Math.cos(b) * v + Math.sin(b) * n);
      }
      if (Math.sin(this.p * 0.5) > 0.995) this.s = -this.s;
      we = ki.reise ? 3.4 : 2.1;
      d = 0.55;
      mit = 1;
    } else if (this.tut === 'runde') {
      if (this.hol <= 0) this.p += dt;
      const s = weich(this.p / 4.6),
        a = this.p0 + this.s * s * 2 * PI,
        k = this.eig.distance + 0.45 * Math.sin(s * PI);
      heim.set(gast.x + Math.sin(a) * k, gast.y - 0.1 + 0.45 * Math.sin(a * 2 + 1) * Math.sin(s * PI), gast.z + Math.cos(a) * k);
      we = 3.4;
      d = 0.8;
      if (this.p > 4.8) fertig();
    } else if (this.tut === 'looping') {
      if (this.hol <= 0) this.p += dt;
      const n = this.froh ? 2 : 1,
        D = 1.25 * n,
        a = 2 * PI * n * weich((this.p / D) * 0.92 + 0.04),
        R = 0.34;
      heim.addScaledVector(_s.set(Math.cos(w), 0, -Math.sin(w)), this.s * R * Math.sin(a));
      heim.y += R * (1 - Math.cos(a));
      we = 7;
      d = 0.75;
      if (this.p > D + 0.2) fertig();
    } else if (this.tut === 'spaeht') {
      // slips behind the visitor's shoulder, waits, and peeps out on the other side
      this.p += dt;
      const P = this.p,
        g0 = (this.g0 ??= Math.abs(this.w)),
        a = ki.blickrichtung + this.s * (g0 + (1.95 - g0) * weich(P / 1.3) + 2.95 * weich((P - 1.9) / 1.3) + 0.83 * weich((P - 4.2) / 0.8)),
        k = this.eig.distance;
      heim.set(gast.x - Math.sin(a) * k, gast.y - 0.1 + 0.2 * weich((P - 3.0) / 0.4) * weich((4.4 - P) / 0.4), gast.z - Math.cos(a) * k);
      we = 4.2;
      d = 0.8;
      if (P > 5.2) {
        this.w = -0.5 * this.s;
        this.g0 = undefined;
        fertig();
      }
    } else if (this.tut === 'ding' || this.tut === 'hand') {
      this.p += dt;
      const o = this.tut === 'ding' ? this.ding : this.hand,
        da = this.tut === 'ding' ? o?.zustand === 'da' : o?.da;
      if (!da || this.p > 7.5) fertig();
      else {
        const R = this.tut === 'ding' ? (o.R ?? 0.15) + 0.34 : 0.3,
          a = this.s * this.p * 2.1 + 0.8 * Math.sin(this.p * 1.3),
          q = this.tut === 'ding' ? o.g.position : o.ort,
          h = this.tut === 'ding' ? (o.M ?? 0) : 0.06;
        heim.set(q.x + Math.cos(a) * R, q.y + h + 0.1 + R * 0.55 * Math.sin(this.p * 1.1), q.z + Math.sin(a) * R);
        we = 3;
        d = 0.7;
        schaut = q;
      }
    } else if (this.tut === 'husch') {
      this.p += dt;
      const n = Math.floor(this.p / 0.85);
      if (n !== this.n) {
        this.n = n;
        {
          const q = (Math.random() - 0.5) * 2.4,
            f = 1.1 * Math.random();
          this.punkt.set(Math.cos(w) * q - Math.sin(w) * f, (Math.random() - 0.3) * 1.1, -Math.sin(w) * q - Math.cos(w) * f);
        }
        /* to the sides and away, never through the visitor */ _w.copy(heim).add(this.punkt).sub(this.ort);
        this.aushol(_w.x, _w.y, _w.z);
      }
      heim.add(this.punkt);
      we = 4.2;
      d = 0.55;
      if (this.p > 2.55) {
        this.n = -1;
        fertig();
      }
    }
    if (ki.vor && !ki.reise) {
      _s.subVectors(ki.vor.ziel, gast).setY(0).normalize();
      const s = this.w < 0 ? -1 : 1;
      heim.set(gast.x + _s.x * 3.4 + _s.z * 0.5 * s, gast.y - 0.05 + 0.08 * Math.sin(t * 7), gast.z + _s.z * 3.4 - _s.x * 0.5 * s);
      we = 4.2;
      d = 0.75;
      schaut = gast;
      this.tut = 'bei';
      this.uhr = Math.max(this.uhr, 3);
    }
    const ta = ki.tast,
      sm = (this.sm = feder((this.smF ??= [0, 0]), ta?.an ? 1 : 0, dt, 4));
    if (ki.nahe > 0) ki.nahe -= dt;
    if (ki.hol && !ki.reise) {
      const h = ki.hol,
        q = h.phase === 'hin' ? h.ziel : h.platz;
      if (h.phase === 'hin' && this.holt !== h) this.aushol(q.x - this.ort.x, 0, q.z - this.ort.z);
      this.holt = h;
      _s.set(
        gast.x + (q.x - gast.x) * (h.phase === 'hin' ? 0.75 : 0.62),
        h.phase === 'hin' ? gast.y + (q.y - gast.y) * 0.75 : gast.y - 0.12,
        gast.z + (q.z - gast.z) * (h.phase === 'hin' ? 0.75 : 0.62),
      );
      if (h.jagd) _s.copy(h.phase === 'hin' ? h.ziel : _s);
      else if (h.phase === 'hin') {
        _s.x += 1.6 * Math.sin(t * 1.7);
        _s.z += 1.6 * Math.cos(t * 1.7);
        _s.y += 0.5 * Math.sin(t * 2.3);
      }
      _w.subVectors(_s, this.ort);
      const l = _w.length();
      heim.copy(this.ort).addScaledVector(_w, Math.min(1, 2.9 / Math.max(0.01, l)));
      we = l > 3 ? 5 : h.jagd ? 7 : 3.4;
      d = l > 3 ? 0.62 : 0.8;
      this.tut = 'bei';
      this.uhr = Math.max(this.uhr, 5);
    } else this.holt = null; // off into the distance as a streak of light, and back
    if (ki.zeigt && this.tut !== 'reise') {
      const zg = ki.zeigt;
      zg.t += dt;
      this.tut = 'bei';
      this.uhr = Math.max(this.uhr, 3);
      _s.subVectors(zg.ziel, gast);
      const l = _s.length(),
        q = zg.t % 1.6,
        r = Math.min(l * 0.8, 1.75 + 0.55 * weich(q / 0.45) * weich((1.6 - q) / 0.8));
      _s.divideScalar(Math.max(0.1, l));
      const h = Math.max(0.1, Math.hypot(_s.x, _s.z)),
        qx = _s.z / h,
        qz = -_s.x / h;
      if (zg.t <= dt * 1.5 || !this.zeigS) this.zeigS = (this.ort.x - gast.x) * qx + (this.ort.z - gast.z) * qz < 0 ? -1 : 1;
      const wink = weich(q / 0.45) * weich((1.6 - q) / 0.8),
        sei = l < 3.4 && l > 0.9 ? 0.58 - 0.16 * wink : 0.24 * r;
      if (l < 3.4 && l > 0.9) heim.copy(zg.ziel).addScaledVector(_s, 0.05);
      else heim.copy(gast).addScaledVector(_s, r);
      heim.x += qx * this.zeigS * sei;
      heim.z += qz * this.zeigS * sei;
      heim.y += 0.05 + 0.05 * wink;
      we = 5;
      d = 0.8;
      schaut = zg.ziel;
    } else if (!ki.zeigt) this.zeigS = 0; // it flies ahead towards what is meant and beckons
    if (ki.fest) heim.copy(ki.fest);
    if (this.hol > 0) {
      this.hol -= dt;
      heim.copy(this.ort).addScaledVector(this.holR, -0.2);
      we = 6;
      d = 0.9;
    }
    d += 0.35 * this.ruhe * (we < 3 ? 1 : 0); // what it holds for him he may take from it, so then it lets his hand come
    const gibt = !!ki.spiel || !!ki.hol,
      leib = gibt ? 0.72 : Math.max(0.45, this.eig.distance - 0.5) * (1 - 0.32 * this.naehe),
      arm = gibt ? 0 : klemm(this.eig.distance * 0.38, 0.25, 0.9) * (1 - 0.55 * this.naehe),
      haende = ki.umfeld?.haende ?? [];
    if (ki.spiel?.traegt && !ki.hol) {
      const q = ki.blickrichtung + (this.w < 0 ? -0.36 : 0.36);
      heim.set(ki.stand.x - Math.sin(q) * 0.92, ki.stand.y - 0.1, ki.stand.z - Math.cos(q) * 0.92);
      we = 2.6;
      d = 0.8;
      this.tut = 'bei';
      this.uhr = Math.max(this.uhr, 2);
    }
    /* within reach, as long as he has not taken it */ if (!ki.hol && !ki.vor) herum(this.ort, heim, gast, leib + 0.3);
    raeume_(heim, gast, haende, leib + 0.08, arm && arm + 0.08);
    gleite(this, heim, dt, we, d, ki, mit);
    _s.copy(this.ort);
    if (raeume_(_s, gast, haende, leib, arm)) {
      _s.sub(this.ort);
      const l = _s.length();
      this.ort.addScaledVector(_s, Math.min(1, dt * 14));
      _s.divideScalar(l || 1);
      const n = this.v.dot(_s);
      if (n < 0) this.v.addScaledVector(_s, -n);
    }
    abstand(this, gast, 0.5, dt);
    // ---- gestures: small ways of their own on top of its place. Speaking: sways, leans in, rises, circles. Listening: nods in the visitor's pauses. Thinking: draws slow eights
    const denkt = feder(this.dk, ki.denkt ?? 0, dt, 2.6),
      hin = _s.subVectors(gast, this.ort);
    hin.y *= 0.4;
    hin.normalize();
    const qx = hin.z,
      qz = -hin.x,
      a = (this.pd = (this.pd ?? 0) + dt * 2.0),
      b = (this.pg = (this.pg ?? 0) + dt * 5.2),
      hoert = klemm(ki.hoert, 0, 1);
    if ((this.nickUhr -= dt) < 0) {
      this.nickUhr = 2.2 + 2.6 * Math.random();
      if (hoert > 0.5) this.nickt = 0.22;
    }
    if (this.hoerte > 0.55 && hoert <= 0.55 && hr.bei) {
      this.nickt = 0.24;
      this.nickUhr = 3;
    }
    this.hoerte = hoert;
    const nick = feder(this.nickF, (this.nickt -= dt) > 0 ? 1 : 0, dt, 11),
      seit = ge.x + ge.kreis * Math.cos(b) + ge.wieg * Math.sin(b * 0.55) + denkt * 0.15 * Math.sin(a),
      auf = ge.y + ge.kreis * Math.sin(b) + denkt * (0.09 + 0.055 * Math.sin(2 * a)) - 0.055 * nick - 0.03 * st.schlag,
      vor = ge.vor + 0.05 * st.schlag + 0.03 * nick + denkt * 0.06 * Math.cos(a);
    this.zeig.set(this.ort.x + qx * seit + hin.x * vor, this.ort.y + auf, this.ort.z + qz * seit + hin.z * vor);
    if (this.ort.distanceTo(gast) > leib - 0.1)
      raeume_(this.zeig, gast, haende, leib - 0.12, 0); /* its gestures lean towards him, but not into his face */
    // ---- the body gives way: long in flight, flat when it brakes, and it quivers a little after. Six springs carry the change of shape (a symmetric matrix), so every direction works alike
    _u.copy(this.v).addScaledVector(ki.gastV, -0.85);
    const sp = _u.length(),
      e = Math.min(0.62, sp * 0.13),
      h = this.hol > 0 ? -0.42 : 0,
      E = this.E,
      dx = sp > 0.01 ? _u.x / sp : 0,
      dy = sp > 0.01 ? _u.y / sp : 0,
      dz = sp > 0.01 ? _u.z / sp : 0,
      H = this.holR,
      leh = 0.09 * hoert * (1 - Math.min(1, sp)),
      po = -0.13 * st.schlag - 0.12 * nick,
      tr = (e + h + leh) / 3,
      at = 0.012 * Math.sin(t * 1.3);
    const soll = [
      e * dx * dx + h * H.x * H.x + leh * hin.x * hin.x - tr - po * 0.5,
      e * dy * dy + h * H.y * H.y + leh * hin.y * hin.y - tr + po + at,
      e * dz * dz + h * H.z * H.z + leh * hin.z * hin.z - tr - po * 0.5,
      e * dx * dy + h * H.x * H.y + leh * hin.x * hin.y,
      e * dx * dz + h * H.x * H.z + leh * hin.x * hin.z,
      e * dy * dz + h * H.y * H.z + leh * hin.y * hin.z,
    ];
    for (let i = 0; i < 6; i++) klemm(schwing(E[i], soll[i], dt, 15, 0.3), -0.6, 0.9);
    const gr =
        1 + 0.02 * Math.sin(t * 1.1) + 0.15 * st.offen * st.da + 0.05 * st.schlag + 0.5 * ge.weit + sm * (0.1 + 0.035 * Math.sin(t * 9)),
      D = (m, k) => {
        const [x, y, z, xy, xz, yz] = E.map((f) => klemm(f[0], -0.45, 0.75) * k);
        m.set(1 + x, xy, xz, 0, xy, 1 + y, yz, 0, xz, yz, 1 + z, 0, 0, 0, 0, 1);
        const v = Math.max(0.2, m.determinant());
        return m.scale(_w.setScalar(Math.pow(v, -1 / 3)));
      };
    // it rolls along its way; standing it turns slowly, thinking faster
    if (sp > 0.05)
      this.roll.premultiply(
        _q.setFromAxisAngle(_w.set(dz, 0, -dx).lengthSq() > 1e-4 ? _w.normalize() : _w.set(1, 0, 0), dt * Math.min(5, sp * 1.6)),
      );
    this.roll.premultiply(_q.setFromAxisAngle(HOCH, dt * (0.16 + 1.5 * denkt + 0.5 * st.da))).normalize();
    this.dreh += dt * (0.16 + 0.5 * Math.min(3, sp) * frei + 1.3 * denkt + 0.35 * st.da);
    D(this.form, 1);
    this.kern.copy(this.form).multiply(_m.makeRotationFromQuaternion(this.roll)).scale(_w.setScalar(gr));
    const k1 = feder(this.kippF[0], klemm(_u.z * 0.16, -0.7, 0.7) + 0.16 * hoert * hin.z, dt, 5),
      k2 = feder(this.kippF[1], klemm(-_u.x * 0.16, -0.7, 0.7) - 0.16 * hoert * hin.x, dt, 5),
      o = this.g.gruppe;
    D(_m2, 1.15)
      .multiply(_m.makeRotationFromEuler(_e.set(k1, 0, k2, 'XYZ')))
      .multiply(_m.makeRotationY(this.dreh))
      .scale(_w.setScalar(1 + (gr - 1) * 0.8 - 0.1 * hoert));
    o.matrix.copy(_m2).setPosition(this.zeig);
    o.position.copy(this.zeig);
    o.matrixWorldNeedsUpdate = true;
    // the outer sparks hang behind, and the bright heart inside leans to what it attends to
    for (let i = 0; i < 3; i++) {
      const c = 'xyz'[i];
      this.zug[c] = klemm(schwing(this.zugF[i], klemm(-_u[c] * 0.075, -0.5, 0.5), dt, 6.5, 0.42), -0.6, 0.6);
    }
    const n = schaut ? _w.subVectors(schaut, this.ort).normalize() : sp > 1.2 ? _w.set(dx, dy, dz) : _w.copy(hin),
      wa = 0.42 * (schaut || sp > 1.2 ? 1 : Math.max(hoert, 0.6 * st.da, 0.25)) * (1 - denkt);
    for (let i = 0; i < 3; i++) {
      const c = 'xyz'[i];
      this.herz[c] = feder(
        this.herzF[i],
        n[c] * wa + denkt * 0.45 * (i === 0 ? Math.cos(a * 1.7) : i === 1 ? 0.5 * Math.sin(a * 2.6) : Math.sin(a * 1.7)),
        dt,
        7,
      );
    }
    ki.kopf.copy(this.zeig);
    ki.mitte.copy(this.zeig);
    ki.angekommen =
      this.tut === 'bei' &&
      this.hol <= 0 &&
      sp < 0.4 &&
      Math.hypot(this.ort.x - gast.x, this.ort.z - gast.z) < 2.3 &&
      seitab(this.ort, ki) < 0.7;
  }
}
// The fireflies come as a loose cloud: they need longer to start, drift past, and sway back.
export class Schwarm {
  constructor(g) {
    this.g = g;
    this.ort = new V(0, 1.8, -2.4);
    this.v = new V();
    this.w = 0.3;
    this.uhr = 12;
  }
  hoehe = 0;
  art = 'schwarm';
  setze(p) {
    this.ort.copy(p);
    this.v.set(0, 0, 0);
  }
  bild(dt, t, ki, gast) {
    if ((this.uhr -= dt) < 0) {
      this.uhr = 14 + Math.random() * 16;
      this.w = (this.w < 0 ? 1 : -1) * (0.3 + 0.8 * Math.random());
    }
    if (ki.zeigt) ki.zeigt.t += dt;
    const w = ki.blickrichtung + this.w + 0.35 * Math.sin(t * 0.11);
    _z.set(
      ki.stand.x - Math.sin(w) * 2.3 + 0.35 * wander(t * 0.4, 2),
      ki.stand.y + 0.12 + 0.22 * Math.sin(t * 0.4),
      ki.stand.z - Math.cos(w) * 2.3 + 0.35 * wander(t * 0.4, 6),
    );
    if (ki.fest) _z.copy(ki.fest);
    gleite(this, _z, dt, 1.0, 0.42 + 0.4 * ki.hoert, ki, 0.82);
    abstand(this, gast, 0.9, dt);
    const o = this.g.gruppe;
    o.position.copy(this.ort);
    o.rotation.set(0.12 * Math.sin(t * 0.3), t * 0.13, 0);
    o.scale.setScalar(1 - 0.22 * ki.rede + 0.05 * Math.sin(t * 0.7));
    ki.kopf.copy(this.ort);
    ki.mitte.copy(this.ort);
  }
}
// The small galaxy floats before the visitor, tilted towards him so that its arms can be seen; it turns faster and opens wider while Claude speaks.
export class Galaxie {
  constructor(g) {
    this.g = g;
    this.ort = new V(0, 1.6, -1.9);
    this.v = new V();
    this.dreh = 0;
    this.a = 0;
    this.kipp = new V();
    this.w = 0.35;
    this.uhr = 15;
  }
  hoehe = 0;
  art = 'galaxie';
  setze(p, a = this.a) {
    this.ort.copy(p);
    this.a = a;
    this.v.set(0, 0, 0);
  }
  // the calm one: wide slow arcs, and it banks into them like a great ship
  bild(dt, t, ki, gast) {
    if ((this.uhr -= dt) < 0) {
      this.uhr = 20 + Math.random() * 20;
      this.w = (this.w < 0 ? 1 : -1) * (0.25 + 0.7 * Math.random());
    }
    if (ki.zeigt) ki.zeigt.t += dt;
    const w = ki.blickrichtung + this.w + 0.25 * Math.sin(t * 0.07);
    _z.set(ki.stand.x - Math.sin(w) * 1.9, ki.stand.y - 0.16 + 0.1 * Math.sin(t * 0.37), ki.stand.z - Math.cos(w) * 1.9);
    if (ki.fest) _z.copy(ki.fest);
    gleite(this, _z, dt, 0.85, 0.72, ki, 0.9);
    abstand(this, gast, 1.05, dt);
    this.a += winkel(Math.atan2(gast.x - this.ort.x, gast.z - this.ort.z) - this.a) * Math.min(1, dt * 1.5);
    this.dreh -= dt * (0.1 + 0.45 * ki.rede + 0.06 * Math.min(6, this.v.length()));
    _s.copy(this.v).sub(_u.copy(ki.gastV).multiplyScalar(0.5)).applyAxisAngle(Y, -this.a).clampLength(0, 4);
    this.kipp.lerp(_s, 1 - Math.exp(-dt * 1.6));
    const o = this.g.gruppe;
    o.position.copy(this.ort);
    o.quaternion
      .setFromEuler(
        _e.set(
          0.82 + 0.1 * Math.sin(t * 0.23) - 0.15 * ki.hoert + 0.1 * this.kipp.z,
          this.a,
          0.16 + 0.06 * Math.sin(t * 0.17) - 0.13 * this.kipp.x,
          'YXZ',
        ),
      )
      .multiply(_q.setFromAxisAngle(Y, this.dreh));
    o.scale.setScalar(1 + 0.12 * ki.rede + 0.02 * Math.sin(t * 0.8));
    ki.kopf.copy(this.ort);
    ki.mitte.copy(this.ort);
  }
}
