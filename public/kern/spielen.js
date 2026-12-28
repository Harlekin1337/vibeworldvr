// It plays with what the visitor throws. A thing thrown far: the companion is off after it, takes it out of the air or off the water, and brings it back to his hand. A thing tossed to it: it snaps it where it sits.
//   baueSpielen({ ki, dinge, see, klang, hinweis }, { melde }) -> { bild(dt, um), laeuft, phase, traegt, ab(), uebernimm(alt), raus() }
// The physics of the things stay as they are. While something is being chased it only falls more slowly, like the light it is made of, so that there is time for a catch.
// It never asks for the game. If the visitor leaves what it brought, it lays it down, and later throws only count again after he has looked at it.
import { THREE } from '../vendor/iwsdk.js';
import { T } from './sprache.js';
const V = THREE.Vector3,
  Q = THREE.Quaternion,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  winkel = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const KANN = ['rabe', 'orb'],
  WEIT = 3.2,
  ZU = 1.1,
  GROSS = 0.36,
  G = 9.81,
  HAELT = 11,
  NAH = 1.95,
  JAGD = 9;

export function baueSpielen({ ki, dinge, see, klang, hinweis }, { melde = () => {} } = {}) {
  // the beak counts as one more hand: so holding, handing over and letting go are the same as between the visitor's own two hands
  const maul = {
      seite: 'ki',
      da: true,
      ort: new V(),
      dreh: new Q(),
      richt: new V(0, 0, 1),
      schwung: new V(),
      drehschwung: new V(),
      haelt: null,
    },
    alt = new V(NaN),
    hol = { phase: 'hin', ziel: new V(), platz: new V(), jagd: new V() },
    spiel = { traegt: false, ding: null },
    hielt = new Map(),
    _a = new V(),
    _b = new V(),
    _q = new Q();
  let phase = 'aus',
    t = 0,
    d = null,
    fall = G,
    s = 1,
    satt = false,
    sah = 9,
    spricht = 0,
    zieht = 0,
    inLuft = true,
    gab = 0;
  const geh = (p, mehr) => {
      phase = p;
      t = 0;
      melde({ spiel: p, ...mehr });
    },
    rabe = () => ki.gestalt === 'rabe',
    sitzt = () => rabe() && ki.W.rabe.bereit;
  const maulBild = () => {
    const b = rabe() && ki.W.rabe.k?.schnabel;
    if (b) {
      b.updateWorldMatrix(true, false);
      maul.ort.set(0, -0.02, 0.26).applyMatrix4(b.matrixWorld);
      b.getWorldQuaternion(maul.dreh);
    } else {
      maul.ort.copy(ki.ki.mitte);
      maul.dreh.identity();
    }
    if (d) {
      const w = rabe() ? d.R * 0.55 : 0;
      _a.set(0, -d.R * (rabe() ? 0.35 : 0), w).applyQuaternion(maul.dreh);
      maul.ort.add(_a);
      if (!rabe()) maul.ort.y -= 0.16 + d.R;
    }
  };
  const ab = (grund, meinHol = true) => {
    if (maul.haelt) {
      maul.schwung.set(0, 0, 0);
      dinge.lasse(maul);
    }
    if (meinHol && phase !== 'aus' && phase !== 'haelt') ki.hol(null);
    ki.spiel(null);
    spiel.traegt = false;
    spiel.ding = d = null;
    alt.set(NaN, 0, 0);
    if (phase !== 'aus') geh('aus', { grund });
  };
  const nimm = () => {
    inLuft = d.g.position.y + d.U > 0.25;
    if (!inLuft) {
      see?.ring(d.g.position.x, d.g.position.z, 0.8);
      klang?.platsch?.(d.g.position, 0.25);
    }
    dinge.greife(d, maul);
    if (maul.haelt !== d) return false;
    d.fern = false;
    d.vers = new V(0, -d.M, 0).applyQuaternion(_q.copy(maul.dreh).invert());
    d.versQ = _q.copy(maul.dreh).invert().multiply(d.g.quaternion).clone();
    zieht = 1;
    spiel.traegt = true;
    klang?.tipp?.();
    return true;
  };
  // down it comes at the visitor's side where he can reach what it carries, a little in front of him, never behind something it has flown around
  const landeplatz = (gast) => {
    const w = ki.ki.blickrichtung + Math.PI + s * 0.3;
    hol.platz.set(gast.x + Math.sin(w) * NAH, 0, gast.z + Math.cos(w) * NAH);
  };
  const passt = (x) => x && x.zustand === 'da' && !x.steigt && !x.halter.length && x.R <= GROSS && x.M < 0.4;
  const geworfen = (x, um) => {
    const v = x.v.length(),
      k = ki.ki.kopf,
      flach = Math.hypot(x.v.x, x.v.z);
    if (v < ZU || !passt(x)) return;
    const p = x.g.position,
      weit = p.distanceTo(k),
      dahin = Math.abs(winkel(Math.atan2(x.v.x, x.v.z) - Math.atan2(k.x - p.x, k.z - p.z)));
    if (
      dahin < 0.38 &&
      flach > ZU &&
      flach < 5 &&
      weit > 0.8 &&
      weit < 5.5 &&
      flach * (x.v.y / G + 0.55) > weit * 0.4 &&
      (sitzt() || !rabe())
    ) {
      // to it, not away: a little help for the aim, and it only has to snap
      const T = klemm(weit / Math.max(2.2, flach), 0.28, 1.1);
      d = x;
      maulBild();
      x.v.subVectors(maul.ort, x.g.position).divideScalar(T);
      x.v.y += (x.schwebt ? 0 : 0.5 * G * T) - x.M / T;
      x.ruht = 0;
      spiel.ding = x;
      ki.spiel(spiel);
      satt = false;
      return geh('schnappt', { sorte: x.sorte });
    }
    if (v < WEIT || (satt && sah > 4)) return;
    if (flach < 2) return;
    d = x;
    satt = false;
    const T = klemm(1.7 + flach * 0.1, 1.9, 2.8),
      h = Math.max(1.3, um.gast.y);
    fall = x.schwebt ? 0 : klemm((2 * (x.g.position.y + x.v.y * T - h)) / (T * T), 0.9, G);
    s = winkel(Math.atan2(x.v.x, x.v.z) - (ki.ki.blickrichtung + Math.PI)) < 0 ? -1 : 1;
    {
      const m = ki.ki.mitte,
        q = winkel(Math.atan2(m.x - um.gast.x, m.z - um.gast.z) - (ki.ki.blickrichtung + Math.PI));
      if (Math.abs(q) > 0.15 && Math.abs(q) < 1.6) s = q < 0 ? -1 : 1;
    }
    hol.phase = 'hin';
    hol.ziel.copy(x.g.position);
    hol.jagd.copy(x.v);
    landeplatz(um.gast);
    spiel.ding = x;
    ki.spiel(spiel);
    ki.hol(hol);
    geh('jagt', { sorte: x.sorte, tempo: +v.toFixed(1) });
  };
  const api = {
    get phase() {
      return phase;
    },
    get laeuft() {
      return phase !== 'aus';
    },
    get unterwegs() {
      return phase === 'jagt' || phase === 'bringt';
    },
    get traegt() {
      return maul.haelt;
    },
    get ding() {
      return d;
    },
    maul,
    ab,
    // um = { gast, haende, rede, hoert, reist, belegt, gesperrt } ; after ki.bild and before dinge.bild
    bild(dt, um) {
      t += dt;
      sah = ki.ki.betrachtet?.an ? 0 : sah + dt;
      spricht = um.rede > 0.06 ? spricht + dt : Math.max(0, spricht - dt * 2);
      const { gast } = um;
      let los = null;
      for (const h of um.haende) {
        const war = hielt.get(h);
        if (war && !h.haelt && war !== d) los = war;
        hielt.set(h, h.haelt ?? null);
      }
      if (phase === 'aus') {
        if (
          los &&
          KANN.includes(ki.gestalt) &&
          ki.W[ki.gestalt].eig?.fetches !== false &&
          !ki.wandelt &&
          !um.reist &&
          !um.belegt &&
          !um.gesperrt &&
          spricht < 0.8
        )
          geworfen(los, um);
        if (phase === 'aus') return;
      }
      if (um.reist || um.belegt || ki.wandelt || !KANN.includes(ki.gestalt))
        return ab(um.reist ? 'Reise' : um.belegt ? 'anderes' : 'Gestalt', !um.belegt);
      if (d.zustand !== 'da') return ab('fort');
      maulBild();
      const p = d.g.position;
      // The visitor takes it: from the beak, out of the air, wherever
      if (d.halter.some((h) => h !== maul)) {
        const h = d.halter.find((h) => h !== maul),
          aus = !!maul.haelt;
        if (aus) {
          dinge.lasse(maul);
          d.fern =
            _a
              .copy(p)
              .setY(p.y + d.M)
              .distanceTo(h.ort) >
            d.R + 0.25;
          if (d.fern) d.vers = null;
          ki.geste?.('nickt');
          hinweis?.weg?.();
        }
        gab++;
        const x = d;
        ab(aus ? 'genommen' : 'selbst gefangen');
        hielt.set(h, x);
        return;
      }
      if (phase === 'schnappt') {
        const l = _a
          .copy(p)
          .setY(p.y + d.M)
          .distanceTo(maul.ort);
        if (l < 0.16 + d.R || (l < 0.45 && t > 0.3)) {
          if (nimm()) {
            ki.geste?.('straeubt');
            geh('haelt', { wie: 'geschnappt' });
          } else ab('daneben');
        } else if (t > 1.4) ab('daneben');
        return;
      }
      if (phase === 'jagt') {
        if (!d.schwebt && p.y + d.U > 0.2) d.v.y += (G - fall) * dt;
        d.ruht = 0;
        const l = _a
            .copy(p)
            .setY(p.y + d.M)
            .sub(maul.ort)
            .length(),
          flach = Math.hypot(_a.x, _a.z),
          nass = p.y + d.U < 0.2,
          weit = Math.hypot(p.x - gast.x, p.z - gast.z);
        // the body is led so that the beak, not the feet, meets the thing, a little ahead of where it is now
        const W = rabe() ? ki.W.rabe.ort : ki.ki.mitte,
          vor = nass ? 0 : klemm(l / 15, 0, 0.45);
        hol.ziel.copy(p).addScaledVector(d.v, vor).add(W).sub(maul.ort);
        hol.ziel.y += d.M;
        hol.ziel.y = Math.max(hol.ziel.y, rabe() ? 0.12 : 0.3);
        hol.jagd.copy(d.v);
        if (nass) hol.jagd.set(0, 0, 0);
        if (t > 0.35 && (l < 0.3 + d.R || (nass && flach < 0.55 && l < 1.9))) {
          if (!nimm()) return ab('entwischt');
          hol.phase = 'her';
          const m = ki.ki.mitte,
            q = winkel(Math.atan2(m.x - gast.x, m.z - gast.z) - (ki.ki.blickrichtung + Math.PI));
          if (Math.abs(q) > 0.1) s = q < 0 ? -1 : 1;
          landeplatz(gast);
          geh('bringt', { luft: inLuft, weit: +weit.toFixed(1), nach: +t.toFixed(1) });
          return this.trag(dt);
        }
        if (t > JAGD || weit > 45) ab('zu weit');
        else if (um.hoert > 0.5 && t < 0.3) ab('Gespräch');
        return;
      }
      if (phase === 'bringt') {
        landeplatz(gast);
        this.trag(dt);
        const m = ki.ki.mitte;
        if (rabe() ? sitzt() : Math.hypot(m.x - gast.x, m.z - gast.z) < 1.6) {
          ki.hol(null);
          geh('haelt', { wie: 'gebracht' });
          hinweis?.zeige?.(
            'nimm',
            T('Nimm es und wirf noch mal'),
            (q) => {
              if (phase !== 'haelt' || !d) return false;
              q.copy(ki.ki.kopf);
              q.y += rabe() ? 0.42 : 0.36;
            },
            { mal: 2, sek: 5 },
          );
        } else if (t > 14) ab('zu lang');
        return;
      }
      if (phase === 'haelt') {
        this.trag(dt);
        if (t > HAELT || (spricht > 1.2 && t > 2)) {
          satt = true;
          ki.geste?.('verbeugt');
          ab('abgelegt');
        }
      }
    },
    // what it holds goes along with the beak of this very picture; dinge.bild then only eases what is left
    trag(dt) {
      if (!maul.haelt) return;
      if (Number.isNaN(alt.x)) alt.copy(maul.ort);
      d.g.position.add(_b.subVectors(maul.ort, alt));
      alt.copy(maul.ort);
      zieht = Math.max(0, zieht - dt * 5);
    },
    uebernimm() {},
    raus() {
      ab('neue Fassung');
    },
  };
  return api;
}
