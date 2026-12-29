# VibeWorldVR

**Fang mit nichts an. Sag, was du brauchst. Komm zurück, wann du willst.**<br>
Die KI fragt. Die Antworten sind deine.

Du stehst in einem leeren Raum und sagst, was du brauchst: einen Ort, um für eine Prüfung zu lernen, eine erste Fassung deiner App oder einfach Ruhe. Der Raum entsteht um dich herum, und er bleibt deiner. Kommst du durch seine Tür zurück, sind deine Notizen, deine Dateien und das Gebaute noch da. Mit der Zeit entsteht eine Bibliothek aus Räumen, jeder für etwas, das du wirklich tust.

VibeWorldVR läuft in Chrome auf deinem PC. Du siehst es in einer Quest 3 oder am normalen Bildschirm, und deinen KI-Agenten bringst du selbst mit. Es ist eine frühe Tech-Demo.

![Der weiße Raum in der Dämmerung mit acht Türen: ein See unter einem Nebel, eine Galaxie, der Studienraum, der Musikraum, der stille Raum, das Sternenmeer, der Spiele-Raum und eine leere Tür für einen neuen Raum](docs/white-room.jpg)

Du beginnst im weißen Raum. Jede Tür führt in einen Raum, in den du zurückkehren kannst, die leere ist für etwas Neues. Die übrigen liegen zum Umsehen bei.

**Was heute geht**
- **Ohne KI:** Sag „ein kleiner Wald am See“, und sofort wächst eine grobe Fassung, zusammengesetzt aus rund zwanzig Arten von Dingen. Deine Räume speichern sich von selbst. Du findest sie als Tür oder im Verlauf mit einem kleinen Bild ([Anleitung](docs/creating.md), englisch). Beim ersten Besuch zeigt dir ein kurzer Einstieg, wie es geht.
- **Zurückkommen:** Sag im weißen Raum „Ich muss lernen“, und die passende Tür tritt nach vorn. Nach einer Pause sagt dir die Gestalt, [wo du aufgehört hast](docs/rooms.md#coming-back) (englisch) und was du als Nächstes vorhattest.
- **Mit einem Agenten, der in diesem Ordner arbeitet:** Er kann neuen Code schreiben, während du im Raum bist. So hat Claude Code eine Berglandschaft um mich herum gebaut, während ich die Brille aufhatte.
- **Mit der KI, die im Raum antwortet:** Claude Code hat dort in Sekunden eine Landschaft aufgebaut, dazu etwas gefragt und ein Spiel geändert, während ich geflogen bin. Es setzt zusammen, was der Raum kennt, und schreibt keinen neuen Code. Der Weg vom Satz zur App lief bisher nur mit vorbereiteten Antworten.

Neuer Code von einem Agenten dauert Minuten, nicht Sekunden. Das Bild zeigt den ersten Weg, ohne KI.

![Der Satz „A mountain lake in the moonlight“ steht im weißen Raum. Aus seinen Funken wachsen Berge, Wasser und ein Mond, dann ist der Raum fertig](docs/sentence.jpg)

**Was geplant ist**
- Die KI im Raum baut Dinge, die es noch nicht gibt.
- Mehrere Agenten teilen sich die Arbeit, und du redest nur mit einem. Mehr in der [Roadmap](ROADMAP.md) (englisch).

**[Trailer ansehen](docs/trailer.mp4)** (100 Sekunden, mit Ton, englische Untertitel) oder [in 4K auf YouTube](https://youtu.be/bcrTLWctf5w). Er zeigt den See hinter der ersten Tür und ist älter als der weiße Raum. Aufgenommen wurde er mit einer simulierten Quest 3, das Projekt ist erfunden, die Antworten sind vorbereitet.

Ich habe das mit Claude gebaut, das meiste davon in einer Nacht (27. Dezember 2026). Ich habe beschrieben, was ich haben will, Claude hat den Code geschrieben. Die Steuerung ist noch ungelenk, nichts ist fertig, und ein guter Teil lief bisher nur in einer simulierten Quest. Ich veröffentliche es, weil ich hoffe, dass es andere auf Ideen bringt.

**Das hier ist ein Nebenprojekt**, neue Fassungen erscheinen also unregelmäßig. Jeder darf sich eingeladen fühlen, daran mitzuarbeiten: [so geht es](CONTRIBUTING.md) (englisch).

Die [englische README](README.md) ist ausführlicher. Roadmap und Anleitungen gibt es nur auf Englisch.

## Die KI ist nicht dabei

VibeWorldVR ist eine Übersetzungsebene. Es zeigt an, woran du mit deiner KI arbeitest. Mit der KI redest du in ihrer eigenen App, oder du lässt sie im Raum antworten (`node agent.mjs`). Sie verändert den Raum, indem sie kleine Dateien in diesen Ordner schreibt. Bevor sie im Raum etwas baut, überlegt sie, [wie dein Satz noch gemeint sein könnte](docs/intent.md) (englisch), und fragt nach, wenn ein Irrtum dich Minuten kosten würde.

Am schnellsten geht es so: Gib Claude Code, Codex, OpenCode oder einem anderen Agenten [diesen Text](README.md#give-this-to-your-agent). Dann weiß er, worum es geht, und richtet den Raum mit dir ein. Er spricht deutsch mit dir, obwohl der Text englisch ist.

- **Mit KI:** Du brauchst einen eigenen Agenten mit eigenem Konto, und er braucht Zugriff auf diesen Ordner. Ich habe bisher nur Claude benutzt. Codex und OpenCode laufen im Raum, bisher aber nur mit einem nachgestellten Modell dahinter ([was geprüft ist](docs/connect-an-agent.md#what-was-checked), englisch). Die Nutzung rechnet der Anbieter deiner KI ab. So [dockt ein Agent an](docs/connect-an-agent.md) (englisch).
- **Ohne KI:** Der Raum läuft. Du kannst dich umsehen, im Musikraum spielen, eigene Quellen lesen und einen leeren Raum mit ein paar Worten füllen. Für Rückfragen, Antworten und den Bau einer App brauchst du einen Agenten.

Mit deiner KI redest du in jeder Sprache, die sie versteht. Die Texte im Raum sind deutsch oder englisch, und „Suchen“ an der Uhr hört in derselben Sprache zu.

## Ein anderes Ziel

Auch andere erschaffen in VR Dinge mit Worten, und es lohnt sich, sie anzusehen: [Vibe Coding XR](https://research.google/blog/vibe-coding-xr-accelerating-ai-xr-prototyping-with-xr-blocks-and-gemini/) von Google, [Conjure](https://github.com/Daniel-Oberlin/Conjure) und [School of the Ancients](http://schooloftheancients.com/).

Google nennt sein Werkzeug einen Ablauf für schnelle Prototypen: Aus einem Satz wird eine App, in weniger als einer Minute. Wenn du das brauchst, nimm es. Hier ist das Ziel ein Ort, an den du mit einem Anliegen zurückkehrst. Die KI fragt, bevor sie baut, und der Raum weiß, woran du warst.

**Heute** behält ein Raum deine Notizen, deine Dateien und das Gebaute und sagt dir, wo du aufgehört hast. Das ist neu und lief nur in einer simulierten Quest 3. Eine echte KI hat im Raum bisher eine einzige Frage gestellt. [Der Vergleich im Einzelnen](ROADMAP.md#related-projects-and-a-different-goal) (englisch).

Hände und Controller sollen beide immer möglich bleiben, je nach Aufgabe. Hände sind bisher nur in einer simulierten Quest 3 geprüft, über Virtual Desktop kamen bis jetzt nur die Controller an.

## Was du tun kannst

![Die Mindmap mit einem Beispielprojekt](docs/mindmap.jpg)

- **Von der Idee zur App:** Sag „Ich will eine App, die mir sagt, wann der Regen aufhört“. Sofort steht ein großes Handy mit einem Umriss vor dir, und wenn `node agent.mjs` läuft, baut deine KI es Teil für Teil, während du weitererzählst. Heraus kommt eine Seite zum Ausprobieren mit Beispielinhalten, ohne echte Daten, und nichts wird veröffentlicht ([wie es geht](docs/making.md), englisch, [Bild](docs/app.jpg)).
- **Spiele-Raum:** Du denkst dir mit fünf Fragen ein kleines Flugspiel aus und kannst nach zwei Antworten abheben. „Schneller“ oder „mehr Ringe“ ändert es im Flug, sofort und ohne KI. Eine neue Regel schreibt deine KI, sie kommt ins laufende Spiel. In einer echten Quest 3 elf Minuten geflogen, mit 61 bis 65 statt 72 Bildern pro Sekunde. Werte ändern konnte die echte KI, eine neue Regel hat sie noch nicht geschrieben ([Bild](docs/game.jpg)).
- **Mindmap:** Dein Agent legt für jede Idee einen Punkt an, während ihr redet, und verbindet, was voneinander abhängt. Widerspricht eine neue Idee einer älteren, wird die ältere orange und nennt den Grund. Zeigst du auf einen Punkt, fliegst du hin und kannst die Einzelheiten lesen. Das Bild zeigt das erfundene Beispiel, das beiliegt.
- **Stiller Raum:** Ein stiller Raum in VR. Die KI fragt. Die Antworten sind deine. Alles andere verschwindet, nur deine Hände oder Controller bleiben. Vor dir steht eine einzige Frage. Du antwortest laut im Gespräch mit deiner KI, und dein Satz wird zu einem kleinen Licht am Horizont. Die KI soll immer nur eine Frage stellen, deine Worte benutzen, nichts ungefragt vorschlagen und aufhören, sobald du genug hast. [Diese Regeln](docs/ask-me.md) (englisch) kannst du in jede KI kopieren, auch ohne Brille. Bisher nur in einer simulierten Quest 3 und an Gesprächen geprüft, in denen eine KI den Menschen gespielt hat.
- **Rückfragen:** Der Agent stellt dir zwei bis vier Antworten als leuchtende Kugeln hin. Du zeigst auf eine und hältst den Trigger eine Sekunde.
- **Runden:** Du hältst eine geplante Aufgabe eine Sekunde und gibst sie damit dem Agenten. Das Ergebnis öffnet sich als Fenster. Du markierst die Stellen, die anders werden sollen, sagst zu jeder einen Satz und gibst es zurück. Die nächste Fassung hängt dann neben der alten. Bisher nur in einer simulierten Quest 3 geprüft ([Anleitung für den Agenten](docs/rounds.md), englisch).
- **Studienraum:** PDFs, Texte, Tabellen und Bilder stehen als Seiten um dich, nach Themen sortiert. Worum es geht, zeigt der Raum als Netz aus Begriffen, als Zeitstrahl, Maßstab oder Landschaft. Einen Absatz berühren und danach fragen, oder Studien suchen lassen. Zitiert die KI eine Quelle, leuchtet nur auf, was dort wirklich steht.
- **Musikraum:** Du spielst auf Saiten aus Licht, und aus den Tönen wächst eine Landschaft.
- **Universum, Sternenmeer und Landschaften:** Hinter einer Tür reist du vom Atomkern bis zu den größten Strukturen, die wir kennen, hinter einer anderen verbindest du Sterne, bis das Bild am Himmel aufwacht. Aus einer Tabelle macht dein Agent Hügel, um die du herumgehen kannst.
- **Portale:** Bilder, Zeichnungen und Websites öffnen sich als schwebende Fenster. Klicken und Scrollen geht, Tippen nicht.
- **Bereiche eines Projekts:** Jeder Teil bekommt eine Form am Horizont, zu der du fliegen kannst. Dort siehst du auch, woran der Agent gerade arbeitet.
- **Objekte:** Acht eingebaute Dinge kannst du erschaffen, greifen, werfen, vergrößern und löschen. Dein Agent kann neue ergänzen, während du im Raum bist.
- **Mitwachsen:** Wenn du magst, führt dein Agent eine [kurze Datei](docs/growing-with-you.md) (Anleitung englisch) mit den Fragen, die dir geholfen haben, und denen, die nervten. Du kannst sie lesen, ändern und löschen. Sie bleibt in deinem Ordner, aber ein Agent, der bei einem Anbieter läuft, liest sie dort mit.

Mein Wunsch ist, dass daraus eine Entwicklungsumgebung in VR wird, in der man eine App von der ersten Idee bis zur laufenden Fassung bringt. Davon gibt es bisher nur die ersten Teile.

## Eigene Umgebungen

Du kannst alles um dich herum austauschen: Himmel, Boden, Licht. Beschreib einem Coding-Agenten, was du willst, oder kopiere die Beispieldatei, ändere sie und ergänze eine Zeile in einer Liste. Beides erklärt [die Anleitung](docs/make-an-environment.md). Vier Umgebungen sind dabei, ausgewählt wird auf der Startseite. Standard ist der Nebelsee, das Bild zeigt die anderen drei: eine Salzebene (das Beispiel zum Kopieren), eine Tiefsee und ein Schwarzes Loch.

![Salzebene, Tiefsee, Schwarzes Loch](docs/places.jpg)

## Starten

Installiere [Node.js](https://nodejs.org) ab Version 20.11 und lade dieses Projekt herunter (grüner Knopf „Code“, dann „Download ZIP“) und entpacke es. Unter Windows genügt dann ein Doppelklick auf `Start VibeWorldVR.cmd`. Sonst `node server.mjs` aufrufen und <http://localhost:4880> in Chrome öffnen. „Am Bildschirm ansehen“ geht ohne Brille.

### In der Brille, mit Virtual Desktop

Der PC berechnet den Raum, [Virtual Desktop](https://www.vrdesktop.net/) überträgt ihn in die Brille. Nur auf diesem Weg lief der Raum bisher in einer echten Brille (Quest 3). Du brauchst:

- einen PC mit Windows 10 oder 11, VR-tauglicher Grafikkarte (bei mir eine RTX 2070 Super) und Chrome
- den PC per Kabel an einem 5-GHz-Router, die Brille im selben Netz
- die App Virtual Desktop aus dem Store deiner Brille. Sie ist ein kostenpflichtiges Programm eines anderen Entwicklers, 24,99 US-Dollar für die Quest (Dezember 2026). „Virtual Desktop Classic“ auf Steam ist ein anderes Produkt für ältere Brillen
- die kostenlose Streamer-App von [vrdesktop.net](https://www.vrdesktop.net/) auf dem PC

So geht es:

1. Virtual Desktop in der Brille starten und mit dem PC verbinden.
2. Am PC `Start VibeWorldVR.cmd` doppelklicken. SteamVR ist nicht nötig.
3. „In die Brille“ drücken.

Meta Quest Link, Steam Link und SteamVR habe ich nicht ausprobiert. Mit dem Hersteller von Virtual Desktop hat dieses Projekt nichts zu tun.

### Steuerung

Zeig auf die Gestalt und drück den Trigger, dann öffnet sich das Bedienfeld. Wähl dort unter „Erschaffen“ ein Objekt und halte den Trigger, während du ins Leere zeigst. A oder X halten fliegt, B oder Y löscht das gehaltene Objekt. Die Uhr am linken Handgelenk ist für alles, was überall gleich ist, das Menü am rechten für das, was dieser Raum kann. Was in einem Raum geht, zeigt er dir auch beim Betreten und in der Pause unter „Steuerung“. Es gibt keinen Schutz gegen Motion Sickness. Wenn dir in VR leicht schlecht wird, fang langsam an.

## Mitmachen

Die [Roadmap](ROADMAP.md) zeigt, was ich vorhabe und auf welche [neuen Technologien](ROADMAP.md#what-this-project-is-waiting-for) das Projekt wartet. Sie kann sich ändern. Hast du eine eigene Idee, mach ein Issue auf (gern auf Deutsch), schick einen Pull Request oder forke das Projekt. Näheres steht in [CONTRIBUTING.md](CONTRIBUTING.md). Sicherheitslücken bitte nicht als Issue, sondern [so](SECURITY.md). Ich bin gespannt, wohin dieses Projekt führt.

## Womit es geschrieben ist

Fast alles ist einfaches JavaScript, auf Basis von Metas Immersive Web SDK und three.js. Ein Teil ist in [Blood](https://github.com/anomalyco/blood) geschrieben, einer jungen Programmiersprache: der Flug der Funken, die ein neues Objekt in die Luft zeichnen ([`blood/funken.blood`](blood/funken.blood)). Er liegt fertig als WebAssembly bei, du musst Blood also nicht installieren.

## Lizenz

Der Code steht unter der [MIT-Lizenz](LICENSE). Klänge, Controller-Modelle und Bibliotheken haben eigene Lizenzen, aufgelistet in [CREDITS.md](CREDITS.md).
