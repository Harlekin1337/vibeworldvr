# The mind map

![A point seen from close up](mindmap-close.jpg)

To try it, copy `examples/photo-wall.jsonl` to `konzept/photo-wall.jsonl` (an invented app) and choose "Concept" on the watch.

## How an agent takes notes while the visitor talks
Beside `server.mjs`, one line per thought. Every call prints the whole map as text; read it before the next step (it is also in `konzept/<map>.lies.md`). The commands and that text are German, the content can be in any language.
```
node konzept.mjs photo-wall app "Photo wall" --satz "Family pictures on one shared wall"
node konzept.mjs photo-wall thema "Storage" --satz "Where the pictures live" --bereich daten
node konzept.mjs photo-wall idee "Date taken" --zu "Storage" --satz "Every picture keeps its day"
node konzept.mjs photo-wall frage "Who may delete?" --zu "People" --satz "Only whoever hung it up?"
node konzept.mjs photo-wall weg "A year ago today" braucht "Date taken" --haengt 3 --weil "otherwise nobody knows what happened a year ago"
node konzept.mjs photo-wall fraglich "Pictures stay private" --durch "Invite by link" --weil "anyone with the link could see them"
node konzept.mjs photo-wall passt-noch "Date taken"
node konzept.mjs photo-wall entschieden "Date taken"
node konzept.mjs photo-wall zeig "Storage"
node konzept.mjs photo-wall baue "Storage"
```

| Word | Meaning |
|---|---|
| `thema`, `idee`, `frage`, `entscheidung`, `huerde` | topic, idea, question, decision, obstacle |
| `--satz`, `--text`, `--zu` | one sentence, details, belongs to |
| `weg A braucht / passt / widerspricht B --weil` | connection: A needs / fits / contradicts B, because |
| `--haengt 1..3` | how much would change if the other point falls: a trifle, noticeable, think again. This is the thickness of the strand |
| `passt-noch`, `fraglich --durch --weil` | still fits; doubtful, through what and why |
| `entschieden`, `offen`, `weg-damit` | decided, open again, drop it |
| `zeig`, `zeig alles` | fly the visitor there, or to the overview; only when they ask |
| `baue`, `baue alles` | a topic becomes a place in the workshop; only when the visitor says so |
| `--vorschlag` | the agent's own idea: it stays pale until the visitor agrees |
| `--bereich` | what it is about: `oberflaeche` interface, `daten` data, `anmeldung` sign-in, `logik`, `server`, `bild` picture, `klang` sound, `bewegung` motion, `figur` figure, `verbindung` connection, `pruefung` testing, `inhalt` content, `sonst` other |

An agent that can only write whole files puts `konzept/eingang/<any>.json` there with `{"karte":"photo-wall","schritte":[…]}`, steps like the lines in `examples/photo-wall.jsonl`.

### Rules for the agent
1. One thought, one point. Titles in the visitor's words, four words at most, plus one sentence.
2. Only what the visitor said or agreed to. Your own ideas get `--vorschlag`.
3. When a thought comes back, use the same title: the point grows heavier instead of appearing twice. Mind the hints about similar points at the end of the output (`eins "stays" "goes into it"`).
4. Connect two points only if you can finish the sentence "A needs B, because …".
5. **Check against the rest.** When something changes, the touched points are listed under "Noch gegenzuprüfen". Think each one through and write the outcome: `passt-noch` or `fraglich --weil`. If that raises a question, add it as a point below.
6. Write when a thought is finished, not sentence by sentence. At most 9 topics and 90 points.
7. "This here": `konzept/blick.txt` names the point the visitor is at.

## What you see
- Colour is the topic, shape is the kind: topics are small spirals, ideas clouds with a core, questions hollow and orange, decisions a bright cross, obstacles red spikes.
- The more an idea is worked out, the denser its core. Close up you can read what is still missing.
- A strand is as thick as the dependence is strong. `braucht`: particles flow from what has to be there first. `widerspricht`: red, torn in the middle.
- Changes run along the connections as a pulse. To be checked shimmers, doubtful is orange and loses particles.
- From far away you see only a dot, closer the title, and close up the details.

## Use it
Point roughly at a point and press the trigger briefly: fly there. Again: overview. Hold on a point: move it. Hold in empty air: move the map. Both triggers and pull apart: zoom. On the screen: click and mouse wheel.
