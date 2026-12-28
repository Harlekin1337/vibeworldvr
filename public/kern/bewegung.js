// How the visitor moves: walking, turning, jumping by arc, flying. No comfort brakes, he does not get motion sick.
import { THREE } from '../vendor/iwsdk.js';
import { boden } from './gelaende.js';
import { geteilt, AUSGABE } from './luft.js';
const V = THREE.Vector3,
  _v = new V(),
  _w = new V(),
  _q = new THREE.Quaternion(),
  Y = new V(0, 1, 0),
  tot = (x, r = 0.16) => (Math.abs(x) < r ? 0 : (x - Math.sign(x) * r) / (1 - r)),
  GRENZE = 150;
export function baueBewegung(welt, szene, klang) {
  const rig = welt.player,
    v = new V();
  let flug = false,
    fall = 0,
    bogen = null,
    gezogen = null,
    tempo = 0;
  // the arc of light for jumping, and the ring where it lands
  const N = 40,
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  g.setAttribute(
    't',
    new THREE.BufferAttribute(
      new Float32Array(N).map((_, i) => i / N),
      1,
    ),
  );
  const linie = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      uniforms: { zeit: geteilt.zeit, pix: geteilt.pix },
      vertexShader:
        'attribute float t; uniform float zeit,pix; varying float h; void main(){ vec4 e=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*e; h=.35+.65*pow(max(0.,.5+.5*sin(t*30.-zeit*9.)),3.); gl_PointSize=clamp(.030*projectionMatrix[1][1]*pix/max(-e.z,.05),2.,30.); }',
      fragmentShader: `varying float h; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(vec3(1.,.72,.38)*exp(-d*20.)*h,1.); ${AUSGABE} }`,
    }),
  );
  linie.frustumCulled = false;
  linie.renderOrder = 8;
  linie.visible = false;
  szene.add(linie);
  const ring = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      uniforms: { zeit: geteilt.zeit },
      vertexShader: 'varying vec2 u; void main(){ u=(uv-.5)*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform float zeit; void main(){ float r=length(u), a=atan(u.y,u.x); float k1=(r-.72)/.035, k2=(r-.52-.05*sin(zeit*3.))/.02, k=exp(-k1*k1)+.6*exp(-k2*k2)*step(.2,sin(a*8.+zeit*2.))+.25*exp(-r*r*9.); gl_FragColor=vec4(vec3(1.,.70,.36)*k,1.); ${AUSGABE} }`,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 8;
  ring.visible = false;
  szene.add(ring);
  const kopf = new V(),
    um = (a) => {
      const k = welt.camera.getWorldPosition(_w);
      rig.position.sub(k);
      rig.position.applyAxisAngle(Y, a);
      rig.position.add(k);
      rig.quaternion.premultiply(_q.setFromAxisAngle(Y, a));
    };
  const taste = (c) => welt.input.keyboard?.getKeyPressed?.(c),
    tasten = new Set();
  addEventListener('keydown', (e) => tasten.add(e.code));
  addEventListener('keyup', (e) => tasten.delete(e.code));
  addEventListener('blur', () => tasten.clear());
  let gier = 0,
    nick = 0,
    maus = false;
  const c = welt.renderer.domElement;
  const api = {
    rig,
    kopf,
    v,
    get flug() {
      return flug;
    },
    set flug(x) {
      flug = x;
    },
    sperre: { left: false, right: false },
    schaue(a, b) {
      gier = a;
      nick = b;
    },
    zieh(dx, dy) {
      gier += dx;
      nick = Math.max(-1.5, Math.min(1.5, nick + dy));
    },
    bild(dt, zeiger, imVR) {
      const kam = welt.camera;
      kam.getWorldPosition(kopf);
      let vor = 0,
        seit = 0,
        dreh = 0,
        hoch = 0;
      const p = rig.position;
      if (imVR) {
        const L = zeiger.left,
          R = zeiger.right,
          a = !api.sperre.left && L?.stick,
          b = !api.sperre.right && R?.stick;
        if (a) {
          seit = tot(a.x);
          vor = -tot(a.y);
        }
        if (b) {
          if (!bogen) dreh = -tot(b.x, 0.25);
          if (b.y < -0.72 && Math.abs(b.x) < 0.6 && !bogen) bogen = new V();
        }
        if (dreh) um(dreh * dt * 2.6);
        // hold A (or X): fly where the hand points
        for (const h of [R, L])
          if (h?.fliegt && !api.sperre[h.seite]) {
            flug = true;
            v.lerp(_v.copy(h.richt).multiplyScalar(4 + 9 * Math.min(1, (h.flugZeit += dt) / 2.2)), 1 - Math.exp(-dt * 2.6));
            hoch = 1;
          } else if (h) h.flugZeit = 0;
        for (const h of [R, L])
          if (h?.sinkt && flug && !h.haelt && !h.keinSinken) {
            v.y += (-4.5 - v.y) * (1 - Math.exp(-dt * 3));
            hoch = 1;
          }
        // bare hands: a pinch into empty air takes hold of it, and pulling moves the visitor
        for (const h of [L, R])
          if (h?.zieht) {
            if (gezogen !== h) {
              gezogen = h;
              h.zugOrt = h.ort.clone().sub(p);
            }
            _v.copy(h.ort).sub(p);
            const weg = _v.clone().sub(h.zugOrt);
            h.zugOrt.copy(_v);
            v.copy(weg)
              .multiplyScalar(-7 / Math.max(dt, 0.005))
              .clampLength(0, 14);
            hoch = 1;
            if (v.y > 0.5) flug = true;
          } else if (gezogen === h) gezogen = null;
        if (bogen && !(R?.da && b)) {
          bogen = null;
          linie.visible = ring.visible = false;
        }
        if (bogen) {
          // the arc
          _v.copy(R.richt).multiplyScalar(11);
          const o = R.ort.clone(),
            pos = g.attributes.position;
          let da = false;
          for (let i = 0; i < N; i++) {
            pos.setXYZ(i, o.x, o.y, o.z);
            if (!da) {
              o.addScaledVector(_v, 0.055);
              _v.y -= 9.81 * 0.055;
              if (o.y < boden(o.x, o.z)) {
                o.y = boden(o.x, o.z);
                da = true;
              }
            }
          }
          pos.needsUpdate = true;
          linie.visible = true;
          ring.visible = da;
          ring.position.copy(o).y += 0.03;
          bogen.copy(o);
          if (!b || b.y > -0.3) {
            if (da && Math.hypot(o.x, o.z) < GRENZE) {
              p.x += o.x - kopf.x;
              p.z += o.z - kopf.z;
              p.y = o.y;
              flug = false;
              v.set(0, 0, 0);
              klang?.sprung?.();
            }
            bogen = null;
            linie.visible = ring.visible = false;
          }
        }
      } else {
        // at the screen: mouse and WASD
        if (bogen) {
          bogen = null;
          linie.visible = ring.visible = false;
        }
        gezogen = null;
        rig.quaternion.identity();
        kam.rotation.set(nick, gier, 0, 'YXZ');
        if (kam.position.y < 0.5) kam.position.set(0, 1.7, 0);
        const k = (c) => (tasten.has(c) ? 1 : 0);
        vor = k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown');
        seit = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft');
        if (api.still) vor = seit = 0;
        /* a world in which these keys steer something else */ const f = api.still ? 0 : k('Space') - k('KeyC');
        if (f > 0) flug = true;
        if (f && flug) {
          v.y += (f * 5 - v.y) * (1 - Math.exp(-dt * 4));
          hoch = 1;
        }
        if (k('ShiftLeft')) vor *= 2.4;
      }
      kam.getWorldQuaternion(_q);
      if (!flug) {
        _w.set(0, 0, -1).applyQuaternion(_q);
        if (Math.abs(_w.y) > 0.95) _w.set(0, _w.y > 0 ? -1 : 1, 0).applyQuaternion(_q);
        _q.setFromAxisAngle(Y, Math.atan2(-_w.x, -_w.z));
      }
      _v.set(seit, 0, -vor).applyQuaternion(_q);
      const soll = flug ? 7 : 2.7;
      _v.multiplyScalar(soll);
      const da = seit || vor;
      if (!(hoch && !da)) {
        v.x += (_v.x - v.x) * (1 - Math.exp(-dt * (flug && !da ? 1.1 : 9)));
        v.z += (_v.z - v.z) * (1 - Math.exp(-dt * (flug && !da ? 1.1 : 9)));
        if (flug && !hoch) v.y += (_v.y - v.y) * (1 - Math.exp(-dt * (da ? 5 : 1.6)));
      }
      p.addScaledVector(v, dt);
      const r = Math.hypot(p.x, p.z + 20);
      if (r > GRENZE) {
        p.x *= GRENZE / r;
        p.z = ((p.z + 20) * GRENZE) / r - 20;
      }
      kam.getWorldPosition(kopf);
      const b = boden(p.x + (kopf.x - p.x), p.z + (kopf.z - p.z));
      if (flug) {
        if (p.y <= b + 0.01 && v.y <= 0) {
          p.y = b;
          flug = false;
          v.y = 0;
        }
      } else {
        v.y = 0;
        if (p.y - b > 0.6) {
          fall += dt * 6;
          p.y = Math.max(b, p.y - fall * dt);
        } else {
          fall = 0;
          p.y += (b - p.y) * (1 - Math.exp(-dt * 11));
        }
      }
      if (p.y < b) p.y = b;
      tempo = v.length();
      rig.updateMatrixWorld(true);
      kam.getWorldPosition(kopf);
    },
  };
  return api;
}
