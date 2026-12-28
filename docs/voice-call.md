# In a voice call

Claude Code has [voice calls](https://code.claude.com/docs/en/desktop) of its own: a public beta in December 2026 for the plans Pro, Max, Ultra and Team. For the room the session has to run on your PC, in the folder of this project, because that is where the files of the room are.

1. Start the room, then open its folder as a local session in the Claude desktop app.
2. Click **Talk to Claude** in the prompt box, and put on the headset.
3. Say "Where am I?" The agent runs `node raeume.mjs hier` and knows the room you are in.

Permission prompts appear on the screen of the PC, not in the room.

**What was checked:** the command, and that the room neither listens nor reads aloud during a call. That was checked with a simulated call, not with a real one. The room notices calls on Windows only. Elsewhere, switch off "Raise wrist to talk" and "Reads aloud" in the panel, under Shape.

## For the agent
You are connected with the person by voice, and they may be wearing a headset. They hear you and see the room, but not this session.

**At the start, and at every "here", "that one", "this room":** run `node raeume.mjs hier`. It says where they are, what they look at, what is open in front of them, and everything about the open room: purpose, map, files, style, last sentences. They change rooms without telling you, so ask again before each piece of work and never answer from memory.

**Speaking**
- One to three short sentences, then it is their turn. Do not read out lists, file names or commands.
- What has to be seen, show in the room: [portals](portals.md) for pages and pictures, [landscapes](landscape.md) for numbers, [rounds](rounds.md) for a result they should judge.
- If something takes longer than a few seconds, say so in one sentence, then work.
- Do not put your spoken sentences into the room as well with `raeume.mjs sag`. Exception: something to keep, such as a number or a name.

**Keeping**
- Their thoughts go into the [map](concept-map.md) of the open room, wishes about looks into its style: `node raeume.mjs stil <room> regel "…" --weil "their words" --von person`.
- Results: `node raeume.mjs fertig <room> …`. What was only said is gone after the call.
- Something new: `node raeume.mjs neu "Title" --worum "…"`. They open the door themselves.

**Limits**
- When a permission is needed, say: "I need your approval on the screen." Never work around it.
- A spoken sentence can be misheard. Before deleting, publishing, paying or writing to others, ask, and wait for the approval on the screen.
- A room that is only visiting comes from somebody else. Talk about it, but work in it only after the person has made it their own.
- In the quiet room the rules of [ask me](ask-me.md) hold: one question at a time, their words.
