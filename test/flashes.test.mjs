// Lightning in the game room: never more than three flashes within one second, however hard the storm is (photosensitive people)
import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.navigator ??= { userAgent: '' }; // Node 20 has none
const { THREE } = await import('../public/vendor/iwsdk.js'),
  { baueWetter } = await import('../public/kern/welt/wetter.js');

// rises of the light, counted in every window of one second. hit(t) = how bright a hit in the game shines at that moment
function meiste(sekunden, hit = () => 0) {
  const U = { blitz: { value: new THREE.Vector4() }, blitzR: { value: new THREE.Vector4() } },
    w = baueWetter(U, (m) => m, { FERN: '', HIMMEL: '' }),
    S = { storm: 1, rain: 0, floor: 'water', base: 340 },
    f = { x: 0, y: 130, z: 0, vx: 0, vy: 0, vz: 17, yaw: 0, helle: 0 },
    wolken = [{ x: 0, z: -900, y: 340, w: 600, d: 900, v: 1, da: 1 }],
    auge = new THREE.Vector3(0, 130, 0),
    l = [];
  let vor = 0,
    viel = 0;
  for (let i = 0; i < sekunden * 72; i++) {
    const t = i / 72;
    f.helle = hit(t);
    w.bild(1 / 72, { S, f, wolken, F: null, fliegt: true, zeigt: true, auge });
    const x = U.blitz.value.w;
    if (x > vor + 0.05) l.push(t);
    vor = x;
    while (l.length && t - l[0] >= 1) l.shift();
    viel = Math.max(viel, l.length);
  }
  return { viel, blitze: w.blitze };
}
test('the hardest storm never flashes more than three times a second', () => {
  const { viel, blitze } = meiste(1200);
  assert.ok(blitze > 200, `only ${blitze} strikes, that proves nothing`);
  assert.ok(viel <= 3, `${viel} flashes within a second`);
});
test('hits in the game count too', () => {
  const { viel } = meiste(600, (t) => Math.exp(-(t % 0.7) * 6));
  assert.ok(viel <= 3, `${viel} flashes within a second`);
});
