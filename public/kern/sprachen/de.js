// German. The words are the keys of all the other languages and stand in the code itself, so here are only the sentences the room understands.
export const worte = {
  // the list of environments has English names
  'Was der Raum nicht selbst kennt, baut Claude, sobald es hier zuhört.':
    'Was der Raum nicht selbst kennt, braucht deine KI. Siehe „node agent.mjs“ in der README.',
  Environment: 'Umgebung',
  'Der Raum wird gebaut …': 'Wird geladen …',
  'Der Nebel zieht auf …': 'Umgebung wird geladen …',
  'Die Funken wachen auf …': 'Klang und Funken werden geladen …',
  'Nebelsee (lake and nebula)': 'Nebelsee',
  'Deep sea (experimental)': 'Tiefsee (experimentell)',
  'Black hole (experimental)': 'Schwarzes Loch (experimentell)',
  'Salt flat (the example to copy)': 'Salzebene (das Beispiel zum Kopieren)',
};
export const saetze = {
  // the companion: its names, calling it, sending it away, pointing (group 1 = at what), teams (group 1 = the name), remembering
  begleiter: {
    wer: { rabe: /^(?:kolk)?raben?$/, loewe: /^löwen?$/, orb: /^orb$/, galaxie: /^galaxie$/, schwarm: /^schwarm$/ },
    irgendwer: /^(?:begleiter|ki|dich|claude)$/,
    ruf: [
      /^(?:bitte )?(?:hole?|rufe?|bringe?|gib)(?:\s+(?:mir|mal|bitte|doch|her))*\s+(?:(?:den|die|das|meinen?)\s+)?([\p{L}]+)(?:\s+(?:her|herbei|hierher|zu mir|bitte|mal))*$/iu,
      /^(?:(?:du|hey|hallo)[, ]+)?([\p{L}]+)[, ]+(?:bitte |mal )*komm(?:\s+(?:bitte|mal|her|hierher|mit|zu mir))*$/iu,
      /^komm(?:\s+(?:bitte|mal|her|hierher|zu mir))*[, ]+([\p{L}]+)$/iu,
      /^ich (?:will|möchte|brauche) (?:den|die|das|meinen?) ([\p{L}]+)$/iu,
    ],
    weg: [
      /^(?:schicke?|bringe?)\s+(?:(?:den|die|das|meinen?)\s+)?(?:raben?|kolkraben?|löwen?|orb|galaxie|schwarm|begleiter|ki)\s+(?:weg|fort|heim)$/i,
      /^(?:(?:raben?|kolkrabe|löwe|orb|galaxie|schwarm)[, ]+)?(?:flieg weg|geh weg|lass mich (?:mal )?allein)$/i,
    ],
    zeig: [
      /^(?:[\p{L}]+, ?|(?:raben?|kolkrabe|löwe|orb|galaxie|schwarm) )?(?:bitte )?zeig(?:e|st)?(?: (?:du|mir|mal|bitte|doch|mit dem flügel|mit deinem flügel))*(?: (?:auf|zu[mr]?))?(?: (?:den|der|die|das|dem))? (.+)$/iu,
      /^(?:raben?[, ]+)?wo (?:ist|sind|liegt|steht|stehen|finde ich)(?: (?:hier|denn|der|die|das|den))* (.+)$/i,
    ],
    naechstes:
      /^(?:zeig(?:e)? mir )?(?:was (?:kommt|ist)(?: (?:jetzt|als))? (?:nächstes|dran)|(?:das )?nächste|was jetzt|wie geht es weiter|zeig mir was|zeig mir etwas)$/i,
    team: /^(?:(?:lade?|hole?|rufe?|bringe?|starte|nimm)(?: mir)?\s+)(?:(?:das|mein|meine|die)\s+)?(?:team|set|ki-set|ki set|agenten-set|agenten|gruppe)\s+(.+)$/i,
    merk: /^merke? dir(?: bitte)?(?: mal)?[,:]?\s+(?:dass\s+)?(.{4,})$/i,
    vergiss: /^vergiss (?:das|es) wieder$|^vergiss das$/i,
  },
  // close the portals · nothing after all
  zu: [/^(portal(e)? )?(schließe?n?|zumachen|zu|weg|fertig)( (das|alle|die) portale?)?$/i, /^mach(e)?( das| die)?( portale?)? (zu|weg)$/i],
  nichts: /^(abbrechen|abbruch|stopp?|nichts|egal|vergiss es)$/i,
  // "öffne spiegel punkt de": group 1 = the address, `punkt` = how a dot is said
  seite: /^(?:öffne|zeig(?:e)?(?: mir)?|geh(?:e)? (?:auf|zu))\s+(?:die (?:seite|website) )?(.+)$/i,
  punkt: 'punkt',
  // "such nach …": group 1 = what to look up
  suche:
    /^(?:bitte )?(?:such(?:e|en)?|google|schau(?:e)?|guck(?:e)?)(?: (?:mir|mal|bitte|im internet|im netz))*(?: nach)?\s+(.+?)(?: nach)?$/i,
  // "zeig auf …", "bring mich zu …": group 1 = a place
  zeigAuf:
    /^zeig(?:e|st)?(?: du)?(?: (?:mal|bitte|mir|mit dem flügel|mit deinem flügel))* (?:auf|zu[mr]?) (?:(?:den|der|die|das|dem) )?(?:ort )?(.+)$/i,
  reise:
    /^(?:bring(?:e)? mich|reise|flieg(?:e)?|geh(?:e)?|zeig(?:e)? mir)\s+(?:mal )?(?:zu[mr]?|nach|in|ins|auf)\s+(?:(?:den|der|die|das|dem)\s+)?(?:ort |bereich )?(.+)$/i,
  // while a landscape stands there: let it sink back · a question for the AI
  landschaftZu:
    /^(?:landschaft|daten)?\s*(?:schließen?|zumachen|zu|weg|fertig)(?:\s+(?:die\s+)?landschaft)?$|^(?:mach|schließe?|lass)\s+(?:die\s+)?landschaft(?:\s+(?:zu|weg|los))?$/i,
  landschaftFrage:
    /^(?:warum|wieso|weshalb|woher|was|wie|welche[rsn]?|wer|wann|ist|sind|kann|erklär(?:e)?)(?=\s)(?!.*\b(?:auf|bei|wäre)\s+-?\d)/i,
  // the study room: pages, the open source, a source by its name (group 1)
  quelleVor: /^(?:die )?(?:nächste seite|umblättern|blätter(?:e)?(?: um| weiter)?|seite weiter)$/i,
  quelleZurueck: /^(?:die )?(?:vorige|vorherige|letzte) seite$|^(?:blätter(?:e)? zurück|seite zurück|zurückblättern)$/i,
  quelleSeite: /^(?:(?:geh(?:e)?|spring(?:e)?|zeig(?:e)?(?: mir)?)\s+)?(?:(?:auf|zu|zur)\s+)?seite\s+(\d{1,4})$/i,
  // the overview of the topics, a new one, the ways a source comes in
  themenZeig: /^(?:bitte )?(?:(?:zeig|öffne)(?:e)?(?: mir)? )?(?:die |meine |alle )?themen(?: zeigen| öffnen)?$/i,
  themaNeu: /^(?:bitte )?(?:(?:beginne?|mach(?:e)?|erstell(?:e)?|leg(?:e)?) )?(?:ein )?neues thema(?: an| anlegen| beginnen)?$/i,
  quelleHol:
    /^(?:bitte )?(?:(?:eine )?(?:neue |weitere )?quellen? (?:holen|hinzufügen)|hol(?:e)?(?: mir)? (?:eine |eine neue |noch eine )?quelle)$/i,
  studien:
    /^(?:bitte )?(?:such(?:e|en)?|find(?:e|en)?|zeig(?:e)?|hol(?:e)?|gibt es)(?: (?:mir|uns|mal|bitte|nach|noch|weitere|neue|ein paar|die))*\s+(?:studien?|paper|papers|artikel|fachartikel|veröffentlichungen|literatur|forschung|forschungsarbeiten)\s+(?:(?:zu[rm]?|über|nach|für|von)\s+)?(.+)$/i,
  quelleZu:
    /^(?:(?:die )?(?:quelle|seite) (?:schließen|zu|weg|zurücklegen)|leg(?:e)? (?:sie|es|das|die (?:quelle|seite)) (?:zurück|weg))$/i,
  quelleOeffnen:
    /^(?:öffne|zeig(?:e)?(?: mir)?|lies|nimm)\s+(?:mal\s+)?(?:(?:die|das|den)\s+)?(?:quelle|datei|text|pdf|dokument|tabelle)\s+(.+)$/i,
  // where he stopped
  weiterDa: /^(?:(?:ok(?:ay)?|ja|gut|bitte)[, ]+)?(?:(?:mach(?:e|en wir)?|lies|lesen wir) )?weiter(?:lesen|machen)?(?: bitte| da| dort)?$/i,
  stille: /^(?:(?:geh(?:e)?|bring mich|wechsle?)\s+)?(?:(?:in|zu[mr]?)\s+)?(?:(?:den|die)\s+)?(?:stille[nr]?(?:\s+raum)?|ruhe|frag mich)$/i,
  // back to all the rooms · begin a new one · into a room by its name (group 1)
  raeume:
    /^(?:(?:geh(?:e)?|bring mich|zeig(?:e)?(?: mir)?|zurück|öffne)\s+)?(?:(?:zu|in|zu den|in den|ins)\s+)?(?:(?:alle|meine|die|den|das)\s+)?(?:n\s+)?(?:räume[n]?|hauptmenü|weiße[nr]? raum)$/i,
  // the light of the white room, only while he stands in it
  weissLicht: {
    darker:
      /^(?:(?:mach(?:e)? es |es ist |das ist |hier ist es )?(?:bitte )?(?:viel |etwas |ein bisschen |ein wenig )?(?:zu hell|dunkler)(?: bitte)?|(?:mach(?:e)? )?(?:das )?licht dunkler)$/i,
    lighter:
      /^(?:(?:mach(?:e)? es |es ist |das ist |hier ist es )?(?:bitte )?(?:viel |etwas |ein bisschen |ein wenig )?(?:zu dunkel|heller)(?: bitte)?|(?:mach(?:e)? )?(?:das )?licht heller)$/i,
    dusk: /^(?:licht )?(?:auf )?dämmerung$/i,
    night: /^(?:licht )?(?:auf )?nacht$/i,
    bright: /^(?:licht )?(?:auf )?hell$/i,
  },
  einstieg: /^(?:wie geht (?:das|es)(?: hier)?|so geht es|zeig mir,? wie (?:das|es)(?: hier)? geht|einstieg|einführung)$/i,
  ueberspringen: /^(?:überspringen|überspring das)$/i,
  neuerRaum:
    /^(?:(?:mach(?:e)?|öffne|starte|ich will|bau(?:e)?)\s+)?(?:mir\s+)?(?:einen?\s+)?(?:neue[nr]?|leere[nr]?)\s+(?:leeren\s+)?raum$/i,
  raum: /^(?:(?:geh(?:e)?|bring mich|öffne|betrete|wechsle?)\s+)(?:(?:in|zu[mr]?)\s+)?(?:(?:den|die|das|dem)\s+)?raum\s+(.+)$/i,
  konzept: /^(?:(?:wechsle?|geh(?:e)?|schalte?)\s+)?(?:(?:in|zu[mr]?|auf)\s+)?(?:(?:den|die)\s+)?konzept(?:modus|-modus| modus|stufe)?$/i,
  entwickeln:
    /^(?:(?:wechsle?|geh(?:e)?|schalte?)\s+)?(?:(?:in|zu[mr]?|auf)\s+)?(?:(?:den|die)\s+)?(?:entwickl(?:er|ungs)|entwickeln|bauen|werkstatt)(?:modus|-modus| modus|stufe)?$/i,
  menue: /^(?:öffne |zeig(?:e)?(?: mir)? )?(?:das )?(?:menü|bedienfeld)(?: öffnen| auf)?$/i,
  threads: /^(?:öffne |zeig(?:e)?(?: mir)? )?(?:die |alle )?(?:threads|übersicht|arbeiten)(?: zeigen| öffnen)?$/i,
  // the tour
  rundgang: [
    /^(bitte )?(führe?|fuehre?|zeige?) (mich|mir)( bitte| mal)?( (herum|rum|hier herum|hier rum|alles|den raum|die orte|durch den raum))$/,
    /^(rundgang|führung|mach(e)? (mit mir )?(einen|den) rundgang|starte (den|einen) rundgang)$/,
  ],
  ja: /^(ja|ja bitte|weiter|geht weiter|weiter gehts|weiter geht's|nächster ort|los|okay|ok)$/,
  nein: /^(nein|jetzt nicht|später|warte|moment)$/,
  ende: /^(stopp?|ende|schluss|abbrechen|rundgang (beenden|aus)|hör auf|genug)$/,
};
