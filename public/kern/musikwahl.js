// What can be heard, as a list: the radio stations by kind of music, and the visitor's own files by title. The playing itself stays in musik.js.
// musik.js is never exchanged while the room runs (the music would stop), so everything here works with what it already offers.
import { mobil } from './luft.js';
import { T } from './sprache.js';
const ARTEN = ['Klassik', 'Ruhig', 'Jazz und Welt', 'Elektronisch'],
  FRISCH = 15 * 60000;
export const schoen = (f) =>
  f
    .replace(/\.\w+$/, '')
    .replace(/_+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
export async function baueMusikwahl(musik) {
  const st = musik.st,
    S = musik.sender;
  let da = [];
  try {
    da = await (await fetch('./sender.json', { cache: 'no-store' })).json();
  } catch {}
  for (const d of da) {
    const s = S.find((s) => s.url === d.url);
    if (s) s.art = d.art;
    else S.push(d);
  } // a new station in the file is there at once
  const gruppen = ARTEN.map((name) => ({ name, sender: S.filter((s) => (ARTEN.includes(s.art) ? s.art : 'Ruhig') === name) })).filter(
    (g) => g.sender.length,
  );
  // Does a station answer from here? Really loading its first bit of sound is the only honest test. Kept in st, so that it survives an exchange of this part.
  const probe = (st.probe ??= { zeit: 0, stumm: {}, laeuft: false });
  const hoere = (s) =>
    new Promise((fertig) => {
      const a = new Audio();
      let uhr;
      const ende = (ok) => {
        clearTimeout(uhr);
        a.oncanplay = a.onerror = null;
        a.removeAttribute('src');
        a.load();
        fertig(ok);
      };
      a.muted = true;
      a.preload = 'auto';
      a.oncanplay = () => ende(true);
      a.onerror = () => ende(false);
      uhr = setTimeout(() => ende(false), 9000);
      a.src = s.url;
    });
  const pruefe = async () => {
    if (probe.laeuft || Date.now() - probe.zeit < FRISCH || !navigator.onLine) return;
    probe.laeuft = true;
    const l = [...S],
      aus = [];
    const reihe = async () => {
      for (let s; (s = l.shift());) {
        const ok = await hoere(s);
        probe.stumm[s.url] = !ok;
        if (!ok) aus.push(s.name);
      }
    };
    await Promise.all([reihe(), reihe()]);
    probe.zeit = Date.now();
    probe.laeuft = false;
    fetch('./leistung', { method: 'POST', body: JSON.stringify({ sender: S.length, stumm: aus }) }).catch(() => {});
  };
  const spieleSender = (s) => musik.waehle('radio', S.indexOf(s) - st.sender),
    eigene = () => [...musik.eigene].sort((a, b) => a.localeCompare(b, 'de', { numeric: true }));
  // One certain file: it is handed to the player like a station for a moment and then counted as own music again, so that the next piece follows by itself.
  const spieleEigenes = (f) => {
    if (musik.spieleDatei) return musik.spieleDatei(f);
    const war = st.sender;
    S.push({ name: schoen(f), url: './eigene/' + encodeURIComponent(f) });
    try {
      musik.waehle('radio', S.length - 1 - war);
    } finally {
      S.pop();
    }
    st.sender = war;
    st.art = st.zuletzt = 'eigene';
    musik.regle('laut', st.laut);
  };
  const api = {
    gruppen,
    eigene,
    pruefe,
    lies: () => musik.liesEigene(),
    spieleSender,
    spieleEigenes,
    stumm: (s) => !!probe.stumm[s.url],
    laeuftSender: (s) => st.art === 'radio' && S[st.sender] === s,
    laeuftEigenes: (f) => st.art === 'eigene' && schoen(st.titel + '.x') === schoen(f),
    get art() {
      return st.art;
    },
    // before and after, in the order of the list; stations that do not answer are passed over
    weiter(r, quelle = st.art === 'eigene' ? 'eigene' : 'radio') {
      if (quelle === 'eigene') {
        const l = eigene();
        if (!l.length) return;
        const i = l.findIndex(api.laeuftEigenes);
        spieleEigenes(l[i < 0 ? 0 : (i + r + l.length) % l.length]);
        return;
      }
      const l = gruppen.flatMap((g) => g.sender),
        n = l.length;
      if (!n) return;
      let i = l.indexOf(S[st.sender]);
      if (st.art !== 'radio') {
        spieleSender(S[st.sender]);
        return;
      }
      for (let k = 0; k < n; k++) {
        i = (i + r + n) % n;
        if (!api.stumm(l[i])) break;
      }
      spieleSender(l[i]);
    },
    titel: () =>
      T(st.meldung) ||
      (st.art === 'innen'
        ? T('Standard')
        : st.art === 'radio'
          ? st.titel
          : st.art === 'eigene' && st.titel !== 'Deine Musik'
            ? schoen(st.titel + '.x')
            : T(st.titel)),
    kurz: () => {
      const t = api.titel();
      return t.length > 32 ? t.slice(0, 31).trimEnd() + ' …' : t;
    },
  };
  if (!mobil) setTimeout(() => st.an && pruefe(), 6000);
  return api;
}
