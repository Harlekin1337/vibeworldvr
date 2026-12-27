// The places: every part of the app the visitor works on stands somewhere out on the lake, always at the same spot, and he is flown there in two seconds.
//   baueOrte(szene, flug) -> { nimm(orte), an(bool), oeffne(gast, blick), schliesse(), offen, bild(dt, gast, um), triff(z), reise(id), hier, platz(id), beiAnkunft, raus() }
// Shape = which part. State = the same lights as at the being: blue works, orange needs the visitor, green is done. Nothing is claimed that is not in the list.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, mobil, wuerfler, AUSGABE, AUGE, RAUSCH } from './luft.js';
import { anvisiere } from './flug.js';
import { baueHoeren, SAITEN } from './orte/hoeren.js';
import { baueZeichen, dreifach, still, KOPF, N } from './orte/bilder.js';
import { T } from './sprache.js';
const V = THREE.Vector3,
  F = (...x) => new V(...x),
  W = Math.PI / 180,
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  klemm = (x, a, b) => Math.max(a, Math.min(b, x));
const MITTE = F(0, 0, -15),
  STELLEN = [-20, 20, -60, 60, -100, 100, -140, 140, 180],
  WEIT = [70, 74, 72, 68, 74, 70, 68, 72, 70],
  VOR = 25,
  JE = 5,
  FREI = 38 * W; // where the nine spots are, and how far in front of a place the visitor arrives
const TON = {
  oberflaeche: '#ffe6c4',
  daten: '#c4f1f4',
  anmeldung: '#fff0b8',
  logik: '#e39bff',
  server: '#d3cfff',
  bild: '#ff86c6',
  klang: '#ffa3ac',
  bewegung: '#c8f3ff',
  figur: '#cdb4ff',
  verbindung: '#fff0b8',
  pruefung: '#dfeaff',
  inhalt: '#ffeccb',
  sonst: '#ffffff',
};
const SCHRIFT = { arbeitet: '#a9c9ff', fertig: '#8fffc4', braucht: '#ffbe6b', ruhig: '#c9c4d6' };
const PUNKT = `varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(f*(exp(-d*20.)*.75+exp(-d*110.)*.9),1.); ${AUSGABE} }`;

export function baueOrte(szene, flug) {
  const vier = () => Array.from({ length: N }, () => new THREE.Vector4()),
    farbe = (x) => new THREE.Color(x);
  const U = {
    zeit: geteilt.zeit,
    pix: geteilt.pix,
    platz: { value: vier() },
    lage: { value: vier() },
    nah: { value: new Array(N).fill(0) },
    dort: { value: new Array(N).fill(0) },
    hub: { value: new Float32Array(SAITEN) },
    gang: { value: 0 },
    ton: { value: Array.from({ length: N }, () => farbe('#fff')) },
    kDa: { value: 0 },
    kOrt: { value: F() },
    kMitte: { value: MITTE.clone() },
    kMass: { value: new THREE.Vector2(0.00215, 0.004) },
  };
  STELLEN.forEach((g, i) => {
    const a = g * W,
      x = MITTE.x + Math.sin(a) * WEIT[i],
      z = MITTE.z - Math.cos(a) * WEIT[i];
    U.platz.value[i].set(x, 0, z, Math.atan2(MITTE.x - x, MITTE.z - z));
  });
  const dinge = [],
    bild = baueZeichen(szene, U);
  dinge.push(...bild.drei);
  const neu = (geo, stoff, ordnung, o) => {
    stoff.uniforms = { ...U, unten: { value: 0 }, karte: { value: 0 }, ...stoff.uniforms };
    const d = dreifach(szene, (m) => new (o ?? THREE.Mesh)(geo, m), stoff, ordnung);
    dinge.push(...d.o);
    return d;
  };
  const add = { transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending };
  // ---- the ground of a place: light on the water in the colour of its state, slow rings
  const reihe = (geo, n = N) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = geo.index;
    g.attributes.position = geo.attributes.position;
    g.setAttribute(
      'wer',
      new THREE.InstancedBufferAttribute(
        new Float32Array(n).map((_, i) => i),
        1,
      ),
    );
    g.instanceCount = n;
    return g;
  };
  const FARBEN = `vec3 standFarbe(vec4 l,vec3 t){ return t*.35*(1.-max(l.y,max(l.z,l.w)))+vec3(.10,.36,1.)*l.y*(1.-l.z)+vec3(1.,.34,.03)*l.z+vec3(.08,1.,.42)*l.w*(1.-l.z)*(1.-l.y); }`;
  const grund = new THREE.Mesh(
    reihe(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
    new THREE.ShaderMaterial({
      ...add,
      depthTest: false,
      uniforms: { ...U, unten: { value: 0 }, karte: { value: 0 } },
      vertexShader: `attribute float wer; varying vec2 u,q; varying vec4 L; varying vec3 c; uniform float dort[${N}]; ${KOPF} ${FARBEN} void main(){ int i=int(wer+.5); L=lage[i]; c=standFarbe(L,ton[i])*(1.+nah[i])*(1.-.58*dort[i]); u=position.xz*2.; vec4 p=platz[i]; q=p.xz+position.xz*52.; gl_Position=projectionMatrix*viewMatrix*vec4(p.xyz+vec3(position.x*52.,.02,position.z*52.),1.); }`,
      fragmentShader: `varying vec2 u,q; varying vec4 L; varying vec3 c; uniform float zeit; ${RAUSCH} void main(){ float r=length(u); if(r>1.) discard; float w=fract(r*2.6-zeit*(.10+.12*L.y+.06*L.z)); float k=exp(-r*r*7.)*.50+(exp(-pow((w-.5)/.10,2.))*.55)*(1.-r)*(L.y+L.z+L.w*.7+.12); k*=.55+.75*fb(u*9.+zeit*.05); vec3 au=${AUGE}; float fl=smoothstep(.0,.05,abs(au.y)/max(length(au.xz-q),1.)); gl_FragColor=vec4(c*k*L.x*(1.-r)*.75*fl,1.); ${AUSGABE} }`,
    }),
  );
  grund.renderOrder = -9.8;
  still(grund);
  szene.add(grund);
  dinge.push(grund);
  // ---- a breath of coloured haze around it, so that the sparks do not hang in empty black
  neu(
    reihe(new THREE.PlaneGeometry(1, 1)),
    new THREE.ShaderMaterial({
      ...add,
      side: THREE.DoubleSide,
      vertexShader: `attribute float wer; varying vec2 u; varying vec3 c; varying float s; uniform float dort[${N}]; ${KOPF} ${FARBEN} void main(){ int i=int(wer+.5); vec4 pl=platz[i],l=lage[i]; u=position.xy*2.; s=float(i)*3.7; c=(mix(ton[i]*ton[i],vec3(.30,.22,.55),.55)*.42+standFarbe(l,vec3(0.))*.85)*l.x*(1.+.8*nah[i])*(1.-.65*dort[i])*(karte>.5?0.:unten>.5?.4:1.); vec3 a=${AUGE}, v=normalize(vec3(a.x-pl.x,0.,a.z-pl.z)); vec3 P=pl.xyz-v*3.+vec3(v.z,0.,-v.x)*position.x*46.+vec3(0.,8.5+position.y*32.,0.); if(unten>.5) P.y=-P.y; gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); if(karte>.5||l.x<.01) gl_Position=vec4(0.,0.,9.,1.); }`,
      fragmentShader: `varying vec2 u; varying vec3 c; varying float s; uniform float zeit; ${RAUSCH} void main(){ float r=length(u); if(r>1.) discard; float n=fb(u*2.4+s+vec2(zeit*.02,-zeit*.03)); gl_FragColor=vec4(c*exp(-r*r*3.6)*(1.-r)*(.10+.62*n*n)*.62,1.); ${AUSGABE} }`,
    }),
    1.4,
  );
  // ---- needs the visitor: a calm beam up into the sky, to be seen from everywhere
  neu(
    reihe(new THREE.PlaneGeometry(1, 1)),
    new THREE.ShaderMaterial({
      ...add,
      vertexShader: `attribute float wer; varying vec2 u; varying float h; ${KOPF} void main(){ int i=int(wer+.5); vec4 pl=platz[i]; u=vec2(position.x*2.,position.y+.5); h=lage[i].z*lage[i].x*(karte>.5?kDa*.8:unten>.5?.4:1.); vec3 m=karte>.5?kOrt+(vec3(pl.x,0.,pl.z)-kMitte)*kMass.x:pl.xyz; vec3 a=${AUGE}, v=normalize(vec3(a.x-m.x,0.,a.z-m.z)), s=vec3(v.z,0.,-v.x); float br=karte>.5?.016:7., ho=karte>.5?.11:unten>.5?60.:190.; vec3 P=m+s*position.x*br+vec3(0.,u.y*ho,0.); if(unten>.5) P.y=-P.y; gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); if(h<.004) gl_Position=vec4(0.,0.,9.,1.); }`,
      fragmentShader: `varying vec2 u; varying float h; uniform float zeit; void main(){ float p=.62+.38*sin(zeit*2.1); float k=exp(-u.x*u.x*90.)*1.1+exp(-u.x*u.x*7.)*.24; k*=pow(1.-u.y,1.7)*smoothstep(0.,.01,u.y)*(.75+.35*sin(u.y*60.-zeit*3.)); gl_FragColor=vec4(vec3(1.,.42,.07)*k*h*p*smoothstep(1.,.7,abs(u.x)),1.); ${AUSGABE} }`,
    }),
    1.5,
  );
  // ---- one wandering light for every piece of work, as around the being
  const SPUR = mobil ? 26 : 60,
    arb = { value: new Array(N * JE).fill(0) };
  {
    const n = N * JE * SPUR,
      z = wuerfler(5),
      a = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) a.set([Math.floor(i / SPUR), (i % SPUR) / SPUR, z(), z()], i * 4);
    const g = new THREE.BufferGeometry();
    g.setAttribute('wer', new THREE.BufferAttribute(a, 4));
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    neu(
      g,
      new THREE.ShaderMaterial({
        ...add,
        uniforms: { arb },
        vertexShader: `attribute vec4 wer; varying vec3 f; uniform float arb[${N * JE}],dort[${N}]; ${KOPF} void main(){ int k=int(wer.x+.5), i=k/${JE}; float a=arb[k]; if(a<.5||karte>.5){ gl_Position=vec4(0.,0.,9.,1.); return; } float nr=float(k-i*${JE}), t=wer.y; vec3 c=a<1.5?vec3(.16,.44,1.):a<2.5?vec3(1.,.42,.06):vec3(.14,1.,.48); float w=zeit*(a<1.5?.55:.16)+nr*2.4+float(i), s=t*(a<1.5?1.15:.25); float b=w-s; float r=12.5+1.6*sin(b*1.7+nr); vec3 q=vec3(cos(b)*r,4.+nr*3.1+2.2*sin(b*1.3+nr*2.),sin(b)*r); q+=vec3(sin(wer.z*40.),cos(wer.w*37.),sin(wer.z*23.+wer.w*51.))*(.05+.55*t); vec3 P=inDieWelt(q,platz[i]); float h=lage[i].x*(t<.02?2.6:pow(1.-t,2.)*1.5)*(.8+.2*sin(zeit*6.+wer.w*50.))*(1.-dort[i]); if(unten>.5){ P.y=-P.y; h*=.4; } vec4 e=viewMatrix*vec4(P,1.); gl_Position=projectionMatrix*e; float px=(t<.02?mix(.55,1.7,smoothstep(15.,60.,-e.z)):.16+.22*(1.-t))*projectionMatrix[1][1]*pix/max(-e.z,.05); gl_PointSize=clamp(px,2.2,64.); f=c*h*smoothstep(1.,4.,-e.z); }`,
        fragmentShader: PUNKT,
      }),
      2.5,
      THREE.Points,
    );
  }
  // ---- what belongs together: a thin stream of sparks over the water
  const JEWEG = mobil ? 90 : 260,
    wege = neu(
      new THREE.BufferGeometry(),
      new THREE.ShaderMaterial({
        ...add,
        vertexShader: `attribute vec4 wer; attribute vec2 ab; varying vec3 f; ${KOPF} void main(){ int i=int(ab.x+.5), j=int(ab.y+.5); vec3 A=platz[i].xyz, B=platz[j].xyz; float t=fract(wer.x+zeit*.012*(.7+.6*wer.y)); vec3 M=mix((A+B)*.5,kMitte,.34); vec3 P=mix(mix(A,M,t),mix(M,B,t),t); vec2 q=normalize((B-A).xz); P.xz+=vec2(-q.y,q.x)*(wer.z-.5)*(1.2+2.*wer.w); P.y=.10+.5*wer.w*wer.w+.12*sin(t*50.+zeit+wer.y*9.); float h=.55*smoothstep(0.,.14,t)*smoothstep(1.,.86,t)*min(lage[i].x,lage[j].x)*(1.+1.3*max(nah[i],nah[j])); if(karte>.5) P=kOrt+(P*vec3(1.,.4,1.)-kMitte)*kMass.x; vec4 e=viewMatrix*vec4(P,1.); gl_Position=projectionMatrix*e; float px=(karte>.5?.0011:.06)*projectionMatrix[1][1]*pix/max(-e.z,.05); gl_PointSize=clamp(px,1.4,14.); h*=karte>.5?kDa*.8:min(1.,.35+px*px/6.)*smoothstep(1.,3.,-e.z); f=mix(ton[i],ton[j],t)*h; if(h<.005||unten>.5) gl_Position=vec4(0.,0.,9.,1.); }`,
        fragmentShader: PUNKT,
      }),
      1.8,
      THREE.Points,
    );
  // ---- the map over the hand: a rim of light, and where the visitor is
  const hier = { value: new THREE.Vector4() },
    rand = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        ...add,
        depthTest: false,
        uniforms: { ...U, hier },
        vertexShader:
          'varying vec2 u; uniform vec3 kOrt; void main(){ u=position.xz*2.; gl_Position=projectionMatrix*viewMatrix*vec4(kOrt+vec3(position.x*.44,-.004,position.z*.44),1.); }',
        fragmentShader: `varying vec2 u; uniform float kDa,zeit; uniform vec4 hier; void main(){ float r=length(u); if(r>1.) discard; float a=atan(u.y,u.x); float k=exp(-pow((r-.92)/.006,2.))*.38+exp(-pow((r-.92)/.04,2.))*.09+smoothstep(.94,.2,r)*.028; k*=.8+.2*sin(a*3.+zeit*.6); vec3 c=vec3(.60,.62,1.)*k*smoothstep(1.,.93,r); vec2 q=u-hier.xy; float d=length(q); c+=vec3(1.,.72,.36)*(exp(-d*d*2600.)*2.2+exp(-d*d*260.)*.5); float v=dot(q/max(d,.001),hier.zw); c+=vec3(1.,.62,.28)*smoothstep(.80,.98,v)*exp(-d*9.)*.65; gl_FragColor=vec4(c*kDa,1.); ${AUSGABE} }`,
      }),
    );
  rand.renderOrder = 6.9;
  still(rand);
  rand.visible = false;
  szene.add(rand);
  dinge.push(rand);
  // ---- the state of every place on the map: a small pool of light under its shape
  const fleck = new THREE.Mesh(
    reihe(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
    new THREE.ShaderMaterial({
      ...add,
      depthTest: false,
      uniforms: { ...U, unten: { value: 0 }, karte: { value: 1 } },
      vertexShader: `attribute float wer; varying vec2 u; varying vec3 c; ${KOPF} ${FARBEN} void main(){ int i=int(wer+.5); vec4 l=lage[i], p=platz[i]; u=position.xz*2.; float w=max(l.y,max(l.z,l.w)); c=standFarbe(l,vec3(0.))*l.x*kDa*(.75+l.z*(.35+.35*sin(zeit*2.1))); gl_Position=projectionMatrix*viewMatrix*vec4(kOrt+(vec3(p.x,0.,p.z)-kMitte)*kMass.x+vec3(position.x,0.,position.z)*(.062+.02*l.z),1.); if(w*kDa<.01) gl_Position=vec4(0.,0.,9.,1.); }`,
      fragmentShader: `varying vec2 u; varying vec3 c; void main(){ float r=length(u); if(r>1.) discard; gl_FragColor=vec4(c*(exp(-r*r*9.)*1.1+exp(-pow((r-.62)/.10,2.))*.35)*(1.-r),1.); ${AUSGABE} }`,
    }),
  );
  fleck.renderOrder = 6.95;
  still(fleck);
  fleck.userData.karte = true;
  fleck.visible = false;
  szene.add(fleck);
  dinge.push(fleck);
  // ---- the name: only while the visitor points at a place, standing above it, two lines at most
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 224;
  const s = c.getContext('2d'),
    tb = new THREE.CanvasTexture(c);
  tb.colorSpace = THREE.SRGBColorSpace;
  tb.anisotropy = 8;
  const schild = still(
    new THREE.Mesh(
      new THREE.PlaneGeometry(1024 / 224, 1),
      new THREE.MeshBasicMaterial({
        map: tb,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        toneMapped: false,
        opacity: 0,
      }),
    ),
  );
  schild.renderOrder = 8.2;
  schild.visible = false;
  szene.add(schild);
  dinge.push(schild);
  let steht = '';
  const worte = (o) =>
    o.art === 'klang' && da === o.id && o.stand !== 'braucht'
      ? T('Musik auswählen')
      : o.stand === 'braucht'
        ? o.fragen?.length
          ? o.fragen.length === 1
            ? T('eine Frage wartet auf dich')
            : T('{0} Fragen warten auf dich', o.fragen.length)
          : T('braucht dich')
        : o.stand === 'arbeitet'
          ? T('hier wird gearbeitet')
          : o.stand === 'fertig'
            ? T('etwas ist fertig geworden')
            : '';
  const schreibe = (a, b, ton) => {
    const j = a + '|' + b;
    if (j === steht) return;
    steht = j;
    s.clearRect(0, 0, 1024, 224);
    s.textAlign = 'center';
    s.shadowColor = '#04030c';
    s.shadowBlur = 20;
    for (let i = 0; i < 2; i++) {
      s.font = '600 84px "Segoe UI", system-ui, sans-serif';
      s.fillStyle = '#fff6e8';
      s.fillText(a, 512, b ? 92 : 130, 1000);
      s.font = '500 56px "Segoe UI", system-ui, sans-serif';
      s.fillStyle = ton;
      s.fillText(b, 512, 178, 1000);
    }
    tb.needsUpdate = true;
  };

  // the landmark of music keeps its own slow wave. What is really playing sets the pace and lifts it, from the middle outwards; what cannot be heard into is not guessed, then it only breathes slowly
  let hoeren = null,
    um_ = null;
  const takte = (dt, musik) => {
    if (musik && !orte.some((o) => o.art === 'klang')) return;
    if (!hoeren && musik) hoeren = baueHoeren(musik);
    hoeren?.bild(dt, da !== null && orte.find((o) => o.id === da)?.art === 'klang');
    const w = hoeren?.wach ?? 0;
    U.gang.value = (U.gang.value + dt * (0.5 + w * (0.25 + 0.75 * (hoeren?.kraft ?? 0)))) % 1256.637;
    for (let i = 0; i < SAITEN; i++) U.hub.value[i] = 0.4 + ((hoeren?.hub[i] ?? 0) - 0.4) * w;
  };
  let orte = [],
    arten = '',
    bande = '',
    an = true,
    offen = false,
    tasteM = false,
    fest = null,
    ziel = null,
    gezeigt = null,
    zeigUhr = 0,
    nun = null,
    da = null;
  const _a = F(),
    _b = F(),
    _c = F(),
    HEIM = { id: null, name: T('Zurück zur Mitte'), stand: 'ruhig' };
  const taste = (e) => {
    if (e.code === 'KeyM') tasteM = !tasteM;
  };
  addEventListener('keydown', taste);
  // a place keeps its spot for as long as it exists, whatever comes and goes around it; a new one takes the first free spot
  const stelle = new Map(),
    nr = (id) => stelle.get(id) ?? -1;
  // from where the visitor looks at a place: from the middle of the lake outwards, but never into the moon, it would swallow the sparks
  const blickVon = (i) => {
    const p = U.platz.value[i],
      m = geteilt.mond.value,
      mond = Math.atan2(m.x, -m.z);
    let a = Math.atan2(p.x - MITTE.x, MITTE.z - p.z),
      d = Math.atan2(Math.sin(a - mond), Math.cos(a - mond));
    if (Math.abs(d) < FREI) a = mond + (d < 0 ? -FREI : FREI);
    return _c.set(-Math.sin(a), 0, Math.cos(a));
  };
  const api = {
    beiAnkunft: null,
    U,
    get orte() {
      return orte;
    },
    get hier() {
      return da;
    },
    get reist() {
      return !!nun && flug.fliegt === nun;
    },
    get karte() {
      return U.kDa.value;
    },
    // the map without the open hand, for the watch and for a call: it stands in front of the visitor, waits for his choice and goes by itself when he travels or walks away
    get offen() {
      return offen;
    },
    oeffne(gast, blick) {
      if (!an || !orte.length) return false;
      _c.set(blick.x, 0, blick.z).normalize();
      fest = F(gast.x, gast.y - 0.5, gast.z).addScaledVector(_c, 0.54);
      return true;
    },
    schliesse() {
      fest = null;
      tasteM = false;
    },
    // off while the visitor thinks in the mind map. Coming back, every shape gathers out of sparks, where its theme has just arrived.
    an(x) {
      an = !!x;
      if (!an) ziel = null;
    },
    nimm(liste) {
      orte = liste.slice(0, N);
      for (const id of [...stelle.keys()]) if (!orte.some((o) => o.id === id)) stelle.delete(id);
      for (const o of orte)
        if (!stelle.has(o.id)) {
          const belegt = new Set(stelle.values());
          let i = 0;
          while (belegt.has(i)) i++;
          stelle.set(o.id, i);
          U.lage.value[i].set(0, 0, 0, 0);
          const b = blickVon(i);
          U.platz.value[i].w = Math.atan2(b.x, b.z);
        }
      const j = orte.map((o) => o.art + nr(o.id)).join();
      if (j !== arten) {
        arten = j;
        bild.setze(orte.map((o) => ({ art: o.art, i: nr(o.id) })));
        for (let i = 0; i < N; i++) if (![...stelle.values()].includes(i)) U.lage.value[i].x = 0;
      }
      const paare = [];
      orte.forEach((o) => {
        const i = nr(o.id);
        U.ton.value[i].set(TON[o.art] ?? TON.sonst);
        for (const v of o.verbunden ?? []) {
          const k = nr(v);
          if (k >= 0 && k !== i) paare.push([i, k]);
        }
        for (let k = 0; k < JE; k++) arb.value[i * JE + k] = 0;
        (o.arbeiten ?? []).slice(0, JE).forEach((a, k) => {
          arb.value[i * JE + k] = { arbeitet: 1, braucht: 2, fertig: 3 }[a?.zustand ?? o.stand] ?? 1;
        });
      });
      const pj = paare.join();
      if (pj === bande) return;
      bande = pj;
      const z = wuerfler(4),
        g = new THREE.BufferGeometry(),
        n = paare.length * JEWEG;
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute(
        'wer',
        new THREE.BufferAttribute(
          new Float32Array(n * 4).map(() => z()),
          4,
        ),
      );
      g.setAttribute(
        'ab',
        new THREE.BufferAttribute(
          new Float32Array(n * 2).map((_, i) => paare[Math.floor(i / 2 / JEWEG)][i % 2]),
          2,
        ),
      );
      wege.o[0].geometry.dispose();
      wege.o.forEach((o) => {
        o.geometry = g;
      });
    },
    // the point where the visitor arrives (on the water) and the direction in which the place then stands before him
    platz(id) {
      const i = nr(id);
      if (i < 0) return { mitte: F(0, 0, 0), blick: F(0, 0, -1), licht: F(0, 9, 0) };
      const p = U.platz.value[i],
        b = blickVon(i).clone();
      return { mitte: F(p.x, 0, p.z).addScaledVector(b, VOR), blick: b.negate(), licht: F(p.x, bild.hoch * 0.45, p.z) };
    },
    reise(id) {
      if (id !== null && (nr(id) < 0 || !an)) return false;
      const p = api.platz(id),
        z = p.mitte,
        k = api.gast,
        weit = k ? Math.hypot(z.x - k.x, z.z - k.z) : 50;
      if (id !== null && da === id && orte.find((o) => o.id === id).art === 'klang') {
        const R = globalThis.raum,
          m = R?.menue;
        if (m && !m.offen && k) {
          R.threads?.schliesse?.();
          m.oeffne(k, _a.copy(k).add(um_.blick));
          m.waehle('musik');
          return true;
        }
      } // standing before the music, pointing at it means: choose some
      if (weit < 1.5) return false;
      da = null;
      const ok = flug.zu({
        ziel: z,
        fuss: true,
        blick: p.blick,
        bogen: Math.min(8, weit * 0.085),
        dann: () => {
          nun = null;
          da = id;
          const i = nr(id);
          if (i >= 0) U.nah.value[i] = 1.6;
          api.um?.see?.ring(z.x, z.z, 1);
          api.um?.klang?.sprung?.();
          api.beiAnkunft?.(id);
        },
      });
      if (ok) nun = z;
      return ok;
    },
    // what a ray meets: first the map, then the places out on the lake. The nearest within a few degrees counts, nobody has to aim exactly.
    triff(z) {
      if (!an) return null;
      if (U.kDa.value > 0.6 && (fest || z.seite !== 'left')) {
        let b = null,
          m = 0.026;
        for (const o of [null, ...orte]) {
          const p = o ? U.platz.value[nr(o.id)] : _c.set(0, 0, 0);
          _a.set(p.x - MITTE.x, 0, p.z - MITTE.z)
            .multiplyScalar(U.kMass.value.x)
            .add(U.kOrt.value);
          _a.y += o ? 0.03 : 0;
          _b.subVectors(_a, z.ort);
          const t = _b.dot(z.richt);
          if (t < 0) continue;
          const q = _b.addScaledVector(z.richt, -t).length();
          if (q < m) {
            m = q;
            b = { id: o ? o.id : null, weit: t, karte: true };
          }
        }
        if (b) return b;
      }
      const l = [];
      orte.forEach((o) => {
        const p = U.platz.value[nr(o.id)];
        if (Math.hypot(p.x - z.ort.x, p.z - z.ort.z) > VOR + 4 || (o.art === 'klang' && da === o.id))
          for (const y of [2, 0.45 * bild.hoch, 0.85 * bild.hoch]) l.push({ id: o.id, p: F(p.x, y, p.z) });
      });
      return anvisiere(z, l, { grad: 9 });
    },
    ziele(t) {
      ziel = t;
    }, // told once per picture: what is being pointed at
    bild(dt, gast, um) {
      api.um = um_ = um;
      api.gast = gast;
      const { zeiger, blick, vr } = um,
        R = globalThis.raum;
      if (ziel && !ziel.karte && R?.hoer?.gezielt) ziel = null; // the being stands in front: then the trigger means the being
      takte(dt, R?.musik);
      // state, softly
      orte.forEach((o) => {
        const i = nr(o.id),
          l = U.lage.value[i],
          st = o.stand;
        l.x = klemm(l.x + (an ? dt / 2.6 : -dt / 1.3), 0, 1);
        U.dort.value[i] = zu(U.dort.value[i], da === o.id ? 1 : 0, dt, 1.6);
        l.y = zu(l.y, st === 'arbeitet' ? 1 : 0, dt, 1.4);
        l.z = zu(l.z, st === 'braucht' ? 1 : 0, dt, 1.4);
        l.w = zu(l.w, st === 'fertig' ? 1 : 0, dt, 1.4);
        U.nah.value[i] = zu(U.nah.value[i], ziel && ziel.id === o.id ? 1 : 0, dt, 9);
      });
      // the map: an open left hand carries it (palm to the sky); at the screen the key M
      const L = zeiger?.z.left;
      if (fest && (api.reist || !an || R?.menue?.offen || R?.threads?.offen || Math.hypot(gast.x - fest.x, gast.z - fest.z) > 1.5))
        fest = null;
      let auf = (tasteM && !vr) || !!fest;
      if (!fest && L?.da && !api.reist) {
        _a.set(1, 0, 0).applyQuaternion(L.dreh);
        _b.subVectors(L.ort, gast);
        const H = L.hand ? R?.haende : null;
        /* a bare hand is read from its real joints by hand.js, a controller by the way it is held */ auf ||= H
          ? !!H.karte
          : _a.y > (offen ? 0.45 : 0.72) && _b.length() < 0.85 && _b.y < -0.05 && _b.dot(blick) > 0.1 && !L.haelt && !L.druck;
        if (auf) {
          const m = H?.left?.mitte ?? L.ort;
          _c.copy(m).setY(m.y + 0.11);
        }
      } else if (fest) _c.copy(fest);
      else if (auf)
        _c.copy(gast)
          .addScaledVector(blick, 0.62)
          .add(_b.set(0, -0.08, 0));
      if (um.karteOrt) {
        auf = !!um.karteOrt.auf;
        _c.copy(um.karteOrt.p);
      }
      auf &&= an && !R?.menue?.offen;
      if (auf && !offen) U.kOrt.value.copy(_c);
      offen = auf;
      if (auf) U.kOrt.value.lerp(_c, 1 - Math.exp(-dt * 18));
      U.kDa.value = zu(U.kDa.value, auf ? 1 : 0, dt, 9);
      const kS = U.kDa.value > 0.01;
      const da_ = orte.some((o) => U.lage.value[nr(o.id)].x > 0.004);
      for (const o of dinge) if (o !== schild) o.visible = o.userData.karte ? kS && da_ : da_;
      rand.visible = kS;
      {
        const m = U.kMass.value.x / 0.22;
        hier.value.set((gast.x - MITTE.x) * m, (gast.z - MITTE.z) * m, blick.x, blick.z);
        const l = Math.hypot(blick.x, blick.z) || 1;
        hier.value.z /= l;
        hier.value.w /= l;
      }
      if (da !== null) {
        const p = api.platz(da).mitte;
        if (Math.hypot(gast.x - p.x, gast.z - p.z) > VOR * 0.9) da = null;
      }
      if (an && !api.reist && da === null)
        for (const o of orte) {
          const p = api.platz(o.id).mitte;
          if (Math.hypot(gast.x - p.x, gast.z - p.z) < 9) da = o.id;
        }
      // the name
      const neuZ = ziel && !api.reist ? (ziel.id === null ? HEIM : orte.find((o) => o.id === ziel.id)) : null;
      if (neuZ) {
        gezeigt = { o: neuZ, karte: ziel.karte };
        zeigUhr = 0.25;
      } else zeigUhr -= dt;
      const m = schild.material;
      m.opacity = zu(m.opacity, zeigUhr > 0 ? 1 : 0, dt, zeigUhr > 0 ? 10 : 6);
      schild.visible = m.opacity > 0.02;
      if (schild.visible && gezeigt) {
        const o = gezeigt.o;
        schreibe(o.name, worte(o), SCHRIFT[o.stand] ?? SCHRIFT.ruhig);
        if (gezeigt.karte) {
          schild.position.copy(U.kOrt.value);
          schild.position.y += 0.135;
        } else {
          const p = U.platz.value[nr(o.id)];
          if (p) schild.position.set(p.x, bild.hoch + 3, p.z);
        }
        const l = schild.position.distanceTo(gast);
        schild.scale.setScalar(l * (gezeigt.karte ? 0.095 : 0.08));
        schild.position.y += gezeigt.karte ? 0 : l * 0.02;
        schild.lookAt(gast);
      }
    },
    get hoeren() {
      return hoeren;
    },
    raus() {
      hoeren?.raus();
      removeEventListener('keydown', taste);
      for (const o of dinge) {
        szene.remove(o);
        o.geometry?.dispose();
        o.material?.dispose();
      }
      tb.dispose();
    },
  };
  return api;
}
