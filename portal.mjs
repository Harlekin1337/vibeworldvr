// The portals, on the side of the little server: Claude writes one small file, and an opening of light appears in front of the visitor with a picture or a living website behind it.
//   portale/<id>.json   { "titel": "…", "bild": "plan.png" }              a picture that lies in the same folder
//                       { "titel": "…", "seite": "https://…" }            a website, shown live and operated from the room
//                       { "titel": "…", "seite": "grafik.html" }          something drawn by Claude itself, lies in the same folder
//                       "zu": true closes it. The visitor's own closing writes the same word into the file.
// A website cannot be hung into a VR picture by the browser itself. So a second Chrome without a window shows it and sends its picture, and the room sends pointing, clicking and scrolling back.
// That Chrome has an empty profile of its own (portal-browser), never the visitor's accounts. It is steered through a pipe, no port is opened, and it ends together with this server.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { lese, nimm } from './tuer.mjs';
const kurz = (s, n) =>
    String(s ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, n),
  NAME = /^[\w-]{1,60}$/,
  BILD = /^[\w-]{1,60}\.(jpg|jpeg|png|webp|avif)$/i,
  EIGEN = /^[\w-]{1,60}\.(html|svg|gif)$/i,
  BEI = /^[\w-]{1,60}\.(html|svg|gif|css|js|json|jpg|jpeg|png|webp|avif|woff2)$/i;
const ART = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  json: 'application/json; charset=utf-8',
  woff2: 'font/woff2',
};
const GILT = 2 * 3600000,
  MEHR = 3; // a portal nobody closed is not opened again hours later; at most three at a time
// few words across, so that a page can be read from two metres away; the picture itself is finer by DICHT
const DICHT = 1.6,
  FORM = { breit: [960, 660], hoch: [430, 860] };

export function liesPortale(ordner, jetzt = Date.now()) {
  let namen = [];
  try {
    namen = fs.readdirSync(ordner);
  } catch {
    return [];
  }
  const aus = [];
  for (const f of namen) {
    if (!f.endsWith('.json') || !NAME.test(f.slice(0, -5))) continue;
    try {
      const p = join(ordner, f),
        s = fs.statSync(p);
      if (s.size > 8192) continue;
      const d = lese(fs.readFileSync(p, 'utf8')),
        werk = d.werk === true && EIGEN.test(d.seite) && /-werk\.html$/.test(d.seite);
      /* what is being built in the open room stays as long as he is there */ if (!werk && jetzt - s.mtimeMs > GILT) continue;
      if (d.zu === true) continue;
      const o = { id: f.slice(0, -5), titel: kurz(d.titel, 60), ort: NAME.test(d.ort) ? d.ort : null, seit: Math.round(s.mtimeMs) };
      if (BILD.test(d.bild)) {
        const b = fs.statSync(join(ordner, d.bild), { throwIfNoEntry: false });
        if (!b || b.size > 4e7) continue;
        aus.push({ ...o, art: 'bild', bild: d.bild, stand: Math.round(b.mtimeMs) });
      } else if (EIGEN.test(d.seite)) {
        const b = fs.statSync(join(ordner, d.seite), { throwIfNoEntry: false });
        if (b)
          aus.push({
            ...o,
            art: 'seite',
            seite: d.seite,
            form: FORM[d.form] ? d.form : 'breit',
            ...(d.gross === true ? { gross: true } : {}),
            ...(werk ? { werk } : {}),
            stand: Math.round(b.mtimeMs),
          });
      } else {
        const u = new URL(d.seite);
        if (u.protocol === 'https:' || u.protocol === 'http:')
          aus.push({
            ...o,
            art: 'seite',
            seite: u.href,
            form: FORM[d.form] ? d.form : 'breit',
            hell: d.hell === true,
            fliesst: d.fliesst === true,
            stand: 0,
          });
      }
    } catch {}
  }
  return aus
    .sort((a, b) => b.seit - a.seit)
    .slice(0, MEHR)
    .reverse();
}

// ---- the browser without a window
export function chromePfad() {
  const p = process.env,
    w = 'Google/Chrome/Application/chrome.exe';
  return [
    p.PORTAL_CHROME,
    ...(process.platform === 'win32'
      ? [
          p.ProgramFiles && join(p.ProgramFiles, w),
          p['ProgramFiles(x86)'] && join(p['ProgramFiles(x86)'], w),
          p.LOCALAPPDATA && join(p.LOCALAPPDATA, w),
          p['ProgramFiles(x86)'] && join(p['ProgramFiles(x86)'], 'Microsoft/Edge/Application/msedge.exe'),
        ]
      : process.platform === 'darwin'
        ? [
            '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
            p.HOME && join(p.HOME, 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
            '/Applications/Chromium.app/Contents/MacOS/Chromium',
            '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
          ]
        : [
            '/usr/bin/google-chrome',
            '/usr/bin/google-chrome-stable',
            '/usr/bin/chromium',
            '/usr/bin/chromium-browser',
            '/snap/bin/chromium',
          ]),
  ].find((x) => x && fs.existsSync(x));
}
const schalter = (ordner, dicht, sprachen) => [
  '--headless=new',
  '--remote-debugging-pipe',
  '--user-data-dir=' + ordner,
  '--no-first-run',
  '--no-default-browser-check',
  '--hide-scrollbars',
  '--mute-audio',
  '--disable-gpu',
  '--num-raster-threads=2',
  '--disable-extensions',
  '--disable-sync',
  '--disable-background-networking',
  '--accept-lang=' + sprachen,
  '--force-device-scale-factor=' + dicht,
];
const ROHR = { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], windowsHide: true };
// what comes out of the pipe: messages, each ended by a zero
const lausche = (k, hoere) => {
  let teile = [];
  k.stdio[3].on('error', () => {});
  k.stdio[4].on('error', () => {});
  k.stdio[4].on('data', (d) => {
    let a = 0,
      i;
    while ((i = d.indexOf(0, a)) >= 0) {
      teile.push(d.subarray(a, i));
      const t = Buffer.concat(teile).toString('utf8');
      teile = [];
      a = i + 1;
      try {
        hoere(JSON.parse(t));
      } catch (e) {
        console.error('Portal', e.message);
      }
    }
    if (a < d.length) teile.push(d.subarray(a));
  });
};
// runs inside the page: headings, paragraphs, lists and rows of its main part, as simple Markdown
const lesen = `() => { const WEG = 'script,style,noscript,template,nav,footer,aside,form,button,select,svg,iframe,[hidden],[aria-hidden=true],[role=navigation],[role=banner],[role=contentinfo],[role=dialog],sup.reference,.mw-editsection,.navbox,.reflist,.references,.toc,.metadata,.noprint', viel = e => [...e.querySelectorAll('p')].reduce((s, p) => s + p.textContent.length, 0);
  const ganz = viel(document.body); let w = document.body; for (const e of document.querySelectorAll('article,main,[role=main],.mw-parser-output')) if (viel(e) > ganz * .5 && w.contains(e)) w = e; const aus = [], sagt = e => { const k = e.cloneNode(true); for (const x of k.querySelectorAll(WEG)) x.remove(); return k.textContent.replace(/\\[\\s*(?:\\d+|[a-z])\\s*\\]/g, '').replace(/\\s+/g, ' ').trim(); }; let n = 0;
  for (const e of w.querySelectorAll('h1,h2,h3,h4,p,li,blockquote,pre,tr,dd,figcaption')) { if (n > 380000 || aus.length > 5000) break; if (e.closest(WEG) || (e.checkVisibility && !e.checkVisibility())) continue; const a = e.tagName; if ((a === 'LI' || a === 'BLOCKQUOTE' || a === 'DD') && e.querySelector('p,li')) continue; if (a !== 'TR' && e.closest('tr')) continue; const t = a === 'TR' ? [...e.children].map(sagt).filter(Boolean).join(' · ') : sagt(e); if (t.length < 2) continue; n += t.length; aus.push((/^H/.test(a) ? '#'.repeat(Math.max(2, +a[1])) + ' ' : a === 'LI' ? '- ' : '') + t.replace(/^([#>-]|\\d+[.)])(?=\\s)/, '\\$1')); }
  const h = document.querySelector('h1'); return { title: (h && sagt(h).length > 2 ? sagt(h) : document.title).slice(0, 200), text: aus.join('\\n\\n') }; }`;
function baueBrowser(hier, eigene, { mehr = [], neues }) {
  let kind = null,
    bereit = null,
    n = 0,
    kennung = null;
  const wartet = new Map(),
    seiten = new Map(),
    ziele = new Map(); // seiten: id -> page, ziele: session -> page
  const ruf = (method, params = {}, sessionId) =>
      new Promise((ja, nein) => {
        if (!kind) return nein(new Error('Browser ist zu'));
        const id = ++n;
        wartet.set(id, [ja, nein]);
        kind.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
      }),
    still = (...a) => ruf(...a).catch(() => {});
  const ende = (k) => {
    if (k !== kind) return;
    kind = null;
    bereit = null;
    for (const [, nein] of wartet.values()) nein(new Error('Browser beendet'));
    wartet.clear();
    ziele.clear();
    for (const s of seiten.values()) {
      clearTimeout(s.ruhe);
      clearTimeout(s.quittung);
      s.S = null;
      s.zustand = 'fehler';
      s.wort = 'Der Browser hat sich beendet';
      s.wecke();
    }
    neues();
  };
  const starte = () =>
    (bereit ??= (async () => {
      const pfad = chromePfad();
      if (!pfad) throw new Error('Chrome nicht gefunden');
      const k = (kind = spawn(pfad, [...schalter(join(hier, 'portal-browser'), DICHT, raumsprache.liste()), ...mehr, 'about:blank'], ROHR));
      try {
        os.setPriority(k.pid, os.constants.priority.PRIORITY_BELOW_NORMAL);
      } catch {} // the headset always comes first
      lausche(k, hoere);
      k.on('error', () => ende(k));
      k.on('exit', () => ende(k));
      await ruf('Target.setDiscoverTargets', { discover: true });
      await still('Browser.setDownloadBehavior', { behavior: 'deny' });
      kennung = (await ruf('Browser.getVersion')).userAgent.replace('Headless', '');
    })().catch((e) => {
      kind?.kill();
      throw e;
    }));
  const nimm = (s, daten, art) => {
    s.bild = Buffer.from(daten, 'base64');
    s.typ = art;
    s.n++;
    s.wecke();
  };
  // the renderers of that Chrome set their own priority; they are put behind the headset as well
  const leise = async () => {
    for (const p of (await still('SystemInfo.getProcessInfo'))?.processInfo ?? [])
      try {
        os.setPriority(p.id, os.constants.priority.PRIORITY_BELOW_NORMAL);
      } catch {}
  };
  // While the visitor scrolls, the picture is quick and coarse; everything else (a word lighting up, a page that moves by itself) comes as a sharp still, at most three a second. As soon as the page rests, one flawless still follows, for reading.
  const knipse = async (s) => {
    s.ruhe = null;
    try {
      const m = s.n,
        t = await ruf('Runtime.evaluate', { expression: 'document.title', returnByValue: true }, s.S).catch(() => null);
      if (typeof t?.result?.value === 'string' && kurz(t.result.value, 60) !== s.name) {
        s.name = kurz(t.result.value, 60);
        neues();
      }
      s.knipst = Date.now();
      const b = await ruf('Page.captureScreenshot', { format: 'png' }, s.S);
      if (s.n !== m) return;
      if (s.still === b.data && s.typ === 'image/png') return;
      s.still = b.data;
      nimm(s, b.data, 'image/png');
    } catch {}
  };
  const ruhe = (s, ms = 320) => {
      clearTimeout(s.ruhe);
      s.ruhe = setTimeout(knipse, ms, s);
    },
    bald = (s) => {
      s.ruhe ??= setTimeout(knipse, Math.max(90, (s.knipst ?? 0) + 330 - Date.now()), s);
    };
  const hoere = (m) => {
    if (m.id) {
      const w = wartet.get(m.id);
      wartet.delete(m.id);
      return m.error ? w?.[1](new Error(m.error.message)) : w?.[0](m.result);
    }
    const s = ziele.get(m.sessionId),
      p = m.params;
    if (m.method === 'Target.targetInfoChanged' || m.method === 'Target.targetCreated') {
      const t = p.targetInfo,
        x = [...seiten.values()].find((x) => x.ziel === t.targetId);
      if (x) {
        x.url = t.url;
        if (t.title && !t.url.includes(t.title)) x.name = kurz(t.title, 60);
        neues();
      } else if (t.type === 'page' && t.openerId && [...seiten.values()].some((x) => x.ziel === t.openerId))
        still('Target.closeTarget', { targetId: t.targetId });
      return;
    }
    if (!s) return;
    if (m.method === 'Fetch.requestPaused') {
      still(
        p.request.url.startsWith(s.eigen) ? 'Fetch.continueRequest' : 'Fetch.failRequest',
        { requestId: p.requestId, ...(p.request.url.startsWith(s.eigen) ? {} : { errorReason: 'BlockedByClient' }) },
        s.S,
      );
      return;
    }
    if (s.werk && s.bild && s.zustand === 'laedt' && m.method === 'Page.screencastFrame') {
      still('Page.screencastFrameAck', { sessionId: p.sessionId }, s.S);
      return;
    }
    /* while it renews itself the last picture stays */ if (m.method === 'Page.screencastFrame') {
      const j = Date.now(),
        warte = Math.max(0, 60 - (j - (s.zuletzt ?? 0)));
      s.zuletzt = j;
      s.quittung = setTimeout(() => still('Page.screencastFrameAck', { sessionId: p.sessionId }, s.S), warte);
      if (p.data === s.rahmen) return;
      s.rahmen = p.data;
      /* taking a still sends the same picture once more */ if (s.zustand === 'laedt' || s.fliesst || j - (s.rollt ?? 0) < 600) {
        nimm(s, p.data, 'image/jpeg');
        if (s.zustand !== 'laedt') ruhe(s);
      } else bald(s);
    } else if (m.method === 'Page.windowOpen') {
      if (/^https?:/.test(p.url)) gehe(s, p.url);
    } // a link that wants a new window stays in the same portal
    else if (m.method === 'Page.javascriptDialogOpening')
      still('Page.handleJavaScriptDialog', { accept: p.type === 'alert' || p.type === 'beforeunload' }, s.S);
    else if (m.method === 'Page.loadEventFired') {
      if (s.zustand === 'laedt') {
        s.zustand = 'da';
        neues();
      }
      ruhe(s);
      leise();
    } else if (m.method === 'Inspector.targetCrashed') {
      s.zustand = 'fehler';
      s.wort = 'Die Seite ist abgestürzt';
      neues();
    }
  };
  const gehe = async (s, url) => {
    s.zustand = 'laedt';
    s.wort = '';
    neues();
    clearTimeout(s.geduld);
    s.geduld = setTimeout(() => {
      if (s.zustand === 'laedt') {
        s.zustand = 'da';
        neues();
        ruhe(s);
      }
    }, 6000);
    try {
      const a = await ruf('Page.navigate', { url }, s.S);
      if (a.errorText && a.errorText !== 'net::ERR_ABORTED') {
        s.zustand = 'fehler';
        s.wort = /NAME_NOT|INTERNET|CONNECTION|TIMED|ADDRESS|TUNNEL|PROXY/.test(a.errorText)
          ? 'Die Seite ist nicht erreichbar'
          : 'Die Seite lässt sich nicht öffnen';
        neues();
      }
    } catch (e) {
      if (s.S) {
        s.zustand = 'fehler';
        s.wort = 'Die Seite lässt sich nicht öffnen';
        neues();
      }
    }
  };
  return {
    seiten,
    get laeuft() {
      return !!kind;
    },
    async oeffne(id, d) {
      const [w, h] = FORM[d.form],
        s = {
          id,
          w,
          h,
          fliesst: EIGEN.test(d.seite) || d.fliesst === true,
          n: 0,
          bild: null,
          typ: '',
          zustand: 'laedt',
          wort: '',
          url: '',
          name: '',
          horcht: new Set(),
          wecke() {
            for (const f of [...s.horcht]) f();
          },
          werk: d.werk === true,
          eigen: d.werk ? eigene('') : '',
        };
      seiten.set(id, s);
      try {
        await starte();
        if (seiten.get(id) !== s) return;
        s.ziel = (await ruf('Target.createTarget', { url: 'about:blank' })).targetId;
        if (seiten.get(id) !== s) return still('Target.closeTarget', { targetId: s.ziel });
        s.S = (await ruf('Target.attachToTarget', { targetId: s.ziel, flatten: true })).sessionId;
        ziele.set(s.S, s);
        await ruf('Page.enable', {}, s.S);
        if (s.werk) await ruf('Fetch.enable', { patterns: [{ urlPattern: '*' }] }, s.S);
        /* what an AI has written here a minute ago reaches nothing but its own file, whatever it tries */ await ruf(
          'Emulation.setDeviceMetricsOverride',
          { width: w, height: h, deviceScaleFactor: DICHT, mobile: false },
          s.S,
        );
        await still('Emulation.setUserAgentOverride', { userAgent: kennung, acceptLanguage: raumsprache.liste() }, s.S);
        if (!d.hell) await still('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] }, s.S); // a white page is glaring in the headset; those that have a dark dress put it on
        if (EIGEN.test(d.seite)) await still('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 1 } }, s.S);
        await ruf('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: w, maxHeight: h }, s.S);
        await gehe(s, EIGEN.test(d.seite) ? eigene(d.seite) : d.seite);
      } catch (e) {
        s.zustand = 'fehler';
        s.wort = e.message.includes('Chrome') ? e.message : 'Der Browser startet nicht';
        s.wecke();
        neues();
      }
    },
    gehe: (id, d) => {
      const s = seiten.get(id);
      if (s?.S) gehe(s, EIGEN.test(d.seite) ? eigene(d.seite) : d.seite);
    },
    schliesse(id) {
      const s = seiten.get(id);
      if (!s) return;
      seiten.delete(id);
      ziele.delete(s.S);
      clearTimeout(s.ruhe);
      clearTimeout(s.quittung);
      clearTimeout(s.geduld);
      s.wecke();
      if (s.ziel) still('Target.closeTarget', { targetId: s.ziel });
    },
    // the words of the page that is open, in a world of their own where the page cannot listen. They are material from outside like any other file
    async worte(id) {
      const s = seiten.get(id);
      if (!s?.S) return null;
      const { frameTree } = await ruf('Page.getFrameTree', {}, s.S),
        url = frameTree.frame.url;
      if (!/^https?:/.test(url)) return null;
      if (frameTree.frame.mimeType === 'application/pdf') return { pdf: true, url, title: s.name };
      const { executionContextId: contextId } = await ruf('Page.createIsolatedWorld', { frameId: frameTree.frame.id }, s.S),
        a = await Promise.race([
          ruf('Runtime.evaluate', { expression: `(${lesen})()`, contextId, returnByValue: true, timeout: 4000 }, s.S),
          new Promise((_, nein) => setTimeout(nein, 6000, new Error('Die Seite antwortet nicht')).unref()),
        ]);
      return typeof a?.result?.value?.text === 'string'
        ? { url, title: String(a.result.value.title ?? ''), text: a.result.value.text }
        : null;
    },
    aus() {
      for (const id of [...seiten.keys()]) this.schliesse(id);
      const k = kind;
      if (k) {
        still('Browser.close');
        setTimeout(() => {
          if (k.exitCode === null) k.kill();
        }, 2000).unref();
      }
    },
    async tu(id, d) {
      const s = seiten.get(id);
      if (!s?.S) return;
      const x = Math.max(0, Math.min(0.9999, +d.x || 0)) * s.w,
        y = Math.max(0, Math.min(0.9999, +d.y || 0)) * s.h,
        m = (type, o = {}) => ruf('Input.dispatchMouseEvent', { type, x, y, ...o }, s.S);
      try {
        if (d.tu === 'zeig') await m('mouseMoved');
        else if (d.tu === 'klick') {
          await m('mouseMoved');
          await m('mousePressed', { button: 'left', clickCount: 1, buttons: 1 });
          await m('mouseReleased', { button: 'left', clickCount: 1 });
          ruhe(s);
        } else if (d.tu === 'rad') {
          s.rollt = Date.now();
          await m('mouseWheel', { deltaX: 0, deltaY: Math.max(-1500, Math.min(1500, +d.dy || 0)) });
          ruhe(s);
        } else if (d.tu === 'zurueck') {
          const v = await ruf('Page.getNavigationHistory', {}, s.S),
            e = v.entries[v.currentIndex - 1];
          if (e && e.url !== 'about:blank') await ruf('Page.navigateToHistoryEntry', { entryId: e.id }, s.S);
        }
      } catch {}
    },
  };
}

// ---- a photograph of a website: opens it, waits until it stands still, writes a JPG. Works without the room, too:  node portal.mjs knips <address> <file.jpg>
// It takes a Chrome of its own with a brand-new empty profile that is thrown away afterwards; the profile of the portals can only be used by one Chrome at a time, and the room may be running.
export async function knips(hier, adresse, ziel, { breit = 1440, hoch = 900, dunkel = false, frist = 20000 } = {}) {
  const anfang = Date.now(),
    rest = () => frist - (Date.now() - anfang),
    schlaf = (ms) => new Promise((ja) => setTimeout(ja, Math.max(0, ms))),
    fehler = (t) => {
      throw new Error(t);
    };
  let u;
  try {
    u = new URL(adresse);
  } catch {
    fehler('Das ist keine vollständige Adresse: ' + kurz(adresse, 120));
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') fehler('Nur Adressen mit http oder https gehen, nicht ' + u.protocol);
  if (!/\.jpe?g$/i.test(ziel ?? '')) fehler('Die Zieldatei muss auf .jpg enden');
  const datei = isAbsolute(ziel) ? ziel : resolve(hier, ziel),
    w = Math.round(breit),
    h = Math.round(hoch);
  if (!(w >= 200 && w <= 3840 && h >= 200 && h <= 8000)) fehler('Breite 200 bis 3840, Höhe 200 bis 8000 Punkte');
  const pfad = chromePfad();
  if (!pfad) fehler('Chrome nicht gefunden');
  const ordner = fs.mkdtempSync(join(os.tmpdir(), 'vibeworldvr-knips-')),
    k = spawn(pfad, [...schalter(ordner, 1, raumsprache.liste()), 'about:blank'], ROHR);
  try {
    os.setPriority(k.pid, os.constants.priority.PRIORITY_BELOW_NORMAL);
  } catch {}
  let n = 0,
    S = null,
    zu = false,
    antwort = null,
    geladen = false,
    ruhig = false,
    abbruch;
  const wartet = new Map(),
    vorbei = new Promise((_, nein) => {
      abbruch = (t) => {
        zu = true;
        nein(new Error(t));
      };
    });
  vorbei.catch(() => {});
  const ruf = (method, params = {}, sessionId = S) =>
      new Promise((ja, nein) => {
        if (zu && method !== 'Browser.close') return nein(new Error('Browser ist zu'));
        const id = ++n;
        wartet.set(id, [ja, nein]);
        k.stdio[3].write(JSON.stringify({ id, method, params, sessionId: sessionId ?? undefined }) + '\0');
      }),
    still = (...a) => ruf(...a).catch(() => {});
  const aus = new Promise((ja) => {
    k.on('exit', ja);
    k.on('error', ja);
  });
  k.on('error', () => abbruch('Der Browser startet nicht'));
  k.on('exit', () => abbruch('Der Browser hat sich beendet'));
  const uhr = setTimeout(() => abbruch(`Die Seite war nach ${Math.round(frist / 1000)} Sekunden nicht fertig`), frist);
  lausche(k, (m) => {
    if (m.id) {
      const x = wartet.get(m.id);
      wartet.delete(m.id);
      return m.error ? x?.[1](new Error(m.error.message)) : x?.[0](m.result);
    }
    const p = m.params;
    if (m.method === 'Network.responseReceived' && p.type === 'Document' && p.frameId === haupt) antwort = p.response;
    else if (m.method === 'Page.lifecycleEvent' && p.frameId === haupt) {
      if (p.name === 'init') geladen = ruhig = false;
      else if (p.name === 'load') geladen = true;
      else if (p.name === 'networkIdle') ruhig = true;
    } else if (m.method === 'Page.javascriptDialogOpening')
      still('Page.handleJavaScriptDialog', { accept: p.type === 'alert' || p.type === 'beforeunload' });
    else if (m.method === 'Inspector.targetCrashed') abbruch('Die Seite ist abgestürzt');
  });
  let haupt = null;
  const arbeit = async () => {
    await ruf('Browser.setDownloadBehavior', { behavior: 'deny' }, null);
    const kennung = (await ruf('Browser.getVersion', {}, null)).userAgent.replace('Headless', '');
    const { targetId } = await ruf('Target.createTarget', { url: 'about:blank' }, null);
    S = (await ruf('Target.attachToTarget', { targetId, flatten: true }, null)).sessionId;
    haupt = targetId;
    await ruf('Page.enable');
    await ruf('Network.enable');
    await ruf('Page.setLifecycleEventsEnabled', { enabled: true });
    await ruf('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await still('Emulation.setUserAgentOverride', { userAgent: kennung, acceptLanguage: raumsprache.liste() });
    if (dunkel) await still('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
    geladen = ruhig = false;
    const a = await ruf('Page.navigate', { url: u.href });
    if (a.errorText)
      fehler(
        a.errorText === 'net::ERR_ABORTED'
          ? 'Unter der Adresse liegt keine Seite, die sich zeigen lässt'
          : /NAME_NOT|INTERNET|CONNECTION|TIMED|ADDRESS|TUNNEL|PROXY/.test(a.errorText)
            ? 'Die Seite ist nicht erreichbar'
            : `Die Seite lässt sich nicht öffnen (${a.errorText.replace('net::', '')})`,
      );
    if (antwort?.status >= 400) fehler(`Die Seite antwortet mit Fehler ${antwort.status}`);
    // loaded and nothing under way any more; a page that never stops loading is taken as it is after a while
    let seit = 0;
    while (!(geladen && ruhig) && rest() > frist * 0.45 && !(seit && Date.now() - seit > 3500)) {
      if (!geladen) seit = 0;
      else seit ||= Date.now();
      await schlaf(50);
    }
    await Promise.race([still('Runtime.evaluate', { expression: 'document.fonts.ready.then(()=>1)', awaitPromise: true }), schlaf(1500)]);
    // standing still = two pictures in a row are the same; something that always moves gets four tries
    let bild = null;
    for (let i = 0; i < 5; i++) {
      const { data } = await ruf('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
      const gleich = data === bild;
      bild = data;
      if (gleich || rest() < frist * 0.2) break;
      await schlaf(350);
    }
    if (zu) return;
    const name = kurz((await still('Runtime.evaluate', { expression: 'document.title', returnByValue: true }))?.result?.value, 120),
      b = Buffer.from(bild, 'base64');
    fs.mkdirSync(dirname(datei), { recursive: true });
    fs.writeFileSync(datei + '.neu', b);
    fs.renameSync(datei + '.neu', datei);
    return { datei, titel: name, adresse: u.href, breit: w, hoch: h, fertig: geladen && ruhig, ms: Date.now() - anfang };
  };
  const weg = () => {
    try {
      k.kill();
    } catch {}
  };
  process.once('exit', weg);
  try {
    return await Promise.race([arbeit(), vorbei]);
  } finally {
    clearTimeout(uhr);
    process.removeListener('exit', weg);
    zu = true;
    if (k.exitCode === null) {
      still('Browser.close', {}, null);
      await Promise.race([aus, schlaf(1200)]);
      if (k.exitCode === null) {
        k.kill('SIGKILL');
        await Promise.race([aus, schlaf(800)]);
      }
    }
    fs.rm(ordner, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 }, () => {});
  }
}

// the language the room is shown in (told by the page); searching and web pages follow it
const raumsprache = {
  jetzt: 'en',
  liste: () => (raumsprache.jetzt === 'de' ? 'de-DE,de,en' : raumsprache.jetzt === 'en' ? 'en-US,en' : raumsprache.jetzt + ',en'),
};
export function portale(
  hier,
  port,
  {
    mehr = [],
    suche = (s) => `https://duckduckgo.com/?kl=${raumsprache.jetzt === 'de' ? 'de-de' : 'wt-wt'}&kae=d&q=` + encodeURIComponent(s),
  } = {},
) {
  const SCHLUESSEL = randomBytes(16).toString('hex'),
    ordner = join(hier, 'portale'),
    hoerer = new Set();
  fs.mkdirSync(ordner, { recursive: true });
  let liste = [],
    steht = '',
    ruht = null;
  const oeffentlich = () =>
    JSON.stringify(
      liste.map((p) => {
        const s = p.art === 'seite' ? browser.seiten.get(p.id) : null;
        let wo = '';
        try {
          wo = EIGEN.test(p.seite) ? '' : new URL(s?.url && s.url !== 'about:blank' ? s.url : p.seite).host.replace(/^www\./, '');
        } catch {}
        return {
          id: p.id,
          art: p.art,
          titel: p.titel || s?.name || '',
          ort: p.ort,
          seit: p.seit,
          stand: p.stand,
          wo,
          licht: p.art === 'seite' && !p.werk && EIGEN.test(p.seite),
          /* the thing he is making is a real screen, no picture out of light */ form: s ? s.w / s.h : null,
          ...(p.gross ? { gross: true } : {}),
          ...(p.werk ? { werk: true } : {}),
          zustand: s?.zustand ?? (p.art === 'bild' ? 'da' : 'laedt'),
          wort: s?.wort ?? '',
        };
      }),
    );
  const sende = () => {
      const j = oeffentlich();
      if (j === steht) return;
      steht = j;
      for (const r of hoerer) r.write(`event: portale\ndata: ${j}\n\n`);
    },
    browser = baueBrowser(hier, (f) => `http://127.0.0.1:${port}/portale/datei/${SCHLUESSEL}/${f}`, { mehr, neues: () => sende() });
  const kennt = new Map(),
    schau = () => {
      const jetzt = hoerer.size ? liesPortale(ordner) : [];
      if (hoerer.size) liste = jetzt; // nobody in the room: no browser either
      for (const [id, alt] of kennt) {
        const p = jetzt.find((p) => p.id === id);
        if (!p || p.art !== 'seite' || p.form !== alt.form) {
          browser.schliesse(id);
          kennt.delete(id);
        }
      }
      for (const p of jetzt)
        if (p.art === 'seite') {
          const alt = kennt.get(p.id),
            s = browser.seiten.get(p.id);
          kennt.set(p.id, p);
          if (!alt) browser.oeffne(p.id, p);
          else if (alt.seit !== p.seit && !s?.S) {
            browser.schliesse(p.id);
            browser.oeffne(p.id, p);
          } else if (alt.seite !== p.seite || alt.stand !== p.stand) browser.gehe(p.id, p);
        }
      if (kennt.size) {
        clearTimeout(ruht);
        ruht = null;
      } else if (browser.laeuft && !ruht)
        ruht = setTimeout(() => {
          ruht = null;
          if (!kennt.size) browser.aus();
        }, 60000);
      sende();
    };
  let warte = null;
  try {
    fs.watch(ordner, () => {
      clearTimeout(warte);
      warte = setTimeout(schau, 150);
    }).on('error', () => {});
  } catch {}
  setInterval(schau, 3000).unref();
  process.on('exit', () => browser.laeuft && browser.aus());
  const gib = (r, c, d) => {
    r.writeHead(c, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    r.end(JSON.stringify(d));
  };
  const schreibe = (id, d) => {
    const w = join(ordner, id + '.json');
    fs.writeFileSync(w + '.neu', JSON.stringify(d, null, 1));
    fs.renameSync(w + '.neu', w);
  };
  // The visitor looks something up himself: words for a search, or an address
  const oeffnet = (d) => {
    if (kurz(d?.suche, 200)) {
      const s = kurz(d.suche, 200);
      return { titel: s, seite: suche(s) };
    }
    try {
      const u = new URL(d.seite);
      return u.protocol === 'https:' || u.protocol === 'http:' ? { titel: kurz(d.titel, 60), seite: u.href } : null;
    } catch {
      return null;
    }
  };
  const griff = (weg, q, r) => {
    if (weg === '/portale' && q.method === 'GET') {
      gib(r, 200, JSON.parse(oeffentlich()));
      return true;
    }
    const b = /^\/portale\/bild\/([\w-]{1,60})$/.exec(weg);
    if (b && q.method === 'GET') {
      const p = liste.find((p) => p.id === b[1]),
        n = Number(new URL(q.url, 'http://x').searchParams.get('n') ?? 0);
      if (!p) {
        r.writeHead(410);
        r.end();
        return true;
      }
      if (p.art === 'bild') {
        fs.readFile(join(ordner, p.bild), (e, d) => {
          if (e) return gib(r, 404, {});
          r.writeHead(200, {
            'content-type': ART[p.bild.split('.').pop().toLowerCase()],
            'cache-control': 'no-store',
            'x-content-type-options': 'nosniff',
          });
          r.end(d);
        });
        return true;
      }
      // the picture of a page: the answer waits until there is a newer one, so nothing is asked in vain and nothing piles up
      const s = browser.seiten.get(p.id);
      if (!s) {
        r.writeHead(204);
        r.end();
        return true;
      }
      let uhr = null;
      const gibt = () => {
        s.horcht.delete(gibt);
        clearTimeout(uhr);
        if (r.writableEnded || r.destroyed) return;
        if (s.n === n || !s.bild) {
          r.writeHead(204);
          return r.end();
        }
        r.writeHead(200, { 'content-type': s.typ, 'cache-control': 'no-store', 'x-n': s.n, 'content-length': s.bild.length });
        r.end(s.bild);
      };
      if (s.bild && s.n !== n) gibt();
      else {
        s.horcht.add(gibt);
        uhr = setTimeout(gibt, 1500);
        r.on('close', () => {
          s.horcht.delete(gibt);
          clearTimeout(uhr);
        });
      }
      return true;
    }
    // Claude's own pages: they may draw and move, but stand apart from the room (a sandbox without the room's name). Because they have no name, they show a key that is new with every start of the server: only the browser of the portals knows it, no other website can ask for these files
    const f = /^\/portale\/datei\/(?:([0-9a-f]{32})\/)?(.+)$/.exec(weg);
    if (f && q.method === 'GET') {
      if (f[1] !== SCHLUESSEL || !BEI.test(f[2])) {
        gib(r, 404, {});
        return true;
      }
      fs.readFile(join(ordner, f[2]), (e, d) => {
        if (e) return gib(r, 404, {});
        r.writeHead(200, {
          'content-type': ART[f[2].split('.').pop().toLowerCase()],
          'cache-control': 'no-store',
          'access-control-allow-origin': '*',
          'content-security-policy': 'sandbox allow-scripts',
        });
        r.end(d);
      });
      return true;
    }
    if ((weg === '/portale/tu' || weg === '/portale/zu' || weg === '/portale/auf' || weg === '/portale/sprache') && q.method === 'POST') {
      nimm(q, r, 2048, async (d) => {
        if (weg === '/portale/sprache') {
          if (/^[a-z]{2,3}$/.test(d?.sprache)) raumsprache.jetzt = d.sprache;
          return gib(r, 200, {});
        }
        if (weg === '/portale/auf') {
          const a = oeffnet(d);
          if (!a) return gib(r, 400, {});
          try {
            schreibe('nachsehen', { ...a, von: 'Gast' });
          } catch (e) {
            console.error('Portal', e.message);
            return gib(r, 500, {});
          }
          gib(r, 200, { id: 'nachsehen' });
          return schau();
        }
        const p = liste.find((p) => p.id === d?.id);
        if (!p) return gib(r, 404, {});
        if (weg === '/portale/tu') {
          await browser.tu(p.id, d);
          return gib(r, 200, {});
        }
        try {
          schreibe(p.id, { ...lese(fs.readFileSync(join(ordner, p.id + '.json'), 'utf8')), zu: true, von: 'Gast' });
        } catch (e) {
          console.error('Portal', e.message);
          return gib(r, 500, {});
        }
        gib(r, 200, {});
        schau();
      });
      return true;
    }
    return false;
  };
  // for the study room: the words of an open website, never of one of Claude's own drawings
  griff.worte = async (id) => {
    const p = liste.find((p) => p.id === id);
    return p?.art === 'seite' && !EIGEN.test(p.seite) ? browser.worte(id) : null;
  };
  // the news travel on the line that the room holds open anyway
  griff.leitung = (q, r) => {
    hoerer.add(r);
    schau();
    r.write(`event: portale\ndata: ${(steht = oeffentlich())}\n\n`);
    q.on('close', () => {
      hoerer.delete(r);
      if (!hoerer.size) setTimeout(() => hoerer.size || schau(), 8000).unref();
    });
  };
  return griff;
}

if (
  process.argv[2] === 'knips' &&
  process.argv[1] &&
  resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()
) {
  const [, , , adresse, ziel] = process.argv;
  if (!adresse || !ziel) {
    console.error('So geht es: node portal.mjs knips <adresse> <datei.jpg>');
    process.exitCode = 2;
  } else {
    raumsprache.jetzt = /^[a-z]{2,3}/.exec(Intl.DateTimeFormat().resolvedOptions().locale)?.[0] ?? 'en';
    knips(process.cwd(), adresse, ziel).then(
      (x) => console.log(JSON.stringify(x)),
      (e) => {
        console.error(e.message);
        process.exitCode = 1;
      },
    );
  }
}
