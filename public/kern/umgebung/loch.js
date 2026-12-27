// The black hole: light bent by gravity, a glowing disc, and a plain of black sand over which golden dust streams towards it.
// An environment like nebelsee.js: baueOrt(renderer, scene) -> { see: { ring }, stimmungen, stimme, folge }.
import { THREE } from '../../vendor/iwsdk.js';
import { setzeGelaende } from '../gelaende.js';
import { geteilt, RAUSCH, AUSGABE, AUGE, mobil, wuerfler } from '../luft.js';
const V = THREE.Vector3;
export const orbFarben = ['#6fbcff', '#5f78ff', '#8fcaff']; // a cool orb stands out against all the gold
const HOCH = (17 * Math.PI) / 180,
  H = new V(0, Math.sin(HOCH), -Math.cos(HOCH)),
  X = new V(1, 0, 0),
  Y = new V().crossVectors(X, H.clone().negate()).normalize(); // direction to the hole and the window around it
const BREIT = 1.42,
  HALB = 0.88; // half size of the window, as tangents
const vek = (v) =>
  `vec3(${v
    .toArray()
    .map((x) => x.toFixed(6))
    .join(',')})`;
const N = Y.clone().multiplyScalar(Math.cos(0.15)).addScaledVector(H, -Math.sin(0.15)).normalize().applyAxisAngle(H, 0.24); // the disc: seen from slightly above, and leaning
const GLSL = /* glsl */ `const vec3 HR=${vek(H)}, HX=${vek(X)}, HY=${vek(Y)}; const vec2 HF=vec2(${BREIT},${HALB});
vec2 fenster(vec3 r){ float z=max(dot(r,HR),1e-4); return vec2(dot(r,HX),dot(r,HY))/z/HF*.5+.5; }
vec3 glut(float x){ return mix(mix(vec3(.55,.045,.010),vec3(1.,.30,.055),smoothstep(0.,.42,x)),mix(vec3(1.,.62,.26),vec3(1.,.90,.74),smoothstep(.70,1.,x)),smoothstep(.36,.82,x)); }`;
// far space: stars, a pale band and cold dust; quiet, so that the hole stays the only sun
const RAUM = /* glsl */ `
float sternLage(vec3 r,float n,float d){ vec3 a=abs(r); vec2 q; float s; if(a.x>a.y&&a.x>a.z){q=r.yz/a.x;s=r.x>0.?0.:1.;} else if(a.y>a.z){q=r.xz/a.y;s=r.y>0.?2.:3.;} else {q=r.xy/a.z;s=r.z>0.?4.:5.;} q=(q*.5+.5)*n; vec2 i=floor(q), f=fract(q)-.5; float h=hs(i+s*37.1), h2=hs(i*1.7+s*11.+3.); if(h>d) return 0.; vec2 o=(vec2(h2,fract(h2*57.3))-.5)*.7; float l=length(f-o); return smoothstep(.10,.0,l)*(.15+pow(fract(h*917.),6.)*2.4); }
vec3 weltraum(vec3 r){ vec3 n=normalize(vec3(.50,.62,.60)); float b=dot(r,n); float w=fb(vec2(dot(r,vec3(.8,-.1,-.5))*3.5,b*6.)+3.); float w2=fb(r.xy*4.+r.z*3.+11.); float band=exp(-b*b*9.)*(.25+1.1*w); float riss=smoothstep(.45,.75,w2)*exp(-b*b*26.);
  vec3 c=vec3(.0010,.0016,.0040)+mix(vec3(.010,.016,.040),vec3(.034,.018,.022),w)*band*(1.-.8*riss); c+=vec3(.020,.010,.034)*pow(fb(r.yz*2.6+r.x*2.+5.),3.)*1.4; return c; }
vec3 sterne(vec3 r){ return mix(vec3(.70,.82,1.),vec3(1.,.80,.60),step(.6,fract(r.x*91.7)))*(sternLage(r,90.,.16)+sternLage(r,42.,.05)*1.8); }`;

// The picture of the hole. Every ray is followed along its bent path. It is painted once per frame, for both eyes together: the hole is so far away that both see the same.
function baueLochbild(maler, feld) {
  const w = mobil ? 1024 : 1792,
    ziel = new THREE.WebGLRenderTarget(w, Math.round((w * HALB) / BREIT), {
      type: THREE.HalfFloatType,
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      anisotropy: 4,
    });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: { zeit: geteilt.zeit, feld: { value: feld } },
      vertexShader: 'varying vec2 k; void main(){ k=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `precision highp float; varying vec2 k; uniform float zeit; uniform sampler2D feld; ${RAUSCH} ${GLSL} ${RAUM}
    const vec3 NN=${vek(N)}; const float INNEN=2.55, AUSSEN=12.5;
    float streif(float r,float a,float t){ float w=1.9*pow(r,-1.5)*7.; float p=a+w*t; vec2 q=vec2(p/6.28318,r); // rings of glowing gas: long along the orbit, thin across
      float n=textureLod(feld,vec2(q.x*2.,q.y*.071),0.).r*.42+textureLod(feld,vec2(q.x*3.+.3,q.y*.213+.2),0.).g*.33+textureLod(feld,vec2(q.x*7.+.7,q.y*.55+.6),0.).r*.25; return n; }
    vec4 scheibe(vec3 p,vec3 d){ float r=length(p); if(r<INNEN||r>AUSSEN) return vec4(0.); vec3 e1=normalize(cross(NN,vec3(1.,0.,.3))), e2=cross(NN,e1); float a=atan(dot(p,e2),dot(p,e1)); float P=26., u=fract(zeit/P), u2=fract(u+.5); float n=mix(streif(r,a,(u-.5)*P*.10),streif(r,a+2.,(u2-.5)*P*.10),abs(2.*u-1.));
      float x=(r-INNEN)/(AUSSEN-INNEN); float dicht=smoothstep(0.,.030,x)*pow(1.-x,1.35); float faser=smoothstep(.26,.80,n+.10*(1.-x)); vec3 v=normalize(cross(NN,p)); float beta=.62*pow(INNEN/r,.5); float dop=1./(1.+beta*dot(d,v)); dop=pow(dop*sqrt(1.-beta*beta),2.6);
      float heiss=clamp(pow(1.-x,1.7)*.86*pow(dop,.30)+.22*(n-.4),0.,1.); float hell=dicht*(.08+1.5*faser*faser)*(.30+3.1*pow(1.-x,3.2))*dop; return vec4(glut(heiss)*hell,clamp(dicht*(.30+1.1*faser)*1.25,0.,.97)); }
    void main(){ vec3 d=normalize(HR+HX*k.x*HF.x+HY*k.y*HF.y); vec3 p=-HR*15.5, d0=d; float stoss=length(cross(p,d)); float vorweg=max(0.,dot(-p,d)-13.); p+=d*vorweg; vec3 h=cross(p,d); float h2=dot(h,h); vec3 L=vec3(0.); float T=1.; float s0=dot(p,NN), mal=1.; bool drin=false; float nahst=1e3;
      for(int i=0;i<230;i++){ float r2=dot(p,p), r=sqrt(r2); nahst=min(nahst,r); if(r<1.02){ drin=true; break; } if(r>14.5&&dot(p,d)>0.) break; float dt=clamp(.060*(r-.72)+.004*r*r,.016,1.1); vec3 b=-1.5*h2*p/(r2*r2*r); vec3 dm=d+b*dt*.5, pn=p+dm*dt; float rn=length(pn); d=d+(-1.5*h2*pn/(rn*rn*rn*rn*rn)+b)*.5*dt; float s1=dot(pn,NN);
        if(s0*s1<0.){ vec3 q=mix(p,pn,s0/(s0-s1)); vec4 g=scheibe(q,normalize(d)); L+=T*g.rgb*mal; T*=1.-g.a; if(g.a>0.) mal*=stoss<2.72?.30:.8; } 
        float rp=length(pn); if(rp<AUSSEN){ float hh=s1/(.10+.055*rp); L+=T*glut(.52)*exp(-hh*hh)*exp(-rp*.50)*dt*.05; } // thin glowing haze above the disc
        s0=s1; p=pn; }
      if(!drin){ vec3 dn=normalize(d); vec3 bg=weltraum(dn); vec2 rand=smoothstep(vec2(1.),vec2(.80),abs(k)); vec3 dm=normalize(mix(d0,dn,rand.x*rand.y)); bg=weltraum(dm)+min(sterne(dm),vec3(1.2))*smoothstep(6.8,10.5,stoss); L+=T*bg; }
      gl_FragColor=vec4(min(L,vec3(24.)),drin?1.-T:1.); }`,
    }),
  );
  m.frustumCulled = false;
  const s = new THREE.Scene(),
    k = new THREE.Camera();
  s.add(m);
  const TEILE = 4,
    hoch = ziel.height;
  let teil = -1,
    zuletzt = -99;
  ziel.scissorTest = true;
  return {
    bild: ziel.texture,
    male() {
      const war = maler.xr.enabled,
        alt = maler.getRenderTarget(),
        auto = maler.autoClear,
        ganz = teil < 0 || Math.abs(geteilt.zeit.value - zuletzt) > 0.3;
      zuletzt = geteilt.zeit.value;
      teil = (teil + 1) % TEILE;
      if (ganz) ziel.scissor.set(0, 0, w, hoch);
      else {
        const a = Math.round((hoch * teil) / TEILE);
        ziel.scissor.set(0, a, w, Math.round((hoch * (teil + 1)) / TEILE) - a);
      }
      maler.autoClear = false;
      maler.xr.enabled = false;
      maler.setRenderTarget(ziel);
      maler.render(s, k);
      maler.autoClear = auto;
      maler.setRenderTarget(alt);
      maler.xr.enabled = war;
    },
  };
}
// a tile of smooth noise in two sorts, painted once: rows wrap in both directions
function backeFeld(maler) {
  const ziel = new THREE.WebGLRenderTarget(1024, 1024, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    anisotropy: 8,
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      vertexShader: 'varying vec2 k; void main(){ k=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `precision highp float; varying vec2 k; ${RAUSCH} float w(vec2 p,float n){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); vec2 a=mod(i,n),b=mod(i+1.,n); return mix(mix(hs(a+.5),hs(vec2(b.x,a.y)+.5),f.x),mix(hs(vec2(a.x,b.y)+.5),hs(b+.5),f.x),f.y); }
    float f(vec2 p,float n,float o){ float s=0.,a=.5; for(int i=0;i<7;i++){ s+=a*w(p*n+o*0.,n); n*=2.; a*=.52; } return s; }
    void main(){ vec2 v=vec2(f(k,4.,0.),f(k.yx,5.,0.)); float a=f(k+(v-.5)*.22,6.,0.), b=1.-abs(2.*f(k+(v.yx-.5)*.35,5.,0.)-1.); gl_FragColor=vec4(smoothstep(.22,.80,a),pow(clamp(b,0.,1.),3.),v); }`,
    }),
  );
  m.frustumCulled = false;
  const s = new THREE.Scene();
  s.add(m);
  const war = maler.xr.enabled;
  maler.xr.enabled = false;
  maler.setRenderTarget(ziel);
  maler.render(s, new THREE.Camera());
  maler.setRenderTarget(null);
  maler.xr.enabled = war;
  return ziel.texture;
}
const ADD = { transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending };
// where the dust is drawn to: a soft bend towards the hole
const STROM = 'vec2 strom(vec2 p){ return normalize(vec2(-p.x*.012+.10*sin(p.y*.05),-1.)); }';

function baueEbene(szene, bild, feld, u) {
  const wuerfel = new THREE.WebGLCubeRenderTarget(mobil ? 512 : 1024, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(300, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { ...u, bild: { value: bild }, feld: { value: feld }, alles: { value: wuerfel.texture } },
      defines: { LAGEN: mobil ? 2 : 3 },
      vertexShader:
        'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: `precision highp float; varying vec3 w; const vec2 MITTE=vec2(0.,-190.); uniform float zeit,orbLicht; uniform vec3 orb,orbFarbe; uniform vec4 ringe[8]; uniform sampler2D bild,feld; uniform samplerCube alles; ${RAUSCH} ${GLSL} ${RAUM}
    vec3 schein(vec3 r,float mini){ vec2 k=fenster(r); float in1=dot(r,HR); vec3 c=vec3(0.); if(in1>.05){ vec2 e=smoothstep(vec2(.5),vec2(.36),abs(k-.5)); float da=e.x*e.y; if(da>0.) c=(textureLod(bild,k,max(mini,3.6)).rgb*.030+textureLod(bild,k,max(mini,5.2)).rgb*.026+textureLod(bild,k,max(mini,6.8)).rgb*.022)*da; } return c+vec3(1.,.36,.12)*(.011*exp(-acos(clamp(in1,-1.,1.))*2.0)); }
    vec3 himmel(vec3 r){ vec2 k=fenster(r); vec2 dx=dFdx(k),dy=dFdy(k); bool da=dot(r,HR)>.05&&all(lessThan(abs(k-.5),vec2(.4995))); vec4 b=textureGrad(bild,k,dx,dy); vec3 c=da?b.rgb:textureLod(alles,r,0.).rgb+sterne(r); return c+schein(r,0.)*(da?.12+.88*b.a:1.); }
    void main(){ vec3 auge=${AUGE}, r=normalize(w-auge); vec3 c; float bis=1e4; float zu=max(dot(r,HR),0.);
      vec3 L=vec3(0.); float T=1.;
      if(r.y<-.0005){ float t=auge.y/-r.y; bis=t; vec3 p=auge+r*t; c=textureLod(alles,vec3(r.x,-r.y,r.z),1.5).rgb*.35; // under the ring there is only space
        vec3 lo=orb-p; float la=dot(lo,lo); L+=orbFarbe*orbLicht*.012*max(lo.y,0.)/(la*sqrt(la)+.3); }
      else c=himmel(r);
      // The visitor stands on the outermost edge of the disc: rings of dust and ice around the hole, several thin sheets above each other, so that they have depth
      float phase=.050+.22*pow(zu,2.5)+.95*pow(zu,12.);
      float schief=0.; if(r.y<-.0005){ vec2 q0=auge.xz+r.xz*bis-MITTE; schief=(textureLod(feld,vec2(atan(q0.x,q0.y)*.418-zeit*.00132,length(q0)*.004),2.).b-.5)*3.2; }
      if(r.y<-.0005) for(int i=0;i<LAGEN;i++){ float fi=float(i)/float(LAGEN-1); float y=mix(.34,-.55,fi); float t=(y-auge.y)/r.y; if(t<.05||t>1400.||T<.04) continue; vec3 p=auge+r*t; vec2 q=p.xz-MITTE; float ro=length(q), wi=atan(q.x,q.y); vec2 e=q/ro, rh=normalize(r.xz); float laengs=dot(e,rh), quer=dot(e,vec2(-rh.y,rh.x)); float fu=t*.0010*sqrt(quer*quer+laengs*laengs/max(r.y*r.y,1e-5)); // how much of the rings one pixel covers, across them
        float bo=wi*190.-zeit*.6; float x=ro+schief+fi*1.7;
        float lx=log2(1.+fu*1024.*.021), la=log2(1.+fu*1024.*.16), lb=log2(1.+fu*1024.*.95); float g=textureLod(feld,vec2(x*.0052+fi*.13,bo*.0004),max(0.,lx-2.)).r, m=textureLod(feld,vec2(x*.040+.3,bo*.0012+fi*.2),lx).r, n=textureLod(feld,vec2(x*.19+.7,bo*.0030+fi*.5),la).r, k=textureLod(feld,vec2(x*.95,bo*.030+fi*.3),lb).r;
        float ring=smoothstep(.34,.74,g*.62+m*.38), li=m*.30+n*.42+k*.28, fk=textureLod(feld,vec2(x*3.1+.1,bo*.055+fi*.7),log2(1.+fu*1024.*3.1)).r, d=ring*(.014+.11*smoothstep(.44,.74,li)+1.05*pow(smoothstep(.52,.88,li),2.2))*(.45+1.1*fk);
        float nah=exp(-t*.13); d*=mix(1.,.20,nah);
        float dick=clamp(abs(r.y)*9.,.0,1.); float al=clamp(d*mix(.95,.42,dick),0.,1.); vec3 f=mix(vec3(.80,.120,.018),vec3(1.,.44,.125),clamp(d*1.2+pow(zu,14.)*.30,0.,1.))*phase*(.35+2.3*d);
        float welle=0.; for(int j=0;j<8;j++){ float z=zeit-ringe[j].z; if(z>=0.&&z<8.){ float l=length(p.xz-ringe[j].xy)-z*2.6; welle+=exp(-l*l*5.)*exp(-z*.6)*ringe[j].w; } } f+=vec3(1.,.55,.22)*welle*.6;
        vec3 lo=orb-p; f+=orbFarbe*orbLicht*.10/(dot(lo,lo)+.20); L+=T*al*f; T*=1.-al*.8; }
      c=c*T+L; c+=(vec3(1.,.36,.11)*(.006+.24*pow(zu,5.))+vec3(.004,.004,.010))*exp(-abs(r.y+.004)*(r.y<0.?26.:15.)); gl_FragColor=vec4(c,1.); ${AUSGABE} }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = -20;
  m.raycast = () => {};
  szene.add(m);
  return {
    mesh: m,
    wuerfel,
    backe(maler) {
      const s = new THREE.Scene(),
        b = new THREE.Mesh(
          new THREE.SphereGeometry(100, 32, 24),
          new THREE.ShaderMaterial({
            side: THREE.BackSide,
            depthWrite: false,
            toneMapped: false,
            vertexShader: 'varying vec3 r; void main(){ r=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader: `varying vec3 r; ${RAUSCH} ${RAUM} void main(){ gl_FragColor=vec4(weltraum(normalize(r)),1.); }`,
          }),
        );
      b.frustumCulled = false;
      s.add(b);
      const war = maler.xr.enabled;
      maler.xr.enabled = false;
      new THREE.CubeCamera(1, 200, wuerfel).update(maler, s);
      maler.xr.enabled = war;
    },
  };
}

// Sparks carried along by the stream: each a short streak in the direction of its flight.
function baueFlug(szene, u) {
  const n = mobil ? 2500 : 7500,
    z = wuerfler(5),
    g = new THREE.InstancedBufferGeometry(),
    a = new Float32Array(n * 4),
    b = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    a.set([z(), Math.pow(z(), 4.2), z(), z()], i * 4);
    b.set([z() * 6.28, z()], i * 2);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4));
  g.setAttribute('b', new THREE.InstancedBufferAttribute(b, 2));
  g.instanceCount = n;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      ...ADD,
      side: THREE.DoubleSide,
      uniforms: u,
      vertexShader: `attribute vec4 a; attribute vec2 b; uniform float zeit,pix; uniform vec3 gast; varying vec2 k; varying vec3 f; const vec3 HR=${vek(H)};
      vec3 ort(float t){ vec3 K=vec3(60.,3.6,90.); vec3 v=vec3(.9+1.9*a.w*a.w,.02,-.12); vec3 q=a.xyz*K; vec3 m=vec3(gast.x,0.,gast.z)-vec3(K.x*.5,0.,K.z*.62); q.xz+=v.xz*t; q.xz=mod(q.xz-m.xz,K.xz)+m.xz; q.x+=1.1*sin(q.z*.11+t*.10+b.x)+.35*sin(q.z*.37+b.x*2.); q.y+=.05+.22*sin(q.z*.21+t*.3+b.x)*(.3+a.y); return q; }
      void main(){ vec3 p=ort(zeit), p2=ort(zeit+.10); if(distance(p,p2)>3.) p2=p; vec4 e=viewMatrix*vec4(p,1.), e2=viewMatrix*vec4(p2,1.); float d=max(-e.z,.05), px=d/(projectionMatrix[1][1]*pix); vec3 r=e2.xyz-e.xyz; vec2 s=(e2.xy/max(-e2.z,.05)-e.xy/d)*d; float l=length(s); s=l>1e-5?s/l:vec2(1.,0.); float dick=.0018+.0050*b.y*b.y*b.y, br=max(dick,px*.75), la=max(l*.9,br);
        vec3 m=vec3(gast.x,0.,gast.z)-vec3(30.,0.,55.8), rand=min(p-m,vec3(60.,99.,90.)-(p-m)); float ein=smoothstep(0.,7.,min(rand.x,rand.z)); e.xy+=s*position.x*(la+br)+vec2(-s.y,s.x)*position.y*br*2.; k=position.xy; float w=max(dot(normalize(p-gast),HR),0.); float fl=.55+.45*sin(zeit*(1.+b.y*3.)+b.x); f=mix(vec3(1.,.34,.08),vec3(1.,.78,.48),b.y)*(.30+1.3*pow(w,4.))*fl*ein*smoothstep(.25,1.,d)*exp(-d*.045)*mix(dick/br,1.,.12)*(.18+1.1*b.y*b.y*b.y); gl_Position=projectionMatrix*e; }`,
      fragmentShader: `varying vec2 k; varying vec3 f; void main(){ float q=exp(-k.y*k.y*5.)-.0067, l=1.-k.x*k.x; gl_FragColor=vec4(f*q*l*l*1.3,1.); ${AUSGABE} }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 3;
  m.raycast = () => {};
  szene.add(m);
}

// The rings near the visitor are made of single grains, with real depth: above, between and below the sheets.
function baueKoerner(szene, u) {
  const n = mobil ? 16000 : 60000,
    z = wuerfler(9),
    a = new Float32Array(n * 4),
    g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) a.set([z(), (z() + z() + z()) / 3, z(), z()], i * 4);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('a', new THREE.BufferAttribute(a, 4));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      ...ADD,
      uniforms: u,
      vertexShader: `attribute vec4 a; uniform float zeit,pix,orbLicht; uniform vec3 gast,orb,orbFarbe; uniform vec4 ringe[8]; varying vec3 f; varying float hart; const vec3 HR=${vek(H)}; const vec2 MITTE=vec2(0.,-190.); ${RAUSCH}
    void main(){ vec2 K=vec2(34.); vec2 q=a.xz*K; q.x+=zeit*(.55+.20*sin(floor(a.z*24.)*1.7)); vec2 m=gast.xz-K*.5; q=mod(q-m,K)+m; vec2 c=q-MITTE; float ro=length(vec2(q.x*.0,1.)*0.+c); float band=.30+.70*smoothstep(.36,.66,rs(vec2(ro*1.35,3.))*.55+rs(vec2(ro*5.1,9.))*.45); vec3 p=vec3(q.x,(a.y-.62)*1.15,q.y); p.y+=.05*sin(zeit*.5+a.w*40.);
      float welle=0.; for(int i=0;i<8;i++){ float t=zeit-ringe[i].z; if(t>=0.&&t<8.){ float l=length(p.xz-ringe[i].xy)-t*2.6; welle+=exp(-l*l*4.)*exp(-t*.6)*ringe[i].w; } } p.y+=welle*.16;
      vec4 e=viewMatrix*vec4(p,1.); float d=max(-e.z,.03); float gr=.0036+.0150*pow(a.w,8.), px=gr*projectionMatrix[1][1]*pix/d*2.4; vec2 rand=min(q-m,K-(q-m)); float ein=smoothstep(0.,5.,min(rand.x,rand.y)); float zu=max(dot(normalize(p-gast),HR),0.); float an=fract(a.w*77.7); float glitz=pow(max(0.,sin(zeit*(.5+an)+an*60.)),30.);
      vec3 lo=orb-p; f=(mix(vec3(1.,.30,.07),vec3(1.,.70,.40),an)*band*(.34+.75*zu*zu+2.2*glitz)+vec3(1.,.60,.28)*welle*.8+orbFarbe*orbLicht*.22/(dot(lo,lo)+.12))*ein*smoothstep(.15,.7,d); f*=min(1.,px*px/3.2); hart=smoothstep(3.,14.,px); gl_PointSize=clamp(px,1.8,46.); gl_Position=projectionMatrix*e; }`,
      fragmentShader: `varying vec3 f; varying float hart; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p)*4.; if(d>1.) discard; gl_FragColor=vec4(f*mix(1.-d,exp(-d*14.)*1.8+exp(-d*3.)*(1.-d)*.22,hart),1.); ${AUSGABE} }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 2;
  m.raycast = () => {};
  szene.add(m);
}

export async function baueOrt(maler, szene) {
  setzeGelaende({ hoehe: () => 0 });
  maler.toneMapping = THREE.ACESFilmicToneMapping;
  maler.toneMappingExposure = 1.5;
  maler.shadowMap.enabled = false;
  szene.background = null;
  szene.fog = null;
  const feld = backeFeld(maler),
    loch = baueLochbild(maler, feld),
    ringe = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0)),
    u = { ...geteilt, ringe: { value: ringe } };
  let n = 0;
  loch.male();
  const ebene = baueEbene(szene, loch.bild, feld, u);
  ebene.backe(maler);
  baueFlug(szene, u);
  baueKoerner(szene, u);
  const pm = new THREE.PMREMGenerator(maler),
    es = new THREE.Scene();
  es.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(10, 32, 24),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        toneMapped: false,
        vertexShader: 'varying vec3 r; void main(){ r=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec3 r; ${GLSL} void main(){ float w=max(dot(normalize(r),HR),0.); gl_FragColor=vec4(vec3(.006,.006,.012)+vec3(1.,.50,.18)*(pow(w,40.)*5.+pow(w,6.)*.22),1.); }`,
      }),
    ),
  );
  szene.environment = pm.fromScene(es).texture;
  pm.dispose();
  szene.environmentIntensity = 1.5;
  const sonne = new THREE.DirectionalLight('#ffb468', 1.3);
  sonne.position.copy(H).multiplyScalar(40);
  szene.add(sonne, sonne.target);
  const orbLicht = new THREE.PointLight('#ffb070', 1, 14, 1.8);
  szene.add(orbLicht);
  const vor = new V(1e9, 0, 0),
    see = {
      ring(x, z, kraft = 1) {
        ringe[(n = (n + 1) % 8)].set(x, z, geteilt.zeit.value, kraft);
      },
    };
  return {
    see,
    stimmungen: ['nacht'],
    orbFarben,
    stimme() {},
    folge(dt, auge, fuss) {
      geteilt.zeit.value += dt;
      geteilt.gast.value.copy(auge);
      if (fuss < 0.05 && Math.hypot(auge.x - vor.x, auge.z - vor.z) > 0.8) {
        see.ring(auge.x, auge.z, 0.45);
        vor.copy(auge);
      } // steps wake the light
      ebene.mesh.position.set(auge.x, 0, auge.z);
      loch.male();
      orbLicht.position.copy(geteilt.orb.value);
      orbLicht.color.copy(geteilt.orbFarbe.value);
      orbLicht.intensity = 1.7 * geteilt.orbLicht.value;
    },
  };
}
