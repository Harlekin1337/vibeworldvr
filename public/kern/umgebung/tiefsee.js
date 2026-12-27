// The deep: a sea floor of light. One single full-screen pass draws water, surface, shafts and sand; everything else is thin additive light.
// An environment like nebelsee.js: baueOrt(renderer, scene) -> { see: { ring }, stimmungen, stimme, folge }.
import { THREE } from '../../vendor/iwsdk.js';
import { setzeGelaende } from '../gelaende.js';
import { geteilt, RAUSCH, AUSGABE, AUGE, mobil, wuerfler } from '../luft.js';
const V = THREE.Vector3,
  HOCH = 30,
  LICHT = new V(0.2, 0.86, -0.46).normalize();

// Real caustics: the wavy surface bends a grid of light, and where the grid is squeezed together it is bright. Tileable, painted anew for every picture.
function baueKaustik(maler) {
  const ziel = new THREE.WebGLRenderTarget(512, 512, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    anisotropy: 2,
  });
  const z = wuerfler(21),
    w = [];
  for (let i = 0; i < 15; i++) {
    const a = z() * 6.283,
      k = 1.5 + Math.pow(z(), 1.4) * 7.5,
      kx = Math.round(Math.cos(a) * k),
      ky = Math.round(Math.sin(a) * k);
    if (!kx && !ky) {
      i--;
      continue;
    }
    const l = Math.hypot(kx, ky);
    w.push(
      `v+=vec2(${kx}.,${ky}.)*cos(dot(p,vec2(${kx}.,${ky}.))*6.28318+${(z() * 6.28).toFixed(3)}+zeit*${(0.34 * Math.sqrt(l) * (z() < 0.5 ? -1 : 1)).toFixed(3)})*${(0.0155 / Math.pow(l, 1.55)).toFixed(6)};`,
    );
  }
  const g = new THREE.PlaneGeometry(1.5, 1.5, 230, 230),
    m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
        side: THREE.DoubleSide,
        uniforms: { zeit: geteilt.zeit },
        vertexShader: `uniform float zeit; varying vec2 alt,neu; void main(){ vec2 p=position.xy+.5, v=vec2(0.); ${w.join('')} alt=p; neu=p+v; gl_Position=vec4(neu*2.-1.,0.,1.); }`,
        fragmentShader:
          'varying vec2 alt,neu; void main(){ float a=abs(dFdx(alt.x)*dFdy(alt.y)-dFdx(alt.y)*dFdy(alt.x)), b=abs(dFdx(neu.x)*dFdy(neu.y)-dFdx(neu.y)*dFdy(neu.x)); gl_FragColor=vec4(vec3(min(a/max(b,1e-9),6.)),1.); }',
      }),
    );
  m.frustumCulled = false;
  const s = new THREE.Scene(),
    k = new THREE.Camera();
  s.add(m);
  const klein = new THREE.WebGLRenderTarget(384, 384, {
      depthBuffer: false,
      generateMipmaps: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
    }),
    s2 = new THREE.Scene(),
    m2 = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        uniforms: { kaustik: { value: ziel.texture } },
        vertexShader: 'varying vec2 k; void main(){ k=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader:
          'varying vec2 k; uniform sampler2D kaustik; void main(){ gl_FragColor=vec4(vec3(max(0.,textureLod(kaustik,k*3.,3.1).r*textureLod(kaustik,k+.17,3.4).r-.70)*.5),1.); }',
      }),
    );
  m2.frustumCulled = false;
  s2.add(m2);
  return {
    bild: ziel.texture,
    strahlen: klein.texture,
    male() {
      const war = maler.xr.enabled,
        alt = maler.getRenderTarget(),
        c = maler.getClearColor(new THREE.Color()),
        ca = maler.getClearAlpha();
      maler.xr.enabled = false;
      maler.setRenderTarget(ziel);
      maler.setClearColor(0, 0);
      maler.clear();
      maler.render(s, k);
      maler.setRenderTarget(klein);
      maler.render(s2, k);
      maler.setRenderTarget(alt);
      maler.setClearColor(c, ca);
      maler.xr.enabled = war;
    },
  };
}
const WASSER = /* glsl */ `
const vec3 L=vec3(${LICHT.toArray()
  .map((x) => x.toFixed(5))
  .join(',')}); const float HOCH=${HOCH.toFixed(1)};
vec3 wasser(vec3 r){ float s=max(dot(r,L),0.), y=r.y; vec3 c=mix(vec3(.0004,.0022,.0085),vec3(.0010,.0098,.0270),smoothstep(-.55,.14,y)); c=mix(c,vec3(.0016,.0270,.0600),smoothstep(.05,.80,y)); return c+vec3(.002,.034,.060)*pow(s,3.5)+vec3(.030,.150,.180)*pow(s,16.)*.50; }`;
const ADD = { transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending };
const fern = 'float fern(float d){ return exp(-d*.055); }';

function baueWasserraum(szene, kaustik, strahlen) {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(300, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: true,
      fog: false,
      uniforms: { ...geteilt, kaustik: { value: kaustik }, strahlen: { value: strahlen } },
      defines: { SCHRITTE: mobil ? 8 : 12 },
      vertexShader:
        'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: `precision highp float; varying vec3 w; uniform float zeit,orbLicht; uniform vec3 orb,orbFarbe; uniform sampler2D kaustik,strahlen; ${RAUSCH} ${WASSER}
    float kau(vec2 p,float l){ return textureLod(kaustik,p,l).r; }
    void main(){ vec3 auge=${AUGE}, r=normalize(w-auge); vec3 c=wasser(r); float T=46.; vec2 schraeg=L.xz/L.y;
      if(r.y<-.002){ float t=auge.y/-r.y; vec3 p=auge+r*t; float weg=exp(-t*.062);
        if(weg>.012){ vec2 q=p.xz+schraeg*HOCH; vec2 dx=dFdx(q), dy=dFdy(q); // sand: long soft dunes, small ripples, light moving over both
          float d1=rs(p.xz*.22)+.5*rs(p.xz*.6+4.); vec2 rp=p.xz*mat2(.8,.6,-.6,.8); float ph=rp.x*19.+13.*rs(p.xz*.42)+6.*rs(p.xz*1.3+2.)+1.6*rs(p.xz*4.1); float nah=exp(-t*.17); float rippe=(1.-2.*abs(sin(ph*.5)))*nah*.72*smoothstep(.15,.75,rs(p.xz*.55+3.)); float korn=(hs(floor(p.xz*190.))-.5)*exp(-t*.55);
          vec2 gx=dx*.17, gy=dy*.17; gx*=max(1.,.0052/max(length(gx),1e-7)); gy*=max(1.,.0052/max(length(gy),1e-7)); float l1=log2(max(1.,512.*sqrt(length(gx)*length(gy)))); float k1=textureGrad(kaustik,q*.17,gx,gy).r*.6+kau(q.yx*.26+.37,l1+.6)*.4, k2=kau(q*.071+.3,l1); float licht=.11+.60*pow(k1,1.3)*(.25+.75*k2)*(.18+.82*smoothstep(.30,.80,rs(q*.075+zeit*.02)));
          vec3 sand=vec3(.013,.060,.088)*(.62+.42*d1)*(1.+.30*rippe+.35*korn); vec3 f=sand*licht*(1.+.55*rippe);
          vec3 lo=orb-p; float la=dot(lo,lo); f+=orbFarbe*orbLicht*mix(sand,vec3(.03,.05,.06),.5)*.9*max(lo.y,0.)/(la*sqrt(la)+.35)*(1.+.5*rippe);
          c=mix(c,f,weg); T=min(T,t); } }
      else if(r.y>.10){ float t=(HOCH-auge.y)/r.y; vec2 q=(auge+r*t).xz; float fenster=smoothstep(.40,.86,r.y); float l=log2(1.+t*.03); float k=kau(q*.040,l+.7)*.6+kau(q*.019+.2,l+.9)*.4, k2=kau(q*.0085+.4,l+1.2); c+=(vec3(.06,.34,.42)*pow(k*.70,1.7)*(.25+.75*k2)*(.16+1.25*pow(max(dot(r,L),0.),6.)))*exp(-t*.030)*fenster; T=min(T,t); }
      float s=max(dot(r,L),0.), phase=.30+1.5*pow(s,5.)+.22*pow(1.-s,2.); float summe=0., v=0.; // shafts of light, real depth: every step asks how much light the surface lets through towards this point
      for(int i=0;i<SCHRITTE;i++){ float u=(float(i)+.5)/float(SCHRITTE), t=T*u*u, dt=2.*T*u/float(SCHRITTE); vec3 p=auge+r*t; float tief=HOCH-p.y; vec2 q=p.xz+schraeg*tief; float strahl=textureLod(strahlen,q*.0054,0.).r*2.5; summe+=strahl*exp(-t*.050-tief*.040)*dt; }
      c+=vec3(.008,.118,.205)*summe*phase*.33;
      gl_FragColor=vec4(c,1.); ${AUSGABE} }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = -20;
  m.raycast = () => {};
  szene.add(m);
  return m;
}

// A field of thin stalks of light on the sand. Waves of glow run through it, from the orb, from the visitor's steps and by themselves.
function baueWiese(szene, u) {
  const n = mobil ? 14000 : 54000,
    z = wuerfler(8),
    STUFEN = 5,
    g = new THREE.InstancedBufferGeometry(),
    pos = [],
    ix = [];
  for (let i = 0; i <= STUFEN; i++) pos.push(-1, i / STUFEN, 0, 1, i / STUFEN, 0);
  for (let i = 0; i < STUFEN; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(ix);
  const rausch = (() => {
    const h = (x, y) => {
        const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
        return s - Math.floor(s);
      },
      f = (t) => t * t * (3 - 2 * t);
    return (x, y) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        a = f(x - i),
        b = f(y - j);
      return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
    };
  })();
  const a = new Float32Array(n * 4),
    b = new Float32Array(n * 4);
  let i = 0;
  while (i < n) {
    const r = 1.7 + Math.pow(z(), 0.8) * 34,
      w = z() * 6.2832,
      x = Math.cos(w) * r,
      y = Math.sin(w) * r,
      d = rausch(x * 0.16 + 21, y * 0.16 + 13) * 0.6 + rausch(x * 0.47, y * 0.47 + 5) * 0.4,
      dicht = Math.max(0, (d - 0.4 + 0.16 * Math.exp(-(r - 7) * (r - 7) * 0.03)) * 4.4) * (1.25 - r * 0.02);
    if (z() > dicht) continue;
    const hoch = (0.08 + 0.4 * Math.pow(z(), 1.7)) * (0.55 + 0.65 * Math.min(1, dicht)) * (1 + r * 0.012);
    a.set([x, y, hoch, z()], i * 4);
    b.set([z() * 6.28, rausch(x * 0.09 + 40, y * 0.09), z(), 0.0016 + 0.0016 * z()], i * 4);
    i++;
  }
  g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4));
  g.setAttribute('b', new THREE.InstancedBufferAttribute(b, 4));
  g.instanceCount = n;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      ...ADD,
      side: THREE.DoubleSide,
      uniforms: u,
      vertexShader: `attribute vec4 a,b; uniform float zeit,pix; uniform vec3 orb,gast; uniform vec4 ringe[8]; varying vec3 f; varying vec2 k; ${fern} ${RAUSCH}
    void main(){ float s=position.y; vec2 o=a.xy; float wind=zeit*.55; vec2 bieg=vec2(sin(o.x*.35+wind+b.x*.25),cos(o.y*.31+wind*.8+b.x*.25))*.34+vec2(sin(zeit*1.3+b.x),cos(zeit*1.1+b.x*1.7))*.10; vec2 weg=o-gast.xz; float nah=length(weg); bieg+=weg/max(nah,.1)*smoothstep(1.1,.1,nah)*1.1*smoothstep(2.2,1.2,gast.y); vec3 p=vec3(o.x,0.,o.y); p.xz+=bieg*s*s*a.z; p.y=a.z*s*(1.-.25*dot(bieg,bieg)*s);
      vec4 e=viewMatrix*vec4(p,1.); float d=max(-e.z,.05), px=d/(projectionMatrix[1][1]*pix), breit=max(b.w,px*.80), duenn=b.w/breit; e.x+=position.x*breit*(1.-.45*s); gl_Position=projectionMatrix*e;
      float welle=pow(max(0.,sin(rs(o*.11+7.)*9.+length(o)*.22-zeit*.42)),7.); float puls=0.; for(int i=0;i<8;i++){ float t=zeit-ringe[i].z; if(t<9.&&t>=0.){ float l=length(o-ringe[i].xy)-t*2.1; puls+=exp(-l*l*3.)*exp(-t*.42)*ringe[i].w; } } vec3 lo=orb-p; float beim=exp(-dot(lo,lo)*.55);
      vec3 kalt=mix(vec3(.02,.42,.62),vec3(.05,.85,.66),b.y), art=mix(kalt,vec3(.42,.20,1.),smoothstep(.56,.76,b.y)); art=mix(art,vec3(1.,.28,.55),step(.965,b.z)*.8);
      float hell=.10+.16*b.z+1.25*welle+2.6*puls; f=(art*hell*(.10+.90*s*s)+vec3(1.,.62,.30)*beim*.5*s)*fern(d)*mix(duenn,1.,.22); k=vec2(position.x,s); }`,
      fragmentShader: `varying vec3 f; varying vec2 k; void main(){ float q=1.-k.x*k.x; gl_FragColor=vec4(f*q*smoothstep(1.,.9,k.y)*1.35,1.); ${AUSGABE} }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 2;
  m.raycast = () => {};
  szene.add(m);
  // the glowing heads of the stalks
  const kg = new THREE.BufferGeometry(),
    kn = Math.floor(n * 0.55);
  kg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(kn * 3), 3));
  kg.setAttribute('a', new THREE.BufferAttribute(a.slice(0, kn * 4), 4));
  kg.setAttribute('b', new THREE.BufferAttribute(b.slice(0, kn * 4), 4));
  const k = new THREE.Points(
    kg,
    new THREE.ShaderMaterial({
      ...ADD,
      uniforms: u,
      vertexShader: m.material.vertexShader
        .replace('varying vec2 k;', '')
        .replace('float s=position.y;', 'float s=1.;')
        .replace(/e\.x\+=position\.x[^;]*;/, '')
        .replace(
          'k=vec2(position.x,s);',
          'float gr=.030*(.5+b.z)*projectionMatrix[1][1]*pix/d; f*=min(1.,gr*gr*.12); gl_PointSize=clamp(gr,2.2,48.);',
        ),
      fragmentShader: `varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p)*4.; if(d>1.) discard; gl_FragColor=vec4(f*(exp(-d*22.)*3.2+exp(-d*4.5)*.55*(1.-d)),1.); ${AUSGABE} }`,
    }),
  );
  k.frustumCulled = false;
  k.renderOrder = 2.1;
  k.raycast = () => {};
  szene.add(k);
}

// Drifting specks: they wrap around the eye, so there are always enough of them and never too many.
function baueSchwebe(szene, u) {
  const n = mobil ? 2200 : 7000,
    z = wuerfler(3),
    p = new Float32Array(n * 3),
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    p.set([z(), z(), z()], i * 3);
    a.set([z(), z() * 6.28, z()], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('a', new THREE.BufferAttribute(a, 3));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      ...ADD,
      uniforms: u,
      vertexShader: `attribute vec3 a; uniform float zeit,pix; uniform vec3 gast; varying vec3 f; varying float weich; ${fern} void main(){ vec3 K=vec3(26.,13.,26.); vec3 q=position*K+vec3(sin(zeit*.11+a.y)*.9+zeit*.05,-zeit*.035*(.5+a.x),cos(zeit*.09+a.y*2.)*.9); vec3 m=vec3(gast.x,6.3,gast.z)-K*.5; q=mod(q-m,K)+m; vec4 e=viewMatrix*vec4(q,1.); float d=max(-e.z,.02); float leucht=step(.80,a.z), an=pow(max(0.,sin(zeit*(.35+a.x*.5)+a.y)),5.); vec3 c=mix(vec3(.05,.20,.24)*.55,mix(vec3(.05,.75,1.),vec3(.35,.35,1.),a.x)*(.10+2.2*an),leucht);
      float gr=mix(.007+.010*a.x,.022,leucht)*projectionMatrix[1][1]*pix/d; vec3 rand=min(q-m,K-(q-m)); float ein=smoothstep(0.,2.,min(rand.x,min(rand.y,rand.z))); f=c*fern(d)*ein*smoothstep(.12,.6,d)*min(1.,gr*gr*.2); gl_PointSize=clamp(gr,1.8,40.); weich=leucht; gl_Position=projectionMatrix*e; }`,
      fragmentShader: `varying vec3 f; varying float weich; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p)*4.; if(d>1.) discard; gl_FragColor=vec4(f*(1.-d)*mix(exp(-d*2.),exp(-d*16.)*2.+exp(-d*3.)*.25,weich),1.); ${AUSGABE} }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 3;
  m.raycast = () => {};
  szene.add(m);
}

// Jellyfish made only of light: bell, frills and threads are thin glowing skins, all shaped on the card.
function baueQuallen(szene, u) {
  const z = wuerfler(17),
    liste = [
      // x, y, z, radius, hue, length of threads
      [-2.3, 2.5, -4.4, 0.36, 0, 3.4],
      [4.6, 3.8, -8.5, 0.5, 1, 5.4],
      [-7.5, 4.9, -12, 0.62, 2, 6.4],
      [-0.6, 11.5, -21, 2.7, 1, 15],
      [12.5, 6.4, -17, 0.75, 0, 8.5],
      [1.8, 2.9, 5.6, 0.38, 2, 3.8],
      [-5, 5.6, 8, 0.7, 1, 7],
      [9, 7, 11, 0.9, 0, 8.5],
      [-9.5, 3.4, 1.5, 0.5, 1, 4.6],
      [-19, 12, -32, 1.9, 0, 14],
      [6, 9, -30, 0.9, 2, 9],
      [20, 13, -36, 1.5, 1, 12],
      [16, 5, -2, 0.6, 2, 6],
    ];
  const FARBE = [
      ['#1fb8ff', '#8a5bff'],
      ['#ff5fa8', '#7a48ff'],
      ['#28ffd0', '#2f7dff'],
    ],
    orte = [],
    arten = [],
    f1 = [],
    f2 = [];
  for (const [x, y, zz, r, h, l] of liste) {
    orte.push(x, y, zz, r);
    arten.push(z() * 6.28, l / r, 0.75 + z() * 0.4, h);
    f1.push(...new THREE.Color(FARBE[h][0]).toArray());
    f2.push(...new THREE.Color(FARBE[h][1]).toArray());
  }
  const inst = (g) => {
    const q = new THREE.InstancedBufferGeometry();
    q.index = g.index;
    for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
    q.setAttribute('ort', new THREE.InstancedBufferAttribute(new Float32Array(orte), 4));
    q.setAttribute('art', new THREE.InstancedBufferAttribute(new Float32Array(arten), 4));
    q.setAttribute('f1', new THREE.InstancedBufferAttribute(new Float32Array(f1), 3));
    q.setAttribute('f2', new THREE.InstancedBufferAttribute(new Float32Array(f2), 3));
    q.instanceCount = liste.length;
    return q;
  };
  const GEMEIN = `attribute vec4 ort,art; attribute vec3 f1,f2; uniform float zeit,pix; ${fern}
    float takt(float v){ float t=zeit*.62*art.z/sqrt(max(ort.w,.4))+art.x-v; float s=fract(t/6.2832); return s<.32?sin(s/.32*1.5708):pow(1.-(s-.32)/.68,1.6); } // quick squeeze, slow opening
    vec3 mitte(float v){ float t=zeit-v; return ort.xyz+vec3(sin(t*.050*art.z+art.x)*1.1,sin(t*.085+art.x*2.)*.55,cos(t*.043+art.x*3.)*1.1)*(.6+ort.w*.5); }
    vec3 glocke(float w,float s){ float z=takt(0.), r=sin(min(s,1.)*1.72)*(1.02-.17*z*smoothstep(.2,1.,s)), y=cos(s*1.60)*(.70+.15*z)-.10*z*s; r*=1.+.018*cos(w*16.)*smoothstep(.55,1.,s); y+=.045*cos(w*16.)*smoothstep(.82,1.,s); r*=1.-.10*smoothstep(.90,1.,s); return vec3(cos(w)*r,y,sin(w)*r); }
    vec3 neige(vec3 p){ float a=.26*sin(zeit*.06+art.x), b=.22*cos(zeit*.05+art.x*1.7); p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy; p.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*p.yz; return p; }`;
  const stoff = (vs, fs) =>
    new THREE.ShaderMaterial({
      ...ADD,
      side: THREE.DoubleSide,
      uniforms: u,
      vertexShader: GEMEIN + vs,
      fragmentShader: `uniform float zeit; ${RAUSCH} ${fs}`.replace('/*AUS*/', AUSGABE),
    });
  // bell
  const haut = new THREE.PlaneGeometry(1, 1, 72, 26),
    mBell = new THREE.Mesh(
      inst(haut),
      stoff(
        `varying vec2 k; varying vec3 n,v,c1,c2; varying float fe,s0;
    void main(){ float w=uv.x*6.28318, s=uv.y; k=vec2(w,s); vec3 p=glocke(w,s), a=glocke(w+.02,s)-p, b=glocke(w,s+.01)-p; if(s<.02) n=vec3(0.,1.,0.); else n=normalize(cross(b,a)); n=neige(n); vec3 q=mitte(0.)+neige(p)*ort.w; vec4 e=viewMatrix*vec4(q,1.); v=normalize((inverse(viewMatrix)*vec4(0.,0.,0.,1.)).xyz-q); c1=f1;c2=f2; fe=fern(-e.z); s0=art.x; gl_Position=projectionMatrix*e; }`,
        `varying vec2 k; varying vec3 n,v,c1,c2; varying float fe,s0; void main(){ float q=abs(dot(normalize(n),normalize(v))), rand=pow(1.-q,2.4), s=k.y; float rippe=pow(abs(cos(k.x*8.)),18.)*smoothstep(.12,.4,s), fein=pow(abs(cos(k.x*32.+sin(s*20.)*.4)),6.)*smoothstep(.55,.95,s); float saum=exp(-pow((s-.965)/.022,2.)); float wolk=fb(vec2(k.x*2.2+s0,s*5.)); float fleck=smoothstep(.70,.80,rs(vec2(k.x*9.+s0,s*17.)))*smoothstep(.25,.5,s)*(1.-smoothstep(.8,.95,s));
      float organ=exp(-pow((s-.30)/.10,2.))*(.35+.65*pow(abs(cos(k.x*2.)),2.)); float atem=.8+.2*sin(zeit*.9+s0);
      vec3 c=c1*(rand*.85+.022+.07*wolk)+mix(c1,vec3(1.),.35)*(rippe*(.12+.4*rand)+saum*.55)+c2*(fein*.18+organ*.85*atem+fleck*.55)+mix(c2,vec3(1.,.8,.9),.5)*exp(-s*s*30.)*.35; c*=.36+.30*atem; gl_FragColor=vec4(c*fe*.72,1.); /*AUS*/ }`,
      ),
    );
  mBell.renderOrder = 4;
  // frilled arms under the bell
  const armG = new THREE.InstancedBufferGeometry(),
    ap = [],
    ai = [],
    ARME = 6,
    AN = 150;
  for (let a = 0; a < ARME; a++) for (let i = 0; i <= AN; i++) for (let j = 0; j <= 4; j++) ap.push(a, i / AN, j / 4 - 0.5);
  for (let a = 0; a < ARME; a++)
    for (let i = 0; i < AN; i++)
      for (let j = 0; j < 4; j++) {
        const o = (a * (AN + 1) + i) * 5 + j;
        ai.push(o, o + 1, o + 5, o + 1, o + 6, o + 5);
      }
  armG.setAttribute('position', new THREE.Float32BufferAttribute(ap, 3));
  armG.setIndex(ai);
  const mArm = new THREE.Mesh(
    inst(armG),
    stoff(
      `varying vec2 k; varying vec3 c1,c2; varying float fe,s0; void main(){ float a=position.x/6.*6.28318+art.x, s=position.y, j=position.z; float lang=art.y*.52; float z=takt(s*2.6); vec2 d=vec2(cos(a),sin(a)); float r=.13+.10*s+.05*z*(1.-s); vec3 p=vec3(d.x*r,.12-s*lang,d.y*r); float w=s*lang*1.5-zeit*.75+a*1.7; p.xz+=vec2(sin(w),cos(w*.83+1.))*.17*s+vec2(sin(zeit*.21+art.x+s*2.),cos(zeit*.17+s*1.6))*.42*s*s; float br=(.34*(1.-s)+.05)*smoothstep(0.,.08,s); float kr=s*lang*6.5+a*3.-zeit*.5; vec2 quer=vec2(-d.y,d.x)*cos(s*7.+a)+d*sin(s*7.+a); p.xz+=quer*j*br; p.xz+=d*sin(kr)*j*j*2.*br*.9; p.y+=cos(kr*1.13)*j*j*2.*br*.6; vec3 q=mitte(s*2.2)+neige(p)*ort.w; vec4 e=viewMatrix*vec4(q,1.); k=vec2(s,j); c1=f1;c2=f2; fe=fern(-e.z); s0=a+art.x; gl_Position=projectionMatrix*e; }`,
      `varying vec2 k; varying vec3 c1,c2; varying float fe,s0; void main(){ float r=abs(k.y)*2.; float netz=rs(vec2(k.x*70.+s0*3.,k.y*9.)); float c=.11+.30*pow(r,5.)+.22*exp(-r*r*40.)+.20*netz*netz; gl_FragColor=vec4(mix(c2,c1,k.x*.8+.1*netz)*c*(1.-smoothstep(.55,1.,k.x))*fe*.46,1.); /*AUS*/ }`,
    ),
  );
  mArm.renderOrder = 4.1;
  // long threads
  const fg = new THREE.BufferGeometry(),
    fp = [],
    fi = [],
    FAD = 34,
    FN = 46;
  for (let a = 0; a < FAD; a++) {
    const h = z();
    for (let i = 0; i <= FN; i++) for (const q of [-1, 1]) fp.push((a + h * 0.6) / FAD, i / FN, q * (1 + Math.floor(z() * 0)));
  }
  for (let a = 0; a < FAD; a++)
    for (let i = 0; i < FN; i++) {
      const o = (a * (FN + 1) + i) * 2;
      fi.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
  fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
  fg.setIndex(fi);
  const mFad = new THREE.Mesh(
    inst(fg),
    stoff(
      `varying vec2 k; varying vec3 c1,c2; varying float fe,s0; vec3 punkt(float a,float s){ float eig=fract(sin(a*91.7+art.x)*437.5), lang=art.y*(.45+.55*eig); float z=takt(s*3.4); vec3 b=glocke(a*6.28318,1.); b.xz*=1.+.10*(z-.5)*s; vec3 p=b+vec3(0.,-s*lang,0.); float w=s*lang*.95-zeit*.62+eig*6.; p.xz+=vec2(sin(w),cos(w*.9+eig*4.))*.20*sqrt(s)*(1.+s*2.2); p.xz+=vec2(sin(zeit*.16+art.x+s*1.8),cos(zeit*.13+art.x+s*1.5))*1.9*s*s; p.xz*=1.-.45*sqrt(s); return mitte(s*3.)+neige(p)*ort.w; }
    void main(){ float a=position.x, s=position.y; vec4 e=viewMatrix*vec4(punkt(a,s),1.), e2=viewMatrix*vec4(punkt(a,s+.012),1.); vec2 r=e2.xy/e2.z-e.xy/e.z; r=normalize(vec2(-r.y,r.x)+1e-6); float d=max(-e.z,.05), px=d/(projectionMatrix[1][1]*pix), soll=.0042*ort.w*(1.-.6*s), b=max(soll,px*.7); e.xy+=r*position.z*b; k=vec2(s,position.z); c1=f1;c2=f2; fe=fern(d)*mix(soll/b,1.,.30); s0=a*77.; gl_Position=projectionMatrix*e; }`,
      `varying vec2 k; varying vec3 c1,c2; varying float fe,s0; void main(){ float perl=pow(max(0.,sin(k.x*46.+s0-zeit*1.6)),10.); gl_FragColor=vec4(mix(c1,c2,k.x)*(.20+1.0*perl)*(1.-k.y*k.y)*(1.-smoothstep(.35,1.,k.x))*fe,1.); /*AUS*/ }`,
    ),
  );
  mFad.renderOrder = 4.2;
  for (const m of [mBell, mArm, mFad]) {
    m.frustumCulled = false;
    m.raycast = () => {};
    szene.add(m);
  }
}

export async function baueOrt(maler, szene) {
  setzeGelaende({ hoehe: () => 0 });
  maler.toneMapping = THREE.ACESFilmicToneMapping;
  maler.toneMappingExposure = 1.5;
  maler.shadowMap.enabled = false;
  szene.background = null;
  szene.fog = null;
  const kau = baueKaustik(maler),
    ringe = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0)),
    u = { ...geteilt, ringe: { value: ringe } };
  let n = 0,
    warte = 3;
  kau.male();
  baueWasserraum(szene, kau.bild, kau.strahlen);
  baueWiese(szene, u);
  baueSchwebe(szene, u);
  baueQuallen(szene, u);
  const pm = new THREE.PMREMGenerator(maler);
  szene.environment = pm.fromScene(
    (() => {
      const s = new THREE.Scene(),
        b = new THREE.Mesh(
          new THREE.SphereGeometry(10, 24, 16),
          new THREE.ShaderMaterial({
            side: THREE.BackSide,
            toneMapped: false,
            vertexShader: 'varying vec3 r; void main(){ r=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader: `varying vec3 r; ${WASSER} void main(){ gl_FragColor=vec4(wasser(normalize(r)),1.); }`,
          }),
        );
      s.add(b);
      return s;
    })(),
  ).texture;
  pm.dispose();
  szene.environmentIntensity = 1.4;
  const oben = new THREE.DirectionalLight('#8fe6ff', 0.9);
  oben.position.copy(LICHT).multiplyScalar(30);
  szene.add(oben, oben.target);
  const orbLicht = new THREE.PointLight('#ffb070', 1, 14, 1.8);
  szene.add(orbLicht);
  const see = {
    ring(x, z, kraft = 1) {
      ringe[(n = (n + 1) % 8)].set(x, z, geteilt.zeit.value, kraft);
    },
  };
  const vor = new V(1e9, 0, 0);
  return {
    see,
    stimmungen: ['nacht'],
    stimme() {},
    folge(dt, auge, fuss) {
      geteilt.zeit.value += dt;
      geteilt.gast.value.copy(auge);
      if (fuss < 0.05 && Math.hypot(auge.x - vor.x, auge.z - vor.z) > 0.8) {
        see.ring(auge.x, auge.z, 0.45);
        vor.copy(auge);
      } // steps wake the light
      kau.male();
      if ((warte -= dt) < 0) {
        warte = 5 + Math.random() * 6;
        const a = Math.random() * 6.28,
          r = 4 + Math.random() * 10;
        see.ring(auge.x + Math.cos(a) * r, auge.z + Math.sin(a) * r, 0.7);
      }
      orbLicht.position.copy(geteilt.orb.value);
      orbLicht.color.copy(geteilt.orbFarbe.value);
      orbLicht.intensity = 1.7 * geteilt.orbLicht.value;
    },
  };
}
