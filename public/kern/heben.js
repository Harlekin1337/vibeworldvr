// Raising the wrist opens the ear: he looks at the watch and simply speaks, and lowering the arm ends the sentence. The spark "Sprechen" stays as the second way.
// Only while the watch is really being looked at, once for every time the arm comes up, and never while the other hand is on its way to a spark: a short look for the pause or the rooms must not send anything.
export const WARTET = 0.35; // seconds the watch stands open before the ear opens, on top of the quarter of a second it takes to open
export function baueHeben({ ohr, meldet = () => {} }) {
  let seit = 0,
    verbraucht = false,
    meins = false;
  return {
    get hoert() {
      return meins;
    },
    // offen: the watch is open; nah: the other hand is at the watch or points at one of its sparks; darf: there is somebody here to talk to and nothing else is going on
    bild(dt, { offen, nah, darf }) {
      if (meins && !ohr.hoert) meins = false;
      if (!offen) {
        if (meins) {
          meins = false;
          ohr.fertig();
        }
        seit = 0;
        verbraucht = false;
        return;
      }
      if (meins) {
        if (!darf || (nah && !ohr.gehoert)) {
          meins = false;
          ohr.still();
        }
        return;
      }
      if (nah) verbraucht = true;
      if (verbraucht) return;
      if (!darf) {
        seit = 0;
        return;
      }
      if ((seit += dt) < WARTET) return;
      verbraucht = true;
      meins = true;
      ohr.sprich({ leise: true });
      meldet();
    },
    aus() {
      if (meins) {
        meins = false;
        ohr.still();
      }
      verbraucht = true;
    },
  };
}
