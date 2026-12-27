# Portals

Put a small file into a folder, and a portal opens in front of the visitor with a picture, a live website or a drawing. "Search" on the watch opens one by voice.

## Show something
Folder `portale/` beside `server.mjs`. Put the picture there first, then `<name>.json`:
- `{"titel":"New raven","bild":"raven.jpg"}` a picture (jpg, png, webp, avif, in the same folder)
- `{"titel":"Raven","seite":"https://en.wikipedia.org/wiki/Common_raven"}` a website, also `http://localhost:…` for previews on this PC
- `{"titel":"Plan","seite":"plan.html"}` a drawing of your own (html, svg, gif). Black is transparent and the mist shines through, so use bright lines and bright type on nothing, at least 24 pixels high.
- Optional: `"form":"hoch"` (phone format), `"hell":true` (do not ask the site for its dark dress).
- Close it: the same file with `"zu":true`. If the visitor closes it, that is what the file says afterwards. A file is valid for two hours, and at most three portals are open at once.
- Replace a picture: overwrite the picture file, the portal follows.
- Show only what belongs to the conversation right now.

## Use it
Point and press the trigger, or pinch: click. Hold and drag, or right stick: scroll, and zoom in pictures. Take the edge or the bar: move it, with the stick nearer and farther. Cross, B or Y while pointing at it: close. Arrow: back.

## Safety
Websites run in a second Chrome with its own empty profile. It opens no ports, downloads nothing, is muted and ends with the server. Your own drawings run sealed off. Do not sign in there; there is no typing.
Speech is recognised on your PC only (`processLocally`). If the language is not installed there, nothing is sent and the portal says so. The search itself goes to DuckDuckGo.
