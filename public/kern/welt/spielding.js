// What flies and shines in the game room: birds of light, and one pool of sparks out of which everything else is made (lights, rings, winds, trails, the circle of the gameplay loop, the places of the concept).
// The sparks are written anew for every picture, by put(); that is cheaper than it sounds (a few thousand) and nothing can be left over.
import { THREE } from '../../vendor/iwsdk.js';
import { mobil, AUSGABE } from '../luft.js';
export const FERN = /* glsl */ `vec4 nahe(vec4 v){ float d=length(v.xyz); if(d>300.) v.xyz*=(300.+1200.*(1.-exp(-(d-300.)/1200.)))/d; return v; }`;

// raum: 'welt' = metres of the game world (goes through welt) · 'nah' = the room around him
export function baueFunkenfeld(U, still, n, raum = 'welt') {
  const p = new Float32Array(n * 3),
    l = new Float32Array(n * 4),
    g = new THREE.BufferGeometry(),
    P = new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage),
    L = new THREE.BufferAttribute(l, 4).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', P);
  g.setAttribute('look', L);
  g.setDrawRange(0, 0);
  let i = 0;
  const m = still(
    new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: raum === 'welt',
        fog: false,
        blending: THREE.AdditiveBlending,
        uniforms: U,
        vertexShader: `attribute vec4 look; uniform mat4 hin4,welt; uniform float pixels, hell, mass; varying vec3 f; varying float weich; ${FERN}
      void main(){ vec4 e=viewMatrix*hin4*${raum === 'welt' ? 'welt*' : ''}vec4(position,1.); float gr=abs(look.w)${raum === 'welt' ? '*mass' : ''}, d=length(e.xyz); weich=look.w<0.?1.:0.; e=nahe(e); gl_Position=projectionMatrix*e; float px=gr*projectionMatrix[1][1]*pixels/max(d,.03); float k=max(1.,pixels/540.); gl_PointSize=clamp(px,1.6*k,170.*k); f=look.rgb*hell*min(1.,px*px/(2.4*k*k))*smoothstep(.04,.16,d); if(dot(f,f)<1e-6) gl_Position=vec4(0.,0.,9.,1.); }`,
        fragmentShader: `varying vec3 f; varying float weich; void main(){ vec2 q=gl_PointCoord-.5; float d=dot(q,q); if(d>.25) discard; float r=smoothstep(.25,.08,d); gl_FragColor=vec4(f*(weich>.5?(exp(-d*26.)*.34+exp(-d*90.)*.22)*smoothstep(.25,.02,d):(exp(-d*24.)*.55+exp(-d*120.)*1.1)*r),1.); ${AUSGABE} }`,
      }),
    ),
  );
  m.name = 'funken-' + raum;
  return {
    m,
    get n() {
      return i;
    },
    leer() {
      i = 0;
    },
    /* size negative = a soft glow without a core */ put(x, y, z, r, gr, b, s) {
      if (i >= n) return;
      p[i * 3] = x;
      p[i * 3 + 1] = y;
      p[i * 3 + 2] = z;
      l[i * 4] = r;
      l[i * 4 + 1] = gr;
      l[i * 4 + 2] = b;
      l[i * 4 + 3] = s;
      i++;
    },
    fertig(zeigt = true) {
      m.visible = zeigt && i > 0;
      g.setDrawRange(0, i);
      if (!m.visible) return;
      for (const a of [P, L]) {
        a.clearUpdateRanges?.();
        a.addUpdateRange?.(0, i * a.itemSize);
        a.needsUpdate = true;
      }
    },
  };
}

// a bird: two wings of an inner and an outer part, a slim body, a fan of tail. Feathers are drawn in the picture, the stroke happens in the shader
export function baueVoegel(U, still, max, klein = false) {
  const g = new THREE.InstancedBufferGeometry(),
    pos = [],
    teil = [],
    ix = [],
    SP = mobil ? 6 : 9,
    CH = 3;
  const blatt = (nu, nv, f) => {
    const a = pos.length / 3;
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const [x, y, z, t, u, v] = f(i / nu, j / nv);
        pos.push(x, y, z);
        teil.push(t, u, v);
        if (i < nu && j < nv) {
          const k = a + i * (nv + 1) + j;
          ix.push(k, k + 1, k + nv + 1, k + 1, k + nv + 2, k + nv + 1);
        }
      }
  };
  for (const s of [-1, 1])
    blatt(SP, CH, (u, v) => {
      const x = u,
        vor = u < 0.45 ? -0.1 - (0.16 * u) / 0.45 : -0.26 + 0.5 * ((u - 0.45) / 0.55) ** 1.5,
        tief = (0.3 + 0.07 * Math.sin(u * 3)) * (1 - 0.55 * u ** 2.2);
      return [s * x, 0, vor + tief * v, 1, u, v];
    }); // span 1 to each side
  blatt(8, 4, (u, v) => {
    const r = 0.085 * Math.sin(Math.PI * Math.min(1, 0.06 + u * 0.94)) ** 0.7,
      w = v * Math.PI * 2;
    return [Math.cos(w) * r, Math.sin(w) * r * 0.9, -0.42 + 0.78 * u, 0, u, v];
  });
  blatt(3, 4, (u, v) => {
    const w = (v - 0.5) * 0.75;
    return [Math.sin(w) * 0.42 * u, 0, 0.26 + Math.cos(w) * 0.4 * u, 2, u, v];
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('teil', new THREE.Float32BufferAttribute(teil, 3));
  g.setIndex(ix);
  const A = {};
  for (const [k, s] of [
    ['ort', 3],
    ['flug', 3],
    ['bild', 4],
    ['art', 4],
  ]) {
    A[k] = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s);
    A[k].setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(k, A[k]);
  }
  g.instanceCount = 0;
  const eigen = { ...U, spann: { value: 1.12 }, sicht: { value: 1 }, ton: { value: new THREE.Vector3(1, 0.74, 0.38) } },
    V_ = /* glsl */ `attribute vec3 teil, ort, flug; attribute vec4 bild, art; uniform mat4 hin4,welt; uniform vec3 augeW; uniform float spann, pixels, mass, sicht; varying vec3 vT, vN, vR; varying float vA, vK; ${FERN}
      void main(){ vec3 q=position; vT=teil; vec3 n=vec3(0.,1.,0.); float s=sign(q.x+1e-5), x=abs(q.x); if(teil.x>.5&&teil.x<1.5){ float A=mix(.10,.95,bild.z), a1=.10+A*sin(bild.y), a2=a1+.06-A*.75*sin(bild.y-1.15); float fold=mix(.80,1.,.5-.5*cos(bild.y-.6)); float b=min(x,.45), c=max(x-.45,0.)*fold; q.x=s*(cos(a1)*b+cos(a2)*c); q.y=sin(a1)*b+sin(a2)*c; q.z+=.10*(1.-fold)*c; float am=x<.45?a1:a2; n=vec3(-s*sin(am),cos(am),0.); }
        if(teil.x>1.5) q.y+=-.10*q.z*sin(bild.y-.8)*bild.z; vec3 f=normalize(flug+vec3(1e-5)); vec3 r=normalize(cross(f,vec3(0.,1.,0.))), u=cross(r,f); float c=cos(bild.x), w=sin(bild.x); vec3 r2=r*c+u*w*-1., u2=u*c+r*w; float g=spann*(.82+.36*art.w)*smoothstep(0.,.5,bild.w); vec3 W=ort+(r2*q.x+u2*q.y-f*q.z)*g; vN=normalize(r2*n.x+u2*n.y); vR=normalize(W-augeW); vK=art.w; float d=length(W-augeW); vA=smoothstep(0.,.35,bild.w)*smoothstep(520.,300.,d)*sicht; vec4 e=nahe(viewMatrix*hin4*welt*vec4(W,1.)); gl_Position=projectionMatrix*e; }`;
  const m = still(
    new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: true,
        depthTest: true,
        fog: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: eigen,
        vertexShader: V_,
        fragmentShader: `varying vec3 vT, vN, vR; varying float vA, vK; uniform vec3 ton, sun, sonne; uniform float hell, hoch, time, sicht; void main(){ float a=1., h=.5; if(vT.x>.5&&vT.x<1.5){ float u=vT.y, v=vT.z; float hand=smoothstep(.42,.9,u), feder=abs(fract(u*13.+v*2.4*u)-.5)*2.; float saum=.98-.24*hand-(.035+.10*hand)*feder*feder; a=smoothstep(saum,saum-.16,v)*(1.-hand*smoothstep(.45,.95,feder)*smoothstep(.18,.7,v)*.92)*(1.-.52*smoothstep(.12,.95,v)); h=.20+.85*exp(-v*7.)+.16*(1.-feder)*(1.-v)+.22*hand; vec2 z=floor(vec2(u*44.,v*13.)); float r=fract(sin(dot(z,vec2(12.98,78.23))+floor(vK*91.))*43758.5); h+=1.1*step(.90,r)*(.5+.5*sin(time*5.+r*600.))*(1.-length(fract(vec2(u*44.,v*13.))-.5)*1.7); } else if(vT.x<.5) h=.52+.7*vT.y*(1.-vT.y); else { float f=abs(fract(vT.z*5.)-.5)*2.; a=smoothstep(1.,.70,vT.y+.10*f*f)*(1.-.35*vT.y); h=.62-.30*vT.y; }
      a*=vA; if(a<.06*sicht) discard; float nl=abs(dot(normalize(vN),sun)), durch=pow(max(dot(vR,sun),0.),3.); vec3 c=mix(ton,vec3(1.,.95,.84),clamp(h*.70+.20*vK-.22,0.,1.))*h*(.62+.38*nl+.7*durch)*1.05; c+=sonne*.10*nl; gl_FragColor=vec4(c,1.); ${AUSGABE} gl_FragColor=vec4(gl_FragColor.rgb*a*hell,a*hell*.93); }`,
      }),
    ),
  );
  m.visible = false;
  return {
    m,
    u: eigen,
    zeige(s, sicht = 1) {
      eigen.sicht.value = Number(sicht);
      const n = sicht > 0.01 ? Math.min(max, s.n) : 0;
      m.visible = n > 0;
      g.instanceCount = n;
      if (!n) return;
      A.ort.array.set(s.p.subarray(0, n * 3));
      A.flug.array.set(s.v.subarray(0, n * 3));
      A.bild.array.set(s.bild.subarray(0, n * 4));
      A.art.array.set(s.art.subarray(0, n * 4));
      for (const a of Object.values(A)) {
        a.clearUpdateRanges?.();
        a.addUpdateRange?.(0, n * a.itemSize);
        a.needsUpdate = true;
      }
    },
  };
}

// everything of the game that is made of sparks. s = put of a field, h = 0..1 how much it is there
const TAU = 6.2831853,
  fest = (i, k) => {
    const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
export function maleSpiel(F, f, g, t, h = 1, grob = 1) {
  const put = F.put,
    K = mobil ? 0.5 : 1;
  for (const l of f.lichter) {
    const a = l.a * h,
      s = g.size,
      d = Math.hypot(l.x - f.x, l.y - f.y, l.z - f.z),
      n = Math.round((d < 160 ? 34 : d < 320 ? 16 : 7) * K),
      pu = 0.86 + 0.14 * Math.sin(t * 2 + l.u * 3);
    put(l.x, l.y, l.z, 0.95 * a * pu, 0.62 * a * pu, 0.26 * a * pu, -8.5 * s * grob);
    put(l.x, l.y, l.z, 1.5 * a, 1.25 * a, 0.85 * a, 1.9 * s * grob);
    for (let i = 0; i < n; i++) {
      const w = fest(i, 1) * TAU + t * (0.5 + fest(i, 2)) * (i & 1 ? 1 : -1),
        e = Math.acos(2 * fest(i, 3) - 1) + Math.sin(t * 0.6 + i) * 0.2,
        r = s * (1.1 + 1.3 * fest(i, 4) + 0.25 * Math.sin(t * 1.7 + i * 2));
      put(
        l.x + Math.cos(w) * Math.sin(e) * r,
        l.y + Math.cos(e) * r,
        l.z + Math.sin(w) * Math.sin(e) * r,
        1.1 * a,
        0.74 * a,
        0.36 * a,
        0.2 * s * (0.6 + fest(i, 5)),
      );
    }
  }
  for (const r of f.ringe) {
    const cx = Math.cos(r.yaw),
      sx = -Math.sin(r.yaw),
      auf = r.auf,
      n = Math.round(230 * K),
      a = r.a * h * (auf ? Math.max(0, 1 - auf / 1.4) : 1),
      R = r.r * (1 + auf * 0.9);
    for (let i = 0; i < n; i++) {
      const w = (i / n) * TAU + t * 0.22,
        q = R + (fest(i, 6) - 0.5) * 0.9 + Math.sin(w * 3 + t) * 0.22,
        tief = (fest(i, 7) - 0.5) * 1.1 + auf * (fest(i, 8) - 0.5) * 22,
        u = Math.cos(w) * q,
        v = Math.sin(w) * q,
        hl = a * (0.35 + 0.75 * fest(i, 9) + (auf ? 0.6 : 0.5 * Math.max(0, Math.sin(w - t * 1.9)) ** 8));
      put(
        r.x + cx * u - Math.sin(r.yaw) * tief,
        r.y + v,
        r.z + sx * u - Math.cos(r.yaw) * tief,
        0.95 * hl,
        0.95 * hl,
        1.35 * hl,
        1.05 * (0.4 + fest(i, 5)),
      );
    }
  }
  for (const r of f.ringe) {
    if (r.auf) continue;
    const a = r.a * h * 0.34;
    for (let i = 0; i < 26; i++) {
      const w = (i / 26) * TAU,
        u = Math.cos(w) * r.r,
        v = Math.sin(w) * r.r;
      put(r.x + Math.cos(r.yaw) * u, r.y + v, r.z - Math.sin(r.yaw) * u, 0.45 * a, 0.55 * a, 1.0 * a, -5.5);
    }
  }
  for (const w of f.winde) {
    const n = Math.round(110 * K);
    for (let i = 0; i < n; i++) {
      const q = (fest(i, 1) + t * (0.1 + 0.06 * fest(i, 2))) % 1,
        y = -10 + q * 330,
        a = w.a * h * Math.sin(q * Math.PI) * 0.75,
        wi = fest(i, 3) * TAU + q * 9 + t * 0.5,
        r = w.r * (0.25 + 0.75 * fest(i, 4)) * (0.7 + 0.5 * q);
      put(w.x + Math.cos(wi) * r, y, w.z + Math.sin(wi) * r, 0.7 * a, 0.86 * a, 1.0 * a, 0.42);
    }
  }
  for (const s of f.sterne) {
    const a = s.a * h;
    put(s.x, s.y, s.z, 1.5 * a, 1.4 * a, 1.2 * a, 2.6);
    put(s.x, s.y, s.z, 0.7 * a, 0.7 * a, 0.8 * a, -11);
    for (let i = 1; i < 26 * K; i++) {
      const q = i * 0.05;
      put(
        s.x - s.vx * q + (fest(i, 1) - 0.5) * q,
        s.y - s.vy * q + (fest(i, 2) - 0.5) * q,
        s.z - s.vz * q,
        0.9 * a * (1 - i / 26),
        0.8 * a * (1 - i / 26),
        0.7 * a * (1 - i / 26),
        1.1 * (1 - i / 30),
      );
    }
  }
  for (const j of f.jaeger) {
    const a = j.a * h,
      v = Math.hypot(j.vx, j.vy, j.vz) || 1,
      fx = j.vx / v,
      fy = j.vy / v,
      fz = j.vz / v,
      q = Math.hypot(fx, fz) || 1,
      rx = -fz / q,
      rz = fx / q,
      sl = Math.sin(t * 5 + j.u * 7);
    put(j.x, j.y, j.z, 0.42 * a, 0.2 * a, 0.85 * a, -9);
    for (let i = 0; i < 70 * K; i++) {
      const s = fest(i, 1) * 2 - 1,
        b = Math.abs(s),
        k = fest(i, 2),
        len = b < 0.1 ? 1.6 * (k - 0.5) : -0.9 * b + 0.8 * k * (1 - b),
        hoch = b * b * 1.4 * sl + (fest(i, 3) - 0.5) * 0.12;
      put(j.x + rx * s * 2.8 + fx * len, j.y + hoch + fy * len, j.z + rz * s * 2.8 + fz * len, 0.62 * a, 0.3 * a, 1.25 * a, 0.26);
    }
  }
  for (let i = 1; i < f.spur.length; i++) {
    const s = f.spur[i],
      q = i / f.spur.length,
      a = q * q * h * 0.8;
    for (const e of [-1, 1]) {
      const w = e * (1.0 + 0.5 * Math.sin(i * 0.16));
      put(
        s.x + w * 0.9 + (fest(i, e + 3) - 0.5) * 0.5 * (2 - q),
        s.y + w * s.l * 0.7 + (fest(i, e + 5) - 0.5) * 0.6 * (2 - q),
        s.z,
        1.0 * a,
        0.7 * a,
        0.34 * a,
        0.2 + 0.4 * (1 - q),
      );
    }
  }
  const S = f.schwarm;
  for (let i = 0; i < S.n; i++) {
    const a = S.bild[i * 4 + 3] * h;
    put(S.p[i * 3], S.p[i * 3 + 1], S.p[i * 3 + 2], 0.22 * a, 0.135 * a, 0.05 * a, -2.6 * grob);
  }
}
// bursts: a few hundred sparks with a life of their own
export function baueStieben(n = mobil ? 700 : 2200) {
  const d = new Float32Array(n * 11);
  let k = 0;
  return {
    los(x, y, z, zahl, { vx = 0, vy = 0, vz = 0, weit = 9, farbe = [1.1, 0.74, 0.34], gross = 0.4, lang = 1.4 } = {}) {
      for (let i = 0; i < zahl; i++) {
        const o = (k = (k + 1) % n) * 11,
          w = Math.random() * TAU,
          e = Math.random() * 2 - 1,
          q = Math.sqrt(1 - e * e),
          v = weit * (0.2 + 0.8 * Math.random());
        d.set(
          [
            x,
            y,
            z,
            vx + Math.cos(w) * q * v,
            vy + e * v,
            vz + Math.sin(w) * q * v,
            lang * (0.4 + 0.6 * Math.random()),
            gross * (0.4 + 0.8 * Math.random()),
            ...farbe,
          ],
          o,
        );
      }
    },
    bild(dt, F, h = 1) {
      for (let i = 0; i < n; i++) {
        const o = i * 11;
        if (d[o + 6] <= 0) continue;
        d[o + 6] -= dt;
        const br = Math.exp(-dt * 1.1);
        for (let a = 0; a < 3; a++) {
          d[o + 3 + a] *= br;
          d[o + a] += d[o + 3 + a] * dt;
        }
        const a = Math.min(1, d[o + 6] / 0.6) * h;
        F.put(d[o], d[o + 1], d[o + 2], d[o + 8] * a, d[o + 9] * a, d[o + 10] * a, d[o + 7]);
      }
    },
    leer() {
      d.fill(0);
    },
  };
}
