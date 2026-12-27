// The sparks that draw a new thing into the air. Their flight is calculated in Blood (blood/funken.blood), this file only opens the door to it.
import { THREE } from '../vendor/iwsdk.js';
import base64 from './funken-wasm.js';
import { geteilt, mobil, wuerfler, AUSGABE } from './luft.js';
export const FREI = -100;
export async function baueFunken(szene) {
  const n = mobil ? 1600 : 5200,
    roh = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)),
    { instance } = await WebAssembly.instantiate(roh, {}),
    b = instance.exports;
  b.__wasm_call_ctors?.();
  const groessen = { p: n * 3, v: n * 3, ziel: n * 3, uhr: n, art: n * 3, hell: n, lage: 6, atem: 2 },
    wo = {};
  for (const [k, l] of Object.entries(groessen)) wo[k] = Number(b.blood_alloc(l * 4, 16)); // all memory first, then the views on it
  const f = {};
  for (const [k, l] of Object.entries(groessen)) f[k] = new Float32Array(b.memory.buffer, wo[k], l).fill(0);
  const z = wuerfler(11);
  f.uhr.fill(FREI);
  for (let i = 0; i < n; i++) f.art.set([0.17 + 0.42 * z() * z(), z() * 6.2832, z() * 3.1416], i * 3);
  const g = new THREE.BufferGeometry(),
    ort = new THREE.BufferAttribute(f.p, 3).setUsage(THREE.DynamicDrawUsage),
    hell = new THREE.BufferAttribute(f.hell, 1).setUsage(THREE.DynamicDrawUsage),
    w = new Float32Array(n).map(() => z());
  g.setAttribute('position', ort);
  g.setAttribute('hell', hell);
  g.setAttribute('wurf', new THREE.BufferAttribute(w, 1));
  const punkte = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...geteilt, frei: { value: 1 }, enge: { value: 1 }, ton: { value: new THREE.Color('#ffd9a0') } },
      vertexShader:
        'attribute float hell,wurf; uniform float pix,zeit,enge; uniform vec3 ton,orbFarbe; varying vec3 f; void main(){ vec4 e=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*e; float px=(.0042+.006*pow(wurf,5.))*mix(enge,1.,smoothstep(.4,1.,hell))*projectionMatrix[1][1]*pix/max(-e.z,.05); gl_PointSize=clamp(px,1.4,22.); f=mix(orbFarbe,ton,smoothstep(.4,1.,hell))*hell*(.75+.25*sin(zeit*9.+wurf*60.))*min(1.,px*px/2.)*1.5; if(hell<.01) gl_Position=vec4(0.,0.,9.,1.); }',
      fragmentShader: `varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(f*(exp(-d*22.)*.7+exp(-d*110.)),1.); ${AUSGABE} }`,
    }),
  );
  punkte.frustumCulled = false;
  punkte.renderOrder = 7;
  punkte.raycast = () => {};
  szene.add(punkte);
  // the free sparks belong to the AI: they are carried along with it, most of them fully, a few a little less, and those draw the fine tail in fast flight
  const heim = { x: 0, y: 1.6, z: -1.6 },
    mit = new Float32Array(n).map(() => 1 - 0.34 * Math.pow(z(), 2.2)),
    SPRUNG = 3,
    SCHWEIF = 0.55,
    weite = f.art.filter((_, i) => i % 3 === 0);
  let naechster = 0,
    enge = 1; /* 1: the usual cloud, less: drawn in round a small body */
  const trage = (x, y, zz) => {
    for (let i = 0; i < n; i++)
      if (f.uhr[i] < -90) {
        const j = i * 3,
          m = mit[i];
        f.p[j] += x * m;
        f.p[j + 1] += y * m;
        f.p[j + 2] += zz * m;
        const a = heim.x - f.p[j],
          b = heim.y - f.p[j + 1],
          c = heim.z - f.p[j + 2],
          w = Math.sqrt(a * a + b * b + c * c),
          zuweit = w - (f.art[j] + SCHWEIF * enge);
        if (zuweit > 0) {
          const k = (zuweit / w) * Math.min(1, 0.25 + zuweit * 0.5);
          f.p[j] += a * k;
          f.p[j + 1] += b * k;
          f.p[j + 2] += c * k;
        }
      }
  };
  return {
    n,
    f,
    punkte,
    // calls sparks to the given points (world coordinates); returns their numbers so that the points may move along
    rufe(anzahl, start = 0.5) {
      const liste = [];
      for (let i = 0, v = 0; v < n && liste.length < anzahl; v++) {
        i = (naechster + v) % n;
        if (f.uhr[i] < -90) {
          f.uhr[i] = -Math.random() * start;
          liste.push(i);
        }
      }
      naechster = (naechster + anzahl) % n;
      return liste;
    },
    entlasse(liste) {
      for (const i of liste) if (f.uhr[i] > -90 && f.uhr[i] < 1.7) f.uhr[i] = 1.72 + Math.random() * 0.5;
    },
    atem: (laut, dt) => b.b_atem(wo.atem, 2, laut, dt),
    bild(dt, zeit, mitte, rede, mass = 1) {
      if (Math.abs(mass - enge) > 0.002 || (mass === 1 && enge !== 1)) {
        enge = mass;
        punkte.material.uniforms.enge.value = enge;
        for (let i = 0; i < n; i++) f.art[i * 3] = weite[i] * enge;
      }
      const x = mitte.x - heim.x,
        y = mitte.y - heim.y,
        zz = mitte.z - heim.z,
        weit = Math.hypot(x, y, zz);
      heim.x = mitte.x;
      heim.y = mitte.y;
      heim.z = mitte.z;
      if (weit > 1e-5 && weit < SPRUNG) trage(x, y, zz);
      f.lage.set([heim.x, heim.y, heim.z, zeit, Math.min(dt, 0.033), rede]);
      b.b_schritt(wo.p, n * 3, wo.v, n * 3, wo.ziel, n * 3, wo.uhr, n, wo.art, n * 3, wo.hell, n, wo.lage, 6);
      ort.needsUpdate = hell.needsUpdate = true;
    },
  };
}
