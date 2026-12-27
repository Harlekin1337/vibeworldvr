// The VibeWorldVR room: puts place, AI, things, movement, music and menu together and runs them in one loop.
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
import { baueZuruf, befehle } from './zuruf.js';
import { baueMusikwahl } from './musikwahl.js';
import { baueHinweis } from './hinweis.js';
import { baueUhr } from './uhr.js';
import { baueThreads } from './threads.js';
import { baueStille } from './stille.js';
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
    threads = await werk.teil('threads', baueThreads, [], (s) => baueThreads(s)),
    stille = await werk.teil('stille', baueStille, [draht], (s) => baueStille(s, klang, draht)),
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
  zeiger.auf.zieh = gehen.zieh;
  let gewaermt = !!erbe,
    sorte = null,
    orteZiel = null,
    stimmung = lies('stimmung', 'nacht'),
    fein = lies('fein', mobil ? '0' : '1') === '1',
    zeit = 0,
    freude = 0; // sorte = the kind that is chosen for creating; null = nothing, and then the trigger only takes hold and operates
  const guete = () => {
    ki.F.punkte.geometry.setDrawRange(0, fein ? Infinity : mobil ? 30000 : 60000);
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
  if (!erbe)
    maler.xr.addEventListener('sessionend', () =>
      fetch('./leistung', { method: 'POST', body: JSON.stringify({ austritt: 1 }) }).catch(() => {}),
    );
  if (!ort.stimmungen.includes(stimmung)) stimmung = ort.stimmungen[0];
  if (!erbe || werk.ist('ort')) ort.stimme(stimmung, true);
  const wahl = await baueMusikwahl(musik),
    tun = {
      gestalt: (n) => {
        ki.wechsle(n);
        merke('gestalt', n);
        freude = 1;
      },
      ist: (n) => ki.gestalt === n,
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
          stimmung = s;
          merke('stimmung', s);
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
  werk.kehr = [() => removeEventListener('keydown', taste)];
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
  const trifftKi = (z) => {
    _a.subVectors(ki.treffer.position, z.ort);
    const t = _a.dot(z.richt),
      r = ki.treffer.scale.x;
    if (t < 0) return null;
    const q = _a.addScaledVector(z.richt, -t).length();
    return q < r * 1.05 + t * 0.01 ? Math.max(0.05, t - r) : null;
  };
  // the quick reach on the watch, touched with the right hand. Only what really does something belongs here; at most five, the rare things stay in the panel
  const schnell = [
    {
      id: 'suchen',
      get name() {
        return portal.offen.length && !portal.offen.some((p) => p.id === 'zuruf') ? T('Schließen') : T('Suchen');
      },
      an: () => zuruf.lauscht,
      tu: () => {
        if (portal.offen.length && !zuruf.lauscht) portal.zu();
        else zuruf.sprich();
      },
    },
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
    {
      id: 'reisen',
      name: T('Reisen'),
      da: () => werkstatt.stufen?.stufe !== 'konzept' && orte.orte.length > 0 && !fuehrung.laeuft,
      an: () => orte.offen,
      tu: () => {
        if (orte.offen) {
          orte.schliesse();
          return;
        }
        if (menue.offen) menue.schliesse();
        threads.schliesse();
        orte.oeffne(gast, blick);
      },
    }, // the little map stands in front of the visitor
    {
      id: 'rundgang',
      get name() {
        return fuehrung.knopf.name;
      },
      da: () => fuehrung.laeuft && werkstatt.stufen?.stufe !== 'konzept',
      an: () => fuehrung.knopf.an(),
      tu: () => {
        if (menue.offen) menue.schliesse();
        threads.schliesse();
        fuehrung.knopf.tu();
      },
    }, // while the being leads him around, it takes the place of the map; the walk is begun in the panel
    {
      id: 'modus',
      get name() {
        return werkstatt.stufen?.stufe === 'konzept' ? T('Bauen') : T('Konzept');
      },
      da: () => !!werkstatt.stufen?.moeglich,
      tu: () => werkstatt.stufen.setze(werkstatt.stufen.stufe === 'konzept' ? 'entwickeln' : 'konzept'),
    },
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
  // going into the quiet room: whatever is open or under way comes to an end first; music and lake grow quiet, the settings of the visitor stay as they are
  stille.aufWechsel = (an) => {
    if (an) {
      if (menue.offen) menue.schliesse();
      threads.schliesse();
      if (fuehrung.laeuft) fuehrung.ende();
      if (orte.offen) orte.schliesse();
      if (werkstatt.zuZu) werkstatt.schliesse();
      sorte = null;
    }
  };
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
    const f = fuehrung.befehl(t);
    return f && (() => (SAETZE.ende.test(t.toLowerCase()) || SAETZE.nein.test(t.toLowerCase()) ? f() : imBauen(f)));
  }); // "führ mich herum", "weiter", "stopp"
  // what the flat right hand (or B, Y) stops or closes: the first entry that can be stopped now. New ones go in front.
  // nurHand: the controller keeps B and Y there for what they did before (sinking, closing the portal it points at)
  const halte = [
    { id: 'portal', nurHand: true, geht: () => portal.offen.length > 0, tu: () => portal.zu() },
    { id: 'werkstatt', geht: () => werkstatt.zuZu, tu: () => werkstatt.schliesse() },
    { id: 'menue', geht: () => menue.offen, tu: () => menue.schliesse() },
    { id: 'threads', geht: () => threads.offen, tu: () => threads.schliesse() },
    { id: 'orte', geht: () => orte.offen && !haende.karte, tu: () => orte.schliesse() },
    { id: 'karte', nurHand: true, geht: () => karte.offen && karte.weitWeg, tu: () => karte.zeig(null) },
    { id: 'rundgang', geht: () => fuehrung.fragt, tu: () => fuehrung.nein('hand') },
    { id: 'flug', geht: () => !!flug.fliegt, tu: () => flug.halt() },
  ];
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
    if (stille.offen && !portal.offen.length) {
      if (menue.offen && z.start) menue.schliesse();
      const q = menue.offen ? null : stille.bediene(z);
      zeiger.zeige(z, q?.weit ?? 0, dt);
      if (!q) z.linie.visible = false;
      return null;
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
  const raus = [
    { id: 'modus', name: T('Verlassen'), tu: () => stille.setze(false) },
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
  let haendeDa = true;
  const haendeZeigen = (x) => {
    if (x === haendeDa && x) return;
    haendeDa = x;
    for (const g of [welt.player.gripSpaces.left, welt.player.gripSpaces.right, welt.player.raySpaces.left, welt.player.raySpaces.right])
      g?.traverse((o) => {
        if (o === g || !o.isMesh) return;
        if (!x) {
          if (o.visible) {
            o.userData.still = true;
            o.visible = false;
          }
        } else if (o.userData.still) {
          o.visible = true;
          o.userData.still = false;
        }
      });
  }; // a controller in the hand would be the only hard shape in there
  const ordne = () => {
    const s = [...NAMEN];
    return s[(s.indexOf(ki.gestalt) + 1) % s.length];
  };
  // frame rate: shown in the menu, and written down by the server every five seconds while the headset is on
  // (the middle and the slowest picture times tell apart a card that is too slow from a clock that ticks too coarsely)
  // what the headset really sends for each hand: written once at every change, so that hands passed on as controllers can be told apart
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
          'hole' in d
            ? d.hole
              ? holen.hole(d.hole)
              : holen.heim()
            : 'fuehre' in d
              ? d.fuehre === null
                ? fuehrung.ende()
                : imBauen(() => fuehrung.beginne(d.fuehre))
              : d.geste
                ? ki.geste?.(d.geste) !== false && !!ki.geste
                : zeigeOrt(d.auf);
      fetch('./leistung', {
        method: 'POST',
        body: JSON.stringify({ zeig: 'hole' in d ? 'holen' : 'fuehre' in d ? 'rundgang' : d.auf || d.geste, geht, gestalt: ki.gestalt }),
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
    try {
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
      menue,
      hinweis,
      portal,
      zuruf,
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
        // one picture
        stille.zeigWelt();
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
        karte.haende = haende;
        haende.zoomFrei = karte.offen && !karte.haeltPunkt && !menue.offen && !portal.haelt(zeiger.z.left) && !portal.haelt(zeiger.z.right);
        haende.bild(dt, zeiger.z, { imVR, redet: hoer.hoert > 0.3, halte });
        _m.copy(gehen.rig.matrixWorld).invert();
        flug.bild(dt, zeiger.z, imVR, kamera.getWorldDirection(blick));
        gehen.bild(dt, zeiger.z, imVR);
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
        for (const z of [zeiger.z.right, zeiger.z.left, zeiger.z.maus]) {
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
            } else {
              const n = ordne();
              ki.wechsle(n);
              merke('gestalt', n);
            }
          }
        freude = Math.max(0, freude - dt * 0.25);
        const lage = draht.bild(dt, gast, blick, ki.ki.mitte, Math.max(0.36, ki.treffer.scale.x * 1.05), ohr);
        uhr.leise = !!hoer.anlass || stille.an;
        uhr.bild(
          dt,
          kamera,
          gast,
          blick,
          threads.fuer(lage),
          imVR,
          zeiger.z.left,
          zeiger.puls,
          menue.offen || !!zeiger.z.left.haelt || !!zeiger.z.left.schafft,
          threads.kopf(lage),
          zeiger.z.right,
          stille.an ? raus : schnell.filter((p) => !p.da || p.da()),
        );
        threads.bild(dt, kamera, gast, blick, uhr, menue.offen);
        if (lage.fertig > 0.95) freude = 1;
        hoer.rede = api.fremd?.rede ?? lage.rede;
        hoer.hoert = api.fremd?.hoert ?? lage.hoert;
        hoer.eifer = Math.max(ohr.eifer, 0.3 + 0.4 * lage.rede);
        hoer.freude = freude;
        hoer.denkt = api.fremd?.denkt ?? lage.denkt;
        hoer.ansprache = api.fremd ? api.fremd.ansprache : lage.ansprache;
        hoer.gezielt ||= menue.offen;
        const neben = menue.offen && { orb: -0.76, galaxie: -1.25, schwarm: -1.5 }[ki.gestalt];
        hoer.fest = neben
          ? menue.wurzel.localToWorld((hoer.platz ??= new V()).set(neben, 0.1, -0.1))
          : (portal.neben(ki.gestalt, (hoer.platz ??= new V())) ??
            karte.neben(ki.gestalt, hoer.platz) ??
            werkstatt.neben({ orb: 0.98, galaxie: 1.45, schwarm: 1.7 }[ki.gestalt])); // beside the open panel, not behind it
        fuehrung.neu = erinnern.neu;
        erinnern.bild(dt, {
          gast,
          arbeiten: werkstatt.daten.arbeiten,
          rede: hoer.rede,
          hoert: hoer.hoert,
          brille: imVR || !!tor?.classList.contains('weg'),
          gesperrt:
            stille.an || menue.offen || werkstatt.offen || threads.offen || portal.offen.length > 0 || werkstatt.stufen.stufe === 'konzept',
          belegt: fuehrung.laeuft || holen.laeuft || spielen.laeuft || werkstatt.anlass.phase !== 'nichts',
        });
        fuehrung.bild(dt, {
          gast,
          blick,
          rede: hoer.rede,
          hoert: hoer.hoert,
          gesperrt:
            stille.an ||
            menue.offen ||
            werkstatt.offen ||
            threads.offen ||
            portal.offen.length > 0 ||
            holen.unterwegs ||
            spielen.laeuft ||
            werkstatt.stufen.stufe === 'konzept',
        });
        hoer.blick = blick;
        hoer.reise = flug.reise;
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
          drin: drin && !stille.an,
          belegt: stille.an || menue.offen || [zeiger.z.left, zeiger.z.right, zeiger.z.maus].some((z) => z.schafft || z.haelt),
          spricht: hoer.hoert > 0.4,
          rede: hoer.rede > 0.1,
          tempo: gehen.v?.length() ?? 0,
          gezielt: hoer.gezielt,
          angekommen: ki.ki.angekommen,
          portal,
        });
        hoer.anlass = werkstatt.anlass.phase === 'nichts' ? null : { phase: werkstatt.anlass.phase, grund: werkstatt.anlass.grund };
        karte.bild(dt, zeit, gast, blick, ki.ki.mitte, hoer.rede);
        musik.still = stille.an;
        stille.bild(dt, gast, blick, { rede: hoer.rede, hoert: hoer.hoert, boden: gehen.rig.position.y, frei: !menue.offen });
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
          if (
            d.sorte === 'feuer' &&
            d.zustand !== 'geht' &&
            (!feuer || d.g.position.distanceToSquared(gast) < feuer.distanceToSquared(gast))
          )
            feuer = d.g.position;
        musik.bild(dt, kamera, hoer.rede, feuer);
        orte.ziele(orteZiel);
        orte.bild(dt, gast, { zeiger, blick, vr: imVR, see: ort.see, klang, karteOrt: api.karteOrt });
        ort.folge(dt, gast, gehen.rig.position.y);
        haendeZeigen(menue.offen || portal.offen.length > 0 || !stille.voll);
        stille.verbirgWelt(api.werk);
        // the room never takes fineness away by itself: The visitor would rather have a few dropped pictures (27 Dec 2026)
      },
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
        !r.menue.offen &&
        !r.zuruf?.lauscht &&
        Object.values(r.zeiger.z).every((z) => !r.portal?.haelt(z)) &&
        !r.karte?.greift &&
        !r.werkstatt?.haelt &&
        !r.werkstatt?.runde?.offen &&
        !r.ki.wandelt &&
        Object.values(r.zeiger.z).every((z) => !z.schafft && !z.haelt && !z.regler) &&
        (!(werk.ist('dinge') || werk.ist('funken')) || r.dinge.liste.every((d) => d.zustand === 'da')),
      uebernimm(r) {
        if (r.karte && r.karte !== karte) karte.uebernimm(r.karte);
        if (r.stille !== stille) stille.uebernimm(r.stille);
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
