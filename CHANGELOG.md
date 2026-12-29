# Changes

Newest first. What was taken out counts as much as what came in.

## 29 December 2026, 0.10.6
- **Clouds you can fly through** in the game room. They have a body, hang at their own height above the sea, and begin as a sketch that fills in. "The clouds higher" now moves the clouds.
- **Rain, and lightning inside the clouds.** "Real weather" or "make it rain" works at once and without an AI.
- **Never more than three flashes a second**, however hard the storm is. Until now this was only a rule in the text, now the room enforces it and a test checks it.
- Seen on the screen only, not in a real headset. What the clouds cost there in frames per second is not known.

## 29 December 2026, 0.10.5
- Fixed: "Move the trees further away" removed the trees. Now they move further away.
- "Work the mountains out further" and "Define the mountains further" draw the mountains finer, instead of adding a second range.

## 29 December 2026, 0.10.4
- **A real AI has built inside the room**, in a real Quest 3, with Claude Code and in German. It put up a mountain landscape within seconds, asked one question about it, and changed the flying game in about four seconds per sentence. What went wrong there is fixed below. The fixes themselves have not been in a headset yet.
- **The AI only reports what really changed.** Asked to raise the clouds, it had raised the visitor instead and said it was done. Now the room compares before and after, turns down changes nobody would see, and the AI says openly what it cannot do.
- **"Make the mountains more detailed"** draws mountains, trees and shapes finer, in three steps. Before, it did nothing.
- **You see what the AI is working on** while you fly, in one line. The list of all your wishes is folded away.
- **The microphone** stays open for 30 seconds after a question of the room, listens to quiet sentences a second time, and "Has arrived" stands below your sentence.
- **During a voice call** the wrist and "Speak" work too. If you switch it on, the room listens along and takes only sentences that are meant for it. [How it decides](docs/calls.md).
- Fixed: what you said while the AI was still looking at a file you had just given it was lost. It is now answered next.
- The door shows the room as you left it. In the game room there are wings made of light and a nosedive.

## 29 December 2026, 0.10.1
- Fixed: `node handspur.mjs spiele` stopped with an error on Node 20.
- On the screen the list of controls stands in the lower left corner and no longer covers the name of a door or what the companion says.
- "Thanks" or "That is enough for me" no longer becomes the name of a room.

## 29 December 2026, 0.10.0
- **Coming back.** A room knows the open page, what you were at and the next step. After a break of 15 minutes or more the companion tells you in a few words. [How it works](docs/rooms.md#coming-back).
- **Say what you need.** "I have to study" or "Where was I?" in the white room brings the door that fits to the front. If there is none, a new room is offered. This works without an AI.
- **Correcting once.** When the room turns down something the AI wants to build, the AI is told why and may correct it once, instead of believing that it stands there. [How it works](docs/repair.md).
- **Hands of any size:** the gestures adapt to how large your hand is. To look into a gesture that goes wrong, hand movements can be recorded and replayed. That is off unless you switch it on. [Hands](docs/hands.md#recording).
- Fixed: the second reading of a sentence now also reaches the room through Codex and OpenCode in the source itself.
- Not tried in a real headset, with real hands or with a real AI yet.

## 29 December 2026, 0.9.9
- **A sentence turns into a room.** In the white room your words stand before you, fall apart into sparks, and out of the same sparks grows what you named. One light shows whether the room is listening, building or done. [Creating with words](docs/creating.md).
- **A guide for the first visit:** say a sentence, watch it grow, change it. "Skip" ends it at once, "How it works" at the doors brings it back.
- **A second reading before the AI builds.** It names another way your sentence could be meant and what a mistake would cost you. If that would be minutes, it asks one short question first. It can be switched off, and misunderstandings are only recorded if you turn that on. [How it works](docs/intent.md). Tried only with a made-up AI in the room.
- "Mountain lake", "garden" and "moonlight" are understood without an AI.
- The way back from flying to the concept in the game room is softer.
- Not tried in a real headset yet.

## 29 December 2026
- Related projects by others, and [how the goal here differs](ROADMAP.md#related-projects-and-a-different-goal).
- The [roadmap](ROADMAP.md#what-this-project-is-waiting-for) now says which new technologies this project is waiting for, and how one agent could become several.
- The README begins with what this is about: start with nothing, say what you need, come back whenever you want. It separates what works today from what is planned.

## 28 December 2026, 0.9.6
- **Game room**, a seventh door beside the empty one. Five questions make a small flying game, and after two answers you can take off. Numbers and building blocks change while you fly, without an AI. A new rule comes from your AI and is checked before it joins the game. If a wish turns the idea around, the room says what else it touches and recommends going back to the concept. [How it works](docs/rooms.md#a-room-in-which-a-game-is-made). Not tried in a real headset or with a real AI yet.
- Up to seven rooms can be pinned to a door, before it was five.
- Fixed: bringing back the old version of an app no longer swallows what the AI said about it.
- Fixed: Codex may leave parts of an answer empty instead of having to fill in everything.
- The download has grown by about 1 MB, the clouds of the game room.

## 28 December 2026, 0.9.5
- **The white room is darker.** It has three lights: dusk, night and bright. Dusk is the default, and you switch at the watch or by saying "too bright".
- **Hide and delete rooms** at their door. Both can be undone, and nothing is removed from the disk.
- **Large changes are asked about first.** If a new idea would rebuild most of your app, the AI says so, and you choose between going back to the concept and rebuilding it. The version before can be brought back. [How it works](docs/making.md).
- `agent.mjs` begins again by itself when a new version is put into the folder.

## 28 December 2026, 0.9.4
- **From an idea to an app:** say "I want an app that ..." in a new room and an outline appears at once. With `node agent.mjs` running, your AI builds it part by part while you go on talking. The result is a page with example contents: no real data, no network, nothing is published. A website or a whole room is made the same way. So far this ran only with prepared answers. [How it works](docs/making.md).
- **Creating with words:** a new room is empty and dark. "A small forest by the lake" grows out of sparks, even without an AI. [Creating with words](docs/creating.md).
- **Topics in the study room:** each with its own sources, shown as a net of terms, a timeline, a scale or a landscape. Every point leads to the sentence it comes from. Two more examples: the bee colony and the way into space.
- Sources can be taken without leaving the headset: from the folder `meine-quellen`, or out of a website that is open in a portal.
- **Right wrist:** a menu with what this room can do. The watch on the left keeps what is the same everywhere.
- Leaving a room is instant. The white room asks afterwards whether to keep it. Nothing is deleted.
- **Sea of stars**, a sixth door: you join stars until the figure in the sky wakes up.
- Building asks your AI often, up to 48 times an hour with the usual settings. [Limits](docs/connect-an-agent.md#answer-inside-the-room).
- Fixed: controllers are visible in every room, reflections appear only where there is water.
- Fixed: at an open page in the study room, "Keep", "Get the full text" and "Take out" were missing.
- Fixed: with Codex and OpenCode, quotations never lit up in the source and the AI could not look for studies.

## 28 December 2026, 0.9.2
- **Companions** come along into every room. Call the raven or the orb, send it away, let it point at something, or put two to four of them together as a team. [Companions](docs/companions.md).
- What you ask them to remember holds in all rooms. They keep only your own words, at most 40 sentences, and you can take them back.
- **Looking for studies:** in the study room, "Find me studies on ..." brings up to six papers from OpenAlex, an open index. [How it works, and what leaves your PC](docs/sources.md#looking-for-studies).
- Fixed: hands and controllers were painted over in the white room, the universe, the music room and the quiet room.
- Fixed: the question in the quiet room stands in the right place.

## 28 December 2026, 0.8.9
- Five doors from the start: the lake, the universe, and three new rooms. If you update, they appear once beside your own rooms, at most five doors in all. The rest is in the list, and you can put any of them away.
- **Study room:** your PDFs, texts, tables and pictures as readable pages. You ask about a paragraph, and a quotation lights up only if the words really stand in the source. [Sources](docs/sources.md).
- **Music room:** strings of light, and a landscape that grows out of what you play.
- **Quiet room** as a door of its own. It keeps its question and your thoughts when you leave, and the AI that answers inside the room now follows [the rules for asking](docs/ask-me.md).
- Fixed: the companion froze when you left a room while it was still changing its shape.
- Fixed: the door of the universe closes behind you.
- The download has grown by about 9 MB: PDF.js, and the sounds of the music room.

## 28 December 2026, README
- Says which part of the project is written in the programming language Blood. The last traces of an old working title are gone from the code.

## 28 December 2026, 0.8.4
- For a real conversation you can use the voice call of Claude Code beside the room. [How that works](docs/voice-call.md). `node raeume.mjs hier` tells the agent which room you are in and what you look at.
- During such a call the room does not open a second microphone and does not read aloud (Windows).

## 28 December 2026, 0.8.2
- Lift your left wrist, look at the watch and speak to your AI. Lower the arm and the sentence is sent. [Speaking and listening](docs/voice.md).
- The room can read the answers aloud, on your PC and without a service on the net. The better voice is a separate download.
- Every room has a [style](docs/rooms.md#style): a `design.md` that says how things in it look, sound and are made. A new room asks up to three questions about it, and it grows with what you say. A style rule that your AI reports counts as yours only if you really said it.
- Orb or raven can come along into every room.

## 28 December 2026, 0.8.1
- You start in a white room. Every door is a saved room, and a new one begins with a sentence. [Rooms](docs/rooms.md) can be handed on as a file.
- One pause for all rooms: the face of the watch, a stick held in, a flat hand, or Esc. It shows the controls and leads back to the white room, even if a part of the room fails. [Controls](docs/controls.md).
- New behind the doors: a universe from the atomic nucleus to the cosmic web, and [landscapes from data](docs/landscape.md).
- You can talk to your AI inside a room. `node agent.mjs` lets Claude Code, Codex or OpenCode answer there, with very small rights.
- [A text to paste into your agent](README.md#give-this-to-your-agent), and a table of what was checked with which agent.
- Shorter README. The list of all controls moved into the room and into the guide.
- The download has grown by about 50 MB, the points of the universe.
- Fixed a few minutes after the release: a room that an agent had just created could get a second, empty door.
- Fixed as well: the page closed every portal that an agent had opened before the room was loaded.

## 28 December 2026, 0.7.8
- Security: other websites could read files from `portale/` if they knew the name, for example your last search. Closed. Please update.
- The server now refuses every request that does not come from the room itself or from a program on this PC. The page runs scripts from this server only.
- A broken file from an agent no longer ends the server.
- Tests run on Linux, Windows and macOS with every change, and they open the room in Chrome.
- New guides: [connect any agent](docs/connect-an-agent.md), [in the headset](docs/headset.md), [security](SECURITY.md). [Contributing](CONTRIBUTING.md) explains how the code is laid out.
- Shorter README: the setup of the headset and the list of folders moved into the guides.
- Portals also find Chrome on macOS.

## 27 December 2026, README
- The README opens with what the project is about, and with the way into the quiet room.
- The trailer is also linked in 4K.

## 27 December 2026, 0.7.6
- Hands and controllers stay visible in the quiet room.

## 27 December 2026, start page and guides
- The start page says what the room is for. The choice of environment is folded away.
- New guide: your agent can keep a short file about which questions help you ([growing with you](docs/growing-with-you.md)). Not tried with a person yet.
- Shorter README: a table for agents that repeated CLAUDE.md is gone.

## 27 December 2026, 0.7.5
- The quiet room: one question at a time.
