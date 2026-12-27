// The two stages of the room. Konzept: the thoughts as a map that grows. Entwickeln: the parts of the app as places, with the work that goes on there.
// Both are the same thing at two ages: a theme of the map carries the id of the place it becomes. So nothing is swapped when the stage changes: the themes fly to where their places stand.
// karte: an(true|false), werdeOrte(id => Vector3 | null) returns a promise · orte: an(true|false), platz(id) => { mitte, blick, licht }. karte.hin() / heim(): The visitor is flown to the view over the map and back.
// ortVon(theme) => id of the place it belongs to: a theme that came up later can belong to a place that was there before.
export const STUFEN = ['konzept', 'entwickeln'];
export function baueStufen({ karte = null, orte = null, klang = null, ortVon = (id) => id } = {}) {
  let stufe = null,
    lauf = 0,
    wunsch = null,
    seit = 0;
  const warte = (ms) => new Promise((r) => setTimeout(r, ms));
  const ziel = (thema) => {
    const id = ortVon(thema);
    if (!orte?.orte?.some((o) => o.id === id)) return null;
    const p = orte.platz(id);
    return p.licht ?? p.mitte;
  }; // where a theme flies to: the middle of the shape that will stand there
  const zeige = async (s, sofort) => {
    const ich = ++lauf;
    stufe = s;
    if (sofort) {
      karte?.an(s === 'konzept');
      orte?.an?.(s !== 'konzept');
      return;
    }
    klang?.ton?.(s === 'konzept' ? 76 : 64, 0.09);
    klang?.ton?.(s === 'konzept' ? 83 : 71, 0.07, 0, 0.14);
    if (s === 'konzept') {
      orte?.an?.(false);
      karte?.an(true);
      karte?.hin?.();
      return;
    } // and he is carried to where the whole map can be seen
    karte?.heim?.(); // and he goes back to where he came from, while the themes are on their way
    await Promise.race([Promise.resolve(karte?.werdeOrte?.(ziel)).catch((e) => console.error('Stufe', e)), warte(5000)]); // whatever the map does, after five seconds the places stand there
    if (ich !== lauf) return;
    karte?.an(false);
    orte?.an?.(true);
  };
  return {
    get stufe() {
      return karte ? (stufe ?? 'entwickeln') : 'entwickeln';
    },
    get moeglich() {
      return !!karte;
    },
    nimm(s) {
      if (!karte || !STUFEN.includes(s)) return;
      if (wunsch) {
        if (s === wunsch) wunsch = null;
        else if (performance.now() - seit < 4000) return;
        else wunsch = null;
      }
      if (s !== stufe) zeige(s, stufe === null);
    }, // what the server says; right after a choice in here its older word does not count
    setze(s) {
      if (!karte || !STUFEN.includes(s) || s === stufe) return;
      wunsch = s;
      seit = performance.now();
      zeige(s, false);
      fetch('./werkstatt/stufe', { method: 'POST', body: JSON.stringify({ stufe: s }) }).catch(() => {});
    },
  };
}
