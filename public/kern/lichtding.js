// Turns the shape of a thing into light: its surfaces and edges are only the plan, what is seen are thousands of sparks that hold the shape and keep moving.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, mobil, AUSGABE, AUGE } from './luft.js';
const V = THREE.Vector3,
  C = (x) => new THREE.Color(x),
  mische = (a, b, t) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
// How each kind shines. `farbe(p, thing, chance)` gives colour and brightness at a point of its plan; `kanten` = share of sparks on the edges; `rueck` = how much of the far side shines through.
const WEISS = C('#fff1dc'),
  GLUT = C('#ff7a2a');
let mondBild = null;
{
  const i = new Image();
  i.onload = () => {
    const n = 192,
      c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(i, 0, 0, n, n);
    const d = g.getImageData(0, 0, n, n).data;
    mondBild = (x, y) =>
      d[
        (Math.min(n - 1, Math.max(0, Math.floor((0.5 - y * 0.48) * n))) * n +
          Math.min(n - 1, Math.max(0, Math.floor((0.5 + x * 0.48) * n)))) *
          4
      ] / 255;
  };
  i.src = './himmel/mond.webp';
}
const ARTEN = {
  kristall: {
    zahl: 9000,
    kanten: 0.5,
    rueck: 0.75,
    farbe: (p, d, z, e) => [mische(d.licht.farbe, WEISS, e ? 0.45 : 0.1 + 0.3 * z), e ? 1.5 : 0.26 + 0.5 * p.y],
  },
  laterne: {
    zahl: 7000,
    rueck: 0.55,
    farbe: (p, d, z) => [mische(C('#ffb45a'), C('#ff5a24'), p.y / 0.44), (1.15 - 1.5 * p.y) * (0.5 + 0.6 * z)],
  },
  pilz: {
    zahl: 10000,
    rueck: 0.35,
    farbe: (p, d, z) => [
      mische(mische(d.licht.farbe, C('#5a7bff'), 0.7), mische(d.licht.farbe, WEISS, z * z * 0.6), p.y / 0.2),
      0.25 + 2.2 * p.y,
    ],
  },
  kugel: { zahl: 1600, rueck: 0.6, farbe: (p, d, z) => [mische(d.licht.farbe, WEISS, z), 0.35] },
  feuer: {
    zahl: 6000,
    rueck: 0.7,
    farbe: (p, d, z) => [mische(GLUT, C('#ffc26a'), z * z), p.y > 0.1 && Math.hypot(p.x, p.z) < 0.2 ? 1.1 * z : 0.3],
    steigt: 0.1,
  },
  baum: {
    zahl: 30000,
    rueck: 0.85,
    farbe: (p, d, z, e, o) =>
      o.isInstancedMesh
        ? [mische(d.licht.farbe, WEISS, 0.15 + 0.6 * z * z), 0.3 + 1.1 * z * z * z]
        : [mische(C('#7a4bff'), d.licht.farbe, p.y * 1.3), 0.34 + 0.2 * z],
    faellt: 0.035,
  },
  mond: {
    zahl: 20000,
    rueck: 0,
    farbe: (p, d, z) => {
      const h = mondBild ? mondBild((p.x / 0.16) * (p.z < 0 ? -1 : 1), p.y / 0.16) : 0.5;
      return [mische(C('#ffcf95'), C('#fff6e4'), h), 0.12 + 1.5 * h * h];
    },
  },
  boot: { zahl: 7000, kanten: 0.5, rueck: 0.8, farbe: (p, d, z, e) => [mische(C('#ffc890'), C('#e8ecff'), p.y / 0.2), e ? 1.2 : 0.28] },
};
const ALLGEMEIN = {
  zahl: 9000,
  kanten: 0.25,
  rueck: 0.5,
  farbe: (p, d, z, e, o) => {
    const m = o.material,
      c = (m.color ?? C('#ffd9a8')).clone();
    if (m.emissive && m.emissiveIntensity) c.lerp(m.emissive, 0.5);
    const h = Math.max(c.r, c.g, c.b, 0.05);
    return [c.multiplyScalar(1 / h), 0.3 + 0.6 * h * z + (e ? 0.5 : 0)];
  },
};

// even points on everything inside a group: [mesh, place, normal, on an edge]
function* punkteAuf(g, n, z, kanten = 0) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(),
    netze = [],
    striche = [];
  let summe = 0,
    strecke = 0;
  const A = new V(),
    B = new V(),
    K = new V(),
    I = new THREE.Matrix4();
  g.traverse((o) => {
    if (!o.isMesh || o.userData.keinZiel || o.material.isShaderMaterial) return;
    const p = o.geometry.attributes.position,
      ix = o.geometry.index,
      M = inv.clone().multiply(o.matrixWorld),
      zahl = (ix ? ix.count : p.count) / 3,
      inst = o.isInstancedMesh ? o.count : 1,
      schritt = Math.max(1, Math.floor(zahl / 6000)),
      fl = [];
    if (!zahl) return;
    let s = 0;
    for (let i = 0; i < zahl; i += schritt) {
      const e = (c) => (ix ? ix.getX(i * 3 + c) : i * 3 + c);
      A.fromBufferAttribute(p, e(0));
      B.fromBufferAttribute(p, e(1));
      K.fromBufferAttribute(p, e(2));
      s += B.sub(A).cross(K.sub(A)).length() + 1e-12;
      fl.push(s);
    }
    const gew = s * schritt * inst * (Math.abs(M.determinant()) ** (2 / 3) || 1);
    summe += gew;
    netze.push({ o, p, ix, M, N: new THREE.Matrix3().getNormalMatrix(M), fl, s, schritt, gew, inst });
    if (kanten && inst === 1 && zahl < 4000) {
      const k = new THREE.EdgesGeometry(o.geometry, 18),
        q = k.attributes.position;
      for (let i = 0; i < q.count; i += 2) {
        const a = new V().fromBufferAttribute(q, i).applyMatrix4(M),
          b = new V().fromBufferAttribute(q, i + 1).applyMatrix4(M);
        strecke += a.distanceTo(b);
        striche.push([strecke, a, b, o]);
      }
      k.dispose();
    }
  });
  if (!netze.length) return;
  const suche = (l, t, w) => {
    let lo = 0,
      hi = l.length - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (w(l[m]) < t) lo = m + 1;
      else hi = m;
    }
    return lo;
  };
  for (let k = 0; k < n; k++) {
    if (striche.length && z() < kanten) {
      const [, a, b, o] = striche[suche(striche, z() * strecke, (x) => x[0])],
        p = a.clone().lerp(b, z());
      yield [o, p, p.clone().normalize(), true];
      continue;
    }
    let r = z() * summe,
      N = netze[0];
    for (const q of netze) {
      N = q;
      if ((r -= q.gew) < 0) break;
    }
    const i = suche(N.fl, z() * N.s, (x) => x) * N.schritt,
      e = (c) => (N.ix ? N.ix.getX(i * 3 + c) : i * 3 + c);
    let u = z(),
      w = z();
    if (u + w > 1) {
      u = 1 - u;
      w = 1 - w;
    }
    A.fromBufferAttribute(N.p, e(0));
    B.fromBufferAttribute(N.p, e(1));
    K.fromBufferAttribute(N.p, e(2));
    const no = B.clone().sub(A).cross(K.clone().sub(A)).normalize(),
      p = A.clone()
        .multiplyScalar(1 - u - w)
        .addScaledVector(B, u)
        .addScaledVector(K, w);
    if (N.inst > 1) {
      N.o.getMatrixAt(Math.floor(z() * N.inst), I);
      p.applyMatrix4(I);
      no.transformDirection(I);
    }
    yield [N.o, p.applyMatrix4(N.M), no.applyMatrix3(N.N).normalize(), false];
  }
}
const stoff = (da, art, unten) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: !unten,
    fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      zeit: geteilt.zeit,
      pix: geteilt.pix,
      da,
      rueck: { value: art.rueck ?? 0.5 },
      wandert: { value: new THREE.Vector2(art.steigt ?? 0, art.faellt ?? 0) },
      unten: { value: unten },
    },
    vertexShader: /* glsl */ `attribute vec3 norm; attribute vec4 farbe; attribute float wurf; uniform float zeit,pix,da,rueck,unten; uniform vec2 wandert; varying vec3 f;
    vec3 strom(vec3 q,float t){ return vec3(sin(q.z+t)+cos(q.y*1.3-t*.7),sin(q.x*1.2+t*.8)+cos(q.z*.9+t*.5),sin(q.y+t*.6)+cos(q.x*1.1-t*.9)); }
    void main(){ float g=length(modelMatrix[0].xyz), w2=fract(wurf*91.7), w3=fract(wurf*417.3); vec3 p=position, s=strom(p*19.+w3*2.,zeit*.7); float h=farbe.a, lose=step(.93,w2); p+=norm*(s.x*.0016+lose*(.012+.022*w3)*(1.+s.y*.5))+s*(.0011+lose*.005);
      float weg=0.; if(w3<wandert.x){ float t=fract(zeit*(.22+.2*w2)+wurf*7.); p+=vec3(s.x*.03*t,t*(.35+.5*w2),s.z*.03*t); h=1.6*(1.-t)*smoothstep(0.,.08,t); weg=1.; } else if(w3<wandert.y){ float t=fract(zeit*(.045+.03*w2)+wurf*7.); p.xz+=vec2(sin(t*9.+w2*6.),cos(t*7.+w2*9.))*.07+t*vec2(.16,.05); p.y*=1.-t; h=1.4*smoothstep(0.,.06,t)*smoothstep(1.,.9,t); weg=1.; }
      float schwade=.5+.5*sin(dot(p,vec3(11.,7.,9.))+s.y*.9-zeit*.9); h*=(.55+.75*schwade*schwade)*(.82+.18*sin(zeit*(2.+4.*w2)+wurf*50.));
      float k=clamp(da*1.5-w2*.5,0.,1.); p+=(norm*.10+strom(p*9.,zeit)*.035+vec3(0.,.05,0.))*(1.-k)*(1.-k); h*=k*(1.+2.*(1.-k)*k*2.);
      vec3 P=(modelMatrix*vec4(p,1.)).xyz, N=normalize(mat3(modelMatrix)*norm), v=normalize(${AUGE}-P); float nv=dot(N,v); h*=mix(mix(rueck,1.,smoothstep(-.12,.18,nv))*(.55+.9*pow(1.-min(1.,abs(nv)),2.)),1.,weg);
      if(unten>.5){ if(P.y<0.) h=0.; P.y=-P.y; P.x+=.012*sin(P.y*31.+zeit*1.7+P.z*5.)*(1.-P.y); h*=.42; } vec4 e=viewMatrix*vec4(P,1.); gl_Position=projectionMatrix*e; float px=(.0034+.0040*pow(w3,4.)+.0012*lose)*mix(1.,g,.55)*projectionMatrix[1][1]*pix/max(-e.z,.05); gl_PointSize=clamp(px,1.35,26.); f=farbe.rgb*h*min(1.,px*px/1.8)*2.6*smoothstep(.05,.22,-e.z); if(f.r+f.g+f.b<.004) gl_Position=vec4(0.,0.,9.,1.); }`,
    fragmentShader: `varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(f*(exp(-d*22.)*.7+exp(-d*110.)*.95),1.); ${AUSGABE} }`,
  });
// `d` carries the thing's kind, light and group; its solid parts are taken away, only luminous volumes (flames, galaxy) stay
export function werdeLicht(d, z) {
  const art = ARTEN[d.sorte] ?? ALLGEMEIN,
    n = Math.round((d.zahl ?? art.zahl) * (mobil ? 0.5 : 1.7)),
    ort = [],
    no = [],
    fa = [],
    wu = [];
  for (const [o, p, nn, e] of punkteAuf(d.g, n, z, art.kanten)) {
    const [c, h] = art.farbe(p, d, z(), e, o);
    ort.push(p.x, p.y, p.z);
    no.push(nn.x, nn.y, nn.z);
    fa.push(c.r, c.g, c.b, h);
    wu.push(z());
  }
  const weg = [];
  d.g.traverse((o) => {
    if (o.isMesh && !(o.material.isShaderMaterial && (!o.userData.keinZiel || o.userData.bleibt))) weg.push(o);
  });
  for (const o of weg) {
    o.removeFromParent();
    o.geometry.dispose();
    o.material.dispose();
    if (o.isInstancedMesh) o.dispose();
  }
  const g = new THREE.BufferGeometry();
  for (const [k, a, m] of [
    ['position', ort, 3],
    ['norm', no, 3],
    ['farbe', fa, 4],
    ['wurf', wu, 1],
  ])
    g.setAttribute(k, new THREE.Float32BufferAttribute(a, m));
  for (const unten of [1, 0]) {
    const o = new THREE.Points(g, stoff(d.da, art, unten));
    o.frustumCulled = false;
    o.raycast = () => {};
    o.renderOrder = unten ? -11 : 4.5;
    d.g.add(o);
  }
  d.plan = g.attributes.position.array;
  return d;
}
export function wegpunkte(d, n) {
  const p = d.plan,
    m = p.length / 3,
    aus = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const i = m ? Math.floor(Math.random() * m) : 0;
    aus.set(m ? [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]] : [0, 0, 0], k * 3);
  }
  return aus;
}
