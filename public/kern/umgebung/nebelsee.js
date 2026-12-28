// The place "Nebelsee": endless still water under a living nebula. No solid thing stands near the visitor; only far ridges, dissolved in haze.
// An environment is one function: baueOrt(renderer, scene) -> { see: { ring }, stimmungen, stimme, folge }, and it tells `gelaende` how high its ground is.
import { THREE } from '../../vendor/iwsdk.js';
import { geteilt, mobil, wuerfler, RAUSCH, AUSGABE, AUGE } from '../luft.js';
import { setzeGelaende } from '../gelaende.js';
const V = THREE.Vector3,
  F = (...x) => new V(...x),
  RINGE = 12,
  klein = /[?&]klein/.test(location.search),
  still = (o) => {
    o.raycast = () => {};
    o.frustumCulled = false;
    return o;
  };
const AZ = (24 * Math.PI) / 180,
  EL = (17 * Math.PI) / 180,
  GROSS = Math.tan((6.2 * Math.PI) / 180); // the moon: where it stands and how large it is
const MOND = F(Math.sin(AZ) * Math.cos(EL), Math.sin(EL), -Math.cos(AZ) * Math.cos(EL)),
  MX = F(0, 1, 0).cross(MOND).normalize().negate(),
  MY = MOND.clone().cross(MX).normalize().multiplyScalar(-1);
if (MY.y < 0) MY.negate();

// gas, cold gas, light of the young stars, what lies behind, light in the water, moon; then: strength, northern lights, haze, shooting stars
export const STIMMUNGEN = {
  nacht: [
    [0.205, 0.052, 0.46],
    [0.035, 0.115, 0.52],
    [0.95, 0.3, 0.3],
    [0.12, 0.13, 0.42],
    [0.1, 0.62, 1.0],
    [1.0, 0.92, 0.9],
    0.74,
    0,
    1,
    1,
  ],
  nebel: [[0.56, 0.13, 0.09], [0.25, 0.06, 0.26], [1.0, 0.5, 0.2], [0.17, 0.09, 0.16], [1.0, 0.55, 0.2], [1.0, 0.84, 0.68], 0.8, 0, 1.5, 1],
  polar: [
    [0.03, 0.26, 0.3],
    [0.02, 0.14, 0.36],
    [0.42, 0.82, 0.66],
    [0.05, 0.14, 0.22],
    [0.16, 1.0, 0.62],
    [0.84, 0.98, 1.0],
    0.72,
    1,
    1,
    1,
  ],
  sterne: [
    [0.08, 0.12, 0.36],
    [0.03, 0.08, 0.28],
    [0.8, 0.7, 0.62],
    [0.08, 0.12, 0.28],
    [0.32, 0.6, 1.0],
    [1.0, 0.97, 0.92],
    0.62,
    0,
    0.7,
    14,
  ],
};
const FARBEN = ['f1', 'f2', 'f3', 'f4', 'meer', 'mondTon'];

// The whole sky as one function of a direction, the same for the dome and for its reflection.
const HIMMEL = /* glsl */ `
uniform samplerCube neb; uniform sampler2D mondBild; uniform vec3 f1,f2,f3,f4,mondTon,mond,mondX,mondY; uniform float zeit,polar,kraft,dunst,rede; uniform vec2 dreh;
${RAUSCH}
vec3 tonung(vec4 g){ return (f1*g.x+f2*g.y+f3*g.z)*kraft+f4*(.012+.040*g.w); }
// two pictures of the same gas drift apart and fade into each other: it flows and never jumps
vec3 gas(vec3 r,float lod){ r.xz=mat2(dreh.x,-dreh.y,dreh.y,dreh.x)*r.xz; vec3 v=vec3(sin(r.y*5.1+1.)+cos(r.z*4.3),.6*sin(r.x*4.7+2.)+.6*cos(r.z*3.9),sin(r.x*4.1)+cos(r.y*5.7+3.)); float a=fract(zeit*.0095),b=fract(zeit*.0095+.5); vec3 q=r+v*(a-.5)*.115, s=r+v*(b-.5)*.115; q.y=max(q.y,-.04); s.y=max(s.y,-.04);
  return tonung(mix(textureLod(neb,q,lod),textureLod(neb,s,lod),abs(1.-2.*a))); }
vec3 saum(vec3 r){ vec3 h=normalize(vec3(r.x,.20,r.z)); float m=max(dot(h,mond),0.); return gas(h,${klein ? '5.0' : '6.4'})*.80+f4*.030+mondTon*(.014*pow(m,5.)+.026*pow(m,40.)); }
float kamm(vec2 q,float s,float o){ float h=0.,a=.5; vec2 p=q*s+o; for(int i=0;i<6;i++){ float n=rs(p); h+=a*(i<3?1.-abs(2.*n-1.):n); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.46; } return h; }
// far ridges, three veils deep: shapes that are only guessed
vec3 ferne(vec3 r,vec3 c,vec3 hz){ if(r.y>.17) return c; vec2 q=normalize(r.xz); float tor=smoothstep(.97,.55,dot(q,normalize(mond.xz)));
  for(int i=0;i<3;i++){ float fi=float(i), h=(.150-.036*fi)*pow(kamm(q,2.1+fi*1.5,fi*7.3+1.),1.7)*(.30+.70*tor)*(.55+.75*rs(q*1.7+fi*5.)); float d=smoothstep(.0014,-.0014,r.y-h); vec3 k=mix(hz,f4*.010,(.30+.17*fi)*smoothstep(0.,.055,r.y)); c=mix(c,k,d); } return c; }
vec3 mondLicht(vec3 r,vec3 c,float lod){ float m=dot(r,mond); if(m<=0.) return c; vec2 u=vec2(dot(r,mondX),dot(r,mondY))/m/${GROSS.toFixed(5)}; if(lod>.5) u.y*=.62; float l=length(u), a=lod>.5?smoothstep(1.25,.35,l)*.8:smoothstep(1.,.985,l); c+=mondTon*(.085*exp(-max(l-1.,0.)*2.2)+.034*exp(-l*.50)+.010*exp(-l*.15))*(1.-a);
  if(a>0.){ vec3 t=textureLod(mondBild,.5+.482*u/max(1.,l),lod>.5?4.5:0.).rgb; c=mix(c,t*mondTon*(.62+.30*smoothstep(-1.,.6,u.y))+c*.55,a); } return c; }
vec3 himmel(vec3 r,float lod){ vec3 hz=saum(r), c=gas(r,lod); c=mondLicht(r,c,lod); if(polar>.004) c+=aurora(r,zeit); c=ferne(r,c,hz); return mix(c,hz,clamp(exp(-max(r.y,0.)*(17./max(dunst,.3)))*1.02,0.,1.)); }`;
const AURORA = /* glsl */ `
vec3 aurora(vec3 d,float t){ if(d.y<.02) return vec3(0.); vec3 c=vec3(0.); vec2 q=d.xz/(d.y+.22);
  for(int i=0;i<3;i++){ float fi=float(i); vec2 p=q*(1.+.22*fi); p.x+=.55*sin(p.y*1.1+t*.05+fi*2.1)+.30*sin(p.y*2.7-t*.08+fi); float band=abs(p.x*.8+.9*sin(fi*2.4+t*.013)-(fi-1.)*1.15); float fall=exp(-band*band*9.)+.30*exp(-band*band*1.6); float strahl=.45+.55*rs(vec2(p.y*7.+fi*9.,t*.22+p.x*1.2)); strahl*=.55+.45*rs(vec2(p.y*1.7-t*.06,fi*5.)); float h=clamp(d.y*1.5,0.,1.); c+=mix(vec3(.10,1.,.46),mix(vec3(.12,.50,1.),vec3(.80,.18,.72),smoothstep(.45,.95,h)),smoothstep(.22,.62,h))*fall*strahl*(1.-.22*fi); }
  return c*polar*.26*smoothstep(.02,.20,d.y); }
`;
const HIMMEL_VOLL = HIMMEL.replace('vec3 himmel(vec3 r', AURORA + 'vec3 himmel(vec3 r');
const WELLE = /* glsl */ `uniform sampler2D wellen; vec2 hang(vec2 p){ return textureLod(wellen,p,0.).xy*2.-1.; }
vec2 neigung(vec2 p,float t){ return (hang(p*.031+vec2(t*.0032,t*.0021))*.60+hang(p*.093+vec2(-t*.0075,t*.0052))*.42+hang(p*.33+vec2(t*.013,t*.017))*.24)*.030; }`;

// slopes of small waves, tileable: a sum of waves that all fit whole times into the tile
function wellenBild(n = 256) {
  const z = wuerfler(5),
    w = [];
  for (let i = 0; i < 46; i++) {
    const kx = Math.round((z() - 0.5) * 26),
      ky = Math.round((z() - 0.5) * 26),
      k = Math.hypot(kx, ky);
    if (k > 1) w.push([kx, ky, z() * 6.283, 1 / Math.pow(k, 0.75)]);
  }
  const d = new Uint8Array(n * n * 4),
    gx = new Float32Array(n * n),
    gy = new Float32Array(n * n);
  let mx = 0;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let a = 0,
        b = 0;
      for (const [kx, ky, p, s] of w) {
        const c = Math.cos(((kx * x + ky * y) / n) * 6.28318 + p) * s;
        a += c * kx;
        b += c * ky;
      }
      gx[y * n + x] = a;
      gy[y * n + x] = b;
      mx = Math.max(mx, Math.abs(a), Math.abs(b));
    }
  for (let i = 0; i < n * n; i++) {
    d[i * 4] = 128 + (gx[i] / mx) * 127;
    d[i * 4 + 1] = 128 + (gy[i] / mx) * 127;
    d[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
const lade = (url, f) =>
  new Promise((ja, nein) =>
    new THREE.TextureLoader().load(
      url,
      (t) => {
        f?.(t);
        ja(t);
      },
      undefined,
      () => nein(new Error('Bild fehlt: ' + url)),
    ),
  );
// The nebula was painted beforehand (werkzeug/nebel), five sides with two pictures each: colours above, transparency below. Here it becomes a soft cube with fine steps.
async function ladeNebel(maler) {
  const seiten = ['0', '1', '2', '4', '5'],
    bilder = Object.fromEntries(
      await Promise.all(
        seiten.map(async (s) => [
          s,
          await lade(`./himmel/nebel-${s}.webp`, (t) => {
            t.colorSpace = THREE.NoColorSpace;
            t.generateMipmaps = false;
            t.minFilter = THREE.LinearFilter;
            t.flipY = false;
          }),
        ]),
      ),
    );
  const n = klein ? 512 : mobil ? 1024 : 1536,
    ziel = new THREE.WebGLCubeRenderTarget(n, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      depthBuffer: false,
    }),
    u = { b: { value: null }, leer: { value: 0 } };
  const s = new THREE.Scene(),
    k = new THREE.Camera(),
    m = still(
      new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({
          depthTest: false,
          depthWrite: false,
          toneMapped: false,
          uniforms: u,
          vertexShader: 'varying vec2 p; void main(){ p=uv; gl_Position=vec4(position.xy,0.,1.); }',
          fragmentShader:
            'varying vec2 p; uniform sampler2D b; uniform float leer; void main(){ if(leer>.5){ gl_FragColor=vec4(0.); return; } vec2 q=vec2(p.x,clamp(p.y,.0008,.9992)); vec3 c=texture2D(b,vec2(q.x,q.y*2./3.)).rgb; float t=texture2D(b,vec2(q.x*.5,2./3.+q.y/3.)).g; gl_FragColor=vec4(c*c*1.6,t); }',
        }),
      ),
    );
  s.add(m);
  const war = maler.xr.enabled,
    alt = maler.getRenderTarget();
  maler.xr.enabled = false;
  for (let i = 0; i < 6; i++) {
    u.leer.value = i === 3 ? 1 : 0;
    u.b.value = bilder[i] ?? bilder[2];
    ziel.texture.generateMipmaps = i === 5;
    maler.setRenderTarget(ziel, i);
    maler.render(s, k);
  }
  maler.setRenderTarget(alt);
  maler.xr.enabled = war;
  ziel.texture.generateMipmaps = true;
  for (const t of Object.values(bilder)) t.dispose();
  m.geometry.dispose();
  m.material.dispose();
  return ziel.texture;
}

export async function baueOrt(maler, szene) {
  setzeGelaende({ hoehe: () => -3 }); // open water everywhere; the visitor walks on it as on glass
  maler.toneMapping = THREE.ACESFilmicToneMapping;
  maler.toneMappingExposure = 1.5;
  maler.shadowMap.enabled = false;
  szene.background = null;
  szene.fog = null;
  geteilt.mond.value.copy(MOND);
  const [neb, mondBild] = await Promise.all([
    ladeNebel(maler),
    lade('./himmel/mond.webp', (t) => {
      t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 4;
    }),
  ]);
  const w0 = STIMMUNGEN.nacht,
    u = {
      ...geteilt,
      neb: { value: neb },
      mondBild: { value: mondBild },
      mondX: { value: MX },
      mondY: { value: MY },
      kraft: { value: 1 },
      dunst: { value: 1 },
      dreh: { value: new THREE.Vector2(1, 0) },
      wellen: { value: wellenBild() },
      ringe: { value: Array.from({ length: RINGE }, () => new THREE.Vector4(0, 0, -99, 0)) },
    };
  FARBEN.forEach((f, i) => {
    u[f] = { value: F(...w0[i]) };
  });
  const gruppe = new THREE.Group();
  gruppe.name = 'nebelsee';
  szene.add(gruppe);

  const dom = still(
    new THREE.Mesh(
      new THREE.SphereGeometry(900, 32, 20),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: u,
        vertexShader: 'varying vec3 r; void main(){ r=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `precision highp float; varying vec3 r; ${HIMMEL_VOLL} uniform float ruhe; void main(){ gl_FragColor=vec4(himmel(normalize(r),0.)*ruhe,1.); ${AUSGABE} }`,
      }),
    ),
  );
  dom.renderOrder = -20;
  gruppe.add(dom);

  // ---- the water: a still mirror. Whatever touches it wakes a light in it.
  // It is no plane: a plane this large, seen level, breaks into stripes. It is the lower half of the sky, and every ray finds its own point on the surface.
  const see = still(
    new THREE.Mesh(
      new THREE.SphereGeometry(880, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: u,
        vertexShader: `varying vec3 r; void main(){ vec4 q=modelMatrix*vec4(position,1.); r=q.xyz-${AUGE}; gl_Position=projectionMatrix*viewMatrix*q; }`,
        fragmentShader: `precision highp float; varying vec3 r; vec3 w; uniform float orbLicht,ruhe; uniform vec3 orb,orbFarbe,meer; uniform vec4 ringe[${RINGE}]; uniform vec4 lampen[3]; uniform vec3 lampenFarbe[3]; ${HIMMEL_VOLL} ${WELLE.replace('textureLod(wellen,p,0.)', 'texture2D(wellen,p)')}
    vec3 lampe(vec3 l,vec3 f,vec3 R,float eng){ vec3 d=l-w; float a=length(d); d/=a; float s=max(dot(R,d),0.); return f*(pow(s,eng)*1.5+pow(s,eng*.10)*.14)/(1.+a*a*.018); }
    void main(){ vec3 auge=${AUGE}, v=normalize(r); v.y=min(v.y,-1e-5); float weit=min(max(auge.y,.03)/-v.y,6000.); w=auge+v*weit; vec2 p=w.xz, s=neigung(p,zeit); float glut=0.;
      for(int i=0;i<${RINGE};i++){ vec2 q=p-ringe[i].xy; float l=length(q), t=zeit-ringe[i].z; if(t>=0.&&t<7.&&l<9.){ float k=l-t*.95, a=exp(-t*.65)*ringe[i].w; s+=q/max(l,.05)*sin(k*13.)*exp(-k*k*3.2)*a*.16/(1.+l*.6); glut+=(exp(-k*k*16.)*.55+exp(-l*l*5.)*exp(-t*1.4))*exp(-t*.75)*ringe[i].w/(1.+l*.5); } }
      s*=1./(1.+weit*.004); vec3 n=normalize(vec3(-s.x,1.,-s.y)), R=reflect(v,n); R.y=abs(R.y); float f=.24+.76*pow(1.-clamp(dot(-v,n),0.,1.),3.4);
      vec3 hz=saum(v), c=himmel(R,clamp(log2(1.+weit*.045),.6,3.2))*f*.94+f4*.0045;
      c+=smoothstep(.1,1.1,orb.y)*(lampe(orb,orbFarbe*orbLicht,R,190.)+orbFarbe*orbLicht*.05/(1.+dot(orb-w,orb-w)))*(.35+f); for(int i=0;i<3;i++) if(lampen[i].w>0.) c+=(lampe(lampen[i].xyz,lampenFarbe[i]*lampen[i].w*.5,R,120.)+lampenFarbe[i]*lampen[i].w*.05/(.4+dot(lampen[i].xyz-w,lampen[i].xyz-w)))*(.35+f);
      if(glut>.004){ vec2 z=p*34., i=floor(z), e=fract(z)-.5; float h=hs(i); e+=(vec2(hs(i+7.3),hs(i+19.1))-.5)*.62; float k=exp(-dot(e,e)*70.)*step(.45,h)*(.55+.45*sin(zeit*(3.+h*5.)+h*60.)); vec2 z2=p*11.+4.; float h2=hs(floor(z2)); vec2 e2=fract(z2)-.5+(vec2(hs(floor(z2)+3.7),hs(floor(z2)+11.9))-.5)*.7; k+=exp(-dot(e2,e2)*170.)*step(.66,h2)*1.6; c+=meer*glut*(.10+.30*rs(p*5.+zeit*.3)+2.2*k); }
      gl_FragColor=vec4(mix(c,hz,1.-exp(-weit*.0032*dunst))*ruhe,1.); ${AUSGABE} }`,
      }),
    ),
  );
  see.renderOrder = -15;
  gruppe.add(see);

  // ---- stars, and once more in the water, where the small waves let them dance
  {
    const z = wuerfler(77),
      ort = [],
      art = [],
      zahl = mobil ? 3500 : 8000;
    while (art.length < zahl * 3) {
      const y = 0.02 + z() * 0.98,
        a = z() * 6.2832,
        q = Math.sqrt(1 - y * y);
      ort.push(Math.cos(a) * q, y, Math.sin(a) * q);
      art.push(Math.pow(z(), 14), z() * 6.28, z());
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3));
    g.setAttribute('art', new THREE.Float32BufferAttribute(art, 3));
    for (const unten of [0, 1]) {
      const m = still(
        new THREE.Points(
          g,
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            depthTest: !unten,
            fog: false,
            blending: THREE.AdditiveBlending,
            uniforms: { ...u, unten: { value: unten } },
            vertexShader: `attribute vec3 art; uniform float zeit,pix,unten,dunst; uniform vec3 mond; uniform vec2 dreh; varying vec4 f; ${WELLE} void main(){ vec3 d=position; d.xz=mat2(dreh.x,dreh.y,-dreh.y,dreh.x)*d.xz; float m=dot(d,mond), tief=smoothstep(.05*dunst,.30*dunst,d.y); vec3 k=art.z<.62?mix(vec3(.62,.76,1.),vec3(1.),art.z/.62):mix(vec3(1.,.92,.80),vec3(1.,.66,.42),(art.z-.62)/.38); float h=(.10+2.6*art.x)*(.78+.22*sin(zeit*(.7+art.z*1.9)+art.y*7.))*tief*(1.-smoothstep(${Math.cos((9 * Math.PI) / 180).toFixed(5)},${Math.cos((6.4 * Math.PI) / 180).toFixed(5)},m));
        vec3 auge=${AUGE}; if(unten>.5){ d.y=-d.y; vec2 p=auge.xz+d.xz*(max(auge.y,.05)/max(-d.y,.02)); vec2 s=neigung(p,zeit)/(1.+length(p-auge.xz)*.004); d=normalize(d+vec3(s.x,0.,s.y)*1.9); h*=.24+.76*pow(1.-clamp(-d.y,0.,1.),3.4); h*=.62; }
        vec4 e=viewMatrix*vec4(auge+d*800.,1.); gl_Position=projectionMatrix*e; float px=(1.9+7.*sqrt(art.x))*max(.8,projectionMatrix[1][1]*pix/520.); gl_PointSize=px; f=vec4(k*h,art.x); if(h<.012) gl_Position=vec4(0.,0.,9.,1.); }`,
            fragmentShader:
              'varying vec4 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(f.rgb*(exp(-d*mix(17.,75.,smoothstep(0.,.25,f.a)))+f.a*.16*exp(-d*13.))*(1.-4.*d),1.); }',
          }),
        ),
      );
      m.renderOrder = unten ? -14 : -19;
      szene.add(m);
    }
  }

  // ---- veils over the water, always around the visitor however far he goes
  {
    const n = mobil ? 10 : 26,
      z = wuerfler(31),
      g = new THREE.InstancedBufferGeometry(),
      q = new THREE.PlaneGeometry(1, 1),
      o = [],
      a = [];
    g.index = q.index;
    g.attributes.position = q.attributes.position;
    g.attributes.uv = q.attributes.uv;
    for (let i = 0; i < n; i++) {
      o.push(z() * 240, 0.3 + z() * 1.6, z() * 240);
      a.push(z(), 26 + z() * 40, 3 + z() * 6.5, z());
    }
    g.setAttribute('ort', new THREE.InstancedBufferAttribute(new Float32Array(o), 3));
    g.setAttribute('art', new THREE.InstancedBufferAttribute(new Float32Array(a), 4));
    g.instanceCount = n;
    const m = still(
      new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          fog: false,
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          uniforms: u,
          vertexShader: `attribute vec3 ort; attribute vec4 art; uniform float zeit; uniform vec3 gast; varying vec2 u; varying vec3 w; varying vec4 a; void main(){ u=uv; a=art; vec3 p=ort; p.x+=zeit*(.12+.16*art.x); p.xz=mod(p.xz-gast.xz,240.)-120.+gast.xz; vec3 d=normalize(vec3(gast.x-p.x,0.,gast.z-p.z)+1e-4); vec3 s=vec3(d.z,0.,-d.x); p+=s*position.x*art.y+vec3(0.,(position.y+.42)*art.z,0.); w=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
          fragmentShader: `varying vec2 u; varying vec3 w; varying vec4 a; uniform float ruhe; ${HIMMEL_VOLL} void main(){ vec2 p=(u-.5)*2.; float r=(1.-p.x*p.x)*smoothstep(-1.,-.35,p.y)*smoothstep(1.,-.6,p.y); if(r<=.003) discard; vec3 v=w-${AUGE}; float l=length(v); v/=l; float n=fb(vec2((w.x+w.z)*.065-zeit*.018,w.y*.38+a.w*9.+zeit*.025)+a.x*7.); float k=r*smoothstep(.30,.82,n)*.46*min(1.6,dunst)*smoothstep(7.,24.,l)*smoothstep(120.,85.,l); if(k<.003) discard; vec3 c=saum(v)*1.25*ruhe; gl_FragColor=vec4(c,1.); ${AUSGABE} gl_FragColor=vec4(gl_FragColor.rgb*k,k); }`,
        }),
      ),
    );
    m.renderOrder = -8;
    szene.add(m);
  }

  // ---- drifting lights, near and far, above the water and in it
  {
    const n = mobil ? 500 : 1500,
      z = wuerfler(9),
      o = [],
      a = [];
    for (let i = 0; i < n; i++) {
      o.push(z() * 64, 0.06 + 9 * Math.pow(z(), 2.1), z() * 64);
      a.push(z(), z(), z());
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3));
    g.setAttribute('art', new THREE.Float32BufferAttribute(a, 3));
    for (const unten of [0, 1]) {
      const m = still(
        new THREE.Points(
          g,
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            depthTest: !unten,
            fog: false,
            blending: THREE.AdditiveBlending,
            uniforms: { ...u, unten: { value: unten } },
            vertexShader: `attribute vec3 art; uniform float zeit,pix,unten,kraft; uniform vec3 gast,f1,f2,f3,meer; varying vec3 f; ${WELLE} void main(){ float t=zeit*(.10+.12*art.x); vec3 p=position; p+=vec3(sin(t+art.y*30.)*1.1+sin(t*2.7+art.z*9.)*.3,sin(t*1.7+art.x*20.)*.35,cos(t*.8+art.z*30.)*1.1+cos(t*2.3+art.y*8.)*.3); p.y=max(p.y,.04); p.xz=mod(p.xz-gast.xz,64.)-32.+gast.xz; float puls=pow(.5+.5*sin(zeit*(.35+.5*art.y)+art.x*40.),2.), l=length(p.xz-gast.xz);
        f=(art.z<.45?f3*.9:art.z<.8?mix(meer,f2,.4):vec3(1.,.9,.8)*.7)*(.12+.88*puls)*smoothstep(32.,22.,l)*smoothstep(.35,1.1,length(p-gast)); if(unten>.5){ p.y=-p.y; p.xz+=neigung(p.xz,zeit)*4.; f*=.45; } vec4 e=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*e; float px=(.008+.022*pow(art.x,5.))*projectionMatrix[1][1]*pix/max(-e.z,.1); gl_PointSize=clamp(px,1.5,30.); f*=min(1.,px*px/2.25); if(f.r+f.g+f.b<.006) gl_Position=vec4(0.,0.,9.,1.); }`,
            fragmentShader: `varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(f*(exp(-d*20.)*.45+exp(-d*120.)*1.3),1.); ${AUSGABE} }`,
          }),
        ),
      );
      m.renderOrder = unten ? -13 : 3;
      szene.add(m);
    }
  }

  // ---- now and then a shooting star, never the same place, and its image in the lake
  const sn = { a: { value: F() }, b: { value: F() }, t: { value: 2 } },
    spuren = [1, -1].map((s) => {
      const m = still(
        new THREE.Mesh(
          new THREE.PlaneGeometry(1, 1, 24, 1),
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            depthTest: s > 0,
            fog: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            uniforms: sn,
            vertexShader: `uniform vec3 a,b; varying vec2 u; void main(){ u=uv; vec3 p=mix(a,b,uv.x), q=normalize(cross(normalize(p),b-a)); p+=q*(uv.y-.5)*3.2; p.y*=${s.toFixed(1)}; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
            fragmentShader: `uniform float t; varying vec2 u; void main(){ float k=u.x-t*1.35, s=smoothstep(-.40,0.,k)*step(k,0.); float q=abs(u.y-.5)*2.; gl_FragColor=vec4(vec3(.78,.88,1.)*s*s*exp(-q*q*7.)*smoothstep(1.,.7,t)*${s > 0 ? '1.3' : '.5'},1.); }`,
          }),
        ),
      );
      m.renderOrder = s > 0 ? -17 : -12;
      m.visible = false;
      gruppe.add(m);
      return m;
    });
  let warte = 9;

  // light for the few solid things that remain: The visitor's controllers
  szene.add(new THREE.HemisphereLight('#8f9be0', '#30243c', 1.1));
  const licht = new THREE.DirectionalLight('#dfe2ff', 1.6);
  licht.position.copy(MOND);
  szene.add(licht);
  const orbLicht = new THREE.PointLight('#ffb070', 1, 14, 1.8);
  szene.add(orbLicht);
  {
    const s = new THREE.Scene(),
      d = new THREE.Mesh(dom.geometry, dom.material);
    d.scale.setScalar(0.05);
    s.add(d);
    const pm = new THREE.PMREMGenerator(maler),
      war = maler.xr.enabled;
    maler.xr.enabled = false;
    szene.environment = pm.fromScene(s, 0, 0.1, 100).texture;
    szene.environmentIntensity = 1.6;
    pm.dispose();
    maler.xr.enabled = war;
  }

  let n = 0,
    sturz = 1,
    ziel = w0;
  const vor = F(1e9, 0, 0),
    ring = (x, z, k = 1) => {
      u.ringe.value[(n = (n + 1) % RINGE)].set(x, z, geteilt.zeit.value, k);
    };
  return {
    nebel: neb,
    see: { ring },
    stimmungen: Object.keys(STIMMUNGEN),
    stimme(s, sofort) {
      ziel = STIMMUNGEN[s] ?? w0;
      sturz = ziel[9];
      if (sofort) this.mische(1);
    },
    mische(g) {
      FARBEN.forEach((f, i) => {
        const v = u[f].value;
        v.x += (ziel[i][0] - v.x) * g;
        v.y += (ziel[i][1] - v.y) * g;
        v.z += (ziel[i][2] - v.z) * g;
      });
      u.kraft.value += (ziel[6] - u.kraft.value) * g;
      geteilt.polar.value += (ziel[7] - geteilt.polar.value) * g;
      u.dunst.value += (ziel[8] - u.dunst.value) * g;
    },
    folge(dt, auge, fuss) {
      geteilt.zeit.value += dt;
      geteilt.gast.value.copy(auge);
      this.mische(1 - Math.exp(-dt * 0.7));
      const a = geteilt.zeit.value * 0.0016;
      u.dreh.value.set(Math.cos(a), Math.sin(a));
      gruppe.position.copy(auge);
      if (fuss < 0.05 && Math.hypot(auge.x - vor.x, auge.z - vor.z) > 0.62) {
        ring(auge.x, auge.z, 0.55);
        vor.copy(auge);
      } // every step wakes the light
      orbLicht.position.copy(geteilt.orb.value);
      orbLicht.color.copy(geteilt.orbFarbe.value);
      orbLicht.intensity = 1.7 * geteilt.orbLicht.value;
      sn.t.value += dt * 0.8;
      const da = sn.t.value < 1.1;
      spuren.forEach((m) => {
        m.visible = da;
      });
      if ((warte -= dt) < 0) {
        warte = (16 + Math.random() * 40) / sturz;
        const w = (Math.random() - 0.5) * 2.6,
          e = 0.45 + Math.random() * 0.5,
          l = 0.3 * (Math.random() < 0.5 ? -1 : 1),
          r = (a, h) => F(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)).multiplyScalar(700);
        sn.a.value.copy(r(w, e));
        sn.b.value.copy(r(w + l, e - 0.17));
        sn.t.value = 0;
      }
    },
  };
}
