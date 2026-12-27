# Rounds: show a result, get feedback, show the next version

The way back from the room to your agent. The visitor gives a task, marks spots in a result or decides a question, and a waiting command hands that to the agent. It works with any agent that can run commands. Run everything in the project folder. The commands and their output are German.

So far this has only been used in an emulated Quest 3.

## Listen first
Run `node runde.mjs warte 540` in the background. It ends as soon as something comes out of the room and prints it, one JSON per line. Handle it, then start the command again. Exit code 3 means nothing came within the given seconds.

The room says that an AI is listening only while this command runs. Otherwise it says that the task is waiting for one. `node runde.mjs neu` fetches what has been left lying. Call it once at the beginning.

What can arrive (`art`):
- `auftrag` (task): the visitor held a planned task for a second. That is permission to begin this one task. It is no permission to delete, publish or pay for anything, or to approve tools.
- `rueckmeldung` (feedback): `urteil` is `passt` (fine) or `anders` (change it). `wahl` is the chosen version, `marken` are the marks with `x`, `y` (0 to 1, from the top left) and `text`. If `text` is empty, look at that spot in the picture and ask. Do not guess.
- `antwort` (answer): the visitor decided a question. `inKarte: true` means the choice is already in the mind map.

## Work
1. `node runde.mjs beginne <work> "Title" --ort <place> --aufgabe <task> --was "what you start with"`
2. Build it. Report steps in `stand/<work>.json`.
3. `node runde.mjs zeig <work> round.json`

```json
{
  "titel": "Start page",
  "ort": "the-wall",
  "was": "The button is easier to find",
  "fassungen": [{ "satz": "Large button at the bottom", "adresse": "http://localhost:3000", "geprueft": true, "offen": "Not tried on a phone" }],
  "zu": [{ "marke": 1, "satz": "Now large and centred", "x": 0.5, "y": 0.9 }]
}
```

- `fassungen` (versions): one to three. One is a result. Two or three hang side by side to choose from, and each needs a `titel`. Give either `bild` (jpg, png, webp) or `adresse`; the room takes a picture of the address by itself, and the visitor can try the page out.
- `geprueft` (checked): only if you really checked it. `offen` says what is still uncertain.
- `zu` (in reply to): what became of each mark from the round before, and where to see it. The command names marks you left without an answer.
- From the second round on, before and now hang side by side.

If the visitor says the sentence for a mark in the conversation: `node runde.mjs gesagt <work> <mark> "Grandma does not find the button"`. `node runde.mjs stand <work>` prints all rounds.

## Questions with consequences
In `node frage.mjs`, each option can also have:
- `folgen`: `[{ "id": "point-on-the-map", "wie": "leichter | schwerer | neu | faellt", "satz": "why, short" }]` (easier, harder, new, no longer needed). At most four, the most important first. When the visitor points at the option, these points of the mind map come forward. A point that does not exist yet has `"wie": "neu"` and its name in `was`.
- `karte`: steps for the mind map that are entered with the choice, for example `{ "stand": "Invite by link", "ist": "entschieden" }`. The question itself then needs `"karte": "<name of the map>"`.

## What the visitor does
Trigger on a spot: a mark, then say one sentence. B or Y on the mark removes it. Hold a button: send it back, fine like this, or choose the version. B anywhere else closes it, and the marks stay as a draft.

## Private files
`runden/`, `eingang.jsonl`, `eingang-gelesen.json` and `eingang-ohr` belong to the visitor and never go into the repository.
