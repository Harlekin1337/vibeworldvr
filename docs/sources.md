# Sources in a study room

A room of the type `study` shows the files you put into it as readable pages. You touch a paragraph, ask, and the answer appears beside it.

![The study room with the example: the floor of the Atlantic, and pages of text beside it](study-room.jpg)

- **Topics:** an overview stands in front of you when you enter. Choose a topic, or begin a new one. The Atlantic, the bee colony and the way into space are examples. Every topic is a room of its own (field `topic`), so sources, questions and picture stay apart.
- **Get a source without taking the headset off:** look for studies, take a file out of the folder `meine-quellen` next to `server.mjs`, or open a website and choose "Keep as a source". The room sees this one folder and nothing else on the computer.
- **Put something in from the computer:** drop a file onto the window of the room, or copy it into `raeume/<room>/ein/`. PDF, TXT, MD, CSV, JSON, PNG, JPG and WEBP, up to 25 MB each.
- **Read:** point at a sheet and pull the trigger. Turn pages with A and X, with the words under the page, with Page Up and Page Down at the screen, or say "next page" and "page 5".
- **Ask:** touch a paragraph. It comes closer, and whatever you say or type next is about it.
- **See what it is about:** terms become a net, dates a timeline, sizes a scale, tables a landscape. Touch a point to see its sentence, "Show in the text" opens the page. "View" changes the form.
- **Check:** when an agent names what its answer rests on, the room looks the words up in the source. Only what really stands there lights up.

The files stay on your computer. If an AI answers in the room, it reads the files of this room, and what it reads goes to its provider like everything else you give it.

## For agents

```
node quellen.mjs                                     sources, what is being read, where was asked
node quellen.mjs lies <source> [page]                the words of a source
node quellen.mjs zeig <source> <page> "quotation"    opens the page in front of the visitor
node quellen.mjs beleg <source> <page> "quotation"   lights up what an answer rests on
```

`raeume.mjs warte` prints the paragraph the visitor points at together with the question. After the first opening, `<file>.text.txt` holds the words of a file page by page.

## How it is built

| File | Does |
|---|---|
| `public/kern/quellen-text.js` | paragraphs from loose text, page layout for plain text, looking up quotations. Pure functions, tested in `test/sources.test.mjs` |
| `public/kern/quellen-leser.js` | a worker that opens files and draws pages with [PDF.js](https://github.com/mozilla/pdf.js) |
| `public/kern/quellen.js` | the sheets, the open page, pointing, the words beside it |
| `public/kern/begriffe.js` | reads terms, dates and sizes out of the text and lays them out. Pure functions, German and English, no AI |
| `public/kern/darstellung.js`, `darstellung.mjs` | the picture of a topic in the room, and on the server: which form, his choice, the check of what an AI arranged |
| `public/kern/themen.js`, `themen.mjs` | overview, ways to get a source, keyboard of light, and on the server: topics, the folder, websites |
| `stellen.mjs` | places that were marked or asked about, and the check of quotations |
| `quellen.mjs` | addresses of the server and the commands above |

Pages are drawn away from the main thread and reach the graphics card in strips, one per picture, so that the headset does not have to wait.

## The picture of a topic

![The bee colony as a net of terms above the lake: honey, workers, queen, nectar, waggle dance](topic.jpg)

Without an AI the program finds the terms itself and connects what stands in one sentence. If `agent.mjs` is running, the AI reads the sources of an own topic once, picks the form, gives its reason in one sentence, and names points and lines, each with file, page and quotation. `darstellung.mjs` looks up every quotation and leaves out what does not stand there word for word. Fewer than four proven points: the simple picture stays. Tests: `test/topics.test.mjs`.

An example is a folder in `beispiele/quellen/` with `de/`, `en/` and `thema.json` (its title in both languages).

## Limits

Scanned pages without a text layer can be seen, but no paragraph in them can be touched. PDFs load up to 400 pages. Links stand there as sheets and open as portals. There is no server on the version that runs on the headset alone, so there are no sources there.

## Looking for studies

"Find me studies on sleep and memory", or "Get a source", then "Look for studies": up to six papers from [OpenAlex](https://openalex.org) appear as sheets, usually only the abstract. Papers without an abstract and withdrawn papers are left out. Where OpenAlex names a free PDF, "Get the full text" brings it in. The next search clears away finds nobody used.

- `papiere.mjs` asks OpenAlex from the little server, so it works with every AI program and without one. An AI only suggests the search words (field `search` in its answer), and only right after the visitor asked for studies.
- A few searches a day work without a key. For more, open `http://localhost:4880/papersuche.html` and paste a [free key](https://help.openalex.org/api/authentication/). It is stored in `openalex-schluessel.txt` next to `server.mjs`, is ignored by git, and no address gives it back.
- What leaves the computer: the search words and the key, to OpenAlex, and for a full text the request to the site that holds the PDF. PDFs come over https only, up to 25 MB, never from addresses inside the local network.
- Tests: `test/papers.test.mjs`, against a small stand-in for the service.
