// The room for making games, a world behind a door (kind "game"). It is not empty: it knows what a game needs and asks for it.
//   concept   in front of him lies the world he is making, small as a table. Around it runs the gameplay loop, a circle of light with three stations. Behind it stand the places of the concept. Every answer makes the little world grow into what he said.
//   take off  the little world grows around him until he flies above its clouds. The game runs at once, whatever is still being built is swapped in while he flies.
//   rounds    he says what should be different. Three steps, always the quickest that is enough: a number (at once), a building block (at once), a new rule (the AI writes it beside the running game). What the game rests on goes back to the concept, he decides.
// Nothing of the game is a program: spiel-daten.js holds what a game is and what a sentence means, spielflug.js plays it, schwarm.js is the flock, spielhimmel.js the place, spielding.js the light.
// The same calls as the other worlds: tuer, offen, bild, drin, lade, entlade, raum, stelle, bediene, ziele, taten, aus, raus. In addition satz(text): a sentence that he has spoken in here.
import { THREE } from '../../vendor/iwsdk.js';
import { geteilt, mobil, rauschBild } from '../luft.js';
import { T } from '../sprache.js';
import { baueSchrift } from '../stille.js';
import { baueHimmel } from './spielhimmel.js';
import { baueFunkenfeld, baueVoegel, maleSpiel, baueStieben } from './spielding.js';
import { baueFlug } from './spielflug.js';
import { baueSchwingen } from './schwingen.js';
import {
  pruefeWeg,
  pruefeSpiel,
  GRUND,
  VERBEN,
  BAUSTEINE,
  hoere,
  befehl,
  istFrage,
  spricht,
  waege,
  wende,
  ausAntworten,
  unterschied,
  probe,
} from '../spiel-daten.js';
const V = THREE.Vector3,
  W_ = Math.PI / 180,
  TAU = 6.2831853,
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  lerp = (a, b, x) => a + (b - a) * x,
  smooth = (a, b, x) => {
    x = clamp((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  },
  zu = (x, z, dt, k) => x + (z - x) * (1 - Math.exp(-dt * k)),
  fest = (i, k) => {
    const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
    return x - Math.floor(x);
  },
  kuerze = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).trimEnd() + '…');
const MITTE = new V(0, 0.96, -1.12),
  KLEIN = 0.00047,
  RAND = 1100,
  KREIS = 0.73,
  RAD = 2.55,
  HOCH = 2.09; // the little world, the circle around it, the places behind it
const HELL = [1.05, 0.72, 0.36],
  BLASS = [0.52, 0.44, 1.05],
  FERTIG = [0.24, 1.0, 0.56],
  ARBEIT = [0.3, 0.55, 1.15]; // warm = his own light and what is answered · pale violet = still open · green = done · blue = somebody works on it
// a few answers that are ready, for whoever would rather point than speak. Each is a sentence like one he could have said
const MUSTER = {
  world: ['Über den Wolken, im letzten Licht', 'Über dem Meer, in der Nacht', 'Zwischen Gewitterwolken, am Morgen'],
  do: ['Lichter sammeln, jedes wird ein Vogel', 'Einen Schwarm durch Ringe führen', 'Stürmen ausweichen, so lange es geht'],
  goal: ['60 Vögel fliegen mit mir', '150 Vögel fliegen mit mir', '300 Vögel fliegen mit mir'],
  danger: ['Nichts, ich will nur fliegen', 'Sturmzellen kosten mich Vögel', 'Jäger holen sich Vögel'],
  feel: ['Leicht und schnell', 'Schwer und ruhig', 'Wild und lebendig'],
};
const DAS = 'gather';

export async function baueSpielraum(maler, szene, { klang = null, halle = null, schrift = true } = {}) {
  const gruppe = new THREE.Group();
  gruppe.name = 'spielraum';
  gruppe.visible = false;
  szene.add(gruppe);
  const U = {
    time: { value: 40 },
    pixels: geteilt.pix,
    rauschBild,
    hin4: { value: new THREE.Matrix4() },
    kehr4: { value: new THREE.Matrix4() },
    tuerKehr: { value: new THREE.Matrix4() },
    tuerMass: { value: new THREE.Vector4(0.65, 2.36, 0.65, 0) },
    hell: { value: 0 },
  };
  let nr = 0;
  const still = (o) => {
    o.frustumCulled = false;
    o.raycast = () => {};
    o.renderOrder = 18.05 + nr++ * 0.005;
    /* right after the dark of the door, see halle.js: earlier, and the door stays black */ gruppe.add(o);
    return o;
  };
  const himmel = await baueHimmel(maler, gruppe, U, still),
    voegel = baueVoegel(U, still, mobil ? 220 : 600),
    F = baueFunkenfeld(U, still, mobil ? 9000 : 26000, 'welt'),
    N = baueFunkenfeld(U, still, mobil ? 4000 : 12000, 'nah'),
    stieb = baueStieben(),
    nahStieb = baueStieben(mobil ? 300 : 800),
    f = baueFlug(Math.random, mobil ? 220 : 600),
    schwingen = baueSchwingen(U, still);
  // a soft dark breath behind the words, so that they can be read in front of a white cloud. It has no edge and is no plate
  const schatten = [];
  const SCH = new THREE.PlaneGeometry(1, 1),
    schattenStoff = () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        toneMapped: false,
        uniforms: { da: { value: 0 } },
        vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:
          'varying vec2 u; uniform float da; void main(){ float a=exp(-dot(u,u)*2.6)*smoothstep(1.,.5,max(abs(u.x),abs(u.y)))*da; if(a<.004) discard; gl_FragColor=vec4(.012,.016,.045,a); }',
      });

  // ---- words: whoever wants to say something names it in this picture; what is not named any more fades away by itself
  const worte = new Map(),
    WARM = new THREE.Color('#fff6ea'),
    ZART = new THREE.Color('#d9d5e6'),
    _a = new V(),
    _b = new V(),
    _c = new V(),
    _n = new V(),
    M4 = new THREE.Matrix4(),
    lage = new THREE.Matrix4();
  let frei = [],
    grund = 0;
  const wort = (key, teile, ort, { da = 1, breit = 1, gross = 1, dunkel = grund, sofort = false } = {}) => {
    if (!schrift) return null;
    const art = breit > 1.5 ? 'b' : 's';
    let w = worte.get(key);
    if (!w) {
      const i = frei.findIndex((x) => x.art === art);
      if (i >= 0) w = frei.splice(i, 1)[0];
      else {
        if (worte.size + frei.length > 60) return null;
        const s = art === 'b' ? baueSchrift(szene, 2.3, 0.52, 430) : baueSchrift(szene, 0.92, 0.34, 560),
          m = new THREE.Mesh(SCH, schattenStoff());
        m.renderOrder = 18.9;
        m.frustumCulled = false;
        m.visible = false;
        m.raycast = () => {};
        szene.add(m);
        w = { s, art, schatten: m };
        schatten.push(w);
      }
      w.da = 0;
      w.alt = 0;
      w.key = '';
      worte.set(key, w);
    }
    const neu = JSON.stringify(teile);
    if (w.key !== neu) {
      if (w.da > 0.05 && w.key && !sofort) {
        w.soll = 0;
        w.jetzt = true;
        w.ort = w.ort ?? ort.clone();
        return w;
      }
      w.key = neu;
      w.s.schreibe(teile, breit);
      w.alt = 0;
    }
    w.soll = da;
    w.jetzt = true;
    w.ort = (w.ort ?? new V()).copy(ort);
    w.gross = gross;
    w.dunkel = dunkel;
    return w;
  };
  const zeigWorte = (dt, gast) => {
    for (const [k, w] of worte) {
      if (!w.jetzt) w.soll = 0;
      w.jetzt = false;
      w.alt += dt;
      w.da = zu(w.da, w.soll, dt, w.soll > w.da ? 4 : 7);
      const a = w.da * U.hell.value;
      w.s.u.tinte.value.copy(WARM);
      w.s.setz(a, clamp(w.alt * 2.2));
      const m = w.s.m;
      if (m.visible) {
        m.scale.setScalar(w.gross);
        m.position.copy(w.ort).applyMatrix4(U.hin4.value);
        m.lookAt(gast);
      }
      const q = w.schatten;
      q.visible = m.visible && w.dunkel > 0.02;
      if (q.visible) {
        q.position.copy(m.position);
        q.quaternion.copy(m.quaternion);
        q.scale.set((w.s.weite + 0.34) * w.gross * 1.25, (w.s.hoehe + 0.13) * w.gross * 1.9, 1);
        q.material.uniforms.da.value = a * w.dunkel;
      }
      if (w.soll === 0 && w.da < 0.01) {
        w.s.setz(0);
        q.visible = false;
        w.ort = null;
        worte.delete(k);
        frei.push(w);
      }
    }
  };

  // ---- what can be pointed at. Named anew for every picture as well. halten: one second = a decision, otherwise a short press
  let ziele = [],
    zielAlt = [];
  const nahe = new Map(),
    zeiger = {},
    puls = () => {};
  const punkt = (key, ort, tu, { halten = true, r = 0.1, wink = 0.075 } = {}) => {
    ziele.push({ key, ort: ort.clone(), tu, halten, r, wink });
    const n = nahe.get(key) ?? { an: 0, auf: 0 };
    nahe.set(key, n);
    return n;
  };
  const pruefeZeiger = (dt) => {
    zielAlt = ziele;
    ziele = [];
    for (const n of nahe.values()) n.soll = 0;
    for (const z of Object.values(zeiger)) {
      z.alt += dt;
      if (z.alt > 0.25) {
        z.key = null;
        continue;
      }
      let best = null,
        w = 9;
      for (const p of zielAlt) {
        const x = _c.subVectors(p.ort, z.ort).normalize().angleTo(z.richt);
        if (x < p.wink && x < w) {
          w = x;
          best = p;
        }
      }
      z.key = best?.key ?? null;
      if (best) {
        const n = nahe.get(best.key);
        if (n) n.soll = 1;
      }
      if (z.beginn) {
        z.haelt = best?.key ?? null;
        z.beginn = false;
        if (best) klang?.tipp?.();
      }
      if (!z.druck) z.haelt = null;
      else if (z.haelt && z.haelt === best?.key && best.halten) {
        const n = nahe.get(best.key);
        n.haelt = true;
        n.auf += dt;
        if (n.auf >= 1) {
          n.auf = 0;
          z.haelt = null;
          klang?.waehlt?.();
          z.gewaehlt = true;
          best.tu();
        }
      }
      if (z.kurz) {
        z.kurz = false;
        if (best && !best.halten) {
          klang?.waehlt?.();
          z.gewaehlt = true;
          best.tu();
        }
      }
    }
    for (const [k, n] of nahe) {
      n.an = zu(n.an, n.soll, dt, 12);
      if (!n.haelt) n.auf = Math.max(0, n.auf - dt * 2.5);
      n.haelt = false;
      if (!n.soll && n.an < 0.01 && !n.auf && !zielAlt.some((p) => p.key === k)) nahe.delete(k);
    }
  };
  // a ball of sparks for a thing that can be chosen, with the ring that fills while he holds
  const kugel = (o, r, farbe, an = 0, auf = 0, h = 1, samen = 0, n = 46) => {
    const t = U.time.value;
    n = Math.round(n * (mobil ? 0.6 : 1));
    N.put(o.x, o.y, o.z, farbe[0] * 0.3 * h * (1 + an), farbe[1] * 0.3 * h * (1 + an), farbe[2] * 0.3 * h * (1 + an), -r * 4.2);
    for (let i = 0; i < n; i++) {
      const w = fest(i + samen, 1) * TAU + t * (0.25 + 0.5 * fest(i, 2)) * (i & 1 ? 1 : -1),
        e = Math.acos(2 * fest(i + samen, 3) - 1),
        q = r * (0.35 + 0.65 * fest(i, 4)) * (1 + 0.22 * an + 0.06 * Math.sin(t * 1.4 + i));
      const a = h * (0.35 + 0.75 * fest(i, 6)) * (1 + 0.8 * an);
      N.put(
        o.x + Math.cos(w) * Math.sin(e) * q,
        o.y + Math.cos(e) * q,
        o.z + Math.sin(w) * Math.sin(e) * q,
        farbe[0] * a,
        farbe[1] * a,
        farbe[2] * a,
        0.0105 * (0.6 + 0.9 * fest(i, 5)),
      );
    }
    if (auf > 0.01) {
      _n.copy(auge).sub(o).normalize();
      const rx = new V(-_n.z, 0, _n.x).normalize(),
        up = new V().crossVectors(_n, rx).multiplyScalar(-1);
      for (let i = 0; i < 70 * auf; i++) {
        const w = Math.PI / 2 - (i / 70) * TAU,
          q = r * 1.55;
        _a.copy(o)
          .addScaledVector(rx, Math.cos(w) * q)
          .addScaledVector(up, Math.sin(w) * q);
        N.put(_a.x, _a.y, _a.z, 1.2 * h, 0.98 * h, 0.7 * h, 0.012);
      }
    }
  };

  // ---- the state of this game: what the server keeps (raeume/<id>/spiel.json) and what the visitor sees are the same thing
  const leer = () => ({
    v: 0,
    stage: 'concept',
    answers: {},
    game: GRUND(),
    rounds: [],
    now: 0,
    redo: [],
    advice: null,
    waits: null,
    done: false,
  });
  let D = leer(),
    weg = pruefeWeg(null),
    raumId = null,
    gesehen = 0 /* number of the last answer of the AI that was taken in */,
    sendeUhr = 0,
    wahl = null /* the place he has chosen himself */,
    letzte = null /* what was changed last, for "more" */,
    k = 0 /* 0 = concept, 1 = flying */,
    soll = 0,
    uhr = 0,
    meldung = null,
    meldeZeit = 0,
    zielZeit = -1,
    bruch = 0,
    messung = null,
    zeiten = [],
    zeigtHand = false,
    geladen = false,
    probeUhr = 0,
    zeigtRunde = 0,
    wartetRaum = 0,
    listeAn = false;
  const frueher = new Set(); /* what he said in the concept */
  const auge = new V(0, 1.6, 0),
    blickL = new V(0, 0, -1),
    kreisHell = [0, 0, 0],
    wuchs = { turm: 0, wetter: 0, vogel: 0 };
  const speicher = () => ({
      stage: D.stage,
      answers: D.answers,
      game: D.game,
      rounds: D.rounds.slice(-24),
      now: D.now,
      redo: D.redo,
      advice: D.advice,
      done: D.done,
      seen: gesehen,
    }),
    sichere = () => {
      D.v++;
      sendeUhr = 0.6;
    };
  const sende = () => {
    sendeUhr = 0;
    if (raumId && halle?.sende) Promise.resolve(halle.sende({ do: 'game', room: raumId, state: speicher() })).catch(() => {});
  };
  const sage = (gross, klein = '', sek = 5, farbe = null) => {
    meldung = { gross, klein, farbe };
    meldeZeit = sek;
  };
  // ---- one small line while he flies: what he wished for, and how far it is. 'geht' = on its way · 'arbeit' = the AI has it · 'fertig' = what has really changed · 'teils' · 'nein' = not possible yet · 'nichts'
  // what stands there as done is read from the game itself, never from the words of the AI
  let bitte = null,
    blickW = 0,
    folgt = false;
  const HALT = { fertig: 8, teils: 12, nein: 12, nichts: 9 },
    melde = (text, stand, was = '', nicht = '') => {
      bitte = { text, stand, was, nicht, t: 0 };
    };
  const standWort = (b) =>
    b.stand === 'geht'
      ? T('Wird übergeben …')
      : b.stand === 'arbeit'
        ? halle?.erreichbar === false
          ? T('Gerade hört keine KI zu')
          : T(b.t > 25 ? 'Die KI arbeitet noch daran' : 'Angekommen, die KI arbeitet daran')
        : b.stand === 'fertig'
          ? T('Fertig: {0}', b.was)
          : b.stand === 'teils'
            ? T('Geändert: {0}', b.was)
            : b.stand === 'nein'
              ? T('Geht noch nicht: {0}', b.nicht)
              : b.nicht || T('Daran hat sich nichts geändert');
  const pflege = (dt) => {
    if (!bitte) return;
    bitte.t += dt;
    const r = halle?.jetzt?.id === raumId ? halle.jetzt.game : null;
    if (bitte.stand === 'geht' && r?.asking) {
      bitte.stand = 'arbeit';
      bitte.t = 0;
    } else if (bitte.stand === 'arbeit' && r && !r.asking && (bitte.leer = (bitte.leer ?? 0) + dt) > 0.6) {
      D.waits = null;
      if (bitte.frage) bitte = null;
      else melde(bitte.text, 'nichts');
    } else if ((bitte.stand === 'geht' && bitte.t > 20) || bitte.t > 180) {
      D.waits = null;
      melde(bitte.text, 'nichts', '', T('Dazu kam keine Antwort'));
    }
    if (bitte && HALT[bitte.stand] && bitte.t > HALT[bitte.stand]) bitte = null;
  };
  const beantwortet = (id) => !!D.answers[id]?.text,
    offene = () => weg.places.filter((p) => !beantwortet(p.id) || D.redo.includes(p.id)),
    jetztOrt = () => (wahl && weg.places.find((p) => p.id === wahl)) || offene()[0] || null,
    genug = () => {
      const p = weg.places;
      return beantwortet(p[0].id) && beantwortet(p[1].id);
    };
  const lade = (r) => {
    raumId = r?.id ?? null;
    weg = pruefeWeg(r?.way);
    D = leer();
    gesehen = 0;
    wahl = letzte = messung = null;
    k = soll = 0;
    const g = r?.game;
    if (g) {
      D.answers = {};
      for (const p of weg.places) if (g.answers?.[p.id]?.text) D.answers[p.id] = { text: String(g.answers[p.id].text) };
      D.game = pruefeSpiel(g.game);
      D.rounds = (Array.isArray(g.rounds) ? g.rounds : []).map((x, i) => ({
        nr: x.nr ?? i + 1,
        text: String(x.text ?? ''),
        level: x.level ?? 1,
        ms: x.ms ?? null,
        game: pruefeSpiel(x.game),
      }));
      D.now = g.now ?? D.rounds.length;
      D.redo = (g.redo ?? []).filter((id) => weg.places.some((p) => p.id === id));
      D.done = !!g.done;
      gesehen = g.seen ?? 0;
    }
    kette();
  };
  // a round: the game after a sentence. Every one of them can be flown again
  const runde = (text, level, ms = null) => {
    D.rounds = D.rounds.slice(0, 60);
    const n = (D.rounds.at(-1)?.nr ?? 0) + 1;
    D.rounds.push({ nr: n, text: kuerze(text, 90), level, ms, game: pruefeSpiel(D.game) });
    if (D.rounds.length > 24) D.rounds.shift();
    D.now = n;
    D.done = false;
    zeigtRunde = 6;
    sichere();
    return D.rounds.at(-1);
  };
  const geheZu = (n) => {
    const r = D.rounds.find((r) => r.nr === n);
    if (!r) return false;
    D.game = pruefeSpiel(r.game);
    D.now = n;
    letzte = null;
    sage(r.nr === 1 ? T('Der erste Flug') : T('Wieder wie in Runde {0}', r.nr), r.text ? '„' + kuerze(r.text, 60) + '“' : '', 4);
    zeigtRunde = 6;
    klang?.ton?.(62, 0.14);
    klang?.ton?.(57, 0.12, 0, 0.12);
    sichere();
    return true;
  };
  const zurueck = () => {
    const i = D.rounds.findIndex((r) => r.nr === D.now);
    if (i > 0) return geheZu(D.rounds[i - 1].nr);
    sage(T('Davor war noch nichts'), '', 3);
    return false;
  };

  const hoertKi = () => !!(halle?.daten?.hoert || halle?.jetzt?.agents?.some((a) => a.docked)); // somebody who can think is listening
  // ---- the concept
  const nimmAntwort = (id, text, { leise = false } = {}) => {
    const p = weg.places.find((p) => p.id === id);
    if (!p) return;
    D.answers[id] = { text: kuerze(String(text).trim(), 160) };
    D.redo = D.redo.filter((x) => x !== id);
    if (wahl === id) wahl = null;
    const vor = D.game;
    D.game = D.rounds.length ? ausAntworten({ [id]: D.answers[id] }, vor) : ausAntworten(D.answers);
    const o = ortVon(id);
    nahStieb.los(o.x, o.y, o.z, 90, { weit: 1.1, gross: 0.014, farbe: HELL });
    if (!leise) {
      [57, 64, 69].forEach((m, i) => klang?.ton?.(m + weg.places.indexOf(p) * 2, 0.16, o.x / 4, i * 0.09));
    }
    D.stage = 'concept';
    sichere();
  };
  const ortVon = (id) => {
    const i = Math.max(
        0,
        weg.places.findIndex((p) => p.id === id),
      ),
      n = weg.places.length,
      w = (n > 1 ? lerp(-62, 62, i / (n - 1)) : 0) * W_;
    return new V(Math.sin(w) * RAD, HOCH - 0.16 * Math.abs(Math.sin(w)), -Math.cos(w) * RAD);
  };
  const imKonzept = (text) => {
    frueher.add(text);
    const o = jetztOrt(),
      b = befehl(text);
    if (b === 'fly' || (b === 'good' && !o)) {
      fliege();
      return true;
    }
    if (b === 'skip') {
      if (o) {
        if (beantwortet(o.id)) {
          D.redo = D.redo.filter((x) => x !== o.id);
          wahl = null;
        } else {
          D.answers[o.id] = { text: T('Entscheide du') };
          wahl = null;
        }
        sichere();
        klang?.waehlt?.();
      }
      return true;
    }
    if (b === 'undo' && D.rounds.length) return zurueck();
    if (!o) {
      // everything is answered: a further sentence belongs to the place it speaks about
      const h = spricht(text)[0];
      if (h && D.answers[h]) {
        nimmAntwort(h, D.answers[h].text + '. ' + text);
        return false;
      }
      return false;
    }
    nimmAntwort(o.id, text);
    if (text.split(/\s+/).length > 7)
      for (const id of spricht(text))
        if (id !== o.id && weg.places.some((p) => p.id === id) && !beantwortet(id)) nimmAntwort(id, text, { leise: true });
    return false;
  }; // false: the AI hears it as well and may add to it

  // ---- taking off and coming back
  const takt = { t: 0, n: 0, zu: 0, weg: false };
  const fliege = () => {
    if (soll === 1) return;
    if (!genug()) {
      sage(T('Noch zwei Antworten bis zum ersten Flug'), T('Welt, und was du dort tust'), 5);
      return;
    }
    if (probe(D.game)) D.game.rules = [];
    if (!D.rounds.length) runde(T('Der erste Flug'), 0);
    else if (JSON.stringify({ ...D.rounds.find((r) => r.nr === D.now)?.game, v: 0 }) !== JSON.stringify({ ...D.game, v: 0 }))
      runde(T('Neues Konzept'), 0);
    D.stage = 'fly';
    D.advice = null;
    D.redo = [];
    wahl = null;
    soll = 1;
    f.beginne(D.game, { schwarm: 12 });
    zielZeit = -1;
    zeigtRunde = 0;
    stieb.leer();
    [45, 57, 64, 69, 76].forEach((m, i) => klang?.ton?.(m, 0.22, (i - 2) * 0.2, i * 0.22));
    himmel.lade();
    sichere();
  };
  const insKonzept = (orte = null) => {
    if (soll === 0) return;
    soll = 0;
    meldung = bitte = null;
    D.waits = null;
    listeAn = false;
    D.stage = 'concept';
    D.advice = null;
    if (orte) D.redo = [...new Set([...D.redo, ...orte])];
    [69, 64, 57, 52].forEach((m, i) => klang?.ton?.(m, 0.16, 0, i * 0.2));
    sichere();
  };
  const gut = () => {
    D.done = true;
    D.stage = 'done';
    f.form = 'spiral';
    f.formBis = f.zeit + 9;
    klang?.fertig?.();
    [57, 64, 69, 76, 81].forEach((m, i) => klang?.ton?.(m, 0.24, (i - 2) * 0.22, 0.2 + i * 0.15));
    sage(
      T('Dein Spiel steht'),
      D.rounds.length > 1
        ? T('{0} Runden, und jede kannst du wieder fliegen', D.rounds.length)
        : T('Du kannst es jederzeit weiter verändern'),
      8,
      FERTIG,
    );
    zielZeit = -1;
    sichere();
  };

  // ---- a sentence while he flies. What can be done at once is done at once, in this very call
  const LEVEL = ['', 'Sofort geändert', 'Baustein eingesetzt', 'Neue Regel eingesetzt'];
  const tagTeil = (h) => (h < 5 || h >= 21 ? 'Nacht' : h < 9 ? 'Morgen' : h < 16.5 ? 'Tag' : 'Abend'),
    sagtWas = (u) =>
      u
        .slice(0, 4)
        .map((x) =>
          x.key === 'hour'
            ? T(tagTeil(D.game.hour))
            : x.rule
              ? x.name
              : x.block
                ? x.n
                  ? T(x.name) + ' ' + x.n
                  : T('ohne {0}', T(x.name))
                : x.to !== undefined
                  ? T({ floor: 'Untergrund', verb: 'Was du tust', steer: 'Lenkung' }[x.key] ?? x.name)
                  : T(x.name) + (x.up ? ' ↑' : ' ↓'),
        )
        .filter(Boolean)
        .join('   ');
  const setze = (d, text, level, t0) => {
    const vor = D.game,
      neu = wende(vor, d),
      fehler = neu.rules.length ? probe(neu) : null;
    if (fehler) {
      melde(text, 'nein', '', T('Die neue Regel passt noch nicht ins Spiel'));
      return false;
    }
    const u = unterschied(vor, neu);
    if (!u.length) return false;
    D.game = neu;
    const r = runde(text, level);
    messung = { r, t0 };
    melde(text, d.cannot ? 'teils' : 'fertig', sagtWas(u), d.cannot ?? '');
    [64, 69, 76].slice(0, level).forEach((m, i) => klang?.ton?.(m, 0.16, 0.2, i * 0.1));
    return true;
  };
  const imFlug = (text, t0) => {
    const b = befehl(text);
    if (D.advice && (b === 'concept' || b === 'stay')) {
      entscheide(b === 'concept');
      return true;
    }
    if (b === 'undo') {
      zurueck();
      return true;
    }
    if (b === 'dive') {
      taucht = 2.6;
      return true;
    }
    if (b === 'concept') {
      insKonzept();
      return true;
    }
    if (b === 'good') {
      gut();
      return true;
    }
    if (b === 'again') {
      f.beginne(D.game, { schwarm: 12 });
      zielZeit = -1;
      return true;
    }
    if (b === 'stay' || b === 'fly' || b === 'skip') {
      zielZeit = -1;
      return true;
    }
    if (istFrage(text)) {
      if (hoertKi()) {
        melde(text, 'geht');
        bitte.frage = true;
      }
      return false;
    }
    const h = b === 'more' && letzte ? hoere(D.game, letzte) : hoere(D.game, text);
    if (h.same) {
      melde(text, 'nichts', '', T('Das ist schon so, weiter geht es nicht'));
      return true;
    }
    if (h.level === 0) {
      const w = waege(weg, D.answers, h, zeiten);
      if (w?.back) {
        D.advice = { text: kuerze(text, 160), places: w.places, also: w.also, can: w.can, deep: h.deep };
        klang?.ton?.(52, 0.2);
        klang?.ton?.(59, 0.16, 0, 0.18);
        sichere();
        return true;
      }
      const d = { set: { ...h.set }, blocks: h.blocks };
      for (const x of h.deep) d.set[x.key] = x.to;
      return setze(d, text, 2, t0);
    }
    if (h.level === 1 || h.level === 2) {
      if (b !== 'more') letzte = text;
      return setze({ set: h.set, blocks: h.blocks }, text, h.level, t0);
    }
    if (!hoertKi()) {
      sage(T('Dafür braucht es die KI'), T('Gerade hört keine zu. Werte und Bausteine gehen auch so.'), 6);
      return true;
    }
    D.waits = { text, t0 };
    melde(text, 'geht');
    return false;
  };
  const entscheide = (zurueckZumKonzept) => {
    const a = D.advice;
    if (!a) return;
    D.advice = null;
    if (zurueckZumKonzept) {
      for (const id of a.places) {
        D.answers[id] = { text: a.text };
      }
      if (a.can) {
        const d = { set: {} };
        for (const x of a.deep) d.set[x.key] = x.to;
        D.game = wende(D.game, d);
        if (D.game.verb === 'lead' && !D.game.blocks.rings) D.game = wende(D.game, { blocks: { rings: 8 } });
      }
      insKonzept(a.also);
      wahl = a.can ? null : a.places[0];
    } else if (a.can) {
      const d = { set: {}, blocks: {} };
      for (const x of a.deep) d.set[x.key] = x.to;
      if (d.set.verb === 'lead') d.blocks.rings = 8;
      setze(d, a.text, 2, performance.now());
    } else sichere();
  };
  // what the AI has thought of: it goes into the game that is running, he does not have to land for it
  const vonDerKI = (r) => {
    if (!r || !(r.nr > gesehen)) return;
    gesehen = r.nr;
    const meins = D.waits && (!r.for || kuerze(r.for, 120) === kuerze(D.waits.text, 120)) ? D.waits : null,
      t0 = meins?.t0 ?? performance.now(),
      text = meins?.text ?? r.for ?? r.say ?? '';
    if (meins) D.waits = null;
    if (k > 0.5 && !meins && [...frueher].some((x) => kuerze(x, 120) === kuerze(r.for ?? '', 120))) {
      /* the AI was still thinking about the concept when he took off: it goes into the game quietly, and is no round of its own */ const vor =
          D.game,
        neu = wende(vor, r),
        u = unterschied(vor, neu);
      if (!u.length || probe(neu)) return;
      D.game = neu;
      const j = D.rounds.find((x) => x.nr === D.now);
      if (j) j.game = pruefeSpiel(neu);
      sage(T('Aus deinem Konzept kam noch etwas dazu'), sagtWas(u), 4.5);
      sichere();
    } else if (k > 0.5) {
      if (r.advice) {
        bitte = null;
        const orte = (r.advice.places ?? []).filter((id) => weg.places.some((p) => p.id === id));
        if (orte.length) {
          const auch = new Set();
          for (const id of orte)
            for (const t of weg.places.find((p) => p.id === id).touches) if (!orte.includes(t) && beantwortet(t)) auch.add(t);
          D.advice = {
            text: kuerze(text, 160),
            places: orte,
            also: [...auch],
            can: false,
            why: kuerze(String(r.advice.why ?? ''), 140),
            deep: [],
          };
        }
      } else if (setze(r, text, r.rules?.length ? 3 : Object.keys(r.blocks ?? {}).length ? 2 : 1, t0)) zeiten.push(performance.now() - t0);
      else if (r.cannot) melde(text, 'nein', '', r.cannot);
      else if (r.say) sage(kuerze(r.say, 60), '', 5);
    } else {
      D.game = wende(D.game, r);
      if (probe(D.game)) D.game.rules = [];
      for (const [id, a] of Object.entries(r.answers ?? {}))
        if (!beantwortet(id) && weg.places.some((p) => p.id === id)) D.answers[id] = { text: kuerze(String(a.text ?? a), 160) };
      sichere();
    }
  };

  // ---- the three small games at "what you do": each can be played right there with the light that follows his pointing
  const demos = {
      gather: { l: Array.from({ length: 7 }, (_, i) => ({ w: (i / 7) * TAU, r: 0.05 + 0.07 * fest(i, 1), a: 1 })), n: 0 },
      lead: { q: 0 },
      dodge: { l: Array.from({ length: 9 }, (_, i) => ({ x: fest(i, 2) * 2 - 1, y: fest(i, 3) * 2 - 1, v: 0.1 + 0.1 * fest(i, 4) })) },
    },
    hand = new V();
  const demo = (art, o, h, dt, an) => {
    const t = U.time.value,
      R = 0.125,
      d = demos[art]; // hand: where his ray meets this little world, otherwise the light plays by itself
    const z = Object.values(zeiger).find((z) => z.alt < 0.2 && z.key === 'm-' + art);
    if (z) {
      const w = _a.subVectors(o, z.ort).dot(z.richt);
      hand.copy(z.ort).addScaledVector(z.richt, w).sub(o);
      if (hand.length() > R) hand.setLength(R);
    } else hand.set(Math.sin(t * 0.9) * 0.08, Math.sin(t * 1.3 + 1) * 0.06, 0);
    d.p ??= new V();
    d.p.lerp(hand, 1 - Math.exp(-dt * 7));
    const p = d.p,
      heb = 0.8 + 0.5 * an;
    for (let i = 0; i < 60; i++) {
      const w = (i / 60) * TAU + t * 0.1;
      N.put(o.x + Math.cos(w) * R * 1.12, o.y + Math.sin(w) * R * 1.12, o.z, 0.3 * h * heb, 0.26 * h * heb, 0.52 * h * heb, 0.007);
    }
    N.put(o.x + p.x, o.y + p.y, o.z + p.z, 1.5 * h, 1.2 * h, 0.8 * h, 0.03);
    N.put(o.x + p.x, o.y + p.y, o.z + p.z, 0.5 * h, 0.34 * h, 0.16 * h, -0.09);
    if (art === 'gather') {
      for (const l of d.l) {
        l.a = Math.min(1, l.a + dt * 0.5);
        const x = Math.cos(l.w + t * 0.2) * l.r,
          y = Math.sin(l.w + t * 0.2) * l.r;
        if (l.a > 0.7 && Math.hypot(x - p.x, y - p.y) < 0.022) {
          l.a = -0.6;
          d.n = Math.min(26, d.n + 3);
        }
        if (l.a > 0) N.put(o.x + x, o.y + y, o.z, 1.1 * l.a * h, 0.72 * l.a * h, 0.3 * l.a * h, 0.016);
      }
      d.n = Math.max(3, d.n - dt * 0.8);
      for (let i = 0; i < d.n; i++) {
        const w = t * (2 + fest(i, 1)) + i * 2.4,
          r = 0.018 + 0.022 * fest(i, 2);
        N.put(
          o.x + p.x + Math.cos(w) * r,
          o.y + p.y + Math.sin(w * 1.3) * r * 0.7,
          o.z + p.z + Math.sin(w) * r,
          0.95 * h,
          0.85 * h,
          0.7 * h,
          0.0065,
        );
      }
    } else if (art === 'lead') {
      d.q = (d.q + dt * 0.35) % 1;
      for (let r = 0; r < 3; r++) {
        const q = (d.q + r / 3) % 1,
          g = 0.02 + 0.07 * q,
          cx = Math.sin(r * 2 + Math.floor(t * 0.35 + r / 3)) * 0.05 * q,
          a = Math.sin(q * Math.PI) * h;
        for (let i = 0; i < 26; i++) {
          const w = (i / 26) * TAU;
          N.put(o.x + cx + Math.cos(w) * g, o.y + Math.sin(w) * g, o.z + (q - 0.5) * 0.1, 0.5 * a, 0.7 * a, 1.2 * a, 0.0075);
        }
      }
      for (let i = 0; i < 22; i++) {
        const s = 0.004 * i,
          w = t * 3 + i;
        N.put(
          o.x + p.x + Math.cos(w) * 0.012 - p.x * s * 4,
          o.y + p.y + Math.sin(w * 1.2) * 0.012 - p.y * s * 4,
          o.z + s * 1.5,
          0.95 * h,
          0.85 * h,
          0.7 * h,
          0.0065,
        );
      }
    } else
      for (const l of d.l) {
        l.y -= l.v * dt * 6;
        if (l.y < -1) {
          l.y = 1;
          l.x = Math.random() * 2 - 1;
        }
        const x = l.x * R * 0.85,
          y = l.y * R;
        if (x * x + y * y > R * R) continue;
        const nah = smooth(0.05, 0.02, Math.hypot(x - p.x, y - p.y));
        for (let i = 0; i < 6; i++)
          N.put(o.x + x + (fest(i, 5) - 0.5) * 0.022, o.y + y + (fest(i, 6) - 0.5) * 0.018, o.z, 0.55 * h, 0.3 * h, 1.1 * h, 0.009);
        if (nah > 0.4) N.put(o.x + p.x, o.y + p.y, o.z, 0.8 * h, 0.5 * h, 1.2 * h, -0.12 * nah);
      }
  };

  // ---- the room of the concept
  const konzept = (dt, h) => {
    if (h < 0.01) return;
    const t = U.time.value,
      g = D.game,
      o = jetztOrt(),
      an = clamp(uhr / 2.5);
    // the circle: three stations, and a light that keeps running from one to the next. That is the gameplay loop
    const hatDo = beantwortet(weg.places[1].id),
      K = VERBEN[g.verb].kreis,
      heb = hatDo ? 1 : 0.42,
      lauf = t * 0.55,
      y0 = MITTE.y + 0.02;
    const ort = (w, r = KREIS) => _b.set(MITTE.x + Math.sin(w) * r, y0 + Math.cos(w) * -0.0, MITTE.z + Math.cos(w) * r);
    for (let i = 0; i < 260 * (mobil ? 0.5 : 1); i++) {
      const n = 260 * (mobil ? 0.5 : 1),
        w = (i / n) * TAU,
        dl = (((lauf - w) % TAU) + TAU) % TAU,
        s = Math.exp(-dl * 2.4),
        q = ort(w, KREIS + (fest(i, 1) - 0.5) * 0.022),
        a = h * an * heb * (0.26 + 0.25 * fest(i, 2) + 1.5 * s);
      const c = hatDo ? HELL : BLASS;
      N.put(q.x, q.y + (fest(i, 3) - 0.5) * 0.016, q.z, c[0] * a, c[1] * a, c[2] * a, 0.0085 * (0.7 + 0.7 * fest(i, 4) + s));
    }
    {
      const q = ort(lauf);
      N.put(q.x, q.y, q.z, 1.5 * h * heb, 1.15 * h * heb, 0.7 * h * heb, 0.034);
      N.put(q.x, q.y, q.z, 0.5 * h * heb, 0.34 * h * heb, 0.16 * h * heb, -0.17);
    }
    for (let i = 0; i < 3; i++) {
      const w = (i - 1) * 1.02 * 1,
        dl = (((lauf - w) % TAU) + TAU) % TAU;
      kreisHell[i] = Math.max(Math.exp(-dl * 1.6), kreisHell[i] - dt * 2);
      const q = ort(w).clone();
      kugel(q, 0.035, hatDo ? HELL : BLASS, kreisHell[i], 0, h * an * heb, i * 40, 22);
      if (hatDo)
        wort('kreis' + i, [{ text: T(K[i]), h: 0.046, dick: 500 }], _a.set(q.x * 1.0, q.y - 0.085, q.z + 0.03), {
          da: h * an * (0.72 + 0.28 * kreisHell[i]),
          gross: 0.82,
          dunkel: 0.5,
        });
    }
    // the flock that comes out of the loop: it grows with every time the light has gone round
    wuchs.vogel = zu(wuchs.vogel, hatDo ? 1 : 0, dt, 0.8);
    if (wuchs.vogel > 0.02)
      for (let i = 0; i < 46; i++) {
        const w = t * (0.5 + 0.4 * fest(i, 1)) + i * 1.7,
          r = 0.16 + 0.16 * fest(i, 2),
          a = h * wuchs.vogel * smooth(0, 0.3, (t * 0.09 + fest(i, 7)) % 1) * smooth(1, 0.8, (t * 0.09 + fest(i, 7)) % 1);
        const x = MITTE.x + Math.cos(w) * r,
          z = MITTE.z + Math.sin(w) * r * 0.9,
          y = MITTE.y + 0.17 + 0.1 * fest(i, 3) + 0.03 * Math.sin(t + i),
          fl = Math.sin(t * 9 + i * 2) * 0.004;
        N.put(x, y, z, 1.0 * a, 0.84 * a, 0.6 * a, 0.0085);
        N.put(x + Math.sin(w) * 0.007, y + fl, z - Math.cos(w) * 0.007, 0.7 * a, 0.56 * a, 0.36 * a, 0.006);
        N.put(x - Math.sin(w) * 0.007, y + fl, z + Math.cos(w) * 0.007, 0.7 * a, 0.56 * a, 0.36 * a, 0.006);
      }
    // before the world has an answer there is only mist, waiting to become something
    if (!himmel.fertig || wuchs.turm < 0.98)
      for (let i = 0; i < 260; i++) {
        const r = 0.52 * Math.sqrt(fest(i, 1)),
          w = fest(i, 2) * TAU + t * 0.06 * (1.2 - r),
          a = h * (1 - wuchs.turm) * (0.22 + 0.3 * fest(i, 3));
        N.put(
          MITTE.x + Math.cos(w) * r,
          MITTE.y + 0.03 * Math.sin(t * 0.6 + i) + 0.02,
          MITTE.z + Math.sin(w) * r,
          0.45 * a,
          0.5 * a,
          1.0 * a,
          0.012 + 0.02 * fest(i, 4),
        );
      }
    // the places
    for (const [i, p] of weg.places.entries()) {
      const q = ortVon(p.id),
        da = beantwortet(p.id),
        nochmal = D.redo.includes(p.id),
        dran = o?.id === p.id,
        auf = clamp(uhr * 1.1 - 0.5 - i * 0.22),
        n = punkt(
          'p-' + p.id,
          q,
          () => {
            wahl = p.id;
          },
          { halten: false, wink: 0.085 },
        ),
        farbe = da && !nochmal ? HELL : BLASS,
        r = dran ? 0.125 : 0.095;
      kugel(
        q,
        r * (1 + 0.05 * Math.sin(t * 1.3 + i)),
        farbe,
        Math.max(n.an, dran ? 0.55 : 0),
        0,
        h * auf * (da || dran ? 1 : 0.75),
        i * 60,
        da ? 90 : 60,
      );
      if (dran)
        for (let j = 0; j < 80; j++) {
          const w = (j / 80) * TAU - t * 0.3;
          _n.copy(auge).sub(q).setY(0).normalize();
          N.put(
            q.x - _n.z * Math.cos(w) * 0.19,
            q.y + Math.sin(w) * 0.19,
            q.z + _n.x * Math.cos(w) * 0.19,
            0.5 * h * auf,
            0.44 * h * auf,
            1.0 * h * auf,
            0.008,
          );
        }
      wort(
        't-' + p.id,
        [
          { text: T(p.title), h: 0.092, dick: 600 },
          ...(da ? [{ text: kuerze(D.answers[p.id].text, 62), h: 0.066, zart: nochmal ? 0.6 : 0.85, luft: 0.012 }] : []),
        ],
        _a.set(q.x, q.y - (da ? 0.3 : 0.25), q.z),
        { da: h * auf * (dran || da || n.an > 0.3 ? 1 : 0.62), gross: 1.05, dunkel: 0 },
      );
      // lines from a place to those that rest on it, when it is to be changed: that is the reason in the picture
      if (D.redo.length && !D.redo.includes(p.id))
        for (const z of p.touches)
          if (D.redo.includes(z)) {
            const e = ortVon(z);
            for (let j = 0; j < 34; j++) {
              const x = j / 34,
                l = (x + t * 0.25) % 1,
                b = Math.sin(l * Math.PI) * 0.22;
              _a.lerpVectors(q, e, l);
              N.put(_a.x, _a.y + b, _a.z, 0.5 * h, 0.42 * h, 0.95 * h, 0.009);
            }
          }
    }
    // the question, and beside it answers for whoever would rather point
    const mitte = _c.set(0, 1.51, -2.05).clone(),
      warte =
        maler.xr.isPresenting || Object.keys(D.answers).length || D.rounds.length
          ? 1.4
          : 8; /* at the screen the core first says there which keys do what */
    if (o) {
      const re = D.redo.includes(o.id) && beantwortet(o.id);
      wort(
        'frage',
        re
          ? [
              { text: T('Passt das noch?'), h: 0.12, dick: 500 },
              { text: kuerze(D.answers[o.id].text, 80), h: 0.078, zart: 0.8, luft: 0.012 },
            ]
          : [
              { text: T(o.ask), h: 0.115, dick: 500 },
              {
                text: T(
                  uhr < 14 && !D.rounds.length && !Object.keys(D.answers).length
                    ? 'Sag es einfach, oder zeig auf eine Antwort und halte sie'
                    : '',
                ),
                h: 0.072,
                zart: 0.75,
                luft: 0.014,
              },
            ],
        mitte,
        { da: h * an, breit: 2.2, dunkel: 0 },
      );
      if (re) {
        const q = new V(0, 1.24, -1.62),
          n = punkt('passt', q, () => {
            D.redo = D.redo.filter((x) => x !== o.id);
            wahl = null;
            sichere();
          });
        kugel(q, 0.05, HELL, n.an, n.auf, h, 300);
        wort('passt', [{ text: T('Passt noch'), h: 0.062, dick: 500 }], _a.set(q.x, q.y - 0.115, q.z), { da: h });
      } else {
        const M = MUSTER[o.id] ?? [];
        M.forEach((m, i) => {
          const q = new V((i - 1) * 0.54, 1.3 + 0.015 * Math.abs(i - 1), -1.62 + 0.1 * Math.abs(i - 1)),
            art = o.id === 'do' ? ['gather', 'lead', 'dodge'][i] : null,
            key = art ? 'm-' + art : 'm-' + o.id + i,
            n = punkt(key, q, () => imKonzept(T(m)), { wink: 0.1 }),
            a = h * clamp(uhr - warte - i * 0.25);
          if (art) {
            demo(art, q, a, dt, n.an);
            if (n.auf > 0.01) kugel(q, 0.09, HELL, n.an, n.auf, a * 0.3, i);
          } else kugel(q, 0.055, [HELL, BLASS, ARBEIT][i] ? [0.75, 0.66, 0.8] : HELL, n.an, n.auf, a, 400 + i * 50 + o.id.length * 7);
          wort(key, [{ text: T(m), h: 0.05, zart: n.an > 0.3 ? 1 : 0.85 }], _a.set(q.x, q.y - (art ? 0.195 : 0.125), q.z), {
            da: a,
            breit: 0.5,
            dunkel: 0.6,
          });
        });
      }
    } else if (soll === 0)
      wort(
        'frage',
        [
          { text: T(D.rounds.length ? 'Das Konzept steht wieder' : 'Das Konzept steht'), h: 0.115, dick: 500 },
          { text: T('Sag „Losfliegen“, oder zeig auf deine Welt und halte sie'), h: 0.072, zart: 0.8, luft: 0.014 },
        ],
        mitte,
        { da: h, breit: 2.2, dunkel: 0 },
      );
    // the way into the game: the little world itself. He points at it and holds, or says it, or presses the button
    if (genug() && soll === 0) {
      const q = MITTE.clone();
      q.y += 0.05;
      const n = punkt('los', q, fliege, { wink: 0.17 });
      if (n.auf > 0.01) kugel(q, 0.3, HELL, 0, n.auf, 0.5, 7, 10);
      const ruft = !o || uhr > 3;
      wort(
        'los',
        [
          { text: D.rounds.length ? T('Weiterfliegen') : T('Losfliegen'), h: 0.064, dick: 600 },
          { text: T(zeigtHand ? 'Auf die Welt zeigen und kneifen' : 'Auf die Welt zeigen und halten'), h: 0.042, zart: 0.75 },
        ],
        _a.set(0, MITTE.y - 0.2, MITTE.z + 0.5),
        { da: h * (ruft ? 1 : 0) * (0.7 + 0.3 * n.an), gross: 0.9, dunkel: 0.5 },
      );
      for (let i = 0; i < 90; i++) {
        const x = (t * 0.1 + fest(i, 1)) % 1,
          w = fest(i, 2) * TAU + x * 2,
          r = 0.55 * (1 - 0.4 * x),
          a = h * Math.sin(x * Math.PI) * (0.25 + 0.7 * n.an) * (o ? 0.5 : 1);
        N.put(
          MITTE.x + Math.cos(w) * r,
          MITTE.y - 0.05 + x * 0.36,
          MITTE.z + Math.sin(w) * r,
          HELL[0] * a,
          HELL[1] * a,
          HELL[2] * a,
          0.008,
        );
      }
    }
  };

  // the line goes along with his eyes, slowly and only when he has really turned away, low enough to leave the flight free
  const zeile = (dt, h) => {
    const w = Math.atan2(blickL.x, -blickL.z),
      ab = Math.atan2(Math.sin(w - blickW), Math.cos(w - blickW));
    if (Math.abs(ab) > 0.38) folgt = true;
    else if (Math.abs(ab) < 0.05) folgt = false;
    if (!bitte || bitte.t < 0.05) blickW = bitte && bitte.t < 0.05 && !bitte.steht ? w : blickW;
    if (bitte) bitte.steht = true;
    if (folgt) blickW += ab * (1 - Math.exp(-dt * 3.5));
    if (!bitte || D.advice || zielZeit >= 0) return;
    const q = new V(auge.x + Math.sin(blickW) * 1.7, auge.y - 0.43, auge.z - Math.cos(blickW) * 1.7),
      o = wort(
        'stand',
        [
          { text: '„' + kuerze(bitte.text, 44) + '“', h: 0.048, zart: 0.9 },
          { text: standWort(bitte), h: 0.06, dick: 600, luft: 0.01 },
          ...(bitte.stand === 'teils' ? [{ text: T('Geht noch nicht: {0}', bitte.nicht), h: 0.06, dick: 600, luft: 0.006 }] : []),
        ],
        q,
        { da: h, breit: 1.9, dunkel: 0.7 },
      ),
      lauft = bitte.stand === 'geht' || bitte.stand === 'arbeit',
      c = lauft ? ARBEIT : bitte.stand === 'fertig' ? FERTIG : bitte.stand === 'nichts' ? BLASS : [1.15, 0.52, 0.2],
      x = (o?.s.weite ?? 0.8) / 2 + 0.075,
      p = q.clone();
    p.x -= Math.cos(blickW) * x;
    p.z -= Math.sin(blickW) * x;
    kugel(p, 0.024, c, lauft ? 0.5 + 0.5 * Math.sin(U.time.value * 4) : 0.2, 0, h, 77, 26);
    if (lauft)
      for (let i = 0; i < 26; i++) {
        const a = U.time.value * 3.2 - i * 0.16,
          r = 0.045;
        N.put(
          p.x + Math.cos(blickW) * Math.cos(a) * r,
          p.y + Math.sin(a) * r,
          p.z + Math.sin(blickW) * Math.cos(a) * r,
          c[0] * h * (1 - i / 26),
          c[1] * h * (1 - i / 26),
          c[2] * h * (1 - i / 26),
          0.008,
        );
      }
  };

  // ---- what stands beside him while he flies: little, and at the edge
  let zahlAlt = 0,
    zahlZeit = 0;
  const flugWorte = (dt, h) => {
    if (h < 0.01) return;
    const n = f.zahl,
      g = D.game;
    if (n !== zahlAlt) {
      zahlAlt = n;
      zahlZeit = 3.2;
    }
    zahlZeit -= dt;
    const Z = _c.set(0, 0.98, -1.75).clone();
    if (!D.advice && zielZeit < 0)
      wort(
        'zahl',
        [{ text: D.done || f.geschafft ? T('{0} Vögel', n) : T('{0} von {1} Vögeln', n, Math.round(g.goal)), h: 0.062, dick: 500 }],
        Z,
        { da: h * clamp(zahlZeit) * 0.95, sofort: true },
      );
    // on the left what he can do, on the right the rounds: only seen by whoever looks there
    const rechts = smooth(0.42, 0.75, blickL.x),
      zeig = listeAn ? 1 : 0;
    if (D.rounds.length > 1 && !listeAn && rechts > 0.02) {
      const q = new V(Math.sin(58 * W_) * 1.75, 1.16, -Math.cos(58 * W_) * 1.75),
        n = punkt(
          'runden',
          q,
          () => {
            listeAn = true;
          },
          { halten: false, wink: 0.06 },
        );
      kugel(q, 0.026, HELL, n.an, 0, h * rechts, 5, 20);
      wort('runden', [{ text: T('{0} Runden', D.rounds.length), h: 0.046, zart: 0.85 }], _a.set(q.x, q.y - 0.085, q.z), {
        da: h * rechts,
        sofort: true,
      });
    }
    if (D.rounds.length && zeig > 0.02) {
      const l = D.rounds.slice(-6),
        w0 = 32 * W_;
      l.forEach((r, i) => {
        const q = new V(Math.sin(w0) * 1.75, 1.02 + (l.length - 1 - i) * -0.0 + i * 0.135, -Math.cos(w0) * 1.75),
          da = r.nr === D.now,
          n = !da ? punkt('r-' + r.nr, q, () => geheZu(r.nr), { halten: false, wink: 0.05 }) : { an: 0, auf: 0 };
        kugel(q, 0.022, da ? HELL : [0.6, 0.58, 0.7], n.an, 0, h * zeig, r.nr * 9, 16);
        wort(
          'r-' + r.nr,
          [
            {
              text: r.nr + '  ' + (r.level ? '„' + kuerze(r.text, 34) + '“' : kuerze(r.text, 34)),
              h: 0.046,
              dick: da ? 600 : 400,
              zart: da ? 1 : 0.8,
            },
          ],
          _a.set(q.x + Math.cos(w0) * 0.42, q.y, q.z + Math.sin(w0) * 0.42),
          { da: h * zeig * (da ? 1 : 0.8), sofort: true },
        );
      });
    }
    pflege(dt);
    zeile(dt, h);
    // the recommendation: why, and two answers. He decides
    if (D.advice) {
      const a = D.advice,
        name = (id) => T(weg.places.find((p) => p.id === id)?.title ?? id),
        auch = a.also.map(name),
        reihe = auch.length > 1 ? T('{0} und {1}', auch.slice(0, -1).join(', '), auch.at(-1)) : auch[0];
      wort(
        'rat',
        [
          { text: T('Das ändert „{0}“', a.places.map(name).join(', ')), h: 0.105, dick: 600 },
          {
            text:
              a.why ||
              (!a.can
                ? T('Das kann dieses Spiel noch nicht. Im Konzept finden wir etwas, das dem nahekommt.')
                : auch.length
                  ? T('Darauf bauen auch {0} auf. Zurück im Konzept geht es schneller als Stück für Stück.', reihe)
                  : T('Zurück im Konzept geht es schneller als Stück für Stück.')),
            h: 0.07,
            zart: 0.9,
            luft: 0.014,
          },
        ],
        _a.set(0, 2.02, -1.9),
        { da: h, breit: 2.1, dunkel: 0.9 },
      );
      [
        ['zurueck', T('Zurück zum Konzept'), -0.42, () => entscheide(true), HELL],
        ['trotzdem', a.can ? T('Trotzdem gleich hier') : T('So weiterfliegen'), 0.42, () => entscheide(false), [0.62, 0.6, 0.78]],
      ].forEach(([key, text, x, tu, c], i) => {
        const q = new V(x, 1.28, -1.55),
          n = punkt('a-' + key, q, tu, { wink: 0.12 });
        kugel(q, 0.062, c, n.an, n.auf, h, 500 + i * 60, 70);
        wort('a-' + key, [{ text, h: 0.062, dick: 600 }], _a.set(q.x, q.y - 0.135, q.z), { da: h });
      });
    } else if (zielZeit >= 0) {
      zielZeit += dt;
      wort(
        'geschafft',
        [
          { text: T('Geschafft'), h: 0.13, dick: 600 },
          { text: T('{0} Vögel fliegen mit dir. Wie fühlt es sich an?', n), h: 0.074, zart: 0.9, luft: 0.014 },
        ],
        _a.set(0, 2.04, -1.9),
        { da: h, breit: 2.1, dunkel: 0.8 },
      );
      if (zielZeit > 1.6)
        [
          ['gut', T('So fühlt es sich gut an'), -0.42, gut, FERTIG],
          [
            'weiter',
            T('Noch eine Runde'),
            0.42,
            () => {
              zielZeit = -1;
              f.beginne(D.game, { schwarm: 12 });
            },
            HELL,
          ],
        ].forEach(([key, text, x, tu, c], i) => {
          const q = new V(x, 1.28, -1.55),
            n = punkt('g-' + key, q, tu, { wink: 0.12 });
          kugel(q, 0.062, c, n.an, n.auf, h, 600 + i * 60, 70);
          wort('g-' + key, [{ text, h: 0.062, dick: 600 }], _a.set(q.x, q.y - 0.135, q.z), { da: h, breit: 0.8 });
        });
    }
  };

  // ---- the hands as wings: tilt them and the flight turns, lift them and it climbs. Only when they are spread, so that pointing and speaking steer nothing
  const steuer = { turn: 0, climb: 0, boost: 0, dive: 0, flap: 0, haende: [], tuerme: [], begleiter: null },
    hL = new V(),
    hR = new V();
  let gespreizt = 0,
    angelegt = 0 /* wings folded to the body */,
    hochAlt = 0,
    hochRuhig = 0,
    schlag = 0,
    taucht = 0; /* seconds of a dive that was asked for in words */
  const lenke = (dt, tun) => {
    const L = zeiger.left,
      R = zeiger.right,
      frei = !D.advice && zielZeit < 0;
    let turn = 0,
      climb = 0,
      dive = 0;
    const da = L && R && L.alt < 0.25 && R.alt < 0.25,
      runter = -Math.asin(clamp(blickL.y, -1, 1));
    taucht = Math.max(0, taucht - dt);
    schlag = zu(schlag, 0, dt, 7);
    steuer.haende.length = 0;
    if (da) {
      hL.copy(L.ort);
      hR.copy(R.ort);
      const weit = Math.hypot(hL.x - hR.x, hL.z - hR.z);
      gespreizt = zu(gespreizt, weit > 0.72 ? 1 : 0, dt, 6);
      if (gespreizt > 0.02 && D.game.steer === 'wings') {
        const neig = Math.atan2(hL.y - hR.y, Math.max(0.3, weit)),
          schulter = auge.y - 0.26,
          hoch = (hL.y + hR.y) / 2 - schulter,
          tot = (x, a) => (Math.abs(x) < a ? 0 : x - Math.sign(x) * a),
          faellt = (hochAlt - hoch) / dt;
        hochAlt = hoch;
        hochRuhig = zu(hochRuhig, hoch, dt, 5);
        if (faellt > 0.9 && faellt < 8) schlag = Math.min(1, schlag + (faellt - 0.9) * dt * 3.2);
        /* a beat: both hands quickly down. It lifts and pushes, and the arm going up again takes nothing away */ dive = Math.max(
          dive,
          smooth(-0.28, -0.52, hochRuhig) * smooth(0.2, 0.62, runter),
        );
        turn += clamp(tot(neig, 0.07) * 2.1, -1, 1) * gespreizt;
        climb += clamp(tot(hochRuhig, 0.08) * 3.2, -1, 1) * gespreizt;
      }
      /* folded: both hands low at the body. Looking ahead he glides on, looking down he falls, the steeper he looks the steeper. So resting arms never throw anybody down */ angelegt =
        zu(
          angelegt,
          weit < 0.74 &&
            Math.max(hL.y, hR.y) < auge.y - 0.52 &&
            [hL, hR].every((h) => _c.subVectors(h, auge).normalize().dot(blickL) < 0.9) /* whoever looks at his hand is reading his watch */
            ? 1
            : 0,
          dt,
          7,
        );
      if (D.game.steer === 'wings') dive = Math.max(dive, angelegt * smooth(0.16, 0.62, runter));
    } else gespreizt = zu(gespreizt, 0, dt, 6);
    if (D.game.steer === 'look') {
      const w = Math.atan2(blickL.x, -blickL.z),
        e = Math.asin(clamp(blickL.y, -1, 1));
      turn += clamp((Math.abs(w) < 0.12 ? 0 : w - Math.sign(w) * 0.12) * 1.5, -1, 1);
      climb += clamp((Math.abs(e + 0.05) < 0.1 ? 0 : e + 0.05) * 2, -1, 1);
    }
    if (tun) {
      turn += tun.wert('steer');
      climb += tun.wert('climb');
      if (tun.wert('climb') < -0.75 && tun.wert('boost') > 0.5) dive = 1;
    }
    if (D.game.steer === 'look') dive = Math.max(dive, smooth(0.62, 1, runter));
    if (taucht > 0) dive = Math.max(dive, smooth(0, 0.4, taucht));
    steuer.turn = clamp(turn, -1, 1);
    steuer.climb = clamp(climb, -1, 1);
    steuer.boost = tun ? tun.wert('boost') : 0;
    steuer.dive = dive;
    steuer.flap = schlag * gespreizt;
    if (!frei) {
      steuer.turn *= 0.35;
      steuer.climb *= 0.35;
      steuer.dive = 0;
    }
    if (api.lenkt) Object.assign(steuer, api.lenkt);
    /* a test or a film flies */ steuer.tuerme = himmel.tuerme;
    if (da) for (const h of [hL, hR]) steuer.haende.push(_a.copy(h).applyMatrix4(U.weltKehr.value).clone());
    const o = _b.copy(geteilt.orb.value).applyMatrix4(U.kehr4.value);
    steuer.begleiter = o.distanceTo(auge) < 6 ? (o.applyMatrix4(U.weltKehr.value), { x: o.x, y: o.y, z: o.z, r: 1.4 }) : null;
    return steuer;
  };

  // ---- from the little world to the great one: it grows around him, always in the same shape
  const welt = new THREE.Matrix4(),
    Q = new V(),
    C = new V(),
    DREH = new THREE.Matrix4();
  let dreh = 0;
  const stelleWelt = () => {
    const e = k * k * (3 - 2 * k),
      s = k >= 1 ? 1 : Math.exp(lerp(Math.log(KLEIN), 0, e)),
      q = smooth(0, 0.62, e),
      c = smooth(0.12, 0.8, e);
    C.lerpVectors(MITTE, _a.set(0, auge.y - 0.38, 0), c);
    Q.set(f.x * q, lerp(0, f.y, q), f.z * q);
    const w = f.yaw * q + dreh * (1 - q);
    welt
      .makeTranslation(C.x, C.y, C.z)
      .multiply(DREH.makeRotationY(-w))
      .multiply(M4.makeScale(s, s, s))
      .multiply(new THREE.Matrix4().makeTranslation(-Q.x, -Q.y, -Q.z));
    U.welt.value.copy(welt);
    U.weltKehr.value.copy(welt).invert();
    U.mass.value = s;
    U.rand.value = k >= 0.999 ? 1e6 : Math.exp(lerp(Math.log(RAND), Math.log(16000), smooth(0.38, 0.86, e)));
    U.konzept.value = 1 - smooth(0.5, 0.9, e);
  };
  const sinkt = (a, b, x) => ({
    ...b,
    hour: a.hour + (((b.hour - a.hour + 36) % 24) - 12) * x,
    storm: lerp(a.storm, b.storm, x),
    haze: lerp(a.haze, b.haze, x),
  }); // on the way down the hour of the flight turns into the hour of the concept, not from one picture to the next
  const kette = () => {
    zahlAlt = 0;
    zahlZeit = 0;
    meldung = null;
    meldeZeit = 0;
    f.beginne(D.game);
    f.schwarm.leer();
    uhr = 0;
  };

  // the way home: the white opening he came through, closing (as in the other worlds)
  const heimweg = still(
    new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
        toneMapped: false,
        uniforms: { da: { value: 0 }, mass: { value: new V(0.65, 2.36, 0.65) } },
        vertexShader:
          'uniform vec3 mass; varying vec2 q; void main(){ q=vec2(position.x*mass.x*2.,(position.y+.5)*mass.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x*mass.x*2.,position.y*mass.y,0.,1.); }',
        fragmentShader:
          'uniform vec3 mass; uniform float da; varying vec2 q; void main(){ float o=mass.y-mass.z; float d=q.y>o?mass.z-length(vec2(max(abs(q.x)-(mass.x-mass.z),0.),q.y-o)):min(mass.x-abs(q.x),mass.y-q.y); float a=smoothstep(0.,.05,min(d,q.y))*da; if(a<.004) discard; gl_FragColor=vec4(.80,.84,.92,a*.85); }',
      }),
    ),
  );
  heimweg.matrixAutoUpdate = false;
  heimweg.visible = false;
  let masse = { breite: 1.3, hoehe: 2.36, rund: 0.65 },
    tuerDa = false,
    hebe = 0,
    steht = 0,
    zuK = 0,
    helligkeit = 0;

  // at the screen the little world would lie below the edge of the picture: there the view is lowered a little, and level again in the air
  let neigung = 0;
  const neige = (x) => {
    if (x !== neigung) {
      api.neige?.(x - neigung);
      neigung = x;
    }
  };

  const flieg = {
    da: () => (soll === 0 && genug()) || soll === 1,
    name: () => (soll === 1 ? T('Zurück zum Konzept') : D.rounds.length ? T('Weiterfliegen') : T('Losfliegen')),
    tu: () => (soll === 1 ? insKonzept() : fliege()),
  };
  const api = {
    offen: 0,
    drin: false,
    dunkel: false,
    tafeln: 1,
    hinten: 1.6,
    fortschritt: 0,
    platz: 66 * W_,
    sichern: false,
    eigen: true,
    lenkt: null,
    sprich: null,
    steuer,
    f,
    himmel,
    U,
    gruppe,
    /* for leistung.log: what was left out, so that it can be seen afterwards */ get messung() {
      return { teil: k >= 1 ? 'flug' : 'konzept', voegel: f.schwarm?.n, ohneKleineWolken: takt.weg };
    },
    get zu() {
      return zuK >= 1;
    },
    get k() {
      return k;
    },
    set k(x) {
      k = x;
    },
    get D() {
      return D;
    },
    get stufe() {
      return k > 0.5 ? 'flug' : 'konzept';
    },
    get ort() {
      return jetztOrt()?.id ?? null;
    },
    get zeiten() {
      return D.rounds.map((r) => ({ nr: r.nr, level: r.level, ms: r.ms }));
    },
    get ziele_() {
      return zielAlt;
    },
    /* the talk beside him keeps quiet while the line shows it. text = an answer has come: null = wait a moment, what belongs to it is still on its way */ zeigtStand(
      text,
    ) {
      if (k < 0.5 || !bitte) return false;
      if (text === undefined) return true;
      if (/\?["“”»)]*\s*$/.test(text)) return false;
      if (bitte.stand === 'arbeit' || bitte.stand === 'geht') {
        if (bitte.frage) return false;
        bitte.wort ??= bitte.t;
        return bitte.t - bitte.wort < 1.5 ? null : false;
      }
      return bitte.stand !== 'nichts';
    },
    get bitte() {
      return bitte;
    },
    get listeAn() {
      return listeAn;
    },
    fliege,
    insKonzept,
    nimmAntwort,
    entscheide,
    gut,
    vonDerKI,
    lade_: lade,
    taten: {
      'take-off': flieg,
      'to-concept': { da: () => soll === 1, tu: () => insKonzept() },
      speak: { da: () => !!api.sprich, tu: () => api.sprich() },
      undo: { da: () => D.rounds.length > 1 && D.rounds[0].nr !== D.now, tu: zurueck },
      'feels-good': { da: () => soll === 1 && !D.done, tu: gut },
      rounds: {
        da: () => soll === 1 && D.rounds.length > 1,
        an: () => listeAn,
        name: () => (listeAn ? T('Runden einklappen') : T('Runden zeigen')),
        tu: () => {
          listeAn = !listeAn;
        },
      },
      restart: {
        da: () => soll === 1,
        tu: () => {
          f.beginne(D.game, { schwarm: 12 });
          zielZeit = -1;
        },
      },
      steering: {
        da: () => soll === 1,
        an: () => D.game.steer === 'look',
        name: () => (D.game.steer === 'look' ? T('Mit den Armen lenken') : T('Mit dem Blick lenken')),
        tu: () => {
          D.game = wende(D.game, { set: { steer: D.game.steer === 'look' ? 'wings' : 'look' } });
          sichere();
        },
      },
    },
    // a spoken sentence. 'done' = the room has acted on it and nobody else needs to hear it · true = the AI hears it as well · false = nothing to do with it
    satz(text) {
      if (!api.drin || !String(text ?? '').trim()) return false;
      const t0 = performance.now(),
        t = String(text).trim();
      try {
        return (k > 0.5 || soll === 1 ? imFlug(t, t0) : imKonzept(t) || !hoertKi()) ? 'done' : true;
      } finally {
        if (sendeUhr) sende();
      }
    },
    aus() {
      neige(0);
      helligkeit = 0;
      gruppe.visible = false;
      for (const w of schatten) {
        w.s.setz(0);
        w.schatten.visible = false;
        w.da = 0;
      }
    },
    tuer(t) {
      tuerDa = !!t;
      if (t) {
        lage.copy(t.lage);
        masse = { breite: t.breite ?? 1.3, hoehe: t.hoehe ?? 2.36, rund: t.rund ?? 0 };
        hebe = t.hebe ?? 0;
        heimweg.material.uniforms.mass.value.set(masse.breite / 2, masse.hoehe, masse.rund);
      }
    },
    raum: () => ({ kind: 'game' }),
    stelle() {},
    async lade() {
      geladen = true;
      await himmel.lade();
      api.fortschritt = 1;
      return api;
    },
    entlade() {},
    tu() {
      return false;
    },
    ziele() {
      if (!api.drin) return [];
      if (k < 0.5) {
        const o = jetztOrt();
        return o
          ? [
              {
                id: 'ort-' + o.id,
                name: T(o.title),
                jetzt: true,
                wo: (v) => {
                  v.copy(ortVon(o.id)).applyMatrix4(U.hin4.value);
                  return api.drin;
                },
              },
            ]
          : [
              {
                id: 'welt',
                name: T('Losfliegen'),
                jetzt: true,
                wo: (v) => {
                  v.copy(MITTE).applyMatrix4(U.hin4.value);
                  return api.drin;
                },
              },
            ];
      }
      return [];
    },
    bediene({ z, ort, richt, da, start }) {
      if (!api.drin || !z || !ort) return null;
      const s = (zeiger[z.seite] ??= { ort: new V(), richt: new V(), alt: 9, druck: false });
      if (!da) {
        s.alt = 9;
        return null;
      }
      if (z.hand) zeigtHand = true;
      else if (z.seite !== 'maus') zeigtHand = false;
      s.ort.copy(ort).applyMatrix4(U.kehr4.value);
      s.richt.copy(richt).transformDirection(U.kehr4.value);
      s.alt = 0;
      if (z.druck && !s.druck) s.beginn = true;
      if (start) s.kurz = true;
      s.druck = !!z.druck;
      const g = !!s.gewaehlt;
      s.gewaehlt = false;
      const p = s.key ? zielAlt.find((p) => p.key === s.key) : null;
      return p
        ? { weit: p.ort.distanceTo(s.ort), gewaehlt: g }
        : zielAlt.length && (k < 0.5 || D.advice || zielZeit > 1.6)
          ? { weit: 2.2, gewaehlt: g }
          : null;
    },
    bild(dt, { gast, blick = null, tun = null } = {}) {
      dt = Math.min(dt, 0.05);
      helligkeit = zu(helligkeit, api.drin ? 1 : clamp(api.offen), dt, 6);
      gruppe.visible = api.offen > 0.003 || api.drin || helligkeit > 0.01;
      if (!gruppe.visible) return;
      U.time.value += dt;
      U.hell.value = helligkeit;
      U.tuerKehr.value.copy(lage).invert();
      U.tuerMass.value.set(masse.breite / 2, masse.hoehe, masse.rund, tuerDa && !api.drin ? 1 : 0);
      U.hin4.value.copy(lage).multiply(M4.makeTranslation(0, hebe, 0));
      U.kehr4.value.copy(U.hin4.value).invert();
      auge.copy(gast).applyMatrix4(U.kehr4.value);
      if (blick) blickL.copy(blick).transformDirection(U.kehr4.value);
      gruppe.renderOrder = api.drin ? -2 : 0;
      himmel.dom.position.copy(gast);
      const r = halle?.jetzt;
      if (api.drin && r && r.type === 'game' && r.id !== raumId && (r.game !== undefined || (wartetRaum += dt) > 2)) {
        wartetRaum = 0;
        lade(r);
      }
      if (api.drin && r?.id === raumId) {
        if (r.game?.reply) vonDerKI(r.game.reply);
      }
      neige(api.drin && !maler.xr.isPresenting ? zu(neigung, -0.24 * (1 - smooth(0.1, 0.8, k)), dt, 1.6) : 0);
      if (!api.drin) steht = zuK = 0;
      else if (api.tafeln >= 1) {
        steht += dt;
        if (steht > 0.5) zuK = Math.min(1, zuK + dt / 1.1);
      }
      heimweg.visible = api.drin && tuerDa && zuK < 1;
      if (heimweg.visible) {
        const b = masse.breite / 2;
        heimweg.matrix
          .copy(lage)
          .multiply(M4.makeTranslation(-b, masse.hoehe / 2, api.hinten))
          .multiply(M4.makeScale(Math.max(0.001, 1 - smooth(0, 1, zuK)), 1, 1))
          .multiply(M4.makeTranslation(b, 0, 0));
        heimweg.matrixWorldNeedsUpdate = true;
        heimweg.material.uniforms.da.value = helligkeit * api.tafeln * smooth(0, 1, (1 - zuK) / 0.35);
      }
      const da = api.drin ? api.tafeln : 0;
      uhr += da > 0.5 ? dt : 0;
      if (sendeUhr && (sendeUhr -= dt) <= 0) sende();
      // ---- growing and shrinking: it waits until the clouds are loaded, nothing is shown half
      {
        /* only without the fine mode: three seconds below 70 in the headset, and the smallest clouds go. With it nothing is ever taken away by itself */ const jetzt =
          performance.now();
        takt.n++;
        if (jetzt - takt.t > 1000) {
          const b = (takt.n * 1000) / (jetzt - takt.t);
          takt.zu = maler.xr.isPresenting && k >= 1 && jetzt - takt.t < 2000 && b < 70 ? takt.zu + 1 : 0;
          if (takt.zu >= 3 && !maler.fein) takt.weg = true;
          takt.t = jetzt;
          takt.n = 0;
        }
        if (takt.weg && !himmel.spar) {
          U.klein.value = Math.max(0, U.klein.value - dt / 6);
          if (!U.klein.value) himmel.spar = 1;
        }
      }
      if (soll > k) {
        if (himmel.fertig) k = Math.min(1, k + dt / 6);
      } else if (soll < k) k = Math.max(0, k - dt / 4.2);
      U.hebt.value = smooth(0.01, 0.1, k) * (1 - smooth(0.72, 0.98, k));
      U.zellen.value = smooth(0.64, 0.86, k);
      U.start.value = smooth(0.08, 0.3, k);
      U.saum.value = 0.25 + 0.5 * smooth(0.02, 0.35, k);
      dreh += dt * 0.045 * (1 - k);
      wuchs.turm = zu(wuchs.turm, himmel.fertig && beantwortet(weg.places[0].id) ? 1 : 0, dt, 0.9);
      const fliegt = k > 0.62;
      if (da > 0.5 && fliegt && dt > 0) {
        f.schritt(dt, D.game, lenke(dt, tun));
        for (const w of f.was)
          if (w === 'light') {
            const a = f.funkt[0];
            if (a) stieb.los(a.x, a.y, a.z, 60, { vx: f.vx * 0.8, vy: f.vy, vz: f.vz * 0.8, weit: 9, gross: 0.5 });
            const STU = [0, 3, 5, 7, 10, 12, 15, 17];
            klang?.ton?.(57 + STU[f.gefangen % 8], 0.17, 0);
            klang?.ton?.(69 + STU[(f.gefangen + 2) % 8], 0.09, 0, 0.09);
          } else if (w === 'ring') {
            for (const a of f.funkt)
              stieb.los(a.x, a.y, a.z, 90, { vx: f.vx, vy: f.vy, vz: f.vz, weit: 14, gross: 0.45, farbe: [0.7, 0.85, 1.3] });
            klang?.ton?.(64, 0.15);
            klang?.ton?.(71, 0.13, 0, 0.07);
            klang?.ton?.(76, 0.1, 0, 0.14);
          } else if (w === 'hit') {
            stieb.los(f.x, f.y, f.z, 50, { vx: f.vx, vy: f.vy, vz: f.vz, weit: 12, gross: 0.4, farbe: [0.6, 0.5, 1.2] });
            klang?.ton?.(38, 0.3);
            klang?.ton?.(45, 0.2, 0, 0.05);
          } else if (w === 'goal' && !D.done) {
            zielZeit = 0;
            f.form = 'spiral';
            f.formBis = f.zeit + 12;
            [57, 64, 69, 76, 81].forEach((m, i) => klang?.ton?.(m, 0.22, (i - 2) * 0.2, i * 0.13));
          }
        for (const m of f.toene) klang?.ton?.(m, 0.16);
      }
      stelleWelt();
      _n.copy(auge).applyMatrix4(U.weltKehr.value);
      const S = f.g && fliegt ? f.g : f.g && soll === 0 && k > 0.3 ? sinkt(f.g, D.game, smooth(0.62, 0.3, k)) : D.game;
      himmel.zellen = fliegt ? f.stuerme.map((s) => ({ x: s.x, y: s.y, z: s.z, w: s.r * 2.6 * s.a, v: s.v, f: 1 })) : [];
      const zeigtWelt = da > 0.01 && (k > 0 || wuchs.turm > 0.01);
      U.da.value = helligkeit * (k > 0 ? 1 : wuchs.turm);
      {
        const b = S.storm;
        bruch -= dt;
        if (b > 0.05 && fliegt && bruch < 0) {
          bruch = lerp(9, 1.6, b) * (0.4 + Math.random());
          const w = Math.random() * TAU,
            d = 400 + 900 * Math.random();
          U.blitz.value.set(f.x + Math.cos(w) * d, 120, f.z + Math.sin(w) * d, 1);
        }
        U.blitz.value.w = Math.max(f.helle * 0.8, U.blitz.value.w * Math.exp(-dt * 5) * (Math.random() < 0.12 ? 0.3 : 1));
        if (f.helle > 0.5) {
          U.blitz.value.x = f.x;
          U.blitz.value.y = f.y;
          U.blitz.value.z = f.z - 60;
        }
      }
      himmel.bild(S, _n, zeigtWelt);
      grund = clamp(U.konzept.value < 0.5 ? 0.16 + 0.6 * smooth(0.2, 0.7, himmel.licht.decke[2]) : 0);
      F.leer();
      N.leer();
      const sicht = smooth(0.8, 1, k) * da;
      if (sicht > 0.01) {
        maleSpiel(F, f, f.g ?? D.game, U.time.value, sicht);
        stieb.bild(dt, F, sicht);
      }
      voegel.zeige(f.schwarm, sicht);
      // light on the wings of his arms: two trails that say that the arms are what flies
      schwingen.bild(dt, {
        N,
        da: fliegt && zeiger.left?.alt < 0.25 && zeiger.right?.alt < 0.25 && D.game.steer === 'wings' ? smooth(0.8, 1, k) * da : 0,
        L: zeiger.left?.ort,
        R: zeiger.right?.ort,
        auge,
        blick: blickL,
        offen: gespreizt,
        sturz: f.sturz,
        tempo: Math.hypot(f.vx, f.vy, f.vz),
        schlag,
        richtung: _c.set(f.vx, f.vy, f.vz).transformDirection(U.welt.value),
      });
      pruefeZeiger(dt);
      const kh = da * (1 - smooth(0.02, 0.22, k));
      konzept(dt, kh);
      flugWorte(dt, da * smooth(0.92, 1, k));
      if (k >= 1 && f.zeit < 9 && D.rounds.length < 2 && !meldung)
        maler.xr.isPresenting
          ? sage(T('Breite die Arme aus'), T('Neigen lenkt. Arme anlegen und nach unten sehen ist der Sturzflug'), 6)
          : sage(T('Flieg zu den Lichtern'), T('A und D lenken, W und S steigen und sinken'), 6);
      if (meldung) {
        meldeZeit -= dt;
        if (meldeZeit < 0) meldung = null;
        else if (!D.advice && zielZeit < 0)
          wort(
            'meldung',
            [
              { text: meldung.gross, h: 0.092, dick: 600 },
              { text: meldung.klein, h: 0.064, zart: 0.9, luft: 0.012 },
            ],
            _a.set(0, k > 0.5 ? 2.1 : 1.8, k > 0.5 ? -1.95 : -1.9),
            { da: da, breit: 2.0, sofort: false },
          );
      }
      nahStieb.bild(dt, N, da);
      F.fertig(sicht > 0.01);
      N.fertig(da > 0.01);
      zeigWorte(dt, gast);
      if (messung) {
        const m = messung;
        messung = null;
        m.r.ms = Math.round(performance.now() - m.t0);
        sichere();
      }
    },
    raus() {
      szene.remove(gruppe);
      gruppe.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose?.();
      });
      himmel.raus();
      for (const w of schatten) {
        w.s.raus?.();
        szene.remove(w.schatten);
        w.schatten.material.dispose();
      }
      SCH.dispose();
    },
  };
  kette();
  return api;
}
