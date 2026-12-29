# VibeWorldVR

**A quiet room in VR. The AI asks. The answers are yours.**

A VR environment for the Quest 3 (WebXR). You develop ideas with an AI agent: it asks you about your project, writes your answers into a mind map around you, and shows you results you can mark and send back. Early tech demo.

![The white room at dusk with eight doors: a lake under a nebula, a galaxy, the study room, the music room, the quiet room, the sea of stars, the game room, and an empty one for a new room](docs/white-room.jpg)

You start in a white room. The empty door is for your own project.

[![You talk and your AI agent maps the idea as points of light. It asks a question and shows what each answer would change. You mark a spot on the first result and say what should be different. The next round hangs beside the last one.](docs/trailer-loop.webp)](docs/trailer.mp4)

**[Watch the trailer](docs/trailer.mp4)** (100 seconds, with sound), or [in 4K on YouTube](https://youtu.be/bcrTLWctf5w). It is older than the white room and shows only the lake behind the first door. It was recorded with a simulated Quest 3, with an invented project and prepared answers.

I built this with Claude, most of it in one night (27 December 2026). I described what I wanted, Claude wrote the code. I'm publishing it because I hope it gives other people ideas. It´s kinda Fun to use it.

**This is a side project**, so updates come irregularly. Everybody is invited to work on it: [how to join in](CONTRIBUTING.md).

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

## The AI is not included

VibeWorldVR is a translation layer. It displays what you and your AI are working on, and the AI changes the room by writing small files into this folder. You need your own agent and account, and its provider bills the usage. Without an AI you can look around, play the music room, make a small flying game, read your own sources and fill an empty room with a few words.

You can talk to your AI in its own app, or let it answer inside: `node agent.mjs` starts Claude Code, Codex or OpenCode for what you say in a room. In the headset you lift your left wrist, look at the watch and speak, and the room can [read the answer aloud](docs/voice.md). There the AI only gets the files of that room and what you asked it to remember. It can neither run commands nor change files. For a longer conversation, use the [voice call of Claude Code](docs/voice-call.md).

| | Works in this folder | Answers inside the room |
|---|---|---|
| Claude Code | yes, this project was built that way | not tried with real answers yet |
| Codex, OpenCode | should work, only partly checked | runs with a made-up model behind it, not tried with a real one |
| Others that read and write files | should work, not tried | needs [a small entry](docs/connect-an-agent.md#answer-inside-the-room) |

[What exactly was checked](docs/connect-an-agent.md). If you try one, please [tell me how it went](CONTRIBUTING.md).

## What you can do

**Create with words.** A new room is empty and dark. Say "a small forest by the lake" and it grows out of sparks, even without an AI. [How it works](docs/creating.md).

**From an idea to an app.** Say "I want an app that tells me when the rain stops". With `node agent.mjs` running, your AI builds it part by part while you go on talking. You get a page you can try, with example contents. So far this ran only with prepared answers, as in the picture. [How it works, and how much it asks your AI](docs/making.md).

![A large phone made of light shows an app about the next dry gap in the rain, and the companion asks a question about it](docs/app.jpg)

**The game room.** Five questions make a small flying game, and after two answers you can take off. While you fly, "faster" or "add rings" changes the game at once, without an AI. A new rule such as "every third ring turns the flock into a ball" is written by your AI and joins the running game. [How it works](docs/rooms.md#a-room-in-which-a-game-is-made).

![Flying above clouds at sunset with a flock of white birds, rings of light ahead](docs/game.jpg)

**Rooms.** A room remembers one project: its purpose, its files, its map, its [style](docs/rooms.md#style) and the conversation. It can be [handed on as a file](docs/rooms.md) without what lies in it.

**Mind map and questions.** Each idea becomes a point while you talk. If a new one contradicts an older one, the older one turns orange and shows the reason.

![The mind map with an example project](docs/mindmap.jpg)

**The quiet room.** Everything disappears except one question. The AI is told to use your words, suggest nothing unasked and stop when you have had enough. [These rules](docs/ask-me.md) work in any AI, even without a headset.

**The study room.** Your PDFs, texts, tables and pictures stand around you as [readable pages](docs/sources.md), sorted by topic. A topic appears as a net of terms, a timeline, a scale or [a landscape](docs/landscape.md). Touch a paragraph and ask about it. A quotation lights up only if it really stands in the source.

**The music room.** You play strings of light, and a landscape grows out of the notes: the piano raises mountains, the harp plants trees.

![The music room: glowing trees, northern lights and mountains above still water, in front a row of strings made of light](docs/music-room.jpg)

**The universe and the sea of stars.** You travel from an atomic nucleus to the largest structures we know, or join stars until the figure in the sky wakes up.

**Rounds and portals.** You mark what should change in a result, and the next version hangs beside the old one. Pictures and websites open as floating windows.

**Surroundings.** Four environments ([build your own](docs/make-an-environment.md)), [a companion](docs/companions.md) that comes along as an orb, a raven, a lion, a galaxy or a swarm, and music.

<img src="docs/uebersicht.jpg" width="480" alt="Four of the companions, the eight objects and the four moods of the lake">

What I would like it to become is a development environment in VR, from the first idea to a finished app.

## Getting started

1. Install [Node.js](https://nodejs.org), version 20.11 or newer, and Chrome.
2. Download this project (green button "Code", "Download ZIP") and extract it.
3. On Windows, double-click `Start VibeWorldVR.cmd`. Elsewhere run `node server.mjs` in the folder and open <http://localhost:4880> in Chrome.
4. Press "View on screen" to look around without a headset.

**In the headset:** the PC renders the room and [Virtual Desktop](https://www.vrdesktop.net/) streams it. It is a paid app by another developer (US$24.99 for Quest in December 2026) and the only way tried so far. [Step by step](docs/headset.md).

### Controls

Each room adds its own actions, shows them when you arrive and keeps them in a menu at your right wrist. These are always the same:

| | Controller | Hand | Screen |
|---|---|---|---|
| **pause: controls, white room, leave** | look at the watch on your left wrist and touch its face, or hold a stick pressed in | the same watch, or keep your flat right hand up | Esc |
| select | trigger | pinch | click |
| grab | hold trigger | hold a pinch | hold left button |
| stop, close | B or Y | flat right hand to the front | |

In most rooms you walk with the left stick or W A S D, turn with the right stick, and fly while holding A or X. There is no motion sickness protection, so start slowly. More: [controls](docs/controls.md).

## What has been tested

- **In a real Quest 3**, through Virtual Desktop, on 28 December 2026: the white room, the universe, the music room, the study room, an empty new room with a landscape growing in it, and the raven on the hand. It mostly ran at 65 frames per second instead of 72, never below 60. I don't know why yet.
- **Only in an emulated Quest 3:** everything newer or not named above, such as creating with words, building an app, the game room, topics, speaking by lifting the wrist, reading aloud, rounds, the quiet room and the English version.
- **Hand tracking** works in the emulator. Through Virtual Desktop, only the controllers have arrived so far.
- **Windows, Linux and macOS:** with every change, [automatic tests](https://github.com/Harlekin1337/vibeworldvr/actions/workflows/tests.yml) start the server, open the room in Chrome without a headset and show a portal.

## Privacy

- The server only accepts connections from your own PC. What is protected and what is not: [SECURITY.md](SECURITY.md).
- `gast.json` stores where you are in the room and where you look. The `.log` files store frame rates and errors. Both stay in this folder.
- On Windows, `draht.ps1` measures how loud the app using your microphone is, so that the companion can move while your AI speaks. It does not record or send audio. To stop that, delete the file.
- Your rooms, with the files you put in, what was said there and a small picture of each, are in `raeume/`. With `node agent.mjs` running, the provider of your AI receives what you say in a room and the files in it. OpenCode can use free models whose providers [may keep what you send](https://opencode.ai/docs/zen/), so choose the model yourself.
- Portals open websites in a separate Chrome profile without your logins. Speech is recognised on your PC. "Search" sends the resulting text to DuckDuckGo, and looking for studies sends the search words to OpenAlex.

## Contributing

The [roadmap](ROADMAP.md) lists what I have in mind, and which [new technologies](ROADMAP.md#what-this-project-is-waiting-for) it is waiting for. If you have an idea of your own, open an issue, send a pull request or fork the project. [CONTRIBUTING.md](CONTRIBUTING.md) has the details.

## What it is written in

Plain JavaScript, on top of Meta's Immersive Web SDK and three.js. One part is written in [Blood](https://github.com/anomalyco/blood), a young programming language: the flight of the sparks that draw a new object into the air ([`blood/funken.blood`](blood/funken.blood)). It is included as WebAssembly, so you do not need Blood.

## Licence

The code is under the [MIT licence](LICENSE). Sounds, models, star data and libraries have their own licences, listed in [CREDITS.md](CREDITS.md). Claude is a product of Anthropic, Codex of OpenAI. This project is not affiliated with them or with OpenCode.
