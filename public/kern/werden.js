// The way from an idea to the thing, as he meets it in the room: in the concept he only speaks, and every sentence becomes a point; what is being built is told shortly and in passing; „Ruhe“ silences
// all of it. The rules and the memory of it are on the server (werden.mjs); here is what is heard, what is said, and the lines for the menu of the room.
//   w.bild(dt, { vr, belegt })   once for every picture      w.taten   lines for that menu      w.sagt(a)   what the server answered to a sentence of his
import { T } from './sprache.js';
export function baueWerden({ halle, karte, gespraech, zuruf, vorlesen, portal, klang, stufen, liestVor, zeige, verbirg }) {
  let raum = null,
    stufe = null,
    seit = 0,
    uhr = 0,
    mit = false /* the room writes along while he thinks aloud */,
    leer = 0,
    pause = 0,
    hoerte = false,
    gehoertes = false,
    n = 0,
    still = null,
    reihe = [],
    gefragt = '',
    waechst = 0,
    gebaut = new Set(),
    punkte = 0,
    neuDenken = false,
    nah = false;
  const erklaert = new Set();
  const lage = () => halle.jetzt?.work ?? null,
    konzept = () => !halle.an && stufen()?.stufe === 'konzept',
    offen = () => portal.offen.some((p) => p.werk),
    zahl = () => halle.jetzt?.count.points ?? 0,
    meins = () => {
      const r = halle.jetzt;
      return !!r && !r.guest && !halle.an && (!r.type || r.type === 'map');
    };
  // one sentence, spoken by the being if it has a voice, otherwise short, near him, and gone by itself. Never over something else that is being said or heard
  const sage = (t, wichtig = false) => {
    if (wichtig) reihe = [t];
    else if (reihe.length < 2) reihe.push(t);
    else reihe = [reihe[0], t];
  };
  const baue = (kind) => () => {
    const r = halle.jetzt;
    if (r)
      halle.sende({ do: 'build', room: r.id, kind }).then((a) => {
        if (!a) return;
        stufen()?.setze('entwickeln');
        if (!still) sage(T('Ich fange an. Erzähl ruhig weiter.'), true);
      });
  };
  // too large a rebuild, or he wants to think it through once more: back to the concept, rebuild all the same, or the version before
  const nun = (how) => {
    if (how === 'concept') {
      neuDenken = true;
      if (konzept()) sage(T('Gebaut wird gerade nichts. Was soll anders werden?'), true);
      stufen()?.setze('konzept');
    } else if (how === 'before') {
      stufen()?.setze('entwickeln');
      if (!still) sage(T('Die alte Fassung steht wieder da.'), true);
    } else if (!still) sage(T('Ich baue es um. Die alte Fassung hebe ich auf.'), true);
  };
  const entscheide = (how) => () => {
    const r = halle.jetzt;
    if (r)
      halle.sende({ do: 'rework', room: r.id, how }).then((a) => {
        if (a?.did) nun(a.did);
      });
  };
  const lass = () => {
    mit = false;
    leer = 0;
    if (gespraech.hoert) gespraech.still();
  };
  const api = {
    get schreibtMit() {
      return mit;
    },
    get still() {
      return still === true;
    },
    lass,
    beginne() {
      mit = true;
      leer = 0;
      pause = 0;
    },
    // what the server made of his sentence: he has said how it goes on
    sagt(a) {
      if (a?.did === 'settled') sage(T('Abgehakt.'), true);
      else if (a?.did === 'noted') sage(T('Gemerkt. Damit fangen wir beim nächsten Mal an.'), true);
      else if (a?.did === 'where') gespraech.sagt(a.say || T('Hier ist noch nichts offen.'));
      else if (['concept', 'anyway', 'before'].includes(a?.did)) nun(a.did);
      else if (a?.did === 'build') {
        lass();
        stufen()?.setze('entwickeln');
        if (!still) sage(T('Ich fange an. Erzähl ruhig weiter.'), true);
      } else if (a?.did === 'nothing') sage(T('Es steht noch nichts in der Karte. Erzähl mir zuerst, was es werden soll.'), true);
    },
    taten: {
      speak: {
        da: () => meins() && gespraech.moeglich && zuruf.kann,
        an: () => mit || gespraech.hoert,
        name: () => (mit || gespraech.hoert ? T('Fertig gesprochen') : konzept() ? T('Idee erzählen') : T('Sprechen')),
        tu: () => {
          if (mit || gespraech.hoert) lass();
          else if (konzept()) api.beginne();
          else gespraech.sprich();
        },
      },
      'build-app': { da: () => meins() && konzept() && zahl() > 0 && !lage(), tu: baue('app') },
      'build-page': { da: () => meins() && konzept() && zahl() > 0 && !lage(), tu: baue('page') },
      'build-room': { da: () => meins() && konzept() && zahl() > 0 && !lage(), tu: baue('room') },
      'to-concept': {
        da: () => meins() && !!lage() && !lage().paused && (!!halle.jetzt.rework || konzept()),
        name: () => (konzept() ? T('Bauen anhalten') : T('Zurück zum Konzept')),
        tu: entscheide('concept'),
      },
      'build-anyway': { da: () => meins() && !!lage() && !!halle.jetzt.rework, tu: entscheide('anyway') },
      'build-on': { da: () => meins() && lage()?.paused === true, tu: () => baue(lage().kind)() },
      'old-version': { da: () => meins() && !!lage() && !konzept() && halle.jetzt.before === true, tu: entscheide('before') },
      'show-thing': {
        da: () => meins() && !!lage() && lage().kind !== 'room' && !offen(),
        name: () => (lage()?.kind === 'page' ? T('Website zeigen') : T('Handy zeigen')),
        tu: () => halle.sende({ do: 'show', room: halle.jetzt.id }),
      },
      quiet: {
        da: () => meins(),
        an: () => still === true,
        name: () => (still ? T('Ruhe beenden') : T('Ruhe')),
        tu: () => halle.sende({ do: 'quiet', on: !still }),
      },
    },
    bild(dt, { belegt = false } = {}) {
      uhr += dt;
      const r = halle.jetzt,
        w = lage(),
        id = halle.an ? null : (r?.id ?? null),
        s = konzept();
      // another room, or the white one: nothing of before is said any more
      if (id !== raum) {
        raum = id;
        reihe = [];
        mit = false;
        n = w?.news.at(-1)?.n ?? 0;
        stufe = s;
        seit = uhr;
        punkte = zahl();
      }
      if (halle.daten.quiet !== undefined && halle.daten.quiet !== still) {
        if (still !== null) {
          if (halle.daten.quiet) {
            reihe = [];
            sage(T(w && w.stage !== 'ready' ? 'Ich bin still und baue weiter.' : 'Ich bin still.'), true);
          } else sage(T('Ich bin wieder da.'), true);
        }
        still = halle.daten.quiet;
      }
      // he has gone into the concept: he hears in one sentence what he can do there, and then the room listens
      if (s !== stufe) {
        stufe = s;
        if (s && meins()) {
          const neu = neuDenken || w?.paused;
          neuDenken = false;
          if (!still)
            sage(
              neu
                ? T('Gebaut wird gerade nichts. Was soll anders werden?')
                : zahl()
                  ? T('Sprich einfach weiter. Jeder Satz wird ein Punkt.')
                  : T('Erzähl mir deine Idee. Jeder Satz wird hier ein Punkt.'),
              true,
            );
          if (gespraech.moeglich && zuruf.kann) {
            api.beginne();
            pause = still || liestVor() ? 0.6 : 3.2;
          }
        } else if (!s) {
          lass();
          /* he goes back to the building: then it goes on */ if (w?.paused && meins()) baue(w.kind)();
        }
      }
      // a few thoughts are there and nobody has said yet what it shall become
      if (s && meins() && !w && !still && zahl() >= 3 && punkte < 3 && !erklaert.has(id)) {
        erklaert.add(id);
        sage(T('Wenn du willst, baue ich das schon. Sag: Bau daraus eine App, eine Website oder einen Raum.'));
      }
      if (s && zahl() !== punkte) waechst = 1.4;
      punkte = zahl();
      if (waechst > 0 && (waechst -= dt) <= 0 && s) karte.waechst();
      for (const x of w?.news ?? [])
        if (x.n > n) {
          n = x.n;
          if (still) {
            if (x.kind === 'ready') klang?.tipp?.();
            continue;
          }
          if (x.kind === 'plan' && reihe.length) continue;
          if (x.kind === 'works') {
            klang?.tipp?.();
            continue;
          }
          sage(x.text);
        }
      // a question of the being while he still stands in front of the doors and looks at what is being built
      if (halle.an && halle.ansicht === 'bau') {
        const f = halle.gewaehlt?.work?.asks ?? '';
        if (f !== gefragt) {
          gefragt = f;
          if (f && !still && liestVor()) vorlesen.lies(f);
        }
      }
      const redet = vorlesen.spricht || gespraech.hoert || gespraech.entwurf !== null;
      if (reihe.length && !belegt && !redet && !(gespraech.offen && !gespraech.denkt) && !halle.an) {
        const t = reihe.shift();
        if (liestVor()) vorlesen.lies(t);
        else {
          zeige(t);
          nah = true;
        }
        pause = Math.max(pause, 0.5);
      }
      if (nah && gespraech.offen && !gespraech.denkt) {
        nah = false;
        verbirg?.();
      }
      // listening goes on from sentence to sentence. After two silences it ends by itself; it never listens while the being speaks
      if (hoerte && !gespraech.hoert) {
        pause = 1;
        if (gehoertes) leer = 0;
        else if (mit && ++leer >= 2) {
          mit = false;
          klang?.tipp?.();
        }
      }
      hoerte = gespraech.hoert;
      if (hoerte) gehoertes = gespraech.gehoert;
      if (mit && (!s || (belegt && !gespraech.hoert))) {
        if (!s) mit = false;
      } else if (
        mit &&
        !gespraech.hoert &&
        !vorlesen.spricht &&
        !reihe.length &&
        !(gespraech.offen && !['denkt', 'ich'].includes(gespraech.art)) &&
        (pause -= dt) <= 0
      ) {
        gehoertes = false;
        gespraech.sprich({ leise: true });
      }
    },
    stand: () => ({ raum, stufe, n, still, punkte, erklaert: [...erklaert] }),
    uebernimm(alt) {
      const s = alt.stand();
      ({ raum, stufe, n, still, punkte } = s);
      for (const x of s.erklaert) erklaert.add(x);
    },
    raus() {
      lass();
    },
  };
  return api;
}
