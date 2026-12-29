// How large is this hand? The measures in hand.js were set for an average hand; here they are fitted to the one that is there. Pure functions, runs in the browser and in Node.
// Only bones that keep their length are measured: across the knuckles and from the wrist to the knuckle of the middle finger. The span of the metacarpal joints does not serve, it changes by a tenth between open hand and pinch.
// 1 = the hand model of the headset itself (WebXR generic-hand and the poses of iwer: 61 mm across, 94 mm along).
export const NORM = { quer: 0.0612, lang: 0.0937 };
export const GRENZEN = { klein: 0.85, gross: 1.3 }; // the fingertips of a small hand are not tracked more finely, so the measures shrink less than they grow
// what belongs to the hand itself. How fast it moves and how long something takes stays the same for everybody
export const MIT_HAND = ['zu', 'zuMitBrille', 'auf', 'aufSicher', 'handteller'];
const weit = (m, a, b) => Math.hypot(m[a] - m[b], m[a + 1] - m[b + 1], m[a + 2] - m[b + 2]);
// m = the matrices of all joints one after the other, nr = name -> number (as in hand.js). null = these cannot be the bones of a hand
export function miss(m, nr) {
  const i = (n) => nr.get(n) * 16 + 12,
    quer = weit(m, i('index-finger-phalanx-proximal'), i('pinky-finger-phalanx-proximal')),
    lang = weit(m, i('wrist'), i('middle-finger-phalanx-proximal'));
  const s = (quer / NORM.quer + lang / NORM.lang) / 2;
  return s > 0.55 && s < 1.7 ? s : null;
}
// follows slowly, and not at all while something is held: a measure that moves during a pinch would let go by itself
export function folge(alt, gemessen, dt, haelt) {
  if (gemessen === null || haelt) return alt;
  return alt + (Math.max(GRENZEN.klein, Math.min(GRENZEN.gross, gemessen)) - alt) * (1 - Math.exp(-dt * 2));
}
