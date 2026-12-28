// The door of the little server: who may ask, and how that which comes in is read. Every request passes here first, so a new address is guarded without doing anything for it.
//   eigen(q)              the request comes from the room itself: one of the two names of this PC, at the port of this server. Another program's page on this PC does not count
//   darf(q)               may this request be answered at all? Programs on this PC (an agent, curl) may. A page in a browser may only if it is the room; following a link into the room is allowed
//   nimm(q, r, max, tu)   takes in a small JSON object and hands it to tu(d). Too long, unreadable or not an object is refused, a mistake in tu ends in an answer and not in the end of the server
//   lese(text)            JSON.parse for everything that somebody else wrote, files of agents included. Names that would break every later String(x) are left out
const NAME = '(?:127\\.0\\.0\\.1|localhost)(?::(\\d+))?',
  HAUS = new RegExp('^' + NAME + '$'),
  HERKUNFT = new RegExp('^http://' + NAME + '$');
export const eigen = (q) => {
  const h = HAUS.exec(q.headers.host ?? ''),
    o = HERKUNFT.exec(q.headers.origin ?? '');
  return !!h && !!o && (o[1] ?? '80') === (h[1] ?? '80');
};
export function darf(q) {
  if (!HAUS.test(q.headers.host ?? '')) return false;
  if (/^\/portale\/datei\//.test(q.url)) return q.method === 'GET'; // the drawings of an agent have no name of their own, they show a key instead (portal.mjs)
  if (q.headers.origin !== undefined) return eigen(q);
  const von = q.headers['sec-fetch-site'];
  if (von === undefined || von === 'same-origin' || von === 'none') return true;
  return q.method === 'GET' && q.headers['sec-fetch-mode'] === 'navigate' && q.headers['sec-fetch-dest'] === 'document';
}
const HEIKEL = new Set(['toString', 'valueOf', 'toJSON', '__proto__']);
export const lese = (t) => JSON.parse(t.replace(/^\uFEFF/, ''), (k, v) => (HEIKEL.has(k) ? undefined : v));
export function nimm(q, r, hoechstens, tu) {
  const gib = (c) => {
    if (r.headersSent) return r.end();
    r.writeHead(c, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    r.end('{}');
  };
  const teile = [];
  let n = 0,
    voll = false;
  q.on('data', (d) => {
    if (voll) return;
    if ((n += d.length) > hoechstens) {
      voll = true;
      teile.length = 0;
      return gib(413);
    }
    teile.push(d);
  });
  q.on('end', async () => {
    if (voll) return;
    let d;
    try {
      d = lese(Buffer.concat(teile).toString('utf8'));
    } catch {
      return gib(400);
    }
    if (!d || typeof d !== 'object' || Array.isArray(d)) return gib(400);
    try {
      await tu(d);
    } catch (e) {
      console.error(q.url, e.message);
      gib(500);
    }
  });
}
