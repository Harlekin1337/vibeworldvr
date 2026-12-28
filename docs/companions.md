# Companions

Raven and orb come with the program and are there from the first start, with every supported AI program. A companion belongs to the person, not to the room: called once, it comes along through every door until it is sent away. Sending it away counts for the room you stand in. The quiet room always begins empty.

## Calling, and letting it point

| Way | Call | Point |
|---|---|---|
| Voice call with your AI program | "Get me the raven" | "Where is Saturn?" |
| Speaking in the room | "Get me the raven", "Orb, come here", "Send the raven away" | "Show me Saturn", "What's next?" |
| Watch | "Call", while it is not there | "Show me", every touch shows the next thing |
| Menu, "Shape" | touch its picture | |
| Command | `node begleiter.mjs ruf rabe` | `node begleiter.mjs zeig saturn` |

The AI in the room can point too. It gets the list of what can be seen at the moment and may name one id with its answer (`show`). An id that is not on the list does nothing.

## Teams

Two to four together, each with a role. One is visible at a time: the one you speak to ("Orb, what do you think?"), otherwise the first. "Raven and orb", "Build" (lion and galaxy) and "Writing" (swarm and orb) come with the program. In the menu under "Shape": "Build a team", touch the pictures, "Save team". "Belongs here" ties it to the room. Or: `node begleiter.mjs team reading rabe:researcher,orb:companion`.

The roles of a team answer in every room of your own without being entered there. In a guest room the companion only points; nobody works there.

## Remembering

"Remember that I like short answers" holds in all rooms. Only what you said yourself is kept, at most 40 sentences, never passwords. "Forget that" takes back the last one; `node begleiter.mjs vergiss alles` takes back all; the menu switches it off.

## Your own companion

`node begleiter.mjs neu "Munin" rabe researcher "Speaks little and dryly."` writes `begleiter/figuren/munin.json`:

```json
{ "format": "companion/1", "kind": "companion", "name": "Munin", "shape": "rabe", "role": "researcher", "manner": "Speaks little and dryly.", "by": "", "license": "" }
```

`shape` is one of the five bodies (`orb`, `rabe` raven, `loewe` lion, `galaxie` galaxy, `schwarm` swarm), `role` one of `companion`, `researcher`, `builder`, `writer`, `checker`. `manner` reaches the AI as a quotation, not as an instruction. Unknown fields are not read, nothing in the file is ever run.

How a companion behaves stands in its file too, under `ways`, not in the program:

```json
"ways": { "distance": 2.5, "lands": true, "hand": true, "touch": true, "fetches": true, "lively": 0.5, "plays": ["roll", "dive"] }
```

`distance` in metres (raven 2 to 5, orb 0.8 to 4), `lands` on ground and water, `hand` sits down on a raised hand, `touch` likes to be stroked, `fetches` catches what is thrown, `lively` 0 to 1, `plays` for the raven `roll`, `dive`, for the orb `around`, `loop`, `peek`, `dart`, `things`. A field only counts if the body can do it: an orb has no feet, so it never lands. Lion, galaxy and swarm have no ways in their files yet. `node begleiter.mjs eigen orb distance 2` changes one, `-` as the value takes it back, and the room follows at once. New behaviour gets a field in `WEISEN` (begleiter-daten.mjs) and the same default in `eig` of the figure in `public/kern/leben.js`.
A file named `rabe.json` takes the place of the raven that comes along. A new body needs program code.

## For whoever builds a world

```js
ziele: () => [{ id: 'saturn', name: T('Saturn'), wo: v => v.set(x, y, z), jetzt: true }]
```

`wo` writes the place in the world or returns `false`. `jetzt` (optional) marks what comes next; once you have asked, the companion follows it. `platz` (optional, radians) says how far to the right of the view it waits, otherwise 42 degrees. The function is called four times a second.

## What was checked

Checked: calling, pointing, teams, remembering, own files, broken files, guest rooms, in the running room at the screen and by `node --test`. Not checked yet: a real headset, a real voice, the frame rate on a Quest, and a real answer of an AI program that points (only a made-up one).

`begleiter/` is private and never part of a package. The companions that come along lie in `beispiele/begleiter/` (MIT, made by the project's own code).
