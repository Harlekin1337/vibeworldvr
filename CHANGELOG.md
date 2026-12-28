# Changes

Newest first. What was taken out counts as much as what came in.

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
