# Contributing

This is a side project of mine. Updates come irregularly, and an answer can take a while. Everybody is invited to work on it.

You do not have to be able to program. I built most of this by describing it to an AI, so a good description helps as well.

- **Ideas:** open an issue, in English or German, and describe what you would like to see or do in the room.
- **Test reports:** tell me which headset you used, how it was connected and what went wrong. This helps most at the moment, because very little has been tested on real devices.
- **Another agent:** connect Codex, OpenCode or any other that is not Claude Code ([what is still open](docs/connect-an-agent.md#what-was-checked)) and write down where it got stuck. A real answer from one of them inside the room would be the first.
- **Environments:** send a pull request with a screenshot, or link to your own copy. [The guide](docs/make-an-environment.md) explains how to build one.
- **Forks:** the MIT licence lets you take the project in a different direction without asking.
- **Security problems:** please not as an issue, see [SECURITY.md](SECURITY.md).

## Change the code
```
git clone https://github.com/Harlekin1337/vibeworldvr
cd vibeworldvr
node server.mjs      the room, http://localhost:4880
node --test          the tests, about 15 seconds
```
There is nothing to install and nothing to build. Save a file in `public/kern` and reload the page. You can try nearly everything without a headset: "View on screen", then W A S D and the mouse. For VR without a headset, the [Immersive Web Emulator](https://chromewebstore.google.com/detail/immersive-web-emulator/cgffilbpcibhmcfbgggfhfolhkfbhmik) adds a simulated Quest to Chrome. The tests of this project used its engine, not the extension itself.

| Folder or file | |
|---|---|
| `server.mjs` and the `.mjs` files beside it | the small server, one file per subject. `tuer.mjs` decides who may ask |
| `public/kern` | the room. `raum.js` is the entry point, `umgebung` contains the environments |
| `agent.mjs`, `agenten.mjs` | let an AI program answer inside a room, and what each program may do |
| `public/vendor` | Meta's Immersive Web SDK with three.js, bundled |
| `blood` | the particle simulation, written in [Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly |
| `werkzeug` | scripts that generate the raven, the lion and the nebula, and the helper for the tests |
| `test` | runs on Linux, Windows and macOS with every push |

Names in the code are German, comments are English. The ones you meet most: `raum` room, `gestalt` / `ki` the companion, `karte` / `konzept` mind map, `werkstatt` workshop, `frage` question, `runde` round, `stille` quiet room, `draht` the line between server and room, `halle` the white room, `kern` the core with the pause, `gast` the person in the room, `ding` object, `ort` place, `lies` read, `schreibe` write, `nimm` take. New code may use English names.

Hand gestures are explained in [docs/hands.md](docs/hands.md), the controls of a room in [docs/controls.md](docs/controls.md).

## Pull requests
- Keep to one topic per pull request.
- `node --test` has to pass. If you fix a mistake, add a test that would have found it.
- A new address on the server is a `POST` if it changes something, and reads its input with `nimm` from `tuer.mjs`.
- No new dependencies, and nothing that loads from the net while the room runs.
- Name the source and licence of pictures, sounds and code that are not your own.
- Code written with an AI is fine. Please try it in the room before you send it, and say what you tried.
- Your contribution is published under the [MIT licence](LICENSE).

This repository is generated from the room I use myself. An accepted pull request is therefore carried over by hand, and your name stays on the commit.
