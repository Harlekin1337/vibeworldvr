// German. The words are the keys of all the other languages and stand in the code itself, so here are only the sentences the room understands.
export const worte = {
  // the list of environments has English names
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
  stille: /^(?:(?:geh(?:e)?|bring mich|wechsle?)\s+)?(?:(?:in|zu[mr]?)\s+)?(?:(?:den|die)\s+)?(?:stille[nr]?(?:\s+raum)?|ruhe|frag mich)$/i,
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
