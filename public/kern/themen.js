// The overview of the topics in the study room, the ways to get a source, and writing with light: everything that used to need the desktop. Used by quellen.js.
//   t.zeig('themen' | 'holen' | 'ordner' | null)     t.schreib({ frage, wert, fertig, weg })     t.bediene(z) → { weit, neu, gewaehlt } | null     t.zurueck() one step back
//   t.bild(dt, gast, blick, { da, daten, kopf, seite })     da: something may stand here · kopf: the line over the open topic · seite: a website that is open in a portal
// All words of one panel are one picture on one surface: a keyboard of forty keys costs one drawing call. What is pointed at comes closer and brighter.
import { THREE } from '../vendor/iwsdk.js';
import { AUSGABE } from './luft.js';
import { T, sprache } from './sprache.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  weich = (x) => {
    x = klemm(x);
    return x * x * (3 - 2 * x);
  };
export const WARM = '#fff6ea',
  LEISE = '#d9d5e6',
  GOLD = '#ffd79a',
  EIS = '#a9e4ff';
const SCHRIFT = '"Segoe UI", system-ui, sans-serif';

// ---- a surface of loose words. Items: { k, text, x, y (middle, metres), g (size of the letters), dick, farbe, links, max (width), zeilen, tat, feld: [w, h], male(g, px) }
export function baueTafel(szene, breit, hoch, dichte = 640, ordnung = 8.8) {
  const c = document.createElement('canvas');
  c.width = Math.round(breit * dichte);
  c.height = Math.round(hoch * dichte);
  const g = c.getContext('2d'),
    bild = new THREE.CanvasTexture(c);
  bild.colorSpace = THREE.SRGBColorSpace;
  bild.anisotropy = 8;
  bild.generateMipmaps = true;
  bild.minFilter = THREE.LinearMipmapLinearFilter;
  const u = { t: { value: bild }, da: { value: 0 }, feld: { value: new THREE.Vector4(0, 0, 0, 0) }, hell: { value: 0 } },
    m = new THREE.Mesh(
      new THREE.PlaneGeometry(breit, hoch),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        uniforms: u,
        vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float da,hell; uniform vec4 feld; void main(){ vec2 q=u; float in_=0.; if(hell>.001){ vec2 d=abs(u-feld.xy)/max(feld.zw,.0001); in_=(1.-smoothstep(.92,1.,max(d.x,d.y)))*hell; q=feld.xy+(u-feld.xy)/(1.+.07*in_); } vec4 k=texture2D(t,q); float hauch=textureLod(t,q,4.5).a; gl_FragColor=vec4(mix(vec3(.004,.004,.012)+vec3(.05,.035,.02)*in_,k.rgb*(.90+.45*in_),smoothstep(.0,.7,k.a)),max(k.a,min(.72,hauch*1.9))*da*(.80+.20*max(in_,1.-hell*.6))); ${AUSGABE} }`,
      }),
    );
  m.renderOrder = ordnung;
  m.visible = false;
  m.frustumCulled = false;
  m.raycast = () => {};
  szene.add(m);
  let felder = [],
    heiss = null,
    bis = 0,
    uhr = 0,
    steht = '',
    soll = 0;
  const umbruch = (text, max, zeilen) => {
    const aus = [];
    let z = '';
    for (const w of String(text).split(' ')) {
      if (z && g.measureText(z + ' ' + w).width > max) {
        aus.push(z);
        z = w;
      } else z = z ? z + ' ' + w : w;
    }
    if (z) aus.push(z);
    if (aus.length > zeilen) {
      aus.length = zeilen;
      aus[zeilen - 1] += ' …';
    }
    return aus.map((l) => {
      if (g.measureText(l).width <= max) return l;
      l = l.replace(/ …$/, '');
      while (l.length > 2 && g.measureText(l + ' …').width > max) l = l.slice(0, -1);
      return l.trimEnd() + ' …';
    });
  };
  const o = new V(),
    r = new V(),
    q = new THREE.Quaternion();
  return {
    m,
    u,
    get da() {
      return u.da.value;
    },
    get heiss() {
      return uhr < bis ? heiss : null;
    },
    get felder() {
      return felder;
    },
    ortVon(k, v) {
      const f = felder.find((f) => f.k === k);
      return f ? m.localToWorld(v.set(f.x, f.y, 0)) : null;
    },
    // painted anew only when a word changes
    schreibe(l) {
      const s = JSON.stringify(l, (k, v) => (typeof v === 'function' ? undefined : v));
      const f = [];
      const neu = s !== steht;
      steht = s;
      if (neu) g.clearRect(0, 0, c.width, c.height);
      for (const i of l) {
        const x = (i.x + breit / 2) * dichte,
          y = (hoch / 2 - i.y) * dichte;
        let w = i.feld?.[0] ?? 0,
          h = i.feld?.[1] ?? 0;
        if (i.male && neu) {
          g.save();
          g.translate(x, y);
          i.male(g, dichte);
          g.restore();
        }
        if (i.text) {
          const px = i.g * dichte;
          g.font = `${i.dick ?? 500} ${px}px ${SCHRIFT}`;
          g.textBaseline = 'middle';
          g.textAlign = i.links ? 'left' : 'center';
          g.fillStyle = i.farbe ?? WARM;
          const z = umbruch(i.text, (i.max ?? breit) * dichte, i.zeilen ?? 1),
            hoehe = z.length * px * 1.24;
          if (neu) z.forEach((t, n) => g.fillText(t, x, y + (n - (z.length - 1) / 2) * px * 1.24));
          if (!i.feld) {
            w = Math.max(...z.map((t) => g.measureText(t).width)) / dichte + 0.05;
            h = hoehe / dichte + 0.035;
          }
          i.breit = w;
        }
        if (i.tat)
          f.push({
            k: i.k,
            x: i.x + (i.links && !i.feld ? w / 2 - 0.025 : 0),
            y: i.y,
            w: Math.max(w, 0.09),
            h: Math.max(h, 0.07),
            tat: i.tat,
          });
      }
      felder = f;
      if (neu) bild.needsUpdate = true;
    },
    stelle(ort, dreh) {
      m.position.copy(ort);
      m.rotation.set(0, dreh, 0);
      m.updateMatrixWorld();
    },
    zeig(x) {
      soll = x;
    },
    bild(dt, tempo = 6) {
      uhr += dt;
      u.da.value = klemm(u.da.value + (soll > u.da.value ? dt : -dt) * tempo * 0.6);
      if (Math.abs(u.da.value - soll) < dt * tempo * 0.6) u.da.value = soll;
      u.hell.value = zu(u.hell.value, uhr < bis ? 1 : 0, dt, 16);
      m.visible = u.da.value > 0.01;
    },
    // where a ray meets a word
    treffe(z) {
      if (soll < 0.5 || u.da.value < 0.6) return null;
      q.copy(m.quaternion).invert();
      o.copy(z.ort).sub(m.position).applyQuaternion(q);
      r.copy(z.richt).applyQuaternion(q);
      if (r.z > -0.05) return null;
      const t = -o.z / r.z,
        x = o.x + r.x * t,
        y = o.y + r.y * t;
      if (t < 0.05 || t > 9) return null;
      let b = null,
        d0 = 1e9;
      for (const f of felder) {
        const dx = Math.abs(x - f.x) - f.w / 2,
          dy = Math.abs(y - f.y) - f.h / 2;
        if (dx > 0.012 || dy > 0.012) continue;
        const d = (x - f.x) ** 2 + (y - f.y) ** 2;
        if (d < d0) {
          d0 = d;
          b = f;
        }
      }
      if (!b) return Math.abs(x) < breit / 2 && Math.abs(y) < hoch / 2 ? { weit: t, leer: true } : null;
      const neu = heiss !== b.k || uhr >= bis;
      heiss = b.k;
      bis = uhr + 0.12;
      u.feld.value.set(b.x / breit + 0.5, b.y / hoch + 0.5, b.w / breit / 2 + 0.008, b.h / hoch / 2 + 0.012);
      if (z.start) b.tat();
      return { weit: t, neu, gewaehlt: z.start };
    },
    raus() {
      szene.remove(m);
      m.geometry.dispose();
      m.material.dispose();
      bild.dispose();
    },
  };
}

const REIHEN = {
  de: ['1234567890', 'qwertzuiopü', 'asdfghjklöä', 'yxcvbnmß-,.'],
  en: ['1234567890', 'qwertyuiop', "asdfghjkl'", 'zxcvbnm-,.'],
};
export function baueThemen(szene, klang, { tu, sprich = null }) {
  const gross = baueTafel(szene, 2.36, 1.56, 620),
    tasten = baueTafel(szene, 1.24, 0.92, 760, 9),
    feld = baueTafel(szene, 1.24, 0.26, 760, 9),
    kopf = baueTafel(szene, 2.3, 0.46, 640, 8.7),
    nimm = baueTafel(szene, 1.3, 0.22, 640, 9.6),
    alle = [gross, tasten, feld, kopf, nimm];
  let ansicht = null,
    seite = 0,
    anker = null,
    daten = null,
    eingabe = null,
    meldung = '',
    meldeBis = 0,
    uhr = 0,
    weggelegt = false,
    neu = false,
    letzte = 0;
  const _a = new V(),
    stelle = (t, weit, hoch, seit = 0) => {
      const w = anker.w;
      _a.set(
        anker.ort.x - Math.sin(w) * weit + Math.cos(w) * seit,
        anker.hoch + hoch,
        anker.ort.z - Math.cos(w) * weit - Math.sin(w) * seit,
      );
      t.stelle(_a, w);
    };
  const klick = (f) => () => {
      klang?.waehlt?.();
      f();
      neu = true;
    },
    sag = (t, s = 5) => {
      meldung = t;
      meldeBis = uhr + s;
      neu = true;
    };
  // the picture of a topic, small: its own net, path or ruler, so that it is recognised before its name is read
  const sterne = (s, w, h, leer) => (g, px) => {
    const B = (w / 2) * px,
      H = (h / 2) * px;
    g.lineCap = 'round';
    if (s?.p?.length) {
      g.strokeStyle = 'rgba(255,215,160,.42)';
      g.lineWidth = 2;
      for (const [a, b] of s.l)
        if (s.p[a] && s.p[b]) {
          g.beginPath();
          g.moveTo(s.p[a][0] * B, -s.p[a][1] * H);
          g.lineTo(s.p[b][0] * B, -s.p[b][1] * H);
          g.stroke();
        }
      for (const [x, y, n] of s.p) {
        const r = 3 + 6 * n;
        const v = g.createRadialGradient(x * B, -y * H, 0, x * B, -y * H, r * 2.4);
        v.addColorStop(0, '#fffaf0');
        v.addColorStop(0.3, 'rgba(255,226,180,.9)');
        v.addColorStop(1, 'rgba(255,200,130,0)');
        g.fillStyle = v;
        g.beginPath();
        g.arc(x * B, -y * H, r * 2.4, 0, 7);
        g.fill();
      }
    } else if (s?.form === 'landscape')
      for (let i = 0; i < 6; i++) {
        g.strokeStyle = `rgba(169,228,255,${0.25 + 0.12 * i})`;
        g.lineWidth = 2.4;
        g.beginPath();
        for (let x = -40; x <= 40; x++) {
          const y =
            (Math.exp(-((x + 14) ** 2) / 90) * 0.9 + Math.exp(-((x - 16) ** 2) / 190) * 0.62 + 0.1 * Math.sin(x * 0.5 + i)) *
            (1 - i * 0.13);
          g[x < -39 ? 'moveTo' : 'lineTo']((x / 40) * B * (0.72 + 0.05 * i), (0.55 - 0.05 * i * -2 - y) * H * 0.8);
        }
        g.stroke();
      }
    else if (leer === 'plus') {
      g.strokeStyle = GOLD;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(-26, 0);
      g.lineTo(26, 0);
      g.moveTo(0, -26);
      g.lineTo(0, 26);
      g.stroke();
    } else {
      g.fillStyle = 'rgba(217,213,230,.5)';
      for (let i = 0; i < 9; i++) {
        g.beginPath();
        g.arc(Math.cos(i * 2.4) * Math.sqrt(i / 9) * B * 0.7, Math.sin(i * 2.4) * Math.sqrt(i / 9) * H * 0.7, 2.6, 0, 7);
        g.fill();
      }
    }
  };
  const wort = (k, text, x, y, g, tat, o = {}) => ({ k, text, x, y, g, ...(tat ? { tat: klick(tat) } : {}), ...o }),
    zaehlt = (t) =>
      [
        t.example ? T('Beispiel') : '',
        t.sources ? T(t.sources === 1 ? '1 Quelle' : '{0} Quellen', t.sources) : t.example ? '' : T('Noch leer'),
        t.asks ? T(t.asks === 1 ? '1 Frage' : '{0} Fragen', t.asks) : '',
      ]
        .filter(Boolean)
        .join(' · ');
  const inhalt = () => {
    if (!daten) return [];
    const l = [],
      unten = -0.7;
    if (ansicht === 'themen') {
      const da = daten.topics.filter((t) => !!t.away === weggelegt),
        fort = daten.topics.filter((t) => t.away).length,
        je = weggelegt ? 6 : 5,
        blaetter = Math.max(1, Math.ceil(da.length / je));
      seite = klemm(seite, 0, blaetter - 1);
      l.push(
        wort('titel', weggelegt ? T('Weggelegte Themen') : T('Womit willst du dich beschäftigen?'), 0, 0.68, 0.078, null, { dick: 600 }),
      );
      const z = da.slice(seite * je, seite * je + je).map((t) => ({ t }));
      if (!weggelegt) z.unshift({ neu: true });
      z.forEach(({ t, neu: n }, i) => {
        const reihe = Math.min(3, z.length - (i < 3 ? 0 : 3)),
          x = ((i % 3) - (reihe - 1) / 2) * 0.77,
          y = i < 3 ? 0.27 : -0.31,
          k = n ? 'neu' : 't:' + t.id;
        l.push(
          { k, x, y: y - 0.01, feld: [0.74, 0.54], tat: klick(() => tu.thema(n ? null : t.id)) },
          { k: k + '-bild', x, y: y + 0.1, male: sterne(n ? null : t.stars, 0.58, 0.24, n ? 'plus' : ''), stand: n ? 0 : t.stars },
          wort(k + '-name', n ? T('Neues Thema') : t.title, x, y - 0.115, 0.056, null, {
            max: 0.72,
            zeilen: 2,
            dick: 600,
            farbe: n ? GOLD : WARM,
          }),
          wort(k + '-zahl', n ? T('Mit eigenen Quellen') : zaehlt(t), x, y - 0.228, 0.052, null, { max: 0.74, dick: 400, farbe: LEISE }),
        );
      });
      if (blaetter > 1)
        l.push(
          wort('weiter', T('Weitere ({0} von {1})', seite + 1, blaetter), 0, unten, 0.052, () => {
            seite = (seite + 1) % blaetter;
          }),
        );
      if (fort || weggelegt)
        l.push(
          wort(
            'fort',
            weggelegt ? T('Zu den Themen') : T('Weggelegt ({0})', fort),
            0.78,
            unten,
            0.048,
            () => {
              weggelegt = !weggelegt;
              seite = 0;
            },
            { farbe: LEISE, dick: 400 },
          ),
        );
      if (tu.offen?.()) l.push(wort('zurueck', T('Zurück'), -0.92, unten, 0.052, () => tu.zurueck(), { farbe: LEISE }));
    } else if (ansicht === 'holen') {
      const n = daten.folder?.files.length ?? 0;
      l.push(wort('titel', T('Woher soll die Quelle kommen?'), 0, 0.6, 0.078, null, { dick: 600 }));
      for (const [i, [k, a, b, f]] of [
        ['studien', T('Studien suchen'), T('Forschungsarbeiten aus dem offenen Verzeichnis OpenAlex'), () => tu.studien()],
        [
          'ordner',
          T('Aus deinem Ordner'),
          n
            ? T(
                n === 1 ? '1 Datei liegt am PC im Ordner {1} bereit' : '{0} Dateien liegen am PC im Ordner {1} bereit',
                n,
                daten.folder.name,
              )
            : T('Dateien, die am PC im Ordner {0} liegen', daten.folder?.name ?? 'meine-quellen'),
          () => {
            ansicht = 'ordner';
            seite = 0;
          },
        ],
        ['netz', T('Webseite'), T('Im Netz nachsehen und die offene Seite hier behalten'), () => tu.netz()],
      ].entries()) {
        const y = 0.28 - i * 0.3;
        l.push(
          { k, x: 0, y: y - 0.035, feld: [1.9, 0.25], tat: klick(f) },
          wort(k + '-a', a, 0, y, 0.084, null, { dick: 600, farbe: GOLD }),
          wort(k + '-b', b, 0, y - 0.092, 0.052, null, { dick: 400, farbe: LEISE, max: 2.2 }),
        );
      }
      l.push(wort('zurueck', T('Zurück'), 0, unten, 0.056, () => api.zurueck(), { farbe: LEISE }));
    } else if (ansicht === 'ordner') {
      const f = daten.folder?.files ?? [],
        je = 12,
        blaetter = Math.max(1, Math.ceil(f.length / je));
      seite = klemm(seite, 0, blaetter - 1);
      l.push(wort('titel', T('Aus deinem Ordner'), 0, 0.68, 0.074, null, { dick: 600 }));
      if (!f.length)
        l.push(
          wort(
            'leer',
            T(
              'Hier liegt noch nichts. Was du am PC in den Ordner {0} im VibeWorldVR-Ordner legst, erscheint hier.',
              daten.folder?.name ?? 'meine-quellen',
            ),
            0,
            0.1,
            0.06,
            null,
            { max: 1.7, zeilen: 4, farbe: LEISE, dick: 400 },
          ),
        );
      f.slice(seite * je, seite * je + je).forEach((d, i) => {
        const x = i % 2 ? 0.08 : -1.1,
          y = 0.5 - Math.floor(i / 2) * 0.175;
        l.push(
          wort('f:' + d.id, d.title, x, y, 0.054, d.here ? null : () => tu.datei(d.id), {
            links: true,
            max: 0.98,
            farbe: d.here ? LEISE : WARM,
            dick: d.here ? 400 : 500,
          }),
          wort(
            'fa:' + d.id,
            [
              d.here
                ? T('Liegt schon hier')
                : ({ pdf: 'PDF', md: 'Text', txt: 'Text', csv: T('Tabelle'), json: T('Tabelle') }[d.art] ?? T('Bild')),
              d.in,
            ]
              .filter(Boolean)
              .join(' · '),
            x,
            y - 0.062,
            0.048,
            null,
            { links: true, max: 0.98, farbe: d.here ? GOLD : LEISE, dick: 400 },
          ),
        );
      });
      if (blaetter > 1)
        l.push(
          wort('weiter', T('Weitere ({0} von {1})', seite + 1, blaetter), 0.62, unten, 0.052, () => {
            seite = (seite + 1) % blaetter;
          }),
        );
      l.push(
        wort(
          'zurueck',
          f.some((d) => d.here) ? T('Fertig') : T('Zurück'),
          0,
          unten,
          0.058,
          () => (f.some((d) => d.here) ? api.zeig(null) : api.zurueck()),
          { farbe: GOLD },
        ),
      );
    }
    if (meldung && uhr < meldeBis && ansicht !== 'tippen')
      l.push(wort('meldung', meldung, 0, unten + 0.115, 0.056, null, { farbe: GOLD, max: 2.2 }));
    return l;
  };
  const tastatur = () => {
    const l = [],
      R = REIHEN[sprache] ?? REIHEN.en;
    R.forEach((r, j) =>
      [...r].forEach((b, i) =>
        l.push({
          k: 'x' + b,
          text: b,
          x: (i - (r.length - 1) / 2) * 0.102 + [0, 0, 0.02, -0.02][j],
          y: 0.27 - j * 0.108,
          g: 0.06,
          feld: [0.098, 0.104],
          dick: 500,
          tat: () => tippe(b),
        }),
      ),
    );
    const y = -0.17,
      a = -0.285,
      w = (k, t, x, y, b, f, farbe) => l.push({ k, text: t, x, y, g: 0.05, feld: [b, 0.1], farbe, dick: 600, tat: f });
    w('leer', T('Leertaste'), -0.14, y, 0.5, () => tippe(' '), LEISE);
    w(
      'loesche',
      T('Löschen'),
      0.36,
      y,
      0.3,
      () => {
        klang?.tipp?.();
        eingabe.wert = eingabe.alt ? '' : eingabe.wert.slice(0, -1);
        eingabe.alt = false;
      },
      LEISE,
    );
    if (sprich)
      w(
        'sprich',
        T('Sprechen'),
        -0.44,
        a,
        0.32,
        klick(() => sprich()),
        WARM,
      );
    w(
      'fertig',
      T('Fertig'),
      0,
      a,
      0.32,
      klick(() => fertig()),
      GOLD,
    );
    w(
      'ab',
      T('Zurück'),
      0.44,
      a,
      0.32,
      klick(() => api.zurueck()),
      LEISE,
    );
    if (eingabe.weg)
      l.push({ k: 'weg', text: eingabe.weg.name, x: 0, y: -0.405, g: 0.046, dick: 400, farbe: LEISE, tat: klick(eingabe.weg.tat) });
    return l;
  };
  const tippe = (b) => {
      klang?.tipp?.();
      if (eingabe.alt) {
        eingabe.wert = '';
        eingabe.alt = false;
      }
      /* what stood there before is replaced, not continued */ if (eingabe.wert.length < (eingabe.max ?? 120))
        eingabe.wert += eingabe.gross && (!eingabe.wert || / $/.test(eingabe.wert)) ? b.toUpperCase() : b;
    },
    fertig = () => {
      const e = eingabe,
        w = e.wert.trim();
      if (w.length < (e.min ?? 1)) return;
      eingabe = null;
      ansicht = e.danach ?? null;
      e.fertig(w);
    };
  const api = {
    get ansicht() {
      return ansicht;
    },
    get vorn() {
      return ansicht !== null;
    },
    get anker() {
      return anker;
    },
    get eingabe() {
      return eingabe;
    },
    tafeln: { gross, tasten, feld, kopf, nimm },
    sag,
    zeig(a, { gast = null, blick = null } = {}) {
      if (a === ansicht) return;
      if (a && gast && blick) api.stelle(gast, blick);
      ansicht = a;
      eingabe = null;
      seite = 0;
      weggelegt = false;
      neu = true;
      meldung = '';
      if (a) klang?.auf?.();
    },
    stelle(gast, blick) {
      if (Math.hypot(blick.x, blick.z) > 0.1) anker = { ort: gast.clone(), w: Math.atan2(-blick.x, -blick.z), hoch: gast.y };
    },
    ankerIst(a) {
      anker = a ? { ...a, ort: a.ort.clone() } : null;
    },
    schreib(e) {
      eingabe = { wert: '', gross: false, von: ansicht, ...e, alt: !!e.wert };
      ansicht = 'tippen';
      neu = true;
    },
    hoert(t) {
      if (eingabe) {
        eingabe.alt = false;
        eingabe.wert = String(t)
          .replace(/[.!?]+$/, '')
          .slice(0, eingabe.max ?? 120);
        return true;
      }
      return false;
    },
    zurueck() {
      if (ansicht === 'tippen') {
        const v = eingabe?.von ?? null;
        eingabe = null;
        ansicht = v;
        neu = true;
        return true;
      }
      if (ansicht === 'ordner') {
        ansicht = 'holen';
        seite = 0;
        neu = true;
        return true;
      }
      if (ansicht === 'holen') {
        ansicht = null;
        return true;
      }
      return ansicht === 'themen' && tu.offen?.() ? (tu.zurueck(), true) : false;
    },
    bediene(z) {
      let leer = null;
      for (const t of [nimm, tasten, feld, gross, kopf]) {
        const h = t.treffe(z);
        if (h && !h.leer) return h;
        if (h && t !== kopf && t !== nimm && !leer) leer = h;
      }
      return leer ? { weit: leer.weit } : null;
    },
    bild(dt, gast, blick, { da = false, d = null, zeile = null, portal = null } = {}) {
      uhr += dt;
      if (d) daten = d;
      const an = da && !!anker;
      if (ansicht && da && !anker) api.stelle(gast, blick);
      const tippt = ansicht === 'tippen';
      gross.zeig(an && ansicht && !tippt ? 1 : 0);
      tasten.zeig(an && tippt ? 1 : 0);
      feld.zeig(an && tippt ? 1 : 0);
      kopf.zeig(an && !ansicht && zeile ? 1 : 0);
      nimm.zeig(portal ? 1 : 0);
      if (an && ansicht && !tippt && (neu || uhr - letzte > 0.25)) {
        letzte = uhr;
        neu = false;
        gross.schreibe(inhalt());
      }
      if (an && tippt) {
        tasten.schreibe(tastatur());
        const e = eingabe;
        feld.schreibe([
          { k: 'frage', text: e.frage, x: 0, y: 0.065, g: 0.046, dick: 400, farbe: LEISE, max: 1.2 },
          {
            k: 'wert',
            text: (e.wert.length > 34 ? '…' + e.wert.slice(-33) : e.wert) + (Math.floor(uhr * 1.6) % 2 ? '|' : ' '),
            x: e.wert ? -0.56 : 0,
            y: -0.02,
            g: 0.066,
            dick: 600,
            links: !!e.wert,
            farbe: e.alt ? LEISE : WARM,
            max: 1.2,
          },
        ]);
      }
      if (an && !ansicht && zeile) kopf.schreibe(zeile.map((w) => (w.tat ? { ...w, tat: klick(w.tat) } : w)));
      if (anker) {
        stelle(gross, 1.95, -0.04);
        stelle(tasten, 1.3, -0.34);
        stelle(feld, 1.42, 0.12);
        stelle(kopf, 2.2, 0.66);
      }
      if (portal) {
        nimm.schreibe(portal.worte.map((w) => (w.tat ? { ...w, tat: klick(w.tat) } : w)));
        nimm.stelle(portal.ort, portal.dreh);
      }
      for (const t of alle) t.bild(dt, t === tasten ? 8 : 6);
    },
    raus() {
      for (const t of alle) t.raus();
    },
  };
  return api;
}
