// The content of a topic as light: terms and their connections, times along a path, sizes on a ruler. One builder for all three, because all three are places with a name and a passage of the source behind them.
//   d.nimm({ form, nodes, links })     d.bild(dt, { da, ort, dreh, zart })     d.bediene(z) → { weit, neu, gewaehlt } | null     d.waehle(i | null)     d.oeffne(source, page, quote) is set from outside
// Everything is drawn in four calls: threads, points, names (one picture for all of them), and the passage that belongs to what was chosen.
import { THREE } from '../vendor/iwsdk.js';
import { AUSGABE, geteilt } from './luft.js';
import { ordne, umbruch, VIELE } from './begriffe.js';
import { baueTafel, WARM, LEISE, GOLD, EIS } from './themen.js';
import { T } from './sprache.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  weich = (x) => {
    x = klemm(x);
    return x * x * (3 - 2 * x);
  },
  SCHRIFT = '"Segoe UI", system-ui, sans-serif';
const FARBEN = [GOLD, EIS, '#ffb9a3', '#d3e9b4', '#e8ccff'].map((f) => new THREE.Color(f)),
  KANTEN = 40,
  ZELLE = [600, 210],
  SPALTEN = 4,
  MASS = 630,
  LW = ZELLE[0] / MASS,
  LH = ZELLE[1] / MASS;
export function baueDarstellung(szene, klang) {
  const g = new THREE.Group();
  g.visible = false;
  szene.add(g);
  const zeit = geteilt.zeit,
    still = (m) => {
      m.frustumCulled = false;
      m.raycast = () => {};
      g.add(m);
      return m;
    },
    attr = (geo, n, w) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(n * w), w).setUsage(THREE.DynamicDrawUsage);
      return a;
    };
  // threads of light between the points, a little bent, with something moving along them
  const kg = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 2, 14, 1)),
    kA = attr(kg, KANTEN, 3),
    kB = attr(kg, KANTEN, 3),
    kD = attr(kg, KANTEN, 3);
  kg.setAttribute('a', kA).setAttribute('b', kB).setAttribute('d', kD);
  kg.instanceCount = 0;
  const ku = { zeit, da: { value: 0 } };
  still(
    new THREE.Mesh(
      kg,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        blending: THREE.AdditiveBlending,
        uniforms: ku,
        vertexShader:
          'attribute vec3 a,b,d; varying float t,q; varying vec3 D; void main(){ t=position.x+.5; q=position.y; D=d; vec2 r=normalize(b.xy-a.xy+vec2(.0001,0.)), n=vec2(-r.y,r.x); float l=length(b.xy-a.xy); vec3 p=mix(a,b,t); p.xy+=n*(sin(t*3.1416)*l*.06*d.z+q*(.010+.012*d.x+.010*d.y)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
        fragmentShader: `varying float t,q; varying vec3 D; uniform float zeit,da; void main(){ float k=exp(-q*q*26.)+.22*exp(-q*q*4.)*(1.-q*q), w=.72+.28*sin(t*9.-zeit*1.3+D.z*7.); gl_FragColor=vec4(mix(vec3(1.,.70,.40),vec3(1.,.92,.78),D.y)*k*w*(.10+.30*D.x+.75*D.y)*da,1.); ${AUSGABE} }`,
      }),
    ),
  ).renderOrder = 7.6;
  // the points
  const pg = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2)),
    pO = attr(pg, VIELE, 4),
    pF = attr(pg, VIELE, 4);
  pg.setAttribute('o', pO).setAttribute('f', pF);
  pg.instanceCount = 0;
  still(
    new THREE.Mesh(
      pg,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        blending: THREE.AdditiveBlending,
        uniforms: ku,
        vertexShader:
          'attribute vec4 o,f; varying vec2 u; varying vec4 F; void main(){ u=position.xy; F=f; gl_Position=projectionMatrix*modelViewMatrix*vec4(o.xyz+position*o.w,1.); }',
        fragmentShader: `varying vec2 u; varying vec4 F; uniform float da; void main(){ float d=dot(u,u); if(d>1.) discard; float kern=exp(-d*70.), hof=exp(-d*7.)*(1.-d); gl_FragColor=vec4((vec3(1.,.97,.9)*kern*1.5+F.rgb*hof*.62)*F.a*da,1.); ${AUSGABE} }`,
      }),
    ),
  ).renderOrder = 7.7;
  // the names, all of them on one picture
  const c = document.createElement('canvas');
  c.width = ZELLE[0] * SPALTEN;
  c.height = ZELLE[1] * Math.ceil(VIELE / SPALTEN);
  const cg = c.getContext('2d'),
    bild = new THREE.CanvasTexture(c);
  bild.colorSpace = THREE.SRGBColorSpace;
  bild.anisotropy = 8;
  bild.generateMipmaps = true;
  bild.minFilter = THREE.LinearMipmapLinearFilter;
  bild.flipY = false;
  const reihen = Math.ceil(VIELE / SPALTEN);
  const ng = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)),
    nO = attr(ng, VIELE, 4),
    nH = attr(ng, VIELE, 2);
  ng.setAttribute('o', nO).setAttribute('h', nH);
  ng.instanceCount = 0;
  const nu = { t: { value: bild }, da: ku.da };
  still(
    new THREE.Mesh(
      ng,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        uniforms: nu,
        vertexShader: `attribute vec4 o; attribute vec2 h; varying vec2 u,H; varying float a; void main(){ float s=1.+.10*h.x; vec2 z=vec2(mod(o.w,${SPALTEN}.),floor(o.w/${SPALTEN}.)); u=(z+vec2(uv.x,1.-uv.y))/vec2(${SPALTEN}.,${reihen}.); H=h; a=h.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(o.xyz+vec3(position.xy*vec2(${LW.toFixed(4)},${LH.toFixed(4)})*s,0.),1.); }`,
        fragmentShader: `varying vec2 u,H; varying float a; uniform sampler2D t; uniform float da; void main(){ vec4 k=texture2D(t,u); float hauch=textureLod(t,u,4.).a; gl_FragColor=vec4(mix(vec3(.004,.004,.012),k.rgb*(.92+.25*H.x),smoothstep(0.,.7,k.a)),max(k.a,min(.66,hauch*1.7))*a*da); ${AUSGABE} }`,
      }),
    ),
  ).renderOrder = 7.8;
  const karte = baueTafel(szene, 2.0, 0.5, 640, 7.9);
  let jetzt = null,
    soll = null,
    da = 0,
    lauf = 0,
    uhr = 0,
    wahl = null,
    zeigt = null,
    bis = 0,
    orte = [],
    hell = [],
    sicht = [],
    kante = null,
    titel = (id) => '';
  const male = () => {
    cg.clearRect(0, 0, c.width, c.height);
    cg.textAlign = 'center';
    cg.textBaseline = 'middle';
    jetzt.nodes.forEach((n, i) => {
      const x = ((i % SPALTEN) + 0.5) * ZELLE[0],
        y0 = Math.floor(i / SPALTEN) * ZELLE[1],
        z = umbruch(n.name),
        px = 38;
      let y = y0 + 30;
      if (n.label) {
        cg.font = `600 40px ${SCHRIFT}`;
        cg.fillStyle = GOLD;
        cg.fillText(n.label.length > 26 ? n.label.slice(0, 25) + '…' : n.label, x, y, ZELLE[0] - 20);
        y += 48;
      }
      cg.font = `600 ${px}px ${SCHRIFT}`;
      cg.fillStyle = WARM;
      for (const t of z) {
        cg.fillText(t, x, y, ZELLE[0] - 20);
        y += px * 1.2;
      }
    });
    bild.needsUpdate = true;
  };
  const farbe = (id) => FARBEN[Math.max(0, quellen.indexOf(id)) % FARBEN.length];
  let quellen = [];
  const nachbarn = (i) => new Set(jetzt.links.flatMap((l) => (l.i === i ? [l.j] : l.j === i ? [l.i] : [])));
  const beginne = () => {
    jetzt = soll;
    lauf = 0;
    wahl = zeigt = kante = null;
    if (!jetzt?.nodes.length) {
      jetzt = null;
      kg.instanceCount = pg.instanceCount = ng.instanceCount = 0;
      return;
    }
    const nr = new Map(jetzt.nodes.map((n, i) => [n.id, i]));
    jetzt.links =
      jetzt.form === 'net'
        ? jetzt.links
            .map((l) => ({ ...l, i: nr.get(l.a), j: nr.get(l.b) }))
            .filter((l) => l.i !== undefined && l.j !== undefined)
            .slice(0, KANTEN)
        : jetzt.nodes.slice(1).map((_, i) => ({ i, j: i + 1, weight: 0.5, weg: true }));
    quellen = [...new Set(jetzt.nodes.map((n) => n.source))].sort();
    orte = ordne(jetzt.form, jetzt).map((o) => new V(...o));
    hell = orte.map(() => 0);
    sicht = orte.map(() => 0);
    male();
    kg.instanceCount = jetzt.links.length;
    pg.instanceCount = ng.instanceCount = orte.length;
  };
  const groesse = (i) =>
      jetzt.form === 'scale'
        ? 0.05 + 0.2 * Math.pow(i / Math.max(1, orte.length - 1), 1.6)
        : 0.075 + 0.075 * (jetzt.nodes[i].weight ?? 0.5),
    unter = (i) => (jetzt.form === 'scale' ? groesse(i) * 0.55 : 0.035) + LH / 2 + 0.012,
    p = orte.map ? new V() : null,
    o = new V(),
    r = new V(),
    q = new THREE.Quaternion();
  const ortVon = (i, v) => {
      const t = weich(lauf * 1.5 - (i / Math.max(1, orte.length)) * 0.5);
      return v.copy(orte[i]).multiplyScalar(t);
    },
    stelle = () => kante ?? (wahl === null ? null : jetzt.nodes[wahl]);
  const api = {
    oeffne: null,
    g,
    karte,
    get da() {
      return da > 0.5 && !!jetzt;
    },
    get steht() {
      return !!(soll ?? jetzt)?.nodes?.length;
    },
    get wahl() {
      return wahl;
    },
    get jetzt() {
      return jetzt;
    },
    orte: () => orte,
    // a new picture: the old one draws together, the new one unfolds out of the middle
    nimm(d, namen = null) {
      if (namen) titel = namen;
      const n = d?.nodes?.length && d.form !== 'landscape' ? { form: d.form, nodes: d.nodes.slice(0, VIELE), links: d.links ?? [] } : null,
        k = n && JSON.stringify([n.form, n.nodes.map((x) => x.name + x.source + x.page), n.links.map((l) => l.a + l.b)]);
      if ((k ?? null) === (api.schluessel ?? null)) return;
      api.schluessel = k;
      soll = n;
      api.wechselt = true;
    },
    waehle(i) {
      if (i !== null && !jetzt?.nodes[i]) return;
      wahl = i;
      kante = null;
      if (i !== null) schreibe();
    },
    zeige() {
      const s = stelle();
      if (s) api.oeffne?.(s.source, s.page, s.quote);
    },
    ziele: () =>
      da > 0.5 && jetzt
        ? jetzt.nodes.map((n, i) => ({
            id: 'begriff-' + i,
            name: n.label ? `${n.label}: ${n.name}` : n.name,
            wo: (v) => g.localToWorld(v.copy(orte[i])),
          }))
        : [],
    bediene(z) {
      if (da < 0.6 || !jetzt || lauf < 0.8 || api.zart) return null;
      const h = karte.treffe(z);
      if (h && !h.leer) return h;
      q.copy(g.quaternion).invert();
      o.copy(z.ort).sub(g.position).applyQuaternion(q);
      r.copy(z.richt).applyQuaternion(q);
      if (r.z > -0.05) return null;
      let b = null,
        d0 = 1;
      for (let i = 0; i < orte.length; i++) {
        const t = (orte[i].z - o.z) / r.z;
        if (t < 0.1 || t > 9) continue;
        const x = o.x + r.x * t - orte[i].x,
          y = o.y + r.y * t - orte[i].y,
          u = unter(i),
          hoch = jetzt.nodes[i].label ? 0.15 : 0.09,
          w = Math.max(0.09, umbruch(jetzt.nodes[i].name).reduce((s, t) => Math.max(s, t.length), 4) * 0.0175);
        const pu = Math.hypot(x, y) / Math.max(0.075, groesse(i) * 0.8),
          na = Math.max(Math.abs(x) / w, Math.abs(y + u - LH / 2 + hoch * 0.75) / hoch),
          d = Math.min(pu, na);
        if (d < d0) {
          d0 = d;
          b = { i, t };
        }
      }
      if (!b) return null;
      const neu = zeigt !== b.i || uhr > bis;
      zeigt = b.i;
      bis = uhr + 0.14;
      if (neu && wahl !== null && b.i !== wahl) {
        const l = jetzt.links.find((l) => !l.weg && ((l.i === wahl && l.j === b.i) || (l.j === wahl && l.i === b.i)));
        if (l) {
          kante = l;
          schreibe();
        }
      } else if (neu && b.i === wahl && kante) {
        kante = null;
        schreibe();
      }
      if (z.start) {
        klang?.waehlt?.();
        if (b.i === wahl) {
          kante = null;
          api.zeige();
        } else api.waehle(b.i);
      }
      return { weit: b.t, neu, gewaehlt: z.start };
    },
    bild(dt, { da: an = false, ort = null, dreh = 0, zart = false } = {}) {
      uhr += dt;
      api.zart = zart;
      if (uhr > bis) zeigt = null;
      const weg = !an || api.wechselt;
      da = klemm(da + (weg ? -dt / 0.35 : jetzt ? dt / 0.7 : 0));
      if (api.wechselt && da <= 0) {
        api.wechselt = false;
        beginne();
      }
      if (ort) {
        g.position.copy(ort);
        g.rotation.set(0, dreh, 0);
        g.updateMatrixWorld();
        karte.stelle(o.set(0, -0.8, 0.28).applyQuaternion(g.quaternion).add(g.position), dreh);
      }
      g.visible = da > 0.01 && !!jetzt;
      karte.zeig(g.visible && !zart && wahl !== null && an && !api.wechselt ? 1 : 0);
      karte.bild(dt);
      if (!g.visible) return;
      if (lauf < 1.4) lauf += dt / 1.3;
      ku.da.value = weich(da) * (zart ? 0.16 : 1);
      const nah = wahl === null ? null : nachbarn(wahl);
      for (let i = 0; i < orte.length; i++) {
        hell[i] = zu(hell[i], zeigt === i || wahl === i ? 1 : 0, dt, 11);
        sicht[i] = zu(sicht[i], !nah || i === wahl || nah.has(i) || zeigt === i ? 1 : jetzt.form === 'net' ? 0.26 : 0.55, dt, 7);
        ortVon(i, p2);
        p2.z += 0.1 * hell[i];
        const f = farbe(jetzt.nodes[i].source);
        pO.setXYZW(i, p2.x, p2.y, p2.z, groesse(i) * 1.6 * (1 + 0.25 * hell[i]));
        pF.setXYZW(i, f.r, f.g, f.b, (0.75 + 0.55 * hell[i]) * sicht[i]);
        nO.setXYZW(i, p2.x, p2.y - unter(i), p2.z + 0.01, i);
        nH.setXY(i, hell[i], sicht[i] * klemm(lauf * 2 - 1));
      }
      jetzt.links.forEach((l, k) => {
        ortVon(l.i, p2);
        p2.z += 0.1 * hell[l.i];
        kA.setXYZ(k, p2.x, p2.y, p2.z);
        ortVon(l.j, p2);
        p2.z += 0.1 * hell[l.j];
        kB.setXYZ(k, p2.x, p2.y, p2.z);
        const an = l === kante ? 1 : !l.weg && wahl !== null && (l.i === wahl || l.j === wahl) ? 0.42 : 0;
        kD.setXYZ(k, (l.weight ?? 0.5) * (wahl !== null && !l.weg && !an ? 0.3 : 1), an, l.weg ? 0.25 : k % 2 ? 1 : -1);
      });
      for (const a of [pO, pF, nO, nH, kA, kB, kD]) a.needsUpdate = true;
    },
    raus() {
      szene.remove(g);
      for (const m of g.children) {
        m.geometry.dispose();
        m.material.dispose();
      }
      bild.dispose();
      karte.raus();
    },
  };
  const p2 = new V();
  const schreibe = () => {
    const s = stelle();
    if (!s) return;
    const kopf = kante ? `${jetzt.nodes[kante.i].name} – ${jetzt.nodes[kante.j].name}` : s.label ? `${s.label}: ${s.name}` : s.name,
      zit = /^[„“"»]/.test(s.quote) ? s.quote : `„${s.quote}“`;
    karte.schreibe([
      { k: 'kopf', text: kopf, x: 0, y: 0.19, g: 0.052, dick: 600, farbe: GOLD, max: 1.9 },
      { k: 'zitat', text: zit, x: 0, y: 0.045, g: 0.044, dick: 500, farbe: WARM, max: 1.9, zeilen: 3 },
      { k: 'woher', text: `${titel(s.source)}, ${T('Seite {0}', s.page)}`, x: 0, y: -0.095, g: 0.038, dick: 400, farbe: LEISE, max: 1.9 },
      {
        k: 'zeigen',
        text: T('Im Text zeigen'),
        x: 0,
        y: -0.185,
        g: 0.052,
        dick: 600,
        farbe: EIS,
        tat: () => {
          klang?.waehlt?.();
          api.zeige();
        },
      },
    ]);
  };
  return api;
}
