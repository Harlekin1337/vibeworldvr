# Roadmap

What works, what I want to do next, and what is still open. This is a side project, so updates come irregularly: there are no dates, and the order can change. If something here interests you, you are invited to [work on it](CONTRIBUTING.md).

## Working today

"Emulator only" means it ran in a simulated Quest 3 and nobody has used it in a real one.

| | Used in a Quest 3 | Emulator only |
|---|---|---|
| Rooms | white room with doors, saved rooms, universe, study room, music room, an empty new room, a landscape growing around you, creating things with words, talking to the AI inside a room (Claude Code), thinking up a flying game and changing it while flying | the door that fits what you need, being told where you stopped, a first guide, from an idea to an app or website, topics in the study room, looking for studies, a game with constellations, handing a room on as a file, a style for each room, answers read aloud, listening along during a voice call |
| Environments | Nebelsee with four moods | deep sea, black hole, salt flat, landscapes from data |
| Companion | orb and raven, changing shape, moving along with the voice of the AI, raven landing on your hand | coming along into every room, teams, remembering what you ask for, raven showing you around, fetching objects |
| Objects | create, grab, throw | resize with both hands |
| Mind map and projects | mind map, landmarks, flying to them, answering questions, watch, portals | turning an idea from the mind map into a task, giving it to the agent, marking results, comparing with the version before, the quiet room |
| Input | controllers | hand tracking, one pause for every room, the controls shown in each room, the menu at the right wrist |
| Language | German | English |

## Next

- **Coming back, for real.** Say what you need and the right door steps forward, and a room [tells you where you stopped](docs/rooms.md#coming-back). Both are new. Missing: somebody who comes back after days with real work, and a real AI that keeps track of it.
- **Understanding what you mean.** The AI in a room now [weighs a second reading](docs/intent.md) before it builds, and asks when a mistake would cost minutes. If the room turns something down, the AI hears why and [may correct it once](docs/repair.md). A real AI has asked one question so far, and it was a fitting one. Correcting itself ran only with a made-up AI.
- **Better controls.** The pause and the display of the controls are new and have to prove themselves in a real headset. Pointing still has to be too precise.
- **Codex and OpenCode.** Both programs start and answer in a room, but only with a made-up model behind them. Missing: a real answer, Windows and macOS, and working in the folder for a whole project. [What was checked](docs/connect-an-agent.md#what-was-checked).
- **Stable 72 frames per second** on the PC.
- **Switching environments inside VR.** At the moment the page reloads, and the mood buttons keep the names from the Nebelsee.
- **The game room.** In a real headset it ran at 61 to 65 frames per second, not 72. Since then it has clouds with a body, rain and lightning, which nobody has seen in a headset yet. Snow and wind you can see are missing. New rules were only written by a stand-in, not by a real AI.
- **Something to see at once.** A wish stands there as a quick sketch, you go on, and the AI draws it finer in the background.
- **Building an app with a real AI.** The way from an idea to an app ran only with prepared answers. Missing after that: several screens in one app, real data, publishing.
- **Pointing while speaking:** "Make that one bigger." At the moment the last thing you named is meant.
- **More languages.** Each one is a single file. The English voice commands still need testing with real voices.
- **Study room with a real AI.** Reading, touching and looking up quotations are tested with example files, real questions and answers are not.
- **Voice.** In a real headset the room missed quiet sentences, and having a [voice call](docs/voice-call.md) beside the room was awkward, because both listen. Both are [changed](docs/calls.md) and have to prove themselves. Reading aloud has not been tried there.

## Mind map and development

- Try the quiet room with real people and real projects. So far an AI played both sides.
- Go back further than one version of an app. The last twelve are kept, but the room offers only the one before the last large rebuild.

## Later

- Run on the Quest without a PC. It starts in the emulator; the speed on a real Quest is unknown.
- New shapes for the companion on request, with different voices.
- Lighting that reacts to the music.
- Mixed reality, with the mind map in your actual room. Not looked into yet.
- A place to share rooms. Handing on a file works already.
- Two people in the same room. Not looked into yet.

## Related projects and a different goal

This is neither the first nor the only project in which a room listens and things come into being. What I know of, as of 29 December 2026:

- **[Vibe Coding XR](https://research.google/blog/vibe-coding-xr-accelerating-ai-xr-prototyping-with-xr-blocks-and-gemini/)** by Google turns a typed or spoken sentence into an interactive app for headsets, by its own account in under a minute. You can refine it and share it with a link. It is made for trying out ideas quickly, for developers and teachers, and it needs no knowledge of XR. The framework below it, [XR Blocks](https://github.com/google/xrblocks), is open source. At creating things quickly it is far ahead of this project.
- **[Conjure](https://github.com/Daniel-Oberlin/Conjure)** is a holodeck for the Quest 3. You speak, and an AI places objects, pictures and surroundings. Worlds are kept there too, and a room can have an agent of its own.
- **[School of the Ancients](http://schooloftheancients.com/)** is about learning. You ask, an AI professor answers aloud, and an exhibit is built for it. Lessons and progress are kept. It is open by invitation.

What I am after is a place for something that matters to you, whatever it is:

| The goal | Today |
|---|---|
| **A place you go back to.** The room knows where you were and picks you up there | notes, files, map and what was built are kept, and the room says where you stopped. So far only in the emulator |
| **The AI asks and thinks along** before it builds something | the questions and the rules for them are there. Inside a room a real AI has asked one question so far |
| **Very different rooms**, one for each thing you do | study, music, quiet, a game, stars and empty ones. The one that fits steps forward when you say what you need |
| **Your own agent** | Claude Code has worked in this folder for real. Codex and OpenCode are only partly checked |
| **Hands or controllers**, whichever fits the task: controllers where precision counts, as in flying, hands for thinking, reading and pointing. Both always stay possible | controllers work in a real Quest 3. Hands work in the emulator and have not arrived through Virtual Desktop yet |

If you know a project that belongs here, please open an issue.

## What this project is waiting for

Part of what I imagine depends on technology that other people are building right now. It is on its way, and I look forward to it. None of it is built into the room yet, unless it says so here. As of 29 December 2026:

| What is coming | What it could change here | Where it stands |
|---|---|---|
| **WebGPU in VR**, a newer way for a web page to use the graphics card | more light and particles at the same frame rate | in the browser of the Quest [since version 156](https://developers.meta.com/horizon/downloads/package/browser/156.0/). In Chrome [still behind experimental switches](https://xrblocks.github.io/docs/manual/WebGPU/), and this room runs in Chrome |
| **Whole places generated from a sentence or a picture** | a room could begin as a real-looking place instead of a sketch | they can be [exported and shown in a web page](https://docs.worldlabs.ai/marble/export/gaussian-splat/index.md), on a paid plan. Missing: a test of the frame rate in a headset, and things in them that react |
| **Decision models**, small AIs that only choose between given options | the room would understand at once whether you want to change something, ask something or leave | [the first open ones are out](https://thenewstack.io/nvidia-nemotron-decision-model/). The ones I looked at are too large to run beside VR on my graphics card, or not proven in German |
| **Teams of agents** that divide the work and check each other | see below | [experimental in Claude Code](https://code.claude.com/docs/en/agent-teams), switched off by default |
| **More written in [Blood](https://github.com/anomalyco/blood)** | lighter parts. There is already [a small browser without Chrome](https://github.com/context-dot-dev/blood-browser) that might show the websites in the portals one day | the flight of the sparks is written in it today. The browser is at a very early stage, can't do VR, and on Windows it can't be controlled from outside yet |

### From one agent to many

Today there is basically one agent. When you say something in a room, your AI program is asked once and answers. While it builds an app, it works on two parts at a time at most. The roles of a team are different instructions for the same program, and they don't talk to each other.

What I would like to get to, step by step:
1. **A quick decision first.** Something small sorts what you said, and only what needs thinking goes to the large AI. Today the large AI does [both in one answer](docs/intent.md).
2. **One that plans, several that build, one that checks.** You still talk to a single companion, which brings you a result or one question.
3. **Building blocks that stay.** What was made for one room and turned out well gets a description and can be used in the next one.
4. **Libraries that grow.** Out of the rooms and building blocks people keep, and later the ones they share.

More agents also cost more and make more mistakes together. So each step has to show that it is better than one good agent before it stays.

## Open questions

- When is a mind map in VR more useful than one on a screen?
- How much can the room show before it gets confusing?
- When may the AI interrupt you, and how?

If you have an opinion on any of these, please open an issue.
