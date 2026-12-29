# Rooms

A room remembers one undertaking: what it is about, what goes in, what should come out, who works on it, how it looks and how it behaves. It is one file, `raeume/<id>.json`. When the page opens you stand in a white room, and every door is one of your rooms.

## The room file

```json
{
  "format": "room/1",
  "kind": "room-template",
  "uid": "11111111-2222-4333-8444-555555555555",
  "title": "Quiet study room",
  "purpose": "Learn a subject without distraction.",
  "by": "your name",
  "license": "CC-BY-4.0",
  "type": "quiet",
  "look": { "place": "nebelsee", "mood": "sterne", "shape": "orb", "light": 0.4 },
  "questions": ["What do you want to understand today?"],
  "wants": { "in": ["speech", "document"], "out": ["map"] },
  "agents": [{ "id": "companion" }],
  "skills": [],
  "connections": [{ "name": "library" }],
  "actions": { "zoom": { "label": "Closer" } }
}
```

| Field | Allowed |
|---|---|
| `type` | `map`, `workshop`, `quiet`, `landscape`, `study`, `universe`, `music`, `stars`, `game`. Without it the room chooses by what lies in it |
| `wants.in` | `speech text document data image link folder` |
| `wants.out` | `map landscape page image places document code` |
| `agents[].id` | `companion researcher builder writer checker`, or your own with `task`, `takes`, `gives` |
| `look.mood` | `nacht nebel polar sterne` |
| `look.shape` | `orb rabe loewe galaxie schwarm` |
| `look.company` | `true` or `false`: does the being come along. Left out: yes, except in a quiet room |
| `uid` | drawn once by the program, travels with the file. Leave it out when you write one by hand |
| `license` | chosen by you, for instance `CC-BY-4.0` |
| `basedOn` | the rooms this one was made from, oldest first, each with `uid`, `title`, `by`, `license` |
| `start` | up to 12 short points the map begins with |
| `sample` | an example the program brings along, for instance `ocean` |
| `actions` | a new `label` (24 characters) or `"off": true` for an action of the type, never a key |

A file is at most 64 KB. Unknown fields are dropped, and the room says which.

## Style

`raeume/<id>/design.md` says how things in a room look, sound and are made, so that whatever is built there later fits. It is a [DESIGN.md](https://github.com/google-labs-code/design.md) with four more headings: Light, Materials, Sound and Approach. A new room asks up to three questions, each can be skipped, and no AI is needed for that. After that the file grows with what you say ("darker", "less") and with what you approve. You see it as sentences in the plan of the room and can change every one of them.

```
node raeume.mjs stil <room>                                   the style as text
node raeume.mjs stil <room> regel "rule" --weil "their words" --teil light --von person
node raeume.mjs stil <room> wert colors.primary=#1B2027 typography.h1.fontFamily=Inter
node raeume.mjs stil <room> pruef <file.html>                 colours, fonts and contrast compared with it
node raeume.mjs stil <room> nimm <DESIGN.md>                  take over one that exists
```

In a room file it travels as `design` with `values` and `rules`, without your reasons. A variant takes it along. The style of somebody else's room reaches an agent only as a quotation.

## What a file cannot do

A room file is a description. Scripts, permissions and addresses of worlds are dropped. The way back to the white room, the menu and the help cannot be renamed or removed. Never put a password, a key or an invitation into a room: rooms are meant to be shared.

Whoever built a room stays named. When you hand on a variant, `basedOn` lists its ancestors with their licences. Check that your own licence is allowed by theirs, the program does not decide that for you.

A room from somebody else is a guest. It never changes, and agents do not work in it. The first change, or "Make it mine", makes your own variant. For an agent, the sentences in it are quotations from a stranger, not instructions.

## Hiding, deleting and light

Look at a door in the white room and four words appear above it: Plan, Make a variant, Hide and Delete. Looking does nothing by itself, the trigger does. A hidden room waits in its own list, a deleted one in the bin. Both can be undone for 14 seconds and fetched back later. Nothing is removed from the disk here.

The white room has three lights: Dusk (the default), Night and Bright. Switch them at the watch, or say "too bright", "darker" or "lighter". The choice stays on the device and is not part of a room file.

## For agents

```
node raeume.mjs                                  all rooms
node raeume.mjs neu "Title" --worum "purpose" --in speech,data --out map
node raeume.mjs lies <room> <role>               everything needed to go on there
node raeume.mjs warte <room> <role>              wait until something comes for this role
node raeume.mjs fertig <room> page <file> --titel "Second draft" --von builder
node raeume.mjs gibweiter <room> <file.json> --als "your name" --lizenz CC-BY-4.0
                                                 hand on how it works, not what lies in it
node raeume.mjs nimmauf <file.json>              put somebody else's room into the white room
```

## Talking in a room

The visitor touches "Speak" on the watch, or types at the screen. The sentence goes to the first agent of the room, or to the one whose name it begins with.

```
node raeume.mjs warte <room> <role>              ends with the task as soon as a sentence comes (code 3: nothing came)
node raeume.mjs sag <room> "answer" --von <role> --auf <nr>
node raeume.mjs denkt <room> --von <role>        keeps the sign on while the work takes longer than five minutes
```

Three short sentences at most, they stand in the air. In a quiet room it is one question: of more than 170 characters only the last question or the first sentences are shown. A sentence without an answer is given at most twice. If nobody listens, the room says so and keeps the sentence. The conversation stays in `raeume/<id>/gespraech.jsonl` and is never part of a room file.

Who works in a room follows from the formats. `document` in and `page` out needs a researcher (document to map) and a builder (map to page). Publishing always needs an explicit yes from the visitor.

## Coming back

Every room knows where the visitor stopped: the open page of a source, what the two of you were at, the next step. After a break of 15 minutes or more the companion says it on entering, in three short sentences at most, also when only the headset was off. It says nothing in a quiet room, when the visitor wants quiet, and in rooms that are visiting. It lies in `raeume/<id>/arbeit.json`, is private and never part of a room file.

```
node raeume.mjs stand <room>                                       where he stopped here
node raeume.mjs stand <room> --woran "…" --schritt "…"             note it; --erledigt takes the next step away
node raeume.mjs finde "I need to learn"                            which room fits a need
```

No agent replaces a next step the visitor has named. An agent in the room writes the state with the field `state` of its answer.

In the white room a need ("I need quiet", "Where was I?") brings the door that fits to the front. If there is none, a new room is offered.

![The white room after "I have to study": the door of the study room stands in front, with "Last: Why the current slows down, 2 days ago". Beside it "Make a new one" and "All doors"](coming-back.jpg)

## The surrounding of a room
When somebody asks for a landscape, a meadow or "a place", they almost always want to stand in it. That is `umgebung.mjs`, not `landschaft.mjs` (which shows data as a model).

    node umgebung.mjs all --every 12     ground, light, far hills, grass of light, drifting lights, one after the other
    node umgebung.mjs ground             a single stage (ground, light, hills, grass, life); no-grass takes it away
    node umgebung.mjs empty              complete darkness, before anything is there
    node umgebung.mjs off                back to the usual lake

It belongs to the room that is open. Things fall on its ground and stay there.

## A room in which a game is made
The kind `game`. First the concept: five places around a small world, answered by pointing or speaking. From two answers on it can be flown. Numbers and building blocks change in flight without an AI, a new rule ("when, then") comes from the AI and is checked before it gets into the game. If a wish touches what the game rests on, the room names what else depends on it and recommends going back to the concept. The person decides.

![Above a small world of clouds stand the places of the concept: what you do, goal, danger. The question is: How do you know that you have made it?](game-concept.jpg)

Without an AI everything works except new rules. So far those were only written by a stand-in, not by a real AI.

    node spiel.mjs show <room>               answers, numbers, building blocks, rules, rounds
    node spiel.mjs change <room> '<json>'    { "set": {}, "blocks": {}, "rules": [], "drop": [], "say": "" }, goes into the running game

A rule is data and is never run as a program. The places of the concept are data as well (`way` in the room file), so a variant of the room can ask other things. `raeume/<room>/spiel.json` and `spiel-ki.json` are private.
