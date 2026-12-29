// The empty room in which one creates with words. What is said stands there as light at once, falls apart into sparks, and out of the same sparks grows what was meant; an AI refines it, and the
// sparks of the rough one flow into the better one. What stands there is only a description (szene-daten.mjs, sent along with the rooms), everything one sees is made here: light and sparks, no models.
//   e.satz(text, place)   words he has just said; true = they are shown here       e.bild(dt, …) once for every picture
//   e.aufLeer             he has come into a room in which nothing stands yet: the being asks him, no words hang in the air
//   e.bediene(z)          a few words to begin with, for those who do not want to speak; only when he calls them up from the menu of the room      e.taten   lines for that menu
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, mobil, wuerfler, AUSGABE, AUGE } from './luft.js';
import { baueSchrift } from './stille.js';
import { boden } from './gelaende.js';
import { T, sprache } from './sprache.js';
const V = THREE.Vector3,
  C = (x) => new THREE.Color(x),
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  weich = (x) => {
    x = klemm(x);
    return x * x * (3 - 2 * x);
  },
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  P2 = Math.PI * 2;
const VIEL = mobil ? 0.3 : 1,
  LESEN = 1.0;
// how bright each kind is, judged by eye against the dark room
const HELL = {
  water: 1.7,
  moon: 1.7,
  aurora: 3,
  mountains: 2.1,
  snow: 1.9,
  rain: 2.4,
  mist: 3.6,
  lanterns: 1.9,
  flowers: 1.5,
  grass: 2.5,
  butterflies: 1.6,
  birds: 1.9,
  fish: 1.7,
  trees: 1.15,
  planet: 1.3,
  shape: 1.15,
};
const MOND = { x: -18, z: 62, gross: Math.tan((6.2 * Math.PI) / 180) }; // where the plan puts a moon when nothing else is said, and how large the one of the sky looks (nebelsee.js)
const RUHT = 0,
  SCHWEBT = 1,
  FAELLT = 2,
  WELLT = 3,
  FLIEGT = 4,
  STEIGT = 5,
  STROEMT = 6,
  WEHT = 7,
  HAENGT = 8;

// ---- the one program for everything: where a spark belongs, where it comes from, and how it moves once it is there
const stoff = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      zeit: geteilt.zeit,
      pix: geteilt.pix,
      gast: geteilt.gast,
      da: { value: 0 },
      weg: { value: 0 },
      art: { value: 0 },
      tempo: { value: 1 },
      hell: { value: 1 },
      aus: { value: 1 },
      dicht: { value: 1 },
      spin: { value: 0 },
      mitte: { value: new V() },
      flug: { value: new THREE.Vector4(6, 1.5, 1, 6) },
      puls: { value: 0 },
      hebt: { value: 0 },
    },
    vertexShader: /* glsl */ `attribute vec3 von,lok,farbe; attribute vec4 wie; uniform float zeit,pix,da,weg,art,tempo,hell,aus,dicht,spin,puls,hebt; uniform vec3 mitte,gast; uniform vec4 flug; varying vec3 f; varying float zart;
    vec3 strom(vec3 q,float t){ return vec3(sin(q.z+t)+cos(q.y*1.3-t*.7),sin(q.x*1.2+t*.8)+cos(q.z*.9+t*.5),sin(q.y+t*.6)+cos(q.x*1.1-t*.9)); }
    vec3 bahn(float a,float s,float s2){ float r=flug.x*(.45+.55*s); return mitte+vec3(cos(a)*r+sin(a*2.3+s*9.)*r*.22,flug.y*(.35*sin(a*1.7+s2*20.)+(s2-.5)*1.1),sin(a)*r*.8+cos(a*1.9+s2*7.)*r*.22); }
    void main(){ float w=wie.x, w2=fract(w*91.7), w3=fract(w*417.3), t=zeit*tempo, h=1., g=wie.w; vec3 p=position; zart=0.;
      if(art<.5){ p+=strom(p*5.+w3*3.,t*.5)*.004*min(4.,g*160.); h=.72+.28*sin(t*(1.+3.*w2)+w*60.); }
      else if(art<1.5){ p+=strom(p*.7+w*20.,t*.34)*vec3(.9,.34,.9)*wie.z; float b=.5+.5*sin(t*(.7+.9*w2)+w*70.); h=.05+pow(b,4.)*1.6; }
      else if(art<2.5){ vec3 K=vec3(9.,7.,9.); float regen=step(1.5,wie.z); float v=mix(.55+.5*w2,7.+2.*w2,regen); p.y=mod(position.y-t*v,K.y); p.x+=mix(sin(t*.7+w*40.)*.35,0.,regen); p.xz=mod(p.xz-gast.xz+K.xz,K.xz*2.)-K.xz+gast.xz; p.y+=mitte.y; float r=length(p.xz-gast.xz); h=smoothstep(9.,6.5,r)*smoothstep(.0,.5,r)*smoothstep(0.,.25,p.y-mitte.y)*smoothstep(7.,5.,p.y-mitte.y); }
      else if(art<3.5){ float a=p.x*1.1+p.z*.7+t*.9, b=p.x*.6-p.z*1.5-t*1.2, c=p.x*2.7+p.z*2.2+t*1.9; p.y+=(.030*sin(a)+.022*sin(b)+.012*sin(c))*wie.z; vec3 n=normalize(vec3(-(.033*cos(a)+.013*cos(b)+.032*cos(c))*wie.z,.14,-(.021*cos(a)-.033*cos(b)+.026*cos(c))*wie.z)), v=normalize(${AUGE}-p); float s=max(0.,dot(reflect(-v,n),normalize(vec3(.25,.42,-.86)))); h=.16+.5*pow(1.-max(0.,v.y),3.)+2.6*pow(s,14.)*(.5+.5*sin(t*3.+w*80.)); p.xz+=vec2(sin(t*.3+w*30.),cos(t*.27+w2*30.))*.05; }
      else if(art<4.5){ float s=fract(wie.z*13.71), s2=fract(wie.z*71.3), a=t*flug.z*(.7+.6*s2)+wie.z*6.2832; vec3 o=bahn(a,s,s2), q=bahn(a+.05,s,s2)-o; vec3 v=normalize(q), r=normalize(cross(vec3(0.,1.,0.),v)), u=cross(v,r); vec3 l=lok; float schlag=sin(t*flug.w*(.8+.4*s)+wie.z*40.); if(flug.w>0.){ l.y+=abs(l.x)*schlag*.95; l.x*=1.-.28*abs(schlag); } else { l.x+=sin(t*-flug.w+l.z*3.2/max(.05,wie.y+.4)+wie.z*40.)*(.5-l.z/g/120.)*.0; float k=clamp(-l.z*2./max(.001,puls),-.3,1.); l.x+=sin(t*-flug.w-l.z*4./max(.001,puls)+wie.z*40.)*puls*.10*k*k; } p=o+r*l.x+u*l.y+v*l.z; h=.8+.2*sin(t*3.+w*50.); }
      else if(art<5.5){ float k=fract(t*(.30+.45*w2)+w*7.); p+=lok*k+vec3(sin(t*3.+w*30.+k*5.),0.,cos(t*2.6+w*50.+k*4.))*.09*wie.z*k; h=smoothstep(0.,.1,k)*pow(1.-k,1.3)*1.7; }
      else if(art<6.5){ float k=fract(t*(.16+.07*w2)+w*7.); p+=lok*mix(k,k*k,wie.z)+strom(p*2.+w*9.,t*1.4)*.035; h=smoothstep(0.,.08,k)*smoothstep(1.,.86,k)*(.6+.6*w3); }
      else if(art<7.5){ float b=wie.z; p.xz+=vec2(sin(t*.8+position.x*.33+position.z*.21),cos(t*.62+position.z*.29))*b+vec2(sin(t*2.3+w*40.),cos(t*2.7+w2*40.))*b*.22; h=.70+.30*sin(t*(1.+2.*w2)+w*60.); }
      else { p.y+=sin(t*.35+wie.z*40.)*.22; p.xz+=vec2(sin(t*.22+wie.z*90.),cos(t*.19+wie.z*70.))*.25; h=.82+.18*sin(t*(5.+w2*3.)+wie.z*60.); }
      if(spin!=0.){ float a=zeit*spin; vec2 q=p.xz-mitte.xz; p.xz=mitte.xz+vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a)); }
      if(puls>0.&&art<.5){ p=mitte+(p-mitte)*(1.+.16*sin(zeit*2.1)*puls); h*=1.+.35*sin(zeit*2.1)*puls; }
      p.y+=hebt; float k=clamp(da*1.7-wie.y*.7,0.,1.), e=k*k*(3.-2.*k), b=e*(1.-e)*4.; if(art>1.5&&art<2.5) h*=k; else { vec3 ziel=p; p=mix(von,p,e)+strom(mix(von,p,e)*.9+w*5.,zeit*.8)*b*(.10+.035*distance(von,position)*w2)*aus; h*=mix(1.,mix(dicht,1.,smoothstep(.10,.80,e)),aus); g*=mix(clamp(distance(p,gast)/max(.3,distance(ziel,gast)),.0,1.),1.,step(1.,e)); /* what belongs far away is not big while it is still near */ /* many sparks out of one place: together no brighter than the words were */ }
      if(weg>0.){ float q=clamp(weg*1.5-w2*.5,0.,1.); p+=(strom(p*1.3+w*9.,zeit*.7)*.35+vec3(0.,.55,0.))*q*q*min(1.,.4+g*20.); h*=1.-q; }
      vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; float px=g*projectionMatrix[1][1]*pix/max(-m.z,.05); if(g>.6) zart=1.; gl_PointSize=clamp(px,1.5,g>.6?420.:36.); f=farbe*h*hell*min(1.,px*px/2.25)*smoothstep(.08,.35,-m.z); if(f.r+f.g+f.b<.003) gl_Position=vec4(0.,0.,9.,1.); }`,
    fragmentShader: `varying vec3 f; varying float zart; void main(){ vec2 q=gl_PointCoord-.5; float d=dot(q,q); if(d>.25) discard; float a=zart>.5?pow(1.-d*4.,2.)*.05:exp(-d*20.)*.75+exp(-d*90.); gl_FragColor=vec4(f*a,1.); ${AUSGABE} }`,
  });

// ---- a list of sparks that is being filled. p = place, f = colour times brightness, w = [chance, when it comes 0..1, own number, size in metres], l = its own direction or its place on a small body
const topf = (n) => {
  n = Math.max(1, Math.round(n));
  return { n, i: 0, p: new Float32Array(n * 3), f: new Float32Array(n * 3), w: new Float32Array(n * 4), l: new Float32Array(n * 3) };
};
const rein = (t, x, y, z, r, g, b, w0, w1, w2, w3, lx = 0, ly = 0, lz = 0) => {
  const i = t.i++;
  if (i >= t.n) return;
  const j = i * 3,
    k = i * 4;
  t.p[j] = x;
  t.p[j + 1] = y;
  t.p[j + 2] = z;
  t.f[j] = r;
  t.f[j + 1] = g;
  t.f[j + 2] = b;
  t.w[k] = w0;
  t.w[k + 1] = w1;
  t.w[k + 2] = w2;
  t.w[k + 3] = w3;
  t.l[j] = lx;
  t.l[j + 1] = ly;
  t.l[j + 2] = lz;
};
const _c = new THREE.Color(),
  misch = (a, b, t, h) => {
    _c.copy(a).lerp(b, klemm(t)).multiplyScalar(h);
    return _c;
  },
  normal = (z) => Math.sqrt(-2 * Math.log(1 - z() * 0.9999)) * Math.cos(P2 * z());

// ---- trees: grown once in three shapes of each sort, then planted as often as needed. Height 1, the foot at 0
const pflanzen = new Map();
function pflanze(sorte, nr, n) {
  const key = sorte + nr + '/' + n;
  if (pflanzen.has(key)) return pflanzen.get(key);
  const z = wuerfler(900 + nr * 37 + (sorte === 'fir' ? 5 : 0)),
    a = { p: new Float32Array(n * 3), m: new Float32Array(n * 3) /* trunk 0 .. leaf 1, brightness, sway */ };
  let i = 0;
  const setz = (x, y, zz, m, h, s) => {
    if (i >= n) return;
    a.p.set([x, y, zz], i * 3);
    a.m.set([m, h, s], i * 3);
    i++;
  };
  if (sorte === 'fir') {
    const lagen = 15,
      stamm = Math.floor(n * 0.06);
    for (let k = 0; k < stamm; k++) {
      const y = z() * 0.96,
        r = 0.012 * (1 - y) + 0.002,
        w = z() * P2;
      setz(Math.cos(w) * r, y, Math.sin(w) * r, 0, 0.5, y * 0.3);
    }
    const aeste = [];
    let summe = 0;
    for (let l = 0; l < lagen; l++) {
      const h = 0.12 + 0.85 * Math.pow(l / lagen, 0.92),
        R = 0.235 * Math.pow(1 - h, 0.86) + 0.014,
        zahl = Math.round(11 - 5 * h);
      for (let q = 0; q < zahl; q++) {
        const w = ((q + l * 0.618 + z() * 0.5) / zahl) * P2,
          laenge = R * (0.74 + 0.42 * z());
        aeste.push([h + (z() - 0.5) * 0.03, w, laenge, (summe += laenge)]);
      }
    }
    while (i < n) {
      const t = z() * summe,
        b = aeste.find((x) => x[3] >= t),
        u = Math.sqrt(z()),
        quer = (z() - 0.5) * 0.34 * b[2] * (1.15 - u),
        haengt = z(),
        x = b[2] * u,
        y = b[0] - x * 0.42 * u + x * 0.1 - haengt * haengt * 0.03,
        w = b[1];
      setz(
        Math.cos(w) * x - Math.sin(w) * quer,
        y,
        Math.sin(w) * x + Math.cos(w) * quer,
        0.35 + 0.65 * u,
        (0.3 + 0.75 * u * u) * (1 - 0.55 * haengt),
        y * 0.5 + 0.3 * u,
      );
    }
  } else {
    const str = [];
    let summe = 0;
    const enden = [],
      ast = (x, y, zz, dx, dy, dz, l, r, tief) => {
        const X = x + dx * l,
          Y = y + dy * l,
          Z = zz + dz * l;
        str.push([x, y, zz, X, Y, Z, r, (summe += l * (r * 30 + 0.25))]);
        if (tief >= 3) enden.push([X, Y, Z, tief]);
        if (tief >= 6) return;
        const kinder = tief === 0 ? 4 : tief < 3 ? 3 : 2,
          d0 = z() * P2;
        for (let k = 0; k < kinder; k++) {
          const w = d0 + (k / kinder) * P2 + (z() - 0.5) * 0.8,
            kipp = 0.36 + 0.38 * z() + (tief === 0 ? 0.1 : 0),
            a = [dx, dy, dz],
            q = Math.abs(dy) > 0.9 ? [1, 0, 0] : [0, 1, 0],
            e = [a[1] * q[2] - a[2] * q[1], a[2] * q[0] - a[0] * q[2], a[0] * q[1] - a[1] * q[0]],
            el = Math.hypot(...e);
          e.forEach((_, m) => {
            e[m] /= el;
          });
          const g = [a[1] * e[2] - a[2] * e[1], a[2] * e[0] - a[0] * e[2], a[0] * e[1] - a[1] * e[0]],
            s = Math.sin(kipp),
            c = Math.cos(kipp),
            v = [0, 1, 2].map((m) => a[m] * c + (e[m] * Math.cos(w) + g[m] * Math.sin(w)) * s);
          v[1] += 0.1;
          const vl = Math.hypot(...v);
          ast(X, Y, Z, v[0] / vl, v[1] / vl, v[2] / vl, l * (0.7 + 0.16 * z()), r * 0.62, tief + 1);
        }
      };
    ast(0, 0, 0, 0.04 * (z() - 0.5), 1, 0.04 * (z() - 0.5), 0.27, 0.02, 0);
    const holz = Math.floor(n * 0.2);
    while (i < holz) {
      const t = z() * summe,
        b = str.find((x) => x[7] >= t),
        u = z(),
        w = z() * P2;
      setz(
        b[0] + (b[3] - b[0]) * u + Math.cos(w) * b[6],
        b[1] + (b[4] - b[1]) * u,
        b[2] + (b[5] - b[2]) * u + Math.sin(w) * b[6],
        0,
        0.4 + 0.3 * z(),
        b[1] * 0.5,
      );
    }
    while (i < n) {
      const b = enden[Math.floor(z() * enden.length)],
        r = 0.052;
      setz(
        b[0] + normal(z) * r,
        b[1] + normal(z) * r * 0.8,
        b[2] + normal(z) * r,
        0.3 + 0.7 * z(),
        0.22 + 0.95 * z() * z(),
        0.45 + b[1] * 0.5,
      );
    }
    let hoch = 0;
    for (let k = 1; k < n * 3; k += 3) hoch = Math.max(hoch, a.p[k]);
    for (let k = 0; k < n * 3; k++) a.p[k] /= hoch;
  }
  a.n = n;
  pflanzen.set(key, a);
  return a;
}
const JE = Math.round(5200 * (mobil ? 0.4 : 1));

// places for many of one kind: evenly spread, never where he stands
function* plaetze(n, mx, mz, R, frei, z, dreh = z() * P2) {
  let k = 0,
    v = 0;
  while (k < n && v < n * 6 + 60) {
    v++;
    const r = R * Math.sqrt((v - 0.5) / (n * 1.25 + 4)) * (0.92 + 0.16 * z()),
      w = dreh + v * 2.39996 + (z() - 0.5) * 0.5,
      x = mx + Math.cos(w) * r,
      y = mz + Math.sin(w) * r;
    if (Math.hypot(x, y) < frei) continue;
    k++;
    yield [x, y, k];
  }
}

// ---- the parts a form is made of: places on their surface, edges stronger than faces
const teilPunkt = {
  sphere(z) {
    const y = z() * 2 - 1,
      w = z() * P2,
      r = Math.sqrt(1 - y * y);
    return [(r * Math.cos(w)) / 2, y / 2, (r * Math.sin(w)) / 2, 0.5];
  },
  box(z) {
    if (z() < 0.5) {
      const a = Math.floor(z() * 3),
        v = [0, 1, 2].map(() => (z() < 0.5 ? -0.5 : 0.5));
      v[a] = z() - 0.5;
      return [...v, 1.5];
    }
    const a = Math.floor(z() * 3),
      v = [z() - 0.5, z() - 0.5, z() - 0.5];
    v[a] = z() < 0.5 ? -0.5 : 0.5;
    return [...v, 0.34];
  },
  cylinder(z) {
    const w = z() * P2,
      q = z();
    if (q < 0.34) return [Math.cos(w) / 2, z() < 0.5 ? -0.5 : 0.5, Math.sin(w) / 2, 1.3];
    return [Math.cos(w) / 2, z() - 0.5, Math.sin(w) / 2, 0.45];
  },
  cone(z) {
    const w = z() * P2,
      y = z() < 0.25 ? 0 : 1 - Math.sqrt(z()),
      r = (1 - y) / 2;
    return [Math.cos(w) * r, y - 0.5, Math.sin(w) * r, y ? 0.55 : 1.2];
  },
  pyramid(z) {
    const y = 1 - Math.sqrt(z()),
      r = (1 - y) / 2,
      k = z(),
      s = Math.floor(z() * 4),
      a = k < 0.45 ? (z() < 0.5 ? -1 : 1) : z() * 2 - 1,
      q = [
        [a, 1],
        [1, a],
        [a, -1],
        [-1, a],
      ][s];
    if (k > 0.88) return [q[0] / 2, -0.5, q[1] / 2, 1.3];
    return [q[0] * r, y - 0.5, q[1] * r, k < 0.45 ? 1.2 : 0.4];
  },
  disc(z) {
    const w = z() * P2,
      r = Math.sqrt(z()) / 2;
    return [Math.cos(w) * r, 0, Math.sin(w) * r, 0.5];
  },
  ring(z) {
    const w = z() * P2,
      a = z() * P2,
      r = 0.47 + 0.03 * Math.cos(a);
    return [Math.cos(w) * r, Math.sin(w) * r, Math.sin(a) * 0.5, 1];
  },
  line(z) {
    return [(z() - 0.5) * (z() < 0.5 ? 1 : 0.6), z() - 0.5, (z() - 0.5) * 0.6, 1.1];
  },
  arch(z) {
    const t = z() * 2.6,
      s = z() < 0.5 ? -0.5 : 0.5,
      d = (z() - 0.5) * 0.1;
    if (t < 1.57) {
      const w = t * 2;
      return [Math.cos(w) * (0.5 + d), Math.sin(w) * (0.5 + d) * 0.8 + 0.1, s, 1];
    }
    return [(t < 2.08 ? -1 : 1) * (0.5 + d), 0.1 - z() * 0.6, s, 1];
  },
  spiral(z) {
    const t = z(),
      w = t * P2 * 5;
    return [Math.cos(w) / 2 + (z() - 0.5) * 0.03, t - 0.5, Math.sin(w) / 2 + (z() - 0.5) * 0.03, 1];
  },
  heart(z) {
    const t = z() * P2,
      k = z() < 0.6 ? 1 : Math.sqrt(z()),
      x = 16 * Math.sin(t) ** 3,
      y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return [(x / 34) * k, (y / 34) * k + 0.02, (z() - 0.5) * Math.sqrt(1.02 - k * k), k === 1 ? 1.2 : 0.5];
  },
  star(z) {
    const i = Math.floor(z() * 10),
      u = z(),
      R = (k) => (k % 2 ? 0.21 : 0.5),
      a = (i / 10) * P2 + Math.PI / 2,
      b = ((i + 1) / 10) * P2 + Math.PI / 2,
      k = z() < 0.5 ? 1 : Math.sqrt(z());
    return [
      ((1 - u) * Math.cos(a) * R(i) + u * Math.cos(b) * R(i + 1)) * k,
      ((1 - u) * Math.sin(a) * R(i) + u * Math.sin(b) * R(i + 1)) * k,
      (z() - 0.5) * (1.05 - k),
      k === 1 ? 1.2 : 0.5,
    ];
  },
  wave(z) {
    const x = z() - 0.5,
      y = z() - 0.5;
    return [x, (4 * x * x - 0.5) * 0.9, y * Math.sqrt(1 - 3.4 * x * x > 0 ? 1 - 3.4 * x * x : 0.02), Math.abs(y) > 0.44 ? 1.3 : 0.5];
  },
};
const flaeche = (p) => {
  const [a, b, c] = p.size;
  return p.p === 'line' ? 0.3 * Math.max(a, b, c) : Math.max(a * b, b * c, a * c) + 0.05 * (a + b + c);
};

// ---- words out of light: painted once, and every bright spot is a place for a spark
let tafel = null;
function wortPunkte(text, h, breit, n, z) {
  tafel ??= Object.assign(document.createElement('canvas'), { width: 1024, height: 512 });
  const g = tafel.getContext('2d', { willReadFrequently: true }),
    px = 58;
  g.clearRect(0, 0, 1024, 512);
  g.font = `500 ${px}px "Segoe UI", system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fff';
  const max = Math.min(1000, (breit / h) * px),
    l = [];
  let s = '';
  for (const w of text.split(/\s+/)) {
    const q = s ? s + ' ' + w : w;
    if (s && g.measureText(q).width > max) {
      l.push(s);
      s = w;
    } else s = q;
  }
  l.push(s);
  const zl = l.slice(0, 6);
  zl.forEach((q, i) => g.fillText(q, 512, 256 + (i - (zl.length - 1) / 2) * px * 1.32, 1010));
  const d = g.getImageData(0, 0, 1024, 512).data,
    stellen = [];
  for (let y = 0; y < 512; y += 1) for (let x = 0; x < 1024; x += 1) if (d[(y * 1024 + x) * 4 + 3] > 110) stellen.push(x, y);
  const aus = [],
    m = h / px;
  if (stellen.length)
    for (let i = 0; i < n; i++) {
      const k = Math.floor((z() * stellen.length) / 2) * 2;
      aus.push([(stellen[k] + z() - 512) * m, (256 - stellen[k + 1] - z()) * m, stellen[k] / 1024]);
    }
  return aus;
}

// ---- each kind: fills the pot with sparks. Everything in metres, x to the right, z ahead (turned into the room afterwards), y above the ground at that place
const rauschen = (x, s = 0) => {
  const i = Math.floor(x),
    f = x - i,
    h = (k) => {
      const q = Math.sin(k * 127.1 + s * 311.7) * 43758.5453;
      return q - Math.floor(q);
    },
    u = f * f * (3 - 2 * f);
  return h(i) * (1 - u) + h(i + 1) * u;
};
const farbe = (d, a, b) => (d.color ? [C(d.color).multiplyScalar(0.45), C(d.color).lerp(C('#ffffff'), 0.25)] : [C(a), C(b)]);
// The same mountains, worked out: the crests stay where they were. Spurs and gullies run down from them, they are lit by the moon of the sky, snow lies where it is not steep, and what a nearer chain
// hides is hidden: behind the sparks stands a dark body, far away and hazy, the only kind of solid shape there may be. Built once as a net; sparks and body take their places from it
const feineBerge = (d, z) => {
  const s = d.detail,
    NW = mobil ? 360 : s > 2 ? 900 : 640,
    NU = mobil ? 16 : s > 2 ? 40 : 26,
    R = (k) => 78 + k * 34,
    kante = (x, r) => 1 - Math.abs(2 * rauschen(x, r) - 1),
    N = NW * NU,
    ort = new Float32Array(3 * N * 3),
    art = new Float32Array(3 * N * 3),
    idx = new Uint32Array(3 * NW * (NU - 1) * 6);
  let j = 0;
  const [a, h] = farbe(d, '#2c3a5c', '#b9c9ea');
  for (let k = 0; k < 3; k++) {
    const K = 2 - k;
    /* from far to near */ for (let iw = 0; iw < NW; iw++) {
      const w = (iw / NW - 0.5) * P2,
        X = w * 9 + K * 40,
        naht = klemm((Math.PI - Math.abs(w)) / 0.12),
        g0 =
          0.2 +
          0.8 * Math.pow(0.55 * rauschen(X * 0.55, K) + 0.29 * rauschen(X * 1.6, K + 5) + 0.16 * rauschen(X * 4.1, K + 9), 1.3) +
          0.05 * rauschen(X * 13, 2) +
          0.05 * (kante(X * 6.3, K + 51) - 0.5) +
          0.025 * (kante(X * 21, K + 4) - 0.5),
        g = 0.42 + (g0 - 0.42) * weich(naht),
        H = g * d.size * (0.7 + 0.5 * K);
      for (let iu = 0; iu < NU; iu++) {
        const u = Math.pow(iu / (NU - 1), 1.35),
          v = X + 0.1 * (rauschen(u * 2.5 + X * 0.8, K + 21) - 0.5) * u,
          rp =
            (0.54 * kante(v * 2.6 + u * 0.7, K + 31) + 0.3 * kante(v * 6.7 - u * 1.5, K + 37) + 0.16 * kante(v * 17 + u * 3.1, K + 41)) *
              naht +
            0.5 * (1 - naht),
          m = Math.min(1, u * 5),
          r = R(K) - u * 30 - (rp - 0.3) * 11 * m * (1 - 0.4 * u),
          o = ((2 - K) * N + iw * NU + iu) * 3;
        ort[o] = Math.sin(w) * r;
        ort[o + 1] = H * Math.pow(1 - u, 1.18) + (rp - 0.5) * H * 0.3 * m * (1 - u);
        ort[o + 2] = Math.cos(w) * r;
        art[o] = 1 - u;
        art[o + 1] = g;
        art[o + 2] = K;
        if (iu < NU - 1) {
          const p = (2 - K) * N + iw * NU + iu,
            q = (2 - K) * N + ((iw + 1) % NW) * NU + iu;
          idx[j++] = p;
          idx[j++] = p + 1;
          idx[j++] = q;
          idx[j++] = q;
          idx[j++] = p + 1;
          idx[j++] = q + 1;
        }
      }
    }
  }
  // sparks: every fourth lies on a crest, the others on the slopes, more of them high up
  const n = (s > 2 ? 90000 : 60000) * VIEL,
    t = topf(n);
  for (let i = 0; i < n; i++) {
    const K = i % 3,
      linie = i % 4 === 0,
      iw = Math.floor(z() * NW),
      f = z(),
      u = linie ? 0 : Math.pow(z(), 1.7) * 0.8 * (NU - 1),
      iu = Math.floor(u),
      o = ((2 - K) * N + iw * NU + iu) * 3,
      q = ((2 - K) * N + ((iw + 1) % NW) * NU + iu) * 3,
      x = ort[o] + (ort[q] - ort[o]) * f,
      y = ort[o + 1] + (ort[q + 1] - ort[o + 1]) * f,
      zz = ort[o + 2] + (ort[q + 2] - ort[o + 2]) * f,
      hoch = 1 - iu / (NU - 1),
      g = z();
    misch(a, h, linie ? 0.6 + 0.4 * g : hoch * 0.9, (linie ? 0.16 + 1.1 * g * g * g : 0.05 + 0.55 * hoch * g * g * g) * (1 - 0.22 * K));
    rein(
      t,
      x * 0.996,
      y + 0.05,
      zz * 0.996,
      _c.r,
      _c.g,
      _c.b,
      z(),
      klemm((Math.abs(Math.atan2(x, zz)) / Math.PI) * 0.6 + 0.4 * (1 - hoch)),
      0,
      (linie ? 0.11 : 0.13) + 0.045 * K,
    );
  }
  return { t, art: RUHT, dauer: 5.5, luft: true, koerper: { ort, art, idx, a, h } };
};
const fels = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    fog: false,
    side: THREE.DoubleSide,
    uniforms: {
      mond: geteilt.mond,
      da: { value: 0 },
      weg: { value: 0 },
      hell: { value: 1 },
      hebt: { value: 0 },
      schon: { value: 0 },
      ton: { value: C('#27406e') },
      licht: { value: C('#c2d6ff') },
    },
    vertexShader: `attribute vec3 art; uniform float hebt; varying vec3 n,p,k; void main(){ n=normal; k=art; p=position; vec4 q=vec4(position,1.); q.y+=hebt; gl_Position=projectionMatrix*viewMatrix*q; }`,
    fragmentShader: `uniform vec3 mond,ton,licht; uniform float da,weg,hell,schon; varying vec3 n,p,k;
    float w(vec3 q){ return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5453); }
    float r(vec3 q){ vec3 i=floor(q), f=fract(q); f=f*f*(3.-2.*f); return mix(mix(mix(w(i),w(i+vec3(1,0,0)),f.x),mix(w(i+vec3(0,1,0)),w(i+vec3(1,1,0)),f.x),f.y),mix(mix(w(i+vec3(0,0,1)),w(i+vec3(1,0,1)),f.x),mix(w(i+vec3(0,1,1)),w(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float fels(vec3 q){ return .55*r(q*.42)+.29*r(q*1.05+7.)+.16*r(q*2.6+3.); }
    void main(){ vec3 N=normalize(n); if(N.y<0.) N=-N; vec3 q=p*vec3(1.,.55,1.); float f=fels(q); vec3 d=vec3(fels(q+vec3(.35,0,0))-f,fels(q+vec3(0,.35,0))-f,fels(q+vec3(0,0,.35))-f); N=normalize(N-d*1.5);
      vec3 M=normalize(vec3(mond.x,max(.35,mond.y),mond.z)), S=normalize(vec3(-M.z,.55,M.x)); float l=pow(max(0.,dot(N,M)),1.4)*.75+pow(max(0.,dot(N,S)),2.2)*.62, h=k.x, s=smoothstep(.50,.78,h*(.50+.62*k.y)+(f-.5)*.60)*smoothstep(.34,.66,N.y);
      vec3 c=ton*(.030+.34*l)*(.5+1.*f); c=mix(c,licht*(.028+.46*l),s*.85); c=mix(c,ton*.105,(1.-smoothstep(0.,.60,h))*.60+k.z*.20); /* haze gathers at the foot and with the distance */
      float a=smoothstep(.0,.30,h)*(1.-.12*k.z)*max(schon,smoothstep(.15,.95,da*1.25-(1.-h)*.25))*(1.-weg); if(a<.01) discard; gl_FragColor=vec4(c*hell*.62,a); ${AUSGABE} }`,
  });
const MALT = {
  trees(d, z) {
    const n = d.count,
      fein = d.detail ?? 1,
      voll = JE * fein,
      je = Math.min(voll, Math.floor(((mobil ? 42000 : 130000) * fein) / n)),
      t = topf(n * je),
      [k, h] = farbe(d, '#0f5a4a', '#a8ffc0'),
      stamm = d.color ? C(d.color).multiplyScalar(0.5) : C('#6d6a9c'),
      [, mz] = d.at;
    let i = 0;
    for (const [x, y, nr] of plaetze(n, d.at[0], mz, d.spread, n > 3 ? 3.4 : 1.2, z)) {
      const sorte = d.form === 'mixed' ? (z() < 0.6 ? 'fir' : 'leaf') : d.form,
        a = pflanze(sorte, nr % 3, voll),
        s = d.size * (0.62 + 0.62 * z()),
        dr = z() * P2,
        c = Math.cos(dr),
        q = Math.sin(dr),
        ton = z() * 0.35,
        fern = Math.hypot(x, y),
        g = (0.013 + 0.0016 * fern) * Math.sqrt(d.size / 4.6 / fein),
        ab = Math.floor(z() * a.n);
      for (let j = 0; j < je; j++) {
        const m = ((ab + j) % a.n) * 3,
          X = a.p[m] * s,
          Y = a.p[m + 1],
          Z = a.p[m + 2] * s;
        misch(k, h, a.m[m] * 0.55 + Y * 0.5 - ton, a.m[m + 1] * 0.95);
        if (a.m[m] === 0) misch(stamm, stamm, 0, 0.5 * a.m[m + 1]);
        rein(
          t,
          x + X * c - Z * q,
          Y * s,
          y + X * q + Z * c,
          _c.r,
          _c.g,
          _c.b,
          z(),
          Y * 0.72 + 0.28 * ((i * 0.618) % 1),
          a.m[m + 2] * 0.02 * s,
          g * (0.7 + 0.8 * z()),
        );
      }
      i++;
    }
    return { t, art: WEHT, dauer: 5.2 };
  },
  fireflies(d, z) {
    const t = topf(d.count),
      [, h] = farbe(d, '#ffd070', '#ffe28a');
    for (let i = 0; i < d.count; i++) {
      const w = z() * P2,
        r = Math.sqrt(z()) * d.spread;
      misch(h, h, 0, 1.15);
      rein(
        t,
        d.at[0] + Math.cos(w) * r,
        0.25 + 2.2 * z() * z(),
        d.at.at(-1) + Math.sin(w) * r,
        _c.r,
        _c.g,
        _c.b,
        z(),
        z(),
        1,
        0.034 * d.size,
      );
    }
    return { t, art: SCHWEBT, dauer: 4 };
  },
  water(d, z) {
    const [a, h] = farbe(d, '#2f6fae', '#bfe6ff');
    if (d.form === 'fall') {
      const n = 15000 * VIEL,
        H = 4.2 * d.size,
        B = d.spread * 0.28,
        t = topf(n),
        y = d.at.at(-1);
      for (let i = 0; i < n; i++) {
        const x = (z() - 0.5) * B,
          unten = i % 5 === 0;
        misch(a, h, z(), unten ? 0.3 : 0.34);
        if (unten) {
          const w = z() * P2,
            r = Math.sqrt(z()) * B * 0.8;
          rein(
            t,
            d.at[0] + x * 0.8,
            0.05,
            y - 0.4,
            _c.r,
            _c.g,
            _c.b,
            z(),
            z(),
            0,
            0.018,
            Math.cos(w) * r,
            0.25 * z(),
            Math.sin(w) * r * 0.8 - 0.5,
          );
        } else
          rein(
            t,
            d.at[0] + x,
            H + rauschen(x * 2, 3) * 0.2,
            y + rauschen(x * 1.3) * 0.4,
            _c.r,
            _c.g,
            _c.b,
            z(),
            z(),
            1,
            0.017,
            x * 0.06,
            -H,
            -0.45,
          );
      }
      return { t, art: STROEMT, dauer: 4 };
    }
    if (d.form === 'river') {
      const n = 17000 * VIEL,
        L = d.spread * 3,
        t = topf(n),
        my = Math.max(2.6, Math.min(5, d.at.at(-1) * 0.5)),
        bogen = (x) => my + d.spread * 0.16 * Math.sin(x * 0.33) + 0.018 * x * x;
      for (let i = 0; i < n; i++) {
        const x = (z() - 0.5) * L,
          q = (z() + z() - 1) * 0.95 * d.size,
          l = 1.1 + z(),
          y = bogen(x) + q;
        misch(a, h, z() * z(), 0.42);
        rein(
          t,
          x + d.at[0],
          0.03 + 0.02 * z(),
          y,
          _c.r,
          _c.g,
          _c.b,
          z(),
          klemm((x + L / 2) / L),
          0,
          0.015 + 0.0012 * Math.hypot(x, y),
          l,
          0,
          bogen(x + l) - bogen(x),
        );
      }
      return { t, art: STROEMT, dauer: 4 };
    }
    const n = Math.min(60000, 9000 + d.spread * d.spread * 420) * VIEL,
      t = topf(n);
    for (let i = 0; i < n; i++) {
      const w = z() * P2,
        rand = 1 + 0.07 * Math.sin(w * 3 + 1) + 0.035 * Math.sin(w * 7),
        q = Math.pow(z(), 0.56),
        r = q * d.spread * rand,
        x = Math.cos(w) * r + d.at[0],
        y = Math.sin(w) * r + d.at.at(-1);
      misch(a, h, z() * 0.5 + q * 0.2, 0.52 * (1 - 0.92 * klemm((q - 0.72) / 0.28)));
      rein(t, x, 0.03, y, _c.r, _c.g, _c.b, z(), (r / d.spread) * 0.8, d.size, 0.012 + 0.0016 * Math.hypot(x, y));
    }
    return { t, art: WELLT, dauer: 4 };
  },
  moon(d, z) {
    const n = 17000 * VIEL,
      t = topf(n),
      [a, h] = farbe(d, '#b88a5a', '#fff6e2'),
      [x, y, q] = ort3(d, 34),
      R = d.size / 2;
    for (let i = 0; i < n; i++) {
      const v = z() * 2 - 1,
        w = z() * P2,
        r = Math.sqrt(1 - v * v),
        X = r * Math.cos(w),
        Z = r * Math.sin(w),
        f = 0.5 * rauschen(X * 2.1 + v * 1.7 + 5, 2) + 0.5 * rauschen(v * 3.3 + Z + X * 0.6 + 9, 4);
      misch(a, h, f * 1.6 - 0.2, (0.2 + 1.1 * f * f) * (Z < 0 ? 0.22 + 1.0 * -Z : 0.04));
      rein(t, x + X * R, y + v * R, q + Z * R, _c.r, _c.g, _c.b, z(), (v + 1) / 2, 0, 0.01 * d.size + 0.06);
    }
    return { t, art: RUHT, dauer: 3.5, luft: true };
  },
  sun(d, z) {
    const n = 12000 * VIEL,
      t = topf(n),
      [a, h] = farbe(d, '#ff7a2c', '#fff0b8'),
      [x, y, q] = ort3(d, 14),
      R = d.size / 2;
    for (let i = 0; i < n; i++) {
      const v = z() * 2 - 1,
        w = z() * P2,
        r = Math.sqrt(1 - v * v),
        k = i % 3 ? 1 : 1 + 0.9 * Math.pow(z(), 3);
      misch(h, a, (k - 1) * 2.4 + 0.3 * z(), k > 1 ? 0.5 * Math.pow(2 - k, 3) : 0.85);
      rein(
        t,
        x + r * Math.cos(w) * R * k,
        y + v * R * k,
        q + r * Math.sin(w) * R * k,
        _c.r,
        _c.g,
        _c.b,
        z(),
        k - 1 + 0.4 * z(),
        0,
        0.016 * d.size + 0.06,
      );
    }
    return { t, art: RUHT, dauer: 3.5, luft: true };
  },
  planet(d, z) {
    const n0 = 11000 * VIEL,
      t = topf(n0 * d.count),
      [a, h] = farbe(d, '#7a5cff', '#ffd9a8'),
      [x0, y0, q0] = ort3(d, 22),
      R = d.size / 2;
    for (let s = 0; s < d.count; s++) {
      const x = x0 + (s ? (z() - 0.5) * d.spread * 6 : 0),
        y = y0 + (s ? (z() - 0.4) * 20 : 0),
        q = q0 + (s ? 14 * z() : 0),
        g = s ? 0.35 + 0.5 * z() : 1,
        kipp = 0.42 - s * 0.2;
      for (let i = 0; i < n0; i++) {
        const ring = i % 5 < 2 && s % 2 === 0;
        let X, Y, Z, hell;
        if (ring) {
          const w = z() * P2,
            r = 1.45 + 0.85 * z(),
            band = 0.35 + 0.65 * rauschen(r * 14, 5);
          X = Math.cos(w) * r;
          Y = 0;
          Z = Math.sin(w) * r;
          hell = 0.55 * band;
          misch(h, a, r - 1.5, hell);
        } else {
          Y = z() * 2 - 1;
          const w = z() * P2,
            r = Math.sqrt(1 - Y * Y);
          X = r * Math.cos(w);
          Z = r * Math.sin(w);
          const licht = klemm(0.15 + 0.9 * (X * 0.6 + Y * 0.3 - Z * 0.7));
          misch(a, h, rauschen(Y * 7 + 3, s) * 0.9 + 0.1, 0.1 + 0.8 * licht);
        }
        const c = Math.cos(kipp),
          k = Math.sin(kipp),
          X1 = X * c - Y * k,
          Y1 = X * k + Y * c,
          Z1 = Z * 0.96,
          Y2 = Y1 + (ring ? Z * 0.22 : 0);
        rein(t, x + X1 * R * g, y + Y2 * R * g, q + Z1 * R * g, _c.r, _c.g, _c.b, z(), z() * 0.6, 0, 0.009 * d.size + 0.06);
      }
    }
    return { t, art: RUHT, dauer: 4, luft: true };
  },
  stars(d, z) {
    const t = topf(d.count),
      [a, h] = farbe(d, '#9db8ff', '#fff2dc');
    for (let i = 0; i < d.count; i++) {
      const band = i % 5 < 2,
        w = z() * P2;
      let y = Math.pow(z(), 0.8) * 0.98 + 0.02,
        r = Math.sqrt(1 - y * y),
        x = Math.cos(w) * r,
        q = Math.sin(w) * r;
      if (band) {
        const s = (z() - 0.5) * 2.8,
          k = normal(z) * 0.1;
        x = Math.sin(s) * 0.8 + k * 0.6;
        y = Math.cos(s) * 0.9 + 0.06 + k * 0.3;
        q = 0.35 - k + 0.3 * Math.sin(s);
        if (y < 0.02) y = 0.02 + z() * 0.3;
        const l = Math.hypot(x, y, q);
        x /= l;
        y /= l;
        q /= l;
      }
      const g = Math.pow(z(), 7);
      misch(a, h, z(), band ? 0.22 + 1.1 * g : 0.4 + 1.5 * g);
      rein(t, x * 300, y * 300, q * 300, _c.r, _c.g, _c.b, z(), z(), 0, 0.75 * 0.78 + 1.6 * g * 0.0 + 0.012);
    }
    return { t, art: RUHT, dauer: 5, luft: true, himmel: true, fein: 0.55 };
  },
  aurora(d, z) {
    const n = 46000 * VIEL,
      t = topf(n),
      [a, h] = farbe(d, '#2bffa0', '#b070ff'),
      b0 = d.at.at(-1);
    for (let i = 0; i < n; i++) {
      const b = i % 3,
        u = (z() - 0.5) * 2,
        x = u * 130,
        y = b0 - 18 * b + 16 * Math.sin(u * 3.2 + b * 2) + 7 * Math.sin(u * 9 + b),
        saum = 17 + 8 * rauschen(u * 5 + b * 9),
        k = Math.pow(z(), 1.7),
        falte = 0.25 + 1.1 * Math.pow(rauschen(u * 34 + b * 50, b), 2);
      misch(a, h, k * 1.25, falte * (1 - k) * (0.8 - 0.2 * b) * 0.34 * (1 - u * u * 0.8) * d.size);
      rein(
        t,
        x,
        saum + k * 38 * (0.6 + 0.5 * rauschen(u * 12 + b, 7)),
        y,
        _c.r,
        _c.g,
        _c.b,
        z(),
        klemm(0.5 + u / 2) * 0.7 + 0.3 * k,
        2.6,
        0.34,
      );
    }
    return { t, art: WEHT, dauer: 6, luft: true };
  },
  snow(d, z) {
    return faellt(d, z, 1, '#e8f0ff', 0.022, 0.8);
  },
  rain(d, z) {
    return faellt(d, z, 2, '#9fc4ff', 0.011, 0.62);
  },
  mist(d, z) {
    const t = topf(d.count),
      [a, h] = farbe(d, '#4a5a86', '#8fa2cc');
    for (let i = 0; i < d.count; i++) {
      const w = z() * P2,
        r = 2.5 + Math.sqrt(z()) * d.spread;
      misch(a, h, z(), 0.5);
      rein(t, d.at[0] + Math.cos(w) * r, 0.25 + 0.9 * z(), Math.sin(w) * r, _c.r, _c.g, _c.b, z(), z(), 0.8, 1.8 + 2.6 * z());
    }
    return { t, art: WEHT, dauer: 5 };
  },
  fire(d, z) {
    const n0 = 4200 * VIEL,
      t = topf(n0 * d.count),
      a = d.color ? C(d.color) : C('#ff5a1c'),
      h = d.color ? C(d.color).lerp(C('#ffffff'), 0.6) : C('#ffd98a');
    for (let s = 0; s < d.count; s++) {
      const w0 = (s / d.count) * P2,
        x = d.at[0] + (d.count > 1 ? Math.cos(w0) * d.spread : 0),
        y = d.at.at(-1) + (d.count > 1 ? Math.sin(w0) * d.spread : 0);
      for (let i = 0; i < n0; i++) {
        const w = z() * P2,
          r = Math.sqrt(z()) * 0.23 * d.size,
          glut = i % 6 === 0,
          funke = i % 41 === 0,
          hoch = (funke ? 2.4 : 1.02) * (0.35 + 0.65 * z()) * (1 - (r / d.size) * 2.6) * d.size;
        misch(h, a, (r / d.size) * 3.4 + 0.4 * z(), glut ? 0.8 : 0.42);
        rein(
          t,
          x + Math.cos(w) * r,
          0.03 + (glut ? 0.02 : 0),
          y + Math.sin(w) * r,
          _c.r,
          _c.g,
          _c.b,
          z(),
          z(),
          funke ? 5 : d.size,
          (funke ? 0.012 : 0.02) * Math.sqrt(d.size),
          glut ? 0 : -Math.cos(w) * r * 0.8,
          glut ? 0.05 : hoch,
          glut ? 0 : -Math.sin(w) * r * 0.8,
        );
      }
    }
    return { t, art: STEIGT, dauer: 2.4 };
  },
  lanterns(d, z) {
    const n0 = Math.round(520 * VIEL + 60),
      t = topf(n0 * d.count),
      [a, h] = farbe(d, '#ff7a2c', '#ffe0a0');
    let k = 0;
    for (const [x, y] of plaetze(d.count, d.at[0], d.at.at(-1), d.count > 1 ? d.spread : 0.1, 1.6, z)) {
      const s = (k++ + 0.5) / d.count,
        H = d.at.length > 2 ? d.at[1] : 1.4 + 4.6 * z(),
        g = d.size * (0.8 + 0.4 * z());
      for (let i = 0; i < n0; i++) {
        const q = z(),
          w = z() * P2,
          r = (0.3 + 0.2 * Math.sin(Math.PI * Math.min(1, q * 1.12))) * (q > 0.93 ? (1 - q) * 14 : 1),
          rippe = 0.55 + 0.45 * Math.pow(Math.abs(Math.cos(w * 4)), 6);
        misch(h, a, q * 1.1, (1.05 - 0.75 * q) * rippe * 0.6);
        rein(
          t,
          x + Math.cos(w) * r * g,
          H + q * g,
          y + Math.sin(w) * r * g,
          _c.r,
          _c.g,
          _c.b,
          z(),
          s * 0.7 + 0.3 * q,
          s,
          0.02 * Math.sqrt(d.size / 0.42),
        );
      }
    }
    return { t, art: HAENGT, dauer: 4.5 };
  },
  flowers(d, z) {
    const n0 = Math.round(Math.min(260, 34000 / d.count) * (mobil ? 0.5 : 1)),
      t = topf(n0 * d.count),
      bunt = ['#ff6f9f', '#ffd35a', '#b78bff', '#ff9a6a', '#8fc7ff'].map(C);
    for (const [x, y] of plaetze(d.count, d.at[0], d.at.at(-1), d.count > 1 ? d.spread : 0.1, 0.7, z)) {
      const H = d.size * (0.7 + 0.6 * z()),
        f = d.color ? C(d.color) : bunt[Math.floor(z() * bunt.length)],
        hell = f.clone().lerp(C('#ffffff'), 0.5),
        bl = 5 + Math.floor(z() * 3),
        nx = (z() - 0.5) * 0.5,
        ny = (z() - 0.5) * 0.5,
        R = H * 0.24,
        g = 0.0065 + 0.0014 * Math.hypot(x, y);
      for (let i = 0; i < n0; i++) {
        const q = z();
        if (i % 4 === 0) {
          misch(C('#1c6b46'), C('#6fe0a0'), q, 0.26);
          rein(t, x + nx * H * 0.3 * q * q, q * H, y + ny * H * 0.3 * q * q, _c.r, _c.g, _c.b, z(), q * 0.55, 0.012 * q * H * 3, g * 0.8);
          continue;
        }
        const b = Math.floor(z() * bl),
          l = Math.sqrt(z()),
          qu = (z() - 0.5) * 0.62 * Math.sin(Math.PI * Math.min(1, l * 0.9 + 0.08)),
          w = ((b + qu) / bl) * P2,
          r = R * l,
          hebt = R * 0.55 * l * l;
        misch(f, hell, 1 - l + 0.3 * z(), l < 0.16 ? 0.9 : 0.3 + 0.35 * l);
        rein(
          t,
          x + nx * H * 0.3 + Math.cos(w) * r,
          H + hebt - nx * Math.cos(w) * r * 0.8,
          y + ny * H * 0.3 + Math.sin(w) * r,
          _c.r,
          _c.g,
          _c.b,
          z(),
          0.55 + 0.45 * l,
          0.036 * H,
          g,
        );
      }
    }
    return { t, art: WEHT, dauer: 4.2 };
  },
  grass(d, z) {
    const je = mobil ? 9 : 17,
      t = topf(d.count * je),
      [a, h] = farbe(d, '#0d4a3c', '#8ff0b4');
    for (let i = 0; i < d.count; i++) {
      const w = z() * P2,
        r = 0.35 + Math.pow(z(), 0.62) * d.spread,
        x = d.at[0] + Math.cos(w) * r,
        y = d.at.at(-1) * 0.4 + Math.sin(w) * r,
        H = d.size * (0.45 + 0.9 * z()),
        bx = (z() - 0.5) * H * 0.8,
        by = (z() - 0.5) * H * 0.8;
      for (let k = 0; k < je; k++) {
        const q = (k + z()) / je;
        misch(a, h, q * 1.1, 0.1 + 0.42 * q);
        rein(
          t,
          x + bx * q * q,
          q * H,
          y + by * q * q,
          _c.r,
          _c.g,
          _c.b,
          z(),
          q * 0.7 + 0.3 * (r / d.spread),
          0.16 * q * q * H,
          0.0065 + 0.0012 * Math.hypot(x, y),
        );
      }
    }
    return { t, art: WEHT, dauer: 4 };
  },
  mountains(d, z) {
    if (d.detail > 1) return feineBerge(d, z);
    const n = 64000 * VIEL,
      t = topf(n),
      [a, h] = farbe(d, '#27406e', '#c2d6ff');
    for (let i = 0; i < n; i++) {
      const kette = i % 3,
        R = 78 + kette * 34,
        w = (z() - 0.5) * P2,
        X = w * 9 + kette * 40,
        grat =
          0.2 +
          0.8 *
            Math.pow(0.55 * rauschen(X * 0.55, kette) + 0.29 * rauschen(X * 1.6, kette + 5) + 0.16 * rauschen(X * 4.1, kette + 9), 1.3) +
          0.05 * rauschen(X * 13, 2),
        q = Math.pow(z(), 0.42),
        hoch = grat * d.size * (0.7 + 0.5 * kette) * q,
        tief = (1 - q) * 30 + 5 * rauschen(X * 3 + q * 6, 7),
        rinne = Math.pow(rauschen(X * 9 + q * 2.4, kette + 3), 2);
      misch(a, h, q * q * 0.8 + rinne * 0.3, (0.1 + 0.6 * Math.pow(q, 5) + 0.28 * rinne) * (1 - 0.22 * kette));
      const r = R - tief;
      rein(
        t,
        Math.sin(w) * r,
        hoch,
        Math.cos(w) * r,
        _c.r,
        _c.g,
        _c.b,
        z(),
        klemm((Math.abs(w) / Math.PI) * 0.6 + 0.4 * (1 - q)),
        0,
        0.19 + 0.07 * kette,
      );
    }
    return { t, art: RUHT, dauer: 5.5, luft: true };
  },
  butterflies(d, z) {
    const bunt = ['#ff9d4a', '#7fc4ff', '#ffd76a', '#d58bff'].map(C);
    return schwarm(
      d,
      z,
      260,
      (i) => {
        const s = z() < 0.5 ? -1 : 1,
          vorn = z() < 0.6,
          w = z() * P2,
          r = Math.sqrt(z()),
          l = vorn
            ? [s * (0.32 + 0.3 * r * Math.cos(w)), 0, 0.2 + 0.26 * r * Math.sin(w)]
            : [s * (0.24 + 0.2 * r * Math.cos(w)), 0, -0.22 + 0.2 * r * Math.sin(w)],
          f = d.color ? C(d.color) : bunt[i % bunt.length];
        if (z() < 0.12) return [0, 0, z() * 0.6 - 0.3, C('#ffffff'), 0.5];
        return [...l, r > 0.8 ? C('#ffffff') : f, r > 0.8 ? 0.55 : 0.42];
      },
      [d.spread, 1.1, 0.2 * d.speed, 11],
      1,
    );
  },
  birds(d, z) {
    const [, h] = farbe(d, '#8ea6d8', '#eef3ff');
    return schwarm(
      d,
      z,
      420,
      () => {
        const s = z() < 0.5 ? -1 : 1,
          q = z(),
          q2 = Math.pow(z(), 0.6);
        if (z() < 0.3) {
          const y = z() - 0.5;
          return [normal(z) * 0.035 * (1 - Math.abs(y)), normal(z) * 0.03, y * 0.62, h, 0.7];
        }
        return [s * q2 * 0.78, 0, 0.1 - 0.22 * q2 * q2 + (q - 0.5) * 0.26 * (1.05 - q2), h, 0.3 + 0.35 * q2];
      },
      [d.spread, 3.2, 0.11, 4.2],
      1,
    );
  },
  fish(d, z) {
    const wal = d.size > 3,
      [a, h] = farbe(d, '#4a86d8', '#ffd6a0');
    return schwarm(
      d,
      z,
      wal ? 14000 : 420,
      () => {
        const q = z(),
          x = q - 0.42,
          dick = (wal ? 0.105 : 0.15) * Math.pow(Math.sin(Math.PI * Math.pow(q, 0.72)), 0.8) + 0.008,
          w = z() * P2,
          k = z();
        if (k < 0.1) {
          const s = z() * 2 - 1,
            u = z();
          return wal ? [s * 0.16 * (0.4 + u), 0, -0.5 - 0.1 * u + 0.1 * Math.abs(s), h, 0.5] : [0, s * 0.15 * u, -0.46 - 0.16 * u, h, 0.5];
        }
        if (k < 0.17) {
          const s = z() < 0.5 ? -1 : 1,
            u = z();
          return [s * (dick * 0.8 + u * (wal ? 0.15 : 0.1)), -0.03 - u * 0.05, 0.16 - u * 0.13 + z() * 0.05, h, 0.45];
        }
        const unten = Math.sin(w) < -0.15;
        return [Math.cos(w) * dick * (wal ? 1 : 0.55), Math.sin(w) * dick, -x * 1.0 + 0.06, unten ? h : a, unten ? 0.42 : 0.34 + 0.3 * z()];
      },
      [d.spread, wal ? 1.6 : 1.4, wal ? 0.05 : 0.17, wal ? -1.1 : -7],
      d.size,
    );
  },
  words(d, z) {
    const n = Math.min(9000, 500 + d.text.length * 240) * (mobil ? 0.5 : 1),
      l = wortPunkte(d.text, d.size, Math.min(6, Math.max(1.5, d.size * 11)), n, z),
      t = topf(l.length || 1),
      [, h] = farbe(d, '#ffc98a', '#fff1d8'),
      [x, y, q] = ort3(d, 1.6),
      w = Math.atan2(x, q),
      c = Math.cos(w),
      s = Math.sin(w),
      g = d.size * 0.04;
    for (const [a, b, u] of l) {
      misch(h, h, 0, 0.55);
      rein(t, x + a * c, y + b, q - a * s, _c.r, _c.g, _c.b, z(), u, 0, g);
    }
    return { t, art: RUHT, dauer: 2.2, luft: true, dicht: true };
  },
  shape(d, z) {
    const fl = d.parts.map(flaeche),
      summe = fl.reduce((a, b) => a + b, 0),
      fein = d.detail ?? 1,
      n0 = Math.min(26000, 5000 + d.parts.length * 900) * VIEL * fein,
      je = Math.max(900, Math.min(n0, (90000 * fein * VIEL) / d.count)),
      t = topf(je * d.count + d.parts.length * d.count),
      grund = d.color ? C(d.color) : C('#a9c4ff'),
      H = d.at.length > 2 ? d.at[1] : 0,
      fern = Math.hypot(d.at[0], d.at.at(-1)),
      Q = new THREE.Quaternion(),
      E = new THREE.Euler(),
      v = new V(),
      g = Math.max(0.007, Math.min(0.05, d.size * 0.005)) / Math.sqrt(fein) + (0.0011 * Math.min(60, fern)) / Math.sqrt(fein);
    let s = 0;
    for (const [x0, y0] of d.count > 1
      ? plaetze(d.count, d.at[0], d.at.at(-1), d.spread, 1.6 + d.size * 0.5, z)
      : [[d.at[0], d.at.at(-1)]]) {
      const dr = d.count > 1 ? z() * P2 : ((d.turn ?? 0) * Math.PI) / 180,
        c = Math.cos(dr),
        k = Math.sin(dr);
      d.parts.forEach((p, pi) => {
        const m = Math.ceil((je * fl[pi]) / summe),
          f = p.color ? C(p.color) : grund,
          hell = f.clone().lerp(C('#ffffff'), 0.35),
          [a, b, e] = p.turn ?? [0, 0, 0];
        Q.setFromEuler(E.set((a * Math.PI) / 180, (b * Math.PI) / 180, (e * Math.PI) / 180));
        for (let i = 0; i < m; i++) {
          const [px, py, pz, hh] = teilPunkt[p.p](z);
          v.set(px * p.size[0], py * p.size[1], pz * p.size[2]).applyQuaternion(Q);
          const X = (v.x + p.at[0]) * d.size,
            Y = (v.y + p.at[1]) * d.size,
            Z = -(v.z + p.at[2]) * d.size;
          misch(f, hell, hh - 0.5, 0.1 + 0.4 * hh);
          rein(t, x0 + X * c - Z * k, H + Y, y0 + X * k + Z * c, _c.r, _c.g, _c.b, z(), klemm(Y / (d.size * 1.2)) * 0.7 + 0.3 * z(), 0, g);
        }
      });
      s++;
    }
    return { t, art: RUHT, dauer: 3.8, spin: d.spin ?? 0, luft: d.at.length > 2 };
  },
};
const ort3 = (d, h) => (d.at.length > 2 ? d.at : [d.at[0], h, d.at[1]]);
const faellt = (d, z, art, ton, g, h) => {
  const n = d.count * (mobil ? 0.5 : 1),
    t = topf(n),
    [, c] = farbe(d, ton, ton);
  for (let i = 0; i < t.n; i++) {
    misch(c, c, 0, h * (0.6 + 0.6 * z()));
    const x = (z() - 0.5) * 18,
      y = z() * 7,
      q = (z() - 0.5) * 18;
    if (art === 1) rein(t, x, y, q, _c.r, _c.g, _c.b, z(), z(), 1, g * (0.6 + 0.9 * z()));
    else {
      /* a drop is five sparks, one above the other, that keep the same chance */ if (i % 5) continue;
      const w = z();
      for (let k = 0; k < 5; k++)
        rein(t, x, y + k * 0.035, q, _c.r * (1 - k * 0.18), _c.g * (1 - k * 0.18), _c.b * (1 - k * 0.18), w, w, 2, g * (1 - k * 0.08));
    }
  }
  return { t, art: FAELLT, dauer: 3.5 };
};
const schwarm = (d, z, je, macht, flug, laenge) => {
  const n0 = Math.max(24, Math.round(Math.min(je, 70000 / d.count) * (mobil ? 0.5 : 1))),
    t = topf(n0 * d.count),
    H = d.at.length > 2 ? d.at[1] : 2;
  for (let s = 0; s < d.count; s++) {
    const wer = (s + 0.37) / d.count;
    for (let i = 0; i < n0; i++) {
      const [x, y, q, f, h] = macht(s);
      misch(f, f, 0, h);
      rein(
        t,
        d.at[0],
        H,
        d.at.at(-1),
        _c.r,
        _c.g,
        _c.b,
        z(),
        z() * 0.6 + 0.4 * wer,
        wer,
        Math.max(0.008, d.size * (d.size > 3 ? 0.0052 : 0.02)),
        x * d.size,
        y * d.size,
        q * d.size,
      );
    }
  }
  return { t, art: FLIEGT, dauer: 3.6, flug, laenge: laenge === 1 ? d.size : laenge, luft: true };
};

export function baueErschaffen(szene, klang, { halle, server = true } = {}) {
  const M0 = stoff(),
    z = wuerfler(77),
    anker = { p: new V(), gier: 0, da: false },
    _a = new V(),
    _b = new V(),
    _q = new THREE.Quaternion(),
    gast = new V();
  const baue = (t, art) => {
      const g = new THREE.BufferGeometry(),
        n = Math.min(t.i, t.n),
        a = (x, k) => new THREE.BufferAttribute(x.length === n * k ? x : x.subarray(0, n * k), k);
      g.setAttribute('position', a(t.p, 3));
      g.setAttribute('farbe', a(t.f, 3));
      g.setAttribute('wie', a(t.w, 4));
      g.setAttribute('lok', a(t.l, 3));
      g.setAttribute('von', a(t.p.slice(0, n * 3), 3));
      g.boundingSphere = new THREE.Sphere(new V(), 1e9);
      const m = M0.clone();
      for (const k of ['zeit', 'pix', 'gast']) m.uniforms[k] = geteilt[k];
      m.uniforms.art.value = art;
      const o = new THREE.Points(g, m);
      o.frustumCulled = false;
      o.renderOrder = 6.5;
      o.raycast = () => {};
      szene.add(o);
      return { o, u: m.uniforms, g, n };
    },
    koerper = (x, k, grund, schon) => {
      const c = Math.cos(anker.gier),
        s = Math.sin(anker.gier),
        p = k.ort;
      for (let i = 0; i < p.length; i += 3) {
        const X = p[i],
          Z = p[i + 2];
        p[i] = anker.p.x + X * c - Z * s;
        p[i + 1] += grund;
        p[i + 2] = anker.p.z - X * s - Z * c;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      g.setAttribute('art', new THREE.BufferAttribute(k.art, 3));
      g.setIndex(new THREE.BufferAttribute(k.idx, 1));
      g.computeVertexNormals();
      const m = fels();
      for (const u of ['da', 'weg', 'hell', 'hebt']) m.uniforms[u] = x.u[u];
      m.uniforms.schon.value = schon ? 1 : 0;
      m.uniforms.ton.value = k.a;
      m.uniforms.licht.value = k.h;
      const o = new THREE.Mesh(g, m);
      o.frustumCulled = false;
      o.raycast = () => {};
      o.renderOrder = 5.2;
      x.o.add(o);
      x.fest = o;
    },
    fort = (x) => {
      if (x.fest) {
        x.fest.geometry.dispose();
        x.fest.material.dispose();
      }
      szene.remove(x.o);
      x.g.dispose();
      x.o.material.dispose();
    };
  // one point that never shines: with it the program is translated while the room starts, not in the middle of his first sentence
  const probe = topf(1);
  rein(probe, 0, -50, 0, 0, 0, 0, 0, 0, 0, 0.01);
  const wach = baue(probe, 0);
  wach.o.visible = false;
  {
    const g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'art']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(9), 3));
    const o = new THREE.Mesh(g, fels());
    o.frustumCulled = false;
    o.raycast = () => {};
    wach.o.add(o);
  }
  {
    const l = [
        ['fir', 0],
        ['fir', 1],
        ['fir', 2],
        ['leaf', 0],
        ['leaf', 1],
        ['leaf', 2],
      ],
      tu = () => {
        const x = l.shift();
        if (!x) return;
        pflanze(...x, JE);
        setTimeout(tu, 60);
      };
    setTimeout(tu, 1500);
  }
  const ohneKi = new Set();
  let raum = null,
    da = 0,
    steht = new Map(),
    alte = [],
    schlange = [],
    nr = -1,
    spruch = null,
    uhr = 0,
    frei = false,
    stimmung = null,
    ruhig = null,
    gesagt = false,
    tiefe = null,
    leerSeit = null,
    getan = null,
    zaehler = 0,
    ruht = 0,
    letzteHoehe = 0; /* what his last sentence did: 'things' | 'other' */ /* that nobody refines is said once in each visit */
  // from the plan of the room (right, ahead) to where he came in, on the ground that is there
  const insFreie = (t, d, luft, himmel) => {
    const c = Math.cos(anker.gier),
      s = Math.sin(anker.gier),
      grund = boden(anker.p.x, anker.p.z),
      fliegt = t.art === FLIEGT,
      n = Math.min(t.t.i, t.t.n),
      p = t.t.p,
      l = t.t.l;
    let ax = NaN,
      az = NaN,
      h = grund;
    const hoehen = new Map(),
      hoch = (x, zz) => {
        const k = Math.round(x * 2) * 4096 + Math.round(zz * 2);
        let q = hoehen.get(k);
        if (q === undefined) hoehen.set(k, (q = boden(x, zz)));
        return q;
      };
    for (let i = 0; i < n; i++) {
      const j = i * 3,
        x = p[j],
        y = p[j + 2];
      const X = anker.p.x + x * c - y * s,
        Z = anker.p.z - x * s - y * c;
      h = luft ? grund : hoch(X, Z);
      p[j] = X;
      p[j + 1] += h;
      p[j + 2] = Z;
      if (!fliegt) {
        const lx = l[j],
          lz = l[j + 2];
        if (lx || lz) {
          l[j] = lx * c - lz * s;
          l[j + 2] = -lx * s - lz * c;
        }
      }
    }
    return grund;
  };
  const mitteVon = (d) => {
    const [x, y, q] = ort3(d, 0),
      c = Math.cos(anker.gier),
      s = Math.sin(anker.gier);
    return new V(anker.p.x + x * c - q * s, boden(anker.p.x, anker.p.z) + y, anker.p.z - x * s - q * c);
  };
  // where the sparks of a new thing come from: the words he said, the thing it was before, or a point in front of him
  const herkunft = (x, quelle, alt) => {
    const v = x.g.attributes.von,
      n = x.n;
    if (alt) {
      const p = alt.g.attributes.position.array,
        m = alt.n,
        f = n > m ? m / n : 1;
      for (let i = 0; i < n; i++) {
        const k = Math.min(m - 1, Math.floor(i * (n > m ? f : m / n))) * 3;
        v.array[i * 3] = p[k];
        v.array[i * 3 + 1] = p[k + 1] + alt.u.hebt.value;
        v.array[i * 3 + 2] = p[k + 2];
      }
      x.u.aus.value = 0;
    } else {
      const p = quelle?.g.attributes.position.array,
        m = quelle?.n ?? 0;
      _a.set(anker.p.x - Math.sin(anker.gier) * 1.7, gast.y - 0.35, anker.p.z - Math.cos(anker.gier) * 1.7);
      for (let i = 0; i < n; i++) {
        if (m) {
          const k = Math.floor(z() * m) * 3;
          v.array[i * 3] = p[k];
          v.array[i * 3 + 1] = p[k + 1];
          v.array[i * 3 + 2] = p[k + 2];
        } else {
          v.array[i * 3] = _a.x + normal(z) * 0.12;
          v.array[i * 3 + 1] = _a.y + normal(z) * 0.12;
          v.array[i * 3 + 2] = _a.z + normal(z) * 0.12;
        }
      }
    }
    x.u.dicht.value = klemm(((quelle?.n ?? 900) * 0.35) / n, 0.004, 1);
    v.needsUpdate = true;
  };
  const setzeHin = ({ d, sofort }) => {
    const w = wuerfler([...d.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)),
      t = MALT[d.kind]?.(d, w);
    if (!t) return;
    const grund = insFreie(t, d, t.luft, t.himmel),
      x = baue(t.t, t.art),
      alt = steht.get(d.id);
    if (t.koerper) koerper(x, t.koerper, grund, !!alt?.x.fest);
    /* the moon he has named and the moon of the sky are one: where the light comes later, it comes exactly there */ const himmelsmond =
      d.kind === 'moon' && !!api.eigenerHimmel?.() && Math.hypot(d.at[0] - MOND.x, d.at.at(-1) - MOND.z) < 0.5;
    if (himmelsmond) {
      const m = mitteVon(d),
        p = x.g.attributes.position.array,
        W = 90,
        k = (2 * W * MOND.gross) / d.size,
        z_ = geteilt.mond.value;
      for (let i = 0; i < p.length; i += 3) {
        p[i] = anker.p.x + z_.x * W + (p[i] - m.x) * k;
        p[i + 1] = gast.y + z_.y * W + (p[i + 1] - m.y) * k;
        p[i + 2] = anker.p.z + z_.z * W + (p[i + 2] - m.z) * k;
      }
      const w4 = x.g.attributes.wie.array;
      for (let i = 3; i < w4.length; i += 4) w4[i] *= k;
    }
    x.u.mitte.value.copy(mitteVon(d));
    if (t.art === FAELLT) x.u.mitte.value.y = grund;
    x.u.tempo.value = d.speed;
    x.u.hell.value = d.glow * (t.fein ?? 1) * (HELL[d.kind] ?? 1);
    if (t.spin) x.u.spin.value = t.spin;
    if (t.flug) x.u.flug.value.set(...t.flug);
    if (t.art === FLIEGT) x.u.puls.value = t.laenge ?? 1;
    const gleich = alt && ![FAELLT, FLIEGT].includes(t.art) && alt.art === t.art;
    herkunft(x, spruch?.x ?? api.quelle, gleich ? alt.x : null);
    x.o.visible = da > 0.002;
    const e = { d, x, art: t.art, t: sofort ? 1e3 : 0, dauer: gleich ? 1.8 : t.dauer, hell: x.u.hell.value, himmelsmond, grund };
    if (alt) {
      if (gleich) fort(alt.x);
      else alte.push({ x: alt.x, t: 0 });
    }
    steht.set(d.id, e);
    if (!sofort) klang?.waehlt?.();
  };
  const leere = () => {
      for (const e of steht.values()) fort(e.x);
      for (const a of alte) fort(a.x);
      steht.clear();
      alte = [];
      schlange = [];
      nr = -1;
      getan = null;
      spruchWeg(true);
    },
    spruchWeg = (sofort) => {
      if (!spruch) return;
      if (sofort) fort(spruch.x);
      else alte.push({ x: spruch.x, t: 0, kurz: true });
      spruch = null;
    };
  const nimm = (s, sofort) => {
    nr = s.nr;
    const da_ = new Set(s.things.map((d) => d.id));
    for (const [id, e] of steht)
      if (!da_.has(id)) {
        alte.push({ x: e.x, t: 0 });
        steht.delete(id);
      }
    schlange = s.things.filter((d) => JSON.stringify(steht.get(d.id)?.d) !== JSON.stringify(d)).map((d) => ({ d, sofort }));
    if (!sofort) zaehler += schlange.length;
    getan = schlange.length ? 'things' : 'other';
    if (spruch && !schlange.length) spruchWeg(); /* taken back, put away: there is nothing for the words to turn into */
  };

  // ---- a few quiet words to begin with, low in front of him. They need neither a voice nor an AI, come only when he asks for them in the menu of the room, and go as soon as something stands here
  const worte = [];
  let anfang = false,
    reihe = 'wurzel',
    arc = 0,
    sicht = 0,
    wartet = false;
  const post = async (x) => {
    if (wartet) return null;
    wartet = true;
    try {
      return await halle.sende({ room: halle.jetzt?.id, ...x });
    } finally {
      wartet = false;
    }
  };
  const ADD =
      (kind, x = {}) =>
      () =>
        post({ do: 'scene', ops: [{ op: 'add', kind, ...x }] }),
    werde = (typ, titel) => async () => {
      const id = halle.jetzt?.id;
      if (!id) return;
      await post({ do: 'title', text: titel });
      await post({ do: 'look', type: typ });
      halle.betritt(id);
    };
  const REIHEN = {
    wurzel: () => [
      [
        T('Etwas hinstellen'),
        () => {
          reihe = 'dinge';
        },
      ],
      [
        T('Umgebung'),
        () => {
          reihe = 'ort';
        },
      ],
      [T('Lernen'), werde('study', T('Lernen'))],
      [T('Musik'), werde('music', T('Musik'))],
      [
        T('Ideen sammeln'),
        async () => {
          await post({ do: 'title', text: T('Ideen') });
          await post({ do: 'scene', ops: [{ op: 'ideas' }] });
          zeigt(false);
          api.aufHinweis?.(T('Jeder Satz bleibt hier als Licht stehen.'));
        },
      ],
      [T('Ruhe'), werde('quiet', T('Ruhe'))],
      [
        T('Schließen'),
        () => {
          zeigt(false);
        },
      ],
    ],
    dinge: () => [
      [T('Wald'), ADD('trees')],
      [T('Wasser'), ADD('water')],
      [T('Glühwürmchen'), ADD('fireflies')],
      [T('Blumen'), ADD('flowers')],
      [T('Feuer'), ADD('fire')],
      [T('Sterne'), ADD('stars')],
      [
        T('Zurück'),
        () => {
          reihe = 'wurzel';
        },
      ],
    ],
    ort: () => [
      [T('Leere'), () => post({ do: 'scene', around: 'empty' })],
      [T('Nacht'), () => post({ do: 'scene', around: 'off', mood: 'nacht' })],
      [T('Nebel'), () => post({ do: 'scene', around: 'off', mood: 'nebel' })],
      [T('Polarlicht'), () => post({ do: 'scene', around: 'off', mood: 'polar' })],
      ...(halle.daten.surrounding ? [[T('Landschaft'), () => post({ do: 'scene', around: 'all' })]] : []),
      [
        T('Zurück'),
        () => {
          reihe = 'wurzel';
        },
      ],
    ],
  };
  const zeigt = (an) => {
      anfang = an;
      if (an) {
        reihe = 'wurzel';
        arc = NaN;
      }
    },
    schrift = (i) => (worte[i] ??= { s: baueSchrift(szene, 0.62, 0.15, mobil ? 560 : 820), nah: 0, soll: 0, text: '', da: 0 });
  const macheWorte = (dt, blick, vr, darf) => {
    sicht = klemm(sicht + (anfang && darf ? dt / 1.6 : -dt / 0.5));
    const l = anfang ? REIHEN[reihe]() : [];
    if (
      sicht > 0 &&
      (Number.isNaN(arc) ||
        Math.abs(Math.atan2(Math.sin(Math.atan2(-blick.x, -blick.z) - arc), Math.cos(Math.atan2(-blick.x, -blick.z) - arc))) > 1.5)
    )
      arc = Math.atan2(-blick.x, -blick.z);
    const R = vr ? 1.75 : 1.9,
      n = Math.max(l.length, worte.length);
    for (let i = 0; i < n; i++) {
      const w = schrift(i),
        x = l[i];
      if (x && w.text !== x[0]) {
        w.text = x[0];
        w.da = 0;
      }
      w.tat = x?.[1] ?? null;
      w.da = klemm(w.da + (x ? dt / 0.6 : -dt / 0.3));
      w.nah = zu(w.nah, w.soll, dt, 10);
      w.soll = 0;
      const a = weich(sicht) * weich(w.da) * (0.34 + 0.66 * w.nah);
      if (a < 0.004 || !w.text) {
        w.s.setz(0);
        continue;
      }
      w.s.schreibe([{ text: w.text, h: 0.078, dick: 500 }], 0.6);
      w.s.setz(a);
      w.s.u.tinte.value.setRGB(1, 0.9 + 0.05 * w.nah, 0.74 + 0.14 * w.nah);
      const b = arc - (i - (l.length - 1) / 2) * (vr ? 0.27 : 0.205);
      w.s.m.position.set(
        gast.x - Math.sin(b) * R,
        gast.y - (vr ? 0.52 : 0.78) + 0.02 * Math.sin(uhr * 0.7 + i * 1.7),
        gast.z - Math.cos(b) * R,
      );
      w.s.m.lookAt(gast.x, gast.y, gast.z);
      w.s.m.scale.setScalar(1 + 0.1 * w.nah);
    }
  };

  const api = {
    quelle: null,
    /* sparks of a sentence that was said in the white room (satz.js): what comes first in the new room grows out of them */ get waechst() {
      return schlange.length > 0 || [...steht.values()].some((e) => e.t < e.dauer);
    },
    get gekommen() {
      return steht.size > 0 && !schlange.length;
    },
    neueste: () => [...steht.values()].filter((e) => e.t < e.dauer).map((e) => e.d),
    get zaehler() {
      return zaehler;
    },
    get spricht() {
      return !!spruch;
    },
    aufHinweis: null,
    aufStimmung: null,
    aufLeer: null,
    eigenerHimmel: null,
    /* true: the light of the sky comes later here */ wohin: null,
    /* (Vector3) => true when his sentence belongs somewhere: a point of the map, the thing that is being built */ get zeigt() {
      return sicht > 0.4 && anfang;
    },
    get frei() {
      return frei;
    },
    get dinge() {
      return [...steht.values()];
    },
    get wartet() {
      return spruch?.keim === true;
    },
    get offen() {
      return anfang;
    },
    anfang: zeigt,
    // what he just said. true = it is shown here as light, and nobody else needs to write it down
    satz(text, wo) {
      if (!frei) return false;
      const t = String(text).trim().slice(0, 160),
        l = wortPunkte(t, 0.105, 1.75, Math.min(8000, 1200 + t.length * 110) * (mobil ? 0.5 : 1), z);
      if (!l.length) return false;
      spruchWeg();
      const p = topf(l.length),
        w = Math.atan2(wo.x - gast.x, wo.z - gast.z),
        c = Math.cos(w),
        s = Math.sin(w),
        f = C('#ffc880');
      for (const [x, y, u] of l)
        rein(p, wo.x - x * c, wo.y + y, wo.z + x * s, f.r * 0.5, f.g * 0.5, f.b * 0.5, z(), u * 0.8, 0, 0.0062 + 0.003 * z());
      const x = baue(p, RUHT);
      const v = x.g.attributes.von.array;
      for (let i = 0; i < x.n * 3; i++) v[i] += normal(z) * 0.05;
      x.u.aus.value = 0;
      getan = null;
      spruch = { x, t: 0, wo: wo.clone(), keim: false, m: 0, nr };
      return true;
    },
    // an answer has come, or nobody listens: the waiting light goes, or stays as a small ember
    antwort() {
      if (spruch?.keim) spruchWeg();
    },
    niemand() {
      if (spruch) spruch.liegt = true;
    },
    // the words of the conversation for the moment when nobody can refine
    leerWort() {
      if (!frei) return null;
      if (api.wohin?.(_b)) {
        if (ohneKi.has(raum)) return '';
        ohneKi.add(raum);
        return T('Das steht im Konzept. Gebaut wird, sobald hier eine KI zuhört.');
      }
      /* once in each visit */ if (getan === 'other' || (getan && gesagt)) return '';
      if (getan) gesagt = true;
      return getan
        ? T('Das Grobe steht. Zum Verfeinern hört Claude gerade nicht zu.')
        : T('Das kenne ich noch nicht von selbst, und Claude hört hier gerade nicht zu.');
    },
    taten: {
      starts: {
        da: () => frei,
        an: () => anfang,
        name: () => (anfang ? T('Startpunkte ausblenden') : T('Startpunkte')),
        tu: () => zeigt(!anfang),
      },
      'take-back': { da: () => frei && !!halle.daten.scene?.back, tu: () => post({ do: 'scene', ops: [{ op: 'undo' }] }) },
    },
    bediene(q) {
      if (!anfang || sicht < 0.5) return null;
      let b = null,
        m = 0.075;
      for (const [i, w] of worte.entries()) {
        if (!w.tat || !w.s.m.visible) continue;
        _a.copy(w.s.m.position).sub(q.ort);
        const weit = _a.length(),
          a = Math.acos(klemm(_a.dot(q.richt) / weit, -1, 1)),
          rx = Math.atan(w.s.weite / 2 / weit) + 0.02;
        const d = a / Math.max(1, rx / 0.075);
        if (d < m) {
          m = d;
          b = { w, weit, i };
        }
      }
      if (!b) {
        q.anfangWar = null;
        return null;
      }
      b.w.soll = 1;
      const neu = q.anfangWar !== b.i;
      q.anfangWar = b.i;
      if (q.start && !wartet) {
        klang?.waehlt?.();
        b.w.tat();
      }
      return { weit: b.weit, neu };
    },
    bild(dt, l, blick, { darf = true, vr = false } = {}) {
      uhr += dt;
      gast.copy(l);
      const r = halle.jetzt,
        s = halle.daten.scene ?? null,
        gilt = darf && !!r && !halle.an && !!s;
      frei = gilt && !r.guest;
      if (raum !== (gilt ? r.id : raum)) {
        leere();
        raum = r.id;
        anker.da = false;
        gesagt = false;
        tiefe = null;
        stimmung = r.look?.mood;
        ruhig = 0;
        zeigt(false);
        leerSeit = s.things.length || s.ideas ? null : 0;
      }
      if (gilt && !anker.da) {
        anker.da = true;
        anker.p.copy(l);
        anker.gier = Math.atan2(-blick.x, -blick.z);
      }
      da = klemm(da + (gilt ? dt / 0.8 : -dt / (halle.an && !halle.voll ? 1.3 : 0.4)));
      if (gilt && r.look?.mood !== stimmung) {
        stimmung = r.look?.mood;
        api.aufStimmung?.();
      }
      // a room that is entered again has everything at once, only softly; what comes while he is here grows
      if (gilt && s.nr !== nr) {
        const erst = nr < 0 && ruhig !== null && ruhig < 0.5 && !spruch && !api.quelle && s.things.length > 0;
        if (!spruch || spruch.t > LESEN || erst) {
          nimm(s, erst && s.things.length > 0);
          if (anfang && s.things.length && reihe === 'wurzel') zeigt(false);
        }
      }
      if (ruhig !== null) ruhig += dt;
      // a breath to look around first, then he is asked once. Not when he has already spoken or something stands here
      if (leerSeit !== null) {
        if (!gilt || spruch || api.quelle || s.things.length || s.ideas) leerSeit = null;
        else if ((leerSeit += dt) > 2.2) {
          leerSeit = null;
          api.aufLeer?.();
        }
      }
      // the ground has risen under what stands here: everything moves up with it
      if (gilt && anker.da) {
        const g = boden(anker.p.x, anker.p.z);
        for (const e of steht.values()) e.x.u.hebt.value = zu(e.x.u.hebt.value, g - e.grund, dt, 9);
        /* while it rises everything is only lifted with it; built anew, on the real slopes, it is once, when the ground has come to rest */ ruht =
          Math.abs(g - letzteHoehe) < 0.002 ? ruht + dt : 0;
        letzteHoehe = g;
        if (tiefe === null || !steht.size) tiefe = g;
        else if (Math.abs(g - tiefe) > 0.06 && ruht > 0.5 && !schlange.length) {
          tiefe = g;
          schlange = [...steht.values()].map((e) => ({ d: e.d, sofort: false }));
        }
      }
      if (schlange.length) {
        setzeHin(schlange.shift());
        if (!schlange.length && spruch) spruchWeg();
      }
      if (spruch) {
        spruch.t += dt;
        const u = spruch.x.u;
        u.da.value = klemm(spruch.t / 0.55);
        u.hell.value = weich(da);
        if (!spruch.keim && spruch.t > (api.wohin?.(_b) ? 2.3 : 3.4)) {
          spruch.keim = true;
          spruch.fort = !!api.wohin?.(_b);
          if (spruch.fort) spruch.wo.copy(_b);
          const eng = spruch.fort ? 0.045 : 0.1;
          const g = spruch.x.g,
            p = g.attributes.position.array,
            v = g.attributes.von.array;
          v.set(p);
          for (let i = 0; i < p.length; i += 3) {
            _a.set(normal(z), normal(z), normal(z))
              .normalize()
              .multiplyScalar(eng * Math.cbrt(z()));
            p[i] = spruch.wo.x + _a.x;
            p[i + 1] = spruch.wo.y - 0.06 + _a.y;
            p[i + 2] = spruch.wo.z + _a.z;
          }
          g.attributes.position.needsUpdate = g.attributes.von.needsUpdate = true;
          u.mitte.value.copy(spruch.wo);
          u.mitte.value.y -= 0.06;
          spruch.m = 0;
        }
        if (spruch.keim) {
          spruch.m += dt;
          u.da.value = klemm(spruch.m / 1.6);
          u.puls.value = weich(spruch.m - 1.2) * (spruch.liegt ? 0.3 : 1);
          u.hell.value = weich(da) * (1 - 0.62 * weich(spruch.m / 1.6)) * (spruch.liegt ? 0.5 : 1);
          if (spruch.m > (spruch.fort ? 1.7 : spruch.liegt ? 25 : 150)) spruchWeg();
        }
      }
      for (const e of steht.values()) {
        e.t += dt;
        const g = klemm(e.t / e.dauer);
        e.x.u.da.value = g;
        e.x.u.hell.value =
          e.hell * (e.himmelsmond ? 1 - 0.85 * klemm(geteilt.ruhe.value) : 1) * weich(da) * (e.t > 900 ? weich((e.t - 1e3) / 1.6) : 1);
        e.x.o.visible = da > 0.002;
      }
      alte = alte.filter((a) => {
        a.t += dt / (a.kurz ? 0.7 : 1.6);
        a.x.u.weg.value = Math.min(1, a.t);
        a.x.o.visible = da > 0.002;
        if (a.t >= 1) {
          fort(a.x);
          return false;
        }
        return true;
      });
      if (!gilt && da <= 0 && raum && halle.jetzt?.id !== raum) {
        leere();
        raum = null;
      }
      wach.o.visible = false;
      macheWorte(dt, blick, vr, frei && !spruch);
    },
    uebernimm(alt) {
      const s = alt.stand?.();
      if (s) {
        anker.p.copy(s.p);
        anker.gier = s.gier;
        anker.da = s.da;
        raum = s.raum;
        ruhig = 0;
        zeigt(s.anfang);
        da = 1;
      }
    },
    stand: () => ({ p: anker.p, gier: anker.gier, da: anker.da, raum, anfang }),
    raus() {
      leere();
      fort(wach);
      for (const w of worte) w.s.raus();
    },
  };
  return api;
}
