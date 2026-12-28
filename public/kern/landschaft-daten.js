// What a landscape is, as plain data. No browser, no server and no drawing in here, so the room, the server, the page and the tests all use the same rules.
//   check(raw)            -> { d, notes }   the cleaned description, or an Error that says which field is wrong and what belongs there
//   change(raw, patch)    -> raw            a small change laid over a description: things with an id are matched by it, { id, remove: true } takes one away
//   inLanguage(raw, lang) -> raw          the same description with the words of raw.translations[lang] = { "Iceland": "Island" }; what is not named there stays. Every thing keeps its id and its first name (`also`)
//   assume(raw, id, value, step) -> raw    keeps an assumption of the visitor in the description (raw.assumed); value null takes it away, id null takes all
//   fromCsv(text, name)   -> raw            a table becomes a description: things over time, points on a plane, or a plain block of numbers
//   series(d, wishes)     -> { hills, streams }   every value at every step, with the visitor's own assumptions and what follows from them
// A description holds numbers and words only: no code, no addresses, no pictures.
export const LIMIT = { hills: 32, streams: 8, marks: 24, links: 64, steps: 400, side: 160, cells: 600000 };
export const COLORS = { ice: '#7fe3f2', gold: '#ffc873', rose: '#ff7f9f', mint: '#8ff0c0', lilac: '#c3b2ff', white: '#f3efe6' };
const ID = /^[\w-]{1,40}$/,
  R = 10; // positions reach from -10 to 10 in both directions
const words = (s, n) =>
  String(s ?? '')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);
const fail = (where, what) => {
  throw new Error(`${where}: ${what}`);
};
const isNum = (x) => typeof x === 'number' && Number.isFinite(x),
  clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const list = (x, where, max) => {
  if (x === undefined || x === null) return [];
  if (!Array.isArray(x)) fail(where, 'must be a list');
  if (x.length > max) fail(where, `at most ${max}, here are ${x.length}`);
  return x;
};
export const slug = (s) =>
  words(s, 60)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'x';

// one number for all steps, or one per step; null = nobody knows
function values(v, T, where, { lo = -Infinity, hi = Infinity, missing = true } = {}) {
  const one = (x, i) => {
    if (x === null && missing) return null;
    if (!isNum(x))
      fail(where, `${Array.isArray(v) ? `entry ${i + 1} ` : ''}must be a number, found ${JSON.stringify(x)?.slice(0, 30) ?? 'nothing'}`);
    return clamp(x, lo, hi);
  };
  if (!Array.isArray(v)) return new Array(T).fill(one(v, 0));
  if (v.length !== T)
    fail(
      where,
      T === 1
        ? `has ${v.length} entries, but the landscape has no time; add "time": { "steps": [...] }`
        : `needs ${T} entries, one per time step, has ${v.length}`,
    );
  return v.map(one);
}
const axis = (a, n) => {
  a = a && typeof a === 'object' ? a : {};
  const labels = Array.isArray(a.labels) && a.labels.length === n ? a.labels.map((x) => words(x, 24)) : null;
  return { name: words(a.name, 40), from: isNum(a.from) ? a.from : 1, to: isNum(a.to) ? a.to : n, unit: words(a.unit, 16), labels };
};
const spot = (p, where) => {
  if (!Array.isArray(p) || p.length < 2 || !p.slice(0, 2).every(isNum)) fail(where, 'must be [x, z] with numbers from -10 to 10');
  return [clamp(p[0], -R, R), clamp(p[1], -R, R)];
};
const colour = (c, i) => COLORS[c] ?? (/^#[0-9a-f]{6}$/i.test(c ?? '') ? c : COLORS[Object.keys(COLORS)[i % 6]]);

export function check(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail('landscape', 'must be an object');
  const notes = [],
    d = { title: words(raw.title, 70), source: words(raw.source, 140), real: raw.real === true };
  if (!d.title) fail('title', 'is missing');
  if (!d.source) fail('source', 'is missing. Say where the numbers come from; it is always shown');
  const steps = raw.time ? list(raw.time.steps, 'time.steps', LIMIT.steps).map((x) => words(x, 24)) : [];
  if (raw.time && steps.length < 2) fail('time.steps', 'needs at least two steps');
  const T = Math.max(1, steps.length);
  d.time = steps.length ? { name: words(raw.time.name, 24), steps, at: isNum(raw.time.at) ? clamp(raw.time.at, 0, T - 1) : T - 1 } : null;
  const ids = new Set(),
    take = (x, where) => {
      if (!x || typeof x !== 'object') fail(where, 'must be an object');
      const id = x.id === undefined ? slug(x.name) : String(x.id);
      if (!ID.test(id)) fail(where + '.id', 'only letters, digits, - and _, at most 40');
      if (ids.has(id)) fail(where + '.id', `"${id}" is used twice`);
      ids.add(id);
      return id;
    };
  d.hills = list(raw.hills, 'hills', LIMIT.hills).map((h, i) => {
    const w = `hills[${i}]`,
      id = take(h, w),
      name = words(h.name ?? h.id, 32);
    if (h.value === undefined) fail(w + '.value', 'is missing');
    return {
      id,
      name,
      at: h.at === undefined ? null : spot(h.at, w + '.at'),
      size: isNum(h.size) ? clamp(h.size, 0.5, 6) : null,
      value: values(h.value, T, w + '.value'),
      note: words(h.note, 220),
      also: words(h.also, 32),
      opens: ID.test(h.opens ?? '') ? h.opens : null,
    };
  });
  if (raw.grid) {
    const g = raw.grid,
      c = g.cols,
      r = g.rows,
      n = c * r;
    if (![c, r].every((x) => Number.isInteger(x) && x >= 2 && x <= LIMIT.side))
      fail('grid', `cols and rows must be whole numbers from 2 to ${LIMIT.side}`);
    if (n * T > LIMIT.cells) fail('grid', `at most ${LIMIT.cells} numbers in all, here are ${n * T}`);
    let v = g.values;
    if (!Array.isArray(v)) fail('grid.values', 'is missing');
    const flat = (x) => (Array.isArray(x[0]) ? x.flat() : x);
    const parts = v.length === T && T > 1 && Array.isArray(v[0]) && flat(v[0]).length === n ? v.map(flat) : [flat(v)];
    parts.forEach((p, s) => {
      if (p.length !== n)
        fail(
          'grid.values',
          `${parts.length > 1 ? `step ${s + 1} ` : ''}needs ${c} x ${r} = ${n} numbers${T > 1 ? `, or ${T} such blocks` : ''}, has ${p.length}`,
        );
      const bad = p.findIndex((x) => x !== null && !isNum(x));
      if (bad >= 0) fail('grid.values', `entry ${bad + 1} is not a number`);
    });
    d.grid = {
      cols: c,
      rows: r,
      x: axis(g.x, c),
      y: axis(g.y, r),
      values: parts,
      lights: g.lights !== undefined ? g.lights === true : n <= 4096,
    };
  } else d.grid = null;
  if (!d.hills.length && !d.grid) fail('landscape', 'needs hills or a grid');
  // what height means. All of it is taken from the numbers unless it is given
  let lo = Infinity,
    hi = -Infinity;
  const look = (v) => {
    for (const x of v)
      if (x !== null) {
        if (x < lo) lo = x;
        if (x > hi) hi = x;
      }
  };
  d.hills.forEach((h) => look(h.value));
  d.grid?.values.forEach(look);
  if (lo > hi) fail('landscape', 'has no numbers at all');
  const H = raw.height && typeof raw.height === 'object' ? raw.height : {};
  if (H.range !== undefined) {
    if (!Array.isArray(H.range) || H.range.length !== 2 || !H.range.every(isNum) || H.range[0] >= H.range[1])
      fail('height.range', 'must be [low, high]');
    if (lo < H.range[0] || hi > H.range[1])
      notes.push(`Some values lie outside height.range (${lo} to ${hi}); they are drawn as they are.`);
    [lo, hi] = [Math.min(lo, H.range[0]), Math.max(hi, H.range[1])];
  }
  const zero = isNum(H.zero)
    ? H.zero
    : (lo >= 0 && lo < hi * 0.7) || (lo < 0 && hi > 0)
      ? 0
      : hi <= 0
        ? hi
        : lo - (hi - lo) * 0.15 || lo - 1;
  if (!isNum(H.zero) && zero !== 0) notes.push(`The ground stands at ${+zero.toPrecision(3)}, not at 0. Set height.zero to change that.`);
  const span = Math.max(hi - zero, zero - lo) || 1;
  d.height = {
    name: words(H.name, 32),
    unit: words(H.unit, 16),
    lo,
    hi,
    zero,
    span,
    digits: Number.isInteger(H.digits) ? clamp(H.digits, 0, 6) : span >= 100 ? 0 : span >= 10 ? 1 : 2,
  };
  {
    const s = span / 8,
      p = 10 ** Math.floor(Math.log10(s)),
      k = [1, 2, 5, 10].find((k) => k * p >= s);
    d.height.line = +((k * p) / 2).toPrecision(6);
  } // every contour line stands for a round number
  d.water = isNum(raw.water) ? raw.water : null;
  const known = new Map(d.hills.map((h) => [h.id, h]));
  d.streams = list(raw.streams, 'streams', LIMIT.streams).map((s, i) => {
    const w = `streams[${i}]`,
      id = take(s, w),
      o = {
        id,
        name: words(s.name ?? s.id, 48),
        color: colour(s.color, i),
        value: values(s.value ?? 1, T, w + '.value', { lo: 0, hi: 1, missing: false }),
        reach: s.reach === undefined ? null : values(s.reach, T, w + '.reach', { lo: 0, hi: 1, missing: false }),
        note: words(s.note, 220),
        also: words(s.also, 48),
        through: null,
        path: null,
      };
    if (s.path !== undefined) {
      o.path = list(s.path, w + '.path', 40).map((p, k) => {
        const q = spot(p, `${w}.path[${k}]`);
        return isNum(p[2]) ? [...q, p[2]] : q;
      });
      if (o.path.length < 2) fail(w + '.path', 'needs at least two points');
    } else {
      o.through = list(s.through, w + '.through', 12).map(String);
      if (!o.through.length) fail(w, 'needs "through" (ids of hills) or "path" (points)');
      for (const t of o.through) if (!known.has(t)) fail(w + '.through', `there is no hill "${t}"`);
    }
    return o;
  });
  d.links = list(raw.links, 'links', LIMIT.links).map((l, i) => {
    const w = `links[${i}]`;
    for (const k of ['from', 'to']) if (!known.has(String(l?.[k]))) fail(`${w}.${k}`, `there is no hill "${l?.[k]}"`);
    if (l.from === l.to) fail(w, 'leads back to the same hill');
    if (!isNum(l.effect)) fail(w + '.effect', 'must be a number: how much of a change arrives');
    return {
      from: String(l.from),
      to: String(l.to),
      effect: clamp(l.effect, -3, 3),
      delay: Number.isInteger(l.delay) ? clamp(l.delay, 0, T) : 0,
    };
  });
  d.marks = list(raw.marks, 'marks', LIMIT.marks).map((m, i) => {
    const w = `marks[${i}]`,
      id = take(m, w);
    let at = null;
    if (Array.isArray(m.cell)) {
      if (!d.grid) fail(w + '.cell', 'needs a grid');
      const [a, b] = m.cell;
      if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a >= d.grid.cols || b >= d.grid.rows)
        fail(w + '.cell', 'lies outside the grid; counting begins at 0');
      at = place(d.grid, a, b);
    } else at = spot(m.at, w + '.at');
    return {
      id,
      name: words(m.name ?? m.id, 40),
      note: words(m.note, 220),
      also: words(m.also, 40),
      at,
      cell: Array.isArray(m.cell) ? m.cell.slice(0, 2) : null,
    };
  });
  // what the visitor has assumed: kept beside the numbers and never mixed into them. What no longer fits is left out
  d.assumed = new Map();
  if (raw.assumed && typeof raw.assumed === 'object' && !Array.isArray(raw.assumed))
    for (const [id, a] of Object.entries(raw.assumed).slice(0, LIMIT.hills)) {
      const step = d.time ? raw.time.steps.map(String).indexOf(String(a?.step)) : 0;
      if (known.has(id) && isNum(a?.value) && step >= 0) d.assumed.set(id, { value: a.value, step });
    }
  arrange(d);
  return { d, notes };
}
export function inLanguage(raw, lang) {
  const w = raw?.translations && Object.hasOwn(raw.translations, lang) ? raw.translations[lang] : null;
  if (!w || typeof w !== 'object') return raw;
  const t = (x) => (typeof x === 'string' && Object.hasOwn(w, x) && typeof w[x] === 'string' ? w[x] : x),
    some = (o, ...k) => {
      if (!o || typeof o !== 'object') return o;
      const n = { ...o };
      for (const q of k) if (q in n) n[q] = Array.isArray(n[q]) ? n[q].map(t) : t(n[q]);
      return n;
    };
  const things = (l) =>
      Array.isArray(l)
        ? l.map((x) => (x && typeof x === 'object' ? { ...some(x, 'name', 'note'), id: x.id ?? slug(x.name), also: x.name } : x))
        : l,
    out = some(raw, 'title', 'source'); // the steps of the time keep their first words in raw.assumed, so these are carried over with them
  if (raw.height) out.height = some(raw.height, 'name', 'unit');
  if (raw.time) out.time = some(raw.time, 'name', 'steps');
  if (raw.grid) out.grid = { ...raw.grid, x: some(raw.grid.x, 'name', 'unit', 'labels'), y: some(raw.grid.y, 'name', 'unit', 'labels') };
  for (const k of ['hills', 'streams', 'marks']) if (raw[k]) out[k] = things(raw[k]);
  if (raw.assumed && typeof raw.assumed === 'object')
    out.assumed = Object.fromEntries(Object.entries(raw.assumed).map(([id, a]) => [id, some(a, 'step')]));
  return out;
}
export function assume(raw, id, value, step) {
  const out = { ...raw, assumed: { ...(raw.assumed ?? {}) } };
  if (id === null) out.assumed = {};
  else if (value === null) delete out.assumed[id];
  else out.assumed[id] = { value, ...(step === null || step === undefined ? {} : { step }) };
  if (!Object.keys(out.assumed).length) delete out.assumed;
  return out;
}
// where a cell of the grid stands, and which cell a spot belongs to
export const half = (g) => (g.cols >= g.rows ? [6.6, (6.6 * (g.rows - 1)) / (g.cols - 1)] : [(6.6 * (g.cols - 1)) / (g.rows - 1), 6.6]);
export const place = (g, c, r) => {
  const [a, b] = half(g);
  return [((c / (g.cols - 1)) * 2 - 1) * a, ((r / (g.rows - 1)) * 2 - 1) * b];
};
export const cellAt = (g, x, z) => {
  const [a, b] = half(g),
    c = Math.round(((x / a + 1) / 2) * (g.cols - 1)),
    r = Math.round(((z / b + 1) / 2) * (g.rows - 1));
  return c < 0 || r < 0 || c >= g.cols || r >= g.rows ? null : [c, r];
};

// hills without a spot find one: what a stream or a link joins lies close together, everything else keeps its distance. Always the same result for the same names
function arrange(d) {
  const l = d.hills,
    n = l.length;
  if (!n) return;
  const size = clamp(3.1 * Math.sqrt(6 / Math.max(6, n)), 1.3, 3.1);
  l.forEach((h) => {
    h.size ??= size;
  });
  const free = l.filter((h) => !h.at);
  if (!free.length) return;
  if (free.length < n)
    for (const h of free) {
      let m = -1;
      for (let k = 0; k < 160; k++) {
        const a = k * 2.39996,
          r = 7.2 * Math.sqrt((k + 0.5) / 160),
          p = [Math.cos(a) * r, Math.sin(a) * r],
          w = Math.min(...l.filter((b) => b !== h && b.at).map((b) => Math.hypot(b.at[0] - p[0], b.at[1] - p[1]) - b.size * 0.6));
        if (w > m) {
          m = w;
          h.at = p;
        }
      }
    } // beside others that have their place: the widest gap
  l.forEach((h, i) => {
    if (!h.at) {
      const a = i * 2.39996,
        r = 7 * Math.sqrt((i + 0.5) / n);
      h.at = [Math.cos(a) * r, Math.sin(a) * r];
    }
  });
  const by = new Map(l.map((h) => [h.id, h])),
    pairs = [
      ...d.links.map((k) => [k.from, k.to]),
      ...d.streams.flatMap((s) => (s.through ?? []).slice(1).map((t, i) => [s.through[i], t])),
    ].map((p) => p.map((x) => by.get(x))),
    loose = new Set(free);
  for (let k = 0; k < 260; k++) {
    const q = 0.12 * (1 - k / 300);
    for (const h of free) h.p = [-h.at[0] * 0.02, -h.at[1] * 0.02];
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const a = l[i],
          b = l[j],
          x = a.at[0] - b.at[0] || 0.01,
          z = a.at[1] - b.at[1] || 0.01,
          w = Math.hypot(x, z),
          f = Math.max(0, (a.size + b.size) * 0.95 - w) / w;
        for (const [h, s] of [
          [a, 1],
          [b, -1],
        ])
          if (loose.has(h)) {
            h.p[0] += x * f * s * 2;
            h.p[1] += z * f * s * 2;
          }
      }
    for (const [a, b] of pairs) {
      const x = b.at[0] - a.at[0],
        z = b.at[1] - a.at[1],
        w = Math.hypot(x, z) || 1,
        f = (Math.max(0, w - (a.size + b.size) * 0.95) / w) * 0.5;
      for (const [h, s] of [
        [a, 1],
        [b, -1],
      ])
        if (loose.has(h)) {
          h.p[0] += x * f * s;
          h.p[1] += z * f * s;
        }
    }
    for (const h of free) {
      h.at = [h.at[0] + h.p[0] * q * 2, h.at[1] + h.p[1] * q * 2];
      const w = Math.hypot(...h.at);
      if (w > 7.6) h.at = h.at.map((x) => (x * 7.6) / w);
    }
  }
  for (const h of free) {
    delete h.p;
    h.at = h.at.map((x) => +x.toFixed(2));
  }
}

// what a value is between two steps. An unknown one is never invented: it only counts as far as the known neighbour reaches
export const between = (v, t) => {
  const a = Math.floor(t),
    b = Math.min(v.length - 1, a + 1),
    f = t - a,
    x = v[Math.min(a, v.length - 1)],
    y = v[b];
  return x === null || y === null ? (f < 0.5 ? x : y) : x + (y - x) * f;
};
// the visitor's assumptions: Map(id -> { value, step }). From that step on the hill stands where the visitor put it; along the links the difference travels on, later and weaker as the description says
export function series(d, wishes = new Map()) {
  const T = d.time?.steps.length ?? 1,
    base = d.hills.map((h) => h.value);
  if (!wishes.size) return { hills: base, touched: base.map(() => false) };
  const nr = new Map(d.hills.map((h, i) => [h.id, i])),
    delta = base.map(() => new Float64Array(T)),
    into = d.hills.map(() => []);
  for (const l of d.links) into[nr.get(l.to)].push([nr.get(l.from), l.effect, l.delay]);
  // no hill is pushed further than the whole height of the landscape: a loop of links must not run away
  for (let s = 0; s < T; s++)
    for (let round = 0; round < (d.links.some((l) => !l.delay) ? 6 : 1); round++)
      d.hills.forEach((h, i) => {
        const w = wishes.get(h.id);
        if (w && s >= w.step) {
          delta[i][s] = w.value - (base[i][s] ?? d.height.zero);
          return;
        }
        let x = 0;
        for (const [j, e, k] of into[i]) if (s >= k) x += delta[j][s - k] * e;
        delta[i][s] = clamp(x, -d.height.span, d.height.span);
      });
  return {
    hills: base.map((v, i) =>
      v.map((x, s) => (x === null ? (wishes.has(d.hills[i].id) && delta[i][s] ? d.height.zero + delta[i][s] : null) : x + delta[i][s])),
    ),
    touched: delta.map((x) => x.some((y) => Math.abs(y) > d.height.span * 0.004)),
  };
}

export function change(raw, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) fail('change', 'must be an object');
  const out = structuredClone(raw);
  for (const [k, v] of Object.entries(patch)) {
    if (v === null) {
      delete out[k];
      continue;
    }
    if (['hills', 'streams', 'marks'].includes(k)) {
      const l = (out[k] ??= []);
      for (const x of list(v, k, 99)) {
        const id = x?.id ?? slug(x?.name),
          i = l.findIndex((y) => (y.id ?? slug(y.name)) === id);
        if (x?.remove === true) {
          if (i >= 0) l.splice(i, 1);
          else fail(k, `there is no "${id}" to remove`);
          if (k === 'hills') {
            for (const s of out.streams ?? []) if (s.through) s.through = s.through.filter((t) => t !== id);
            out.streams = (out.streams ?? []).filter((s) => s.path || s.through?.length);
            out.links = (out.links ?? []).filter((y) => y.from !== id && y.to !== id);
          }
        } else if (i >= 0) l[i] = { ...l[i], ...x };
        else l.push(x);
      }
    } else if (k === 'translations' && v && typeof v === 'object') {
      out.translations ??= {};
      for (const [l, w] of Object.entries(v)) out.translations[l] = { ...(out.translations[l] ?? {}), ...w };
    } else if (k === 'links') {
      const l = (out.links ??= []);
      for (const x of list(v, k, 99)) {
        const i = l.findIndex((y) => y.from === x?.from && y.to === x?.to);
        if (x?.remove === true) {
          if (i >= 0) l.splice(i, 1);
        } else if (i >= 0) l[i] = { ...l[i], ...x };
        else l.push(x);
      }
    } else if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object') out[k] = { ...out[k], ...v };
    else out[k] = v;
  }
  return out;
}

// ---- tables
function cut(text) {
  const s = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'),
    head = s.slice(0, s.indexOf('\n') < 0 ? undefined : s.indexOf('\n')),
    sep = ['\t', ';', ','].map((c) => [c, head.split(c).length]).sort((a, b) => b[1] - a[1])[0][0],
    rows = [];
  let row = [],
    f = '',
    q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          f += '"';
          i++;
        } else q = false;
      } else f += c;
    } else if (c === '"' && !f.trim()) {
      q = true;
      f = '';
    } else if (c === sep) {
      row.push(f.trim());
      f = '';
    } else if (c === '\n') {
      row.push(f.trim());
      f = '';
      if (row.some(Boolean)) rows.push(row);
      row = [];
    } else f += c;
  }
  row.push(f.trim());
  if (row.some(Boolean)) rows.push(row);
  return { rows, sep };
}
// "1,234.5" and "1.234,5" are both read rightly where that can be told; a comma as the separator of the columns settles it
export function number(s, sep = ',') {
  let t = String(s).replace(/[\s\u00a0%€$£]/g, '');
  if (!t || /^(na|nan|null|-|–|n\/a)$/i.test(t)) return null;
  const c = t.lastIndexOf(','),
    p = t.lastIndexOf('.');
  if (c >= 0 && p >= 0) t = c > p ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (c >= 0) t = sep === ',' && /^[-+]?\d{1,3}(,\d{3})+$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.');
  const x = Number(t);
  return Number.isFinite(x) ? x : NaN;
}
export function fromCsv(text, name = 'Table') {
  const { rows, sep } = cut(text);
  if (rows.length < 2) fail('table', 'needs a line with the names of the columns and at least one line below it');
  const w = Math.max(...rows.map((r) => r.length)),
    n = (s) => number(s, sep),
    body = rows.slice(1),
    head = rows[0].concat(new Array(w).fill('')).slice(0, w),
    title = words(name.replace(/\.[a-z]+$/i, '').replace(/[_-]+/g, ' '), 70) || 'Table',
    out = { title: title[0].toUpperCase() + title.slice(1), source: words(name, 140), real: true };
  const numeric = (i) => {
      const v = body.map((r) => n(r[i] ?? ''));
      return v.some((x) => x !== null) && !v.some(Number.isNaN);
    },
    num = head.map((_, i) => numeric(i)),
    nums = num.filter(Boolean).length,
    allNum = rows[0].every((s) => {
      const x = n(s);
      return x !== null && !Number.isNaN(x);
    });
  const cells = body.map((r) => r.map(n));
  if (allNum && nums === w && w > 3) {
    const v = rows.map((r) => head.map((_, i) => n(r[i] ?? '')));
    return tooMany(v[0].length, v.length) ?? { ...out, grid: { cols: w, rows: v.length, values: v.flat() } };
  } // nothing but numbers: the block itself is the ground
  if (w === 3 && nums === 3) {
    const xs = [...new Set(cells.map((r) => r[0]))].sort((a, b) => a - b),
      ys = [...new Set(cells.map((r) => r[1]))].sort((a, b) => a - b);
    if (xs.length > 1 && ys.length > 1 && xs.length < body.length && ys.length < body.length && xs.length * ys.length <= body.length * 2) {
      const v = new Array(xs.length * ys.length).fill(null);
      for (const [x, y, z] of cells) v[ys.indexOf(y) * xs.length + xs.indexOf(x)] = z;
      return (
        tooMany(xs.length, ys.length) ?? {
          ...out,
          height: { name: words(head[2], 32) },
          grid: {
            cols: xs.length,
            rows: ys.length,
            x: { name: head[0], labels: xs.map(String) },
            y: { name: head[1], labels: ys.map(String) },
            values: v,
          },
        }
      );
    }
  } // x, y, value
  if (w === 3 && num[2] && !num[0]) {
    const who = [...new Set(body.map((r) => r[0]))],
      when = [...new Set(body.map((r) => r[1]))];
    if (when.every((x) => !Number.isNaN(n(x)) && n(x) !== null)) when.sort((a, b) => n(a) - n(b));
    if (when.length > 1 && who.length < body.length && when.length < body.length && who.length * when.length <= body.length * 2) {
      const m = new Map(body.map((r) => [r[0] + '\n' + r[1], n(r[2])]));
      return {
        ...out,
        height: { name: words(head[2], 32) },
        time: { name: words(head[1], 24), steps: when },
        hills: few(who.map((a) => ({ name: a, value: when.map((t) => m.get(a + '\n' + t) ?? null) }))),
      };
    }
  } // thing, time, value
  const label = num.findIndex((x) => !x),
    cols = head.map((_, i) => i).filter((i) => num[i]);
  if (label < 0 && nums > 1) {
    const when = body.map((r) => r[0]);
    return {
      ...out,
      time: { name: words(head[0], 24), steps: when },
      hills: few(cols.slice(1).map((i) => ({ name: head[i] || `Column ${i + 1}`, value: cells.map((r) => r[i] ?? null) }))),
    };
  } // first column = time, one thing per column
  if (label < 0 || !cols.length) fail('table', 'has no column with numbers that could become heights');
  // things in the lines. Several number columns are steps in time when their names look like it (2019, Q1, Jan …), or when the names of the lines do; otherwise every pair of line and column is a cell of the ground
  const dateish = (s) =>
    /^(\D{0,3}\d{4}([-/.]\d{1,2}){0,2}|q[1-4].*|\d{1,2}[./-]\d{1,2}([./-]\d{2,4})?|(jan|feb|mar|mär|apr|mai|may|jun|jul|aug|sep|okt|oct|nov|dez|dec)\w*\.?( \d{2,4})?|(year|jahr|week|woche|day|tag|month|monat|step)\s?\d+)$/i.test(
      s,
    );
  if (cols.length === 1)
    return {
      ...out,
      height: { name: words(head[cols[0]], 32) },
      hills: few(body.map((r, i) => ({ name: r[label], value: cells[i][cols[0]] })).filter((h) => h.name && h.value !== null)),
    };
  if (body.every((r) => dateish(r[label])))
    return {
      ...out,
      time: { name: words(head[label], 24), steps: body.map((r) => r[label]) },
      hills: few(cols.map((i) => ({ name: head[i], value: cells.map((r) => r[i] ?? null) }))),
    };
  if (cols.every((i) => dateish(head[i])))
    return {
      ...out,
      time: { name: /^\d{4}$/.test(head[cols[0]]) ? 'Year' : '', steps: cols.map((i) => head[i]) },
      hills: few(body.map((r, k) => ({ name: r[label], value: cols.map((i) => cells[k][i] ?? null) }))),
    };
  return (
    tooMany(cols.length, body.length) ?? {
      ...out,
      grid: {
        cols: cols.length,
        rows: body.length,
        x: { labels: cols.map((i) => head[i]) },
        y: { name: head[label], labels: body.map((r) => r[label]) },
        values: body.flatMap((_, k) => cols.map((i) => cells[k][i] ?? null)),
      },
    }
  );
}
const tooMany = (c, r) =>
  c > LIMIT.side || r > LIMIT.side
    ? fail('table', `is ${c} x ${r}; at most ${LIMIT.side} x ${LIMIT.side} fit. Average neighbouring lines first`)
    : null;
// two lines with the same name would share one hill: the second one is numbered. More than fit are not cut off in silence
function few(l) {
  const seen = new Map(),
    out = l.map((h) => {
      const id = slug(h.name),
        k = (seen.get(id) ?? 0) + 1;
      seen.set(id, k);
      return { id: k > 1 ? `${id.slice(0, 36)}-${k}` : id, ...h, name: k > 1 ? `${h.name} (${k})` : h.name };
    });
  if (out.length > LIMIT.hills) fail('table', `has ${out.length} things; ${LIMIT.hills} hills fit. Choose or group them first`);
  return out;
}
export const say = (d, v, unit = true) =>
  v === null || v === undefined
    ? '–'
    : `${v.toFixed(d.height.digits)}${unit && d.height.unit ? (d.height.unit === '%' ? '' : ' ') + d.height.unit : ''}`;
