# Talking to the room while a call is on

You may be in a voice call with an AI on the same computer while you are in the room. Then two hear you at once. You do not have to say who is meant: the sentence decides.

**Goes to the room:** a wish for something the room can make or that stands there ("make the mountains higher", "more clouds"), an order of the room ("open the menu"), the answer to a question the room has just asked, and whatever follows directly with "and …".
**Stays with the call:** questions, plans, opinions, everything about the project, and whatever is unclear.
**Always the room:** raise your wrist, touch "Speak", or begin with "Room, …". **Always the call:** begin with "Claude, …".

- It is off until you switch it on: panel, *Listens in on calls*, or `node anrede.mjs an` (`aus` switches it off). While the ear is open, the ring on your watch glows faintly.
- The words are recognised in the browser on this computer. No sound is sent or stored. A sentence for the call is forgotten at once. A sentence the room takes stands in `ohr.json` (the last eight), so that the call does not answer it as well.
- The room cannot mute the call. The call hears every sentence and may say something about it. It helps to tell it once, at the beginning: "If something I say is meant for the room, do not answer."
- It needs Chrome with the speech package of your language, and "Speak" used once, so that the microphone is allowed.

How a sentence is decided: `node anrede.mjs wem "your sentence"`. The rules and their test sentences are in `anrede.mjs` and `test/address.test.mjs`.
