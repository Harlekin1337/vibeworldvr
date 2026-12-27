// The language of the room. The German words in the code are the keys, every other language is one file in `sprachen`, so a new one needs only that file and one line below.
// Chosen in this order: what the visitor picked, what the house says (sprache.txt beside the server), what the browser asks for, English.
// Parts that are never exchanged while the room runs (musik.js, ohr.js, zeiger.js, bewegung.js) must not import this file: they hand out the German words, and whoever shows them translates them.
export const SPRACHEN = {
  de: { name: 'Deutsch', hoert: 'de-DE', lade: () => import('./sprachen/de.js') },
  en: { name: 'English', hoert: 'en-US', lade: () => import('./sprachen/en.js') },
};
const kennt = (x) => {
  const k = String(x ?? '')
    .toLowerCase()
    .split('-')[0];
  return Object.hasOwn(SPRACHEN, k) ? k : null;
};
export const gewaehlt = () => {
  try {
    return kennt(localStorage.getItem('sprache'));
  } catch {
    return null;
  }
};
export const merkeSprache = (s) => {
  try {
    localStorage.setItem('sprache', s);
  } catch {}
};
export const sprache =
  gewaehlt() ?? kennt(globalThis.HAUSSPRACHE) ?? [...(navigator.languages ?? [navigator.language])].map(kennt).find(Boolean) ?? 'en';
const eigen = await SPRACHEN[sprache].lade(),
  englisch = sprache === 'de' ? eigen : await SPRACHEN.en.lade();
// T('Noch {0} Dinge', 3): the words in the chosen language; what a language does not have yet comes in English, and what nobody has translated stays as it is
export const T = (wort, ...werte) => {
  const s = eigen.worte[wort] ?? englisch.worte[wort] ?? wort ?? '';
  return werte.length ? s.replace(/\{(\d)\}/g, (_, i) => werte[i] ?? '') : s;
};
// what may be said after touching "Suchen", as patterns
export const SAETZE = eigen.saetze ?? englisch.saetze;
document.documentElement.lang = sprache;
