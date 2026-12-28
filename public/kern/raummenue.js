// The menu of the room: what can be done in the room he stands in, and nothing else. It belongs to the wrist without the watch, so the general things and the things of this place are never in the same hand.
// It is there only while he holds the back of that wrist towards the eyes, like a wristwatch, and the other hand chooses: its tip rests on a line, or its ray points at one and the trigger takes it.
// It must never come up while this hand points or takes hold. So all of this has to be true for a moment: the back of the wrist faces the eyes, he looks at it, the hand is calm, its trigger has rested, and
// the forearm lies across the body or is raised. A hand that points somewhere he looks, and one that rests in the lap, point forward. As soon as this hand presses anything, the menu is gone.
//   m.bild(dt, { kamera, gast, blick, vr, hand, tipper, puls, ruht, titel, zeilen: [{ id, name, an, tu }] })      hand: wears the menu, tipper: the other one, ruht: nothing may open now, leer: what stands there when nothing can be chosen
//   m.offen      m.nimmt  the other hand is busy with the menu, the room must not hear it      m.echt  real joints of bare hands, like in uhr.js
import { THREE } from '../vendor/iwsdk.js';
import { AUSGABE } from './luft.js';
import { SEITE as UHRSEITE } from './uhr.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  SCHRIFT = '"Segoe UI", system-ui, sans-serif';
export const SEITE = UHRSEITE === 'left' ? 'right' : 'left',
  HOECHSTENS = 8;
// set without a real hand, meant to be tuned: cosines of the angles, metres, seconds
export const MASS = {
  zeigt: 0.72,
  zeigtBleibt: 0.45,
  schaut: 0.9,
  schautBleibt: 0.78,
  quer: 0.42,
  vor: 0.72,
  vorBleibt: 0.9,
  weit: 0.72,
  tempo: 0.35,
  ruhe: 0.5,
  dauer: 0.28,
  weg: 0.35,
  tipp: 0.18,
  nah: 0.028,
};
const AUSSEN = SEITE === 'left' ? -1 : 1,
  GELENK = new V(0.04 * AUSSEN, 0.085, 0.012),
  B = 0.25,
  ZEILE = 0.034,
  KOPF = 0.034,
  RAND = 0.01,
  D = 3400,
  W = Math.round(B * D),
  H = Math.round((KOPF + HOECHSTENS * ZEILE + 2 * RAND) * D);

export function baueRaummenue(welt, szene) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const s = c.getContext('2d'),
    bild = new THREE.CanvasTexture(c);
  bild.colorSpace = THREE.SRGBColorSpace;
  bild.anisotropy = 8;
  bild.generateMipmaps = true;
  bild.minFilter = THREE.LinearMipmapLinearFilter;
  // words on a breath of dark mist, no plate. The line that is meant glows, and what is switched on keeps a warm point
  const u = { t: { value: bild }, da: { value: 0 }, hoch: { value: 0.5 }, wahl: { value: new THREE.Vector3(0, 0, 0) } },
    m = new THREE.Mesh(
      new THREE.PlaneGeometry(B, H / D),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        uniforms: u,
        vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float da,hoch; uniform vec3 wahl; void main(){ vec4 b=texture2D(t,u); vec2 q=vec2((u.x-.5)*2.,(u.y-hoch*.5)/max(hoch*.5,.05)); float dunst=.90*smoothstep(1.,.90,abs(q.x))*smoothstep(1.,1.-.05/max(hoch,.1),abs(q.y)); float an=wahl.z*smoothstep(wahl.y,wahl.y*.8,abs(u.y-wahl.x))*smoothstep(.99,.90,abs(q.x)); vec3 f=mix(vec3(.006,.007,.018),vec3(.20,.105,.035),an*(1.-.55*u.x)); gl_FragColor=vec4(mix(f,b.rgb/max(b.a,.001),b.a),max(b.a,dunst)*da); ${AUSGABE} }`,
      }),
    );
  m.renderOrder = 93;
  m.frustumCulled = false;
  m.visible = false;
  m.raycast = () => {};
  szene.add(m);
  let steht = '',
    zahl = 0;
  const passt = (t, breit, px, dick) => {
    do s.font = `${dick} ${px}px ${SCHRIFT}`;
    while (s.measureText(t).width > breit && --px > 40);
    while (t.length > 2 && s.measureText(t).width > breit) t = t.slice(0, -2).trimEnd() + '…';
    return t;
  };
  // from the bottom up, so the list begins right above the wrist whatever its length
  const schreibe = (titel, l, leer) => {
    const j = JSON.stringify([titel, leer, l.map((z) => [z.name, z.an])]);
    if (j === steht) return;
    steht = j;
    zahl = l.length || 1;
    s.clearRect(0, 0, W, H);
    s.textBaseline = 'middle';
    s.textAlign = 'left';
    const y0 = H - (RAND + zahl * ZEILE) * D;
    s.fillStyle = '#ffcf9a';
    s.fillText(passt(titel, W - 110, 62, 600), 60, y0 - KOPF * D * 0.46);
    if (!l.length) {
      s.fillStyle = '#d9d5e6';
      s.fillText(passt(leer, W - 110, 56, 500), 60, y0 + ZEILE * D * 0.5);
    }
    l.forEach((z, i) => {
      const y = y0 + (i + 0.5) * ZEILE * D;
      s.beginPath();
      s.arc(86, y, z.an ? 15 : 9, 0, 7);
      s.fillStyle = z.an ? '#ffb45e' : '#a9b4ff';
      s.fill();
      s.fillStyle = '#fff6e8';
      s.fillText(passt(z.name, W - 190, 72, 600), 136, y + 3);
    });
    u.hoch.value = ((KOPF + zahl * ZEILE + 2 * RAND) * D) / H;
    bild.needsUpdate = true;
  };
  const mitte = new V(),
    hin = new V(),
    aussen = new V(),
    vorn = new V(),
    rechts = new V(),
    ort = new V(),
    platz = new V(),
    finger = new V(),
    _o = new V(),
    _r = new V(),
    OBEN = new V(0, 1, 0),
    dreh = new THREE.Quaternion(),
    dq = new THREE.Quaternion(),
    M = new THREE.Matrix4();
  let offen = false,
    gut = 0,
    schlecht = 0,
    geruht = 0,
    nimmt = false,
    war = -1,
    weilt = 0,
    getippt = false,
    wartet = 0,
    alter = 0;
  const zuMachen = () => {
    offen = false;
    gut = schlecht = alter = 0;
    nimmt = false;
    war = -1;
    weilt = 0;
    getippt = false;
  };
  return {
    m,
    u,
    MASS,
    seite: SEITE,
    echt: { gelenk: null, finger: null },
    get offen() {
      return offen;
    },
    get nimmt() {
      return nimmt;
    },
    get zahl() {
      return zahl;
    },
    // where a line stands, for tests and for pointing at it
    ort(i, v = new V()) {
      return v.set(0, -H / D / 2 + RAND + (zahl - i - 0.5) * ZEILE, 0).applyMatrix4(m.matrixWorld);
    },
    zu: zuMachen,
    bild(dt, { kamera, gast, blick, vr, hand, tipper, puls, ruht = false, titel = '', zeilen = [], leer = '' }) {
      const l = zeilen.slice(0, HOECHSTENS),
        da = vr && hand.da && (l.length > 0 || !!leer);
      geruht = !hand.da || hand.druck || hand.greift || hand.fasst || hand.haelt || hand.schafft ? 0 : geruht + dt;
      if (!da || ruht || (offen && geruht === 0)) {
        if (offen) zuMachen();
        gut = 0;
        nimmt = false;
      }
      if (da) {
        const g = welt.player.gripSpaces[SEITE],
          e = this.echt.gelenk;
        if (e) {
          aussen.copy(e.aussen);
          vorn.copy(e.arm).negate();
          mitte.copy(e.ort).addScaledVector(aussen, 0.028).addScaledVector(e.arm, 0.02);
        } else {
          g.getWorldPosition(ort);
          g.getWorldQuaternion(dreh);
          aussen.set(AUSSEN, 0, 0).applyQuaternion(dreh);
          mitte.copy(GELENK).applyQuaternion(dreh).add(ort);
          vorn.copy(hand.richt);
        }
        hin.subVectors(gast, mitte);
        const weit = hin.length();
        hin.divideScalar(Math.max(weit, 0.01));
        rechts.set(1, 0, 0).applyQuaternion(kamera.getWorldQuaternion(dq));
        const zeigt = aussen.dot(hin),
          schaut = -blick.dot(hin),
          quer = vorn.dot(rechts) * -AUSSEN,
          vor = vorn.dot(blick);
        if (!offen) {
          gut =
            !ruht &&
            zeigt > MASS.zeigt &&
            schaut > MASS.schaut &&
            quer > MASS.quer &&
            vor < MASS.vor &&
            weit < MASS.weit &&
            (!e || vorn.y < 0.5) /* a flat hand held up means stop */ &&
            hand.schwung.length() < MASS.tempo &&
            geruht > MASS.ruhe
              ? gut + dt
              : 0;
          if (gut > MASS.dauer) {
            offen = true;
            alter = schlecht = 0;
            platz.set(0, 0, 0);
            puls(hand, 0.2, 25);
          }
        } else {
          schlecht =
            zeigt > MASS.zeigtBleibt && schaut > MASS.schautBleibt && vor < MASS.vorBleibt && weit < MASS.weit + 0.15 ? 0 : schlecht + dt;
          if (schlecht > MASS.weg) zuMachen();
        }
      }
      u.da.value = zu(u.da.value, offen ? 1 : 0, dt, offen ? 10 : 14);
      m.visible = u.da.value > 0.01;
      u.wahl.value.z = zu(u.wahl.value.z, war >= 0 ? 1 : 0, dt, 16);
      if (!m.visible || !offen) return;
      alter += dt;
      schreibe(titel, l, leer);
      // it stands upright above the wrist and faces the eyes, and does not shiver along with the hand
      const gross = klemm(hin.subVectors(gast, mitte).length() / 0.48, 0.78, 1.3),
        ab = H / D / 2;
      ort.copy(mitte).addScaledVector(hin.normalize(), 0.02);
      ort.y += 0.045 * gross;
      if (platz.lengthSq() === 0 || platz.distanceTo(ort) > 0.25) platz.copy(ort);
      else platz.lerp(ort, 1 - Math.exp(-dt * 11));
      _o.subVectors(gast, platz);
      _o.y -= ab * u.hoch.value;
      m.quaternion.setFromRotationMatrix(M.lookAt(_o.normalize(), _r.set(0, 0, 0), OBEN));
      m.scale.setScalar(gross);
      m.position
        .set(0, ab * gross, 0)
        .applyQuaternion(m.quaternion)
        .add(platz);
      m.updateMatrixWorld(true);
      // the other hand
      let wahl = -1,
        beruehrt = false;
      const frei = tipper?.da && !tipper.haelt && !tipper.schafft;
      nimmt = false;
      if (frei) {
        M.copy(m.matrixWorld).invert();
        const zeile = (x, y) => {
          const i = zahl - 1 - Math.floor((y + ab - RAND) / ZEILE);
          return Math.abs(x) < B / 2 && i >= 0 && i < l.length ? i : -1;
        };
        if (this.echt.finger) finger.copy(this.echt.finger);
        else finger.copy(tipper.ort).addScaledVector(tipper.richt, 0.05);
        _o.copy(finger).applyMatrix4(M);
        const nah = Math.abs(_o.z) * gross < MASS.nah ? zeile(_o.x, _o.y) : -1;
        if (nah >= 0) {
          wahl = nah;
          beruehrt = true;
        } else {
          _o.copy(tipper.ort).applyMatrix4(M);
          _r.copy(tipper.richt).transformDirection(M);
          const t = Math.abs(_r.z) < 1e-4 ? -1 : -_o.z / _r.z;
          if (t > 0 && t * gross < 1) {
            const x = _o.x + _r.x * t,
              y = _o.y + _r.y * t;
            wahl = zeile(x, y);
            nimmt = Math.abs(x) < B / 2 + 0.04 && y > -ab - 0.04 && y < -ab + u.hoch.value * 2 * ab + 0.04;
          }
        }
        nimmt ||= wahl >= 0 || finger.distanceTo(m.position) < 0.2;
      }
      wartet = Math.max(0, wartet - dt);
      if (wahl >= 0) {
        u.wahl.value.x = zu(
          u.wahl.value.z < 0.05 ? ((RAND + (zahl - wahl - 0.5) * ZEILE) * D) / H : u.wahl.value.x,
          ((RAND + (zahl - wahl - 0.5) * ZEILE) * D) / H,
          dt,
          26,
        );
        u.wahl.value.y = ((ZEILE * D) / H) * 0.5;
        if (wahl !== war) puls(tipper, 0.12, 15);
      }
      weilt = beruehrt && wahl === war ? weilt + dt : 0;
      if (!beruehrt) getippt = false; // passing over a line means nothing, resting on it does, and once only
      if (wahl >= 0 && wartet === 0 && alter > 0.25 && (tipper.start || (weilt > MASS.tipp && !getippt))) {
        wartet = 0.5;
        getippt = beruehrt;
        puls(tipper, 0.45, 35);
        l[wahl].tu();
      }
      war = wahl;
    },
    raus() {
      szene.remove(m);
      m.geometry.dispose();
      m.material.dispose();
      bild.dispose();
    },
  };
}
