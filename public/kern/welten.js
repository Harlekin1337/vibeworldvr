// Worlds behind doors: kinds of room that are a place of their own. This file stands between the white room (halle.js) and a world, so that neither has to know the other.
//   const w = await baueWelten(maler, szene, { klang, halle })
//   w.drin                     he stands in such a world; then only watch, hands, menu and pointer remain of the usual room (w.verbirgWelt)
//   w.bild(dt, { gast, blick, boden, zoom, tun })     once for every picture, after halle.bild. tun: what is being done, by name, from the common core; without it both hands, wheel and keys are read here
//   w.bediene(z)               -> { weit } | null, pointing at something in the world
// A world is { tuer, offen, bild, drin, lade, raum, stelle, bediene, tu, raus }, see welt/universum.js. A new one is one more line in WELTEN.
import { THREE } from '../vendor/iwsdk.js';
import { baueUniversum } from './welt/universum.js';
import { baueMusikraum } from './welt/musikraum.js';
import { baueSternenmeer } from './welt/sternenmeer.js';
import { baueSpielraum } from './welt/spielraum.js';
const WELTEN = { universe: baueUniversum, music: baueMusikraum, stars: baueSternenmeer, game: baueSpielraum },
  BLEIBT = new Set([
    'zeiger',
    'haende',
    'gehen',
    'menue',
    'uhr',
    'raummenue',
    'portal',
    'zuruf',
    'hinweis',
    'halle',
    'kern',
    'welten',
    'threads',
    'gespraech',
  ]),
  WASSER = new Set(['music', 'stars']) /* only there a lake lies under him */,
  spiegelt = (o) => o.renderOrder <= -9.7 && o.renderOrder >= -11; // an image in the water: drawn upside down below the ground, see ki.js, gestalt.js, portal.js
const V = THREE.Vector3,
  weich = (x) => {
    x = Math.max(0, Math.min(1, x));
    return x * x * (3 - 2 * x);
  },
  TASTEN = { PageUp: 'next-scale', PageDown: 'previous-scale', Home: 'home-scale' };

export async function baueWelten(maler, szene, { klang = null, halle, musik = null }) {
  const welt = {},
    versteckt = new Map(),
    von = new THREE.Matrix4(),
    nach = new THREE.Matrix4(),
    jetzt = new THREE.Matrix4(),
    kehr = new THREE.Matrix4(),
    _p = new V(),
    _q = new THREE.Quaternion(),
    qVon = new THREE.Quaternion(),
    qNach = new THREE.Quaternion(),
    _s = new V(1, 1, 1),
    _a = new V(),
    OBEN = new V(0, 1, 0);
  let da = null /* the kind he stands in */,
    raum = null,
    weg = 1,
    fuss = 0 /* height of the sill before he set out */,
    naht = false,
    hatTuer = false,
    tuerArt = null /* the kind that is seen through a door */,
    gezeigt = null,
    tot = false,
    tuerMass = { breite: 1.3, hoehe: 2.36, rund: 0.65 };
  for (const [art, baue] of Object.entries(WELTEN)) {
    const u = (welt[art] = await baue(maler, szene, { klang, musik, halle }));
    u.offen = 0;
    u.hinten = 1.6;
    let holt = 0,
      uhr = 0;
    u.gib = (nah) => {
      holt = nah ? 1 : 0;
      u.entlade(nah);
    };
    /* the card gets back what is not needed any more */ u.spaeter = () => {
      clearTimeout(uhr);
      uhr = setTimeout(() => {
        if (da !== art && tuerArt !== art) u.gib(false);
      }, 15000);
    };
    u.hole = (alles) => {
      if (holt < (alles ? 2 : 1)) {
        holt = alles ? 2 : 1;
        u.lade(!alles).catch((e) => {
          holt = 0;
          console.error('Welt', art, e);
        });
      }
    };
  }
  const stelle = (u, r) =>
      u.stelle(u.eigen ? (r?.look?.world ?? {}) : Number.isFinite(r?.look?.world?.s) ? r.look.world : { s: 21, turn: 0 }),
    eigen = (art) => {
      const t = halle.tueren.filter((t) => t.raum?.type === art);
      return (t.find((t) => t.w.fremd.value > 0.5) ?? t[0])?.raum ?? null;
    };
  // the white room opens a door and looks in; as long as he is inside, his own place counts
  if (halle)
    for (const art of Object.keys(welt)) {
      const u = welt[art];
      halle.welten[art] = {
        get von() {
          return api;
        },
        set offen(x) {
          if (da !== art || naht) u.offen = x;
        },
        get offen() {
          return u.offen;
        },
        tuer(t) {
          if (da === art && (!naht || !t)) return;
          if (!t) {
            u.tuer(null);
            u.offen = 0;
            if (da !== art) u.aus();
            if (tuerArt === art) {
              hatTuer = false;
              tuerArt = null;
            }
            u.spaeter();
            return;
          }
          const r = eigen(art);
          if (r && r.id !== gezeigt) {
            gezeigt = r.id;
            stelle(u, r);
          }
          t.lage.decompose(_p, qVon, _a);
          von.compose(_p, qVon, _s);
          /* the door grows on the way in, the world behind it does not */ if (!naht)
            tuerMass = { breite: t.breite, hoehe: t.hoehe, rund: t.rund };
          hatTuer = true;
          tuerArt = art;
          u.tuer({ lage: von, breite: t.breite * _a.x, hoehe: t.hoehe * _a.y, rund: t.rund * _a.x, hebe: naht ? fuss - _p.y : 0 });
          if (!naht) fuss = _p.y;
          else von.elements[13] = fuss;
          u.hole(false);
        },
        bild(dt, m) {
          if (da !== art || naht) u.bild(dt, m);
        },
      };
    }
  const merke = () => {
    if (!raum || raum.guest || !da) return;
    const w = welt[da].raum();
    if (JSON.stringify(w) === JSON.stringify(raum.look?.world)) return;
    raum.look = { ...raum.look, world: w };
    halle.sende({ do: 'look', room: raum.id, world: w });
  };
  // The way in has two parts. First the door comes towards him and he still looks through it (the white room carries it), the night already stands around him. Then the opening is gone and the world is simply there.
  const hinein = (r, gast, blick, boden) => {
    da = r.type;
    raum = r;
    const u = welt[da];
    if (r.id !== gezeigt) {
      gezeigt = r.id;
      stelle(u, r);
    }
    qNach.setFromAxisAngle(OBEN, Math.atan2(-blick.x, -blick.z));
    nach.compose(_p.set(gast.x, boden, gast.z), qNach, _s);
    weg = hatTuer ? 0 : 1;
    naht = hatTuer;
    for (const [k, x] of Object.entries(welt))
      if (k !== da) {
        x.aus();
        x.spaeter();
      }
    u.dunkel = true;
    u.drin = !naht;
    u.offen = 1;
    u.hole(true);
  };
  const hinaus = () => {
    const u = welt[da];
    u.drin = u.dunkel = naht = false;
    u.offen = 0;
    u.tuer(null);
    da = raum = tuerArt = null;
    hatTuer = false;
    u.aus();
    u.gib(true);
    u.spaeter();
  };
  let rad = 0,
    zuletzt = 9;
  const amRad = (e) => {
      if (da) rad -= Math.max(-160, Math.min(160, e.deltaY * (e.deltaMode ? 16 : 1))) * 0.011;
    },
    taste = (e) => {
      if (!da || api.tun || !TASTEN[e.code]) return;
      e.preventDefault();
      welt[da].tu(TASTEN[e.code]);
    };
  addEventListener('wheel', amRad, { passive: true });
  addEventListener('keydown', taste);
  const api = {
    welt,
    tun: null,
    satz: (t) => (da && !halle.an ? welt[da].satz?.(t) || false : false),
    /* a sentence for the world he stands in */ get drin() {
      return !!da;
    },
    get art() {
      return da;
    },
    bild(dt, { gast, blick, boden = 0, zoom = null, tun = null, rede = 0 }) {
      if (!da && !hatTuer) for (const u of Object.values(welt)) u.aus();
      /* no door and nobody inside: nothing of it may stay in the picture */ zuletzt = zoom ? 0 : zuletzt + dt;
      const r = halle.jetzt,
        soll = !halle.an && r && welt[r.type] ? r : null;
      if (da && (soll ? soll.id !== raum.id : (halle.an && halle.voll) || !halle.an)) hinaus();
      else if (da && !soll && raum && !raum.gemerkt) {
        merke();
        raum.gemerkt = true;
      }
      if (soll && !da) hinein(soll, gast, blick, boden);
      if (!da) return;
      const u = welt[da];
      if (soll) raum.gemerkt = false;
      api.tun = tun;
      if (naht) {
        if (u.offen > 0.5 && halle.offen) return;
        naht = false;
        u.drin = true;
        u.offen = 1;
      }
      if (weg < 1) weg = Math.min(1, weg + dt / 2.4);
      u.tafeln = weich(weg * 2 - 1);
      {
        const k = weich(weg);
        jetzt.copy(nach);
        if (k < 1)
          jetzt.compose(_p.setFromMatrixPosition(von).lerp(_a.setFromMatrixPosition(nach), k), _q.slerpQuaternions(qVon, qNach, k), _s);
      } // the look through the door becomes the place around him, without a jump
      u.tuer({ lage: jetzt, ...tuerMass });
      if (rad && !tun) u.tu('zoom', rad);
      rad = 0;
      u.bild(dt, { gast, blick, zoom: tun ? null : zoom, tun, rede });
      if (u.sichern) {
        u.sichern = false;
        if (soll) merke();
      } // a world may say that something new is worth keeping
      if (soll && weg >= 1 && !u.zu) {
        _a.copy(gast).applyMatrix4(kehr.copy(nach).invert());
        if (_a.z > u.hinten && _a.z < u.hinten + 0.8 && Math.abs(_a.x) < tuerMass.breite / 2) halle.setze(true);
      } // walked back through the white opening before it closed
    },
    bediene(z, haende = null) {
      if (!da || halle.an) return null;
      const start =
          !!z.ende && zuletzt > 0.3 && (z.kurz ?? true) /* chosen on letting go, and never at the end of a pull with both hands */,
        q = welt[da].bediene?.({ da: z.da, ort: z.ort, richt: z.richt, start, z, finger: haende?.[z.seite]?.finger ?? null });
      return q ? { ...q, gewaehlt: q.gewaehlt ?? start } : null;
    },
    uebernimm(alt) {
      for (const [k, u] of Object.entries(welt)) if (alt.welt[k]) u.stelle(alt.welt[k].raum());
      gezeigt = alt.gezeigt;
    },
    get gezeigt() {
      return gezeigt;
    },
    zeigWelt() {
      for (const [o, v] of versteckt) o.visible = v;
      versteckt.clear();
    },
    verbirgWelt(werk, mit = null) {
      if (!da) return;
      for (const [n, t] of werk.teile) {
        const bleibt = BLEIBT.has(n) || !!mit?.has(n);
        if (n !== 'welten' && (!bleibt || !WASSER.has(da)))
          for (const o of t.dinge)
            if (o.visible && (!bleibt || spiegelt(o))) {
              versteckt.set(o, true);
              o.visible = false;
            }
      }
    },
    raus() {
      if (tot) return;
      tot = true;
      removeEventListener('wheel', amRad);
      removeEventListener('keydown', taste);
      for (const [k, u] of Object.entries(welt)) {
        if (halle.welten[k]?.von === api) delete halle.welten[k];
        u.raus();
      }
    },
  };
  return api;
}
