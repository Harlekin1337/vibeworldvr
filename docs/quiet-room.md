# The quiet room

![One question between two of your own sentences, above a dark horizon. The conversation is invented](quiet-room.jpg)

Everything is gone except dusk, a horizon and one light. You still see your hands or controllers. The light is the AI. It asks one question at a time. You answer out loud, in the conversation you are already having with your AI. Your sentence stands there for a moment, turns into a small light and settles at the horizon. With every thought it gets a little more like morning. At the end the lights rise and connect, with the core of it in one sentence below. Everything you said is in your mind map afterwards.

**In:** the door "Quiet room", or panel, Workshop, Quiet. Or `?stille` behind the address, or your AI opens it. **Out:** "Leave" on the watch, or the panel. **Too bright, too dark:** Dusk or Daylight in the same panel. **Music:** only long soft tones, quieter than usual; "Music off" stays off.

Point at the question and two words appear: *Next* (not this question) and *Enough* (stop asking). You can also just say it to your AI. Look at a light and its sentence comes back.

It does not block notifications, and we do not claim that it makes anybody more focused or creative.

## For the agent
Read [ask-me.md](ask-me.md) first: how to ask, when to stop. Then, in this folder:

```
node stille.mjs an <map> "Title"                     opens the room; <map> is the mind map that receives the thoughts
node stille.mjs zug --frage "When did this last happen?"
node stille.mjs zug --halte "Hands in the dye" --satz "Four people called while my hands were in the dye." --frage "What has kept you from it so far?"
node stille.mjs fertig --satz "The core in one sentence" --annahme "What nobody has checked" --schritt "The first step"
node stille.mjs karte                                on to the mind map · aus = back to the room
```

- Say the question at the same time, in the same words.
- `--halte` is the title of the thought, `--satz` the thought in the person's own words. If an answer brings nothing new, send only `--frage`.
- `--art annahme|entscheidung|frage|huerde` (assumption, decision, question, obstacle). Assumptions and questions show as an open ring.
- `--bezug "Title A;Title B"` puts two of their sentences beside the question. For contradictions.
- `berichtige "Title" --satz "…"` corrects, `vergiss "Title"` removes. At most twelve thoughts.
- `--annahme` and `--schritt` only if they came from the person.
- `node runde.mjs warte 540` in the background reports `stille` with `weiter` (next) or `genug` (enough) when somebody points at the words.
- Write in the language they speak. Never change music or place, never put anything else into the room unasked.

## Try it without an AI
`node stille.mjs spiel examples/kitchen-stories.json` plays a prepared conversation.
