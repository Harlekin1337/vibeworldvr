// His arms as wings: feathers of light, three rows of them, that hang on shoulder, elbow and hand. Nothing solid, every feather is a shaft of light with fine barbs, one can see the clouds through it.
// They do what feathers do: spread out they fan, folded they lie back along the body, and the tips come after the arm, bent by the air they press against.
// And the wind in a dive: thin lines that rush past. They say how fast he is where there is nothing else near him that could.
import { THREE } from '../../vendor/iwsdk.js';
import { mobil, AUSGABE } from '../luft.js';
import { HIMMEL } from './spielhimmel.js';
const V = THREE.Vector3,
  zu = (x, z, dt, k) => x + (z - x) * (1 - Math.exp(-dt * k)),
  smooth = (a, b, x) => {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
export function baueSchwingen(U, still) {
  const E = {
    ...U,
    da: { value: 0 },
    falt: { value: 0 },
    glanz: { value: 0 },
    S0: { value: [new V(), new V()] },
    S1: { value: [new V(), new V()] },
    S2: { value: [new V(), new V()] },
    hinten: { value: new V(0, 0, 1) },
    folgt: { value: [new V(), new V()] },
  };
  // ---- one feather: a strip of eleven by five points, bent in the shader
  const g = new THREE.InstancedBufferGeometry(),
    NS = 11,
    NT = 4,
    p = [],
    ix = [];
  for (let i = 0; i <= NS; i++)
    for (let j = 0; j <= NT; j++) {
      p.push((j / NT) * 2 - 1, i / NS, 0);
      if (i < NS && j < NT) {
        const k = i * (NT + 1) + j;
        ix.push(k, k + 1, k + NT + 1, k + 1, k + NT + 2, k + NT + 1);
      }
    }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  // feder: side, place along the arm 0..1, row (0 flight feathers, 1 and 2 coverts) and how far out in the fan of the hand (0 = not in it) · mass: length, width, chance
  const fe = [],
    ma = [],
    z = (i) => {
      const x = Math.sin(i * 91.7) * 43758.5;
      return x - Math.floor(x);
    };
  let n = 0;
  for (const s of [0, 1]) {
    const eins = (u, r, f, l, b) => {
      fe.push(s, u, r, f);
      ma.push(l * (0.95 + 0.1 * z(++n)), b, z(n + 200), 0);
    };
    for (let i = 0; i < 15; i++) {
      const u = i / 15;
      eins(0.02 + 0.93 * u, 0, 0, 0.4 + 0.16 * Math.sin(u * 2.6), 0.064);
    }
    for (let i = 0; i < 11; i++) {
      const f = (i + 1) / 11;
      eins(0.955 + 0.045 * f, 0, f, 0.66 + 0.4 * Math.sin(f * 2.5 + 0.3), 0.052 - 0.016 * f);
    } // arm, then hand
    for (let i = 0; i < 20; i++) {
      const u = i / 19;
      eins(0.02 + 0.96 * u, 1, Math.max(0, u - 0.8) * 3.4, 0.25 + 0.09 * u, 0.05);
    }
    for (let i = 0; i < 24; i++) {
      const u = i / 23;
      eins(0.02 + 0.97 * u, 2, Math.max(0, u - 0.85) * 4, 0.135 + 0.05 * u, 0.04);
    }
    for (let i = 0; i < 30; i++) {
      const u = i / 29;
      eins(0.0 + 0.97 * u, 3, 1, 0.085 + 0.035 * u, 0.022);
    }
  }
  g.setAttribute('feder', new THREE.InstancedBufferAttribute(new Float32Array(fe), 4));
  g.setAttribute('gross', new THREE.InstancedBufferAttribute(new Float32Array(ma), 4));
  g.instanceCount = n;
  const m = still(
    new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: E,
        vertexShader: /* glsl */ `attribute vec4 feder, gross; uniform mat4 hin4; uniform vec3 S0[2], S1[2], S2[2], folgt[2], hinten; uniform float falt, time; varying vec2 vU; varying vec4 vF; varying vec3 vL, vN;
      void main(){ int k=int(feder.x+.5); vec3 a=S0[k], b=S1[k], c=S2[k]; float u=feder.y, v=1.-u; vec3 B=a*v*v+b*2.*u*v+c*u*u, arm=normalize(mix(b-a,c-b,u)+1e-4); float se=feder.x<.5?-1.:1.; vec3 ru=normalize(hinten-arm*dot(hinten,arm)*.86), no=normalize(cross(ru,arm))*se; if(no.y<0.&&abs(no.y)>.2) no=-no;
        float fan=feder.w; float w=mix(.16*u,mix(.34,1.70,fan),step(.001,fan)); if(feder.z>2.5) w=.95; w=mix(w,w*.16-.10,falt); vec3 D=normalize(ru*cos(w)+arm*sin(w)); // how the fan opens: from straight back at the elbow to nearly straight out at the last feather
        vec3 q=normalize(cross(no,D)); float dreh=.20*(1.-feder.z*.3); vec3 q2=q*cos(dreh)+no*sin(dreh); float s=position.y, l=gross.x*mix(1.,.86,falt), br=gross.y*(.42+.58*smoothstep(0.,.32,s))*(1.-pow(s,7.)); float bieg=s*s*l; // the tips come after
        vec3 nach=folgt[k]*(.35+.65*u+.6*fan); vec3 P=B+D*(s*l-.02)+q2*(position.x*br+.05*l*s*s*se*(1.-2.*step(.5,feder.z)*.0))+no*(.012*feder.z+.004*sin(feder.y*90.)-.05*bieg*(1.-falt))-nach*bieg+no*.012*sin(time*7.+feder.y*31.+gross.z*6.)*s*s*(.4+fan); P+=D*0.;
        vU=vec2(position.x,s); vF=vec4(feder.z,fan,gross.z,u); vN=no; vec4 e=viewMatrix*hin4*vec4(P,1.); vL=P; gl_Position=projectionMatrix*e; }`,
        fragmentShader: /* glsl */ `varying vec2 vU; varying vec4 vF; varying vec3 vL, vN; uniform float hell, da, glanz, falt; ${HIMMEL}
      void main(){ float s=vU.y, t=vU.x, q=abs(t), x0=s*30.-q*5., fw=fwidth(x0); float kante=smoothstep(1.,.80,q+.05*sin(s*41.+vF.z*40.)), ast=.5+.5*cos(x0*6.2832), fein=mix(ast,.5,smoothstep(.08,.30,fw)); float spalt=1.-.85*smoothstep(.84,.99,.5+.5*sin(s*11.+vF.z*50.+q*2.))*smoothstep(.35,.95,q)*smoothstep(.25,.6,s); // where barbs have parted
        float kiel=exp(-t*t*mix(120.,500.,s))*(1.-.55*s), wurzel=smoothstep(0.,vF.x<.5?.05:.20,s), spitze=smoothstep(1.,.86,s), reihe=vF.x/3.; float a=kante*spalt*wurzel*spitze*mix(.78,.26,smoothstep(.35,1.,s)*(1.-reihe))*(.86+.14*fein); a=max(a,kiel*spitze*wurzel*.9);
        float lauf=exp(-pow((fract(time*.13+vF.w*.8+vF.z*.15)-s)*4.,2.)), atem=.90+.10*sin(time*1.1+vF.w*5.); vec3 glut2=vec3(.17,.055,.035), gold=vec3(.66,.28,.07), blass=vec3(.86,.55,.30), rose=vec3(.62,.38,.62);
        float schatten=mix(.12,1.,smoothstep(-1.,.45,t))*mix(1.,.40,smoothstep(.55,.0,s)*(1.-reihe)); // each lies in the shadow of the one before, and under the next row
        vec3 c=mix(gold,blass,smoothstep(.10,.80,s)); c=mix(c,rose,.45*vF.y*smoothstep(.45,1.,s)*(1.-reihe)); c=mix(glut2,c,schatten); c*=(.60+.22*fein)*atem; float rand2=smoothstep(.45,.95,t)*smoothstep(.1,.5,s); c+=vec3(1.,.70,.36)*(kiel*.46+rand2*.42+lauf*(.10+.26*fein)+glanz*.25*s)+vec3(1.,.86,.66)*.55*smoothstep(.72,1.,s)*(1.-reihe*.6); // light runs along quill and edge and gathers in the tips c+=sonne*.10*s; c+=vec3(.55,.62,1.)*blitz.w*.22;
        vec2 z=floor(vec2(s*30.,t*3.)); float r=fract(sin(dot(z,vec2(12.98,78.23))+vF.z*91.)*43758.5); c+=vec3(1.5,1.2,.8)*step(.955,r)*(.5+.5*sin(time*4.+r*500.))*(1.-min(1.,length(fract(vec2(s*30.,t*3.))-.5)*2.2))*1.2; a*=da; if(a<.004) discard; gl_FragColor=vec4(c*mix(.74,.58,sterne),1.); ${AUSGABE} gl_FragColor=vec4(gl_FragColor.rgb*a*hell,a*hell*.74); }`,
      }),
    ),
  );
  m.visible = false;
  // ---- the wind
  const wg = new THREE.InstancedBufferGeometry(),
    WN = mobil ? 60 : 130;
  wg.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
  wg.setIndex([0, 1, 2, 2, 1, 3]);
  const wo = new Float32Array(WN * 4);
  for (let i = 0; i < WN; i++) wo.set([z(i + 1) * 6.283, 1.6 + 7 * z(i + 301) ** 1.3, z(i + 601), z(i + 901)], i * 4);
  wg.setAttribute('ort', new THREE.InstancedBufferAttribute(wo, 4));
  wg.instanceCount = WN;
  const W = {
      ...U,
      weht: { value: 0 },
      weg: { value: 0 },
      lang: { value: 1 },
      wohin: { value: new V(0, 0, -1) },
      kopf: { value: new V() },
    },
    wind = still(
      new THREE.Mesh(
        wg,
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          depthTest: false,
          side: THREE.DoubleSide,
          fog: false,
          blending: THREE.AdditiveBlending,
          uniforms: W,
          vertexShader: `attribute vec4 ort; uniform mat4 hin4; uniform vec3 wohin, kopf; uniform float weg, lang, weht; varying vec2 vU; varying float vA; void main(){ vec3 a=normalize(cross(wohin,abs(wohin.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))), b=cross(a,wohin); float t=fract(ort.z-weg/44.)*44.-14.; vec3 M=kopf+(a*cos(ort.x)+b*sin(ort.x))*ort.y; vec3 P=M+wohin*(t+position.y*lang*(.5+ort.w)); vec3 q=normalize(cross(wohin,P-kopf)); P+=q*position.x*.0055*(1.+.14*max(t,0.)); vU=vec2(position.x,position.y); vA=weht*(.25+.75*ort.w)*smoothstep(-14.,-6.,t)*smoothstep(30.,14.,t); gl_Position=projectionMatrix*viewMatrix*hin4*vec4(P,1.); }`,
          fragmentShader: `varying vec2 vU; varying float vA; uniform float hell; uniform vec3 decke; void main(){ float a=(1.-vU.x*vU.x)*sin(vU.y*3.1416)*vA*hell; if(a<.003) discard; gl_FragColor=vec4((vec3(.66,.74,.92)+decke*.8)*a,1.); }`,
        }),
      ),
    );
  wind.visible = false;
  const alt = [new V(), new V()],
    _a = new V(),
    _b = new V(),
    seit = new V();
  let warm = false;
  return {
    m,
    bild(dt, { da, L, R, auge, blick, N = null, hell = 1, sturz = 0, offen = 1, tempo = 0, schlag = 0, richtung = null }) {
      W.weht.value = zu(W.weht.value, smooth(26, 60, tempo) * 0.75, dt, 3) * (da > 0.01 || tempo > 30 ? 1 : 0);
      wind.visible = W.weht.value > 0.01;
      if (wind.visible) {
        W.weg.value = (W.weg.value + tempo * dt) % 4400;
        W.lang.value = 0.25 + tempo * 0.035;
        W.kopf.value.copy(auge);
        if (richtung) W.wohin.value.copy(richtung).normalize();
      }
      E.da.value = zu(E.da.value, da, dt, 4);
      m.visible = E.da.value > 0.01 && !!L && !!R;
      if (!m.visible) {
        warm = false;
        return;
      }
      E.falt.value = zu(E.falt.value, Math.max(sturz, 1 - offen) * 0.9, dt, 6);
      E.glanz.value = zu(E.glanz.value, schlag, dt, 9);
      // which way his body faces: across the two hands when they are far apart, otherwise where he looks
      _a.set(blick.x, 0, blick.z);
      if (_a.lengthSq() < 0.01) _a.set(0, 0, -1);
      _a.normalize();
      _b.set(R.x - L.x, 0, R.z - L.z);
      if (_b.length() > 0.7) {
        _b.normalize();
        seit.set(_b.z, 0, -_b.x);
        if (seit.dot(_a) > -0.2) _a.lerp(seit, 0.65).normalize();
      }
      E.hinten.value.lerp(_b.copy(_a).negate(), warm ? 1 - Math.exp(-dt * 6) : 1).normalize();
      seit.set(-E.hinten.value.z, 0, E.hinten.value.x).negate();
      for (const [i, h, s] of [
        [0, L, -1],
        [1, R, 1],
      ]) {
        const S = E.S0.value[i],
          M = E.S1.value[i],
          H = E.S2.value[i];
        S.copy(auge).addScaledVector(seit, -s * -0.17 * 1);
        S.copy(auge).addScaledVector(_b.set(E.hinten.value.z, 0, -E.hinten.value.x), s * 0.17);
        S.y -= 0.24;
        S.addScaledVector(E.hinten.value, 0.06);
        if (!warm) alt[i].copy(h);
        H.copy(h);
        M.addVectors(S, H).multiplyScalar(0.5);
        M.addScaledVector(E.hinten.value, 0.1);
        M.y -= 0.05;
        _a.subVectors(h, alt[i]).multiplyScalar(1 / Math.max(dt, 0.008));
        alt[i].copy(h);
        const l = _a.length();
        if (l > 5) _a.multiplyScalar(5 / l);
        E.folgt.value[i].lerp(_a.multiplyScalar(0.2), 1 - Math.exp(-dt * 11));
      }
      // sparks that come loose from the tips and stay behind in the air
      if (N) {
        const t = U.time.value,
          n = mobil ? 26 : 60,
          zu_ = 1 - E.falt.value * 0.5;
        for (const [i, s] of [
          [0, -1],
          [1, 1],
        ]) {
          const S = E.S0.value[i],
            H = E.S2.value[i];
          for (let j = 0; j < n; j++) {
            const q = (z(j + 40) + t * (0.35 + 0.4 * z(j + 80))) % 1,
              u = 0.25 + 0.75 * z(j + 120) ** 0.6,
              a = E.da.value * hell * Math.sin(Math.PI * Math.min(1, q * 1.6 + 0.02)) * (1 - q) * (0.5 + 0.5 * E.glanz.value + 0.3 * z(j)),
              l = (0.38 + 0.4 * u) * zu_ + q * (0.5 + tempo * 0.02);
            _a.lerpVectors(S, H, u).addScaledVector(E.hinten.value, l);
            N.put(
              _a.x + (z(j + 160) - 0.5) * 0.12 * (1 + 3 * q) + (u > 0.9 ? s * z(j + 7) * 0.5 * zu_ : 0),
              _a.y + (z(j + 200) - 0.5) * 0.1 * (1 + 3 * q) - 0.1 * q,
              _a.z,
              1.1 * a,
              0.68 * a,
              0.3 * a,
              0.006 + 0.008 * z(j + 240),
            );
          }
        }
      }
      warm = true;
    },
  };
}
