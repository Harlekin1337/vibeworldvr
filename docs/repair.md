# Correcting once
The room checks everything the AI builds and leaves out what does not work. It used to do so without a word, and the AI went on believing that the thing stood there. Now the AI is told the reason and may correct it exactly once.

- **What is sent back:** steps with an unknown kind, shapes without parts, changes to things that do not exist, a full room; plans without a usable part or with colours nobody could read; parts that are empty, with broken CSS or with JavaScript that cannot be read; game rules that do not pass the trial flight. JavaScript is only read for this, never run, and whether it does the right thing is not checked.
- **Cost:** at most one further run for each piece, only when something was turned down. It counts towards `perHour` and is skipped when 80 % of that is used.
- **In a conversation** the answer comes at once and the correction after it. If the person has spoken again in the meantime, the new sentence counts.
- **If it still fails,** the AI is told with the next sentence, so that it does not claim something that is not there.

`node nachbessern.mjs aus` switches it off, `an` switches it on, without a restart (`repair` in `agent.json`).

Checked with `node --test` and a made-up AI that makes mistakes on purpose. It is not known yet how often a real AI needs it.
