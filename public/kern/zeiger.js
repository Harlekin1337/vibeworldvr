// Hands, controllers and the mouse as the same thing: a place, a direction, a grip.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, AUSGABE } from './luft.js';
const V = THREE.Vector3,
  Q = THREE.Quaternion,
  _v = new V(),
  _q = new Q(),
  _d = new Q();
export function baueZeiger(welt, szene) {
  const neu = (seite) => ({
    seite,
    da: false,
    ort: new V(),
    dreh: new Q(),
    richt: new V(0, 0, -1),
    spitze: new V(),
    druck: false,
    start: false,
    ende: false,
    greift: false,
    greifStart: false,
    stick: null,
    fliegt: false,
    sinkt: false,
    flugZeit: 0,
    hand: false,
    schwung: new V(),
    drehschwung: new V(),
    haelt: null,
    _alt: [],
    strahl: 0,
  });
  const z = { left: neu('left'), right: neu('right'), maus: neu('maus') },
    form = new THREE.CylinderGeometry(0.0011, 0.0022, 1, 8, 1, true);
  form.translate(0, 0.5, 0);
  form.rotateX(-Math.PI / 2);
  for (const h of Object.values(z)) {
    h.linie = new THREE.Mesh(
      form,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
        uniforms: { a: { value: 0 } },
        vertexShader: 'varying float t; void main(){ t=-position.z; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying float t; uniform float a; void main(){ gl_FragColor=vec4(vec3(1.,.80,.55)*a*smoothstep(0.,.12,t)*(.25+.75*t),1.); ${AUSGABE} }`,
      }),
    );
    h.linie.frustumCulled = false;
    h.linie.visible = false;
    h.linie.renderOrder = 9;
    h.linie.raycast = () => {};
    szene.add(h.linie);
  }
  const maus = { x: 0, y: 0, unten: false },
    c = welt.renderer.domElement,
    strahl = new THREE.Raycaster();
  c.style.touchAction = 'none';
  let zieh = null;
  const auf = {};
  const tasten = (e) => {
    maus.x = (e.clientX / innerWidth) * 2 - 1;
    maus.y = 1 - (e.clientY / innerHeight) * 2;
    const w = e.type !== 'pointercancel' && e.buttons & 6;
    if (w && zieh) auf.zieh?.(-(e.clientX - zieh[0]) * 0.0032, -(e.clientY - zieh[1]) * 0.0032);
    zieh = w ? [e.clientX, e.clientY] : null;
    maus.unten = e.type !== 'pointercancel' && !!(e.buttons & 1);
  };
  c.addEventListener('pointerdown', (e) => {
    c.setPointerCapture?.(e.pointerId);
    tasten(e);
  });
  for (const n of ['pointermove', 'pointerup', 'pointercancel']) c.addEventListener(n, tasten);
  c.addEventListener('contextmenu', (e) => e.preventDefault());
  return {
    z,
    auf,
    puls(h, kraft = 0.4, ms = 24) {
      try {
        welt.input.xr.getPrimaryInputSource?.(h.seite)?.gamepad?.hapticActuators?.[0]?.pulse(kraft, ms);
      } catch {}
    },
    zeige(h, weit, dt) {
      const ruht = !weit && !h.hand && !h.schafft && !h.haelt;
      h.strahl += ((weit ? 1 : ruht ? 0.42 : 0) - h.strahl) * (1 - Math.exp(-dt * 14));
      h.linie.visible = h.strahl > 0.02 && h.da && h.seite !== 'maus';
      if (weit) h.weit = weit;
      else if (ruht) h.weit = 0.55;
      if (h.linie.visible) {
        h.linie.position.copy(h.ort);
        h.linie.quaternion.copy(h.strahlDreh);
        h.linie.scale.set(1, 1, h.weit ?? 1);
        h.linie.material.uniforms.a.value = h.strahl * 0.9;
      }
    },
    lies(dt, imVR) {
      for (const h of [z.left, z.right]) {
        h.start = h.ende = h.greifStart = h.greifEnde = h.fasstStart = h.fasstEnde = false;
        const xr = welt.input.xr,
          gp = imVR ? xr.gamepads[h.seite] : null;
        const nackt = imVR && !gp && xr.isPrimary('hand', h.seite),
          war = h.da;
        h.da = !!gp || nackt;
        if (!h.da) {
          h.druck = h.greift = h.fasst = false;
          h.stick = null;
          h.fliegt = h.sinkt = h.stickKlick = false;
          h._alt.length = 0;
          continue;
        }
        const r = welt.player.raySpaces[h.seite],
          g = welt.player.gripSpaces[h.seite];
        h.hand = xr.isPrimary('hand', h.seite);
        r.getWorldPosition(h.ort);
        r.getWorldQuaternion(_q);
        h.strahlDreh = (h.strahlDreh ?? new Q()).copy(_q);
        h.richt.set(0, 0, -1).applyQuaternion(_q);
        if (!h.hand) g.getWorldPosition(h.ort);
        g.getWorldQuaternion(_q);
        h._alt.push([h.ort.clone().sub(welt.player.position), _q.clone(), dt]);
        if (h._alt.length > 6) h._alt.shift();
        let s = 0;
        for (const a of h._alt.slice(1)) s += a[2];
        if (s > 0) {
          h.schwung.copy(h._alt.at(-1)[0]).sub(h._alt[0][0]).divideScalar(s);
          _d.copy(h._alt.at(-1)[1]).multiply(_q.clone().copy(h._alt[0][1]).invert());
          const w = 2 * Math.acos(Math.min(1, Math.abs(_d.w))),
            sn = Math.sign(_d.w) || 1;
          h.drehschwung.set(_d.x, _d.y, _d.z).multiplyScalar(sn);
          if (h.drehschwung.lengthSq() > 1e-8) h.drehschwung.setLength(w / s).clampLength(0, 18);
        }
        h.dreh.copy(h._alt.at(-1)[1]);
        const druck = gp ? gp.getSelecting() : xr.getSelectState(h.seite).active,
          greif = false; // the side button stays unused on purpose: fingers rest on it with 50 to 80 % pressure (measured in an earlier room)
        if (!war) {
          h.druck = druck;
          h.greift = greif;
        }
        h.start = druck && !h.druck;
        h.ende = !druck && h.druck;
        h.druck = druck;
        h.greifStart = greif && !h.greift;
        h.greifEnde = !greif && h.greift;
        h.greift = greif;
        // the same button for whoever wants a real grip (the points of the map): taken at 93 %, let go below 86 %, so a resting finger (up to 80 %) never takes anything
        {
          const k = h.hand ? 0 : (gp.getButtonValue('xr-standard-squeeze') ?? 0),
            f = !!war && k > (h.fasst ? 0.86 : 0.93);
          h.fasstStart = f && !h.fasst;
          h.fasstEnde = !f && !!h.fasst;
          h.fasst = f;
        }
        h.stick = h.hand ? null : (gp.getAxesValues('xr-standard-thumbstick') ?? null);
        const A = h.seite === 'right' ? 'a-button' : 'x-button',
          B = h.seite === 'right' ? 'b-button' : 'y-button';
        h.fliegt = !h.hand && !!gp.getButtonPressed(A);
        h.sinkt = !h.hand && !!gp.getButtonPressed(B);
        if (!h.sinkt) h.keinSinken = false;
        h.stickKlick = !h.hand && !!gp.getButtonDown('xr-standard-thumbstick');
        h.spitze.copy(h.ort).addScaledVector(h.richt, 0.42);
      }
      const m = z.maus;
      m.start = m.ende = false;
      m.da = !imVR;
      if (m.da) {
        strahl.setFromCamera(maus, welt.camera);
        m.ort.copy(strahl.ray.origin);
        m.richt.copy(strahl.ray.direction);
        m.dreh.copy(welt.camera.quaternion);
        m.start = maus.unten && !m.druck;
        m.ende = !maus.unten && m.druck;
        m.druck = maus.unten;
        const alt = m.spitze.clone();
        m.spitze.copy(m.ort).addScaledVector(m.richt, 1.7);
        m.schwung.copy(m.spitze).sub(alt).divideScalar(Math.max(dt, 0.005)).clampLength(0, 12);
      }
    },
  };
}
