# Creating with words
A new room is empty. What somebody says stands there as light at once, falls apart into sparks, and out of the same sparks grows what was meant. An AI refines it afterwards. Without an AI the rough version still works, and the room says that nobody is listening.

![The sentence "A mountain lake in the moonlight" stands in the white room. Out of its sparks grow mountains, water and a moon. Then the room is done](sentence.jpg)

The light below the words says how things stand: listening, building, done. On your first visit a short guide leads you through it: say a sentence, watch it grow, change it. "Skip" ends it, "How it works" at the doors starts it again.

![A forest of green sparks by a lake, under a moon and northern lights](forest.jpg)

"A small forest by the lake with fireflies", without an AI, seen at the screen.

From any session that can reach the folder of the room:

    node szene.mjs                                  what stands in the open room
    node szene.mjs sag "a small forest by the lake"      something rough, visible at once
    node szene.mjs tu '[{"op":"add","kind":"moon"}]'     exactly what you want
    node szene.mjs arten                            everything there is, with limits

Somebody who can only write files puts `raeume/bau/<name>.json` there: `{ "say": "…" }` or `{ "ops": [ … ] }`, optionally with `"room"`. The answer appears in `raeume/bau/<name>.txt`.

Leaving is instant. Everything that came into being is in the history with a small picture, the newest first. In the white room there is one question: keep, later, discard. Nothing is ever deleted.
