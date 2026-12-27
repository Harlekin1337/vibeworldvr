// The AI's body: one cloud of sparks that can be anything. The same sparks form the orb, the raven, the lion or a small galaxy; a change of shape pours them over.
// Inside a shape they drift like mist (one slow, connected flow), glow from within, slip away now and then, and gather when it speaks.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, mobil, wuerfler, wieStoff, AUSGABE, RAUSCH_BILD as RAUSCH, AUGE, rauschBild } from './luft.js';
const V = THREE.Vector3,
  KNOCHEN = 96,
  ZAHL = 120000;

// ---- loading: spark cloud + bones -> { geometry data, bones that can be moved }
async function lade(name) {
  const hol = (e, a) => fetch(`./figuren/${name}.${e}`).then((r) => r[a]()),
    [j, b, nj, nb] = await Promise.all([
      hol('json', 'json'),
      hol('funken', 'arrayBuffer'),
      hol('nebel.json', 'json'),
      hol('nebel', 'arrayBuffer'),
    ]),
    n = j.zahl,
    N = nj.punkte;
  const g = new THREE.BufferGeometry(),
    A = (k, a, b, c, d) => g.setAttribute(k, new THREE.BufferAttribute(new a(nb, b, N * c), c, d));
  A('position', Float32Array, 0, 3);
  {
    const q = new THREE.InterleavedBuffer(new Int8Array(nb, N * 12, N * 4), 4);
    g.setAttribute('normal', new THREE.InterleavedBufferAttribute(q, 3, 0, true));
    g.setAttribute('aMal', new THREE.InterleavedBufferAttribute(q, 1, 3, true));
  }
  A('aIdx', Uint8Array, N * 16, 4);
  A('aGew', Uint8Array, N * 20, 4, true);
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(nb, N * 24), 1));
  return baue(
    name,
    j.knochen,
    {
      ort: new Float32Array(b, 0, n * 4),
      norm: new Int8Array(b, n * 16, n * 4),
      weg: new Int8Array(b, n * 20, n * 4),
      idx: new Uint8Array(b, n * 24, n * 4),
      gew: new Uint8Array(b, n * 28, n * 4),
    },
    g,
  );
}
function baue(name, liste, d, nebel) {
  const gruppe = new THREE.Group(),
    k = {},
    ruhe = {};
  for (const b of liste) {
    const o = (k[b.name] = new THREE.Object3D());
    o.name = b.name;
    ruhe[b.name] = new V(...b.ort);
    (b.eltern ? k[b.eltern] : gruppe).add(o);
    o.position.copy(ruhe[b.name]);
    if (b.eltern) o.position.sub(ruhe[b.eltern]);
    o.userData.ruhe = o.position.clone();
  }
  if (mobil)
    for (const x of ['ort', 'norm', 'weg', 'idx', 'gew']) {
      const a = d[x],
        n = a.length / 16,
        z = new a.constructor(n * 4);
      for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) z[i * 4 + c] = a[i * 16 + (i % 4) * 4 + c];
      d[x] = z;
    }
  return { name, nebel, gruppe, k, ruhe, namen: liste.map((b) => b.name), d, wurzel: new THREE.Matrix4() };
}
// the orb and the swarm need no file: a ball of paths, and a loose cloud
function rechne(name, punkt) {
  const n = ZAHL,
    d = {
      ort: new Float32Array(n * 4),
      norm: new Int8Array(n * 4),
      weg: new Int8Array(n * 4),
      idx: new Uint8Array(n * 4),
      gew: new Uint8Array(n * 4),
    },
    z = wuerfler(name.length * 7);
  for (let i = 0; i < n; i++) {
    const [p, tiefe, no, art, w, hell, wer = 0] = punkt(i, n, z);
    d.idx[i * 4 + 1] = wer;
    d.ort.set([...p, tiefe], i * 4);
    d.norm.set([...no.map((x) => Math.round(x * 127)), art], i * 4);
    d.weg.set([...w.map((x) => Math.round((x / 0.8) * 127)), Math.round(hell * 127)], i * 4);
    d.gew[i * 4] = 255;
  }
  return baue(name, [{ name: 'mitte', eltern: null, ort: [0, 0, 0] }], d);
}

const KOPF = /* glsl */ `
attribute vec4 aOrt,aNorm,aWeg,aIdx,aGew,bOrt,bNorm,bWeg,bIdx,bGew,wurf;
uniform sampler2D knochen; uniform mat4 wurzelA,wurzelB; uniform vec4 artA,artB; uniform vec4 saumA,saumB; uniform vec3 gast,mitte,fA1,fA2,fB1,fB2; uniform float unten,kraftA,kraftB,zeit,wandel,rede,redeL,hoert,frech,pix,locker,denkt,lid; uniform vec4 hand[2]; uniform float mass;
varying vec4 f; varying float weich;
mat4 bein(float i,float r){ vec4 a=texelFetch(knochen,ivec2(int(i+.5)*3,int(r)),0),b=texelFetch(knochen,ivec2(int(i+.5)*3+1,int(r)),0),c=texelFetch(knochen,ivec2(int(i+.5)*3+2,int(r)),0); return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.); }
vec3 strom(vec3 q,float t){ return vec3(sin(q.z+t)+cos(q.y*1.3-t*.7),sin(q.x*1.2+t*.8)+cos(q.z*.9+t*.5),sin(q.y+t*.6)+cos(q.x*1.1-t*.9)); }
// one spark in one shape: place, brightness, colour
void figur(vec4 ort,vec4 no,vec4 weg,vec4 idx,vec4 gew,float reihe,mat4 wurzel,vec4 art,vec4 saum,vec3 f1,vec3 f2,out vec3 P,out float hell,out vec3 farbe,out float gross){
  float typ=floor(no.w*127.+.5), tief=ort.w; vec3 n=no.xyz, d=weg.xyz*.8; float u=fract(wurf.x+zeit*(typ==1.?.16+.12*wurf.y:.09+.10*wurf.y)*art.y); vec3 p=ort.xyz; hell=weg.w; gross=1.;
  vec3 s1=strom(p*vec3(3.1,2.7,3.1)+wurf.w*.5,zeit*.42), s2=strom(p*8.3+s1*.8,zeit*.8+wurf.w); float lo=locker*(1.-.35*redeL);
  if(typ==0.&&saum.x<.02){ float aus=length(p); p+=saum.yzw*min(1.4,aus*aus*9.)*(.45+.9*wurf.y); } // the orb: the further out a spark flies, the more it hangs behind
  // swathes of mist wander through the body
  float schwade=.5+.25*sin(dot(p,vec3(5.1,3.3,4.2))+s1.x*1.3-zeit*.62)+.25*sin(dot(p,vec3(-3.7,6.1,2.9))+s1.y*1.1+zeit*.47);
  if(typ==0.||typ==5.){ if(tief<.5){ /* soft edge: the sparks do not sit on a skin, they stand off it like breath, dimmer the further out; a few leave and come back */ if(typ==0.){ float r3=fract(wurf.y*91.7+wurf.x*13.1), fern=r3*r3*(.35+1.5*r3*schwade); p+=n*saum.x*fern; hell/=1.+1.6*fern; if(fract(wurf.y*37.9)>.982) p+=(n+vec3(0.,.5,0.)+s1*.35)*saum.x*(1.+3.*wurf.w)*sin(3.14159*u); } p+=d*(u-.5)-n*dot(d,d)*(u-.5)*(u-.5)*3.; p+=((s1*.0065+s2*.0035)+n*max(0.,s1.y)*.010)*lo*art.x*(typ==5.?.35:1.); hell*=2.7*sqrt(max(0.,sin(3.14159*u)))*mix(.62,.35+1.05*schwade*schwade,smoothstep(.01,.07,length(d))); }
      else { p+=d*(u-.5)*1.6+(s1*.030+s2*.010)*art.x; hell*=sqrt(max(0.,sin(3.14159*u)))*(.15+1.5*schwade*schwade)*(.45+.30*rede); } }
  else if(typ==1.){ hell*=.80; float l=length(d); vec3 h=d*u+vec3(0.,-1.,0.)*tief*l*u*u; h+=(s1*.10+s2*.045)*l*u*(1.+.6*redeL)*(.6+.4*lo); h+=n*l*u*.24*redeL; /* hair hangs behind the movement and licks like a slow flame */ h+=saum.yzw*u*u*min(1.,l*3.2)+normalize(cross(d,n)+1e-4)*l*.17*u*sin(u*5.-zeit*1.5+dot(ort.xyz,vec3(5.,4.,3.))); p+=h; hell*=1.25*smoothstep(0.,.38,u)*pow(max(0.,1.-u),.62)*(.55+.9*schwade)*(1.+1.1*rede*(.5+.5*sin(u*9.-zeit*7.+wurf.y*2.))); tief=0.; }
  else if(typ==2.){ p+=n*.0015*s2.x; hell=weg.w*(1.5+.8*rede)*(1.-lid*smoothstep(-.35,.25,no.y)); gross=.8; }
  else if(typ==4.){ // a firefly: flies its own way, draws a short trail and blinks in its own time; while Claude speaks they all find one beat
    float sd=idx.y/255., t=zeit*(.20+.16*sd)+sd*40.-tief*.8*(.20+.16*sd); vec3 q=p*1.7+sd*9.; vec3 bahn=strom(q,t)*.15+strom(q.zxy*2.3+4.,t*2.1)*.055; float rad=length(p.xz), dw=(zeit-tief*.8)*(.34+.30*sd)/(.45+rad)*(sd>.82?-1.:1.); p.xz=mat2(cos(dw),-sin(dw),sin(dw),cos(dw))*p.xz; p.y+=.16*sin(dw*1.7+sd*30.); p*=1.-.20*rede; float takt=sin(mix(zeit*(1.1+1.5*sd)+sd*57.,zeit*5.,.85*rede)-tief*.8), an=.06+.94*smoothstep(-.15,.85,takt);
    p+=bahn+d*(1.+tief*1.5); hell*=an*(1.+.5*rede); if(weg.w>.985){ gross=16.; hell*=34.; } else gross=mix(1.05,.7,tief); }
  else { p+=(s1*.05+s2*.02)*art.x; hell*=(.35+.9*schwade*schwade)*(.8+.15*redeL); gross=42.; }
  mat4 M=bein(idx.x,reihe)*gew.x+bein(idx.y,reihe)*gew.y+bein(idx.z,reihe)*gew.z+bein(idx.w,reihe)*gew.w; float g=gew.x+gew.y+gew.z+gew.w; M/=max(g,.01); M=wurzel*M; P=(M*vec4(p,1.)).xyz; vec3 N=normalize(mat3(M)*n), v=normalize(${AUGE}-P);
  // read as a body: bright rim, soft light from above the viewer, far side dimmed
  if(typ==5.){ /* a feather or a beak is thin and shines from both sides: no flicker while the wing beats */ float nv=abs(dot(N,v)); hell*=mix(1.,.50+.38*nv+.30*pow(1.-nv,2.)*(.5+.5*schwade),art.z); }
  if(typ<2.){ float nv=dot(N,v), rand=pow(max(0.,1.-abs(nv)),2.2), li=max(0.,dot(N,normalize(v+vec3(.35*v.z,.75,-.35*v.x)))); float koerper=mix((.30+.80*li*li+.85*rand)*smoothstep(-.55,.25,nv+.25),.55,tief); if(typ==1.) koerper=(.52+.30*li)*mix(smoothstep(-.35,.5,nv),1.,u); if(typ==0.&&tief<.5) koerper=mix(koerper,(.42+.80*li*li+.10*rand)*smoothstep(-.02,.62,nv),min(1.,saum.x*40.)); hell*=mix(1.,koerper,art.z); }
  float puls=.5+.5*sin(length(P-mitte)*7.-zeit*8.5); hell*=1.+rede*(.10+.75*puls)*art.w*(typ==3.?.2:1.); farbe=mix(f1,f2,clamp(typ==1.?u*1.1:tief>0.&&tief<.5?tief*2.4-.1+.3*wurf.y:schwade*.9-.15+.25*wurf.y,0.,1.)); if(typ==2.) farbe=mix(f1,vec3(1.,.95,.86),.30); if(typ==4.) farbe=mix(mix(f1,f2,idx.y/255.),vec3(1.,.97,.8),gross>5.?0.:.35*(1.-tief)); }`;
const VERTEX =
  KOPF +
  /* glsl */ `
void main(){ vec3 PA,PB,cA,cB; float hA,hB,gA,gB; figur(aOrt,aNorm,aWeg,aIdx,aGew,0.,wurzelA,artA,saumA,fA1,fA2,PA,hA,cA,gA); hA*=kraftA; vec3 P=PA,c=cA; float h=hA,g=gA;
  if(wandel>0.){ figur(bOrt,bNorm,bWeg,bIdx,bGew,1.,wurzelB,artB,saumB,fB1,fB2,PB,hB,cB,gB); hB*=kraftB; float t=clamp((wandel*1.75-wurf.z*.55-wurf.y*.20),0.,1.), e=t*t*(3.-2.*t), b=sin(3.14159*t); vec3 m=mix(PA,PB,e), w=strom(m*1.6+wurf.w*.6,zeit*1.1), ax=normalize(PB-PA+1e-4);
    P=m+(cross(ax,w)*.34+w*.13+vec3(0.,.42,0.)*(.4+wurf.y))*b*(.5+.35*min(length(PB-PA),3.)*.5); c=mix(cA,cB,e)+vec3(.25,.16,.05)*b; h=mix(hA,hB,e)*(1.+.7*b)+.25*b; g=mix(gA,gB,step(.5,t)); if(g>5.) h*=1.-b; }
  // cheeky ones: a few slip out, race once around the visitor and shoot back
  float runde=fract(wurf.x*7.+zeit*.052), wer=step(1.-.0016*frech,fract(wurf.y*57.3)); if(wer>.5&&runde<.42){ float t=runde/.42, a=t*9.4+wurf.x*.9, k=smoothstep(0.,.22,t)*smoothstep(1.,.80,t); vec3 q=gast+vec3(cos(a)*(.75+.25*wurf.w),-.12+.40*sin(a*1.3+wurf.w*3.),sin(a)*(.75+.25*wurf.w)); P=mix(P,q,k); h=mix(h,.9,k); g=mix(min(g,1.),1.15,k); }
  c=mix(c,vec3(.36,.60,1.)*(.7+.6*wurf.y),hoert*.72); c=mix(c,vec3(.80,.62,1.),denkt*.35);
  // a hand among them: the sparks give way, stream round it and take on its warmth
  for(int i=0;i<2;i++) if(hand[i].w>.003){ vec3 q=P-hand[i].xyz; float d2=dot(q,q), nah=hand[i].w*exp(-d2*34./(mass*mass)); if(nah>.004){ P+=(q/sqrt(d2+.0009)*.050+strom(P*5.,zeit*1.4)*.030)*nah*mass; h*=1.+.7*nah; c=mix(c,vec3(1.,.40,.10),min(1.,1.5*nah)); } }
  if(unten>.5){ if(P.y<0.||g>5.) h=0.; float y=P.y; P.y=-y; P.xz+=vec2(.018,.010)*sin(y*23.+zeit*1.6+P.zx*4.)*(.3+y); h*=.26; }
  vec4 e=viewMatrix*vec4(P,1.); gl_Position=projectionMatrix*e; float groesse=(g>5.?.0045*g*(.7+.8*wurf.y):(.0034+.0060*pow(wurf.y,6.)+.0008*h)*g)*mass, px=groesse*projectionMatrix[1][1]*pix/max(-e.z,.05); float mini=1.3; float klein=min(1.,px*px/(mini*mini)); gl_PointSize=clamp(px,mini,g>5.?220.:26.);
  float nah=smoothstep(.10,.45,-e.z); weich=step(5.,g); f=vec4(c*h*nah*mix(1.,klein,.95)*(g>5.?.0016:1.5),1.); if(f.r+f.g+f.b<.004) gl_Position=vec4(0.,0.,9.,1.); }`;

// The mist inside: the same bones move a soft body whose edges dissolve and through which swathes of light drift.
// kern = the same body once more, unseen: it only hides the sparks on the far side, so that the figure reads as a body
const nebelStoff = (u, reihe, kern = false) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: kern,
    colorWrite: !kern,
    defines: kern ? { KERN: 1 } : {},
    fog: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...u, ...(kern ? {} : { rauschBild }), reihe: { value: reihe } },
    vertexShader:
      'attribute vec4 aIdx,aGew; attribute float aMal; varying float mal; uniform sampler2D knochen; uniform mat4 wurzel; uniform float zeit,reihe,locker,rede,mass; varying vec3 w,n,o;' +
      KOPF.slice(KOPF.indexOf('mat4 bein'), KOPF.indexOf('// one spark')) +
      `
    void main(){ o=position; mal=aMal; vec3 s=strom(position*vec3(3.1,2.7,3.1),zeit*.42); vec3 p=position+normal*(.004*s.x-.004)+s*.004*locker; mat4 M=wurzel*(bein(aIdx.x,reihe)*aGew.x+bein(aIdx.y,reihe)*aGew.y+bein(aIdx.z,reihe)*aGew.z+bein(aIdx.w,reihe)*aGew.w); M/=max(M[3][3],.01); vec4 q=M*vec4(p,1.); w=q.xyz; n=normalize(mat3(M)*normal); 
#ifdef KERN
 q.xyz+=normalize(q.xyz-${AUGE})*(aMal<-.5?.006:.035)*mass; // the lining of a mouth (aMal = -1) hides right behind itself
#endif
 gl_Position=projectionMatrix*viewMatrix*q;
#ifdef KERN
 if(aMal>.9) gl_Position=vec4(0.,0.,9.,1.); /* the cloud of a mane hides nothing */
#endif
 }`,
    fragmentShader: kern
      ? `varying vec3 o; uniform float da,saum; void main(){ float a=da*mix(1.,smoothstep(.25,.85,o.y),saum); if(fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))>=a) discard; gl_FragColor=vec4(0.); }`
      : `varying float mal; varying vec3 w,n,o; uniform float zeit,rede,hoert,denkt,da,saum,mass; uniform vec3 f1,f2,mitte; ${RAUSCH} void main(){ vec3 v=normalize(${AUGE}-w), N=normalize(n); if(mal>.9&&!gl_FrontFacing) discard; if(dot(N,v)<0.) N=-N; float nv=min(1.,dot(N,v)); vec3 q=o*2.6; q.y-=zeit*.05; q+=.45*vec3(ra(q*1.3+zeit*.09),ra(q*1.3+7.-zeit*.07),ra(q*1.3+3.)); float s=fb3(q*1.5+vec3(0.,0.,zeit*.07)); float schwade=mix(smoothstep(.30,.72,s),.8,saum*smoothstep(1.40,1.52,o.y));
    float li=max(0.,dot(N,normalize(v+vec3(.6*v.z,.9,-.6*v.x)))); float wolke=step(.9,mal); float weich=mix(smoothstep(-.05,.42,nv),smoothstep(.05,1.,nv)*.92,wolke); float dichte=weich*(.42+.58*schwade); vec3 c=mix(f2,f1,li)*(.24+.72*li*li)*(.55+.45*schwade)+f1*pow(1.-nv,3.)*.10*schwade; c=mix(c,vec3(dot(c,vec3(.4)))*vec3(.5,.8,1.35),hoert*.75); c*=mal*1.25; c*=1.+rede*(.15+.8*(.5+.5*sin(length(w-mitte)*7.-zeit*8.5))); float a=da*dichte*dichte*mix(1.,smoothstep(.05,.80,o.y),saum); gl_FragColor=vec4(c*mix(.05,.16,wolke),1.); ${AUSGABE} gl_FragColor=vec4(gl_FragColor.rgb*a*mix(.6,1.,wolke),mix(a*mix(.62,.80,wolke),pow(a,.45)*.94,clamp((1.-mass)*1.35,0.,.9))); /* close by on a hand it is as dark as a raven, or the clouds behind would shine through it */ if(mal<-.5) gl_FragColor=vec4(vec3(.010,.006,.022)*da,da*.94); }`,
  });

export const FARBEN = {
  orb: ['#ffc48a', '#ff9f86'],
  loewe: ['#ffb04a', '#ff6f1e'],
  rabe: ['#7f9dff', '#b48cff'],
  galaxie: ['#ffc890', '#6f86ff'],
  schwarm: ['#c8ff62', '#ffc24a'],
};
//            looseness, flow speed, body shading, speech wave
const STAERKE = { orb: 0.16, loewe: 4.8, rabe: 2.7, galaxie: 0.55, schwarm: 1.6 };
const ART = {
  orb: [0.25, 1.5, 0.8, 0.6],
  loewe: [1, 1, 1, 0.8],
  rabe: [0.8, 1.1, 1, 0.8],
  galaxie: [0.25, 0.8, 0, 0.8],
  schwarm: [0, 0.5, 0, 0.8],
};

// how far the sparks stand off the body (metres), how much its hair trails behind (seconds), at most (metres), and the bone that carries the hair
const SAUM = {
  orb: [0.012, 0, 0],
  loewe: [0.06, 0.11, 0.26, 'hals'],
  rabe: [0.034, 0.02, 0.1, 'hals'],
  galaxie: [0, 0, 0],
  schwarm: [0, 0, 0],
};

export async function ladeGestalten() {
  const kugelpunkt = (z) => {
    const y = z() * 2 - 1,
      a = z() * 6.2832,
      r = Math.sqrt(1 - y * y);
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  };
  const orb = rechne('orb', (i, n, z) => {
    const u = kugelpunkt(z),
      kern = z(),
      r = kern < 0.1 ? 0.05 * Math.cbrt(z()) : kern < 0.55 ? 0.118 + 0.012 * z() : 0.15 + 0.42 * Math.pow(z(), 2.4),
      b = Math.floor(z() * 9),
      w = b * 0.7,
      q =
        kern >= 0.55
          ? (() => {
              const a = z() * 6.2832,
                x = Math.cos(a),
                y = Math.sin(a);
              return [
                x * Math.cos(w) + 0.06 * u[0],
                y * Math.sin(b * 1.3) * 0.8 + x * Math.sin(w) * 0.35 + 0.06 * u[1],
                y * Math.cos(b * 1.3) + 0.06 * u[2],
              ];
            })()
          : u,
      t = [-q[2], 0.25 * Math.sin(b), q[0]];
    return [
      q.map((x) => x * r),
      kern < 0.1 ? 1 : 0,
      u,
      0,
      t.map((x) => x * r * (kern < 0.55 ? 0.9 : 0.75)),
      kern < 0.1 ? 0.22 : kern < 0.55 ? 0.085 : 0.2 * Math.pow(1.1 - r, 3) + 0.03,
    ];
  });
  const FLIEGEN = 220,
    schwarm = rechne('schwarm', (i, n, z) => {
      const f = i % FLIEGEN,
        k = wuerfler(f * 13 + 5),
        m = kugelpunkt(k).map((x, c) => x * [1.3, 0.7, 1.3][c] * Math.cbrt(0.12 + k() * 0.88)),
        u = kugelpunkt(z),
        was = (i / FLIEGEN) | 0,
        spur = was < 1 ? 0 : z() < 0.25 ? 0 : Math.pow(z(), 1.3),
        r = was < 1 ? 0 : spur ? 0.003 + 0.012 * spur * z() : 0.01 * Math.pow(z(), 1.5);
      return [
        m,
        spur,
        u,
        4,
        u.map((x) => x * r),
        was < 1 ? 1 : spur ? 0.075 * Math.pow(1 - spur, 1.5) + 0.006 : 0.1,
        Math.floor(k() * 255),
      ];
    });
  // a small galaxy: a warm heart, two arms that wind outwards, loose stars between them and a few round clusters above and below. Every spark travels along its own circle.
  const galaxie = rechne('galaxie', (i, n, z) => {
    const was = z(),
      g = () => (z() + z() + z() - 1.5) / 1.5;
    if (i < 90) {
      const r = 0.05 + 0.5 * z(),
        a = (z() < 0.5 ? 0 : Math.PI) + 2.5 * Math.log(r / 0.05);
      return [[Math.cos(a) * r, g() * 0.02, Math.sin(a) * r], Math.min(0.48, r * 0.8), [0, 1, 0], 3, [0, 0, 0], 0.3 * (1 - r)];
    }
    if (was < 0.2) {
      const u = kugelpunkt(z),
        r = 0.11 * Math.pow(z(), 1.6);
      return [[u[0] * r, u[1] * r * 0.7, u[2] * r], 0.02, u, 0, [-u[2] * r * 0.8, 0, u[0] * r * 0.8], 0.11];
    }
    if (was < 0.23) {
      const k = wuerfler((i % 14) * 31 + 7),
        m = kugelpunkt(k),
        R = 0.3 + 0.3 * k(),
        u = kugelpunkt(z),
        r = 0.016 * Math.pow(z(), 2);
      return [[m[0] * R + u[0] * r, m[1] * R * 0.6 + u[1] * r, m[2] * R + u[2] * r], 0.05, u, 0, u.map((x) => x * 0.01), 0.25];
    }
    const arm = was < 0.74,
      r = arm ? 0.07 + 0.6 * Math.pow(z(), 0.85) : 0.08 + 0.62 * Math.sqrt(z()),
      a = arm ? (z() < 0.5 ? 0 : Math.PI) + 2.5 * Math.log(r / 0.05) + g() * (0.75 - 0.35 * r) * (z() < 0.5 ? 0.35 : 1) : z() * 6.2832,
      c = Math.cos(a),
      s = Math.sin(a),
      knoten = arm && z() < 0.04,
      l = r * (arm ? 0.3 : 0.55);
    return [
      [c * r, g() * (0.028 - 0.02 * r), s * r],
      Math.min(0.48, 0.06 + r * 0.62),
      [c, 0, s],
      0,
      [-s * l, 0, c * l],
      knoten ? 0.9 : (arm ? 0.19 : 0.12) * (1.15 - r),
    ];
  });
  const [loewe, rabe] = await Promise.all(['loewe', 'rabe'].map(lade));
  return { orb, loewe, rabe, galaxie, schwarm };
}
export function baueFunkenkoerper(szene, gestalten) {
  const n = mobil ? ZAHL / 4 : ZAHL,
    g = new THREE.BufferGeometry(),
    z = wuerfler(3),
    wurf = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) wurf.set([z(), z(), i / n, z()], i * 4);
  // the files hold the sparks body part by body part. Dealt out in big even strides, any first share of them still is the whole figure, only thinner: saving sparks never takes away a head
  let schritt = Math.round(n * 0.618034);
  const ggt = (a, b) => (b ? ggt(b, a % b) : a);
  while (ggt(schritt, n) > 1) schritt++;
  const mische = (a) => {
    const alt = a.slice();
    for (let i = 0, j = 0; i < n; i++, j = (j + schritt) % n) for (let c = 0; c < 4; c++) a[i * 4 + c] = alt[j * 4 + c];
  };
  mische(wurf);
  for (const s of Object.values(gestalten)) for (const k of ['ort', 'norm', 'weg', 'idx', 'gew']) mische(s.d[k]);
  g.setAttribute('wurf', new THREE.BufferAttribute(wurf, 4));
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  for (const s of Object.values(gestalten))
    s.attr = {
      Ort: new THREE.BufferAttribute(s.d.ort, 4),
      Norm: new THREE.BufferAttribute(s.d.norm, 4, true),
      Weg: new THREE.BufferAttribute(s.d.weg, 4, true),
      Idx: new THREE.BufferAttribute(s.d.idx, 4),
      Gew: new THREE.BufferAttribute(s.d.gew, 4, true),
    };
  const setze = (seite, s) => {
      for (const [k, a] of Object.entries(s.attr)) g.setAttribute(seite + k, a);
    },
    daten = new Float32Array(KNOCHEN * 3 * 2 * 4),
    bild = new THREE.DataTexture(daten, KNOCHEN * 3, 2, THREE.RGBAFormat, THREE.FloatType);
  bild.needsUpdate = true;
  const farbe = () => new THREE.Color(),
    u = {
      ...geteilt,
      knochen: { value: bild },
      wurzelA: { value: new THREE.Matrix4() },
      wurzelB: { value: new THREE.Matrix4() },
      artA: { value: new THREE.Vector4() },
      artB: { value: new THREE.Vector4() },
      saumA: { value: new THREE.Vector4() },
      saumB: { value: new THREE.Vector4() },
      fA1: { value: farbe() },
      fA2: { value: farbe() },
      fB1: { value: farbe() },
      fB2: { value: farbe() },
      gast: { value: new V() },
      mitte: { value: new V() },
      kraftA: { value: 1 },
      kraftB: { value: 1 },
      wandel: { value: 0 },
      unten: { value: 0 },
      rede: { value: 0 },
      redeL: { value: 0 },
      hoert: { value: 0 },
      denkt: { value: 0 },
      frech: { value: 1 },
      locker: { value: 1 },
      mass: { value: 1 },
      lid: { value: 0 },
      hand: { value: [new THREE.Vector4(0, -99, 0, 0), new THREE.Vector4(0, -99, 0, 0)] },
    };
  const stoff = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: u,
    vertexShader: VERTEX,
    fragmentShader: `varying vec4 f; varying float weich; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; float k=weich>.5?pow(1.-d*4.,2.):exp(-d*22.)*.75+exp(-d*110.)*.9; gl_FragColor=vec4(f.rgb*k,1.); ${AUSGABE} }`,
  });
  const punkte = new THREE.Points(g, stoff);
  punkte.frustumCulled = false;
  punkte.renderOrder = 6;
  punkte.raycast = () => {};
  szene.add(punkte);
  const bild2 = new THREE.Points(g, wieStoff(stoff, { unten: { value: 1 } }));
  bild2.material.depthTest = false;
  bild2.frustumCulled = false;
  bild2.renderOrder = -10;
  bild2.raycast = () => {};
  if (!mobil) szene.add(bild2); // its image in the still water
  const leer = new THREE.BufferGeometry(),
    nebel = ['A', 'B'].map((X, i) => {
      const u2 = {
        ...geteilt,
        knochen: u.knochen,
        mass: u.mass,
        wurzel: u['wurzel' + X],
        f1: u['f' + X + '1'],
        f2: u['f' + X + '2'],
        mitte: u.mitte,
        rede: u.rede,
        hoert: u.hoert,
        denkt: u.denkt,
        locker: u.locker,
        da: { value: 1 },
        saum: { value: 0 },
      };
      const [o, kern] = [false, true].map((kern) => {
        const o = new THREE.Mesh(leer, nebelStoff(u2, i, kern));
        o.frustumCulled = false;
        o.renderOrder = kern ? 4.9 : 5;
        o.raycast = () => {};
        o.visible = false;
        szene.add(o);
        return o;
      });
      o.kern = kern;
      o.werte = u2;
      return o;
    });
  const m = new THREE.Matrix4(),
    inv = new THREE.Matrix4();
  let a = gestalten.orb,
    b = null;
  const schreibe = (s, reihe) => {
    s.gruppe.updateMatrixWorld(true);
    inv.copy(s.gruppe.matrixWorld).invert();
    s.namen.forEach((name, i) => {
      m.multiplyMatrices(inv, s.k[name].matrixWorld);
      const e = m.elements,
        r = s.ruhe[name],
        o = (reihe * KNOCHEN * 3 + i * 3) * 4;
      for (let c = 0; c < 3; c++) {
        daten[o + c * 4] = e[c];
        daten[o + c * 4 + 1] = e[4 + c];
        daten[o + c * 4 + 2] = e[8 + c];
        daten[o + c * 4 + 3] = e[12 + c] - e[c] * r.x - e[4 + c] * r.y - e[8 + c] * r.z;
      }
    });
  };
  const kleide = (seite, s) => {
    setze(seite, s);
    const X = seite.toUpperCase(),
      o = nebel[X === 'A' ? 0 : 1];
    o.geometry = o.kern.geometry = s.nebel ?? leer;
    o.visible = o.kern.visible = !!s.nebel;
    u['f' + X + '1'].value.set(FARBEN[s.name][0]);
    u['f' + X + '2'].value.set(FARBEN[s.name][1]);
    u['art' + X].value.set(...ART[s.name]);
    u['kraft' + X].value = STAERKE[s.name];
  };
  kleide('a', a);
  kleide('b', a);
  const _p = new V(),
    _w = new V(),
    _q = new THREE.Quaternion();
  let uhr = 0;
  // the hair of a shape is pulled along by a soft spring: it lags while the body goes, swings on when it stops
  const _m3 = new THREE.Matrix3(),
    wehe = (s, ziel, dt) => {
      const [weit, zieht, mehr, bein] = SAUM[s.name];
      ziel.x = weit;
      if (!bein) {
        ziel.set(weit, 0, 0, 0);
        if (s.zug) {
          _w.copy(s.zug).applyMatrix3(_m3.setFromMatrix4(s.gruppe.matrixWorld).invert());
          ziel.y = _w.x;
          ziel.z = _w.y;
          ziel.w = _w.z;
        }
        return;
      }
      const w = (s.weht ??= { ort: new V(NaN), v: new V(), x: new V(), dx: new V() });
      s.k[bein].getWorldPosition(_p);
      if (!(w.ort.distanceTo(_p) < 1.5)) {
        w.ort.copy(_p);
        w.x.set(0, 0, 0);
        w.dx.set(0, 0, 0);
      }
      if (dt > 0) {
        _w.subVectors(_p, w.ort).multiplyScalar(-zieht / dt);
        w.ort.copy(_p);
        if (_w.length() > mehr) _w.setLength(mehr);
        const k = 5.5,
          n = 1 + 2 * 0.38 * k * dt + k * k * dt * dt;
        w.dx.addScaledVector(_w.sub(w.x), k * k * dt).divideScalar(n);
        w.x.addScaledVector(w.dx, dt);
      }
      _w.copy(w.x).applyQuaternion(s.gruppe.getWorldQuaternion(_q).invert()).divideScalar(s.gruppe.scale.x);
      ziel.y = _w.x;
      ziel.z = _w.y;
      ziel.w = _w.z;
    };
  return {
    u,
    punkte,
    get von() {
      return a;
    },
    get zu() {
      return b;
    },
    beginne(s) {
      b = s;
      kleide('b', s);
      u.wandel.value = 1e-4;
    },
    fertig() {
      a = b;
      b = null;
      kleide('a', a);
      u.wandel.value = 0;
    },
    zeichne() {
      const mehr = Math.sqrt(n / Math.max(1, Math.min(n, g.drawRange.count)));
      u.kraftA.value = STAERKE[a.name] * mehr;
      if (b) u.kraftB.value = STAERKE[b.name] * mehr;
      /* fewer sparks shine a little brighter */ const w = u.wandel.value,
        zu = (x) => Math.max(0, Math.min(1, x));
      nebel[0].werte.da.value = 1 - zu(w / 0.35);
      nebel[0].visible = nebel[0].kern.visible = !!a.nebel && w < 0.35;
      nebel[1].werte.da.value = zu((w - 0.6) / 0.4);
      nebel[1].visible = nebel[1].kern.visible = !!b?.nebel && w > 0.6;
      const dt = Math.min(0.05, Math.max(0, geteilt.zeit.value - uhr));
      uhr = geteilt.zeit.value;
      u.redeL.value += (Math.min(1, u.rede.value * 1.6) - u.redeL.value) * (1 - Math.exp(-dt * 1.8));
      schreibe(a, 0);
      wehe(a, u.saumA.value, dt);
      if (b) {
        b.gruppe.updateMatrixWorld(true);
        wehe(b, u.saumB.value, dt);
      }
      u.wurzelA.value.copy(a.gruppe.matrixWorld);
      if (a.kleiner) u.wurzelA.value.premultiply(a.kleiner);
      /* drawn smaller round its feet, see Rabe.bild */ if (b) {
        schreibe(b, 1);
        u.wurzelB.value.copy(b.gruppe.matrixWorld);
      }
      bild.needsUpdate = true;
    },
  };
}
