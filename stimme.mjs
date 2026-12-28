// The voice of the room: reads the answers aloud, on this computer, without any service on the net. The voice itself is not part of the program; it lies in the folder `stimme/` (docs/voice.md).
//   stimme/node_modules/sherpa-onnx-node ...     the program that speaks (Apache-2.0)
//   stimme/modell/*.onnx, voice.bin, tts.json    Supertonic 3 (model: OpenRAIL-M)
// Without that folder everything else works as before and the room uses the voices of the browser.
// The model runs in a process of its own: it takes a few hundred megabytes, starts with the first sentence and leaves again after ten quiet minutes, and if it ever breaks the server does not notice.
import fs from 'node:fs';
import { join } from 'node:path';
import { fork } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { nimm } from './tuer.mjs';
export const STIMMEN = { orb: 4, rabe: 8, loewe: 6, galaxie: 2, schwarm: 0 },
  SPRACHEN = ['de', 'en', 'es', 'fr', 'it', 'nl', 'pl', 'pt'],
  LANG = 400;
const RUHE = 600000,
  GEDULD = 20000;
const M = {
  durationPredictor: 'duration_predictor.int8.onnx',
  textEncoder: 'text_encoder.int8.onnx',
  vectorEstimator: 'vector_estimator.int8.onnx',
  vocoder: 'vocoder.int8.onnx',
  ttsJson: 'tts.json',
  unicodeIndexer: 'unicode_indexer.bin',
  voiceStyle: 'voice.bin',
};
export const vorhanden = (hier) =>
  fs.existsSync(join(hier, 'stimme', 'node_modules', 'sherpa-onnx-node', 'package.json')) &&
  Object.values(M).every((f) => fs.existsSync(join(hier, 'stimme', 'modell', f)));
// what is written in the air is not always what one says
export const sprechbar = (t) =>
  String(t ?? '')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[*_#`„“”"«»<>[\]{}|\\]/g, ' ')
    .replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202e]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, LANG);
export function wav(proben, rate) {
  const b = Buffer.alloc(44 + proben.length * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + proben.length * 2, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(proben.length * 2, 40);
  for (let i = 0; i < proben.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, proben[i])) * 32767), 44 + i * 2);
  return b;
}

export function stimme(hier) {
  let kind = null,
    nr = 0,
    uhr = null;
  const offen = new Map();
  const zu = () => {
      const k = kind;
      kind = null;
      k?.kill();
    },
    alleWeg = () => {
      for (const f of offen.values()) f(null);
      offen.clear();
    };
  const wecke = () => {
    if (kind) return kind;
    const k = (kind = fork(join(hier, 'stimme.mjs'), ['spricht'], {
      cwd: hier,
      serialization: 'advanced',
      windowsHide: true,
      stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
    }));
    k.on('message', (m) => {
      offen.get(m.nr)?.(m.wav ? Buffer.from(m.wav) : null);
      offen.delete(m.nr);
    });
    k.on('error', () => {});
    k.on('exit', () => {
      if (kind === k) {
        kind = null;
        alleWeg();
      }
    });
    return k;
  };
  const sprich = (text, sid, lang) =>
    new Promise((f) => {
      const n = ++nr,
        spaet = setTimeout(() => {
          offen.delete(n);
          f(null);
        }, GEDULD);
      offen.set(n, (w) => {
        clearTimeout(spaet);
        f(w);
      });
      clearTimeout(uhr);
      uhr = setTimeout(zu, RUHE);
      uhr.unref();
      try {
        wecke().send({ nr: n, text, sid, lang });
      } catch {
        offen.delete(n);
        clearTimeout(spaet);
        f(null);
      }
    });
  process.on('exit', () => kind?.kill());
  return (weg, q, r) => {
    if (weg !== '/stimme') return false;
    const sage = (c, x) => {
      r.writeHead(c, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      r.end(JSON.stringify(x));
    };
    if (q.method === 'GET') {
      sage(200, { da: vorhanden(hier) });
      return true;
    }
    if (q.method !== 'POST') {
      sage(405, {});
      return true;
    }
    nimm(q, r, 8192, async (v) => {
      const text = sprechbar(typeof v.text === 'string' ? v.text : '');
      if (!text) return sage(400, {});
      if (!vorhanden(hier)) return sage(404, {});
      if (offen.size > 12) return sage(429, {}); // the first sentence of an answer should not wait for a queue of others
      const w = await sprich(
        text,
        Object.hasOwn(STIMMEN, v.shape ?? '') ? STIMMEN[v.shape] : STIMMEN.orb,
        SPRACHEN.includes(v.lang) ? v.lang : 'de',
      );
      if (r.destroyed) return;
      if (!w) return sage(503, {});
      r.writeHead(200, { 'content-type': 'audio/wav', 'cache-control': 'no-store', 'content-length': w.length });
      r.end(w);
    });
    return true;
  };
}

if (process.argv[2] === 'spricht' && process.send && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const O = join(import.meta.dirname, 'stimme'),
    s = createRequire(join(O, 'x.js'))('sherpa-onnx-node'),
    modell = Object.fromEntries(Object.entries(M).map(([k, f]) => [k, join(O, 'modell', f)]));
  const tts = new s.OfflineTts({ model: { supertonic: modell, numThreads: 2, provider: 'cpu', debug: false }, maxNumSentences: 1 });
  process.on('disconnect', () => process.exit(0));
  process.on('message', ({ nr, text, sid, lang }) => {
    let w = null;
    try {
      const a = tts.generate({
        text,
        enableExternalBuffer: false,
        generationConfig: new s.GenerationConfig({ sid, speed: 1, numSteps: 5, extra: { lang } }),
      });
      w = wav(a.samples, a.sampleRate);
    } catch (e) {
      console.error('Stimme', e.message);
    }
    process.send({ nr, wav: w });
  });
}
