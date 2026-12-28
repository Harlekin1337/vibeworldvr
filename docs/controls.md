# Controls: what is fixed, and what each kind of room adds
In every room the way out is the same. Everything else depends on the kind of room, and the room shows it: on arriving at your hands, later under **Pause > Controls**.

## Always the same
| | Controllers | Bare hands | Screen |
|---|---|---|---|
| Select | trigger | pinch briefly | click |
| Grab | hold the trigger | pinch and hold | hold the mouse button |
| Stop, close | B or Y | flat right hand to the front | |
| Pause | look at the watch on your left wrist, touch its face | the same | Esc |
| Pause without the watch | press a stick in and hold | keep the flat right hand up | |
| Room menu | look at the back of your right wrist, choose with the left hand | the same | number keys, see Pause > Controls |

The watch on the left wrist holds what is the same everywhere. The room menu on the right wrist holds only what this room can do. It stays closed while the right hand points, holds or presses something, and it closes as soon as the right trigger is pressed. Move the watch to the other wrist (`SEITE` in `uhr.js`) and the room menu changes sides with it.

If the headset sees no hand and no controller, a light appears on the ground after a few seconds. Look at it for a moment and the pause opens. Its entries can be chosen by looking, too.

## Give a kind of room its own actions
`public/kern/steuerung-daten.js` holds one entry per kind. As in OpenXR, a room names **actions** and only suggests inputs; the core decides.

```js
KINDS.universe = {
  movement: ['move', 'turn'],            // of move, turn, jump, fly; what is left out becomes free for actions
  actions: [
    { id: 'zoom', name: 'Hinein und hinaus', kind: 'float', controller: ['stick-right-y', 'triggers'], hand: ['two-hands'], desk: ['wheel'] },
    { id: 'home-scale', name: 'Zurück zur Anfangsgröße', kind: 'boolean', controller: ['a'], hand: ['watch'], desk: ['Home'] },
  ],
};
```
- `kind`: `boolean` is pressed or not, `float` is a speed from -1 to 1. The inputs to choose from are in `INPUTS`.
- The first suggestion that is free wins. A `boolean` without one stands in the room menu, at the screen it gets a number key.
- `'watch'` as an input means a line in the room menu. Every `boolean` that is not `own` and not only pointed at stands there, also when it has a button. A part of the room can add `taten: { id: { tu, da, an, name } }` to say what the action does, whether it does something right now, whether it is on, and another word for the moment (`raum-handlungen.js`).
- `name` is a German key, the translation goes into `sprachen/en.js` (see [add-a-language.md](add-a-language.md)).
- `own: true` means that older code of the room reads this input itself; the core keeps it free and shows it.

Read them in the room, never the buttons:
```js
kern.tun.wert('zoom')         // -1 to 1
kern.tun.start('home-scale')  // true in the one picture of pressing
kern.tun.zug('zoom')          // factor since both hands took hold, otherwise null
```
While the pause is open all of them are silent. `node --test test/controls.test.mjs` checks that every action can be reached on every device.

## In a room file
A room file is data and may only rename or hide an action: `"actions": { "zoom": { "label": "Closer" }, "fly-to": { "off": true } }`. It can never name a button. `pause`, `back`, `controls`, `menu`, `help`, `select`, `take` and `stop` are reserved.

## For agents
Write `stand/zeig.json` with `{ "tu": "home-scale" }` and the room does that action once. `pause`, `continue`, `controls` and `back` (to the white room) work everywhere. Only do this when the visitor asked for it.
