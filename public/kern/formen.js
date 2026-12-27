// The seeds: things that can come out of nothing. Each one builds itself in its own size around (0, 0, 0), standing on y = 0 unless it is round.
import { THREE, mergeGeometries } from '../vendor/iwsdk.js';
import { geteilt, wuerfler, RAUSCH_BILD as RAUSCH, rauschBild, AUSGABE, AUGE, DRIN_V, DRIN_F, schweisse } from './luft.js';
const V = THREE.Vector3,
  V2 = THREE.Vector2,
  C = (x) => new THREE.Color(x),
  P = Math.PI;
// every material dissolves with the same number: 0 = nothing, 1 = there; the edge glows
export function loesbar(m, da, fein = 14) {
  m.onBeforeCompile = (s) => {
    s.uniforms.da = da;
    s.uniforms.rauschBild = rauschBild;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLo;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLo=position;' + (m.userData.vor ?? ''));
    if (m.userData.kopf) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + m.userData.kopf);
    if (m.userData.werte) Object.assign(s.uniforms, m.userData.werte);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vLo; uniform float da; ${m.userData.werte ? 'uniform float zeit;' : ''} ${m.userData.werte?.mass ? 'uniform vec4 mass; uniform vec3 leucht;' : ''} ${RAUSCH}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>\nfloat rnd=0.; if(da<.999){ float lk=ra(vLo*${fein.toFixed(1)})*.65+ra(vLo*${(fein * 3).toFixed(1)})*.35; if(lk>da*1.02) discard; rnd=smoothstep(.10,0.,da*1.02-lk)*step(da,.995); }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.62,.28)*rnd*3.;${m.userData.nach ?? ''}`,
      );
  };
  m.customProgramCacheKey = () => fein + (m.userData.nach ?? '') + (m.userData.vor ?? '');
  return m;
}
const stoff = (da, o, fein, extra = {}) => {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.6, ...o });
  Object.assign(m.userData, extra);
  if (extra.werte || extra.nach?.includes('zeit') || extra.vor?.includes('zeit') || extra.werte)
    m.userData.werte = { zeit: geteilt.zeit, ...extra.werte };
  return loesbar(m, da, fein);
};
const netz = (g, m, schatten = true) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = schatten;
  o.receiveShadow = schatten;
  return o;
};
const dreher = (punkte, seg = 48) =>
  new THREE.LatheGeometry(new THREE.SplineCurve(punkte.map((p) => new V2(...p))).getPoints(punkte.length * 7), seg);
const schein = 'vec3 nn=normalize(normal), vv=normalize(vViewPosition); float fr=max(0.,1.-abs(dot(nn,vv)));';
// a luminous volume in a unit ball, marched ray by ray; `kern` fills vec3 L from vec3 p, float r
function kugelLicht(da, farben, kern, schritte = 22, ende = '') {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { zeit: geteilt.zeit, rauschBild, da, f1: { value: C(farben[0]) }, f2: { value: C(farben[1]) } },
    vertexShader:
      'varying vec3 o,k; varying float drin; void main(){ o=position; k=(inverse(modelMatrix)*vec4(' +
      AUGE +
      ',1.)).xyz; ' +
      DRIN_V +
      ' gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 o,k; varying float drin; uniform float zeit,da; uniform vec3 f1,f2; ${RAUSCH} void main(){ ${DRIN_F} vec3 d=normalize(o-k); float b=dot(k,d), h=b*b-dot(k,k)+1.; if(h<0.) discard; h=sqrt(h); float t0=max(0.,-b-h), t1=-b+h; vec3 n=normalize(k+d*t0); float nv=min(1.,abs(dot(n,d))); float st=(t1-t0)/${schritte}.; float t=t0+st*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); vec3 L=vec3(0.); float A=0.; for(int i=0;i<${schritte};i++){ vec3 p=k+d*t; float r=length(p); ${kern} t+=st; } ${ende} gl_FragColor=vec4(L,1.); ${AUSGABE} gl_FragColor=vec4(gl_FragColor.rgb*da,clamp(A,0.,.96)*da); }`,
  });
}

export const DINGE = {
  kristall: {
    name: 'Kristall',
    masse: 1.6,
    bau(da, z) {
      const g = new THREE.Group(),
        farbe = C().setHSL([0.54, 0.74, 0.92, 0.47, 0.08][Math.floor(z() * 5)], 0.75, 0.62),
        teile = [];
      const prisma = (h, r) => {
        const o = [],
          ix = [],
          kippe = [z(), z(), z(), z(), z(), z()];
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * 2 * P,
            x = Math.cos(a) * r,
            y = Math.sin(a) * r;
          o.push([x * 0.82, 0, y * 0.82], [x, h * (0.68 + 0.14 * kippe[i]), y]);
        }
        const t = [r * 0.12, h, -r * 0.08],
          n = [],
          pos = [];
        const F = (...e) => {
          for (let k = 1; k < e.length - 1; k++) for (const q of [e[0], e[k + 1], e[k]]) pos.push(...q);
        };
        for (let i = 0; i < 6; i++) {
          const j = (i + 1) % 6;
          F(o[i * 2], o[j * 2], o[j * 2 + 1], o[i * 2 + 1]);
          F(o[i * 2 + 1], o[j * 2 + 1], t);
        }
        const G = new THREE.BufferGeometry();
        G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        G.computeVertexNormals();
        return G;
      };
      const n = 7 + Math.floor(z() * 5);
      for (let i = 0; i < n; i++) {
        const h = i ? 0.1 + 0.2 * z() : 0.4,
          q = prisma(h, h * (0.13 + 0.05 * z())),
          w = i * 2.4 + z(),
          k = i ? 0.3 + 0.55 * z() : 0.06;
        q.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.sin(w) * k, 0, -Math.cos(w) * k)));
        q.translate(Math.cos(w) * 0.045 * (i ? 1 : 0), 0, Math.sin(w) * 0.045 * (i ? 1 : 0));
        teile.push(q);
      }
      const fuss = new THREE.IcosahedronGeometry(0.095, 3),
        p = fuss.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const v = new V().fromBufferAttribute(p, i),
          k = 0.8 + 0.3 * Math.sin(v.x * 60 + 1) * Math.sin(v.z * 53) + 0.15 * Math.sin(v.y * 90);
        p.setXYZ(i, v.x * k, Math.max(-0.02, v.y * k * 0.5 + 0.01), v.z * k);
      }
      fuss.computeVertexNormals();
      g.add(
        netz(
          mergeGeometries(teile),
          stoff(
            da,
            {
              color: farbe,
              roughness: 0.06,
              metalness: 0,
              clearcoat: 1,
              clearcoatRoughness: 0.03,
              iridescence: 0.7,
              iridescenceIOR: 1.6,
              envMapIntensity: 2.2,
              flatShading: true,
            },
            26,
            {
              nach: `${schein} float inn=ra(vLo*22.)*ra(vLo*9.+3.); totalEmissiveRadiance+=diffuseColor.rgb*(.10+.9*inn*(1.-fr)+.55*pow(fr,3.))*(.85+.15*sin(zeit*.8));`,
            },
          ),
        ),
        netz(fuss, stoff(da, { color: '#3a3d45', roughness: 0.92 }, 26)),
      );
      return { g, r: 0.16, fuss: 0, licht: { farbe, kraft: 0.5, hoch: 0.2 } };
    },
  },
  laterne: {
    name: 'Himmelslaterne',
    masse: 0.05,
    steigt: true,
    bau(da, z) {
      const g = new THREE.Group(),
        ton = C().setHSL(0.055 + 0.05 * z(), 0.9, 0.55);
      const huelle = dreher(
          [
            [0.112, 0],
            [0.135, 0.06],
            [0.165, 0.17],
            [0.172, 0.27],
            [0.15, 0.36],
            [0.085, 0.425],
            [0.0, 0.44],
          ],
          40,
        ),
        p = huelle.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const a = Math.atan2(p.getZ(i), p.getX(i)),
          k = 1 - 0.035 * Math.pow(Math.abs(Math.sin(a * 4)), 0.5) + 0.006 * Math.sin(a * 23 + p.getY(i) * 40);
        p.setX(i, p.getX(i) * k);
        p.setZ(i, p.getZ(i) * k);
      }
      huelle.computeVertexNormals();
      g.add(
        netz(
          huelle,
          stoff(da, { color: '#e9b98a', roughness: 0.95, side: THREE.DoubleSide }, 16, {
            nach: `float hoch=vLo.y/.44; float flack=.86+.10*sin(zeit*7.3)*sin(zeit*3.1)+.05*sin(zeit*13.7); float falte=.75+.25*ra(vec3(atan(vLo.z,vLo.x)*9.,vLo.y*26.,1.)); totalEmissiveRadiance+=mix(vec3(1.7,.72,.20),vec3(.62,.13,.035),smoothstep(-.05,.95,hoch))*falte*flack;`,
          }),
          false,
        ),
      );
      const reif = new THREE.TorusGeometry(0.112, 0.0035, 6, 40);
      reif.rotateX(P / 2);
      const kreuz = new THREE.CylinderGeometry(0.0015, 0.0015, 0.224, 5);
      kreuz.rotateZ(P / 2);
      const kreuz2 = kreuz.clone().rotateY(P / 2);
      g.add(
        netz(
          mergeGeometries(
            [reif, kreuz, kreuz2].map((x) => {
              x.deleteAttribute('uv');
              return x;
            }),
          ),
          stoff(da, { color: '#4a3018' }, 20),
          false,
        ),
      );
      const flamme = netz(new THREE.SphereGeometry(1, 16, 12), flammenStoff(da), false);
      flamme.scale.set(0.035, 0.06, 0.035);
      flamme.position.y = 0.055;
      flamme.renderOrder = 4;
      g.add(flamme);
      return { g, r: 0.2, fuss: 0, mitte: 0.22, licht: { farbe: ton, kraft: 1.5, hoch: 0.15 } };
    },
  },
  pilz: {
    name: 'Leuchtpilz',
    masse: 0.6,
    bau(da, z) {
      // sizes and colour travel as numbers, not as text in the shader: otherwise every single mushroom would be ten new programs to compile, right when it appears
      const g = new THREE.Group(),
        farbe = C().setHSL(0.44 + 0.12 * z(), 0.85, 0.55),
        ein = (x, w, h, r) => {
          const s = new THREE.Group(),
            werte = { mass: { value: new THREE.Vector4(r, h, x, 0) }, leucht: { value: farbe } };
          const kurve = new THREE.CatmullRomCurve3([
              new V(0, 0, 0),
              new V(0.03 * h * 4 * (z() - 0.5), h * 0.4, 0.03 * h * 4 * (z() - 0.5)),
              new V(0, h, 0),
            ]),
            stiel = new THREE.TubeGeometry(kurve, 14, r * 0.16, 12),
            q = stiel.attributes.position;
          for (let i = 0; i < q.count; i++) {
            const y = q.getY(i) / h,
              k = 1 + 0.7 * Math.pow(1 - y, 4) - 0.2 * y,
              a = kurve.getPoint(Math.min(1, Math.max(0, y)));
            q.setX(i, a.x + (q.getX(i) - a.x) * k);
            q.setZ(i, a.z + (q.getZ(i) - a.z) * k);
          }
          const hut = dreher(
              [
                [0.02 * r, -0.02 * r],
                [0.55 * r, -0.05 * r],
                [0.93 * r, -0.16 * r],
                [1.0 * r, -0.12 * r],
                [0.92 * r, 0.1 * r],
                [0.62 * r, 0.36 * r],
                [0.28 * r, 0.5 * r],
                [0, 0.54 * r],
              ],
              44,
            ),
            u = hut.attributes.position;
          for (let i = 0; i < u.count; i++) {
            const a = Math.atan2(u.getZ(i), u.getX(i)),
              l = Math.hypot(u.getX(i), u.getZ(i)) / r;
            u.setY(i, u.getY(i) + r * 0.04 * l * l * Math.sin(a * 5 + x * 30));
          }
          hut.computeVertexNormals();
          hut.translate(0, h, 0);
          s.add(
            netz(
              stiel,
              stoff(da, { color: '#cfd8cf', roughness: 0.7 }, 18, {
                werte,
                nach: 'totalEmissiveRadiance+=leucht*.16*smoothstep(0.,mass.y,vLo.y);',
              }),
            ),
            netz(
              hut,
              stoff(da, { color: farbe.clone().multiplyScalar(0.42), roughness: 0.32, clearcoat: 0.6, side: THREE.DoubleSide }, 18, {
                werte,
                nach: 'float la=length(vLo.xz)/mass.x, unten=smoothstep(.02,-.10,(vLo.y-mass.y)/mass.x); float lam=.45+.55*pow(max(0.,.5+.5*sin(atan(vLo.z,vLo.x)*46.)),2.); float tupf=smoothstep(.66,.74,ra(vLo*5.2/mass.x+mass.z*9.)); vec3 gl=leucht; float at=.8+.2*sin(zeit*1.1+mass.z*20.); totalEmissiveRadiance+=gl*at*(unten*lam*1.5+(1.-unten)*(.10+tupf*1.1*(1.-la*.5)+.35*pow(la,5.)));',
              }),
            ),
          );
          s.position.set(x, 0, w);
          s.rotation.set((z() - 0.5) * 0.3, z() * 6, (z() - 0.5) * 0.3);
          return s;
        };
      g.add(ein(0, 0, 0.26, 0.13));
      for (let i = 0; i < 4; i++) {
        const a = i * 1.7 + z(),
          d = 0.1 + 0.06 * z();
        g.add(ein(Math.cos(a) * d, Math.sin(a) * d, 0.07 + 0.11 * z(), 0.035 + 0.045 * z()));
      }
      return { g, r: 0.17, fuss: 0, aufrecht: true, licht: { farbe, kraft: 0.8, hoch: 0.2 } };
    },
  },
  kugel: {
    name: 'Glaskugel',
    masse: 2.2,
    bau(da, z) {
      const g = new THREE.Group(),
        h = z(),
        innen = netz(
          new THREE.SphereGeometry(1, 40, 28),
          kugelLicht(
            da,
            [
              '#' + C().setHSL(h, 0.85, 0.62).getHexString(),
              '#' +
                C()
                  .setHSL((h + 0.28) % 1, 0.9, 0.6)
                  .getHexString(),
            ],
            `float a=atan(p.z,p.x)+zeit*.25, e=length(p.xz); float arm=pow(max(0.,.5+.5*cos(a*2.-log(e+.08)*4.2)),3.); float n=fb3(p*3.4+vec3(zeit*.05)); float dk=p.y/(.05+.14*exp(-e*4.)), dicke=exp(-dk*dk); float stern=pow(ra(p*34.),22.)*60.; vec3 c=mix(f1,f2,smoothstep(.1,.8,e)); L+=(c*arm*dicke*(1.+2.*n)*smoothstep(.95,.3,e)*2.6+vec3(1.,.85,.6)*exp(-r*r*46.)*5.+c*stern*(dicke+.06)*smoothstep(.95,.6,r)+c*n*n*.10)*st;`,
            24,
            `float rand=pow(1.-nv,3.); vec3 R=reflect(d,n); L=L*1.6+mix(f1,vec3(.7,.85,1.),.6)*rand*.32+vec3(1.)*pow(max(0.,dot(R,normalize(vec3(.21,.30,-.93)))),300.)*3.; A=.16+rand*.5;`,
          ),
          false,
        );
      innen.scale.setScalar(0.12);
      innen.renderOrder = 4;
      g.add(innen);
      return { g, r: 0.12, rund: true, fuss: -0.12, licht: { farbe: C().setHSL(h, 0.8, 0.6), kraft: 0.35, hoch: 0 } };
    },
  },
  feuer: {
    name: 'Feuerschale',
    masse: 3,
    bau(da, z) {
      const g = new THREE.Group(),
        schale = dreher(
          [
            [0, 0.085],
            [0.1, 0.088],
            [0.2, 0.13],
            [0.262, 0.2],
            [0.272, 0.222],
            [0.262, 0.226],
            [0.235, 0.205],
            [0.16, 0.135],
            [0.05, 0.108],
            [0, 0.106],
          ],
          56,
        );
      g.add(
        netz(
          schale,
          stoff(da, { color: '#6d4426', metalness: 0.92, roughness: 0.42, side: THREE.DoubleSide }, 14, {
            nach: 'float glut=smoothstep(.27,.0,length(vLo.xz))*smoothstep(.09,.12,vLo.y); totalEmissiveRadiance+=vec3(1.,.30,.05)*glut*(.45+.2*sin(zeit*5.));',
          }),
        ),
      );
      const beine = [];
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * 2 * P,
          b = new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3([new V(0.15, 0.11, 0), new V(0.2, 0.06, 0), new V(0.17, 0.02, 0), new V(0.21, 0.004, 0)]),
            16,
            0.01,
            8,
          );
        b.rotateY(a);
        beine.push(b);
      }
      g.add(netz(mergeGeometries(beine), stoff(da, { color: '#4c2f1a', metalness: 0.9, roughness: 0.45 }, 14)));
      const scheite = [];
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + z() * 0.4,
          b = new THREE.CylinderGeometry(0.017, 0.021, 0.24, 9, 5),
          q = b.attributes.position;
        for (let k = 0; k < q.count; k++) q.setX(k, q.getX(k) + 0.006 * Math.sin(q.getY(k) * 40 + i));
        b.rotateZ(1.0 + z() * 0.2);
        b.translate(0.045, 0.19, 0);
        b.rotateY(a);
        scheite.push(b);
      }
      const holz = mergeGeometries(scheite);
      holz.computeVertexNormals();
      g.add(
        netz(
          holz,
          stoff(da, { color: '#24160e', roughness: 0.95 }, 14, {
            nach: 'float gl=smoothstep(.45,.75,ra(vLo*42.+vec3(0.,-zeit*.12,0.)))*(.6+.4*sin(zeit*3.+vLo.x*60.)); totalEmissiveRadiance+=vec3(1.6,.38,.05)*gl*smoothstep(.30,.12,vLo.y);',
          }),
        ),
      );
      const flamme = netz(new THREE.SphereGeometry(1, 24, 18), flammenStoff(da, 26), false);
      flamme.scale.set(0.25, 0.3, 0.25);
      flamme.position.y = 0.385;
      flamme.renderOrder = 4;
      g.add(flamme);
      return { g, r: 0.27, fuss: 0, aufrecht: true, licht: { farbe: C('#ff8a3c'), kraft: 2.6, hoch: 0.5, flackert: true } };
    },
  },
  baum: {
    name: 'Blütenbaum',
    masse: 4,
    bau(da, z) {
      const g = new THREE.Group(),
        teile = [],
        bl = [],
        rosa = z() < 0.6 ? 0.94 : 0.6,
        ast = (von, dir, l, r, tiefe) => {
          const mitte = von
              .clone()
              .addScaledVector(dir, l * 0.5)
              .add(new V((z() - 0.5) * l * 0.22, l * 0.05, (z() - 0.5) * l * 0.22)),
            bis = von.clone().addScaledVector(dir, l),
            k = new THREE.CatmullRomCurve3([von, mitte, bis]),
            t = new THREE.TubeGeometry(k, tiefe > 2 ? 9 : 4, r, tiefe > 2 ? 9 : 5),
            q = t.attributes.position,
            rad = tiefe > 2 ? 10 : 6;
          for (let i = 0; i < q.count; i++) {
            const s = Math.floor(i / rad) / (tiefe > 2 ? 9 : 4),
              a = k.getPointAt(s),
              f = 1 - 0.36 * s + (tiefe === 5 ? 0.9 * Math.pow(1 - s, 5) : 0);
            q.setXYZ(i, a.x + (q.getX(i) - a.x) * f, a.y + (q.getY(i) - a.y) * f, a.z + (q.getZ(i) - a.z) * f);
          }
          teile.push(t);
          if (tiefe < 3)
            for (let i = 0; i < (tiefe ? 9 : 16); i++) {
              const a = k.getPointAt(0.25 + 0.75 * z());
              bl.push([a.x + (z() - 0.5) * 0.05, a.y + (z() - 0.4) * 0.05, a.z + (z() - 0.5) * 0.05]);
            }
          if (!tiefe) return;
          const n = tiefe === 5 ? 3 : 2 + (z() < 0.45 ? 1 : 0);
          for (let i = 0; i < n; i++) {
            const w = (i / n) * 6.2832 + z() * 1.4,
              auf = 0.5 + 0.4 * z(),
              quer = new V(Math.cos(w), 0, Math.sin(w));
            ast(
              k.getPointAt(1 - 0.22 * z() * (i ? 1 : 0)),
              dir
                .clone()
                .multiplyScalar(0.75)
                .addScaledVector(quer, auf)
                .add(new V(0, 0.14, 0))
                .normalize(),
              l * (0.7 + 0.14 * z()),
              r * 0.6,
              tiefe - 1,
            );
          }
        };
      ast(new V(0, 0, 0), new V(0.05, 1, 0.03).normalize(), 0.27, 0.034, 5);
      const holz = mergeGeometries(teile);
      holz.computeVertexNormals();
      g.add(netz(holz, stoff(da, { color: '#3b2a26', roughness: 0.9 }, 10)));
      const b = new THREE.BufferGeometry(),
        pos = [],
        ix = [];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 2 * P,
          n = pos.length / 3;
        const p = (r, w, y) => pos.push(Math.cos(a + w) * r, y, Math.sin(a + w) * r);
        p(0, 0, 0);
        p(0.008, -0.42, 0.003);
        p(0.0145, -0.16, 0.006);
        p(0.0145, 0.16, 0.006);
        p(0.008, 0.42, 0.003);
        ix.push(n, n + 2, n + 1, n, n + 3, n + 2, n, n + 4, n + 3);
      }
      b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      b.setIndex(ix);
      b.computeVertexNormals();
      const bm = stoff(da, { color: C().setHSL(rosa, 0.55, 0.8), roughness: 0.7, side: THREE.DoubleSide }, 60, {
          nach: 'float m=smoothstep(.013,.0,length(vLo.xz)); totalEmissiveRadiance+=diffuseColor.rgb*(.16+.05*sin(zeit*.9))+vec3(1.,.55,.18)*m*m*.55;',
        }),
        im = new THREE.InstancedMesh(b, bm, bl.length),
        M = new THREE.Matrix4();
      bl.forEach((q, i) => {
        im.setMatrixAt(
          i,
          M.compose(
            new V(...q),
            new THREE.Quaternion().setFromEuler(new THREE.Euler((z() - 0.5) * 2.6, z() * 6, (z() - 0.5) * 2.6)),
            new V().setScalar(0.75 + z() * 0.8),
          ),
        );
      });
      im.castShadow = true;
      im.frustumCulled = false;
      g.add(im);
      // petals that never stop falling
      const pn = 46,
        pg = new THREE.InstancedBufferGeometry(),
        pl = new THREE.PlaneGeometry(0.012, 0.009);
      pg.index = pl.index;
      pg.attributes.position = pl.attributes.position;
      const w = [];
      for (let i = 0; i < pn; i++) w.push(z(), z(), z(), z());
      pg.setAttribute('w', new THREE.InstancedBufferAttribute(new Float32Array(w), 4));
      pg.instanceCount = pn;
      const pm = new THREE.Mesh(
        pg,
        new THREE.ShaderMaterial({
          side: THREE.DoubleSide,
          fog: false,
          transparent: true,
          depthWrite: false,
          uniforms: { zeit: geteilt.zeit, da, f: { value: C().setHSL(rosa, 0.6, 0.55) } },
          vertexShader:
            'attribute vec4 w; uniform float zeit; varying float a; void main(){ float t=fract(zeit*(.05+.03*w.y)+w.x), g=w.z*6.283; float r=.10+.34*sqrt(w.y); vec3 p=vec3(cos(g)*r+.10*sin(t*9.+w.w*6.)+.16*t,(.95-.3*w.w)*(1.-t),sin(g)*r+.10*cos(t*7.+w.x*6.)); float q=zeit*(1.+w.w)+w.x*20.; vec3 o=position; o.xy=mat2(cos(q),-sin(q),sin(q),cos(q))*o.xy; o.yz=mat2(cos(q*.7),-sin(q*.7),sin(q*.7),cos(q*.7))*o.yz; a=smoothstep(0.,.08,t)*smoothstep(1.,.86,t); gl_Position=projectionMatrix*modelViewMatrix*vec4(p+o,1.); }',
          fragmentShader: `varying float a; uniform float da; uniform vec3 f; void main(){ gl_FragColor=vec4(f*.8,a*da); ${AUSGABE} }`,
        }),
      );
      pm.frustumCulled = false;
      pm.raycast = () => {};
      pm.userData.keinZiel = true;
      pm.renderOrder = 4;
      g.add(pm);
      return {
        g,
        r: 0.3,
        fuss: 0,
        mitte: 0.6,
        aufrecht: true,
        gross: 1.9,
        licht: { farbe: C().setHSL(rosa, 0.7, 0.65), kraft: 0.5, hoch: 0.7 },
      };
    },
  },
  mond: {
    name: 'Kleiner Mond',
    masse: 0.3,
    schwebt: true,
    bau(da, z) {
      const s = schweisse(new THREE.IcosahedronGeometry(0.16, 40)),
        p = s.attributes.position,
        kr = [];
      for (let i = 0; i < 46; i++) {
        const y = z() * 2 - 1,
          a = z() * 6.2832,
          q = Math.sqrt(1 - y * y);
        const r = 0.05 + 0.3 * Math.pow(z(), 3);
        kr.push([new V(Math.cos(a) * q, y, Math.sin(a) * q), r, Math.cos(1.5 * r)]);
      }
      const v = new V();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).normalize();
        let h = 0;
        for (const [k, r, c] of kr) {
          const e = v.dot(k);
          if (e <= c) continue;
          const d = Math.acos(Math.min(1, e)) / r;
          h += r * (d < 1 ? (d * d - 1) * 0.13 + 0.03 * Math.pow(d, 8) : 0.03 * Math.max(0, 1 - (d - 1) * 2));
        }
        h += 0.005 * Math.sin(v.x * 23) * Math.sin(v.y * 29) * Math.sin(v.z * 19);
        v.multiplyScalar(0.16 * (1 + h));
        p.setXYZ(i, v.x, v.y, v.z);
      }
      s.computeVertexNormals();
      const g = new THREE.Group();
      g.add(
        netz(
          s,
          stoff(da, { color: '#d8d2c4', roughness: 1, flatShading: true }, 16, {
            nach: `float meer=smoothstep(.40,.64,fb3(vLo*13.+2.)); diffuseColor.rgb*=mix(1.,.45,meer); ${schein} totalEmissiveRadiance+=vec3(1.,.88,.68)*mix(.24,.075,meer)*(.35+.65*(1.-fr))*(.55+.75*dot(nn,normalize(vec3(.3,.6,.7))));`,
          }),
          false,
        ),
      );
      const hof = netz(
        new THREE.SphereGeometry(1, 24, 16),
        kugelLicht(da, ['#ffe6b8', '#9fc0ff'], 'L+=mix(f1,f2,smoothstep(.45,1.,r))*pow(max(0.,1.-r),2.2)*step(.45,r)*st*.42;', 12, 'A=0.;'),
        false,
      );
      hof.scale.setScalar(0.34);
      hof.renderOrder = 4;
      hof.userData.keinZiel = hof.userData.bleibt = true;
      g.add(hof);
      return { g, r: 0.17, rund: true, fuss: -0.16, licht: { farbe: C('#ffe2b0'), kraft: 1.5, hoch: 0 } };
    },
  },
  boot: {
    name: 'Papierboot',
    masse: 0.12,
    bau(da, z) {
      const g = new THREE.Group(),
        pos = [],
        uv = [],
        F = (...e) => {
          for (let k = 1; k < e.length - 1; k++) for (const q of [e[0], e[k], e[k + 1]]) pos.push(...q);
        };
      const L = 0.21,
        B = 0.075,
        H = 0.085,
        bug = [L, H * 1.35, 0],
        heck = [-L, H * 1.35, 0],
        kv = [L * 0.52, 0, 0],
        kh = [-L * 0.52, 0, 0];
      for (const s of [1, -1]) {
        const m = [0, H * 0.92, s * B],
          lv = [L * 0.5, H * 1.02, s * B * 0.62],
          lh = [-L * 0.5, H * 1.02, s * B * 0.62],
          u = [0, 0.004, s * B * 0.42];
        F(kv, bug, lv);
        F(kv, lv, m, u);
        F(kh, u, m, lh);
        F(kh, lh, heck);
        F(kv, u, kh);
        const e = [0, 0.2, 0];
        F([L * 0.36, H * 0.35, s * 0.012], e, [-L * 0.36, H * 0.35, s * 0.012]);
        F([L * 0.36, H * 0.35, s * 0.012], e, [0, H * 0.3, s * B * 0.55]);
        F([-L * 0.36, H * 0.35, s * 0.012], [0, H * 0.3, s * B * 0.55], e);
      }
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      q.computeVertexNormals();
      g.add(
        netz(
          q,
          stoff(
            da,
            {
              color: C().setHSL([0.09, 0.56, 0.97, 0.13][Math.floor(z() * 4)], 0.22, 0.86),
              roughness: 0.9,
              side: THREE.DoubleSide,
              flatShading: true,
            },
            22,
            {
              nach: 'float w=smoothstep(.16,0.,length(vLo-vec3(.0,.06,.0))); float fas=.9+.1*ra(vLo*160.); totalEmissiveRadiance+=vec3(1.,.50,.18)*w*.75*fas*(.9+.1*sin(zeit*8.));',
            },
          ),
        ),
      );
      const fl = netz(new THREE.SphereGeometry(1, 14, 10), flammenStoff(da), false);
      for (const s of [1, -1]) {
        const f = fl.clone();
        f.scale.set(0.012, 0.028, 0.012);
        f.position.set(s * 0.1, 0.085, 0);
        f.renderOrder = 4;
        g.add(f);
      }
      return {
        g,
        r: 0.13,
        fuss: 0,
        tief: 0.022,
        aufrecht: true,
        boot: true,
        gross: 1.5,
        licht: { farbe: C('#ffb060'), kraft: 0.6, hoch: 0.15 },
      };
    },
  },
};
function flammenStoff(da, schritte = 14) {
  return kugelLicht(
    da,
    ['#ffb347', '#ff4d12'],
    `float y=(p.y+1.)*.5; vec3 q=p; q.xz+=(.30*y)*vec2(ra(vec3(p.xz*1.5,y*2.4-zeit*2.1))-.5,ra(vec3(p.zx*1.5+7.,y*2.4-zeit*1.9))-.5)*2.; float e=length(q.xz), br=.78*pow(max(0.,1.-y),.85)*smoothstep(-.02,.16,y)+.02; float n=fb3(vec3(q.x*3.4,y*3.2-zeit*2.8,q.z*3.4)); float d2=smoothstep(br,br*.15,e+(n-.42)*.75*(.25+y)); L+=mix(f2,mix(f1,vec3(1.,.86,.55),d2*d2),d2)*d2*(1.-y*.55)*3.6*st; A+=d2*st*.35;`,
    schritte,
  );
}
export const SORTEN = Object.keys(DINGE);
