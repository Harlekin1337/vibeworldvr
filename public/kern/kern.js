// The core: what is the same in every room, whatever the room does. No room can switch it off or give it another meaning.
//   Pause (the way out): touch the watch · press a stick in and hold it · keep the flat right hand up · Esc · with no hand in sight, look at the light on the ground
//   The actions of the room: the kind of room names them (steuerung-daten.js), here they get their button, gesture or key, and the display of the controls is made from the same list
// It runs around the picture of the room (um), not inside it: when the room throws errors, the way out still works.
//   kern.betritt({ type, name, actions })   the visitor stands in another room now
//   kern.tun.wert(id) -1..1 · tun.start(id) in the picture of pressing · tun.haelt(id) · tun.zug(id) factor or angle since both hands took hold, else null
import { THREE } from '../vendor/iwsdk.js';
import { T } from './sprache.js';
import { baueKernbild } from './kernbild.js';
import { bind, moves, fixed, inputWord, inputMark, inMenu, PAIRS, kindOf } from './steuerung-daten.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  tot = (x) => (Math.abs(x) < 0.16 ? 0 : (x - Math.sign(x) * 0.16) / 0.84);
export const MASS = { stick: 0.8, stickKurz: 0.45, blick: 1.6, ohneHand: 5, fehler: 45, zeigen: 9 };
const SEITEN = ['left', 'right'];

// hooks: { weiss: null | () => void, imWeiss: () => bool, raeume: () => void (closes what stands open), startseite: () => void }
export function baueKern(welt, szene, { zeiger, haende, klang }, haken = {}) {
  const maler = welt.renderer,
    B = baueKernbild(szene),
    z = zeiger.z,
    gast = new V(),
    blick = new V(),
    _a = new V(),
    _b = new V(),
    _m = new THREE.Matrix4();
  let raum = { type: 'workshop', name: '', actions: {} },
    offen = false,
    seite = 'haupt',
    grund = null,
    seit = 0,
    sperrt = false,
    vorLief = false,
    fehler = 0,
    bruch = false,
    war = null,
    geraet = 'controller',
    blickt = 0,
    ohneHand = 0,
    bodenBlick = 0,
    zeigt = 0,
    gebunden = null;
  const eigen = { left: {}, right: {}, maus: {} },
    roh = { left: false, right: false, maus: false },
    bis = { left: false, right: false, maus: false },
    /* roh: really pressed, whatever the room is told · bis: a press that belonged to the pause stays with the pause until it is let go */ stick =
      { left: 0, right: 0 },
    tasten = new Set(),
    neu = new Set();
  let rad = 0,
    radTempo = 0;
  const werte = new Map(),
    start = new Set(),
    haelt = new Set(),
    vonAussen = new Set(),
    still = new Set(),
    wirft = new Map(); // still: parts of the room that threw again and again and rest until the visitor decides
  const bindung = () =>
    (gebunden ??= Object.fromEntries(['controller', 'hand', 'desk'].map((d) => [d, bind(raum.type, raum.actions, d).rows])));
  const imVR = () => maler.xr.isPresenting,
    drin = () => imVR() || !!document.getElementById('tor')?.classList.contains('weg');

  // ---- keys and wheel of the screen. Esc belongs to the core alone, therefore first in line
  const schreibt = (e) =>
      e.code !== 'Escape' && !!e.target?.closest?.('input, textarea, [contenteditable]') /* he is writing, these are letters */,
    runter = (e) => {
      if ((haken.aktiv && !haken.aktiv()) || schreibt(e)) return;
      if (e.code === 'Escape') {
        if (!drin() || imVR()) return;
        e.stopImmediatePropagation();
        if (!e.repeat) {
          if (!offen) oeffne();
          else if (seite === 'steuerung') seite = 'haupt';
          else weiter();
        }
        return;
      }
      if (!e.repeat) neu.add(e.code);
      tasten.add(e.code);
    },
    hoch = (e) => tasten.delete(e.code),
    leer = () => tasten.clear(),
    dreht = (e) => {
      rad -= e.deltaY * 0.01;
    };
  addEventListener('keydown', runter, true);
  addEventListener('keyup', hoch);
  addEventListener('blur', leer);
  addEventListener('wheel', dreht, { passive: true });

  const sag = (text, mal) => T(text, mal ?? ''),
    wie = (d, i) => sag(inputWord(d, i), inputMark(i));
  const zeilen = (d) => ({
    hier: bindung()
      [d].filter((r) => d === 'desk' || r.input !== 'watch')
      .map((r) => [r.label ?? T(r.name), wie(d, r.input)]),
    gehen: moves(raum.type, d).map((m) => [T(m.name), wie(d, m.input)]),
    immer: fixed(d).map((f) => [T(f.name), wie(d, f.input)]),
  });
  const liste = () =>
    seite === 'steuerung'
      ? [
          {
            id: 'zurueck',
            name: T('Zurück'),
            tu: () => {
              seite = 'haupt';
            },
          },
        ]
      : [
          ...(grund === 'fehler'
            ? [
                {
                  id: 'nochmal',
                  name: T('Noch einmal versuchen'),
                  tu: () => {
                    still.clear();
                    wirft.clear();
                    weiter();
                  },
                },
                ...(bruch ? [] : [{ id: 'ohne', name: T('Ohne diesen Teil weiter'), tu: weiter }]),
              ]
            : [{ id: 'weiter', name: T('Fortsetzen'), tu: weiter }]),
          ...(grund === 'fehler'
            ? []
            : [
                {
                  id: 'steuerung',
                  name: T('Steuerung'),
                  tu: () => {
                    seite = 'steuerung';
                  },
                },
              ]),
          ...(haken.weiss && !haken.imWeiss?.() ? [{ id: 'weiss', name: T('Weißer Raum'), tu: insWeiss }] : []),
          imVR()
            ? {
                id: 'raus',
                name: T('VR verlassen'),
                tu: () => {
                  zu();
                  maler.xr
                    .getSession()
                    ?.end()
                    .catch(() => {});
                },
              }
            : {
                id: 'raus',
                name: T('Startseite'),
                tu: () => {
                  zu();
                  (haken.startseite ?? (() => document.getElementById('tor')?.classList.remove('weg')))();
                },
              },
        ];

  const versuche = (f) => {
    try {
      f?.();
    } catch (e) {
      console.error('Kern', e);
    }
  };
  function oeffne(warum = null) {
    if (offen) return;
    offen = true;
    seite = 'haupt';
    grund = warum;
    seit = 0;
    war = null;
    blickt = 0;
    zeigt = 0;
    werte.clear();
    haelt.clear();
    versuche(() => haken.raeume?.());
    B.stelle(gast, blick);
    versuche(() => klang?.auf?.());
  }
  function zu() {
    offen = false;
    grund = null;
    for (const s of ['left', 'right', 'maus']) bis[s] = roh[s];
    sperrt = false;
    seit = 0;
    bruch = false;
    fehler = 0;
  }
  function weiter() {
    zu();
    versuche(() => klang?.waehlt?.());
  }
  function insWeiss() {
    zu();
    versuche(() => haken.weiss());
  }

  // ---- the actions of the room, read from whatever the visitor holds
  const lies = (dt) => {
    start.clear();
    haelt.clear();
    werte.clear();
    const vr = imVR(),
      d = vr ? geraet : 'desk',
      L = z.left,
      R = z.right;
    radTempo += (klemm((rad / Math.max(dt, 0.004)) * 0.12, -1, 1) - radTempo) * (1 - Math.exp(-dt * (rad ? 30 : 7)));
    rad = 0;
    if (Math.abs(radTempo) < 0.01) radTempo = 0;
    for (const id of vonAussen) if (bindung()[d].some((r) => r.id === id && !r.own)) start.add(id);
    vonAussen.clear();
    for (const r of bindung()[d]) {
      if (r.own) continue;
      let x = 0,
        an = false,
        ab = false;
      const s = (h, k) => tot(h.stick?.[k] ?? 0);
      switch (r.input) {
        case 'stick-right-y':
          x = -s(R, 'y');
          break;
        case 'stick-right-x':
          x = s(R, 'x');
          break;
        case 'stick-left-y':
          x = -s(L, 'y');
          break;
        case 'stick-left-x':
          x = s(L, 'x');
          break;
        case 'wheel':
          x = radTempo;
          break;
        case 'a':
          an = R.fliegt;
          ab = an && !eigen.right.a;
          break;
        case 'x':
          an = L.fliegt;
          ab = an && !eigen.left.a;
          break;
        case 'stick-press-left':
          ab = an = L.stickKlick;
          break;
        case 'stick-press-right':
          ab = an = R.stickKlick;
          break;
        case 'point':
          if (vr && haken.belegt?.()) break;
          /* both hands are busy with the menu of the room */ {
            const h = vr ? (R.start ? R : L) : z.maus;
            an = h.druck;
            ab = h.start;
            break;
          }
        case 'watch':
        case 'triggers':
        case 'two-hands':
        case 'two-hands-turn':
          break; // the sparks call tu(), both hands come through zug()
        default:
          if (PAIRS[r.input]) x = (tasten.has(PAIRS[r.input][1]) ? 1 : 0) - (tasten.has(PAIRS[r.input][0]) ? 1 : 0);
          else {
            an = tasten.has(r.input);
            ab = neu.has(r.input);
          }
      }
      if (r.kind === 'float') {
        if (x) werte.set(r.id, x);
      } else {
        if (an) haelt.add(r.id);
        if (ab) start.add(r.id);
      }
    }
    neu.clear();
  };
  const tun = {
    wert: (id) => werte.get(id) ?? 0,
    start: (id) => start.has(id),
    haelt: (id) => haelt.has(id),
    zug: (id) => {
      if (offen || !haende.zoom) return null;
      const r = bindung()[imVR() ? geraet : 'desk'].find((r) => r.id === id && !r.own);
      if (!r) return null;
      const i = [r.input, ...r.more];
      return i.includes('two-hands-turn') || (i.includes('triggers') && /turn/.test(id))
        ? haende.zoom.dreh
        : i.includes('two-hands') || i.includes('triggers')
          ? haende.zoom.faktor
          : null;
    },
  };

  // ---- directly after the hands were read and before anything in the room uses them
  function vor(dt) {
    vorLief = true;
    const vr = imVR();
    for (const s of SEITEN) {
      const h = z[s],
        e = eigen[s];
      if (h.da) geraet = h.hand ? 'hand' : 'controller';
      // a stick pressed in: let go soon it means what it means in this room, held it is the way out. Pushing it hard while walking is neither
      const gp = vr && !h.hand ? welt.input.xr.gamepads[s] : null,
        unten = !!gp?.getButtonPressed?.('xr-standard-thumbstick'),
        ruhig = Math.hypot(h.stick?.x ?? 0, h.stick?.y ?? 0) < 0.5;
      h.stickKlick = false;
      if (unten && ruhig && stick[s] >= 0) {
        stick[s] += dt;
        if (stick[s] >= MASS.stick) {
          stick[s] = -1;
          zeiger.puls(h, 0.7, 60);
          if (offen) weiter();
          else oeffne();
        }
      } else if (!unten) {
        if (stick[s] > 0 && stick[s] < MASS.stickKurz) h.stickKlick = true;
        stick[s] = 0;
      } else stick[s] = -1;
    }
    for (const s of ['left', 'right', 'maus']) {
      const h = z[s],
        e = eigen[s],
        d = !!h.da && !!h.druck;
      e.start = d && !roh[s];
      e.druck = roh[s] = d;
      if (offen || !bis[s]) continue;
      if (d) h.start = h.druck = h.ende = false;
      else {
        bis[s] = false;
        h.ende = false;
      }
    }
    if (!offen) lies(dt);
    for (const s of SEITEN) eigen[s].a = z[s].fliegt;
    const frei = kindOf(raum.type).movement; // what this kind of room does not move with never reaches the legs
    for (const s of SEITEN) {
      const h = z[s];
      if (offen) {
        h.ende = h.ende || (!sperrt && h.druck);
        h.start = h.druck = h.greifStart = h.greift = h.fasstStart = h.fasst = h.fliegt = h.sinkt = h.stickKlick = false;
        h.stick = null;
        continue;
      }
      if (!frei.includes('fly')) h.fliegt = false;
      if (h.stick) {
        const { x, y } = h.stick,
          links = s === 'left';
        h.stick = links
          ? frei.includes('move')
            ? { x, y }
            : { x: 0, y: 0 }
          : { x: frei.includes('turn') ? x : 0, y: frei.includes('jump') ? y : Math.max(0, y) * 0 };
      }
    }
    if (offen) {
      const m = z.maus;
      m.ende = m.ende || (!sperrt && m.druck);
      m.start = m.druck = false;
    }
  }

  // ---- after the room has drawn itself, or failed to
  function nach(dt) {
    const vr = imVR();
    if (!vorLief) {
      zeiger.lies(dt, vr);
      vor(dt);
    }
    vorLief = false;
    welt.camera.getWorldPosition(gast);
    welt.camera.getWorldDirection(blick);
    const L = z.left,
      R = z.right;
    // no hand that could open the watch: after a while a small light lies on the ground, and looking at it for a moment is enough
    const kann = !vr || R.da || (L.da && !L.hand);
    ohneHand = kann || offen ? 0 : ohneHand + dt;
    const boden = ohneHand > MASS.ohneHand;
    if (boden) {
      B.boden(gast, blick, welt.player.position.y);
      _a.subVectors(B.bodenOrt, gast).normalize();
      bodenBlick = _a.dot(blick) > 0.985 ? bodenBlick + dt : Math.max(0, bodenBlick - dt * 2);
      if (bodenBlick > MASS.blick) {
        bodenBlick = 0;
        oeffne();
      }
    } else bodenBlick = 0;
    let wahl = null;
    const l = offen ? liste() : [];
    if (offen) {
      seit += dt;
      B.halte(gast, blick, dt);
      const hand = [R, L].filter((h) => h.da && vr),
        quellen = vr ? hand : [z.maus];
      for (const h of quellen) {
        const t = B.triff(h.ort, h.richt, l.length);
        zeiger.zeige?.(h, t ? t.weit : 0, dt);
        if (h.linie) h.linie.renderOrder = 98;
        if (t && t.nr >= 0 && wahl === null) {
          wahl = t.nr;
          if (wahl !== war) {
            zeiger.puls(h, 0.15, 10);
            versuche(() => klang?.tipp?.());
          }
          if (eigen[h.seite].start && seit > 0.25) {
            zeiger.puls(h, 0.5, 30);
            l[wahl].tu();
          }
        }
      }
      if (!quellen.length) {
        const t = B.triff(gast, blick, l.length);
        wahl = t && t.nr >= 0 ? t.nr : null;
        blickt = wahl !== null && wahl === war ? blickt + dt : 0;
        if (blickt > MASS.blick) {
          blickt = 0;
          versuche(() => klang?.waehlt?.());
          l[wahl].tu();
        }
      } else blickt = 0;
      war = wahl;
      if (offen) sperrt = true;
    } else for (const h of [L, R]) if (h.linie) h.linie.renderOrder = 9;
    const d = vr ? geraet : 'desk';
    if (zeigt > 0) {
      zeigt -= dt;
      if (!drin()) zeigt = Math.max(zeigt, MASS.zeigen);
      else if (start.size || werte.size) zeigt = Math.min(zeigt, 1.5);
    }
    const titel =
        grund === 'fehler'
          ? T('Dieser Raum hat gerade einen Fehler')
          : seite === 'steuerung'
            ? T('Steuerung')
            : raum.name
              ? T('Pause · {0}', raum.name)
              : T('Pause'),
      unter =
        grund === 'fehler'
          ? T('Dein Stand auf dem PC bleibt, wie er ist')
          : seite === 'steuerung'
            ? ''
            : T('Der Raum wartet. Deine Agenten arbeiten weiter.');
    B.bild(dt, {
      offen,
      hell: raum.type === 'hall' && (haken.hell?.() ?? true),
      gast,
      blick,
      titel,
      unter,
      namen: offen ? liste().map((x) => x.name) : [],
      wahl,
      fuellt: blickt / MASS.blick,
      tafel: offen && seite === 'steuerung' ? { ...zeilen(d), worte: [T('In diesem Raum'), T('Bewegen'), T('Immer gleich')] } : null,
      kurz:
        !offen &&
        zeigt > 0 &&
        drin() &&
        !haken.stumm?.() /* the words at the hands belong to the doors, not to what stands in their place */
          ? {
              zeilen: kurzZeilen(d),
              vr,
              kamera: welt.camera,
              halle: raum.type === 'hall',
              L,
              R,
              haelt: uhrOffen() ? 0 : klemm(zeigt),
              hell: raum.type === 'hall' && (haken.hell?.() ?? true),
            }
          : null,
      boden: boden
        ? { auf: bodenBlick / MASS.blick, text: T('Hierhin schauen: Pause'), hell: raum.type === 'hall' && (haken.hell?.() ?? true) }
        : null,
      ring: SEITEN.map((s) => ({ h: z[s], auf: stick[s] > 0.25 ? klemm((stick[s] - 0.25) / (MASS.stick - 0.25)) : 0 })),
    });
  }
  // what is shown on arriving: at most three things this room can do, and the way out
  const uhrOffen = () => !!haken.uhr?.(); // the words at the hands make room for the watch
  const kurzZeilen = (d) => {
    const z_ = zeilen(d),
      m = d !== 'desk' && api.menue.length ? z_.immer.find(([n]) => n === T('Menü des Raums')) : null;
    if (m) return [z_.hier[0], m, z_.hier[1], ...z_.immer.filter(([n]) => n === T('Pause'))].filter(Boolean);
    /* the menu beside the hand that wears it, the pause beside the watch */ return [
      ...z_.hier.slice(0, 3),
      ...z_.immer.filter(([n]) => n === T('Pause')),
    ];
  };

  const api = {
    tun,
    MASS,
    B,
    get offen() {
      return offen;
    },
    get sperrt() {
      return offen && sperrt;
    },
    get bruch() {
      return bruch;
    },
    get raum() {
      return raum;
    },
    get seite() {
      return seite;
    },
    get geraet() {
      return geraet;
    },
    haken,
    oeffne,
    weiter,
    vor,
    zeilen,
    get zweiHaende() {
      return (
        !offen &&
        bindung()[geraet].some((r) => !r.own && [r.input, ...r.more].some((i) => ['two-hands', 'two-hands-turn', 'triggers'].includes(i)))
      );
    },
    // the watch: its face is the pause
    uhr: {
      get name() {
        return T('Pause');
      },
      an: () => offen,
      tu: () => oeffne(),
    },
    // the menu of the room: its actions by name. haken.lage says how one stands at the moment: { an, name }, null = it does nothing now
    get menue() {
      if (offen) return [];
      return bindung()
        [geraet].filter((r) => inMenu(raum.type, r))
        .map((r) => {
          const l = haken.lage ? haken.lage(r.id) : {};
          return l && { id: r.id, name: r.label ?? l.name ?? T(r.name), an: !!l.an, tu: () => vonAussen.add(r.id) };
        })
        .filter(Boolean);
    },
    halt: { id: 'kern', nurHand: true, zeit: 1.1, geht: () => !offen && imVR(), tu: () => oeffne() },
    haltZu: { id: 'kern-zu', geht: () => offen, tu: () => weiter() },
    betritt(r = {}) {
      if (r.type !== 'hall') {
        still.clear();
        wirft.clear();
      }
      if (r.type === raum.type && (r.name ?? '') === raum.name && !r.zeigen && gebunden) {
        raum.actions = r.actions ?? {};
        gebunden = null;
        return;
      }
      raum = { type: String(r.type ?? 'workshop'), name: String(r.name ?? '').slice(0, 40), actions: r.actions ?? {} };
      gebunden = null;
      let mal = 0;
      const k = 'steuerung-' + raum.type;
      try {
        mal = +(localStorage.getItem(k) ?? 0);
        if (mal < 3) localStorage.setItem(k, mal + 1);
      } catch {}
      if (mal < 3 || r.zeigen) zeigt = MASS.zeigen;
    },
    zeige() {
      zeigt = MASS.zeigen;
    },
    // an agent on this PC, or a spoken word: an action by its name, and the way out
    tu(id) {
      if (id === 'pause') {
        oeffne();
        return true;
      }
      if (id === 'continue') {
        if (offen) weiter();
        return true;
      }
      if (id === 'controls') {
        oeffne();
        seite = 'steuerung';
        return true;
      }
      if (id === 'back') {
        if (!haken.weiss || haken.imWeiss?.()) return false;
        insWeiss();
        return true;
      }
      if (offen || !bindung()[imVR() ? geraet : 'desk'].some((r) => r.id === id && !r.own)) return false;
      vonAussen.add(id);
      return true;
    },
    // the parts of a room, each on its own: one that throws is left out of this picture, one that keeps throwing rests, and everything else goes on. `echt` = a new version on probation, there every error counts
    schuetze(teile, echt = () => false) {
      for (const [name, o] of Object.entries(teile))
        for (const m of ['bild', 'bediene'])
          if (typeof o?.[m] === 'function') {
            const f = o[m].eigentlich ?? o[m];
            o[m] = Object.assign(
              (...a) => {
                if (still.has(name)) return null;
                try {
                  const w = f.apply(o, a);
                  if (m === 'bild') wirft.delete(name);
                  return w;
                } catch (e) {
                  if (echt()) throw e;
                  const n = (wirft.get(name) ?? 0) + 1;
                  wirft.set(name, n);
                  if (n === 1) console.error(e);
                  if (n >= MASS.fehler) {
                    still.add(name);
                    if (drin()) {
                      if (offen) grund = 'fehler';
                      else oeffne('fehler');
                    }
                  }
                  return null;
                }
              },
              { eigentlich: f },
            );
          }
    },
    get still() {
      return [...still];
    },
    // one picture: the room, and around it the core. A room that throws again and again is no longer asked, until the visitor decides
    um(dt, f) {
      let e = null;
      if (!bruch)
        try {
          f(dt);
          fehler = 0;
        } catch (x) {
          e = x;
          if (++fehler >= MASS.fehler && drin()) {
            offen = false;
            bruch = true;
            oeffne('fehler');
          }
        }
      try {
        nach(dt);
      } catch (x) {
        console.error('Kern', x);
      }
      if (e) throw e;
    },
    uebernimm(alt) {
      if (!alt || alt === api) return;
      raum = alt.raum;
      gebunden = null;
    },
    raus() {
      removeEventListener('keydown', runter, true);
      removeEventListener('keyup', hoch);
      removeEventListener('blur', leer);
      removeEventListener('wheel', dreht);
      B.raus();
    },
  };
  return api;
}
