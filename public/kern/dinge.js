// Creating, holding, throwing, floating, dissolving. A thing starts as sparks that trace its shape, then gathers into a body of light.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, mobil, wuerfler } from './luft.js';
import { hoehe, stegHoehe } from './gelaende.js';
import { werdeLicht, wegpunkte } from './lichtding.js';
import { DINGE, SORTEN, loesbar } from './formen.js';
const V = THREE.Vector3,
  Q = THREE.Quaternion,
  _a = new V(),
  _b = new V(),
  _q = new Q(),
  _m = new THREE.Matrix4(),
  Y = new V(0, 1, 0),
  klemm = (x, a, b) => Math.max(a, Math.min(b, x)),
  HOECHSTENS = mobil ? 16 : 40;
export function baueDinge(szene, funken, see, klang) {
  const liste = [],
    lampen = Array.from({ length: mobil ? 1 : 3 }, () => ({ von: null, k: 0 })),
    vorrat = new Map();
  let saat = Date.now() % 1e6,
    schmutzig = 0,
    ur = null;
  const fort = []; // what was dissolved, so that it can come back
  const mach = (sorte, s = ++saat, fremd = null) => {
    const art = fremd ?? DINGE[sorte],
      z = wuerfler(s),
      da = { value: 0 },
      b = art.bau(da, z, { THREE, geteilt, loesbar }),
      g = b.g;
    g.visible = true;
    g.traverse((o) => {
      o.raycast = () => {};
      if (o.isMesh) o.frustumCulled = o.frustumCulled && !o.isInstancedMesh;
    });
    szene.add(g);
    g.position.set(0, -50, 0);
    return werdeLicht(
      {
        fuss: 0,
        r: 0.15,
        ...art,
        ...b,
        sorte,
        saat: s,
        da,
        g,
        v: new V(),
        w: new V(),
        groesse: 1,
        t: 0,
        zustand: 'funken',
        halter: [],
        ruht: 0,
        unten: b.fuss ?? 0,
      },
      wuerfler(s + 1),
    );
  };
  // the next one of each kind is prepared in quiet moments, so that creating never stutters
  const hole = (sorte) => {
    const d = vorrat.get(sorte) ?? mach(sorte);
    vorrat.delete(sorte);
    d.g.visible = true;
    return d;
  };
  const boden = (x, y, z) => {
    const h = hoehe(x, z),
      s = stegHoehe(x, z);
    return s > h && y > s - 0.35 ? s : h;
  };
  const ziele = (d) => {
    const m = d.g.matrix,
      f = funken.f;
    d.g.updateMatrix();
    d.funken.forEach((i, k) => {
      _a.fromArray(d.punkte, k * 3).applyMatrix4(m);
      f.ziel[i * 3] = _a.x;
      f.ziel[i * 3 + 1] = _a.y;
      f.ziel[i * 3 + 2] = _a.z;
    });
  };
  const skala = (d, s) => {
    d.groesse = klemm(s, 0.3, 6);
    d.g.scale.setScalar(d.groesse * (d.gross ?? 1));
    d.R = d.r * d.groesse * (d.gross ?? 1);
    d.U = d.unten * d.groesse * (d.gross ?? 1);
    d.M = (d.mitte ?? (d.rund ? 0 : d.r)) * d.groesse * (d.gross ?? 1);
  };
  const merke = () => {
      schmutzig = 1.5;
    },
    api = {
      liste,
      SORTEN,
      waerme(kompiliere) {
        for (const s of SORTEN) if (!vorrat.has(s)) vorrat.set(s, mach(s));
        ur = SORTEN.map((s) => mach(s, 1));
        kompiliere?.();
        for (const d of [...ur, ...vorrat.values()]) d.g.visible = false;
      },
      // begins with sparks at a place; `halte` moves and grows it, `vollende` turns it into matter
      beginne(sorte, ort, drehung = 0, fremd = null) {
        const d = fremd ? mach(sorte, undefined, fremd) : hole(sorte);
        d.punkte = wegpunkte(d, mobil ? 500 : 1700);
        d.funken = funken.rufe(mobil ? 500 : 1700, 0.35);
        skala(d, 0.45);
        d.g.position.copy(ort);
        d.g.rotation.set(0, drehung, 0);
        d.haengt = true;
        d.zustand = 'funken';
        d.wachs = 0;
        liste.push(d);
        while (liste.length > HOECHSTENS) {
          const alt = liste.find((x) => x.zustand === 'da' && !x.halter.length);
          if (!alt) break;
          api.loese(alt);
          if (liste.filter((x) => x.zustand === 'da').length <= HOECHSTENS) break;
        }
        klang?.schaffe?.(ort);
        return d;
      },
      halte(d, ort, dt) {
        d.wachs += dt;
        skala(d, 0.45 + 1.9 * (1 - Math.exp(-d.wachs * 0.42)));
        d.g.position.lerp(_a.copy(ort).setY(ort.y - d.M), 1 - Math.exp(-dt * 12));
        for (const i of d.funken) if (funken.f.uhr[i] > 1.55) funken.f.uhr[i] = 1.55;
      },
      verwirf(d) {
        szene.remove(d.g);
        d.g.traverse((o) => {
          o.geometry?.dispose();
          o.material?.dispose?.();
          if (o.isInstancedMesh) o.dispose();
        });
        const i = liste.indexOf(d);
        if (i >= 0) liste.splice(i, 1);
      }, // the sparks go home, nothing remains
      vollende(d, schwung) {
        d.haengt = false;
        d.fest = 0;
        if (schwung) d.v.copy(schwung);
        klang?.fertig?.(d.g.position);
        merke();
      },
      // `gewollt` = by the visitor's own hand: that one can be called back
      get wiederDa() {
        return fort.length;
      },
      zurueck() {
        const l = fort.pop();
        if (!l) return;
        const n = Math.min(mobil ? 500 : 1700, Math.floor((funken.n * 0.9) / l.length));
        for (const [s, sa, g, p, q] of l) {
          const d = mach(s, sa);
          d.t = 0;
          skala(d, g);
          d.g.position.copy(p);
          d.g.quaternion.copy(q);
          d.punkte = wegpunkte(d, n);
          d.funken = funken.rufe(n, 0.35);
          d.haengt = false;
          d.fest = 0;
          d.zustand = 'funken';
          liste.push(d);
        }
        klang?.schaffe?.();
        merke();
      },
      loese(d, gewollt = false) {
        if (d.zustand === 'geht') return;
        if (gewollt && DINGE[d.sorte] && !d.steigt) {
          fort.push([[d.sorte, d.saat, d.groesse, d.g.position.clone(), d.g.quaternion.clone()]]);
          if (fort.length > 12) fort.shift();
        }
        d.zustand = 'geht';
        d.halter.length = 0;
        d.funken = funken.rufe(mobil ? 400 : 1300, 0);
        d.punkte = wegpunkte(d, d.funken.length || 1);
        d.g.updateMatrix();
        d.funken.forEach((i, k) => {
          _a.fromArray(d.punkte, k * 3).applyMatrix4(d.g.matrix);
          const f = funken.f;
          f.p.set([_a.x, _a.y, _a.z], i * 3);
          f.v.set([(Math.random() - 0.5) * 0.8, 0.3 + Math.random() * 0.9, (Math.random() - 0.5) * 0.8], i * 3);
          f.ziel.set([_a.x + (Math.random() - 0.5) * 1.2, _a.y + 0.5 + Math.random() * 1.2, _a.z + (Math.random() - 0.5) * 1.2], i * 3);
          f.uhr[i] = 0.9 + Math.random() * 0.5;
          f.hell[i] = 1;
        });
        klang?.loese?.(d.g.position);
        merke();
      },
      alles() {
        const l = liste
          .filter((d) => d.zustand === 'da' && DINGE[d.sorte] && !d.steigt)
          .map((d) => [d.sorte, d.saat, d.groesse, d.g.position.clone(), d.g.quaternion.clone()]);
        if (l.length) fort.push(l);
        for (const d of [...liste]) api.loese(d);
      },
      greife(d, hand) {
        if (d.zustand !== 'da') return;
        if (d.halter.length === 1) {
          d.spanne = d.halter[0].ort.distanceTo(hand.ort) || 0.1;
          d.spanne0 = d.groesse;
        }
        if (!d.halter.length) {
          d.weit = klemm(d.g.position.distanceTo(hand.ort), 0.9 + d.R, 4);
          _a.copy(d.g.position).y += d.M;
          d.fern = hand.seite === 'maus' || _a.distanceTo(hand.ort) > d.R * (d.sorte === 'baum' ? 1.5 : 1) + 0.25;
          _q.copy(hand.dreh).invert();
          d.vers = d.fern ? null : d.g.position.clone().sub(hand.ort).applyQuaternion(_q);
          d.versQ = _q.clone().multiply(d.g.quaternion);
        }
        d.halter.push(hand);
        hand.haelt = d;
        d.ruht = 0;
      },
      lasse(hand) {
        const d = hand.haelt;
        hand.haelt = null;
        if (!d) return;
        const i = d.halter.indexOf(hand);
        if (i >= 0) d.halter.splice(i, 1);
        if (d.halter.length) {
          const h = d.halter[0];
          _q.copy(h.dreh).invert();
          d.vers = d.g.position.clone().sub(h.ort).applyQuaternion(_q);
          d.versQ = _q.clone().multiply(d.g.quaternion);
          return;
        }
        d.v.copy(hand.schwung).multiplyScalar(1.25);
        d.w.copy(hand.drehschwung ?? _a.set(0, 0, 0));
        merke();
      },
      // what a hand reaches or a ray meets
      suche(ort, richt, nah = true) {
        let best = null,
          wert = 1e9;
        for (const d of liste) {
          if (d.zustand !== 'da') continue;
          _a.copy(d.g.position);
          _a.y += d.M;
          const r = Math.max(d.R, 0.06) * (d.sorte === 'baum' ? 1.5 : 1);
          if (nah) {
            const w = _a.distanceTo(ort) - r;
            if (w < 0.1 && w - 10 < wert) {
              wert = w - 10;
              best = d;
            }
          }
          _b.subVectors(_a, ort);
          const t = _b.dot(richt);
          if (t < 0 || t > 40) continue;
          const q = _b.addScaledVector(richt, -t).length() - r * 1.12 - t * 0.012;
          if (q < 0 && t < wert) {
            wert = t;
            best = d;
          }
        }
        return best && { d: best, weit: Math.max(0, wert) };
      },
      lade() {
        try {
          for (const [s, sa, g, x, y, z, a] of JSON.parse(localStorage.getItem('dinge') ?? '[]'))
            if (DINGE[s]) {
              const d = mach(s, sa);
              skala(d, g);
              d.g.position.set(x, y, z);
              d.g.rotation.y = a;
              d.da.value = 1;
              d.zustand = 'da';
              liste.push(d);
            }
        } catch {}
      },
      sichere() {
        try {
          localStorage.setItem(
            'dinge',
            JSON.stringify(
              liste
                .filter((d) => d.zustand === 'da' && DINGE[d.sorte] && !d.steigt)
                .map((d) => [
                  d.sorte,
                  d.saat,
                  +d.groesse.toFixed(3),
                  ...d.g.position.toArray().map((x) => +x.toFixed(3)),
                  +Math.atan2(
                    2 * (d.g.quaternion.w * d.g.quaternion.y + d.g.quaternion.x * d.g.quaternion.z),
                    1 - 2 * (d.g.quaternion.x ** 2 + d.g.quaternion.y ** 2),
                  ).toFixed(3),
                ]),
            ),
          );
        } catch {}
      },
      bild(dt, t, gast) {
        if (schmutzig > 0 && (schmutzig -= dt) <= 0) api.sichere();
        for (const d of [...liste]) {
          const g = d.g,
            p = g.position;
          d.t += dt;
          if (!d.klar) {
            d.klar = [];
            g.traverse((o) => {
              if (o.renderOrder === 4) d.klar.push(o);
            });
          }
          if (d.klar.length) {
            const vorn = p.distanceTo(gast) < geteilt.orb.value.distanceTo(gast) ? 6.5 : 4;
            for (const o of d.klar) o.renderOrder = vorn;
          }
          /* glass and flames before or behind the AI's body, as they stand */ d.eigen?.(dt, t);
          if (d.zustand === 'funken') {
            ziele(d);
            if (!d.haengt) {
              d.fest += dt;
              d.da.value = klemm((d.fest - 0.15) / 1.15, 0, 1);
              if (d.da.value >= 1) {
                d.zustand = 'da';
                d.t = 0;
              }
            } else continue;
          }
          if (d.zustand === 'geht') {
            d.da.value -= dt / 0.75;
            if (d.da.value <= 0) {
              szene.remove(g);
              g.traverse((o) => {
                o.geometry?.dispose();
                o.material?.dispose?.();
                if (o.isInstancedMesh) o.dispose();
              });
              liste.splice(liste.indexOf(d), 1);
            }
            continue;
          }
          if (d.halter.length) {
            const h = d.halter[0];
            if (d.halter.length > 1) {
              const s = h.ort.distanceTo(d.halter[1].ort) / d.spanne;
              skala(d, d.spanne0 * s);
              _a.copy(h.ort).lerp(d.halter[1].ort, 0.5);
              _a.y -= d.M;
              p.lerp(_a, 1 - Math.exp(-dt * 14));
              d.v.set(0, 0, 0);
              continue;
            }
            if (d.vers) {
              _a.copy(d.vers).applyQuaternion(h.dreh).add(h.ort);
              _q.copy(h.dreh).multiply(d.versQ);
            } else {
              _a.copy(h.ort).addScaledVector(h.richt, h.seite === 'maus' ? d.weit : d.R + 0.16);
              _a.y -= d.M;
              _q.copy(h.dreh).multiply(d.versQ);
            }
            p.lerp(_a, 1 - Math.exp(-dt * (d.vers ? 28 : 7)));
            g.quaternion.slerp(_q, 1 - Math.exp(-dt * 18));
            d.ruht = 0;
            continue;
          }
          if (d.ruht > 1.2 && !d.schwebt && !d.steigt && !d.nass) continue;
          // simple, forgiving physics: weight, water, ground, other things
          const last = d.schwebt || d.steigt ? 0 : -9.81,
            U = d.U,
            gr = d.gross ?? 1;
          let zieh = d.schwebt ? 1.1 : d.masse < 0.2 ? 1.3 : 0.12;
          if (d.steigt) {
            d.v.y += (0.55 - d.v.y) * dt * 0.5;
            d.v.x += (0.16 * Math.sin(t * 0.21 + d.saat) + 0.1 - d.v.x) * dt * 0.3;
            d.v.z += (-0.22 + 0.1 * Math.sin(t * 0.17 + d.saat * 2) - d.v.z) * dt * 0.3;
            zieh = 0;
            if (p.y > 46) {
              api.loese(d);
              continue;
            }
          }
          d.v.y += last * dt;
          if (d.schwebt) d.v.y += 0.02 * Math.sin(t * 0.9 + d.saat) * dt * 6;
          d.v.multiplyScalar(Math.exp(-dt * zieh));
          d.v.clampLength(0, 26);
          const vor = p.y;
          p.addScaledVector(d.v, dt);
          const b = boden(p.x, p.y, p.z),
            unterkante = p.y + U;
          const wasser = b < -0.05;
          d.nass = false;
          if (wasser && unterkante < 0.16 && !d.schwebt && !d.steigt) {
            const tief = (d.tief ?? 0.09) * d.groesse * gr,
              soll = -tief - U + 0.012 * Math.sin(t * 1.3 + p.x * 2) + 0.008 * Math.sin(t * 2.1 + p.z * 3);
            if (unterkante < 0.02 && vor + U >= 0.02 && d.v.y < -0.6) {
              see?.ring(p.x, p.z, klemm(-d.v.y * 0.35, 0.3, 2));
              klang?.platsch?.(p, klemm(-d.v.y / 6, 0.2, 1));
            }
            if (unterkante < 0.03) {
              d.nass = true;
              d.v.y += ((soll - p.y) * 34 - d.v.y * 5.5 + 9.81) * dt;
              const f = Math.exp(-dt * 0.9);
              d.v.x = d.v.x * f + 0.05 * Math.sin(t * 0.13 + d.saat) * dt * geteilt.wind.value;
              d.v.z = d.v.z * f - 0.03 * dt * geteilt.wind.value;
              if (Math.random() < dt * 0.5) see?.ring(p.x, p.z, 0.16 + 0.3 * Math.hypot(d.v.x, d.v.z));
            }
          }
          if (unterkante < b) {
            p.y = b - U;
            if (d.v.y < -0.5) {
              klang?.stoss?.(p, klemm(-d.v.y / 8, 0.05, 1), d.sorte);
              d.v.y *= d.rund ? -0.52 : -0.18;
            } else d.v.y = 0;
            const reib = Math.exp(-dt * (d.rund ? 0.9 : 9));
            d.v.x *= reib;
            d.v.z *= reib;
            if (d.rund) {
              const e = 0.15;
              d.v.x -= ((boden(p.x + e, p.y, p.z) - boden(p.x - e, p.y, p.z)) / (2 * e)) * 5 * dt;
              d.v.z -= ((boden(p.x, p.y, p.z + e) - boden(p.x, p.y, p.z - e)) / (2 * e)) * 5 * dt;
            }
          }
          if (d.rund) {
            _a.set(d.v.z, 0, -d.v.x);
            const w = _a.length() / Math.max(0.05, d.R);
            if (w > 0.01 && unterkante < b + 0.02) g.quaternion.premultiply(_q.setFromAxisAngle(_a.normalize(), w * dt));
            else {
              const l = d.w.length();
              if (l > 0.01) g.quaternion.premultiply(_q.setFromAxisAngle(_a.copy(d.w).divideScalar(l), l * dt));
              d.w.multiplyScalar(Math.exp(-dt * 0.5));
            }
          } else {
            const l = d.w.length(),
              am = unterkante < b + 0.03 || d.nass || d.steigt;
            if (l > 0.01) g.quaternion.premultiply(_q.setFromAxisAngle(_a.copy(d.w).divideScalar(l), l * dt));
            d.w.multiplyScalar(Math.exp(-dt * (am ? 9 : 0.4)));
            _a.copy(Y).applyQuaternion(g.quaternion);
            _q.setFromUnitVectors(
              _a,
              _b.set(d.nass ? 0.05 * Math.sin(t * 1.1 + d.saat) : 0, 1, d.nass ? 0.04 * Math.sin(t * 1.5 + d.saat) : 0).normalize(),
            );
            g.quaternion.premultiply(new Q().slerp(_q, 1 - Math.exp(-dt * (am ? 7 : 1.2))));
          }
          for (const o of liste) {
            if (o === d || o.zustand !== 'da') continue;
            _a.copy(p);
            _a.y += d.M;
            _b.copy(o.g.position);
            _b.y += o.M;
            _a.sub(_b);
            const l = _a.length(),
              e = (d.R + o.R) * 0.86 - l;
            if (e > 0 && l > 1e-4) {
              _a.divideScalar(l);
              if (!d.rund) _a.y = Math.max(0, _a.y);
              const m = o.halter.length ? 1 : o.masse / (o.masse + d.masse);
              p.addScaledVector(_a, e * m);
              const vn = d.v.dot(_a) - o.v.dot(_a);
              if (vn < 0) {
                d.v.addScaledVector(_a, -vn * 1.35 * m);
                if (!o.halter.length) {
                  o.v.addScaledVector(_a, vn * 1.35 * (1 - m));
                  o.ruht = 0;
                }
                if (vn < -0.7) klang?.stoss?.(p, klemm(-vn / 8, 0.05, 1), d.sorte);
              }
            }
          }
          d.ruht = d.v.lengthSq() < 0.0025 && !d.nass ? d.ruht + dt : 0;
        }
        // the few real lamps go to the things that glow nearest to the visitor, softly
        const leuchten = liste
          .filter((d) => d.licht && d.da.value > 0.05)
          .map((d) => [d, d.g.position.distanceTo(gast) / Math.sqrt(d.licht.kraft * d.groesse)])
          .sort((a, b) => a[1] - b[1])
          .slice(0, lampen.length)
          .map((x) => x[0]);
        for (const L of lampen)
          if (!leuchten.includes(L.von)) {
            L.k -= dt * 2;
            if (L.k <= 0) {
              L.k = 0;
              L.von = leuchten.find((d) => !lampen.some((o) => o.von === d)) ?? null;
            }
          } else L.k = Math.min(1, L.k + dt * 1.5);
        for (const L of lampen) {
          const d = L.von;
          const n = lampen.indexOf(L),
            gl = geteilt.lampen.value[n];
          if (!d || !L.k) {
            gl.w = 0;
            continue;
          }
          const p = d.g.position;
          gl.set(
            p.x,
            p.y + d.licht.hoch * d.groesse * (d.gross ?? 1) + 0.08,
            p.z,
            d.licht.kraft *
              L.k *
              d.da.value *
              Math.sqrt(d.groesse) *
              (d.licht.flackert ? 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 5.3) : 1),
          );
          geteilt.lampenFarbe.value[n].copy(d.licht.farbe);
        }
        if (!api.ruhe && d0(t)) {
          const s = SORTEN.find((s) => !vorrat.has(s));
          if (s) {
            const d = mach(s);
            d.g.visible = false;
            vorrat.set(s, d);
          }
        }
      },
    };
  let zuletzt = 0;
  const d0 = (t) => t - zuletzt > 2.5 && ((zuletzt = t), true);
  return api;
}
