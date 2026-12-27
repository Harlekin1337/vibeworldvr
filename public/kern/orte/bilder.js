// The landmarks of the places: loose sparks that keep a shape. baueZeichen gives back { hoch, setze([{ art, i }]), drei: objects }; i = the spot.
// U: platz[9] (x, y, z, turn), lage[9] (there, works, needs the visitor, done), nah[9] (pointed at), ton[9] colour. The map draws the same things once more, small, over the hand.
import { THREE } from '../../vendor/iwsdk.js';
import { mobil, wieStoff, wuerfler, AUSGABE } from '../luft.js';
import { form } from './formen.js';
import { SAITEN } from './hoeren.js';
export const N = 9,
  KOPF = `uniform vec4 platz[${N}],lage[${N}]; uniform float nah[${N}]; uniform vec3 ton[${N}]; uniform float zeit,pix,unten,karte,kDa; uniform vec3 kOrt,kMitte; uniform vec2 kMass;
// world or, on the map, the little world over the hand
vec3 inDieWelt(vec3 q,vec4 pl){ float c=cos(pl.w),s=sin(pl.w); q.xz=vec2(c*q.x+s*q.z,-s*q.x+c*q.z); if(karte>.5) return kOrt+(vec3(pl.x,0.,pl.z)-kMitte)*kMass.x+q*kMass.y; return pl.xyz+q; }`;
const PUNKT = `varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(f*(exp(-d*20.)*.75+exp(-d*110.)*.9),1.); ${AUSGABE} }`;
export const still = (o) => {
  o.raycast = () => {};
  o.frustumCulled = false;
  return o;
};
// the same object three times: in the air, in the water, on the map
export function dreifach(szene, bau, stoff, ordnung) {
  const o = [bau(stoff)],
    S = [stoff];
  o[0].renderOrder = ordnung;
  if (!mobil) {
    const m = wieStoff(stoff, { unten: { value: 1 } });
    m.depthTest = false;
    const b = bau(m);
    b.renderOrder = -9.6 + ordnung * 0.01;
    o.push(b);
    S.push(m);
  }
  const m = wieStoff(stoff, { karte: { value: 1 } });
  m.depthTest = false;
  const k = bau(m);
  k.renderOrder = 7 + ordnung * 0.01;
  k.userData.karte = true;
  o.push(k);
  S.push(m);
  o.forEach(still);
  szene.add(...o);
  return { o, S };
}
const leer = () => new THREE.BufferGeometry();

export function baueZeichen(szene, U) {
  const n = mobil ? 5000 : 26000;
  const stoff = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: { ...U, unten: { value: 0 }, karte: { value: 0 } },
    vertexShader: `attribute vec3 zug; attribute vec4 bew; attribute vec4 wer; varying vec3 f; uniform float hub[${SAITEN}],gang; ${KOPF}
    vec3 strom(vec3 q,float t){ return vec3(sin(q.z+t)+cos(q.y*1.3-t*.7),sin(q.x*1.2+t*.8)+cos(q.z*.9+t*.5),sin(q.y+t*.6)+cos(q.x*1.1-t*.9)); }
    void main(){ int i=int(wer.x+.5); vec4 l=lage[i],pl=platz[i]; vec3 q=position; float h=wer.w, art=bew.y, u=zeit*bew.w*(1.+.8*l.y);
      if(art<.5) q+=zug*(.5-.5*cos(u+bew.z*6.28318)); else if(art<1.5){ float t=fract(u*.5+bew.z); q+=zug*t; h*=.75+.6*sin(t*3.14159); } else if(art<2.5) h*=.25+.75*smoothstep(.35,.65,.5+.5*sin(u*2.+bew.z*40.)); else { float e=hub[int(bew.x+.5)]; q+=zug*(.5-.5*cos(gang*bew.w+bew.z*6.28318)); q.y=.4+(q.y-.4)*(.80+.40*e); h*=.80+.55*e; }
      float a=(art>2.5?0.:bew.x)*zeit*(1.+l.y),c=cos(a),s=sin(a); q.xz=vec2(c*q.x+s*q.z,-s*q.x+c*q.z);
      // a few sparks have come loose and drift; while there is work, some rise from the water and find their place
      vec3 w=strom(q*.35+wer.y*3.,zeit*.5); float lose=step(.94,wer.z); q+=w*(.035+lose*.5);
      if(l.y>.01&&wer.z<.22){ float t=fract(zeit*(.10+.10*wer.y)+wer.z*9.); float e=1.-t; e*=e; q=mix(q,vec3(q.x*1.5+sin(wer.y*50.+t*5.)*3.,.1,q.z*1.5+cos(wer.y*70.+t*4.)*3.),e*l.y); h=mix(h,1.5*smoothstep(0.,.1,t),l.y*e); }
      // coming into being: out of the water, from below upwards
      float k=clamp(l.x*2.2-wer.y*.6-position.y*.03,0.,1.),z=1.-k; q=mix(q,vec3(q.x*1.7,q.y*.15,q.z*1.7)+w*1.5,z*z); h*=k;
      vec3 P=inDieWelt(q,pl); vec3 col=mix(ton[i]*ton[i],vec3(1.,.96,.90),.05+.55*pow(wer.z,5.));
      h*=.80+.20*sin(zeit*(1.5+3.*wer.y)+wer.z*60.); h*=(.72+.28*sin(zeit*.6+float(i)*1.7-q.y*.18))*(1.+.35*l.y+1.1*nah[i]); 
      if(unten>.5){ P.x+=.10*sin(P.y*3.1+zeit*1.3+P.z)*(1.+P.y*.08); P.y=-P.y; h*=.34*exp(P.y*.045); }
      if(karte>.5&&wer.y>.12){ gl_Position=vec4(0.,0.,9.,1.); return; }
      vec4 e=viewMatrix*vec4(P,1.); gl_Position=projectionMatrix*e; float gr=.060+.075*wer.y*wer.y*wer.y+.05*lose, fern=-e.z; if(karte<.5&&wer.y>.55&&fern>55.) { gl_Position=vec4(0.,0.,9.,1.); return; } if(karte>.5) gr=.0013+.0009*wer.z; float px=gr*projectionMatrix[1][1]*pix/max(-e.z,.05); gl_PointSize=clamp(px,1.45,22.);
      h*=karte>.5?kDa*.85:min(1.,.42+px*px/5.)*smoothstep(.4,1.4,-e.z); f=col*h*(karte>.5?.95:mix(1.05,.74,smoothstep(25.,60.,-e.z))); if(h<.006) gl_Position=vec4(0.,0.,9.,1.); }`,
    fragmentShader: PUNKT,
  });
  const d = dreifach(szene, (m) => new THREE.Points(leer(), m), stoff, 2);
  return {
    hoch: 20,
    drei: d.o,
    setze(orte) {
      const a = n * orte.length,
        p = new Float32Array(a * 3),
        z = new Float32Array(a * 3),
        b = new Float32Array(a * 4),
        w = new Float32Array(a * 4),
        r = wuerfler(3);
      orte.forEach((o, i) =>
        form(o.art, n).forEach((q, j) => {
          const k = j * orte.length + i;
          p.set(q.slice(0, 3), k * 3);
          z.set(q.slice(3, 6), k * 3);
          b.set(q.slice(6, 10), k * 4);
          w.set([o.i, r(), r(), q[10]], k * 4);
        }),
      );
      const g = new THREE.BufferGeometry();
      for (const [name, l, s] of [
        ['position', p, 3],
        ['zug', z, 3],
        ['bew', b, 4],
        ['wer', w, 4],
      ])
        g.setAttribute(name, new THREE.BufferAttribute(l, s));
      const alt = d.o[0].geometry;
      d.o.forEach((o) => {
        o.geometry = g;
      });
      alt.dispose();
    },
  };
}
