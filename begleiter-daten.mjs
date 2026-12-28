// The companions, as plain data. A companion belongs to the person, not to a room: it has a shape, it comes along through every door, and what it remembers stays with the person.
// A team is a few of them together, each with a role. It is only names: which shape, which role. It holds no program, no address, no key, and it changes nothing about what an AI may do.
// Everything that comes from a file passes through `pruefe`. No server, no browser here, so it can be tested by itself.
import { ROLES, SHAPES, NAME, GEHEIM, kurz, kennung } from './raum-daten.mjs';
export const FORMAT = 'companion/1',
  MEHR = 4,
  TEAMS = 12,
  MERKT = 40;
// what a shape does when nobody says otherwise, and by which words it is called
export const VON = { orb: 'companion', rabe: 'researcher', loewe: 'builder', galaxie: 'checker', schwarm: 'writer' };
export const RUFNAMEN = {
  orb: ['orb'],
  rabe: ['rabe', 'raben', 'kolkrabe', 'kolkraben', 'raven'],
  loewe: ['löwe', 'löwen', 'loewe', 'lion'],
  galaxie: ['galaxie', 'galaxy'],
  schwarm: ['schwarm', 'swarm'],
};
// The ways of a companion: how near it stays, whether it comes down, sits on a hand, what it plays. They belong to the single companion and stand in its file ("ways"); the program only reads them.
// WEISEN = what a body does when its file says nothing, and at the same time the list of what this body is able to do: a field that is missing here means nothing for it (an orb has no feet). GRENZEN = how far a file may go
export const WEISEN = {
  rabe: { distance: 2.5, lands: true, hand: true, touch: true, fetches: true, lively: 0.5, plays: ['roll', 'dive'] },
  orb: { distance: 1.45, fetches: true, lively: 0.5, plays: ['around', 'loop', 'peek', 'dart', 'things'] },
  loewe: {},
  galaxie: {},
  schwarm: {},
};
export const GRENZEN = { rabe: { distance: [2, 5] }, orb: { distance: [0.8, 4] } };
export function weise(roh, shape) {
  const w = roh && typeof roh === 'object' && !Array.isArray(roh) ? roh : {},
    aus = {};
  for (const [k, v] of Object.entries(WEISEN[shape] ?? {})) {
    const x = Object.hasOwn(w, k) ? w[k] : undefined,
      [a, b] = GRENZEN[shape]?.[k] ?? [0, 1];
    aus[k] =
      typeof v === 'number'
        ? typeof x === 'number' && Number.isFinite(x)
          ? Math.max(a, Math.min(b, x))
          : v
        : typeof v === 'boolean'
          ? typeof x === 'boolean'
            ? x
            : v
          : Array.isArray(x)
            ? v.filter((p) => x.includes(p))
            : [...v];
  }
  return aus;
}
// the same in words, for the AI that speaks for it: so it promises nothing its body does not do
export function weiseInWorten(w, shape) {
  if (!w || w.distance === undefined) return '';
  const m = String(Math.round(w.distance * 10) / 10).replace('.', ',');
  return [
    `hält etwa ${m} m Abstand`,
    w.lands ? 'landet auf dem Boden und auf Wasser' : 'landet nie',
    w.hand ? 'setzt sich auf eine ruhig hochgehaltene Hand' : 'setzt sich nicht auf die Hand',
    w.touch ? 'lässt sich streicheln' : 'weicht Händen aus',
    w.fetches ? 'fängt Geworfenes und bringt es zurück' : 'fängt nichts',
  ].join(', ');
}
const VORLAGE = [
  ['standard', 'Rabe und Orb', ['rabe', 'orb']],
  ['bauen', 'Bauen', ['loewe', 'galaxie']],
  ['schreiben', 'Schreiben', ['schwarm', 'orb']],
];
const zeit = (x) => {
    const t = Date.parse(x ?? '');
    return Number.isFinite(t) ? new Date(t).toISOString() : null;
  },
  einfach = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});

// at most four, no shape and no role twice: the role is the name under which one of them answers
export function mitglieder(l) {
  const aus = [],
    rollen = new Set();
  for (const m of Array.isArray(l) ? l.slice(0, 12) : []) {
    const x = typeof m === 'string' ? { shape: m } : einfach(m);
    if (!SHAPES.includes(x.shape) || aus.some((y) => y.shape === x.shape)) continue;
    const role = [x.role, VON[x.shape], ...Object.keys(ROLES)].find(
      (r) => typeof r === 'string' && Object.hasOwn(ROLES, r) && !rollen.has(r),
    );
    if (!role) continue;
    rollen.add(role);
    aus.push({ shape: x.shape, role, ...(NAME.test(x.as ?? '') ? { as: x.as } : {}) });
    if (aus.length === MEHR) break;
  }
  return aus;
}
// one companion as a file: { "format": "companion/1", "kind": "companion", "name": "Munin", "shape": "rabe", "role": "researcher", "manner": "Speaks little and dryly.", "by": "…", "license": "…" }.
// It gives a body the program has a name, a role, a manner of speaking and its ways (WEISEN). More it cannot do
export function figur(roh, id) {
  if (
    !roh ||
    typeof roh !== 'object' ||
    roh.format !== FORMAT ||
    roh.kind !== 'companion' ||
    !NAME.test(id ?? '') ||
    Object.hasOwn(Object.prototype, id) ||
    !SHAPES.includes(roh.shape)
  )
    return null;
  const klar = (t, n) => (GEHEIM.test(String(t)) ? '' : kurz(String(t ?? '').replace(/[<>]/g, ' '), n)),
    name = klar(roh.name, 24);
  return name
    ? {
        id,
        name,
        shape: roh.shape,
        role: Object.hasOwn(ROLES, roh.role ?? '') ? roh.role : VON[roh.shape],
        manner: klar(roh.manner, 240),
        ways: weise(roh.ways, roh.shape),
        by: klar(roh.by, 40),
        license: klar(roh.license, 30),
      }
    : null;
}
const team = (x) => {
  const m = mitglieder(x?.members),
    id = NAME.test(x?.id ?? '') && !Object.hasOwn(Object.prototype, x.id) ? x.id : kennung(x?.name);
  return m.length && id
    ? {
        id,
        name: (GEHEIM.test(String(x.name)) ? '' : kurz(String(x.name ?? '').replace(/[<>]/g, ' '), 24)) || id,
        members: m,
        ...(x.archived === true ? { archived: true } : {}),
      }
    : null;
};
export const anfang = () => ({
  format: FORMAT,
  called: null,
  team: null,
  members: [],
  teams: VORLAGE.map(([id, name, l]) => ({ id, name, members: mitglieder(l) })),
  rooms: {},
  remembers: true,
  memory: [],
});
// called: true = he was called and comes along · false = sent away, here and now · null = nobody has said anything, the room decides as before
export function pruefe(roh) {
  if (!roh || typeof roh !== 'object' || Array.isArray(roh) || roh.format !== FORMAT) return anfang();
  const da = new Set(),
    teams = (Array.isArray(roh.teams) ? roh.teams : [])
      .slice(0, 40)
      .map(team)
      .filter((t) => t && !da.has(t.id) && da.add(t.id))
      .slice(0, TEAMS * 2);
  return {
    format: FORMAT,
    called: typeof roh.called === 'boolean' ? roh.called : null,
    team: teams.some((t) => t.id === roh.team) ? roh.team : null,
    members: mitglieder(roh.members),
    teams,
    rooms: Object.fromEntries(
      Object.entries(einfach(roh.rooms))
        .filter(([k, v]) => NAME.test(k) && !Object.hasOwn(Object.prototype, k) && teams.some((t) => t.id === v))
        .slice(-200),
    ),
    remembers: roh.remembers !== false,
    memory: (Array.isArray(roh.memory) ? roh.memory : []).map(satz).filter(Boolean).slice(-MERKT),
  };
}
const satz = (m) => {
  const t = kurz(m?.text, 160);
  return t && Number.isInteger(m.nr) && !GEHEIM.test(t)
    ? { nr: m.nr, text: t, room: NAME.test(m.room ?? '') ? m.room : null, at: zeit(m.at) ?? new Date(0).toISOString() }
    : null;
};

// ---- what can be done with them. Each takes the state and gives back a new one
const vornan = (l, shape) => [...l.filter((m) => m.shape === shape), ...l.filter((m) => m.shape !== shape)],
  gleich = (a, b) => a.length === b.length && a.every((m) => b.some((n) => n.shape === m.shape && n.role === m.role && n.as === m.as));
const zuTeam = (d) => ({
  ...d,
  team: d.members.length > 1 ? (d.teams.find((t) => !t.archived && gleich(t.members, d.members))?.id ?? null) : null,
});
export const TATEN = {
  // one is called by name: whoever is in the team steps to the front, anybody else comes alone
  call: (d, v) => {
    const shape = v.shape ?? d.members[0]?.shape ?? 'orb';
    if (!SHAPES.includes(shape)) throw new Error('Diese Gestalt gibt es nicht');
    return zuTeam({
      ...d,
      called: true,
      members:
        v.as !== undefined && d.members.some((m) => m.shape === shape && (m.as ?? null) !== v.as)
          ? mitglieder(vornan(d.members, shape).map((m, i) => (i ? m : { ...m, as: v.as, role: v.role ?? m.role })))
          : d.members.some((m) => m.shape === shape)
            ? vornan(d.members, shape)
            : mitglieder([{ shape, role: v.role, as: v.as }]),
    });
  },
  // null = the room decides again
  away: (d, v) => ({ ...d, called: v.called === null ? null : false }),
  // several at once: one more, or one less
  join: (d, v) => {
    if (!SHAPES.includes(v.shape)) throw new Error('Diese Gestalt gibt es nicht');
    const drin = d.members.some((m) => m.shape === v.shape);
    if (drin && d.members.length === 1) return d;
    if (!drin && d.members.length >= MEHR) throw new Error(`Höchstens ${MEHR} in einem Team`);
    const l = drin ? d.members.filter((m) => m.shape !== v.shape) : [...d.members, { shape: v.shape }];
    return zuTeam({ ...d, called: true, members: mitglieder(l) });
  },
  role: (d, v) => {
    if (!Object.hasOwn(ROLES, v.role ?? '')) throw new Error('Rollen: ' + Object.keys(ROLES).join(', '));
    return zuTeam({ ...d, members: mitglieder(d.members.map((m) => (m.shape === v.shape ? { ...m, role: v.role } : m))) });
  },
  load: (d, v) => {
    const t =
      d.teams.find((t) => t.id === v.team) ??
      d.teams.find((t) => !t.archived && t.name.toLowerCase() === String(v.team ?? '').toLowerCase());
    if (!t) throw new Error('Dieses Team gibt es nicht');
    return { ...d, called: true, team: t.id, members: t.members, teams: d.teams.map((x) => (x === t ? { ...t, archived: false } : x)) };
  },
  save: (d, v) => {
    if (d.members.length < 1) throw new Error('Es ist noch niemand da');
    const name = kurz(v.name, 24),
      alt = d.teams.find((t) => (name ? t.name.toLowerCase() === name.toLowerCase() : gleich(t.members, d.members))),
      neu = team({ ...alt, name: name || alt?.name || kurz(v.auto, 24) || 'Team', members: d.members, archived: false });
    if (!neu) throw new Error('Dieser Name geht nicht');
    if (!alt) {
      if (d.teams.filter((t) => !t.archived).length >= TEAMS) throw new Error(`Höchstens ${TEAMS} Teams. Erst eines weglegen.`);
      const b = neu.id;
      for (let i = 2; d.teams.some((t) => t.id === neu.id); i++) neu.id = `${b}-${i}`;
    }
    return { ...d, team: neu.id, teams: [...d.teams.filter((t) => t !== alt), neu] };
  },
  drop: (d, v) => ({
    ...d,
    team: d.team === v.team ? null : d.team,
    teams: d.teams.map((t) => (t.id === v.team ? { ...t, archived: true } : t)),
    rooms: Object.fromEntries(Object.entries(d.rooms).filter(([, t]) => t !== v.team)),
  }), // put away, not deleted: load brings it back
  room: (d, v) => {
    if (!NAME.test(v.room ?? '') || Object.hasOwn(Object.prototype, v.room)) throw new Error('Welcher Raum?');
    const rooms = { ...d.rooms };
    delete rooms[v.room];
    if (v.team) {
      if (!d.teams.some((t) => t.id === v.team)) throw new Error('Dieses Team gibt es nicht');
      rooms[v.room] = v.team;
    }
    return { ...d, rooms };
  },
  remembers: (d, v) => ({ ...d, remembers: v.on !== false }),
  forget: (d, v) => ({
    ...d,
    memory: v.all === true ? [] : v.last === true ? d.memory.slice(0, -1) : d.memory.filter((m) => m.nr !== Number(v.nr)),
  }),
};
export function tu(d, v) {
  if (!Object.hasOwn(TATEN, v?.tat ?? '')) throw new Error('Unbekannt: ' + kurz(v?.tat, 20));
  return pruefe(TATEN[v.tat](d, v));
}
// through a door: the team this room was given comes along by itself. Being sent away counts for one room only, and the quiet room begins empty
export function betritt(d, raum, still = false) {
  const t = d.teams.find((t) => t.id === d.rooms[raum]);
  return t ? { ...d, called: true, team: t.id, members: t.members } : { ...d, called: still ? null : d.called === false ? null : d.called };
}
export function merke(d, { text, room }) {
  const t = satz({ nr: 1 + Math.max(0, ...d.memory.map((m) => m.nr)), text, room, at: new Date().toISOString() });
  if (!t || !d.remembers || d.memory.some((m) => m.text.toLowerCase() === t.text.toLowerCase())) return d;
  return { ...d, memory: [...d.memory, t].slice(-MERKT) };
}

// who of them works in this room. One alone takes over what the room asks for, so nothing changes; a team brings its roles. In a room from somebody else nobody works, there they only show things
export const bringtMit = (d, raum) =>
  !raum || raum.guest || d.members.length < 2
    ? []
    : d.members.map((m) => ({ ...ROLES[m.role], id: m.role, shape: m.shape, brought: true }));
// "Raven, what is that?" -> 'rabe'
export const angesprochen = (text) => {
  const w = String(text ?? '').toLowerCase();
  return Object.keys(RUFNAMEN).find((s) => RUFNAMEN[s].some((n) => w.startsWith(n) && /^[\s,:!]/.test(w.slice(n.length)))) ?? null;
};

// ---- what can be pointed at, as the room in the headset reports it
export const ziele = (l) => {
  const da = new Set();
  return (Array.isArray(l) ? l : [])
    .slice(0, 40)
    .map((z) => ({ id: String(z?.id ?? ''), name: kurz(z?.name, 40), ...(z?.now === true ? { now: true } : {}) }))
    .filter((z) => /^[a-z0-9][a-z0-9-]{0,39}$/.test(z.id) && z.name && !da.has(z.id) && da.add(z.id));
};
