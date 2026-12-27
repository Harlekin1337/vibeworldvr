# Add a language

1. Copy `public/kern/sprachen/en.js`, for example to `fr.js`.
2. Translate the right-hand side of each line. The left-hand side is the German text from the code and must stay as it is. `{0}` is filled in while the room runs.
3. Translate the spoken commands at the end of the file. What each pattern means is explained in `de.js`.
4. Add a line to the list in `public/kern/sprache.js`:
   ```js
   fr: { name: 'Français', hoert: 'fr-FR', lade: () => import('./sprachen/fr.js') },
   ```

What you leave out appears in English. The room takes the language the visitor picked, then the one in `sprache.txt` beside `server.mjs` (one word, such as `de`), then the language of the browser, then English.

Still German everywhere: the logs and the text output of `konzept.mjs`.
