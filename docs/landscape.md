# Landscapes from data

Any agent can lay numbers into the room folder, and the room turns them into a landscape that people can turn, enlarge, point at and ask about. It changes while they watch.

```
node landschaft.mjs show ocean                                          # the example: the floor of the Atlantic
node landschaft.mjs show sales.csv                                      # a table becomes hills, a column of years becomes time
node landschaft.mjs change beispiele/landschaft/ocean-gulf-stream.json  # only what is different
node landschaft.mjs say "Warm water from the south." --at gulf-stream   # an answer, right at the spot
node landschaft.mjs look iceland | time 2024 | play | state | off
node landschaft.mjs check my.json                                       # says what is wrong, changes nothing
node runde.mjs warte                                                    # wakes the agent when the visitor asks or assumes something
```

An agent that can only write files puts the description into `landschaft/<name>.json` and `{ "show": "<name>" }` into `landschaft/jetzt.json`. Later changes go into `landschaft/aendern.json`, for example `{ "change": {…}, "say": "…", "at": "iceland" }`. Mistakes are explained in `landschaft/fehler.txt`.

Without a headset: open `/landschaft.html` on the server of the room.

## The description

One JSON file of at most 1 MB, numbers and words only. It needs `title`, `source`, and `hills` or a `grid`.

| Field | Meaning |
| --- | --- |
| `title`, `source` | Both required. The source is always shown. |
| `real` | `true` only for measured numbers. Otherwise the room writes "Example, not measured". |
| `height` | `{ name, unit, range: [low, high], zero, digits }`. All optional. |
| `time` | `{ name, steps: ["2023", "2024"], at }`. With time, a value may be a list with one entry per step. |
| `grid` | `{ cols, rows, x, y, values, lights }`, at most 160 × 160. `values` is one list, row by row from the back to the front, or one list per step. `x` and `y` are `{ name, from, to, unit }` or `{ name, labels }`. |
| `water` | A height. Everything below it lies under water, and the coast is drawn. |
| `hills` | `[{ id, name, value, at: [x, z], size, note, opens }]`, at most 32. Without `at` they find their own place. `opens` names another landscape to go into. |
| `streams` | `[{ id, name, color, through: [hill ids] or path: [[x, z, height]], value: 0..1, reach: 0..1, note }]`, at most 8. Heights in the unit of the ground. |
| `marks` | `[{ id, name, at: [x, z] or cell: [col, row], note }]`, at most 24. |
| `links` | `[{ from, to, effect, delay }]`. When the visitor pulls one hill up, the assumption travels along these. |
| `translations` | `{ "de": { "Iceland": "Island" } }`. The room shows the words of its own language. What is not listed stays as written, and an `id` never changes. |
| `assumed` | `{ "berlin": { "value": 80, "step": "2024" } }`. Written by the room when the visitor pulls a hill, and kept with the landscape. The numbers themselves stay untouched. |

Places run from -10 to 10. `x` goes to the right, `z` comes towards the visitor. Colours: `ice`, `gold`, `rose`, `mint`, `lilac`, `white`.

In a change, an entry with a known `id` is updated, a new one is added, and `{ "id": "…", "remove": true }` takes it away.

## What comes back

`node runde.mjs warte` prints one line per event:

```json
{"art":"landschaft","was":"frage","landschaft":"ocean","ding":"iceland","name":"Iceland","satz":"Why is there land here?"}
{"art":"landschaft","was":"annahme","landschaft":"sales","ding":"berlin","wert":80,"schritt":"2024"}
```

`frage` is a question, `annahme` is an assumption: the visitor pulled a hill to that value.

## The example

The heights of `ocean` come from ETOPO1 (NOAA) and GMTED2010 (USGS), taken from the Terrain Tiles on AWS and averaged to a grid of 112 × 104. They are drawn about 140 times too steep. The path of the Gulf Stream is a sketch.
