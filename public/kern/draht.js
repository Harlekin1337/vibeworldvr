// What the AI is doing right now, visible on every shape alike. True signals come in (levels of the conversation, the small work files), one plain `lage` comes out,
// and around the being appear: a ring of sparks (the wire itself: there while a conversation is connected) and one wandering light for each piece of work. No words here: those are on the visitor's wrist, see uhr.js.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, wuerfler, wieStoff, mobil, AUSGABE } from './luft.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t));

// ---- the thinking part, without any picture: runs in the test as well
export function baueLage(atem) {
  const l = {
    rede: 0,
    hoert: 0,
    denkt: 0,
    ansprache: 0,
    arbeitet: 0,
    fertig: 0,
    braucht: 0,
    verbunden: false,
    stimme: false,
    anruf: false,
    quelle: 'keine',
    name: 'ruht',
    arbeiten: [],
  };
  let pegel = [0, 0, 0],
    frisch = 99,
    grund = 0.004,
    redeUhr = 0,
    sprichtUhr = 0,
    sprach = 0,
    echt = 0,
    denkUhr = 0,
    eigen = false,
    max = 0,
    redet = 0,
    zeit = 0,
    zuletzt = new Map(),
    erst = true;
  const neues = [];
  return Object.assign(l, {
    neues,
    // for the report of the room: where the voice comes from, how loud at most, for what share of the time. A share near 1 means that music or nature runs into it.
    bericht(ohr) {
      const b = {
        gespraech: pegel[0] === 1 && frisch < 3,
        quelle: l.quelle,
        eigenRaus: ohr?.eigenRaus ?? null,
        max: +max.toFixed(2),
        anteil: +(redet / Math.max(zeit, 0.01)).toFixed(2),
      };
      max = redet = zeit = 0;
      return b;
    },
    nimmPegel(p) {
      pegel = p;
      frisch = 0;
    },
    nimmStand(liste) {
      for (const a of liste) {
        const alt = zuletzt.get(a.id);
        if (erst ? a.zustand === 'braucht' : !alt || alt.zustand !== a.zustand || alt.was !== a.was) {
          neues.push(a);
          if (!erst && a.zustand === 'fertig' && alt?.zustand !== 'fertig') l.fertig = 1;
        }
      }
      erst = false;
      zuletzt = new Map(liste.map((a) => [a.id, a]));
      l.arbeiten = liste;
    },
    // ohr = the older way (shared system sound). It leads until the measuring has itself heard Claude once in this conversation: a running call alone proves no voice.
    bild(dt, ohr) {
      frisch += dt;
      const da = pegel[0] === 1 && frisch < 3;
      l.verbunden = da || !!ohr?.gekoppelt;
      l.anruf =
        da &&
        String(pegel[3]).toLowerCase() ===
          'claude'; /* a call in the app of Claude: it hears him from the first moment, even before it has said a word */
      const mess = atem(da ? pegel[1] * 0.3 : 0, dt);
      if (!da) eigen = false;
      else if (mess > 0.12) eigen = true;
      const teilt = !eigen && !!ohr?.gekoppelt;
      l.quelle = eigen ? 'messung' : teilt ? 'geteilt' : 'keine';
      if (da) {
        l.rede = teilt ? ohr.rede : mess;
        const m = pegel[2];
        grund += (m - grund) * Math.min(1, dt * (m < grund ? 2 : 0.06));
        grund = klemm(grund, 0.0005, 0.08);
        sprichtUhr = l.rede > 0.12 ? 0.7 : sprichtUhr - dt;
        const laut = m > grund * 2.5 + 0.012 && sprichtUhr < 0;
        echt += laut ? dt : -0.35 * dt;
        if (laut) {
          redeUhr = 0.9;
          sprach += dt;
        } else redeUhr -= dt;
      } else {
        l.rede = ohr?.rede ?? 0;
        sprichtUhr = l.rede > 0.12 ? 0.7 : sprichtUhr - dt;
        if ((ohr?.hoert ?? 0) > 0.4 && sprichtUhr < 0) {
          redeUhr = 0.3;
          sprach += dt;
        } else redeUhr -= dt;
        echt += (ohr?.laut ?? ohr?.hoert > 0.4) && sprichtUhr < 0 ? dt : -0.35 * dt;
      }
      zeit += dt;
      max = Math.max(max, l.rede);
      if (l.rede > 0.12) redet += dt;
      if (l.rede > 0.12) l.stimme = true;
      if (!l.verbunden) l.stimme = false; // connected is not yet heard: the ring stays faint until the voice has really arrived once
      if (!l.verbunden) redeUhr = sprach = denkUhr = echt = 0;
      echt = klemm(echt, 0, 0.7);
      l.ansprache = echt > 0.32 ? 1 : echt < 0.05 ? 0 : l.ansprache; // real speech, not a click: about a third of a second of voice within one second. `hoert` is quicker, but holds on to every short noise
      const hoert = redeUhr > 0 && sprichtUhr <= 0;
      if (sprichtUhr > 0) {
        redeUhr = 0;
        denkUhr = 0;
        sprach = 0;
      } else if (hoert) denkUhr = 0;
      else if (sprach > 0.35) {
        denkUhr = 14;
        sprach = 0;
      } else denkUhr -= dt; // The visitor has finished and no answer has come yet: that is what `denkt` means, and after 14 s nobody claims it any more
      l.hoert = zu(l.hoert, hoert ? 1 : 0, dt, hoert ? 7 : 3);
      l.denkt = zu(l.denkt, denkUhr > 0 && !hoert ? 1 : 0, dt, 4);
      l.fertig = Math.max(0, l.fertig - dt / 4);
      l.arbeitet = zu(l.arbeitet, l.arbeiten.some((a) => a.zustand === 'arbeitet') ? 1 : 0, dt, 2);
      l.braucht = zu(l.braucht, l.arbeiten.some((a) => a.zustand === 'braucht') ? 1 : 0, dt, 2);
      l.name =
        sprichtUhr > 0
          ? 'spricht'
          : hoert
            ? 'hört zu'
            : denkUhr > 0
              ? 'denkt nach'
              : l.fertig > 0.05
                ? 'fertig'
                : l.braucht > 0.5
                  ? 'braucht dich'
                  : l.arbeitet > 0.5
                    ? 'arbeitet'
                    : 'ruht';
      return l;
    },
  });
}

// ---- the picture
const PLAETZE = 6,
  SPUR = mobil ? 70 : 150,
  RING = mobil ? 420 : 1100,
  TON = { arbeitet: '#5c9dff', fertig: '#4dffa0', braucht: '#ff9a1f' };
export function baueDraht(szene, { adresse = (globalThis.LEITUNG ?? '.') + '/draht', strom = true } = {}) {
  let _r = 0;
  const atem = (laut, dt) => {
      const w = klemm((laut - 0.004) * 9);
      return (_r = zu(_r, w, dt, w > _r ? 22 : 7));
    },
    lage = baueLage(atem),
    z = wuerfler(77),
    n = RING + PLAETZE * SPUR;
  const g = new THREE.BufferGeometry(),
    wer = new Float32Array(n * 4);
  for (let i = 0; i < n; i++)
    wer.set(i < RING ? [0, z(), z(), z()] : [1 + Math.floor((i - RING) / SPUR), ((i - RING) % SPUR) / SPUR, z(), z()], i * 4);
  g.setAttribute('wer', new THREE.BufferAttribute(wer, 4));
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const vier = () => Array.from({ length: PLAETZE }, () => new THREE.Vector4()),
    u = {
      ...geteilt,
      mitte: { value: new V() },
      zuGast: { value: new V(0, 0, 1) },
      weite: { value: 0.4 },
      da: { value: 0 },
      rede: { value: 0 },
      hoert: { value: 0 },
      denkt: { value: 0 },
      fertig: { value: 0 },
      uhr: { value: 0 },
      bahn: { value: vier() },
      farbe: { value: vier() },
      unten: { value: 0 },
    };
  const stoff = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: u,
    // bahn = angle, height, halt (0 flies, 1 waits above the being), place among those waiting · farbe = colour, strength
    vertexShader: `attribute vec4 wer; uniform vec3 mitte,zuGast; uniform float pix,zeit,uhr,weite,da,rede,hoert,denkt,fertig,unten; uniform vec4 bahn[${PLAETZE}],farbe[${PLAETZE}]; varying vec3 f;
    void main(){ vec3 P; float gr=1.,h; vec3 c;
      if(wer.x<.5){ float a=wer.y*6.28318+uhr*.12; float welle=sin(a*5.-uhr*7.)*.5+.5; float r=weite*(1.28+.10*rede*welle-.16*hoert+.02*sin(a*3.+uhr*.7))+(wer.z-.5)*(wer.w-.5)*(.05+.10*rede); P=mitte+vec3(cos(a)*r,(wer.w-.5)*.02+.03*rede*sin(a*8.+uhr*9.)+.012*sin(a*2.+uhr*.5),sin(a)*r);
        float lauf=pow(.5+.5*cos(a*2.-uhr*3.4),10.); c=vec3(1.,.62,.26); c=mix(c,vec3(.10,.55,1.),hoert); c=mix(c,vec3(.55,.28,1.),denkt); gr=1.+.35*rede+.35*hoert+.9*denkt*lauf; h=da*(.22+1.1*rede*(.25+welle)+.95*hoert+denkt*(2.6*lauf-.08))*(.35+.65*wer.z); }
      else { int i=int(wer.x-.5); vec4 b=bahn[i],k=farbe[i]; float t=wer.y,s=t*t*1.25*(1.-b.z); float a=b.x-s; float r=weite*1.62+.05*sin(b.x*.7+float(i)*2.); vec3 frei=mitte+vec3(cos(a)*r,b.y+.10*sin(a*1.0+float(i)*1.7),sin(a)*r); vec3 quer=normalize(cross(vec3(0.,1.,0.),zuGast)); vec3 vorn=mitte+zuGast*(weite*.45)+quer*(b.w*.16)+vec3(0.,weite*1.02+.03*sin(uhr*1.3+float(i)),0.);
        vec3 streu=vec3(sin(wer.z*40.),cos(wer.w*37.),sin(wer.z*23.+wer.w*51.)); float puls=.65+.35*sin(uhr*3.); float wolke=mix(.004+.030*t,.085*pow(wer.w,2.)*(.8+.4*puls),b.z); P=mix(frei,vorn,b.z)+streu*wolke; c=k.rgb; h=k.a*(t<.012?2.2+.8*puls*b.z:mix(pow(1.-t,2.)*1.7,1.5*puls,b.z)); gr=1.+.7*(1.-t); if(t<.012){ gr=7.+7.*b.z; c=mix(c,vec3(1.),.18*(1.-b.z)); } h*=.75+.25*sin(uhr*8.+wer.w*50.); }
      float e1=1.-fertig; if(fertig>.001&&wer.x<.5){ P+=(P-mitte)*vec3(1.,0.,1.)*e1*.9*wer.z; P.y+=e1*.25*(wer.w-.3); c=mix(c,vec3(.55,1.,.75),.8*fertig); h+=fertig*(1.-e1*.5)*.8*wer.z; }
      if(unten>.5){ P.y=-P.y; h*=.26; } vec4 e=viewMatrix*vec4(P,1.); gl_Position=projectionMatrix*e; float px=(.0040+.0035*wer.z*wer.z)*gr*projectionMatrix[1][1]*pix/max(-e.z,.05); gl_PointSize=clamp(px,1.3,44.); f=c*h*min(1.,px*px/1.7)*smoothstep(.10,.40,-e.z)*1.4; if(h<.004) gl_Position=vec4(0.,0.,9.,1.); }`,
    fragmentShader: `varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(f*(exp(-d*22.)*.75+exp(-d*110.)*.9),1.); ${AUSGABE} }`,
  });
  const punkte = new THREE.Points(g, stoff);
  punkte.frustumCulled = false;
  punkte.renderOrder = 6.4;
  punkte.raycast = () => {};
  szene.add(punkte);
  if (!mobil) {
    const b = new THREE.Points(g, wieStoff(stoff, { unten: { value: 1 } }));
    b.material.depthTest = false;
    b.frustumCulled = false;
    b.renderOrder = -9.9;
    b.raycast = () => {};
    szene.add(b);
  }
  const p = Array.from({ length: PLAETZE }, () => ({ id: null, a: z() * 6.28, h: 0, halt: 0, k: 0, ton: new THREE.Color() })),
    _a = new V(),
    mitte = new V(NaN),
    farbe = new THREE.Color();
  const api = {
    lage,
    punkte,
    u,
    bild(dt, gast, blick, ki, weite, ohr) {
      lage.bild(dt, ohr);
      u.uhr.value = (u.uhr.value + dt) % 6283.18;
      if (Number.isNaN(mitte.x) || mitte.distanceTo(ki) > 6) mitte.copy(ki);
      mitte.lerp(ki, 1 - Math.exp(-dt * 7));
      u.mitte.value.copy(mitte);
      u.weite.value = zu(u.weite.value, weite, dt, 2.5);
      _a.subVectors(gast, mitte).setY(0);
      if (_a.lengthSq() > 0.01) u.zuGast.value.lerp(_a.normalize(), 1 - Math.exp(-dt * 3)).normalize();
      u.da.value = zu(u.da.value, lage.stimme ? 1 : lage.verbunden ? 0.45 : 0, dt, 1.5);
      for (const k of ['rede', 'hoert', 'denkt', 'fertig']) u[k].value = lage[k];
      lage.neues.length = 0;
      for (const o of p)
        if (o.id && !lage.arbeiten.some((a) => a.id === o.id)) {
          o.k = zu(o.k, 0, dt, 2);
          if (o.k < 0.01) o.id = null;
        }
      lage.arbeiten.forEach((a, i) => {
        let o = p.find((x) => x.id === a.id);
        if (!o) {
          o = p.find((x) => !x.id);
          if (!o) return;
          o.id = a.id;
          o.k = 0;
          o.ton.set(TON[a.zustand]);
          o.a = i * 2.4 + z();
        }
        o.zustand = a.zustand;
        o.k = zu(o.k, a.zustand === 'fertig' ? 0.55 : 1, dt, 1.6);
      });
      const warten = p.filter((o) => o.id && o.zustand === 'braucht');
      p.forEach((o, i) => {
        const w = warten.indexOf(o);
        if (w >= 0) o.platz = zu(o.platz ?? 0, w - (warten.length - 1) / 2, dt, 3);
        if (o.id) {
          o.ton.lerp(farbe.set(TON[o.zustand]), 1 - Math.exp(-dt * 2));
          o.halt = zu(o.halt, o.zustand === 'braucht' ? 1 : 0, dt, 1.2);
          o.a = (o.a + dt * (o.zustand === 'fertig' ? 0.18 : 1.05 + 0.13 * i)) % 6283.18;
          o.h = 0.22 * weite * ((i % 3) - 1);
        }
        u.bahn.value[i].set(o.a, o.h, o.halt, o.platz ?? 0);
        u.farbe.value[i].set(o.ton.r, o.ton.g, o.ton.b, o.id ? o.k : 0);
      });
      return lage;
    },
  };
  if (strom && !mobil) {
    const q = new EventSource(adresse);
    q.addEventListener('pegel', (e) => lage.nimmPegel(JSON.parse(e.data)));
    q.addEventListener('stand', (e) => lage.nimmStand(JSON.parse(e.data)));
    for (const [n, auf] of [
      ['werkstatt', 'aufWerkstatt'],
      ['konzept', 'aufKonzept'],
    ])
      q.addEventListener(n, (e) => {
        api[n] = JSON.parse(e.data);
        api[auf]?.(api[n]);
      });
    api.quelle = q;
  } else strom = false;
  api.raus = () => api.quelle?.close();
  return api;
}
