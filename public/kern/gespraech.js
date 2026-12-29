// Talking to the agent of the room one stands in. One thing at a time: the words of the visitor, then a quiet sign that somebody is working on it, then the answer.
// It stands beside the being, never glides along with the head, and says honestly when nobody is listening. In the quiet room the words appear where the question stands (stille.statt).
import { THREE } from '../vendor/iwsdk.js';
import { AUSGABE } from './luft.js';
import { baueSchrift } from './stille.js';
import { deute } from './zuruf.js';
import { T, SAETZE } from './sprache.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  weich = (x) => {
    x = klemm(x);
    return x * x * (3 - 2 * x);
  };
const WEIT = 1.9,
  BREIT = 1.7,
  HOCH = 1.0,
  SEITE = 230,
  lesezeit = (t) => 1.8 + 0.068 * t.length;
// a long answer in parts that can be read at once, cut between sentences
export const seiten = (text, max = SEITE) => {
  const aus = [];
  let s = '';
  for (const satz of String(text)
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?…:])\s+/)) {
    if (s && (s + ' ' + satz).length > max) {
      aus.push(s);
      s = '';
    }
    let rest = s ? s + ' ' + satz : satz;
    while (rest.length > max) {
      const i = rest.lastIndexOf(' ', max),
        n = i > max / 2 ? i : max;
      aus.push(rest.slice(0, n).trim());
      rest = rest.slice(n).trim();
    }
    s = rest;
  }
  if (s) aus.push(s);
  return aus;
};

export function baueGespraech(szene, klang, { halle, stille, zuruf, portal }) {
  const schrift = baueSchrift(szene, BREIT, HOCH, 620),
    u = { da: { value: 0 }, puls: { value: 0 }, mass: { value: new THREE.Vector2(1, 0.4) } };
  // behind the words a breath of darkness, so that they can be read before a bright sky; while an agent is working, a soft light that breathes in the middle of it
  const hauch = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.7),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      uniforms: u,
      vertexShader:
        'varying vec2 p; void main(){ p=(uv-.5)*vec2(2.6,1.7); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 p; uniform float da,puls; uniform vec2 mass; void main(){ vec2 q=max(abs(p)-mass*.5,0.); float a=.86*exp(-dot(q,q)*30.)*smoothstep(1.3,1.0,abs(p.x))*smoothstep(.85,.62,abs(p.y)); float d=length(p-vec2(0.,.085)), l=(exp(-d*d*2600.)+.34*exp(-d*24.))*puls; gl_FragColor=vec4(mix(vec3(.005,.007,.018),vec3(.42,.62,1.),clamp(l*1.4,0.,1.)),clamp(a+l,0.,1.)*da); ${AUSGABE} }`,
    }),
  );
  schrift.m.renderOrder = 24;
  hauch.renderOrder = 23.9;
  /* before the words of the map */ hauch.visible = false;
  hauch.frustumCulled = false;
  hauch.raycast = () => {};
  szene.add(hauch);
  const NICHTS = { art: '', teile: [], alter: 0, dauer: 0 };
  let jetzt = NICHTS,
    soll = NICHTS,
    da = 0,
    raum = null,
    gesehen = 0,
    meine = null,
    hoert = false,
    blatt = [],
    uhr = 0,
    abgewandt = 0,
    zeigt = 0,
    nah = 0,
    wort = '',
    gehoert = false,
    entwurf = null,
    mitHand = false,
    stellFuer = null,
    frage = null,
    geholt = null,
    vorweg = [];
  try {
    geholt = localStorage.getItem('abgeholt');
  } catch {}
  const ort = new V(),
    _a = new V(),
    _b = new V(),
    _q = new THREE.Quaternion();
  const zeig = (art, text, dauer = 1e9, dazu = '') => {
      if (soll.art === art && soll.text === text && soll.dazu === dazu) return;
      soll = { art, text, dazu, alter: 0, dauer };
    },
    weg = () => {
      soll = NICHTS;
      blatt = [];
      entwurf = null;
      if (frage) {
        frage = null;
        if (hoert) zuruf.ende();
      }
    };
  // it has asked him something: the ear stays open while the question stands there, nothing has to be touched. During a call with Claude he may well be talking to the call, so there his sentence goes to the room only when he confirms it
  const FRAGE = 30,
    zeigFrage = (dazu) => {
      const alt = soll.alter;
      zeig('antwort', frage.text, 1e9, dazu);
      soll.alter = alt;
    },
    frageZu = () => {
      const f = frage;
      if (!f) return;
      frage = null;
      if (hoert) zuruf.ende();
      if (entwurf?.frage) entwurf = null;
      const alt = f.alter ?? 0;
      klang?.tipp?.();
      zeig('antwort', f.text, alt + 12, T('Mikrofon zu. Uhr ansehen und sprechen.'));
      soll.alter = alt;
    };
  const lausche = () => {
    const f = frage;
    hoert = true;
    wort = '';
    gehoert = false;
    zuruf.satz({
      leise: true,
      stumm: f.mal++ > 0,
      geduld: 20000,
      zeig: (w, echt) => {
        if (frage !== f || !echt) return;
        wort = w;
        gehoert = true;
        f.bis = Math.max(f.bis, uhr + 8);
        zeig('hoert', `„${w}“`);
      },
      bereit: () => {
        if (frage !== f) return;
        f.offen = true;
        if (!entwurf) zeigFrage(T('Ich höre zu'));
      },
      leer: () => {
        hoert = false;
        if (frage !== f) return;
        f.pause = 0.3;
        if (soll.art === 'hoert') zeigFrage(T('Ich höre zu'));
      },
      fertig: (satz) => {
        hoert = false;
        if (frage !== f) return;
        const d = deute(satz, zuruf.gelernt);
        if (!d || d.art === 'nichts') {
          f.pause = 0.3;
          zeigFrage(T('Ich höre zu'));
          return;
        }
        if (api.imAnruf?.()) {
          entwurf = { text: satz, t: 14, frage: true };
          f.bis = uhr + 16;
          f.pause = 0.3;
          zeig('ich', satz, 1e9, T('Für den Raum? Antippen schickt es ab.'));
          return;
        }
        frage = null;
        if (d.art === 'befehl') {
          weg();
          return d.tu();
        }
        if (d.art === 'zu') {
          weg();
          return portal.zu();
        }
        lege(satz);
      },
    });
  };
  // what he said stands there for a moment before it goes: long enough to read it, and one gesture takes it back
  const lege = (text) => {
      entwurf = { text, t: klemm(1.4 + 0.022 * text.length, 1.8, 4) };
      zeig('ich', text, 1e9, mitHand ? T('Geht gleich ab. Die flache Hand verwirft.') : T('Geht gleich ab. B verwirft.'));
    },
    schicke = () => {
      const e = entwurf;
      entwurf = null;
      if (e) api.sag(e.text);
    };
  const rolle = (id) =>
      T(halle.jetzt?.agents.find((a) => a.id === id)?.name ?? halle.daten.companion?.members.find((m) => m.role === id)?.name ?? id ?? ''),
    blaettere = () => {
      if (blatt.length)
        zeig(
          'antwort',
          blatt[0],
          blatt.length > 1 ? lesezeit(blatt[0]) + 1.5 : lesezeit(blatt[0]) + (stille.an ? 1.5 : 14),
          blatt.length > 1 && !stille.an ? T('Weiter') : '',
        );
      else weg();
      if (blatt.length === 1 && /\?["“”»)]*\s*$/.test(blatt[0])) frage = { text: blatt[0], bis: Infinity, warte: 1.1, mal: 0, pause: 0 };
    };
  // he comes back: the companion says where he stopped. true = he is still in the doorway, everything that is to be said waits for that
  const holAb = () => {
    const h = halle.daten.back;
    if (!h || halle.an || h.key === geholt) return false;
    if (halle.offen || hoert || entwurf) return true;
    geholt = h.key;
    try {
      localStorage.setItem('abgeholt', h.key);
    } catch {}
    api.aufZurueck?.(h);
    if (h.text && !stille.an) vorweg = [h.text];
    return false;
  };
  const nimm = () => {
    const r = halle.jetzt,
      t = r && halle.daten.talk;
    if ((r?.id ?? null) !== raum) {
      raum = r?.id ?? null;
      weg();
      meine = null;
      const l = t?.lines.findLast((x) => x.by !== 'visitor');
      gesehen = l && t.since && l.at > t.since && !t.state ? l.nr - 1 : (t?.lines.at(-1)?.nr ?? 0);
      vorweg = [];
    }
    if (holAb()) return;
    const zeigVorweg = () => {
      if (!vorweg.length) return;
      const w = vorweg.join(' ');
      vorweg = [];
      api.aufAntwort?.(w);
      blatt = seiten(w);
      blaettere();
    };
    if (!t) return zeigVorweg();
    const neu = t.lines.filter((x) => x.by !== 'visitor' && x.nr > gesehen);
    if (neu.length && frage && hoert && !gehoert) {
      frage = null;
      zuruf.ende();
    }
    if (neu.length && !hoert && !halle.an) {
      const dort = api.woanders?.(neu.map((x) => x.text).join(' '));
      if (dort === null) return;
      /* the world has not taken in yet what came with it */ if (dort) {
        gesehen = neu.at(-1).nr;
        meine = null;
        api.aufAntwort?.(neu.map((x) => x.text).join(' '));
        return;
      }
      frage = null;
      gesehen = neu.at(-1).nr;
      meine = null;
      const vor = vorweg;
      vorweg = [];
      api.aufAntwort?.([...vor, ...neu.map((x) => x.text)].join(' '));
      klang?.tipp?.();
      if (stille.an && !neu.at(-1).note) {
        weg();
        return;
      }
      blatt = [...vor, ...neu.map((x) => x.text)].flatMap((x) => seiten(x));
      blaettere();
      return;
    }
    zeigVorweg();
    if (!meine || t.last !== meine.nr || hoert) return;
    const s = t.state;
    if (soll.art === 'ich' && soll.alter < soll.dauer) return;
    if (api.woanders?.()) {
      if (soll.art === 'denkt') weg();
      return;
    }
    if (s === 'thinks' || (s === 'waits' && uhr - meine.seit < 40)) zeig('denkt', T('{0} denkt nach', rolle(meine.to)));
    else if (s && uhr - meine.seit > 1.5) {
      const eigen = s === 'nobody' ? api.leerWort?.() : null;
      if (s === 'nobody') api.aufNiemand?.();
      if (eigen === '') meine = null;
      else if (!eigen || uhr - meine.seit > 5.5 /* first what has grown, then the words */) {
        zeig(
          'leer',
          eigen ?? (s === 'nobody' ? T('Gerade hört hier niemand zu.') : T('Noch keine Antwort.')),
          9,
          eigen ? T('Dein Satz bleibt liegen, bis Claude da ist.') : T('Dein Satz bleibt liegen.'),
        );
        meine = null;
      }
    }
  };
  const api = {
    ort,
    wo: null,
    /* what he points at while he asks */ platz: null,
    /* a place of its own for the words, beside the page that is being read */ aufAntwort: null,
    /* somebody who reads it aloud */ woanders: null,
    /* a world shows by itself how far a wish is */ aufZurueck: null,
    /* he has come back: what lay open can be opened again */ sagt(w) {
      if (!w) return;
      api.aufAntwort?.(w);
      blatt = seiten(w);
      blaettere();
    },
    get moeglich() {
      const r = halle.jetzt;
      return !!r && !r.guest && !halle.an && halle.erreichbar;
    },
    get offen() {
      return soll.art !== '';
    },
    get denkt() {
      return soll.art === 'denkt';
    },
    /* the being moves as if it were saying the answer, about as long as reading it aloud would take */ get redet() {
      if (jetzt.art !== 'antwort' || soll !== jetzt || jetzt.alter > klemm(jetzt.text.length * 0.055, 1, 9)) return 0;
      const t = jetzt.alter;
      return klemm(0.34 + 0.3 * Math.sin(t * 13.1) * Math.sin(t * 3.7) + 0.16 * Math.sin(t * 7.9));
    },
    get hoert() {
      return hoert;
    },
    get entwurf() {
      return entwurf?.text ?? null;
    },
    /* the words so far, and whether there were any */ get wort() {
      return wort;
    },
    get gehoert() {
      return gehoert;
    },
    fertig() {
      if (hoert) zuruf.fertig();
    },
    still() {
      frage = null;
      if (hoert) zuruf.ende();
    },
    get fragt() {
      return !!frage;
    },
    get lauscht() {
      return !!frage?.offen && hoert;
    },
    imAnruf: null,
    darfLauschen: null,
    get text() {
      return soll.text ?? '';
    },
    get art() {
      return soll.art;
    },
    weg,
    // a sentence for the agent of this room, spoken or typed
    async sag(text) {
      const r = halle.jetzt,
        t = String(text ?? '').trim();
      if (!t || !api.moeglich) return false;
      if (!stille.an) stellFuer?.();
      const tat = !stille.an && api.aufSatz?.(t, ort);
      if (tat) weg();
      if (tat === 'done') return true;
      /* a world has acted on it by itself */ if (!tat)
        /* where things are created his words stand there as light */ zeig(
          'ich',
          t,
          Math.min(5, lesezeit(t) * 0.7) + (stille.an ? 1.6 : 0),
        );
      const wo = api.wo?.() ?? null,
        a = await halle.sende({ do: 'ask', room: r.id, text: t, ...(wo ? { wo } : {}) });
      if (!a) {
        zeig('leer', T('Das hat gerade nicht geklappt.'), 6);
        return false;
      }
      if (a.did) {
        weg();
        api.aufGelenkt?.(a);
        return true;
      }
      if (halle.jetzt?.id === r.id) meine = { nr: a.nr, to: a.to, seit: uhr };
      if (soll.art === 'ich' && soll.text === t) {
        const alt = soll.alter;
        zeig('ich', t, soll.dauer, T('Ist angekommen'));
        soll.alter = alt;
      }
      return true;
    },
    // one ear for everything: what is a command of the room is carried out, "such nach …" looks on the net, the rest is meant for the agent
    sprich({ leise = false } = {}) {
      if (frage) {
        if (hoert && gehoert) return;
        /* he is in the middle of answering */ frage = null;
        if (hoert) zuruf.ende();
        if (entwurf?.frage) entwurf = null;
      } else if (hoert) {
        zuruf.ende();
        return;
      }
      if (entwurf) schicke();
      /* a new sentence never swallows the one before */ hoert = true;
      blatt = [];
      wort = '';
      gehoert = false;
      if (!leise) zeig('hoert', T('Moment …'));
      const aus = () => {
        hoert = false;
      };
      zuruf.satz({
        leise,
        zeig: (w, echt) => {
          if (echt) {
            wort = w;
            gehoert = true;
          }
          if (echt || !leise) zeig('hoert', echt ? `„${w}“` : w);
        },
        bereit: () => {
          klang?.tipp?.();
          zeig('hoert', T('Ich höre zu'), 1e9, T('„Such nach …“ sieht im Netz nach.'));
        },
        leer: (w) => {
          const kam = gehoert;
          aus();
          if (w && (!leise || kam || !zuruf.kann)) zeig('leer', w, 6);
          else if (soll.art === 'hoert') weg();
        },
        fertig: (satz) => {
          aus();
          const d = deute(satz, zuruf.gelernt);
          if (!d || d.art === 'nichts') return weg();
          if (d.art === 'zu') {
            weg();
            return portal.zu();
          }
          if (d.art === 'befehl') {
            weg();
            return d.tu();
          }
          if (d.art === 'seite' || SAETZE.suche.test(d.t)) {
            weg();
            return portal.oeffne(d.art === 'seite' ? { seite: d.seite } : { suche: d.suche });
          }
          lege(satz);
        },
      });
    },
    bediene(z) {
      if (
        (!['antwort', 'leer'].includes(jetzt.art) && !(jetzt.art === 'ich' && entwurf?.frage)) ||
        soll !== jetzt ||
        da < 0.6 ||
        !schrift.m.visible
      )
        return null;
      schrift.m.updateMatrixWorld();
      _a.copy(z.ort);
      schrift.m.worldToLocal(_a);
      _b.copy(z.richt).applyQuaternion(_q.copy(schrift.m.quaternion).invert());
      if (_b.z > -0.05) return null;
      const t = -_a.z / _b.z,
        x = _a.x + _b.x * t,
        y = _a.y + _b.y * t;
      if (t < 0 || Math.abs(x) > schrift.weite / 2 + 0.08 || Math.abs(y) > schrift.hoehe / 2 + 0.08) return null;
      const neu = zeigt <= 0;
      zeigt = 0.15;
      if (z.start) {
        klang?.waehlt?.();
        if (jetzt.art === 'ich') {
          const t = entwurf.text;
          entwurf = null;
          frage = null;
          if (hoert) zuruf.ende();
          api.sag(t);
        } else if (frage) weg();
        else if (jetzt.art === 'antwort') {
          blatt.shift();
          blaettere();
        } else weg();
      }
      return { weit: t, neu };
    },
    bild(dt, gast, blick, { wesen = null, frei = true, hand = false } = {}) {
      uhr += dt;
      stellFuer = () => {
        if (da <= 0.01) stelle(gast, blick, wesen);
      };
      mitHand = hand;
      if (entwurf && !halle.an && (entwurf.t -= dt) < 0) {
        if (entwurf.frage) {
          entwurf = null;
          if (frage) zeigFrage(T('Ich höre zu'));
          else weg();
        } else schicke();
      }
      zeigt -= dt;
      nimm();
      if (halle.an && soll.art) {
        if (hoert) zuruf.ende();
        weg();
      }
      if (stille.an) {
        stille.statt =
          soll.art && (soll.art !== 'hoert' || gehoert)
            ? {
                text: soll.art === 'denkt' ? '' : soll.text.length > 170 ? '… ' + soll.text.slice(-150).replace(/^\S*\s+/, '') : soll.text,
                dazu: soll.dazu ? [soll.dazu] : [],
              }
            : null;
      } else stille.statt = null;
      if (soll.art && (frei || stille.an || hoert) && (soll.alter += dt) > soll.dauer) {
        if (soll.art === 'antwort' && blatt.length > 1) {
          blatt.shift();
          blaettere();
        } else if (soll.art !== 'ich' || !meine) weg();
      }
      if (frage) {
        if (halle.an || stille.an || !api.moeglich) weg();
        else if (!hoert) {
          if (frage.bis === Infinity) {
            if (soll.art !== 'antwort') frage = null;
            else if (!api.darfLauschen?.()) frage.warte = 1.1;
            else if (jetzt === soll && da > 0.9 && (frage.warte -= dt) < 0) {
              frage.bis = uhr + FRAGE;
              lausche();
            }
          } else if (uhr > frage.bis || !api.darfLauschen?.()) frageZu();
          else if ((frage.pause -= dt) < 0) lausche();
        } else if (uhr > frage.bis && !gehoert) frageZu();
      }
      const wechselt = jetzt !== soll,
        an = !wechselt && jetzt.art !== '' && frei && !stille.an;
      da = klemm(da + (an ? dt / 0.5 : -dt / 0.3));
      if (
        wechselt &&
        (da <= 0 || (jetzt.art === soll.art && (soll.art === 'hoert' || soll.art === 'ich')) || (jetzt.art && jetzt.text === soll.text))
      ) {
        const vorher = jetzt.art;
        jetzt = soll;
        if (jetzt.art && !stille.an) {
          const zart = jetzt.art === 'denkt' ? 0.7 : 1,
            h = jetzt.art === 'denkt' ? 0.07 : jetzt.text.length > 150 ? 0.082 : 0.098;
          schrift.schreibe(
            [
              ...(jetzt.art === 'denkt' ? [{ text: ' ', h: 0.17 }] : []),
              { text: jetzt.text, h, dick: jetzt.art === 'ich' ? 400 : 500, zart: jetzt.art === 'ich' ? 0.8 : zart },
              ...(jetzt.dazu ? [{ text: jetzt.dazu, h: frage ? 0.078 : 0.062, luft: 0.035, zart: frage ? 1 : 0.7 }] : []),
            ],
            ((p) => (p ? (Number.isFinite(p) ? p : 0.98) : BREIT))(api.platz?.(_a)),
          );
          if (!vorher || abgewandt > 0) stelle(gast, blick, wesen);
        }
      }
      if (api.platz?.(_a)) {
        ort.copy(_a);
        abgewandt = 0;
      }
      const sichtbar = da > 0.01 && !!jetzt.art;
      schrift.setz(sichtbar ? weich(da) : 0, 1);
      hauch.visible = sichtbar;
      if (!sichtbar) return;
      _a.subVectors(ort, gast);
      const fern = Math.hypot(_a.x, _a.z),
        seit = Math.acos(klemm((_a.x * blick.x + _a.z * blick.z) / Math.max(0.01, fern * Math.hypot(blick.x, blick.z)), -1, 1));
      abgewandt = seit > 1.0 || fern > 3.4 || fern < 0.7 ? abgewandt + dt : 0;
      if (abgewandt > 1.2) stelle(gast, blick, wesen);
      nah = zu(nah, zeigt > 0 ? 1 : 0, dt, 10);
      schrift.m.position.copy(ort);
      schrift.m.lookAt(gast);
      hauch.position.copy(ort);
      hauch.quaternion.copy(schrift.m.quaternion);
      u.da.value = weich(da);
      u.mass.value.set(schrift.weite, schrift.hoehe);
      u.puls.value = zu(u.puls.value, jetzt.art === 'denkt' ? 0.72 + 0.28 * Math.sin(uhr * 1.5) : 0, dt, 4);
      schrift.u.tinte.value.setRGB(1, 0.93 + 0.05 * nah, 0.84 + 0.12 * nah);
    },
    // a live update: what stands there stays
    stand: () => ({ raum, gesehen, meine: meine && { ...meine, seit: 0 } }),
    uebernimm(alt) {
      ({ raum, gesehen, meine } = alt.stand());
    },
    raus() {
      if (hoert) zuruf.ende();
      stille.statt = null;
      schrift.raus();
      szene.remove(hauch);
      hauch.geometry.dispose();
      hauch.material.dispose();
    },
  };
  // in front of him, a little below the eyes, and towards the being if it is anywhere near where he looks
  const stelle = (gast, blick, wesen) => {
    if (api.platz?.(ort)) {
      abgewandt = 0;
      return;
    }
    let w = Math.atan2(blick.x, blick.z);
    if (wesen) {
      const g = Math.atan2(wesen.x - gast.x, wesen.z - gast.z),
        d = Math.atan2(Math.sin(g - w), Math.cos(g - w));
      if (Math.abs(d) < 1.1) w += klemm(d - Math.sign(d || 1) * 0.58, -0.45, 0.45);
    }
    ort.set(gast.x + Math.sin(w) * WEIT, gast.y - 0.4, gast.z + Math.cos(w) * WEIT);
    abgewandt = 0;
  };
  return api;
}
