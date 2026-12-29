# Security

## Report a problem
Please do not open a public issue. Use [Report a vulnerability](https://github.com/Harlekin1337/vibeworldvr/security/advisories/new). If that page does not open for you, open an issue that only says you found something, without any details. This is a hobby project, so an answer can take a few days. Only the newest version is maintained.

## What is protected, and how
The room is a small web server on your own PC, and an agent that writes files beside it.

- **Only this PC.** The server listens on `127.0.0.1` and refuses requests under any other name (DNS rebinding).
- **Only the room.** Other websites in your browser, and other programs' pages on the same PC, can neither read nor change anything. [`tuer.mjs`](tuer.mjs) checks every request before anything else sees it.
- **No foreign scripts.** A Content-Security-Policy allows scripts from this server only, and nobody can embed the page.
- **Portals** run in a second Chrome with an empty profile and its normal sandbox. It opens no port and refuses downloads. Drawings of the agent are sealed off from the room.
- **Texts from an agent** are shortened and drawn, never treated as HTML or code. A broken file is skipped.
- **Your files in a study room** are handed only to the room itself, never shown as a page of their own. PDFs are read by PDF.js in a separate thread, and scripts inside a PDF are not run.
- **Looking for studies** sends the search words to OpenAlex, and nothing else. An AI in the room can start a search only within ten minutes after you asked for studies. A file you put in could still influence which words it chooses. Full texts come over https only, as PDF, never from addresses in your own network. Your key is stored in `openalex-schluessel.txt`, and no address of the server gives it back.
- **An app or website that the AI builds for you** is treated as foreign. Scripts that load something, links and forms are taken out, the page runs sealed off in the portal browser, and every request it makes to the net is refused. `test/browser.test.mjs` checks the last one with a page that tries.
- **The folder `meine-quellen/`** is the only place on your PC whose files can be picked from inside the room. Links that lead out of it are not followed, and what you pick is copied.
- **Companions** are names, roles and a manner of speaking, never code. They remember only sentences you said yourself.
- **Answers inside a room** (`agent.mjs`), and building there: the AI program gets no commands, no writing and no internet, only the files of that one room and what you asked your companion to remember. How this is enforced for each program: [connect an agent](docs/connect-an-agent.md#answer-inside-the-room).
- **Speech** is recognised in Chrome on your PC and read aloud on your PC. If the words for your language are missing there, nothing is sent anywhere. The voice you can add (`stimme/`) is a program by others and runs with your rights.
- **Recording of hand movements** is off until you switch it on in a terminal, ends after 30 minutes at the latest, and the room shows that it runs. The files stay in `handspuren/`.
- **Listening along during a call** is off until you switch it on. The words are recognised in Chrome on your PC, a sentence for the call is forgotten at once, and the last eight the room took stand in `ohr.json`.
- **Room files from others** are data. Scripts, permissions and unknown fields are dropped.
- **No dependencies to install.** What comes from others is in `public/vendor` and listed in [CREDITS.md](CREDITS.md).

A style rule reported by the AI counts as your own word only if its reason stands in what you said in that room. Otherwise it is marked as a suggestion.

`test/door.test.mjs` checks most of this on every change.

## What is not protected
- **Your agent can do what you allow it to do.** It runs outside the room. Files in `public/dinge` and `public/kern` are code that runs in the page, so let only an agent write there that you would let write code.
- **Other programs on your PC** can talk to the server and read the folder, like any of your files.
- **Websites in a portal** are ordinary websites. An agent that looks at them can be misled by what they say.
- **Do not make the server reachable from outside**, for example with a tunnel or by changing the address it listens on. It has no login.
- **Live radio and portals** contact the servers of the stations and websites. "Search" sends the recognised text to DuckDuckGo.
