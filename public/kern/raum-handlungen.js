// What the actions of a room do when somebody asks for them by name: from the menu at the wrist, with a key, or an agent (stand/zeig.json). The names stand in steuerung-daten.js, here is what follows.
//   { id: { tu, da?, an?, name? } }      da: it does something right now (else the line is not shown) · an: it is switched on · name: another word for the moment
// A part of the room may bring its own as `taten` (sources, landscape, a world). Actions a world reads itself through kern.tun need nothing here.
import { T } from './sprache.js';
export function baueHandlungen({
  erschaffen = null,
  werden = null,
  orte,
  fuehrung,
  werkstatt,
  menue,
  threads,
  dinge,
  stille,
  gespraech,
  halle,
  quellen,
  landschaft,
  welten,
  oeffne,
}) {
  const stufen = () => werkstatt.stufen,
    karte = () => stufen()?.stufe === 'konzept',
    see = () => !halle.an && !stille.an && !welten.drin,
    frei = () => {
      if (menue.offen) menue.schliesse();
      threads.schliesse();
    },
    land = () => landschaft.offen && !stille.an && !halle.an;
  const eigene = {
    // the lake with its places and the map
    places: {
      da: () => see() && !karte() && orte.orte.length > 0 && !fuehrung.laeuft,
      an: () => orte.offen,
      name: () => (orte.offen ? T('Orte schließen') : T('Orte')),
      tu: () => {
        if (orte.offen) return orte.schliesse();
        frei();
        oeffne.orte();
      },
    },
    tour: {
      da: () => see() && (fuehrung.laeuft || (!karte() && orte.orte.length > 0)),
      an: () => fuehrung.knopf.an(),
      name: () => (fuehrung.laeuft ? fuehrung.knopf.name : T('Rundgang')),
      tu: () => {
        frei();
        fuehrung.knopf.tu();
      },
    },
    map: {
      da: () => !halle.an && (stille.an ? !!halle.jetzt && stille.daten.gehalten.length > 0 : !welten.drin && !!stufen()?.moeglich),
      an: karte,
      name: () =>
        !stille.an && halle.jetzt?.type === 'quiet'
          ? T('Zurück in die Stille')
          : karte() && !stille.an
            ? halle.jetzt?.work
              ? T('Zurück zum Bauen')
              : T('Konzept verlassen')
            : T('Konzept'),
      tu: () => {
        if (stille.an) {
          stille.setze(false);
          stufen().setze('konzept');
        } else if (halle.jetzt?.type === 'quiet') {
          frei();
          stille.setze(true);
        } else stufen().setze(karte() ? 'entwickeln' : 'konzept');
      },
    },
    create: {
      da: () => see() && !karte(),
      an: () => menue.offen && menue.fach === 'erschaffen',
      tu: () => {
        threads.schliesse();
        oeffne.menue();
        menue.waehle('erschaffen');
      },
    },
    'bring-back': { da: () => see() && dinge.wiederDa > 0, tu: () => dinge.zurueck() },
    // the quiet room: next and enough, said to its agent like at the words below the question
    'next-question': {
      da: () => stille.an && !!stille.daten.frage && gespraech.moeglich && !gespraech.denkt,
      tu: () => stille.wort?.('weiter'),
    },
    enough: { da: () => stille.an && !!stille.daten.frage && gespraech.moeglich && !gespraech.denkt, tu: () => stille.wort?.('genug') },
    daylight: {
      da: () => stille.an,
      name: () => (stille.hell ? T('Dämmerung') : T('Tageslicht')),
      tu: () => {
        stille.hell = !stille.hell;
      },
    },
    // a landscape out of numbers
    play: {
      da: () => land() && !!landschaft.daten?.time,
      an: () => landschaft.spielt,
      name: () => (landschaft.spielt ? T('Zeit anhalten') : T('Zeit laufen lassen')),
      tu: () => landschaft.satz(landschaft.spielt ? 'stop' : 'play'),
    },
    'ask-land': { da: () => land() && !!landschaft.wahl, tu: () => landschaft.frage(landschaft.wahl) },
    larger: { da: () => land() && landschaft.lage.zGross < 7.9, tu: () => landschaft.gross(landschaft.lage.zGross * 1.35) },
    smaller: { da: () => land() && landschaft.lage.zGross > 0.051, tu: () => landschaft.gross(landschaft.lage.zGross / 1.35) },
    // the study room
    'next-page': { da: () => quellen.offen && quellen.lese?.seite < seiten() },
    'previous-page': { da: () => quellen.offen && quellen.lese?.seite > 1 },
    ask: { da: () => quellen.offen && !!quellen.wo?.text, tu: () => quellen.fragen?.() },
    'put-back': {
      da: () => quellen.offen,
      tu: () => {
        while (quellen.zurueck());
      },
    },
    // in front of the doors
    rooms: { da: () => halle.an, an: () => halle.ansicht === 'liste', tu: () => halle.liste() },
    waiting: { da: () => halle.an && halle.wartende.length > 0, tu: () => halle.betritt(halle.wartende[0].id) },
    light: { da: () => halle.an, name: () => T('Licht: {0}', halle.lichtName), tu: () => halle.lichtWeiter() },
    'new-room': { da: () => halle.an, an: () => halle.ansicht === 'neu', tu: () => halle.neu() },
  };
  function seiten() {
    return quellen.quellen.find((q) => q.id === quellen.lese?.id)?.seiten ?? 1;
  }
  const alle = () => ({
    ...eigene,
    ...(erschaffen?.taten ?? {}),
    ...(werden?.taten ?? {}),
    ...(landschaft.taten ?? {}),
    ...(quellen.taten ?? {}),
    ...(welten.drin ? (welten.welt[welten.art].taten ?? {}) : {}),
  });
  return {
    get alle() {
      return alle();
    },
    // how one line of the menu stands right now: null = it does nothing here, so it is not shown
    lage(id) {
      const t = alle()[id];
      if (!t) return {};
      if (t.da && !t.da()) return null;
      return { an: !!t.an?.(), name: t.name?.() ?? null };
    },
    // once for every picture, after the core has read what is being pressed
    bild(tun) {
      for (const [id, t] of Object.entries(alle())) if (t.tu && tun.start(id) && (!t.da || t.da())) t.tu();
    },
  };
}
