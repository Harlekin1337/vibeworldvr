// The panel that opens at the AI. First only five headings and the mute button; choosing a heading unfolds its few things, and the one before folds away.
// Every area has its own look: the shapes are round portraits, the things small pictures, music has plain player signs, loudness real sliders, the surroundings wide windows.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, AUSGABE } from './luft.js';
import { SORTEN } from './formen.js';
import { schoen } from './musikwahl.js';
import { T, SPRACHEN, sprache } from './sprache.js';
const V = THREE.Vector3,
  ZELLE = 192,
  SPALTEN = 4,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
// the signs, drawn in a field from -1 to 1
const B = (g, ...p) => {
    g.beginPath();
    p.forEach(([x, y, a, b, c, d], i) => (c !== undefined ? g.bezierCurveTo(x, y, a, b, c, d) : i ? g.lineTo(x, y) : g.moveTo(x, y)));
  },
  K = (g, x, y, r, a = 0, b = 7) => {
    g.beginPath();
    g.arc(x, y, r, a, b);
  };
const box = (g, wellen) => {
  B(g, [-0.72, -0.2], [-0.44, -0.2], [-0.1, -0.52], [-0.1, 0.52], [-0.44, 0.2], [-0.72, 0.2]);
  g.closePath();
  g.fill();
  if (wellen)
    for (const r of [0.34, 0.6]) {
      K(g, -0.02, 0, r, -0.75, 0.75);
      g.stroke();
    }
  else {
    B(g, [0.2, -0.22], [0.64, 0.22]);
    g.stroke();
    B(g, [0.64, -0.22], [0.2, 0.22]);
    g.stroke();
  }
};
const ZEICHEN = {
  gestalt: (g) => {
    K(g, 0, 0, 0.3);
    g.fill();
    for (let i = 0; i < 12; i++) {
      const a = i * 0.5236,
        r = i % 2 ? 0.62 : 0.54;
      K(g, Math.cos(a) * r, Math.sin(a) * r, i % 2 ? 0.05 : 0.075);
      g.fill();
    }
  },
  erschaffen: (g) => {
    for (const [x, y, r] of [
      [-0.1, 0.1, 0.62],
      [0.5, -0.5, 0.28],
    ]) {
      B(
        g,
        [x, y - r],
        [x + r * 0.1, y - r * 0.25, x + r * 0.25, y - r * 0.1, x + r, y],
        [x + r * 0.25, y + r * 0.1, x + r * 0.1, y + r * 0.25, x, y + r],
        [x - r * 0.1, y + r * 0.25, x - r * 0.25, y + r * 0.1, x - r, y],
        [x - r * 0.25, y - r * 0.1, x - r * 0.1, y - r * 0.25, x, y - r],
      );
      g.fill();
    }
  },
  musik: (g) => {
    K(g, -0.32, 0.42, 0.19);
    g.fill();
    K(g, 0.38, 0.3, 0.19);
    g.fill();
    B(g, [-0.16, 0.42], [-0.16, -0.48], [0.54, -0.6], [0.54, 0.3]);
    g.stroke();
    B(g, [-0.16, -0.26], [0.54, -0.38]);
    g.stroke();
  },
  regler: (g) => {
    for (const [x, y] of [
      [-0.42, 0.18],
      [0, -0.24],
      [0.42, 0.06],
    ]) {
      B(g, [x, -0.6], [x, 0.6]);
      g.stroke();
      K(g, x, y, 0.15);
      g.fill();
    }
  },
  umgebung: (g) => {
    K(g, 0.1, -0.2, 0.26);
    g.fill();
    for (const [y, w] of [
      [0.22, 0.7],
      [0.42, 0.5],
      [0.62, 0.26],
    ]) {
      B(g, [-w, y], [-w * 0.4, y - 0.1, w * 0.4, y + 0.1, w, y]);
      g.stroke();
    }
  },
  laut: (g) => box(g, true),
  stumm: (g) => box(g, false),
  zurueck: (g) => {
    B(g, [0.4, -0.46], [-0.3, 0], [0.4, 0.46]);
    g.closePath();
    g.fill();
    g.fillRect(-0.52, -0.46, 0.16, 0.92);
  },
  vor: (g) => {
    B(g, [-0.4, -0.46], [0.3, 0], [-0.4, 0.46]);
    g.closePath();
    g.fill();
    g.fillRect(0.36, -0.46, 0.16, 0.92);
  },
  weiter: (g) => {
    B(g, [-0.18, -0.42], [0.24, 0], [-0.18, 0.42]);
    g.stroke();
  },
  aufloesen: (g) => {
    K(g, -0.3, 0.16, 0.26);
    g.fill();
    for (const [x, y, r] of [
      [0.1, -0.04, 0.13],
      [0.3, -0.3, 0.1],
      [0.34, 0.12, 0.08],
      [0.58, -0.12, 0.06],
      [0.6, -0.52, 0.06],
      [0.12, -0.46, 0.06],
    ]) {
      K(g, x, y, r);
      g.fill();
    }
  },
  werkstatt: (g) => {
    for (const [x, y, r] of [
      [-0.42, 0.34, 0.17],
      [0.44, 0.3, 0.13],
      [0.02, -0.4, 0.21],
    ]) {
      K(g, x, y, r);
      g.fill();
    }
    B(g, [-0.32, 0.18], [-0.12, -0.2]);
    g.stroke();
    B(g, [0.15, -0.2], [0.36, 0.16]);
    g.stroke();
    B(g, [-0.22, 0.33], [0.28, 0.31]);
    g.stroke();
  },
  holen: (g) => {
    K(g, 0, 0.06, 0.46, -2.3, 2.5);
    g.stroke();
    B(g, [-0.62, -0.52], [-0.34, -0.3], [-0.62, -0.02]);
    g.stroke();
  },
  fein: (g) => {
    ZEICHEN.erschaffen(g);
  },
};
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  RUND = 'float eck(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }';
export async function baueMenue(szene, tun) {
  // all signs and all words lie ready in one picture each, so that unfolding never has to draw or send anything
  const namen = Object.keys(ZEICHEN),
    zeilen = Math.ceil(namen.length / SPALTEN),
    c = document.createElement('canvas');
  c.width = ZELLE * SPALTEN;
  c.height = ZELLE * zeilen;
  const g = c.getContext('2d');
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = g.fillStyle = '#fff';
  namen.forEach((n, i) => {
    g.save();
    g.translate(((i % SPALTEN) + 0.5) * ZELLE, (Math.floor(i / SPALTEN) + 0.5) * ZELLE);
    g.scale(ZELLE * 0.44, ZELLE * 0.44);
    g.lineWidth = 0.11;
    ZEICHEN[n](g);
    g.restore();
  });
  const bild = (q, farbig) => {
      const t = q.isTexture ? q : new THREE.CanvasTexture(q);
      if (farbig) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      return t;
    },
    atlas = bild(c),
    bilder = bild(await new THREE.TextureLoader().loadAsync('./bilder/menue.jpg').catch(() => document.createElement('canvas')), true);
  const WB = 512,
    WH = 72,
    WN = 68,
    wc = document.createElement('canvas');
  wc.width = WB * 4;
  wc.height = (WH * WN) / 4;
  const wg = wc.getContext('2d'),
    worte = [];
  wg.textAlign = 'center';
  wg.textBaseline = 'middle';
  wg.fillStyle = '#fff';
  const wort = (t) => {
      let i = worte.indexOf(t);
      if (i < 0) {
        i = worte.push(t) - 1;
        if (i >= WN) console.error('Bedienfeld: kein Platz mehr für das Wort', t);
        wg.font = '600 50px "Segoe UI", system-ui, sans-serif';
        wg.fillText(t, ((i % 4) + 0.5) * WB, (Math.floor(i / 4) + 0.52) * WH, WB - 14);
      }
      return new THREE.Vector4((i % 4) / 4, 1 - (Math.floor(i / 4) + 1) / (WN / 4), 1 / 4, 1 / (WN / 4));
    },
    wt = bild(wc);
  const wurzel = new THREE.Group();
  wurzel.visible = false;
  szene.add(wurzel);
  const da = { value: 0 },
    auf = { value: 0 },
    glas = { transparent: true, depthWrite: false, fog: false, vertexShader: VS },
    knoepfe = [],
    KOPF = { y: 0.175, h: 0.165, w: 1.06 },
    PILLE = 0.128,
    FACH = { y: 0.078, w: 1.06 };
  const platte = (w, h, y, sicht) => {
    const u = { da: sicht, zeit: geteilt.zeit, mass: { value: new THREE.Vector2(w, h) } },
      m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.ShaderMaterial({
          ...glas,
          uniforms: u,
          fragmentShader: `varying vec2 u; uniform float da,zeit; uniform vec2 mass; ${RUND} void main(){ vec2 p=(u-.5)*mass; float d=eck(p,mass*.5-.006,min(.05,mass.y*.5-.007)); float innen=smoothstep(.0015,-.0015,d), rand=exp(-abs(d)*300.)*.34+exp(-abs(d)*46.)*.06; vec3 c=mix(vec3(.010,.013,.026),vec3(.018,.022,.044),u.y)*innen+vec3(1.,.78,.54)*rand*(.65+.35*sin(p.x*5.+p.y*4.+zeit*.5)); gl_FragColor=vec4(c,max(innen*.84,rand)*da); ${AUSGABE} }`,
        }),
      );
    m.scale.set(w, h, 1);
    m.position.y = y;
    m.renderOrder = 20;
    m.raycast = () => {};
    wurzel.add(m);
    return m;
  };
  platte(KOPF.w, KOPF.h, KOPF.y, da);
  const fach = platte(FACH.w, 0.2, 0, da);
  // one shader for all kinds of buttons: art 0 sign · 1 round portrait · 2 picture tile · 3 pill with words only · 4 slider · 5 line of a list, its words stand in a picture of their own (see liste)
  const FS = `varying vec2 u; uniform sampler2D atlas,bilder,worte; uniform vec4 z,b,w; uniform vec2 mass,sitz; uniform vec3 ton; uniform float da,sicht,an,nah,tipp,wert,art,schrift,zg,zeit; ${RUND}
    void main(){ vec2 p=(u-.5)*mass, q=p-vec2(0.,sitz.x); float R=sitz.y; vec3 c=vec3(0.); float a=0.; vec3 warm=vec3(1.,.74,.44);
      if(art<.5){ vec2 s=q/(R*2.)/zg+.5; float m=all(greaterThan(s,vec2(.01)))&&all(lessThan(s,vec2(.99)))?texture2D(atlas,z.xy+s*z.zw).r:0.; vec3 f=mix(mix(ton,vec3(1.,.95,.88),nah*.6),vec3(1.,.66,.30),an); float hof=exp(-dot(q,q)/(R*R)*1.6)*(.10*nah+.16*an+.5*tipp); c=f*m*(.86+.5*nah+.35*an)+warm*hof; a=max(m,hof); }
      else if(art<1.5){ float r=length(q)/R; vec2 s=clamp(q/(R*2.)+.5,.004,.996); vec3 f=texture2D(bilder,b.xy+s*b.zw).rgb; float in_=smoothstep(1.,.965,r), ring=smoothstep(.030,.006,abs(r-1.035)); float hof=exp(-max(0.,r-1.)*9.)*step(1.,r); c=f*in_*(.80+.45*nah+.35*an)+ton*ring*(.10+1.1*an+.5*nah)+ton*hof*(.28*an+.12*nah)+warm*tipp*in_*.4; a=max(in_,max(ring*(.25+an+nah),hof*(.4*an+.2*nah))); }
      else if(art<2.5){ vec2 hb=vec2(mass.x*.5-.008,R); float d=eck(q,hb,.018); vec2 s=clamp(q/(hb*2.)+.5,.004,.996); vec3 f=texture2D(bilder,b.xy+s*b.zw).rgb; float in_=smoothstep(.001,-.001,d), ring=smoothstep(.0032,.0008,abs(d-.0035)); c=f*in_*(.78+.42*nah+.35*an)+warm*ring*(.08+.95*an+.5*nah)+warm*tipp*in_*.4; a=max(in_,ring*(.2+an+nah)); }
      else if(art<3.5){ vec2 hb=vec2(mass.x*.5-.006,R); float d=eck(q,hb,R); float in_=smoothstep(.001,-.001,d), ring=smoothstep(.0028,.0008,abs(d)); c=mix(vec3(.030,.036,.070),vec3(.86,.52,.24),an)*in_+warm*(nah*.10+tipp*.4)*in_+warm*ring*(.18+.7*an+.4*nah); a=max(in_*.9,ring); }
      else if(art>4.5){ vec2 hb=vec2(mass.x*.5-.003,R); float d=eck(q,hb,.013); float in_=smoothstep(.001,-.001,d), ring=smoothstep(.0026,.0006,abs(d+.0015)), l=clamp(q.x/mass.x+.5,0.,1.); a=in_*(.55*an*(1.-.55*l)+.16*nah+.5*tipp)+ring*.55*max(an*.8,nah*.6); c=warm*(.62+.3*tipp);
        for(int i=0;i<3;i++){ float fi=float(i), h=.0035+.0065*(.5+.5*sin(zeit*(3.1+fi*1.3)+fi*2.1)); float b=smoothstep(.0008,-.0008,max(abs(p.x+mass.x*.5-.013-fi*.0062)-.0019,abs(p.y)-h))*an; c=mix(c,vec3(1.,.90,.74),b); a=max(a,b); } } // three little bars dance where something plays
      else { float x=q.x/(mass.x-.05)+.5; float d=eck(q,vec2(mass.x*.5-.025,.009),.009), v=(x-wert)*(mass.x-.05); float in_=smoothstep(.001,-.001,d), knauf=smoothstep(.0012,-.0012,length(vec2(v,q.y))-(.019+.004*nah)); float voll=step(x,wert); c=mix(vec3(.10,.12,.17),ton*(.55+.35*x),voll)*in_; c=mix(c,vec3(1.,.93,.82)*(.92+.4*tipp),knauf); float hof=exp(-dot(vec2(v,q.y),vec2(v,q.y))*900.)*(.25+.5*nah); c+=ton*hof*(1.-knauf); a=max(max(in_,knauf),hof); }
      if(schrift>0.){ vec2 s=vec2(p.x/(schrift*7.111)+.5,(p.y-w.x)/schrift+.5); if(all(greaterThan(s,vec2(0.)))&&all(lessThan(s,vec2(1.)))){ vec2 o=vec2(w.y,w.z); float t=texture2D(worte,o+s*vec2(.25,w.w)).a; vec3 f=mix(mix(vec3(.80,.83,.90),vec3(1.,.95,.88),nah),art<.5?vec3(1.,.72,.38):vec3(1.,.90,.74),an); if(art>2.5&&art<3.5) f=mix(vec3(.90,.88,.86),vec3(.035,.018,.008),an); c=mix(c,f,t); a=max(a,t); } }
      gl_FragColor=vec4(c,a*da*sicht); ${AUSGABE} }`;
  const leer = new THREE.Vector4(),
    form = new THREE.PlaneGeometry(1, 1),
    eins = { value: 1 };
  // k: { art, x, y, w, h, sitz: height of the picture's middle, r: its half height, zeichen|bild, titel, wortY, schrift, tat, aktiv, regler, gruppe }
  const knopf = (k) => {
    const zi = namen.indexOf(k.zeichen),
      wo = wort(k.wort ?? k.titel),
      s = k.schrift ?? 0.03,
      m = new THREE.Mesh(
        form,
        new THREE.ShaderMaterial({
          ...glas,
          uniforms: {
            da,
            sicht: k.gruppe ? { value: 0 } : eins,
            atlas: { value: atlas },
            bilder: { value: bilder },
            worte: { value: wt },
            z: {
              value:
                zi < 0
                  ? leer
                  : new THREE.Vector4((zi % SPALTEN) / SPALTEN, 1 - (Math.floor(zi / SPALTEN) + 1) / zeilen, 1 / SPALTEN, 1 / zeilen),
            },
            b: { value: k.bild ? new THREE.Vector4(k.bild[0] / 5, 1 - (k.bild[1] + 1) / 4, 1 / 5, 1 / 4) : leer },
            w: { value: new THREE.Vector4(k.wortY ?? 0, wo.x, wo.y, wo.w) },
            mass: { value: new THREE.Vector2(k.w, k.h) },
            sitz: { value: new THREE.Vector2(k.sitz ?? 0, k.r ?? 0.03) },
            ton: { value: new THREE.Color(k.ton ?? '#cfd6e4') },
            an: { value: 0 },
            nah: { value: 0 },
            tipp: { value: 0 },
            wert: { value: 0 },
            art: { value: k.art },
            schrift: { value: s },
            zeit: geteilt.zeit,
            zg: { value: k.gross ?? 1 },
          },
          fragmentShader: FS,
        }),
      );
    m.scale.set(k.w, k.h, 1);
    m.position.set(k.x, k.y, 0.006);
    m.renderOrder = 21;
    m.raycast = () => {};
    wurzel.add(m);
    knoepfe.push(Object.assign(k, { m }));
    return k;
  };
  const reihe = (n, i, schritt) => (i - (n - 1) / 2) * schritt;

  // ---- the headings
  let gruppe = null,
    kommt = null,
    seite = 0;
  const waehle = (n) => {
    kommt = (kommt ?? gruppe) === n ? 'zu' : n;
  };
  const fach_ = [
      ['gestalt', T('Gestalt')],
      ['erschaffen', T('Erschaffen')],
      ['musik', T('Musik')],
      ['regler', T('Lautstärke')],
      ['umgebung', T('Umgebung')],
      ...(tun.stufe?.() ? [['werkstatt', T('Werkstatt')]] : []),
    ],
    enge = fach_.length > 5;
  fach_.forEach(([n, t], i) =>
    knopf({
      art: 0,
      x: enge ? -0.455 + i * 0.154 : -0.435 + i * 0.178,
      y: KOPF.y,
      w: enge ? 0.152 : 0.174,
      h: 0.15,
      sitz: 0.022,
      r: 0.044,
      zeichen: n,
      titel: t,
      wortY: -0.05,
      schrift: enge ? 0.032 : 0.036,
      kategorie: n,
      tat: () => waehle(n),
      aktiv: () => (kommt && kommt !== 'zu' ? kommt : kommt === 'zu' ? null : gruppe) === n,
    }),
  );
  const still = () => tun.musik() === 'aus';
  for (const aus of [false, true])
    knopf({
      art: 0,
      x: 0.452,
      y: KOPF.y,
      w: 0.13,
      h: 0.15,
      sitz: 0.022,
      r: 0.044,
      zeichen: aus ? 'stumm' : 'laut',
      titel: aus ? T('Musik an') : T('Musik aus'),
      wort: T(aus ? 'stumm' : 'Musik an'),
      wortY: -0.05,
      schrift: 0.033,
      ton: aus ? '#ff9d7a' : '#9fc4ff',
      tat: () => tun.stumm(),
      wenn: () => still() === aus,
    });

  // ---- always there, above everything: the way back to all the rooms
  if (tun.raeume)
    Object.defineProperty(
      knopf({
        art: 3,
        x: 0,
        y: KOPF.y + PILLE,
        w: 0.34,
        h: 0.066,
        r: 0.029,
        titel: T('Alle Räume'),
        schrift: 0.032,
        tat: () => tun.raeume.tu(),
      }),
      'titel',
      { get: () => tun.raeume.name() },
    );

  // ---- what they hold; heights are counted from the upper edge of the tray
  const HOEHE = {
      gestalt: tun.team ? 0.588 : tun.heben ? 0.428 : 0.262,
      erschaffen: 0.258,
      musik: 0.486,
      regler: 0.3,
      umgebung: 0.322,
      werkstatt: tun.rundgang ? 0.262 : 0.15,
    },
    O = FACH.y,
    in_ = (n, k) => knopf({ ...k, gruppe: n, y: O - k.y });
  [
    ['orb', 'Orb', '#ffc58a'],
    ['rabe', T('Kolkrabe'), '#8fb4ff'],
    ['loewe', T('Löwe'), '#ffb65c'],
    ['galaxie', T('Galaxie'), '#c79bff'],
    ['schwarm', T('Schwarm'), '#d8f08a'],
  ].forEach(([n, t, ton], i) =>
    in_('gestalt', {
      art: 1,
      x: reihe(5, i, 0.198),
      y: 0.128,
      w: 0.195,
      h: 0.235,
      sitz: 0.02,
      r: 0.078,
      bild: [i, 0],
      titel: t,
      wortY: -0.094,
      schrift: 0.036,
      ton,
      tat: () => tun.gestalt(n),
      aktiv: () => tun.ist(n),
    }),
  );
  // all three are about being together: does it come along into this room, does lifting the wrist open the ear, does it read its answers aloud
  if (tun.heben)
    [
      ['dabei', T('Hier dabei')],
      ['heben', T('Handgelenk hört zu')],
      ['vorlesen', T('Liest vor')],
      ['mithoeren', T('Hört im Anruf mit')],
    ].forEach(([n, t], i) =>
      in_('gestalt', {
        art: 3,
        x: i > 2 ? 0 : reihe(3, i, 0.335),
        y: i > 2 ? 0.372 : 0.29,
        w: 0.315,
        h: 0.072,
        r: 0.03,
        titel: t,
        schrift: 0.034,
        tat: () => tun[n](!tun[n]()),
        aktiv: () => tun[n](),
      }),
    );
  // several companions together: the saved teams, and what can be done with the one that is here. A touch on the portraits adds and takes away while a team is being put together
  const TEAMS = 3,
    teams = [];
  let teamSeite = 0;
  if (tun.team) {
    const l = () => {
        const x = [...tun.team.liste()].sort((a, b) => tun.team.aktiv(b.id) - tun.team.aktiv(a.id)) /* the one that is here stands first */,
          n = Math.max(1, Math.ceil(x.length / TEAMS));
        teamSeite %= n;
        return x.slice(teamSeite * TEAMS, teamSeite * TEAMS + TEAMS);
      },
      wenn = () => tun.team.kann();
    for (let i = 0; i < TEAMS; i++) {
      const k = in_('gestalt', {
        art: 3,
        x: -0.335 + i * 0.285,
        y: 0.454,
        w: 0.27,
        h: 0.072,
        r: 0.03,
        titel: ' ',
        wort: ' ',
        tat: () => tun.team.lade(l()[i].id),
        aktiv: () => !!l()[i] && tun.team.aktiv(l()[i].id),
        wenn: () => wenn() && !!l()[i],
      });
      Object.defineProperty(k, 'titel', { get: () => (l()[i] ? T('Team {0}', T(l()[i].name)) : ' ') });
      teams.push({ k, name: () => (l()[i] ? T(l()[i].name) : ' ') });
    }
    in_('gestalt', {
      art: 0,
      x: 0.452,
      y: 0.454,
      w: 0.1,
      h: 0.07,
      r: 0.024,
      zeichen: 'weiter',
      titel: T('Mehr Teams'),
      wort: ' ',
      tat: () => {
        teamSeite++;
      },
      wenn: () => wenn() && tun.team.liste().length > TEAMS,
    });
    [
      [T('Team bilden'), () => tun.team.bilde(), () => tun.team.bildet, null],
      [T('Team merken'), () => tun.team.merke(), () => false, () => tun.team.merkbar()],
      [T('Gehört hierher'), () => tun.team.ordne(), () => tun.team.hier(), () => tun.team.zuordenbar()],
      [T('Merkt sich etwas'), () => tun.team.erinnert(!tun.team.erinnert()), () => tun.team.erinnert(), null],
    ].forEach(([titel, tat, aktiv, da_], i) =>
      in_('gestalt', {
        art: 3,
        x: i === 0 ? -0.335 : i === 3 ? 0.335 : 0,
        y: 0.534,
        w: 0.315,
        h: 0.072,
        r: 0.03,
        titel,
        schrift: 0.034,
        tat,
        aktiv,
        wenn: () => wenn() && (!da_ || da_()),
      }),
    );
  }
  const DING = {
    kristall: T('Kristall'),
    laterne: T('Himmelslaterne'),
    pilz: T('Leuchtpilz'),
    kugel: T('Glaskugel'),
    feuer: T('Feuerschale'),
    baum: T('Blütenbaum'),
    mond: T('Kleiner Mond'),
    boot: T('Papierboot'),
  };
  seite = 0;
  SORTEN.forEach((n, i) =>
    in_('erschaffen', {
      art: 2,
      x: -0.425 + (i % 4) * 0.176,
      y: 0.128,
      w: 0.17,
      h: 0.23,
      sitz: 0.024,
      r: 0.077,
      bild: [i % 4, 1 + Math.floor(i / 4)],
      titel: DING[n],
      wortY: -0.084,
      schrift: 0.031,
      tat: () => tun.sorte(n),
      aktiv: () => tun.sorte() === n,
      wenn: () => seite === Math.floor(i / 4),
    }),
  );
  in_('erschaffen', {
    art: 0,
    x: 0.285,
    y: 0.128,
    w: 0.11,
    h: 0.2,
    sitz: 0.024,
    r: 0.036,
    gross: 0.9,
    zeichen: 'weiter',
    titel: T('Mehr Dinge'),
    wort: T('mehr'),
    wortY: -0.084,
    schrift: 0.031,
    tat: () => {
      seite = 1 - seite;
    },
  });
  for (const holt of [false, true])
    in_('erschaffen', {
      art: 0,
      x: 0.432,
      y: 0.128,
      w: 0.165,
      h: 0.2,
      sitz: 0.024,
      r: 0.044,
      zeichen: holt ? 'holen' : 'aufloesen',
      titel: holt ? T('Zurückholen') : T('Alles auflösen'),
      wortY: -0.084,
      schrift: 0.031,
      ton: holt ? '#9fe3c0' : '#ffb39a',
      tat: () => (holt ? tun.zurueck(true) : tun.weg()),
      wenn: () => tun.zurueck() > 0 === holt,
    });
  // the player: first where from, then what plays now, then the list. Choosing the source only turns the page, a line of the list plays; the standard music has no list and plays at once
  const W = tun.wahl,
    PRO = 10,
    LISTE = { y: 0.16, h: 0.3, w: 1.0, zeile: 0.05 };
  let quelle = 'radio',
    blatt = 0;
  const eigene = { liste: [], blaetter: 1 },
    frisch = () => {
      eigene.liste = W.eigene();
      eigene.blaetter = Math.max(1, Math.ceil(eigene.liste.length / PRO));
      blatt = Math.min(blatt, eigene.blaetter - 1);
    };
  const zeige = (q) => {
    quelle = q;
    frisch();
    if (q === 'innen') return;
    if (q === 'eigene') {
      const i = eigene.liste.findIndex(W.laeuftEigenes);
      blatt = i < 0 ? 0 : Math.floor(i / PRO);
      W.lies().then(frisch);
    } else W.pruefe();
  };
  [
    ['innen', T('Standard')],
    ['radio', 'Radio'],
    ['eigene', T('Deine Musik')],
  ].forEach(([n, t], i) =>
    in_('musik', {
      art: 3,
      x: reihe(3, i, 0.318),
      y: 0.048,
      w: 0.295,
      h: 0.072,
      r: 0.03,
      titel: t,
      schrift: 0.038,
      tat: () => {
        zeige(n);
        if (n === 'innen') tun.musik(n);
      },
      aktiv: () => quelle === n,
    }),
  );
  in_('musik', {
    art: 0,
    x: -0.435,
    y: 0.118,
    w: 0.1,
    h: 0.076,
    r: 0.028,
    zeichen: 'zurueck',
    titel: T('Zurück'),
    wort: ' ',
    tat: () => W.weiter(-1),
    wenn: () => W.art !== 'innen',
  });
  in_('musik', {
    art: 0,
    x: 0.435,
    y: 0.118,
    w: 0.1,
    h: 0.076,
    r: 0.028,
    zeichen: 'vor',
    titel: T('Weiter'),
    wort: ' ',
    tat: () => W.weiter(1),
    wenn: () => W.art !== 'innen',
  });
  const linie = (k, titel) =>
      Object.defineProperty(in_('musik', { art: 5, h: LISTE.zeile, r: 0.023, titel: ' ', wort: ' ', ...k }), 'titel', { get: titel }),
    B4 = LISTE.w / Math.max(4, W.gruppen.length),
    zeilenY = (i) => LISTE.y + (i + 1.5) * LISTE.zeile;
  W.gruppen.forEach((gr, i) =>
    gr.sender
      .slice(0, 5)
      .forEach((s, j) =>
        linie(
          {
            x: -LISTE.w / 2 + (i + 0.5) * B4,
            y: zeilenY(j),
            w: B4 - 0.006,
            tat: () => W.spieleSender(s),
            aktiv: () => W.laeuftSender(s),
            wenn: () => quelle === 'radio',
          },
          () => (W.stumm(s) ? T('{0} antwortet gerade nicht', s.name) : s.name + ' · ' + T(gr.name)),
        ),
      ),
  );
  for (let i = 0; i < PRO; i++) {
    const f = () => eigene.liste[blatt * PRO + i];
    linie(
      {
        x: ((Math.floor(i / 5) - 0.5) * LISTE.w) / 2,
        y: zeilenY((i % 5) - 1),
        w: LISTE.w / 2 - 0.008,
        tat: () => W.spieleEigenes(f()),
        aktiv: () => !!f() && W.laeuftEigenes(f()),
        wenn: () => quelle === 'eigene' && !!f(),
      },
      () => schoen(f() ?? ''),
    );
  }
  for (const r of [-1, 1])
    in_('musik', {
      art: 0,
      x: r * 0.13,
      y: zeilenY(4),
      w: 0.12,
      h: 0.052,
      r: r * 0.024,
      zeichen: 'weiter',
      titel: r < 0 ? T('Vorige Seite') : T('Nächste Seite'),
      wort: ' ',
      tat: () => {
        blatt = (blatt + r + eigene.blaetter) % eigene.blaetter;
      },
      wenn: () => quelle === 'eigene' && eigene.blaetter > 1,
    });
  [
    ['laut', T('Musik'), '#ffb870'],
    ['natur', T('Natur'), '#7fd6c8'],
    ['effekt', T('Effekte'), '#b9a2ff'],
  ].forEach(([n, t, ton], i) => {
    const y = 0.062 + i * 0.088;
    in_('regler', { art: 0, x: -0.4, y, w: 0.2, h: 0.07, r: 0.03, titel: t, schrift: 0.038, stumpf: true });
    in_('regler', {
      art: 4,
      x: 0.105,
      y,
      w: 0.76,
      h: 0.08,
      r: 0.02,
      titel: T({ laut: 'Lautstärke Musik', natur: 'Lautstärke Natur', effekt: 'Effektlautstärke' }[n]),
      schrift: 0,
      ton,
      regler: n,
    });
  });
  [
    ['nacht', T('Violetter Nebel')],
    ['nebel', T('Glutnebel')],
    ['polar', T('Polarlicht')],
    ['sterne', T('Sternenregen')],
  ].forEach(([n, t], i) =>
    in_('umgebung', {
      art: 2,
      x: -0.405 + i * 0.212,
      y: 0.118,
      w: 0.205,
      h: 0.205,
      sitz: 0.02,
      r: 0.062,
      bild: [i, 3],
      titel: t,
      wortY: -0.076,
      schrift: 0.031,
      tat: () => tun.stimmung(n),
      aktiv: () => tun.stimmung() === n,
    }),
  );
  in_('umgebung', {
    art: 0,
    x: 0.447,
    y: 0.118,
    w: 0.135,
    h: 0.205,
    sitz: 0.02,
    r: 0.042,
    zeichen: 'fein',
    titel: T('Feinste Grafik'),
    wort: T('Fein'),
    wortY: -0.076,
    schrift: 0.031,
    ton: '#7f8799',
    tat: () => tun.fein(!tun.fein()),
    aktiv: () => tun.fein(),
  });
  Object.entries(SPRACHEN).forEach(([n, s], i, l) =>
    in_('umgebung', {
      art: 3,
      x: reihe(l.length, i, Math.min(0.32, 1.02 / l.length)),
      y: 0.266,
      w: Math.min(0.3, 1.02 / l.length - 0.02),
      h: 0.072,
      r: 0.03,
      titel: s.name,
      schrift: 0.036,
      tat: () => tun.sprache(n),
      aktiv: () => sprache === n,
    }),
  ); // the language: the names stand in their own words
  if (enge)
    [
      ['stille', T('Stille')],
      ['konzept', T('Konzept')],
      ['entwickeln', T('Entwickeln')],
    ].forEach(([n, t], i) =>
      in_('werkstatt', {
        art: 3,
        x: reihe(3, i, 0.318),
        y: 0.076,
        w: 0.295,
        h: 0.09,
        r: 0.038,
        titel: t,
        schrift: 0.04,
        tat: () => tun.stufe(n),
        aktiv: () => tun.stufe() === n,
      }),
    );
  if (enge && tun.rundgang)
    in_('werkstatt', {
      art: 3,
      x: 0,
      y: 0.186,
      w: 0.85,
      h: 0.09,
      r: 0.038,
      titel: T('Führ mich herum'),
      schrift: 0.042,
      tat: () => tun.rundgang(true),
      aktiv: () => tun.rundgang(),
      wenn: () => tun.stufe() !== 'stille',
    });
  if (enge && tun.rundgang)
    [
      [false, T('Dämmerung')],
      [true, T('Tageslicht')],
    ].forEach(([n, t], i) =>
      in_('werkstatt', {
        art: 3,
        x: reihe(2, i, 0.44),
        y: 0.186,
        w: 0.41,
        h: 0.09,
        r: 0.038,
        titel: t,
        schrift: 0.04,
        tat: () => tun.stilleHell(n),
        aktiv: () => tun.stilleHell() === n,
        wenn: () => tun.stufe() === 'stille',
      }),
    );
  wt.needsUpdate = true;

  // ---- lines that change: the small one below everything, and the title in the player
  const zeile = (w, h, px) => {
    const sc = document.createElement('canvas');
    sc.width = 1024;
    sc.height = Math.round((1024 * h) / w);
    const sg = sc.getContext('2d'),
      t = bild(sc);
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    let steht = null;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.ShaderMaterial({
        ...glas,
        uniforms: { da, sicht: { value: 1 }, t: { value: t } },
        fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float da,sicht; void main(){ float a=texture2D(t,u).a; gl_FragColor=vec4(vec3(1.,.90,.76),a*da*sicht); ${AUSGABE} }`,
      }),
    );
    m.renderOrder = 21;
    m.position.z = 0.006;
    m.raycast = () => {};
    wurzel.add(m);
    return {
      m,
      sicht: m.material.uniforms.sicht,
      schreibe(x) {
        if (x === steht) return;
        steht = x;
        sg.clearRect(0, 0, sc.width, sc.height);
        sg.font = `500 ${px}px "Segoe UI", system-ui, sans-serif`;
        sg.textAlign = 'center';
        sg.textBaseline = 'middle';
        sg.fillStyle = '#fff';
        let k = x;
        while (k.length > 4 && sg.measureText(k).width > 1000) k = k.slice(0, -1);
        if (k !== x) k = k.trimEnd() + ' …';
        sg.fillText(k, 512, sc.height * 0.52, 1010);
        t.needsUpdate = true;
      },
    };
  };
  const fuss = zeile(0.86, 0.052, 36),
    titel = zeile(0.72, 0.066, 52);
  titel.m.position.y = O - 0.118;
  for (const t of teams) {
    t.z = zeile(0.24, 0.05, 132);
    const m = t.z.m.material;
    m.uniforms.an = t.k.m.material.uniforms.an;
    m.fragmentShader = m.fragmentShader
      .replace('uniform float da,sicht;', 'uniform float da,sicht,an;')
      .replace('vec3(1.,.90,.76)', 'mix(vec3(.90,.88,.86),vec3(.035,.018,.008),an)');
    t.z.m.position.set(t.k.x, t.k.y, 0.02);
  }
  // the words of the list: one picture, drawn anew only when something in it changes
  const lc = document.createElement('canvas');
  lc.width = 2048;
  lc.height = Math.round((2048 * LISTE.h) / LISTE.w);
  const lg = lc.getContext('2d'),
    lt = bild(lc),
    lm = new THREE.Mesh(
      form,
      new THREE.ShaderMaterial({
        ...glas,
        uniforms: { da, sicht: { value: 0 }, t: { value: lt } },
        fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float da,sicht; void main(){ vec4 c=texture2D(t,u); gl_FragColor=vec4(c.rgb/max(c.a,.001),c.a*da*sicht); ${AUSGABE} }`,
      }),
    );
  lt.premultiplyAlpha = true;
  lt.colorSpace = THREE.SRGBColorSpace;
  lm.scale.set(LISTE.w, LISTE.h, 1);
  lm.position.set(0, O - LISTE.y - LISTE.h / 2, 0.018);
  lm.renderOrder = 22;
  lm.raycast = () => {};
  wurzel.add(lm);
  let gemalt = null;
  const male = () => {
    const key =
      quelle === 'innen'
        ? 's'
        : quelle === 'radio'
          ? 'r' + W.gruppen.map((g) => g.sender.map((s) => +W.stumm(s)).join('')).join()
          : 'e' + blatt + eigene.liste.length + eigene.liste.slice(blatt * PRO, blatt * PRO + PRO).join('|');
    if (key === gemalt) return;
    gemalt = key;
    const px = lc.width / LISTE.w,
      H = LISTE.zeile * px;
    lg.clearRect(0, 0, lc.width, lc.height);
    lg.textBaseline = 'middle';
    const F = '"Segoe UI", system-ui, sans-serif';
    const text = (t, x, y, breit, art, farbe, mitte) => {
      lg.font = art + ' ' + F;
      lg.fillStyle = farbe;
      lg.textAlign = mitte ? 'center' : 'left';
      let k = t;
      while (k.length > 3 && lg.measureText(k + (k === t ? '' : ' …')).width > breit) k = k.slice(0, -1);
      lg.fillText(k === t ? t : k.trimEnd() + ' …', x, y);
    };
    if (quelle === 'innen') {
      text(T('Klavier, Harfe und Streicher, jedes Mal ein wenig anders.'), lc.width / 2, H * 2, lc.width - 40, '500 50px', '#fff6ea', true);
      text(T('Läuft, solange du nichts anderes auswählst.'), lc.width / 2, H * 3.1, lc.width - 40, '500 48px', '#d9d5e6', true);
    } else if (quelle === 'radio')
      W.gruppen.forEach((gr, i) => {
        const x = i * B4 * px;
        text(T(gr.name), x + 0.012 * px, H * 0.55, B4 * px - 30, '600 46px', '#e9b27c');
        gr.sender
          .slice(0, 5)
          .forEach((s, j) =>
            text(s.name, x + 0.036 * px, H * (j + 1.52), (B4 - 0.044) * px, '500 47px', W.stumm(s) ? 'rgba(200,200,215,.34)' : '#fff6ea'),
          );
      });
    else if (!eigene.liste.length) {
      text(T('Hier ist noch nichts.'), lc.width / 2, H * 2, lc.width, '600 60px', '#fff6ea', true);
      text(
        T('Leg Musikdateien in den Ordner „musik“ neben der Startdatei, dann stehen sie hier.'),
        lc.width / 2,
        H * 3.1,
        lc.width - 40,
        '500 48px',
        '#d9d5e6',
        true,
      );
    } else {
      eigene.liste
        .slice(blatt * PRO, blatt * PRO + PRO)
        .forEach((f, i) =>
          text(
            schoen(f),
            ((Math.floor(i / 5) * LISTE.w) / 2 + 0.038) * px,
            H * ((i % 5) + 0.52),
            (LISTE.w / 2 - 0.055) * px,
            '500 47px',
            '#fff6ea',
          ),
        );
      if (eigene.blaetter > 1) text(T('{0} von {1}', blatt + 1, eigene.blaetter), lc.width / 2, H * 5.52, 400, '500 46px', '#d9d5e6', true);
    }
    lt.needsUpdate = true;
  };
  // while a kind is chosen, its small picture floats at the tip of each controller or hand
  const proben = [0, 1].map(() => {
    const m = new THREE.Mesh(
      form,
      new THREE.ShaderMaterial({
        ...glas,
        blending: THREE.AdditiveBlending,
        uniforms: { bilder: { value: bilder }, b: { value: new THREE.Vector2() }, da: { value: 0 }, zeit: geteilt.zeit },
        fragmentShader: `varying vec2 u; uniform sampler2D bilder; uniform vec2 b; uniform float da,zeit; void main(){ vec2 p=(u-.5)*2.; float r=length(p); if(r>1.) discard; vec3 f=texture2D(bilder,b+(p*.47+.5)*vec2(.2,.25)).rgb; float ring=smoothstep(.10,.0,abs(r-.88)); gl_FragColor=vec4((f*1.15*smoothstep(.92,.55,r)+vec3(1.,.72,.40)*ring*(.30+.12*sin(zeit*2.4)))*da,1.); ${AUSGABE} }`,
      }),
    );
    m.scale.setScalar(0.052);
    m.visible = false;
    m.renderOrder = 19;
    m.raycast = () => {};
    m.frustumCulled = false;
    szene.add(m);
    return m;
  });
  let offen = false,
    ueber = null,
    hoch = 0;
  const _o = new V(),
    _r = new V(),
    m4 = new THREE.Matrix4(),
    n = new V(),
    zeigtSich = (k) => (!k.gruppe || (k.gruppe === gruppe && auf.value > 0.75)) && (!k.wenn || k.wenn());
  const punkt = (ort, richt) => {
    m4.copy(wurzel.matrixWorld).invert();
    _o.copy(ort).applyMatrix4(m4);
    _r.copy(richt).transformDirection(m4);
    if (_r.z > -1e-4) return null;
    const t = -_o.z / _r.z;
    return t < 0 ? null : { weit: t, x: _o.x + _r.x * t, y: _o.y + _r.y * t };
  };
  return {
    wurzel,
    knoepfe,
    waehle,
    get fach() {
      return gruppe;
    },
    get offen() {
      return offen;
    },
    get ueber() {
      return ueber;
    },
    oeffne(kopf, zu) {
      offen = true;
      wurzel.visible = true;
      kommt = null;
      gruppe = null;
      auf.value = 0;
      n.subVectors(zu, kopf);
      const w = Math.atan2(n.x, n.z);
      wurzel.position.set(kopf.x + Math.sin(w) * 1.05, kopf.y - 0.1, kopf.z + Math.cos(w) * 1.05);
      wurzel.rotation.set(0, w + Math.PI, 0);
      wurzel.rotateX(-0.08);
      wurzel.updateMatrixWorld(true);
    },
    schliesse() {
      offen = false;
    },
    // where a ray meets the panel: null, or { weit, knopf }
    triff(ort, richt) {
      if (!offen) return null;
      const p = punkt(ort, richt);
      if (
        !p ||
        Math.abs(p.x) > KOPF.w / 2 ||
        p.y > KOPF.y + (tun.raeume && Math.abs(p.x) < 0.18 ? PILLE + 0.035 : KOPF.h / 2) ||
        p.y < (hoch > 0.01 ? O - hoch : KOPF.y - KOPF.h / 2 - 0.06)
      )
        return null;
      return {
        weit: p.weit,
        knopf: knoepfe.find((k) => !k.stumpf && zeigtSich(k) && Math.abs(k.x - p.x) < k.w / 2 && Math.abs(k.y - p.y) < k.h / 2) ?? null,
      };
    },
    vorschau(dt, sorte, haende, gast) {
      haende.forEach((h, i) => {
        const m = proben[i],
          u = m.material.uniforms,
          soll = sorte && h.da && !h.haelt && !h.schafft && !offen ? 1 : 0;
        if (sorte) {
          const n = SORTEN.indexOf(sorte);
          u.b.value.set((n % 4) / 5, 1 - (2 + Math.floor(n / 4)) / 4);
        }
        u.da.value += (soll - u.da.value) * (1 - Math.exp(-dt * 9));
        m.visible = u.da.value > 0.02;
        if (!m.visible || !h.da) return;
        m.position.copy(h.ort).addScaledVector(h.richt, h.hand ? 0.07 : 0.105);
        m.position.y += 0.035;
        m.lookAt(gast);
      });
    },
    zeige,
    get quelle() {
      return quelle;
    },
    druecke(k) {
      k.m.material.uniforms.tipp.value = 1;
      k.tat?.();
    },
    // a slider: goes where the ray points, also when the ray slips off it
    schiebe(k, ort, richt) {
      const p = offen && punkt(ort, richt);
      if (!p) return null;
      k.m.material.uniforms.tipp.value = 1;
      tun.regler(k.regler, klemm((p.x - k.x) / (k.w - 0.05) + 0.5));
      return { weit: p.weit, knopf: k };
    },
    bild(dt, treffer, kopf, meldung) {
      const zu = (x, z, t) => (x.value += (z - x.value) * (1 - Math.exp(-dt * t)));
      zu(da, offen ? 1 : 0, offen ? 9 : 12);
      if (!offen && da.value < 0.02) wurzel.visible = false;
      if (!wurzel.visible) return;
      wurzel.scale.setScalar(0.94 + 0.06 * da.value);
      if (offen && wurzel.position.distanceTo(kopf) > 2.4) offen = false;
      // first the old tray folds away, then the new one opens
      if (kommt && (!gruppe || auf.value < 0.04)) {
        gruppe = kommt === 'zu' ? null : kommt;
        kommt = null;
        auf.value = 0;
        if (gruppe === 'musik') zeige(['radio', 'eigene'].includes(W.art) ? W.art : 'innen');
      }
      auf.value = klemm(auf.value + dt * (kommt ? -7 : gruppe ? 3.6 : 0));
      const e = 1 - Math.pow(1 - auf.value, 3);
      hoch = gruppe ? HOEHE[gruppe] * e : 0;
      fach.visible = hoch > 0.012;
      fach.scale.y = Math.max(0.013, hoch);
      fach.position.y = O - hoch / 2;
      fach.material.uniforms.mass.value.y = Math.max(0.013, hoch);
      ueber = treffer?.knopf ?? null;
      for (const k of knoepfe) {
        const u = k.m.material.uniforms,
          sicht = !k.wenn || k.wenn();
        k.m.visible = sicht && (!k.gruppe || k.gruppe === gruppe);
        if (!k.m.visible) {
          u.nah.value = 0;
          continue;
        }
        if (k.gruppe) u.sicht.value = klemm(auf.value * 2.2 - 0.9 - 0.18 * (k.x + 0.5));
        zu(u.nah, k === ueber ? 1 : 0, 16);
        zu(u.an, k.aktiv?.() ? 1 : 0, 10);
        zu(u.tipp, 0, 5);
        if (k.regler) u.wert.value = tun.regler(k.regler);
        k.m.position.z = 0.006 + 0.01 * u.nah.value;
      }
      for (const t of teams) {
        t.z.m.visible = t.k.m.visible;
        if (t.z.m.visible) {
          t.z.sicht.value = t.k.m.material.uniforms.sicht.value;
          t.z.schreibe(t.name());
        }
      }
      titel.m.visible = gruppe === 'musik';
      titel.sicht.value = klemm(auf.value * 2 - 1);
      lm.visible = titel.m.visible;
      lm.material.uniforms.sicht.value = klemm(auf.value * 2 - 1);
      if (titel.m.visible) {
        titel.schreibe(tun.titel());
        male();
      }
      fuss.m.position.y = (hoch > 0.01 ? O - hoch : KOPF.y - KOPF.h / 2) - 0.034;
      fuss.schreibe(
        ueber && (ueber.wort || ueber.regler)
          ? ueber.titel + (ueber.regler ? ' ' + Math.round(tun.regler(ueber.regler) * 100) + ' %' : '')
          : meldung(),
      );
    },
  };
}
