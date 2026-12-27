// The short way to write an environment. It does what all of them need, so that the file itself only describes how it looks:
// the clock, the light of the companion, reflections on solid things, the ground, and rings where something touches it.
import { THREE } from '../../vendor/iwsdk.js';
import { setzeGelaende } from '../gelaende.js';
import { geteilt, mobil, wuerfler, RAUSCH, AUSGABE, AUGE } from '../luft.js';

const RINGS = 8,
  MOODS = ['nacht', 'nebel', 'polar', 'sterne']; // the four mood buttons of the panel, in their order

const known = new WeakMap(); // the same place stays the same builder, so that an update elsewhere does not build it again
export const easy = (make) =>
  known.get(make) ??
  known
    .set(make, async function baueOrt(renderer, scene) {
      const rings = { value: Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -99, 0)) };
      const place = await make({
        THREE,
        scene,
        renderer,
        mobile: mobil, // true in the browser of the headset: draw less there
        random: wuerfler(7), // repeatable chance, 0 to 1
        shared: {
          // uniforms, ready to be handed to a ShaderMaterial; all of them keep themselves up to date
          time: geteilt.zeit, // seconds
          eye: geteilt.gast, // where the visitor's head is
          orb: geteilt.orb,
          orbColor: geteilt.orbFarbe,
          orbLight: geteilt.orbLicht, // the companion as a lamp
          wind: geteilt.wind,
          pixels: geteilt.pix, // for points: gl_PointSize = size in metres * pixels / distance
          rings, // x, z, time of birth, strength
        },
        glsl: {
          NOISE: RAUSCH, // fb(vec2), fb3(vec3), ra(vec3) and friends
          OUTPUT: AUSGABE, // last line of every fragment shader: tone mapping, colour space, a little grain
          EYE: AUGE, // the eye that is being drawn; `cameraPosition` would be one point for both eyes
        },
      });
      setzeGelaende({ hoehe: place.height ?? (() => 0) });

      // light for the few solid things: controllers and what gets created
      const sun = new THREE.DirectionalLight(place.sunColor ?? '#ffffff', 1.4),
        orb = new THREE.PointLight('#ffb070', 1, 14, 1.8);
      sun.position.copy(place.sun ?? new THREE.Vector3(0, 1, 0)).multiplyScalar(40);
      scene.add(sun, orb);
      if (place.dome) {
        // the sky, seen once from the inside, becomes what glass and metal reflect
        scene.add(place.dome);
        const inside = new THREE.Scene(),
          copy = new THREE.Mesh(place.dome.geometry, place.dome.material),
          pmrem = new THREE.PMREMGenerator(renderer),
          xr = renderer.xr.enabled;
        place.dome.geometry.computeBoundingSphere();
        copy.scale.setScalar(20 / place.dome.geometry.boundingSphere.radius);
        inside.add(copy);
        renderer.xr.enabled = false;
        scene.environment = pmrem.fromScene(inside, 0, 0.1, 100).texture;
        renderer.xr.enabled = xr;
        pmrem.dispose();
      } else scene.add(new THREE.HemisphereLight('#c8d4ff', '#302838', 1.2));

      let next = 0;
      const last = new THREE.Vector3(1e9, 0, 0);
      const ring = (x, z, strength = 1) => {
        rings.value[(next = (next + 1) % RINGS)].set(x, z, geteilt.zeit.value, strength);
      };
      return {
        see: { ring },
        stimmungen: place.mood ? MOODS : MOODS.slice(0, 1),
        stimme(name, now) {
          place.mood?.(Math.max(0, MOODS.indexOf(name)), now);
        },
        folge(dt, eye, feet) {
          // once per picture
          geteilt.zeit.value += dt;
          geteilt.gast.value.copy(eye);
          if (feet < 0.05 && Math.hypot(eye.x - last.x, eye.z - last.z) > 0.7) {
            ring(eye.x, eye.z, 0.5);
            last.copy(eye);
          } // footsteps
          place.dome?.position.copy(eye);
          orb.position.copy(geteilt.orb.value);
          orb.color.copy(geteilt.orbFarbe.value);
          orb.intensity = 1.7 * geteilt.orbLicht.value;
          place.update?.(dt, eye);
        },
      };
    })
    .get(make);
