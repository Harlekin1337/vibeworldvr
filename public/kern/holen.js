// It fetches things. When the visitor asks the room to look something up, or Claude goes looking for something (stand/zeig.json { "hole": "<portal>" }), the companion flies out over the lake,
// waits there as a small light, and comes back with a spark in its beak that falls into the open portal. The portal never waits for it: whichever is first is first.
//   baueHolen({ szene, ki, portal, klang }, { melde }) -> { hole(name), heim(), laeuft, phase, bild(dt, um), uebernimm(alt), raus() }
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, wieStoff, mobil } from './luft.js';
import { T } from './sprache.js';
const V = THREE.Vector3,
  klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  weich = (x) => {
    x = klemm(x);
    return x * x * (3 - 2 * x);
  },
  winkel = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const WEIT = 24,
  HOCH = 6,
  SEIT = 0.6,
  GEDULD = 60,
  REDE = 1.2,
  N = 110,
  KOPF = 16,
  KANN = ['rabe', 'orb'];

// the spark it carries: a bright grain with a few small ones around it, and a tail of those that let go
function baueFund(szene) {
  const g = new THREE.BufferGeometry(),
    wo = new Float32Array(N * 3),
    art = new Float32Array(N * 2),
    v = new Float32Array(N * 3),
    alt = new Float32Array(N).fill(9),
    wer = Float32Array.from({ length: N * 3 }, () => Math.random() - 0.5);
  g.setAttribute('position', new THREE.BufferAttribute(wo, 3));
  g.setAttribute('art', new THREE.BufferAttribute(art, 2));
  const s = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    blending: THREE.AdditiveBlending,
    uniforms: { ...geteilt, unten: { value: 0 } },
    vertexShader: `attribute vec2 art; uniform float pix,unten; varying vec3 f; void main(){ vec3 P=position; float h=art.y; if(unten>.5){ P.y=-P.y; h*=.3; } vec4 e=viewMatrix*vec4(P,1.); gl_Position=projectionMatrix*e; float px=art.x*projectionMatrix[1][1]*pix/max(-e.z,.05); gl_PointSize=clamp(px,art.x>.1?7.:2.2,110.); f=vec3(1.,.56,.20)*h*smoothstep(.10,.40,-e.z); if(h<.004) gl_Position=vec4(0.,0.,9.,1.); }`,
    fragmentShader:
      'varying vec3 f; void main(){ vec2 p=gl_PointCoord-.5; float d=dot(p,p); if(d>.25) discard; gl_FragColor=vec4((f*(exp(-d*22.)*.55+exp(-d*120.)*.9)+dot(f,vec3(.4))*vec3(1.,.85,.6)*exp(-d*420.)*1.2)*smoothstep(.25,.12,d),1.); }',
  });
  const p = new THREE.Points(g, s),
    alle = [p];
  p.renderOrder = 6.35;
  if (!mobil) {
    const b = new THREE.Points(g, wieStoff(s, { unten: { value: 1 } }));
    b.material.depthTest = false;
    b.renderOrder = -9.85;
    alle.push(b);
  }
  for (const q of alle) {
    q.frustumCulled = false;
    q.visible = false;
    q.raycast = () => {};
    szene.add(q);
  }
  let da = 0,
    uhr = 0,
    dran = KOPF,
    rest = 0;
  const vor = new V(NaN);
  return {
    get da() {
      return da;
    },
    bild(dt, ort, an) {
      uhr += dt;
      da += ((an ? 1 : 0) - da) * (1 - Math.exp(-dt * (an ? 5 : 14)));
      if (Number.isNaN(vor.x) || !an) vor.copy(ort);
      const lebt = da > 0.01 || alt.some((a, i) => i >= KOPF && a < 1.8);
      for (const q of alle) q.visible = lebt;
      if (!lebt) {
        vor.set(NaN, 0, 0);
        return;
      }
      for (let i = 0; i < KOPF; i++) {
        const a = uhr * (2.2 + 5 * (wer[i * 3] + 0.5)) + i * 2.4,
          r = i ? 0.018 + 0.04 * (wer[i * 3 + 1] + 0.5) : 0;
        wo[i * 3] = ort.x + Math.cos(a) * r;
        wo[i * 3 + 1] = ort.y + Math.sin(a * 1.3 + i) * r;
        wo[i * 3 + 2] = ort.z + Math.sin(a) * r;
        art[i * 2] = i ? 0.024 : 0.6 + 0.05 * Math.sin(uhr * 9);
        art[i * 2 + 1] = da * (i ? 1.1 : 1.9);
      }
      if (an && da > 0.2) {
        rest += dt * 65;
        while (rest > 1) {
          rest--;
          const i = dran;
          dran = dran + 1 < N ? dran + 1 : KOPF;
          const q = Math.random();
          alt[i] = 0;
          for (let k = 0; k < 3; k++) {
            const c = 'xyz'[k];
            wo[i * 3 + k] = vor[c] + (ort[c] - vor[c]) * q + wer[i * 3 + k] * 0.02;
            v[i * 3 + k] = wer[i * 3 + k] * 0.22 + (k === 1 ? -0.05 : 0);
          }
        }
      }
      vor.copy(ort);
      for (let i = KOPF; i < N; i++) {
        alt[i] += dt;
        const l = 1 - alt[i] / (0.9 + 0.9 * (wer[i * 3] + 0.5));
        art[i * 2] = 0.02 + 0.03 * (wer[i * 3 + 1] + 0.5);
        art[i * 2 + 1] = l > 0 ? l * l * 0.9 : 0;
        if (l > 0) for (let k = 0; k < 3; k++) wo[i * 3 + k] += v[i * 3 + k] * dt;
      }
      g.attributes.position.needsUpdate = g.attributes.art.needsUpdate = true;
    },
    raus() {
      for (const q of alle) {
        szene.remove(q);
        q.material.dispose();
      }
      g.dispose();
    },
  };
}

export function baueHolen({ szene, ki, portal, klang }, { melde = () => {} } = {}) {
  const fund = baueFund(szene),
    ziel = new V(),
    platz = new V(),
    spitze = new V(),
    ab = new V(),
    hin = new V(),
    wo = new V(),
    hol = { phase: 'hin', ziel, platz };
  let phase = 'aus',
    t = 0,
    was = null,
    traegt = false,
    wurf = -1,
    suchte = false,
    spricht = 0,
    s = 1,
    blitzt = 0,
    gelandet = false;
  const geh = (p, mehr) => {
      phase = p;
      t = 0;
      melde({ holen: p, ...mehr });
    },
    tor = (id) => portal.plaetze.find((p) => p.id === id && p.ziel),
    sucht = () => tor('zuruf')?.d?.titel === T('Ich sehe nach');
  const aus = (grund) => {
    ki.hol?.(null);
    was = null;
    traegt = false;
    wurf = -1;
    if (phase !== 'aus') geh('aus', { grund });
  };
  // where the beak ends, or the middle of the orb: there it carries what it found
  const traeger = () => {
    const b = ki.gestalt === 'rabe' && ki.W.rabe.k?.schnabel;
    if (b) (b.updateWorldMatrix(true, false), spitze.set(0, -0.02, 0.28).applyMatrix4(b.matrixWorld));
    else spitze.copy(ki.ki.mitte);
    return spitze;
  };
  // it comes down beside the portal, never behind it; without one at the visitor's side as usual
  const landeplatz = (gast, p) => {
    let w,
      a,
      r = 2.45;
    if (p) {
      const m = p.g.position,
        l = Math.max(0.6, Math.hypot(m.x - gast.x, m.z - gast.z));
      w = Math.atan2(m.x - gast.x, m.z - gast.z);
      a = Math.atan((p.halbZiel?.x ?? 0.8) / l) + 0.3;
    } else {
      w = ki.ki.blickrichtung + Math.PI;
      a = 0.38;
    }
    platz.set(gast.x + Math.sin(w + s * a) * r, 0, gast.z + Math.cos(w + s * a) * r);
  };
  const heim = (grund) => {
    hol.phase = 'her';
    gelandet = false;
    geh('her', { grund });
  };
  const api = {
    get phase() {
      return phase;
    },
    get laeuft() {
      return phase !== 'aus';
    },
    get unterwegs() {
      return phase === 'wartet' || phase === 'hin' || (phase === 'her' && !gelandet);
    },
    get traegt() {
      return traegt;
    },
    hol,
    // name = the portal that will bring the answer (its file name without .json); true once it is on its way
    hole(name) {
      if (!name || phase !== 'aus' || !KANN.includes(ki.gestalt) || ki.wandelt) return false;
      was = { id: name, zuruf: name === 'nachsehen', seit: 0, schon: !!tor(name) };
      geh('wartet', { was: name });
      return true;
    },
    heim() {
      if (phase === 'wartet') aus('gerufen');
      else if (phase === 'hin') heim('gerufen');
      return true;
    },
    // um = { gast, blick, rede, hoert, reist, fuehrt } ; right after ki.bild, so that the spark sits in the beak of this very picture
    bild(dt, um) {
      t += dt;
      const { gast } = um,
        jetzt = sucht();
      if (jetzt && !suchte && !um.reist && !um.fuehrt) api.hole('nachsehen');
      suchte = jetzt;
      traeger();
      if (phase !== 'aus' && (um.reist || ki.wandelt || !KANN.includes(ki.gestalt))) aus(um.reist ? 'Reise' : 'Gestalt');
      spricht = um.rede > 0.06 ? spricht + dt : Math.max(0, spricht - dt * 2);
      let p = was && tor(was.id);
      if (was) {
        was.seit += dt;
        if (was.schon && !p) was.schon = false;
        if (was.schon) p = null;
        if (p) was.war = true;
      }
      const fehlt = p?.d?.zustand === 'fehler',
        da = !!p && !fehlt && (p.da || (p.lauf > 0.97 && was.seit > 4));
      if (phase === 'wartet') {
        // never off in the middle of a sentence of its own, but not for ever either
        if (da) return aus('schon da');
        if (spricht > 0 && t < 6 && !was.zuruf) return this.zeig_(dt, gast, um);
        const m = ki.ki.mitte,
          w = um.blick ? Math.atan2(um.blick.x, um.blick.z) : ki.ki.blickrichtung + Math.PI;
        s = winkel(Math.atan2(m.x - gast.x, m.z - gast.z) - w) < 0 ? -1 : 1;
        ziel.set(gast.x + Math.sin(w + s * SEIT) * WEIT, gast.y + HOCH, gast.z + Math.cos(w + s * SEIT) * WEIT);
        hol.phase = 'hin';
        landeplatz(gast, null);
        ki.hol(hol);
        geh('hin');
      } else if (phase === 'hin') {
        if (t > 1.7) {
          if (da) {
            traegt = true;
            heim('gefunden');
          } else if (was.war && !p) {
            was.gab = true;
            heim('geschlossen');
          } else if (fehlt || (was.zuruf && t > 2.5 && !p && !jetzt)) {
            was.leer = true;
            heim('nichts');
          } else if (spricht > REDE || um.hoert > 0.5) heim('Gespräch');
          else if (was.seit > GEDULD) {
            was.leer = true;
            heim('Geduld');
          }
        }
      } else if (phase === 'her') {
        if (da && !was.gab) traegt = true;
        landeplatz(gast, p);
        const m = ki.ki.mitte,
          rabe = ki.gestalt === 'rabe',
          sitzt = rabe ? ki.W.rabe.zustand === 'sitzt' : Math.hypot(m.x - gast.x, m.z - gast.z) < 2.3;
        if (sitzt && !gelandet) {
          gelandet = true;
          ki.hol(null);
          if (was.leer) ki.geste?.('neigt');
        }
        if (was.war && !p && wurf < 0) {
          was.gab = true;
          traegt = false;
        }
        if (traegt && wurf < 0 && p && (gelandet || Math.hypot(m.x - gast.x, m.z - gast.z) < 3.3)) {
          wurf = 0;
          ab.copy(spitze);
        }
        if (gelandet && wurf < 0) {
          if (was.leer || was.gab) aus('fertig');
          else if (was.seit > GEDULD) {
            ki.geste?.('neigt');
            aus('Geduld');
          }
        }
        if (t > 25 && !gelandet) aus('zu lang');
      }
      this.zeig_(dt, gast, um, p);
    },
    zeig_(dt, gast, um, p) {
      if (wurf >= 0) {
        // let go: it falls in a small bow into the opening, and rings run out from where it went in
        wurf += dt / 0.75;
        if (!p) {
          wurf = -1;
          traegt = false;
          if (was) was.gab = true;
        } else {
          hin.set(0, -0.04, 0.03).applyMatrix4(p.g.matrixWorld);
          const q = klemm(wurf);
          wo.lerpVectors(ab, hin, weich(q));
          wo.y += 0.34 * Math.sin(Math.PI * q) * (1 - 0.3 * q);
          fund.bild(dt, wo, q < 1);
          if (q >= 1) {
            wurf = -1;
            traegt = false;
            was.gab = true;
            blitzt = 0.7;
            p.u.tropf.value.set(0, -0.04, 0);
            klang?.tipp?.();
            ki.geste?.('nickt');
            melde({ holen: 'gebracht', sek: +was.seit.toFixed(1) });
          }
          if (blitzt > 0) p.glutZiel = Math.max(p.glutZiel ?? 0, 1);
          return;
        }
      }
      if (blitzt > 0) {
        blitzt -= dt;
        if (p) p.glutZiel = Math.max(p.glutZiel ?? 0, weich(blitzt / 0.7));
      }
      fund.bild(dt, spitze, traegt);
    },
    uebernimm(a) {
      suchte = true;
      a?.laeuft && ki.hol?.(null);
    },
    raus() {
      ki.hol?.(null);
      fund.raus();
    },
  };
  return api;
}
