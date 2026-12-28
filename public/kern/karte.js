// The concept map in the room. Every thought is a small being of sparks: far away a light, nearer a name, close by its content. The strands between them are ropes of sparks, thick where much hangs on them.
// It is a journey, not a chart: only what the visitor turns to moves at full pace, everything else has a slow clock of its own and rests.
// What it shows comes entirely from `nimm(karte)` (see konzept.mjs); nothing here is invented. Where a point stands never changes by itself.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, mobil, wuerfler, wieStoff, AUSGABE } from './luft.js';
import { T } from './sprache.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  weich = (x) => {
    x = klemm(x);
    return x * x * (3 - 2 * x);
  };
const N = 192,
  M = 448,
  SP = mobil ? 80 : 300,
  SW = mobil ? 90 : 360,
  SJ = mobil ? 2400 : 13000,
  FORM = { kern: 0, thema: 1, idee: 2, frage: 3, entscheidung: 4, huerde: 5 },
  PLATZ = 4,
  WIE = { teil: 0, braucht: 1, passt: 2, widerspricht: 3 };
// Orange means the same as everywhere in the room: this needs the visitor (an open question, a point that has become doubtful). Blue and green stay free for work that runs or is finished.
const TOENE = ['#ffd978', '#3fdcdc', '#ff7fc0', '#ab80ff', '#cdf56a', '#bfe0ff', '#ea70ff', '#ffe6c2', '#dcb48a'],
  ROT = '#ff4d3a',
  WARN = '#ff9a1f',
  GRAD = Math.PI / 180;
const HOLE = `uniform highp sampler2D tp,tw; vec4 P(int i,int r){ return texelFetch(tp,ivec2(i,r),0); } vec4 W(int i,int r){ return texelFetch(tw,ivec2(i,r),0); }
vec3 strom(vec3 q,float t){ return vec3(sin(q.z+t)+cos(q.y*1.3-t*.7),sin(q.x*1.2+t*.8)+cos(q.z*.9+t*.5),sin(q.y+t*.6)+cos(q.x*1.1-t*.9)); }`;
const LICHT = `varying vec4 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; float r=1.-4.*d; gl_FragColor=vec4(f.rgb*mix(exp(-d*22.)*.7*r+exp(-d*110.),r*r*r*.5+exp(-d*60.)*.12,f.a),1.); ${AUSGABE} }`;
const ENDE = `if(unten>.5){ X.y=-X.y; h*=.30; } vec4 e=viewMatrix*vec4(X,1.); gl_Position=projectionMatrix*e; gr=max(gr,-e.z*fern); float px=gr*projectionMatrix[1][1]*pix/max(-e.z,.05); gl_PointSize=clamp(px,1.3,grenze); f=vec4(c*h*da*min(1.,px*px/1.7)*smoothstep(.06,.30,-e.z),f.a); if(max(f.r,max(f.g,f.b))<.003) gl_Position=vec4(0.,0.,9.,1.);`;

export function baueKarte(szene, klang = null, { adresse = './konzept', quelle = null, flug = null } = {}) {
  const z = wuerfler(41),
    tafel = (n, h) => {
      const t = new THREE.DataTexture(new Float32Array(n * h * 4), n, h, THREE.RGBAFormat, THREE.FloatType);
      t.needsUpdate = true;
      return t;
    },
    tp = tafel(N, 6),
    tw = tafel(M, 4),
    dp = tp.image.data,
    dw = tw.image.data;
  const u = {
    ...geteilt,
    tp: { value: tp },
    tw: { value: tw },
    uhr: { value: 0 },
    da: { value: 0 },
    unten: { value: 0 },
    grenze: { value: mobil ? 90 : 230 },
    rede: { value: 0 },
    wen: { value: 0 },
    juwel: { value: 0 },
    rn: { value: 0.16 },
    dreh: { value: 0 },
    torO: { value: new V() },
    torK: { value: 0 },
    torF: { value: 0 },
    fZ: { value: Array.from({ length: PLATZ }, () => new THREE.Vector4()) },
    fF: { value: Array.from({ length: PLATZ }, () => new THREE.Vector4()) },
    fV: { value: new V() },
  };
  const punkteGeo = (n, s, rolle) => {
    const g = new THREE.BufferGeometry(),
      a = new Float32Array(n * s * 4),
      b = new Float32Array(n * s * 2);
    for (let i = 0; i < n; i++)
      for (let k = 0; k < s; k++) {
        const j = i * s + k;
        a.set([i, rolle(k, s), z(), z()], j * 4);
        b.set([z(), z()], j * 2);
      }
    g.setAttribute('wer', new THREE.BufferAttribute(a, 4));
    g.setAttribute('wurf', new THREE.BufferAttribute(b, 2));
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * s * 3), 3));
    g.setDrawRange(0, 0);
    return g;
  };
  const stoff = (vor, extra) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      uniforms: u,
      fragmentShader: LICHT,
      vertexShader: `attribute vec4 wer; attribute vec2 wurf; uniform float pix,uhr,da,unten,grenze,rede; varying vec4 f; ${HOLE} ${extra ?? ''} void main(){ int i=int(wer.x+.5); vec3 X=vec3(0.),c=vec3(1.); float h=0.,gr=.004,fern=0.; f=vec4(0.); ${vor} ${ENDE} }`,
    });
  // --- the points. rows: 0 place, size · 1 colour, form · 2 birth, nearness, brightness, there · 3 where it comes from, suggestion · 4 worked out, checking (1 waits, 2 doubtful), impulse, talked about now
  const gP = punkteGeo(N, SP, (k) => (k === 0 ? 0 : k < 4 ? 1 : 2 + (k - 4) / (SP - 4))),
    mP = stoff(/* glsl */ `
    float uhr=P(i,5).x; vec4 o=P(i,0),k=P(i,1),s=P(i,2),q=P(i,3),l=P(i,4); float R=o.w, form=k.w, aus=l.x, nah=s.y; c=k.rgb; if(s.w<.004){ gl_Position=vec4(0.,0.,9.,1.); return; } bool kern=form<.5,thema=form>.5&&form<1.5,frage=form>2.5&&form<3.5,fest=form>3.5&&form<4.5,huerde=form>4.5; float zweifel=smoothstep(1.,2.,l.y), pruefe=l.y*(1.-zweifel); float klar=clamp(aus*(1.-.5*zweifel)*(1.-.6*q.w),0.,1.);
    float weg=-(viewMatrix*vec4(o.xyz,1.)).z; vec3 zumAuge=normalize(${'(-(viewMatrix[3].xyz*mat3(viewMatrix)))'}-o.xyz), rechts=normalize(cross(vec3(0.,1.,.001),zumAuge)), hoch=cross(zumAuge,rechts); float puls=.5+.5*sin(uhr*(1.1+fract(o.x*7.3))+o.y*5.);
    if(wer.y<.5){ gr=R*(1.7+1.5*klar+.2*puls+1.6*l.z+.6*l.w*puls)*(frage?1.2:1.); h=(frage?.07:.10+.50*klar)*(1.-.60*nah)+.32*l.z+.15*l.w*puls; c=mix(c,vec3(1.,.97,.92),.10+.25*klar); f.a=frage?1.:.55; c=mix(c,vec3(1.,.36,.03),zweifel*.9); h=max(h,.30*zweifel)*(1.-zweifel*.55*step(.5,fract(sin(floor(uhr*7.)*12.99+o.x)*437.5))); f.a=max(f.a,zweifel*.8); float g=gr*projectionMatrix[1][1]*pix/max(weg,.05)/(pix*.16); h/=1.+g*g; }
    else if(wer.y<1.5){ float w=wer.z*6.283+uhr*.05*(wer.w-.5); X=(rechts*cos(w)+hoch*sin(w))*R*(.5+.9*wer.w)*(1.2-.5*klar); gr=R*(thema||kern?9.:7.5)*(1.15-.35*klar); h=(thema||kern?.055:.075)*(1.35-.75*klar)*(1.-.55*nah); f.a=1.; c=mix(c,vec3(1.,.40,.05),zweifel*.85); h*=1.+zweifel*1.6; float g=gr*projectionMatrix[1][1]*pix/max(weg,.05)/(pix*.42); h/=1.+g*g; if(unten>.5) h=0.; }
    else { float y=2.*wer.z-1., w=wer.w*6.28318, r1=wurf.x, r2=wurf.y; vec3 d=vec3(cos(w)*sqrt(1.-y*y),y,sin(w)*sqrt(1.-y*y)); float rr; vec3 S=strom(d*2.6+r1*5.,uhr*(.45+.3*r2)+o.x*3.);
      // loose mist where little is said yet, a gathered clear shape where it is worked out
      float lose=mix(.55+1.75*sqrt(r1),.42+.62*r1,klar); h=mix(.55,1.25,klar)*(.35+.65*r2); gr=mix(.0062,.0050,klar)*(.8+1.1*pow(r2,5.)); fern=.0021*(.75+1.3*pow(r2,6.));
      if(kern){ rr=.7+.5*r1; float a=w+uhr*(.25+.3*r1); X=(rechts*cos(a)+hoch*sin(a)*.96+zumAuge*y*.4)*rr; h=.55+.6*r2; }
      else if(thema){ float arm=floor(r1*3.)*2.0944, t=r2, a=arm+t*3.4+uhr*.10+(wer.z-.5)*mix(1.9,.55,klar); rr=mix(.35,1.55,t)*mix(1.25,1.,klar); float perlen=P(i,5).w; vec3 A=normalize(rechts+zumAuge*.25), B=normalize(hoch*.72+zumAuge*.55); X=(A*cos(a)+B*sin(a))*rr+cross(A,B)*(wer.w-.5)*.35*(1.-.5*t); h=(1.25-.7*t)*mix(.5,1.,klar)*(1.+.7*P(i,5).z); lose=1.; if(perlen>.5&&r2>.88){ float n=floor(r1*perlen), b=n/perlen*6.28318-uhr*.12; X=(A*cos(b)+B*sin(b))*1.75+d*.09; h=2.6; gr=.0075; c=mix(vec3(.30,1.,.62),vec3(1.),.35); } }
      else if(frage){ rr=1.05+.12*sin(uhr*2.+w*2.)+.10*r1; X=d*rr; h=.42+.5*r2; float lauf=fract(r1+uhr*.16); if(r2>.86){ float a=lauf*6.283; X=(rechts*cos(a)+hoch*sin(a))*1.5; h=2.0; gr=.0085; } }
      else if(fest){ X=d*(.35+.4*r1); if(r1>.45){ int ax=int(floor(r2*3.)); vec3 A=ax==0?hoch:ax==1?rechts:zumAuge; float t=(wer.w-.5)*2.; X=A*t*2.1+d*.10*(1.-abs(t)); h=1.3*(1.-abs(t)*.8); } }
      else if(huerde){ vec3 zacke=normalize(floor(d*2.2+.5)+.001); float t=fract(r1+uhr*(.10+.2*r2)); X=mix(d,zacke,.8)*(.5+1.7*t); h=1.2*(1.-t); c=mix(vec3(1.,.13,.07),c,.18*r2); }
      else X=d*lose;
      X=X*R+S*R*mix(.26,.06,klar)*(fest?.35:1.);
      if(pruefe>.01){ float band=dot(X/R,hoch)*.5+.5-fract(uhr*.45+o.x)*1.8+.4; h+=pruefe*1.1*exp(-band*band*26.); }
      c=mix(c,vec3(1.,.55,.16),zweifel*.7); if(zweifel>.01&&r2>.30&&r2<.86){ float t=fract(uhr*(.16+.2*r1)+r2*7.); X=mix(X,d*R*(1.+2.6*t)+vec3(0.,-.35*t*t*R*4.,0.),zweifel); h=mix(h,2.2*(1.-t)*step(.3,fract(uhr*3.+r1*9.)),zweifel); gr*=1.+.6*zweifel; c=mix(c,vec3(1.,.38,.04),zweifel*.9); }
      X*=1.+l.z*.5*r1; h*=(.8+.2*sin(uhr*(2.+4.*r2)+r1*50.))*(1.-.55*q.w*step(.4,r2)); h+=l.z*.8*r2; h+=l.w*.35*puls; if(r1>.35+.65*clamp(R*9.,0.,1.)) h=0.; h*=1.-.92*P(i,5).y; }
    X+=o.xyz; h*=s.z*s.w*(1.-.45*q.w);
    // being born: out of the AI's own light, in a curve, spark after spark
    if(s.x<1.){ float t=clamp(s.x*1.7-.7*wurf.x,0.,1.),g=t*t*(3.-2.*t); vec3 a=q.xyz, w=strom(vec3(wer.z,wer.w,wurf.y)*7.,uhr*.5)*.11; vec3 B=mix(a,X,g)+w*sin(g*3.1416)*1.5+vec3(0.,.35,0.)*sin(g*3.1416)*length(X-a)*.3; X=B; h=(wer.y<1.5?h*smoothstep(.72,1.,s.x)*(1.+2.*(1.-smoothstep(.85,1.,s.x))):mix(1.1,h,smoothstep(.6,1.,t))*smoothstep(0.,.05,t)*s.w); }`);
  // --- the strands. rows: 0 from, to, kind, thickness · 1 colour, brightness · 2 grown, impulse (-1 none), direction of the impulse, seed
  const gW = punkteGeo(M, SW, (k, s) => k / s),
    mW = stoff(/* glsl */ `
    float uhr=W(i,3).x; vec4 a=W(i,0),k=W(i,1),l=W(i,2); if(k.w<.004){ gl_Position=vec4(0.,0.,9.,1.); return; } vec4 A=P(int(a.x+.5),0),B=P(int(a.y+.5),0); vec3 D=B.xyz-A.xyz; float L=max(length(D),.001); D/=L; float dick=a.w, art=a.z; bool br=art>.5&&art<1.5,pa=art>1.5&&art<2.5,wi=art>2.5; c=k.rgb;
    float t=wer.y, r1=wer.z, r2=wer.w; if(br) t=fract(t-uhr*(.07+.05*r1)/max(.6,L)); else if(wi){ float hin=step(.5,r1); t=fract(t+uhr*(.10+.08*r2)/max(.6,L)); t=hin>.5?t*.5:1.-t*.5; } else t=fract(t+uhr*.012*(r1-.3));
    if(wurf.x>.22+.78*dick||t>l.x) { gl_Position=vec4(0.,0.,9.,1.); return; }
    vec3 q=normalize(cross(D,vec3(.05,1.,.02))), n=cross(q,D); float bogen=art<.5?.05:.20; vec3 C=(A.xyz+B.xyz)*.5+(vec3(0.,1.,0.)*.8+q*(l.w-.5)*1.2)*L*bogen; vec3 a1=A.xyz+D*A.w*.7,b1=B.xyz-D*B.w*.7; X=mix(mix(a1,C,t),mix(C,b1,t),t);
    // a rope: three threads wound round each other, breathing, thick where much hangs on it
    float faden=floor(r1*3.), w=faden*2.0944+t*L*7.+uhr*(.5+.2*faden)+l.w*9., bauch=pow(sin(t*3.1416),.6), dicke=(.004+.050*dick*dick+.008*dick)*bauch*(1.+.35*sin(uhr*1.3+t*9.+l.w*6.)); vec3 s=strom(vec3(t*L*5.,r1*4.,l.w*7.),uhr*.6);
    X+=(q*cos(w)+n*sin(w))*dicke+s*dicke*.35+(r2>.90?s*(.02+.05*dick):vec3(0.)); h=(.35+1.05*dick)*(.35+.65*r2)*(r2>.90?.5:1.); gr=.0050+.0038*dick+.006*pow(r2,8.); fern=.0018+.0015*dick+.0018*pow(r2,8.); if(r2<.10){ gr=.030+.075*dick; fern=0.; h=.030+.060*dick; f.a=1.; X-=(q*cos(w)+n*sin(w))*dicke*.7; float g=gr*projectionMatrix[1][1]/max(-(viewMatrix*vec4(X,1.)).z,.05)/.075; h/=1.+g*g; }
    if(br){ float x=fract(t*max(1.,L*1.1)+uhr*.24+l.w); h*=.40+2.2*exp(-pow((x-.5)*7.,2.)); gr*=1.+.5*exp(-pow((x-.5)*7.,2.)); c=mix(c,vec3(1.),.25*exp(-pow((x-.5)*7.,2.))); }
    if(pa) h*=.75*step(.35,fract(t*L*3.5));
    if(wi){ float m=abs(t-.5)*2.; h*=.7+1.8*exp(-m*m*18.); X+=s*.05*exp(-m*m*22.)*(1.+sin(uhr*13.+r2*40.)); h*=mix(1.,step(.4,fract(sin(floor(uhr*11.)+r1*91.)*437.)),exp(-m*m*22.)); }
    if(l.y>=0.){ float x=(l.z>0.?t:1.-t)-l.y; float g=exp(-x*x*L*L*34.); bool dunst=r2<.10; h+=(dunst?.07:2.4)*g; gr*=1.+(dunst?.2:.9)*g; c=mix(c,vec3(1.,.90,.72),.55*g); X+=s*.02*g; }
    h*=k.w*smoothstep(l.x,l.x-.06,t)*(1.+rede*.4*sin(t*20.-uhr*6.));  h*=.85+.15*sin(uhr*5.+r2*40.);`);
  // --- the being itself, seen from close by: only one at a time, and for that one every spark is spent. It stands still in the room, so that one can walk round it.
  // An idea is a bundle of rings that never cross; every step of working it out closes one more shell. A subject is a galaxy, a question an open spiral around nothing, a decision a crystal, a hurdle a crown of thorns.
  const gJ = new THREE.BufferGeometry();
  {
    const a = new Float32Array(SJ * 4),
      b = new Float32Array(SJ * 2);
    for (let i = 0; i < a.length; i++) a[i] = z();
    for (let i = 0; i < b.length; i++) b[i] = z();
    gJ.setAttribute('wer', new THREE.BufferAttribute(a, 4));
    gJ.setAttribute('wurf', new THREE.BufferAttribute(b, 2));
    gJ.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SJ * 3), 3));
  }
  const mJ = stoff(
    /* glsl */ `
    float uhr=P(wen,5).x; vec4 o=P(wen,0),k=P(wen,1),s=P(wen,2),q=P(wen,3),l=P(wen,4); float form=k.w, r1=wer.x, r2=wer.y, r3=wer.z, r4=wer.w, zweifel=smoothstep(1.,2.,l.y), pruefe=l.y*(1.-zweifel), klar=clamp(l.x*(1.-.4*zweifel)*(1.-.4*q.w),0.,1.), offen=1.-klar;
    if(juwel<.01){ gl_Position=vec4(0.,0.,9.,1.); return; } c=k.rgb; vec3 L; float w=r1*6.28318; vec3 d=vec3(cos(w)*sqrt(1.-(2.*r2-1.)*(2.*r2-1.)),2.*r2-1.,sin(w)*sqrt(1.-(2.*r2-1.)*(2.*r2-1.))); vec3 st=strom(d*2.2+r3*4.,uhr*.5); float funkel=pow(wurf.x,14.); h=.5;
    if(form>.5&&form<1.5||form<.5&&r4<.45){ float arm=floor(r1*3.)*2.0944, t=pow(r2,.75), rr=.10+1.25*t, a=arm+3.9*t-uhr*(.16-.07*t)+(r3-.5)*(.45+1.1*offen)*(1.-.4*t), dick=(.05+.20*exp(-t*7.))*(wurf.y-.5)*2.; bool staub=wurf.x<.30; if(staub) a=w-uhr*.05; L=vec3(cos(a)*rr,dick,sin(a)*rr); h=(staub?.16:.62)*(1.15-.75*t); c=mix(mix(vec3(1.,.90,.74),c,smoothstep(.0,.42,t)),c*vec3(.75,.7,1.25),smoothstep(.55,1.,t)*.6); float perlen=P(wen,5).w; h*=1.+.6*P(wen,5).z; if(perlen>.5&&r4>.93){ float n=floor(r1*perlen), b=n/perlen*6.28318-uhr*.12; L=vec3(cos(b)*1.42,.0,sin(b)*1.42)+d*.055*sqrt(r3); h=1.25; c=vec3(.10,1.,.42); } }
    else if(form<.5){ L=d*(.42+.05*st.x)+st*.03; h=.55; c=mix(c,vec3(1.,.72,.38),.5*r3); }
    else if(form<2.5){ float schale=floor(r3*3.), zu=clamp(klar*3.2-schale+.35,.22,1.), e=.36+.17*schale, faeden=5.+schale*2., nr=floor(r2*faeden), f0=nr/faeden*6.28318+(wurf.y-.5)*.035, y=w+nr*2.4+uhr*(.10+.03*schale); vec4 S=vec4(cos(e)*cos(y+f0),cos(e)*sin(y+f0),sin(e)*cos(y),sin(e)*sin(y)); L=S.xzy/(1.-S.w)*.72; bool lose=r1>zu; float spitze=lose?0.:exp(-(zu-r1)*28.)*step(zu,.99); L+=st*(lose?.10:.007); h=lose?.10:.60-.08*schale; float puls=fract(r1*1.-uhr*.11+nr*.37); h*=lose?1.:.75+1.1*exp(-puls*9.); h+=spitze*1.1; c=mix(mix(c,vec3(1.,.95,.86),.50),c,schale*.5); }
    else if(form<3.5){ float y=2.*r1-1., a=y*8.5+floor(r2*2.)*3.14159+uhr*.35, ra=sqrt(max(0.,1.-y*y)); L=vec3(cos(a)*ra,y,sin(a)*ra)*(1.+.05*sin(uhr*.9+y*5.)); L+=st*(r3>.72?.10:.018); float lauf=fract(r1-uhr*.07); h=(r3>.72?.16:.42)+1.3*exp(-pow((lauf-.5)*13.,2.)); }
    else if(form<4.5){ float u1=(r1-.5)*3.14159, v=r2*6.28318; if(r3<.62){ float kante=floor(r2*12.), t=r1; vec3 A=vec3(1.,0.,0.),B=vec3(0.,1.,0.); if(kante>7.5) B=vec3(0.,0.,1.); else if(kante>3.5){ A=vec3(0.,1.,0.); B=vec3(0.,0.,1.); } float m=mod(kante,4.); A*=m<1.5?1.:-1.; B*=mod(m,2.)<.5?1.:-1.; float a=t*1.5708; L=(A*pow(cos(a),3.)+B*pow(sin(a),3.))*1.35; L+=(wurf.xyy-.5)*.03+st*.006; h=.75; } else { vec3 a=vec3(cos(u1)*cos(v),sin(u1),cos(u1)*sin(v)); L=a*a*a*1.35+st*.012; h=.34; } c=mix(c,vec3(1.,.97,.90),.45*exp(-dot(L,L)*3.)); }
    else { float n=floor(r1*22.), y=1.-2.*(n+.5)/22., a=n*2.39996; vec3 D=vec3(cos(a)*sqrt(1.-y*y),y,sin(a)*sqrt(1.-y*y)); float t=r2, lang=.85+.5*fract(n*.618)+.08*sin(uhr*1.7+n); L=D*(.28+lang*t)+(d*.20+.0)*(1.-t)*(1.-t)+st*.014; h=.7*(1.-t*.6)*(.7+.6*sin(uhr*2.2-t*5.+n)); c=mix(vec3(1.,.58,.30),mix(vec3(1.,.11,.06),c,.15),smoothstep(0.,.55,t)); }
    float ca=cos(dreh+uhr*.09),sa=sin(dreh+uhr*.09), kipp=form<1.5?.72:form<2.5?1.02:.22, cb=cos(kipp),sb=sin(kipp); if(form>.5&&form<1.5||form<.5){ ca=cos(dreh); sa=sin(dreh); } else { L=vec3(L.x*ca+L.z*sa,L.y,-L.x*sa+L.z*ca); ca=cos(dreh); sa=sin(dreh); } L=vec3(L.x,L.y*cb-L.z*sb,L.y*sb+L.z*cb); X=vec3(L.x*ca+L.z*sa,L.y,-L.x*sa+L.z*ca)*rn;
    if(pruefe>.01){ float band=X.y/rn*.5+.5-fract(uhr*.3)*1.8+.4; h+=pruefe*1.3*exp(-band*band*40.); }
    if(zweifel>.01){ c=mix(c,vec3(1.,.42,.06),zweifel*.75); if(r4>.62){ float t=fract(uhr*(.10+.12*r3)+r2*7.); X+=zweifel*(X*1.1*t+vec3(0.,-1.5*t*t*rn,0.)); h*=mix(1.,1.7*(1.-t),zweifel); } }
    // it unfolds out of the light it was from afar, spark after spark
    float auf=clamp(juwel*1.7-.7*r4,0.,1.); auf=auf*auf*(3.-2.*auf); X=X*mix(.25,1.,auf)+st*rn*.5*auf*(1.-auf)+X*l.z*.25*r3; h*=auf*(1.+l.z); gr=(.0016+.0014*r3+.0050*funkel)*(.6+.4*rn/.16); h=h*.62*(.75+.25*sin(uhr*(1.5+4.*r4)+r3*50.))+funkel*.9*auf; fern=.0011; X+=o.xyz; h*=s.w;`,
    'uniform int wen; uniform float juwel,rn,dreh;',
  );
  // --- the gate to the workshop: a ring of light that only opens while the visitor holds an idea in his hand. It closes round what he holds into it (torF).
  const gT = punkteGeo(1, 1800, (k, s) => k / s),
    mT = stoff(
      /* glsl */ `
    if(torK<.01){ gl_Position=vec4(0.,0.,9.,1.); return; } vec3 zumAuge=normalize(-(viewMatrix[3].xyz*mat3(viewMatrix))-torO), rechts=normalize(cross(vec3(0.,1.,.001),zumAuge)), hoch=cross(zumAuge,rechts); float w=wer.y*6.28318, zu=step(wer.y,torF); bool innen=wurf.x>.70; vec3 s=strom(vec3(cos(w),sin(w),wer.z*2.)*2.,uhr*.6);
    float a=w+uhr*(innen?.5:.12), rr=innen?.20*fract(wer.z-uhr*.22):.20+.022*(wer.z-.5)+.02*(1.-torK); X=torO+(rechts*cos(a)+hoch*sin(a))*rr+s*(innen?.012:.008); float an=innen?0.:step(fract(a/6.28318+.75),torF); c=mix(vec3(1.,.58,.20),vec3(.35,1.,.62),an); h=(innen?.34*(1.+2.*torF):.95+1.4*an)*(.4+.6*wer.w); gr=.0038+.003*pow(wer.w,6.); fern=.0013; h*=torK;`,
      'uniform vec3 torO; uniform float torK,torF;',
    );
  gT.setDrawRange(0, 1800);
  // --- what a decision would change: strands from the globe the visitor points at to the points it touches. fZ = where to, how far grown · fF = colour, kind (0 easier, 1 harder, 2 new, 3 falls away) · fV = the globe
  const gF = punkteGeo(PLATZ, mobil ? 220 : 700, (k, s) => k / s),
    mF = stoff(
      /* glsl */ `
    vec4 Z=fZ[i],F=fF[i]; if(Z.w<.01){ gl_Position=vec4(0.,0.,9.,1.); return; } float art=F.w, r1=wer.z, r2=wer.w; bool ende=wurf.x>.80; vec3 D=Z.xyz-fV; float L=max(length(D),.01); D/=L; vec3 q=normalize(cross(D,vec3(.05,.1,1.))), n=cross(q,D), A=fV+D*.15, C=(A+Z.xyz)*.5+vec3(0.,.10*L,0.)+q*(r1>2.?0.:.06*L);
    float schnell=art<.5?.55:art<1.5?.16:art<2.5?.40:.22, t=fract(wer.y+uhr*schnell*(.7+.6*r1)); if(t>Z.w*1.05&&!ende){ gl_Position=vec4(0.,0.,9.,1.); return; }
    X=mix(mix(A,C,t),mix(C,Z.xyz,t),t); float w=floor(r1*3.)*2.0944+t*L*8.+uhr*.8, dick=(art>.5&&art<1.5?.030:.013)*pow(sin(t*3.1416),.6); vec3 s=strom(vec3(t*L*5.,r1*4.,float(i)*3.),uhr*.7); X+=(q*cos(w)+n*sin(w))*dick+s*.006;
    c=mix(F.rgb,vec3(1.),.25*r2); h=(.55+.9*r2)*(.6+.9*exp(-pow((fract(t-uhr*schnell*1.3)-.5)*5.,2.))); gr=.0030+.0030*pow(r2,6.); fern=.0014;
    if(art>2.5){ float f0=fract(r1*7.+uhr*.5); X+=vec3(0.,-.22*f0*f0*step(.55,r2),0.); h*=.55*(1.-f0*step(.55,r2)); }
    if(ende){ float y=2.*fract(r1*5.3)-1., a=wer.y*6.28318+uhr*(.4+r2); vec3 k=vec3(cos(a)*sqrt(1.-y*y),y,sin(a)*sqrt(1.-y*y)); float weit=art>1.5&&art<2.5?.030+.16*fract(-uhr*.45+r2):.062+.02*sin(uhr*1.4+a); X=Z.xyz+k*weit; h=.9*smoothstep(.6,1.,Z.w)*(art>2.5?.45:1.); if(art>2.5) X.y-=.12*fract(uhr*.3+r2); }
    h*=smoothstep(0.,.3,Z.w);`,
      `uniform vec4 fZ[${PLATZ}],fF[${PLATZ}]; uniform vec3 fV;`,
    );
  gF.setDrawRange(0, PLATZ * (mobil ? 220 : 700));
  const teile = [];
  for (const [g, m, r] of [
    [gF, mF, 7.2],
    [gW, mW, 5.2],
    [gP, mP, 5.4],
    [gJ, mJ, 5.5],
    [gT, mT, 5.6],
  ]) {
    const o = new THREE.Points(g, m);
    o.renderOrder = r;
    o.name = g === gJ ? 'wesen' : g === gT ? 'tor' : g === gF ? 'folgen' : 'karte';
    teile.push(o);
    if (!mobil && g !== gT && g !== gF) {
      const b = new THREE.Points(g, wieStoff(m, { unten: { value: 1 } }));
      b.material.depthTest = false;
      b.renderOrder = -9.8;
      b.name = o.name;
      teile.push(b);
    }
  }
  for (const o of teile) {
    o.frustumCulled = false;
    o.visible = false;
    o.raycast = () => {};
    szene.add(o);
  }

  // --- words. Each is its own little sheet of light that gathers out of grains and falls apart again; they always keep a readable size, whatever the distance.
  const flaeche = new THREE.PlaneGeometry(1, 1),
    SCHRIFT = '"Segoe UI", system-ui, sans-serif',
    frei = [],
    alleSchilder = new Set(),
    urstoff = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: true,
      fog: false,
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float da,dunst,saum; uniform vec2 px,band; float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } void main(){ vec2 g=floor(u*px/3.); float n=hs(g)*.6+hs(floor(g/5.))*.4, k=smoothstep(n-.12,n+.12,da*1.25-.12), rand=k*(1.-k)*4.; vec2 q=abs(u-.5)*2.; vec4 b=texture2D(t,u+(vec2(n,hs(g+7.))-.5)*.05*(1.-da)); vec2 e=(1.-q)*px*.5; float d=dunst*(saum>1.?smoothstep(0.,1.,1.-length(max(vec2(0.),saum-e+n*16.)/saum)):smoothstep(1.,.45,q.x)*smoothstep(1.,.30,q.y))*da, a=max(b.a*k,d); float zy=(1.-u.y)*px.y; if(zy>band.x&&zy<band.y){ float g=.34*smoothstep(1.,.2,q.x)*da; b.rgb*=1.25; d=max(d,g); a=max(a,g); } gl_FragColor=vec4(mix(vec3(.006,.006,.018),b.rgb/max(b.a,.001)*(1.+rand*.8),clamp(b.a*k/max(a,.001),0.,1.)),a); ${AUSGABE} }`,
    });
  const messer = document.createElement('canvas').getContext('2d'),
    brich = (t, breit, zeilen) => {
      const w = t.split(' '),
        aus = [];
      let x = '';
      while (w.length) {
        const y = x ? x + ' ' + w[0] : w[0];
        if (!x || messer.measureText(y).width <= breit) {
          x = y;
          w.shift();
        } else {
          aus.push(x);
          x = '';
        }
      }
      if (x) aus.push(x);
      if (aus.length > zeilen) {
        aus.length = zeilen;
        aus[zeilen - 1] += ' …';
      }
      return aus;
    };
  // centred lines come out about equally long, so that no single word is left over
  const ausgewogen = (t, breit, zeilen, mitte) => {
    const l = brich(t, breit, zeilen);
    if (!mitte || l.length < 2 || l.at(-1).endsWith(' …')) return l;
    let u = breit * 0.5,
      o = breit;
    for (let i = 0; i < 6; i++) {
      const m = (u + o) / 2,
        q = brich(t, m, 99);
      if (q.length <= l.length && q.every((x) => messer.measureText(x).width <= breit)) o = m;
      else u = m;
    }
    return brich(t, o, zeilen);
  };
  // absaetze = [{ t, px, dick, farbe, zeilen, vor }]; em = the height of a letter in degrees of sight
  const schild = (absaetze, { breit = 720, em = 1.35, mitte = true, dunst = 0.5, saum = 0 } = {}) => {
    const EM = 48,
      l = [],
      R = saum ? saum * 0.62 : 36;
    let y = saum ? R * 0.7 : 14,
      w = 0;
    for (const a of absaetze) {
      messer.font = `${a.dick ?? 500} ${a.px ?? EM}px ${SCHRIFT}`;
      y += a.vor ?? 0;
      for (const t of ausgewogen(a.t, breit, a.zeilen ?? 2, mitte)) {
        y += (a.px ?? EM) * 1.24;
        l.push([t, y, a]);
        w = Math.max(w, messer.measureText(t).width);
      }
    }
    const W = Math.ceil(w + 2 * R),
      H = Math.ceil(y + (saum ? R * 0.9 : 26)),
      c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const s = c.getContext('2d');
    s.textBaseline = 'alphabetic';
    s.textAlign = mitte ? 'center' : 'left';
    s.shadowColor = '#04030c';
    s.shadowBlur = 9;
    for (const [t, y, a] of l) {
      s.font = `${a.dick ?? 500} ${a.px ?? EM}px ${SCHRIFT}`;
      s.fillStyle = a.farbe ?? '#fff6e8';
      s.fillText(t, mitte ? W / 2 : R, y);
    }
    const b = new THREE.CanvasTexture(c);
    b.colorSpace = THREE.SRGBColorSpace;
    b.anisotropy = 8;
    b.minFilter = THREE.LinearMipmapLinearFilter;
    const m = new THREE.Mesh(
      flaeche,
      wieStoff(urstoff, {
        t: { value: b },
        da: { value: 0 },
        dunst: { value: dunst },
        saum: { value: saum },
        px: { value: new THREE.Vector2(W, H) },
        band: { value: new THREE.Vector2(-1, -1) },
      }),
    );
    m.renderOrder = 20;
    m.frustumCulled = false;
    m.raycast = () => {};
    m.visible = false;
    szene.add(m);
    const o = {
      m,
      W,
      H,
      em,
      k: 0,
      soll: 0,
      wege: l.filter((x) => x[2].id).map(([, y, a]) => ({ id: a.id, y0: y - (a.px ?? EM) * 1.05, y1: y + (a.px ?? EM) * 0.34 })),
      // where a ray meets the sheet: how far away, and which name lies there
      trifft(h) {
        if (o.k < 0.5 || !m.visible) return null;
        m.updateMatrixWorld();
        _n.set(0, 0, 1).applyQuaternion(m.quaternion);
        const t = _t.subVectors(m.position, h.ort).dot(_n) / h.richt.dot(_n);
        if (!(t > 0.1 && t < 6)) return null;
        _t.copy(h.ort).addScaledVector(h.richt, t);
        m.worldToLocal(_t);
        if (Math.abs(_t.x) > 0.5 || Math.abs(_t.y) > 0.5) return null;
        const y = (0.5 - _t.y) * H,
          w = o.wege.find((w) => y >= w.y0 && y <= w.y1);
        return { weit: t, weg: w ?? null };
      },
      weg() {
        szene.remove(m);
        b.dispose();
        m.material.dispose();
        alleSchilder.delete(o);
      }, // size in metres of one pixel at this distance
      stelle(p, weit, gast, runter) {
        const e = (Math.tan(o.em * GRAD) * Math.max(weit, 0.45)) / EM;
        o.w = W * e;
        o.h = H * e;
        m.scale.set(o.w, o.h, 1);
        m.position.copy(p);
        m.lookAt(gast);
        _u.set(0, 1, 0).applyQuaternion(m.quaternion);
        m.position.addScaledVector(_u, -(runter + o.h / 2));
      },
      bild(dt) {
        o.k = zu(o.k, o.soll, dt, o.soll ? 5 : 8);
        m.visible = o.k > 0.02 && u.da.value > 0.02;
        m.material.uniforms.da.value = o.k * u.da.value * (1 - wandel);
      },
    };
    alleSchilder.add(o);
    return o;
  };

  // --- the state
  const WARM = new THREE.Color(WARN),
    _a = new V(),
    _b = new V(),
    _u = new V(),
    _w = new V(),
    _f = new THREE.Color(),
    _n = new V(),
    _t = new V(),
    auf = {
      p: null,
      seit: 0,
      L: new V(),
      R: new V(),
      von: new V(),
      wo: new V(),
      stehtAb: 0,
      gesetzt: null,
      weg: null,
      wegQ: null,
      wegT: -9,
    },
    punkte = new Map(),
    wege = new Map(),
    lage = { p: new V(0, 2.25, -4.6), w: 0, s: 1 },
    soll = { p: lage.p.clone(), w: 0, s: 1 },
    griff = {},
    ki = new V(0, 1.6, -1.6),
    nebenan = new V(),
    gast = new V(0, 1.7, 0),
    blickR = new V(0, 0, -1),
    Y = new V(0, 1, 0),
    hand = {};
  let karte = null,
    offen = false,
    steht = false,
    uhr = 0,
    fokus = null,
    bei = null,
    zoom = null,
    letztesZeig = 0,
    wandel = 0,
    wandelSoll = 0,
    wandelZiele = null,
    wandelFertig = null,
    wandelDauer = 2.6,
    blickWar = null,
    gezielt = null,
    rad = 0;
  const juwel = { p: null, k: 0, seite: 1 },
    impulse = [],
    plaetzeP = [],
    plaetzeW = [];
  const nachWelt = (o, aus) => aus.copy(o).applyAxisAngle(Y, lage.w).multiplyScalar(lage.s).add(lage.p),
    hat = (s) => !!griff[s],
    nachKarte = (o, aus) => aus.copy(o).sub(lage.p).divideScalar(lage.s).applyAxisAngle(Y, -lage.w);
  const groesse = (p) => (p.art === 'kern' ? 0.15 : p.art === 'thema' ? 0.135 + 0.08 * p.gewicht : 0.048 + 0.06 * p.gewicht);
  const weilText = (w) =>
    T({ braucht: 'braucht das, weil {0}', passt: 'passt dazu, weil {0}', widerspricht: 'beißt sich, weil {0}' }[w.wie], w.weil);
  const tonVon = (p) => {
    const th = p.thema && punkte.get(p.thema);
    return p.art === 'kern' ? '#fff0d6' : th ? th.ton : TOENE[0];
  };

  // one new state of the map: what is new is born, what changed sends an impulse through its strands, what is gone fades out
  const raeume = () => {
    for (const o of punkte.values()) o.geht = true;
    for (const w of wege.values()) w.geht = true;
    punkte.clear();
    wege.clear();
    fokus = bei = gezielt = null;
    auf.p = null;
  };
  function nimm(k) {
    if (!k) {
      if (karte) {
        raeume();
        karte = null;
      }
      return;
    }
    const erst = karte?.id !== k.id;
    if (erst && karte) raeume();
    karte = k;
    const da = new Set();
    let neu = 0,
      themen = 0;
    const bewegt = [];
    for (const d of k.punkte) {
      da.add(d.id);
      let p = punkte.get(d.id);
      if (!p) {
        const i = freierPlatz(plaetzeP, N);
        if (i < 0) continue;
        p = {
          i,
          id: d.id,
          lok: new V(...d.ort),
          sollOrt: new V(...d.ort),
          welt: new V(),
          von: new V(),
          g: 0,
          ab: erst ? uhr + 0.25 + neu * 0.07 : uhr + neu * 0.45,
          ausKern: erst,
          nah: 0,
          hell: 1,
          da: 1,
          ausbau: 0,
          pruef: 0,
          stoss: 0,
          farbe: new THREE.Color(),
          hier: 0,
          titelSchild: null,
          inhalt: null,
          zappel: z() * 100,
        };
        plaetzeP[i] = p;
        punkte.set(d.id, p);
        neu++;
        if (!erst) bewegt.push(d.id);
        nachWelt(p.lok, p.welt);
      } else if (p.stand2 !== undefined && p.stand2 !== d.satz + d.text + d.art + d.stand) bewegt.push(d.id);
      p.stand2 = d.satz + d.text + d.art + d.stand;
      const alt = p.pruefung?.ist;
      Object.assign(p, d);
      p.sollOrt.set(...d.ort);
      if (alt && alt !== 'passt' && p.pruefung?.ist === 'passt') p.gut = uhr;
      p.pruefAb = 0;
      if (d.art === 'thema') p.nrThema = themen++;
    }
    for (const d of k.punkte) {
      const p = punkte.get(d.id);
      if (p?.art === 'thema') p.ton = TOENE[p.nrThema % TOENE.length];
    }
    for (const p of punkte.values()) p.ton = p.art === 'thema' ? p.ton : tonVon(p);
    for (const [id, p] of punkte)
      if (!da.has(id)) {
        p.geht = true;
        if (auf.p === p) auf.p = null;
        punkte.delete(id);
      }
    const alle = [
        ...k.punkte
          .filter((p) => p.zu)
          .map((p) => ({ id: 't:' + p.id, von: p.zu, nach: p.id, wie: 'teil', stark: p.strang ?? 0.5, weil: '' })),
        ...k.wege.map((w) => ({ ...w, id: w.wie + ':' + w.von + '>' + w.nach })),
      ],
      gibt = new Set();
    for (const d of alle) {
      const a = punkte.get(d.von),
        b = punkte.get(d.nach);
      if (!a || !b) continue;
      gibt.add(d.id);
      let w = wege.get(d.id);
      if (!w) {
        const i = freierPlatz(plaetzeW, M);
        if (i < 0) continue;
        w = { i, wuchs: 0, stark2: d.stark, hell: 0, lauf: -1, richtung: 1, farbe: new THREE.Color(), saat: z(), schild: null, ab: 0 };
        plaetzeW[i] = w;
        wege.set(d.id, w);
        w.neu = true;
        w.ab = Math.max(a.ab, b.ab) + (d.wie === 'teil' ? 0.9 : 1.6);
      }
      if (w.weil !== d.weil) {
        w.schild?.weg();
        w.schild = null;
      }
      Object.assign(w, d, { a, b });
    }
    for (const [id, w] of wege)
      if (!gibt.has(id)) {
        w.geht = true;
        wege.delete(id);
      }
    // What is done lives inside the point of its subject. What has been finished since the visitor last looked is still outside when he comes and then goes in before his eyes.
    let gesehen = 0;
    try {
      gesehen = +localStorage.getItem('karte.' + k.id) || 0;
    } catch {}
    let reihe = 0;
    for (const p of punkte.values()) {
      p.haus = p.heim ? (punkte.get(p.heim) ?? null) : null;
      if (p.fertig && !p.war) {
        p.war = p.fertig;
        p.wandertAb = 0;
        if (erst && p.fertig <= gesehen) p.drin = 1;
        else p.wartet = ++reihe;
      } else if (!p.fertig) {
        p.war = 0;
        p.wartet = 0;
      }
    }
    if (!erst) for (const id of bewegt.slice(0, 4)) stosse(id, punkte.get(id).g < 1 ? 1.7 : 0);
    for (const p of punkte.values()) {
      schreibe(p);
      if (p.blaetter) {
        const k = p.blaetter.map((s) => s?.k ?? 0);
        faltZu(p);
        if (p === auf.p)
          blaetter(p).forEach((s, i) => {
            if (s) s.k = k[i];
          });
      }
    }
    if (k.zeig && k.zeig.nr > letztesZeig) {
      const wars = letztesZeig;
      letztesZeig = k.zeig.nr;
      if (!erst && wars >= 0) api.zeig(k.zeig.id);
    } else if (erst) letztesZeig = k.zeig?.nr ?? 0;
  }
  const freierPlatz = (l, n) => {
    for (let i = 0; i < n; i++) if (!l[i]) return i;
    return -1;
  };
  // the impulse: from the changed point outwards, two strands far; whoever has to be checked shows it only when the impulse arrives
  function stosse(id, warte = 0) {
    const war = new Set([id]);
    let rand = [id];
    impulse.push({ t: uhr + warte, p: id });
    for (let tief = 0; tief < 2; tief++) {
      const neu = [];
      for (const w of wege.values())
        for (const [v, n, r] of [
          [w.von, w.nach, 1],
          [w.nach, w.von, -1],
        ])
          if (rand.includes(v) && !war.has(n) && n !== 'kern') {
            war.add(n);
            neu.push(n);
            const t = uhr + warte + 0.15 + tief * 0.95;
            impulse.push({ t, w: w.id, r }, { t: t + 0.8, p: n });
            const p = punkte.get(n);
            p.pruefAb = t + 0.8;
          }
      rand = neu;
    }
  }
  // a strand between two points that are both inside is gone; one that leads to somebody outside stays and starts at the subject
  const drinHell = (w) => {
    const a = w.a.drin ?? 0,
      b = w.b.drin ?? 0;
    return w.wie === 'teil'
      ? 1 - Math.max(a, b)
      : w.a.haus && w.a.haus === w.b.haus
        ? 1 - Math.min(a, b)
        : (w.a.haus === w.b && w.a.fertig) || (w.b.haus === w.a && w.b.fertig)
          ? 1 - Math.max(a, b)
          : 1;
  };
  const draussen = (p) => !(p.drin > 0.5);
  const STATUS = (p) => {
    const l = [];
    if (p.pruefung?.ist === 'fraglich') l.push([T('Fraglich, weil {0}', p.pruefung.weil || T('sich etwas geändert hat')), WARN]);
    else if (p.pruefung?.ist === 'offen')
      l.push([T('Noch zu prüfen: Passt das noch zu „{0}“?', punkte.get(p.pruefung.durch)?.titel ?? '…'), '#cfd8ff']);
    if (p.dran) l.push([T('Liegt in der Werkstatt. Es geht los, wenn du es sagst.'), '#ffdf9e']);
    if (p.vorschlag) l.push([T('Vorschlag von Claude, noch nicht von dir bestätigt'), '#c9c4d6']);
    if (p.art === 'thema' && p.reife)
      l.push([
        p.reife.reif ? T('Reif: alles geklärt') : T('{0} von {1} geklärt', p.reife.klar, p.reife.punkte),
        p.reife.reif ? '#8fffc4' : '#d9cfe6',
      ]);
    else if (p.art !== 'kern') {
      const f = p.ausbau.fehlt ?? [];
      l.push([
        p.stand === 'gebaut'
          ? T('Gebaut')
          : f.length
            ? T('Fehlt noch: {0}', f.map((x) => T(x)).join(', '))
            : p.art === 'frage'
              ? T('Beantwortet')
              : T('Ausgearbeitet'),
        p.stand === 'gebaut' || !f.length ? '#8fffc4' : '#d9cfe6',
      ]);
    }
    return l;
  };
  function schreibe(p) {
    const f = _f
        .set(p.art === 'huerde' ? ROT : p.art === 'frage' && p.stand === 'offen' ? WARN : p.ton)
        .lerp(new THREE.Color('#fff8ec'), 0.62)
        .getStyle(),
      t = p.titel + p.art + p.stand + f;
    if (p.titelText !== t) {
      p.titelText = t;
      const k = p.titelSchild?.k ?? 0;
      p.titelSchild?.weg();
      const gross = p.art === 'kern' || p.art === 'thema';
      p.titelSchild = schild([{ t: (p.art === 'kern' ? T(p.titel) : p.titel) || '…', dick: 600, farbe: f, zeilen: 2 }], {
        breit: gross ? 560 : 430,
        em: p.art === 'kern' ? 2.1 : p.art === 'thema' ? 1.75 : 1.3,
        dunst: 0.42,
      });
      p.titelSchild.k = k;
    }
    const j = JSON.stringify([p.satz, STATUS(p)]);
    if (p.inhaltText !== j) {
      p.inhaltText = j;
      p.inhalt?.weg();
      p.inhalt = null;
    }
  }
  // First one line, from afar when pointed at. Arrived, the point unfolds: on the left what it is about and why it is so, on the right what it hangs together with, what is open and what comes next.
  // Names of other points in there are ways: pointing at one and pressing flies to it.
  const inhalt = (p) =>
    (p.inhalt ??= schild(
      [
        ...(p.satz ? [{ t: p.satz, px: 44, zeilen: 4 }] : []),
        ...STATUS(p).map(([t, farbe], i) => ({ t, px: 36, farbe, zeilen: 3, vor: i ? 4 : 14 })),
      ],
      { breit: 760, em: 1.32, dunst: 0.72 },
    ));
  function abschnitte(p) {
    const l = [],
      r = [],
      K = (l, t, farbe) =>
        l.push({
          t,
          px: 34,
          dick: 650,
          farbe:
            farbe ??
            _f
              .set(p.ton ?? '#fff0d6')
              .lerp(new THREE.Color('#ffffff'), 0.25)
              .getStyle(),
          vor: l.length ? 26 : 0,
          zeilen: 1,
        }),
      Absatz = (l, t, z = 14) => l.push({ t, px: 40, farbe: '#f1ebf7', vor: 6, zeilen: z }),
      weg = (l, q, t) => {
        l.push({
          t: q.titel,
          px: 40,
          dick: 600,
          vor: 8,
          zeilen: 2,
          id: q.id,
          farbe: _f
            .set(q.art === 'huerde' ? ROT : q.art === 'frage' && q.stand === 'offen' ? WARN : q.ton)
            .lerp(new THREE.Color('#fff8ec'), 0.45)
            .getStyle(),
        });
        if (t) l.push({ t, px: 34, farbe: '#cfc6dc', vor: 0, zeilen: 3 });
      };
    if (p.text) {
      K(l, T('Worum es geht'));
      Absatz(l, p.text, 18);
    }
    if (p.warum) {
      K(l, T('Warum so'));
      Absatz(l, p.warum, 10);
    }
    const W = [...wege.values()].filter((w) => w.wie !== 'teil' && (w.von === p.id || w.nach === p.id)),
      gruppe = (t, f, farbe) => {
        const x = W.filter(f);
        if (x.length) {
          K(r, t, farbe);
          for (const w of x.slice(0, 4)) weg(r, w.von === p.id ? w.b : w.a, w.weil || T('von dir verknüpft, der Grund fehlt noch'));
        }
      };
    const kinder = [...punkte.values()].filter((q) =>
        p.art === 'thema' ? q.thema === p.id && q !== p : p.art === 'kern' ? q.art === 'thema' : q.zu === p.id,
      ),
      offene = kinder.filter((q) => !q.fertig),
      fertige = kinder.filter((q) => q.fertig).sort((a, b) => b.fertig - a.fertig);
    if (p.schritt && !p.fertig) {
      K(r, T('Nächster Schritt'), '#ffe3a8');
      Absatz(r, p.schritt, 5);
    }
    gruppe(T('Hängt ab von'), (w) => w.wie === 'braucht' && w.von === p.id);
    gruppe(T('Darauf baut auf'), (w) => w.wie === 'braucht' && w.nach === p.id);
    gruppe(T('Passt zu'), (w) => w.wie === 'passt');
    gruppe(T('Beißt sich mit'), (w) => w.wie === 'widerspricht', '#ff8a7a');
    if (offene.length) {
      K(r, p.art === 'kern' ? T('Themen') : p.art === 'thema' ? T('Noch in Arbeit') : T('Offen darunter'));
      for (const q of offene.slice(0, 7)) weg(r, q);
      if (offene.length > 7) Absatz(r, T('und {0} weitere', offene.length - 7));
    }
    if (fertige.length) {
      const m = l.length > 0 && l.length <= r.length ? l : r;
      K(m, T('Abgearbeitet'), '#7dffbc');
      for (const q of fertige.slice(0, 7)) weg(m, q, offene.length + fertige.length < 5 ? q.satz : '');
      if (fertige.length > 7) Absatz(m, T('und {0} weitere', fertige.length - 7));
    }
    return [l, r];
  }
  // two ways of unfolding: "bogen" puts the sheets in a bow round the visitor, "tafel" puts everything on one sheet beside the point
  function blaetter(p) {
    if (p.blaetter) return p.blaetter;
    const [l, r] = abschnitte(p);
    if (karte?.ansicht === 'tafel') {
      const a = [...l, ...(l.length && r.length ? [{ ...r[0], vor: 26 }, ...r.slice(1)] : r)];
      return (p.blaetter = [null, a.length ? schild(a, { breit: 860, em: 1.45, mitte: false, dunst: 0.8, saum: 190 }) : null]);
    }
    return (p.blaetter = [l, r].map((x) => (x.length ? schild(x, { breit: 640, em: 1.45, mitte: false, dunst: 0.8, saum: 190 }) : null)));
  }
  const faltZu = (p) => {
    for (const s of p.blaetter ?? []) s?.weg();
    p.blaetter = null;
  };

  // --- What would change. While a question stands open and the visitor points at one of its globes, the points that this answer touches come forward and gather in a bow above the question, each with a sentence. Everything else steps back.
  // They keep their order from left to right, so that he still knows where they live, and one faint strand leads home. Four have room, the first four of the list count.
  const FOLGE = {
    leichter: { art: 0, farbe: '#a8f0ff', satz: (q) => T('{0}: leichter', q) },
    schwerer: { art: 1, farbe: '#ff8f9c', satz: (q) => T('{0}: schwerer', q) },
    neu: { art: 2, farbe: '#ffeab8', satz: (q) => T('{0}: neu', q) },
    faellt: { art: 3, farbe: '#b3a9c9', satz: (q) => T('{0}: entfällt', q) },
  };
  const folge = { an: false, liste: [], basis: null, frage: null, worte: new Map() },
    _k = new V();
  // the question that stands before the visitor, if there is one: nothing of the map may lie over it
  const offeneFrage = () => {
    const w = globalThis.raum?.werkstatt;
    return w?.frage && ['offen', 'fragt', 'gewaehlt'].includes(w.phase) ? w : null;
  };
  function folgen(liste, von) {
    if (!offen || wandelSoll || !Array.isArray(liste) || !liste.length || !von) {
      folge.an = false;
      for (const p of punkte.values()) p.folge = null;
      return 0;
    }
    const da = new Set(),
      neu = [];
    for (const x of liste) {
      const p = punkte.get(x?.id) ?? null,
        f = Object.hasOwn(FOLGE, x?.wie ?? '') ? FOLGE[x.wie] : null,
        titel = p?.titel || (x?.wie === 'neu' ? String(x.titel ?? '').slice(0, 32) : '');
      if (!f || !titel || p?.art === 'kern' || p?.geht || da.has(x.id ?? titel)) continue;
      da.add(x.id ?? titel);
      neu.push({
        p,
        f,
        wie: x.wie,
        kopf: f.satz(titel),
        satz: String(x.satz ?? '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 110),
        ort: new V(),
      });
      if (neu.length === PLATZ) break;
    }
    if (!neu.length) return folgen(null);
    const w = offeneFrage();
    if (!folge.an && ![...punkte.values()].some((p) => p.vor > 0.3)) folge.basis = null;
    if (!folge.basis || folge.basis.l.distanceTo(gast) > 0.6) {
      const m = w?.titel?.m;
      _a.subVectors(m?.visible ? m.position : von, gast);
      const d = Math.max(0.4, Math.hypot(_a.x, _a.z));
      folge.basis = {
        l: gast.clone(),
        w: Math.atan2(_a.x, _a.z),
        oben: m?.visible ? Math.atan2(_a.y + 0.045, d) : Math.atan2(von.y - gast.y, 1.3) + 20 * GRAD,
      };
    }
    const b = folge.basis;
    for (const e of neu) {
      e.wo = 9;
      if (e.p) {
        nachWelt(e.p.sollOrt, _a).sub(b.l);
        const x = Math.atan2(_a.x, _a.z) - b.w;
        e.wo = -Math.atan2(Math.sin(x), Math.cos(x));
      }
      const j = e.wie + '|' + e.kopf + '|' + e.satz;
      e.schild = folge.worte.get(j);
      if (!e.schild)
        folge.worte.set(
          j,
          (e.schild = schild(
            [
              { t: e.kopf, px: 46, dick: 650, farbe: e.f.farbe, zeilen: 2 },
              ...(e.satz ? [{ t: e.satz, px: 43, farbe: '#f6f0fb', zeilen: 4, vor: 6 }] : []),
            ],
            { breit: 500, em: 1.4, dunst: 0.72 },
          )),
        );
    }
    neu.sort((x, y) => x.wo - y.wo);
    const D = 1.7,
      hoch = Math.max(...neu.map((e) => (e.schild.H * e.schild.em) / 48)) * GRAD,
      eben = Math.min(b.oben + 1.2 * GRAD + hoch + 3.4 * GRAD, 36 * GRAD),
      breit = 17.5 * GRAD;
    b.eben = eben;
    neu.forEach((e, i) => {
      const w = b.w - (i - (neu.length - 1) / 2) * breit;
      e.ort.set(b.l.x + Math.sin(w) * Math.cos(eben) * D, b.l.y + Math.sin(eben) * D, b.l.z + Math.cos(w) * Math.cos(eben) * D);
    });
    for (const p of punkte.values()) p.folge = null;
    for (const e of neu)
      if (e.p) {
        e.p.folge = e;
        if (!(e.p.vor > 0.01)) (e.p.vorOrt ??= new V()).copy(e.ort);
      }
    const war = folge.an && folge.von.distanceTo(von) < 0.02;
    neu.forEach((e, i) => {
      u.fF.value[i].set(..._f.set(e.f.farbe).toArray(), e.f.art);
      u.fZ.value[i].w = war ? u.fZ.value[i].w : 0;
    });
    for (let i = neu.length; i < PLATZ; i++) u.fZ.value[i].w = 0;
    (folge.von ??= new V()).copy(von);
    u.fV.value.copy(von);
    folge.frage = w?.frage?.id ?? null;
    folge.liste = neu;
    folge.an = true;
    folge.seit = uhr;
    return neu.length;
  }
  function folgeBild(dt) {
    if (folge.an && (!offen || (folge.frage && offeneFrage()?.frage.id !== folge.frage))) folgen(null);
    folge.liste.forEach((e, i) => {
      const z = u.fZ.value[i];
      const w = zu(z.w, folge.an ? 1 : 0, dt, folge.an ? 7 : 9);
      _k.copy(e.p ? e.p.welt : e.ort);
      if (!e.p) _k.y += 0.012 * Math.sin(uhr * 1.3 + i);
      z.set(_k.x, _k.y, _k.z, w < 0.008 ? 0 : w);
    });
    const dran = new Set(folge.an ? folge.liste.map((e) => e.schild) : []);
    for (const [j, s] of folge.worte) {
      s.soll = dran.has(s) && uhr - folge.seit > 0.1 ? 1 : 0;
      if (dran.has(s)) s.zuletzt = uhr;
      else if (s.k < 0.02 && (uhr - s.zuletzt > 20 || !(s.zuletzt >= 0))) {
        s.weg();
        folge.worte.delete(j);
      }
    }
    if (folge.an)
      for (const e of folge.liste) {
        e.schild.stelle(e.ort, 1.7, folge.basis.l, 1.7 * Math.tan(3.0 * GRAD));
        felder.push(feld(e.schild));
      }
  }

  // pointing roughly is enough: the point nearest to the ray wins, and the one that has it keeps it a little
  const ziele = (h, sonst) => {
    let best = null,
      wert = 1;
    for (const p of punkte.values()) {
      if (p.g < 1 || !draussen(p) || p.vor > 0.05) continue;
      _a.subVectors(p.welt, h.ort);
      const t = _a.dot(h.richt);
      if (t < 0.15) continue;
      const q = _a.length(),
        w = Math.acos(klemm(t / q, -1, 1)),
        tol = Math.min(0.45, (p.art === 'thema' || p.art === 'kern' ? 6.5 : 5) * GRAD + Math.atan((p.r * 1.4) / q)),
        x = (w / tol) * (p === sonst ? 0.72 : 1) * (p.art === 'kern' ? 1.25 : 1);
      if (x < wert) {
        wert = x;
        best = p;
      }
    }
    return best && { p: best, weit: Math.max(0.1, _a.subVectors(best.welt, h.ort).length() - best.r) };
  };
  // taking a point in the hand: it keeps its distance, and everything that hangs below it comes along, a little behind
  const armlang = (h) => Math.max(0.12, _u.subVectors(h.ort, gast).setY(0).length()),
    unterhalb = (p) => {
      const l = [];
      for (const q of punkte.values()) if (q.zu === p.id) l.push(q, ...unterhalb(q));
      return l;
    };
  const fasse = (g, h) => {
    const p = g.p;
    g.art = 'punkt';
    p.haelt = true;
    g.alt = p.sollOrt.clone();
    g.d = Math.max(0.15, _a.subVectors(p.welt, h.ort).length());
    nachWelt(p.sollOrt, _b);
    g.neben = new V().subVectors(_b, _a.copy(h.ort).addScaledVector(h.richt, g.d));
    g.arm = armlang(h);
    g.mit = unterhalb(p).map((q) => ({ p: q, alt: q.sollOrt.clone(), ab: q.sollOrt.clone().sub(p.sollOrt) }));
  };
  const lege = (g) => {
    g.p.haelt = false;
    g.p.sollOrt.copy(g.alt);
    for (const m of g.mit) m.p.sollOrt.copy(m.alt);
  };
  // Holding a point still over something means something: over another point it links the two, in the ring it goes into the workshop. It only counts after a moment, words say what will happen, moving on takes it back.
  const tu = { g: null, q: null, tor: false, t: 0, voll: false, da: false, text: '', schild: null, ort: new V(), wo: new V() };
  const vonHand = (a, b) =>
    [...wege.values()].find((w) => w.wie !== 'teil' && ((w.von === a.id && w.nach === b.id) || (w.von === b.id && w.nach === a.id)));
  function ziel(g, h, dt, zeiger) {
    if (tu.g !== g) {
      tu.g = g;
      tu.q = null;
      tu.tor = false;
      tu.t = 0;
      tu.voll = false;
      if (g.torAb === undefined) g.torAb = g.p.art === 'idee' && g.p.thema && !g.p.fertig ? uhr + 0.35 : 1e9;
    }
    if (uhr >= g.torAb && !g.torDa) {
      g.torDa = true;
      _a.copy(blickR).setY(0).normalize();
      u.torO.value
        .copy(gast)
        .addScaledVector(_a, 1.55)
        .add(_b.set(0, -0.56, 0));
      if (u.torO.value.y < 0.5) u.torO.value.y = 0.5;
    }
    const winkel = (o) => Math.acos(klemm(_a.subVectors(o, gast).normalize().dot(_b.subVectors(g.p.welt, gast).normalize()), -1, 1)) / GRAD;
    let q = null,
      tor = !!g.torDa && winkel(u.torO.value) < 6.5;
    const bewegt = g.p.sollOrt.distanceTo(g.alt) > 0.25;
    if (!tor && bewegt) {
      let best = 2.3;
      for (const x of punkte.values()) {
        if (x === g.p || x.art === 'kern' || x.g < 1 || !draussen(x) || g.mit.some((m) => m.p === x) || x.id === g.p.zu || x.zu === g.p.id)
          continue;
        const w = vonHand(g.p, x);
        if (w && !(w.wie === 'passt' && !w.weil)) continue;
        const c = winkel(x.welt);
        if (c < best) {
          best = c;
          q = x;
        }
      }
    }
    if (q !== tu.q || tor !== tu.tor) {
      tu.q = q;
      tu.tor = tor;
      tu.t = 0;
      tu.voll = false;
    }
    if (!q && !tor) return;
    const war = tu.t;
    tu.t += dt;
    if (q) {
      q.zeigt = uhr;
      if (war === 0) zeiger?.puls(h, 0.2, 15);
    }
    if (!tu.voll && tu.t > 0.8) {
      tu.voll = true;
      tu.da = q ? !!vonHand(g.p, q) : !!g.p.dran;
      zeiger?.puls(h, 0.7, 50);
      klang?.ton?.(74, 0.08);
      if (q) q.stoss = 0.7;
    }
    if (tu.voll) {
      const t = q
        ? tu.da
          ? T('Loslassen: Verbindung lösen')
          : T('Loslassen: mit „{0}“ verknüpfen', q.titel)
        : tu.da
          ? T('Loslassen: wieder herausnehmen')
          : T('Loslassen: in die Werkstatt legen');
      if (t !== tu.text) {
        tu.text = t;
        tu.schild?.weg();
        tu.schild = schild([{ t, px: 44, dick: 600, farbe: '#ffe9c4', zeilen: 2 }], { breit: 620, em: 1.4, dunst: 0.7 });
      }
      tu.wo.copy(tor ? u.torO.value : g.p.welt);
      tu.zeigt = uhr;
    }
  }
  function zielBild(dt) {
    const g = Object.values(griff).find((g) => g?.art === 'punkt'),
      auf_ = !!g?.torDa;
    if (!g) {
      tu.g = null;
      tu.tor = false;
    }
    u.torK.value = zu(u.torK.value, auf_ ? 1 : 0, dt, auf_ ? 5 : 3);
    u.torF.value = zu(u.torF.value, tu.tor ? klemm(tu.t / 0.8) : 0, dt, 14);
    torName ??= schild([{ t: T('Werkstatt'), px: 44, dick: 600, farbe: '#ffe0b0', zeilen: 1 }], { breit: 400, em: 1.35, dunst: 0.5 });
    const nun = uhr - (tu.zeigt ?? -9) < 0.06 && !!g;
    if (auf_) {
      const d = u.torO.value.distanceTo(gast);
      torName.stelle(u.torO.value, d, gast, 0.235);
    }
    torName.soll = auf_ && !(nun && tu.tor) ? 1 : 0;
    if (tu.schild) {
      tu.schild.soll = nun ? 1 : 0;
      if (nun) {
        const d = tu.wo.distanceTo(gast);
        tu.schild.stelle(tu.wo, d, gast, tu.tor ? 0.235 : d * 0.06);
        felder.push(feld(tu.schild));
      }
    }
    if (auf_) felder.push(feld(torName));
  }
  let torName = null;
  // B or Y while holding: back to where it was. If it was hardly moved, back to the place the map itself gives it.
  const zurueck = (g) => {
    const kaum = g.p.sollOrt.distanceTo(g.alt) < 0.12;
    g.p.haelt = false;
    g.p.sollOrt.copy(g.alt);
    for (const m of g.mit) m.p.sollOrt.copy(m.alt);
    if (kaum) sende({ platz: g.p.id, ort: null, mit: g.mit.map((m) => [m.p.id, null]) });
    g.p.stoss = 0.6;
    klang?.ton?.(57, 0.08);
  };
  const sende = (v) => fetch(adresse, { method: 'POST', body: JSON.stringify(v) }).catch(() => {});
  const zoomeUm = (faktor, p) => {
    const s = klemm(soll.s * faktor, 0.22, 9),
      k = s / soll.s;
    soll.p.sub(p).multiplyScalar(k).add(p);
    soll.s = s;
  };
  const dreheUm = (w, p) => {
    soll.p.sub(p).applyAxisAngle(Y, w).add(p);
    soll.w += w;
  };
  const amRad = (e) => {
    if (!offen) return;
    rad -= e.deltaY * 0.0016;
  };
  addEventListener('wheel', amRad, { passive: true });

  let heimAb = 0,
    hub = 0;
  const hinzu = (p) => {
    const d = new V().subVectors(p, gast).setY(0);
    return d.lengthSq() > 0.09 ? d.normalize() : null;
  }; // hub = how far the map has risen so that a low point comes up to his eyes
  // The place from which the whole map lies well in view: every point with its words inside a calm field of sight, his eyes a little below its middle.
  // The map has a flat side, so he stands before one of its two faces: from near the one he is on, from far the one that needs the least turning.
  const HALB = Math.tan(35 * GRAD),
    OBEN = Math.tan(24 * GRAD);
  let schau = null,
    vorher = null,
    rueck = null;
  function ausblick() {
    const n = new V(Math.sin(soll.w), 0, Math.cos(soll.w)),
      q = new V(-n.z, 0, n.x),
      l = [...punkte.values()]
        .filter((p) => !p.fertig)
        .map((p) => new V().copy(p.sollOrt).applyAxisAngle(Y, soll.w).multiplyScalar(soll.s));
    if (!l.length) l.push(new V());
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    for (const p of l) {
      const x = p.dot(q);
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, p.y);
      y1 = Math.max(y1, p.y);
    }
    const xm = (x0 + x1) / 2,
      ym = (y0 + y1) / 2 - 0.1;
    const mitte = new V().copy(soll.p).addScaledVector(q, xm);
    mitte.y += ym;
    _a.subVectors(gast, mitte).setY(0);
    const s = (_a.length() < 9 ? _a.dot(n) : -blickR.dot(n)) < 0 ? -1 : 1;
    let d = punkte.size < 9 ? 3.3 : 2.2;
    /* the first points find their place around the middle without anybody having to turn */ for (const p of l)
      d = Math.max(d, s * p.dot(n) + (Math.abs(p.dot(q) - xm) + 0.3) / HALB, s * p.dot(n) + (Math.abs(p.y - ym) + 0.25) / OBEN);
    n.multiplyScalar(s);
    const ort = new V().copy(mitte).addScaledVector(n, d);
    ort.y = Math.max(1.2, mitte.y - d * 0.05);
    return { ort, mitte, weit: d, blick: n.clone().negate() };
  }
  const zumAusblick = () => {
    if (soll.s > 1.2 || soll.s < 0.8) zoomeUm(1 / soll.s, lage.p);
    soll.p.y -= hub;
    hub = 0;
    schau = ausblick();
    return !!api.flug?.zu({ ziel: schau.ort, abstand: 0, blick: schau.blick });
  };
  const zuMitPanel = () => {
    const m = globalThis.raum?.menue;
    if (m?.offen) m.schliesse();
  }; // an open panel would stay behind, and under it the map is silent
  let hinAb =
    -1; /* the flight to the view over the map waits until he stands in the open: -1 = nothing waits, else the seconds it has been free */
  // the land that has grown in this room carries the map: it rises with it, and he with the map
  let grund = 0,
    hebt = false;
  const api = {
    get grundHoehe() {
      return grund;
    },
    grund(h) {
      if (Math.abs(h - grund) > 0.05) {
        soll.p.y += h - grund;
        grund = h;
        hebt = offen && !!schau;
      }
      if (hebt && !api.flug?.fliegt) {
        hebt = false;
        if (offen) zumAusblick();
      }
    },
    waechst() {
      if (!schau || api.flug?.fliegt || gast.distanceTo(schau.ort) > 0.7) return;
      const vor = schau,
        n = ausblick();
      if (n.weit > vor.weit + 0.35) zumAusblick();
    },
    nimm,
    hat,
    lage,
    punkte,
    wege,
    u,
    teile,
    flug,
    frei: null /* () => may he be flown now? (raum.js) */,
    get offen() {
      return offen;
    },
    get greift() {
      return !!(griff.left || griff.right || griff.maus);
    },
    get fokus() {
      return fokus?.id ?? null;
    },
    get hub() {
      return hub;
    },
    get bei() {
      return bei?.id ?? null;
    },
    get karte() {
      return karte;
    },
    haende: null,
    folgen,
    get folgt() {
      return folge.an ? folge.liste.map((e) => ({ id: e.p?.id ?? null, wie: e.wie, k: e.schild.k })) : null;
    },
    get tut() {
      return tu.g && { q: tu.q?.id ?? null, tor: tu.tor, voll: tu.voll };
    },
    get haeltPunkt() {
      return Object.values(griff).some((g) => g.art === 'punkt');
    },
    get weitWeg() {
      return gast.distanceTo(schau?.mitte ?? lage.p) > (schau ? schau.weit + 2 : 7) * Math.max(1, lage.s) || !!bei;
    },
    // where the being of the AI may stand while the visitor is at a point: beside it, on the side with fewer strands, clear of the words. null = the map does not mind
    neben(name, aus = nebenan) {
      const p = juwel.p,
        ab = { orb: 0.34, galaxie: 0.75, schwarm: 1 }[name] ?? 0.6;
      if (!p || !offen || juwel.k < 0.15) return null;
      const s = p.inhalt?.soll ? Math.max(p.inhalt.w, p.titelSchild.w) / 2 : juwel.r;
      _a.subVectors(p.welt, gast).setY(0).normalize();
      if (auf.p === p && p.blaetter?.some(Boolean))
        return aus
          .set(-_a.z, 0, _a.x)
          .multiplyScalar(juwel.seite * (0.34 + ab * 0.9))
          .addScaledVector(_a, 0.35)
          .add(p.welt)
          .setY(p.welt.y + 0.26 + ab * 0.75);
      return aus
        .set(-_a.z, 0, _a.x)
        .multiplyScalar(juwel.seite * (Math.max(s, juwel.r) + ab))
        .addScaledVector(_a, 0.15)
        .add(p.welt);
    },
    get letztesZeig() {
      return letztesZeig;
    },
    get wandel() {
      return wandel;
    },
    stelle(p, w = 0, s = 1) {
      soll.p.copy(p);
      soll.w = w;
      soll.s = s;
      lage.p.copy(p);
      lage.w = w;
      lage.s = s;
      steht = true;
      for (const q of punkte.values()) nachWelt(q.lok, q.welt);
    },
    an(x) {
      if (x && wandelSoll) api.werdeOrte(null);
      if (x === offen) return;
      offen = x;
      if (x) api.offenSeit = uhr;
      if (x && !steht) {
        _a.copy(blickR).setY(0);
        if (_a.lengthSq() < 0.01) _a.set(0, 0, -1);
        _a.normalize();
        api.stelle(
          _b
            .copy(gast)
            .addScaledVector(_a, 4.9)
            .setY(Math.max(2.7, gast.y + 1)),
          Math.atan2(-_a.x, -_a.z),
        );
      }
      if (!x) folgen(null);
      if (!x)
        for (const s of ['left', 'right', 'maus']) {
          const g = griff[s];
          if (g?.art === 'punkt') {
            g.p.haelt = false;
            g.p.sollOrt.copy(g.alt);
            for (const m of g.mit) m.p.sollOrt.copy(m.alt);
          }
          delete griff[s];
        }
    },
    // the stage has changed to the map: he is carried to where all of it can be seen. heim() brings him back to where he was, unless he has gone somewhere else himself meanwhile.
    hin() {
      if (!offen) return false;
      if (api.frei && !api.frei()) {
        hinAb = 0;
        return false;
      }
      hinAb = -1;
      const f = api.flug?.fliegt;
      heimAb = 0;
      if (f && rueck && f === rueck.ziel) vorher = rueck.v;
      else if (!vorher) {
        const r = f ? api.flug.reise : null;
        vorher = r
          ? { ort: r.ziel.clone().setY(r.ziel.y + 1.7), blick: (r.blick ?? blickR).clone().setY(0).normalize() }
          : { ort: gast.clone(), blick: blickR.clone().setY(0).normalize() };
      }
      rueck = null;
      zuMitPanel();
      return zumAusblick();
    },
    heim(warte = 0.9) {
      const nah = schau && (gast.distanceTo(schau.mitte) < schau.weit + 12 || api.flug?.fliegt === schau.ort);
      if (!vorher || !nah) {
        vorher = null;
        heimAb = 0;
        return;
      }
      heimAb = uhr + warte;
      zuMitPanel();
    },
    get vorher() {
      return vorher;
    },
    get schau() {
      return schau;
    },
    get heimAb() {
      return heimAb;
    },
    // he has gone to the doors: no flight goes on behind his back, and the way back from the map is over. Whoever then opens a room with its map is flown to it
    vergiss() {
      if (api.flug?.fliegt) api.flug.halt();
      vorher = rueck = null;
      heimAb = 0;
      hinAb = offen ? 0 : -1;
    },
    // flies to a point; null or the core = back to where the whole map can be seen
    zeig(id) {
      const p = id && id !== 'kern' ? punkte.get(id) : null;
      if (!p) {
        zumAusblick();
        return;
      }
      nachWelt(p.sollOrt, _w);
      const h = Math.max(-hub, 1.95 - _w.y - (soll.p.y - lage.p.y));
      soll.p.y += h;
      hub += h;
      api.flug?.zu({
        ziel: (a) => {
          nachWelt(p.sollOrt, a);
          a.y -= 0.13;
          return a;
        },
        abstand: klemm(1.2 * lage.s, 0.85, 1.5),
        blick: hinzu(_w),
      });
      p.gerufen = uhr + 6;
      klang?.ton?.(69, 0.06);
    },
    // a live update: the new code takes over place, size and everything that is already there
    uebernimm(alt) {
      api.stelle(alt.lage.p, alt.lage.w, alt.lage.s);
      offen = alt.offen;
      grund = alt.grundHoehe ?? 0;
      u.da.value = alt.u.da.value;
      letztesZeig = alt.letztesZeig;
      hub = alt.hub ?? 0;
      vorher = alt.vorher ?? null;
      schau = alt.schau ?? null;
      heimAb = alt.heimAb ? uhr + 0.5 : 0;
      for (const [id, p] of punkte) {
        const q = alt.punkte.get(id);
        if (!q) continue;
        p.g = q.g;
        p.ab = 0;
        p.lok.copy(q.lok);
        p.farbe.copy(q.farbe);
        p.ausbauJetzt = q.ausbauJetzt;
        p.pruef = q.pruef;
        p.drin = q.drin;
        p.wartet = q.wartet;
        p.wandertAb = q.wandertAb ? uhr + 1 : 0;
      }
      for (const [id, w] of wege) {
        const v = alt.wege.get(id);
        if (v) {
          w.wuchs = v.wuchs;
          w.ab = 0;
        }
      }
    },
    // subjects fly as sparks to the places they become. orte = id => Vector3 or null; without it everything comes back. Can be turned round at any time.
    werdeOrte(orte, { dauer = 2.6 } = {}) {
      wandelFertig?.(false);
      if (orte) wandelZiele = orte;
      wandelSoll = orte ? 1 : 0;
      wandelDauer = dauer;
      return new Promise((ja) => {
        wandelFertig = ja;
      });
    },
    // one pointer in one picture; null = the map does not want it, else { weit } for the ray
    bediene(h, dt, zeiger) {
      if (!offen || wandel > 0.02) return null;
      const s = h.seite;
      hand[s] = uhr;
      let g = griff[s];
      if (g) {
        const mitGriff = g.taste === 'griff';
        if (g.art === 'punkt' && h.sinkt && !h.hand) {
          h.keinSinken = true;
          zurueck(g);
          delete griff[s];
          zeiger?.puls(h, 0.5, 90);
          return { weit: 0 };
        }
        if (mitGriff ? !h.fasst || !h.da : h.ende || !h.druck || !h.da) {
          delete griff[s];
          if (g.art === 'wartet' && uhr - g.t < 0.45 && h.da) {
            if (g.p) {
              api.zeig(g.p === bei && g.p.weit < 1.9 ? null : g.p.id);
              g.p.stoss = 1;
              zeiger?.puls(h, 0.5, 30);
              klang?.waehlt?.();
            }
          } else if (g.art === 'punkt') {
            g.p.haelt = false;
            const z = (o) => o.toArray().map((x) => +x.toFixed(3));
            if (tu.g === g && tu.voll) {
              const { q } = tu;
              lege(g);
              if (q) {
                sende({ verknuepfe: [g.p.id, q.id], an: !tu.da });
                q.stoss = 1;
              } else sende({ dran: g.p.id, an: !g.p.dran });
              g.p.stoss = 1;
              klang?.ton?.(69, 0.12);
              klang?.ton?.(tu.da ? 62 : 76, 0.1, 0, 0.12);
              zeiger?.puls(h, 0.8, 60);
              tu.g = null;
              return { weit: 0 };
            }
            if (g.p.sollOrt.distanceTo(g.alt) > 0.04)
              sende({ platz: g.p.id, ort: z(g.p.sollOrt), mit: g.mit.map((m) => [m.p.id, z(m.p.sollOrt)]) });
            else lege(g);
            g.p.stoss = 0.6;
            klang?.ton?.(62, 0.08);
          }
          return { weit: 0 };
        }
        if (g.art === 'wartet' && !zoom) {
          _a.copy(h.ort).addScaledVector(h.richt, g.d);
          if (_a.distanceTo(g.p0) > Math.max(0.07, g.d * 0.035) || (g.p && uhr - g.t > 0.45)) {
            if (g.p && g.p.art !== 'kern') {
              fasse(g, h);
              zeiger?.puls(h, 0.6, 40);
            } else g.art = 'karte';
          }
        }
        if (g.art === 'karte' && !zoom) {
          _a.copy(h.ort).addScaledVector(h.richt, g.d);
          soll.p.add(_b.subVectors(_a, g.p0));
          g.p0.copy(_a);
        }
        if (g.art === 'punkt') {
          // it hangs on the ray; stretching the arm pushes it away, pulling the hand in brings it closer, and so does the stick
          const sperre = globalThis.raum?.gehen?.sperre;
          if (s !== 'maus') {
            h.keinSinken = true;
            if (sperre) sperre[s] = true;
          }
          if (h.stick && Math.abs(h.stick.y) > 0.3) g.d = klemm(g.d * Math.exp(-h.stick.y * dt * 1.6), 0.15, 14);
          const arm = s === 'maus' ? 1 : 1 + (klemm(armlang(h) / g.arm, 0.4, 2.2) - 1) * 0.8,
            d = g.d < 0.5 ? g.d : klemm(g.d * arm, 0.3, 14);
          _a.copy(h.ort).addScaledVector(h.richt, d);
          if (_a.y < 0.25) _a.y = 0.25;
          nachKarte(_a.add(g.neben), _w);
          for (const x of ['x', 'y', 'z']) _w[x] = klemm(_w[x], -5.9, 5.9);
          g.p.sollOrt.copy(_w);
          for (const m of g.mit) {
            m.p.sollOrt.copy(m.ab).add(_w);
            for (const x of ['x', 'y', 'z']) m.p.sollOrt[x] = klemm(m.p.sollOrt[x], -5.9, 5.9);
          }
          g.p.zeigt = uhr;
          gezielt = g.p;
          ziel(g, h, dt, zeiger);
        }
        return { weit: g.art === 'karte' ? 0 : g.d };
      }
      // the open sheets lie before everything else: a name on them is a way to that point
      let blatt = null;
      if (auf.p)
        for (const q of auf.p.blaetter ?? []) {
          const x = q?.trifft(h);
          if (x && (!blatt || x.weit < blatt.weit)) {
            blatt = x;
            blatt.q = q;
          }
        }
      if (blatt) {
        const w = blatt.weg,
          q = w && punkte.get(w.id);
        if (q) {
          auf.weg = w;
          auf.wegQ = blatt.q;
          auf.wegT = uhr;
          q.zeigt = uhr;
          gezielt = q;
        }
        if ((w?.id ?? null) !== (h.kartenWeg ?? null)) {
          h.kartenWeg = w?.id ?? null;
          if (w) {
            zeiger?.puls(h, 0.15, 10);
            klang?.tipp?.();
          }
        }
        if (h.start && q) {
          api.zeig(q.id);
          q.stoss = 1;
          zeiger?.puls(h, 0.5, 30);
          klang?.waehlt?.();
        }
        return { weit: blatt.weit };
      }
      h.kartenWeg = null;
      if (h.fasstStart) {
        let p = null,
          best = 1e9;
        for (const q of punkte.values()) {
          if (q.g < 1 || q.art === 'kern' || !draussen(q)) continue;
          const d = Math.min(q.welt.distanceTo(h.ort), h.spitze ? q.welt.distanceTo(h.spitze) + 0.1 : 9);
          if (d < q.r + 0.16 && d < best) {
            best = d;
            p = q;
          }
        }
        p ??= ziele(h, h.kartenPunkt)?.p;
        if (p && p.art !== 'kern' && !p.haelt) {
          const g = (griff[s] = { t: uhr, p, d: p.welt.distanceTo(h.ort), p0: new V(), h, taste: 'griff' });
          fasse(g, h);
          zeiger?.puls(h, 0.7, 45);
          klang?.tipp?.();
          return { weit: g.d };
        }
      }
      const t = ziele(h, h.kartenPunkt);
      if (t?.p !== h.kartenPunkt) {
        h.kartenPunkt = t?.p ?? null;
        if (t) {
          zeiger?.puls(h, 0.12, 10);
          klang?.tipp?.();
        }
      }
      if (t && !(gezielt && gezielt.zeigt === uhr && !h.start)) {
        t.p.zeigt = uhr;
        gezielt = t.p;
      }
      if (h.start) {
        const d = t ? t.p.welt.distanceTo(h.ort) : Math.max(1.5, lage.p.distanceTo(h.ort));
        griff[s] = { t: uhr, p: t?.p ?? null, d, p0: new V().copy(h.ort).addScaledVector(h.richt, d), art: 'wartet', h };
        return { weit: t?.weit ?? 0 };
      }
      return t ? { weit: t.weit } : null;
    },
    bild(dt, zeit, l, blick, kiOrt, rede = 0) {
      gast.copy(l);
      blickR.copy(blick);
      if (kiOrt) ki.copy(kiOrt);
      uhr += dt;
      if (hinAb >= 0) {
        if (!offen) hinAb = -1;
        else if (!api.frei?.()) hinAb = 0;
        else if ((hinAb += dt) > 0.7) api.hin();
      }
      if (heimAb && uhr >= heimAb) {
        heimAb = 0;
        const v = vorher,
          f = api.flug?.fliegt;
        vorher = null;
        if (v && (!f || f === schau?.ort)) {
          const steht = v.ort.y < 2.15;
          rueck = { v, ziel: steht ? v.ort.clone().setY(0) : v.ort };
          api.flug?.zu({ ziel: rueck.ziel, abstand: 0, fuss: steht, blick: v.blick });
        }
      }
      u.uhr.value = uhr % 6283.18;
      u.rede.value = rede;
      u.da.value = zu(u.da.value, offen ? 1 : 0, dt, offen ? 2.2 : 4);
      const sicht = u.da.value > 0.01;
      for (const o of teile) o.visible = sicht;
      if (!sicht && !offen) {
        for (const o of alleSchilder) o.m.visible = false;
        return;
      }
      if (wandel !== wandelSoll) {
        wandel = klemm(wandel + (Math.sign(wandelSoll - wandel) * dt) / wandelDauer);
        if (wandel === wandelSoll) {
          wandelFertig?.(true);
          wandelFertig = null;
        }
      }
      // both hands: pull apart or push together, the way one opens a map; turning the hands turns it. What the visitor looks at stays where it is.
      // `haende` (hand.js) measures the pulling for the whole room; without it the map measures by itself
      const L = griff.left,
        Rr = griff.right,
        hz = api.haende?.zoom;
      let zug = null;
      if (api.haende) {
        if (hz) zug = { d: hz.faktor, w: hz.dreh ?? 0, m: _b.copy(hz.mitte).sub(gast), neu: hz.neu };
      } else if (L && Rr && L.art !== 'punkt' && Rr.art !== 'punkt') {
        _a.subVectors(Rr.h.ort, L.h.ort);
        zug = {
          d: Math.max(0.04, _a.length()),
          w: Math.atan2(-_a.z, _a.x),
          m: _b.addVectors(Rr.h.ort, L.h.ort).multiplyScalar(0.5).sub(gast),
        };
      }
      if (zug && offen) {
        if (!zoom || zug.neu) {
          let p = null,
            best = 0.86;
          for (const q of punkte.values()) {
            const c = _w.subVectors(q.welt, gast).normalize().dot(blickR);
            if (c > best) {
              best = c;
              p = q;
            }
          }
          zoom = { d: zug.d, w: zug.w, m: zug.m.clone(), um: (p ? p.welt : lage.p).clone() };
        }
        for (const g of [L, Rr]) if (g) g.art = 'zoom';
        zoomeUm(Math.pow(zug.d / zoom.d, 1.35), zoom.um);
        let dw = zug.w - zoom.w;
        dw = Math.atan2(Math.sin(dw), Math.cos(dw));
        if (Math.abs(dw) < 0.5) dreheUm(dw * 1.2, zoom.um);
        _w.subVectors(zug.m, zoom.m).multiplyScalar(2.4);
        soll.p.add(_w);
        zoom.um.add(_w);
        zoom.d = zug.d;
        zoom.w = zug.w;
        zoom.m.copy(zug.m);
      } else zoom = null;
      if (Math.abs(rad) > 0.001) {
        const x = rad * (1 - Math.exp(-dt * 10));
        rad -= x;
        zoomeUm(Math.exp(x), gezielt && uhr - gezielt.zeigt < 0.3 ? gezielt.welt : lage.p);
      }
      const f = 1 - Math.exp(-dt * 16);
      lage.p.lerp(soll.p, f);
      lage.w += (soll.w - lage.w) * f;
      lage.s *= Math.pow(soll.s / lage.s, f);
      for (let i = impulse.length - 1; i >= 0; i--) {
        const m = impulse[i];
        if (m.t > uhr) continue;
        if (m.p) {
          const p = punkte.get(m.p);
          if (p) {
            p.stoss = 1;
            klang?.ton?.([57, 62, 64, 69, 74, 76][p.i % 6], 0.05);
          }
        } else {
          const w = wege.get(m.w);
          if (w) {
            w.lauf = 0;
            w.richtung = m.r;
          }
        }
        impulse.splice(i, 1);
      }
      // what is in the middle of attention: the one pointed at, else the near one the visitor looks at. What hangs together with it stays bright, the rest steps back.
      for (const p of punkte.values()) p.drinnen = p.kinder = 0;
      for (const p of punkte.values()) {
        const h = p.art === 'thema' || p.art === 'kern' ? null : punkte.get(p.thema ?? 'kern');
        if (h && !p.vorschlag) {
          h.kinder++;
          if (p.drin >= 1) h.drinnen++;
        }
      }
      let nahe = null,
        wert = 0.9;
      for (const p of punkte.values()) {
        _a.subVectors(p.welt, gast);
        const d = _a.length();
        p.weit = d;
        p.fern = d / lage.s;
        p.seh = _a.divideScalar(Math.max(d, 0.01)).dot(blickR);
        if (p.fern < 2.1 && d < 2.6 && p.g >= 1 && draussen(p)) {
          const x = p.seh - d * 0.035 + (p === bei ? 0.05 : 0) + ((p.gerufen ?? 0) > uhr ? 0.15 : 0);
          if (x > wert - 0.06 && (!nahe || x > wert)) {
            nahe = p;
            wert = x;
          }
        }
      }
      bei = nahe;
      if ((bei?.id ?? null) !== blickWar && uhr - (api.gemeldet ?? -9) > 1.2) {
        blickWar = bei?.id ?? null;
        api.gemeldet = uhr;
        sende({ blick: blickWar });
      }
      const frageDa = !!offeneFrage(),
        zeigt = gezielt && uhr - gezielt.zeigt < 0.12 ? gezielt : null;
      fokus = folge.an ? null : (zeigt ?? bei);
      const nachbar = new Set(),
        kette = new Set();
      if (fokus && fokus.art !== 'kern') {
        nachbar.add(fokus.id);
        const geh = (id, tief) => {
          if (tief > 6) return;
          for (const w of wege.values())
            if (w.wie === 'braucht' && w.von === id && !kette.has(w)) {
              kette.add(w);
              nachbar.add(w.nach);
              geh(w.nach, tief + 1);
            }
        };
        geh(fokus.id, 0);
        for (const w of wege.values())
          if (w.von === fokus.id || w.nach === fokus.id) {
            kette.add(w);
            nachbar.add(w.von);
            nachbar.add(w.nach);
          }
      }
      {
        const j = juwel,
          p = bei && wandel < 0.02 && offen && !frageDa ? bei : null;
        if (j.p !== p) {
          j.k = Math.max(0, j.k - dt * 2.6);
          if (j.k === 0 || !j.p) {
            j.p = p;
            j.k = 0;
            if (p) {
              _a.subVectors(gast, p.welt);
              u.dreh.value = Math.atan2(_a.x, _a.z);
              let s = 0;
              _b.set(_a.z, 0, -_a.x).normalize();
              for (const w of wege.values())
                if (w.von === p.id || w.nach === p.id) {
                  _w.subVectors((w.von === p.id ? w.b : w.a).welt, p.welt);
                  const l = Math.max(0.3, _w.length()),
                    c = _w.dot(_b) / l;
                  s += (c * Math.abs(c)) / l;
                }
              j.seite = s > 0 ? -1 : 1;
            }
          }
        } else if (p) j.k = zu(j.k, klemm((2.05 - p.fern) / 0.5), dt, 2.6);
        if (j.p) {
          j.r = Math.min(Math.max(j.p.r * 1.1, j.p.art === 'thema' || j.p.art === 'kern' ? 0.19 : 0.15), Math.max(0.05, j.p.weit * 0.17));
          u.wen.value = j.p.i;
          u.rn.value = j.r;
        }
        u.juwel.value = j.k;
        for (const o of teile)
          if (o.name === 'wesen') o.visible &&= j.k > 0.01;
          else if (o.name === 'tor') o.visible &&= u.torK.value > 0.01;
          else if (o.name === 'folgen') o.visible &&= folge.liste.some((_, i) => u.fZ.value[i].w > 0.01);
      }
      const e = wandel,
        maxP = { n: 0 };
      for (let i = 0; i < N; i++) {
        const p = plaetzeP[i],
          j = i * 4;
        if (!p) {
          dp[j + 2 * N * 4 + 3] = 0;
          continue;
        }
        maxP.n = i + 1;
        if (p.geht) {
          p.da = zu(p.da, 0, dt, 3);
          p.titelSchild && (p.titelSchild.soll = 0);
          if (p.inhalt) p.inhalt.soll = 0;
          for (const s of p.blaetter ?? []) if (s) s.soll = 0;
          if (p.da < 0.01) {
            p.titelSchild?.weg();
            p.inhalt?.weg();
            faltZu(p);
            plaetzeP[i] = null;
            dp[j + 2 * N * 4 + 3] = 0;
            continue;
          }
        }
        if (uhr >= p.ab && offen) {
          if (p.g === 0) {
            p.von.copy(p.ausKern ? lage.p : ki);
            if (!p.ausKern) klang?.schaffe?.();
          }
          const war = p.g;
          p.g = Math.min(1, p.g + dt / (p.ausKern ? 1.1 : 1.9));
          if (war < 1 && p.g >= 1 && !p.ausKern) {
            p.stoss = 1;
            klang?.ton?.([57, 62, 64, 69, 74, 76][i % 6], 0.16);
          }
        }
        const gibt = p.g > 0 ? p.da : 0;
        p.lok.lerp(p.sollOrt, 1 - Math.exp(-dt * (p.haelt ? 18 : 3)));
        nachWelt(p.lok, p.welt);
        const a = p.zappel;
        p.welt.x += Math.sin(uhr * 0.31 + a) * 0.012;
        p.welt.y += Math.sin(uhr * 0.43 + a * 1.7) * 0.018;
        if (p.welt.y < 0.12) p.welt.y = 0.12;
        let da = gibt;
        // going home: along its strand in a turning curve, brighter and brighter, and the subject answers with a flash. While the visitor visits it, it stays outside.
        if (p === bei) p.besuch = uhr + 3;
        if (p.wartet && offen && p.g >= 1 && !p.wandertAb && u.da.value > 0.9)
          p.wandertAb = uhr + (p.wartet > 0 && uhr - (api.offenSeit ?? 0) < 4 ? 3.6 : 0.8) + p.wartet * 0.7;
        const rein =
            p.fertig &&
            p.haus &&
            ((p.drin === 1 && !p.wartet) || (p.wandertAb && uhr >= p.wandertAb) || (p.drin > 0 && !p.wartet)) &&
            (p.besuch ?? 0) < uhr &&
            (p.gerufen ?? 0) < uhr
              ? 1
              : 0,
          vorD = p.drin ?? 0;
        p.drin = klemm(vorD + (rein ? dt / 1.7 : -dt / 1.3));
        p.glut = 0;
        if (rein && vorD === 0)
          for (const w of wege.values())
            if (w.wie === 'teil' && w.nach === p.id) {
              w.lauf = 0;
              w.richtung = -1;
            }
        if (p.drin > 0 && p.haus) {
          const t = weich(p.drin);
          if (p.drin === 1 && vorD < 1) {
            p.wartet = 0;
            p.haus.stoss = 1;
            klang?.ton?.(76, 0.1);
            klang?.ton?.(83, 0.07, 0, 0.12);
            try {
              localStorage.setItem('karte.' + karte.id, Math.max(+localStorage.getItem('karte.' + karte.id) || 0, p.fertig));
            } catch {}
          }
          _w.copy(p.welt);
          const l = _w.distanceTo(p.haus.welt),
            b = Math.sin(t * Math.PI);
          p.welt.lerp(p.haus.welt, t);
          p.welt.y += b * l * 0.22;
          p.welt.x += Math.sin(t * 9 + a) * b * l * 0.1;
          p.welt.z += Math.cos(t * 9 + a) * b * l * 0.1;
          p.glut = b;
          da *= 1 - klemm((p.drin - 0.86) / 0.14);
        }
        // it comes forward because a decision would touch it, also out of the subject it has gone into
        p.vor = zu(p.vor ?? 0, p.folge ? 1 : 0, dt, p.folge ? 8 : 5);
        if (p.vor > 0.004) {
          if (p.folge) {
            p.vorOrt.lerp(p.folge.ort, 1 - Math.exp(-dt * 10));
            if (p.fertig) p.besuch = uhr + 0.1;
          }
          p.welt.lerp(_w.copy(p.vorOrt).setY(p.vorOrt.y + 0.012 * Math.sin(uhr * 1.3 + a)), p.vor);
          da = Math.max(da, gibt * p.vor);
        } else p.vor = 0;
        if (e > 0 && wandelZiele) {
          const th = p.art === 'thema' ? p.id : p.thema,
            o = th && wandelZiele(th),
            t = weich(e * 1.45 - (i % 9) * 0.05);
          if (o) {
            _a.copy(o);
            if (p.art !== 'thema') _a.add(_b.set(Math.sin(a) * 2, Math.cos(a * 1.3) * 1.4, Math.cos(a) * 2));
            _w.copy(p.welt);
            p.welt.lerp(_a, t);
            p.welt.y += Math.sin(t * Math.PI) * _w.distanceTo(_a) * 0.16;
            p.flog = t;
          } else da *= 1 - weich(e * 2.2);
        } else p.flog = 0;
        const gr = groesse(p) * Math.pow(lage.s, 0.45);
        p.r = gr * (1 + 7 * (p.flog ?? 0)) * (1 - 0.55 * weich(p.drin ?? 0)) * (1 + 0.7 * (p.glut ?? 0));
        if (p.vor > 0) p.r += (0.034 + 0.016 * p.gewicht - p.r) * p.vor;
        const nah = klemm((1.75 - p.fern) / 0.7) * (p === fokus || p === bei ? 1 : 0.35);
        p.nah = zu(p.nah, nah, dt, 5);
        p.hell = zu(
          p.hell,
          folge.an
            ? p.folge
              ? p.folge.wie === 'faellt'
                ? 0.55
                : 1.7
              : 0.1
            : frageDa && p.weit < 1.8
              ? 0.3
              : !fokus || nachbar.has(p.id) || fokus.art === 'kern'
                ? p === zeigt
                  ? 1.5
                  : 1
                : 0.34,
          dt,
          folge.an ? 9 : 4,
        );
        p.ausbauJetzt = zu(p.ausbauJetzt ?? 0, p.ausbau.hat / p.ausbau.von, dt, 1.2);
        if (uhr >= (p.pruefAb ?? 0))
          p.pruef = zu(p.pruef, p.pruefung?.ist === 'fraglich' ? 2 : p.pruefung?.ist === 'offen' ? 1 : 0, dt, 2.5);
        p.stoss = Math.max(0, p.stoss - dt * 1.1);
        p.wach = zu(p.wach ?? 1, p === fokus || p.g < 1 || p.stoss > 0 || nachbar.has(p.id) ? 1 : p.seh > 0.82 ? 0.55 : 0.16, dt, 2);
        p.hier = zu(p.hier, karte?.hier === p.id || (p.gerufen ?? 0) > uhr ? 1 : 0, dt, 2);
        _f.set(p.ton);
        if (p.art === 'frage' && p.stand === 'offen') _f.lerp(WARM, 0.85);
        p.farbe.r === 0 && p.farbe.g === 0 ? p.farbe.copy(_f) : p.farbe.lerp(_f, 1 - Math.exp(-dt * 3));
        const q = N * 4;
        dp[j] = p.welt.x;
        dp[j + 1] = p.welt.y;
        dp[j + 2] = p.welt.z;
        dp[j + 3] = p.r;
        dp[j + q] = p.farbe.r;
        dp[j + q + 1] = p.farbe.g;
        dp[j + q + 2] = p.farbe.b;
        dp[j + q + 3] = FORM[p.art] ?? 2;
        dp[j + 2 * q] = p.g;
        dp[j + 2 * q + 1] = p.nah;
        dp[j + 2 * q + 2] = p.hell * (1 + 2.6 * p.glut);
        dp[j + 2 * q + 3] = da;
        dp[j + 3 * q] = p.von.x;
        dp[j + 3 * q + 1] = p.von.y;
        dp[j + 3 * q + 2] = p.von.z;
        dp[j + 3 * q + 3] = p.vorschlag ? 1 : 0;
        dp[j + 4 * q] = p.ausbauJetzt;
        dp[j + 4 * q + 1] = p.pruef;
        dp[j + 4 * q + 2] = p.stoss * p.stoss;
        dp[j + 4 * q + 3] = p.hier;
        p.eigen = (p.eigen ?? a) + dt * p.wach;
        dp[j + 5 * q] = p.eigen;
        dp[j + 5 * q + 1] = p === juwel.p ? juwel.k : 0;
        p.voll = zu(p.voll ?? 0, p.kinder ? p.drinnen / p.kinder : 0, dt, 2);
        dp[j + 5 * q + 2] = p.voll;
        dp[j + 5 * q + 3] = Math.min(12, p.drinnen ?? 0);
      }
      let maxW = 0;
      for (let i = 0; i < M; i++) {
        const w = plaetzeW[i],
          j = i * 4,
          q = M * 4;
        if (!w) {
          dw[j + q + 3] = 0;
          continue;
        }
        maxW = i + 1;
        if (w.geht) {
          w.hell = zu(w.hell, 0, dt, 4);
          if (w.schild) w.schild.soll = 0;
          if (w.hell < 0.01) {
            w.schild?.weg();
            plaetzeW[i] = null;
            dw[j + q + 3] = 0;
            continue;
          }
        }
        if (uhr >= w.ab && w.a.g > 0.3 && w.b.g > 0.3) w.wuchs = Math.min(1.06, w.wuchs + dt / 1.1);
        if (w.lauf >= 0) {
          w.lauf += dt / 0.85;
          if (w.lauf > 1.15) w.lauf = -1;
        }
        w.stark2 = zu(w.stark2, w.stark, dt, 2);
        const dran = kette.has(w),
          h = folge.an
            ? w.a.folge && w.b.folge
              ? 1.1
              : w.a.folge || w.b.folge
                ? 0.2
                : 0.04
            : w.wie === 'teil'
              ? fokus && fokus.art !== 'kern' && !dran
                ? 0.3
                : 0.85
              : dran
                ? 1.35
                : w.lauf >= 0
                  ? 1
                  : fokus && fokus.art !== 'kern'
                    ? 0.1
                    : { braucht: 0.62, passt: 0.3, widerspricht: 0.8 }[w.wie];
        if (!w.geht) w.hell = zu(w.hell, h * (1 - 0.7 * Math.max(w.a.vorschlag ? 1 : 0, w.b.vorschlag ? 1 : 0)), dt, folge.an ? 9 : 4);
        _f.set(w.wie === 'widerspricht' ? ROT : w.wie === 'braucht' ? '#cfe2ff' : w.wie === 'passt' ? '#e9d3ff' : w.b.ton);
        if (w.wie === 'braucht') _f.lerp(w.b.farbe, 0.35);
        dw[j] = w.a.i;
        dw[j + 1] = w.b.i;
        dw[j + 2] = WIE[w.wie];
        dw[j + 3] = w.stark2;
        dw[j + q] = _f.r;
        dw[j + q + 1] = _f.g;
        dw[j + q + 2] = _f.b;
        dw[j + q + 3] = w.hell * drinHell(w) * Math.min(w.a.da, w.b.da) * (1 - 0.9 * weich(e * 2));
        dw[j + 2 * q] = w.wuchs;
        dw[j + 2 * q + 1] = w.lauf;
        dw[j + 2 * q + 2] = w.richtung;
        dw[j + 2 * q + 3] = w.saat;
        w.eigen = (w.eigen ?? w.saat * 50) + dt * (dran || w.lauf >= 0 ? 1 : 0.3);
        dw[j + 3 * q] = w.eigen;
      }
      gP.setDrawRange(0, maxP.n * SP);
      gW.setDrawRange(0, maxW * SW);
      tp.needsUpdate = tw.needsUpdate = true;
      worte(dt, zeigt);
    },
  };

  // which words may be seen: sorted by importance, and none may lie over another. A word that is already there has the older right, so nothing flickers.
  const unter = (p) =>
      p.r * 1.25 +
      (p === juwel.p ? (juwel.r * (p.art === 'thema' ? 0.95 : p.art === 'entscheidung' ? 1.36 : 1.12) - p.r * 1.25) * weich(juwel.k) : 0),
    felder = [];
  const passt = (b) => {
    for (const f of felder) if (Math.abs(b.x - f.x) < (b.w + f.w) / 2 && Math.abs(b.y - f.y) < (b.h + f.h) / 2) return false;
    return true;
  };
  const feld = (s, p) => {
      _a.subVectors(s.m.position, gast);
      const d = Math.max(0.1, _a.length());
      return {
        x: Math.atan2(_a.dot(_rechts), _a.dot(_vorn)),
        y: Math.asin(klemm(_a.y / d, -1, 1)),
        w: (s.w / d) * 0.94,
        h: (s.h / d) * 0.86,
      };
    },
    _rechts = new V(),
    _vorn = new V();
  // The sheets of the point the visitor is at. They stand still in the room, left and right of the words in the middle, turned towards him: he turns his head to read, they do not run after him.
  function blattlage(dt) {
    const p =
      bei &&
      !folge.an &&
      !offeneFrage() &&
      bei === juwel.p &&
      juwel.k > 0.4 &&
      !bei.haelt &&
      bei.fern < 1.75 &&
      bei.weit < 2.4 &&
      wandel < 0.02 &&
      offen
        ? bei
        : null;
    if (auf.p !== p) {
      auf.p = p;
      auf.seit = uhr;
      auf.stehtAb = 0;
      auf.weg = null;
    }
    for (const q of punkte.values())
      if (q !== p && q.blaetter) {
        let da = false;
        for (const s of q.blaetter)
          if (s) {
            s.soll = 0;
            da ||= s.k > 0.02;
          }
        if (!da) faltZu(q);
      }
    if (!p) return;
    const l = blaetter(p);
    if (!auf.stehtAb && !api.flug?.fliegt && uhr - auf.seit > 0.3 && Math.abs(soll.p.y - lage.p.y) < 0.02) auf.stehtAb = uhr;
    if (!auf.stehtAb) return;
    const neu = auf.gesetzt !== p || l.some((s) => s && !s.gesetzt) || auf.von.distanceTo(gast) > 0.55 || auf.wo.distanceTo(p.welt) > 0.2;
    if (neu) {
      const weg = auf.gesetzt !== p || auf.von.distanceTo(gast) > 0.55 || auf.wo.distanceTo(p.welt) > 0.2;
      auf.gesetzt = p;
      auf.von.copy(gast);
      auf.wo.copy(p.welt);
      _a.subVectors(p.welt, gast);
      const d = Math.max(0.8, Math.hypot(_a.x, _a.z)),
        w = Math.atan2(_a.x, _a.z),
        m = inhalt(p),
        halb = (q) => Math.atan((q.W * Math.tan(q.em * GRAD)) / 48 / 2);
      l.forEach((s, i) => {
        if (!s) return;
        const seite = i ? -1 : 1,
          dreh =
            w +
            seite *
              Math.max(
                23 * GRAD,
                Math.max(halb(m), halb(p.titelSchild), Math.atan((juwel.r * (p.art === 'thema' ? 1.45 : 1.15)) / d)) + halb(s) - 1.5 * GRAD,
              );
        const h = (s.H * Math.tan(s.em * GRAD) * d) / 48;
        _b.set(gast.x + Math.sin(dreh) * d, p.welt.y + Math.max(0.09 * d, h / 2 - 0.13 * d), gast.z + Math.cos(dreh) * d);
        s.stelle(_b, d, gast, 0);
        if (weg) s.k = 0;
        s.gesetzt = true;
      });
    }
    const an = auf.weg && uhr - auf.wegT < 0.1 ? auf.weg : null;
    l.forEach((s, i) => {
      if (!s) return;
      s.soll = uhr - auf.stehtAb > (i ? 0.55 : 0.2) ? 1 : 0;
      if (s.soll) felder.push(feld(s));
      s.m.material.uniforms.band.value.set(...(an && auf.wegQ === s ? [an.y0 - 4, an.y1 + 6] : [-1, -1]));
    });
  }
  function worte(dt, zeigt) {
    felder.length = 0;
    _vorn.copy(blickR).setY(0).normalize();
    _rechts.set(-_vorn.z, 0, _vorn.x);
    zielBild(dt);
    folgeBild(dt);
    {
      const w = offeneFrage();
      if (w) {
        const m = w.titel.m.position,
          n = w.frage.varianten.length;
        _a.subVectors(m, gast);
        const x = Math.atan2(_a.dot(_rechts), _a.dot(_vorn));
        felder.push({ x, y: -0.13, w: Math.max(1.0, (n - 1) * 0.39 + 0.42), h: 0.84 });
      }
    }
    // no word may lie over the being, nor over the one who stands beside it
    if (juwel.p && juwel.k > 0.3) {
      const q = juwel.p,
        d = Math.max(0.1, q.weit),
        feldUm = (o, b, h) => {
          _a.subVectors(o, gast);
          const l = Math.max(0.1, _a.length());
          felder.push({ x: Math.atan2(_a.dot(_rechts), _a.dot(_vorn)), y: Math.asin(klemm(_a.y / l, -1, 1)), w: b / l, h: h / l });
        };
      blattlage(dt);
      feldUm(q.welt, juwel.r * 1.9, juwel.r * 1.6);
      if (ki.distanceTo(q.welt) < 1.6) feldUm(ki, 0.46, 0.46);
    } else blattlage(dt);
    const liste = [];
    for (const p of punkte.values()) {
      const s = p.titelSchild;
      if (!s) continue;
      const gross = p.art === 'kern' || p.art === 'thema',
        weit = gross ? 16 : 3.0 + 1.3 * p.gewicht;
      s.soll = 0;
      if (p.inhalt) p.inhalt.soll = 0;
      if (
        folge.an ||
        p.vor > 0.05 ||
        p.g < 0.98 ||
        !draussen(p) ||
        p.seh < 0.25 ||
        !(p.fern < weit || p === zeigt || p.hier > 0.5 || p === fokus)
      )
        continue;
      liste.push([
        (p === zeigt ? 9 : 0) +
          (p === bei ? 10 : 0) +
          (p.hier > 0.5 ? 3 : 0) +
          (gross ? 2.5 : 0) +
          p.gewicht +
          1.6 / Math.max(0.4, p.fern) +
          (s.k > 0.3 ? 0.5 : 0),
        p,
      ]);
    }
    liste.sort((a, b) => b[0] - a[0]);
    let zahl = 0,
      inhalte = 0;
    for (const [, p] of liste) {
      if (zahl >= 26) break;
      const s = p.titelSchild;
      s.stelle(p.welt, p.weit, gast, unter(p));
      const f = feld(s);
      if (!passt(f)) continue;
      const voll = (p === zeigt || (p === bei && p.fern < 1.75 && p.weit < 2.4)) && !p.haelt && inhalte < 2;
      felder.push(f);
      if (voll) {
        const q = inhalt(p);
        q.stelle(p.welt, p.weit, gast, unter(p) + s.h * 0.86);
        const fq = feld(q);
        if (p === bei || passt({ ...fq, y: fq.y - 0.004, h: fq.h * 0.8 })) {
          q.soll = 1;
          inhalte++;
          felder.push(fq);
        }
      }
      s.soll = 1;
      zahl++;
    }
    let n = 0;
    for (const w of wege.values()) {
      if (w.schild) w.schild.soll = 0;
      if (
        !w.weil ||
        w.wie === 'teil' ||
        !fokus ||
        fokus.fern > 3.4 ||
        n >= 4 ||
        (auf.p && auf.stehtAb) ||
        folge.an ||
        (w.von !== fokus.id && w.nach !== fokus.id) ||
        w.wuchs < 1
      )
        continue;
      const o = w.von === fokus.id ? w.b : w.a,
        s = (w.schild ??= schild(
          [
            {
              t: weilText(w),
              px: 40,
              farbe: w.wie === 'widerspricht' ? '#ffb3a6' : w.wie === 'braucht' ? '#d6e6ff' : '#ecdcff',
              zeilen: 3,
            },
          ],
          { breit: 430, em: 1.12, dunst: 0.45 },
        ));
      const l = Math.max(0.3, fokus.welt.distanceTo(o.welt));
      let f = null;
      for (const x of [s.stufe ?? 0, 0, 1, 2]) {
        _w.lerpVectors(fokus.welt, o.welt, Math.min(0.5 + 0.12 * x, ((0.62 + 0.35 * x) / l) * lage.s));
        _w.y += l * 0.07;
        s.stelle(_w, Math.max(0.45, _w.distanceTo(gast)), gast, 0);
        s.m.position.y += s.h / 2;
        f = feld(s);
        if (passt(f)) {
          s.stufe = x;
          break;
        }
        f = null;
      }
      if (!f) continue;
      felder.push(f);
      s.soll = 1;
      n++;
    }
    for (const s of alleSchilder) s.bild(dt);
  }
  if (quelle) {
    quelle.aufKonzept = nimm;
    nimm(quelle.konzept);
  } // the wire brings the map and every change of it
  api.raus = () => {
    if (quelle?.aufKonzept === nimm) quelle.aufKonzept = null;
    removeEventListener('wheel', amRad);
    for (const s of [...alleSchilder]) s.weg();
    gJ.dispose();
    mJ.dispose();
    gT.dispose();
    mT.dispose();
    gF.dispose();
    mF.dispose();
    tp.dispose();
    tw.dispose();
  };
  return api;
}
