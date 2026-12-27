# VibeWorldVR

**A quiet room in VR. The AI asks. The answers are yours.**

A VR environment for the Quest 3 (WebXR). You develop ideas with an AI agent: it asks you about your project, writes your answers into a mind map around you, and shows you results you can mark and send back. Early tech demo.

The project opens at a lake under a nebula, as in the trailer. Press "Start in the quiet room" on the start page to go straight to [the quiet room](#the-quiet-room), or open <http://localhost:4880/?stille>.

[![You talk and your AI agent maps the idea as points of light. It asks a question and shows what each answer would change. You mark a spot on the first result and say what should be different. The next round hangs beside the last one.](docs/trailer-loop.webp)](docs/trailer.mp4)

**[Watch the trailer](docs/trailer.mp4)** (100 seconds, with sound), or [in 4K on YouTube](https://youtu.be/bcrTLWctf5w). It was recorded frame by frame in the running room with a simulated Quest 3, so it says nothing about the speed on real hardware. The controls, the display and the example page are real. The project is invented, and no AI is working live: the map entries, the question, the results and the reply to the mark were prepared, the remark was typed in instead of spoken, and the waiting time is cut.

I built this with Claude, most of it in one night (27 December 2026). I described what I wanted, Claude wrote the code. Please expect a tech demo. I'm publishing it because I hope it gives other people ideas. It´s kinda Fun to use it.

[Deutsch](README.de.md) · [Roadmap](ROADMAP.md) · [Build your own environment](docs/make-an-environment.md) · [Contributing](CONTRIBUTING.md)

## The AI is not included

VibeWorldVR is a translation layer. It displays what you and your AI are working on. You talk to the AI in its own app, outside the room, and the AI changes the room by writing small files into this folder. A waiting command tells the AI when you give it a task, mark a result or decide something in the room.

- **With an AI:** you need your own agent and account, and the agent needs access to this folder. I have only used Claude. Usage is billed by the provider of your AI.
- **Without an AI:** the room runs, and you can move around, create the built-in objects, play music and switch environments. The mind map, the questions and anything built on request need an agent.

You can talk to your AI in any language it understands. The texts in the room are English or German, and "Search" on the watch listens in that language. [Other languages](docs/add-a-language.md) can be added.

## The quiet room

![One question between two of your own sentences, above a dark horizon](docs/quiet-room.jpg)

Everything else disappears, only your hands or controllers stay. One question stands in front of you, and you answer out loud in the conversation with your AI. Your sentence turns into a small light on the horizon and goes into the mind map. If two of your sentences do not fit together, the AI puts them side by side and asks. At the end the core of it stands there in one sentence. The picture shows an invented conversation.

The AI is told to ask one question at a time, to use your words, to suggest nothing unasked and to stop when you have had enough. [These rules](docs/ask-me.md) are a plain text you can paste into any AI. They work without a headset and without this project.

You get there with "Start in the quiet room" on the start page or in the panel under Workshop. To see it without an AI, run `node stille.mjs spiel examples/kitchen-stories.json`. The room does not block notifications from your headset or your PC. More: [the quiet room](docs/quiet-room.md).

## What you can do

![The mind map with an example project](docs/mindmap.jpg)

**Mind map.** Your agent adds a point for each idea while you talk, and connects points that depend on each other. If a new idea contradicts an older one, the older one turns orange and shows the reason. You point at something to fly there and read the details. The picture shows the invented example that comes with the project.

**Questions.** The agent puts two to four answers in front of you as glowing spheres. You point at one and hold the trigger for a second. While you point, the mind map shows what this choice would make easier, harder or unnecessary.

**Rounds.** You hold a planned task for a second to hand it to your agent. The result opens as a window. You mark the spots you want changed, say one sentence to each and send it back. The next version then hangs beside the old one, with a line from each mark to what became of it. Your agent can also show up to three versions to choose from.

**Portals.** Pictures, drawings and live websites open as floating windows. You can click and scroll, but not type.

**Project landmarks.** Each part of a project gets a shape on the horizon that you can fly to. Tasks the agent is working on show up there as lights.

**Objects and companion.** You can create eight objects, for example a crystal or a paper boat, and grab, resize and delete them. Your AI has a visible shape, an orb, a raven, a lion, a galaxy or a swarm, that shows whether it is listening, working or waiting for you.

<img src="docs/uebersicht.jpg" width="480" alt="Four of the companions, the eight objects and the four moods of the lake">

**Music.** Background music, your own files or internet radio.

**It gets to know how you work.** If you like, your agent keeps [a short file](docs/growing-with-you.md) with the questions that helped you and the ones that did not. You can read, change and delete it.

What I would like it to become is a development environment in VR, where you take an app from the first idea to a working version. Only the first pieces of that exist.

## Your own environments

You can replace everything around you: sky, ground, lighting. Describe what you want to a coding agent, or copy the example file, change it and add one line to a list. [The guide](docs/make-an-environment.md) explains both.

Four environments are included, and you choose one on the start page. The default is a lake under a nebula, called Nebelsee. The pictures show the other three: a salt flat, which is the example to copy, a deep sea and a black hole.

![Salt flat, deep sea, black hole](docs/places.jpg)

## Getting started

You need [Node.js](https://nodejs.org) 20.11 or newer. There is nothing to install or build.

```
node server.mjs
```

Open <http://localhost:4880> in Chrome and press "View on screen" to look around without a headset. On Windows you can double-click `Start VibeWorldVR.cmd` instead, which does both steps.

### In the headset, with Virtual Desktop

The PC renders the room, and [Virtual Desktop](https://www.vrdesktop.net/) streams it to the headset. This is the only setup that has been used with a real headset (Quest 3).

You need:

- a Windows 10 or 11 PC with a VR-capable graphics card (mine is an RTX 2070 Super) and Chrome
- the PC connected by cable to a 5 GHz router, and the headset on the same network
- the Virtual Desktop app from the store of your headset. It is a paid app by another developer, US$24.99 for Quest in December 2026. "Virtual Desktop Classic" on Steam is a different product for older headsets
- the free Streamer app from [vrdesktop.net](https://www.vrdesktop.net/) on the PC

Steps:

1. Start Virtual Desktop in the headset and connect to your PC.
2. Double-click `Start VibeWorldVR.cmd` on the PC. It connects Chrome to Virtual Desktop directly, without SteamVR.
3. Press "Enter VR".

I have not tried Meta Quest Link, Steam Link or SteamVR. They may work, since the room uses standard WebXR. If you test one, please [let me know](CONTRIBUTING.md). This project is not affiliated with Virtual Desktop.

### Without a PC

The `public` folder also runs from any web host with https, for example GitHub Pages (a workflow is included and has to be started by hand). You open the page in the headset's browser and do not need Virtual Desktop. So far this has only run in the emulator. Mind map, questions, portals and project landmarks need the server, so they are missing there.

### Controls

| | Controller | Hand | Screen |
|---|---|---|---|
| select; open the panel at the companion | trigger | pinch | left click |
| create, after choosing an object in the panel | hold trigger, pointing at empty space | hold a pinch in empty space | hold left button |
| move, turn | left stick, right stick | hold a pinch and pull, with no object chosen | WASD, drag with right button |
| fly | hold A or X | pull upwards | space, C to go down |
| delete the held object, close a window | B or Y | shake it, or hold up your right palm | |
| watch | look at the back of your left wrist | same | |
| map of landmarks | turn your left palm up | same | |

There is no teleporting and no motion sickness protection. If you get sick easily in VR, start slowly.

## What has been tested

- **Quest 3 through Virtual Desktop:** up to version 6.5. It felt smooth, but mostly ran at 65 frames per second instead of 72. I don't know why yet.
- **Emulated Quest 3 only:** the raven guiding you around, the English version and rounds. A whole project with an agent has not been tried.
- **The quiet room** has only run in an emulated Quest 3. Its conversation rules were tried in eight conversations in which an AI played the person, never with a real one.
- **Hand tracking** works in the emulator. Through Virtual Desktop, only the controllers have arrived so far.
- **Environments:** only the lake has been seen in a headset. The deep sea needs about 1.4 times and the black hole 1.6 times as much graphics power.
- **Linux:** the server and the screen view run. **macOS** is untested.

## Connecting your AI

Open this folder with your agent, for example Claude Code. [CLAUDE.md](CLAUDE.md) tells it how the room works. There is no API key to enter, because the room does not call any AI service.

The guides, also for other agents: [quiet room](docs/quiet-room.md), [rounds](docs/rounds.md), [portals](docs/portals.md), [mind map](docs/concept-map.md), [hand gestures](docs/hands.md). The command names and the logs are in German. Claude is a product of Anthropic, and this project is not affiliated with Anthropic.

## Privacy

- The server only accepts connections from your own PC.
- `gast.json` stores where you are in the room and where you look. The `.log` files store frame rates and errors. Both stay in this folder, and git ignores them.
- On Windows, `draht.ps1` measures how loud the app using your microphone is, so that the companion can move while your AI speaks. It does not record or send audio. If you do not want that, delete the file.
- `du/about-me.md`, if your agent keeps it, stays in this folder too. But an agent that runs on a company's servers reads it there, like everything you tell it.
- Portals open websites in a separate Chrome profile without your logins. "Search" recognises speech on your PC and sends the resulting text to DuckDuckGo.

## Code

| Folder | |
|---|---|
| `public/kern` | the room. `raum.js` is the entry point, `umgebung` contains the environments |
| `public/vendor` | Meta's Immersive Web SDK with three.js |
| `blood` | the particle simulation, written in [Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly |
| `werkzeug` | scripts that generate the raven, the lion and the nebula |

Most names in the code are German, the comments are English. `node --test` runs the tests.

## Contributing

The [roadmap](ROADMAP.md) lists what I have in mind, and it can change. If you have an idea of your own, open an issue, send a pull request or fork the project. [CONTRIBUTING.md](CONTRIBUTING.md) has the details. I'm curious where this goes.

## Licence

The code is under the [MIT licence](LICENSE). Sounds, controller models and libraries have their own licences, listed in [CREDITS.md](CREDITS.md).
