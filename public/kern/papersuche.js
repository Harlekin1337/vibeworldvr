// The page where the key for looking up studies is put in. It goes to the little server on this computer and stays there; this page only ever learns whether there is one.
const DE = (new URLSearchParams(location.search).get('lang') ?? globalThis.HAUSSPRACHE ?? navigator.language ?? 'en').startsWith('de'),
  $ = (i) => document.getElementById(i);
const W = DE
  ? {
      titel: 'Papersuche im Studienraum',
      worum:
        'Der Studienraum sucht Studien bei OpenAlex, einem offenen Verzeichnis von Forschungsarbeiten. Ein paar Suchen am Tag gehen ohne Schlüssel, mit einem kostenlosen Schlüssel sind es rund tausend.',
      weg: [
        ['Bei OpenAlex ein kostenloses Konto anlegen: ', 'https://openalex.org/signup'],
        ['Den Schlüssel kopieren: ', 'https://openalex.org/settings/api'],
        ['Hier einfügen und speichern.'],
      ],
      feld: 'Schlüssel einfügen',
      los: 'Speichern',
      fuss: 'Der Schlüssel liegt nur auf diesem PC, in der Datei openalex-schluessel.txt. Er geht an OpenAlex und sonst nirgendwohin. Gib die Datei nicht weiter.',
      entf: 'Schlüssel entfernen',
      good: 'Gespeichert. OpenAlex nimmt den Schlüssel an.',
      unchecked: 'Gespeichert, aber noch nicht geprüft: OpenAlex war gerade nicht erreichbar.',
      key: 'OpenAlex nimmt diesen Schlüssel nicht an. Ist das Konto schon über die E-Mail bestätigt?',
      form: 'Das sieht nicht wie ein Schlüssel aus.',
      away: 'Der Schlüssel ist entfernt.',
      da: 'Ein Schlüssel ist eingetragen.',
      fehlt: 'Noch kein Schlüssel eingetragen.',
      weh: 'Der Server von VibeWorldVR antwortet nicht.',
    }
  : {
      titel: 'Looking for studies',
      worum:
        'The study room looks for studies at OpenAlex, an open index of research papers. A few searches a day work without a key, a free key allows about a thousand.',
      weg: [
        ['Create a free account at OpenAlex: ', 'https://openalex.org/signup'],
        ['Copy the key: ', 'https://openalex.org/settings/api'],
        ['Paste it here and save.'],
      ],
      feld: 'Paste the key',
      los: 'Save',
      fuss: 'The key stays on this computer, in the file openalex-schluessel.txt. It is sent to OpenAlex and nowhere else. Do not pass that file on.',
      entf: 'Remove the key',
      good: 'Saved. OpenAlex accepts the key.',
      unchecked: 'Saved, but not checked yet: OpenAlex could not be reached.',
      key: 'OpenAlex does not accept this key. Has the account been confirmed by e-mail?',
      form: 'This does not look like a key.',
      away: 'The key is removed.',
      da: 'A key is in place.',
      fehlt: 'No key yet.',
      weh: 'The server of VibeWorldVR does not answer.',
    };
document.documentElement.lang = DE ? 'de' : 'en';
document.title = W.titel + ' · VibeWorldVR';
for (const [i, t] of [
  ['titel', W.titel],
  ['worum', W.worum],
  ['los', W.los],
  ['fuss', W.fuss],
  ['weg_', W.entf],
])
  $(i).textContent = t;
$('key').placeholder = W.feld;
$('key').setAttribute('aria-label', W.feld);
for (const [t, u] of W.weg) {
  const li = document.createElement('li');
  li.textContent = t;
  if (u) {
    const a = document.createElement('a');
    a.href = u;
    a.target = '_blank';
    a.rel = 'noreferrer';
    a.textContent = u.slice(8);
    li.append(a);
  }
  $('weg').append(li);
}
const zeig = (t, key) => {
    $('sagt').textContent = t;
    $('weg_').hidden = !key;
  },
  schick = async (d) => {
    try {
      const r = await fetch('./quellen/schluessel', { method: 'POST', body: JSON.stringify(d) }),
        a = await r.json();
      zeig(W[a.said] ?? W.weh, a.key);
      if (['good', 'unchecked'].includes(a.said)) $('key').value = '';
    } catch {
      zeig(W.weh);
    }
  };
$('f').addEventListener('submit', (e) => {
  e.preventDefault();
  schick({ key: $('key').value });
});
$('weg_').addEventListener('click', () => schick({ away: true }));
fetch('./quellen/schluessel', { cache: 'no-store' })
  .then((r) => r.json())
  .then(
    (a) => zeig(a.key ? W.da : W.fehlt, a.key),
    () => zeig(W.weh),
  );
