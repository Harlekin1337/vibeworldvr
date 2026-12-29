# What does the person mean? The second reading
Before the AI in a room decides anything, it names two ways to read the sentence and what a mistake would cost. Then it builds, asks, or leaves it. This is part of the same answer: no further call, no second model.

- **Clear, or cheap to undo:** it builds and says how it understood the sentence.
- **Open and expensive:** one short question. A new plan waits for the answer, two minutes at most; after that the likelier reading is built. Outlines and simple things that the room places by itself still appear at once.
- **Only a remark:** the AI changes nothing in the room.
- **Quiet:** nothing is asked and nothing is held back.

It applies in rooms where words become things. The quiet room and the game room have their own rules for asking, and the study room builds nothing.

`node absicht.mjs` shows both switches. `aus` and `an` turn the second reading off and on, starting with the next sentence. `merken an` records where the AI had misunderstood; this is **off by default** and should only be turned on when the person has agreed. `zeig` prints what was recorded, `loesche` deletes it. Records stay in `raeume/<id>/absicht.jsonl` on this computer and are not given to any AI.

Checked with `node --test` and a made-up AI, also through Codex and OpenCode. That does not show how well a real AI reads people in a room.
