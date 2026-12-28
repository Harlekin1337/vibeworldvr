// The wire between Claude and the being in the room, on the side of the little server. It hands two true things to the room and invents nothing:
//  1. `pegel`: is a conversation running on this PC, how loud is Claude, how loud is the microphone (from draht.ps1, levels only, no sound)
//  2. `stand`: what is being worked on. Every thread keeps one small file of its own in the folder `stand`, see LIES in that folder.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { join } from 'node:path';
import { lese } from './tuer.mjs';
const ZUSTAND = new Set(['arbeitet', 'fertig', 'braucht']),
  kurz = (s, n) =>
    String(s ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, n);
// How long an entry may be believed after its last sign of life, in minutes. A thread that breaks off must not seem to work for ever.
const GILT = { arbeitet: 12, fertig: 30, braucht: 720 };
export function liesStand(ordner, jetzt = Date.now()) {
  let namen = [];
  try {
    namen = fs.readdirSync(ordner);
  } catch {
    return [];
  }
  const aus = [];
  for (const f of namen) {
    if (!/^[\w-]{1,40}\.json$/.test(f)) continue;
    try {
      const p = join(ordner, f),
        s = fs.statSync(p);
      if (s.size > 2048) continue;
      const d = lese(fs.readFileSync(p, 'utf8')),
        alt = Math.max(0, (jetzt - s.mtimeMs) / 60000);
      if (!ZUSTAND.has(d.zustand) || !kurz(d.titel, 30) || alt > GILT[d.zustand]) continue;
      aus.push({ id: f.slice(0, -5), titel: kurz(d.titel, 30), was: kurz(d.was, 60), zustand: d.zustand, seit: Math.round(s.mtimeMs) });
    } catch {}
  }
  return aus.sort((a, b) => b.seit - a.seit).slice(0, 6); // the clock is the file's own, nobody has to write a time
}
export function draht(hier, { windows = process.platform === 'win32', quelle = null } = {}) {
  const ordner = join(hier, 'stand'),
    hoerer = new Set();
  fs.mkdirSync(ordner, { recursive: true });
  let stand = '[]',
    kind = null,
    ruhe = null,
    letzte = null,
    pausen = 0;
  // stand/zeig.json { "auf": "<place>" } or { "geste": "<name>" } or { "fuehre": ["<place>", ...] } (a walk round; [] = it chooses, null = end) or { "hole": "<portal>" } (it flies off and brings that portal's answer; null = back) or { "tu": "<action>" } (an action of this room by its name, or pause, continue, controls, back): whoever works on this PC lets the being point or gesture once, for instance because the visitor asked for it in the talk. Old files say nothing
  let gezeigt = Date.now();
  const zeig = () => {
    try {
      const p = join(ordner, 'zeig.json'),
        s = fs.statSync(p, { throwIfNoEntry: false });
      if (!s || s.mtimeMs <= gezeigt || s.size > 2048) return;
      const d = lese(fs.readFileSync(p, 'utf8'));
      gezeigt = s.mtimeMs;
      if (Date.now() - s.mtimeMs > 20000) return;
      sende(
        'zeig',
        JSON.stringify(
          'tu' in d
            ? { tu: kurz(d.tu, 24) }
            : 'hole' in d
              ? { hole: d.hole === null ? null : kurz(d.hole, 60) }
              : 'fuehre' in d
                ? { fuehre: Array.isArray(d.fuehre) ? d.fuehre.slice(0, 9).map((x) => kurz(x, 40)) : d.fuehre === null ? null : [] }
                : { auf: kurz(d.auf, 40), geste: kurz(d.geste, 20) },
        ),
      );
    } catch {}
  };
  const sende = (art, daten) => {
      for (const r of hoerer) r.write(`event: ${art}\ndata: ${daten}\n\n`);
    },
    schau = () => {
      const neu = JSON.stringify(liesStand(ordner));
      if (neu !== stand) {
        stand = neu;
        sende('stand', neu);
      }
      zeig();
    };
  schau();
  let warte = null;
  try {
    fs.watch(ordner, () => {
      clearTimeout(warte);
      warte = setTimeout(schau, 120);
    }).on('error', () => {});
  } catch {}
  setInterval(schau, 4000).unref();
  // once a minute one line into draht.log while a conversation runs: only the loudest values, so that one can see later whether the voice really arrives here
  let min = null;
  const buche = (an, rede, mikro, wer) => {
    const t = Date.now();
    if (min && (t - min.t > 60000 || !an)) {
      try {
        const f = join(hier, 'draht.log');
        if ((fs.statSync(f, { throwIfNoEntry: false })?.size ?? 0) < 200000)
          fs.appendFileSync(
            f,
            `${new Date(min.t).toISOString()} ${min.wer} rede max ${min.r.toFixed(4)} (${min.rn} von ${min.n} Messungen) mikro max ${min.m.toFixed(4)} (${min.mn})\n`,
          );
      } catch {}
      min = null;
    }
    if (!an) return;
    min ??= { t, wer, r: 0, m: 0, rn: 0, mn: 0, n: 0 };
    min.n++;
    min.r = Math.max(min.r, rede);
    min.m = Math.max(min.m, mikro);
    if (rede > 0.01) min.rn++;
    if (mikro > 0.02) min.mn++;
  };
  const zeile = (z) => {
    const m = /^([01]) ([\d.]+) ([\d.]+) (\S+)$/.exec(z.trim());
    if (!m) return;
    const s = JSON.stringify([+m[1], +m[2], +m[3], m[4]]);
    if (m[1] === '0' && s === letzte) return;
    letzte = s;
    sende('pegel', s);
    buche(+m[1], +m[2], +m[3], m[4]);
  };
  // the measuring runs only while the room is open, and starts again by itself should it ever stop
  const miss = () => {
    if (kind || (!windows && !quelle)) return;
    kind = quelle
      ? quelle()
      : spawn(
          join(process.env.SystemRoot ?? 'C:\\Windows', 'System32/WindowsPowerShell/v1.0/powershell.exe'),
          ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(hier, 'draht.ps1'), '-Vater', String(process.pid)],
          { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] },
        );
    const dieses = kind;
    let rest = '',
      fehler = '';
    kind.stdout.setEncoding('utf8');
    kind.stdout.on('data', (d) => {
      rest += d;
      const l = rest.split(/\r?\n/);
      rest = l.pop();
      l.forEach(zeile);
    });
    kind.stderr?.on('data', (d) => {
      if (fehler.length < 800) fehler += d;
    });
    const ende = () => {
      if (kind !== dieses) return;
      kind = null;
      letzte = null;
      sende('pegel', '[0,0,0,"-"]');
      if (fehler) console.error('Draht:', fehler.slice(0, 800));
      if (hoerer.size && ++pausen < 6) setTimeout(miss, 2000 * pausen).unref?.();
    };
    kind.on('error', ende);
    kind.on('exit', ende);
  };
  const lass = () => {
    clearTimeout(ruhe);
    ruhe = setTimeout(() => {
      if (!hoerer.size && kind) {
        const k = kind;
        kind = null;
        letzte = null;
        k.kill();
      }
    }, 5000);
  };
  process.on('exit', () => kind?.kill());
  return (weg, q, r) => {
    if (weg !== '/draht') return false;
    r.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
    r.write(`event: stand\ndata: ${stand}\n\n`);
    if (letzte) r.write(`event: pegel\ndata: ${letzte}\n\n`);
    hoerer.add(r);
    pausen = 0;
    miss();
    const puls = setInterval(() => r.write(': da\n\n'), 20000);
    q.on('close', () => {
      hoerer.delete(r);
      clearInterval(puls);
      if (!hoerer.size) lass();
    });
    return true;
  };
}
