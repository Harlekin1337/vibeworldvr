// The automatic flight: The visitor points roughly at something and is carried there. No jump and no cut, a real way through the room, softly begun and softly ended.
// One for the whole room; places, mind map and everything else use the same one.
//   flug.zu({ ziel, abstand, blick, dauer, dann, fuss, bogen })   ziel = Vector3 or a function that writes the point anew for every picture
//   flug.halt()  flug.fliegt  flug.beiAnkunft  flug.zurueck()     anvisiere(z, punkte, { grad }) = the generous aiming
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, mobil, wuerfler, AUSGABE, AUGE } from './luft.js';
const V = THREE.Vector3,
  Y = new V(0, 1, 0),
  W = Math.PI / 180,
  weich = (x) => x * x * x * (x * (x * 6 - 15) + 10),
  klemm = (x, a, b) => Math.max(a, Math.min(b, x)),
  dreh = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  _a = new V(),
  _b = new V(),
  _p = new V(),
  _q = new THREE.Quaternion();

// The point nearest to the ray counts, as long as it lies within `grad` degrees. The one chosen last holds on a little, so nothing flickers between two.
export function anvisiere(z, punkte, { grad = 8 } = {}) {
  let b = null,
    m = grad * W;
  for (const k of punkte) {
    _a.copy(k.p).sub(z.ort);
    const weit = _a.length();
    if (weit < 0.05) continue;
    let w = Math.acos(klemm(_a.dot(z.richt) / weit, -1, 1));
    if (k.id === z.visiert) w *= 0.7;
    if (w < m) {
      m = w;
      b = { id: k.id, weit };
    }
  }
  z.visiert = b ? b.id : undefined;
  return b;
}

export function baueFlug(gehen, szene) {
  // sparks that stretch into lines while it goes fast
  const richtung = { value: new V(0, 0, -1) },
    schnell = { value: 0 },
    n = mobil ? 160 : 520,
    r = wuerfler(8),
    q = new THREE.PlaneGeometry(1, 1),
    g = new THREE.InstancedBufferGeometry();
  g.index = q.index;
  g.attributes.position = q.attributes.position;
  g.setAttribute(
    'wer',
    new THREE.InstancedBufferAttribute(
      new Float32Array(n * 4).map(() => r()),
      4,
    ),
  );
  g.instanceCount = n;
  const striche = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { richtung, schnell, gast: geteilt.gast },
      vertexShader: `attribute vec4 wer; varying vec2 u; varying vec3 f; uniform vec3 richtung,gast; uniform float schnell; void main(){ u=position.xy*2.; vec3 k=vec3(60.,24.,60.), p=mod(wer.xyz*k-gast,k)-k*.5+gast; if(p.y<.05) p.y=.05+abs(p.y)*.3; vec3 a=${AUGE}, s=normalize(cross(richtung,p-a)); float l=length(p-a); vec3 P=p+richtung*position.y*(.1+4.2*schnell)+s*position.x*(.008+.0016*l)*(.6+wer.w); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); float h=smoothstep(.05,.6,schnell)*smoothstep(1.6,4.,length(cross(richtung,p-a)))*smoothstep(30.,16.,l); f=mix(vec3(.55,.60,1.),vec3(1.,.70,.80),wer.w)*h*.42; if(h<.01) gl_Position=vec4(0.,0.,9.,1.); }`,
      fragmentShader: `varying vec2 u; varying vec3 f; void main(){ gl_FragColor=vec4(f*exp(-u.x*u.x*5.)*(1.-u.y*u.y),1.); ${AUSGABE} }`,
    }),
  );
  striche.frustumCulled = false;
  striche.raycast = () => {};
  striche.renderOrder = 4;
  striche.visible = false;
  szene.add(striche);

  let f = null,
    heim = null,
    blickJetzt = new V(0, 0, -1);
  const regt = (z) =>
      [z?.left, z?.right].map(
        (h) => !!h && (Math.hypot(h.stick?.x ?? 0, h.stick?.y ?? 0) > 0.4 || h.fliegt || h.sinkt || (h.zieht && !h.tippt)),
      ),
    gier = (d) => Math.atan2(-d.x, -d.z);
  const reise = { ziel: new V(), blick: null },
    zumBlick = new V();
  const api = {
    beiAnkunft: null,
    get fliegt() {
      return f?.ziel ?? null;
    },
    // for those who travel along: where the visitor's feet will stand and, when the journey turns him, where he will look
    get reise() {
      if (!f) return null;
      f.ende(reise.ziel);
      reise.blick = f.dreh ? zumBlick.copy(f.blick).setY(0).normalize() : null;
      return reise;
    },
    // fuss: the point is where the feet shall stand (then the visitor lands there) · bogen: how high the way rises in between
    zu({ ziel, abstand = 1.2, blick = null, dauer = 0, dann = null, fuss = false, bogen = 0, heimwaerts = false }) {
      const k = gehen.kopf,
        lese = typeof ziel === 'function' ? ziel : (a) => a.copy(ziel);
      lese(_p);
      if (!heim && !heimwaerts) heim = { kopf: k.clone(), y: gehen.rig.position.y, blick: blickJetzt.clone(), flug: gehen.flug };
      const seite = new V(k.x - _p.x, 0, k.z - _p.z);
      if (seite.lengthSq() < 1e-4) seite.copy(blickJetzt).setY(0).negate();
      seite.normalize();
      const y0 = gehen.rig.position.y,
        auge = k.y - y0;
      const ende = (a) => {
        lese(a);
        if (fuss) return a;
        a.addScaledVector(seite, abstand);
        a.y = Math.max(0, a.y - auge);
        return a;
      };
      ende(_a);
      const weit = Math.hypot(_a.x - k.x, _a.y - y0, _a.z - k.z);
      if (weit < 0.08) return false;
      const w = blick ? dreh(gier(blick) - gier(blickJetzt)) : 0;
      f = {
        ziel,
        ende,
        von: new V(k.x, y0, k.z),
        war: new V(k.x, y0, k.z),
        t: 0,
        dauer: dauer || klemm(0.3 + 0.22 * Math.sqrt(weit), 0.5, 2.7),
        dreh: Math.abs(w) > 12 * W ? w : 0,
        gedreht: 0,
        blick,
        fuss,
        bogen,
        dann,
        heimwaerts,
        hielt: null,
      };
      return true;
    },
    // letting go in the middle: he keeps gliding a little and hovers
    halt() {
      if (!f) return;
      f = null;
      gehen.v.clampLength(0, 5);
    },
    zurueck() {
      if (!heim) return false;
      const h = heim;
      return api.zu({ ziel: new V(h.kopf.x, h.y, h.kopf.z), fuss: true, blick: h.blick, heimwaerts: true, schwebt: h.flug });
    },
    // directly BEFORE gehen.bild and with the same dt. The path moves the room under the visitor, his own head movements stay his own.
    bild(dt, z, vr, blick) {
      if (blick) {
        blickJetzt.copy(blick);
      }
      let v = 0;
      if (f && dt > 0) {
        const j = regt(z);
        f.hielt ??= j;
        if (j.some((x, i) => x && !f.hielt[i])) api.halt();
        else {
          f.hielt = f.hielt.map((x, i) => x && j[i]);
          const t = Math.min(1, f.t + dt / f.dauer),
            e = weich(t);
          f.ende(_a);
          _p.lerpVectors(f.von, _a, e);
          _p.y = Math.max(0.03, _p.y + f.bogen * Math.sin(Math.PI * e));
          _b.subVectors(_p, f.war);
          f.war.copy(_p);
          v = _b.length() / dt;
          if (v > 0.5) richtung.value.copy(_b).normalize();
          // gehen.bild will damp this speed before using it; that is put on top here, so that exactly this step comes out
          gehen.flug = true;
          gehen.v.set((_b.x / dt) * Math.exp(1.1 * dt), (_b.y / dt) * Math.exp(1.6 * dt), (_b.z / dt) * Math.exp(1.1 * dt));
          if (f.dreh) {
            const g = f.dreh * weich(klemm(t / 0.7, 0, 1)),
              d = g - f.gedreht;
            f.gedreht = g;
            if (vr) {
              const p = gehen.rig.position;
              p.sub(gehen.kopf).applyAxisAngle(Y, d).add(gehen.kopf);
              gehen.rig.quaternion.premultiply(_q.setFromAxisAngle(Y, d));
            } else gehen.zieh(d, 0);
          }
          f.t = t;
          if (t >= 1) {
            const a = f;
            f = null;
            a.fertig = true;
            fertig = a;
            if (a.heimwaerts) heim = null;
          }
        }
      }
      schnell.value += (klemm((v - 6) / 42, 0, 1) - schnell.value) * (1 - Math.exp(-dt * 14));
      striche.visible = schnell.value > 0.03;
    },
    // directly AFTER gehen.bild
    nach() {
      const a = fertig;
      if (!a) return;
      fertig = null;
      gehen.v.set(0, a.fuss ? -1.5 : 0, 0);
      a.dann?.();
      api.beiAnkunft?.(a.ziel);
    },
    raus() {
      api.halt();
      szene.remove(striche);
      g.dispose();
      striche.material.dispose();
    },
  };
  let fertig = null;
  return api;
}
