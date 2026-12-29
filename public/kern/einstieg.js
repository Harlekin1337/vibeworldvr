// The first minute: say a sentence, see it grow, change it. Everything in it is real, the guide only says what can be done next and waits until it has really happened.
// It begins by itself only for somebody who has never been in any room, otherwise with „So geht es“ at the doors or by voice. „Überspringen“, B or the flat hand end it at once.
import { THREE } from '../vendor/iwsdk.js';
import { mobil } from './luft.js';
import { baueSchrift } from './stille.js';
import { T, SAETZE } from './sprache.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  weich = (x) => {
    x = klemm(x);
    return x * x * (3 - 2 * x);
  },
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t));
// the steps, and which event leads from one to the next. „stumm“ = nothing has grown of it
export const WEG = {
  sagen: { gesagt: 'waechst' },
  waechst: { fertig: 'aendern', stumm: 'aendern' },
  aendern: { gesagt: 'wandelt' },
  wandelt: { fertig: 'schluss', stumm: 'aendern' },
  schluss: { zeit: 'aus' },
};
export const weiter = (schritt, was) => (was === 'ende' ? 'aus' : (WEG[schritt]?.[was] ?? schritt));
// a change that the room can do by itself and that does not stand here yet
export const AENDERN = [
  ['snow', 'Lass es schneien'],
  ['fireflies', 'Lass Glühwürmchen fliegen'],
  ['stars', 'Zeig mir die Sterne'],
];
export const vorschlag = (da) => (AENDERN.find(([k]) => !da.includes(k)) ?? AENDERN[0])[1];
export const ANFANG = 'Ein Bergsee im Mondschein';

export function baueEinstieg(szene, klang, { halle, erschaffen, gespraech, satz, zuruf }, { selbst = true } = {}) {
  let schritt = 'aus',
    t = 0,
    da = 0,
    still = 0,
    vorher = 0,
    ort = null,
    gezeigt = false,
    vr = false,
    gier = 0,
    kommt = 0;
  try {
    gezeigt = localStorage.getItem('einstieg') === '1';
  } catch {}
  const mitte = new V(),
    _a = new V(),
    zeilen = Array.from({ length: 4 }, () => {
      const s = baueSchrift(szene, 1.7, 0.2, mobil ? 460 : 640);
      s.m.renderOrder = 24.3;
      return { s, nah: 0, soll: 0, tat: null, y: 0, h: 0.1, blau: false, sicht: 0, text: '' };
    });
  // a breath of darkness behind the words, so that they can be read above a glittering lake
  const hauch = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 1.1),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      toneMapped: false,
      uniforms: { da: { value: 0 } },
      vertexShader: 'varying vec2 p; void main(){ p=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader:
        'varying vec2 p; uniform float da; void main(){ float d=dot(p*vec2(1.15,1.),p*vec2(1.15,1.)); gl_FragColor=vec4(.003,.004,.012,.74*exp(-d*2.4)*smoothstep(1.,.45,max(abs(p.x),abs(p.y)))*da); }',
    }),
  );
  hauch.renderOrder = 24.05;
  hauch.visible = false;
  hauch.frustumCulled = false;
  hauch.raycast = () => {};
  szene.add(hauch);
  const merke = () => {
      gezeigt = true;
      try {
        localStorage.setItem('einstieg', '1');
      } catch {}
    },
    geh = (was) => {
      const n = weiter(schritt, was);
      if (n === schritt) return;
      schritt = n;
      t = still = 0;
      if (n === 'aendern') vorher = erschaffen.zaehler;
      if (n === 'aus') {
        satz.ohneWorte = false;
        ort = null;
      }
    };
  const wie = () => (!vr || !zuruf.kann ? T('Schreib es unten, oder nimm das Beispiel.') : T('Heb die Uhr vor die Augen und sprich.')),
    eigene = () =>
      halle.daten.rooms.some((r) => !r.guest && !r.blank && r.opened !== r.created); /* the rooms that come along have never been opened */
  const LISTE = {
    aendern: () => [
      { text: T('Jetzt ändere es mit einem Satz'), h: 0.104, dick: 500 },
      { text: wie(), h: 0.066, zart: 0.25 },
      {
        text: T('„{0}“', T(vorschlag(erschaffen.dinge.map((e) => e.d.kind)))),
        h: 0.088,
        dick: 500,
        blau: true,
        tat: () => satz.sag(T(vorschlag(erschaffen.dinge.map((e) => e.d.kind)))),
      },
      { text: T('Überspringen'), h: 0.064, zart: 0.4, tat: () => api.ende() },
    ],
    schluss: () => [
      { text: T('So entsteht hier alles'), h: 0.104, dick: 500 },
      { text: vr ? T('Zurück zu den Türen: Uhr ansehen, „Räume“ antippen.') : T('Zurück zu den Türen: Taste Esc.'), h: 0.066, zart: 0.2 },
      ...(halle.daten.hoert
        ? []
        : [{ text: T('Was der Raum nicht selbst kennt, baut Claude, sobald es hier zuhört.'), h: 0.058, zart: 0.35 }]),
    ],
  };
  const api = {
    get an() {
      return schritt !== 'aus';
    },
    get schritt() {
      return schritt;
    },
    get anfang() {
      return T('„{0}“', T(ANFANG));
    },
    wie,
    async beginne() {
      merke();
      if (schritt !== 'aus') return;
      if (!halle.an) halle.setze(true);
      schritt = 'sagen';
      t = still = 0;
      satz.ohneWorte = true;
      if (halle.ansicht !== 'neu') await halle.neu(null);
    },
    ende() {
      if (schritt === 'aus') return;
      const s = schritt;
      geh('ende');
      if (s === 'sagen' && halle.an && halle.ansicht === 'neu') halle.zurueck();
    },
    beispiel: () => satz.sag(T(ANFANG)),
    befehl: (s) =>
      SAETZE.einstieg?.test(s)
        ? () => {
            api.beginne();
          }
        : schritt !== 'aus' && SAETZE.ueberspringen?.test(s)
          ? () => api.ende()
          : null,
    gesagt() {
      if (schritt === 'sagen') geh('gesagt');
    },
    bediene(z) {
      if (da < 0.6 || halle.offen) return null;
      const n = _a.set(Math.sin(gier), 0, Math.cos(gier)),
        q = z.richt.dot(n);
      if (Math.abs(q) < 0.05) return null;
      const w = ((mitte.x - z.ort.x) * n.x + (mitte.z - z.ort.z) * n.z) / q;
      if (w <= 0 || w > 9) return null;
      const x = (z.ort.x + z.richt.x * w - mitte.x) * Math.cos(gier) - (z.ort.z + z.richt.z * w - mitte.z) * Math.sin(gier),
        y = z.ort.y + z.richt.y * w - mitte.y;
      for (const [i, l] of zeilen.entries()) {
        if (!l.tat || l.sicht < 0.6 || Math.abs(x) > l.s.weite / 2 + 0.07 || Math.abs(y - l.y) > l.h * 0.62) continue;
        l.soll = 1;
        const neu = z.einstiegWar !== i;
        z.einstiegWar = i;
        if (z.start) {
          klang?.waehlt?.();
          l.tat();
        }
        return { weit: w, neu };
      }
      z.einstiegWar = null;
      return null;
    },
    bild(dt, gast, blick, { imVR = false, drin = true, frei = true } = {}) {
      vr = imVR;
      t += dt;
      // by itself, once: somebody stands at the doors, and has never gone through one
      if (
        selbst &&
        !gezeigt &&
        schritt === 'aus' &&
        drin &&
        halle.an &&
        halle.voll &&
        halle.erreichbar &&
        halle.ansicht === 'tueren' &&
        !halle.daten.now &&
        !eigene()
      ) {
        if ((kommt += dt) > 1.2) api.beginne();
      } else kommt = 0;
      if (schritt === 'sagen') {
        if ((!halle.an && !satz.belegt) || (t > 1 && halle.an && halle.ansicht === 'tueren' && !satz.belegt)) geh('ende');
      } else if (schritt !== 'aus') {
        if (halle.an) {
          if (t > 3 || schritt !== 'waechst') geh('ende');
        } else {
          ort ??= halle.jetzt?.id ?? null;
          if (ort && halle.jetzt?.id && halle.jetzt.id !== ort) geh('ende');
        }
        const ruhig = !['baut', 'hoert'].includes(satz.lage) && !satz.belegt && !gespraech.denkt && !erschaffen.spricht;
        if (schritt === 'aendern' && erschaffen.zaehler !== vorher && satz.lage === 'baut') geh('gesagt');
        if (schritt === 'waechst' || schritt === 'wandelt') {
          still = ruhig ? still + dt : 0;
          if (still > 1.2 && t > 2.5) geh(schritt === 'waechst' || erschaffen.zaehler !== vorher ? 'fertig' : 'stumm');
        }
        if (schritt === 'schluss' && t > 9) geh('zeit');
      }
      const l = LISTE[schritt]?.() ?? null,
        zeigt = !!l && !halle.an && !halle.offen && frei && !gespraech.offen && satz.lage === 'nichts' && !erschaffen.spricht;
      da = klemm(da + (zeigt ? dt / 0.7 : -dt / 0.35));
      hauch.visible = da > 0.01;
      hauch.material.uniforms.da.value = weich(da);
      if (da <= 0) {
        for (const x of zeilen) {
          x.s.setz(0);
          x.sicht = 0;
          x.tat = null;
        }
        return;
      }
      satz.platz(mitte);
      gier = Math.atan2(gast.x - mitte.x, gast.z - mitte.z);
      hauch.position.set(mitte.x, mitte.y - 0.04, mitte.z);
      hauch.rotation.set(0, gier, 0);
      let y = 0.17;
      if (l)
        zeilen.forEach((x, i) => {
          const n = l[i];
          x.tat = n?.tat ?? null;
          x.blau = !!n?.blau;
          x.zart = n?.zart ?? 0;
          x.text = n?.text ?? '';
          if (!n) return;
          x.h = n.h;
          x.y = y - n.h / 2;
          y -= n.h * 1.42;
          x.s.schreibe([{ text: n.text, h: n.h, dick: n.dick ?? 400 }], 1.65);
        });
      zeilen.forEach((x, i) => {
        x.sicht = x.text ? weich(klemm(da * 1.8 - i * 0.2)) : 0;
        x.nah = zu(x.nah, x.soll, dt, 10);
        x.soll = 0;
        x.s.setz(x.sicht * (1 - 0.55 * x.zart * (1 - x.nah)));
        x.s.u.tinte.value.setRGB(...(x.blau ? [0.45 + 0.3 * x.nah, 0.7 + 0.2 * x.nah, 1] : [1, 0.95, 0.88]));
        x.s.m.position.set(mitte.x, mitte.y + x.y, mitte.z);
        x.s.m.rotation.set(0, gier, 0);
        x.s.m.scale.setScalar(1 + 0.05 * x.nah);
      });
    },
    stand: () => ({ schritt, vorher, ort }),
    uebernimm(alt) {
      const s = alt.stand?.();
      if (s) ({ schritt, vorher, ort } = s);
      if (schritt !== 'aus') satz.ohneWorte = true;
    },
    raus() {
      satz.ohneWorte = false;
      for (const x of zeilen) x.s.raus();
      szene.remove(hauch);
      hauch.geometry.dispose();
      hauch.material.dispose();
    },
  };
  return api;
}
