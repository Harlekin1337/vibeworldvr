// What the core shows: the pause, the table of the controls, the few words at the hands on arriving, the light on the ground. Loose words, no plates, like everywhere in the room.
import { THREE } from '../vendor/iwsdk.js';
import { AUSGABE } from './luft.js';
import { worte } from './lichtkugel.js';
const V = THREE.Vector3,
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  SCHRIFT = '"Segoe UI", system-ui, sans-serif',
  WARM = '#fff6ea',
  LEISE = '#d9d5e6',
  GOLD = '#ffcf9a';
const WEIT = 1.25,
  HOCH = 0.115,
  BREIT = 0.92,
  TB = 1.36,
  TH = 0.92,
  TD = 760;
export function baueKernbild(szene) {
  const dinge = [],
    oben = (m, r) => {
      m.renderOrder = r;
      m.frustumCulled = false;
      m.raycast = () => {};
      m.visible = false;
      dinge.push(m);
      return m;
    };
  const nacht = oben(
    new THREE.Mesh(
      new THREE.SphereGeometry(3, 24, 16),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        side: THREE.BackSide,
        uniforms: { da: { value: 0 }, dicht: { value: 0.72 } },
        vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'uniform float da,dicht; void main(){ gl_FragColor=vec4(.004,.004,.010,dicht*da); }',
      }),
    ),
    94,
  );
  szene.add(nacht);
  const wort = (b, h, d) => {
    const w = worte(szene, b, h, d);
    oben(w.m, 96);
    return w;
  };
  const kopf = wort(1.5, 0.17, 760),
    punkte = Array.from({ length: 4 }, () => ({ w: wort(BREIT, HOCH, 820), nah: 0, steht: '' })),
    hand = [wort(0.36, 0.25, 1500), wort(0.36, 0.25, 1500)],
    bodenWort = wort(0.9, 0.1, 700);
  let kopfSteht = '',
    tafelSteht = '',
    bodenSteht = '';
  const handSteht = ['', ''];
  // in the white room the few words stand in dark ink, without the dark breath behind them
  for (const w of [...hand, bodenWort]) {
    w.u.tinte = { value: 0 };
    w.m.material.fragmentShader = w.m.material.fragmentShader
      .replace('uniform float da,hell;', 'uniform float da,hell,tinte;')
      .replace('gl_FragColor=vec4(mix(', 'gl_FragColor=tinte>.5?vec4(vec3(.03,.034,.06),k.a*da):vec4(mix(');
  }
  // the table has two columns, so it draws itself; the soft dark breath behind the words comes from the same program
  const tafel = wort(TB, TH, TD),
    tc = tafel.u.t.value.image,
    g = tc.getContext('2d');
  const male = (t) => {
    const j = JSON.stringify(t);
    if (j === tafelSteht) return;
    tafelSteht = j;
    g.clearRect(0, 0, tc.width, tc.height);
    g.textBaseline = 'middle';
    const gruppen = [
        [t.worte[0], t.hier],
        [t.worte[1], t.gehen],
        [t.worte[2], t.immer],
      ].filter((x) => x[1].length),
      n = gruppen.reduce((s, x) => s + x[1].length, 0),
      h = Math.min(46, (tc.height - 20) / (n + gruppen.length * 1.25)),
      px = Math.round(h * 0.7),
      m = tc.width * 0.47;
    const passt = (s, b) => {
      let f = px;
      do g.font = `${g.dick} ${f}px ${SCHRIFT}`;
      while (g.measureText(s).width > b && --f > 14);
    };
    let y = 10;
    for (const [name, zeilen] of gruppen) {
      y += h * 0.25;
      g.dick = 600;
      passt(name, m);
      g.textAlign = 'right';
      g.fillStyle = GOLD;
      g.fillText(name, m - 14, y + h / 2);
      y += h;
      for (const [was, wie] of zeilen) {
        g.dick = 600;
        g.textAlign = 'right';
        g.fillStyle = WARM;
        passt(was, m - 20);
        g.fillText(was, m - 14, y + h / 2);
        g.dick = 400;
        g.textAlign = 'left';
        g.fillStyle = LEISE;
        passt(wie, tc.width - m - 24);
        g.fillText(wie, m + 14, y + h / 2);
        y += h;
      }
    }
    tafel.u.t.value.needsUpdate = true;
  };
  // a ring that closes: the stick held in, the look that rests
  const ringStoff = () =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      uniforms: { auf: { value: 0 }, da: { value: 0 } },
      vertexShader: 'varying vec2 u; void main(){ u=(uv-.5)*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform float auf,da; void main(){ float r=length(u), w=fract(atan(u.x,u.y)/6.28318+1.), k=(r-.78)/.06; float s=exp(-k*k)*(.22+.9*(1.-smoothstep(auf-.01,auf+.01,w)))+.7*exp(-r*r*26.); gl_FragColor=vec4(vec3(1.,.74,.44)*s*da*smoothstep(1.,.93,r),1.); ${AUSGABE} }`,
    });
  const form = new THREE.PlaneGeometry(1, 1),
    ringe = [0, 1, 2, 3].map(() => {
      const m = oben(new THREE.Mesh(form, ringStoff()), 97);
      szene.add(m);
      return m;
    }),
    [rL, rR, rBoden, rBlick] = ringe;
  const wurzel = new THREE.Object3D(),
    kehr = new THREE.Matrix4(),
    _o = new V(),
    _r = new V(),
    _v = new V(),
    _q = new THREE.Quaternion(),
    bodenOrt = new V();
  let da = 0,
    tafelDa = 0,
    abseits = 0,
    n = 0,
    hatBoden = false,
    handDa = 0;
  const yVon = (i) => (tafelDa > 0.5 ? -0.62 : 0.1) - i * 0.135;
  return {
    bodenOrt,
    wurzel,
    dinge,
    stelle(gast, blick) {
      _v.set(blick.x, 0, blick.z);
      if (_v.lengthSq() < 0.01) _v.set(0, 0, -1);
      _v.normalize();
      wurzel.position.copy(gast).addScaledVector(_v, WEIT);
      wurzel.position.y = gast.y - 0.04;
      wurzel.rotation.set(0, Math.atan2(-_v.x, -_v.z), 0);
      wurzel.updateMatrixWorld(true);
      abseits = 0;
    },
    // the pause can never be lost: whoever turns or moves away from it for a moment has it in front again
    halte(gast, blick, dt) {
      _v.subVectors(wurzel.position, gast);
      const weit = _v.length();
      abseits = weit > 2.2 || weit < 0.5 || _v.normalize().dot(blick) < 0.45 ? abseits + dt : 0;
      if (abseits > 0.8) this.stelle(gast, blick);
    },
    triff(ort, richt, zahl) {
      kehr.copy(wurzel.matrixWorld).invert();
      _o.copy(ort).applyMatrix4(kehr);
      _r.copy(richt).transformDirection(kehr);
      if (Math.abs(_r.z) < 1e-4) return null;
      const t = -_o.z / _r.z;
      if (t < 0.02) return null;
      const x = _o.x + _r.x * t,
        y = _o.y + _r.y * t;
      if (Math.abs(x) > BREIT / 2) return null;
      for (let i = 0; i < zahl; i++) if (Math.abs(y - yVon(i)) < 0.0675) return { nr: i, weit: t };
      return null;
    },
    boden(gast, blick, y) {
      if (hatBoden && Math.hypot(bodenOrt.x - gast.x, bodenOrt.z - gast.z) < 2.2) return;
      hatBoden = true;
      _v.set(blick.x, 0, blick.z).normalize();
      bodenOrt.set(gast.x + _v.x * 1.25, y + 0.03, gast.z + _v.z * 1.25);
    },
    bild(dt, { offen, hell, gast, blick, titel, unter, namen, wahl, fuellt, tafel: t, kurz, boden, ring }) {
      da = zu(da, offen ? 1 : 0, dt, offen ? 10 : 12);
      if (da < 0.004) da = 0;
      nacht.visible = da > 0.01;
      nacht.position.copy(gast);
      nacht.material.uniforms.da.value = da;
      if (offen) nacht.material.uniforms.dicht.value = hell ? 0.9 : 0.72;
      /* the white room needs more dusk before light words can be read */ tafelDa = t ? 1 : 0;
      n = namen.length;
      const setz = (w, x, y, z = 0) => {
        w.m.position.set(x, y, z).applyMatrix4(wurzel.matrixWorld);
        w.m.quaternion.copy(wurzel.quaternion);
      };
      if (offen && titel + unter !== kopfSteht) {
        kopfSteht = titel + unter;
        kopf.schreibe([
          { text: titel, px: 58, dick: 600, farbe: WARM },
          { text: unter, px: 34, dick: 400, farbe: LEISE, luft: 4 },
        ]);
      }
      kopf.m.visible = da > 0.01;
      kopf.u.da.value = da;
      setz(kopf, 0, t ? 0.56 : 0.3);
      punkte.forEach((p, i) => {
        const w = p.w;
        if (offen && namen[i] && namen[i] !== p.steht) {
          p.steht = namen[i];
          w.schreibe([{ text: namen[i], px: 56, dick: 600, farbe: WARM }]);
        }
        p.nah = zu(p.nah, wahl === i ? 1 : 0, dt, 14);
        const da_ = offen ? (namen[i] ? 1 : 0) : i < 4 && w.m.visible ? 1 : 0;
        w.u.da.value = da * da_ * (0.62 + 0.38 * p.nah);
        w.u.hell.value = p.nah;
        w.m.visible = w.u.da.value > 0.01;
        if (offen) setz(w, 0, yVon(i), 0.05 * p.nah);
        w.m.scale.setScalar(1 + 0.1 * p.nah);
      });
      if (t) male(t);
      tafel.u.da.value = t ? da : 0;
      tafel.m.visible = !!t && da > 0.01;
      setz(tafel, 0, -0.02);
      // the words at the hands: what the left one does beside the left one, the rest beside the right one; at the screen below the middle
      handDa = zu(handDa, kurz ? kurz.haelt : 0, dt, 5);
      hand.forEach((w, i) => {
        if (!kurz) {
          w.u.da.value = Math.min(w.u.da.value, handDa);
          w.m.visible = w.u.da.value > 0.01;
          return;
        }
        w.u.tinte.value = kurz.hell ? 1 : 0;
        const s = i ? kurz.R : kurz.L,
          h = Math.ceil(kurz.zeilen.length / 2),
          z_ = !kurz.vr
            ? i
              ? []
              : kurz.zeilen
            : !kurz.L.da
              ? i
                ? kurz.zeilen
                : []
              : !kurz.R.da
                ? i
                  ? []
                  : kurz.zeilen
                : i
                  ? kurz.zeilen.slice(0, h)
                  : kurz.zeilen.slice(h),
          j = JSON.stringify(z_),
          wo = !kurz.vr || s.da;
        if (z_.length && j !== handSteht[i]) {
          handSteht[i] = j;
          w.schreibe(
            kurz.vr
              ? z_.flatMap(([a, b]) => [
                  { text: a, px: 40, dick: 600, farbe: WARM, luft: 10 },
                  { text: b, px: 33, dick: 400, farbe: LEISE, zeilen: 2 },
                ])
              : z_.map(([a, b]) => ({ text: a + ': ' + b, px: 30, dick: 500, farbe: WARM, luft: 6, zeilen: 2 })),
          );
        }
        w.u.da.value = z_.length && wo ? handDa : 0;
        w.m.visible = w.u.da.value > 0.01;
        if (!w.m.visible) return;
        if (kurz.vr) {
          w.m.position.copy(s.ort);
          w.m.position.y += 0.11;
          _v.set(-blick.z, 0, blick.x).normalize();
          w.m.position.addScaledVector(_v, i ? -0.045 : 0.045);
          _v.subVectors(gast, w.m.position);
          w.m.scale.setScalar(klemm(_v.length() / 0.5, 0.7, 1.6) * 0.5);
        } else {
          /* on the screen in the lower left corner: in the middle stand the words of the door or of the companion */ const k = kurz.kamera,
            hoch = Math.tan((k.fov * Math.PI) / 360) * 1.2,
            quer = hoch * k.aspect;
          w.m.position
            .set(-Math.max(0, quer - 0.29), -hoch * (kurz.halle ? 0.8 : 0.55), -1.2)
            .applyQuaternion(k.getWorldQuaternion(_q))
            .add(gast);
          w.m.scale.setScalar(1.5);
          w.m.quaternion.copy(_q);
          return;
        }
        w.m.lookAt(gast);
      });
      const ringSetz = (r, an, auf, gross) => {
        const u = r.material.uniforms;
        u.da.value = zu(u.da.value, an ? 1 : 0, dt, 12);
        u.auf.value = auf;
        r.visible = u.da.value > 0.01;
        r.scale.setScalar(gross);
      };
      ring.forEach(({ h, auf }, i) => {
        const r = [rL, rR][i];
        ringSetz(r, auf > 0, auf, 0.11);
        if (r.visible) {
          r.position.copy(h.ort);
          r.position.y += 0.05;
          r.lookAt(gast);
        }
      });
      if (!boden) hatBoden = false;
      ringSetz(rBoden, !!boden, boden?.auf ?? 0, 0.34);
      if (rBoden.visible) {
        rBoden.position.copy(bodenOrt);
        rBoden.lookAt(gast);
      }
      if (boden && boden.text !== bodenSteht) {
        bodenSteht = boden.text;
        bodenWort.schreibe([{ text: boden.text, px: 46, dick: 500, farbe: WARM }]);
      }
      if (boden) bodenWort.u.tinte.value = boden.hell ? 1 : 0;
      bodenWort.u.da.value = rBoden.material.uniforms.da.value * 0.9;
      bodenWort.m.visible = rBoden.visible;
      if (rBoden.visible) {
        bodenWort.m.position.copy(bodenOrt);
        bodenWort.m.position.y += 0.26;
        bodenWort.m.lookAt(gast);
      }
      ringSetz(rBlick, offen && fuellt > 0, fuellt, 0.07);
      if (rBlick.visible && wahl !== null) {
        rBlick.position.set(-BREIT / 2 - 0.02, yVon(wahl), 0.05).applyMatrix4(wurzel.matrixWorld);
        rBlick.quaternion.copy(wurzel.quaternion);
      }
    },
    raus() {
      for (const m of dinge) {
        szene.remove(m);
        m.material.dispose();
        m.geometry.dispose();
        m.material.uniforms.t?.value?.dispose?.();
      }
    },
  };
}
