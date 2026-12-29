// The room: puts place, AI, things, movement, music and menu together and runs them in one loop.
import { World, SessionMode, createSystem, THREE } from '../vendor/iwsdk.js';
import { geteilt, mobil, backeRausch } from './luft.js';
import { baueOrt } from './umgebung/places.js'; // the place; every environment offers the same function
import { baueKi, NAMEN } from './ki.js';
import { baueFunken } from './funken.js';
import { baueDinge } from './dinge.js';
import { baueBewegung } from './bewegung.js';
import { baueZeiger } from './zeiger.js';
import { baueMusik } from './musik.js';
import { baueOhr } from './ohr.js';
import { baueHaende } from './hand.js';
import { baueDraht } from './draht.js';
import { baueMenue } from './menue.js';
import { baueWerkstatt } from './werkstatt.js';
import { baueKarte } from './karte.js';
import { bauePortal } from './portal.js';
import { baueZuruf, befehle, deute as deuteSatz, ohrDazu } from './zuruf.js';
import { baueMithoeren } from './mithoeren.js';
import { SPRACHEN as OHREN, sprache as gesprochen } from './sprache.js';
import { baueMusikwahl } from './musikwahl.js';
import { baueHinweis } from './hinweis.js';
import { baueUhr } from './uhr.js';
import { baueRaummenue } from './raummenue.js';
import { baueHandlungen } from './raum-handlungen.js';
import { baueThreads } from './threads.js';
import { baueStille } from './stille.js';
import { baueLandschaft } from './landschaft.js';
import { baueWeite } from './umgebung/weite.js';
import { baueHalle } from './halle.js';
import { baueGespraech } from './gespraech.js';
import { baueErschaffen } from './erschaffen.js';
import { baueSatz } from './satz.js';
import { baueEinstieg } from './einstieg.js';
import { baueSchnappschuss } from './schnappschuss.js';
import { baueHeben } from './heben.js';
import { baueVorlesen } from './vorlesen.js';
import { baueWerden } from './werden.js';
import { baueWelten } from './welten.js';
import { baueQuellen } from './quellen.js';
import { baueBegleiter } from './begleiter.js';
import { baueKern } from './kern.js';
import { baueFlug } from './flug.js';
import { baueOrte } from './orte.js';
import { baueFuehrung } from './fuehrung.js';
import { baueErinnern } from './erinnern.js';
import { baueHolen } from './holen.js';
import { baueSpielen } from './spielen.js';
import { SORTEN } from './formen.js';
import { baueWerk } from './tausch.js';
import { T, SAETZE, SPRACHEN, sprache, merkeSprache } from './sprache.js';
const V = THREE.Vector3;
const lies = (k, sonst) => {
    try {
      return localStorage.getItem(k) ?? sonst;
    } catch {
      return sonst;
    }
  },
  merke = (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
  };
// erbe = the running room, when this code arrives as a live update: then everything unchanged is taken over and only a plan comes back (see tausch.js)
export async function baueRaum(platz, sage = () => {}, erbe = null) {
  sage(T('Der Nebel zieht auf …'));
  // Virtual Desktop reports every controller as the old Oculus Touch. The visitor holds those of the Quest 3; the buttons are the same, so the right shape is put first in the list.
  if (window.XRInputSource && !window.XRInputSource.quest3) {
    const alt = Object.getOwnPropertyDescriptor(XRInputSource.prototype, 'profiles');
    if (alt?.get) {
      XRInputSource.quest3 = true;
      const fertig = new WeakMap();
      Object.defineProperty(XRInputSource.prototype, 'profiles', {
        configurable: true,
        enumerable: true,
        get() {
          const l = alt.get.call(this);
          if (!l?.[0]?.startsWith('oculus-touch')) return l;
          if (!fertig.has(this)) fertig.set(this, Object.freeze(['meta-quest-touch-plus', ...l]));
          return fertig.get(this);
        },
      });
    }
  }
  const welt =
    erbe?.welt ??
    (await World.create(platz, {
      xr: { sessionMode: SessionMode.ImmersiveVR, offer: 'none', features: { handTracking: true, layers: false } },
      render: { fov: 68, near: 0.05, far: 1600, camera: { position: [0, 1.7, 0] } },
      input: { canvasPointerEvents: false, profilesPath: './eingabe' },
      features: { grabbing: false, physics: false, locomotion: false, spatialUI: false, sceneUnderstanding: false },
    }));
  const { scene: szene, renderer: maler, camera: kamera } = welt,
    werk = baueWerk(szene, erbe?.werk);
  if (!erbe)
    maler.debug.onShaderError = (g, p, v, f) =>
      console.error('SHADER', g.getProgramInfoLog(p), g.getShaderInfoLog(v), g.getShaderInfoLog(f));
  if (!erbe) welt.player.add(kamera);
  let licht = null;
  await werk.teil(
    'rausch',
    backeRausch,
    [],
    () => {
      backeRausch(maler);
      return {};
    },
    { fest: true },
  );
  const ort = await werk.teil('ort', baueOrt, [], async (s) => {
    const o = await baueOrt(maler, s);
    licht = s.environment;
    return o;
  });
  licht ??= szene.environment;
  sage(T('Die Funken wachen auf …'));
  const [musik, funken] = await Promise.all([
      werk.teil('musik', baueMusik, [], () => baueMusik(), { fest: true }),
      werk.teil('funken', baueFunken, [], (s) => baueFunken(s)),
    ]),
    klang = musik.klang,
    ki = await werk.teil('ki', baueKi, [], (s) => baueKi(s, klang)),
    dinge = await werk.teil('dinge', baueDinge, [funken, ort], (s) => baueDinge(s, funken, ort.see, klang)),
    gehen = await werk.teil('gehen', baueBewegung, [], (s) => baueBewegung(welt, s, klang), { fest: true }),
    zeiger = await werk.teil('zeiger', baueZeiger, [], (s) => baueZeiger(welt, s), { fest: true }),
    ohr = await werk.teil('ohr', baueOhr, [], () => baueOhr(funken), { fest: true }),
    haende = await werk.teil('haende', baueHaende, [], (s) => baueHaende(welt, s, klang)),
    draht = await werk.teil('draht', baueDraht, [], (s) => baueDraht(s)),
    hinweis = await werk.teil('hinweis', baueHinweis, [], (s) => baueHinweis(s)),
    portal = await werk.teil('portal', bauePortal, [draht], (s) => bauePortal(s, maler, klang, draht)),
    zuruf = await werk.teil('zuruf', baueZuruf, [portal, draht], () => baueZuruf(portal, klang, () => draht.lage.hoert)),
    flug = await werk.teil('flug', baueFlug, [gehen], (s) => baueFlug(gehen, s)),
    orte = await werk.teil('orte', baueOrte, [flug], (s) => baueOrte(s, flug)),
    karte = await werk.teil('karte', baueKarte, [draht, flug], (s) => baueKarte(s, klang, { quelle: draht, flug })),
    werkstatt = await werk.teil('werkstatt', baueWerkstatt, [karte, draht, orte], (s) => baueWerkstatt(s, klang, draht, { orte, karte })),
    uhr = await werk.teil('uhr', baueUhr, [], (s) => baueUhr(welt, s)),
    raummenue = await werk.teil('raummenue', baueRaummenue, [uhr], (s) => baueRaummenue(welt, s)),
    threads = await werk.teil('threads', baueThreads, [], (s) => baueThreads(s)),
    stille = await werk.teil('stille', baueStille, [draht], (s) => baueStille(s, klang, draht)),
    halle = await werk.teil('halle', baueHalle, [draht, ort], (s) => baueHalle(s, klang, draht, ort.nebel)),
    gespraech = await werk.teil('gespraech', baueGespraech, [halle, stille, zuruf, portal], (s) =>
      baueGespraech(s, klang, { halle, stille, zuruf, portal }),
    ),
    erschaffen = await werk.teil('erschaffen', baueErschaffen, [halle], (s) => baueErschaffen(s, klang, { halle })),
    welten = await werk.teil('welten', baueWelten, [halle], (s) => baueWelten(maler, s, { klang, halle, musik })),
    landschaft = await werk.teil('landschaft', baueLandschaft, [draht], (s) => baueLandschaft(s, klang, draht)),
    weite = await werk.teil('weite', baueWeite, [ort], (s) => baueWeite(s, ort, welt.scene)),
    satz = await werk.teil('satz', baueSatz, [halle, erschaffen, gespraech, zuruf, portal, weite], (s) =>
      baueSatz(s, klang, { halle, erschaffen, gespraech, zuruf, portal, weite }),
    ),
    einstieg = await werk.teil('einstieg', baueEinstieg, [halle, erschaffen, gespraech, satz, zuruf], (s) =>
      baueEinstieg(s, klang, { halle, erschaffen, gespraech, satz, zuruf }, { selbst: !new URLSearchParams(location.search).has('ruhe') }),
    ),
    quellen = await werk.teil('quellen', baueQuellen, [draht, halle, portal], (s) =>
      baueQuellen(maler, s, klang, draht, { halle, portal }),
    ),
    kern = await werk.teil('kern', baueKern, [haende], (s) => baueKern(welt, s, { zeiger, haende, klang })),
    fuehrung = await werk.teil('fuehrung', baueFuehrung, [orte, flug, ki, hinweis], () =>
      baueFuehrung(
        { orte, flug, ki, hinweis },
        { melde: (d) => fetch('./leistung', { method: 'POST', body: JSON.stringify(d) }).catch(() => {}) },
      ),
    ),
    erinnern = await werk.teil('erinnern', baueErinnern, [orte, flug, ki, fuehrung], () =>
      baueErinnern(
        { orte, flug, ki, fuehrung },
        { melde: (d) => fetch('./leistung', { method: 'POST', body: JSON.stringify(d) }).catch(() => {}) },
      ),
    ),
    holen = await werk.teil('holen', baueHolen, [ki, portal], (s) =>
      baueHolen(
        { szene: s, ki, portal, klang },
        { melde: (d) => fetch('./leistung', { method: 'POST', body: JSON.stringify(d) }).catch(() => {}) },
      ),
    ),
    spielen = await werk.teil('spielen', baueSpielen, [ki, dinge, ort, hinweis], () =>
      baueSpielen(
        { ki, dinge, see: ort.see, klang, hinweis },
        { melde: (d) => fetch('./leistung', { method: 'POST', body: JSON.stringify(d) }).catch(() => {}) },
      ),
    );
  const begleiter = await werk.teil('begleiter', baueBegleiter, [ki, halle, hinweis], () =>
    baueBegleiter(
      { ki, halle, hinweis, klang },
      { melde: (d) => fetch('./leistung', { method: 'POST', body: JSON.stringify(d) }).catch(() => {}) },
    ),
  );
  const nachher = [];
  zeiger.auf.zieh = gehen.zieh;
  let gewaermt = !!erbe,
    sorte = null,
    orteZiel = null,
    stimmung = lies('stimmung', 'nacht'),
    fein = lies('fein', mobil ? '0' : '1') === '1',
    zeit = 0,
    freude = 0; // sorte = the kind that is chosen for creating; null = nothing, and then the trigger only takes hold and operates
  const guete = () => {
    maler.fein = fein;
    /* worlds never save on the picture by themselves while this is on */ ki.F.punkte.geometry.setDrawRange(
      0,
      fein ? Infinity : mobil ? 30000 : 60000,
    );
    if (!maler.xr.isPresenting) {
      maler.setPixelRatio(Math.min(devicePixelRatio, fein ? 2 : 1));
      maler.xr.setFramebufferScaleFactor(mobil ? (fein ? 1 : 0.85) : fein ? 1.15 : 0.85);
    }
    maler.xr.setFoveation(mobil ? 1 : fein ? 0 : 0.6);
  };
  guete();
  if (!erbe)
    maler.xr.addEventListener('sessionstart', () => {
      geteilt.zeit.value %= 1000;
    }); // a clock that has run for many hours counts in coarse steps on the card, and all motion begins to judder; putting on the headset is the moment nobody sees it jump
  {
    const brille = (on) => () => {
        if (!halle.an && halle.jetzt && !halle.jetzt.guest) halle.sende({ do: 'headset', on });
      },
      ab = brille(false),
      auf = brille(true);
    maler.xr.addEventListener('sessionend', ab);
    maler.xr.addEventListener('sessionstart', auf);
    nachher.push(() => {
      maler.xr.removeEventListener('sessionend', ab);
      maler.xr.removeEventListener('sessionstart', auf);
    });
  } // he takes it off in the middle of something and comes back tomorrow: from then on he was away
  if (!erbe)
    maler.xr.addEventListener('sessionend', () =>
      fetch('./leistung', { method: 'POST', body: JSON.stringify({ austritt: 1 }) }).catch(() => {}),
    );
  if (!ort.stimmungen.includes(stimmung)) stimmung = ort.stimmungen[0];
  if (!erbe || werk.ist('ort')) ort.stimme(stimmung, true);
  const wahl = await baueMusikwahl(musik),
    inRaum = (x) => {
      const r = halle.jetzt;
      if (r) halle.sende({ do: 'look', room: r.id, ...x });
      return !!r;
    } /* what he chooses while a saved room is open belongs to that room */,
    tun = {
      vorlesen: (x) => vorlesenTun(x),
      heben: (x) => hebenTun(x),
      mithoeren: (x) => mithoerenTun(x),
      dabei: (x) => dabeiTun(x),
      team: begleiter.menue,
      gestalt: (n) => {
        begleiter.waehle(n);
        merke('gestalt', n);
        freude = 1;
      },
      raeume: {
        name: () => (halle.jetzt ? T('Du bist in: {0}', halle.jetzt.title) : T('Alle Räume')),
        tu: () => {
          menue.schliesse();
          halle.setze(true);
        },
      },
      ist: (n) => begleiter.ist(n),
      sorte: (s) => {
        if (s) {
          sorte = s === sorte ? null : s;
          if (sorte)
            hinweis.zeige(
              'schaffen',
              T('Trigger halten: erschaffen'),
              (p) => {
                const h = zeiger.z.right.da ? zeiger.z.right : zeiger.z.left;
                if (!h.da || !sorte) return false;
                p.copy(h.ort).addScaledVector(h.richt, 0.12);
                p.y += 0.09;
              },
              { mal: 3, sek: 6 },
            );
        }
        return sorte;
      },
      musik: (a, r) => {
        if (a) {
          musik.waehle(a, r);
        }
        return musik.st.art;
      },
      stumm: () => musik.waehle(musik.st.art === 'aus' ? (musik.st.zuletzt ?? 'innen') : 'aus'),
      regler: (was, x) => {
        if (x !== undefined) musik.regle(was, x);
        return musik.st[was];
      },
      titel: () => wahl.titel(),
      wahl,
      stimmung: (s) => {
        if (s) {
          stimmung = halle.stimmung = s;
          if (!inRaum({ mood: s })) merke('stimmung', s);
          ort.stimme(s);
        }
        return stimmung;
      },
      sprache: (s) => {
        if (s) merkeSprache(s);
        if (s && s !== sprache) {
          menue.schliesse();
          (globalThis.erneuern?.() ?? Promise.resolve()).then((e) => {
            if (e?.was === 'getauscht') return;
            if (!maler.xr.isPresenting && !dinge.liste.length) return location.reload();
            api.neu = true;
            hinweis.zeige(
              'sprache',
              T('Die Sprache wechselt, sobald du VR verlässt'),
              (p) => {
                p.copy(gast).addScaledVector(blick, 1.2);
              },
              { mal: 1e9, sek: 5 },
            );
          });
        }
        return sprache;
      },
      fein: (x) => {
        if (x !== undefined) {
          fein = x;
          merke('fein', x ? '1' : '0');
          guete();
        }
        return fein;
      },
      stufe: (s) => {
        if (s === 'stille') {
          menue.schliesse();
          stille.setze(true);
        } else if (s) {
          stille.setze(false);
          werkstatt.stufen.setze(s);
        }
        return stille.an ? 'stille' : werkstatt.stufen.moeglich ? werkstatt.stufen.stufe : null;
      },
      stilleHell: (x) => {
        if (x !== undefined) stille.hell = x;
        return stille.hell;
      },
      rundgang: (x) => {
        if (!x) return fuehrung.laeuft;
        if (fuehrung.laeuft) fuehrung.ende();
        else {
          menue.schliesse();
          imBauen(() => fuehrung.beginne([], true));
        }
      },
      weg: () => dinge.alles(),
      zurueck: (x) => (x ? dinge.zurueck() : dinge.wiederDa),
    },
    menue = await werk.teil('menue', baueMenue, [werkstatt], (s, r) => baueMenue(s, r), { rufe: tun });
  // letting go of one thing: the B or Y button while holding it, a shake with the bare hand, the X key at the screen
  let xTaste = false;
  const taste = (e) => {
    if (e.code === 'KeyX' || e.code === 'Delete') xTaste = true;
  };
  addEventListener('keydown', taste);
  werk.kehr = [() => removeEventListener('keydown', taste), ...nachher];
  // A version that cannot come live is taken over by itself: when the visitor takes off the headset, or when nobody has touched the page for ten minutes. Never in the headset, and never while something created still stands here.
  let regung = performance.now();
  const regt = () => {
      regung = performance.now();
    },
    erneuere = () => {
      if (globalThis.raum?.neu && !maler.xr.isPresenting && !dinge.liste.length) location.reload();
    },
    geht = () => setTimeout(erneuere, 2500),
    wacht = setInterval(() => {
      if (performance.now() - regung > 600000) erneuere();
    }, 20000);
  for (const n of ['pointermove', 'pointerdown', 'keydown']) addEventListener(n, regt, { passive: true });
  maler.xr.addEventListener('sessionend', geht);
  werk.kehr.push(() => {
    for (const n of ['pointermove', 'pointerdown', 'keydown']) removeEventListener(n, regt);
    maler.xr.removeEventListener('sessionend', geht);
    clearInterval(wacht);
  });
  const schuettelt = (z, dt) => {
    const s = (z.schuettel ??= { n: 0, uhr: 0, r: new V() });
    if ((s.uhr -= dt) < 0) s.n = 0;
    if (z.schwung.length() > 0.9) {
      _a.copy(z.schwung).normalize();
      if (s.n === 0 || _a.dot(s.r) < -0.4) {
        s.n++;
        s.uhr = 0.42;
        s.r.copy(_a);
      }
    }
    return s.n >= 5 && !(s.n = 0);
  };
  const gestalt = lies('gestalt', 'orb');
  if (!erbe) {
    ki.sofort(NAMEN.includes(gestalt) ? gestalt : 'orb');
    dinge.lade();
  } else if (werk.ist('ki')) ki.sofort('orb');
  const _m = new THREE.Matrix4(),
    _q = new THREE.Quaternion(),
    gast = new V(),
    blick = new V(),
    _a = new V(),
    _r = new V(),
    hoer = {
      rede: 0,
      hoert: 0,
      eifer: 0.3,
      freude: 0,
      gezielt: false,
      umfeld: { dinge: dinge.liste, haende: [zeiger.z.left, zeiger.z.right] },
      puls: (z, kraft, ms) => zeiger.puls(z, kraft, ms),
    };
  const trifftKi = (z, eng = 1.05) => {
    _a.subVectors(ki.treffer.position, z.ort);
    const t = _a.dot(z.richt),
      r = ki.treffer.scale.x;
    if (t < 0) return null;
    const q = _a.addScaledVector(z.richt, -t).length();
    return q < r * eng + t * 0.01 ? Math.max(0.05, t - r) : null;
  };
  // the quick reach on the watch, touched with the right hand: what is the same everywhere. What this room can do stands at the other wrist (raummenue.js). Only what really does something belongs here; at most six, the rare things stay in the panel
  // one ear: in a room with an agent he talks to it (and "such nach …" still looks on the net), everywhere else it is the search as before
  // the ear opens when he lifts the wrist and looks at the watch (heben.js), as long as he has not switched that off
  let hebenAn = lies('heben', '1') === '1',
    stillDabei = lies('dabei-still', '0') === '1',
    oehrchen = '',
    rechts = false,
    seinPlatz = 0;
  const heben = baueHeben({
    ohr: {
      get hoert() {
        return gespraech.hoert || satz.hoert;
      },
      get gehoert() {
        return satz.hoert ? satz.gehoert : gespraech.gehoert;
      },
      sprich: (x) => satz.sprich(x),
      fertig: () => {
        gespraech.fertig();
        satz.fertig();
      },
      still: () => {
        gespraech.still();
        if (satz.hoert) satz.still();
      },
    },
  }); /* in the white room his sentence makes a new room, inside a room it goes to this room: satz.sprich knows which */
  // during a call the room listens along and takes only what is meant for it (mithoeren.js, anrede.mjs). A command is carried out, everything else goes the way of every sentence
  const mithoeren = baueMithoeren({
    sprache: OHREN[gesprochen].hoert,
    oeffne: ohrDazu,
    wem: async (t) => {
      const a = await fetch('./raeume', { method: 'POST', body: JSON.stringify({ do: 'whom', text: t }) });
      return a.ok ? a.json() : null;
    },
    nimm: (t) => {
      const d = deuteSatz(t, zuruf.gelernt);
      klang?.tipp?.();
      if (d?.art === 'befehl') d.tu();
      else satz.sag(t);
    },
    melde: (z) => {
      fetch('./leistung', { method: 'POST', body: JSON.stringify({ mithoeren: z }) }).catch(() => {});
    },
  });
  werk.kehr.push(() => mithoeren.raus());
  let hoertMit = false;
  const mithoerenTun = (x) => {
    if (x !== undefined) {
      halle.daten.along = x;
      fetch('./raeume', { method: 'POST', body: JSON.stringify({ do: 'along', on: x }) }).catch(() => {});
    }
    return halle.daten.along === true;
  };
  // reading aloud: on as soon as the voice is installed, unless he has switched it off. Lifting the wrist, the pause and leaving the room all silence it at once, so the ear never hears the room's own voice
  const vorlesen = baueVorlesen(musik, { gestalt: () => ki.gestalt });
  let liest = lies('vorlesen', ''),
    imAnruf = false;
  const liestVor = () => (liest === '' ? vorlesen.da === true : liest === '1');
  gespraech.aufAntwort = (t) => {
    if (liestVor() && !kern.offen && !imAnruf) vorlesen.lies(t);
  };
  werk.kehr.push(() => vorlesen.raus());
  const vorlesenTun = (x) => {
    if (x !== undefined) {
      liest = x ? '1' : '0';
      merke('vorlesen', liest);
      if (!x) vorlesen.halt();
    }
    return liestVor();
  };
  // the being comes along into every room he wants it in. Until he chooses, it is there everywhere except in the quiet room, which is meant to be empty
  const dabei = () => begleiter.da ?? halle.jetzt?.look?.company ?? (stille.an ? stillDabei : true),
    GESTALT = new Set(['ki']);
  const hebenTun = (x) => {
    if (x !== undefined) {
      hebenAn = x;
      merke('heben', x ? '1' : '0');
      if (!x) heben.aus();
    }
    return hebenAn;
  };
  const dabeiTun = (x) => {
    if (x !== undefined) {
      const r = halle.jetzt;
      if (x) begleiter.ruf();
      else begleiter.weg();
      if (r?.guest) return x;
      /* a room from somebody else stays as it came */ if (r) {
        r.look.company = x;
        inRaum({ company: x });
      } else if (stille.an) {
        stillDabei = x;
        merke('dabei-still', x ? '1' : '0');
      }
    }
    return dabei();
  };
  const sprechen = {
    id: 'suchen',
    get name() {
      return portal.offen.length && !portal.offen.some((p) => p.id === 'zuruf')
        ? T('Schließen')
        : gespraech.moeglich || satz.moeglich
          ? T('Sprechen')
          : T('Suchen');
    },
    an: () => zuruf.lauscht,
    tu: () => {
      if (portal.offen.length && !zuruf.lauscht) portal.zu();
      else if (satz.hoert || (satz.moeglich && !zuruf.lauscht)) satz.sprich();
      else if (gespraech.hoert || (gespraech.moeglich && !zuruf.lauscht)) gespraech.sprich();
      else zuruf.sprich();
    },
  };
  const schnell = [
    sprechen,
    begleiter.funke,
    {
      id: 'threads',
      name: 'Threads',
      an: () => threads.offen,
      tu: () => {
        if (menue.offen) menue.schliesse();
        if (threads.offen) threads.schliesse();
        else threads.oeffne(gast, blick);
      },
    },
    { id: 'weiss', name: T('Räume'), da: () => !!halle.jetzt, tu: () => kern.haken.weiss() }, // out of a saved room, back to the doors
    {
      id: 'menue',
      name: T('Menü'),
      an: () => menue.offen,
      tu: () => {
        threads.schliesse();
        if (menue.offen) menue.schliesse();
        else {
          menue.oeffne(gast, _a.copy(gast).add(blick));
          klang.auf();
        }
      },
    },
  ];
  zuruf.gelernt.splice(
    0,
    99,
    ...befehle({
      orte: { liste: () => orte.orte, reise: (id) => orte.reise(id) },
      stufe: { da: () => !!werkstatt.stufen?.moeglich, setze: (s) => werkstatt.stufen.setze(s) },
      zeige: (id) => zeigeOrt(id),
      menue: () => {
        threads.schliesse();
        menue.oeffne(gast, _a.copy(gast).add(blick));
      },
      threads: () => {
        if (menue.offen) menue.schliesse();
        threads.oeffne(gast, blick);
      },
    }),
  ); // what may be said after touching "Suchen"
  // in a saved quiet room its agent hears what he points at, as if he had said it, and the first question tells how one speaks here
  stille.wort = (was) =>
    gespraech.moeglich ? (gespraech.sag(was === 'weiter' ? T('Nächste Frage, bitte.') : T('Das genügt mir.')), true) : false;
  stille.anleitung = () =>
    !gespraech.moeglich
      ? ''
      : !welt.renderer.xr.isPresenting
        ? T('Schreib unten, was dir durch den Kopf geht.')
        : hebenAn && zuruf.kann
          ? T('Heb die Uhr vor die Augen und sprich.')
          : T('Tippe an der Uhr auf „Sprechen“.');
  // going into the quiet room: whatever is open or under way comes to an end first; music and lake grow quiet, the settings of the visitor stay as they are
  stille.aufWechsel = (an) => {
    begleiter.still(an);
    if (an) {
      if (menue.offen) menue.schliesse();
      threads.schliesse();
      if (fuehrung.laeuft) fuehrung.ende();
      if (orte.offen) orte.schliesse();
      if (werkstatt.zuZu) werkstatt.schliesse();
      sorte = null;
    }
  };
  // a landscape grows in front of the visitor: whatever else stood there closes first. In the concept stage the map steps back, and comes again when the landscape is gone
  // the study room: a question takes along what he reads, the answer stands beside it
  halle.aufSagt = (t) => {
    if (liestVor() && !imAnruf) vorlesen.lies(t);
  };
  halle.sagSatz = (t) => satz.sag(t);
  zuruf.gelernt.unshift((t) =>
    halle.an && halle.vorgestellt && (SAETZE.ja.test(t.toLowerCase()) || SAETZE.nein.test(t.toLowerCase()))
      ? () => halle.antworte(SAETZE.ja.test(t.toLowerCase()))
      : null,
  );
  gespraech.aufZurueck = (h) => quellen.merkeNoch(h.open ?? null);
  zuruf.gelernt.unshift((t) =>
    quellen.kannAnknuepfen && SAETZE.weiterDa?.test(t)
      ? () => {
          gespraech.weg();
          quellen.knuepfAn();
        }
      : null,
  );
  gespraech.wo = () => quellen.wo;
  gespraech.platz = (o) => quellen.platz(o);
  quellen.fragen = () => gespraech.sprich();
  quellen.sage = (t) => gespraech.sag(t);
  zuruf.gelernt.unshift((t) => quellen.satz(t));
  // flown to the view over the map only where the map is what he sees: not at the doors, not in a world of its own, not in the quiet, not among his sources
  const zeigeNah = (t) =>
      hinweis.zeige(
        'werden',
        t,
        (p) => {
          if (portal.daneben(p, 0.3)) return;
          p.copy(gast).addScaledVector(blick, 1.2);
          p.y -= 0.3;
        },
        { mal: 1e9, sek: Math.min(6, 2 + t.length * 0.05) },
      ),
    werden = baueWerden({
      halle,
      karte,
      gespraech,
      zuruf,
      vorlesen,
      portal,
      klang,
      stufen: () => werkstatt.stufen,
      liestVor: () => liestVor() && !imAnruf,
      zeige: zeigeNah,
      verbirg: () => hinweis.weg(),
    });
  gespraech.aufGelenkt = (a) => werden.sagt(a);
  const vorPlatz = gespraech.platz;
  erschaffen.wohin = (a) => {
    if (halle.an) return false;
    if (werkstatt.stufen.stufe === 'konzept') {
      const q = [...karte.punkte.values()].filter((q) => q.id !== 'kern').at(-1);
      if (q) a.copy(q.welt);
      return !!q;
    }
    const q = portal.plaetze.find((q) => q.id && q.ziel && q.d.werk);
    if (q) a.copy(q.g.position);
    return !!q;
  };
  gespraech.platz = (a) => {
    const v = vorPlatz?.(a);
    if (v) return v;
    if (!halle.an && werkstatt.stufen.stufe === 'konzept' && karte.offen) {
      a.subVectors(karte.lage.p, gast).setY(0);
      if (a.lengthSq() < 0.04) return null;
      a.normalize().multiplyScalar(1.4).add(gast);
      a.y = gast.y - 0.74;
      return 1.7;
    }
    return portal.daneben(a) ? 0.98 : null;
  };
  /* over the map no words: they stand below it, like at a lectern */ werk.kehr.push(() => werden.raus());
  let warKonzept = false,
    rueckt = -1,
    warOrt = null;
  karte.frei = () =>
    !halle.an &&
    !welten.drin &&
    !stille.an &&
    !landschaft.offen &&
    !['universe', 'music', 'stars', 'game', 'study'].includes(halle.jetzt?.type);
  let karteWar = false;
  landschaft.aufWechsel = (an) => {
    if (an) {
      if (menue.offen) menue.schliesse();
      threads.schliesse();
      if (orte.offen) orte.schliesse();
      sorte = null;
      if (werkstatt.stufen?.stufe === 'konzept') {
        karteWar = true;
        werkstatt.stufen.setze('entwickeln');
      }
    } else if (karteWar) {
      karteWar = false;
      werkstatt.stufen?.setze('konzept');
    }
  };
  // the white room with the doors: whatever is open comes to an end first. Through a door the room behind it takes on its own look
  halle.stimmung = stimmung;
  const knips = baueSchnappschuss(szene, maler),
    DEINS = [
      'zeiger',
      'haende',
      'menue',
      'uhr',
      'raummenue',
      'zuruf',
      'hinweis',
      'halle',
      'kern',
      'threads',
      'gespraech',
      'satz',
      'einstieg',
      'ki',
      'funken' /* it comes along into the white room */,
    ];
  halle.aufWechsel = (an, anfang) => {
    if (!an) return;
    if (!anfang && halle.jetzt && !halle.jetzt.guest) {
      const id = halle.jetzt.id,
        s = halle.daten.scene ? erschaffen.stand() : null,
        o = gast.clone();
      let g = Math.atan2(-blick.x, -blick.z);
      if (s?.da && erschaffen.dinge.length) {
        o.set(s.p.x, gast.y, s.p.z);
        g = s.gier;
      }
      knips
        .nimm(
          o,
          g,
          DEINS.flatMap((n) => [...(api.werk?.teile.get(n)?.dinge ?? [])]),
        )
        .then((data) => data && halle.sende({ do: 'picture', room: id, data }))
        .catch(() => {});
    }
    for (const f of [
      () => menue.offen && menue.schliesse(),
      () => threads.schliesse(),
      () => fuehrung.laeuft && fuehrung.ende(),
      () => orte.offen && orte.schliesse(),
      () => werkstatt.zuZu && werkstatt.schliesse(),
      () => !anfang && portal.offen.length && portal.zu() /* what an agent has put there before the page was open stays */,
    ])
      try {
        f();
      } catch (e) {
        console.error('Weißer Raum', e);
      }
    sorte = null;
  };
  halle.aufBetreten = (r) => {
    if (!r) return;
    const s = ort.stimmungen.includes(r.look?.mood) ? r.look.mood : lies('stimmung', 'nacht'),
      g = begleiter.gestalt ?? (NAMEN.includes(r.look?.shape) ? r.look.shape : lies('gestalt', 'orb'));
    if (ort.stimmungen.includes(s) && s !== stimmung) {
      stimmung = halle.stimmung = s;
      ort.stimme(s);
    }
    if (NAMEN.includes(g) && g !== ki.gestalt) ki.wechsle(g);
  };
  // a room to create in: his words stand there as light, and out of them grows what he meant
  {
    const v = gespraech.platz;
    gespraech.platz = (a) => v?.(a) || satz.platz(a);
  }
  halle.hoere = () => satz.sprich();
  halle.einstieg = einstieg;
  satz.aufGesagt = () => einstieg.gesagt();
  zuruf.gelernt.unshift((t) => einstieg.befehl(t));
  gespraech.aufSatz = (t, wo) => welten.satz(t) || erschaffen.satz(t, wo);
  if (welten.welt.game) {
    gespraech.woanders = (t) => (welten.drin && welten.art === 'game' ? welten.welt.game.zeigtStand(t) : false);
    welten.welt.game.sprich = () => gespraech.sprich();
    welten.welt.game.neige = (x) => gehen.zieh(0, x);
    Object.defineProperty(gehen, 'still', { configurable: true, get: () => !!welten.welt.game?.drin });
  }
  gespraech.leerWort = () => {
    const w = erschaffen.leerWort();
    return einstieg.an && erschaffen.dinge.length ? '' : w;
  };
  /* the guide says it at its end */ gespraech.aufNiemand = () => erschaffen.niemand();
  erschaffen.eigenerHimmel = () => !!weite.soll;
  erschaffen.aufStimmung = () => halle.aufBetreten(halle.jetzt);
  erschaffen.aufHinweis = (t) => halle.aufHinweis(t); // nothing stands here yet: the being asks, in its voice. In a call Claude is talking to him anyway. Only without any voice a few words come, near him, and go by themselves, the first two times
  gespraech.imAnruf = () => imAnruf;
  gespraech.darfLauschen = () =>
    !['wartet', 'startet', 'hoert'].includes(
      mithoeren.stand,
    ) /* the ear that listens along hears his answer too, and tells it from a sentence for the call */ &&
    maler.xr.isPresenting &&
    hebenAn &&
    zuruf.kann &&
    !vorlesen.spricht &&
    !werden.schreibtMit &&
    !kern.offen &&
    !menue.offen &&
    !threads.offen &&
    !uhr.offen &&
    !portal.fremd.length &&
    !werkstatt.offen;
  erschaffen.aufLeer = () => {
    if (satz.belegt || einstieg.an || imAnruf || gespraech.hoert || halle.jetzt?.work || werkstatt.stufen.stufe === 'konzept') return;
    /* he has said it already */ if (liestVor()) {
      vorlesen.lies(T('Was soll hier entstehen?'));
      return;
    }
    const wie =
      !welt.renderer.xr.isPresenting || !gespraech.moeglich
        ? ''
        : hebenAn && zuruf.kann
          ? T('Heb die Uhr vor die Augen und sprich.')
          : T('Tippe an der Uhr auf „Sprechen“.');
    hinweis.zeige(
      'leer',
      wie || T('Was soll hier entstehen?'),
      (p) => {
        p.copy(gast).addScaledVector(blick, 1.2);
        p.y -= 0.3;
      },
      { mal: 2, sek: 4 },
    );
  };
  halle.aufHinweis = (t) =>
    hinweis.zeige(
      'halle',
      t,
      (p) => {
        p.copy(gast).addScaledVector(blick, 1.2);
        p.y -= 0.26; /* below what stands in front of him, the question of the quiet room for one */
      },
      { mal: 1e9, sek: 5 },
    );
  halle.sprich = (f) => zuruf.satz(f);
  halle.schweig = () => zuruf.ende();
  const imBauen = (f) => {
    if (werkstatt.stufen.stufe !== 'konzept') return f();
    werkstatt.stufen.setze('entwickeln');
    const ab = performance.now() + 1500,
      p = () => (performance.now() < ab || flug.fliegt ? void setTimeout(p, 200) : f());
    p();
    return true;
  }; // the places are there to be walked, not the map: first back from it, then the walk begins
  zuruf.gelernt.unshift((t) => (SAETZE.stille?.test(t) ? () => stille.setze(true) : null));
  zuruf.gelernt.unshift((t) => {
    const l = halle.an && Object.entries(SAETZE.weissLicht ?? {}).find(([, r]) => r.test(t))?.[0];
    if (l)
      return () => {
        const i = halle.lichter,
          dunkel = ['bright', 'dusk', 'night'],
          j = dunkel.indexOf(halle.licht);
        halle.licht =
          l === 'darker' ? dunkel[Math.min(2, j + 1)] : l === 'lighter' ? dunkel[Math.max(0, j - 1)] : i.includes(l) ? l : halle.licht;
      };
    if (SAETZE.raeume?.test(t)) return () => halle.setze(true);
    if (SAETZE.neuerRaum?.test(t))
      return () => {
        halle.setze(true);
        halle.neu();
      };
    const w = SAETZE.raum?.exec(t)?.[1]?.toLowerCase().trim(),
      r = w && halle.daten.rooms.find((r) => r.title.toLowerCase() === w || (w.length > 3 && r.title.toLowerCase().includes(w)));
    return r ? () => halle.betritt(r.id) : null;
  });
  // while a landscape stands there, its own sentences come first ("Jahr 7", "Strom auf 80"); a question that is said there goes to the AI together with what is being pointed at
  zuruf.gelernt.unshift(
    (t) =>
      quellen.vor(t) ??
      (!landschaft.offen || stille.an
        ? null
        : SAETZE.landschaftZu?.test(t)
          ? () => landschaft.zu()
          : SAETZE.landschaftFrage?.test(t)
            ? () => landschaft.frage(landschaft.wahl, t)
            : landschaft.satz(t)
              ? () => {}
              : null),
  );
  zuruf.gelernt.unshift((t) => {
    const f = fuehrung.befehl(t);
    return f && (() => (SAETZE.ende.test(t.toLowerCase()) || SAETZE.nein.test(t.toLowerCase()) ? f() : imBauen(f)));
  }); // "führ mich herum", "weiter", "stopp"
  zuruf.gelernt.unshift((t) => begleiter.befehl(t));
  // what can be shown here: a world says it itself (ziele), on the lake it is the places
  begleiter.quellen.push(
    () => (welten.drin ? (welten.welt[welten.art].ziele?.() ?? []) : null),
    () => {
      const da = teil.quellen?.da,
        l = [...(da ? (teil.quellen.ziele?.() ?? []) : []), ...(landschaft.ziele?.() ?? [])];
      return da || l.length ? l : null;
    },
    () => (stille.an || werkstatt.stufen?.stufe === 'konzept' ? [] : null),
    () => orte.orte.map((o) => ({ id: o.id, name: o.name, wo: (v) => v.copy(orte.platz(o.id).licht) })),
  );
  // what the flat right hand (or B, Y) stops or closes: the first entry that can be stopped now. New ones go in front.
  // nurHand: the controller keeps B and Y there for what they did before (sinking, closing the portal it points at)
  const halte = [
    { id: 'satz', geht: () => halle.an && (satz.hoert || satz.phase === 'steht'), tu: () => satz.still() },
    { id: 'einstieg', geht: () => einstieg.an && !halle.an && !gespraech.offen, tu: () => einstieg.ende() },
    { id: 'halle', geht: () => halle.an && halle.ansicht !== 'tueren', tu: () => halle.zurueck() },
    {
      id: 'gespraech',
      geht: () => (gespraech.offen || vorlesen.spricht) && !menue.offen && !portal.fremd.length,
      tu: () => {
        vorlesen.halt();
        werden.lass();
        if (gespraech.hoert && !gespraech.lauscht) gespraech.sprich();
        else gespraech.weg();
      },
    },
    { id: 'portal', nurHand: true, geht: () => portal.offen.length > 0, tu: () => portal.zu() },
    { id: 'werkstatt', geht: () => werkstatt.zuZu, tu: () => werkstatt.schliesse() },
    { id: 'menue', geht: () => menue.offen, tu: () => menue.schliesse() },
    { id: 'threads', geht: () => threads.offen, tu: () => threads.schliesse() },
    { id: 'quellen', geht: () => quellen.offen && !halle.an && !stille.an, tu: () => quellen.zurueck() },
    { id: 'landschaft', geht: () => landschaft.offen && !stille.an, tu: () => landschaft.zu() },
    { id: 'orte', geht: () => orte.offen && !haende.karte, tu: () => orte.schliesse() },
    { id: 'karte', nurHand: true, geht: () => karte.offen && karte.weitWeg, tu: () => karte.zeig(null) },
    { id: 'rundgang', geht: () => fuehrung.fragt, tu: () => fuehrung.nein('hand') },
    { id: 'flug', geht: () => !!flug.fliegt, tu: () => flug.halt() },
  ];
  halte.unshift(kern.haltZu);
  halte.push(kern.halt);
  // the menu of the room, at the wrist without the watch
  const handlungen = baueHandlungen({
    erschaffen,
    werden,
    orte,
    fuehrung,
    werkstatt,
    menue,
    threads,
    dinge,
    stille,
    gespraech,
    halle,
    quellen,
    landschaft,
    welten,
    oeffne: {
      orte: () => orte.oeffne(gast, blick),
      menue: () => {
        if (!menue.offen) {
          menue.oeffne(gast, _a.copy(gast).add(blick));
          klang.auf();
        }
      },
    },
  });
  kern.haken.lage = (id) => handlungen.lage(id);
  kern.haken.belegt = () => raummenue.offen;
  Object.assign(kern.haken, {
    weiss: () => {
      stille.an && stille.setze(false);
      halle.setze(true);
    },
    imWeiss: () => halle.an,
    hell: () => halle.hell,
    stumm: () =>
      (halle.an && halle.ansicht !== 'tueren') ||
      satz.belegt ||
      satz.lage !== 'nichts' ||
      einstieg.an ||
      (!welt.renderer.xr.isPresenting && portal.offen.some((p) => p.werk)) /* on the screen these words would lie over the thing */,
    aktiv: () => api.kern === kern,
    uhr: () => uhr.offen || raummenue.offen,
    raeume: () => {
      for (const f of [
        () => menue.offen && menue.schliesse(),
        () => threads.schliesse(),
        () => orte.offen && orte.schliesse(),
        () => flug.halt(),
        () => gehen.v.set(0, 0, 0),
      ])
        try {
          f();
        } catch (e) {
          console.error('Pause', e);
        }
    },
  });
  const huete = () => {
    halle.kern = kern;
    kern.schuetze(
      {
        satz,
        einstieg,
        welten,
        werkstatt,
        karte,
        landschaft,
        quellen,
        stille,
        portal,
        dinge,
        funken,
        orte,
        fuehrung,
        erinnern,
        holen,
        spielen,
        threads,
        hinweis,
        musik,
        begleiter,
      },
      () => !!api.schritt?.echt,
    );
  };
  if (!erbe) huete(); // in a live update only once this room really takes over
  const bediene = (z, dt) => {
    if (z.schafft && z.schafft.zustand !== 'funken') z.schafft = null;
    if (z.haelt && z.haelt.zustand !== 'da') z.haelt = null;
    if (!z.da) {
      if (z.seite !== 'maus') gehen.sperre[z.seite] = false;
      if (z.schafft) {
        dinge.vollende(z.schafft);
        z.schafft = null;
      }
      if (z.haelt) dinge.lasse(z);
      landschaft.bediene(z, dt);
      z.zieht = false;
      zeiger.zeige(z, 0, dt);
      return null;
    }
    if (z.seite !== 'maus') gehen.sperre[z.seite] = !!z.schafft;
    if (z.schafft) {
      const d = z.schafft;
      if (z.stick && Math.abs(z.stick.x) > 0.75) {
        if (!z.kippt) {
          z.kippt = true;
          sorte = SORTEN[(SORTEN.indexOf(sorte) + Math.sign(z.stick.x) + SORTEN.length) % SORTEN.length];
          funken.entlasse(d.funken);
          d.punkte = null;
          const w = d.wachs;
          dinge.verwirf(d);
          z.schafft = dinge.beginne(sorte, z.spitze, Math.atan2(gast.x - z.spitze.x, gast.z - z.spitze.z));
          z.schafft.wachs = w;
          klang.tipp();
        }
      } else z.kippt = false;
      dinge.halte(z.schafft, z.spitze, dt);
      zeiger.puls(z, Math.min(0.25, 0.04 + z.schafft.wachs * 0.03), 12);
      if (z.ende) {
        dinge.vollende(z.schafft, z.schwung.clone().multiplyScalar(0.8));
        zeigeDarauf(z.schafft);
        zeiger.puls(z, 0.7, 60);
        freude = 1;
        z.schafft = null;
      }
      zeiger.zeige(z, 0, dt);
      return null;
    }
    const bTaste = z.sinkt && !z.bWar;
    z.bWar = z.sinkt;
    if (z.haelt) {
      const d = z.haelt;
      if (bTaste || (z.hand && schuettelt(z, dt)) || (z.seite === 'maus' && xTaste)) {
        z.keinSinken = true;
        dinge.loese(d, true);
        z.haelt = null;
        zeiger.puls(z, 0.5, 90);
        hinweis.zeige(
          'zurueck',
          T('Zurückholen: im Bedienfeld unter Erschaffen'),
          (p) => {
            p.copy(d.g.position);
            p.y += d.M + 0.1;
          },
          { mal: 3 },
        );
        return null;
      }
      if (z.greiftMit === 'druck' ? z.ende : z.greifEnde) dinge.lasse(z);
      zeiger.zeige(z, 0, dt);
      return null;
    }
    if (z.zieht) {
      if (z.tippt) {
        if (z.ende && z.kurz && !haende.redet) {
          orte.reise(z.tippt.id);
          klang.waehlt();
        }
      }
      if (z.ende) {
        z.zieht = false;
        z.tippt = null;
      }
      zeiger.zeige(z, 0, dt);
      return null;
    }
    const inWerkstatt = () => {
      const w = werkstatt.bediene(z);
      if (!w) return false;
      if (w.puls) zeiger.puls(z, ...w.puls);
      zeiger.zeige(z, w.weit, dt);
      return true;
    };
    if (werkstatt.haelt && inWerkstatt()) return null; // a globe that is being held
    const inKarte = () => {
      if (karte.offen && z.start && z.hand && haende.redet && !z.kartenPunkt) {
        zeiger.zeige(z, 0, dt);
        return true;
      }
      const q = karte.bediene(z, dt, zeiger);
      if (!q) return false;
      zeiger.zeige(z, q.weit, dt);
      return true;
    };
    if (karte.hat(z.seite) && inKarte()) return null; // a point or the whole map in the hand
    if (z.regler) {
      const m = menue.schiebe(z.regler, z.ort, z.richt);
      if (z.ende || !m) z.regler = null;
      zeiger.zeige(z, m?.weit ?? 0, dt);
      return m;
    } // a slider follows the ray as long as the trigger is held
    if (portal.haelt(z)) {
      const w = portal.bediene(z, dt, 1e9, { puls: zeiger.puls, sperre: gehen.sperre });
      zeiger.zeige(z, w?.weit ?? 0, dt);
      return null;
    } // a portal that is being carried or scrolled
    const inThreads = () => {
      const q = threads.bediene(z, dt, { puls: zeiger.puls, tipp: () => klang.waehlt(), sperre: gehen.sperre });
      if (!q) return false;
      zeiger.zeige(z, q.weit, dt);
      return true;
    };
    if (threads.haelt(z) && inThreads()) return null; // the list of threads that is being pulled
    const inLand = () => {
      const q = landschaft.bediene(
        z.hand && haende.redet && (z.start || z.fasstStart) ? { ...z, start: false, fasstStart: false } : z,
        dt,
        { puls: (h, k, ms) => zeiger.puls(h, k, ms) },
      );
      if (!q) return false;
      zeiger.zeige(z, q.weit, dt);
      return true;
    };
    if (landschaft.haelt(z) && inLand()) return null; // a hill that is being pulled, the time that is being turned
    const m = menue.triff(z.ort, z.richt);
    if (m) {
      if (m.knopf && m.knopf !== z.war) {
        zeiger.puls(z, 0.15, 10);
        klang.tipp();
      }
      z.war = m.knopf;
      if (z.start && m.knopf) {
        if (m.knopf.regler) {
          z.regler = m.knopf;
          menue.schiebe(z.regler, z.ort, z.richt);
        } else menue.druecke(m.knopf);
        klang.waehlt();
        zeiger.puls(z, 0.5, 30);
      }
      zeiger.zeige(z, m.weit, dt);
      return m;
    }
    z.war = null;
    if (halle.offen) {
      const q = menue.offen ? null : halle.bediene(z);
      if (q?.neu) {
        zeiger.puls(z, 0.15, 10);
        klang.tipp();
      }
      if (q && z.start) zeiger.puls(z, 0.5, 30);
      zeiger.zeige(z, q?.weit ?? 0, dt);
      z.linie.visible = false;
      return null;
    }
    if (welten.drin && !portal.offen.length && !threads.offen) {
      if (menue.offen && z.start) menue.schliesse();
      const q = menue.offen || (z.hand && haende.redet) ? null : welten.bediene(z, haende);
      if (q?.gewaehlt) zeiger.puls(z, 0.5, 30);
      zeiger.zeige(z, q?.weit ?? 0, dt);
      if (!q) z.linie.visible = false;
      return null;
    }
    if (stille.offen && !portal.offen.length) {
      if (menue.offen && z.start) menue.schliesse();
      const q = menue.offen ? null : stille.bediene(z);
      zeiger.zeige(z, q?.weit ?? 0, dt);
      if (!q) z.linie.visible = false;
      return null;
    }
    {
      const q = menue.offen || portal.fremd.length ? null : einstieg.bediene(z.hand && haende.redet ? { ...z, start: false } : z);
      if (q) {
        if (q.neu) {
          zeiger.puls(z, 0.15, 10);
          klang.tipp();
        }
        if (z.start) zeiger.puls(z, 0.5, 30);
        zeiger.zeige(z, q.weit, dt);
        return null;
      }
    }
    {
      const q = menue.offen || portal.fremd.length ? null : gespraech.bediene(z);
      if (q) {
        if (q.neu) {
          zeiger.puls(z, 0.15, 10);
          klang.tipp();
        }
        if (z.start) zeiger.puls(z, 0.5, 30);
        zeiger.zeige(z, q.weit, dt);
        return null;
      }
    }
    if (!menue.offen && werkstatt.offen && inWerkstatt()) return null;
    if (threads.offen && !menue.offen && !(z.start && z.hand && haende.redet) && inThreads()) return null;
    if (portal.offen.length && !menue.offen && werkstatt.runde?.offen) {
      const q = werkstatt.runde.bediene(z);
      if (q) {
        if (q.puls) zeiger.puls(z, ...q.puls);
        zeiger.zeige(z, q.weit, dt);
        return null;
      }
    }
    if (!portal.offen.length) z.portalWar = null;
    else {
      const po = portal.bediene(z, dt, Math.min(trifftKi(z) ?? 1e9, dinge.suche(z.ort, z.richt, z.seite !== 'maus')?.weit ?? 1e9), {
        puls: zeiger.puls,
        sperre: gehen.sperre,
      });
      if (po) {
        zeiger.zeige(z, po.weit, dt);
        return null;
      }
    } // an open portal hides the map and the places behind it
    if (erschaffen.zeigt && !menue.offen) {
      const q = erschaffen.bediene(z.hand && haende.redet ? { ...z, start: false } : z);
      if (q) {
        if (q.neu) {
          zeiger.puls(z, 0.15, 10);
          klang.tipp();
        }
        if (z.start) zeiger.puls(z, 0.5, 30);
        zeiger.zeige(z, q.weit, dt);
        return null;
      }
    } // the few quiet words to begin with
    if (quellen.da && !menue.offen && !sorte) {
      const q = quellen.bediene(z.hand && haende.redet ? { ...z, start: false } : z);
      if (q) {
        if (q.neu) {
          zeiger.puls(z, 0.15, 10);
          klang.tipp();
        }
        if (q.gewaehlt) zeiger.puls(z, 0.5, 30);
        zeiger.zeige(z, q.weit, dt);
        return null;
      }
    } // the sources and the open page
    if (
      landschaft.offen &&
      !menue.offen &&
      !sorte &&
      trifftKi(z, 0.45) === null &&
      !dinge.suche(z.ort, z.richt, z.seite !== 'maus') &&
      inLand()
    )
      return null; // before the places behind it; the space around a bird that waits beside it does not cover the land
    if (!menue.offen && !werkstatt.offen && inWerkstatt()) return null;
    if (
      !menue.offen &&
      !sorte &&
      (z.fasstStart || trifftKi(z) === null) &&
      !(z.start && dinge.suche(z.ort, z.richt, z.seite !== 'maus')) &&
      inKarte()
    )
      return null;
    z.ueber = -1;
    const o = flug.fliegt || menue.offen || werkstatt.offen || werkstatt.stufen.stufe === 'konzept' ? null : orte.triff(z);
    if (o && (o.karte || !orteZiel)) orteZiel = o;
    if (o?.karte) {
      if (z.start) {
        orte.reise(o.id);
        klang.waehlt();
        zeiger.puls(z, 0.5, 30);
      }
      zeiger.zeige(z, o.weit, dt);
      return null;
    } // the little map over the left hand
    if (z.ende && z.daneben) {
      z.daneben = false;
      if (z.kurz && !haende.redet) menue.schliesse();
      return null;
    }
    const k = trifftKi(z);
    if (k !== null) hoer.gezielt = true;
    const d = dinge.suche(z.ort, z.richt, z.seite !== 'maus');
    if (z.start || z.greifStart) {
      if (d && (k === null || d.weit < k)) {
        z.greiftMit = z.start ? 'druck' : 'griff';
        dinge.greife(d.d, z);
        const g = d.d;
        hinweis.zeige(
          z.hand ? 'halten-hand' : 'halten',
          z.seite === 'maus'
            ? T('Taste X: auflösen')
            : z.hand
              ? T('Schütteln: auflösen')
              : T('{0} drücken: auflösen', z.seite === 'left' ? 'Y' : 'B'),
          (p) => {
            if (z.haelt !== g) return false;
            p.copy(g.g.position);
            p.y += g.M + Math.min(0.6, g.R) + 0.06;
          },
          { mal: 5 },
        );
        zeiger.puls(z, 0.5, 30);
        return null;
      }
      if (z.start && k !== null) {
        if (z.hand && haende.redet) return null;
        if (fuehrung.fragt && fuehrung.ja('trigger')) {
          zeiger.puls(z, 0.5, 30);
          return null;
        }
        if (menue.offen) menue.schliesse();
        else {
          menue.oeffne(gast, ki.treffer.position);
          klang.auf();
        }
        zeiger.puls(z, 0.5, 30);
        return null;
      }
      if (z.start && menue.offen) {
        if (z.hand) z.daneben = true;
        else menue.schliesse();
        return null;
      }
      if (z.start && o && !sorte) {
        if (z.hand) {
          z.zieht = true;
          z.tippt = { id: o.id, uhr: 0, weg: 0 };
        } else {
          orte.reise(o.id);
          klang.waehlt();
          zeiger.puls(z, 0.5, 30);
        }
        return null;
      } // a place out on the lake: a bare hand taps, for a long pinch still pulls the visitor through the air
      if (z.start && z.hand && (z.seite === 'left' || !sorte)) {
        z.zieht = true;
        return null;
      }
      if (z.start && !sorte) {
        if (z.seite !== 'maus')
          hinweis.zeige(
            'leer',
            T('Zum Erschaffen im Bedienfeld etwas auswählen'),
            (p) => {
              p.copy(z.ort).addScaledVector(z.richt, 0.35);
              p.y += 0.06;
            },
            { mal: 2 },
          );
      } else if (z.start) {
        z.schafft = dinge.beginne(sorte, z.spitze, Math.atan2(gast.x - z.spitze.x, gast.z - z.spitze.z));
        freude = 0.6;
      }
    }
    zeiger.zeige(z, d && (k === null || d.weit < k) ? Math.max(0.05, d.weit) : (k ?? 0), dt);
    return null;
  };
  const vorTueren = [
      sprechen,
      { id: 'ruft', name: T('Öffnen'), da: () => halle.wartende.length > 0, tu: () => halle.betritt(halle.wartende[0].id) },
      { id: 'licht', name: T('Licht'), tu: () => halle.lichtWeiter() },
      {
        id: 'menue',
        name: T('Menü'),
        an: () => menue.offen,
        tu: () => {
          if (menue.offen) menue.schliesse();
          else menue.oeffne(gast, _a.copy(gast).add(blick));
        },
      },
    ],
    uhrLage = (lage) => ({
      ...lage,
      arbeiten: halle.wartende.map((r) => ({
        id: 'raum-' + r.id,
        titel: r.title,
        zustand: r.needs.kind === 'answer' ? 'braucht' : 'fertig',
        was: r.needs.text,
        seit: 0,
      })),
    }),
    uhrKopf = () => {
      const n = halle.wartende.filter((r) => r.needs.kind === 'answer').length;
      return {
        text: n ? T(n === 1 ? '1 Raum wartet auf dich' : '{0} Räume warten auf dich', n) : T('Gerade wartet kein Raum auf dich'),
        wartet: n > 0,
      };
    },
    /* in the white room the watch speaks of the rooms, not of the threads */ raus = [
      sprechen,
      begleiter.funke,
      { id: 'raeume', name: T('Verlassen'), tu: () => (halle.jetzt ? kern.haken.weiss() : stille.setze(false)) },
      {
        id: 'menue',
        name: T('Menü'),
        an: () => menue.offen,
        tu: () => {
          if (menue.offen) menue.schliesse();
          else menue.oeffne(gast, _a.copy(gast).add(blick));
        },
      },
    ]; // on the watch while the quiet room is closed around him
  const z_haelt = (z) =>
    z.haelt ||
    z.schafft ||
    z.zieht ||
    z.regler ||
    werkstatt.haelt ||
    karte.hat(z.seite) ||
    portal.haelt(z) ||
    threads.haelt(z) ||
    landschaft.haelt(z); // this hand has something in it
  const ordne = () => {
    const s = [...NAMEN];
    return s[(s.indexOf(ki.gestalt) + 1) % s.length];
  };
  // frame rate: shown in the menu, and written down by the server every five seconds while the headset is on
  // (the middle and the slowest picture times tell apart a card that is too slow from a clock that ticks too coarsely)
  // what the headset really sends for each hand: written once at every change, so that hands passed on as controllers can be told apart
  // the models of the controllers are solid, and solid things are drawn first: every world with a shell of its own (the doors, the universe, the music, the quiet) then painted over them. So they are drawn after all of that. Their materials arrive late and change with the controller, so it is looked at again and again
  let koerperUhr = 1;
  const fest = new WeakSet(),
    koerperVorn = (dt) => {
      if ((koerperUhr += dt) < 0.5) return;
      koerperUhr = 0;
      welt.player.traverse((o) => {
        if (!o.isMesh || o.renderOrder === 88) return;
        const l = Array.isArray(o.material) ? o.material : [o.material];
        if (l.some((m) => !m || m.isShaderMaterial || (m.transparent && !fest.has(m)))) return;
        o.renderOrder = 88;
        for (const m of l)
          if (!m.transparent) {
            fest.add(m);
            m.transparent = true;
            m.depthWrite = true;
            m.needsUpdate = true;
          }
      });
    };
  let eingabeAlt = '',
    eingabeUhr = 0;
  const meldeEingabe = (dt) => {
    if ((eingabeUhr += dt) < 1) return;
    eingabeUhr = 0;
    const s = maler.xr.getSession();
    if (!s) {
      eingabeAlt = '';
      return;
    }
    const eingabe = [...s.inputSources].map((q) => ({
        seite: q.handedness,
        hand: !!q.hand,
        art: q.targetRayMode,
        profile: [...q.profiles],
        tasten: q.gamepad?.buttons.length ?? 0,
      })),
      text = JSON.stringify(eingabe);
    if (text === eingabeAlt) return;
    eingabeAlt = text;
    fetch('./leistung', { method: 'POST', body: JSON.stringify({ eingabe, darf: [...(s.enabledFeatures ?? [])] }) }).catch(() => {});
  };
  // the being points at a place because somebody asked for it: The visitor himself after "Suchen", or a Claude on this PC (stand/zeig.json)
  const zeigeOrt = (wen) => {
    const w = String(wen ?? '').toLowerCase(),
      o = orte.orte.find((o) => o.id === w) ?? orte.orte.find((o) => o.name.toLowerCase() === w);
    return !!o && !!ki.zeige?.((v) => v.copy(orte.platz(o.id).licht), { dauer: 5 });
  };
  const aufZeig = (e) => {
    try {
      const d = JSON.parse(e.data),
        geht =
          'tu' in d
            ? kern.tu(d.tu)
            : 'hole' in d
              ? d.hole
                ? holen.hole(d.hole)
                : holen.heim()
              : 'fuehre' in d
                ? d.fuehre === null
                  ? fuehrung.ende()
                  : imBauen(() => fuehrung.beginne(d.fuehre))
                : d.geste
                  ? ki.geste?.(d.geste) !== false && !!ki.geste
                  : begleiter.zeig(d.auf) || zeigeOrt(d.auf);
      fetch('./leistung', {
        method: 'POST',
        body: JSON.stringify({
          zeig: 'tu' in d ? 'tu ' + d.tu : 'hole' in d ? 'holen' : 'fuehre' in d ? 'rundgang' : d.auf || d.geste,
          geht,
          gestalt: ki.gestalt,
        }),
      }).catch(() => {});
    } catch (f) {
      console.error('Zeigen', f);
    }
  };
  if (draht.quelle) {
    draht.quelle.removeEventListener('zeig', draht.quelle.zeiger);
    draht.quelle.addEventListener('zeig', (draht.quelle.zeiger = aufZeig));
  } // the line outlives a live update, so there is only ever one listener
  // what the visitor has just made is worth a look: the being points at it, at most once a minute, never on a journey, and only at small things it can reach without touching them
  let zeigteAuf = -60;
  function zeigeDarauf(d) {
    const w = d.g.position.distanceTo(gast);
    if (zeit - zeigteAuf < 60 || flug.reise || w < 0.9 || w > 3.4 || (d.M ?? 0) > 0.2) return;
    if (
      ki.zeige?.((v) => {
        if (d.zustand !== 'geht') v.copy(d.g.position);
      })
    )
      zeigteAuf = zeit;
  }
  // A mistake in the movements of the being must never stop the room: it gathers as the orb, whose movements know nothing of the others, and takes its shape again a little later. A version on probation still fails openly.
  let kiFehler = 0,
    wieder = null;
  const lebe = (dt) => {
    hoer.belegt = menue.offen || werkstatt.offen || threads.offen;
    hoer.leer = !halle.an && ((weite.an && weite.werte.ground <= 0.02) || welten.art === 'universe');
    /* no ground: it does not land */ try {
      ki.bild(dt, zeit, gast, Math.atan2(-blick.x, -blick.z), hoer);
    } catch (e) {
      if (api.schritt.echt) throw e;
      if (kiFehler++ < 3) console.error(e);
      const n = ki.gestalt;
      holen.heim();
      spielen.ab('Fehler');
      fuehrung.ende('Fehler');
      ki.sofort('orb');
      if (n !== 'orb' && kiFehler < 9) wieder = { n, t: 2.5 };
    }
    if (wieder && (wieder.t -= dt) < 0) {
      const { n } = wieder;
      wieder = null;
      if (ki.gestalt === 'orb') ki.wechsle(n);
    }
  };
  let mZeit = 0,
    mBilder = 0,
    mLang = 0,
    mMal = 0;
  const mDauer = [],
    messe = (dt) => {
      mZeit += dt;
      mBilder++;
      mDauer.push(dt * 1000);
      if (dt > 0.0155) mLang++;
      if (mZeit < 1) return;
      api.takt = { bilder: Math.round(mBilder / mZeit), langsam: mLang, vr: maler.xr.isPresenting };
      mZeit = mBilder = mLang = 0;
      if (!api.takt.vr) mDauer.length = 0;
      if (api.takt.vr && ++mMal % 5 === 0) {
        const ms = mDauer.splice(0).sort((a, b) => a - b),
          an = (q) => +ms[Math.floor((ms.length - 1) * q)].toFixed(1);
        fetch('./leistung', {
          method: 'POST',
          body: JSON.stringify({
            ...api.takt,
            ms: [an(0.1), an(0.5), an(0.95), an(1)],
            soll: maler.xr.getSession()?.frameRate,
            fokus: document.hasFocus(),
            seite: document.visibilityState,
            menue: menue.offen,
            gestalt: ki.gestalt,
            dinge: dinge.liste.length,
            fein,
            stimmung,
            stimme: draht.lage.bericht(ohr),
            portal: portal.bericht?.() ?? undefined,
            landschaft: landschaft.offen ? (landschaft.name ?? true) : undefined,
            spiel: welten.drin ? welten.welt?.game?.messung : undefined,
          }),
        }).catch(() => {});
      }
    };
  const tor = document.getElementById('tor'); // gone while the visitor is inside, in the headset or at the screen
  const api = erbe ?? {},
    teil = {
      welt,
      sprache: (s) => tun.sprache(s),
      ort,
      stimme: (s) => ort.stimme(s),
      ki,
      dinge,
      musik,
      ohr,
      draht,
      karte,
      stille,
      landschaft,
      weite,
      quellen,
      menue,
      hinweis,
      halle,
      kern,
      raummenue,
      handlungen,
      welten,
      begleiter,
      portal,
      zuruf,
      mithoeren,
      gespraech,
      erschaffen,
      satz,
      einstieg,
      werden,
      vorlesen,
      werkstatt,
      flug,
      orte,
      uhr,
      threads,
      fuehrung,
      erinnern,
      holen,
      spielen,
      funken,
      gehen,
      zeiger,
      haende,
      halte,
      geteilt,
      gast,
      hoer,
      THREE,
      get zeit() {
        return zeit;
      },
      stand: () => ({ sorte, zeit, freude, stimmung, fein }),
      ...(erbe ? {} : { fremd: null, neu: false, kaputt: 0, takt: { bilder: 0, langsam: 0, vr: false }, werk, bauer: baueRaum }),
      lege(ding) {
        const w = Math.atan2(-blick.x, -blick.z),
          p = new V(gast.x - Math.sin(w) * 1.6, gast.y - 0.35, gast.z - Math.cos(w) * 1.6),
          d = dinge.beginne(ding.name, p, w, ding);
        d.wachs = ding.wachs ?? 1.2;
        dinge.halte(d, p, 0.001);
        dinge.vollende(d);
        return d;
      }, // a thing that Claude brings in
      schritt(dt) {
        kern.um(dt, bildInnen);
      },
    }; // the core runs around the room, not inside it: the way out works even when the room does not
  let umgebung = null;
  const verdeckt = []; // what the version before had hidden behind a world (see uebernimm)
  const bildInnen = (dt) => {
    // one picture
    weite.zeig();
    welten.zeigWelt();
    halle.zeigWelt();
    stille.zeigWelt();
    for (const o of verdeckt.splice(0)) o.visible = true;
    messe(dt);
    dt = Math.min(dt, 0.05);
    zeit += dt;
    const imVR = maler.xr.isPresenting;
    geteilt.pix.value = imVR
      ? (maler.xr.getBaseLayer?.()?.framebufferHeight ?? maler.xr.getBaseLayer?.()?.textureHeight ?? 2000) / 2
      : maler.domElement.height / 2;
    if (szene.environment !== licht) szene.environment = licht;
    if (imVR && !gewaermt && maler.xr.isMultiview) {
      gewaermt = true;
      waerme();
    } // drawing both eyes together needs its own version of every program
    zeiger.lies(dt, imVR);
    meldeEingabe(dt);
    if (imVR) koerperVorn(dt);
    karte.haende = haende;
    haende.zoomFrei =
      !raummenue.offen &&
      (kern.zweiHaende ||
        (karte.offen && !karte.haeltPunkt && !menue.offen && !portal.haelt(zeiger.z.left) && !portal.haelt(zeiger.z.right)));
    haende.bild(dt, zeiger.z, { imVR, redet: hoer.hoert > 0.3, halte: raummenue.offen ? [] : halte });
    if (haende.spur?.nimmNeu())
      hinweis.zeige(
        'handspur',
        T('Handbewegungen werden aufgezeichnet'),
        (p) => {
          p.copy(gast).addScaledVector(blick, 1.2);
        },
        { mal: Infinity },
      );
    kern.vor(dt);
    const gdt = kern.offen ? 0 : dt;
    /* nobody walks while the pause stands there */ _m.copy(gehen.rig.matrixWorld).invert();
    flug.bild(gdt, zeiger.z, imVR, kamera.getWorldDirection(blick));
    gehen.bild(gdt, zeiger.z, imVR);
    flug.nach();
    haende.nach(zeiger.z);
    if (imVR) {
      _q.setFromRotationMatrix(_m.premultiply(gehen.rig.matrixWorld));
      for (const h of [zeiger.z.left, zeiger.z.right])
        if (h.da) {
          h.ort.applyMatrix4(_m);
          h.spitze.applyMatrix4(_m);
          h.richt.transformDirection(_m);
          h.dreh.premultiply(_q);
          h.strahlDreh.premultiply(_q);
          const d = h.schafft ?? (h.haelt?.halter[0] === h ? h.haelt : null);
          if (d) {
            d.g.position.applyMatrix4(_m);
            d.g.quaternion.premultiply(_q);
          }
        }
    }
    gast.copy(gehen.kopf);
    haende.zeichne(dt);
    uhr.echt.gelenk = haende.left?.gelenk ?? null;
    uhr.echt.finger = haende.right?.finger ?? null;
    kamera.getWorldDirection(blick);
    ohr.bild(dt);
    let treffer = null;
    orteZiel = null;
    hoer.gezielt = false;
    if (!kern.sperrt)
      for (const z of [zeiger.z.right, zeiger.z.left, zeiger.z.maus]) {
        if (z !== zeiger.z.maus && raummenue.offen && !z.haelt && !z.schafft && !werkstatt.haelt) {
          /* one hand wears the menu, the other one chooses from it: neither means the room */ zeiger.zeige(
            z,
            z.seite !== raummenue.seite && raummenue.nimmt ? 0.3 : 0,
            dt,
          );
          if (z.seite === raummenue.seite) z.linie.visible = false;
          continue;
        }
        if (z === zeiger.z.right && uhr.nimmt && !z.haelt && !z.schafft && !werkstatt.haelt) {
          zeiger.zeige(z, 0, dt);
          continue;
        }
        const t = bediene(z, dt);
        if (t && !treffer?.knopf) treffer = t;
      }
    for (const z of [zeiger.z.right, zeiger.z.left])
      if (z.stickKlick) {
        if (z.seite === 'left') {
          if (menue.offen) menue.schliesse();
          else {
            menue.oeffne(gast, _a.copy(gast).add(blick));
            klang.auf();
          }
        } else if (!halle.an) {
          tun.gestalt(ordne());
        }
      }
    freude = Math.max(0, freude - dt * 0.25);
    const lage = draht.bild(dt, gast, blick, ki.ki.mitte, Math.max(0.36, ki.treffer.scale.x * 1.05), ohr);
    uhr.leise = !!hoer.anlass || stille.an || halle.an;
    uhr.hell = halle.an && halle.hell;
    uhr.bild(
      dt,
      kamera,
      gast,
      blick,
      halle.an ? uhrLage(threads.fuer(lage)) : threads.fuer(lage),
      imVR,
      zeiger.z.left,
      zeiger.puls,
      raummenue.offen || menue.offen || !!zeiger.z.left.haelt || !!zeiger.z.left.schafft,
      satz.hoert
        ? { text: satz.wort || T('Ich höre zu'), nur: true }
        : halle.an
          ? uhrKopf()
          : gespraech.hoert
            ? { text: gespraech.wort || (gespraech.art === 'hoert' ? T('Ich höre zu') : T('Moment …')), nur: true }
            : mithoeren.stand === 'hoert'
              ? { text: T('Der Raum hört mit'), wartet: false }
              : threads.kopf(lage),
      zeiger.z.right,
      halle.an
        ? vorTueren.filter((p) => !p.da || p.da())
        : stille.an
          ? raus.filter((p) => !p.da || p.da())
          : (welten.drin ? schnell.filter((p) => ['suchen', 'begleiter', 'threads', 'weiss', 'menue'].includes(p.id)) : schnell)
              .filter((p) => !p.da || p.da())
              .slice(0, 6),
      kern.uhr,
    );
    {
      const hier = raummenue.seite,
        da = hier === 'left' ? 'right' : 'left',
        a = zeiger.z[hier],
        b = zeiger.z[da];
      raummenue.echt.gelenk = haende[hier]?.gelenk ?? null;
      raummenue.echt.finger = haende[da]?.finger ?? null;
      raummenue.bild(dt, {
        kamera,
        gast,
        blick,
        vr: imVR,
        hand: a,
        tipper: b,
        puls: zeiger.puls,
        ruht: kern.offen || menue.offen || uhr.offen || !!haende.zoom || !!z_haelt(a) || !!z_haelt(b),
        titel: halle.an ? T('Weißer Raum') : kern.raum.name || T('Dieser Raum'),
        zeilen: imVR && a.da ? kern.menue : [],
        leer: T('Zeigen und sprechen genügt hier'),
      });
      handlungen.bild(kern.tun);
    }
    heben.bild(dt, {
      offen: uhr.offen,
      nah: uhr.nimmt,
      darf:
        hebenAn &&
        zuruf.kann &&
        (gespraech.moeglich || satz.moeglich) /* also during a call with Claude: whoever lifts the watch means the room */ &&
        !kern.offen &&
        !menue.offen &&
        !threads.offen &&
        !portal.fremd.length &&
        !werkstatt.offen,
    });
    imAnruf = lage.anruf;
    if (
      vorlesen.spricht &&
      (imAnruf /* the call would hear the room talk */ ||
        gespraech.hoert ||
        (halle.an && halle.ansicht !== 'bau') ||
        kern.offen ||
        uhr.offen)
    )
      vorlesen.halt();
    vorlesen.bild(dt, stille.an && !dabei() ? stille.ki.m.position : ki.ki.mitte);
    uhr.hoert = gespraech.hoert || satz.hoert ? 0.2 + 0.8 * zuruf.laut : 0;
    {
      const o = gespraech.hoert && (gespraech.art === 'hoert' || gespraech.lauscht) ? 'ja' : '';
      if (o !== oehrchen) {
        oehrchen = o;
        if (imVR && o) zeiger.puls(zeiger.z.left, 0.3, 40);
      }
    }
    mithoeren.bild(dt, {
      rede: lage.rede,
      darf:
        mithoerenTun() &&
        lage.anruf &&
        (imVR || !!tor?.classList.contains('weg')) &&
        !stille.an &&
        !kern.offen &&
        !menue.offen &&
        !gespraech.hoert &&
        !satz.hoert &&
        !satz.belegt &&
        !zuruf.lauscht &&
        !portal.offen.some((p) => p.id === 'zuruf'),
    });
    if (mithoeren.stand === 'hoert') {
      uhr.hoert = Math.max(uhr.hoert, 0.14);
      if (!hoertMit) {
        hoertMit = true;
        hinweis.zeige(
          'mithoeren',
          T('Der Raum hört mit'),
          (p) => {
            p.copy(gast).addScaledVector(blick, 1.2);
            p.y -= 0.46;
          },
          { mal: 1e9, sek: 4 },
        );
      }
    } else if (!lage.anruf) hoertMit = false;
    /* said once in every call, and as long as the ear is open it stands on his watch */ threads.bild(
      dt,
      kamera,
      gast,
      blick,
      uhr,
      menue.offen,
    );
    if (lage.fertig > 0.95) freude = 1;
    hoer.rede = api.fremd?.rede ?? Math.max(lage.rede, vorlesen.spricht ? vorlesen.laut : gespraech.redet);
    hoer.hoert = api.fremd?.hoert ?? Math.max(lage.hoert, gespraech.hoert || satz.hoert ? 0.9 : 0);
    hoer.eifer = Math.max(ohr.eifer, 0.3 + 0.4 * lage.rede);
    hoer.freude = freude;
    hoer.denkt = api.fremd?.denkt ?? (gespraech.denkt ? 1 : lage.denkt);
    hoer.ansprache = api.fremd ? api.fremd.ansprache : lage.ansprache;
    hoer.gezielt ||= menue.offen;
    const neben = menue.offen && { orb: -0.76, galaxie: -1.25, schwarm: -1.5 }[ki.gestalt];
    hoer.fest = neben
      ? menue.wurzel.localToWorld((hoer.platz ??= new V()).set(neben, 0.1, -0.1))
      : (portal.neben(ki.gestalt, (hoer.platz ??= new V())) ??
        karte.neben(ki.gestalt, hoer.platz) ??
        landschaft.neben(ki.gestalt, hoer.platz) ??
        werkstatt.neben({ orb: 0.98, galaxie: 1.45, schwarm: 1.7 }[ki.gestalt])); // beside the open panel, not behind it
    fuehrung.neu = erinnern.neu;
    erinnern.bild(dt, {
      gast,
      arbeiten: werkstatt.daten.arbeiten,
      rede: hoer.rede,
      hoert: hoer.hoert,
      brille: imVR || !!tor?.classList.contains('weg'),
      gesperrt:
        halle.an ||
        welten.drin ||
        stille.an ||
        menue.offen ||
        werkstatt.offen ||
        threads.offen ||
        portal.offen.length > 0 ||
        werkstatt.stufen.stufe === 'konzept',
      belegt: fuehrung.laeuft || holen.laeuft || spielen.laeuft || werkstatt.anlass.phase !== 'nichts',
    });
    fuehrung.bild(dt, {
      gast,
      blick,
      rede: hoer.rede,
      hoert: hoer.hoert,
      gesperrt:
        halle.an ||
        welten.drin ||
        stille.an ||
        menue.offen ||
        werkstatt.offen ||
        threads.offen ||
        portal.offen.length > 0 ||
        holen.unterwegs ||
        spielen.laeuft ||
        werkstatt.stufen.stufe === 'konzept',
    });
    if (welten.drin !== rechts) {
      rechts = welten.drin;
      seinPlatz = Math.atan2(-blick.x, -blick.z) + (rechts ? 0.74 - (welten.welt[welten.art].platz ?? 0.74) : 0);
      ki.ki.blickrichtung = seinPlatz;
      ki.ki.nurRechts = rechts;
      ki.sofort(ki.gestalt);
      if (rechts) ki.neben(gast);
    }
    if (rechts && Math.hypot(ki.ki.stand.x - gast.x, ki.ki.stand.z - gast.z) < 1.5) ki.ki.blickrichtung = seinPlatz;
    /* as long as he has not walked away from there */ if (rechts && !hoer.fest && { orb: 1, galaxie: 1, schwarm: 1 }[ki.gestalt]) {
      const w = ki.ki.blickrichtung - 0.66,
        r = ki.gestalt === 'orb' ? 1.45 : 2.3;
      hoer.fest = (hoer.platz ??= new V()).set(gast.x - Math.sin(w) * r, gast.y - 0.16, gast.z - Math.cos(w) * r);
    }
    /* in the universe the ladder of sizes stands on his left, so the being waits on the right */ hoer.blick = blick;
    hoer.reise = flug.reise;
    begleiter.bild(dt, {
      gast,
      blick,
      weiss: halle.an,
      menue: menue.offen,
      da: !halle.an && dabei(),
      holt: holen.laeuft || spielen.laeuft,
    });
    lebe(dt);
    holen.bild(dt, {
      gast,
      blick,
      rede: hoer.rede,
      hoert: hoer.hoert,
      reist: !!flug.reise,
      fuehrt: ['antwortet', 'voraus', 'fliegt'].includes(fuehrung.phase),
    });
    spielen.bild(dt, {
      gast,
      haende: [zeiger.z.left, zeiger.z.right, zeiger.z.maus],
      rede: hoer.rede,
      hoert: hoer.hoert,
      reist: !!flug.reise,
      belegt: holen.laeuft || (fuehrung.laeuft && !['ruht', 'dort'].includes(fuehrung.phase)),
      gesperrt: menue.offen || werkstatt.offen || threads.offen,
    });
    maler.initTexture(ki.F.u.knochen.value); // the bones go to the card now: with multiview three would send them only after the picture, and the body would trail its place by one frame
    const drin = imVR || !!tor?.classList.contains('weg');
    werkstatt.brille(drin, dt);
    werkstatt.bild(dt, gast, blick, ki.ki.mitte, {
      drin: drin && !stille.an && !halle.an && !welten.drin,
      belegt:
        halle.an ||
        welten.drin ||
        stille.an ||
        menue.offen ||
        [zeiger.z.left, zeiger.z.right, zeiger.z.maus].some((z) => z.schafft || z.haelt || landschaft.haelt(z)),
      spricht: hoer.hoert > 0.4,
      rede: hoer.rede > 0.1,
      tempo: gehen.v?.length() ?? 0,
      gezielt: hoer.gezielt,
      angekommen: ki.ki.angekommen,
      portal,
    });
    hoer.anlass = werkstatt.anlass.phase === 'nichts' ? null : { phase: werkstatt.anlass.phase, grund: werkstatt.anlass.grund };
    werden.bild(dt, { belegt: kern.offen || menue.offen || uhr.offen || raummenue.offen || imAnruf });
    {
      const k = werkstatt.stufen.stufe === 'konzept' && !halle.an;
      portal.seitlich = k ? 0.9 : 0;
      const o = k ? (karte.schau?.ort ?? null) : null;
      if (k !== warKonzept || (o && o !== warOrt)) {
        warKonzept = k;
        rueckt = 1.3;
      }
      warOrt = o;
      if (rueckt >= 0 && (rueckt -= dt) < 0) {
        if (flug.fliegt) rueckt = 0.2;
        else portal.rueckeWerk();
      }
    }
    karte.grund(weite.an ? weite.boden(karte.lage.p.x, karte.lage.p.z) : 0);
    karte.bild(dt, zeit, gast, blick, ki.ki.mitte, hoer.rede);
    musik.still = stille.an;
    gespraech.bild(dt, gast, blick, {
      wesen: ki.ki.mitte,
      frei: !menue.offen && !portal.fremd.length && !threads.offen,
      hand: !!zeiger.z.right.hand,
    });
    satz.bild(dt, gast, blick, {
      imVR,
      boden: gehen.rig.position.y,
      frei: !menue.offen && !portal.fremd.length && !threads.offen && !stille.an && !welten.drin && werkstatt.stufen.stufe !== 'konzept',
    });
    einstieg.bild(dt, gast, blick, {
      imVR,
      drin,
      frei: !menue.offen && !portal.fremd.length && !threads.offen && !stille.an && !welten.drin && !kern.offen,
    });
    erschaffen.bild(dt, gast, blick, { darf: !welten.drin && !stille.an, vr: imVR });
    stille.bild(dt, gast, blick, {
      rede: Math.max(hoer.rede, gespraech.denkt ? 0.14 + 0.1 * Math.sin(zeit * 1.5) : 0),
      hoert: hoer.hoert,
      boden: gehen.rig.position.y,
      frei: !menue.offen,
    });
    if (halle.an) {
      karte.vergiss();
      const y = gehen.rig.position.y;
      if (halle.voll && y) {
        gehen.rig.position.y = 0;
        gast.y -= y;
        halle.senke(y);
      }
    } // whoever comes from high above stands on the ground again, so that every room begins where it should
    halle.bild(dt, gast, blick, { vr: imVR, boden: gehen.rig.position.y, frei: !menue.offen });
    welten.bild(kern.offen ? 0 : dt, { gast, blick, boden: gehen.rig.position.y, zoom: haende.zoom, tun: kern.tun, rede: hoer.rede });
    if (quellen.da && kern.tun) for (const was of ['next-page', 'previous-page']) if (kern.tun.start(was)) quellen.tu(was);
    quellen.bild(dt, gast, blick, {
      da: halle.jetzt?.type === 'study' && !halle.an && !stille.an && !welten.drin,
      darf: !menue.offen && !werkstatt.offen && !threads.offen && !portal.offen.length && werkstatt.stufen.stufe !== 'konzept',
      land: landschaft.offen,
      boden: gehen.rig.position.y,
      redet: gespraech.offen,
    });
    landschaft.bild(dt, gast, blick, {
      boden: gehen.rig.position.y,
      vr: imVR,
      warte: !!flug.fliegt,
      darf: !stille.an && !welten.drin && !menue.offen && !werkstatt.offen && !threads.offen,
    });
    if (landschaft.umgebung !== undefined && landschaft.umgebung !== umgebung) weite.setze((umgebung = landschaft.umgebung));
    weite.bild(dt, gast, {
      room: halle.jetzt?.id ?? null,
      frei: !(halle.an && halle.voll) && !stille.an && !welten.drin,
      gehen,
    }); /* until the white has closed: otherwise the usual lake flashes up on the way out */
    portal.darf = !menue.offen && !werkstatt.offen;
    portal.bild(dt, gast, blick, ki.ki.mitte);
    xTaste = false;
    hinweis.bild(dt, gast);
    dinge.bild(dt, zeit, gast);
    funken.bild(dt, zeit, ki.ki.mitte, hoer.rede, ki.F.u.mass?.value);
    menue.vorschau(dt, sorte, [zeiger.z.left, zeiger.z.right], gast);
    menue.bild(
      dt,
      treffer,
      gast,
      () =>
        (api.neu ? T('Neue Fassung beim nächsten Öffnen') : wahl.kurz()) +
        (api.takt.bilder ? ' · ' + T('{0} Bilder/s', api.takt.bilder) : ''),
    );
    let feuer = null;
    for (const d of dinge.liste)
      if (d.sorte === 'feuer' && d.zustand !== 'geht' && (!feuer || d.g.position.distanceToSquared(gast) < feuer.distanceToSquared(gast)))
        feuer = d.g.position;
    musik.bild(dt, kamera, hoer.rede, feuer);
    orte.ziele(orteZiel);
    orte.bild(dt, gast, { zeiger, blick, vr: imVR, see: ort.see, klang, karteOrt: api.karteOrt });
    ort.folge(dt, gast, gehen.rig.position.y);
    {
      const mit = dabei() ? GESTALT : null;
      stille.verbirgWelt(api.werk, mit);
      halle.verbirgWelt(api.werk);
      welten.verbirgWelt(api.werk, mit);
      weite.verbirg(api.werk);
    }
    // the room never takes fineness away by itself: The visitor would rather have a few dropped pictures (27 Dec 2026)
  };
  // a live update: hand over what this room needs, and how it takes the place of the running one
  if (erbe) {
    if (werk.ist('dinge')) dinge.waerme(null);
    return {
      api: teil,
      werk,
      waerme: werk.ist('ki')
        ? NAMEN.map((n) => () => {
            ki.F.beginne(ki.G[n]);
            ki.F.u.wandel.value = 0.8;
            ki.F.zeichne();
          })
        : null,
      warm() {
        if (werk.ist('ki')) ki.sofort('orb');
      },
      ruhig: (r) =>
        !r.kern?.offen &&
        !r.menue.offen &&
        !r.halle?.belegt &&
        !r.satz?.belegt &&
        !r.zuruf?.lauscht &&
        Object.values(r.zeiger.z).every((z) => !r.portal?.haelt(z) && !r.landschaft?.haelt(z)) &&
        !r.karte?.greift &&
        !r.werkstatt?.haelt &&
        !r.werkstatt?.runde?.offen &&
        !r.ki.wandelt &&
        Object.values(r.zeiger.z).every((z) => !z.schafft && !z.haelt && !z.regler) &&
        (!(werk.ist('dinge') || werk.ist('funken')) || r.dinge.liste.every((d) => d.zustand === 'da')),
      uebernimm(r) {
        {
          // a world hides the usual room for one picture, and only the version that hid it knows what to show again. So the old one shows it once more, unseen, and this one takes the list over. What earlier swaps had lost (place, sparks, the points of the being) comes back too
          const war = new Map();
          for (const t of r.werk.teile.values()) for (const o of t.dinge) war.set(o, o.visible);
          r.weite?.zeig?.();
          r.welten?.zeigWelt?.();
          r.halle?.zeigWelt?.();
          r.stille?.zeigWelt?.();
          const immer = new Set(['ort', 'funken', 'draht'].flatMap((n) => [...(r.werk.teile.get(n)?.dinge ?? [])]));
          for (const o of r.werk.teile.get('ki')?.dinge ?? []) if (o.isPoints) immer.add(o);
          for (const [o, sah] of war)
            if (!sah && (o.visible || immer.has(o))) {
              o.visible = false;
              verdeckt.push(o);
            }
        }
        kern.uebernimm(r.kern);
        huete();
        if (r.begleiter !== begleiter) begleiter.uebernimm(r.begleiter);
        if (r.karte && r.karte !== karte) karte.uebernimm(r.karte);
        if (r.stille !== stille) stille.uebernimm(r.stille);
        if (r.halle && r.halle !== halle) halle.uebernimm(r.halle);
        if (r.gespraech && r.gespraech !== gespraech) gespraech.uebernimm(r.gespraech);
        if (r.erschaffen && r.erschaffen !== erschaffen) erschaffen.uebernimm(r.erschaffen);
        if (r.einstieg && r.einstieg !== einstieg) einstieg.uebernimm(r.einstieg);
        if (r.werden) werden.uebernimm(r.werden);
        if (r.welten && r.welten !== welten) welten.uebernimm(r.welten);
        if (r.landschaft && r.landschaft !== landschaft) landschaft.uebernimm(r.landschaft);
        if (r.weite && r.weite !== weite) weite.uebernimm(r.weite);
        if (r.quellen && r.quellen !== quellen) quellen.uebernimm(r.quellen);
        fuehrung.uebernimm(r.fuehrung);
        erinnern.uebernimm(r.erinnern);
        holen.uebernimm(r.holen);
        spielen.uebernimm(r.spielen);
        ({ sorte, zeit, freude, stimmung, fein } = r.stand());
        if (sorte && !SORTEN.includes(sorte)) sorte = null;
        guete();
        /* what the visitor has set stays */ gast.copy(r.gast);
        if (r.dinge !== dinge)
          for (const d of r.dinge.liste.splice(0)) {
            dinge.liste.push(d);
            werk.teile.get('dinge').dinge.add(d.g);
            r.werk.teile.get('dinge').dinge.delete(d.g);
          } // created things move over as they are
        if (r.ki !== ki) {
          const a = r.ki.W.orb,
            b = ki.W.orb;
          for (const k of Object.keys(a))
            if (k !== 'g' && k in b) {
              if (b[k]?.isVector3 && a[k]?.isVector3) b[k].copy(a[k]);
              else if (typeof b[k] !== 'object') b[k] = a[k];
            }
          hoer.umfeld.dinge = dinge.liste;
          ki.bild(0.001, zeit, gast, r.ki.ki.blickrichtung, hoer);
          if (r.ki.ki.stand) ki.ki.stand.copy(r.ki.ki.stand);
          ki.ki.blickrichtung = r.ki.ki.blickrichtung;
          if (r.ki.gestalt !== ki.gestalt) ki.wechsle(r.ki.gestalt);
          for (const k of ['rede', 'hoert', 'denkt', 'frech', 'locker']) ki.F.u[k].value = r.ki.F.u[k].value;
        }
      },
    };
  }
  Object.defineProperties(api, Object.getOwnPropertyDescriptors(teil));
  welt.registerSystem(
    class extends createSystem({}) {
      update(dt) {
        if (api.steht) return;
        try {
          api.schritt(dt);
          api.kaputt = 0;
        } catch (e) {
          if (!api.kaputt++) console.error(e);
        }
      }
    },
  );
  // Everything that can ever appear is drawn once, unseen, so that its programs and data are ready on the card and nothing stutters when it is first needed.
  const waerme = () => {
    const alt = [];
    szene.traverse((o) => {
      if (!o.visible || o.frustumCulled) {
        alt.push([o, o.visible, o.frustumCulled]);
        o.visible = true;
        o.frustumCulled = false;
      }
    });
    maler.compile(szene, kamera);
    maler.render(szene, kamera);
    alt.forEach(([o, v, c]) => {
      o.visible = v;
      o.frustumCulled = c;
    });
  };
  sage(T('Gleich …'));
  dinge.waerme(() => {
    for (const n of NAMEN) {
      ki.F.beginne(ki.G[n]);
      ki.F.u.wandel.value = 0.8;
      ki.F.zeichne();
      if (n !== NAMEN.at(-1)) maler.render(szene, kamera);
    }
    ki.F.beginne(ki.G.loewe);
    ki.F.u.wandel.value = 0.3;
    waerme();
    ki.sofort(ki.gestalt);
  });
  api.schritt(0.016);
  return api;
}
