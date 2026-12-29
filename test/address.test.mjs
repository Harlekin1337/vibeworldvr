// During a call the room decides by the sentence whether he means it or the call. Sentences marked L are his own words, the others were written for this test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import { fuerWen, gleich, wem, merke, frisch, stand, setze } from '../anrede.mjs';
import { GRUND } from '../public/kern/spiel-daten.js';
const dinge = (...k) => ({
  last: k.at(-1),
  things: k.map((x) => ({ id: x, kind: x, count: 5, size: 5, spread: 10, at: [0, 20], glow: 1, speed: 1 })),
});
export const BERG = { scene: dinge('mountains', 'mist'), frei: true },
  LEER = { scene: dinge(), frei: true },
  FREMD = { frei: false },
  HALLE = { halle: true },
  SPIEL = { spiel: GRUND() };
export const SAETZE = [
  // his own words (L), from calls and from the headset
  ['raum', 'Bau mir einen Bergraum', LEER, 'L'],
  ['raum', 'Definier die Berge weiter aus', BERG, 'L'],
  ['raum', 'Nebel im Tal', { ...BERG, gefragt: 6 }, 'L'],
  ['anruf', 'Die sehe ich ja im Moment nur als so Funken', BERG, 'L'],
  ['anruf', 'Okay, kannst du das mal kurz gegenchecken?', BERG, 'L'],
  ['anruf', 'Ja, ne, lass uns erst mal die Funktion, glaube ich, sicherstellen, oder was meinst du?', BERG, 'L'],
  ['anruf', 'Ja, diese Logik müssen wir auch noch mal so ein bisschen überarbeiten, während das Gespräch mit dir offen ist', BERG, 'L'],
  ['raum', 'Lande mal auf meiner Hand', BERG, 'L'],
  ['anruf', 'Gut, dann höre ich so lange einfach ein bisschen Musik', BERG, 'L'],
  ['anruf', 'Vergiss nicht das Gitarre Projekt zu updaten, wenn du fertig bist', BERG, 'L'],
  ['anruf', 'Ja, ich glaube, die ist schon entstanden', BERG, 'L'],
  ['anruf', 'Kannst ja auch mal schauen, ob du, wenn du sprichst, dass der Orb da auch entsprechend Animationen bekommt', LEER, 'L'],
  ['anruf', 'Zudem ist dieser White Room irgendwie zu hell für VR, also das tut schon fast den Augen weh', HALLE, 'L'],
  ['anruf', 'Und ich weiß auch nicht, ob das hier so zielführend ist', BERG, 'L'],
  ['anruf', 'Ja, oder mach doch mal dann eine Blatt-Version davon', LEER, 'L'],
  ['raum', 'Okay, aber erstmal möchte ich, dass du mir eine simple Landschaft schnellstmöglich hier hinzauberst', LEER, 'L'],
  // said during the first call from inside a room, 29 December 2026 (L)
  ['anruf', 'Ich habe jetzt hier mal so ein paar Presets gewählt. Aus diesem Vogelspiel.', SPIEL, 'L'],
  ['anruf', 'Da ändern sich Sachen, aber ich soll losfliegen sagen oder auf meine Welt zeigen und halten', SPIEL, 'L'],
  ['anruf', 'es hat funktioniert', SPIEL, 'L'],
  ['anruf', 'Ja, es macht schon Spaß', SPIEL, 'L'],
  ['anruf', 'Aber grafisch ist natürlich kein Vergleich zur Tech-Demo', SPIEL, 'L'],
  ['anruf', 'Und also Bausteine, die ich bloß habe zusammensetzen lassen', SPIEL, 'L'],
  ['anruf', 'Ich probiere jetzt noch mal die Sprachsteuerung mit der anderen Stimme', SPIEL, 'L'],
  ['anruf', 'Also ignorieren bitte', SPIEL, 'L'],
  ['raum', 'Ich möchte viel mehr Wolken haben', SPIEL, 'L'],
  ['raum', 'Und richtiges Wetter', { ...SPIEL, folgt: 2 }, 'L'],
  ['raum', 'Losfliegen', SPIEL],
  ['anruf', 'Gefällt mir', SPIEL],
  ['anruf', 'Weiter', SPIEL],
  ['raum', 'Mach das rückgängig', SPIEL],
  // written for this test
  ['raum', 'Mach die Berge höher', BERG],
  ['raum', 'Noch ein paar Bäume links', BERG],
  ['raum', 'Lass es schneien', BERG],
  ['raum', 'Bau mir einen Drachen', LEER],
  ['raum', 'Mach es dunkler', BERG],
  ['raum', 'Mach das rückgängig', BERG],
  ['raum', 'Rabe, zeig mir den Mond', BERG],
  ['raum', 'Hol mir den Raben', BERG],
  ['raum', 'Öffne das Menü', BERG],
  ['raum', 'Weniger Nebel', BERG],
  ['raum', 'Ich hätte gern einen See vor mir', BERG],
  ['raum', 'Kannst du hier einen Wald hinstellen', LEER],
  ['raum', 'Stell da eine Hütte hin', BERG],
  ['anruf', 'Früher hatten wir auch so einen See, hinter dem Haus', BERG],
  ['anruf', 'Was kommt als Nächstes?', BERG],
  ['anruf', 'Ja', BERG],
  ['anruf', 'Okay, danke', BERG],
  ['anruf', 'Mach alles weg', BERG],
  ['anruf', 'Claude, wie weit ist der Film?', BERG],
  ['anruf', 'Du musst jetzt gerade nicht zuhören', BERG],
  ['anruf', 'Bau das bitte in die nächste Fassung ein', BERG],
  ['anruf', 'Mach das so, wie du es für richtig hältst', BERG],
  ['anruf', 'Schick mir das bitte als Link', BERG],
  ['anruf', 'Wie hoch sind die Berge hier eigentlich?', BERG],
  ['anruf', 'Ich habe gestern einen Vogel am See gesehen', BERG],
  ['anruf', 'Stell dir vor, das wäre ein Produkt', BERG],
  ['anruf', 'Mach mal eine Pause', BERG],
  ['raum', 'Lieber Schnee', { ...BERG, gefragt: 10 }],
  ['anruf', 'Lieber Schnee', BERG],
  ['raum', 'Ja, gern', { ...BERG, gefragt: 4 }],
  ['anruf', 'Ja, gern', { ...BERG, gefragt: 200 }],
  ['anruf', 'Was meinst du denn damit?', { ...BERG, gefragt: 5 }],
];
test('the sentence itself says who is meant', () => {
  const falsch = SAETZE.map(([soll, t, l, w]) => ({ soll, t, w, ...fuerWen(t, l) })).filter((x) => x.an !== x.soll);
  assert.deepEqual(falsch, []);
});
test('raising the wrist or saying the name always wins', () => {
  assert.equal(fuerWen('Wie weit ist der Film?', { ...BERG, handgriff: true }).an, 'raum');
  assert.equal(fuerWen('Raum, was steht hier?', BERG).an, 'raum');
  assert.equal(fuerWen('Claude, mach die Berge höher', BERG).an, 'anruf');
});
test('two hear the same sentence and write it down differently', () => {
  assert.ok(gleich('Definier die Berge weiter aus', 'Definiere die Berge weiter aus.'));
  assert.ok(gleich('Mach die Berge höher', 'mach die berge mal höher'));
  assert.ok(!gleich('Mach die Berge höher', 'Mach den See kleiner'));
  assert.ok(!gleich('', 'Ja'));
});
const ordner = () => {
  const h = fs.mkdtempSync(join(os.tmpdir(), 'anrede-'));
  fs.mkdirSync(join(h, 'raeume'));
  return h;
};
test('a sentence for the call leaves no trace', () => {
  const h = ordner();
  assert.equal(wem(h, 'Wie weit ist der Film?').an, 'anruf');
  assert.deepEqual(fs.readdirSync(h), ['raeume']);
  fs.rmSync(h, { recursive: true });
});
test('what one of them has taken the other does not take again', () => {
  const h = ordner(),
    jetzt = Date.now();
  assert.equal(wem(h, 'Rabe, zeig mir den Mond', {}, jetzt).an, 'raum');
  assert.equal(frisch(h, jetzt).length, 1);
  merke(h, 'Raum, mach die Berge höher', { von: 'anruf' }, jetzt);
  assert.equal(wem(h, 'Raum, mach die Berge höher.', {}, jetzt + 9000).an, 'anruf');
  assert.equal(wem(h, 'Raum, mach die Berge höher.', {}, jetzt + 60000).an, 'raum');
  assert.equal(frisch(h, jetzt + 300e3).length, 0);
  fs.rmSync(h, { recursive: true });
});
test('the switch stays as it was set', () => {
  const h = ordner();
  assert.equal(stand(h).an, false);
  setze(h, true);
  merke(h, 'Mach es dunkler');
  assert.equal(stand(h).an, true);
  fs.rmSync(h, { recursive: true });
});
