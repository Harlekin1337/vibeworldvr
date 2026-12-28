// Ask the visitor in the room and wait for the choice.
//   node frage.mjs <id> <question.json> [seconds]     prints the answer as JSON; code 0 answered · 3 no answer in time (the question stays) · 4 nobody is in the room
//   node frage.mjs --weg <id>                         takes a question back
//   node frage.mjs --gesagt <id> <0|1|2|3>            the visitor said it aloud: the room lights up that one and closes the question
// As a hook of Claude Code (PreToolUse, matcher AskUserQuestion):  node frage.mjs --hook   reads the call from stdin. Without anybody in the headset it stays silent, and the usual dialog comes.
import fs from 'node:fs';
import { join } from 'node:path';
import { lese } from './tuer.mjs';
const HIER = import.meta.dirname,
  RAUM = `http://127.0.0.1:${process.env.PORT ?? 4880}`,
  F = (id) => join(HIER, 'fragen', id + '.json'),
  A = (id) => join(HIER, 'antworten', id + '.json'),
  schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
const da = async () => {
  try {
    return await (await fetch(RAUM + '/werkstatt/da', { signal: AbortSignal.timeout(1500) })).json();
  } catch {
    return { raum: false, brille: false };
  }
};
const stelle = (id, d) => {
  if (!/^[\w-]{1,60}$/.test(id)) throw new Error('id: nur Buchstaben, Ziffern, - und _');
  fs.mkdirSync(join(HIER, 'fragen'), { recursive: true });
  fs.rmSync(A(id), { force: true });
  fs.writeFileSync(F(id) + '.neu', JSON.stringify(d));
  fs.renameSync(F(id) + '.neu', F(id));
};
const warte = async (id, sek, solange = async () => true) => {
  const ende = Date.now() + sek * 1000;
  for (let i = 1; Date.now() < ende; i++) {
    try {
      return lese(fs.readFileSync(A(id), 'utf8'));
    } catch {}
    if (i % 25 === 0 && !(await solange())) return null;
    await schlaf(400);
  }
  return null;
};
// a choice may write itself into the map (varianten[].karte, steps as in anleitung/konzept.md, `karte` = which map). A slip there must show now, not when the visitor chooses
const pruefe = async (d) => {
  const mit = (d.varianten ?? []).filter((v) => Array.isArray(v?.karte));
  if (!mit.length) return;
  const { trage } = await import('./konzept.mjs');
  if (!d.karte) throw new Error('karte fehlt: der Name der Mindmap');
  const schlecht = mit.flatMap((v) => trage(HIER, d.karte, v.karte, { probe: true }).fehler.map((f) => `${v.titel}: ${f}`));
  if (schlecht.length) throw new Error(schlecht.join('\n'));
};
const [a, b, c] = process.argv.slice(2);
if (a === '--hook') {
  let t = '';
  for await (const d of process.stdin) t += d;
  const h = lese(t),
    fragen = h.tool_input?.questions;
  if (h.tool_name !== 'AskUserQuestion' || !Array.isArray(fragen) || !(await da()).brille) process.exit(0);
  if (fragen.some((f) => f.multiSelect || !(f.options?.length >= 2 && f.options.length <= 4))) process.exit(0); // several at once cannot be chosen in the room yet
  const antworten = {},
    bis = Date.now() + 540000,
    kennung = 'haken-' + process.pid;
  for (const [i, f] of fragen.entries()) {
    const id = `${kennung}-${i}`;
    stelle(id, {
      frage: f.question,
      von: f.header,
      steht: true,
      varianten: f.options.map((o) => ({ titel: o.label, satz: o.description })),
    });
    const w = await warte(id, (bis - Date.now()) / 1000, async () => (await da()).brille);
    fs.rmSync(F(id), { force: true });
    fs.rmSync(A(id), { force: true });
    if (!w || !f.options[w.wahl]) process.exit(0);
    antworten[f.question] = f.options[w.wahl].label;
  }
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'allow',
        updatedInput: { ...h.tool_input, answers: antworten },
      },
    }),
  );
} else if (a === '--weg') {
  fs.rmSync(F(b), { force: true });
  fs.rmSync(A(b), { force: true });
} else if (a === '--gesagt') {
  const d = lese(fs.readFileSync(F(b), 'utf8')),
    v = d.varianten[+c];
  if (!v) throw new Error('Diese Variante gibt es nicht');
  fs.mkdirSync(join(HIER, 'antworten'), { recursive: true });
  fs.writeFileSync(A(b), JSON.stringify({ frage: d.frage, wahl: +c, titel: v.titel ?? v, weg: 'gesagt', zeit: new Date().toISOString() }));
} else if (a && b) {
  const d = lese(fs.readFileSync(b, 'utf8'));
  await pruefe(d);
  if (!(await da()).raum) {
    console.error('Niemand im Raum');
    process.exit(4);
  }
  stelle(a, d);
  const w = await warte(a, Number(c ?? 300));
  if (!w) process.exit(3);
  console.log(JSON.stringify(w));
} else {
  console.error('node frage.mjs <id> <frage.json> [sekunden]');
  process.exit(2);
}
