# From an idea to the thing itself
One way for everything: a sentence becomes a point in the map of the open room, the points become parts, and the parts are built one after the other. At the end stands a phone app, a website or a room.

![A large phone made of light with an app about the next dry gap in the rain. The companion beside it asks: Which way should it plan for, on foot or by bike?](app.jpg)

The way is real, the answers in this picture were prepared. No AI has built an app here yet.

It needs `node agent.mjs` beside the server. Every plan, every part and every round of finishing is one request to your AI: an app with four parts takes about nine. The conversation comes on top. [Limits](connect-an-agent.md#answer-inside-the-room).

## What a person meets
1. **Telling.** Under "New room" in the white room, in the new room itself, or with "Concept" at the right wrist. In the concept the room listens sentence by sentence and stops after two silences. Every sentence is a point at once, without any AI.
2. **The outline is there at once.** When "app" or "website" is said, a large phone or page appears with dashed fields. Without these words the room asks once, after three points, what it shall become.
3. **Parts arrive one by one.** First all of them in rough, then each of them working. What is there stays until something better takes its place. What is said meanwhile goes into the next step.
4. **The AI asks along the way.** Three questions at most, structure first, looks last. If a question separates two readings, a new plan waits a moment for the answer ([the second reading](intent.md)). A part that the room cannot take is corrected once ([how](repair.md)).
5. **Quiet.** Say "quiet please" or choose it at the wrist: building goes on, questions are kept for later, nothing is announced.
6. **Leaving.** The door and the watch show how far it is and whether a question is waiting. It can be answered from there.
7. **A large change is asked about first.** If something new would rebuild more than half of the finished parts, at least three, the AI says how many and why. The person chooses "Back to the concept" or "Rebuild anyway". Until then nothing changes. "Back to the concept" also works at any time: building rests until "Go on building".
8. **The version before.** Before every such rebuild the current state is put aside. "Bring back the old version" swaps the two, so neither is lost.

## Who does what
- `werden.mjs` holds the memory and the rules: `raeume/<id>/werk.json` (parts and state), `raeume/<id>/werk/` (the last twelve versions), `portale/<id>-werk.html` (the thing itself).
- `agent.mjs` fetches the next task (`plan`, `rough`, `fine`), two at a time at most, with any program listed in `agenten.mjs`.
- `public/kern/werden.js` listens, announces and gives the menu its lines.

What an AI returns is treated as foreign: the page runs without network access, without an origin and apart from the room. Nothing is published.

## Not there yet
Several screens in one app, dragging inside the phone, pointing at a part while speaking, real data, publishing.
