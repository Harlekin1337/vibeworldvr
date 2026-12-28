// The bench: every piece of work is a thing of sparks. It grows one bead for each step that is really done; without known steps it is only a turning mist, and no share is claimed.
// Finished, the beads close into a globe. Pointing at it tells what it is, the trigger brings the result up close: its picture, one sentence, and what has not been checked.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, mobil, wuerfler, wieStoff, AUSGABE } from './luft.js';
import { worte, baueKugel } from './lichtkugel.js';
import { baueSchleier } from './ankunft.js';
import { T } from './sprache.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  zu = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt * t)),
  weich = (x) => x * x * (3 - 2 * x),
  VIEL = 12,
  JE = mobil ? 260 : 1400,
  TON = { geplant: '#a795ff', arbeitet: '#5c9dff', fertig: '#4dffa0', braucht: '#ff9a1f' },
  HELL = { geplant: '#d6ccff', arbeitet: '#a9c9ff', fertig: '#8fffc4', braucht: '#ffbe6b' };
export function baueBank(szene, klang) {
  const z = wuerfler(929),
    n = VIEL * JE,
    wer = new Float32Array(n * 4),
    g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) wer.set([Math.floor(i / JE), z(), z(), z()], i * 4);
  g.setAttribute('wer', new THREE.BufferAttribute(wer, 4));
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const acht = () => Array.from({ length: VIEL }, () => new THREE.Vector4()),
    u = {
      zeit: geteilt.zeit,
      pix: geteilt.pix,
      ort: { value: acht() },
      farbe: { value: acht() },
      lage: { value: acht() },
      unten: { value: 0 },
    };
  // ort = place, size · farbe = colour, strength · lage = number of steps, steps done, closed into a globe, near
  const stoff = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: u,
    vertexShader: `attribute vec4 wer; uniform float zeit,pix,unten; uniform vec4 ort[${VIEL}],farbe[${VIEL}],lage[${VIEL}]; varying vec3 f;
    void main(){ int i=int(wer.x+.5); vec4 O=ort[i],F=farbe[i],L=lage[i]; float w=wer.w,y=wer.z*2.-1.,s=sqrt(1.-y*y),a=wer.y*6.28318,art=fract(wer.y*37.1+wer.z*11.3),R=O.w,N=L.x; vec3 kugel=vec3(cos(a)*s,y,sin(a)*s),p; float h,gr=1.; vec3 c=F.rgb;
      if(N<-.5){ p=kugel*(.16+.20*pow(w,3.))*(1.+.10*sin(zeit*.9+float(i)*1.7)); h=.20+.55*pow(1.-w,3.); }
      else if(N<.5){ float r=.35+.75*w, d=a+zeit*(.9-.55*w)+r*3.; p=vec3(cos(d)*r,y*(.14+.30*(1.-w))+.10*sin(d*2.+zeit),sin(d)*r); h=1.05*(1.-.6*w); gr=1.2; }
      else { float k=min(floor(w*N),N-1.),t=k/max(N-1.,1.),d=clamp(L.y-k,0.,1.),jetzt=step(L.y-.001,k)*step(k,L.y+.001);
        if(art<.66){ float dr=k*1.9+zeit*.25; vec3 m=vec3(cos(dr)*.52,mix(-.95,.95,t),sin(dr)*.52); float rr=pow(fract(w*N),.6); p=m+kugel*mix(.30,.135,d)*(.25+.75*rr)*(1.+.25*jetzt*sin(zeit*2.6)); h=mix(.24+.60*jetzt*(.6+.4*sin(zeit*2.6)),1.9,d); gr=mix(.95,1.55,d); c=mix(c,vec3(1.,.96,.9),.30*d*step(.8,w)); }
        else { float q=(art-.66)/.34, kk=q*max(N-1.,.001), dr=kk*1.9+zeit*.25, da=smoothstep(L.y-.9,L.y-1.05,kk); p=vec3(cos(dr)*.52,mix(-.95,.95,q),sin(dr)*.52)+kugel*.022*(1.+2.*w*w); h=mix(.10,1.1,da); } }
      float zu=smoothstep(.45*w,.55+.45*w,L.z); vec3 ball=kugel*(.80+.03*sin(a*3.+zeit+w*9.)+.34*pow(w,7.)); float dreh=zeit*.12; ball.xz=mat2(cos(dreh),-sin(dreh),sin(dreh),cos(dreh))*ball.xz; p=mix(p,ball,zu)+kugel*.5*zu*(1.-zu); h=mix(h,.85,zu); gr=mix(gr,1.15,zu);
      p*=1.+.12*L.w; vec3 P=O.xyz+p*R; h*=(1.+.55*L.w)*(.74+.26*sin(zeit*(3.+4.*w)+wer.y*60.));
      if(unten>.5){ P.y=-P.y; h*=.30; } vec4 e=viewMatrix*vec4(P,1.); gl_Position=projectionMatrix*e; float px=(.0032+.0040*pow(w,4.))*gr*projectionMatrix[1][1]*pix/max(-e.z,.05); gl_PointSize=clamp(px,1.35,26.); f=c*h*F.a*min(1.,px*px/1.8)*1.45*smoothstep(.06,.25,-e.z); if(f.r+f.g+f.b<.004) gl_Position=vec4(0.,0.,9.,1.); }`,
    fragmentShader: `varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4(f*(exp(-d*22.)*.7+exp(-d*110.)*.95),1.); ${AUSGABE} }`,
  });
  const wolke = new THREE.Points(g, stoff),
    spiegel = mobil ? null : new THREE.Points(g, wieStoff(stoff, { unten: { value: 1 } }));
  for (const [o, r] of [
    [wolke, 6.5],
    [spiegel, -9.7],
  ])
    if (o) {
      o.renderOrder = r;
      o.frustumCulled = false;
      o.visible = false;
      o.raycast = () => {};
      szene.add(o);
    }
  if (spiegel) spiegel.material.depthTest = false;
  const D = Array.from({ length: VIEL }, () => ({
      a: null,
      da: 0,
      nah: 0,
      zahl: 0,
      fertig: 0,
      zu: 0,
      heran: 0,
      ton: new THREE.Color(),
      ort: new V(),
      soll: new V(),
      frisch: true,
    })),
    schilder = D.map(() => worte(szene, 0.56, 0.15, 1500)),
    mehr = worte(szene, 0.84, 0.5, 1500),
    schau = baueKugel(szene, 1),
    schleier = baueSchleier(szene, 1.1, 0.7);
  const mitte = new V(NaN),
    blickR = new V(),
    _a = new V(),
    _b = new V(),
    farbe = new THREE.Color(); // a finished thing that the visitor has held close and put back sinks into its place a minute later; what he has not seen yet stays
  let gesehen;
  try {
    gesehen = new Map(JSON.parse(localStorage.getItem('vibeworldvr.gesehen') ?? '[]'));
  } catch {
    gesehen = new Map();
  }
  const kennt = (a) => a.id + '.' + a.seit,
    versunken = (a) =>
      a.zustand === 'fertig' && a.runde?.rueck?.urteil !== 'anders' && Date.now() - (gesehen.get(kennt(a)) ?? Infinity) > 60000;
  let liste = [],
    imPortal = null,
    gingAuf = false,
    dort,
    warNah = -1,
    ueber = -1,
    letzter = -1,
    nah = -1,
    steht = '',
    redeUhr = 0,
    bildVon = null,
    still = false,
    hoert = false;
  const halten = { h: null, i: -1, t: 0, war: false }; // halten = a planned thing that is being held: after a second Claude is asked to begin
  const beschrifte = (i) => {
    const a = D[i].a,
      ist =
        a.zustand === 'fertig'
          ? a.runde?.rueck
            ? T(
                a.runde.rueck.urteil === 'passt'
                  ? 'von dir bestätigt'
                  : a.runde.rueck.gelesen
                    ? 'Claude hat deine Rückmeldung'
                    : 'Rückmeldung liegt bereit',
              )
            : (a.runde?.nr > 1 ? T('Runde {0}', a.runde.nr) + ', ' : '') + T(a.ergebnis?.geprueft ? 'fertig und geprüft' : 'fertig')
          : a.zustand === 'braucht'
            ? T('braucht dich')
            : a.zustand === 'geplant'
              ? T(
                  a.auftrag === 'gelesen'
                    ? 'Claude hat den Auftrag'
                    : a.auftrag
                      ? hoert
                        ? 'Auftrag ist unterwegs'
                        : 'Auftrag wartet auf eine KI'
                      : a.dran
                        ? 'als Nächstes'
                        : 'geplant',
                )
              : a.schritte.length
                ? T('{0} von {1} Schritten', a.schritte.filter((s) => s.fertig).length, a.schritte.length)
                : T('läuft'),
      j = a.titel + ist;
    if (D[i].wort === j) return;
    D[i].wort = j;
    schilder[i].schreibe([
      { text: a.titel, px: 60, dick: 600, farbe: '#fff6ea' },
      { text: ist, px: 46, dick: 500, farbe: HELL[a.zustand] },
    ]);
  };
  const erzaehle = (a) => {
    const e = a.ergebnis,
      j = JSON.stringify([a.titel, a.was, a.schritte, e, a.auftrag]);
    if (j === steht) return;
    steht = j;
    mehr.schreibe(
      a.zustand === 'fertig' && e
        ? [
            { text: e.satz || a.was, px: 54, dick: 500, farbe: '#fff6ea', zeilen: 3 },
            {
              text: T(e.geprueft ? 'geprüft' : 'noch nicht geprüft'),
              px: 48,
              dick: 600,
              farbe: e.geprueft ? HELL.fertig : HELL.braucht,
              luft: 12,
            },
            { text: e.offen ? T('Offen: {0}', e.offen) : '', px: 46, dick: 400, farbe: '#d9d5e6', zeilen: 2, luft: 4 },
          ]
        : [
            { text: a.was, px: 54, dick: 500, farbe: '#fff6ea', zeilen: 2 },
            ...(a.zustand === 'geplant' && !a.auftrag
              ? [{ text: T('Trigger halten: Claude soll anfangen'), px: 48, dick: 600, farbe: '#ffc587', luft: 12 }]
              : a.auftrag
                ? [
                    {
                      text: T(
                        a.auftrag === 'gelesen' ? 'Claude hat den Auftrag' : hoert ? 'Auftrag ist unterwegs' : 'Auftrag wartet auf eine KI',
                      ),
                      px: 48,
                      dick: 600,
                      farbe: HELL.arbeitet,
                      luft: 12,
                    },
                  ]
                : []),
            ...a.schritte
              .slice(0, 7)
              .map((s, i) => ({
                text: (s.fertig ? '●  ' : '○  ') + s.was,
                px: 46,
                dick: 400,
                farbe: s.fertig ? HELL[a.zustand] : '#a9a4bd',
                luft: i ? 0 : 14,
                links: true,
              })),
          ],
    );
  };
  const treffer = (h, i) => {
    const d = D[i];
    if (!d.a || d.da < 0.5) return null;
    _a.subVectors(d.ort, h.ort);
    if (h.seite !== 'maus' && _a.length() < 0.24) return 0.02;
    const t = _a.dot(h.richt);
    return t > 0.1 && t < 9 && _a.addScaledVector(h.richt, -t).length() < 0.15 + t * 0.012 ? t : null;
  };
  const api = {
    D,
    wolke,
    schilder,
    mehr,
    get nah() {
      return nah;
    },
    get zeigt() {
      return letzter;
    },
    get liegt() {
      return D.filter((d) => d.a && !d.geht).map((d) => d.a);
    },
    mitte,
    runde: null,
    zeichen: null,
    nimm(l, h = false) {
      liste = l;
      hoert = h;
    },
    lasse() {
      nah = -1;
    },
    lege(p, blick) {
      mitte.copy(p);
      blickR.copy(blick).setY(0).normalize();
    }, // where it stands and which way one looks at it
    bediene(h) {
      if (still) return null;
      if (halten.h === h) {
        const d = D[halten.i];
        if (h.druck && h.da && !h.ende && d.a?.zustand === 'geplant' && !d.a.auftrag) {
          if (halten.t < 1) return { weit: 0, puls: [0.06 + 0.22 * halten.t, 12] };
          const a = d.a;
          halten.h = null;
          a.auftrag = 'offen';
          for (const j of [62, 69, 76]) klang?.ton?.(j, 0.11, 0, (j - 62) * 0.012);
          fetch('./runde/los', {
            method: 'POST',
            body: JSON.stringify({ aufgabe: a.id.replace(/^aufgabe-/, ''), titel: a.titel, satz: a.was, ort: a.ort }),
          }).catch(() => {
            a.auftrag = null;
          });
          return { weit: 0, puls: [0.8, 80] };
        }
        if (halten.war && halten.t < 0.4) nah = -1;
        halten.h = null;
        return { weit: 0 };
      }
      const start = h.start && !(h.hand && redeUhr > 0);
      /* a bare hand that moves while the visitor talks opens and closes nothing */ let i = -1,
        weit = 1e9;
      for (let j = 0; j < VIEL; j++) {
        const t = treffer(h, j);
        if (t !== null && t < weit) {
          weit = t;
          i = j;
        }
      }
      if (i < 0) {
        if (start && nah >= 0 && !imPortal) {
          nah = -1;
          klang?.tipp?.();
          return { weit: 0 };
        }
        return null;
      }
      const neu = letzter !== i;
      ueber = i;
      if (neu) klang?.tipp?.();
      if (start) {
        const g = D[i].a.zustand === 'geplant' && !D[i].a.auftrag;
        if (g) {
          halten.h = h;
          halten.i = i;
          halten.t = 0;
          halten.war = nah === i;
          nah = i;
        } else nah = nah === i ? -1 : i;
        klang?.waehlt?.();
      }
      return { weit, puls: start ? [0.5, 30] : neu ? [0.12, 10] : null };
    },
    // With places: at a place lies what belongs there, in the middle of the lake what belongs nowhere, on the way nothing. Without them the bench stands beside the entrance.
    bild(dt, gast, blick, { drin, still: st, orte = null, fort = false, portal = null, redet = false }) {
      redeUhr = redet ? 1.2 : redeUhr - dt;
      if (halten.h) {
        halten.t = Math.min(1, halten.t + dt);
        const d = D[halten.i];
        if (d.a && halten.t > 0.15) api.zeichen?.ring('los', d.ort, 0.16, '#ffc587', { voll: halten.t, hell: 2.8 });
      }
      // with a portal a picture or a page opens in there, out of the thing itself; the thing then stays where it is, and goes to rest when the portal closes
      const e_ = nah >= 0 ? D[nah].a?.ergebnis : null,
        durch = portal && (e_?.adresse || e_?.bild) ? D[nah].a.id : null;
      if (durch && durch !== imPortal) {
        imPortal = durch;
        gingAuf = false;
        if (!(D[nah].a.runde && api.runde?.oeffne(D[nah].a, D[nah].ort)))
          portal.zeige({
            ...(e_.adresse ? { adresse: e_.adresse } : { bild: './werkstatt/bild/' + e_.bild }),
            titel: D[nah].a.titel + (e_.geprueft ? '' : ' · ' + T('noch nicht geprüft')),
            von: D[nah].ort,
          });
      } else if (imPortal && !durch) {
        if (gingAuf && nah < 0) portal?.schliesse();
        imPortal = null;
      } else if (imPortal) {
        if (portal.offen.length) gingAuf = true;
        else if (gingAuf) {
          nah = -1;
          imPortal = null;
        }
      }
      still = st;
      const ort = orte?.hier ?? null,
        platz = orte?.platz(ort);
      const zurueck = still || !!portal?.offen.length; // something else stands open before the visitor: the bench steps back and says nothing
      if (platz && !fort && Math.hypot(gast.x - platz.mitte.x, gast.z - platz.mitte.z) < 9) {
        if (dort !== ort || Number.isNaN(mitte.x)) {
          dort = ort;
          for (const d of D)
            if (d.a) {
              d.a = null;
              d.da = 0;
            }
          api.lege(
            _a
              .copy(platz.mitte)
              .addScaledVector(platz.blick, 2.1)
              .setY(Math.max(1.0, gast.y - 0.45)),
            platz.blick,
          );
        }
      } else if (platz) fort = true;
      else if (Number.isNaN(mitte.x)) {
        if (!drin) return;
        const w = Math.atan2(blick.x, blick.z) + 1.0;
        _b.set(Math.sin(w), 0, Math.cos(w));
        _a.copy(gast)
          .addScaledVector(_b, 2.1)
          .setY(Math.max(1.05, gast.y - 0.45));
        api.lege(_a, _b);
      }
      if (warNah >= 0 && nah !== warNah && D[warNah].a?.zustand === 'fertig') {
        gesehen.set(kennt(D[warNah].a), Date.now());
        try {
          localStorage.setItem('vibeworldvr.gesehen', JSON.stringify([...gesehen].slice(-60)));
        } catch {}
      }
      warNah = nah;
      const hier = fort
        ? []
        : (!orte ? liste : liste.filter((a) => (ort === null ? !orte.orte.some((o) => o.id === a.ort) : a.ort === ort))).filter(
            (a) => !versunken(a),
          );
      for (const d of D)
        if (d.a) {
          const a = hier.find((x) => x.id === d.a.id);
          if (a) d.a = a;
          else {
            d.geht = true;
          }
        }
      for (const a of hier)
        if (!D.some((d) => d.a?.id === a.id)) {
          const d = D.find((d) => !d.a);
          if (!d) break;
          Object.assign(d, {
            a,
            geht: false,
            da: 0,
            nah: 0,
            heran: 0,
            fertig: 0,
            zahl: a.schritte.length,
            zu: 0,
            wort: null,
            frisch: true,
          });
          d.ton.set(TON[a.zustand]);
        }
      const da = D.map((d, i) => (d.a && !d.geht ? i : -1))
          .filter((i) => i >= 0)
          .sort((a, b) => (D[a].a.id < D[b].a.id ? -1 : 1)),
        m = da.length;
      _b.set(blickR.z, 0, -blickR.x); // a fixed order, so that a thing keeps its place
      if (nah >= 0 && (!D[nah].a || D[nah].geht || D[nah].ort.distanceTo(gast) > 5 || still)) nah = -1;
      const zeigt = nah >= 0 ? nah : ueber;
      let etwas = false;
      D.forEach((d, i) => {
        const s = schilder[i],
          F = u.farbe.value[i];
        if (!d.a) {
          F.w = 0;
          s.m.visible = false;
          return;
        }
        etwas = true;
        d.da = zu(d.da, d.geht ? 0 : 1, dt, 1.6);
        if (d.geht && d.da < 0.02) {
          d.a = null;
          d.geht = false;
          F.w = 0;
          s.m.visible = false;
          if (nah === i) nah = -1;
          return;
        }
        const k = da.indexOf(i);
        if (k >= 0) {
          const q = k - (m - 1) / 2,
            reihe = m > 5 ? k % 2 : 0;
          d.soll
            .copy(mitte)
            .addScaledVector(_b, -q * (m > 5 ? 0.36 : 0.56))
            .addScaledVector(blickR, -0.05 * q * q);
          d.soll.y += (reihe ? 0.42 : 0) + 0.02 * Math.sin(geteilt.zeit.value * 0.7 + i * 1.9);
        }
        d.heran = zu(d.heran, nah === i && !imPortal ? 1 : 0, dt, 4);
        _a.copy(d.soll);
        if (d.heran < 0.01) d.vorDa = false;
        if (d.heran > 0.001) {
          const w = weich(klemm(d.heran)),
            v = (d.vor ??= new V());
          if (nah === i && (d.heran < 0.1 || !d.vorDa)) {
            d.vorDa = true;
            v.copy(blick).setY(0).normalize().multiplyScalar(1.15).add(gast);
            v.y = gast.y + 0.02;
          }
          _a.lerp(v, w);
        }
        if (d.frisch) {
          d.ort.copy(_a);
          d.frisch = false;
        }
        d.ort.lerp(_a, 1 - Math.exp(-dt * 9));
        d.nah = zu(d.nah, zeigt === i ? 1 : 0, dt, 8);
        const fertig = d.a.schritte.filter((x) => x.fertig).length;
        if (fertig > Math.round(d.fertig) && d.da > 0.9 && !d.klang) {
          d.klang = true;
          klang?.ton?.(69 + fertig * 2, 0.05);
        }
        if (Math.abs(d.fertig - fertig) < 0.02) d.klang = false;
        d.fertig = zu(d.fertig, fertig, dt, 1.4);
        if (Math.abs(d.fertig - fertig) < 0.004) d.fertig = fertig;
        d.zahl = d.a.zustand === 'geplant' ? -1 : d.a.schritte.length;
        d.zu = klemm(d.zu + dt * (d.a.zustand === 'fertig' ? 0.7 : -0.7));
        d.ton.lerp(farbe.set(TON[d.a.zustand]), 1 - Math.exp(-dt * 2));
        d.hell = zu(d.hell ?? 1, zurueck ? 0.22 : 1, dt, 4);
        const puls = d.a.dran ? 1.7 : d.a.zustand === 'braucht' ? 0.8 + 0.35 * Math.sin(geteilt.zeit.value * 2.6) : 1;
        F.set(
          d.ton.r,
          d.ton.g,
          d.ton.b,
          d.da *
            puls *
            d.hell *
            (1 - 0.75 * d.heran * (schau.mitBild && bildVon === d.a.ergebnis?.bild ? 1 : 0)) *
            (nah >= 0 && nah !== i ? 0.45 : 1),
        );
        u.ort.value[i].set(d.ort.x, d.ort.y, d.ort.z, 0.135 * (0.4 + 0.6 * d.da));
        u.lage.value[i].set(d.zahl, d.fertig, weich(d.zu), d.nah);
        beschrifte(i);
        const l = d.ort.distanceTo(gast);
        s.u.da.value = zu(
          s.u.da.value,
          d.da * (zurueck ? 0 : nah >= 0 && nah !== i ? 0.2 : klemm((5 - l) / 1.5)) * (d.heran > 0.3 ? 0 : 1),
          dt,
          8,
        );
        s.u.hell.value = d.nah;
        s.m.visible = s.u.da.value > 0.01;
        if (s.m.visible) {
          s.m.position.copy(d.ort);
          s.m.position.y -= 0.135 * 1.25 + 0.085;
          s.m.scale.setScalar(klemm(l / 1.9, 0.75, 1.6));
          s.m.lookAt(gast);
        }
      });
      // what it is, told beside the thing; brought near, with its picture above
      const d = zeigt >= 0 ? D[zeigt] : null;
      if (d?.a) erzaehle(d.a);
      const holt = nah >= 0 && !imPortal ? D[nah] : null,
        b = holt?.a?.ergebnis?.bild ?? null;
      if (b && b !== bildVon) {
        bildVon = b;
        schau.male(null, b);
      }
      const sicht = b && schau.mitBild ? weich(klemm(holt.heran * 1.6 - 0.6)) : 0;
      schau.b.da.value = zu(schau.b.da.value, sicht, dt, 9);
      schau.b.auf.value = schau.b.da.value;
      schau.p.visible = schau.b.da.value > 0.01 && !!schau.b.bild.value;
      if (schau.p.visible && holt) {
        schau.p.position.copy(holt.ort);
        schau.p.position.y += 0.16;
        schau.p.lookAt(gast);
        schau.p.scale.set(0.31 * 1.6, 0.31, 1);
      }
      const an = d && !zurueck ? (nah >= 0 && !imPortal ? klemm(d.heran * 2 - 1) : d.nah) : 0;
      mehr.u.da.value = zu(mehr.u.da.value, an, dt, an ? 7 : 12);
      mehr.u.hell.value = nah >= 0 ? 1 : 0.2;
      mehr.m.visible = mehr.u.da.value > 0.01;
      if (mehr.m.visible && d) {
        mehr.m.position.copy(d.ort);
        const l = klemm(d.ort.distanceTo(gast) / 1.5, 0.62, 1.6);
        if (nah >= 0 && !imPortal) mehr.m.position.y -= (b ? 0.17 : 0.16) + 0.25 * l;
        else mehr.m.position.y += 0.2 + (mehr.hoehe - 0.25) * l;
        mehr.m.scale.setScalar(l);
        mehr.m.lookAt(gast);
      }
      schleier.zeige(nah >= 0 && !imPortal ? mehr.u.da.value * 0.85 : 0);
      if (schleier.m.visible) {
        schleier.m.position.copy(mehr.m.position).addScaledVector(_b.subVectors(mehr.m.position, gast).normalize(), 0.15);
        schleier.m.position.y += 0.04;
        schleier.m.lookAt(gast);
      }
      letzter = ueber;
      ueber = -1;
      wolke.visible = etwas;
      if (spiegel) spiegel.visible = etwas;
    },
    raus() {
      schau.b.bild.value?.dispose();
    },
  };
  return api;
}
