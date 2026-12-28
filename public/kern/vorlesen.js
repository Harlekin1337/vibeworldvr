// Reads the answers aloud. The sound comes from where the being is, and what it says is measured, so that beak and orb move with the real voice; the music steps back by itself (musik.js follows `rede`).
// The voice is made on this PC (stimme.mjs). Where it is not installed, a voice the browser brings along speaks instead; that one cannot be placed in space.
import { sprache } from './sprache.js';
const klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
// sentence by sentence: the first one is heard while the others are still being made. Very short ones are taken together, a very long one is cut at a comma
export const stuecke = (text, max = 180) => {
  const aus = [];
  let s = '';
  for (const satz of String(text)
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?…:])\s+/)) {
    if (s && (s.length > 40 || (s + ' ' + satz).length > max)) {
      aus.push(s);
      s = satz;
    } else s = s ? s + ' ' + satz : satz;
    while (s.length > max) {
      const k = Math.max(s.lastIndexOf(', ', max) + 1, 0) || s.lastIndexOf(' ', max),
        n = k > 40 ? k : max;
      aus.push(s.slice(0, n).trim());
      s = s.slice(n).trim();
    }
  }
  if (s) aus.push(s);
  return aus;
};
export function baueVorlesen(musik, { gestalt = () => 'orb', ab = fetch } = {}) {
  let da = null,
    gang = 0,
    reihe = [],
    quelle = null,
    ohr = null,
    knoten = null,
    laut = 0,
    spricht = false,
    browser = null;
  const d = new Float32Array(512);
  ab('./stimme')
    .then((r) => r.json())
    .then(
      (j) => {
        da = !!j?.da;
      },
      () => {
        da = false;
      },
    );
  const verbinde = () => {
    const ac = musik.ac;
    if (!ac) return null;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    if (knoten) return knoten;
    const p = ac.createPanner(),
      g = ac.createGain();
    p.panningModel = 'HRTF';
    p.distanceModel = 'inverse';
    p.refDistance = 1.6;
    p.rolloffFactor = 0.7;
    g.gain.value = 1.5;
    ohr = ac.createAnalyser();
    ohr.fftSize = 512;
    g.connect(ohr);
    g.connect(p).connect(ac.destination);
    return (knoten = { ac, g, p });
  };
  const spiele = (puffer, z) =>
    new Promise((f) => {
      const k = verbinde();
      if (!k || z !== gang) return f();
      const q = (quelle = k.ac.createBufferSource());
      q.buffer = puffer;
      q.connect(k.g);
      q.onended = () => {
        if (quelle === q) quelle = null;
        f();
      };
      q.start();
    });
  const hole = async (text, z) => {
    try {
      const r = await ab('./stimme', { method: 'POST', body: JSON.stringify({ text, shape: gestalt(), lang: sprache }) });
      if (!r.ok || z !== gang) return null;
      const k = verbinde();
      return k ? await k.ac.decodeAudioData(await r.arrayBuffer()) : null;
    } catch {
      return null;
    }
  };
  const mitBrowser = (text) => {
    const S = globalThis.speechSynthesis;
    if (!S) return Promise.resolve();
    const v = S.getVoices().filter((v) => v.localService && v.lang.toLowerCase().startsWith(sprache));
    /* only voices on this PC: no text leaves it */ if (!v.length) return Promise.resolve();
    return new Promise((f) => {
      const u = (browser = new SpeechSynthesisUtterance(text));
      u.voice = v[0];
      u.lang = v[0].lang;
      u.onend = u.onerror = () => {
        browser = null;
        f();
      };
      S.speak(u);
    });
  };
  const api = {
    get da() {
      return da;
    },
    get spricht() {
      return spricht;
    },
    get laut() {
      return laut;
    },
    async lies(text) {
      api.halt();
      const z = gang,
        l = stuecke(text);
      if (!l.length) return;
      spricht = true;
      const eigen = da !== false;
      let kommt = eigen ? hole(l[0], z) : null;
      for (let i = 0; i < l.length && z === gang; i++) {
        const p = eigen ? await kommt : null;
        if (z !== gang) return;
        if (eigen && i + 1 < l.length) kommt = hole(l[i + 1], z);
        if (p) await spiele(p, z);
        else await mitBrowser(l[i]);
      }
      if (z === gang) spricht = false;
    },
    halt() {
      gang++;
      spricht = false;
      const q = quelle;
      quelle = null;
      try {
        q?.stop();
      } catch {}
      if (browser) {
        browser = null;
        globalThis.speechSynthesis?.cancel();
      }
    },
    bild(dt, wo) {
      let m = 0;
      if (quelle && ohr) {
        ohr.getFloatTimeDomainData(d);
        for (const x of d) m += x * x;
        m = klemm(Math.sqrt(m / d.length) * 5.5);
      } else if (browser) m = 0.35 + 0.25 * Math.sin(performance.now() * 0.013) * Math.sin(performance.now() * 0.0037);
      laut += (m - laut) * (1 - Math.exp(-dt * (m > laut ? 30 : 12)));
      if (laut < 0.01 && !m) laut = 0;
      if (knoten && wo) {
        const t = knoten.ac.currentTime,
          p = knoten.p;
        p.positionX.setTargetAtTime(wo.x, t, 0.05);
        p.positionY.setTargetAtTime(wo.y, t, 0.05);
        p.positionZ.setTargetAtTime(wo.z, t, 0.05);
      }
    },
    raus() {
      api.halt();
      try {
        knoten?.p.disconnect();
      } catch {}
    },
  };
  return api;
}
