// When may the AI come to the visitor of its own accord? Only a decision, no picture and no movement: every shape can follow it, and the test can run it without a room.
//  - at once (as soon as he is free): something stands still without him. That is a piece of work with `braucht`, or a question with `steht`.
//  - right after something came to an end (a talk, a grip, putting on the headset), everything together: finished work and questions that can wait.
//    Long silence is no invitation: whoever is quiet for a while is mostly thinking (arxiv.org/abs/2502.18658, 18 people: help at the end of a step was welcome, help after idling was not).
//  - never: mere progress, that is what the watch at the wrist is for.
// Once told is told: when he does not react, it sits down in sight and waits, and does not come again for the same thing.
export const WUNSCH = { fertig: 'ort' }; // The visitor's answer to the first question in the room (27 Dec 2026): finished work stays green at its place until he flies there. 'bringen' = the being comes and tells him.
export const MASS = { atem: 1.5, ruhe: 9, ende: 45, abstand: 90, ankommen: 25, unbeachtet: 14, einstieg: 6 }; // seconds: gap after a word · a real pause · after that long a silence he is thinking, not waiting · between two visits for things that can wait · at most on the way · until it settles down · after putting on the headset
export function baueAnlass() {
  const gesagt = new Set(),
    key = (art, x) => `${art}:${x.id}:${x.seit}`;
  let still = 0,
    frei = 0,
    seit = 1e9,
    uhr = 0,
    da = 0,
    erst = true,
    geduld = 0;
  const a = {
    phase: 'nichts',
    grund: null,
    dinge: [], // phase: nichts · kommt · da · wartet
    // fragen, arbeiten = the lists from the server
    // lage: { spricht: The visitor speaks, rede: Claude speaks, hand: holds, creates or uses the panel, tempo: his own speed in m/s, bemerkt: he looks at the being, points at it or answers, nah: the being has arrived, brille }
    bild(dt, fragen, arbeiten, l) {
      if (erst) {
        erst = false;
        for (const x of arbeiten) if (x.zustand === 'fertig') gesagt.add(key('fertig', x));
      } // what was finished before the room was opened is on the bench, nobody has to be told
      if (!l.brille) {
        da = 0;
        still = frei = 0;
        a.phase = 'nichts';
        a.grund = null;
        a.dinge = [];
        return a;
      }
      da += dt;
      seit += dt;
      uhr += dt;
      still = l.spricht || l.rede ? 0 : still + dt;
      frei = l.hand || l.tempo > 1.2 ? 0 : frei + dt;
      const offen = fragen.filter((f) => f.wahl === null).map((f) => ({ art: 'frage', id: f.id, seit: f.seit, jetzt: !!f.steht })),
        alle = [
          ...arbeiten.filter((x) => x.zustand === 'braucht').map((x) => ({ art: 'braucht', id: x.id, seit: x.seit, jetzt: true })),
          ...offen,
          ...arbeiten
            .filter((x) => x.zustand === 'fertig' && WUNSCH.fertig === 'bringen')
            .map((x) => ({ art: 'fertig', id: x.id, seit: x.seit, jetzt: false })),
        ],
        neu = alle.filter((x) => !gesagt.has(key(x.art, x)));
      const lebt = a.dinge.filter((x) => alle.some((y) => y.art === x.art && y.id === x.id));
      if (a.phase !== 'nichts' && !lebt.length) {
        a.phase = 'nichts';
        a.grund = null;
        a.dinge = [];
      } // settled meanwhile, also by a word
      const eilig = neu.some((x) => x.jetzt),
        pause = eilig
          ? still > MASS.atem && frei > 0.8
          : still > MASS.ruhe && frei > 4 && Math.min(still, frei, da) < MASS.ende && seit > MASS.abstand;
      if (neu.length && pause && da > MASS.einstieg && (a.phase === 'nichts' || (a.phase === 'wartet' && (eilig || seit > MASS.abstand)))) {
        a.phase = 'kommt';
        a.dinge = [...neu.filter((x) => x.jetzt), ...neu.filter((x) => !x.jetzt)];
        a.grund = eilig ? 'braucht' : a.dinge.some((x) => x.art === 'frage') ? 'frage' : 'fertig';
        for (const x of neu) gesagt.add(key(x.art, x));
        uhr = seit = geduld = 0;
      }
      if (a.phase === 'kommt') {
        if (l.nah || uhr > MASS.ankommen) {
          a.phase = 'da';
          uhr = geduld = 0;
        }
      } else if (a.phase === 'da') {
        geduld = l.bemerkt ? geduld + dt : geduld;
        if (a.grund === 'fertig' && geduld > 2.5) {
          a.phase = 'nichts';
          a.grund = null;
          a.dinge = [];
        } else if (uhr > MASS.unbeachtet && !l.bemerkt) {
          a.phase = 'wartet';
        }
      }
      return a;
    },
    // may this question open before him now?
    darf: (f) => a.dinge.some((x) => x.art === 'frage' && x.id === f.id) && a.phase !== 'nichts' && a.phase !== 'kommt',
  };
  return a;
}
