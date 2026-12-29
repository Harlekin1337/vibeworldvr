# Hand gestures (`public/kern/hand.js`)

Tested in the emulator of a Quest 3, not yet with real hands.

| Hand | Meaning | Controller |
|---|---|---|
| short pinch | choose, travel there | trigger |
| pinch and hold | take; in empty air pull yourself along; in the mind map drag the map | hold trigger |
| pinch with both hands | larger, smaller, turn (only where there is something to zoom) | both triggers |
| shake | dissolve what you hold | B, Y |
| RIGHT palm flat towards the front until the ring closes | stop, close | B, Y |
| left palm up | map of places | same |
| back of the left hand towards your face | watch | same |

Stop works with the right hand only, because the same pose shows the back of the left hand and opens the watch. Both palms at once mean nothing.

## While you talk
People gesture when they speak. As long as the room hears your voice, and for 1.2 seconds after, it is more careful: a pinch counts only from a calm hand and where you are looking, pulling yourself needs half a second of stillness, stop needs 0.75 instead of 0.45 seconds, and nothing far away starts a journey.

## Tuning
All thresholds are in `MASS` at the top of `hand.js`. `leistung.log` gets lines with `"hand"`: pinches (`kniffe`), ignored ones (`verschluckt`), lost ones (`abrisse`) and the smallest distance between the fingertips (`engsteMm`). If no such line appears although you use bare hands, either the streaming program does not pass them on (Virtual Desktop: "Forward tracking data to PC") or the browser does not offer them.

The measures for the distance between the fingers hold for an average hand and are multiplied by the size of yours, between 0.85 and 1.3. `leistung.log` names it as `groesse`.

## Recording
To look again at a gesture that went wrong, the room can record your hands. This is off until you switch it on, it switches itself off, and the room says so while it runs. An agent must not switch it on by itself.

    node handspur.mjs an 5                       record for 5 minutes, 30 at most
    node handspur.mjs aus                        stop
    node handspur.mjs liste                      what is there
    node handspur.mjs loesche alle               delete it, or one of them by its name
    node handspur.mjs spiele neueste zu=.020     what was recognised, and beside it the same with other measures

Kept are places: the joints, the pointing ray, the head, whether the headset reports a pinch and whether somebody speaks. No sound, no words, no picture. The files lie in `handspuren/` in this folder. They show how you move, so do not pass them on carelessly.

The method follows the session replay of [XR Blocks](https://github.com/google/xrblocks) (Apache-2.0, see [CREDITS.md](../CREDITS.md)).
