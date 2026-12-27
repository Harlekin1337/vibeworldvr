// Keeps the little server running and swaps it while the room stays open: whoever changes server.mjs, draht.mjs, werkstatt.mjs or tausch.mjs writes the file `neustart` (any content) last.
// The new server has to prove itself on another port first; if it does not start, the old one simply goes on. The room itself notices nothing but a line that connects again.
// The result stands in dienst.log.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { join } from 'node:path';
const HIER = import.meta.dirname,
  SERVER = join(HIER, 'server.mjs'),
  ZEICHEN = join(HIER, 'neustart'),
  PORT = Number(process.env.PORT ?? 4880),
  PROBE = PORT + 1000,
  schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
const melde = (t) => {
    console.log(t);
    fs.appendFile(join(HIER, 'dienst.log'), `${new Date().toISOString()} ${t}\n`, () => {});
  },
  wann = () => fs.statSync(ZEICHEN, { throwIfNoEntry: false })?.mtimeMs ?? 0;
const starte = (port, stdio = 'inherit') =>
    spawn(process.execPath, [SERVER], { cwd: HIER, env: { ...process.env, PORT: String(port) }, stdio }),
  antwortet = async (port, sek) => {
    for (let i = 0; i < sek * 5; i++) {
      await schlaf(200);
      try {
        if ((await fetch(`http://127.0.0.1:${port}/stand.json`, { signal: AbortSignal.timeout(1000) })).ok) return true;
      } catch {}
    }
    return false;
  };
let kind = null,
  tauscht = false,
  ende = false;
const laufe = () => {
  const k = (kind = starte(PORT));
  k.on('exit', (c) => {
    if (k !== kind || tauscht || ende) return;
    melde(`Server beendet (${c}), startet neu`);
    setTimeout(laufe, 1500);
  });
};
async function tausche() {
  if (tauscht) return;
  tauscht = true;
  try {
    let klage = '';
    const p = starte(PROBE, ['ignore', 'ignore', 'pipe']);
    p.stderr.on('data', (d) => {
      klage = (klage + d).slice(-600);
    });
    const gut = await antwortet(PROBE, 8);
    p.kill();
    if (!gut) return melde('neuer Server startet nicht, der alte bleibt: ' + klage.replace(/\s+/g, ' '));
    const alt = kind;
    await new Promise((r) => {
      if (alt.exitCode !== null) return r();
      alt.once('exit', r);
      alt.kill();
    });
    laufe();
    melde((await antwortet(PORT, 8)) ? 'neuer Server läuft' : 'neuer Server antwortet nicht');
  } finally {
    tauscht = false;
  }
}
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP'])
  process.on(s, () => {
    ende = true;
    kind?.kill();
    process.exit(0);
  });
laufe();
let war = wann();
setInterval(() => {
  const n = wann();
  if (n && n !== war) {
    war = n;
    tausche();
  }
}, 1000);
