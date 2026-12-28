// The sea of stars as a world behind a door, and a game in it: a dark sea under the Milky Way, and stars that belong together. Hold the trigger and lead the light from one to the next.
// When the last line stands, the whale that was drawn there wakes up, dives, passes below the visitor's feet and leaps in the sunrise. Then it is night again.
// Nothing happens without the trigger, and nothing follows the visitor: the stars stand where they are, far outside. The whale itself comes from the film (sea of stars, 27 December 2026).
// The same calls as welt/universum.js and welt/musikraum.js: tuer, offen, bild, drin, lade, entlade, raum, stelle, bediene, tu, ziele, aus, raus.
import { THREE } from '../../vendor/iwsdk.js';
import { geteilt, mobil, AUGE, AUSGABE, RAUSCH_BILD, rauschBild, wuerfler } from '../luft.js';
import { T } from '../sprache.js';
import { Loewe, Rabe } from '../leben.js';
import { TUERBLICK } from './universum.js';
const V = THREE.Vector3,
  W_ = Math.PI / 180,
  lerp = (a, b, x) => a + (b - a) * x,
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  smooth = (a, b, x) => {
    x = clamp((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  },
  zu = (x, z, dt, k) => x + (z - x) * (1 - Math.exp(-dt * k));
// Everything is written in the measures of the sea: metres, y = 0 is the water, -z is where the visitor looked when he came in. hin4 leads from there into the room, kehr4 back
const AUGE_M = `(kehr4*vec4(${AUGE},1.)).xyz`;

const LICHT = /* glsl */ `
  uniform float time, dawn; uniform vec3 sun; uniform sampler2D karte; ${RAUSCH_BILD}
  float rockAt(float a){ float h=0.; for(int l=0;l<2;l++){ float n=l==0?17.:26., x=a/6.2831853*n+(l==0?.0:.37), c=floor(x), f=x-c, id=mod(c,n)+float(l)*71.3; float on=step(l==0?.52:.45,hs(vec2(id,3.1))), w=(.10+.20*hs(vec2(id,7.7)))*(l==0?1.:.8), m=.35+.3*hs(vec2(id,1.3)), q=abs(f-m+.012*sin(a*230.))/w;
    float t=(l==0?.055+.13*pow(hs(vec2(id,5.9)),1.7):.02+.05*hs(vec2(id,9.1))); q+=.10*(rs(vec2(a*70.,id))-.5); float top=1.-pow(clamp(q,0.,1.),1.5), spl=.62+.38*smoothstep(.25,.75,rs(vec2(a*38.+id*7.,2.))); h=max(h,on*t*top*spl*(.86+.14*rs(vec2(a*150.,id)))*1.35); } return h; }
  vec3 mistColor(vec3 r){ float s=max(dot(normalize(vec3(r.x,0.,r.z)),normalize(vec3(sun.x,0.,sun.z))),0.); return mix(vec3(.012,.055,.075),mix(vec3(.30,.20,.30),vec3(1.05,.50,.24),pow(s,2.2)),dawn); }`;
// what lies behind everything and hardly moves: painted once into a picture, and again only while the morning comes or goes
const GRUND_F = /* glsl */ `precision highp float; varying vec2 u; ${LICHT}
  void main(){ float a=(u.x*2.-1.)*3.14159265, e=u.y*u.y*1.5707963; vec3 r=vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e)); float up=r.y, s=max(dot(r,sun),0.);
    vec3 n=mix(vec3(.0028,.011,.021),vec3(.0005,.0013,.0065),smoothstep(0.,.55,up));
    if(dawn<.999){ vec3 pole=normalize(vec3(.62,.42,.50)); float d=dot(r,pole), cloud=fb3(r*3.1+2.), dust=fb3(r*8.3+9.), way=exp(-pow(d+.10*(cloud-.5),2.)*15.), rift=smoothstep(.05,.22,abs(d+.03+.16*(dust-.5)))*.75+.25;
      vec3 milk=mix(vec3(.05,.22,.27),vec3(.42,.36,.30),smoothstep(.35,.75,cloud))*(.25+1.5*dust*dust)*way*rift; milk+=vec3(.02,.13,.13)*exp(-pow(d-.25,2.)*9.)*cloud*cloud*1.4; n+=milk*.34;
      n+=vec3(.010,.062,.082)*exp(-up*13.)*(.6+.7*fb(vec2(sin(a)*3.,up*6.+cos(a)*2.))); }
    vec3 m=mix(vec3(1.10,.46,.17),vec3(.62,.27,.30),smoothstep(0.,.16,up)); m=mix(m,vec3(.15,.17,.36),smoothstep(.08,.42,up)); m=mix(m,vec3(.018,.050,.15),smoothstep(.3,.95,up)); m*=.40+.60*pow(max(dot(normalize(vec3(r.x,.3*r.y,r.z)),normalize(vec3(sun.x,0.,sun.z)))*.5+.5,0.),1.6);
    if(dawn>.01&&up<.76){ vec2 q=vec2(a*2.4,up*11.); float c1=smoothstep(.44,.80,fb(q+vec2(0.,fb(q*.7)*1.6)))*smoothstep(.015,.10,up)*smoothstep(.75,.22,up)*smoothstep(3.14,2.7,abs(a)); m=mix(m,mix(vec3(.30,.20,.34),vec3(1.35,.56,.24),pow(s,3.)*.9+.12*smoothstep(.4,.1,up)),c1*.62); }
    gl_FragColor=vec4(mix(n,m,dawn),1.); }`;
const DOM_F = /* glsl */ `
  uniform mat4 hin4, kehr4; uniform vec3 orb, orbColor; uniform float orbLight, lampR, hell, wach; uniform vec4 waves[8], lamps[6]; varying vec3 spot; ${LICHT} ${TUERBLICK}
  vec3 sky(vec3 r, float lod){ float up=max(r.y,0.), a=atan(r.x,-r.z), s=max(dot(r,sun),0.); vec3 c=textureLod(karte,vec2(a/6.2831853+.5,sqrt(asin(min(up,1.))/1.5707963)),lod).rgb;
    if(dawn>.01) c+=(vec3(1.,.55,.24)*(pow(s,9.)*.24+pow(s,90.)*.5+pow(s,1400.)*1.6)*smoothstep(.2,1.,dawn)+vec3(1.,.82,.55)*smoothstep(.99965,.99982,s)*5.*smoothstep(.55,.8,dawn))*dawn;
    float h=up<.27?rockAt(a):0.; if(h>up-.003&&h>0.){ float in_=smoothstep(h+.0022,h-.0022,up), low=exp(-up*15.6); vec3 rock=mix(vec3(.0015,.006,.010),vec3(.055,.045,.085),dawn)*(.6+.8*rs(vec2(a*120.,up*90.))); rock+=mix(vec3(.02,.09,.11),vec3(.5,.2,.1),dawn)*smoothstep(.012,.0,h-up)*.35; c=mix(c,mix(rock,mistColor(r)*.8,low*.85+.10),in_); }
    if(up<.24){ float bank=fb(vec2(a*5.+time*.006,up*22.-time*.01)); c=mix(c,mistColor(r)*(.75+.7*bank),exp(-up*24.)*(.45+.65*bank)); }
    return c; }
  void main(){ vec3 A=${AUGE}; float da=1.; if(tuerMass.w>.5){ vec3 q=durchTuer(A,spot); if(q.z<0.) discard; if(q.z<1.5) da=inTuer(q.xy); if(da<=0.) discard; }
    vec3 eye=(kehr4*vec4(A,1.)).xyz, r=normalize(mat3(kehr4)*(spot-A)), c;
    if(r.y>0.) c=sky(r,0.);
    else { float way=max(eye.y,.02)/max(-r.y,1e-4); vec2 p=eye.xz+r.xz*way; float near=exp(-way*.055), mid=exp(-way*.011);
      vec2 w=(vec2(ra(vec3(p*1.5,time*.38)),ra(vec3(p*1.5+40.,time*.38)))-.5)*near; w+=(vec2(ra(vec3(p*.33,time*.21)),ra(vec3(p*.33+17.,time*.21)))-.5)*1.1*mid; w+=(vec2(ra(vec3(p*.05,time*.1)),ra(vec3(p*.05+9.,time*.1)))-.5)*.32*exp(-way*.003); float foam=0.;
      if(wach>.5) for(int i=0;i<8;i++){ float age=time-waves[i].z, S=waves[i].w; if(age>0.&&age<9.&&S>0.){ vec2 d=p-waves[i].xy; float l=length(d), W=.07+S*1.75, x=(l-age*(.8+S*8.8))/W, e=exp(-age*.55); float k=(exp(-x*x)+.55*exp(-pow(x+2.6,2.))+.3*exp(-pow(x+5.,2.)))*e; w+=d/max(l,.01)*(exp(-x*x)*-x+.5*exp(-pow(x+2.6,2.))*-(x+2.6))*e*1.6; foam+=k*(.3+.7*S)*(.35+.9*ra(vec3(p*(2.6/W),age))); } }
      vec3 N=normalize(vec3(w.x*.095,1.,w.y*.095)), m=reflect(r,N); m.y=abs(m.y)+.002; m=normalize(m); float graze=pow(1.-min(1.,abs(r.y)),4.);
      c=sky(m,1.)*mix(.30,mix(.62,.96,dawn),graze); c+=mix(vec3(.0006,.0055,.0085),vec3(.020,.030,.060),dawn)*(1.-graze); vec3 glow=mix(vec3(.16,.85,.95),vec3(.45,.95,.95),dawn); c+=glow*foam*.42;
      float lampSum=0.; if(wach>.5) for(int i=0;i<6;i++){ vec3 l=lamps[i].xyz-vec3(p.x,0.,p.y); float R=lampR+abs(lamps[i].y)*.6; lampSum+=lamps[i].w/(1.+dot(l,l)/(R*R*.35)); }
      if(lampSum>.004){ vec2 cq=p*1.15+vec2(time*.10,-time*.07); cq+=.55*vec2(fb(p*.9+time*.14),fb(p*.9+5.-time*.12)); float k1=1.-abs(2.*rs(cq*1.35)-1.), k2=1.-abs(2.*rs(cq*1.9+vec2(4.7,-time*.13))-1.), ca=pow(k1*k2,4.5)*exp(-way*.045), cl=fb(p*.28+time*.04); c+=glow*lampSum*(.03+.34*cl*cl+.75*ca)*.62; }
      float gl=pow(max(dot(m,sun),0.),220.)*smoothstep(.55,1.,dawn); c+=vec3(1.,.62,.32)*gl*dawn*1.1*(.4+1.6*smoothstep(.45,.75,ra(vec3(p*vec2(2.2,.9),time*.9))));
      vec3 o=orb-vec3(p.x,0.,p.y); c+=orbColor*orbLight*.075/(1.+dot(o,o)*1.6); c=mix(c,mistColor(r)*.62,smoothstep(60.,900.,way)*.8); }
    gl_FragColor=vec4(c,1.); ${AUSGABE} gl_FragColor=vec4(gl_FragColor.rgb*da*hell,da*hell); }`;

export async function baueSternenmeer(maler, szene, { klang = null, musik = null, schrift = true } = {}) {
  const gruppe = new THREE.Group(),
    hinter = new THREE.Group(),
    tier = new THREE.Group();
  gruppe.name = 'sternenmeer';
  gruppe.visible = tier.visible = false;
  hinter.renderOrder = -2;
  gruppe.add(hinter);
  szene.add(gruppe, tier); // the whale stands beside the group, because groups are drawn in the order of their own number
  const z0 = wuerfler(77),
    leer = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  leer.needsUpdate = true;
  const SUN = new V(0.27, -0.06, -1).normalize(),
    U = {
      time: { value: 100 },
      pixels: geteilt.pix,
      rauschBild,
      karte: { value: leer },
      hin4: { value: new THREE.Matrix4() },
      kehr4: { value: new THREE.Matrix4() },
      tuerKehr: { value: new THREE.Matrix4() },
      tuerMass: { value: new THREE.Vector4(0.65, 2.36, 0.65, 0) },
      hell: { value: 0 },
      dawn: { value: 0 },
      sun: { value: SUN },
      wach: { value: 0 },
      orb: { value: new V(0, -99, 0) },
      orbColor: geteilt.orbFarbe,
      orbLight: geteilt.orbLicht,
      flash: { value: 0 },
      lampR: { value: 3 },
      lamps: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -99, 0, 0)) },
      waves: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0)) }, // the glow of the whale on the water; big rings: x, z, birth, strength
    };
  let nr = 0;
  const still = (o, wohin = gruppe, ord = nr++) => {
    o.frustumCulled = false;
    o.raycast = () => {};
    o.renderOrder = 18 + ord * 0.01;
    wohin.add(o);
    return o;
  };
  const BASIS = 'uniform mat4 hin4,kehr4; ',
    stoff = (o) => new THREE.ShaderMaterial({ ...o, vertexShader: BASIS + o.vertexShader, fragmentShader: BASIS + o.fragmentShader });
  const nacht = still(
    new THREE.Mesh(
      new THREE.SphereGeometry(700, 24, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'void main(){ gl_FragColor=vec4(.0006,.002,.006,1.); }',
      }),
    ),
    hinter,
  );
  nacht.visible = false;
  const dom = still(
    new THREE.Mesh(
      new THREE.SphereGeometry(600, 48, 32),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: U,
        vertexShader:
          'varying vec3 spot; void main(){ vec4 w=modelMatrix*vec4(position,1.); spot=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
        fragmentShader: DOM_F,
      }),
    ),
  );
  const ziel = new THREE.WebGLRenderTarget(mobil ? 1024 : 2048, mobil ? 256 : 512, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  });
  ziel.texture.wrapS = THREE.RepeatWrapping;
  const malSzene = new THREE.Scene(),
    malKamera = new THREE.Camera(),
    blatt = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        uniforms: { time: U.time, dawn: U.dawn, sun: U.sun, karte: { value: leer }, rauschBild },
        vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader: GRUND_F,
      }),
    );
  blatt.frustumCulled = false;
  malSzene.add(blatt);
  let gemalt = -1;
  const male = () => {
    const alt = maler.getRenderTarget(),
      xr = maler.xr.enabled,
      auto = maler.autoClear;
    maler.xr.enabled = false;
    maler.autoClear = false;
    maler.setRenderTarget(ziel);
    maler.render(malSzene, malKamera);
    maler.setRenderTarget(alt);
    maler.xr.enabled = xr;
    maler.autoClear = auto;
    U.karte.value = ziel.texture;
    gemalt = U.dawn.value;
  };

  const GLOW = `varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(f*(exp(-d*22.)*.7*smoothstep(.25,.12,d)+exp(-d*110.)*.95),1.); ${AUSGABE} }`;
  const points = (attrs, n, uniforms, vertexShader, fragmentShader, ord, wohin = gruppe) => {
    const g = new THREE.BufferGeometry();
    for (const [k, [a, s]] of Object.entries(attrs)) g.setAttribute(k, a.isBufferAttribute ? a : new THREE.BufferAttribute(a, s));
    g.setDrawRange(0, n);
    return still(
      new THREE.Points(
        g,
        stoff({
          transparent: true,
          depthWrite: false,
          depthTest: wohin === tier,
          fog: false,
          blending: THREE.AdditiveBlending,
          uniforms,
          vertexShader,
          fragmentShader,
        }),
      ),
      wohin,
      ord,
    );
  };
  // the door cuts whatever lies behind it: how much of a point is seen
  const LOCH = `${TUERBLICK} float loch(vec3 P){ if(tuerMass.w<.5) return 1.; vec3 q=durchTuer(${AUGE},(hin4*vec4(P,1.)).xyz); return q.z<0.?0.:q.z<1.5?inTuer(q.xy):1.; }`;
  // ---- the stars, once in the sky and once in the water
  {
    const n = mobil ? 3000 : 9000,
      dir = new Float32Array(n * 3),
      kind = new Float32Array(n * 4),
      pole = new V(0.62, 0.42, 0.5).normalize(),
      d = new V();
    for (let i = 0; i < n;) {
      d.set(z0() * 2 - 1, z0(), z0() * 2 - 1);
      const l = d.length();
      if (l > 1 || l < 0.1) continue;
      d.divideScalar(l);
      if (d.y < 0.015) continue;
      if (i % 5 < 3 && Math.exp(-(d.dot(pole) ** 2) * 22) < z0()) continue;
      dir.set([d.x, d.y, d.z], i * 3);
      const b = z0();
      kind.set([0.16 + 0.35 * b + 2.6 * b ** 34, z0(), z0(), 0], i * 4);
      i++;
    }
    for (const down of [0, 1])
      points(
        { position: [dir, 3], kind: [kind, 4] },
        n,
        { ...U, down: { value: down }, ruhig: { value: 1 } },
        `attribute vec4 kind; uniform float pixels, down, hell; varying vec3 f; ${LICHT} ${LOCH}
      void main(){ vec3 r=position, e=${AUGE_M}; float a=atan(r.x,-r.z), h=(.72+.28*sin(time*(1.2+3.*kind.z)+kind.y*50.))*smoothstep(.0,.10,r.y)*(1.-dawn*(.90+.1*smoothstep(.95,.45,r.y))); if(r.y<.27&&rockAt(a)>r.y) h=0.; h*=smoothstep(.03,.22,r.y);
        if(down>.5){ r.y=-r.y; r.x+=(ra(vec3(a*40.,time*.8,kind.y*9.))-.5)*.022; r.y+=(ra(vec3(a*31.,time*.9,4.+kind.y*9.))-.5)*.034; h*=.55*(.45+.55*smoothstep(1.,.2,-r.y))*(.55+.45*ra(vec3(a*20.,time*1.6,kind.z*30.))); }
        vec3 P=e+r*500.; h*=loch(P)*hell; gl_Position=projectionMatrix*viewMatrix*hin4*vec4(P,1.); gl_PointSize=clamp((2.3+3.0*kind.x)*pixels/540.,1.3,22.*max(1.,pixels/540.));
        f=mix(vec3(.55,.86,1.),vec3(1.,.80,.58),smoothstep(.55,1.,kind.y))*h*(.45+1.5*kind.x); if(h<.004) gl_Position=vec4(0.,0.,9.,1.); }`,
        GLOW,
      );
  }
  // ---- a pool of sparks with weight: spray, plankton, everything that flies off
  const M = mobil ? 5000 : 18000,
    sp = {
      p: new Float32Array(M * 3),
      v: new Float32Array(M * 3),
      a: new Float32Array(M * 4),
      c: new Float32Array(M * 3),
      g: new Float32Array(M),
      life: new Float32Array(M),
      next: 0,
      wach: 0,
    };
  const spP = new THREE.BufferAttribute(sp.p, 3),
    spA = new THREE.BufferAttribute(sp.a, 4),
    spC = new THREE.BufferAttribute(sp.c, 3),
    gischt = [];
  for (const b of [spP, spA, spC]) b.setUsage(THREE.DynamicDrawUsage);
  for (const down of [0, 1])
    gischt.push(
      points(
        { position: [spP, 3], look: [spA, 4], tint: [spC, 3] },
        M,
        { ...U, down: { value: down } },
        `attribute vec4 look; attribute vec3 tint; uniform float pixels, time, down; varying vec3 f; void main(){ float a=look.x; vec3 P=position; float h=a*look.z*(.7+.3*sin(time*9.+look.w*60.)); if(down>.5){ if(P.y<.0) h=0.; P.y=-P.y; P.x+=.02*sin(P.y*9.+time*2.)*min(1.,-P.y); h*=.4; } else if(P.y<0.) h*=.55*exp(P.y*.12);
    vec4 v=viewMatrix*hin4*vec4(P,1.); gl_Position=projectionMatrix*v; float px=look.y*projectionMatrix[1][1]*pixels/max(-v.z,.05); gl_PointSize=clamp(px,1.3,60.*max(1.,pixels/540.)); f=tint*h*min(1.,px*px/1.7)*smoothstep(.1,.5,-v.z); if(h<.004) gl_Position=vec4(0.,0.,9.,1.); }`,
        GLOW,
        down ? 4 : 9,
        tier,
      ),
    );
  const spark = (x, y, z, vx, vy, vz, life, size, bright, weight, r, g, b) => {
    const i = sp.next;
    sp.next = (i + 1) % M;
    sp.wach = Math.max(sp.wach, life);
    sp.p[i * 3] = x;
    sp.p[i * 3 + 1] = y;
    sp.p[i * 3 + 2] = z;
    sp.v[i * 3] = vx;
    sp.v[i * 3 + 1] = vy;
    sp.v[i * 3 + 2] = vz;
    sp.life[i] = life;
    sp.a[i * 4] = 1;
    sp.a[i * 4 + 1] = size;
    sp.a[i * 4 + 2] = bright;
    sp.a[i * 4 + 3] = z0();
    sp.g[i] = weight;
    sp.c[i * 3] = r;
    sp.c[i * 3 + 1] = g;
    sp.c[i * 3 + 2] = b;
  };
  const fly = (dt) => {
    for (const g of gischt) g.visible = sp.wach > 0;
    if (sp.wach <= 0) return;
    sp.wach -= dt;
    for (let i = 0; i < M; i++) {
      const l = sp.life[i];
      if (l <= 0) continue;
      const k = i * 3,
        w = sp.g[i],
        drag = Math.exp(-dt * (w > 0 ? 0.25 : 0.9));
      sp.life[i] = l - dt;
      if (l - dt <= 0) {
        sp.a[i * 4] = 0;
        continue;
      }
      sp.v[k] *= drag;
      sp.v[k + 2] *= drag;
      sp.v[k + 1] = sp.v[k + 1] * drag - w * dt;
      sp.p[k] += sp.v[k] * dt;
      sp.p[k + 1] += sp.v[k + 1] * dt;
      sp.p[k + 2] += sp.v[k + 2] * dt;
      if (w > 0 && sp.p[k + 1] < 0 && sp.v[k + 1] < 0) {
        sp.life[i] = Math.min(sp.life[i], 0.25);
        sp.v[k + 1] = 0;
        sp.v[k] *= 0.3;
        sp.v[k + 2] *= 0.3;
        sp.p[k + 1] = 0.01;
      }
      sp.a[i * 4] = Math.min(1, sp.life[i] / 0.5);
    }
    spP.needsUpdate = spA.needsUpdate = spC.needsUpdate = true;
  };
  let waveAt = 0;
  const wave = (x, z, s) => {
    U.waves.value[(waveAt = (waveAt + 1) % 8)].set(x, z, U.time.value, s);
  };

  // ---- the whale. Its plan is written in its own measures: x to the side, y up, z from the nose (0) to the tail (1). A chain of places along its way bends it.
  const PROFILE = [
    [0, 0.01, 0.006, 0.012],
    [0.012, 0.026, 0.014, 0.026],
    [0.05, 0.045, 0.026, 0.045],
    [0.11, 0.06, 0.038, 0.064],
    [0.19, 0.076, 0.05, 0.083],
    [0.28, 0.089, 0.064, 0.096],
    [0.38, 0.093, 0.076, 0.096],
    [0.48, 0.086, 0.079, 0.083],
    [0.58, 0.07, 0.073, 0.063],
    [0.68, 0.05, 0.06, 0.046],
    [0.78, 0.031, 0.044, 0.033],
    [0.87, 0.018, 0.03, 0.022],
    [0.94, 0.011, 0.015, 0.011],
    [0.975, 0.005, 0.006, 0.005],
    [1, 0.0008, 0.0008, 0.0008],
  ];
  const prof = (s, c) => {
    let i = 0;
    while (i < PROFILE.length - 2 && PROFILE[i + 1][0] < s) i++;
    const g = (k) => PROFILE[clamp(k, 0, PROFILE.length - 1)],
      a = g(i),
      b = g(i + 1),
      h = b[0] - a[0],
      x = clamp((s - a[0]) / h),
      p = g(i - 1),
      q = g(i + 2),
      ma = i ? ((b[c] - p[c]) / (b[0] - p[0])) * h : (b[c] - a[c]) * 1.6,
      mb = i < PROFILE.length - 2 ? ((q[c] - a[c]) / (q[0] - a[0])) * h : b[c] - a[c],
      x2 = x * x,
      x3 = x2 * x;
    return Math.max(0.0005, (2 * x3 - 3 * x2 + 1) * a[c] + (x3 - 2 * x2 + x) * ma + (-2 * x3 + 3 * x2) * b[c] + (x3 - x2) * mb);
  };
  const hull = (s, w, o = new V()) => {
    const c = Math.cos(w),
      n = Math.sin(w),
      up = n > 0;
    let y = n * prof(s, up ? 2 : 3),
      x = c * prof(s, 1);
    if (!up) x *= 1 - 0.1 * n * n;
    if (up) y *= 1 - 0.2 * Math.abs(c) * smooth(0.3, 0.1, s);
    const fin = Math.exp(-(((s - 0.655) / 0.03) ** 2)) * (s < 0.655 ? 1 : 0.9);
    if (up) y += fin * 0.022 * Math.pow(Math.max(0, n), 26);
    return o.set(x, y, s);
  };
  const FIN = { len: 0.29, root: [0.07, -0.042, 0.27] };
  const finAt = (side, r, c, over, o = new V()) => {
    const chord = 0.074 * (1 - 0.55 * r) * Math.sqrt(clamp(1 - Math.pow(r, 7))) * (0.75 + 0.25 * smooth(0, 0.12, r)),
      lead = 0.2 * Math.pow(r, 1.35) * FIN.len * 1.6 + 0.0035 * Math.sin(r * 44) * (1 - r) * (c < 0.3 ? 1 - c / 0.3 : 0),
      t = 0.011 * (1 - 0.75 * r) * Math.sin(Math.PI * Math.sqrt(clamp(c))) * over;
    return o.set(side * r * FIN.len, t, lead + (c - 0.35) * chord);
  };
  const flukeAt = (side, r, c, over, o = new V()) => {
    const lead = 0.925 + 0.092 * Math.pow(r, 1.55),
      trail = 0.984 + 0.045 * Math.pow(Math.sin(Math.min(1, r * 1.05) * Math.PI * 0.62), 0.8) * (1 - 0.25 * r) + 0.028 * Math.pow(r, 3),
      t = 0.008 * (1 - 0.85 * r) * Math.sin(Math.PI * Math.sqrt(clamp(c))) * over;
    return o.set(
      side * (0.004 + r * 0.165),
      t + 0.012 * r * r,
      lerp(lead, lerp(Math.max(lead + 0.001, trail), lead + 0.001, Math.pow(r, 7)), c),
    );
  };
  const SP = 44,
    STEP = 1.09 / (SP - 1),
    spine = Array.from({ length: SP }, () => new V()),
    ups = Array.from({ length: SP }, () => new V(0, 1, 0));
  const W = {
    size: { value: 30 },
    form: { value: 0 },
    beat: { value: 0 },
    spread: { value: 0 },
    lift: { value: 0 },
    spine: { value: spine },
    ups: { value: ups },
    lights: { value: 1 },
    open: { value: 0 },
  };
  const BEND = /* glsl */ `
    uniform float time, size, beat, spread, lift, form; uniform vec3 spine[${SP}], ups[${SP}]; attribute vec3 norm; attribute vec4 part; // part: kind (0 body, 1 fin, 2 fluke), way along the limb, angle, chance
    void bend(vec3 q, vec3 n, out vec3 P, out vec3 N){
      if(part.x>.5&&part.x<1.5){ float sd=sign(q.x+1e-6), r=part.y, w=-.62+spread+(.42)*sin(beat*.5-r*1.5)*(.35+.65*r)+max(0.,sd*lift), cw=cos(w), sw=sin(w); q.xy=vec2(q.x*cw-sd*q.y*sw,sd*q.x*sw+q.y*cw); n.xy=vec2(n.x*cw-sd*n.y*sw,sd*n.x*sw+n.y*cw); q+=vec3(sd*${FIN.root[0]},${FIN.root[1]},${FIN.root[2]}); }
      float k=clamp(q.z/${STEP.toFixed(6)},0.,${(SP - 1.001).toFixed(3)}); int i=int(k); float f=k-float(i); int i0=max(i-1,0), i2=min(i+1,${SP - 1}), i3=min(i+2,${SP - 1});
      vec3 a=spine[i0], b=spine[i], c=spine[i2], d=spine[i3]; vec3 C=.5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f);
      vec3 T=normalize(mix(b-(i==0?2.*b-c:a),c-b,.5+.5*f)+mix(c-b,(i2==i3?c-b:d-c),.5*f)); T=-T; vec3 Up=normalize(mix(ups[i],ups[i2],f)); Up=normalize(Up-T*dot(Up,T)); vec3 R=cross(T,Up);
      P=C+size*(R*q.x+Up*q.y); N=normalize(R*n.x+Up*n.y-T*n.z);
    }`;
  const build = () => {
    // the surface: position, normal, part; triangles
    const pos = [],
      nor = [],
      part = [],
      ix = [],
      a = new V(),
      b = new V(),
      c = new V();
    const sheet = (nu, nv, f, kind) => {
      const at = pos.length / 3;
      for (let i = 0; i <= nu; i++)
        for (let j = 0; j <= nv; j++) {
          const u = i / nu,
            v = j / nv,
            e = 0.004;
          f(u, v, a);
          f(clamp(u + e) - (u + e > 1 ? e : 0) + (u + e > 1 ? e : 0), v, b);
          const du =
              u + e > 1
                ? f(u - e, v, b)
                    .sub(a)
                    .negate()
                    .clone()
                : f(u + e, v, b)
                    .sub(a)
                    .clone(),
            dv =
              v + e > 1
                ? f(u, v - e, c)
                    .sub(a)
                    .negate()
                    .clone()
                : f(u, v + e, c)
                    .sub(a)
                    .clone(),
            n = du.cross(dv).normalize();
          pos.push(a.x, a.y, a.z);
          nor.push(n.x, n.y, n.z);
          part.push(kind, u, v, 0);
          if (i < nu && j < nv) {
            const k = at + i * (nv + 1) + j;
            ix.push(k, k + 1, k + nv + 1, k + 1, k + nv + 2, k + nv + 1);
          }
        }
    };
    sheet(110, 56, (u, v, o) => hull(Math.pow(u, 1.25), v * Math.PI * 2, o), 0);
    for (const s of [1, -1])
      for (const t of [1, -1]) {
        const flip = s * t > 0;
        sheet(26, 10, (u, v, o) => finAt(s, u, flip ? v : 1 - v, t, o), 1);
        sheet(22, 12, (u, v, o) => flukeAt(s, u, flip ? v : 1 - v, t, o), 2);
      }
    return { pos, nor, part, ix };
  };
  const B = build(),
    body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
  body.setAttribute('norm', new THREE.Float32BufferAttribute(B.nor, 3));
  body.setAttribute('part', new THREE.Float32BufferAttribute(B.part, 4));
  body.setIndex(B.ix);
  const meshes = [];
  for (const down of [1, 0]) {
    const o = new THREE.Mesh(
      body,
      stoff({
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: true,
        fog: false,
        uniforms: { ...U, ...W, down: { value: down } },
        vertexShader: `varying vec3 vP, vN, vQ; varying vec4 vPart; uniform float down; ${BEND} void main(){ vec3 P,N; bend(position,norm,P,N); vP=P; vN=N; vQ=position; vPart=part; if(down>.5){ P.y=-P.y; P.x+=.05*sin(P.y*1.3+time*1.7)*min(1.,abs(P.y)*.2); } gl_Position=projectionMatrix*viewMatrix*hin4*vec4(P,1.); }`,
        fragmentShader: `varying vec3 vP, vN, vQ; varying vec4 vPart; uniform float down, form, size, lights; uniform float time,dawn,flash; uniform vec3 sun; ${RAUSCH_BILD}
        void main(){ if(down>.5&&vP.y<0.) discard; vec3 E=${AUGE_M}; if(down>.5) E.y=-E.y; vec3 v=normalize(E-vP), n=normalize(vN); if(dot(n,v)<0.) n=-n; float nv=clamp(dot(n,v),0.,1.), rim=pow(1.-nv,2.6);
          vec3 q=vec3(vQ.x,vQ.y,vQ.z)*vec3(1.,1.,1.); float neb=fb3(q*13.+vec3(0.,0.,time*.03)), fine=fb3(q*46.);
          float belly=vPart.x<.5?smoothstep(-.1,-.65,sin(vPart.z*6.2831853)):0.; float pale=vPart.x>.5?smoothstep(.35,.75,fine+.25*vPart.y):belly*smoothstep(.62,.40,vQ.z);
          vec3 c=mix(vec3(.002,.012,.026),vec3(.010,.070,.100),neb*neb*2.2); if(vPart.x<.5){ float ey=length(vec2((vQ.z-.222)*1.,(vQ.y+.022)*1.)); c*=smoothstep(.0015,.0045,ey+.0008); } c+=vec3(.03,.16,.19)*pale*(.35+.65*fine);
          if(vPart.x<.5){ float w=vPart.z*6.2831853, pl=smoothstep(.52,.44,vQ.z)*smoothstep(.02,.08,vQ.z)*smoothstep(-.12,-.38,sin(w)); float g=abs(fract(w*5.2)-.5)*2.; c*=1.-.72*pl*smoothstep(.45,.08,g); c+=vec3(.05,.30,.34)*pl*smoothstep(.55,1.,g)*.35; }
          c+=vec3(.10,.52,.62)*rim*(.55+.5*fine)*mix(1.,.45,dawn);
          float s1=max(dot(n,sun),0.), back=pow(max(dot(-v,sun),0.),3.); c+=vec3(1.05,.50,.24)*dawn*(s1*.16*(.5+fine)+rim*(.14+.6*back)+rim*s1*.6); c+=vec3(.10,.09,.17)*dawn*max(n.y,0.)*.35;
          vec3 cell=q*70., id=floor(cell), o=fract(cell)-.5; float h=hs3(id+3.); vec3 of=(vec3(hs3(id+11.),hs3(id+23.),hs3(id+31.))-.5)*.6; c+=vec3(.7,.95,1.)*smoothstep(.20,.02,length(o-of))*step(.90,h)*(.35+.65*sin(time*2.+h*300.)*.5+.3)*lights;
          float a=1.; float g=form*1.5-.45*fb3(q*17.)-.30*abs(nv); a*=smoothstep(0.,.35,g); c+=vec3(.4,.95,1.)*smoothstep(.35,.0,g)*step(.001,g)*(1.-form)*1.2;
          if(vP.y<0.){ float d=-vP.y; a*=exp(-d*.30/max(.15,size*.045))*mix(1.,.45,dawn); c=c*.7+vec3(.01,.10,.13)*exp(-d*.2); }
          if(down>.5) a*=.42*smoothstep(size*1.1,size*.1,vP.y);
          a*=smoothstep(.25,.9,length(E-vP)); if(a<.01) discard; gl_FragColor=vec4(c,a); ${AUSGABE} }`,
      }),
    );
    still(o, tier, down ? 2 : 6);
    meshes.push(o);
  }
  // the sparks on it
  const N = mobil ? 20000 : 64000,
    wp = new Float32Array(N * 3),
    wn = new Float32Array(N * 3),
    wq = new Float32Array(N * 4),
    wl = new Float32Array(N * 4);
  const baueFunken = async () => {
    const p = new V(),
      a = new V(),
      b = new V();
    let i = 0;
    const put = (n, kind, u, v, bright, size, cold) => {
      wp.set([p.x, p.y, p.z], i * 3);
      wn.set([n.x, n.y, n.z], i * 3);
      wq.set([kind, u, v, z0()], i * 4);
      wl.set([bright, size, cold, z0()], i * 4);
      i++;
    };
    const normal = (f, u, v) => {
      const e = 0.004;
      f(u, v, p);
      f(clamp(u + e), v, a);
      f(clamp(u - e), v, b);
      const du = a.clone().sub(b);
      f(u, clamp(v + e), a);
      f(u, clamp(v - e), b);
      return du.cross(a.sub(b)).normalize();
    };
    const bodyAt = (u, v, o) => hull(u, v * Math.PI * 2, o),
      skin = (u, v) => {
        const n = normal(bodyAt, u, v),
          w = v * Math.PI * 2;
        return n.x * Math.cos(w) + n.y * Math.sin(w) < 0 ? n.negate() : n;
      };
    let pause = 0;
    while (i < N) {
      if (++pause % 2500 === 0) await new Promise((r) => setTimeout(r, 8)); // in small bites, so that nobody in the headset sees the picture stop
      const r = z0();
      let u, v;
      if (r < 0.4) {
        u = Math.pow(z0(), 0.9);
        if (z0() > 0.25 + (prof(u, 1) + prof(u, 2)) * 6) continue;
        v = z0();
        const n = skin(u, v);
        put(n, 0, u, v, 0.1 + 0.55 * z0() ** 3, 0.75, 1);
      } else if (r < 0.6) {
        const k = Math.floor(z0() * 27);
        v = ((Math.floor(26 + k) + 0.5) / 5.2 / (Math.PI * 2)) * 1;
        v = 0.53 + (k / 26) * 0.44;
        v = (Math.round(v * Math.PI * 2 * 5.2 - 0.0) + 0.5) / 5.2 / (Math.PI * 2);
        u = 0.03 + 0.47 * Math.pow(z0(), 0.8);
        if (Math.sin(v * Math.PI * 2) > -0.2) continue;
        const n = skin(u, v + (z0() - 0.5) * 0.004);
        put(n, 0, u, v, 0.55 * smooth(0.5, 0.36, u) * (0.4 + 0.8 * z0()), 0.8, 1);
      } else if (r < 0.618) {
        const s = z0() < 0.5 ? 1 : -1,
          w = -0.12 - 0.9 * Math.pow(z0(), 1);
        u = 0.004 + 0.215 * z0();
        const y = -0.22 - 0.35 * smooth(0.13, 0.22, u),
          ang = s > 0 ? y : Math.PI - y;
        v = ((ang + (z0() - 0.5) * 0.03) / (Math.PI * 2) + 1) % 1;
        const n = skin(u, v);
        put(n, 0, u, v, 0.5, 0.75, 1);
      } else if (r < 0.6225) {
        const s = z0() < 0.5 ? 1 : -1,
          t = z0() * 6.283,
          glint = z0() < 0.1,
          q = glint ? 0.0006 * z0() : 0.0046 * Math.sqrt(0.62 + 0.38 * z0());
        u = (glint ? 0.2212 : 0.222) + Math.cos(t) * q * 1.25;
        const ang0 = (glint ? -0.288 : -0.3) + Math.sin(t) * q * 9,
          ang = s > 0 ? ang0 : Math.PI - ang0;
        v = (ang / (Math.PI * 2) + 1) % 1;
        const n = skin(u, v);
        put(n, 0, u, v, 0.3, 0.5, 1);
      } else if (r < 0.633) {
        const k = Math.floor(z0() * 26),
          s = k % 2 ? 1 : -1;
        u = 0.012 + 0.0072 * Math.floor(k / 2) * 1.05 + (z0() - 0.5) * 0.004;
        const row = [0.5, 0.95, 1.4][k % 3],
          ang = s > 0 ? row : Math.PI - row;
        v = (ang + (z0() - 0.5) * 0.07) / (Math.PI * 2);
        const n = skin(u, v);
        put(n, 0, u, v, 0.4, 0.9, 1);
      } else if (r < 0.655) {
        u = 0.18 + 0.78 * z0();
        v = 0.25 + (z0() - 0.5) * 0.09 * z0();
        const n = skin(u, v);
        put(n, 0, u, v, 0.16 + 0.25 * z0(), 0.8, 1);
      } else {
        const kind = r < 0.88 ? 1 : 2,
          s = z0() < 0.5 ? 1 : -1,
          t = z0() < 0.5 ? 1 : -1,
          edge = z0() < 0.24;
        u = Math.pow(z0(), 0.8);
        v = edge ? (z0() < 0.6 ? 0.02 * z0() : 1 - 0.03 * z0()) : z0();
        const f = (x, y, o) => (kind === 1 ? finAt : flukeAt)(s, x, y, t, o),
          n = normal(f, u, v);
        if (n.y * t < 0) n.negate();
        put(n, kind, u, v, edge ? 0.55 : 0.08 + 0.35 * z0() ** 2, edge ? 0.9 : 0.75, 1);
      }
    }
    for (const down of [1, 0])
      points(
        { position: [wp, 3], norm: [wn, 3], part: [wq, 4], look: [wl, 4] },
        N,
        { ...U, ...W, down: { value: down } },
        `attribute vec4 look; uniform float pixels, down, dawn, flash; varying vec3 f; ${BEND}
        vec3 flow(vec3 q,float t){ return vec3(sin(q.z+t)+cos(q.y*1.3-t*.7),sin(q.x*1.2+t*.8)+cos(q.z*.9+t*.5),sin(q.y+t*.6)+cos(q.x*1.1-t*.9)); }
        void main(){ float w=look.w, w2=fract(w*91.7), w3=fract(w*417.3); vec3 s=flow(position*60.+w3*2.,time*.8), q=position; float loose=step(.90,w2); q+=norm*(.0012+abs(s.x)*.0006+loose*(.004+.014*w3)*(1.+s.y*.5))+s*(.0005+loose*.0018);
          float k=clamp(form*1.6-w2*.6,0.,1.); vec3 P,N; bend(q,norm,P,N); P+=size*(1.-k)*(1.-k)*(flow(position*9.+w3,time*.6)*.05+N*.05); vec3 E=${AUGE_M}; if(down>.5) E.y=-E.y; vec3 v=normalize(E-P); float nv=dot(N,v);
          float h=look.x*k*(1.+3.*k*(1.-k))*(.6+.6*sin(dot(q,vec3(70.,50.,38.))+s.y-time*1.4)*.5+.3)*(.8+.2*sin(time*(2.+4.*w2)+w*50.))*smoothstep(-.18,.12,nv+(1.-k))*(.62+.85*pow(1.-min(1.,abs(nv)),2.));
          if(P.y<0.) h*=.55*exp(P.y*.22/max(.15,size*.045))*(1.-.93*dawn); if(down>.5){ if(P.y<0.) h=0.; h*=.36*smoothstep(size*1.1,size*.1,P.y); P.y=-P.y; P.x+=.05*sin(P.y*1.3+time*1.7)*min(1.,abs(P.y)*.2); }
          vec4 e=viewMatrix*hin4*vec4(P,1.); gl_Position=projectionMatrix*e; float px=size*(.0016+.0026*pow(w3,5.)+.0004*loose)*look.y*projectionMatrix[1][1]*pixels/max(-e.z,.05); gl_PointSize=clamp(px,1.35,24.*max(1.,pixels/540.));
          vec3 cold=mix(vec3(.25,.86,1.),vec3(.86,.98,1.),w3*w3), warm=vec3(1.,.80,.50); f=mix(warm,cold,look.z*step(.10,w2))*h*min(1.,px*px/1.9)*2.3*(1.-.38*dawn)*(1.+flash)*smoothstep(.2,.9,-e.z); if(f.r+f.g+f.b<.004) gl_Position=vec4(0.,0.,9.,1.); }`,
        GLOW,
        down ? 3 : 8,
        tier,
      );
  };
  // where a point of the plan is right now
  const _t = new V(),
    _u = new V(),
    _r = new V();
  const where = (q, o = new V()) => {
    const k = clamp(q.z / STEP, 0, SP - 1.001),
      i = Math.floor(k),
      f = k - i;
    o.lerpVectors(spine[i], spine[i + 1], f);
    _t.subVectors(spine[i], spine[i + 1]).normalize();
    _u.copy(ups[i]).addScaledVector(_t, -ups[i].dot(_t)).normalize();
    _r.crossVectors(_t, _u);
    return o.addScaledVector(_r, q.x * W.size.value).addScaledVector(_u, q.y * W.size.value);
  };
  const whale = {
    way: null,
    u: 0,
    speed: 0,
    wag: 1,
    spray: 1,
    wet: Array(SP).fill(false),
    born: false,
    size: W.size,
    form: W.form,
    spread: W.spread,
    hot: 1,
    // way: list of [x, y, z, roll]; `u` runs along it in metres and is where the nose is
    follow(list, start = 0) {
      const c = new THREE.CatmullRomCurve3(
        list.map((p) => new V(p[0], p[1], p[2])),
        false,
        'centripetal',
      );
      c.arcLengthDivisions = 600;
      const l = c.getLength();
      this.way = {
        c,
        l,
        roll: list.map((p) => p[3] ?? 0),
        tang: c.getTangentAt(1),
        t0: c.getTangentAt(0),
        a: c.getPointAt(0),
        b: c.getPointAt(1),
      };
      this.u = start;
      this.wet.fill(null);
      return l;
    },
    at(d, o) {
      const w = this.way;
      if (d <= 0) return o.copy(w.a).addScaledVector(w.t0, d);
      if (d >= w.l) return o.copy(w.b).addScaledVector(w.tang, d - w.l);
      return w.c.getPointAt(d / w.l, o);
    },
    place(dt) {
      const w = this.way;
      if (!w) return;
      const L = this.size.value;
      W.beat.value += dt * this.wag * 2.1;
      for (let i = 0; i < SP; i++) {
        const s = i * STEP;
        this.at(this.u - s * L, spine[i]);
      }
      for (let i = 0; i < SP; i++) {
        const s = i * STEP,
          d = clamp((this.u - s * L) / w.l),
          t = w.c.getUtoTmapping(d) * (w.roll.length - 1),
          k = Math.min(w.roll.length - 2, Math.floor(t)),
          x = t - k,
          roll = lerp(w.roll[k], w.roll[k + 1] ?? w.roll[k], x * x * (3 - 2 * x));
        _t.subVectors(spine[Math.max(0, i - 1)], spine[Math.min(SP - 1, i + 1)]).normalize();
        _u.set(0, 1, 0).addScaledVector(_t, -_t.y);
        if (_u.lengthSq() < 1e-3) _u.set(0, 0, 1);
        _u.normalize().applyAxisAngle(_t, roll);
        ups[i].copy(_u);
      }
      for (let i = 0; i < SP; i++) {
        const s = i * STEP;
        spine[i].addScaledVector(ups[i], L * this.bend * (0.01 + 0.075 * s * s) * Math.sin(W.beat.value - s * 3.6));
      }
      U.lampR.value = 0.35 + L * 0.075;
      for (let i = 0; i < 6; i++) {
        const p = spine[Math.round((i + 0.3) * 6.4)],
          l = U.lamps.value[i];
        l.set(p.x, p.y, p.z, this.form.value * this.hot * Math.min(1, L / 12) * (p.y < 0 ? Math.exp(p.y * 0.075) * 1.5 : 0.55));
      }
    },
    bend: 1,
    // where the body goes through the surface, and what runs off it
    splash(dt) {
      const L = this.size.value;
      if (this.form.value < 0.6 || !this.spray) return;
      const v = Math.max(1, this.speed),
        q = new V(),
        k = this.spray;
      for (let i = 0; i < SP - 3; i++) {
        const now = spine[i].y > 0,
          was = this.wet[i];
        this.wet[i] = now;
        if (was === null || was === now) continue;
        const s = i * STEP,
          wide = prof(Math.min(1, s), 1) * L,
          n = Math.round((now ? 200 : 320) * k * (0.3 + (wide / L) * 10) * (mobil ? 0.3 : 1));
        if (i % 9 === 0) wave(spine[i].x, spine[i].z, clamp(L / 38) * (now ? 0.6 : 1));
        for (let j = 0; j < n; j++) {
          const a = z0() * 6.283,
            e = z0(),
            out = wide * (0.8 + 0.7 * z0()),
            up = Math.sqrt(L) * (0.2 + 1.9 * e ** 2.6) * (now ? 0.8 : 1.15),
            si = Math.sqrt(L) * (0.08 + 0.62 * z0()) * (1.15 - 0.75 * e);
          spark(
            spine[i].x + Math.cos(a) * out,
            0.02,
            spine[i].z + Math.sin(a) * out,
            Math.cos(a) * si + (z0() - 0.5),
            up,
            Math.sin(a) * si + (z0() - 0.5),
            1.5 + 2.6 * z0(),
            j % 7 ? L * (0.0013 + 0.0027 * z0() ** 3) : L * (0.012 + 0.022 * z0()),
            j % 7 ? 0.4 + 0.6 * z0() : 0.075,
            2.2 + L * 0.055,
            lerp(0.4, 1, U.dawn.value * z0()),
            lerp(0.9, 0.72, U.dawn.value * 0.7),
            lerp(1, 0.6, U.dawn.value * 0.8),
          );
        }
      }
      const n = Math.round(dt * 4200 * k * (mobil ? 0.3 : 1) * clamp(L / 20, 0.25, 1));
      for (let j = 0; j < n; j++) {
        const s = z0(),
          w = -z0() * Math.PI;
        hull(s, w, q);
        where(q, q);
        if (q.y < 0.1) continue;
        const i = Math.min(SP - 2, Math.floor(s / STEP));
        _t.subVectors(spine[i], spine[i + 1]).normalize();
        spark(
          q.x,
          q.y,
          q.z,
          _t.x * v * 0.45 + (z0() - 0.5) * 0.6,
          _t.y * v * 0.3,
          _t.z * v * 0.45 + (z0() - 0.5) * 0.6,
          1.6 + 2 * z0(),
          L * (0.0009 + 0.0014 * z0() ** 3),
          0.4 * z0() + 0.12,
          1.6 + L * 0.045,
          lerp(0.35, 1, U.dawn.value * z0()),
          0.85,
          lerp(1, 0.7, U.dawn.value),
        );
      }
    },
    blow(n = 700) {
      const q = hull(0.2, Math.PI / 2, new V());
      where(q, q);
      const L = this.size.value,
        a = Math.sqrt(L);
      for (let j = 0; j < n; j++) {
        const e = z0(),
          w = z0() * 6.283,
          r = 0.16 * a * z0();
        spark(
          q.x,
          q.y,
          q.z,
          Math.cos(w) * r,
          a * (0.9 + 1.0 * e),
          Math.sin(w) * r,
          1 + 1.6 * z0(),
          L * (0.0016 + 0.002 * z0() ** 2),
          0.5 + 0.5 * z0(),
          1.5,
          0.75,
          0.95,
          1,
        );
      }
    },
  };

  // ---- the pictures in the sky. `sterne` = where the stars stand, `linien` = which two belong together, `gefuehrt` = the next star shows itself without being asked
  const L = 34,
    WEG = [
      [19, 20.5, -33, 0.6],
      [12, 16.2, -33, 0.6],
      [4, 13.4, -33, 0.6],
      [-4, 13.4, -33, 0.6],
      [-12, 15.2, -33, 0.55],
      [-19, 16.4, -31, 0.45], // here it lies as a picture
      [-27, 13.5, -25, 0.3],
      [-32, 2, -13, 0.1],
      [-31, -8, 4, 0],
      [-19, -10, 22, 0],
      [-3, -9, 28, 0],
      [6, -7.6, 15, 0],
      [3, -6.6, 0, 0],
      [-2, -7, -20, 0],
      [-4, -15, -50, 0],
      [16, -30, -84, 0],
      [52, -36, -84, 0],
      [72, -27, -64, 0], // under the feet and out again
      [55, -14, -50, 0],
      [34, 4, -38, 0.15],
      [11, 18, -28, 0.5],
      [-11, 19, -25, 0.85],
      [-31, 6, -24, 0.8],
      [-47, -11, -26, 0.4],
      [-66, -28, -34, 0],
      [-90, -46, -60, 0],
    ]; // the leap
  const ORDER = [
    [0, 0.004, 0.8],
    [0, 0.17, 1.35],
    [0, 0.42, 1.5],
    [0, 0.655, 1.571],
    [0, 0.87, 1.571],
    [2, 1, 1, 0.75],
    [2, 0, 0, 1],
    [2, -1, 1, 0.75],
    [0, 0.8, -1.5],
    [0, 0.45, -1.2],
    [1, 1, 0.5, 0.5],
    [0, 0.24, -1.25],
    [0, 0.1, -1.2],
  ];
  const umriss = () => {
    whale.size.value = L;
    whale.follow(WEG);
    whale.way.c.arcLengthDivisions = 2400;
    whale.way.c.updateArcLengths();
    whale.way.l = whale.way.c.getLength();
    W.beat.value = 0;
    whale.u = L * 1.04;
    whale.bend = 0;
    whale.place(0);
    return ORDER.map(([kind, a, b, c]) => {
      const q = new V();
      if (kind === 0) hull(a, b, q);
      else if (kind === 2) flukeAt(a || 1, a ? b : 0, a ? c : 1, 0, q);
      else {
        finAt(a, b, c, 0, q);
        const w = -0.62 + 0.42 * Math.sin(-b * 1.5) * (0.35 + 0.65 * b),
          x = q.x,
          y = q.y,
          sd = Math.sign(a);
        q.set(
          x * Math.cos(w) - sd * y * Math.sin(w) + sd * FIN.root[0],
          sd * x * Math.sin(w) + y * Math.cos(w) + FIN.root[1],
          q.z + FIN.root[2],
        );
      }
      return where(q, new V());
    });
  };
  // the raven and the lion are the real constellations Corvus and Leo: right ascension and declination in degrees (J2000), seen from below with east on the left, only drawn larger
  const amHimmel = (liste, mitte, mass) =>
    liste.map(
      ([ra, de]) =>
        new V(
          mitte[2] - (ra - mitte[0]) * Math.cos(mitte[1] * W_) * mass,
          mitte[3] + (de - mitte[1]) * mass,
          -33 + Math.abs(ra - mitte[0]) * mass * 0.05,
        ),
    );
  const BILDER = [
    {
      id: 'wal',
      name: 'Der Wal',
      wach: 'Er ist aufgewacht',
      sterne: umriss,
      linien: ORDER.map((_, i) => [i, (i + 1) % ORDER.length]),
      gefuehrt: true,
    },
    {
      id: 'rabe',
      name: 'Der Rabe',
      wach: 'Er fliegt',
      sterne: () =>
        amHimmel(
          [
            [183.952, -17.542],
            [187.466, -16.515],
            [188.597, -23.397],
            [182.531, -22.62],
            [182.103, -24.729],
          ],
          [185.6, -20.6, 0, 15],
          1.75,
        ),
      linien: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
        [3, 4],
      ],
    }, // Gienah, Algorab, Kraz, Minkar, Alchiba
    {
      id: 'loewe',
      name: 'Der Löwe',
      wach: 'Er ruft die Sonne',
      sterne: () =>
        amHimmel(
          [
            [152.093, 11.967],
            [151.833, 16.763],
            [154.993, 19.842],
            [154.173, 23.417],
            [148.191, 26.007],
            [146.463, 23.774],
            [168.527, 20.524],
            [168.56, 15.43],
            [177.265, 14.572],
          ],
          [161.2, 18.2, -1, 13.5],
          0.78,
        ),
      linien: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 5],
        [2, 6],
        [6, 8],
        [8, 7],
        [7, 6],
        [7, 0],
      ],
    },
  ]; // Regulus, Al Jabhah, Algieba, Adhafera, Rasalas, Epsilon, Zosma, Chertan, Denebola
  const SM = 24,
    KM = 26,
    sterne = Array.from({ length: SM }, () => new V(0, -99, 0)),
    G = {
      stern: { value: sterne },
      lit: { value: new Float32Array(SM) },
      zeig: { value: new Float32Array(SM) },
      von: { value: Array.from({ length: KM + 1 }, () => new V()) },
      bis: { value: Array.from({ length: KM + 1 }, () => new V()) },
      voll: { value: new Float32Array(KM + 1) },
      guide: { value: 0 },
      lines: { value: 0 },
      nextStar: { value: -9 },
      ruf: { value: 0 },
      spitze: { value: new V(0, -99, 0) },
      spitzeDa: { value: 0 },
    };
  {
    const per = mobil ? 90 : 260,
      n = per * (KM + 1),
      a = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) a.set([Math.floor(i / per), ((i % per) + z0()) / per, z0(), z0()], i * 4);
    points(
      { position: [new Float32Array(n * 3), 3], way: [a, 4] },
      n,
      { ...G, ...U },
      `attribute vec4 way; uniform float pixels, time, lines, flash, hell; uniform vec3 von[${KM + 1}], bis[${KM + 1}]; uniform float voll[${KM + 1}]; varying vec3 f; ${LOCH} void main(){ int i=int(way.x+.5); vec3 A=von[i], B=bis[i]; float h=(i==${KM}?1.5:1.)*(i==${KM}?voll[i]:step(way.y,voll[i])), t=fract(way.y+time*.02*(way.z-.5)); if(h<.01){ gl_Position=vec4(0.,0.,9.,1.); f=vec3(0.); return; } vec3 P=mix(A,B,t), D=normalize(B-A+1e-5), O=normalize(cross(D,P-${AUGE_M})), K=cross(D,O); float r=pow(way.z,3.)*.34+.03, w=time*(1.+way.w)+way.w*60.+t*14.; P+=(O*cos(w)+K*sin(w))*r*sin(3.14159*clamp(t,0.02,.98));
      vec4 e=viewMatrix*hin4*vec4(P,1.); gl_Position=projectionMatrix*e; float px=(.085+.09*pow(way.w,4.))*projectionMatrix[1][1]*pixels/max(-e.z,.05); gl_PointSize=clamp(px,1.5,22.*max(1.,pixels/540.)); h*=lines*hell*loch(P); f=mix(vec3(.3,.9,1.),vec3(1.,.95,.85),way.w)*h*(.6+.5*sin(time*5.+way.w*40.))*(1.+2.*flash)*1.25; if(h<.01) gl_Position=vec4(0.,0.,9.,1.); }`,
      GLOW,
    );
    const id = Float32Array.from({ length: SM + 1 }, (_, i) => i); // the last one is the small light where he points
    points(
      { position: [new Float32Array((SM + 1) * 3), 3], id: [id, 1] },
      SM + 1,
      { ...G, ...U },
      `attribute float id; uniform float pixels, time, guide, nextStar, lines, ruf, spitzeDa, hell; uniform vec3 stern[${SM}], spitze; uniform float lit[${SM}], zeig[${SM}]; varying vec3 f; ${LOCH} void main(){ int i=int(id+.5); bool sp=i==${SM}; vec3 P=sp?spitze:stern[min(i,${SM - 1})]; if(P.y<-50.||(sp&&spitzeDa<.01)){ gl_Position=vec4(0.,0.,9.,1.); f=vec3(0.); return; } vec4 e=viewMatrix*hin4*vec4(P,1.); gl_Position=projectionMatrix*e; float on=sp?0.:lit[i], z=sp?0.:zeig[i], nx=sp?0.:exp(-pow(id-nextStar,2.)*8.)*ruf, pulse=.5+.5*sin(time*4.2); float s=sp?1.1*spitzeDa:guide*(2.7+.6*on+nx*(1.0+.9*pulse)+1.5*z); gl_PointSize=s*pixels*projectionMatrix[1][1]/max(-e.z,.05); f=sp?vec3(.9,.95,1.)*spitzeDa*.8:mix(vec3(1.,.72,.36),vec3(.55,.95,1.),on)*guide*lines*(1.0+.1*on+nx*.6+.7*z); f*=hell*loch(P); if(f.r+f.g+f.b<.01) gl_Position=vec4(0.,0.,9.,1.); }`,
      `varying vec3 f; void main(){ vec2 p=(gl_PointCoord-.5)*2.; float d=length(p), k=exp(-d*d*26.)*1.6+exp(-d*7.)*.55+(exp(-abs(p.x)*36.)*exp(-abs(p.y)*4.)+exp(-abs(p.y)*36.)*exp(-abs(p.x)*4.))*.55; k*=smoothstep(1.,.55,d); gl_FragColor=vec4(f*k,1.); ${AUSGABE} }`,
    );
  }
  const burst = (p, n = 160, v0 = 1, hellig = 0.9) => {
    for (let j = 0; j < n; j++) {
      const a = z0() * 6.283,
        b = Math.acos(2 * z0() - 1),
        v = v0 * (1 + 3.5 * z0() ** 2);
      spark(
        p.x,
        p.y,
        p.z,
        Math.sin(b) * Math.cos(a) * v,
        Math.cos(b) * v,
        Math.sin(b) * Math.sin(a) * v,
        0.6 + 1.1 * z0(),
        0.05 + 0.08 * z0() ** 3,
        hellig,
        0,
        0.6,
        0.95,
        1,
      );
    }
  };

  // ---- the white opening behind him, which closes once he has arrived (the same as in the other worlds)
  const heimweg = still(
    new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 4.4),
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        fog: false,
        toneMapped: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: { da: { value: 0 }, mass: { value: new V(0.65, 2.36, 0.65) } },
        vertexShader:
          'varying vec2 q; uniform vec3 mass; void main(){ q=position.xy+vec2(0.,mass.y*.5); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:
          'varying vec2 q; uniform float da; uniform vec3 mass; void main(){ float o=mass.y-mass.z; float d=q.y>o&&mass.z>.001?mass.z-length(vec2(max(abs(q.x)-(mass.x-mass.z),0.),q.y-o)):min(mass.x-abs(q.x),mass.y-q.y); d=min(d,q.y); float t=smoothstep(0.,.02,d), y=clamp(q.y/mass.y,0.,1.); vec3 c=mix(vec3(.80,.82,.86),vec3(.965,.968,.975),smoothstep(0.,.45,y)); gl_FragColor=vec4(c*t*da,t*da); }',
      }),
    ),
  );
  heimweg.matrixAutoUpdate = false;
  // ---- two lines of loose light, low above the water, below the picture. They stay where they are and go by themselves
  const SCHRIFT = '"Segoe UI", system-ui, sans-serif',
    titel = schrift
      ? (() => {
          const d = 640,
            k = document.createElement('canvas');
          k.width = 1.9 * d;
          k.height = 0.3 * d;
          const t = new THREE.CanvasTexture(k);
          t.colorSpace = THREE.NoColorSpace;
          t.anisotropy = 4;
          const m = new THREE.Mesh(
            new THREE.PlaneGeometry(1.9, 0.3),
            new THREE.ShaderMaterial({
              transparent: true,
              depthWrite: false,
              depthTest: false,
              fog: false,
              toneMapped: false,
              blending: THREE.CustomBlending,
              blendSrc: THREE.OneFactor,
              blendDst: THREE.OneMinusSrcAlphaFactor,
              uniforms: { t: { value: t }, da: { value: 0 } },
              vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
              fragmentShader:
                'varying vec2 u; uniform sampler2D t; uniform float da; void main(){ vec4 c=texture2D(t,u); float h=min(.60,textureLod(t,u,4.5).a*2.3); gl_FragColor=vec4(c.rgb*c.a,max(c.a,h))*da; }',
            }),
          );
          still(m, gruppe, 60);
          m.visible = false;
          return { m, k, d, x: k.getContext('2d'), t, da: m.material.uniforms.da };
        })()
      : null;
  let titelZeit = 0,
    gesagt = '';
  const sage = (gross, klein, sek = 5) => {
    titelZeit = sek;
    if (!titel || gesagt === gross + klein) return;
    gesagt = gross + klein;
    const { x, k, d } = titel;
    x.clearRect(0, 0, k.width, k.height);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#fff6ea';
    x.font = `600 ${0.085 * d}px ${SCHRIFT}`;
    x.fillText(gross, k.width / 2, k.height * 0.3, k.width * 0.98);
    x.fillStyle = '#e8e6f2';
    x.font = `500 ${0.058 * d}px ${SCHRIFT}`;
    x.fillText(klein, k.width / 2, k.height * 0.74, k.width * 0.98);
    titel.t.needsUpdate = true;
  };

  // ---- sound: the harp of the room for every star, and for the call of the whale a cello that slides (recordings of the music room, VSCO 2 CE, CC0)
  const TON = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84],
    ton = (() => {
      const ac = musik?.ac;
      let cello = null,
        holt = null;
      const an = () => musik?.st.an && ac?.state === 'running';
      return {
        hole: () =>
          (holt ??= (async () => {
            if (!ac) return;
            const l = await (await fetch('./welten/musikraum/klang/toene.json')).json(),
              n = l.cello.find((t) => t[0] === 43) ?? l.cello[0];
            cello = await ac.decodeAudioData(await (await fetch(`./welten/musikraum/klang/${n[1]}.ogg`)).arrayBuffer());
          })().catch((e) => {
            holt = null;
            console.error('Sternenmeer, Klang', e);
          })),
        vergiss() {
          cello = holt = null;
        },
        ruf(laut = 0.5, tief = 1, pan = 0) {
          if (!an() || !cello) return;
          const t = ac.currentTime + 0.02,
            aus = ac.createGain(),
            p = ac.createStereoPanner(),
            f = ac.createBiquadFilter();
          aus.gain.value = laut * musik.st.effekt;
          p.pan.value = clamp(pan, -0.7, 0.7);
          f.type = 'lowpass';
          f.frequency.value = 1400;
          f.connect(p).connect(aus).connect(musik.ende);
          let ende = 0;
          for (let e = 0; e < 4; e++)
            for (const [ab, r, hoch, v] of [
              [0, 0.62 * tief, 1.34, 1],
              [2.1, 0.94 * tief, 0.66, 0.8],
            ]) {
              const q = ac.createBufferSource(),
                g = ac.createGain(),
                s = t + ab + e * 0.62,
                d = 2.7;
              q.buffer = cello;
              q.playbackRate.setValueAtTime(r, s);
              q.playbackRate.exponentialRampToValueAtTime(r * hoch, s + d * 0.7);
              g.gain.setValueAtTime(0, s);
              g.gain.linearRampToValueAtTime(v * 0.42 ** e, s + 0.5);
              g.gain.setTargetAtTime(0, s + d * 0.62, 0.45);
              q.connect(g).connect(f);
              q.start(s, 0.1);
              q.stop(s + d + 1);
              ende = Math.max(ende, s + d + 1);
            }
          setTimeout(() => aus.disconnect(), (ende - t + 0.5) * 1000);
        },
        gischt(laut = 0.8) {
          klang?.sprung?.();
          for (let i = 0; i < 5; i++) setTimeout(() => klang?.platsch?.(null, laut * (0.5 + 0.5 * Math.random())), i * 90);
        },
      };
    })();

  // ---- the raven and the lion of the room, as large as a picture in the sky. Their bodies are the spark files of the room (figuren/), their movements the ones it already has (leben.js);
  // here they are only drawn anew: S times as large, in the measures of the sea, on their own time. What they "see" as a person is a point that the game moves about, so they go where the picture needs them
  const TIERZAHL = mobil ? 24000 : 120000,
    STROM =
      'vec3 strom(vec3 q,float t){ return vec3(sin(q.z+t)+cos(q.y*1.3-t*.7),sin(q.x*1.2+t*.8)+cos(q.z*.9+t*.5),sin(q.y+t*.6)+cos(q.x*1.1-t*.9)); }';
  const holeTier = async (name, Wesen, S, farben, kraft) => {
    const hol = (e, a) =>
        fetch(`./figuren/${name}.${e}`).then((r) => {
          if (!r.ok) throw Error(`${name}.${e}: ${r.status}`);
          return r[a]();
        }),
      [j, b, nj, nb] = await Promise.all([
        hol('json', 'json'),
        hol('funken', 'arrayBuffer'),
        hol('nebel.json', 'json'),
        hol('nebel', 'arrayBuffer'),
      ]),
      alle = j.zahl,
      n = Math.min(TIERZAHL, alle),
      nk = j.knochen.length;
    // an even share of all sparks, so that no part of the body is missing
    const teil = (A, ab) => {
        const von = new A(b, ab, alle * 4),
          z = new A(n * 4);
        for (let i = 0; i < n; i++) {
          const q = Math.floor(((i + 0.5) * alle) / n) * 4;
          for (let c = 0; c < 4; c++) z[i * 4 + c] = von[q + c];
        }
        return z;
      },
      wurf = new Float32Array(n * 4);
    for (let i = 0; i < wurf.length; i++) wurf[i] = z0();
    const wurzel = new THREE.Group(),
      k = {},
      ruhe = {};
    for (const e of j.knochen) {
      const o = (k[e.name] = new THREE.Object3D());
      ruhe[e.name] = new V(...e.ort);
      (e.eltern ? k[e.eltern] : wurzel).add(o);
      o.position.copy(ruhe[e.name]);
      if (e.eltern) o.position.sub(ruhe[e.eltern]);
      o.userData.ruhe = o.position.clone();
    }
    const namen = j.knochen.map((e) => e.name),
      daten = new Float32Array(nk * 12),
      bild = new THREE.DataTexture(daten, nk * 3, 1, THREE.RGBAFormat, THREE.FloatType),
      w = new Wesen({ name, gruppe: wurzel, k, ruhe, namen });
    const u = {
      knochen: { value: bild },
      form: { value: 0 },
      fort: { value: 0 },
      S: { value: S },
      ab: { value: new V() },
      weht: { value: new V() },
      mehr: { value: 0 },
      f1: { value: new THREE.Color(farben[0]) },
      f2: { value: new THREE.Color(farben[1]) },
      kraft: { value: kraft * Math.sqrt(120000 / n) },
      zahl: { value: 1 },
    };
    const attr = {
      position: [new THREE.BufferAttribute(new Float32Array(n * 3), 3)],
      ort: [new THREE.BufferAttribute(teil(Float32Array, 0), 4)],
      norm: [new THREE.BufferAttribute(teil(Int8Array, alle * 16), 4, true)],
      weg: [new THREE.BufferAttribute(teil(Int8Array, alle * 20), 4, true)],
      idx: [new THREE.BufferAttribute(teil(Uint8Array, alle * 24), 4)],
      gew: [new THREE.BufferAttribute(teil(Uint8Array, alle * 28), 4, true)],
      wurf: [new THREE.BufferAttribute(wurf, 4)],
    };
    const sicht = [];
    for (const down of mobil ? [0] : [0, 1])
      sicht.push(
        points(
          attr,
          n,
          { ...U, ...u, von: G.von, bis: G.bis, down: { value: down } },
          `attribute vec4 ort,norm,weg,idx,gew,wurf; uniform sampler2D knochen; uniform float pixels,time,hell,form,fort,S,mehr,kraft,zahl,down,dawn; uniform vec3 ab,weht,f1,f2,von[${KM + 1}],bis[${KM + 1}]; varying vec3 f; ${STROM}
      mat4 bein(float i){ int x=int(i+.5)*3; vec4 a=texelFetch(knochen,ivec2(x,0),0),b=texelFetch(knochen,ivec2(x+1,0),0),c=texelFetch(knochen,ivec2(x+2,0),0); return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.); }
      void main(){ float typ=floor(norm.w*127.+.5), tief=ort.w, u=fract(wurf.x+time*(typ==1.?.13+.10*wurf.y:.08+.08*wurf.y)), hl=weg.w; vec3 n=norm.xyz, d=weg.xyz*.8, p=ort.xyz, s1=strom(p*vec3(3.1,2.7,3.1)+wurf.w*.5,time*.42), s2=strom(p*8.3+s1*.8,time*.8+wurf.w);
        float schwade=.5+.25*sin(dot(p,vec3(5.1,3.3,4.2))+s1.x*1.3-time*.62)+.25*sin(dot(p,vec3(-3.7,6.1,2.9))+s1.y*1.1+time*.47), gross=1.;
        if(typ==1.){ float l=length(d); vec3 h=d*u*(1.+.55*mehr)+vec3(0.,-1.,0.)*tief*l*u*u*(1.-.7*mehr)+(s1*.10+s2*.045)*l*u+n*l*u*.75*mehr; h+=weht*u*u*min(1.,l*3.2)+normalize(cross(d,n)+1e-4)*l*.17*u*sin(u*5.-time*1.5+dot(p,vec3(5.,4.,3.))); p+=h; hl*=smoothstep(0.,.38,u)*pow(max(0.,1.-u),.62)*(.55+.9*schwade)*(1.+.8*mehr); }
        else if(typ==2.){ hl*=1.1; gross=.9; }
        else if(typ==3.) hl=0.;
        else { float r=fract(wurf.y*91.7+wurf.x*13.1); if(typ==0.&&tief<.5) p+=n*.045*r*r*(.35+1.5*r*schwade); p+=d*(u-.5)-n*dot(d,d)*(u-.5)*(u-.5)*3.+(s1*.0065+s2*.0035); hl*=2.7*sqrt(max(0.,sin(3.14159*u)))*(.45+.75*schwade*schwade); }
        mat4 M=bein(idx.x)*gew.x+bein(idx.y)*gew.y+bein(idx.z)*gew.z+bein(idx.w)*gew.w; M/=max(gew.x+gew.y+gew.z+gew.w,.01); vec3 P=(M*vec4(p,1.)).xyz*S+ab, N=normalize(mat3(M)*n), A=${AUGE_M}, v=normalize(A-P); float nv=dot(N,v), li=max(0.,dot(N,normalize(v+vec3(.35*v.z,.75,-.35*v.x))));
        if(typ==5.) hl*=.50+.38*abs(nv)+.30*pow(1.-abs(nv),2.)*(.5+.5*schwade); else if(typ==1.) hl*=(.52+.30*li)*mix(smoothstep(-.35,.5,nv),1.,u); else if(typ==0.) hl*=(.42+.80*li*li)*smoothstep(-.02,.62,nv);
        vec3 c=mix(f1,f2,clamp(typ==1.?u*1.1:schwade*.9-.15+.25*wurf.y,0.,1.)); if(typ==2.) c=mix(f1,vec3(1.,.95,.86),.5);
        // it gathers out of the lines that were drawn, and in the end every spark goes up on its own
        float t=clamp(form*1.75-wurf.z*.75,0.,1.), e=t*t*(3.-2.*t), b=sin(3.14159*t); if(t<1.){ int i=int(floor(wurf.w*zahl)); vec3 L=mix(von[i],bis[i],wurf.y), q=mix(L,P,e), w=strom(q*.16+wurf.w*.6,time*.9); P=q+(w*.9+vec3(0.,.8,0.)*wurf.y)*b*S*.45; c=mix(vec3(.45,.92,1.),c,e); hl=mix(.5*step(.002,t),hl,e)*(1.+.6*b); }
        if(fort>0.){ float g=clamp(fort*1.7-wurf.z*.7,0.,1.); P+=(vec3(0.,1.5+2.*wurf.y,0.)+strom(P*.12,time*.5)*.9)*g*g*S; hl*=(1.-g)*(1.+1.5*g*(1.-g)); }
        if(down>.5){ if(P.y<0.) hl=0.; float y=P.y; P.y=-y; P.x+=.05*sin(y*3.+time*1.7)*min(1.,y); hl*=.30*exp(-y*.035); } else if(P.y<0.) hl*=exp(P.y*2.);
        vec4 a=viewMatrix*hin4*vec4(P,1.); gl_Position=projectionMatrix*a; float g=(.0040+.0065*pow(wurf.y,6.)+.0010*hl)*gross*S*1.25, px=g*projectionMatrix[1][1]*pixels/max(-a.z,.05); gl_PointSize=clamp(px,1.3,26.*max(1.,pixels/540.)); f=c*hl*kraft*min(1.,px*px/1.69)*hell*(1.-.1*dawn); if(f.r+f.g+f.b<.004) gl_Position=vec4(0.,0.,9.,1.); }`,
          GLOW,
          down ? 2.5 : 6.5,
          tier,
        ),
      );
    // the mist inside: a soft body whose edges dissolve. It gives the sparks something to lie on, hides the stars behind it and keeps the figure readable in the morning light.
    // kern = the same body once more, unseen: it only hides the sparks of the far side
    {
      const N = nj.punkte,
        g = new THREE.BufferGeometry(),
        A = (k, T_, ab, c, d) => g.setAttribute(k, new THREE.BufferAttribute(new T_(nb, ab, N * c), c, d));
      A('position', Float32Array, 0, 3);
      A('nm', Int8Array, N * 12, 4, true);
      A('idx', Uint8Array, N * 16, 4);
      A('gew', Uint8Array, N * 20, 4, true);
      g.setIndex(new THREE.BufferAttribute(new Uint32Array(nb, N * 24), 1));
      for (const kern of [1, 0])
        sicht.push(
          still(
            new THREE.Mesh(
              g,
              stoff({
                transparent: true,
                depthWrite: !!kern,
                colorWrite: !kern,
                fog: false,
                side: THREE.DoubleSide,
                blending: THREE.CustomBlending,
                blendSrc: THREE.OneFactor,
                blendDst: THREE.OneMinusSrcAlphaFactor,
                defines: kern ? { KERN: 1 } : {},
                uniforms: { ...U, ...u },
                vertexShader: `attribute vec4 nm,idx,gew; uniform sampler2D knochen; uniform float S; uniform vec3 ab; varying vec3 w,n,o; varying float mal;
        mat4 bein(float i){ int x=int(i+.5)*3; vec4 a=texelFetch(knochen,ivec2(x,0),0),b=texelFetch(knochen,ivec2(x+1,0),0),c=texelFetch(knochen,ivec2(x+2,0),0); return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.); }
        void main(){ o=position; mal=nm.w; mat4 M=bein(idx.x)*gew.x+bein(idx.y)*gew.y+bein(idx.z)*gew.z+bein(idx.w)*gew.w; M/=max(gew.x+gew.y+gew.z+gew.w,.01); w=(M*vec4(position,1.)).xyz*S+ab; n=normalize(mat3(M)*nm.xyz);
        #ifdef KERN
          w+=normalize(w-${AUGE_M})*.045*S;
        #endif
          gl_Position=projectionMatrix*viewMatrix*hin4*vec4(w,1.);
        #ifdef KERN
          if(mal>.9) gl_Position=vec4(0.,0.,9.,1.); /* a cloud of hair hides nothing */
        #endif
        }`,
                fragmentShader: kern
                  ? 'varying vec3 w,n,o; varying float mal; uniform float form,fort; void main(){ if(form<.9||fort>.12||w.y<0.) discard; gl_FragColor=vec4(0.); }'
                  : `varying vec3 w,n,o; varying float mal; uniform float time,form,fort,dawn,hell; uniform vec3 f1,f2; ${RAUSCH_BILD} void main(){ float da=smoothstep(.55,1.,form)*(1.-smoothstep(0.,.4,fort))*hell; if(da<.004||w.y<0.) discard; vec3 v=normalize(${AUGE_M}-w), N=normalize(n); if(mal>.9&&!gl_FrontFacing) discard; if(dot(N,v)<0.) N=-N; float nv=min(1.,dot(N,v)); vec3 q=o*2.6; q.y-=time*.05; q+=.45*vec3(ra(q*1.3+time*.09),ra(q*1.3+7.-time*.07),ra(q*1.3+3.)); float schwade=smoothstep(.30,.72,fb3(q*1.5+vec3(0.,0.,time*.07)));
          float li=max(0.,dot(N,normalize(v+vec3(.6*v.z,.9,-.6*v.x)))), wolke=step(.9,mal), weich=mix(smoothstep(-.05,.42,nv),smoothstep(.05,1.,nv)*.92,wolke), dichte=weich*(.42+.58*schwade); vec3 c=mix(f2,f1,li)*(.24+.72*li*li)*(.55+.45*schwade)*max(mal,.0)*1.25; float a=da*dichte*dichte; if(mal<-.5){ c=vec3(.01,.006,.02); a=da*.9; }
          gl_FragColor=vec4(c*mix(.22,.30,wolke)*(1.+.9*dawn),1.); ${AUSGABE} gl_FragColor=vec4(gl_FragColor.rgb*a,a*mix(.72,.80,wolke))*(1.-.6*dawn); }`,
              }),
            ),
            tier,
            kern ? 6.1 : 6.2,
          ),
        );
    }
    for (const o of sicht) o.visible = false;
    const _m = new THREE.Matrix4(),
      _p = new V(),
      _w = new V(),
      alt = new V(NaN),
      sog = new V(),
      ki = {
        rede: 0,
        hoert: 0,
        denkt: 0,
        ansprache: 0,
        freude: 0,
        eifer: 0.3,
        anlass: null,
        reise: null,
        zeigt: null,
        hol: null,
        vor: null,
        spiel: null,
        sitz: null,
        tast: null,
        umfeld: null,
        geste: null,
        bleib: false,
        nurRechts: false,
        blickrichtung: 0,
        trage: new V(),
        gastV: new V(),
        stand: new V(),
        kopf: new V(),
        mitte: new V(),
      },
      wen = new V(0, 1, 0);
    let uhr = 0;
    const t = {
      name,
      S,
      w,
      k,
      u,
      ki,
      wen,
      sicht,
      ab: u.ab.value,
      get da() {
        return u.form.value > 0.003 && u.fort.value < 1;
      },
      // a point of the body in the measures of the sea
      wo: (knochen, aus) => k[knochen].getWorldPosition(aus).multiplyScalar(S).add(u.ab.value),
      bild(dt) {
        uhr += dt;
        if (dt > 0) w.bild(dt, uhr, ki, wen);
        wurzel.updateMatrixWorld(true);
        namen.forEach((name, i) => {
          const e = k[name].matrixWorld.elements,
            r = ruhe[name],
            o = i * 12;
          for (let c = 0; c < 3; c++) {
            daten[o + c * 4] = e[c];
            daten[o + c * 4 + 1] = e[4 + c];
            daten[o + c * 4 + 2] = e[8 + c];
            daten[o + c * 4 + 3] = e[12 + c] - e[c] * r.x - e[4 + c] * r.y - e[8 + c] * r.z;
          }
        });
        bild.needsUpdate = true;
        // the mane trails a little behind the movement
        k.hals.getWorldPosition(_p);
        if (!(alt.distanceTo(_p) < 1.5)) alt.copy(_p);
        if (dt > 0) {
          _w.subVectors(alt, _p)
            .multiplyScalar(0.1 / dt)
            .clampLength(0, 0.22);
          alt.copy(_p);
          sog.lerp(_w, 1 - Math.exp(-dt * 4));
        }
        u.weht.value.copy(sog).applyMatrix3(_m3.setFromMatrix4(wurzel.matrixWorld).invert());
      },
      raus() {
        bild.dispose();
      },
    };
    const _m3 = new THREE.Matrix3();
    return t;
  };

  const tiere = {},
    auge = new V(),
    meteore = [];
  let tierLaed = null;
  const holeTiere = () =>
    Promise.all(
      [
        // the raven: beats its wings where it was drawn, then flies its wide rounds over the sea, and stars fall
        holeTier('rabe', Rabe, 3.4, ['#7f9dff', '#b48cff'], 2.6).then((t) => {
          const { w, k, u, ki, wen, S } = t,
            platz = new V(0, 14.6 / S, -33 / S),
            RICHT = 0.55,
            _a = new V();
          let frei = 0,
            takt = 0.1,
            wo = 0;
          const halte = () => {
            w.ort.copy(platz);
            w.a = RICHT;
            w.v.set(Math.sin(RICHT) * 5, 0, Math.cos(RICHT) * 5);
          };
          return Object.assign(t, {
            morgen: false,
            ruhe() {
              u.form.value = u.fort.value = u.mehr.value = 0;
              frei = 0;
              meteore.length = 0;
            },
            wache() {
              u.zahl.value = bild_.linien.length;
              w.zustand = 'kreist';
              w.uhr = 999;
              w.haftet = 0;
              w.spann = 1;
              w.sinn = 1;
              w.mx = NaN;
              w.rolle = null;
              w.rollUhr = 9;
              w.sucht = false;
              ki.stand.set(auge.x / S, auge.y / S, auge.z / S);
              wen.copy(ki.stand);
              for (let i = 0; i < 50; i++) {
                halte();
                t.bild(1 / 50);
              }
              halte();
              wo = 0;
            },
            reist(uhr, dt) {
              frei = 1;
              w.uhr = 999;
              if (uhr > 5 && uhr < 24 && (takt -= dt) < 0) {
                takt = 0.16 + 0.5 * z0();
                const a = (z0() - 0.5) * 2.6,
                  r = 75 + 40 * z0(),
                  v = 46 + 30 * z0(),
                  s = z0() < 0.5 ? -1 : 1;
                meteore.push({
                  p: new V(Math.sin(a) * r, 42 + 30 * z0(), -Math.cos(a) * r),
                  v: new V(Math.cos(a) * s * v, -v * (0.35 + 0.3 * z0()), Math.sin(a) * s * v),
                  t: 0.7 + 0.5 * z0(),
                });
              }
              u.fort.value = smooth(21, 27, uhr) * 1.001;
              return uhr > 27;
            },
            zeige(dt, da) {
              for (const o of t.sicht) o.visible = da;
              for (let i = meteore.length - 1; i >= 0; i--) {
                const m = meteore[i];
                if (dt > 0)
                  for (let j = 0; j < 7; j++) {
                    const q = (dt * j) / 7;
                    spark(
                      m.p.x + m.v.x * q,
                      m.p.y + m.v.y * q,
                      m.p.z + m.v.z * q,
                      m.v.x * 0.04,
                      m.v.y * 0.04,
                      m.v.z * 0.04,
                      0.35 + 0.5 * z0(),
                      0.4 + 0.3 * z0(),
                      2.2 * Math.min(1, m.t * 3),
                      0,
                      0.75,
                      0.88,
                      1,
                    );
                  }
                m.p.addScaledVector(m.v, dt);
                if ((m.t -= dt) < 0) meteore.splice(i, 1);
              }
              if (!da) return;
              if (!frei) halte();
              else {
                ki.stand.set(auge.x / S, auge.y / S, auge.z / S);
                wen.copy(ki.stand);
              }
              t.bild(dt * 0.72);
              if (!frei) {
                halte();
                return;
              }
              if (dt > 0)
                for (const x of ['schwingeL0', 'schwingeR0']) {
                  t.wo(x, _a);
                  if (z0() < 0.8)
                    spark(_a.x, _a.y, _a.z, z0() - 0.5, -0.3, z0() - 0.5, 1 + 1.6 * z0(), 0.07 + 0.1 * z0() ** 2, 0.7, 0, 0.62, 0.66, 1);
                }
            },
          });
        }),
        // the lion: shakes its mane, comes down to the water on steps of light, stops at a distance and roars; that fetches the sun, and it walks away into it
        holeTier('loewe', Loewe, 6, ['#ffb04a', '#ff6f1e'], 3.0).then((t) => {
          const { w, k, u, ki, wen, S } = t,
            HUB = 7,
            platz = new V(0.1, 0, -33 / S),
            A = new V(2.7, 0, -5.0),
            B = new V(0.7, 0, -4.1),
            C = new V(4.2, 0, -15.5),
            _a = new V(),
            auf = [-1, -1, -1, -1];
          let teil = 0,
            seit = 0,
            frei = 0,
            gebruellt = false;
          const geh = (z) => {
              w.ziel.copy(z);
              w.uhr = w.wahl = w.lageUhr = 99;
            },
            weiter = () => {
              teil++;
              seit = 0;
            };
          return Object.assign(t, {
            morgen: false,
            ruhe() {
              u.form.value = u.fort.value = u.mehr.value = 0;
              frei = teil = seit = 0;
              t.morgen = gebruellt = false;
            },
            wache() {
              u.zahl.value = bild_.linien.length;
              w.setze(platz, Math.PI / 2);
              w.tempo = 0;
              t.ab.set(0, HUB, 0);
              geh(platz);
              wen.set(platz.x + 6, 1.4, platz.z + 2.2);
              ki.stand.copy(wen);
              for (let i = 0; i < 40; i++) {
                geh(platz);
                t.bild(1 / 40);
              }
              auf.fill(-1);
            },
            reist() {
              frei = 1;
              const rest = Math.hypot(w.ziel.x - w.ort.x, w.ziel.z - w.ort.z);
              if (teil === 0) {
                if (!w.tun && seit < 0.1) w.tue('schuettel');
                if (seit > 1.6) {
                  weiter();
                  geh(A);
                }
              } else if (teil === 1) {
                wen.set(A.x + 3, 1.2, A.z + 3);
                if (rest < 0.55 || seit > 16) {
                  weiter();
                  geh(B);
                }
              } else if (teil === 2) {
                wen.copy(auge).divideScalar(S);
                if ((rest < 0.3 && w.tempo < 0.1) || seit > 14) weiter();
              } else if (teil === 3) {
                if ((seit > 1.6 && Math.abs(w.om[0]) < 0.15) || seit > 5) {
                  weiter();
                  w.tun = null;
                  w.tue('gaehn');
                }
              } else if (teil === 4) {
                if (!gebruellt && seit > 1.1) {
                  gebruellt = t.morgen = true;
                  ton.ruf(1, 0.5);
                  [33, 45, 52, 57].forEach((m, i) => klang?.ton?.(m, 0.3, (i - 1.5) * 0.2, i * 0.1));
                  for (let i = 0; i < 3; i++) setTimeout(() => wave(w.ort.x * S, w.ort.z * S, 0.9 - 0.2 * i), i * 420);
                }
                if (seit > 1.1 && seit < 3.6) {
                  t.wo('kiefer', _a);
                  for (let i = 0; i < 9; i++) {
                    const a = w.a + (z0() - 0.5) * 0.9,
                      v = 5 + 9 * z0();
                    spark(
                      _a.x,
                      _a.y,
                      _a.z,
                      Math.sin(a) * v,
                      1 + 4 * (z0() - 0.3),
                      Math.cos(a) * v,
                      1.2 + 1.4 * z0(),
                      0.07 + 0.11 * z0() ** 2,
                      0.8,
                      0.6,
                      1,
                      0.74,
                      0.36,
                    );
                  }
                }
                if (seit > 6.4) {
                  weiter();
                  geh(C);
                }
              } else {
                wen.set(C.x * 1.6, 1.6, C.z * 1.6);
                u.fort.value = smooth(1, 12, seit) * 1.001;
                if (u.fort.value >= 1) return true;
              }
              return false;
            },
            zeige(dt, da) {
              for (const o of t.sicht) o.visible = da;
              if (!da) return;
              if (frei) seit += dt;
              else geh(platz);
              w.uhr = w.wahl = w.lageUhr = 99;
              ki.stand.copy(wen);
              t.bild(dt * (teil === 4 ? 0.62 : 0.66));
              if (teil <= 2)
                t.ab.y =
                  teil === 0
                    ? HUB
                    : teil === 1
                      ? HUB * (1 - smooth(0, 1, 1 - Math.hypot(A.x - w.ort.x, A.z - w.ort.z) / Math.hypot(A.x - platz.x, A.z - platz.z)))
                      : zu(t.ab.y, 0, dt, 2);
              u.mehr.value = zu(u.mehr.value, teil === 0 && frei ? 0.5 : teil === 4 && seit > 0.9 && seit < 4.4 ? 1 : 0, dt, 3);
              // every step lights up where the paw comes down: in the air a small burst, on the water a ring
              w.fuesse.auf.forEach((x, i) => {
                if (auf[i] >= 0 && x < 0 && frei) {
                  _a.copy(w.fuesse.ort[i]).multiplyScalar(S);
                  const y = Math.max(0.05, t.ab.y);
                  if (t.ab.y < 0.4) wave(_a.x, _a.z, 0.1);
                  for (let n = 0; n < 26; n++) {
                    const q = z0() * 6.283,
                      v = 0.6 + 2.2 * z0();
                    spark(
                      _a.x,
                      y,
                      _a.z,
                      Math.cos(q) * v,
                      0.4 + 1.3 * z0(),
                      Math.sin(q) * v,
                      0.7 + 1.1 * z0(),
                      0.06 + 0.09 * z0() ** 2,
                      0.7,
                      0.9,
                      1,
                      0.72,
                      0.35,
                    );
                  }
                }
                auf[i] = x;
              });
              const hell = u.form.value * (1 - u.fort.value);
              for (let i = 0; i < 6; i++)
                U.lamps.value[i].set(
                  (w.ort.x + Math.sin(w.a) * (i - 2.5) * 0.22) * S,
                  t.ab.y + 2,
                  (w.ort.z + Math.cos(w.a) * (i - 2.5) * 0.22) * S,
                  0.16 * hell,
                );
              U.lampR.value = 3;
            },
          });
        }),
      ].map((p) =>
        p.then(
          (t) => {
            tiere[t.name] = t;
          },
          (e) => console.error('Sternenmeer, Gestalt', e),
        ),
      ),
    );

  // ---- the game itself
  let bild_ = BILDER[0],
    nacht_ = 0 /* which picture stands in the sky, one after the other */,
    offen = [],
    phase = 'sterne' /* sterne, erwacht, reist, ruht */,
    uhr = 0,
    still_ = 0 /* seconds since something was joined */,
    geschafft = 0,
    treffer = 0,
    sprang = false,
    tauchte = false,
    fuehrt = null /* the hand that leads the light: { seite, von, war, nah } */,
    begruesst = false,
    zeigtHand = false,
    einmalGesagt = false,
    geladen = false,
    laed = null;
  const zeigSoll = new Float32Array(SM);
  const hat = (i) => offen.some((e) => e[0] === i || e[1] === i),
    naechster = () => {
      const v = fuehrt?.von ?? (treffer ? letzter : 0),
        e = offen.find((e) => e[0] === v) ?? offen.find((e) => e[1] === v);
      return e ? (e[0] === v ? e[1] : e[0]) : offen.length ? offen[0][0] : -9;
    };
  let letzter = 0;
  const beginne = () => {
    bild_ = BILDER[nacht_ % BILDER.length];
    if (bild_.id !== 'wal' && !tiere[bild_.id]) bild_ = BILDER[0];
    /* not loaded (yet) */ const l = typeof bild_.sterne === 'function' ? bild_.sterne() : bild_.sterne;
    sterne.forEach((s, i) => (l[i] ? s.copy(l[i]) : s.set(0, -99, 0)));
    bild_.linien.forEach(([a, b], i) => {
      G.von.value[i].copy(sterne[a]);
      G.bis.value[i].copy(sterne[b]);
    });
    offen = bild_.linien.map(([a, b], i) => [a, b, i]);
    G.voll.value.fill(0);
    G.lit.value.fill(0);
    zeigSoll.fill(0);
    W.form.value = 0;
    for (const t of Object.values(tiere)) t.ruhe();
    for (const l of U.lamps.value) l.w = 0;
    W.spread.value = 0;
    G.lines.value = 1;
    G.guide.value = 0;
    phase = 'sterne';
    uhr = still_ = treffer = letzter = 0;
    sprang = tauchte = false;
    fuehrt = null;
    whale.speed = 0;
    whale.wet.fill(null);
    U.flash.value = 0;
  };
  const anleiten = (sek = 9) =>
    !bild_.gefuehrt
      ? sage(T('Welche Sterne gehören zusammen?'), T('Das Licht halten und ausprobieren. Es zeigt leise, wohin es weitergeht'), sek)
      : sage(
          T('Verbinde die Sterne'),
          T(
            zeigtHand
              ? 'Auf den hellen Stern zeigen, kneifen und halten, zum nächsten ziehen'
              : maler.xr.isPresenting
                ? 'Auf den hellen Stern zeigen, Trigger halten, zum nächsten ziehen'
                : 'Den hellen Stern anklicken, halten und zum nächsten ziehen',
          ),
          sek,
        );
  const triff = (i, x) => {
    G.lit.value[i] = 1;
    letzter = i;
    still_ = 0;
    burst(sterne[i]);
    klang?.ton?.(TON[treffer % TON.length], 0.22, clamp(sterne[i].x / 40, -0.7, 0.7));
    treffer++;
  };
  const gewonnen = () => {
    phase = 'erwacht';
    uhr = 0;
    fuehrt = null;
    geschafft++;
    nacht_++;
    api.sichern = true;
    whale.bend = 0;
    klang?.fertig?.();
    [45, 57, 64, 69, 76].forEach((m, i) => klang?.ton?.(m, 0.26, (i - 2) * 0.2, 0.25 + i * 0.16));
    tiere[bild_.id]?.wache();
    if (bild_.id === 'wal') ton.ruf(0.8, 0.8);
    sage(T(bild_.name), T(bild_.wach), 5);
  };

  const lage = new THREE.Matrix4(),
    M4 = new THREE.Matrix4(),
    _a = new V(),
    _b = new V(),
    _c = new V();
  let masse = { breite: 1.3, hoehe: 2.36, rund: 0.65 },
    tuerDa = false,
    hebe = 0,
    steht = 0,
    zuK = 0,
    helligkeit = 0,
    da = 0,
    kopf = 1.6,
    bildNr = 0;
  const api = {
    offen: 0,
    drin: false,
    dunkel: false,
    tafeln: 1,
    hinten: 1.6,
    fortschritt: 0,
    platz: 60 * W_,
    sichern: false,
    eigen: true,
    get zu() {
      return zuK >= 1;
    },
    get phase() {
      return phase;
    },
    get offene() {
      return offen.length;
    },
    get geschafft() {
      return geschafft;
    },
    get bildnis() {
      return bild_.id;
    },
    linien: () => bild_.linien,
    tiere,
    sterne,
    whale,
    U,
    W,
    G,
    gruppe,
    tier,
    naechster,
    aus() {
      helligkeit = 0;
      gruppe.visible = tier.visible = false;
    },
    tuer(t) {
      tuerDa = !!t;
      if (t) {
        lage.copy(t.lage);
        masse = { breite: t.breite ?? 1.3, hoehe: t.hoehe ?? 2.36, rund: t.rund ?? 0 };
        hebe = t.hebe ?? 0;
        heimweg.material.uniforms.mass.value.set(masse.breite / 2, masse.hoehe, masse.rund);
      }
    },
    raum: () => ({ kind: 'stars', awake: geschafft }),
    stelle(d) {
      geschafft = Number.isFinite(d?.awake) ? clamp(Math.round(d.awake), 0, 9999) : 0;
      nacht_ = geschafft;
      beginne();
      U.dawn.value = 0;
    },
    async lade(nur = false) {
      if (!geladen) {
        geladen = true;
        male();
        api.fortschritt = 0.4;
      }
      if (!nur) {
        await (laed ??= baueFunken().then(() => {
          for (const o of tier.children) o.visible = true;
        }));
        await ton.hole();
        await (tierLaed ??= holeTiere());
        if (phase === 'sterne' && !treffer && BILDER[nacht_ % BILDER.length] !== bild_) beginne();
        api.fortschritt = 1;
      }
      return api;
    },
    entlade() {
      ton.vergiss();
    },
    // what can be done here, by name
    tu(id) {
      if (id === 'again') {
        if (phase === 'sterne' && !treffer) nacht_++;
        /* nothing begun yet: he would rather have another picture */ beginne();
        anleiten(5);
        klang?.tipp?.();
        return true;
      }
      if (id === 'hint') {
        if (phase !== 'sterne') return false;
        still_ = 99;
        anleiten(7);
        klang?.tipp?.();
        return true;
      }
      return false;
    },
    ziele() {
      if (!api.drin || da < 0.5) return [];
      if (phase === 'sterne')
        return [
          {
            id: 'stern',
            name: T('Nächster Stern'),
            jetzt: treffer < 2,
            wo: (v) => {
              const n = naechster();
              if (n < 0) return false;
              v.copy(sterne[n]).applyMatrix4(U.hin4.value);
              return api.drin;
            },
          },
        ];
      return [
        {
          id: 'wal',
          name: T(bild_.name),
          jetzt: true,
          wo: (v) => {
            const t = tiere[bild_.id];
            if (t) t.wo('kopf', v);
            else v.copy(spine[14]);
            v.applyMatrix4(U.hin4.value);
            return api.drin && (t ? t.da : W.form.value > 0.5);
          },
        },
      ];
    },
    bediene({ z, ort, richt, da: zeigt }) {
      if (!api.drin || !zeigt || da < 0.4 || !z) return null;
      if (z.hand) zeigtHand = true;
      else if (z.seite !== 'maus') zeigtHand = false;
      if (phase !== 'sterne') {
        if (fuehrt?.seite === z.seite) fuehrt = null;
        return null;
      }
      _a.copy(ort).applyMatrix4(U.kehr4.value);
      _b.copy(richt).transformDirection(U.kehr4.value);
      let i = -1,
        w = 9;
      for (let n = 0; n < SM; n++) {
        if (sterne[n].y < -50) continue;
        const x = _c.subVectors(sterne[n], _a).normalize().angleTo(_b);
        if (x < w) {
          w = x;
          i = n;
        }
      }
      const nah = w < (z.hand ? 0.075 : 0.055) ? i : -1;
      let neu = false;
      if (fuehrt?.seite === z.seite && !bild_.gefuehrt)
        for (const [a, b] of offen) {
          if (a === fuehrt.von) zeigSoll[b] = Math.max(zeigSoll[b], 0.45);
          if (b === fuehrt.von) zeigSoll[a] = Math.max(zeigSoll[a], 0.45);
        } // whoever holds the light sees softly where it may go
      if (nah >= 0) zeigSoll[nah] = 1;
      if (_b.y > 0.03) {
        G.spitze.value.copy(_a).addScaledVector(_b, 33);
        spitzeZeit = 0.12;
      }
      if (z.start && nah >= 0) {
        fuehrt = { seite: z.seite, von: nah, war: nah };
        if (!G.lit.value[nah]) triff(nah);
        neu = true;
      }
      if (fuehrt?.seite === z.seite) {
        fuehrt.nah = 0.15;
        if (!z.druck) fuehrt = null;
        else if (nah >= 0 && nah !== fuehrt.von) {
          const n = offen.findIndex((e) => (e[0] === fuehrt.von && e[1] === nah) || (e[1] === fuehrt.von && e[0] === nah));
          if (n >= 0) {
            const [a, , k] = offen[n];
            offen.splice(n, 1);
            if (a !== fuehrt.von) {
              G.von.value[k].copy(sterne[fuehrt.von]);
              G.bis.value[k].copy(sterne[nah]);
            }
            wachsen.push(k);
            triff(nah);
            fuehrt.von = fuehrt.war = nah;
            neu = true;
            if (!offen.length) gewonnen();
          } else if (bild_.linien.some((e) => (e[0] === fuehrt.von && e[1] === nah) || (e[1] === fuehrt.von && e[0] === nah)))
            fuehrt.von = fuehrt.war = nah; /* back along a line that already stands */
          else if (fuehrt.war !== nah) {
            fuehrt.war = nah;
            burst(sterne[nah], 30, 0.5, 0.35);
            klang?.ton?.(45, 0.05);
          }
        } // not these two: a soft breath, nothing is lost
        if (fuehrt) {
          G.von.value[KM].copy(sterne[fuehrt.von]);
          G.bis.value[KM].copy(_a).addScaledVector(_b, sterne[fuehrt.von].distanceTo(_a));
        }
      }
      return { weit: nah >= 0 || fuehrt?.seite === z.seite ? 6 : 2.5, gewaehlt: neu };
    },
    bild(dt, { gast, tun = null } = {}) {
      dt = Math.min(dt, 0.05);
      helligkeit = zu(helligkeit, api.drin ? 1 : clamp(api.offen), dt, 6);
      gruppe.visible = api.offen > 0.003 || api.drin || helligkeit > 0.01;
      if (!gruppe.visible) {
        tier.visible = false;
        return;
      }
      U.time.value += dt;
      U.hell.value = helligkeit * (geladen ? 1 : 0);
      U.tuerKehr.value.copy(lage).invert();
      U.tuerMass.value.set(masse.breite / 2, masse.hoehe, masse.rund, tuerDa && !api.drin ? 1 : 0);
      U.hin4.value.copy(lage).multiply(M4.makeTranslation(0, hebe, 0));
      U.kehr4.value.copy(U.hin4.value).invert();
      auge.copy(gast).applyMatrix4(U.kehr4.value);
      U.orb.value.copy(geteilt.orb.value).applyMatrix4(U.kehr4.value);
      gruppe.renderOrder = api.drin ? -2 : 0;
      tier.renderOrder = -1;
      nacht.visible = api.drin || api.dunkel;
      nacht.position.copy(gast);
      dom.position.copy(gast);
      if (!api.drin) {
        kopf = auge.y;
        begruesst = false;
      }
      da = api.drin ? helligkeit * api.tafeln : 0;
      if (!api.drin) steht = zuK = 0;
      else if (api.tafeln >= 1) {
        steht += dt;
        if (steht > 0.5) zuK = Math.min(1, zuK + dt / 1.1);
      }
      heimweg.visible = api.drin && tuerDa && zuK < 1;
      if (heimweg.visible) {
        const b = masse.breite / 2;
        heimweg.matrix
          .copy(lage)
          .multiply(M4.makeTranslation(-b, masse.hoehe / 2, api.hinten))
          .multiply(M4.makeScale(Math.max(0.001, 1 - smooth(0, 1, zuK)), 1, 1))
          .multiply(M4.makeTranslation(b, 0, 0));
        heimweg.matrixWorldNeedsUpdate = true;
        heimweg.material.uniforms.da.value = helligkeit * api.tafeln * smooth(0, 1, (1 - zuK) / 0.35);
      }
      if (api.drin && dt > 0 && tun) for (const id of ['again', 'hint']) if (tun.start(id)) api.tu(id);
      if (!begruesst && da > 0.9 && steht > 0.8) {
        begruesst = true;
        if (phase === 'sterne') anleiten(12);
      }
      // ---- the course of things
      uhr += dt;
      if (fuehrt && (fuehrt.nah -= dt) < 0) fuehrt = null;
      G.voll.value[KM] = zu(G.voll.value[KM], fuehrt ? 1 : 0, dt, 9);
      for (let n = wachsen.length - 1; n >= 0; n--)
        if ((G.voll.value[wachsen[n]] = Math.min(1.001, G.voll.value[wachsen[n]] + dt * 4)) > 1) wachsen.splice(n, 1);
      spitzeZeit -= dt;
      G.spitzeDa.value = zu(G.spitzeDa.value, spitzeZeit > 0 && phase === 'sterne' && !fuehrt ? 1 : 0, dt, 12);
      for (let i = 0; i < SM; i++) {
        G.zeig.value[i] = zu(G.zeig.value[i], zeigSoll[i], dt, 12);
        zeigSoll[i] = 0;
      }
      let morgen = 0;
      if (phase === 'sterne') {
        still_ += dt * (api.drin ? 1 : 0);
        G.guide.value = zu(G.guide.value, 1, dt, 1.4);
        G.nextStar.value = naechster();
        G.ruf.value = zu(G.ruf.value, bild_.gefuehrt || still_ > 14 ? 1 : 0, dt, 3);
        if (treffer === 1 && !fuehrt && still_ > 1.2 && still_ < 1.4)
          sage(T('Halten und ziehen'), T('Lass das Licht nicht los, bis es am nächsten Stern ist'), 6);
      } else if (phase === 'erwacht') {
        const x = uhr / 3.4,
          ti = tiere[bild_.id];
        if (ti) ti.u.form.value = smooth(0.04, 1, x);
        else W.form.value = smooth(0.08, 1, x);
        U.flash.value = Math.exp(-x * 7);
        G.lines.value = 1 - smooth(0.22, 0.6, x);
        G.guide.value = 1 - smooth(0.3, 0.8, x);
        if (x >= 1) {
          phase = 'reist';
          uhr = 0;
          U.flash.value = 0;
        }
      } else if (phase === 'reist' && tiere[bild_.id]) {
        const ti = tiere[bild_.id];
        morgen = ti.morgen ? 1 : 0;
        if (ti.reist(uhr, dt)) {
          phase = 'ruht';
          uhr = 0;
          sage(T('Bis zur nächsten Nacht'), T('Die Sterne kommen gleich wieder'), 6);
        }
      } else if (phase === 'reist') {
        const l = whale.way.l,
          v = whale.u / l;
        whale.bend = 0.8 * smooth(0, 3, uhr);
        const soll = v < 0.22 ? 9 : v < 0.5 ? 13 : v < 0.69 ? 20 : v < 0.9 ? 13 : 16;
        whale.speed = zu(whale.speed, soll, dt, 0.7);
        whale.u += whale.speed * dt;
        morgen = v > 0.4 ? 1 : 0;
        if (!tauchte && spine[2].y < 0) {
          tauchte = true;
          ton.gischt(1);
        }
        if (tauchte && !sprang && spine[1].y > 0) {
          sprang = true;
          ton.gischt(1);
          ton.ruf(1, 0.95);
        }
        if (sprang && spine[30].y < -4 && spine[2].y < -4) {
          phase = 'ruht';
          uhr = 0;
          sage(T('Bis zur nächsten Nacht'), T('Die Sterne kommen gleich wieder'), 6);
        }
      } else {
        morgen = uhr < 5 && (tiere[bild_.id]?.morgen ?? true) ? 1 : 0;
        whale.u += whale.speed * dt;
        W.form.value = Math.min(W.form.value, 1 - smooth(1, 3, uhr));
        if (uhr > 10 && U.dawn.value < 0.02) beginne();
      }
      U.dawn.value = morgen ? Math.min(1, U.dawn.value + dt / 9) : Math.max(0, U.dawn.value - dt / 6);
      SUN.set(0.27, lerp(-0.06, 0.05, smooth(0.45, 1, U.dawn.value)), -1).normalize();
      if (
        (geladen && Math.abs(gemalt - U.dawn.value) > 0.012 && bildNr % 3 === 0) ||
        (geladen && gemalt !== U.dawn.value && (U.dawn.value === 0 || U.dawn.value === 1))
      )
        male();
      bildNr++;
      // ---- the whale and what flies off it
      whale.wag = phase === 'erwacht' ? 0.4 : 0.8;
      W.spread.value = zu(W.spread.value, sprang ? 0.35 : 0.1, dt, 0.8);
      whale.hot = 1.4;
      if (W.form.value > 0) {
        whale.place(phase === 'sterne' ? 0 : dt);
        whale.splash(dt);
      }
      const walDa = W.form.value > 0.003 && api.drin;
      for (const o of tier.children) if (!gischt.includes(o) && !Object.values(tiere).some((t) => t.sicht.includes(o))) o.visible = walDa;
      for (const t of Object.values(tiere)) t.zeige(dt, api.drin && t.da);
      if (dt > 0) fly(dt);
      tier.visible = api.drin;
      U.wach.value = walDa || Object.values(tiere).some((t) => t.da) || U.waves.value.some((w) => U.time.value - w.z < 9) ? 1 : 0;
      if (titel) {
        titelZeit -= dt;
        titel.da.value = zu(titel.da.value, titelZeit > 0 ? da : 0, dt, 3.5);
        titel.m.visible = titel.da.value > 0.01;
        if (titel.m.visible) {
          titel.m.scale.setScalar(1.4);
          titel.m.position.set(0, kopf - 0.46, -2.5).applyMatrix4(U.hin4.value);
          titel.m.lookAt(gast);
        }
      }
    },
    raus() {
      for (const t of Object.values(tiere)) t.raus();
      szene.remove(gruppe, tier);
      for (const g of [gruppe, tier, malSzene])
        g.traverse((o) => {
          o.geometry?.dispose();
          o.material?.dispose?.();
        });
      titel?.t.dispose();
      ziel.dispose();
      leer.dispose();
    },
  };
  let spitzeZeit = 0;
  const wachsen = [];
  beginne();
  return api;
}
