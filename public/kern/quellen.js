// The sources of the study room: every file he gave in stands there as a sheet of light. One is taken out and read, a paragraph is touched and comes close, and what he then says is about this paragraph.
// The answer appears beside it and stays with it. What an answer rests on lights up in the source itself, so every statement shows where it comes from.
// The files are opened and drawn by the reader (quellen-leser.js) in a thread of its own; here a page only arrives as strips, one for each picture, so that the headset never waits.
//   q.bild(dt, gast, blick, { da, darf, land, boden, redet })     da: he stands in a study room · darf: nothing else is open in front of him · land: a landscape stands there · redet: the conversation shows words
//   q.bediene(z) → { weit, neu, gewaehlt } | null      q.zurueck() one step back, false when nothing was open      q.wo what he points at, for the question      q.platz(o) where the answer stands
// Which topic is open, how one is begun, and how a source gets in without leaving the headset: themen.js. How the content of a topic stands in the middle: darstellung.js
//   q.taten: what the menu of this room offers ({ id: { da, an, name, tu } })
//   q.tu('next-page' | 'previous-page')      q.satz(text) → () => void | null, spoken      q.ziele() things to point at      q.fragen (set from outside) begins to listen
import { THREE } from '../vendor/iwsdk.js';
import { mobil, AUSGABE } from './luft.js';
import { worte } from './lichtkugel.js';
import { finde } from './quellen-text.js';
import { baueThemen } from './themen.js';
import { baueDarstellung } from './darstellung.js';
import { T, SAETZE } from './sprache.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  weich = (x) => {
    x = klemm(x);
    return x * x * (3 - 2 * x);
  };
const FEIN = 1600,
  GROB = 384,
  BILDER = 6,
  MARKEN = 12,
  BELEGE = 4,
  HOCH = 1.46,
  WEIT = 1.72,
  NAH = 1.42,
  REGAL = 2.2,
  BLATT = 0.6,
  WARM = '#fff6ea',
  LEISE = '#d9d5e6',
  GOLD = '#ffd79a',
  EIS = '#a9e4ff';

// ---- one sheet. The page is black on white; here the writing becomes light and the white becomes a breath of darkness. Pictures keep their own colours
const FRAG = `varying vec2 u; varying float hoehe; uniform sampler2D t; uniform float da,auf,hell,wahlDa,zeigDa,boden,leer; uniform vec4 bilder[${BILDER}],zeig,wahl,marken[${MARKEN}],belege[${BELEGE}]; uniform vec2 mass;
float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float kiste(vec2 p,vec4 b,float w){ if(b.z<=0.) return 0.; vec2 q=(abs(p-b.xy-b.zw*.5)-b.zw*.5)*mass; return 1.-smoothstep(0.,w,length(max(q,0.))); }
void main(){ vec2 p=vec2(u.x,1.-u.y); vec3 c=texture2D(t,p).rgb; float foto=0.; for(int i=0;i<${BILDER};i++){ vec4 b=bilder[i]; if(b.z>0.) foto=max(foto,step(b.x,p.x)*step(p.x,b.x+b.z)*step(b.y,p.y)*step(p.y,b.y+b.w)); }
  float hi=max(c.r,max(c.g,c.b)), lo=min(c.r,min(c.g,c.b)); vec3 l=mix((c+(1.-hi-lo))*vec3(1.,.965,.91),c*.92,foto)*(1.-leer);
  float z=kiste(p,zeig,.018)*zeigDa, w=kiste(p,wahl,.03)*wahlDa; l*=(1.10+.16*hell+.20*z+.2*w)*mix(1.,.34+.66*max(w,z),wahlDa);
  vec3 g=vec3(.004,.006,.015)+vec3(.040,.030,.016)*z*.7+vec3(.030,.030,.040)*w*.6+vec3(.012,.016,.030)*hell*(1.-wahlDa);
  for(int i=0;i<${BELEGE};i++) g+=vec3(.010,.055,.085)*kiste(p,belege[i],.022); vec3 rand3=vec3(0.);
  for(int i=0;i<${MARKEN};i++){ vec4 m=marken[i]; if(m.z<=0.) continue; vec2 q=vec2(p.x-m.x,max(abs(p.y-m.y-m.z*.5)-m.z*.5,0.))*mass; float d=dot(q,q); rand3+=(m.w>1.5?vec3(.20,.62,1.):vec3(1.,.62,.22))*(exp(-d*90000.)*.9+exp(-d*2600.)*.16); }
  vec2 e=min(p,1.-p)*mass; float kante=smoothstep(0.,.07,min(e.x,e.y)), n=hs(floor(p*mass*95.)), s=smoothstep(n*.8,n*.8+.2,auf), funke=s*(1.-s)*4.;
  vec3 o=pow(max(l,0.),vec3(2.2))+g+rand3+vec3(1.,.72,.40)*funke*.55; float a=mix(.90,.97,foto)*kante*s*da*smoothstep(boden+.02,boden+.30,hoehe); a=max(a,leer*.0); if(a<.004) discard; gl_FragColor=vec4(o,a); ${AUSGABE} }`;
const viele = (n) => Array.from({ length: n }, () => new THREE.Vector4());
function baueBlatt(szene, ordnung) {
  const u = {
    t: { value: null },
    da: { value: 0 },
    auf: { value: 0 },
    hell: { value: 0 },
    wahlDa: { value: 0 },
    zeigDa: { value: 0 },
    boden: { value: -99 },
    leer: { value: 1 },
    bilder: { value: viele(BILDER) },
    zeig: { value: new THREE.Vector4() },
    wahl: { value: new THREE.Vector4() },
    marken: { value: viele(MARKEN) },
    belege: { value: viele(BELEGE) },
    mass: { value: new THREE.Vector2(1, 1) },
  };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      uniforms: u,
      vertexShader:
        'varying vec2 u; varying float hoehe; void main(){ u=uv; vec4 w=modelMatrix*vec4(position,1.); hoehe=w.y; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: FRAG,
    }),
  );
  m.renderOrder = ordnung;
  m.visible = false;
  m.frustumCulled = false;
  m.raycast = () => {};
  szene.add(m);
  return {
    m,
    u,
    raus() {
      szene.remove(m);
      m.geometry.dispose();
      m.material.dispose();
    },
  };
}

export function baueQuellen(maler, szene, klang, draht, { halle, portal = null, server = !mobil } = {}) {
  const gl = maler.getContext(),
    quelle = draht?.quelle ?? null;
  let tot = false;
  // ---- pages on the graphics card, filled strip by strip
  const fein = gl.getExtension('EXT_texture_filter_anisotropic'),
    warte = [];
  const leeres = (b, h) => {
    const roh = gl.createTexture(),
      stufen = Math.floor(Math.log2(Math.max(b, h))) + 1;
    maler.state.bindTexture(gl.TEXTURE_2D, roh);
    gl.texStorage2D(gl.TEXTURE_2D, stufen, gl.RGBA8, b, h);
    for (const [k, w] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, w);
    if (fein)
      gl.texParameteri(gl.TEXTURE_2D, fein.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(fein.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    maler.state.unbindTexture();
    const t = new THREE.ExternalTexture(roh);
    return {
      roh,
      t,
      b,
      h,
      weg() {
        gl.deleteTexture(roh);
        t.dispose();
      },
    };
  };
  const lade = () => {
    const a = warte.shift();
    if (!a) return;
    if (!a.t.tot) {
      const s = maler.state;
      s.bindTexture(gl.TEXTURE_2D, a.t.roh);
      s.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      s.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      s.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      s.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, a.y, gl.RGBA, gl.UNSIGNED_BYTE, a.bild);
      if (a.ende) gl.generateMipmap(gl.TEXTURE_2D);
      s.unbindTexture();
    }
    a.bild.close();
    if (a.ende) a.fertig?.();
  };

  // ---- the sources
  const regal = new Map();
  let raum = null,
    daten = { sources: [], places: [] },
    bekannt = null,
    zuBesuch = false,
    gezeigt = 0,
    anker = null,
    geerbt = null,
    da = 0,
    uhr = 0,
    zeigtAuf = null,
    zeigtBis = 0,
    lese = null,
    neu = false,
    noch = null;
  const grosse = baueBlatt(szene, 8.4),
    kopf = worte(szene, 1.5, 0.34, 620),
    notiz = worte(szene, 0.98, 1.5, 560),
    leerWort = worte(szene, 1.7, 0.5, 560),
    stand = worte(szene, 1.7, 0.34, 560);
  let notizText = '',
    kopfText = '',
    leerText = '',
    standText = '',
    thema = 0;
  const knopf = () => {
      const w = worte(szene, 0.78, 0.11, 640);
      return Object.assign(w, { text: '', da: 0, hell: 0, soll: 0, x: 0, y: 0, tat: null });
    },
    knoepfe = Object.fromEntries(['vor', 'zurueck', 'zu', 'mehr', 'fragen', 'merken', 'beleg', 'weg'].map((k) => [k, knopf()]));
  const schild = (w, text, farbe = WARM) => {
    const key = text + farbe;
    if (w.text === key) return w;
    w.text = key;
    w.schreibe([{ text, px: 42, dick: 500, farbe }]);
    w.breit = Math.min(0.78, 0.02 + text.length * 0.034);
    return w;
  };

  // ---- topics: the door leads to the overview, a chosen topic is a room of its own that belongs to this one
  const NAMEN = { net: 'Begriffsnetz', path: 'Zeitweg', scale: 'Maßstab', landscape: 'Landschaft' };
  let gewaehlt = null,
    nachher = null,
    laeuft = false,
    hoertBis = 0,
    seiteWort = '',
    seiteVon = '',
    letzteTat = -1,
    stehtDa = false,
    gestellt = null,
    blickJetzt = null,
    gastJetzt = null;
  const frag = async (d) => {
    try {
      const r = await fetch('./quellen', { method: 'POST', body: JSON.stringify({ room: raum, ...d }) }),
        a = await r.json().catch(() => ({}));
      return r.ok ? a : { error: a.error || 'Das hat gerade nicht geklappt.' };
    } catch {
      return { error: 'Der Raum erreicht seinen Server nicht.' };
    }
  };
  const thema_ = {
    async waehle(id) {
      if (laeuft) return;
      laeuft = true;
      try {
        const a = await frag({ topic: id === null ? { do: 'new' } : { do: 'open', id } });
        if (!a.room) return themen.sag(T(a.error));
        nachher = id === null ? 'holen' : null;
        gewaehlt = a.room;
        if (a.room === raum) {
          themen.zeig(nachher);
          nachher = null;
        } else {
          geerbt = anker && { ...anker, mitte: undefined, ort: anker.ort.clone() };
          themen.zeig(null);
          if (!(await halle.betritt(a.room))) {
            gewaehlt = null;
            nachher = null;
          }
        }
      } finally {
        laeuft = false;
      }
    },
    zeig(a) {
      if (laeuft || !raum || zuBesuch) return;
      nahe();
      if (lese) schliesse(true);
      form.waehle(null);
      themen.zeig(a);
    },
    zurueck() {
      if (gewaehlt) themen.zeig(null);
    },
    name() {
      nahe();
      themen.schreib({
        frage: T('Wie soll das Thema heißen?'),
        wert: daten.unnamed ? '' : (daten.title ?? ''),
        max: 40,
        gross: true,
        fertig: (t) => frag({ topic: { do: 'name', id: raum, title: t } }),
        weg: {
          name: T('Thema weglegen'),
          tat: async () => {
            const a = await frag({ topic: { do: 'away', id: raum } });
            if (a.error) return;
            gewaehlt = null;
            themen.zeig(null);
            halle.betritt(daten.base);
          },
        },
      });
    },
    wechsle() {
      const v = daten.view;
      if (!v?.can?.length) return;
      const i = v.can.indexOf(v.form);
      form.waehle(null);
      klang?.auf?.();
      sende({ form: v.can[(i + 1) % v.can.length] });
    },
    async datei(id) {
      const a = await frag({ take: id });
      if (a.error) themen.sag(T(a.error));
      else {
        klang?.auf?.();
        themen.sag(T('„{0}“ liegt jetzt in deinem Thema.', a.title));
      }
    },
  };
  // everything of a topic stands around the place where he began it; if he has turned away or walked off in the meantime, it comes to where he looks now
  const nahe = () => {
    if (!anker || !gastJetzt) return;
    const w = Math.atan2(-blickJetzt.x, -blickJetzt.z),
      ab = Math.abs(Math.atan2(Math.sin(w - anker.w), Math.cos(w - anker.w)));
    if (ab > 0.75 || Math.hypot(anker.ort.x - gastJetzt.x, anker.ort.z - gastJetzt.z) > 1.1)
      anker = { ...anker, ort: gastJetzt.clone(), w, hoch: gastJetzt.y };
  };
  const themen = baueThemen(szene, klang, {
    sprich: () => {
      hoertBis = uhr + 30;
      api.fragen?.();
    },
    tu: {
      thema: (id) => thema_.waehle(id),
      offen: () => gewaehlt !== null,
      zurueck: () => thema_.zurueck(),
      datei: (id) => thema_.datei(id),
      studien: () =>
        themen.schreib({ frage: T('Studien worüber? Englische Wörter finden am meisten.'), min: 3, fertig: (t) => api.studien(t) }),
      netz: () =>
        themen.schreib({
          frage: T('Wonach willst du im Netz sehen?'),
          min: 2,
          fertig: (t) =>
            portal?.oeffne(/^[^\s.]+(?:\.[^\s.]+)*\.[a-zäöü]{2,}(?:\/\S*)?$/i.test(t) ? { seite: 'https://' + t } : { suche: t }),
        }),
    },
  });
  const form = baueDarstellung(szene, klang);
  form.oeffne = (q, n, t) => oeffne(q, n, t);
  // the line over an open topic: its name, the ways on, and why the content stands the way it does
  const kopfzeile = () => {
    const v = daten.view ?? {},
      l = [
        {
          k: 'name',
          text: daten.unnamed ? T('Neues Thema') : (daten.topics?.find((t) => t.id === raum)?.title ?? daten.title ?? ''),
          x: 0,
          y: 0.16,
          g: 0.078,
          dick: 600,
          max: 2.1,
          ...(daten.base !== raum ? { tat: () => thema_.name() } : {}),
        },
      ],
      w = [
        [T('Themen'), 'themen', () => thema_.zeig('themen')],
        [T('Quelle holen'), 'holen', () => thema_.zeig('holen')],
        ...(v.can?.length > 1 || v.form === 'landscape' ? [[T('Ansicht: {0}', T(NAMEN[v.form])), 'form', () => thema_.wechsle()]] : []),
      ],
      breit = w.map(([t]) => t.length * 0.031 + 0.11),
      ganz = breit.reduce((a, b) => a + b, 0);
    let x = -ganz / 2;
    w.forEach(([text, k, tat], i) => {
      l.push({ k, text, x: x + breit[i] / 2, y: 0.02, g: 0.058, dick: 600, farbe: GOLD, tat });
      x += breit[i];
    });
    const warum =
      v.why && v.form
        ? v.by && v.by !== 'room'
          ? T('Von der KI geordnet: {0}', v.why)
          : T(v.why)
        : !v.form && daten.sources.some((q) => q.read)
          ? T('Für ein eigenes Bild ist das noch zu wenig Text. Hol weitere Quellen dazu.')
          : '';
    if (warum) l.push({ k: 'warum', text: warum, x: 0, y: -0.105, g: 0.053, dick: 400, farbe: LEISE, max: 2.2, zeilen: 2 });
    return l;
  };
  // a website that is open in a portal can stay here as a source
  const offeneSeite = (gast) => {
    const p = portal?.plaetze?.find(
      (p) => p.id && p.ziel && p.lauf > 0.75 && p.d?.art === 'seite' && p.d.wo && !p.d.licht && p.d.zustand === 'da',
    );
    if (!p || gewaehlt !== raum || zuBesuch) return null;
    const wer = p.id + p.d.wo + p.d.titel + (p.name ?? '');
    if (wer !== seiteVon) {
      seiteVon = wer;
      seiteWort = '';
    }
    const ort = p.g.localToWorld(new V(0, p.u.halb.value.y + 0.13, 0.03));
    return {
      ort,
      dreh: Math.atan2(gast.x - ort.x, gast.z - ort.z),
      worte: [
        {
          k: 'nimm',
          text: seiteWort || T('Als Quelle behalten'),
          x: 0,
          y: 0,
          g: 0.062,
          dick: 600,
          farbe: GOLD,
          max: 1.25,
          zeilen: 2,
          ...(seiteWort
            ? {}
            : {
                tat: async () => {
                  const w = wer;
                  seiteWort = T('Wird geholt …');
                  const a = await frag({ page: p.id });
                  if (w === seiteVon) seiteWort = a.error ? T(a.error) : T('Liegt jetzt in deinem Thema.');
                  if (!a.error) klang?.auf?.();
                  else
                    setTimeout(() => {
                      if (w === seiteVon) seiteWort = '';
                    }, 5000);
                },
              }),
        },
      ],
    };
  };

  let leser = null;
  const frage = (a) => {
    if (!leser) {
      leser = new Worker(new URL('./quellen-leser.js', import.meta.url), { type: 'module' });
      leser.onmessage = ({ data }) => hoere(data);
      leser.onerror = (e) => {
        console.error('Leser', e.message ?? 'Fehler');
        for (const s of regal.values()) if (!s.seiten) s.fehler ??= 'kaputt';
      };
    }
    leser.postMessage(a);
  };
  const fuelle = (s, d) => {
    const gross = d.breit > 600,
      ziel = gross ? lese : s;
    if (!ziel || (gross && (lese.id !== d.id || lese.seite !== d.seite))) return d.bild.close();
    const p = gross ? 'neues' : 'neuesKlein';
    if (d.y === 0) {
      if (ziel[p]) {
        ziel[p].tot = true;
        ziel[p].weg();
      }
      ziel[p] = leeres(d.breit, d.hoch);
    }
    const t = ziel[p];
    if (!t) return d.bild.close();
    warte.push({
      t,
      y: d.y,
      bild: d.bild,
      ende: d.ende,
      fertig: () => {
        if (t.tot || tot) return;
        ziel[p] = null;
        const alt = gross ? lese.t : s.t;
        if (gross) {
          lese.t = t;
          lese.fertig = d.seite;
          grosse.u.t.value = t.t;
          grosse.u.leer.value = 0;
          male();
        } else {
          s.t = t;
          s.b.u.t.value = t.t;
          s.b.u.leer.value = 0;
        }
        if (alt) {
          alt.tot = true;
          alt.weg();
        }
      },
    });
  };
  function hoere(d) {
    if (tot) return d.bild?.close();
    const s = regal.get(d.id);
    if (!s) return d.bild?.close();
    if (d.was === 'offen') {
      s.seiten = d.seiten;
      s.masse = d.masse;
      s.b.u.mass.value.set(...groesse(s.masse, BLATT));
      titel(s);
    } else if (d.was === 'text') {
      s.text[d.seite - 1] = d.bloecke;
      s.fotos[d.seite - 1] = d.bilder;
      if (d.mass) s.massVon[d.seite - 1] = d.mass;
      if (d.seite === 1) kleineBilder(s);
      if (lese?.id === s.id && lese.seite === d.seite) male();
    } else if (d.was === 'gelesen') {
      s.fertig = true;
      if (!s.read && !zuBesuch && ['pdf', 'text', 'data'].includes(s.art)) {
        s.read = true;
        fetch('./quellen/text', {
          method: 'POST',
          body: JSON.stringify({ room: raum, id: s.id, pages: s.text.map((l) => l.map((b) => b.text)) }),
        }).catch(() => {
          s.read = false;
        });
      }
      male();
    } else if (d.was === 'streifen') fuelle(s, d);
    else if (d.was === 'fehler') {
      if (d.seite) {
        console.error('Quelle', s.title, d.text);
        return;
      }
      s.fehler = d.grund;
      titel(s);
    }
  }
  const groesse = ([b, h], hoch, breit = hoch * 1.02) => {
      const k = Math.min(hoch / h, breit / b);
      return [b * k, h * k];
    },
    kleineBilder = (s) => {
      const l = s.fotos[0] ?? [];
      s.b.u.bilder.value.forEach((v, i) => (l[i] ? v.set(...l[i]) : v.set(0, 0, 0, 0)));
    };
  const stellen = (id) => daten.places.filter((p) => p.source === id),
    belegVon = (s) => daten.places.findLast((p) => p.source === s.id && p.by !== 'visitor' && s.offeneBelege.has(p.id));
  const titel = (s) => {
    const n = stellen(s.id).filter((p) => p.by === 'visitor').length,
      b = belegVon(s),
      z = s.fehler
        ? T(s.fehler === 'schloss' ? 'Mit einem Passwort geschützt' : 'Diese Datei lässt sich nicht lesen')
        : b
          ? T('Beleg: Seite {0}', b.page)
          : n
            ? T(n === 1 ? '1 Stelle' : '{0} Stellen', n)
            : s.find
              ? s.find.fetch === 'runs'
                ? T('Volltext kommt …')
                : s.find.line
              : s.art === 'link'
                ? T('Link')
                : s.seiten > 1
                  ? T('{0} Seiten', s.seiten)
                  : '';
    const key = s.title + z;
    if (s.steht === key) return;
    s.steht = key;
    s.w.schreibe([
      { text: s.title, px: 32, dick: 600, farbe: WARM, zeilen: s.find ? 3 : 2 },
      { text: z, px: 27, dick: 400, farbe: b ? EIS : s.fehler ? GOLD : LEISE, luft: 3 },
    ]);
  };
  const raeume = () => {
      for (const s of regal.values()) lass(s);
      regal.clear();
      schliesse(true);
      bekannt = null;
      anker = null;
      daten = { sources: [], places: [] };
    },
    lass = (s) => {
      if (leser) frage({ tu: 'zu', id: s.id });
      for (const t of [s.t, s.neuesKlein])
        if (t) {
          t.tot = true;
          t.weg();
        }
      s.b.raus();
      weg(s.w);
    },
    weg = (w) => {
      szene.remove(w.m);
      w.m.geometry.dispose();
      w.u.t.value.dispose();
      w.m.material.dispose();
    };

  const nimm = (d) => {
    if (tot || !d) return;
    if ((d.room ?? null) !== raum) {
      raeume();
      raum = d.room ?? null;
      gezeigt = d.show?.at ?? 0;
      zuBesuch = !!d.guest;
      if (raum) {
        if (d.base !== raum) gewaehlt = raum;
        /* a topic, or a guest: no overview before it */ if (nachher && gewaehlt === raum) {
          themen.zeig(nachher);
          nachher = null;
        }
      }
    }
    zuBesuch = !!d.guest;
    form.nimm(raum ? d.view : null, (id) => d.sources.find((s) => s.id === id)?.title ?? '');
    if (!raum) return;
    daten = d;
    neu = true;
    const ids = new Set(d.sources.map((s) => s.id));
    for (const s of regal.values())
      if (!ids.has(s.id)) {
        if (lese?.id === s.id) schliesse();
        lass(s);
        regal.delete(s.id);
      }
    for (const x of d.sources) {
      let s = regal.get(x.id);
      if (!s) {
        s = {
          ...x,
          text: [],
          fotos: [],
          massVon: [],
          seiten: 0,
          masse: [420, 594],
          auf: 0,
          hell: 0,
          nah: 0,
          k: 0,
          offeneBelege: new Set(),
          b: baueBlatt(szene, 8.2),
          w: worte(szene, 0.54, 0.33, 560),
          ort: new V(),
          frisch: !!bekannt,
        };
        s.b.u.mass.value.set(...groesse(s.masse, BLATT));
        regal.set(x.id, s);
        if (x.art === 'link') {
          s.seiten = 1;
          s.fertig = true;
        } else {
          frage({
            tu: 'oeffne',
            id: x.id,
            url: new URL(`./quellen/datei?room=${raum}&id=${x.id}`, location.href).href,
            art: x.art,
            titel: x.title,
          });
          frage({ tu: 'seite', id: x.id, seite: 1, breit: GROB });
        }
        if (s.frisch) klang?.auf?.();
      } else {
        s.title = x.title;
        s.read ||= x.read;
      }
      s.find = x.find ?? null;
    }
    // a new proof: the sheet it stands in lights up; on the page that is open it is there at once
    const alle = new Set(d.places.map((p) => p.id));
    if (bekannt)
      for (const p of d.places)
        if (!bekannt.has(p.id) && p.by !== 'visitor') {
          const s = regal.get(p.source);
          if (s && !(lese?.id === s.id && lese.seite === p.page)) s.offeneBelege.add(p.id);
          klang?.ton?.(74, 0.05, 0);
        }
    bekannt = alle;
    for (const s of regal.values()) titel(s);
    male();
    if (d.show && d.show.at > gezeigt) {
      gezeigt = d.show.at;
      if (regal.has(d.show.source)) oeffne(d.show.source, d.show.page, d.show.text);
    }
  };
  const hole = async () => {
      try {
        const r = await fetch('./quellen.json', { cache: 'no-store' });
        if (r.ok) nimm(await r.json());
      } catch {}
    },
    hoert = (e) => {
      try {
        nimm(JSON.parse(e.data));
      } catch (x) {
        console.error('Quellen', x);
      }
    };
  if (server && quelle) {
    quelle.addEventListener('quellen', hoert);
    hole();
  }
  const sende = (d) =>
    server
      ? fetch('./quellen', { method: 'POST', body: JSON.stringify({ room: raum, ...d }) })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
      : Promise.resolve(null);

  // ---- reading
  const blockVon = (s, n, text) => {
      const l = s.text[n - 1] ?? [],
        i = text ? finde(l, text.replace(/…$/, '')) : -1;
      return i < 0 ? null : { i, ...l[i] };
    },
    gleich = (p) => lese.wahl && p.text === kurz(lese.wahl.text),
    kurz = (t) => (t.length <= 1200 ? t : t.slice(0, 1199).trimEnd() + '…'),
    stelleJetzt = () =>
      lese?.wahl ? daten.places.find((p) => p.source === lese.id && p.page === lese.seite && p.by === 'visitor' && gleich(p)) : null;
  // what is marked on the open page: his places as a warm line at the edge, proofs as a cool light behind the words
  function male() {
    if (!lese) return;
    const s = regal.get(lese.id),
      u = grosse.u,
      n = lese.seite;
    if (lese.suche && s.text[n - 1]) {
      const b = blockVon(s, n, lese.suche);
      lese.suche = null;
      if (b) waehle(b, true);
    }
    if (lese.fertig !== n) return;
    const f = s.fotos[n - 1] ?? [];
    u.bilder.value.forEach((v, i) => (f[i] ? v.set(...f[i]) : v.set(0, 0, 0, 0)));
    const m = [],
      b = [];
    for (const p of daten.places) {
      if (p.source !== s.id || p.page !== n) continue;
      const box = p.box ?? blockVon(s, n, p.text)?.box;
      if (!box) continue;
      if (p.by !== 'visitor') {
        b.push(box);
        s.offeneBelege.delete(p.id);
      }
      m.push([Math.max(0.012, box[0] - 0.026), box[1], box[3], p.by === 'visitor' ? 1 : 2]);
    }
    u.marken.value.forEach((v, i) => {
      const x = m[m.length - 1 - i];
      x ? v.set(...x) : v.set(0, 0, 0, 0);
    });
    u.belege.value.forEach((v, i) => {
      const x = b[b.length - 1 - i];
      x ? v.set(...x) : v.set(0, 0, 0, 0);
    });
    titel(s);
  }
  function seite(n, suche = null) {
    const s = regal.get(lese.id);
    n = klemm(n, 1, s.seiten || 2000 /* not read yet, after an exchange for example */);
    if (n === lese.seite && lese.fertig === n) {
      if (suche) {
        lese.suche = suche;
        male();
      }
      return;
    }
    lese.seite = n;
    lese.wahl = null;
    lese.suche = suche;
    for (const k of ['neues'])
      if (lese[k]) {
        lese[k].tot = true;
        lese[k].weg();
        lese[k] = null;
      }
    frage({ tu: 'seite', id: lese.id, seite: n, breit: FEIN });
    klang?.ton?.(66, 0.03);
  }
  function oeffne(id, n = null, suche = null) {
    const s = regal.get(id);
    if (!s || s.fehler) return false;
    if (s.art === 'link') {
      halle.sende({ do: 'open', room: raum, item: id });
      return true;
    }
    const b = belegVon(s);
    if (!n && b) {
      n = b.page;
      suche = b.text;
    }
    if (lese?.id !== id) {
      schliesse(true);
      lese = {
        id,
        seite: 0,
        wahl: null,
        t: null,
        neues: null,
        fertig: 0,
        k: 0,
        fuer: 0,
        pos: s.ort.clone(),
        dreh: null,
        gross: BLATT / HOCH,
        von: null,
        mass: null,
      };
      klang?.auf?.();
    } else if (!n) return true;
    seite(n || 1, suche);
    return true;
  }
  function schliesse(sofort = false) {
    if (!lese) return;
    const s = regal.get(lese.id);
    if (s) {
      s.auf = 0.5;
    }
    for (const t of [lese.neues, lese.t])
      if (t) {
        t.tot = true;
        t.weg();
      }
    lese = null;
    grosse.u.t.value = null;
    grosse.u.leer.value = 1;
    grosse.u.wahlDa.value = 0;
    for (const k of Object.values(knoepfe)) k.soll = 0;
    if (!sofort) klang?.waehlt?.();
  }
  const waehle = (b, still = false) => {
    if (!lese) return;
    if (b && lese.wahl?.i === b.i) b = null;
    lese.wahl = b;
    if (b) grosse.u.wahl.value.set(...b.box);
    if (!still) klang?.waehlt?.();
  };

  // ---- where things stand. In the middle of the shelf is what he looks at when he comes in; with a landscape in front of him it stands on his left
  const richt = (w) => _r.set(-Math.sin(w), 0, -Math.cos(w)),
    _r = new V(),
    _a = new V(),
    _b = new V(),
    _q = new THREE.Quaternion(),
    HOCHACHSE = new V(0, 1, 0),
    liste = () => [...regal.values()].sort((a, b) => a.nr - b.nr).slice(-14);
  const api = {
    fragen: null,
    /* listen to him */ sage: null,
    /* a sentence for the AI of the room */ get offen() {
      return !!lese || form.wahl !== null || (themen.vorn && (themen.ansicht !== 'themen' || gewaehlt !== null));
    },
    get da() {
      return (da > 0.5 && !!raum) || stehtDa;
    },
    themen,
    form,
    get gewaehlt() {
      return gewaehlt;
    },
    get anker() {
      return anker;
    },
    get lese() {
      return lese;
    },
    get quellen() {
      return liste();
    },
    get daten() {
      return daten;
    },
    oeffne,
    waehle,
    seite: (n) => lese && seite(n),
    nimm,
    hole,
    // where he stopped reading: { room, source, page, text, auto }. auto = it lay open when he went, so it lies there again. Otherwise one word opens it, also from the overview of the topics
    merkeNoch(x) {
      noch = x;
    },
    get kannAnknuepfen() {
      return !!noch && !!raum && !zuBesuch && !(lese?.id === noch.source);
    },
    knuepfAn() {
      if (!noch) return;
      if (noch.room === raum) noch.auto = true;
      else {
        noch.auto = true;
        thema_.waehle(noch.room);
      }
    },
    get wo() {
      if (!lese || da < 0.5 || zuBesuch) return null;
      const w = lese.wahl;
      return { source: lese.id, page: lese.seite, box: w?.box ?? null, text: w ? kurz(w.text) : '' };
    },
    platz(o) {
      if (!lese?.mass && themen.vorn && themen.ansicht === 'themen' && anker) {
        o.set(anker.ort.x - Math.sin(anker.w) * 2.3, anker.hoch - 1.02, anker.ort.z - Math.cos(anker.w) * 2.3);
        return 1.9;
      }
      /* the topics lie before him: what is said stands under them, never over one */ if (!lese?.mass || da < 0.5) return false;
      const [x, y] = spalte();
      return welt(x, y, 0.03, o);
    },
    zurueck() {
      if (themen.vorn) {
        if (themen.zurueck()) return true;
        if (!lese) return false;
      }
      if (!lese) {
        if (form.wahl === null) return false;
        form.waehle(null);
        return true;
      }
      if (lese.wahl) waehle(null);
      else schliesse();
      return true;
    },
    tu(was) {
      if (!lese || da < 0.5) return false;
      seite(lese.seite + (was === 'previous-page' ? -1 : 1));
      return true;
    },
    // asking for studies comes before everything else that understands a sentence
    vor(t) {
      if (themen.eingabe && hoertBis > uhr)
        return () => {
          hoertBis = 0;
          themen.hoert(t);
        };
      if (raum && !zuBesuch && server && (stehtDa || da > 0.5)) {
        if (SAETZE.themenZeig?.test(t)) return () => thema_.zeig('themen');
        if (SAETZE.themaNeu?.test(t)) return () => thema_.waehle(null);
        if (SAETZE.quelleHol?.test(t) && gewaehlt === raum) return () => thema_.zeig('holen');
      }
      if (da < 0.5 || zuBesuch) return null;
      const st = SAETZE.studien?.exec(t);
      return st ? () => api.studien(st[1], t) : thema > uhr ? () => api.studien(t) : null;
    },
    satz(t) {
      if (da < 0.5) return null;
      const w = t.toLowerCase(),
        n = SAETZE.quelleSeite?.exec(w),
        o = SAETZE.quelleOeffnen?.exec(w);
      if (lese) {
        if (SAETZE.quelleVor?.test(w)) return () => api.tu('next-page');
        if (SAETZE.quelleZurueck?.test(w)) return () => api.tu('previous-page');
        if (SAETZE.quelleZu?.test(w)) return () => schliesse();
        if (n) return () => seite(Number(n[1]));
      }
      if (o) {
        const s = liste().find((s) => s.title.toLowerCase().includes(o[1].trim()));
        if (s) return () => oeffne(s.id);
      }
      return null;
    },
    // looking for studies: with an AI in the room it gets the sentence and finds the words, otherwise his own words are looked up as they are
    async studien(t, ganz = null) {
      thema = 0;
      let q = String(t ?? '').trim();
      if (/^(?:da|hier)zu$|^(?:this|that|it)$/i.test(q)) q = lese ? regal.get(lese.id).title : '';
      const a = await sende({ search: q });
      if (a?.ai) api.sage?.(ganz ?? T('Such mir Studien zu {0}', t));
      return a;
    },
    ziele() {
      if (da < 0.5) return [];
      const l = lese ? [] : form.ziele();
      l.push(
        ...liste()
          .filter((s) => s.id !== lese?.id)
          .map((s) => ({ id: 'quelle-' + s.id, name: s.title, wo: (v) => v.copy(s.ort) })),
      );
      if (lese?.mass) {
        l.push({
          id: 'seite',
          name: `${regal.get(lese.id).title}, ${T('Seite {0}', lese.seite)}`,
          wo: (v) => v.copy(lese.pos),
          ...(lese.wahl ? {} : { jetzt: true }),
        });
        if (lese.wahl)
          l.push({
            id: 'stelle',
            name: kurz(lese.wahl.text).slice(0, 80),
            wo: (v) => {
              const b = lese.wahl?.box;
              return b ? welt(0, (0.5 - b[1] - b[3] / 2) * lese.mass[1], 0, v) : false;
            },
            jetzt: true,
          });
      }
      return l;
    },
    // pointing: first the words, then the open page, then the shelf
    bediene(z) {
      if (!raum || !z.da) return null;
      if (stehtDa) {
        const h = themen.bediene(z);
        if (h || themen.vorn) return h;
      }
      if (da < 0.6) return null;
      let q = null;
      if (lese?.mass && lese.k > 0.5) {
        q = treffe(z, lese.pos, lese.dreh);
        if (q) {
          for (const [k, w] of Object.entries(knoepfe))
            if (w.soll && w.da > 0.3 && Math.abs(q.x - w.x) < w.breit / 2 + 0.05 && Math.abs(q.y - w.y) < 0.062) {
              const frisch = zeigtAuf !== k;
              zeigtAuf = k;
              zeigtBis = uhr + 0.12;
              if (z.start) {
                klang?.waehlt?.();
                w.tat?.();
              }
              return { weit: q.weit, neu: frisch, gewaehlt: z.start };
            }
          const [b, h] = lese.mass,
            x = q.x / b + 0.5,
            y = 0.5 - q.y / h;
          if (x > 0 && x < 1 && y > 0 && y < 1) {
            const s = regal.get(lese.id),
              l = lese.fertig === lese.seite ? (s.text[lese.seite - 1] ?? []) : [];
            let best = null,
              w0 = 0.035;
            for (const [i, k] of l.entries()) {
              if (k.text.length < 4) continue;
              const dx = Math.max(k.box[0] - x, x - k.box[0] - k.box[2], 0) * b,
                dy = Math.max(k.box[1] - y, y - k.box[1] - k.box[3], 0) * h,
                d = Math.hypot(dx, dy);
              if (d < w0) {
                w0 = d;
                best = { i, ...k };
              }
            }
            const key = best ? 'b' + best.i : 'blatt',
              frisch = zeigtAuf !== key && !!best;
            zeigtAuf = key;
            zeigtBis = uhr + 0.12;
            if (best) grosse.u.zeig.value.set(...best.box);
            if (z.start) {
              if (best) waehle(best);
              else if (lese.wahl) waehle(null);
            }
            return { weit: q.weit, neu: frisch, gewaehlt: z.start && !!best };
          }
        }
      }
      let nah = null;
      for (const s of liste()) {
        if (s.id === lese?.id || s.auf < 0.5) continue;
        const h = treffe(z, s.ort, s.dreh);
        if (!h) continue;
        const [b, hh] = s.b.u.mass.value.toArray();
        if (Math.abs(h.x) < b / 2 + 0.03 && h.y < hh / 2 + 0.03 && h.y > -hh / 2 - 0.3 && (!nah || h.weit < nah.weit)) nah = { ...h, s };
      }
      if (!nah) return form.bediene(z);
      const frisch = zeigtAuf !== nah.s.id;
      zeigtAuf = nah.s.id;
      zeigtBis = uhr + 0.12;
      if (z.start) oeffne(nah.s.id);
      return { weit: nah.weit, neu: frisch, gewaehlt: z.start };
    },
    bild(dt, gast, blick, { da: hier = false, darf = true, land = false, boden = 0, redet = false } = {}) {
      uhr += dt;
      if (warte.length) lade();
      const an = hier && !!raum && raum === halle.jetzt?.id;
      if (noch?.auto && an && noch.room === raum && !lese && !(halle.offen && halle.an)) {
        if (gewaehlt !== raum) {
          gewaehlt = raum;
          themen.zeig(null);
        } else if (!themen.vorn && da > 0.5 && regal.has(noch.source)) {
          const o = noch;
          noch = { ...o, auto: false };
          oeffne(o.source, o.page, o.text || null);
        }
      }
      gastJetzt = gast;
      blickJetzt = blick;
      if (halle.an || (halle.jetzt && halle.jetzt.type !== 'study')) {
        gewaehlt = null;
        themen.zeig(null);
      }
      if (an && !anker && geerbt) {
        anker = geerbt;
        geerbt = null;
      }
      if (an && !anker && Math.hypot(blick.x, blick.z) > 0.1)
        anker = { ort: gast.clone(), w: Math.atan2(-blick.x, -blick.z), hoch: gast.y };
      if (an && server && !zuBesuch && daten.topics && gewaehlt !== raum && !laeuft && !themen.vorn) themen.zeig('themen');
      // a landscape belongs to the open topic: it rises with it, and sinks while something else is being chosen in front of him
      if (an && server && !laeuft && daten.room === raum) {
        const s = gewaehlt === raum && !themen.vorn ? `${raum} ${daten.view?.form}` : raum;
        if (s !== gestellt) {
          gestellt = s;
          sende({ view: s !== raum });
        }
      }
      {
        const vorn = themen.vorn,
          p = an ? offeneSeite(gast) : null,
          zeile = an && !zuBesuch && server && !lese && !vorn && da > 0.3 ? kopfzeile() : null;
        themen.ankerIst(anker);
        themen.bild(dt, gast, blick, { da: an && darf, d: daten, zeile, portal: p });
        stehtDa = an && (!!p || (darf && (vorn || !!zeile)));
        darf &&= !vorn;
        if (anker) {
          richt(anker.w - 0.04);
          _a.copy(anker.ort)
            .addScaledVector(_r, 2.45)
            .setY(anker.hoch - 0.14);
        }
        form.bild(dt, {
          da: an && darf && da > 0.3 && !!anker && gewaehlt === raum,
          ort: anker ? _a : null,
          dreh: (anker?.w ?? 0) - 0.04,
          zart: !!lese || redet,
        });
      }
      da = klemm(da + (an && darf ? dt / 0.6 : -dt / 0.35));
      if (!an) {
        anker = null;
        if (da <= 0 && lese) schliesse(true);
      }
      if (da <= 0) {
        for (const s of regal.values()) {
          s.b.m.visible = s.w.m.visible = false;
        }
        grosse.m.visible = kopf.m.visible = notiz.m.visible = leerWort.m.visible = stand.m.visible = false;
        for (const k of Object.values(knoepfe)) k.m.visible = false;
        return;
      }
      if (!anker) return;
      land ||= form.steht;
      const sicht = weich(da),
        l0 = liste(),
        funde = l0.filter((s) => s.find),
        eigene = l0.filter((s) => !s.find),
        l = [...eigene, ...funde] /* what was found hangs to the right of his own, where he already looks */,
        n = l.length,
        zwei = n > (funde.length ? 5 : 7),
        erste = zwei ? Math.ceil(n / 2) : n,
        zeile = Math.max(erste, n - erste),
        platz = land
          ? 0.8 + (zeile - 1) * 0.1675
          : 0 /* the first one from the right stays clear of the land, more of them go on to the left */,
        mitte = zu(anker.mitte ?? platz, platz, dt, 2.5);
      anker.mitte = mitte;
      if (zeigtBis < uhr) zeigtAuf = null;
      l.forEach((s, i) => {
        const r = i < erste ? 0 : 1,
          j = i - r * erste,
          m = r ? n - erste : erste,
          w = anker.w + mitte - (j - (m - 1) / 2) * 0.335,
          frisch = s.dreh === undefined;
        const y = anker.hoch + (zwei ? (r ? -0.8 : 0.06) : -0.1);
        s.w0 = frisch ? w : zu(s.w0, w, dt, 4);
        s.y0 = frisch ? y : zu(s.y0, y, dt, 4);
        richt(s.w0);
        s.ort.set(anker.ort.x, s.y0, anker.ort.z).addScaledVector(_r, REGAL - 0.22 * weich(s.nah));
        s.dreh = s.w0;
        const zeig = zeigtAuf === s.id,
          bereit = s.t || s.art === 'link' || s.fehler,
          weg_ = lese?.id === s.id;
        s.auf = klemm(s.auf + (bereit && !weg_ ? dt / 1.1 : weg_ ? -dt / 0.3 : 0));
        s.nah = zu(s.nah, zeig ? 1 : 0, dt, 9);
        const glimmt = s.offeneBelege.size ? 0.55 + 0.45 * Math.sin(uhr * 2.2) : 0;
        s.hell = zu(s.hell, Math.max(zeig ? 1 : 0, glimmt), dt, 8);
        const u = s.b.u,
          hinter =
            lese?.mass &&
            lese.dreh !== null &&
            Math.abs(Math.atan2(Math.sin(s.dreh - lese.dreh), Math.cos(s.dreh - lese.dreh))) < Math.atan(lese.mass[0] / 2 / 1.72) + 0.06,
          zart = hinter ? 0 : lese ? (lese.wahl || redet ? 0.1 : 0.42) : redet ? 0.22 : 1,
          m_ = u.mass.value;
        s.b.m.position.copy(s.ort);
        s.b.m.rotation.set(0, s.dreh, 0);
        s.b.m.scale.set(m_.x, m_.y, 1);
        u.auf.value = weich(s.auf);
        u.da.value = sicht * Math.max(zart, s.hell);
        u.hell.value = s.hell;
        s.b.m.visible = s.auf > 0.01;
        s.w.m.position.copy(s.ort).setY(s.ort.y - m_.y / 2 - 0.185);
        s.w.m.rotation.y = s.dreh;
        s.w.u.da.value = sicht * weich(bereit ? s.auf : 0.8) * Math.max(zart, s.hell);
        s.w.u.hell.value = s.hell;
        s.w.m.visible = s.w.u.da.value > 0.01;
      });
      {
        const leer = !n && neu && server;
        const t = leer
          ? T('Hier liegt noch keine Quelle.') + T('Zeig oben auf „Quelle holen“: Studien, Dateien vom PC oder eine Webseite.')
          : '';
        if (leer && t !== leerText) {
          leerText = t;
          leerWort.schreibe([
            { text: T('Hier liegt noch keine Quelle.'), px: 52, dick: 600, farbe: WARM },
            {
              text: T('Zeig oben auf „Quelle holen“: Studien, Dateien vom PC oder eine Webseite.'),
              px: 38,
              dick: 400,
              farbe: LEISE,
              zeilen: 3,
              luft: 10,
            },
          ]);
        }
        leerWort.u.da.value = zu(leerWort.u.da.value, leer ? sicht : 0, dt, 3);
        leerWort.m.visible = leerWort.u.da.value > 0.01;
        if (leer) {
          richt(anker.w + mitte);
          leerWort.m.position
            .copy(anker.ort)
            .addScaledVector(_r, REGAL)
            .setY(anker.hoch - 0.16);
          leerWort.m.rotation.y = anker.w + mitte;
        }
      }
      // above the shelf: how the search for studies stands
      {
        const f = daten.search,
          frisch = f && (f.state === 'searching' || Date.now() - f.at < 90000 || (f.state === 'done' && funde.some((x) => !x.find.keep))),
          hoch = anker.hoch + (zwei ? 0.06 : -0.1) + (n ? 0.44 : 0.34);
        const [a, b, farbe] =
          thema > uhr
            ? [T('Worüber?'), T('Sag zum Beispiel: Schlaf und Gedächtnis'), WARM]
            : !frisch
              ? ['', '', WARM]
              : f.state === 'searching'
                ? [T('Suche Studien …'), f.q, WARM]
                : f.state === 'done'
                  ? [T(f.n === 1 ? '1 Studie' : '{0} Studien', f.n), f.q, WARM]
                  : f.state === 'none'
                    ? [T('Keine Studien gefunden'), T('Zu „{0}“. Englische Wörter finden am meisten.', f.q), WARM]
                    : f.state === 'limit'
                      ? [
                          T('Für heute sind die Suchen verbraucht'),
                          f.key
                            ? T('Morgen geht es weiter.')
                            : T('Mit einem kostenlosen Schlüssel gehen mehr: am PC die Seite papersuche.html öffnen.'),
                          GOLD,
                        ]
                      : f.state === 'key'
                        ? [T('OpenAlex nimmt den Schlüssel nicht an'), T('Am PC die Seite papersuche.html öffnen.'), GOLD]
                        : [
                            T(f.state === 'offline' ? 'OpenAlex ist gerade nicht erreichbar' : 'Die Suche hat nicht geklappt'),
                            T('Versuch es gleich noch einmal.'),
                            GOLD,
                          ];
        const key = a + b;
        if (a && key !== standText) {
          standText = key;
          stand.schreibe([
            { text: a, px: 46, dick: 600, farbe },
            { text: b, px: 32, dick: 400, farbe: LEISE, zeilen: 2, luft: 6 },
          ]);
        }
        const zart = lese ? 0 : 1,
          mw =
            anker.w + mitte - (zeile - 1) * 0.1675 + (zeile > 1 ? 0.1675 : 0); /* over the end that stays in place when more sheets come */
        stand.u.da.value = zu(stand.u.da.value, a ? sicht * zart : 0, dt, 5);
        stand.m.visible = stand.u.da.value > 0.01;
        richt(mw);
        if (stand.m.visible) {
          stand.m.position
            .copy(anker.ort)
            .addScaledVector(_r, REGAL)
            .setY(hoch + 0.17 + stand.hoehe / 2);
          stand.m.rotation.y = mw;
        }
      }
      // the open page: it comes out of its place in the shelf, a chosen paragraph comes to the height of the eyes
      const u = grosse.u,
        s = lese && regal.get(lese.id);
      if (s) {
        if (!lese.von) {
          lese.von = gast.clone();
          const w = Math.atan2(gast.x - s.ort.x, gast.z - s.ort.z);
          lese.dreh = w;
        }
        const mass = groesse(s.massVon[lese.seite - 1] ?? s.masse, HOCH, 1.75),
          w = lese.wahl,
          gross = w ? 1.34 : 1,
          neben = w || redet ? 1 : 0,
          weit = w ? NAH : WEIT;
        lese.fuer = zu(lese.fuer, neben, dt, 3.5);
        lese.gross = zu(lese.gross, gross, dt, 3.8);
        lese.mass = [mass[0] * lese.gross, mass[1] * lese.gross];
        const ey = lese.von.y - 0.06,
          cy = w ? ey - (0.5 - w.box[1] - Math.min(w.box[3], 0.3) / 2) * mass[1] * gross : ey;
        richt(lese.dreh);
        _a.copy(lese.von).addScaledVector(_r, weit).setY(cy);
        _b.set(Math.cos(lese.dreh), 0, -Math.sin(lese.dreh));
        _a.addScaledVector(_b, -0.4 * lese.fuer);
        lese.pos.lerp(_a, 1 - Math.exp(-dt * 4.2));
        lese.k = klemm(lese.k + (lese.t ? dt / 0.8 : 0));
        grosse.m.position.copy(lese.pos);
        grosse.m.rotation.set(0, lese.dreh, 0);
        grosse.m.scale.set(lese.mass[0], lese.mass[1], 1);
        u.mass.value.set(...lese.mass);
        u.da.value = sicht;
        u.auf.value = weich(lese.k);
        u.boden.value = boden;
        u.wahlDa.value = zu(u.wahlDa.value, w ? 1 : 0, dt, 6);
        u.zeigDa.value = zu(
          u.zeigDa.value,
          typeof zeigtAuf === 'string' && zeigtAuf[0] === 'b' && zeigtAuf !== 'blatt' && zeigtAuf !== 'beleg' ? 1 : 0,
          dt,
          12,
        );
        u.hell.value = lese.fertig === lese.seite ? 0.3 : 0.3 + 0.2 * Math.sin(uhr * 5);
        grosse.m.visible = lese.k > 0.01;
        setzeWorte(s, w, sicht * weich(lese.k), dt, redet, gast);
        if (uhr > (lese.gemeldet ?? 0)) {
          lese.gemeldet = uhr + 0.8;
          const x = JSON.stringify([lese.id, lese.seite, w?.i]);
          if (x !== steht) {
            steht = x;
            sende({ looks: { source: lese.id, page: lese.seite, text: w ? kurz(w.text) : '' } });
          }
        }
      } else {
        grosse.m.visible = kopf.m.visible = notiz.m.visible = false;
        for (const k of Object.values(knoepfe)) {
          k.da = 0;
          k.m.visible = false;
        }
        if (steht) {
          steht = '';
          if (raum) sende({ looks: null });
        }
      }
    },
    // a live update: the page he reads stays open
    uebernimm(alt) {
      const a = alt?.lese;
      gewaehlt = alt?.gewaehlt ?? alt?.daten?.room ?? null;
      if (alt?.themen?.ansicht && alt.themen.ansicht !== 'tippen') themen.zeig(alt.themen.ansicht);
      if (alt?.anker) geerbt = { ...alt.anker, ort: alt.anker.ort.clone() };
      /* everything stays where it stood */ if (alt?.daten) nimm({ room: null });
      hole().then(() => {
        if (a) oeffne(a.id, a.seite, a.wahl?.text ?? null);
      });
    },
    raus() {
      if (tot) return;
      tot = true;
      quelle?.removeEventListener('quellen', hoert);
      raeume();
      leser?.terminate();
      grosse.raus();
      themen.raus();
      form.raus();
      for (const w of [kopf, notiz, leerWort, stand, ...Object.values(knoepfe)]) weg(w);
      for (const a of warte) a.bild.close();
      warte.length = 0;
    },
  };
  // what the menu of this room offers; the same as the words over the topic
  const einmal = (f) => () => {
      if (letzteTat === uhr) return;
      letzteTat = uhr;
      f();
    },
    frei = () => !!raum && !zuBesuch && server;
  api.taten = {
    topics: {
      da: frei,
      an: () => themen.ansicht === 'themen',
      name: () => T('Themen'),
      tu: einmal(() => (themen.ansicht === 'themen' ? thema_.zurueck() : thema_.zeig('themen'))),
    },
    'new-topic': { da: frei, name: () => T('Neues Thema'), tu: einmal(() => thema_.waehle(null)) },
    'add-sources': {
      da: () => frei() && gewaehlt === raum,
      an: () => ['holen', 'ordner'].includes(themen.ansicht),
      name: () => T('Quelle holen'),
      tu: einmal(() => (['holen', 'ordner'].includes(themen.ansicht) ? themen.zeig(null) : thema_.zeig('holen'))),
    },
    'change-view': {
      da: () => frei() && gewaehlt === raum && !themen.vorn && (daten.view?.can?.length > 1 || daten.view?.form === 'landscape'),
      name: () => T('Ansicht: {0}', T(NAMEN[daten.view?.form] ?? '')),
      tu: einmal(() => thema_.wechsle()),
    },
  };
  let steht = '';
  function treffe(z, ort, dreh) {
    const nx = Math.sin(dreh),
      nz = Math.cos(dreh),
      t0 = z.richt.x * nx + z.richt.z * nz;
    if (t0 > -0.05) return null;
    const t = ((ort.x - z.ort.x) * nx + (ort.z - z.ort.z) * nz) / t0;
    if (t < 0.05 || t > 9) return null;
    const x = z.ort.x + z.richt.x * t - ort.x,
      y = z.ort.y + z.richt.y * t - ort.y,
      q = z.ort.z + z.richt.z * t - ort.z;
    return { weit: t, x: x * nz - q * nx, y };
  }
  const welt = (x, y, vor, o) => {
    const c = Math.cos(lese.dreh),
      s = Math.sin(lese.dreh);
    return o.set(lese.pos.x + c * x + s * vor, lese.pos.y + y, lese.pos.z - s * x + c * vor);
  };
  // beside the page, at the height of the chosen paragraph: here the answer appears, and here stands what was said about it before
  const spalte = () => {
    const w = lese.wahl,
      [b, h] = lese.mass;
    return [b / 2 + 0.56, w ? (0.5 - w.box[1] - Math.min(w.box[3], 0.3) / 2) * h : 0.1];
  };
  function setzeWorte(s, w, sicht, dt, redet, gast) {
    const [b, h] = lese.mass,
      [sx, sy] = spalte(),
      unten = -h / 2 - 0.02,
      K = knoepfe;
    for (const k of Object.values(K)) k.soll = 0;
    const setz = (k, text, x, y, tat, farbe) => {
      const q = schild(K[k], text, farbe);
      q.x = x;
      q.y = y;
      q.soll = 1;
      q.tat = tat;
      return q;
    };
    if (!w) {
      const viele_ = s.seiten > 1;
      if (viele_ && lese.seite > 1) setz('zurueck', T('Vorige Seite'), -0.52, unten - 0.06, () => seite(lese.seite - 1));
      if (viele_ && lese.seite < s.seiten) setz('vor', T('Nächste Seite'), 0.52, unten - 0.06, () => seite(lese.seite + 1));
      setz('zu', T('Zurücklegen'), 0, unten - 0.17, () => schliesse());
      if (s.find?.pdf && !zuBesuch)
        setz(
          'mehr',
          s.find.fetch === 'runs' ? T('Volltext kommt …') : s.find.fetch === 'failed' ? T('Volltext geht nicht') : T('Volltext holen'),
          0.56,
          unten - 0.17,
          () => {
            if (s.find.fetch !== 'runs') sende({ full: s.id });
          },
          s.find.fetch ? LEISE : GOLD,
        );
      if (s.find && !s.find.keep && !zuBesuch) setz('merken', T('Behalten'), 0, unten - 0.28, () => sende({ keep: s.id }));
      if (s.art === 'data')
        setz('mehr', T('Als Landschaft'), 0.52, unten - 0.17, () => {
          halle.sende({ do: 'open', room: raum, item: s.id });
          schliesse();
        });
      if (!zuBesuch)
        setz(
          'weg',
          T('Herausnehmen'),
          -0.6,
          unten - 0.17,
          () => {
            if (lese.sicher > uhr) {
              halle.sende({ do: 'away', room: raum, item: s.id });
              schliesse();
            } else lese.sicher = uhr + 5;
          },
          lese.sicher > uhr ? GOLD : LEISE,
        );
      if (lese.sicher > uhr) schild(K.weg, T('Wirklich?'), GOLD);
    }
    const p = stelleJetzt(),
      antworten = p?.asks.filter((a) => a.q) ?? [],
      b_ = belegVon(s);
    if (b_)
      setz(
        'beleg',
        T('Beleg: Seite {0}', b_.page),
        w || redet ? sx : 0,
        w || redet ? sy + 0.46 : h / 2 + 0.1,
        () => seite(b_.page, b_.text),
        EIS,
      );
    if (w && !zuBesuch) {
      const y = sy - (redet || antworten.length ? 0.52 : 0.0);
      setz('fragen', T('Dazu fragen'), sx, y + (redet || antworten.length ? 0 : 0.06), () => api.fragen?.());
      if (p && !antworten.length)
        setz(
          'merken',
          T('Markierung löschen'),
          sx,
          y - 0.1,
          () => {
            sende({ unmark: p.id });
          },
          LEISE,
        );
      else if (!p)
        setz(
          'merken',
          T('Merken'),
          sx,
          y - 0.07,
          () => {
            sende({ mark: api.wo });
          },
          GOLD,
        );
    }
    const t = !redet && w && antworten.length ? JSON.stringify(antworten.slice(-2)) : '';
    if (t && t !== notizText) {
      notizText = t;
      const letzte = antworten.at(-1),
        wer =
          letzte.by &&
          T(
            { companion: 'Begleiter', researcher: 'Forscher', builder: 'Baumeister', writer: 'Schreiber', checker: 'Prüfer' }[letzte.by] ??
              letzte.by,
          );
      notiz.schreibe([
        { text: `„${letzte.q}“`, px: 32, dick: 400, farbe: LEISE, zeilen: 3, links: true },
        { text: letzte.a ?? T('Noch keine Antwort.'), px: 38, dick: 500, farbe: WARM, zeilen: 13, luft: 12, links: true },
        { text: letzte.a && wer ? wer : '', px: 27, dick: 400, farbe: LEISE, luft: 8, links: true },
      ]);
    }
    notiz.u.da.value = zu(notiz.u.da.value, t ? sicht : 0, dt, t ? 5 : 9);
    notiz.m.visible = notiz.u.da.value > 0.01;
    if (notiz.m.visible) {
      welt(sx, sy - 0.75 + notiz.hoehe / 2 + 0.03, 0.02, notiz.m.position);
      notiz.m.rotation.y = lese.dreh;
    }
    if (t && K.fragen.soll) {
      K.fragen.y = sy - notiz.hoehe / 2 - 0.08;
    }
    const kt = !w ? s.title + '|' + lese.seite + '|' + s.seiten : '';
    if (kt && kt !== kopfText) {
      kopfText = kt;
      kopf.schreibe([{ text: s.seiten > 1 ? T('Seite {0} von {1}', lese.seite, s.seiten) : ' ', px: 40, dick: 400, farbe: LEISE }]);
    }
    kopf.u.da.value = zu(kopf.u.da.value, kt && s.seiten > 1 ? sicht : 0, dt, 7);
    kopf.m.visible = kopf.u.da.value > 0.01;
    if (kopf.m.visible) {
      welt(0, unten - 0.06 - 0.17 + kopf.hoehe / 2, 0.01, kopf.m.position);
      kopf.m.rotation.y = lese.dreh;
    }
    for (const [k, q] of Object.entries(K)) {
      q.da = klemm(q.da + (q.soll ? dt / 0.35 : -dt / 0.15));
      q.hell = zu(q.hell, zeigtAuf === k ? 1 : 0, dt, 12);
      q.u.da.value = q.da * sicht * (0.72 + 0.28 * q.hell);
      q.u.hell.value = q.hell * 2;
      q.m.visible = q.da > 0.01;
      if (q.m.visible) {
        welt(q.x, q.y - 0.055 + q.hoehe / 2, 0.02 + 0.03 * q.hell, q.m.position);
        q.m.rotation.y = lese.dreh;
      }
    }
  }
  return api;
}
