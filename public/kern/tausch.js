// Live updates inside the running room. The headset session, the coupled voice, the music, the visitor's place and all created things stay; only the parts whose code is new are built again,
// unseen beside the old ones. Their programs are translated in the background, then old and new change places between two pictures. If anything goes wrong, the old state is back at once.
import { THREE } from '../vendor/iwsdk.js';
export class Spaeter extends Error {} // this update cannot come live: it waits for the next opening of the room

// The list of parts. `erbe` = the list of the running room; a part is kept when its builder and everything it was built from are the same.
export function baueWerk(szene, erbe = null) {
  const teile = new Map(),
    neu = [];
  const buehne = (t) =>
    new Proxy(szene, {
      get(s, k) {
        if (k === 'add')
          return (...o) => {
            for (const x of o) {
              t.dinge.add(x);
              if (t.da) s.add(x);
            }
            return s;
          };
        if (k === 'remove')
          return (...o) => {
            for (const x of o) {
              t.dinge.delete(x);
              if (t.da) s.remove(x);
            }
            return s;
          };
        if (!t.da && t.werte.has(k)) return t.werte.get(k);
        const v = s[k];
        return typeof v === 'function' ? v.bind(s) : v;
      },
      set(s, k, v) {
        t.werte.set(k, v);
        if (t.da) s[k] = v;
        return true;
      },
    });
  return {
    teile,
    neu,
    szene,
    // fest = holds what must never break off (sound, hands, the visitor's place): always kept, and new code for it waits for the next opening
    async teil(name, bauer, aus, mach, { fest = false, rufe = null } = {}) {
      const alt = erbe?.teile.get(name);
      if (alt && fest && alt.bauer !== bauer) throw new Spaeter(name);
      if (alt && (fest || (alt.bauer === bauer && alt.aus.length === aus.length && alt.aus.every((x, i) => x === aus[i])))) {
        teile.set(name, alt);
        if (rufe) (this.rufe ??= []).push([alt, rufe]);
        return alt.wert;
      }
      const t = { name, bauer, aus, rufe, dinge: new Set(), werte: new Map(), da: !erbe, wert: null };
      const wert = mach(buehne(t), rufe);
      t.wert = wert?.then ? await wert : wert;
      if (erbe) await new Promise((r) => setTimeout(r));
      teile.set(name, t);
      neu.push(t);
      return t.wert;
    },
    ist: (name) => neu.some((t) => t.name === name),
  };
}
const zeige = (t, szene) => {
    t.da = true;
    for (const x of t.dinge) szene.add(x);
    for (const [k, v] of t.werte) szene[k] = v;
  },
  verstecke = (t, szene) => {
    for (const x of t.dinge) szene.remove(x);
    t.da = false;
  };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// what a removed part held on the card; pictures only where it is sure that nobody else uses them (painted ones), the others are left to the browser
function raeume(teile, szene) {
  const lebt = new Set();
  const sammle = (o, f) =>
    o.traverse((x) => {
      if (x.geometry) f(x.geometry);
      for (const m of [x.material].flat())
        if (m) {
          f(m);
          for (const v of [...Object.values(m), ...Object.values(m.uniforms ?? {}).map((u) => u?.value)]) if (v?.isTexture) f(v);
        }
    });
  sammle(szene, (x) => lebt.add(x));
  for (const t of teile) {
    try {
      t.wert?.raus?.();
    } catch (e) {
      console.error('raus', t.name, e);
    }
    for (const o of t.dinge)
      if (!o.parent)
        sammle(o, (x) => {
          if (lebt.has(x) || (x.isTexture && !x.isCanvasTexture && !x.isDataTexture)) return;
          x.dispose();
        });
    t.dinge.clear();
  }
}

let laeuft = null,
  nochmal = null;
// raum = the running room, stand = { raum: address of the new code, fassung, neues }
export function tausche(raum, stand) {
  if (laeuft) {
    nochmal = stand;
    return laeuft;
  }
  laeuft = einmal(raum, stand).finally(() => {
    laeuft = null;
    if (nochmal) {
      const s = nochmal;
      nochmal = null;
      tausche(raum, s);
    }
  });
  return laeuft;
}

async function einmal(raum, stand) {
  const maler = raum.welt.renderer,
    kamera = raum.welt.camera,
    szene = raum.welt.scene,
    gl = maler.getContext(),
    alt = raum.werk,
    t0 = performance.now(),
    zeiten = {},
    uhr = (n) => {
      zeiten[n] = Math.round(performance.now() - t0);
    };
  const berichte = (was, mehr = {}) => {
    raum.tausch = { was, fassung: stand.fassung, ...mehr };
    fetch('./leistung', { method: 'POST', body: JSON.stringify({ tausch: was, fassung: stand.fassung, zeiten, ...mehr }) }).catch(() => {});
    return raum.tausch;
  };
  // work that belongs inside a picture: only there the card stands ready the way the headset needs it
  const imBild = (f) =>
    new Promise((ja, nein) => {
      const vor = raum.schritt;
      raum.schritt = function (dt) {
        raum.schritt = vor;
        const r = vor.call(raum, dt);
        try {
          ja(f());
        } catch (e) {
          nein(e);
        }
        return r;
      };
    });
  let plan = null;
  const probe = new THREE.Scene(),
    buehne = (f) => {
      const o = plan.werk.neu.flatMap((t) => [...t.dinge]);
      probe.add(...o);
      const sicht = o.map((x) => x.visible);
      try {
        return f(o);
      } finally {
        probe.remove(...o);
        o.forEach((x, i) => {
          x.visible = sicht[i];
        });
      }
    };
  try {
    const m = await import(new URL(stand.raum, document.baseURI).href);
    if (m.baueRaum === raum.bauer) return berichte('nichts neu');
    uhr('geladen');
    plan = await m.baueRaum(null, () => {}, raum);
    uhr('gebaut');
    const { werk } = plan,
      namen = werk.neu.map((t) => t.name);
    if (werk.neu.some((t) => t.dinge.size)) {
      const fremd = new Set(maler.info.programs);
      await imBild(() => buehne(() => maler.compile(probe, kamera, szene)));
      uhr('uebersetzung an');
      // the card translates in the background; whoever asks too early would have to wait, and the picture with it
      const frisch = maler.info.programs.filter((p) => !fremd.has(p)),
        par = gl.getExtension('KHR_parallel_shader_compile'),
        ende = performance.now() + 60000;
      for (const p of frisch) {
        while (par && !gl.getProgramParameter(p.program, par.COMPLETION_STATUS_KHR)) {
          if (performance.now() > ende) throw new Error('Übersetzen dauert zu lange');
          await pause(15);
        }
        if (!gl.getProgramParameter(p.program, gl.LINK_STATUS))
          throw new Error(
            'Shader: ' +
              (gl.getProgramInfoLog(p.program) || 'nicht übersetzbar') +
              (gl.getShaderInfoLog(p.vertexShader) || '') +
              (gl.getShaderInfoLog(p.fragmentShader) || ''),
          );
      }
      uhr('uebersetzt');
      zeiten.programme = frisch.length;
      // the large point clouds go to the card one after the other, one per picture, into a picture nobody sees
      const klein = new THREE.WebGLRenderTarget(4, 4),
        male = () =>
          buehne(() => {
            const z = maler.getRenderTarget(),
              x = maler.xr.enabled;
            maler.xr.enabled = false;
            maler.setRenderTarget(klein);
            try {
              maler.render(probe, kamera);
            } finally {
              maler.setRenderTarget(z);
              maler.xr.enabled = x;
            }
          });
      for (const s of plan.waerme?.length ? plan.waerme : [() => {}]) {
        await imBild(() => {
          s();
          male();
        });
        await pause(30);
      }
      plan.warm?.();
      klein.dispose();
      uhr('warm');
    }
    // never in the middle of something: the panel closed, the hands empty, nothing just coming or going
    const frei = () => plan.ruhig(raum);
    while (!frei()) await pause(200);
    // a new being: the old one gathers into the orb first, there the two change places unseen, and the new one unfolds again
    const gestalt = raum.ki.gestalt,
      wandelt = werk.ist('ki') && gestalt !== 'orb';
    if (wandelt) {
      raum.ki.wechsle('orb');
      const ende = performance.now() + 15000;
      do await pause(60);
      while ((raum.ki.gestalt !== 'orb' || raum.ki.wandelt || !frei()) && performance.now() < ende);
    }
    const weg = [...alt.teile.values()].filter((t) => !werk.teile.has(t.name) || werk.teile.get(t.name) !== t),
      vorher = Object.getOwnPropertyDescriptors(raum),
      werte = new Map(),
      rufe = [];
    const zurueck = () => {
      for (const t of werk.neu) verstecke(t, szene);
      for (const [k, v] of werte) szene[k] = v;
      for (const t of weg) zeige(t, szene);
      for (const [o, a] of rufe) Object.assign(o, a);
      for (const k of Object.keys(raum)) if (!(k in vorher)) delete raum[k];
      const { neu, fremd, takt, kaputt, steht, tausch, ...rest } = vorher;
      Object.defineProperties(raum, rest);
      if (wandelt) raum.ki.wechsle(gestalt);
    };
    let fehler = null;
    const vorShader = maler.debug.onShaderError;
    await imBild(() => {
      try {
        for (const t of weg) for (const k of t.werte.keys()) werte.set(k, szene[k]);
        for (const t of werk.neu) for (const k of t.werte.keys()) werte.set(k, szene[k]);
        plan.uebernimm(raum);
        for (const t of weg) verstecke(t, szene);
        for (const t of werk.neu) zeige(t, szene);
        for (const [t, neu] of werk.rufe ?? []) {
          rufe.push([t.rufe, { ...t.rufe }]);
          Object.assign(t.rufe, neu);
        }
        Object.defineProperties(raum, Object.getOwnPropertyDescriptors(plan.api));
        raum.werk = werk;
        raum.bauer = m.baueRaum;
        raum.neu = false;
        // for a while the new state is on probation: the first error brings the old one back, in the same picture
        const schritt = raum.schritt;
        raum.schritt = (dt) => {
          if (fehler) return raum.schritt === vorher.schritt.value ? 0 : vorher.schritt.value.call(raum, dt);
          try {
            schritt.call(raum, dt);
          } catch (e) {
            fehler = e;
            zurueck();
            raum.schritt(dt);
          }
        };
        raum.schritt.echt = schritt;
        maler.debug.onShaderError = (g, p, v, f) => {
          vorShader?.(g, p, v, f);
          fehler ??= new Error('Shader der neuen Fassung');
        };
      } catch (e) {
        fehler = e;
        zurueck();
      }
    });
    uhr('getauscht');
    const bisher = raum.bilder ?? 0;
    for (let i = 0; i < 60 && !fehler; i++) await pause(50);
    maler.debug.onShaderError = vorShader;
    if (fehler) {
      if (raum.werk !== alt) zurueck();
      throw fehler;
    }
    raum.schritt = raum.schritt.echt ?? raum.schritt;
    if (wandelt) raum.ki.wechsle(gestalt);
    raeume(weg, szene);
    for (const f of alt.kehr ?? []) f();
    uhr('fertig');
    if (raum.draht?.lage) raum.draht.lage.fertig = 1;
    /* the ring of light says it, no words fly about */ return berichte('getauscht', { teile: namen });
  } catch (e) {
    if (plan && raum.werk !== plan.werk) raeume(plan.werk.neu, szene);
    if (e instanceof Spaeter || e?.constructor?.name === 'Spaeter') {
      raum.neu = true;
      return berichte('beim nächsten Öffnen', { wegen: e.message });
    }
    console.error('Tausch zurückgenommen:', e);
    raum.neu = false;
    return berichte('zurückgenommen', { fehler: String(e?.message ?? e).slice(0, 600) });
  }
}
