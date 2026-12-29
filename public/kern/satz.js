// The sentence and what becomes of it, in every room the same. In the white room the words he says stand large before him, loosen into sparks, the white opens behind them, and out of the very same sparks grows
// what he has named. Close to the words one light says how things stand: listening, building, done. It only ever shows what is really going on.
//   s.sag(text)      as if he had said it: in the white room a new room comes of it, inside a room it is a wish for this room
//   s.sprich()       opens the ear for one sentence, or closes it again
//   s.zeige(text)    only the words, nothing comes of them (for pictures); s.zeige('') lets them go
//   s.fremd = { art: 'hoert' | 'denkt' | 'baut' | 'fertig' | 'nichts', was: 'words beside the light', laut: 0..1 }    for pictures: this is shown instead of the real state; null = the real one again
// Everything runs on the clock of the room (bild(dt)), nothing on the clock of the computer.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, mobil, AUGE } from './luft.js';
import { baueSchrift } from './stille.js';
import { deute } from './zuruf.js';
import { T, SAETZE } from './sprache.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  weich = (x) => {
    x = klemm(x);
    return x * x * (3 - 2 * x);
  },
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t));
export const MASS = { weit: 2.1, breit: 1.2, loest: 1.5, saat: 2.6, haelt: 1.4, fertig: 6, wartet: 14 };
// how long the finished sentence stands still before it loosens: long enough to read it once, never long enough to wait for it
export const LESEZEIT = (t) => klemm(0.8 + 0.022 * t.length, 1.2, 2.6);
export const HOEHE = (t) => (t.length > 110 ? 0.078 : t.length > 60 ? 0.096 : t.length > 34 ? 0.115 : 0.135);
// what grows, in his words and not in those of the program
export const DINGE = {
    trees: 'Wald',
    water: 'Wasser',
    moon: 'Mond',
    sun: 'Sonne',
    planet: 'Planet',
    stars: 'Sterne',
    aurora: 'Polarlicht',
    snow: 'Schnee',
    rain: 'Regen',
    mist: 'Nebel',
    fire: 'Feuer',
    lanterns: 'Laternen',
    flowers: 'Blumen',
    grass: 'Gras',
    mountains: 'Berge',
    butterflies: 'Schmetterlinge',
    birds: 'Vögel',
    fish: 'Fische',
    fireflies: 'Glühwürmchen',
    words: 'Worte',
  },
  LAND = { ground: 'Boden', light: 'Licht', hills: 'Hügel', grass: 'Gras', life: 'Leben' };
// one state out of what the parts report. Whoever hears comes first, then what grows, then whoever thinks; `fertig` only right after something has grown
export const lageAus = ({ hoert, baut, denkt, warBau }) =>
  hoert ? 'hoert' : baut ? 'baut' : denkt ? 'denkt' : warBau ? 'fertig' : 'nichts';
const FARBE = {
    hoert: [0.107, 0.337, 1],
    baut: [0.107, 0.337, 1],
    denkt: [0.107, 0.337, 1],
    fertig: [0.074, 1, 0.352],
    nichts: [0.107, 0.337, 1],
  },
  ART = { nichts: 0, hoert: 1, baut: 2, denkt: 2, fertig: 3 };
const AUS = `
#include <colorspace_fragment>`;

export function baueSatz(szene, klang, { halle, erschaffen, gespraech, zuruf, portal, weite }) {
  const schrift = baueSchrift(szene, 1.36, 0.66, mobil ? 560 : 820),
    dazu = baueSchrift(szene, 1.5, 0.2, mobil ? 560 : 760);
  schrift.m.renderOrder = 19.4;
  dazu.m.renderOrder = 24.2;
  // ---- the sparks of the sentence: light in the dark, ink on the white, each one by what is behind it at this moment
  const VIEL = mobil ? 3600 : 9000,
    g = new THREE.BufferGeometry(),
    ort = new Float32Array(VIEL * 3),
    wie = new Float32Array(VIEL * 4);
  for (let i = 0; i < wie.length; i++) wie[i] = Math.random();
  g.setAttribute('position', new THREE.BufferAttribute(ort, 3));
  g.setAttribute('wie', new THREE.BufferAttribute(wie, 4));
  g.setDrawRange(0, 0);
  g.boundingSphere = new THREE.Sphere(new V(), 1e9);
  const u = {
    zeit: geteilt.zeit,
    pix: geteilt.pix,
    da: { value: 0 },
    zer: { value: 0 },
    saat: { value: 0 },
    breit: { value: 1 },
    boden: { value: 0 },
    vorn: { value: new THREE.Vector2(0, -1) },
    auf: halle.u.auf,
    weiss: halle.u.da,
    hell: { value: 0 },
    tinte: { value: halle.farben.tinte },
    licht: { value: new V(1, 0.66, 0.3) },
  };
  const funken = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      toneMapped: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: u,
      vertexShader: `attribute vec4 wie; uniform float zeit,pix,da,zer,saat,breit,boden,weiss,hell; uniform vec2 vorn,auf; uniform vec3 tinte,licht; varying vec3 f; varying float t,h;
      vec3 strom(vec3 q,float s){ return vec3(sin(q.z+s)+cos(q.y*1.3-s*.7),sin(q.x*1.2+s*.8)+cos(q.z*.9+s*.5),sin(q.y+s*.6)+cos(q.x*1.1-s*.9)); }
      void main(){ float x=clamp(position.x/breit+.5,0.,1.), z=clamp(zer*1.7-x*.7,0.,1.); z=z*z*(3.-2.*z); vec3 p=position; p+=strom(p*3.4+wie.x*2.6,zeit*.55)*(.0015+.040*z*(.25+wie.y)); p.z+=z*(wie.z-.5)*.20; p.y+=z*.022*sin(zeit*.8+x*5.);
        vec4 q=modelMatrix*vec4(p,1.); float s=clamp(saat*1.6-wie.z*.6,0.,1.), s2=s*s; vec2 quer=vec2(-vorn.y,vorn.x); q.xz+=(vorn*(1.6+13.*wie.x*wie.x)+quer*(wie.y-.5)*(5.+16.*wie.x))*s2; q.y=mix(q.y,boden+.04+.5*wie.w*wie.w*wie.w,s2)+sin(3.1416*s)*(.25+.7*wie.w); q.xyz+=strom(q.xyz*.8+wie.x*9.,zeit*.6)*.16*s*(1.-s);
        vec3 v=normalize(q.xyz-${AUGE}); float w=acos(clamp(dot(v,normalize(vec3(auf.x,.02,auf.y))),-1.,1.)), wand=weiss>.998?1.:smoothstep(0.,1.,(weiss*4.4-w)/1.15); t=hell*wand;
        h=smoothstep(0.,.35,z)*da*(1.-smoothstep(.62,1.,s))*(.70+.30*sin(zeit*(1.+3.*wie.y)+wie.x*60.)); f=mix(licht*(.62+.5*wie.w),tinte,t);
        vec4 e=viewMatrix*q; gl_Position=projectionMatrix*e; float m=.0062+.0040*wie.y+.012*s, px=m*projectionMatrix[1][1]*pix/max(-e.z,.05); gl_PointSize=clamp(px,1.6,30.); h*=min(1.,px*px/2.4); if(h<.004) gl_Position=vec4(0.,0.,9.,1.); }`,
      fragmentShader: `varying vec3 f; varying float t,h; void main(){ vec2 q=gl_PointCoord-.5; float d=dot(q,q); if(d>.25) discard; float a=(exp(-d*20.)*.75+exp(-d*90.))*h, k=smoothstep(.25,.06,d)*h*.85*t; gl_FragColor=vec4(f*mix(a,1.,t),1.); ${AUS} gl_FragColor=vec4(gl_FragColor.rgb*mix(1.,k,t),k); }`,
    }),
  );
  funken.renderOrder = 19.3;
  funken.visible = false;
  funken.frustumCulled = false;
  funken.raycast = () => {};
  szene.add(funken);
  // ---- the one light that says how things stand: a ring that opens with his voice · sparks that circle and gather · one steady point after a last ripple
  const z = {
    zeit: geteilt.zeit,
    da: { value: 0 },
    grund: { value: 0 },
    art: { value: 0 },
    vor: { value: 0 },
    misch: { value: 1 },
    laut: { value: 0 },
    seit: { value: 0 },
    farbe: { value: new V(...FARBE.hoert) },
    mass: { value: new THREE.Vector2(0.1, 0.06) },
    hell: u.hell,
  };
  const zeichen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.74),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      toneMapped: false,
      uniforms: z,
      vertexShader:
        'varying vec2 p; void main(){ p=(uv-.5)*vec2(2.2,.74); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 p; uniform float zeit,da,grund,art,vor,misch,laut,seit,hell; uniform vec3 farbe; uniform vec2 mass;
      float punkt(vec2 q,float r){ return smoothstep(r,r*.35,length(q)); }
      float form(float a,vec2 q){ float r=length(q), w=atan(q.y,q.x); if(a<.5) return 0.;
        if(a<1.5){ float R=.026+.020*laut+.0025*sin(zeit*2.); return exp(-pow((r-R)/.0042,2.))*.95+punkt(q,.012)*.9+exp(-pow((r-R-.018*(.4+laut))/.0040,2.))*.45*laut; }
        if(a<2.5){ float s=0.; for(int i=0;i<7;i++){ float f=float(i), k=fract(zeit*.42+f/7.), R=.050*(1.-k*k*.82), b=f*2.399+zeit*1.5+k*3.2; s=max(s,punkt(q-vec2(cos(b),sin(b))*R,.0085)*smoothstep(0.,.18,k)*smoothstep(1.,.86,k)); } return max(s,punkt(q,.010+.003*sin(zeit*2.6))); }
        float k=clamp(seit/1.3,0.,1.); return punkt(q,.019)+exp(-pow((r-.020-.055*k)/.0050,2.))*(1.-k)*.9; }
      void main(){ vec2 q=p-vec2(0.,.085), m=max(abs(p-vec2(0.,.03))-mass*.5,0.); float s=mix(form(vor,q),form(art,q),misch), hof=exp(-dot(q,q)*420.)*.30*(1.-hell)*step(.5,mix(vor,art,step(.5,misch)));
        float a=grund*.66*exp(-dot(m,m)*34.)*smoothstep(1.1,.8,abs(p.x))*smoothstep(.37,.22,abs(p.y)); vec3 c=mix(vec3(.004,.006,.016),farbe,clamp(s+hof,0.,1.)); float al=max(a,clamp(s+hof,0.,1.)); if(al*da<.003) discard; gl_FragColor=vec4(c,al*da); ${AUS} }`,
    }),
  );
  zeichen.renderOrder = 24.1;
  zeichen.visible = false;
  zeichen.frustumCulled = false;
  zeichen.raycast = () => {};
  szene.add(zeichen);

  let phase = '',
    t = 0,
    text = '',
    wort = '',
    hoert = false,
    gehoert = false,
    leise = false,
    bereit = false,
    stehtDa = 0,
    zerfall = 0,
    saat = 0,
    gelesen = null,
    da = 0,
    lage = 'nichts',
    was = '',
    lageDa = 0,
    warBau = 0,
    bauSeit = 0,
    bauRuht = 9,
    wuchs = false,
    namen = [],
    uhr = 0,
    abgewandt = 0,
    gier = 0,
    stellt = true,
    vr = false,
    nurZeigen = false,
    warHalle = false,
    ziel = null,
    auftrag = 0,
    boden = 0,
    nachher = null,
    hinweis = '';
  const mitte = new V(),
    gast = new V(),
    blick = new V(0, 0, -1),
    _a = new V(),
    kopf = () => Math.atan2(-blick.x, -blick.z);
  // straight ahead of where he looked when it began, and it stays there: his words belong to the place where something comes into being, not to the being beside him
  const stelle = () => {
    gier = kopf();
    mitte.set(gast.x - Math.sin(gier) * MASS.weit, gast.y, gast.z - Math.cos(gier) * MASS.weit);
    abgewandt = 0;
    stellt = false;
  };
  const schreibe = (w, zart = 1) => schrift.schreibe([{ text: w, h: HOEHE(w), dick: 500, zart }], MASS.breit),
    kurz = (w) => (w.length > 170 ? w.slice(0, 169).replace(/\s+\S*$/, '') + ' …' : w);
  // every lit spot of the painted words becomes a place for a spark, so that nothing jumps when the words turn into sparks
  const saehe = () => {
    const c = schrift.u.t.value.image,
      d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data,
      l = [];
    for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 110) l.push(x, y);
    const n = l.length ? Math.min(VIEL, Math.round((1500 + text.length * 130) * (mobil ? 0.5 : 1))) : 0,
      je = c.width / 1.36;
    for (let i = 0; i < n; i++) {
      const k = Math.floor((Math.random() * l.length) / 2) * 2;
      ort[i * 3] = (l[k] + Math.random() * 2 - c.width / 2) / je;
      ort[i * 3 + 1] = (c.height / 2 - l[k + 1] - Math.random() * 2) / je;
      ort[i * 3 + 2] = 0;
    }
    g.setDrawRange(0, n);
    g.attributes.position.needsUpdate = true;
    u.breit.value = Math.max(0.2, schrift.weite);
    return n;
  };
  // the same places as points of the room: from there the new things come
  const quelle = () => {
    const n = g.drawRange.count,
      p = new Float32Array(n * 3);
    schrift.m.updateMatrixWorld();
    for (let i = 0; i < n; i++) {
      _a.set(
        ort[i * 3] + (Math.random() - 0.5) * 0.05,
        ort[i * 3 + 1] + (Math.random() - 0.5) * 0.05,
        (Math.random() - 0.5) * 0.16,
      ).applyMatrix4(schrift.m.matrixWorld);
      p[i * 3] = _a.x;
      p[i * 3 + 1] = _a.y;
      p[i * 3 + 2] = _a.z;
    }
    return n ? { n, g: { attributes: { position: { array: p } } } } : null;
  };
  const geh = (p) => {
      phase = p;
      t = 0;
    },
    liesFrei = (ja = false) => {
      const f = gelesen;
      gelesen = null;
      f?.(ja);
    },
    weg = () => {
      liesFrei();
      nachher = null;
      erschaffen.quelle = null;
      if (phase === 'steht' || phase === 'hoert') geh('legt');
      else if (phase && phase !== 'geht' && phase !== 'legt') geh('geht');
      halle.leise = false;
    };
  const imWeissen = () => halle.an && ['tueren', 'neu'].includes(halle.ansicht) && !halle.tauft && halle.erreichbar;
  // the words stand there; what comes of them is decided by the server, and the white opens only when he has read them
  const stehe = (w) => {
    stelle();
    text = w;
    wort = '';
    hinweis = '';
    schreibe(kurz(w));
    saehe();
    zerfall = saat = 0;
    geh('steht');
    klang?.auf?.();
  };
  const werde = async (w) => {
    const meins = ++auftrag;
    nurZeigen = false;
    stehe(w);
    namen = [];
    halle.leise = true;
    const a = await halle.ausSatz(w, () =>
      meins !== auftrag || phase !== 'steht'
        ? Promise.resolve(false)
        : new Promise((f) => {
            gelesen = f;
          }),
    );
    if (meins !== auftrag) return !!a;
    if (!a) {
      weg();
      return false;
    }
    api.aufGesagt?.({ hinein: !!(a.grew?.length || a.unknown), ...a });
    if (a.drin === false || !(a.grew?.length || a.unknown)) {
      weg();
      return true;
    } /* a concept, a kind of room, a name: another view takes over */
    ziel = a.room;
    if (a.unknown) nachher = w;
    geh('hinein');
    return true;
  };

  const api = {
    aufGesagt: null,
    fremd: null,
    get phase() {
      return phase;
    },
    get text() {
      return text;
    },
    get hoert() {
      return hoert;
    },
    get gehoert() {
      return gehoert;
    },
    get wort() {
      return wort;
    },
    get lage() {
      return lage;
    },
    get was() {
      return was;
    },
    get belegt() {
      return phase !== '' || hoert;
    },
    get moeglich() {
      return imWeissen();
    },
    funken,
    zeichen,
    schrift,
    mitte,
    async sag(w) {
      w = String(w ?? '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!w) return false;
      if (imWeissen()) return werde(w);
      if (halle.an) return !!(await halle.sagt(w));
      return gespraech.sag(w);
    },
    zeige(w) {
      w = String(w ?? '')
        .replace(/\s+/g, ' ')
        .trim();
      auftrag++;
      if (!w) {
        weg();
        return;
      }
      nurZeigen = true;
      stehe(w);
    },
    loese() {
      if (phase === 'steht') geh('loest');
    },
    saee() {
      if (phase) geh('geht');
    },
    // one ear for the white room: a command of the room is carried out, „such nach …“ looks on the net, everything else is what shall come into being
    sprich({ leise: still = false } = {}) {
      if (!imWeissen()) return gespraech.sprich({ leise: still });
      if (hoert) {
        zuruf.ende();
        return;
      }
      if (phase && phase !== 'geht' && phase !== 'legt') return;
      hoert = true;
      gehoert = bereit = false;
      leise = still;
      wort = '';
      hinweis = '';
      stelle();
      const aus = () => {
        hoert = false;
      };
      zuruf.satz({
        leise: still,
        bereit: () => {
          bereit = true;
          klang?.tipp?.();
        },
        zeig: (w, echt) => {
          if (echt) {
            if (!gehoert) {
              gehoert = true;
              geh('hoert');
            }
            wort = w;
            schreibe(kurz(w));
          } else hinweis = w;
        },
        leer: (w) => {
          aus();
          weg();
          if (w && (!still || gehoert || !zuruf.kann)) halle.sag(w, 6);
        },
        fertig: (s) => {
          aus();
          const neu = halle.ansicht === 'neu',
            d = deute(s, zuruf.gelernt);
          if (!d || d.art === 'nichts') return weg();
          if (d.art === 'zu') {
            weg();
            return neu ? halle.zurueck() : portal.zu();
          }
          if (d.art === 'befehl') {
            weg();
            return d.tu();
          }
          if (d.art === 'seite' || SAETZE.suche.test(d.t)) {
            weg();
            return portal.oeffne(d.art === 'seite' ? { seite: d.seite } : { suche: d.suche });
          }
          werde(d.t);
        },
      });
    },
    fertig() {
      if (hoert) zuruf.fertig();
    },
    still() {
      if (hoert) zuruf.ende();
      else if (phase === 'steht') {
        auftrag++;
        weg();
      }
    },
    weg,
    // inside a room the words of the conversation stand here too, where things are created
    platz(a) {
      if (halle.an || !erschaffen.frei) return false;
      if (stellt) stelle();
      a.set(mitte.x, mitte.y - 0.3, mitte.z);
      return 1.6;
    },
    bild(dt, l, b, { imVR = false, boden: bo = 0, frei = true, anders = false } = {}) {
      uhr += dt;
      t += dt;
      gast.copy(l);
      blick.copy(b);
      vr = imVR;
      if (!stellt) mitte.y = zu(mitte.y + bo - boden, gast.y, dt, 0.5);
      /* the ground lifts him: the words rise with him by exactly as much, only his own standing up or sitting down is followed slowly */ boden =
        bo;
      u.boden.value = bo;
      u.hell.value = zu(u.hell.value, halle.offen && halle.hell ? 1 : 0, dt, 5);
      {
        const seit = Math.abs(Math.atan2(Math.sin(kopf() - gier), Math.cos(kopf() - gier))),
          fern = Math.hypot(mitte.x - gast.x, mitte.z - gast.z);
        abgewandt = seit > 0.95 || fern > 3.6 || fern < 0.6 ? abgewandt + dt : 0;
        if (abgewandt > 1.1 && !['steht', 'loest', 'hinein', 'waechst'].includes(phase)) stelle();
        if (halle.an !== warHalle) {
          warHalle = halle.an;
          if (!halle.an && !phase) stellt = true;
          if (halle.an && phase) {
            auftrag++;
            weg();
          }
        }
      }
      // ---- the way of the sentence
      if (hoert && (gehoert || !leise || (bereit && halle.ansicht === 'neu'))) halle.leise = true;
      /* a look at the watch alone does not take the doors away */ if (hoert && !imWeissen()) zuruf.ende();
      if (phase === 'steht' && t > LESEZEIT(text) && gelesen) {
        geh('loest');
        liesFrei(true);
      } /* only once it is known what becomes of it */ else if (
        ['steht', 'loest', 'hinein'].includes(phase) &&
        t > MASS.wartet &&
        !nurZeigen
      ) {
        auftrag++;
        weg();
      }
      if (phase === 'hinein' && !halle.an && (halle.jetzt?.id === ziel || t > 3)) {
        u.vorn.value.set(-Math.sin(gier), -Math.cos(gier));
        erschaffen.quelle = nachher ? null : quelle();
        geh('waechst');
      }
      if (phase === 'waechst') {
        halle.leise = true;
        if (nachher && gespraech.moeglich && t > 0.5) {
          const w = nachher;
          nachher = null;
          gespraech.sag(w);
          geh('geht');
        } else if (!nachher && (erschaffen.gekommen || (weite.an && weite.werte.ground > 0)) && t > 0.7) geh('geht');
        else if (t > 7) geh('geht');
        if (phase === 'geht') erschaffen.quelle = null;
      }
      if (nurZeigen && (phase === 'steht' || phase === 'loest')) halle.leise = imWeissen();
      if (phase === 'geht') {
        halle.leise = halle.offen && !halle.an;
        if (t > MASS.saat) geh('');
      }
      if (phase === 'legt' && t > 0.6) geh('');
      if (phase === '' && !hoert && !halle.offen) halle.leise = false;
      const loest = ['loest', 'hinein', 'waechst', 'geht'].includes(phase);
      zerfall = loest ? Math.min(1, zerfall + dt / MASS.loest) : phase === 'legt' || (!phase && da > 0) ? zerfall : 0;
      saat = phase === 'geht' ? klemm(t / MASS.saat) : 0;
      da = klemm(da + (phase && phase !== 'legt' && (phase !== 'hoert' || gehoert) ? dt / 0.35 : -dt / 0.4));
      const stimmt = phase === 'hoert' ? 0.82 : 1,
        lesbar = da * (1 - weich(zerfall * 2.1));
      stehtDa = weich(lesbar) * stimmt;
      schrift.setz(stehtDa, 1);
      if (halle.offen) schrift.u.tinte.value.setRGB(halle.farben.tinte.x, halle.farben.tinte.y, halle.farben.tinte.z);
      else schrift.u.tinte.value.setRGB(1, 0.93, 0.84);
      schrift.m.position.copy(mitte);
      schrift.m.position.y += 0.06;
      schrift.m.rotation.set(0, gier, 0);
      funken.position.copy(schrift.m.position);
      funken.rotation.copy(schrift.m.rotation);
      u.zer.value = zerfall;
      u.saat.value = saat;
      u.da.value = phase === 'legt' ? da * (zerfall > 0 ? 1 : 0) : loest ? 1 : 0;
      funken.visible = u.da.value > 0.01 && zerfall > 0;
      // ---- how things stand
      const waechst =
          !halle.an &&
          (erschaffen.waechst || (weite.an && !!weite.soll && Object.keys(weite.werte).some((k) => weite.soll[k] && weite.werte[k] < 1))),
        unterwegs = !nurZeigen && ['steht', 'loest', 'hinein', 'waechst'].includes(phase) && !nachher;
      if (waechst || unterwegs) {
        bauSeit += dt;
        bauRuht = 0;
        wuchs ||= waechst;
      } else if ((bauRuht += dt) > MASS.haelt) {
        if (wuchs && bauSeit > 1.2 && !halle.an) warBau = api.ohneWorte ? 2.4 : MASS.fertig;
        bauSeit = 0;
        wuchs = false;
      }
      if (halle.an) warBau = 0;
      else warBau -= dt;
      const baut = bauSeit > 0.3 && !(nachher && !waechst);
      if (baut) {
        const l = halle.an ? [] : (erschaffen.neueste?.() ?? []),
          n = [...new Set(l.map((d) => (d.name ? T(d.name) : d.kind === 'shape' ? T('Form') : T(DINGE[d.kind] ?? ''))))].filter(Boolean);
        if (!n.length && weite.an && !halle.an) {
          const k = Object.keys(LAND).findLast((k) => weite.soll?.[k]);
          if (k) n.push(T(LAND[k]));
        }
        namen = n.length ? n : namen;
      }
      const spricht = gespraech.offen && !halle.an,
        echt = lageAus({ hoert: hoert || gespraech.hoert, baut, denkt: false, warBau: warBau > 0 }),
        soll = api.fremd ? (api.fremd.art ?? 'nichts') : echt;
      if (soll !== lage) {
        z.vor.value = z.misch.value < 0.5 ? z.vor.value : (ART[lage] ?? 0);
        z.misch.value = 0;
        z.seit.value = 0;
        lage = soll;
      }
      z.art.value = ART[lage] ?? 0;
      z.misch.value = Math.min(1, z.misch.value + dt / 0.3);
      z.seit.value += dt;
      const neuWas = api.fremd
        ? (api.fremd.was ?? '')
        : lage === 'hoert'
          ? hoert
            ? gehoert
              ? ''
              : bereit
                ? leise
                  ? ''
                  : T('Ich höre zu')
                : hinweis || T('Moment …')
            : ''
          : lage === 'baut'
            ? namen.length
              ? T('Es entsteht: {0}', namen.slice(-3).join(', '))
              : T('Es entsteht')
            : lage === 'fertig'
              ? api.ohneWorte
                ? T('Fertig')
                : T('Fertig. Sag, was anders sein soll.')
              : was;
      if (neuWas !== was && lage !== 'nichts') {
        was = neuWas;
      }
      const zeigt =
        (lage !== 'nichts' && (frei || !!api.fremd) && !anders && (!spricht || lage === 'hoert')) || (!!api.fremd && lage !== 'nichts');
      if (zeigt && stellt) stelle();
      lageDa = klemm(lageDa + (zeigt ? dt / 0.4 : -dt / 0.5));
      const v = weich(lageDa);
      zeichen.visible = v > 0.004;
      if (zeichen.visible || dazu.m.visible) {
        const unter =
          halle.an || phase ? (stehtDa > 0.05 || phase ? 0.06 - Math.max(0.09, schrift.hoehe / 2) - 0.22 : -0.1) : spricht ? -0.02 : -0.5;
        hoch = Number.isNaN(hoch) || lageDa < 0.06 ? unter : zu(hoch, unter, dt, 5);
        zeichen.position.set(mitte.x, mitte.y + hoch, mitte.z);
        zeichen.rotation.set(0, gier, 0);
        if (was) dazu.schreibe([{ text: was, h: 0.07, dick: 500 }], 1.45);
        dazu.setz((was && lage !== 'nichts') || (lageDa > 0 && was) ? v : 0);
        dazu.m.position.copy(zeichen.position);
        dazu.m.position.y -= 0.012;
        dazu.m.rotation.copy(zeichen.rotation);
        const wand = halle.offen ? klemm((halle.u.da.value * 4.4 - 3.1) / 1.15) : 0 /* how much of the white still stands before him */,
          f = halle.offen && halle.an ? (lage === 'fertig' ? halle.farben.gut : halle.farben.tut) : null,
          c = FARBE[lage];
        z.farbe.value.set(f?.x ?? c[0], f?.y ?? c[1], f?.z ?? c[2]);
        z.da.value = v;
        z.grund.value = weich(1 - 4 * wand);
        /* the dark breath comes only when the white is gone, otherwise it is a stain on it */ z.mass.value.set(
          was ? dazu.weite : 0.02,
          0.1,
        );
        z.laut.value = zu(z.laut.value, api.fremd?.laut ?? (hoert || gespraech.hoert ? zuruf.laut : 0), dt, 12);
        {
          const i = halle.farben.tinte;
          dazu.u.tinte.value.setRGB(0.93 + (i.x - 0.93) * wand, 0.94 + (i.y - 0.94) * wand, 1 + (i.z - 1) * wand);
        }
      } else dazu.setz(0);
      if (lageDa <= 0 && lage === 'nichts') was = '';
    },
    raus() {
      if (hoert) zuruf.ende();
      liesFrei();
      halle.leise = false;
      erschaffen.quelle = null;
      schrift.raus();
      dazu.raus();
      for (const o of [funken, zeichen]) {
        szene.remove(o);
        o.geometry.dispose();
        o.material.dispose();
      }
    },
  };
  let hoch = NaN;
  return api;
}
