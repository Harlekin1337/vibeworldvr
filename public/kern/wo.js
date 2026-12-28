// Where is the visitor, and what has he before him? Told to the little server on his own PC, which keeps it in gast.json, so that Claude can talk about what he sees. Nothing of it leaves the PC by itself.
// The headset only knows where the head points, not the eyes: `sieht` is what stands in the middle of his view for at least a second.
import { THREE } from '../vendor/iwsdk.js';
const _a = new THREE.Vector3(),
  mitte = (gast, blick, p) => _a.subVectors(p, gast).normalize().dot(blick);
export function baueWo() {
  let warte = 0,
    schaut = null,
    seit = 0,
    gesagt = '',
    gesagtUm = 0;
  return {
    get gesagt() {
      return gesagt;
    },
    // things = [[name, place, how near the middle (cosine)]], the nearest to hand first
    bild(dt, gast, blick, { ort, reist, stufe, offen, wartet, dinge }) {
      if ((warte -= dt) > 0) return;
      const t = 0.25 - warte;
      warte = 0.25;
      const jetzt = dinge.find(([, p, nah]) => p && mitte(gast, blick, p) > nah)?.[0] ?? null;
      if (jetzt === schaut) seit += t;
      else {
        schaut = jetzt;
        seit = 0;
      }
      const ruhe = (performance.now() - gesagtUm) / 1000 /* by the clock, not by pictures: with the headset off there are hardly any */,
        alt = gesagt ? JSON.parse(gesagt).sieht : null,
        d = { ort: ort ? { id: ort.id, name: ort.name } : null, reist, stufe, sieht: seit > 1 ? schaut : alt, offen, wartet },
        j = JSON.stringify(d);
      if (ruhe < 1 || (j === gesagt && ruhe < 60)) return;
      gesagt = j;
      gesagtUm = performance.now();
      fetch('./werkstatt/wo', { method: 'POST', body: j }).catch(() => {});
    },
  };
}
