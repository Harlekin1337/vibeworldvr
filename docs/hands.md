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
