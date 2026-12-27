// Arriving somewhere: the place says in a few lines what it stands for, what can be done here, and what is waiting right now. The visitor should never have to ask "and what do I do here?"
// The words hang still in the air over the bench, not on him. First bright, then faint, and bright again when he looks at them. Whatever opens before him goes first.
import { THREE } from '../vendor/iwsdk.js';
import { worte } from './lichtkugel.js';
import { geteilt, AUSGABE, RAUSCH } from './luft.js';
import { T } from './sprache.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t));
const FARBE = { braucht: '#ffbe6b', arbeitet: '#a9c9ff', fertig: '#8fffc4', geplant: '#d6ccff', ruhig: '#d9d5e6' },
  LANG = 14,
  WEIT = 2.6;

// what is going on here, and what the visitor can do about it. liegt = the things that really lie on the bench in front of him, fragen = open questions of this place.
export function lage(liegt, fragen, ruht = false) {
  const wie = (z) => liegt.filter((a) => a.zustand === z),
    [b, a, f, g] = ['braucht', 'arbeitet', 'fertig', 'geplant'].map(wie);
  if (fragen.length && ruht)
    return { art: 'braucht', text: T('Eine Frage wartet noch. Sie schwebt als kleines Licht neben dir, der Trigger öffnet sie.') };
  if (fragen.length)
    return {
      art: 'braucht',
      text:
        fragen.length > 1
          ? T('{0} Fragen warten auf dich. Die erste geht gleich vor dir auf.', fragen.length)
          : T('Eine Frage wartet auf dich. Sie geht gleich vor dir auf.'),
    };
  if (b.length)
    return {
      art: 'braucht',
      text: b[0].was
        ? T('Ich brauche dich: {0}', b[0].was)
        : T('„{0}“ wartet auf dich. Frag mich danach, dann sage ich dir, was fehlt.', b[0].titel),
    };
  if (f.length)
    return {
      art: 'fertig',
      text:
        f.length > 1
          ? T('{0} Arbeiten sind fertig. Zeig auf eine grüne Kugel, der Trigger holt sie heran.', f.length)
          : T('„{0}“ ist fertig. Zeig auf die grüne Kugel, der Trigger holt sie heran.', f[0].titel),
    };
  if (a.length)
    return {
      art: 'arbeitet',
      text:
        a.length > 1
          ? T('Ich arbeite hier an {0} Dingen. Du musst nichts tun.', a.length)
          : T('Ich arbeite an „{0}“. Du musst nichts tun.', a[0].titel),
    };
  const d = g.filter((x) => x.dran);
  if (d.length)
    return {
      art: 'geplant',
      text:
        d.length > 1
          ? T('{0} Ideen hast du hierher gelegt. Sag mir, womit ich anfangen soll.', d.length)
          : T('„{0}“ hast du hierher gelegt. Sag mir, wenn ich anfangen soll.', d[0].titel),
    };
  if (g.length)
    return {
      art: 'geplant',
      text:
        g.length > 1
          ? T('{0} Ideen sind hier geplant. Sag mir, womit ich anfangen soll.', g.length)
          : T('Geplant ist „{0}“. Sag mir, ob ich damit anfangen soll.', g[0].titel),
    };
  return { art: 'ruhig', text: T('Gerade wartet hier nichts auf dich. Sag mir einfach, was du hier anders haben willst.') };
}

// a breath of dusk behind the words: the sparks of a place would shine right through them otherwise. No plate, it has no edge.
export function baueSchleier(szene, breit, hoch) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(breit, hoch),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      uniforms: { zeit: geteilt.zeit, da: { value: 0 } },
      vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform float da,zeit; ${RAUSCH} void main(){ float r=dot(u*u,u*u); r=sqrt(r)+.30*(fb(u*1.7+zeit*.03)-.5); gl_FragColor=vec4(.006,.005,.018,da*.80*smoothstep(1.,.30,r)*smoothstep(1.,.85,max(abs(u.x),abs(u.y)))); ${AUSGABE} }`,
    }),
  );
  m.renderOrder = 4.5;
  /* over the places, under the being and the globes */ m.visible = false;
  m.frustumCulled = false;
  m.raycast = () => {};
  szene.add(m);
  return {
    m,
    zeige(da) {
      m.material.uniforms.da.value = da;
      m.visible = da > 0.01;
    },
  };
}

export function baueAnkunft(szene) {
  const tafel = worte(szene, 1.8, 0.62, 900),
    schleier = baueSchleier(szene, 2.5, 1.0),
    _a = new V();
  let ort = null,
    uhr = 0,
    sah = 0,
    steht = '',
    hell = 0;
  return {
    tafel,
    get seit() {
      return ort === null ? 0 : uhr;
    },
    get text() {
      return steht;
    },
    // o = the place he stands at (or null), platz = where that is, weg = something else is open, zeigt = he points at a thing on the bench
    bild(dt, gast, blick, o, platz, liegt, fragen, { weg = false, zeigt = false, ruht = false } = {}) {
      const id = o?.id ?? null;
      if (id !== ort) {
        ort = id;
        uhr = sah = 0;
        if (id) {
          tafel.u.da.value = 0;
          hell = 1;
        }
      }
      uhr += dt;
      if (o) {
        const l = lage(liegt, fragen, ruht),
          j = JSON.stringify([o.name, o.satz, o.hier, l]);
        if (j !== steht && uhr > 0.4) {
          if (steht && uhr > LANG) sah = LANG - 6;
          steht = j;
          tafel.schreibe(
            [
              { text: o.name, px: 84, dick: 600, farbe: '#fff6ea' },
              { text: o.satz, px: 56, dick: 400, farbe: '#fff6ea', zeilen: 2, luft: 4 },
              { text: o.hier ?? '', px: 56, dick: 400, farbe: '#d9d5e6', zeilen: 2, luft: 10 },
              { text: l.text, px: 58, dick: 600, farbe: FARBE[l.art], zeilen: 2, luft: 18 },
            ],
            true,
          );
        }
        tafel.m.position.copy(platz.mitte).addScaledVector(platz.blick, WEIT);
        tafel.m.position.y = gast.y + 0.12 + 0.31;
      }
      const sieht = o ? _a.subVectors(tafel.m.position, gast).normalize().dot(blick) : 0;
      if (sieht > 0.9 && !weg) sah += dt;
      hell = zu(hell, sah < LANG || sieht > 0.955 ? 1 : 0.28, dt, 3);
      const soll = o && uhr > 0.5 && !weg ? hell * (zeigt ? 0.15 : 1) : 0;
      tafel.u.da.value = zu(tafel.u.da.value, soll, dt, soll ? 3.5 : 10);
      tafel.m.visible = tafel.u.da.value > 0.01;
      schleier.zeige(tafel.u.da.value);
      if (tafel.m.visible) {
        tafel.m.lookAt(gast);
        schleier.m.position.copy(tafel.m.position).addScaledVector(_a.subVectors(tafel.m.position, gast).normalize(), 0.1);
        schleier.m.position.y += tafel.hoehe / 2 - 0.31;
        schleier.m.lookAt(gast);
      }
    },
  };
}
