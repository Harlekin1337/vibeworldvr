// The companion belongs to the visitor, not to the room. Called once, it comes along through every door, until it is sent away; several of them together are a team, and whoever is spoken to is the one that shows.
// Who is there is kept by the server (begleiter.mjs, in halle.daten.companion); here it flies in, greets, and points at what the room has to show.
//   A room says what can be shown with ziele() -> [{ id, name, wo: v => v.set(x, y, z) | false, jetzt?: true }].  jetzt = this comes next: once he has asked, the companion follows it by itself.
//   quellen: functions that return such a list, or null when they have nothing to say at the moment. The first one that answers counts
import { THREE } from '../vendor/iwsdk.js';
import { T, SAETZE } from './sprache.js';
const V = THREE.Vector3,
  FERN = 2.0,
  NAH = 3.4,
  WEIT = 40,
  MELDET = 5,
  KANN = ['rabe', 'orb'],
  ORDNUNG = ['orb', 'rabe', 'loewe', 'galaxie', 'schwarm'],
  klein = (t) =>
    String(t ?? '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N} ]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
export const NAMEN = { orb: 'Orb', rabe: 'Rabe', loewe: 'Löwe', galaxie: 'Galaxie', schwarm: 'Schwarm' };
const LEER = { called: null, team: null, members: [], teams: [], figures: [], rooms: {}, remembers: true, memory: 0 };
// the names of his own companions come first, then the bodies
export const werIst = (w, figuren = []) => {
  const k = klein(w),
    l = SAETZE.begleiter?.wer ?? {};
  return (
    figuren.find((f) => f.id !== f.shape && klein(f.name) === k) ??
    ((g) => g && { id: g, shape: g })(Object.keys(l).find((s) => l[s].test(k))) ??
    null
  );
};
// a name need not be exact: all of it, or one whole word of it that is long enough
export const findeZiel = (l, w) => {
  const k = klein(w);
  if (!k) return null;
  return (
    l.find((z) => z.id === w || klein(z.name) === k) ??
    (k.length < 3
      ? null
      : l.find((z) =>
          klein(z.name)
            .split(' ')
            .some((x) => x.length > 2 && k.split(' ').includes(x)),
        )) ??
    null
  );
};

export function baueBegleiter({ ki, halle, hinweis, klang }, { melde = () => {} } = {}) {
  const quellen = [],
    platz = new V(),
    ziel = new V(),
    _a = new V(),
    hol = { phase: 'hin', ziel, platz },
    gast = new V(),
    blick = new V(0, 0, -1);
  let weisen = null,
    probe = null,
    steht = null,
    kommt = null,
    danach = null,
    liste = [],
    uhr = 0,
    warte = 0,
    folgt = false,
    zuletzt = null,
    wann = -99,
    sagte = '',
    sagteAm = -99,
    imStillen = false,
    bildet = false,
    satzNr = 0,
    raum = null,
    gemeldet = '',
    um = { weiss: false, da: true, holt: false };
  const d = () => probe ?? halle.daten?.companion ?? LEER,
    sende = (v) => {
      if (!halle.daten?.companion) {
        probe = {
          ...LEER,
          ...d(),
          ...(v.tat === 'call' ? { called: true, members: [{ shape: v.shape ?? ki.gestalt }] } : v.tat === 'away' ? { called: false } : {}),
        };
        return Promise.resolve({});
      }
      /* a server that does not know companions yet: then it lasts as long as this page */ return Promise.resolve(
        halle.sende({ do: 'companion', ...v }),
      ).then((a) => {
        if (!a) sag('Das hat gerade nicht geklappt.');
        return a;
      });
    };
  const vorne = (r, hoch) => (p) => {
      p.copy(gast).addScaledVector(blick, r);
      p.y += hoch;
    },
    sag = (t, ...w) => hinweis.zeige('begleiter', T(t, ...w), (p) => vorne(1.0, um.menue ? 0.36 : -0.26)(p), { mal: 1e9, sek: 4 });
  let selbstAm = -99,
    soll = null,
    falsch = 0;
  const selbst = () => {
    steht = 'eigen';
    selbstAm = uhr;
  };
  const erste = () => d().members[0]?.shape ?? null,
    spur = (x) => JSON.stringify([x.called, x.members.map((m) => m.shape)]),
    rechtsVorn = (r) => {
      const w = ki.ki.blickrichtung - 0.7;
      return platz.set(gast.x - Math.sin(w) * r, 0, gast.z - Math.cos(w) * r);
    };
  // it comes: out of the distance when it was not there, over the lake when it was far or behind him, and otherwise it only turns to him
  const anreise = (g) => {
    schluss();
    soll = g;
    const m = ki.ki.mitte,
      w = Math.hypot(m.x - gast.x, m.z - gast.z),
      vorn = ((m.x - gast.x) * blick.x + (m.z - gast.z) * blick.z) / Math.max(0.01, w * Math.hypot(blick.x, blick.z)),
      anders = ki.gestalt !== g;
    if (!um.da) {
      if (anders || ki.wandelt) ki.sofort(g);
      ki.neben(gast);
    } else if (anders) ki.wechsle(g);
    kommt = {
      g,
      t: 0,
      holt: false,
      phase: !um.da ? 'fern' : anders ? 'wandelt' : w > NAH + 1.2 || vorn < 0.4 ? 'hin' : 'gruss',
      lang: um.da ? 1 : 1.5,
    };
  };
  const schluss = () => {
    if (kommt?.holt) ki.hol(null);
    kommt = null;
  };
  const bringe = (dt) => {
    const k = kommt,
      kann = KANN.includes(k.g) && !um.holt;
    k.t += dt;
    if (k.phase === 'wandelt') {
      if ((ki.gestalt === k.g && !ki.wandelt) || k.t > 6) {
        k.phase = 'gruss';
        k.t = 0;
      }
      return;
    }
    if (k.phase === 'fern' || k.phase === 'hin') {
      if (!kann) {
        k.phase = 'gruss';
        k.t = 0;
        return;
      }
      const w = ki.ki.blickrichtung - 0.6;
      hol.phase = 'hin';
      ziel.set(gast.x - Math.sin(w) * 15, gast.y + 4.5, gast.z - Math.cos(w) * 15);
      rechtsVorn(FERN + 0.3);
      if (!k.holt) {
        k.holt = true;
        ki.hol(hol);
      }
      if (k.t > k.lang) {
        k.phase = 'her';
        k.t = 0;
        hol.phase = 'her';
      }
      return;
    }
    if (k.phase === 'her') {
      rechtsVorn(FERN + 0.3);
      const m = ki.ki.mitte,
        da = k.g === 'rabe' ? ki.W.rabe.bereit : Math.hypot(m.x - gast.x, m.z - gast.z) < 2.5;
      if ((da && k.t > 0.3) || k.t > 12) {
        ki.hol(null);
        k.holt = false;
        k.phase = 'gruss';
        k.t = 0;
      }
      return;
    }
    if (danach) {
      const z = danach;
      danach = null;
      kommt = null;
      api.zeig(z.id, z);
    } else {
      ki.geste?.('gruesst');
      klang?.tipp?.();
      kommt = null;
    }
  };
  // ---- what the room has to show
  const lies = () => {
    liste = [];
    if (um.weiss) return;
    for (const f of quellen) {
      let l = null;
      try {
        l = f();
      } catch (e) {
        console.error('Ziele', e);
      }
      if (Array.isArray(l)) {
        liste = l.filter((z) => typeof z?.wo === 'function' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(z.id ?? '') && z.name).slice(0, 40);
        return;
      }
    }
  };
  const ort = (z, v) => {
    if (z.wo(v) === false || !Number.isFinite(v.lengthSq())) return false;
    _a.subVectors(v, gast);
    const l = _a.length();
    if (l > WEIT) v.copy(gast).addScaledVector(_a, WEIT / l);
    return true;
  };
  const jetzt = () => liste.find((z) => z.jetzt) ?? null;
  const deute = (z, laut) => {
    const letzter = new V();
    if (!ort(z, letzter)) return false;
    const id = z.id,
      wo = (v) => {
        const x = liste.find((y) => y.id === id);
        if (x) ort(x, letzter);
        return v.copy(letzter);
      };
    if (!ki.zeige?.(wo, { dauer: laut ? 6 : 4 })) return false;
    zuletzt = id;
    wann = uhr;
    if (laut)
      hinweis.zeige(
        'ziel',
        z.name.length > 40 ? z.name.slice(0, 39).trimEnd() + '…' : z.name,
        (p) => {
          wo(p);
          _a.subVectors(p, gast);
          const l = _a.length();
          p.copy(gast).addScaledVector(_a, Math.min(1, 2.2 / Math.max(0.1, l)));
          p.y -= 0.16;
        },
        { mal: 1e9, sek: 4.5 },
      );
    return true;
  };
  // in a world one plays or looks at what is in front: after showing something the raven would stay sitting there, so it hops back to its own spot
  let weile = 0;
  const heim = (dt) => {
    const k = ki.ki,
      r = ki.W?.rabe;
    if (
      !k.nurRechts ||
      ki.gestalt !== 'rabe' ||
      !r ||
      r.zustand !== 'sitzt' ||
      k.zeigt ||
      k.hol ||
      k.vor ||
      k.reise ||
      k.spiel ||
      r.auf ||
      k.tast?.an ||
      (r.huepf ?? 0) > 0 ||
      r.tun === 'huepft'
    ) {
      if (k.zeigt || !k.nurRechts) weile = 0;
      return;
    }
    const w = k.blickrichtung - 0.74,
      x = gast.x - r.ort.x,
      z = gast.z - r.ort.z,
      ab = Math.atan2(x, z) - w;
    if (Math.abs(Math.atan2(Math.sin(ab), Math.cos(ab))) < 0.45 || Math.hypot(x, z) > 6) {
      weile = 0;
      return;
    }
    if ((weile += dt) < 2) return;
    weile = 0;
    r.geh.set(gast.x - Math.sin(w) * 2.6, 0, gast.z - Math.cos(w) * 2.6);
    r.platz.set(r.geh.x, r.platz.y, r.geh.z);
    r.tun = 'huepft';
    r.tunT = -3;
    r.huepf = 0;
  };
  const api = {
    quellen,
    get ziele() {
      return liste;
    },
    get kommt() {
      return kommt?.phase ?? null;
    },
    // null = nobody was called, then the room decides as before
    get da() {
      return kommt?.phase === 'fern' ? false : imStillen ? null : d().called;
    },
    get gestalt() {
      return d().called === true && !imStillen ? erste() : null;
    },
    get neu() {
      return kommt?.phase === 'fern';
    },
    ist: (n) => (bildet || (d().called === true && d().members.length > 1) ? d().members.some((m) => m.shape === n) : ki.gestalt === n),
    // shape = who; without one, whoever was here last
    ruf(wer = null) {
      const g = wer?.shape ?? wer ?? erste() ?? ki.gestalt;
      imStillen = false;
      if (halle.an) sag('Kommt mit, sobald du einen Raum betrittst.');
      else {
        anreise(g);
        ki.ki.nahe = 9;
      }
      selbst();
      sende({ tat: 'call', shape: g, ...(wer?.id ? { figure: wer.id } : {}) });
      melde({ begleiter: 'ruf', gestalt: g });
      return true;
    },
    weg() {
      schluss();
      folgt = false;
      danach = null;
      selbst();
      sende({ tat: 'away' });
      return true;
    },
    // the round portraits in the panel: the shape, or, while a team is being put together, one more or one less
    waehle(n) {
      if (bildet) {
        selbst();
        sende({ tat: 'join', shape: n });
        return;
      }
      if (!um.da) return void api.ruf(n);
      imStillen = false;
      soll = n;
      ki.wechsle(n);
      selbst();
      sende({ tat: 'call', shape: n });
    },
    lade(id) {
      const t = d().teams.find((t) => t.id === id);
      if (!t) return false;
      imStillen = false;
      bildet = false;
      selbst();
      if (!halle.an) anreise(t.shapes[0]);
      sende({ tat: 'load', team: id });
      sag('Team {0} ist da', T(t.name));
      return true;
    },
    // points at one of the targets; whoever is not there yet comes first
    zeig(wen, { laut = true } = {}) {
      lies();
      const z = findeZiel(liste, wen);
      if (!z) return false;
      if (!um.da || kommt) {
        danach = { id: z.id, laut };
        if (!kommt) api.ruf();
        return true;
      }
      return deute(z, laut);
    },
    // the way without a voice: each touch shows the next thing, and what the room itself calls the next one comes first
    naechstes() {
      lies();
      if (!liste.length) {
        sag('Hier gibt es gerade nichts zu zeigen.');
        return false;
      }
      const j = jetzt(),
        i = liste.findIndex((z) => z.id === zuletzt),
        frisch = uhr - wann > 25;
      if (j && (frisch || zuletzt !== j.id)) {
        folgt = true;
        return api.zeig(j.id);
      }
      folgt = !!j;
      return api.zeig(liste[frisch || i < 0 ? 0 : (i + 1) % liste.length].id);
    },
    still(x) {
      imStillen = !!x;
      if (x) schluss();
    },
    // what the rows in the panel need
    menue: {
      liste: () => d().teams,
      aktiv: (id) => d().called === true && d().team === id,
      lade: (id) => api.lade(id),
      get bildet() {
        return bildet;
      },
      bilde() {
        bildet = !bildet;
        if (bildet && d().called !== true) {
          selbst();
          sende({ tat: 'call', shape: ki.gestalt });
        }
      },
      kann: () => !!halle.daten?.companion,
      merkbar: () => d().members.length > 1 && !d().team,
      merke() {
        const n = d().members.map((m) => T(NAMEN[m.shape]));
        bildet = false;
        sende({ tat: 'save', auto: n.join(', ') }).then((a) => a && sag('Team gemerkt'));
      },
      hier: () => !!halle.jetzt && !!d().team && d().rooms[halle.jetzt.id] === d().team,
      zuordenbar: () => !!halle.jetzt && !!d().team,
      ordne() {
        const r = halle.jetzt;
        if (r && d().team) sende({ tat: 'room', room: r.id, team: api.menue.hier() ? null : d().team });
      },
      erinnert: (x) => {
        if (x !== undefined) sende({ tat: 'remembers', on: x });
        return d().remembers;
      },
    },
    // a sentence, spoken or typed: what to do, or null when it is meant for somebody else
    befehl(t) {
      const S = SAETZE.begleiter;
      if (!S) return null;
      let m = S.team.exec(t);
      if (m) {
        const k = klein(m[1]),
          x = d().teams.find((y) => klein(y.name) === k || klein(T(y.name)) === k);
        if (x) return () => api.lade(x.id);
      }
      for (const r of S.ruf)
        if ((m = r.exec(t))) {
          const g = werIst(m[1], d().figures);
          if (g) return () => api.ruf(g);
          if (S.irgendwer.test(klein(m[1]))) return () => api.ruf();
        }
      for (const r of S.weg) if (r.test(t)) return () => api.weg();
      if (S.vergiss.test(t)) return () => sende({ tat: 'forget', last: true }).then((a) => a && sag('Vergessen.'));
      if ((m = S.merk.exec(t))) return () => sende({ tat: 'note', text: m[1] }).then((a) => a && sag('Gemerkt.'));
      if (S.naechstes.test(t)) {
        lies();
        return liste.length ? () => api.naechstes() : null;
      }
      for (const r of S.zeig)
        if ((m = r.exec(t))) {
          lies();
          const z = findeZiel(liste, m[1]);
          if (z) {
            folgt = false;
            return () => api.zeig(z.id);
          }
        }
      return null;
    },
    // the spark on the watch: calls it when it is not there, otherwise it shows the next thing
    funke: {
      id: 'begleiter',
      get name() {
        return um.da ? T('Zeig mir') : T('Rufen');
      },
      da: () => !um.weiss && (!um.da || liste.length > 0),
      an: () => folgt,
      tu: () => (um.da ? api.naechstes() : api.ruf()),
    },
    bild(dt, x) {
      um = x;
      uhr += dt;
      if (halle.daten?.companion && halle.daten.companion.ways !== weisen) {
        weisen = halle.daten.companion.ways;
        if (weisen) ki.eigen?.(weisen);
      }
      /* its ways, from its own file */ gast.copy(x.gast);
      blick.copy(x.blick);
      heim(dt);
      const r = halle.jetzt?.id ?? null;
      if (r !== raum || x.weiss) {
        raum = r;
        folgt = false;
        zuletzt = null;
        danach = null;
        if (x.weiss) schluss();
      }
      // the state has changed: by a command of an AI, by a door that has a team of its own. What he did himself has already been carried out
      if (halle.daten?.companion) probe = null;
      const s = spur(d());
      if (steht === 'eigen') {
        if (s !== sagte || uhr - selbstAm > 2) steht = s;
      } else if (steht === null) steht = s;
      else if (s !== steht && !x.weiss) {
        const war = JSON.parse(steht);
        steht = s;
        if (d().called === true && !imStillen && (war[0] !== true || war[1][0] !== erste()) && (ki.gestalt !== erste() || !x.da))
          anreise(erste());
      }
      sagte = s;
      if (kommt) bringe(dt);
      if ((warte -= dt) < 0) {
        warte = 0.25;
        lies();
        const j = jetzt();
        if (folgt && j && j.id !== zuletzt && uhr - wann > 1.2 && x.da && !kommt) deute(j, false);
        if (halle.daten?.companion && raum && !x.weiss) {
          const l = liste.map((z) => ({ id: z.id, name: z.name, ...(z.jetzt ? { now: true } : {}) })),
            t = JSON.stringify([raum, l]);
          if ((t !== gemeldet && uhr - sagteAm > MELDET) || uhr - sagteAm > 60) {
            gemeldet = t;
            sagteAm = uhr;
            halle.sende({ do: 'targets', room: raum, targets: l });
          }
        }
      }
      // in a team the one who is spoken to is the one who shows
      const zuletztGesagt = halle.daten?.talk?.lines?.findLast((y) => y.by === 'visitor');
      if (zuletztGesagt && zuletztGesagt.nr !== satzNr) {
        const erst = satzNr === 0;
        satzNr = zuletztGesagt.nr;
        const g = !erst && d().called === true && d().members.length > 1 && d().members.find((m) => m.role === zuletztGesagt.to)?.shape;
        if (g && !kommt && x.da && g !== ki.gestalt) ki.wechsle((soll = g));
      }
      // a change that got lost on the way (a door, a mistake in a movement) is made up for
      if (d().called !== true) soll = null;
      falsch = soll && x.da && !kommt && !ki.wandelt && ki.gestalt !== soll ? falsch + dt : 0;
      if (falsch > 5) {
        falsch = 0;
        ki.wechsle(soll);
      }
    },
    uebernimm(a) {
      if (!a) return;
      probe = a.probe ?? null;
    },
    get probe() {
      return probe;
    },
    raus() {
      schluss();
    },
  };
  return api;
}
