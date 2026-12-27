// The ground as the core knows it: walking, flying, landing and falling things ask here. Each environment sets its own.
let hoch = () => -3,
  steg = () => -99;
export function setzeGelaende({ hoehe, steg: s }) {
  hoch = hoehe ?? (() => -3);
  steg = s ?? (() => -99);
}
export const hoehe = (x, z) => hoch(x, z),
  stegHoehe = (x, z) => steg(x, z);
// what carries feet: ground, a jetty, or water, which bears the visitor like glass
export const boden = (x, z) => Math.max(steg(x, z), hoch(x, z), 0);
