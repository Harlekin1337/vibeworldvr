# VibeWorldVR

**A quiet room in VR. The AI asks. The answers are yours.**

A VR environment for the Quest 3 (WebXR). You develop ideas with an AI agent: it asks you about your project, writes your answers into a mind map around you, and shows you results you can mark and send back. Early tech demo.

![A white room with six doors: a lake under a nebula, a galaxy, the study room, the music room, the quiet room, and an empty one for a new room](docs/white-room.jpg)

You start in a white room. Five doors are there from the start, and the empty one is for your own project. Pause brings you back here from everywhere.

[![You talk and your AI agent maps the idea as points of light. It asks a question and shows what each answer would change. You mark a spot on the first result and say what should be different. The next round hangs beside the last one.](docs/trailer-loop.webp)](docs/trailer.mp4)

**[Watch the trailer](docs/trailer.mp4)** (100 seconds, with sound), or [in 4K on YouTube](https://youtu.be/bcrTLWctf5w). It is older than the white room and shows only the lake behind the first door. It was recorded frame by frame with a simulated Quest 3 and says nothing about the speed on real hardware. The project is invented and the answers are prepared, no AI is working live.

I built this with Claude, most of it in one night (27 December 2026). I described what I wanted, Claude wrote the code. Please expect a tech demo. I'm publishing it because I hope it gives other people ideas. It´s kinda Fun to use it.

[Deutsch](README.de.md) · [Roadmap](ROADMAP.md) · [Changes](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)

## Give this to your agent

Paste it into Claude Code, Codex, OpenCode or any other agent that can read and write files on your PC:

```text
Set up VibeWorldVR with me: https://github.com/Harlekin1337/vibeworldvr
It is a room in VR, and on a normal screen, where you ask me about my project and show me what we are
working on. You control it by writing small files into its folder. There is no API and no key.

1. If the folder is not on this computer yet, clone it. Read AGENTS.md and docs/connect-an-agent.md first.
2. The room needs Node.js 20.11 or newer and Chrome. Start `node server.mjs` in the background. If your
   sandbox does not allow that, tell me how to start it myself. Then I open http://localhost:4880.
3. Ask me what I want to work on. Make a room for it with `node raeume.mjs neu "Title" --worum "purpose"`,
   tell me which door to take, and ask me your first question.

Ask me before you install, publish or delete anything, or touch files outside this folder.
Speak my language. If something does not work with you, say so plainly.
```

To do it by hand, see [Getting started](#getting-started).

## The AI is not included

VibeWorldVR is a translation layer. It displays what you and your AI are working on, and the AI changes the room by writing small files into this folder. You need your own agent and account, and its provider bills the usage. Without an AI you can look around, fly through the universe and create the built-in objects.

You can talk to your AI in its own app, outside the room, or let it answer inside: `node agent.mjs` starts Claude Code, Codex or OpenCode for each sentence you say in a room. In the headset you lift your left wrist, look at the watch and speak, and the room can [read the answer aloud](docs/voice.md). For a longer conversation, use the [voice call of Claude Code](docs/voice-call.md). The AI only gets the files of that room and what you asked it to remember. It can neither run commands nor change files.

| | Works in this folder | Answers inside the room |
|---|---|---|
| Claude Code | yes, this project was built that way | not tried with real answers yet |
| Codex, OpenCode | should work, only partly checked | runs with a made-up model behind it, not tried with a real one |
| Others that read and write files | should work, not tried | needs [a small entry](docs/connect-an-agent.md#answer-inside-the-room) |

[Connect an agent](docs/connect-an-agent.md) says exactly what was checked. If you try one, please [tell me how it went](CONTRIBUTING.md).

## What you can do

**Rooms.** A room remembers one project: its purpose, its files, its map and the conversation. Say what you want to do and a new one appears. It also remembers its [style](docs/rooms.md#style), so that new things fit to what is there. A room can be [handed on as a file](docs/rooms.md) without what lies in it.

**Mind map and questions.** Your agent adds a point for each idea while you talk. If a new idea contradicts an older one, the older one turns orange and shows the reason. Questions appear as two to four glowing answers, and the map shows what each choice would change.

![The mind map with an example project](docs/mindmap.jpg)

**The quiet room.** Everything disappears except one question. Your answers become small lights on the horizon and go into the mind map. The AI is told to use your words, suggest nothing unasked and stop when you have had enough. [These rules](docs/ask-me.md) are plain text that works in any AI, even without a headset. More: [the quiet room](docs/quiet-room.md).

**The study room.** Drop PDFs, texts, tables and pictures onto the window and they stand around you as [readable pages](docs/sources.md). Touch a paragraph and ask about it, or have the room look for studies on a subject. A quotation lights up only if it really stands in the source. Your agent can also turn a table into [a landscape](docs/landscape.md), like the floor of the Atlantic in the example.

**The music room.** You play strings of light, and a landscape grows out of the notes: the piano raises mountains, the harp plants trees.

![The music room: glowing trees, northern lights and mountains above still water, in front a row of strings made of light](docs/music-room.jpg)

**Universe.** You travel from an atomic nucleus to the largest structures we know, many of them drawn from real data.

**Rounds and portals.** You hand a task to your agent, mark what should change in the result, and the next version hangs beside the old one. Pictures and live websites open as floating windows.

**Surroundings.** Four environments, [a companion](docs/companions.md) that comes along into every room as an orb, a raven, a lion, a galaxy or a swarm, eight objects to create, and music. [Build your own environment](docs/make-an-environment.md).

<img src="docs/uebersicht.jpg" width="480" alt="Four of the companions, the eight objects and the four moods of the lake">

What I would like it to become is a development environment in VR, where you take an app from the first idea to a working version. Only the first pieces of that exist.

## Getting started

1. Install [Node.js](https://nodejs.org), version 20.11 or newer, and Chrome.
2. Download this project (green button "Code", "Download ZIP") and extract it.
3. On Windows, double-click `Start VibeWorldVR.cmd`. Elsewhere run `node server.mjs` in the folder and open <http://localhost:4880> in Chrome.
4. Press "View on screen" to look around without a headset.

**In the headset:** the PC renders the room and [Virtual Desktop](https://www.vrdesktop.net/) streams it. It is a paid app by another developer (US$24.99 for Quest in December 2026) and the only way that has been used with a real headset, a Quest 3. Step by step: [In the headset](docs/headset.md).

### Controls

Each room adds its own actions and shows them when you arrive. These are always the same:

| | Controller | Hand | Screen |
|---|---|---|---|
| **pause: controls, white room, leave** | look at the watch on your left wrist and touch its face, or hold a stick pressed in | the same watch, or keep your flat right hand up | Esc |
| select | trigger | pinch | click |
| grab | hold trigger | hold a pinch | hold left button |
| stop, close | B or Y | flat right hand to the front | |

In most rooms you walk with the left stick or W A S D, turn with the right stick, and fly while holding A or X. There is no motion sickness protection. If you get sick easily in VR, start slowly. More: [controls](docs/controls.md).

## What has been tested

- **In a real Quest 3**, through Virtual Desktop: up to version 6.5. It felt smooth, but mostly ran at 65 frames per second instead of 72. I don't know why yet.
- **Only in an emulated Quest 3:** everything newer. That includes the white room, the pause, speaking by lifting the wrist, reading aloud, the universe, the study room, the music room, companions in every room, landscapes, rounds, the quiet room and the English version.
- **Hand tracking** works in the emulator. Through Virtual Desktop, only the controllers have arrived so far.
- **The rules of the quiet room** were tried in eight conversations in which an AI played the person, never with a real one.
- **Windows, Linux and macOS:** with every change, [automatic tests](https://github.com/Harlekin1337/vibeworldvr/actions/workflows/tests.yml) start the server, open the room in Chrome without a headset and show a portal.

## Privacy

- The server only accepts connections from your own PC, and in the browser only from the room itself. What is protected and what is not: [SECURITY.md](SECURITY.md).
- `gast.json` stores where you are in the room and where you look. The `.log` files store frame rates and errors. Both stay in this folder, and git ignores them.
- On Windows, `draht.ps1` measures how loud the app using your microphone is, so that the companion can move while your AI speaks. It does not record or send audio. To stop that, delete the file.
- Your rooms, with the files you put in and what was said there, are in `raeume/`. With `node agent.mjs` running, the provider of your AI receives what you say in a room and the files in it. OpenCode can use free models whose providers [may keep what you send](https://opencode.ai/docs/zen/), so choose the model yourself.
- `du/about-me.md`, if your agent keeps it, stays in this folder too. But an agent that runs on a company's servers reads it there, like everything you tell it.
- Portals open websites in a separate Chrome profile without your logins. Speech is recognised on your PC. "Search" sends the resulting text to DuckDuckGo, and looking for studies sends the search words to OpenAlex.

## Contributing

The [roadmap](ROADMAP.md) lists what I have in mind, and it can change. If you have an idea of your own, open an issue, send a pull request or fork the project. [CONTRIBUTING.md](CONTRIBUTING.md) has the details. I'm curious where this goes.

## What it is written in

Nearly everything is plain JavaScript, on top of Meta's Immersive Web SDK and three.js. One part is written in [Blood](https://github.com/anomalyco/blood), a young programming language: the flight of the sparks that draw a new object into the air, in [`blood/funken.blood`](blood/funken.blood). It is included as WebAssembly, so you do not need Blood to run the room.

## Licence

The code is under the [MIT licence](LICENSE). Sounds, models, star data and libraries have their own licences, listed in [CREDITS.md](CREDITS.md). Claude is a product of Anthropic, Codex of OpenAI. This project is not affiliated with them or with OpenCode.
