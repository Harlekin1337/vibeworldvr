// Two things that question and bench share: loose words of light, and a globe with threads of light (and sometimes a picture) inside.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, mobil, RAUSCH_BILD as RAUSCH, rauschBild, AUSGABE, AUGE, DRIN_V, DRIN_F } from './luft.js';
const TOENE = [
    ['#ffb45e', '#ff6a3c'],
    ['#4fe3cf', '#2b7dff'],
    ['#b98cff', '#ff6fb5'],
    ['#c8ef6a', '#2fbf8f'],
  ],
  SCHRIFT = '"Segoe UI", system-ui, sans-serif';

// ---- words of light, no plate: a soft dark breath behind them keeps them readable before a bright nebula
export function worte(szene, breit, hoch, dichte) {
  const c = document.createElement('canvas');
  c.width = Math.round(breit * dichte);
  c.height = Math.round(hoch * dichte);
  const g = c.getContext('2d'),
    bild = new THREE.CanvasTexture(c);
  bild.colorSpace = THREE.SRGBColorSpace;
  bild.anisotropy = 8;
  bild.generateMipmaps = true;
  bild.minFilter = THREE.LinearMipmapLinearFilter;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(breit, hoch),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      uniforms: { t: { value: bild }, da: { value: 0 }, hell: { value: 0 } },
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float da,hell; void main(){ vec4 k=texture2D(t,u); float hauch=textureLod(t,u,4.5).a; vec3 f=k.rgb; gl_FragColor=vec4(mix(vec3(.004,.004,.012),f*(.92+.20*hell),smoothstep(.0,.7,k.a)),max(k.a,min(.72,hauch*1.9))*da); ${AUSGABE} }`,
    }),
  );
  m.renderOrder = 8.6;
  m.visible = false;
  m.frustumCulled = false;
  m.raycast = () => {};
  szene.add(m);
  const umbruch = (text, font, max, zeilen) => {
    g.font = font;
    const aus = [];
    let z = '';
    for (const w of text.split(' ')) {
      if (z && g.measureText(z + ' ' + w).width > max) {
        aus.push(z);
        z = w;
      } else z = z ? z + ' ' + w : w;
    }
    if (z) aus.push(z);
    if (aus.length > zeilen) {
      aus.length = zeilen;
      let l = aus[zeilen - 1];
      while (l.length > 2 && g.measureText(l + ' …').width > max) l = l.slice(0, -1);
      aus[zeilen - 1] = l.trimEnd() + ' …';
    }
    return aus;
  };
  // teile: [{ text, px, dick, farbe, zeilen, luft, links }], from the top or, with `unten`, resting on the lower edge; lines with `links` begin at one common edge and stand in the middle as a block
  const w_ = { hoehe: 0 };
  return Object.assign(w_, {
    m,
    u: m.material.uniforms,
    schreibe(teile, unten = false) {
      g.clearRect(0, 0, c.width, c.height);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const l = teile
        .filter((t) => t.text)
        .flatMap((t) =>
          umbruch(t.text, `${t.dick} ${t.px}px ${SCHRIFT}`, c.width - 24, t.zeilen ?? 1).map((text, i) => ({
            ...t,
            text,
            luft: i ? 0 : (t.luft ?? 0),
          })),
        );
      let y = 8;
      w_.hoehe = (16 + l.reduce((s, z) => s + z.px * 1.22 + z.luft, 0)) / dichte;
      let rand = 0;
      for (const z of l)
        if (z.links) {
          g.font = `${z.dick} ${z.px}px ${SCHRIFT}`;
          rand = Math.max(rand, g.measureText(z.text).width);
        }
      if (unten) y = c.height - 8 - l.reduce((s, z) => s + z.px * 1.22 + z.luft, 0);
      for (const z of l) {
        y += z.luft;
        g.font = `${z.dick} ${z.px}px ${SCHRIFT}`;
        g.fillStyle = z.farbe;
        g.textAlign = z.links ? 'left' : 'center';
        g.fillText(z.text, z.links ? (c.width - rand) / 2 : c.width / 2, y + z.px * 0.61);
        y += z.px * 1.22;
      }
      bild.needsUpdate = true;
    },
  });
}

// ---- a globe: threads of light in two colours swim in it; a picture, where there is one, floats in the middle and unfolds when it is looked at closely
export function baueKugel(szene, n) {
  const u = {
    zeit: geteilt.zeit,
    rauschBild,
    da: { value: 0 },
    nah: { value: 0 },
    f1: { value: new THREE.Color(TOENE[n][0]) },
    f2: { value: new THREE.Color(TOENE[n][1]) },
    saat: { value: n * 13.7 + 2 },
    dunkel: { value: 0 },
    blitz: { value: 0 },
  };
  const stoff = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: u,
    defines: { SCHRITTE: mobil ? 8 : 15 },
    vertexShader:
      'varying vec3 o,k; varying float drin; void main(){ o=position; k=(inverse(modelMatrix)*vec4(' +
      AUGE +
      ',1.)).xyz; ' +
      DRIN_V +
      ' gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 o,k; varying float drin; uniform float zeit,da,nah,saat,dunkel,blitz; uniform vec3 f1,f2; ${RAUSCH}
    void main(){ ${DRIN_F} vec3 d=normalize(o-k); float b=dot(k,d), h=b*b-dot(k,k)+1.; if(h<0.) discard; h=sqrt(h); float t0=max(0.,-b-h), t1=-b+h; vec3 n=normalize(k+d*t0); float nv=min(1.,abs(dot(n,d)));
      float st=(t1-t0)/float(SCHRITTE), t=t0+st*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); vec3 L=vec3(0.); float dicht=0., z1=zeit*(.10+.10*nah);
      for(int i=0;i<SCHRITTE;i++){ vec3 p=k+d*t; float r=length(p); vec3 q=p*1.35+saat; float dr=z1*1.5+r*1.9+p.y*.8; q.xz=mat2(cos(dr),-sin(dr),sin(dr),cos(dr))*q.xz; q+=.65*vec3(ra(q*1.3+z1),ra(q*1.3+5.-z1),ra(q*1.3+11.));
        float a=ra(q*1.7+vec3(0.,z1,0.))-.5, e=ra(q*1.7+vec3(31.,-z1,7.))-.5, w=a*a+e*e; float faden=exp(-w*210.), hof=exp(-w*20.); float aussen=smoothstep(1.,.72,r); vec3 col=mix(f1,f2,smoothstep(.25,.75,ra(q*.9+20.)+.35*(r-.5)));
        L+=(col*(faden*6.+hof*.42)+f1*exp(-r*r*7.)*(.35+.7*nah))*aussen*st; dicht+=(faden*1.6+hof*.35)*aussen*st; t+=st; }
      float rand=pow(1.-nv,3.); L=L*(.32+.14*nah+1.3*blitz)*(1.-.88*dunkel)+mix(f1,f2,.5+.5*n.y)*rand*(.34+.30*nah)+vec3(1.,.96,.9)*pow(max(0.,dot(reflect(d,n),normalize(vec3(-.35,.62,.70)))),160.)*.7;
      gl_FragColor=vec4(L,1.); ${AUSGABE} float s=da*smoothstep(0.,.12,nv); gl_FragColor=vec4(gl_FragColor.rgb*s,clamp(dicht*.42*(1.-.5*dunkel)+rand*.25+.16+.25*dunkel,0.,.85)*s); }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 26), stoff);
  m.renderOrder = 5.6;
  m.visible = false;
  m.frustumCulled = false;
  m.raycast = () => {};
  szene.add(m);
  const b = { bild: { value: null }, da: { value: 0 }, auf: { value: 0 }, seiten: { value: 1.6 }, f1: u.f1, zeit: geteilt.zeit },
    p = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        uniforms: b,
        vertexShader: 'varying vec2 u; void main(){ u=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        // in the globe a round window, held close a wide one with the whole picture
        fragmentShader: `varying vec2 u; uniform sampler2D bild; uniform float da,auf,seiten,zeit; uniform vec3 f1; void main(){ vec2 p=u*vec2(1.6,1.); vec2 hb=mix(vec2(.90),seiten>1.6?vec2(1.56,1.56/seiten):vec2(.98*seiten,.98),auf); float r=mix(.90,.07,auf); vec2 q=abs(p)-hb+r; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r; vec2 s=p/hb*mix(seiten>1.?vec2(1./seiten,1.):vec2(1.,seiten),vec2(1.),auf)*.5+.5; vec3 f=texture2D(bild,s).rgb; float in_=smoothstep(.0,mix(-.30,-.018,auf),d), saum=exp(-abs(d)*mix(9.,34.,auf))*auf; gl_FragColor=vec4(mix(f1*.9,f,in_/max(in_+saum*.35,.001)),clamp(in_*mix(.90,.985,auf)+saum*.35,0.,1.)*da); ${AUSGABE} }`,
      }),
    );
  p.renderOrder = 6.8;
  p.visible = false;
  p.frustumCulled = false;
  p.raycast = () => {};
  szene.add(p);
  let laden = 0;
  return {
    m,
    u,
    p,
    b,
    mitBild: false,
    male(farbe, name) {
      u.f1.value.set(farbe ?? TOENE[n][0]);
      if (farbe) u.f2.value.set(farbe).offsetHSL(0.12, 0, -0.08);
      else u.f2.value.set(TOENE[n][1]);
      this.mitBild = false;
      const nr = ++laden;
      if (name)
        new THREE.TextureLoader().load(
          './werkstatt/bild/' + name,
          (t) => {
            if (nr !== laden) return t.dispose();
            t.colorSpace = THREE.SRGBColorSpace;
            t.anisotropy = 8;
            b.bild.value?.dispose();
            b.bild.value = t;
            b.seiten.value = t.image.width / t.image.height;
            this.mitBild = true;
          },
          undefined,
          () => {},
        );
    },
  };
}
