// What the being remembers between two visits: when the visitor was here last, and what it has already pointed out to him. Only on this machine, in the browser's own store.
//   baueErinnern({ orte, flug, ki, fuehrung }, { melde, jetzt }) -> { neu(id), neues, bild(dt, um), uebernimm(alt), vergiss() }
// What counts as new is not decided here a second time: finished later than his last visit to the place (fuehrung.besucht), and not yet held close at the bench (vibeworldvr.gesehen, see werkbank.js).
// One quiet thing comes of it: when the visitor is back after a while and looks at the being, it points once at the place where something was finished meanwhile. No words, no light, no sound, and never a second time for the same thing. The walk round takes such places first.
const NAME = 'erinnerung',
  PAUSE = 20 * 60,
  FRIST = 300;
const hole = (name, sonst) => {
  try {
    return JSON.parse(localStorage.getItem(name) ?? 'null') ?? sonst;
  } catch {
    return sonst;
  }
};

export function baueErinnern({ orte, flug, ki, fuehrung }, { melde = () => {}, jetzt = () => Date.now() / 1000 } = {}) {
  const neuAnfang = () => ({ anfang: Math.round(jetzt()), zuletzt: 0, gezeigt: [] }),
    alt = hole(NAME, null);
  let weiss =
    alt && Number.isFinite(alt.anfang) && Array.isArray(alt.gezeigt)
      ? { anfang: alt.anfang, zuletzt: Number(alt.zuletzt) || 0, gezeigt: alt.gezeigt }
      : neuAnfang();
  let drin = false,
    seit = 0,
    zurueck = false,
    still = 9,
    gastStill = 9,
    uhr = 0,
    arbeiten = [];
  const merke = () => {
      try {
        localStorage.setItem(NAME, JSON.stringify(weiss));
      } catch {}
    },
    name = (a) => a.id + '.' + a.seit;
  // a place he has never been to counts from the first day on: what was finished before that is no news
  const offen = (id) => {
    const g = hole('vibeworldvr.gesehen', []),
      gehalten = new Set(Array.isArray(g) ? g.map((x) => x?.[0]) : []),
      war = fuehrung.besucht?.[id] ?? weiss.anfang;
    return arbeiten.filter((a) => a?.ort === id && a.zustand === 'fertig' && a.seit / 1000 > war && !gehalten.has(name(a)));
  };
  const api = {
    neu: (id) => offen(id).length > 0,
    get neues() {
      return orte.orte.filter((o) => offen(o.id).length).map((o) => o.id);
    },
    get zurueck() {
      return zurueck;
    },
    // um = { gast, rede, hoert, brille, gesperrt, belegt, arbeiten: the pieces of work as the workshop has them, { id, ort, zustand, seit } }
    bild(dt, um) {
      arbeiten = um.arbeiten ?? arbeiten;
      still = um.rede > 0.06 ? 0 : still + dt;
      gastStill = um.hoert > 0.3 ? 0 : gastStill + dt;
      if (um.brille !== drin) {
        drin = um.brille;
        seit = 0;
        const weg = drin && weiss.zuletzt ? jetzt() - weiss.zuletzt : 0;
        if (weg > PAUSE) {
          zurueck = true;
          melde({ erinnert: 'zurueck', weg: Math.round(weg / 60) });
        }
      }
      if (!drin) return;
      seit += dt;
      if ((uhr -= dt) < 0) {
        uhr = 20;
        weiss.zuletzt = Math.round(jetzt());
        merke();
      }
      if (!zurueck) return;
      if (seit > FRIST) {
        zurueck = false;
        return;
      }
      const be = ki.ki.betrachtet;
      if (
        seit < 4 ||
        um.gesperrt ||
        um.belegt ||
        flug.fliegt ||
        ki.wandelt ||
        ki.zeigt ||
        ki.ki.angekommen === false ||
        still < 2.5 ||
        gastStill < 2 ||
        !be?.an ||
        be.dauer < 1.6
      )
        return;
      zurueck = false;
      const alle = orte.orte
          .filter((o) => o.id !== orte.hier)
          .map((o) => ({
            id: o.id,
            was: offen(o.id)
              .map(name)
              .filter((x) => !weiss.gezeigt.includes(x)),
            d: orte.platz(o.id).mitte.distanceTo(um.gast),
          }))
          .filter((x) => x.was.length)
          .sort((a, b) => a.d - b.d),
        ziel = alle[0]?.id;
      if (!ziel) return;
      weiss.gezeigt = [...weiss.gezeigt, ...alle.flatMap((x) => x.was)].slice(-60);
      merke();
      ki.zeige(
        (v) => {
          if (orte.orte.some((o) => o.id === ziel)) v.copy(orte.platz(ziel).licht);
        },
        { dauer: 3.4 },
      );
      melde({ erinnert: 'zeigt', ort: ziel, neu: alle.length });
    },
    vergiss() {
      weiss = neuAnfang();
      merke();
    },
    stand: () => ({ drin, zurueck, seit }),
    // a live update: The visitor was here all the time, so nobody comes back
    uebernimm(a) {
      if (!a || a === api) return;
      ({ drin, zurueck, seit } = a.stand());
    },
  };
  return api;
}
