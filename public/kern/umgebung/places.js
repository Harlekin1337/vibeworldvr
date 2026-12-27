// The list of environments. A new one is a file in this folder and a line here.
// A name in English is enough. Another language can translate it in `kern/sprachen`, as de.js does.
// The visitor picks one on the start page; `?place=<id>` in the address opens one directly.
// The addresses have to be written out in full, because the server gives each file its fingerprint for live updates.
import { easy } from './easy.js';
import { T } from '../sprache.js';
export const PLACES = {
  nebelsee: { name: 'Nebelsee (lake and nebula)', load: () => import('./nebelsee.js') },
  tiefsee: { name: 'Deep sea (experimental)', load: () => import('./tiefsee.js') },
  loch: { name: 'Black hole (experimental)', load: () => import('./loch.js') },
  example: { name: 'Salt flat (the example to copy)', load: () => import('./example.js') },
};

const KEY = 'vibeworldvr.place',
  first = Object.keys(PLACES)[0];
const known = (id) => (Object.hasOwn(PLACES, id ?? '') ? id : null);
const remembered = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
let id = known(new URLSearchParams(location.search).get('place')) ?? known(remembered()) ?? first;

let place;
try {
  place = await PLACES[id].load();
} catch (e) {
  if (window.raum || id === first) throw e; // a live update with a mistake in it: the running room keeps its old state
  console.error(`The place "${id}" could not be loaded, opening "${first}" instead.`, e);
  place = await PLACES[(id = first)].load();
}
// two ways to write a place: the short one of example.js (`export default`), or `baueOrt` with everything in your own hands, like nebelsee.js
export const baueOrt = place.baueOrt ?? easy(place.default);

// the choice on the start page; this file is read again when the language changes
const list = document.getElementById('place');
if (list) {
  list.previousElementSibling.textContent = T('Environment');
  list.replaceChildren(...Object.entries(PLACES).map(([value, { name }]) => new Option(T(name), value, value === id, value === id)));
  list.onchange = () => {
    try {
      localStorage.setItem(KEY, list.value);
    } catch {}
    const to = new URL(location.href);
    to.searchParams.set('place', list.value);
    location.replace(to);
  };
}
