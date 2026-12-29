// Weather that one can see: rain around him and as veils under the clouds, and lightning that burns inside one of the clouds and lights whatever is near it. The clouds, the sea and the sky read it out of U.blitz (xyz = where in the world, w = how bright).
import { THREE } from '../../vendor/iwsdk.js';
import { mobil, AUSGABE } from '../luft.js';
const TAU = 6.2831853,
  z = (i) => {
    const x = Math.sin(i * 91.7 + 3.1) * 43758.5;
    return x - Math.floor(x);
  },
  zu = (x, y, dt, k) => x + (y - x) * (1 - Math.exp(-dt * k)),
  smooth = (a, b, x) => {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
export function baueWetter(U, still, { FERN, HIMMEL }) {
  // ---- drops: lines as long as the way they fall in a blink, in a box of forty metres that goes along with him. Seen from him they come towards him, the faster he flies
  const N = mobil ? 900 : 3600,
    g = new THREE.InstancedBufferGeometry(),
    o = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) o.set([z(i), z(i + 0.31), z(i + 0.57), z(i + 0.83)], i * 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  g.setAttribute('ort', new THREE.InstancedBufferAttribute(o, 4));
  g.instanceCount = N;
  const E = {
    ...U,
    nass: { value: 0 },
    faellt: { value: new THREE.Vector3(0, -11, 0) },
    lauf: { value: new THREE.Vector3() },
    decken: { value: 300 },
  };
  const tropfen = still(
    new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
        fog: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
        uniforms: E,
        vertexShader: `attribute vec4 ort; uniform mat4 hin4,welt; uniform vec3 augeW, faellt, lauf; uniform float nass, decken, pixels; varying vec2 vU; varying float vA; void main(){ vU=position.xy; vA=0.; gl_Position=vec4(9.,9.,9.,1.); if(ort.w>nass) return; vec3 K=vec3(44.,34.,44.), P=(fract(ort.xyz+(lauf-augeW)/K)-.5)*K, W=augeW+P; float d=length(P); vec3 r=normalize(faellt), q=normalize(cross(r,P)+1e-5); float px=1.2*d/(pixels*projectionMatrix[1][1]), b=max(.0035,px*.5); W+=r*(position.y-.5)*min(2.6,length(faellt)*.030)+q*position.x*b; vA=smoothstep(.5,2.2,d)*smoothstep(22.,11.,d)*min(1.,.0035/b*2.2)*smoothstep(decken+40.,decken-20.,W.y)*smoothstep(0.,2.,W.y); gl_Position=projectionMatrix*viewMatrix*hin4*welt*vec4(W,1.); }`,
        fragmentShader: `varying vec2 vU; varying float vA; uniform float hell, da; ${HIMMEL} void main(){ float a=(1.-vU.x*vU.x)*sin(vU.y*3.1416)*vA; if(a<.003) discard; gl_FragColor=vec4(belichte(decke*.55+fern*.9+sonne*.10+vec3(.55,.62,1.)*blitz.w*.5)+.02,1.); ${AUSGABE} gl_FragColor=vec4(gl_FragColor.rgb*a*.62*hell*da,0.); }`,
      }),
    ),
  );
  tropfen.visible = false;
  // ---- veils: far away rain is a grey cloth that hangs out of the cloud
  const SN = mobil ? 24 : 64,
    sg = new THREE.InstancedBufferGeometry(),
    so = new THREE.InstancedBufferAttribute(new Float32Array(SN * 4), 4);
  so.setUsage(THREE.DynamicDrawUsage);
  sg.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
  sg.setIndex([0, 1, 2, 2, 1, 3]);
  sg.setAttribute('ort', so);
  sg.instanceCount = 0;
  const schleier = still(
    new THREE.Mesh(
      sg,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
        fog: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: E,
        vertexShader: `attribute vec4 ort; uniform mat4 hin4,welt; uniform vec3 augeW; varying vec2 vU; varying float vA, vZ; varying vec3 vB; ${FERN} void main(){ vec3 M=vec3(ort.x,0.,ort.y), n=augeW-M; n.y=0.; float d=length(n); n/=max(d,1.); vec3 re=vec3(n.z,0.,-n.x); float w=ort.z*.40; vec3 W=M+re*(position.x*w+(1.-position.y)*w*.22)+vec3(0.,position.y*ort.w,0.); vB=W; vU=position.xy; vZ=fract(ort.x*.013+ort.y*.007); vA=smoothstep(w*.8,w*2.2,d)*smoothstep(7000.,4500.,d); gl_Position=projectionMatrix*nahe(viewMatrix*hin4*welt*vec4(W,1.)); }`,
        fragmentShader: `varying vec2 vU; varying float vA, vZ; varying vec3 vB; uniform float hell, da, nass; uniform highp sampler3D rauschBild; ${HIMMEL} void main(){ float x=vU.x, y=vU.y, n=textureLod(rauschBild,vec3(x*3.4+y*.25+vZ*40.,y*.35+time*.20,vZ*64.)/16.,0.).r*.6+textureLod(rauschBild,vec3(x*11.+y*.8+vZ*20.,y*.6+time*.5,vZ*30.)/16.,0.).r*.4; float s=1.-x*x, a=s*s*smoothstep(.10,.95,n+.22)*smoothstep(0.,.45,y)*smoothstep(1.,.80,y)*vA*nass*.60; if(a<.004) discard; vec3 zb=vB-blitz.xyz; vec3 c=belichte(mix(fern,decke,.55)*.42*mix(1.,.6,sturm)+sonne*.08+vec3(.55,.62,1.)*blitz.w*.55*exp(-dot(zb,zb)/(700.*700.))); gl_FragColor=vec4(c,1.); ${AUSGABE} gl_FragColor=vec4(gl_FragColor.rgb*a*hell*da,a*hell*da); }`,
      }),
    ),
  );
  schleier.visible = false;
  // ---- lightning
  let bis = 3,
    stufen = [],
    zeit = 0,
    weg = null,
    helleVor = 0,
    helleGilt = false;
  const zuletzt = [],
    darfBlitzen = () => {
      while (zuletzt.length && zeit - zuletzt[0] >= 1.05) zuletzt.shift();
      if (zuletzt.length >= 3) return false;
      zuletzt.push(zeit);
      return true;
    };
  /* never more than three flashes within a second, whatever they come from: more can be dangerous for people with photosensitive epilepsy */ const ast =
    (a, b, n, wild, aus) => {
      let l = [a, b];
      for (let k = 0; k < n; k++) {
        const m = [l[0]];
        for (let i = 1; i < l.length; i++) {
          const p = l[i - 1],
            q = l[i],
            w = wild * Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
          m.push(
            [
              (p[0] + q[0]) / 2 + (Math.random() - 0.5) * w,
              (p[1] + q[1]) / 2 + (Math.random() - 0.5) * w * 0.5,
              (p[2] + q[2]) / 2 + (Math.random() - 0.5) * w,
            ],
            q,
          );
        }
        l = m;
      }
      aus.push(l);
      return l;
    };
  const w = {
    E,
    blitze: 0,
    // wolken: the big clouds of this moment { x, z, y, w, d } · f: the flight · F: the pool of sparks of the world · donnert(distance): somebody who can be heard
    bild(dt, { S, f, wolken, F, fliegt, zeigt, auge, donnert }) {
      zeit += dt;
      const nass = zeigt && fliegt ? (S.rain ?? 0) : 0;
      E.nass.value = zu(E.nass.value, nass, dt, 0.8);
      const an = E.nass.value > 0.01;
      E.decken.value = S.floor === 'water' ? S.base + 60 : 1e5;
      const uv = E.faellt.value.set(3 * S.storm - f.vx, -11 - f.vy, -f.vz);
      E.lauf.value.x += 3 * S.storm * dt;
      E.lauf.value.y -= 11 * dt;
      for (const k of ['x', 'z']) E.lauf.value[k] %= 44;
      E.lauf.value.y %= 34;
      void uv;
      tropfen.visible = an && S.floor !== 'none';
      schleier.visible = an && S.floor === 'water';
      if (schleier.visible) {
        let n = 0;
        for (const t of wolken)
          if (t.w > 380 && t.y !== undefined && n < SN && z(t.v * 7 + Math.round(t.x)) < 0.35 + 0.5 * E.nass.value) {
            so.array.set([t.x, t.z, t.w * t.da, t.y + t.w * 0.1], n * 4);
            n++;
          }
        sg.instanceCount = n;
        so.needsUpdate = true;
      }
      // it always strikes where he can see it: in front of him, near enough that the cloud is seen glowing
      const b = S.storm;
      bis -= dt;
      if (b > 0.05 && fliegt && zeigt && bis < 0) {
        bis = (9 + (1.7 - 9) * Math.min(1, b * 1.1)) * (0.4 + Math.random());
        const vx = -Math.sin(f.yaw),
          vz = -Math.cos(f.yaw),
          l = wolken.filter((t) => t.w > 260 && t.d < 2600 && t.d > t.w * 0.55 && ((t.x - auge.x) * vx + (t.z - auge.z) * vz) / t.d > -0.1);
        const t = l.length ? l[Math.floor(Math.random() ** 2.2 * l.length)] : null,
          y = t?.y ?? 0;
        const wo = t
          ? [t.x + (Math.random() - 0.5) * t.w * 0.36, y + t.w * (0.2 + 0.3 * Math.random()), t.z + (Math.random() - 0.5) * t.w * 0.36]
          : [f.x + vx * 1600 + (Math.random() - 0.5) * 1800, 300, f.z + vz * 1600];
        U.blitz.value.set(...wo, 0);
        const m = 2 + Math.floor(Math.random() * 3);
        stufen = [];
        let s = 0;
        for (let i = 0; i < m; i++) {
          stufen.push([zeit + s, i ? 0.5 + 0.5 * Math.random() : 1]);
          s += 0.07 + 0.16 * Math.random();
        }
        weg = t && S.floor !== 'none' && Math.random() < 0.55 ? { l: [], t: 0 } : null;
        if (weg) {
          const u = [wo[0] + (Math.random() - 0.5) * 160, S.floor === 'water' ? 0 : 10, wo[2] + (Math.random() - 0.5) * 160],
            a = ast([wo[0], y + t.w * 0.14, wo[2]], u, 6, 0.34, weg.l);
          for (let i = 0; i < 3; i++) {
            const p = a[8 + Math.floor(Math.random() * 34)];
            ast(
              p,
              [p[0] + (Math.random() - 0.5) * 190, p[1] * (0.35 + 0.3 * Math.random()), p[2] + (Math.random() - 0.5) * 190],
              4,
              0.4,
              weg.l,
            );
          }
        }
        w.blitze++;
        donnert?.(Math.hypot(wo[0] - auge.x, wo[1] - auge.y, wo[2] - auge.z));
      }
      let h = U.blitz.value.w * Math.exp(-dt * 7.5);
      for (const s of stufen)
        if (s[0] <= zeit && !s.da) {
          s.da = true;
          if (!darfBlitzen()) continue;
          h = Math.max(h, s[1]);
          if (weg) weg.t = 1;
        }
      if (f.helle > helleVor + 0.03) helleGilt = darfBlitzen();
      helleVor = f.helle;
      if (f.helle > 0.1 && helleGilt) {
        h = Math.max(h, f.helle * 0.8);
        if (f.helle > 0.5) U.blitz.value.set(f.x, f.y, f.z - 60, h);
      }
      U.blitz.value.w = h < 0.004 ? 0 : h;
      {
        const q = U.blitz.value,
          x = q.x - auge.x,
          y = q.y - auge.y,
          z2 = q.z - auge.z,
          l = Math.hypot(x, y, z2) || 1;
        U.blitzR.value.set(x / l, y / l, z2 / l, q.w / (1 + (l * l) / 9e6));
      }
      if (weg && F) {
        weg.t *= Math.exp(-dt * 9);
        if (weg.t > 0.02)
          for (const [k, l] of weg.l.entries())
            for (let i = 1; i < l.length; i++) {
              const p = l[i - 1],
                q = l[i],
                n = k ? 3 : 6,
                a = weg.t * (k ? 0.45 : 1) * (1 - (0.4 * i) / l.length);
              for (let j = 0; j < n; j++) {
                const x = j / n;
                F.put(
                  p[0] + (q[0] - p[0]) * x,
                  p[1] + (q[1] - p[1]) * x,
                  p[2] + (q[2] - p[2]) * x,
                  1.5 * a,
                  1.6 * a,
                  2.2 * a,
                  k ? 2.6 : 4.2,
                );
              }
              if (!k && i % 2) F.put(q[0], q[1], q[2], 0.5 * a, 0.6 * a, 1.3 * a, -70);
            }
        else weg = null;
      }
    },
  };
  return w;
}
