// Clouds with a body. What was calculated once is not pictures of clouds but six bodies: in every little cell how dense it is and how much light of a low sun, of the sky and of a high sun arrives there (public/welten/spielraum/cloud-*.webp, how: anleitung/wolken.md).
// The same bodies give three pictures of one cloud:
//   sketch   points on their skin or level lines through them. Cheap and there at once, whenever he wishes for something
//   body     walked through ray by ray, half as fine as the picture and once for every eye, laid over it afterwards. Only near clouds
//   far      flat pictures from eight sides (in spielhimmel.js). Beyond four times its width nobody sees the difference
// Between them nothing ever jumps: the sketch gathers out of loose light, the body grows out of its middle into the sketch, the far picture and the body blend.
import { THREE } from '../../vendor/iwsdk.js';
import { mobil, AUGE, AUSGABE } from '../luft.js';
const FORMEN = 6,
  N = 128;
const holeBild = async (url) => {
    const b = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }),
      c = new OffscreenCanvas(b.width, b.height),
      x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(b, 0, 0);
    return x.getImageData(0, 0, b.width, b.height);
  },
  atme = () => new Promise((r) => setTimeout(r));

export function baueRaumwolken(maler, szene, U, still, { HIMMEL, RELIEF, FERN, MEER_V, meer }) {
  const MAX = mobil ? 60 : 220,
    SMAX = mobil ? 40 : 90,
    leerBild = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1);
  leerBild.needsUpdate = true;
  const ld = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  ld.needsUpdate = true;
  const E = {
      ...U,
      koerper: { value: leerBild },
      tiefe: { value: null },
      mitte: { value: new THREE.Vector2(1, 1) },
      von: { value: Array.from({ length: FORMEN }, () => new THREE.Vector3(-0.5, 0, -0.5)) },
      bis: {
        value: Array.from({ length: FORMEN }, () => new THREE.Vector3(0.5, 1, 0.5)),
      } /* the tight box around each form: empty air is not walked through */,
      wetter: { value: 0 },
    },
    R = { fertig: false, skala: 0.5, skizze: 'funken', E, zahl: 0, ms: {} };
  // ---- one list for body and sketch: place, width, form, how far it has come
  const attr = (n, g, max) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(n, a);
    return a;
  };
  const HAUS = /* glsl */ `attribute vec4 ort, wie; uniform mat4 hin4,welt; uniform float mass, boden; ${RELIEF} ${FERN}
    vec3 fuss(){ float w=ort.z; return vec3(ort.x, ort.w>-9000.?ort.w:(boden>.5?0.:hoeheAt(ort.xy,w<330.?3.5:5.))-w*(w<330.?.16:.10), ort.y); }`; // ort: x, z, width, height of its foot (or -9999 = it stands in the sea of clouds) · wie: form, mirrored, how much of the body, 1 = storm cell

  // ---- the body
  const kiste = new THREE.InstancedBufferGeometry();
  {
    const b = new THREE.BoxGeometry(1, 1, 1);
    b.translate(0, 0.5, 0);
    kiste.setAttribute('position', b.attributes.position);
    kiste.setIndex(b.index);
  }
  const kOrt = attr('ort', kiste, MAX),
    kWie = attr('wie', kiste, MAX),
    kReif = attr('reif', kiste, MAX);
  kiste.instanceCount = 0;
  const LICHT = /* glsl */ `vec3 wolkenlicht(vec3 q,vec3 r,float dicht,float dunkel,vec3 W){ float L=smoothstep(.12,.5,hoch); vec3 c=decke*(.06+1.12*q.g*q.g)+sonne*mix(q.r*(.30+1.12*q.r),q.b*(.22+.92*q.b),L)+sonne*pow(max(dot(r,sun),0.),6.)*(1.-L)*.42*q.r*q.r*(1.-.6*sterne); c*=mix(1.,.34,max(sturm,dunkel*.8)); if(blitz.w>.001){ vec3 z=W-blitz.xyz; float e=dot(z,z); c+=vec3(.62,.68,1.)*blitz.w*(4.6*exp(-e/(300.*300.))+1.3*exp(-e/(1100.*1100.))*q.g*q.g); } return c; }`; // lightning burns inside a cloud: what is near it glows from within, the neighbours are lit from outside
  const kMat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    side: THREE.BackSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: E,
    vertexShader: `${HAUS} attribute vec4 reif; uniform vec3 von[${FORMEN}], bis[${FORMEN}]; flat out vec3 vA, vB; out vec3 vW; flat out vec3 vM; flat out vec4 vO; flat out vec2 vR; flat out vec2 vP; void main(){ vP=vec2(projectionMatrix[2][2],projectionMatrix[3][2]); vec3 M=fuss(); int f=int(wie.x+.5); vA=von[f]; vB=bis[f]; vec3 k=mix(vA,vB,position+vec3(.5,0.,.5)); if(wie.y<0.) k.x=mix(-vB.x,-vA.x,position.x+.5); vW=M+k*ort.z; vM=M; vO=vec4(ort.z,wie.x,wie.y,wie.w); vR=vec2(wie.z,reif.x); gl_Position=projectionMatrix*nahe(viewMatrix*hin4*welt*vec4(vW,1.)); }`,
    fragmentShader: /* glsl */ `layout(location=0) out highp vec4 farbe; layout(location=1) out highp vec4 fern2; in vec3 vW; flat in vec3 vA, vB; flat in vec3 vM; flat in vec4 vO; flat in vec2 vR; flat in vec2 vP; uniform highp sampler3D koerper, rauschBild; uniform highp sampler2D tiefe; uniform mat4 kehr4, hin4, welt, weltKehr; uniform vec2 mitte; uniform float mass, da, rand; ${HIMMEL} ${LICHT} const float FEIN=1./104.;
      vec4 zelle(vec3 p,float lod){ p.y=clamp(p.y,.004,.996); return textureLod(koerper,vec3(p.x+.5,p.y,(clamp(p.z+.5,.006,.994)+vO.y)/${FORMEN}.),lod); }
      void main(){ vec3 e=(weltKehr*kehr4*vec4(${AUGE},1.)).xyz, r=normalize(vW-e); vec3 o=(e-vM)/vO.x, d=r; o.x*=vO.z; d.x*=vO.z; vec3 q=1./d, a=(vA-o)*q, b=(vB-o)*q, lo=min(a,b), hi=max(a,b); float t0=max(max(lo.x,max(lo.y,lo.z)),0.), t1=min(hi.x,min(hi.y,hi.z)); if(t1<=t0) discard;
        // the sea of clouds and whatever else is solid ends the way
        float weich=1e6, n=texture(tiefe,gl_FragCoord.xy*mitte).r*2.-1.; if(n<.99999){ vec3 v=mat3(viewMatrix)*normalize(mat3(hin4)*mat3(welt)*r); float s=vP.y/(n+vP.x)/max(-v.z,1e-4); if(s>300.) s=300.-1200.*log(max(1e-4,1.-(s-300.)/1200.)); weich=s/mass/vO.x; t1=min(t1,weich); if(t1<=t0) discard; }
        float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), T=1., t=t0+ig*FEIN, wt=0.; vec3 C=vec3(0.); float weit=vO.x*mass, dicht=vR.y>.999?1.:.004+.996*pow(vR.y,3.2), fern1=smoothstep(2400.,600.,t0*vO.x), naehe=smoothstep(700.,80.,t0*vO.x);
        bool drin=false; for(int i=0;i<72;i++){ if(t>=t1||T<.012) break; vec3 p=o+d*t; if(!drin){ if(zelle(p,4.6).a<.0015){ t+=.10; continue; } float grob=zelle(p,3.).a; if(grob<.012){ t+=.042; continue; } drin=true; } // empty air in long steps
          float schritt=FEIN*(1.+.9*smoothstep(1.2,3.,t)); vec4 z=zelle(p,0.); float s=z.a; if(s<.002) drin=false; /* only in empty air is it asked how far the next cloud is */ if(fern1>.01&&s>.002&&s<.97){ vec3 k=p*vO.x*.040; float x=textureLod(rauschBild,(k+.5)/64.,0.).r*.95*fern1; if(naehe>.01) x+=(textureLod(rauschBild,(k*3.1+9.5)/64.,0.).r-.3)*.55*naehe; s=clamp(s-(1.-s)*x*1.1,0.,1.); } s*=dicht; /* it condenses everywhere at once: first a breath, then a cloud */
          s*=smoothstep(0.,22.,(weich-t)*vO.x); /* no hard edge where it dips into the sea */ if(s>.004){ float W=t*vO.x, x=1.-exp(-s*118.*schritt*smoothstep(0.,mix(1e-4,26.,smoothstep(.2,1.,mass)),W)); C+=T*x*wolkenlicht(z.rgb,r,s,vO.w,e+r*W); wt+=T*x*W; T*=1.-x; } t+=schritt; }
        float A=1.-T; if(A<.004) discard; A=min(1.,A*1.013); float W=wt/A, weg=W*mass*smoothstep(.02,1.,mass); vec3 c=C/A; float f=1.-exp(-pow(weg*mix(.000055,.00062,dunst*dunst),1.15)); c=mix(c,luft(normalize(vec3(r.x,max(r.y,0.)*.8+.012,r.z))),clamp(max(f,smoothstep(6000.,9500.,weg)),0.,1.)); if(rand<1e5) A*=smoothstep(1.,.7,length(vM.xz+(e+r*W-vM).xz)/rand); A*=vR.x*da; farbe=vec4(c*A,A); fern2=vec4(W*mass*A,0.,0.,A); }`,
  });
  // ---- once for every eye: first how far the solid things are, then the bodies from the farthest to the nearest
  const tiefeS = new THREE.Scene(),
    raumS = new THREE.Scene(),
    kam = new THREE.PerspectiveCamera();
  kam.matrixAutoUpdate = kam.matrixWorldAutoUpdate = false;
  const still2 = (m) => {
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    return m;
  };
  const klone = meer.map((m) => {
    const k = still2(
      new THREE.Mesh(
        m.geometry,
        new THREE.ShaderMaterial({
          side: THREE.DoubleSide,
          colorWrite: false,
          fog: false,
          uniforms: m.material.uniforms,
          vertexShader: MEER_V,
          fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }',
        }),
      ),
    );
    tiefeS.add(k);
    return k;
  });
  raumS.add(still2(new THREE.Mesh(kiste, kMat)));
  const augen = [0, 1].map(() => {
    const z = new THREE.WebGLRenderTarget(4, 4, {
        count: 2,
        type: THREE.HalfFloatType,
        format: THREE.RGBAFormat,
        depthBuffer: false,
        magFilter: THREE.LinearFilter,
        minFilter: THREE.LinearFilter,
        generateMipmaps: false,
      }),
      t = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true, generateMipmaps: false });
    t.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    return { z, t, ort: new THREE.Vector3() };
  });
  const G = {
      ...E,
      a0: { value: augen[0].z.textures[0] },
      a1: { value: augen[1].z.textures[0] },
      b0: { value: augen[0].z.textures[1] },
      b1: { value: augen[1].z.textures[1] },
      o0: { value: augen[0].ort },
      o1: { value: augen[1].ort },
      an: { value: 0 },
    },
    flaeche = new THREE.PlaneGeometry(2, 2);
  const lege = (tief) =>
    still(
      new THREE.Mesh(
        flaeche,
        new THREE.ShaderMaterial({
          transparent: true,
          depthTest: tief,
          depthWrite: tief,
          colorWrite: !tief,
          fog: false,
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          uniforms: G,
          vertexShader: `varying vec2 u, vP; varying float ii; uniform vec3 o0,o1; void main(){ vP=vec2(projectionMatrix[2][2],projectionMatrix[3][2]); u=position.xy*.5+.5; vec3 A=${AUGE}; ii=step(distance(A,o1)+1e-5,distance(A,o0)); gl_Position=vec4(position.xy,${tief ? '.5' : '0.'},1.); }`,
          fragmentShader: `varying vec2 u, vP; varying float ii; uniform sampler2D a0,a1,b0,b1; uniform float hell; ${HIMMEL} vec4 nimm(vec2 v){ return ii>.5?texture2D(a1,v):texture2D(a0,v); } void main(){ ${tief ? 'vec4 q=nimm(u);' : 'vec2 e=1./vec2(textureSize(a0,0)); vec4 q=.25*(nimm(u+e*vec2(.75,.25))+nimm(u+e*vec2(-.25,.75))+nimm(u+e*vec2(-.75,-.25))+nimm(u+e*vec2(.25,-.75)));'} /* the grain of the walk averages out */ ${tief ? `if(q.a<.62) discard; vec4 w=ii>.5?texture2D(b1,u):texture2D(b0,u); float d=w.r/max(w.a,.01); if(d>300.) d=300.+1200.*(1.-exp(-(d-300.)/1200.)); gl_FragDepth=clamp((-vP.x+vP.y/max(d,.05))*.5+.5,0.,1.); gl_FragColor=vec4(0.);` : `if(q.a<.004) discard; gl_FragColor=vec4(belichte(q.rgb/q.a),1.); ${AUSGABE} gl_FragColor=vec4(gl_FragColor.rgb*q.a*hell,q.a*hell);`} }`,
        }),
      ),
    );
  const deckel = [lege(false), lege(true)];
  for (const m of deckel) m.visible = false;
  const male = (kameras, breite, hoehe) => {
    if (!R.fertig || !kiste.instanceCount) return;
    const xr = maler.xr.enabled,
      ziel = maler.getRenderTarget(),
      auto = maler.autoClear,
      cf = maler.getClearColor(new THREE.Color()),
      ca = maler.getClearAlpha(),
      schatten = maler.shadowMap.autoUpdate;
    maler.xr.enabled = false;
    maler.autoClear = true;
    maler.setClearColor(0, 0);
    maler.shadowMap.autoUpdate = false;
    try {
      kameras.slice(0, 2).forEach((k, i) => {
        const g = augen[i],
          b = Math.max(16, Math.round((k.viewport?.z || breite) * R.skala)),
          h = Math.max(16, Math.round((k.viewport?.w || hoehe) * R.skala));
        if (g.z.width !== b || g.z.height !== h) {
          g.z.setSize(b, h);
          g.t.setSize(b, h);
        }
        kam.projectionMatrix.copy(k.projectionMatrix);
        kam.projectionMatrixInverse.copy(k.projectionMatrixInverse);
        kam.matrixWorld.copy(k.matrixWorld);
        kam.matrixWorldInverse.copy(k.matrixWorldInverse);
        g.ort.setFromMatrixPosition(k.matrixWorld);
        klone.forEach((m, j) => {
          m.visible = meer[j].visible;
        });
        E.tiefe.value = null;
        maler.setRenderTarget(g.t);
        maler.render(tiefeS, kam);
        E.tiefe.value = g.t.depthTexture;
        E.mitte.value.set(1 / b, 1 / h);
        maler.setRenderTarget(g.z);
        maler.render(raumS, kam);
      });
      if (kameras.length < 2) augen[1].ort.set(1e6, 0, 0);
    } finally {
      maler.setRenderTarget(ziel);
      maler.xr.enabled = xr;
      maler.autoClear = auto;
      maler.setClearColor(cf, ca);
      maler.shadowMap.autoUpdate = schatten;
    }
  };

  // ---- the sketches. Both take their light out of the same cells, so the sketch already has the colours that the cloud is going to have
  const S = { ...E, linie: { value: 0 } },
    LICHT2 = `uniform highp sampler3D koerper; vec4 zelle(vec3 p){ return textureLod(koerper,vec3(p.x+.5,clamp(p.y,.004,.996),(clamp(p.z+.5,.006,.994)+wie.x)/${FORMEN}.),1.); }`;
  let pg = null,
    lg = null;
  const teile = [];
  const SCHWEB = `float sr=clamp(reif.x,0.,1.), z0=fract(sin(fi*12.9898)*43758.5453), z1=fract(sin(fi*78.233)*23421.631), z2=fract(sin(fi*39.425)*11731.17); float g=smoothstep(z0*.45,.55+z0*.45,sr); vec3 lose=q*(1.15+.5*z2)+vec3((z1-.5)*.75,(z2-.5)*.45,(z0-.5)*.75); q=mix(lose,q,g); q+=.006*vec3(sin(time*.7+z0*40.),sin(time*.6+z1*40.),sin(time*.8+z2*40.)); da2*=smoothstep(0.,.12,sr)*(.35+.65*g)*reif.y;`;
  const skizzen = (b) => {
    const k = new Uint32Array(b, 0, 4),
      P = k[1],
      M = k[2],
      p = new Uint16Array(b, 16, FORMEN * P * 3),
      l = new Uint16Array(b, 16 + FORMEN * P * 6, FORMEN * M * 6);
    const tp = new Float32Array(FORMEN * P * 4);
    for (let i = 0; i < FORMEN * P; i++) {
      for (let j = 0; j < 3; j++) tp[i * 4 + j] = p[i * 3 + j] / 65535 - (j === 1 ? 0 : 0.5);
    }
    const tl = new Float32Array(FORMEN * M * 8);
    for (let i = 0; i < FORMEN * M; i++)
      for (let j = 0; j < 6; j++) tl[i * 8 + (j < 3 ? j : j + 1)] = l[i * 6 + j] / 65535 - (j % 3 === 1 ? 0 : 0.5);
    const ZT = 1024 /* no graphics card is asked for a picture wider than this */,
      tex = (d, n) => {
        const h = Math.ceil(n / ZT),
          v = new Float32Array(ZT * h * 4);
        v.set(d);
        const t = new THREE.DataTexture(v, ZT, h, THREE.RGBAFormat, THREE.FloatType);
        t.needsUpdate = true;
        return t;
      };
    S.punkte = { value: tex(tp, P * FORMEN) };
    S.linien = { value: tex(tl, M * 2 * FORMEN) };
    const HOL = (n) => `vec4 hol(sampler2D t,int i){ i+=int(wie.x+.5)*${n}; return texelFetch(t,ivec2(i%${ZT},i/${ZT}),0); }`;
    const blend = {
        transparent: true,
        depthWrite: false,
        depthTest: true,
        fog: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: S,
      },
      ENDE = `uniform float hell, da; ${HIMMEL}`;
    const mach = (g) => {
      g.setAttribute('ort', new THREE.InstancedBufferAttribute(new Float32Array(SMAX * 4), 4));
      g.setAttribute('wie', new THREE.InstancedBufferAttribute(new Float32Array(SMAX * 4), 4));
      g.setAttribute('reif', new THREE.InstancedBufferAttribute(new Float32Array(SMAX * 4), 4));
      for (const n of ['ort', 'wie', 'reif']) g.attributes[n].setUsage(THREE.DynamicDrawUsage);
      g.instanceCount = 0;
      return g;
    };
    pg = new THREE.InstancedBufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P * 3), 3));
    mach(pg);
    const po = new THREE.Points(
      pg,
      new THREE.ShaderMaterial({
        ...blend,
        vertexShader: `${HAUS} attribute vec4 reif; uniform sampler2D punkte; uniform float pixels; uniform vec3 augeW; ${LICHT2} ${HIMMEL} ${LICHT} ${HOL(P)} varying vec4 vC; void main(){ float fi=float(gl_VertexID), da2=1.; gl_PointSize=0.; vC=vec4(0.); gl_Position=vec4(9.,9.,9.,1.); vec3 M=fuss(); float weit=length(M+vec3(0.,ort.z*.4,0.)-augeW)/ort.z, teil=clamp(2.6/max(weit,.5),.10,1.); if(fi>teil*${P}.) return; vec3 q=hol(punkte,gl_VertexID).xyz; vec4 z=zelle(q); ${SCHWEB} vec3 W=M+vec3(q.x*wie.y,q.y,q.z)*ort.z; vec3 v=W-augeW; float d=length(v); vec3 r=v/d; vec3 c=belichte(wolkenlicht(z.rgb,r,1.,wie.w,W))*1.5+vec3(1.,.72,.38)*.10*(1.-.5*r.y); vec4 e=nahe(viewMatrix*hin4*welt*vec4(W,1.)); gl_Position=projectionMatrix*e; float gr=ort.z*.0085/sqrt(teil)*(.6+.8*z1); gl_PointSize=clamp(gr*pixels*projectionMatrix[1][1]*mass/max(.05,d*mass),1.4,26.); da2*=smoothstep(.02,.10,d/ort.z)*smoothstep(9000.,6500.,d*mass); vC=vec4(c,da2); }`,
        fragmentShader: `varying vec4 vC; ${ENDE} void main(){ vec2 u=gl_PointCoord*2.-1.; float k=dot(u,u), a=exp(-k*3.2)*smoothstep(1.,.6,k)*vC.a; if(a<.01) discard; gl_FragColor=vec4(vC.rgb,1.); ${AUSGABE} gl_FragColor=vec4(gl_FragColor.rgb*a*hell*da,a*hell*da*.72); }`,
      }),
    );
    lg = new THREE.InstancedBufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * 4 * 3), 3));
    {
      const ix = new Uint32Array(M * 6);
      for (let i = 0; i < M; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
      lg.setIndex(new THREE.BufferAttribute(ix, 1));
    }
    mach(lg);
    const li = new THREE.Mesh(
      lg,
      new THREE.ShaderMaterial({
        ...blend,
        side: THREE.DoubleSide,
        vertexShader: `${HAUS} attribute vec4 reif; uniform sampler2D linien; uniform float pixels; uniform vec3 augeW; ${LICHT2} ${HIMMEL} ${LICHT} ${HOL(M * 2)} varying vec4 vC; varying float vS; void main(){ int s=gl_VertexID/4, e2=gl_VertexID&3; float fi=floor(float(s)/7.), da2=1.; vC=vec4(0.); vS=0.; gl_Position=vec4(9.,9.,9.,1.); vec3 a=hol(linien,s*2).xyz, b=hol(linien,s*2+1).xyz; if(distance(a,b)<1e-5) return; vec3 M=fuss(), h=a; float weit=length(M+vec3(0.,ort.z*.4,0.)-augeW)/ort.z, stufe=floor(a.y*128.+.5); float nur=1.; if(weit>2.6){ float x=smoothstep(2.6,4.2,weit); nur=mod(stufe,3.)<1.?1.:1.-x; } if(nur<.02) return; float hr=smoothstep(0.,1.,clamp(reif.x*1.7-a.y*.9,0.,1.)); vec4 z=zelle((a+b)*.5); vec3 f=vec3(ort.z*wie.y,ort.z,ort.z); a.y*=mix(.4,1.,hr); b.y*=mix(.4,1.,hr); vec3 A=M+a*f, B=M+b*f, mi=(A+B)*.5, r=normalize(mi-augeW); vec2 au=normalize((mi-M).xz+1e-4); float vorn=smoothstep(.55,-.35,dot(au,normalize(r.xz+1e-4)));
        vec4 va=projectionMatrix*nahe(viewMatrix*hin4*welt*vec4(A,1.)), vb=projectionMatrix*nahe(viewMatrix*hin4*welt*vec4(B,1.)); if(va.w<.05||vb.w<.05) return; vec2 ri=(vb.xy/vb.w-va.xy/va.w)*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.); ri=length(ri)>1e-7?normalize(ri):vec2(1.,0.); vec2 no=vec2(-ri.y,ri.x); vec4 v=(e2&1)==0?va:vb; float se=e2<2?-1.:1., dick=clamp(ort.z*.0022*pixels*projectionMatrix[1][1]/distance(mi,augeW),1.3,3.2); v.xy+=(no*se+ri*((e2&1)==0?-1.:1.)*.35)*dick/pixels*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.)*v.w; gl_Position=v; vS=se;
        vec3 c=mix(vec3(.10,.24,.62),vec3(1.05,.56,.20),smoothstep(.25,.75,z.r))+belichte(wolkenlicht(z.rgb,r,1.,wie.w,mi))*.35; vC=vec4(c,nur*hr*(.07+.55*vorn)*mix(1.,.45,smoothstep(2.,6.,weit))*reif.y*smoothstep(9000.,6500.,distance(mi,augeW)*mass)); }`,
        fragmentShader: `varying vec4 vC; varying float vS; ${ENDE} void main(){ float a=vC.a*(1.-smoothstep(.35,1.,abs(vS))); if(a<.01) discard; gl_FragColor=vec4(vC.rgb,1.); ${AUSGABE} gl_FragColor=vec4(gl_FragColor.rgb*a*hell*da,a*hell*da*.55); }`,
      }),
    );
    po.renderOrder = li.renderOrder = deckel[1].renderOrder + 0.0012;
    for (const m of [po, li]) {
      m.frustumCulled = false;
      m.raycast = () => {};
      m.visible = false;
      deckel[0].parent.add(m);
      teile.push(m);
    }
  };

  // ---- who is drawn how. liste comes sorted, the farthest first: { x, z, y, w, v, f, raum: how much body, reif: 0..1 the sketch gathers, 1..2 the body grows, dunkel }
  const fuelle = (g, l, max, zwei) => {
    const [a, b, c] = [g.attributes.ort, g.attributes.wie, g.attributes.reif],
      n = Math.min(max, l.length),
      ab = l.length - n;
    for (let i = 0; i < n; i++) {
      const t = l[ab + i];
      a.array.set([t.x, t.z, t.w, t.y ?? -9999], i * 4);
      b.array.set([t.v, t.f, t.raum, t.dunkel ?? 0], i * 4);
      c.array.set(
        zwei ? [Math.max(0, Math.min(1, t.reif - 1)), 0, 0, 0] : [Math.min(1, t.reif), Math.max(0, Math.min(1, 1.9 - t.reif) / 0.9), 0, 0],
        i * 4,
      );
    }
    g.instanceCount = n;
    for (const x of [a, b, c]) {
      x.clearUpdateRanges();
      x.addUpdateRange(0, n * 4);
      x.needsUpdate = true;
    }
    return n;
  };
  R.stelle = (liste, zeigt) => {
    if (!R.fertig) return;
    const k = zeigt ? liste.filter((t) => t.raum > 0.004 && t.reif > 1) : [],
      s = zeigt ? liste.filter((t) => t.reif < 1.9) : [];
    R.zahl = fuelle(kiste, k, MAX, true);
    for (const m of deckel) m.visible = k.length > 0;
    const [po, li] = teile;
    po.visible = s.length > 0 && R.skizze !== 'linien';
    li.visible = s.length > 0 && R.skizze !== 'funken';
    if (po.visible) fuelle(pg, s, SMAX);
    if (li.visible) fuelle(lg, s, SMAX);
    R.skizzen = s.length;
  };
  const vorher = szene.onBeforeRender;
  let innen = false;
  szene.onBeforeRender = function (m, sz, k, ziel) {
    vorher?.call(this, m, sz, k, ziel);
    if (innen || !deckel[0].visible || !deckel[0].parent?.visible) return;
    innen = true;
    try {
      const g = ziel ?? maler.getDrawingBufferSize(new THREE.Vector2());
      male(k.isArrayCamera && k.cameras.length ? k.cameras : [k], g.width ?? g.x, g.height ?? g.y);
    } finally {
      innen = false;
    }
  };
  R.male = male;
  let laed = null;
  R.lade = () =>
    (laed ??= (async () => {
      const [li, di, sk] = await Promise.all([
        holeBild('./welten/spielraum/cloud-light.webp'),
        holeBild('./welten/spielraum/cloud-body.webp'),
        fetch('./welten/spielraum/cloud-sketch.bin').then((r) => r.arrayBuffer()),
      ]);
      const d = new Uint8Array(N * N * N * FORMEN * 4),
        B = N * 16;
      for (let f = 0; f < FORMEN; f++) {
        E.von.value[f].set(9, 9, 9);
        E.bis.value[f].set(-9, -9, -9);
      }
      for (let s = 0; s < N * FORMEN; s++) {
        const X = (s % 16) * N,
          Y = (s >> 4) * N;
        for (let y = 0; y < N; y++) {
          let q = ((Y + y) * B + X) * 4,
            z = (s * N + y) * N * 4;
          for (let x = 0; x < N; x++, q += 4, z += 4) {
            d[z] = li.data[q];
            d[z + 1] = li.data[q + 1];
            d[z + 2] = li.data[q + 2];
            if ((d[z + 3] = di.data[q] < 4 ? 0 : di.data[q])) {
              const m = E.von.value[s >> 7],
                n = E.bis.value[s >> 7],
                px = x / N - 0.5,
                py = y / N,
                pz = (s & 127) / N - 0.5;
              if (px < m.x) m.x = px;
              if (py < m.y) m.y = py;
              if (pz < m.z) m.z = pz;
              if (px > n.x) n.x = px;
              if (py > n.y) n.y = py;
              if (pz > n.z) n.z = pz;
            }
          }
        }
        if (s % 48 === 47) await atme();
      } // in small portions, no picture is held up by it
      const t = new THREE.Data3DTexture(d, N, N, N * FORMEN);
      t.format = THREE.RGBAFormat;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = true;
      t.unpackAlignment = 1;
      t.colorSpace = THREE.NoColorSpace;
      t.needsUpdate = true;
      for (let f = 0; f < FORMEN; f++) {
        const m = E.von.value[f],
          n = E.bis.value[f];
        m.subScalar(1.5 / N);
        n.addScalar(2.5 / N);
        m.y = Math.max(0, m.y);
        n.y = Math.min(1, n.y);
        m.x = Math.max(-0.5, m.x);
        m.z = Math.max(-0.5, m.z);
        n.x = Math.min(0.5, n.x);
        n.z = Math.min(0.5, n.z);
      }
      E.koerper.value = S.koerper.value = G.koerper.value = t;
      skizzen(sk);
      R.fertig = true;
      return R;
    })());
  R.raus = () => {
    szene.onBeforeRender = vorher;
    for (const a of augen) {
      a.z.dispose();
      a.t.depthTexture.dispose();
      a.t.dispose();
    }
    E.koerper.value.dispose();
    leerBild.dispose();
    ld.dispose();
    for (const u of ['punkte', 'linien']) S[u]?.value.dispose();
    kMat.dispose();
    kiste.dispose();
    for (const m of klone) m.material.dispose();
  };
  return R;
}
