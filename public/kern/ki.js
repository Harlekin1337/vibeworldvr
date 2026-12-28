// Stand der Gestalten: 13 (sitzt auf der Hand)
// The AI as one being: keeps the mood, changes its shape, carries the light, and owns the glowing core of the orb.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, mobil, wieStoff, RAUSCH_BILD as RAUSCH, rauschBild, AUSGABE, AUGE, DRIN_V, DRIN_F } from './luft.js';
import { ladeGestalten, baueFunkenkoerper, FARBEN } from './gestalt.js';
import { Loewe, Rabe, Galaxie, Orb, Schwarm } from './leben.js';
import { hoehe, boden } from './gelaende.js';
const V = THREE.Vector3,
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  klemm = (x, a, b) => Math.max(a, Math.min(b, x));
export const NAMEN = ['orb', 'rabe', 'loewe', 'galaxie', 'schwarm'];

// The core: a clear skin with threads of light inside that swim, reach out while speaking and sink inwards while listening.
function baueKern(szene, u) {
  const stoff = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: {
      ...geteilt,
      ...u,
      rauschBild,
      herz: { value: new V() },
      da: { value: 1 },
      f1: { value: new THREE.Color('#ffc58a') },
      f2: { value: new THREE.Color('#ff7a5e') },
      f3: { value: new THREE.Color('#8f7bff') },
    },
    defines: { SCHRITTE: mobil ? 14 : 30 },
    vertexShader:
      'varying vec3 o,k; varying float drin; void main(){ o=position; k=(inverse(modelMatrix)*vec4(' +
      AUGE +
      ',1.)).xyz; ' +
      DRIN_V +
      ' gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 o,k; varying float drin; uniform float zeit,rede,hoert,denkt,da; uniform vec3 f1,f2,f3,herz; ${RAUSCH}
    void main(){ ${DRIN_F} vec3 d=normalize(o-k); float b=dot(k,d), c=dot(k,k)-1., h=b*b-c; if(h<0.) discard; h=sqrt(h); float t0=max(0.,-b-h), t1=-b+h; vec3 n=normalize(k+d*t0); float nv=min(1.,abs(dot(n,d)));
      float st=(t1-t0)/float(SCHRITTE), t=t0+st*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); vec3 L=vec3(0.); float dicht=0.; float z1=zeit*.23, puls=rede; float saum=.80+.34*(ra(n*1.35+vec3(z1*1.6,-z1,z1*.7))-.35); /* the light has no hard skin: its edge breathes in and out */
      for(int i=0;i<SCHRITTE;i++){ vec3 p=k+d*t; float r=length(p); vec3 q=p*(1.9-.5*puls+.6*hoert); float dr=z1*(1.2)+r*(1.6-2.4*hoert); q.xz=mat2(cos(dr),-sin(dr),sin(dr),cos(dr))*q.xz; q+=.55*vec3(ra(q*1.2+z1),ra(q*1.2+5.-z1),ra(q*1.2+11.));
        float a=ra(q*1.7+vec3(0.,z1*1.4,0.))-.5, e=ra(q*1.7+vec3(31.,-z1,7.))-.5; float faden=exp(-(a*a+e*e)*(150.-70.*puls)); float hofn=exp(-(a*a+e*e)*16.); float aussen=smoothstep(saum+.12,saum-.20,r);
        vec3 col=mix(f1,f2,smoothstep(.15,.85,r)); col=mix(col,f3,smoothstep(.55,1.,ra(q*.8+20.))*.8); L+=(col*(faden*7.5+hofn*.34)+f1*exp(-dot(p-herz,p-herz)*(9.-4.*puls))*(1.6+1.6*puls))*aussen*st; dicht+=(faden*2.+hofn*.35)*aussen*st; t+=st; }
      float rand=pow(1.-nv,3.2)*smoothstep(.02,.34,nv)*(.35+1.1*(saum-.66)); vec3 schiller=.5+.5*cos(6.283*(vec3(0.,.33,.62)+nv*1.3+.15*n.y+zeit*.03)); L=L*(.20+.13*puls)+mix(f1,schiller,.55)*rand*.42+f1*pow(max(0.,dot(reflect(d,n),normalize(vec3(-.35,.62,-.70)))),180.)*1.4; L=mix(L,dot(L,vec3(.4))*vec3(.42,.72,1.5),hoert*.75); L=mix(L,dot(L,vec3(.4))*vec3(1.1,.75,1.5),denkt*.5);
      gl_FragColor=vec4(L,1.); ${AUSGABE} float a=clamp(dicht*.55+rand*.35+.10,0.,.9)*da*smoothstep(.02,.40,nv); gl_FragColor=vec4(gl_FragColor.rgb*da*smoothstep(.02,.40,nv),a); }`,
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), stoff);
  o.renderOrder = 5.2;
  o.frustumCulled = false;
  o.matrixAutoUpdate = false;
  szene.add(o);
  if (!mobil) {
    const m = wieStoff(stoff, { da: { value: 1 } }),
      b = new THREE.Mesh(o.geometry, m);
    m.depthTest = false;
    m.defines.SCHRITTE = 12;
    b.renderOrder = -10.5;
    b.matrixAutoUpdate = false;
    b.frustumCulled = false;
    b.raycast = () => {};
    szene.add(b);
    o.spiegele = () => {
      b.visible = o.visible;
      b.matrix.makeScale(1, -1, 1).multiply(o.matrix);
      m.uniforms.da.value = stoff.uniforms.da.value * 0.42;
    };
  } // its image in the water
  return o;
}

// where the change of shape happens in the air, seen from the old and the new body
export async function baueKi(szene, klang) {
  const G = await ladeGestalten(),
    F = baueFunkenkoerper(szene, G),
    kern = baueKern(szene, { rede: F.u.rede, hoert: F.u.hoert, denkt: F.u.denkt });
  const W = {
    orb: new Orb(G.orb),
    loewe: new Loewe(G.loewe),
    rabe: new Rabe(G.rabe),
    galaxie: new Galaxie(G.galaxie),
    schwarm: new Schwarm(G.schwarm),
  };
  const neu = () => ({
      rede: 0,
      hoert: 0,
      eifer: 0.3,
      blickrichtung: 0,
      kopf: new V(),
      mitte: new V(),
      gastV: new V(),
      stand: new V(),
      umfeld: null,
      gezielt: false,
    }),
    ki = neu(),
    kiB = neu(),
    tasten = { wert: 0 };
  const treffer = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
  treffer.name = 'KI';
  szene.add(treffer);
  let jetzt = 'orb',
    naechste = null,
    dauer = 2.6,
    p = 0,
    wunsch = null,
    uhr = 0,
    vorspiel = 0;
  const farbe = new THREE.Color(),
    farbeB = new THREE.Color(),
    gr = { orb: 0.2, rabe: 0.55, loewe: 0.75, galaxie: 0.5, schwarm: 0.8 },
    _a = new V(),
    _b = new V(),
    _s = new V(),
    _qk = new THREE.Quaternion();
  const hinstellen = (name, gast) => {
    // the new shape appears where the old one is, on its own ground
    const alt = W[jetzt],
      neuer = W[name],
      m = ki.mitte,
      a = Math.atan2(gast.x - m.x, gast.z - m.z);
    let x = m.x,
      z = m.z;
    const min = { loewe: 2.7, rabe: 2.1 }[name];
    if (min && ki.nurRechts) {
      const w = ki.blickrichtung - (ki.platz ?? 0.74);
      x = gast.x - Math.sin(w) * 2.9;
      z = gast.z - Math.cos(w) * 2.9;
    } else if (min) {
      const d = Math.max(0.01, Math.hypot(x - gast.x, z - gast.z));
      if (d < min) {
        x = gast.x + ((x - gast.x) / d) * min;
        z = gast.z + ((z - gast.z) / d) * min;
      }
    }
    neuer.setze(
      new V(x, name === 'rabe' ? boden(x, z) : !W[name].hoehe && name !== 'loewe' ? Math.max(m.y, boden(x, z) + 1.2) : 0, z),
      name === 'loewe' ? a + (Math.random() < 0.5 ? -0.7 : 0.7) : a,
    );
    neuer.tempo = 0;
    neuer.ziel?.set(x, 0, z);
    neuer.uhr = 14;
    if (name === 'rabe') {
      neuer.platz.set(x, boden(x, z), z);
      neuer.v.set(0, 0, 0);
      neuer.zustand = 'sitzt';
      if (neuer.traegt(ki, gast, x, z) === null) neuer.inDieLuft(gast);
      else if (jetzt === 'loewe') {
        neuer.ort.y += 1.7;
        neuer.zustand = 'steigt';
        neuer.uhr = 1.3;
        neuer.spann = 1;
        neuer.flug = 1;
        neuer.a = alt.a;
        neuer.v.set(Math.sin(neuer.a) * 2.4, 1.6, Math.cos(neuer.a) * 2.4);
      }
    }
  };
  // Its place belongs to the room, not to the visitor's eyes: turning the head moves nothing. Only when he walks away does it come along, on a long loose leash and at his side.
  // stand = the spot it keeps company to, blickrichtung = the side of that spot where it lives
  const stand = new V(NaN),
    vorher = new V(),
    leine = 1.6;
  let seite = 1,
    weg = null;
  const trage = new V();
  const begleite = (dt, gast, blick, reise) => {
    if (Number.isNaN(stand.x)) {
      stand.copy(gast);
      ki.blickrichtung = blick;
    }
    // A journey (hoer.reise): the companion is told at once where it goes and which way the visitor will look there. trage = the visitor's own way in this picture; whoever travels along is carried by it and moves freely on top
    if (reise) {
      const rest = Math.hypot(reise.ziel.x - gast.x, reise.ziel.z - gast.z);
      if (!weg || weg.ziel.distanceTo(reise.ziel) > 3)
        weg = { ziel: reise.ziel.clone(), weit: Math.max(rest, 0.1), fern: rest > 12, anteil: 0, w0: ki.blickrichtung };
      weg.ziel.copy(reise.ziel);
      weg.rest = rest;
      weg.anteil = Math.max(weg.anteil, klemm(1 - rest / weg.weit, 0, 1));
      const w1 = reise.blick ? Math.atan2(-reise.blick.x, -reise.blick.z) : blick,
        uhr5 = (x) => x * x * x * (x * (x * 6 - 15) + 10);
      let u = 0,
        o = 1;
      for (let i = 0; i < 14; i++) {
        const m = (u + o) / 2;
        if (uhr5(m) < weg.anteil) u = m;
        else o = m;
      }
      /* the flight turns the visitor during its first seven tenths; how far the clock has run follows from the way done */ const vor =
        ki.blickrichtung;
      ki.blickrichtung = weg.w0 + Math.atan2(Math.sin(w1 - weg.w0), Math.cos(w1 - weg.w0)) * uhr5(Math.min(1, u / 0.7));
      weg.dreh = ki.blickrichtung - vor;
      trage.subVectors(gast, vorher);
      if (trage.length() > dt * 200 + 0.5) trage.set(0, 0, 0);
      stand.x = gast.x;
      stand.z = gast.z;
      ki.trage = kiB.trage = trage;
    } else {
      weg = null;
      ki.trage = kiB.trage = null;
    }
    ki.reise = kiB.reise = weg;
    const x = gast.x - stand.x,
      z = gast.z - stand.z,
      d = Math.hypot(x, z);
    if (d > leine) {
      const zug = d - leine;
      stand.x += (x / d) * zug;
      stand.z += (z / d) * zug;
      const w = Math.atan2(-x, -z) + seite * 0.75,
        da = Math.atan2(Math.sin(w - ki.blickrichtung), Math.cos(w - ki.blickrichtung));
      ki.blickrichtung += da * (zug > 2 ? 1 : 1 - Math.exp(-zug * 0.55));
      if (Math.random() < zug * 0.02) seite = -seite;
    }
    if (Math.abs(gast.y - stand.y) > 0.35) stand.y = zu(stand.y, gast.y, dt, 1.5);
    kiB.blickrichtung = ki.blickrichtung;
    // The visitor's own speed, smoothed; a jump is no speed
    _b.subVectors(gast, vorher);
    vorher.copy(gast);
    if (_b.length() < (weg ? dt * 200 + 0.5 : Math.max(0.4, dt * 30)))
      ki.gastV.lerp(_b.divideScalar(Math.max(dt, 0.004)), 1 - Math.exp(-dt * 7));
    kiB.gastV.copy(ki.gastV);
  };
  // Is the visitor looking at it? The headset knows where the head points, not the eyes: so the middle of his view counts, wider for a big or near figure, and it takes more to lose the look than to win it.
  // betrachtet = { an, dauer (seconds this look lasts), weg (seconds since the last one), neu (only in the picture where it begins) }
  const betrachtet = { an: false, dauer: 0, weg: 99, neu: false, uhr: 0 },
    mitschau = { ort: new V(), richt: new V(0, 0, -1), alt: 0 },
    _bl = new V(),
    sieht = (dt, gast, blickrichtung, blick) => {
      const m = ki.mitte,
        weit = Math.max(0.3, _b.subVectors(m, gast).length()),
        gross = Math.atan((gr[jetzt] * 0.8) / weit);
      if (blick) _bl.copy(blick).normalize();
      else {
        const y = _b.y / weit,
          w = Math.sqrt(Math.max(0, 1 - y * y));
        _bl.set(-Math.sin(blickrichtung) * w, y, -Math.cos(blickrichtung) * w);
      }
      const grad = Math.acos(klemm(_bl.dot(_b) / weit, -1, 1)),
        trifft = grad < Math.max(0.12, gross) + (betrachtet.an ? 0.12 : 0);
      betrachtet.neu = false;
      betrachtet.uhr = trifft ? Math.min(0.35, betrachtet.uhr + dt) : Math.max(0, betrachtet.uhr - dt * 0.7);
      if (!betrachtet.an && betrachtet.uhr >= 0.35) {
        betrachtet.an = betrachtet.neu = true;
        betrachtet.dauer = 0;
      } else if (betrachtet.an && betrachtet.uhr <= 0) {
        betrachtet.an = false;
        betrachtet.weg = 0;
      }
      if (betrachtet.an) betrachtet.dauer += dt;
      else betrachtet.weg += dt;
      ki.betrachtet = kiB.betrachtet = betrachtet;
      // where the visitor has been looking calmly for a while: a point out there, for whoever wants to look along with him. alt = seconds of calm
      if (blick) {
        const w = Math.acos(klemm(_bl.dot(mitschau.richt), -1, 1));
        if (w > 0.16) {
          mitschau.richt.copy(_bl);
          mitschau.alt = 0;
        } else mitschau.alt += dt;
        mitschau.ort.copy(gast).addScaledVector(mitschau.richt, 9);
        ki.mitschau = kiB.mitschau = mitschau;
      }
    };
  // Pointing at something: zeige(ziel, { dauer }), ziel = a point or a function that writes it anew for every picture; null ends it. t runs from the moment it really points; whoever hears nothing of it for 14 s has asked in vain.
  // Playing something out: geste(name), see the table RABE in leben.js (gruesst, erklaert, fragt, denkt, freut, ernst, nickt ...). It is taken up at the next good moment and is stale after 4 s
  // Flying ahead: voraus(ziel) sends it off in that direction, before the visitor himself is carried there; vorn = it is well ahead now. The journey (hoer.reise) then takes over by itself
  // Fetching: hol({ phase: 'hin' | 'her', ziel, platz }) sends it far out over the lake, 'her' calls it down to platz; the object is kept and read anew in every picture, null = done (see holen.js)
  let hol = null,
    vor = null,
    spiel = null;
  const eilt = (dt, gast) => {
    if (vor) {
      vor.alt += dt;
      vor.wo(vor.ziel);
      if (ki.reise?.fern || vor.alt > 7) vor = null;
    }
    ki.vor = kiB.vor = vor;
    ki.hol = hol;
    kiB.hol = null;
    ki.spiel = spiel;
    kiB.spiel = null;
  };
  // The visitor's hands. tast.an = a hand lies on it (dauer = for how long, weg = seconds since the last touch, tempo = how fast it strokes, hart = it was a slap); nah 0..1 = one comes close;
  // wink = he holds a hand out to it and waits (an arm really stretched out, calm, towards it, while he looks at it): that calls it over. Works with controllers and bare hands alike
  const tast = { an: false, dauer: 0, weg: 99, nah: 0, tempo: 0, hart: false, z: null, ort: new V(), wink: 0, winkOrt: new V(), puls: 0 },
    _h = new V(),
    tastet = (dt, gast, hoer) => {
      const haende = hoer.umfeld?.haende ?? [],
        W0 = W[jetzt];
      let best = null,
        wink = null;
      haende.forEach((q, i) => {
        const u = F.u.hand.value[i];
        let stark = 0;
        if (u && q.da && !naechste && q !== sitz.z && W0.eig?.touch !== false) {
          const d = W0.flaeche ? W0.flaeche(q.ort, ki) : q.ort.distanceTo(ki.mitte) - gr[jetzt] * 0.55;
          stark = 0.45 * klemm((0.34 - d) / 0.28, 0, 1) + 0.55 * klemm((0.12 - d) / 0.1, 0, 1);
          if (!q.haelt && d < 0.34 && (!best || d < best.d)) best = { q, d };
          _h.subVectors(q.ort, gast);
          const w = Math.hypot(_h.x, _h.z),
            l = Math.atan2(_h.x, _h.z) - Math.atan2(ki.mitte.x - gast.x, ki.mitte.z - gast.z);
          if (
            w > 0.47 &&
            _h.y < (jetzt === 'rabe' ? -0.26 : 0.05) &&
            !sitz.z &&
            _h.y > -0.95 &&
            Math.cos(l) > 0.88 &&
            (q.schwung?.length() ?? 0) < 0.35 &&
            !q.haelt &&
            !q.druck &&
            !q.greift &&
            betrachtet.an
          )
            wink = q;
        }
        if (u) {
          if (q.da) {
            u.x = q.ort.x;
            u.y = q.ort.y;
            u.z = q.ort.z;
          }
          u.w = zu(u.w, stark, dt, stark > u.w ? 9 : 3.5);
          if (u.w < 0.003 && !stark) u.w = 0;
        }
      });
      const an = !!best && best.d < (tast.an ? 0.12 : 0.07),
        schnell = best?.q.schwung?.length() ?? 0;
      tast.hart = an && !tast.an && schnell > 2.4;
      tast.nah = best ? klemm((0.34 - best.d) / 0.28, 0, 1) : 0;
      if (best) {
        tast.z = best.q;
        tast.ort.copy(best.q.ort);
      }
      if (an) {
        tast.dauer = tast.an || tast.weg < 0.8 ? tast.dauer + dt : dt;
        tast.weg = 0;
        tast.tempo = zu(tast.tempo, Math.min(1.2, schnell), dt, 6);
        if ((tast.puls -= dt) < 0) {
          tast.puls = 0.085;
          hoer.puls?.(best.q, 0.07 + 0.16 * Math.min(1, tast.tempo * 2), 26);
        }
      } else {
        tast.weg += dt;
        tast.tempo = zu(tast.tempo, 0, dt, 4);
      }
      tast.an = an;
      if (wink) {
        tast.wink += dt;
        tast.winkOrt.copy(wink.ort);
      } else tast.wink = Math.max(0, tast.wink - dt * 3);
      ki.tast = tast;
      kiB.tast = null;
      F.u.lid.value = zu(F.u.lid.value, naechste ? 0 : (ki.lid ?? 0), dt, 7);
    };
  // A hand held up high in front of him, calm, while he looks at the raven: that is a perch (sitz). It comes over, grows small on the way and sits there, also while the visitor flies about.
  // It leaves when the hand goes down, takes hold of something or presses the trigger, when it is flung off, or when there is something to do elsewhere
  const eigen = new Map(),
    sitz = { z: null, ort: new V(), rel: new V(), tempo: 0, wink: 0, frei: 0, weg: 0 },
    _p = new V(),
    platzDa = (dt, gast, hoer) => {
      sitz.frei -= dt;
      const haende = ki.umfeld?.haende ?? [],
        ruhig = (q) => q.da && !q.haelt && !q.schafft && !q.druck && !q.greift,
        wo = (q) => _p.copy(q.ort).setY(q.ort.y + (q.hand ? 0.04 : 0.07));
      for (const q of haende) {
        const e = eigen.get(q) ?? { alt: new V(), v: new V() };
        eigen.set(q, e);
        _p.subVectors(q.ort, gast);
        if (dt > 0) {
          e.v.lerp(e.alt.sub(_p).divideScalar(-dt), 1 - Math.exp(-dt * 30));
          if (!q.da || e.v.length() > 12) e.v.set(0, 0, 0);
        }
        e.alt.copy(_p);
      } // a hand's own movement, without the flight that carries the visitor
      if (!W[jetzt].eig?.hand || naechste || wunsch) {
        sitz.z = null;
        sitz.wink = 0;
        ki.sitz = kiB.sitz = null;
        return;
      }
      if (sitz.z) {
        const q = sitz.z,
          wurf = eigen.get(q).v.length();
        sitz.weg = q.da ? 0 : sitz.weg + dt;
        let los = null;
        if (sitz.weg > 0.6) los = 'hand weg';
        else if (q.da && !ruhig(q)) los = 'greift';
        else if (q.da && q.ort.y < gast.y - 0.62) los = 'gesenkt';
        else if (wurf > 2.6) los = 'geworfen';
        else if (ki.tast?.hart) los = 'geschlagen';
        else if (ki.vor || ki.hol || (ki.reise && W.rabe.zustand !== 'sitzt') || (ki.zeigt && ki.zeigt.ziel.distanceTo(gast) < 8))
          los = 'zu tun';
        if (los) {
          sitz.z = null;
          sitz.frei = 3;
          sitz.wink = 0;
          ki.sitz = { ab: los, v: eigen.get(q).v.clone() };
          return;
        }
        sitz.tempo = zu(sitz.tempo, wurf, dt, 9);
        if (q.da) sitz.rel.lerp(wo(q).sub(gast), sitz.rel.distanceTo(_p) > 0.6 ? 1 : 1 - Math.exp(-dt * 26));
        sitz.ort.copy(gast).add(sitz.rel);
      } else {
        let da = null;
        for (const q of haende)
          if (ruhig(q) && eigen.get(q).v.length() < 0.35) {
            const x = q.ort.x - gast.x,
              y = q.ort.y - gast.y,
              z = q.ort.z - gast.z,
              w = Math.hypot(x, z),
              m = Math.hypot(ki.mitte.x - gast.x, ki.mitte.z - gast.z) || 1;
            if (w > 0.32 && y > -0.24 && y < 0.4 && (x * (ki.mitte.x - gast.x) + z * (ki.mitte.z - gast.z)) / (w * m) > 0.5) da = q;
          }
        const zielt = !!da?.richt && _p.subVectors(ki.mitte, da.ort).normalize().dot(da.richt) > 0.9; // a hand that points at it may want something else: that takes longer
        sitz.wink =
          da && !hoer.belegt && !da.fasst && betrachtet.an && sitz.frei < 0 && !ki.vor && !ki.hol && !ki.zeigt && !ki.reise && !ki.spiel
            ? sitz.wink + (zielt ? 0.41 : 1) * dt
            : Math.max(0, sitz.wink - dt * 3);
        if (da && sitz.wink > 0.7) {
          sitz.z = da;
          sitz.ort.copy(wo(da));
          sitz.rel.subVectors(_p, gast);
          sitz.tempo = 0;
          sitz.weg = 0;
        }
      }
      ki.sitz = sitz.z ? sitz : null;
      kiB.sitz = null;
    };
  let zeigt = null;
  const deute = (dt) => {
    if (zeigt) {
      zeigt.wo(zeigt.ziel);
      zeigt.alt += dt;
      if (zeigt.t > zeigt.dauer || (!zeigt.t && zeigt.alt > 14)) zeigt = null;
    }
    ki.zeigt = kiB.zeigt = zeigt;
    if (ki.geste && (ki.geste.alt += dt) > 4) ki.geste = null;
    kiB.geste = ki.geste;
  };
  const api = {
    ki,
    W,
    G,
    F,
    kern,
    treffer,
    get zeigt() {
      return zeigt && { t: zeigt.t, dauer: zeigt.dauer };
    },
    zeige(ziel, { dauer = 3.2 } = {}) {
      const wo = typeof ziel === 'function' ? ziel : ziel && ((v) => v.copy(ziel));
      if (!wo) {
        zeigt = null;
        return false;
      }
      zeigt = { wo, ziel: new V(), dauer, t: 0, alt: 0 };
      wo(zeigt.ziel);
      if (!Number.isFinite(zeigt.ziel.lengthSq())) zeigt = null;
      return !!zeigt;
    },
    voraus(ziel) {
      const wo = typeof ziel === 'function' ? ziel : ziel && ((v) => v.copy(ziel));
      vor = null;
      if (!wo) return false;
      vor = { wo, ziel: new V(), alt: 0, da: false };
      wo(vor.ziel);
      if (!Number.isFinite(vor.ziel.lengthSq())) vor = null;
      return !!vor;
    },
    get vorn() {
      return !!vor && (vor.da || (jetzt !== 'rabe' && vor.alt > (jetzt === 'orb' ? 0.9 : 0.5)));
    },
    hol(h) {
      hol = h;
    },
    /* playing (see spielen.js): { traegt, ding } while it chases or holds a thing */ spiel(x) {
      spiel = x;
    },
    geste(name) {
      ki.geste = name ? { name, alt: 0 } : null;
    },
    get gestalt() {
      return naechste ?? jetzt;
    },
    get wandelt() {
      return !!naechste;
    },
    wechsle(name) {
      if (!W[name]) return;
      if (name === (naechste ?? jetzt)) {
        if (naechste) wunsch = null;
        return;
      }
      wunsch = name;
    },
    // the ways of the single companion, from its file (begleiter-daten.mjs, WEISEN): { rabe: { distance, lands, … }, orb: { … } }
    eigen(w) {
      for (const s in w) if (W[s]?.eig) Object.assign(W[s].eig, w[s]);
    },
    // beside the visitor at once: when the world around him changes, nobody has to walk there
    neben(gast) {
      stand.copy(gast);
      if (jetzt === 'rabe' || jetzt === 'loewe') hinstellen(jetzt, gast);
    },
    sofort(name) {
      F.beginne(G[name]);
      F.fertig();
      jetzt = name;
      naechste = null;
      vorspiel = 0;
      if (wunsch === name) wunsch = null;
    },
    bild(dt, t, gast, blickrichtung, hoer) {
      ki.rede = kiB.rede = hoer.rede;
      ki.hoert = kiB.hoert = hoer.hoert;
      ki.eifer = kiB.eifer = hoer.eifer ?? 0.3;
      ki.denkt = kiB.denkt = hoer.denkt ?? 0;
      ki.freude = kiB.freude = hoer.freude ?? 0;
      ki.anlass = kiB.anlass = hoer.anlass ?? null;
      ki.angekommen = undefined;
      ki.ansprache = kiB.ansprache = hoer.ansprache;
      begleite(dt, gast, blickrichtung, hoer.reise);
      sieht(dt, gast, blickrichtung, hoer.blick);
      deute(dt);
      eilt(dt, gast);
      ki.stand = kiB.stand = stand;
      ki.ruf ||= hoer.ruf;
      ki.fest = hoer.fest ?? null;
      ki.umfeld = kiB.umfeld = hoer.umfeld ?? null;
      ki.gezielt = kiB.gezielt = !!hoer.gezielt;
      ki.leer = kiB.leer = !!hoer.leer;
      /* no ground in this room */ ki.lid = 0;
      tastet(dt, gast, hoer);
      platzDa(dt, gast, hoer);
      F.u.rede.value = zu(F.u.rede.value, hoer.rede, dt, 16);
      F.u.hoert.value = zu(F.u.hoert.value, hoer.hoert, dt, 3.5);
      F.u.denkt.value = zu(F.u.denkt.value, hoer.denkt ?? 0, dt, 2);
      F.u.frech.value = zu(F.u.frech.value, 0.6 + 1.6 * (hoer.freude ?? 0), dt, 1);
      F.u.locker.value = zu(F.u.locker.value, 1 + 1.4 * vorspiel, dt, 5);
      if (wunsch && !naechste && !vorspiel) {
        vorspiel = 0.001;
        const w = Math.atan2(gast.x - ki.mitte.x, gast.z - ki.mitte.z) - blickrichtung;
        if (Math.cos(w) < 0.5) {
          stand.copy(gast);
          ki.blickrichtung = kiB.blickrichtung = blickrichtung;
        }
        /* whoever calls a new shape wants to see it come */ if (jetzt === 'loewe' && wunsch === 'rabe') W.loewe.sprung = { t: 0 };
        klang?.wandel?.(ki.mitte, wunsch);
      }
      W[jetzt].bild(dt, t, ki, gast);
      if (vorspiel && !naechste) {
        vorspiel = Math.min(1, vorspiel + dt / (jetzt === 'loewe' && wunsch === 'rabe' ? 0.55 : 0.35));
        if (vorspiel >= 1) {
          naechste = wunsch;
          wunsch = null;
          hinstellen(naechste, gast);
          F.beginne(G[naechste]);
          p = 0;
        }
      }
      if (naechste) {
        p += dt / dauer;
        W[naechste].bild(dt, t, kiB, gast);
        F.u.wandel.value = klemm(p, 0.0001, 1);
        if (p >= 1) {
          F.fertig();
          jetzt = naechste;
          naechste = null;
          vorspiel = 0;
          for (const k of ['kopf', 'mitte']) ki[k].copy(kiB[k]);
        }
      }
      const w = naechste ? klemm(p, 0, 1) : 0,
        blitz = Math.sin(Math.PI * w),
        e = w * w * (3 - 2 * w),
        mi = _a.copy(ki.mitte).lerp(kiB.mitte, naechste ? e : 0);
      F.u.mitte.value.copy(mi);
      geteilt.orb.value.copy(mi);
      F.u.gast.value.copy(gast);
      farbe.set(FARBEN[jetzt][0]);
      if (naechste) farbe.lerp(farbeB.set(FARBEN[naechste][0]), e);
      farbe.lerp(farbeB.set('#6fa4ff'), F.u.hoert.value * 0.7);
      geteilt.orbFarbe?.value.lerp?.(farbe, 1 - Math.exp(-dt * 5));
      if (geteilt.orbLicht)
        geteilt.orbLicht.value = (jetzt === 'schwarm' ? 0.7 : 1) * (1 + 1.1 * F.u.rede.value + 2.2 * blitz + 0.08 * Math.sin(t * 1.3));
      const d = (jetzt === 'orb' ? 1 - klemm(w / 0.45, 0, 1) : 0) + (naechste === 'orb' ? klemm((w - 0.55) / 0.45, 0, 1) : 0);
      kern.visible = d > 0.002;
      const mk = naechste === 'orb' ? kiB.mitte : ki.mitte;
      kern.position.copy(mk);
      kern.matrix
        .copy(W.orb.kern)
        .scale(_s.setScalar(0.128 * (0.25 + 0.75 * d)))
        .setPosition(mk);
      kern.material.uniforms.herz.value.copy(W.orb.herz).applyQuaternion(_qk.copy(W.orb.roll).invert());
      kern.material.uniforms.da.value = d;
      kern.spiegele?.();
      const g = naechste ?? jetzt;
      treffer.position.copy(mi);
      F.u.mass.value = jetzt === 'rabe' ? W.rabe.mass : 1;
      treffer.scale.setScalar(gr[g] * (g === 'rabe' ? W.rabe.mass : 1));
      F.zeichne();
      return mi;
    },
  };
  return api;
}
// 28.12.2026: the orb keeps its distance (leben.js)
// how a companion behaves is not decided here: each one brings its ways along (eigen, begleiter-daten.mjs)
