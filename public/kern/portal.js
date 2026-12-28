// Portals: when Claude wants to show something, a light tears open in front of the visitor, and behind it hangs a picture or a living website. Done with it, the opening gathers itself up again.
// The opening is no plate: what is shown lies a hand's breadth BEHIND it, so it shifts against the rim when the head moves. Around it nebula, on the rim sparks, below it a few words.
// The news of what is open come from the server (portal.mjs) on the line of the wire; without the PC only pictures work.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, mobil, wuerfler, wieStoff, RAUSCH_BILD as RAUSCH, rauschBild, AUGE } from './luft.js';
import { T, sprache } from './sprache.js';
const V = THREE.Vector3,
  Q = THREE.Quaternion,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  weich = (x) => {
    x = klemm(x);
    return x * x * (3 - 2 * x);
  };
const TIEF = 0.13,
  RAND = 0.012,
  PLAETZE = 3,
  N = mobil ? 420 : 1300,
  STREIFEN = 655360,
  FEINST = mobil ? 1600 : 2560,
  SCHRIFT = '"Segoe UI", system-ui, sans-serif',
  AUF = 1.7,
  ZU = 1.15;
const AUS =
  '\n#include <colorspace_fragment>\n gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;'; // no film look here: colours of a page have to stay what they are
// the shape of the opening, the same for mist, rim and sparks: a fine slit that rises, widens to an eye and at last becomes a window with round corners
const FORM = /* glsl */ `uniform vec2 halb; uniform float auf; vec2 weite(){ float h=smoothstep(0.,.42,auf), b=smoothstep(.22,1.,auf); return max(vec2(.002),vec2(mix(.006*h,halb.x,b*b*(3.-2.*b)),halb.y*mix(h*.72,1.,b))); }
float ecke(vec2 s){ return min(s.x,s.y)*mix(1.,.16,smoothstep(.45,1.,auf)); } float rahmen(vec2 p,vec2 s,float r){ vec2 q=abs(p)-s+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }`;

function tafel(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d'),
    t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  return { g, t, w, h };
}
const kuerze = (g, t, breit) => {
  if (g.measureText(t).width <= breit) return t;
  while (t.length > 1 && g.measureText(t + ' …').width > breit) t = t.slice(0, -1);
  return t.trimEnd() + ' …';
};

// Everything heavy about a picture happens beside the room, in a worker: fetching, decoding, cutting into strips of plain numbers. The room itself only carries one small strip per frame to the card.
// Each strip has a mark (a sum over its points). What the card already holds is not carried again: when only a word lights up, only its strip travels.
function nebenan() {
  const laeuft = new Map(),
    wartet = new Map(),
    f = new OffscreenCanvas(1, 1),
    g = f.getContext('2d', { willReadFrequently: true }),
    schlaf = (ms) => new Promise((ja) => setTimeout(ja, ms));
  const zerlege = async (klumpen, { feinst, streifen }) => {
    let b = await createImageBitmap(klumpen);
    const k = Math.min(1, feinst / Math.max(b.width, b.height));
    if (k < 1) {
      const c = await createImageBitmap(b, {
        resizeWidth: Math.round(b.width * k),
        resizeHeight: Math.round(b.height * k),
        resizeQuality: 'high',
      });
      b.close();
      b = c;
    }
    const w = b.width,
      h = b.height;
    if (f.width !== w || f.height !== h) {
      f.width = w;
      f.height = h;
    } else g.clearRect(0, 0, w, h);
    g.drawImage(b, 0, 0);
    b.close();
    const alle = g.getImageData(0, 0, w, h).data.buffer,
      zahl = new Uint32Array(alle),
      hoch = Math.max(16, Math.floor(streifen / (w * 4) / 16) * 16),
      stuecke = [];
    for (let y = 0; y < h; y += hoch) {
      const bis = Math.min(h, y + hoch);
      let m = 2166136261;
      for (let i = y * w, e = bis * w; i < e; i++) m = Math.imul(m ^ zahl[i], 16777619) ^ (m >>> 15);
      stuecke.push({ y, h: bis - y, marke: m, daten: alle.slice(y * w * 4, bis * w * 4) });
    }
    let hell = 0,
      n = 0;
    const p = new Uint8Array(alle),
      lin = (v) => (v / 255) ** 2.2;
    for (let y = 5; y < h; y += 11)
      for (let x = 5; x < w; x += 11) {
        const i = (y * w + x) * 4;
        hell += 0.3 * lin(p[i]) + 0.6 * lin(p[i + 1]) + 0.1 * lin(p[i + 2]);
        n++;
      }
    return { w, h, stuecke, hell: n ? hell / n : 0 };
  };
  const lies = async (a) => {
    const { nr, leser, adresse, folgt } = a,
      gilt = () => laeuft.get(nr) === leser;
    let n = 0,
      fehl = 0;
    laeuft.set(nr, leser);
    while (gilt()) {
      let r = null;
      try {
        r = await fetch(folgt ? `${adresse}?n=${n}` : adresse, { cache: 'no-store' });
        if (!gilt()) return;
        if (folgt && r.status === 410) return;
        if (r.status !== 200) {
          if (!folgt) throw 0;
          await schlaf(60);
          continue;
        }
        const x = await zerlege(await r.blob(), a);
        if (!gilt()) return;
        n = +r.headers.get('x-n');
        fehl = 0;
        const fertig = new Promise((ja) => wartet.set(nr, ja));
        postMessage(
          { nr, leser, ...x },
          x.stuecke.map((s) => s.daten),
        );
        if (!folgt) return;
        await fertig;
      } catch {
        if (!gilt()) return;
        if (!folgt || ++fehl > 20) return postMessage({ nr, leser, fehler: true });
        await schlaf(500);
      }
    }
  };
  onmessage = ({ data: a }) => {
    if (a.weiter) {
      if (laeuft.get(a.nr) === a.leser) wartet.get(a.nr)?.();
      return;
    }
    wartet.get(a.nr)?.();
    wartet.delete(a.nr);
    if (a.halt) laeuft.delete(a.nr);
    else lies(a);
  };
}

class Portal {
  constructor(szene, nr) {
    this.nr = nr;
    this.g = new THREE.Group();
    this.g.visible = false;
    szene.add(this.g);
    const leer = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
    leer.needsUpdate = true;
    this.leer = leer;
    const u = (this.u = {
      ...geteilt,
      rauschBild,
      halb: { value: new THREE.Vector2(0.8, 0.5) },
      auf: { value: 0 },
      klar: { value: 0 },
      bild: { value: leer },
      uhr: { value: 0 },
      daempf: { value: 1 },
      zeig: { value: new V(0, 0, 0) },
      tropf: { value: new V(0, 0, 9) },
      lupe: { value: new V(0, 0, 1) },
      glut: { value: 0 },
      von: { value: new V() },
      unten: { value: 0 },
      horcht: { value: 0 },
      laut: { value: 0 },
      saat: { value: nr * 7.3 },
      ausLicht: { value: 0 },
    });
    // what one sees through the opening. It is solid (writes its depth), so that whatever flies behind it stays behind it.
    const blick = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        transparent: true,
        blending: THREE.NoBlending,
        depthWrite: true,
        fog: false,
        toneMapped: false,
        side: THREE.DoubleSide,
        uniforms: u,
        vertexShader: `varying vec3 o,k; ${FORM} void main(){ vec2 s=weite()+.06; o=vec3(position.xy*s,0.); k=(inverse(modelMatrix)*vec4(${AUGE},1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(o,1.); }`,
        fragmentShader: `varying vec3 o,k; ${FORM} ${RAUSCH} uniform sampler2D bild; uniform float klar,uhr,daempf,horcht,laut,saat,ausLicht; uniform vec3 zeig,tropf,lupe;
      void main(){ vec2 s=weite(); float r=ecke(s); float sd=rahmen(o.xy,s,r), wellt=smoothstep(-.14,-.10,sd); if(wellt>0.) sd+=(ra(vec3(o.xy*5.,uhr*.45+saat))-.5)*.03*wellt; if(sd>0.) discard; // the rim moves, farther in nothing of it can be seen and nothing is calculated
        vec3 d=normalize(o-k); float vorn=step(0.,k.z), lauf=1./max(abs(d.z),.12); vec2 q=o.xy+d.xy*lauf*${TIEF.toFixed(2)};
        vec2 g=halb*1.02; vec2 kante=abs(q)-g; float innen=-max(kante.x,kante.y); vec3 c=vec3(0.); float deckt=0.;
        if(klar>.001&&vorn>.5){ float n=klar>.995?0.:fb3(vec3(q*3.2,uhr*.25+saat)); float da=klar>.995?1.:smoothstep(n-.10,n+.16,klar*1.35-.25*length(q/halb)); float w=(1.-klar)*(1.-klar)*1.1; vec2 qq=mat2(cos(w),-sin(w),sin(w),cos(w))*q*(1.+.25*w); float t=tropf.z; vec2 zt=qq-tropf.xy; float lt=length(zt)+1e-4; if(t<1.) qq+=zt/lt*.010*(1.-t)*sin((lt-t*.55)*46.)*exp(-abs(lt-t*.55)*16.);
          vec2 uv=(qq/g*.5)/lupe.z+.5+lupe.xy; vec4 b=texture2D(bild,vec2(uv.x,1.-uv.y),-.4); vec2 hier=step(vec2(0.),uv)*step(uv,vec2(1.)); deckt=da*(innen>.043?1.:smoothstep(-.002,.030,innen-.012*ra(vec3(q*14.,uhr*.2+saat))))*b.a*hier.x*hier.y; c=b.rgb*daempf;
          if(zeig.z>.002){ float a=length(q-zeig.xy); c+=zeig.z*(vec3(1.,.62,.28)*(exp(-a*a*9000.)*1.3+.35*exp(-pow((a-.020)/.0035,2.)))); } }
        if(deckt<.995||ausLicht>.5){ // the nebula behind: three veils at different depths, each shifting on its own
          vec3 fern=vec3(.006,.008,.022); float wirbel=(1.-klar)*2.2; for(int i=0;i<3;i++){ float t=.25+float(i)*.55; vec2 p=o.xy+d.xy*lauf*t; float a=wirbel*exp(-length(p)*1.6)+uhr*.05*(1.-klar)+float(i); p=mat2(cos(a),-sin(a),sin(a),cos(a))*p; float n=fb3(vec3(p*(1.7+.5*float(i)),uhr*.07+float(i)*9.+saat)); vec3 f=i==0?vec3(.62,.22,.95):i==1?vec3(.12,.34,.95):vec3(1.,.42,.30); fern+=f*pow(smoothstep(.36,.86,n),1.6)*(.34-.07*float(i))*(1.+1.6*(1.-klar)*exp(-dot(o.xy,o.xy)*3.)); }
          vec2 z=(o.xy+d.xy*lauf*2.2)*26.; vec2 zi=floor(z); float st=hs(zi+saat); vec2 zs=fract(z)-.5-(vec2(hs(zi+3.1),hs(zi+7.7))-.5)*.7; fern+=mix(vec3(.75,.85,1.),vec3(1.,.8,.6),hs(zi+1.7))*step(.93,st)*exp(-dot(zs,zs)*90.)*(.15+1.3*pow(hs(zi+5.3),3.));
          if(horcht>.01){ float a=length(o.xy*vec2(1.,1.35)); float w=.5+.5*sin(a*34.-uhr*6.); fern+=horcht*vec3(.20,.62,1.)*(.05+.95*laut)*w*exp(-a*a*7.)*.8; }
          c=ausLicht>.5?fern*(1.-.55*deckt)+c*deckt:mix(fern,c,deckt); }
        float neu=1.-klar; c+=vec3(1.,.58,.32)*exp(sd*mix(90.,34.,neu))*(.34+.6*neu)+vec3(.45,.28,1.)*exp(sd*mix(26.,11.,neu))*(.12+.33*neu); gl_FragColor=vec4(c,1.); ${AUS} }`,
      }),
    );
    blick.renderOrder = 1;
    blick.frustumCulled = false;
    blick.raycast = () => {}; // after the images in the water, which are drawn without looking at depth and would otherwise shine through
    // first of all only its depth: sky and sea need not be calculated where the portal hides them, that pays for most of what it costs
    const vor = new THREE.Mesh(
      blick.geometry,
      new THREE.ShaderMaterial({
        colorWrite: false,
        fog: false,
        toneMapped: false,
        side: THREE.DoubleSide,
        uniforms: u,
        vertexShader: `varying vec2 p; ${FORM} void main(){ p=position.xy*weite(); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.); gl_Position.z+=.0004*gl_Position.w; }`,
        fragmentShader: `varying vec2 p; ${FORM} void main(){ vec2 s=weite(); if(rahmen(p,s,ecke(s))>-.02) discard; gl_FragColor=vec4(0.); }`,
      }),
    );
    vor.renderOrder = -30;
    vor.frustumCulled = false;
    vor.raycast = () => {};
    this.g.add(vor);
    // the glow on the rim: only a frame of triangles, nothing is calculated in the middle
    const e = [],
      ix = [];
    for (let i = 0; i < 4; i++) for (const a of [0, 1]) e.push([-1, 1, 1, -1][i], [-1, -1, 1, 1][i], a);
    for (let i = 0; i < 4; i++) {
      const a = i * 2,
        b = (i * 2 + 2) % 8;
      ix.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const eg = new THREE.BufferGeometry();
    eg.setAttribute('position', new THREE.Float32BufferAttribute(e, 3));
    eg.setIndex(ix);
    const saum = new THREE.Mesh(
      eg,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        toneMapped: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: u,
        vertexShader: `varying vec2 p; ${FORM} void main(){ vec2 s=weite(); float r=ecke(s); vec2 h=position.z<.5?max(vec2(0.),s-r*.35-.05):s+.30; p=position.xy*h; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,.002,1.); }`,
        fragmentShader: `varying vec2 p; ${FORM} ${RAUSCH} uniform float uhr,klar,glut,saat; void main(){ vec2 s=weite(); float d=rahmen(p,s,ecke(s)), n=ra(vec3(p*5.,uhr*.45+saat)), a=atan(p.y,p.x); d+=(n-.5)*.03; float lauf=.65+.35*sin(a*3.-uhr*1.1+n*3.), offen=1.-klar; float k=exp(-d*d*mix(d>0.?11000.:16000.,d>0.?6500.:9000.,offen))*(.42+.60*offen+.7*glut)*lauf*(.35+1.1*n), h=d>0.?exp(-d*13.)*(.055+.17*offen+.14*glut)*(.4+.9*n)*smoothstep(.30,.12,d):0.; vec3 c=vec3(1.,.66,.36)*k+mix(vec3(.45,.26,1.),vec3(1.,.45,.25),.25+.5*n)*h; gl_FragColor=vec4(c*smoothstep(0.,.05,auf),1.); ${AUS} }`,
      }),
    );
    saum.renderOrder = 3.4;
    saum.frustumCulled = false;
    saum.raycast = () => {};
    // sparks: they come flying from the AI, run along the rim, some let go and drift off; on closing they fly home again
    const z = wuerfler(31 + nr),
      pg = new THREE.BufferGeometry(),
      wer = new Float32Array(N * 4).map(() => z());
    pg.setAttribute('wer', new THREE.BufferAttribute(wer, 4));
    pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const fs = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      blending: THREE.AdditiveBlending,
      uniforms: u,
      vertexShader: `attribute vec4 wer; ${FORM} uniform float pix,uhr,klar,glut,unten; uniform vec3 von; varying vec3 f;
      void main(){ vec2 s=weite(); float r=ecke(s), offen=1.-klar, frei=step(.72,wer.y); float t=fract(uhr*(.10+.16*wer.z)+wer.w), a=(wer.x+uhr*(.020+.05*wer.z)*(1.+1.5*offen)*(wer.y<.5?1.:-1.))*6.28318; vec2 e=vec2(cos(a),sin(a)); vec2 q=e/max(abs(e.x),abs(e.y))*s, i=clamp(q,-(s-r),s-r), aus=normalize(q-i+e*.0001); q=i+aus*r;
        vec2 streu=vec2(wer.z-.5,wer.w-.5); vec3 P=vec3(q+aus*(streu.x*.035+frei*t*(.10+.28*wer.z)*(1.+offen)),streu.y*.06+frei*sin(t*5.+wer.x*30.)*.07*t); P.y+=frei*t*t*.10; P=(modelMatrix*vec4(P,1.)).xyz;
        float an=smoothstep(wer.z*.42,wer.z*.42+.30,auf); vec3 start=von+vec3(wer.x-.5,wer.y-.5,wer.w-.5)*.16; float bogen=sin(an*3.14159); P=mix(start,P,an*an*(3.-2.*an))+vec3(sin(wer.x*40.+an*5.),1.1+cos(wer.y*30.+an*4.),cos(wer.w*40.+an*5.))*bogen*(.05+.16*wer.w);
        float h=(.30+.9*wer.z*wer.z)*mix(1.,(1.-t)*smoothstep(0.,.12,t),frei)*(.7+.3*sin(uhr*7.+wer.w*50.))*(1.05+.55*offen+.8*glut)*smoothstep(0.,.05,auf); if(an<1.) h*=.55+.45*an;
        if(unten>.5){ P.y=-P.y; h*=.28; } vec4 ev=viewMatrix*vec4(P,1.); gl_Position=projectionMatrix*ev; float px=(.0052+.0095*pow(wer.w,6.))*projectionMatrix[1][1]*pix/max(-ev.z,.05); gl_PointSize=clamp(px,1.3,34.); f=mix(vec3(1.,.60,.26),vec3(.52,.36,1.),smoothstep(.55,.95,wer.y))*h*min(1.,px*px/1.7)*smoothstep(.10,.40,-ev.z)*1.5; if(h<.004) gl_Position=vec4(0.,0.,9.,1.); }`,
      fragmentShader: `varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(f*(exp(-d*22.)*.75+exp(-d*110.)*.9),1.); ${AUS} }`,
    });
    const funken = new THREE.Points(pg, fs);
    funken.renderOrder = 6.3;
    funken.frustumCulled = false;
    funken.raycast = () => {};
    this.g.add(blick, saum, funken);
    if (!mobil) {
      // its image in the water: the sparks, and the picture itself as a soft wavering light
      const b = new THREE.Points(pg, wieStoff(fs, { unten: { value: 1 } }));
      b.material.depthTest = false;
      b.renderOrder = -9.9;
      b.frustumCulled = false;
      b.raycast = () => {};
      this.g.add(b);
      const w = new THREE.Mesh(
        blick.geometry,
        new THREE.ShaderMaterial({
          transparent: true,
          depthTest: false,
          depthWrite: false,
          fog: false,
          toneMapped: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          uniforms: u,
          vertexShader: `varying vec2 p; varying float tief; ${FORM} uniform float uhr; void main(){ p=position.xy*(weite()+.25); vec4 w=modelMatrix*vec4(p,0.,1.); tief=w.y; w.y=-w.y; w.x+=sin(w.y*17.+uhr*1.7)*.022; gl_Position=projectionMatrix*viewMatrix*w; }`,
          fragmentShader: `varying vec2 p; varying float tief; ${FORM} uniform sampler2D bild; uniform float klar,daempf,uhr; void main(){ vec2 s=weite(); float d=rahmen(p,s,ecke(s)); float m=smoothstep(.20,-.22,d)*smoothstep(0.,.05,auf); if(m<.004||tief<0.) discard; vec2 uv=p/halb*.5+.5+vec2(0.,sin(p.y*40.+uhr*2.3)*.012); vec3 c=textureLod(bild,vec2(uv.x,1.-uv.y),4.6).rgb*daempf*klar+vec3(.20,.10,.34)*(1.-klar)*.8; gl_FragColor=vec4(c*m*.17*exp(-tief*.22),1.); ${AUS} }`,
        }),
      );
      w.renderOrder = -9.8;
      w.frustumCulled = false;
      w.raycast = () => {};
      this.g.add(w);
    }
    // the strip below: title, where it comes from, back, close. The two signs wake up when the visitor points here.
    const t = (this.worte = tafel(1024, 96)),
      us = (this.us = { t: { value: t.t }, da: { value: 0 }, wach: { value: 0 }, heiss: { value: new V() } });
    this.leiste = new THREE.Mesh(
      new THREE.PlaneGeometry(1.28, 0.12),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        toneMapped: false,
        uniforms: us,
        vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float da,wach; uniform vec3 heiss; float strich(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.)); }
        void main(){ vec4 b=texture2D(t,u); vec2 p=vec2((u.x-.5)*1.28,(u.y-.5)*.12); float dunst=.62*smoothstep(1.,.5,abs(u.x-.5)*2.)*smoothstep(1.,.3,abs(u.y-.5)*2.); vec3 c=mix(vec3(.004,.005,.014),b.rgb/max(b.a,.001),b.a); float a=max(b.a,dunst);
          vec2 r=p-vec2(.585,0.), l=p+vec2(.585,0.); float x=min(strich(r,vec2(-.016),vec2(.016)),strich(r,vec2(-.016,.016),vec2(.016,-.016))), z=min(strich(l,vec2(.010,.018),vec2(-.010,0.)),strich(l,vec2(-.010,0.),vec2(.010,-.018)))+(1.-heiss.z)*9.;
          float kx=smoothstep(.0042,.0020,x), kz=smoothstep(.0042,.0020,z), hx=exp(-dot(r,r)*900.)*heiss.y, hz=exp(-dot(l,l)*900.)*heiss.x*heiss.z; float k=max(kx,kz)*(.35+.65*wach); c=mix(c,vec3(1.,.90,.76),k); c+=vec3(1.,.52,.22)*(hx+hz)*.9; a=max(a,max(k,(hx+hz)*.8)); gl_FragColor=vec4(c,a*da); ${AUS} }`,
      }),
    );
    this.leiste.renderOrder = 9.5;
    this.leiste.frustumCulled = false;
    this.leiste.raycast = () => {};
    this.g.add(this.leiste);
    // words in the middle: what was heard, or why there is nothing to see
    const m = (this.mitte = tafel(1024, 256));
    this.um = { t: { value: m.t }, da: { value: 0 } };
    this.rede = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.3),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        toneMapped: false,
        uniforms: this.um,
        vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float da; void main(){ vec4 b=texture2D(t,u); vec2 q=(u-.5)*2.; float s=.5*exp(-dot(q*vec2(1.,1.2),q*vec2(1.,1.2))*2.2); gl_FragColor=vec4(mix(vec3(.004,.005,.014),b.rgb/max(b.a,.001),b.a),max(b.a,s)*da); ${AUS} }`,
      }),
    );
    this.rede.position.z = 0.012;
    this.rede.renderOrder = 9.4;
    this.rede.frustumCulled = false;
    this.rede.raycast = () => {};
    this.g.add(this.rede);
    this.frei();
  }
  frei() {
    this.id = null;
    this.d = null;
    this.ziel = 0;
    this.lauf = 0;
    this.klar = 0;
    this.da = false;
    this.n = 0;
    this.laedt = false;
    this.leser = 0;
    this.halbZiel = null;
    this.zoom = 1;
    this.schrieb = '';
    this.sagte = '';
    this.offenSeit = 0;
    this.g.visible = false;
  }
}

export function bauePortal(szene, maler, klang, draht, { adresse = './portale' } = {}) {
  const plaetze = Array.from({ length: PLAETZE }, (_, i) => new Portal(szene, i)),
    _a = new V(),
    _b = new V(),
    _q = new Q(),
    oben = new V(0, 1, 0);
  let liste = [],
    tot = false,
    uhr = 0;
  const griffe = new Map(),
    zusatz = new Map();
  const sende = (wo, d) => fetch(adresse + wo, { method: 'POST', body: JSON.stringify(d) }).catch(() => null);
  // ---- pictures: decoded beside the drawing, brought to the card in strips, one per picture of the headset, and shown only when whole
  const neueTextur = (w, h) => {
    const t = new THREE.FramebufferTexture(w, h);
    t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = 8;
    t.generateMipmaps = true;
    return t;
  };
  const wAdresse = URL.createObjectURL(new Blob([`(${nebenan})()`], { type: 'text/javascript' })),
    werker = new Worker(wAdresse);
  URL.revokeObjectURL(wAdresse);
  let leserZahl = 0,
    dran = 0;
  const zahlen = { bilder: 0, streifen: 0, gespart: 0, bytes: 0, ms: 0, max: 0 };
  werker.onmessage = ({ data: m }) => {
    const p = plaetze[m.nr];
    if (tot || !p || p.leser !== m.leser) return;
    if (m.fehler) {
      if (p.d?.art === 'bild') sagt(p, T('Das Bild lässt sich nicht öffnen'));
      return;
    }
    p.ankunft = m;
  };
  const halt = (p) => {
      p.leser = ++leserZahl;
      p.ankunft = null;
      werker.postMessage({ nr: p.nr, halt: true });
    },
    wirf = (p) => {
      for (const l of p.lager?.values() ?? []) l.forEach((t) => t.dispose());
      p.lager = null;
      p.vorn = null;
    };
  // two textures for every size (moving pictures are smaller than resting ones): one is seen, the other is being filled. Returns true when it has had its turn in this frame
  const trage = (p) => {
    const a = p.ankunft;
    if (!a) return false;
    const lager = (p.lager ??= new Map()),
      k = a.w + 'x' + a.h;
    let l = lager.get(k);
    if (!l) {
      for (const [x, alt] of lager)
        if (lager.size > 1 && !alt.includes(p.vorn)) {
          alt.forEach((t) => t.dispose());
          lager.delete(x);
        }
      lager.set(k, (l = []));
    }
    if (!a.ziel) {
      let t = l.find((t) => t !== p.vorn);
      if (!t) {
        t = neueTextur(a.w, a.h);
        t.marken = [];
        l.push(t);
        maler.initTexture(t);
        return true;
      }
      const neuer = (x) =>
        a.stuecke.filter((s, i) => {
          s.i = i;
          return x.marken[i] !== s.marke;
        });
      if (l.includes(p.vorn) && !neuer(p.vorn).length) {
        zahlen.gespart += a.stuecke.length;
        return fertig(p, a, p.vorn);
      }
      a.ziel = t;
      a.offen = neuer(t);
      if (!a.offen.length && t.halb) a.offen = a.stuecke.slice(-1);
      zahlen.gespart += a.stuecke.length - a.offen.length;
    }
    const t = a.ziel,
      s = a.offen.shift();
    if (s) {
      const q = new THREE.DataTexture(new Uint8Array(s.daten), a.w, s.h);
      q.colorSpace = THREE.SRGBColorSpace;
      t.halb = a.offen.length > 0;
      t.generateMipmaps = !t.halb;
      maler.copyTextureToTexture(q, t, null, _a.set(0, s.y, 0));
      t.marken[s.i] = s.marke;
      zahlen.streifen++;
      zahlen.bytes += s.daten.byteLength;
    }
    return a.offen.length ? true : fertig(p, a, t);
  };
  const fertig = (p, a, t) => {
    p.vorn = t;
    p.u.bild.value = t;
    p.ankunft = null;
    p.seiten = a.w / a.h;
    masse(p);
    p.da = true;
    p.licht = p.d.licht ? 1 : 1 - 0.48 * weich((a.hell - 0.12) / 0.55);
    /* a white page is glaring in the dark, its light is turned down softly */ zahlen.bilder++;
    werker.postMessage({ nr: p.nr, leser: p.leser, weiter: true });
    return true;
  };
  const lies = (p) => {
    halt(p);
    const d = p.d;
    if (!d || d.art === 'horcht') return;
    const seite = d.art === 'seite';
    werker.postMessage({
      nr: p.nr,
      leser: p.leser,
      folgt: seite,
      feinst: FEINST,
      streifen: STREIFEN,
      adresse: new URL(seite ? `${adresse}/bild/${d.id}` : (d.quelle ?? `${adresse}/bild/${d.id}?t=${d.stand}`), location.href).href,
    });
  };
  // ---- size: as large as reads well from its distance, never higher than a person
  const masse = (p) => {
    const horcht = p.d?.art === 'horcht',
      s = horcht ? 2 : klemm(p.seiten ?? p.d?.form ?? 1.45, 0.45, 2.6),
      flaeche = horcht ? 0.36 : p.d?.art === 'bild' ? 1.05 : 1.22;
    let w = Math.sqrt(flaeche * s) * 1.12,
      h = w / s;
    if (h > 1.35) {
      h = 1.35;
      w = h * s;
    }
    if (w > 2.1) {
      w = 2.1;
      h = w / s;
    }
    if (p.d?.gross) {
      h = s < 1 ? 1.62 : 1.42;
      w = h * s;
      if (w > 2.2) {
        w = 2.2;
        h = w / s;
      }
    }
    /* the thing he is making: as tall as a person, in the middle of the room */ p.halbZiel = new THREE.Vector2(w / 2 + RAND, h / 2 + RAND);
  };
  // ---- place: in front of where the visitor looks when it opens; further ones beside it, on a circle around him
  let gastOrt = new V(0, 1.7, 0),
    blickR = new V(0, 0, -1),
    orb = new V(1, 1.5, -1.5);
  const stelle = (p) => {
    masse(p);
    const h = p.halbZiel,
      fest = p.d.ort && api.platzVon?.(p.d.ort),
      weit = p.d.gross ? 2.15 : Math.max(1.55, h.x / Math.tan(0.47));
    if (fest) {
      p.g.position.copy(fest.mitte);
      _a.copy(fest.blick ?? gastOrt);
    } else {
      let w = Math.atan2(blickR.x, blickR.z) - (p.d.gross ? (api.seitlich ?? 0) : 0);
      const andere = plaetze.filter((x) => x !== p && x.id && x.ziel);
      for (let i = 0; i < 7; i++) {
        const v = w + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.3,
          frei = andere.every((x) => {
            const a = Math.atan2(x.g.position.x - gastOrt.x, x.g.position.z - gastOrt.z) - v,
              ab = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
            return ab > ((h.x + x.halbZiel.x) / weit) * 0.86 + 0.05;
          });
        if (frei) {
          w = v;
          break;
        }
        if (i === 6) w += andere.length * 1.1;
      }
      p.g.position.set(gastOrt.x + Math.sin(w) * weit, Math.max(gastOrt.y - 0.06, h.y + 0.3), gastOrt.z + Math.cos(w) * weit);
      _a.copy(gastOrt);
    }
    richte(p, _a);
  };
  const richte = (p, zu) => {
    _b.subVectors(zu, p.g.position);
    const w = Math.atan2(_b.x, _b.z),
      n = klemm(Math.atan2(_b.y, Math.hypot(_b.x, _b.z)), -0.6, 0.6) * 0.8;
    p.g.quaternion.setFromAxisAngle(oben, w).multiply(_q.setFromAxisAngle(_b.set(1, 0, 0), -n));
  };
  const oeffne = (p, d) => {
      p.frei();
      p.id = d.id;
      p.d = d;
      p.ziel = 1;
      p.seiten = null;
      p.u.lupe.value.set(0, 0, 1);
      p.u.bild.value = p.leer;
      p.offenSeit = uhr;
      stelle(p);
      p.u.halb.value.copy(p.halbZiel);
      p.u.von.value.copy(d.von ?? orb);
      p.g.visible = true;
      klang?.wandel?.(p.g.position, 'orb');
      lies(p);
    },
    schliesse = (p) => {
      if (!p.ziel) return;
      p.ziel = 0;
      halt(p);
      klang?.sprung?.();
    };
  const schreibe = (p) => {
    const d = p.d,
      wo = d.wo && d.wo !== d.titel ? d.wo : '',
      t = JSON.stringify([d.titel, wo, d.zustand]);
    if (t === p.schrieb) return;
    p.schrieb = t;
    const { g, t: b, w, h } = p.worte;
    g.clearRect(0, 0, w, h);
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.shadowColor = '#04030c';
    g.shadowBlur = 9;
    const F1 = `600 38px ${SCHRIFT}`,
      F2 = `500 32px ${SCHRIFT}`;
    g.font = F2;
    const b2 = wo ? Math.min(330, g.measureText(wo).width) : 0;
    g.font = F1;
    const a = kuerze(g, d.titel || (d.zustand === 'laedt' ? T('Öffnet sich …') : ''), w - 210 - (wo ? b2 + 28 : 0)),
      b1 = g.measureText(a).width;
    let x = (w - b1 - (wo ? b2 + (a ? 28 : 0) : 0)) / 2;
    g.fillStyle = '#fff4e4';
    g.fillText(a, x, h / 2 + 2);
    if (wo) {
      g.font = F2;
      g.fillStyle = '#c3b8e6';
      g.fillText(kuerze(g, wo, 330), x + b1 + (a ? 28 : 0), h / 2 + 3);
    }
    b.needsUpdate = true;
  };
  const sagt = (p, text) => {
    p.sagt = text;
    if (!text || text === p.sagte) return;
    p.sagte = text;
    const { g, t, w, h } = p.mitte;
    g.clearRect(0, 0, w, h);
    g.font = `500 54px ${SCHRIFT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fff4e4';
    g.shadowColor = '#04030c';
    g.shadowBlur = 14;
    const z = [''];
    for (const x of text.split(' ')) {
      if (z.at(-1) && g.measureText(z.at(-1) + ' ' + x).width > w - 60) z.push(x);
      else z[z.length - 1] += (z.at(-1) ? ' ' : '') + x;
    }
    const s = z.slice(-3);
    s.forEach((x, i) => g.fillText(kuerze(g, x, w - 40), w / 2, h / 2 + (i - (s.length - 1) / 2) * 70));
    t.needsUpdate = true;
  };
  // ---- the list from the server is the truth; what the visitor closes here goes at once and is told to the server
  let heim = null;
  const nimm = (l) => {
      liste = l;
      if (heim) {
        const d = l.find((d) => d.id === 'nachsehen');
        if (d) d.von = heim.clone();
      }
      const alle = [...l, ...zusatz.values()];
      if (folge && l.some((d) => d.id === folge.auf)) {
        const p = plaetze.find((p) => p.id === folge.von && p.ziel),
          d = l.find((d) => d.id === folge.auf);
        zusatz.delete(folge.von);
        alle.splice(0, alle.length, ...l, ...zusatz.values());
        if (p && !plaetze.some((x) => x.id === d.id && x.ziel)) {
          p.id = d.id;
          p.d = d;
          p.da = false;
          p.offenSeit = uhr;
          p.seiten = null;
          masse(p);
          sagt(p, '');
          lies(p);
        }
        folge = null;
      } // the listening portal becomes the one with the answer
      for (const p of plaetze) if (p.id && p.ziel && !alle.some((d) => d.id === p.id)) schliesse(p);
      for (const d of alle) {
        let p = plaetze.find((p) => p.id === d.id && p.ziel);
        if (p) {
          const alt = p.d;
          p.d = d;
          if (alt.art !== d.art || alt.stand !== d.stand || (d.art === 'seite' && alt.form !== d.form)) {
            p.neu = true;
            if (!(d.werk && alt.werk && p.vorn)) p.da = false;
            /* one more part has come: the old picture stays until the new one is there */ lies(p);
          }
          if (d.art === 'horcht') sagt(p, d.wort);
          else sagt(p, d.zustand === 'fehler' ? T(d.wort || 'Die Seite lässt sich nicht öffnen') : '');
          continue;
        }
        if (zuWar.get(d.id) === d.seit) continue;
        p = plaetze.find((p) => !p.id);
        if (!p || plaetze.some((x) => x.id === d.id && !x.ziel)) {
          spaeter = true;
          continue;
        }
        if (!api.darf && d.art !== 'horcht') {
          spaeter = true;
          continue;
        }
        /* a question or the panel is open: only one thing at a time rises before the visitor */ oeffne(p, d);
        if (d.wort) sagt(p, d.art === 'horcht' ? d.wort : T(d.wort));
      }
    },
    zuWar = new Map();
  let spaeter = false,
    folge = null;
  const weg = (p) => {
    if (!p?.id) return;
    zuWar.set(p.id, p.d.seit);
    if (zusatz.delete(p.id)) {
      if (p.id === 'zuruf') api.aufAbbruch?.();
    } else sende('/zu', { id: p.id });
    schliesse(p);
  };
  // ---- pointing, clicking, scrolling go to the server one after the other; what piles up meanwhile is put together
  const schicke = (p) => {
    const w = p.wunsch;
    if (!w || p.unterwegs) return;
    const d = w.klicks?.length
      ? { tu: 'klick', ...w.klicks.shift() }
      : w.zurueck
        ? ((w.zurueck = false), { tu: 'zurueck' })
        : Math.abs(w.rad ?? 0) > 1
          ? { tu: 'rad', dy: w.rad, x: w.x, y: w.y, ...(w.rad = 0) }
          : w.zeig
            ? ((w.zeig = false), { tu: 'zeig', x: w.x, y: w.y })
            : null;
    if (!d) return;
    p.unterwegs = true;
    const id = p.id;
    sende('/tu', { id, ...d }).then(() => {
      p.unterwegs = false;
      if (p.id === id) schicke(p);
    });
  };
  const punkt = (p, x, y) => {
    const h = p.u.halb.value,
      l = p.u.lupe.value;
    return { x: ((x / (h.x * 1.02)) * 0.5) / l.z + 0.5 + l.x, y: 1 - (((y / (h.y * 1.02)) * 0.5) / l.z + 0.5 + l.y) };
  };
  const _o = new V(),
    _d = new V(),
    _i = new THREE.Matrix4(),
    strahl = (p, ort, richt) => {
      _i.copy(p.g.matrixWorld).invert();
      _o.copy(ort).applyMatrix4(_i);
      _d.copy(richt).transformDirection(_i);
      return _o.z > 0.02 && _d.z < -0.05;
    };
  const api = {
    plaetze,
    platzVon: null,
    darf: true,
    aufAbbruch: null,
    nimm,
    get offen() {
      return plaetze.filter((p) => p.id && p.ziel).map((p) => ({ id: p.id, titel: p.d.titel, wo: p.d.wo, werk: p.d.werk === true }));
    },
    /* everything but the thing that is being built: that one is no window he has opened, it belongs to the room, and he talks while it stands there */ get fremd() {
      return this.offen.filter((p) => !p.werk);
    },
    /* the thing in front of him: words that belong to it stand to its right, the being waits to its left */ daneben(aus, tief = 0) {
      const p = plaetze.find((p) => p.id && p.ziel && p.d.werk);
      if (!p || api.seitlich) return null;
      _a.subVectors(p.g.position, gastOrt);
      if (_a.length() > 5 || _a.setY(0).normalize().dot(blickR) < 0.5) return null;
      return p.g.localToWorld(aus.set(p.halbZiel.x + 0.78, 0.12 - tief, 0.16));
    },
    seitlich: 0,
    /* where the big one stands from now on, for one beside the map */ rueckeWerk() {
      for (const p of plaetze)
        if (p.id && p.ziel && p.d.werk) {
          const o = p.g.position.clone(),
            q = p.g.quaternion.clone();
          stelle(p);
          p.nach = { o: p.g.position.clone(), q: p.g.quaternion.clone() };
          p.g.position.copy(o);
          p.g.quaternion.copy(q);
        }
    },
    /* it glides there */ zu(id) {
      for (const p of plaetze) if (p.id && p.ziel && (!id || p.id === id)) weg(p);
    },
    // something of the room itself in a portal, without the server: the listening (see zuruf.js)
    leg(d) {
      zusatz.set(d.id, { wo: '', titel: '', seit: zusatz.get(d.id)?.seit ?? Date.now(), stand: 0, zustand: 'da', ...d });
      nimm(liste);
    },
    lass(id) {
      if (zusatz.delete(id)) nimm(liste);
    },
    // for the other parts of the room: { bild: address of a picture } or { adresse: 'https://…' }, with titel and von (Vector3: where it comes out of and falls back into)
    zeige({ bild, adresse: a, titel = '', von = null }) {
      if (a) {
        heim = von;
        return this.oeffne({ seite: a, titel });
      }
      this.leg({ id: 'gezeigt', art: 'bild', titel, quelle: bild, stand: bild, seit: Date.now(), von: von?.clone() });
      return Promise.resolve(true);
    },
    schliesse() {
      this.zu();
    },
    // The visitor opens something himself: { suche: 'words' } or { seite: 'https://…' }
    async oeffne(d) {
      const r = await sende('/auf', d);
      if (!r?.ok) heim = null;
      return !!r?.ok;
    },
    folgt(von, auf) {
      folge = von ? { von, auf } : null;
    },
    // where a floating being may wait while it shows something: beside the opening
    neben(name, aus) {
      const ab = { orb: 0.34, galaxie: 0.75, schwarm: 1 }[name],
        da = plaetze.filter((p) => p.id && p.ziel);
      if (!ab || !da.length) return null;
      if (api.seitlich && da.every((p) => p.d.werk)) {
        _a.subVectors(da[0].nach?.o ?? da[0].g.position, gastOrt).setY(0);
        if (_a.lengthSq() < 0.04 || _a.length() > 5) return null;
        _a.normalize().applyAxisAngle(oben, api.seitlich * 1.8);
        return aus
          .copy(gastOrt)
          .addScaledVector(_a, 2.1)
          .setY(gastOrt.y - 0.12);
      }
      /* beside the map: it waits on the other side, so that nothing lies over the points */ let p = null;
      for (const x of da) {
        _a.subVectors(x.g.position, gastOrt);
        const l = _a.length();
        if (l < 4.5 && _a.setY(0).normalize().dot(blickR) > 0.78) x.gesehen = uhr;
        if (uhr - Math.max(x.gesehen ?? -9, x.offenSeit) < 2 && (!p || x.offenSeit > p.offenSeit)) p = x;
      }
      if (!p) return null;
      let seite = -1;
      for (const x of da) if (x !== p && p.g.worldToLocal(_a.copy(x.g.position)).x < 0) seite = 1;
      return p.g.localToWorld(aus.set(seite * (p.u.halb.value.x + ab * (p.d.werk ? 1.75 : 1)), 0.12, 0.1));
    }, // out of the way as long as the visitor looks at it, on the side where nothing else hangs
    haelt: (z) => griffe.has(z),
    // one hand in one picture. grenze = how far away something nearer lies. Returns null or { weit }: then the portal has taken the hand.
    bediene(z, dt, grenze, { puls, sperre }) {
      const g = griffe.get(z);
      if (g) {
        const p = g.p;
        if (!z.da || !p.ziel || p.id !== g.id) {
          griffe.delete(z);
          return null;
        }
        if (g.art === 'trage') {
          if (z.stick && Math.abs(z.stick.y) > 0.2) {
            g.weit = klemm(g.weit * (1 - z.stick.y * dt * 1.4), 0.7, 9);
          }
          if (sperre && z.seite !== 'maus') sperre[z.seite] = true;
          _a.copy(z.ort).addScaledVector(z.richt, g.weit).add(g.ab);
          _a.y = Math.max(_a.y, p.u.halb.value.y + 0.16);
          p.g.position.lerp(_a, 1 - Math.exp(-dt * 14));
          richte(p, gastOrt);
          p.glutZiel = 1;
          if (z.ende) griffe.delete(z);
          return { weit: g.weit };
        }
        const da = strahl(p, z.ort, z.richt);
        if (da) {
          const t = (_o.z + (g.leiste ? 0 : TIEF)) / -_d.z,
            x = _o.x + _d.x * t,
            y = _o.y + _d.y * t;
          g.weitJetzt = t;
          const dx = x - g.x,
            dy = y - g.y;
          g.strecke = Math.max(g.strecke, Math.hypot(x - g.x0, y - g.y0));
          const schwelle = t * (z.hand ? 0.03 : 0.02);
          if (g.strecke > schwelle) {
            if (!g.zieht) {
              g.zieht = true;
            } else if (p.d.art === 'seite') {
              const px = (dy / (2 * (p.u.halb.value.y * 1.02))) * (p.d.form > 1 ? 660 : 860);
              p.schwung = zu(p.schwung ?? 0, px / Math.max(dt, 0.004), dt, 18);
              rad(p, px);
            } else {
              const l = p.u.lupe.value,
                h = p.u.halb.value;
              l.x = l.x - ((dx / (h.x * 1.02)) * 0.5) / l.z;
              l.y = l.y - ((dy / (h.y * 1.02)) * 0.5) / l.z;
              grenzen(l);
            }
          }
          g.x = x;
          g.y = y;
          p.u.zeig.value.set(x, y, p.u.zeig.value.z);
          p.zeigt = 0.15;
        }
        if (z.ende) {
          griffe.delete(z);
          if (!g.zieht && p.d.art === 'seite') {
            p.schwung = 0;
            const w = (p.wunsch ??= {});
            (w.klicks ??= []).push(punkt(p, g.x0, g.y0));
            p.u.tropf.value.set(g.x0, g.y0, 0);
            klang?.waehlt?.();
            puls?.(z, 0.4, 25);
            schicke(p);
          }
        } else if (!g.zieht) p.schwung = 0;
        return { weit: g.weitJetzt ?? 1.5 };
      }
      if (!z.da) return null;
      let best = null;
      for (const p of plaetze) {
        if (!p.id || !p.ziel || p.lauf < 0.75) continue;
        if (!strahl(p, z.ort, z.richt)) continue;
        const h = p.u.halb.value,
          l = p.leiste,
          tl = _o.z / -_d.z,
          lx = _o.x + _d.x * tl,
          ly = _o.y + _d.y * tl,
          ls = l.scale.x;
        if (tl < grenze && Math.abs(lx) < 0.66 * ls && Math.abs(ly - l.position.y) < 0.075 * ls && (!best || tl < best.t)) {
          best = { p, t: tl, leiste: true, x: lx, y: ly, lx: lx / ls };
          continue;
        }
        if (tl < grenze && Math.abs(lx) < h.x + 0.05 && Math.abs(ly) < h.y + 0.05 && (!best || tl < best.t)) {
          const t = (_o.z + TIEF) / -_d.z,
            x = _o.x + _d.x * t,
            y = _o.y + _d.y * t;
          best = {
            p,
            t: tl,
            t2: t,
            x,
            y,
            innen: Math.abs(x) < h.x && Math.abs(y) < h.y,
            saum: Math.abs(lx) > h.x - 0.02 || Math.abs(ly) > h.y - 0.02,
          };
        }
      }
      if (!best) {
        z.portalWar = null;
        return null;
      }
      const p = best.p;
      p.wachZiel = 0.4;
      const knopf = best.leiste
        ? best.lx > 0.52
          ? 'zu'
          : best.lx < -0.52 && p.d.art === 'seite'
            ? 'zurueck'
            : 'trage'
        : best.saum
          ? 'trage'
          : 'innen';
      if (knopf !== z.portalWar) {
        if (knopf !== 'innen' || z.portalWar === null) puls?.(z, 0.12, 10);
        if (knopf === 'zu' || knopf === 'zurueck') klang?.tipp?.();
        z.portalWar = knopf;
      }
      p.heiss = knopf;
      p.heissZeit = 0.12;
      if (z.sinkt && !z.bWarPortal && !z.hand) {
        z.bWarPortal = true;
        z.keinSinken = true;
        puls?.(z, 0.5, 60);
        weg(p);
        return { weit: best.t };
      }
      z.bWarPortal = z.sinkt;
      const trag = () => {
        griffe.set(z, {
          p,
          id: p.id,
          art: 'trage',
          weit: best.t,
          ab: p.g.position.clone().sub(_a.copy(z.ort).addScaledVector(z.richt, best.t)),
        });
        puls?.(z, 0.4, 30);
      };
      if (z.start) {
        if (knopf === 'zu') {
          klang?.waehlt?.();
          puls?.(z, 0.5, 40);
          weg(p);
          return { weit: best.t };
        }
        if (knopf === 'zurueck') {
          (p.wunsch ??= {}).zurueck = true;
          schicke(p);
          klang?.waehlt?.();
          puls?.(z, 0.4, 30);
          return { weit: best.t };
        }
        if (knopf === 'trage' || (p.d.art === 'bild' && p.u.lupe.value.z < 1.02) || p.d.art === 'horcht' || !best.innen) {
          trag();
          return { weit: best.t };
        }
        griffe.set(z, {
          p,
          id: p.id,
          art: 'fass',
          x: best.x,
          y: best.y,
          x0: best.x,
          y0: best.y,
          strecke: 0,
          zieht: false,
          weitJetzt: best.t2,
        });
        p.schwung = 0;
        return { weit: best.t2 };
      }
      if (best.innen) {
        p.u.zeig.value.set(best.x, best.y, p.u.zeig.value.z);
        p.zeigt = 0.15;
        const s = z.seite === 'left' ? 0 : (z.stick?.y ?? 0);
        if (Math.abs(s) > 0.2) {
          if (sperre && !z.fliegt) sperre[z.seite] = true;
          if (p.d.art === 'seite') {
            p.schwung = 0;
            rad(p, Math.sign(s) * (Math.abs(s) - 0.2) * 1900 * dt, best);
          } else if (p.d.art === 'bild') {
            const l = p.u.lupe.value,
              h = p.u.halb.value,
              a = (best.x / (h.x * 1.02)) * 0.5,
              b = (best.y / (h.y * 1.02)) * 0.5,
              war = l.z;
            l.z = klemm(l.z * Math.exp(-s * dt * 1.8), 1, 6);
            l.x += a / war - a / l.z;
            l.y += b / war - b / l.z;
            grenzen(l);
          }
        }
        if (p.d.art === 'seite') {
          const q = punkt(p, best.x, best.y),
            w = (p.wunsch ??= {});
          if (Math.hypot(q.x - (w.x ?? 9), q.y - (w.y ?? 9)) > 0.004) {
            w.x = q.x;
            w.y = q.y;
            if (uhr - (p.zeigUhr ?? 0) > 0.08) {
              p.zeigUhr = uhr;
              w.zeig = true;
              schicke(p);
            }
          }
        }
      }
      return { weit: best.t2 && best.innen ? best.t2 : best.t };
    },
    bild(dt, gast, blick, ki) {
      uhr += dt;
      gastOrt.copy(gast);
      if (Math.hypot(blick.x, blick.z) > 0.2) blickR.set(blick.x, 0, blick.z).normalize();
      if (ki) orb.copy(ki);
      if (spaeter && api.darf && !plaetze.some((p) => p.id && !p.ziel)) {
        spaeter = false;
        nimm(liste);
      }
      const von = performance.now();
      for (let i = 0; i < PLAETZE; i++) {
        const p = plaetze[(dran + i) % PLAETZE];
        if (p.id && p.ziel && trage(p)) {
          dran = (dran + i + 1) % PLAETZE;
          const ms = performance.now() - von;
          zahlen.ms += ms;
          zahlen.max = Math.max(zahlen.max, ms);
          break;
        }
      } // only one of them per frame
      for (const p of plaetze) {
        if (!p.id) continue;
        const u = p.u;
        if (p.nach) {
          if (!p.ziel || [...griffe.values()].some((g) => g.p === p)) p.nach = null;
          else {
            const f = 1 - Math.exp(-dt * 3.2);
            p.g.position.lerp(p.nach.o, f);
            p.g.quaternion.slerp(p.nach.q, f);
            if (p.g.position.distanceTo(p.nach.o) < 0.004) p.nach = null;
          }
        }
        u.uhr.value = (u.uhr.value + dt) % 1000;
        if (!p.ziel) u.von.value.lerp(p.d.von ?? orb, 1 - Math.exp(-dt * 6));
        p.lauf = p.ziel ? Math.min(1, p.lauf + dt / AUF) : Math.max(0, p.lauf - dt / ZU);
        if (!p.ziel && p.lauf <= 0) {
          p.frei();
          p.u.bild.value = p.leer;
          wirf(p);
          continue;
        }
        const soll = p.ziel && p.da && !p.sagt && p.lauf > 0.55 ? 1 : 0;
        p.klar = soll ? Math.min(1, p.klar + dt / 1.0) : Math.max(0, p.klar - dt / (p.ziel ? 0.35 : 0.5));
        u.klar.value = weich(p.klar);
        u.auf.value = weich(p.ziel ? p.lauf : Math.min(1, p.lauf * 1.15));
        u.halb.value.lerp(p.halbZiel, 1 - Math.exp(-dt * 5));
        u.lupe.value.z < 1.001 && u.lupe.value.set(0, 0, 1);
        if (p.d.art === 'seite' && Math.abs(p.schwung ?? 0) > 20 && ![...griffe.values()].some((g) => g.p === p)) {
          rad(p, p.schwung * dt);
          p.schwung *= Math.exp(-dt * 3.2);
        }
        p.zeigt = (p.zeigt ?? 0) - dt;
        u.zeig.value.z = zu(u.zeig.value.z, p.zeigt > 0 && p.d.art === 'seite' ? 1 : 0, dt, 12);
        u.tropf.value.z = Math.min(9, u.tropf.value.z + dt * 2.2);
        p.wachZiel = (p.wachZiel ?? 0) - dt;
        p.us.wach.value = zu(p.us.wach.value, p.wachZiel > 0 ? 1 : 0, dt, 8);
        p.heissZeit = (p.heissZeit ?? 0) - dt;
        if (p.heissZeit < 0) p.heiss = null;
        const k = p.us.heiss.value;
        k.x = zu(k.x, p.heiss === 'zurueck' ? 1 : 0, dt, 14);
        k.y = zu(k.y, p.heiss === 'zu' ? 1 : 0, dt, 14);
        k.z = p.d.art === 'seite' ? 1 : 0;
        u.glut.value = zu(u.glut.value, Math.max(p.glutZiel ?? 0, p.heiss === 'trage' ? 0.5 : 0), dt, 8);
        p.glutZiel = 0;
        const horcht = p.d.art === 'horcht';
        u.ausLicht.value = p.d.licht ? 1 : 0;
        u.horcht.value = zu(u.horcht.value, horcht && p.ziel ? 1 : 0, dt, 4);
        u.laut.value = zu(u.laut.value, horcht ? klemm(p.d.laut?.() ?? 0.3) : 0, dt, 12);
        schreibe(p);
        if (!p.sagt && p.d.zustand === 'laedt' && !p.da && uhr - p.offenSeit > 9) sagt(p, T('Die Seite lädt noch'));
        else if (p.da && p.sagt === T('Die Seite lädt noch')) p.sagt = '';
        p.um.da.value = zu(p.um.da.value, p.sagt && p.ziel && p.lauf > 0.6 ? 1 : 0, dt, 7);
        p.rede.visible = p.um.da.value > 0.01;
        const f = klemm((u.halb.value.x * 2) / 1.28, 0.72, 1.1);
        p.leiste.scale.setScalar(f);
        p.leiste.position.set(0, -u.halb.value.y - 0.085 * f, 0.02);
        p.us.da.value = zu(p.us.da.value, p.ziel && p.lauf > 0.7 ? 1 : 0, dt, p.ziel ? 5 : 14);
        p.leiste.visible = p.us.da.value > 0.01;
        p.rede.scale.setScalar(klemm((u.halb.value.x * 2) / 1.3, 0.6, 1));
        const fern = _a.subVectors(gast, p.g.position).dot(_b.set(0, 0, 1).applyQuaternion(p.g.quaternion));
        if (fern < 0) p.leiste.visible = p.rede.visible = false;
        u.daempf.value = zu(u.daempf.value, p.licht ?? 0.8, dt, 2.5);
        p.g.updateMatrixWorld(true);
      }
    },
    raus() {
      tot = true;
      draht?.quelle?.removeEventListener('portale', aufNachricht);
      werker.terminate();
      for (const p of plaetze) {
        p.leser = 0;
        p.ankunft = null;
        wirf(p);
        p.leer.dispose();
      }
    },
    // what the pictures have cost since the last question, for leistung.log; null while nothing is open
    bericht() {
      const z = { ...zahlen },
        offen = plaetze.filter((p) => p.id).length;
      for (const k in zahlen) zahlen[k] = 0;
      return offen || z.bilder
        ? {
            offen,
            bilder: z.bilder,
            streifen: z.streifen,
            gespart: z.gespart,
            mb: +(z.bytes / 1e6).toFixed(1),
            ms: +z.ms.toFixed(1),
            max: +z.max.toFixed(1),
          }
        : null;
    },
  };
  const grenzen = (l) => {
    const r = Math.max(0, 0.5 - 0.5 / l.z);
    l.x = klemm(l.x, -r, r);
    l.y = klemm(l.y, -r, r);
  };
  const rad = (p, px, wo) => {
    const w = (p.wunsch ??= {});
    w.rad = klemm((w.rad ?? 0) + px, -3000, 3000);
    if (wo) {
      const q = punkt(p, wo.x, wo.y);
      w.x = q.x;
      w.y = q.y;
    }
    schicke(p);
  };
  fetch(adresse + '/sprache', { method: 'POST', body: JSON.stringify({ sprache }) }).catch(() => {}); // so that searching and web pages come in the language of the room
  let gehoert = false;
  const aufNachricht = (e) => {
    gehoert = true;
    try {
      nimm(JSON.parse(e.data));
    } catch (f) {
      console.error('Portal', f);
    }
  };
  draht?.quelle?.addEventListener('portale', aufNachricht);
  fetch(adresse, { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((l) => {
      if (l && !tot && !gehoert) nimm(l); /* the line may have been quicker, then this answer is already old */
    })
    .catch(() => {});
  return api;
}
