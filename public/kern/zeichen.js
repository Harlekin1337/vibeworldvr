// Signs of light that several parts share: rings that can fill up while something is held, and strands of sparks from one place to another.
// Said anew in every picture (ring(…), strang(…)); whatever is not said again fades away by itself. All of it is one cloud, drawn once.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, mobil, wuerfler, AUSGABE } from './luft.js';
const RINGE = 14,
  STRAENGE = 10,
  JR = mobil ? 130 : 420,
  JS = mobil ? 260 : 1300;
export function baueZeichen(szene) {
  const n = RINGE * JR + STRAENGE * JS,
    z = wuerfler(2207),
    wer = new Float32Array(n * 4),
    g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++)
    wer.set([i < RINGE * JR ? Math.floor(i / JR) : 100 + Math.floor((i - RINGE * JR) / JS), z(), z(), z()], i * 4);
  g.setAttribute('wer', new THREE.BufferAttribute(wer, 4));
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const feld = (n) => Array.from({ length: n }, () => new THREE.Vector4());
  const u = {
    zeit: geteilt.zeit,
    pix: geteilt.pix,
    ro: { value: feld(RINGE) },
    rf: { value: feld(RINGE) },
    rv: { value: new Float32Array(RINGE) },
    rk: { value: new Float32Array(RINGE) },
    sa: { value: feld(STRAENGE) },
    sb: { value: feld(STRAENGE) },
    sf: { value: feld(STRAENGE) },
  };
  // ro = place, radius · rf = colour, strength · rv = how far it is filled · rk = a glowing heart in the middle · sa = beginning, bow · sb = end, how far it has grown · sf = colour, strength
  const stoff = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: u,
    vertexShader: `attribute vec4 wer; uniform float zeit,pix,rv[${RINGE}],rk[${RINGE}]; uniform vec4 ro[${RINGE}],rf[${RINGE}],sa[${STRAENGE}],sb[${STRAENGE}],sf[${STRAENGE}]; varying vec3 f;
    void main(){ float w=wer.w,h,gr=1.; vec3 P,c; float staerke;
      if(wer.x<99.){ int i=int(wer.x+.5); vec4 O=ro[i],F=rf[i]; float voll=rv[i], a=wer.y, lose=step(.80,wer.z); c=F.rgb; staerke=F.a; float an=smoothstep(voll+.015,voll-.015,a)*step(.001,voll); vec2 e=vec2(sin(a*6.28318),cos(a*6.28318)); float q=(wer.z/.8-.5)*.13*(1.-lose);
        float r=1.+q+.02*sin(a*31.+zeit*2.)+lose*(.08+.42*fract(zeit*(.12+.2*w)+w*7.)); float weg=lose*fract(zeit*(.12+.2*w)+w*7.); vec3 rechts=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), hoch=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
        P=O.xyz+(rechts*e.x+hoch*e.y)*O.w*r; h=mix(.62,2.6,an)*(1.-weg)*(lose>.5?.8:1.); c=mix(c,vec3(1.,.96,.86),an*.6); gr=mix(1.35,1.8,an); if(rk[i]>.5&&wer.z>.62&&wer.z<=.80){ float b=pow(w,1.4)*(.42+.22*voll), k=a*6.28318+zeit*(.5+w); P=O.xyz+(rechts*cos(k)+hoch*sin(k))*O.w*b; h=1.1*(1.-.6*w)+voll; gr=1.35; } }
      else { int i=int(wer.x-99.5); vec4 A=sa[i],B=sb[i],F=sf[i]; c=F.rgb; staerke=F.a; float t=fract(wer.y+zeit*(.05+.10*w)), l=length(B.xyz-A.xyz); vec3 m=vec3(sin(wer.z*40.+zeit*.8),cos(wer.z*57.+zeit*.6),sin(wer.z*23.-zeit*.7))*(.005+.030*w*w*w)*min(1.,l)*sin(t*3.14159);
        P=mix(A.xyz,B.xyz,t)+vec3(0.,A.w*l*4.*t*(1.-t),0.)+m; float da=smoothstep(B.w,B.w-.12,t); h=da*(.35+1.1*pow(1.-w,2.))*smoothstep(0.,.05,t)*smoothstep(1.02,.95,t); h+=da*1.6*exp(-pow((t-fract(zeit*.33))*14.,2.)); c=mix(c,vec3(1.,.95,.88),.35*step(.86,w)); gr=1.5; }
      h*=.72+.28*sin(zeit*(3.+5.*w)+wer.y*60.); vec4 e=viewMatrix*vec4(P,1.); gl_Position=projectionMatrix*e; float px=(.0024+.0034*pow(w,4.))*gr*projectionMatrix[1][1]*pix/max(-e.z,.05); gl_PointSize=clamp(px,1.35,26.); f=c*h*staerke*min(1.,px*px/1.8)*1.5*smoothstep(.06,.25,-e.z); if(staerke<.004||f.r+f.g+f.b<.004) gl_Position=vec4(0.,0.,9.,1.); }`,
    fragmentShader: `varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(f*(exp(-d*22.)*.7+exp(-d*110.)*.95),1.); ${AUSGABE} }`,
  });
  const wolke = new THREE.Points(g, stoff);
  wolke.renderOrder = 8.4;
  wolke.frustumCulled = false;
  wolke.visible = false;
  wolke.raycast = () => {};
  szene.add(wolke);
  const R = new Map(),
    S = new Map(),
    farbe = new THREE.Color(),
    platz = (m, n) => {
      const da = new Set([...m.values()].map((x) => x.i));
      for (let i = 0; i < n; i++) if (!da.has(i)) return i;
      return -1;
    };
  const hole = (m, n, k) => {
    let x = m.get(k);
    if (!x) {
      const i = platz(m, n);
      if (i < 0) return null;
      m.set(k, (x = { i, hell: 0, wuchs: 0 }));
    }
    x.neu = true;
    return x;
  };
  return {
    wolke,
    u,
    ring(k, ort, r, ton, { voll = 0, hell = 1, kern = 0 } = {}) {
      const x = hole(R, RINGE, k);
      if (!x) return;
      u.ro.value[x.i].set(ort.x, ort.y, ort.z, r);
      farbe.set(ton);
      x.c = [farbe.r, farbe.g, farbe.b];
      x.soll = hell;
      u.rv.value[x.i] = voll;
      u.rk.value[x.i] = kern;
    },
    strang(k, a, b, ton, { bogen = 0.12, hell = 1 } = {}) {
      const x = hole(S, STRAENGE, k);
      if (!x) return;
      u.sa.value[x.i].set(a.x, a.y, a.z, bogen);
      x.b = [b.x, b.y, b.z];
      farbe.set(ton);
      x.c = [farbe.r, farbe.g, farbe.b];
      x.soll = hell;
    },
    bild(dt) {
      let da = false;
      for (const [m, f, strang] of [
        [R, u.rf.value, false],
        [S, u.sf.value, true],
      ])
        for (const [k, x] of m) {
          x.hell += ((x.neu ? x.soll : 0) - x.hell) * (1 - Math.exp(-dt * (x.neu ? 7 : 9)));
          if (strang) {
            x.wuchs = Math.min(1.13, x.wuchs + dt * 1.1);
            u.sb.value[x.i].set(...x.b, x.wuchs);
          }
          f[x.i].set(...x.c, x.hell);
          if (!x.neu && x.hell < 0.01) {
            f[x.i].w = 0;
            m.delete(k);
          } else da = true;
          x.neu = false;
        }
      wolke.visible = da;
    },
  };
}
