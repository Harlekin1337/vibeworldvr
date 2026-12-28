// The controls of every kind of room: everything reachable on every device, nothing belongs to two actions, the way out belongs to nobody but the core.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inMenu,
  KINDS,
  DEVICES,
  RESERVED,
  FIXED,
  bind,
  checkActions,
  moves,
  fixed,
  inputWord,
  allWords,
} from '../public/kern/steuerung-daten.js';
import { worte } from '../public/kern/sprachen/en.js';

test('every action of every kind of room can be reached with controllers, bare hands and at the screen', () => {
  for (const type of Object.keys(KINDS)) for (const d of DEVICES) assert.deepEqual(bind(type, {}, d).missing, [], `${type} on ${d}`);
});
test('no input stands for two actions of the same room, and moving keeps its own', () => {
  const shared = ['point', 'watch', 'watch-menu', 'triggers', 'two-hands', 'two-hands-turn'];
  for (const type of Object.keys(KINDS))
    for (const d of DEVICES) {
      const l = [...bind(type, {}, d).rows.filter((r) => !r.own), ...moves(type, d)].map((r) => r.input).filter((i) => !shared.includes(i));
      assert.equal(new Set(l).size, l.length, `${type} on ${d}: ${l}`);
    }
});
test('the way out exists on every device, and no kind of room uses its name', () => {
  for (const d of DEVICES)
    assert.ok(
      fixed(d).some((f) => f.id === 'pause'),
      d,
    );
  for (const k of Object.values(KINDS))
    for (const a of k.actions) {
      assert.ok(!RESERVED.includes(a.id), a.id);
      assert.match(a.id, /^[a-z0-9-]{1,24}$/);
    }
  const core = new Set(
    FIXED.flatMap((f) => [f.controller, f.hand, f.desk]).filter((i) => /watch-face|hold$|Escape/.test(i) && !/trigger|pinch|click/.test(i)),
  );
  for (const type of Object.keys(KINDS))
    for (const d of DEVICES) for (const r of bind(type, {}, d).rows) assert.ok(!core.has(r.input), `${type}: ${r.id} takes ${r.input}`);
});
test('a room file may rename and hide, nothing else', () => {
  const evil = JSON.parse(
    '{"zoom":{"label":"<b>Closer</b>","controller":"b-y","off":"yes"},"fly-to":{"off":true},"home-scale":{"label":"Leave VR"},"pause":{"off":true},"stop":{"label":"x"},"new-one":{"label":"y"},"__proto__":{"off":true}}',
  );
  assert.deepEqual(checkActions('universe', evil), { zoom: { label: 'b Closer /b' }, 'fly-to': { off: true } });
  const l = bind('universe', evil, 'controller').rows;
  assert.equal(l.find((r) => r.id === 'zoom').input, 'stick-right-y');
  assert.ok(!l.some((r) => r.id === 'fly-to'));
  for (const odd of [null, 5, 'x', [], { zoom: null }, { zoom: [] }]) assert.deepEqual(checkActions('universe', odd), {});
});
test('an unknown kind of room still has walking and the way out', () => {
  assert.deepEqual(bind('constructor', {}, 'desk').rows, []);
  assert.ok(moves('no-such-kind', 'controller').length);
});
test('a boolean without a button of its own goes to the watch, at the screen to a number key', () => {
  KINDS.probe = {
    movement: ['move', 'turn', 'jump', 'fly'],
    actions: [{ id: 'one', name: 'A', kind: 'boolean', controller: ['a'], hand: [], desk: ['KeyW'] }],
  };
  try {
    assert.equal(bind('probe', {}, 'controller').rows[0].input, 'watch');
    assert.equal(bind('probe', {}, 'hand').rows[0].input, 'watch');
    assert.equal(bind('probe', {}, 'desk').rows[0].input, 'Digit1');
  } finally {
    delete KINDS.probe;
  }
});
test('the menu of the room has something in every kind of room, never the core and never what needs pointing', () => {
  for (const type of Object.keys(KINDS))
    for (const d of ['controller', 'hand']) {
      const l = bind(type, {}, d).rows.filter((r) => inMenu(type, r));
      assert.ok(l.length > 0, `${type} on ${d}`);
      assert.ok(!l.some((r) => r.own || (r.input === 'point' && d === 'controller') || RESERVED.includes(r.id)), type);
    }
  assert.ok(!bind('universe', { 'home-scale': { off: true } }, 'controller').rows.some((r) => r.id === 'home-scale'));
  assert.equal(bind('map', { places: { label: 'Reiseziele' } }, 'hand').rows.find((r) => r.id === 'places').label, 'Reiseziele');
});
test('every word of the controls has an English one', () => {
  assert.deepEqual(
    allWords().filter((w) => !Object.hasOwn(worte, w)),
    [],
  );
  for (const type of Object.keys(KINDS))
    for (const d of DEVICES)
      for (const r of bind(type, {}, d).rows) assert.notEqual(inputWord(d, r.input), r.input === 'x' ? '' : undefined);
});
