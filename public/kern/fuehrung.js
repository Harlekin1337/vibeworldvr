// The walk round: the being leads the visitor from place to place. It invites, flies ahead, points at the one thing that counts there, waits, and goes on when he nods.
//   baueFuehrung({ orte, flug, ki, hinweis }, { melde }) -> { beginne(liste, gleich), ende(), ja(), nein(), fragt, laeuft, phase, bild(dt, um), befehl(satz), uebernimm(alt) }
// This file only decides; everything it does is done by orte.reise, ki.zeige, ki.geste and ki.voraus. It never starts by itself, never asks twice in a row, and nothing happens while somebody speaks.
import { baueNicken } from './nicken.js';
import { T, SAETZE } from './sprache.js';
const HOECHSTENS = 4,
  FENSTER = 8,
  STILL = 2,
  BLEIB = 6,
  LANG = 12,
  VERGISST = 240;
const klein = (x) =>
  String(x ?? '')
    .toLowerCase()
    .trim();
const lies = () => {
    try {
      return JSON.parse(localStorage.getItem('besucht') ?? '{}') ?? {};
    } catch {
      return {};
    }
  },
  merke = (b) => {
    try {
      localStorage.setItem('besucht', JSON.stringify(b));
    } catch {}
  };

export function baueFuehrung({ orte, flug, ki, hinweis }, { melde = () => {} } = {}) {
  const nicken = baueNicken();
  let phase = 'aus',
    t = 0,
    plan = [],
    ziel = null,
    still = 9,
    gastStill = 9,
    gezeigt = false,
    ersteStation = true,
    gefragt = false,
    besuch = lies(),
    dort = 0,
    sitzt = 0,
    wegGesehen = 0,
    meins = null,
    vorher = null;
  const finde = (id) => orte.orte.find((o) => o.id === klein(id)) ?? orte.orte.find((o) => klein(o.name) === klein(id)),
    geh = (p, mehr) => {
      if (p === phase) return;
      phase = p;
      t = 0;
      melde({ fuehrung: p, ...(ziel ? { ort: ziel } : {}), ...mehr });
    },
    licht = (id) => (v) => {
      if (orte.orte.some((o) => o.id === id)) v.copy(orte.platz(id).licht);
    };
  // where something was finished since his last visit comes first (see erinnern.js), then places the visitor has not seen yet, then the ones he has not seen for longest; among those of one kind the way is short, never to and fro
  const waehle = (gast) => {
    const l = orte.orte
        .filter((o) => o.id !== orte.hier)
        .sort((a, b) => (api.neu?.(b.id) ? 1 : 0) - (api.neu?.(a.id) ? 1 : 0) || (besuch[a.id] ?? 0) - (besuch[b.id] ?? 0))
        .slice(0, HOECHSTENS),
      weg = [];
    let x = gast.x,
      z = gast.z;
    while (l.length) {
      let b = 0,
        m = 1e9;
      const vor = l.some((o) => api.neu?.(o.id));
      l.forEach((o, i) => {
        if (vor && !api.neu(o.id)) return;
        const p = orte.platz(o.id).mitte,
          d = Math.hypot(p.x - x, p.z - z);
        if (d < m) {
          m = d;
          b = i;
        }
      });
      const o = l.splice(b, 1)[0],
        p = orte.platz(o.id).mitte;
      x = p.x;
      z = p.z;
      weg.push(o.id);
    }
    return weg;
  };
  const lade = () => {
    while (plan.length && (!finde(plan[0]) || plan[0] === orte.hier)) plan.shift();
    if (!plan.length) {
      ziel = null;
      ki.geste('verbeugt');
      hinweis.weg();
      geh('aus', { grund: 'fertig' });
      return;
    }
    ziel = plan[0];
    gefragt = false;
    ki.zeige(licht(ziel), { dauer: 2.8 });
    geh('laedt');
  };
  const los = () => {
      hinweis.weg();
      ki.zeige(null);
      ki.geste('nickt');
      geh('antwortet');
    },
    lass = (grund) => {
      ki.zeige(null);
      hinweis.weg();
      geh('ruht', { grund });
      wegGesehen = 0;
    };
  const ort = (p) => {
    const k = ki.ki.kopf;
    if (phase !== 'laedt') return false;
    p.copy(k);
    p.y += ki.gestalt === 'rabe' ? 0.42 : 0.36;
  };
  const api = {
    nicken,
    get phase() {
      return phase;
    },
    get plan() {
      return [...plan];
    },
    get laeuft() {
      return phase !== 'aus';
    },
    get fragt() {
      return phase === 'laedt';
    },
    get besucht() {
      return besuch;
    },
    // liste = ids or names, empty = it chooses itself; gleich = the visitor asked for it just now, then the first place needs no nod
    beginne(liste = [], gleich = false) {
      const l = (Array.isArray(liste) ? liste : [])
        .map(finde)
        .filter(Boolean)
        .map((o) => o.id);
      plan = [...new Set(l)].slice(0, 9);
      if (!plan.length) plan = waehle(api.gast ?? { x: 0, z: 0 });
      if (!plan.length) return false;
      ersteStation = true;
      still = Math.max(still, gleich ? STILL : 0);
      nicken.leer();
      if (gleich) {
        ziel = null;
        geh('gleich');
      } else geh('dort', { plan });
      dort = sitzt = BLEIB;
      gezeigt = true;
      return true;
    },
    ende(grund = 'gewollt') {
      if (phase === 'aus') return false;
      plan = [];
      ki.zeige(null);
      ki.voraus?.(null);
      hinweis.weg();
      geh('aus', { grund });
      return true;
    },
    ja(wie = 'wort') {
      if (phase === 'laedt') {
        melde({ ja: wie });
        los();
        return true;
      }
      if (phase === 'dort' || phase === 'ruht') {
        while (plan.length && (!finde(plan[0]) || plan[0] === orte.hier)) plan.shift();
        if (!plan.length) {
          lade();
          return true;
        }
        ziel = plan[0];
        melde({ ja: wie });
        los();
        return true;
      }
      return false;
    },
    // one point on the watch for all of it, so that neither the voice nor the nod is ever the only way
    knopf: {
      get name() {
        return phase === 'aus' ? T('Rundgang') : phase === 'laedt' || phase === 'ruht' ? T('Weiter') : T('Ende');
      },
      an: () => phase !== 'aus',
      tu: () => (phase === 'aus' ? api.beginne([], true) : phase === 'laedt' || phase === 'ruht' ? api.ja('uhr') : api.ende('uhr')),
    },
    // no: it stays with him and is quiet. The rest of the way is kept, a look at it or "weiter" takes it up again
    nein(wie = 'wort') {
      if (phase !== 'laedt' && phase !== 'antwortet') return false;
      melde({ nein: wie });
      lass('nein');
      return true;
    },
    befehl(satz) {
      const s = klein(satz).replace(/[.!?,]/g, '');
      if (SAETZE.rundgang.some((x) => x.test(s))) return () => api.beginne([], true);
      if (phase === 'aus') return null;
      for (const w of ['ja', 'nein', 'ende']) if (SAETZE[w].test(s)) return () => api[w]();
      return null;
    },
    // once per picture, before ki.bild. um = { gast, blick, rede, hoert, gesperrt } ; gesperrt = something is open before the visitor, then the walk holds still
    bild(dt, um) {
      api.gast = um.gast;
      still = um.rede > 0.06 ? 0 : still + dt;
      gastStill = um.hoert > 0.3 ? 0 : gastStill + dt;
      const hier = orte.hier,
        fliegt = !!flug.fliegt,
        K = ki.ki,
        da = K.angekommen !== false && !ki.wandelt,
        be = K.betrachtet;
      if (hier !== vorher) {
        vorher = hier;
      }
      if (hier && !fliegt) {
        dort += dt;
        /* the time of the last visit goes on while he stands there: erinnern.js measures by it what is new */ if (
          dort > 3 &&
          phase !== 'laedt' &&
          (besuch['~'] !== hier || Date.now() / 1000 - besuch[hier] > 20)
        ) {
          besuch = { ...besuch, [hier]: Math.round(Date.now() / 1000), '~': hier };
          merke(besuch);
        }
      } else if (fliegt) dort = 0;
      if (phase === 'aus') {
        nicken.bild(dt, um.blick, false);
        return;
      }
      t += dt;
      // The visitor sets off somewhere himself: that is no refusal, it comes along, shows what is there, and the walk goes on from that place
      if (fliegt && phase !== 'fliegt' && phase !== 'voraus' && phase !== 'mit') {
        ki.zeige(null);
        ki.voraus?.(null);
        hinweis.weg();
        nicken.leer();
        geh('mit');
      }
      if (phase === 'gleich') {
        if (still >= STILL * 0.5 && gastStill > 0.6 && !um.gesperrt) {
          while (plan.length && (!finde(plan[0]) || plan[0] === hier)) plan.shift();
          if (!plan.length) return lade();
          ziel = plan[0];
          ki.zeige(licht(ziel), { dauer: 1.6 });
          geh('antwortet');
          t = -1.6;
        }
        return;
      }
      if (phase === 'dort') {
        if (da) sitzt += dt;
        else if (!gezeigt) sitzt = 0;
        if (ki.zeigt) gezeigt = true; // what lies on the bench is shown by the workshop itself; otherwise it shows the place
        if (!gezeigt && hier && !um.gesperrt && (ersteStation ? sitzt > 2.4 : dort > 2)) {
          gezeigt = true;
          ki.zeige(licht(hier), { dauer: 3 });
        }
        if (um.gesperrt) {
          t = Math.min(t, BLEIB - 2);
          return;
        }
        if (
          gezeigt &&
          !ki.zeigt &&
          (da || t > LANG + 6) &&
          t > BLEIB &&
          still > STILL &&
          gastStill > 1.5 &&
          ((be?.an && be.dauer > 0.5) || t > LANG)
        ) {
          ersteStation = false;
          lade();
        }
        return;
      }
      if (phase === 'laedt') {
        if (um.gesperrt) return lass('verdeckt');
        if (!da && t > 14) return lass('kam nicht');
        const zg = ki.zeigt;
        if (zg && !zg.t) return;
        if (!gefragt && !zg) {
          gefragt = true;
          ki.geste('fragt');
          t = Math.min(t, 3);
        }
        if (!api.sagt) {
          api.sagt = true;
          const o = finde(ziel);
          hinweis.zeige('rundgang', T('Weiter zu „{0}“? Nick oder tipp mich an.', o?.name ?? ziel), ort, {
            mal: 1e9,
            sek: FENSTER + 4,
            gross: 1.5,
          });
        }
        if (gastStill < 0.3 || still < 0.4) {
          nicken.leer();
          t = Math.min(t, FENSTER - 3);
          return;
        }
        const a = nicken.bild(dt, um.blick, true);
        if (a) melde({ nicken: a, ...nicken.zuletzt });
        if (a === 'ja') api.ja('nicken');
        else if (a === 'nein') api.nein('kopf');
        else if (t > FENSTER + 1.5) lass('keine Antwort');
        return;
      }
      api.sagt = false;
      nicken.bild(dt, um.blick, false);
      if (phase === 'ruht') {
        if (be?.an) {
          if (wegGesehen > 1.5 && be.dauer > 0.8 && t > 5 && still > STILL && gastStill > 1.5 && !um.gesperrt && da) lade();
          else if (be.dauer > 1.5 && wegGesehen <= 1.5) wegGesehen = 0;
        } else wegGesehen += dt;
        if (t > VERGISST) api.ende('vergessen');
        return;
      }
      if (phase === 'antwortet') {
        if (t > 0.55 && um.hoert < 0.4) {
          ki.voraus?.(licht(ziel));
          geh('voraus');
        }
        return;
      }
      // it is off first; as soon as it is well ahead, or after a moment, the visitor follows
      if (phase === 'voraus') {
        if (um.hoert > 0.5) {
          ki.voraus?.(null);
          return lass('Gast spricht');
        }
        if (ki.vorn || t > 2.8) {
          meins = null;
          if (hier === ziel) {
            geh('dort');
            return;
          }
          if (orte.reise(ziel)) {
            meins = flug.fliegt;
            geh('fliegt');
          } else {
            plan.shift();
            ki.voraus?.(null);
            lass('kein Weg');
          }
        }
        return;
      }
      if (phase === 'fliegt' || phase === 'mit') {
        if (fliegt) return;
        const mit = phase === 'mit';
        if (hier && (mit || hier === ziel)) {
          plan = plan.filter((x) => x !== hier);
          ziel = hier;
          dort = sitzt = 0;
          gezeigt = false;
          geh('dort');
          if (!ersteStation) sitzt = 0;
        } else if (t > 0.3) lass('angehalten');
        return;
      }
    },
    // a live update in the middle of a walk: the new one goes on where the old one stood
    uebernimm(a) {
      if (!a || a === api || !a.laeuft) return;
      plan = a.plan;
      besuch = a.besucht;
      geh('ruht', { grund: 'neue Fassung' });
    },
  };
  return api;
}
