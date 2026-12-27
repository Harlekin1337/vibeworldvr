# Build your own environment

An environment is everything around you: sky, ground and lighting. The companion, the controls, the music and the objects work the same in all of them.

![Salt flat, deep sea, black hole](places.jpg)

## With a coding agent

Open this folder in Claude Code or another agent and describe what you want. For example:

> Read docs/make-an-environment.md and public/kern/umgebung/example.js. Build a new environment called "Moss hall": dark, wet moss on the ground, tall columns with pale green light in the distance, fog between them, and slowly drifting spores. When something touches the ground, the moss lights up in a ring. Add it to places.js.

Look at the result, tell the agent what you want changed, and repeat. The environments in this project were made the same way.

## By hand

1. Copy `public/kern/umgebung/example.js` to `public/kern/umgebung/moss.js`.
2. Add a line to the list in `public/kern/umgebung/places.js`:
   ```js
   moss: { name: 'Moss hall', load: () => import('./moss.js') },
   ```
3. Start the room and choose it on the start page, or open <http://localhost:4880/?place=moss>.

There is no build step. Reload the page to see a change. If the server is running, you can also update the environment without leaving the room: save your file, then raise the number in `public/fassung.json`. If the new file has an error, the room keeps the version that worked.

## The code

An environment is one function. It receives a few tools and returns what it built. This is a complete one:

```js
export default function ({ THREE, shared, glsl }) {
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(800, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...shared },
      vertexShader: `varying vec3 spot; void main(){ vec4 w=modelMatrix*vec4(position,1.); spot=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec3 spot;
        void main(){
          vec3 r=normalize(spot-${glsl.EYE});
          gl_FragColor=vec4(r.y>0. ? mix(vec3(.9,.4,.2),vec3(.05,.05,.2),sqrt(r.y)) : vec3(.03,.02,.05),1.);
          ${glsl.OUTPUT}
        }`,
    }),
  );
  dome.renderOrder = -20;
  return { dome };
}
```

**What you get**

| | |
|---|---|
| `THREE`, `scene`, `renderer` | three.js; add your objects to `scene` |
| `shared` | uniforms that keep themselves up to date: `time`, `eye`, `orb`, `orbColor`, `orbLight`, `wind`, `pixels`, `rings` |
| `shared.rings` | eight `vec4`: x, z, time of birth, strength. Footsteps and falling objects create one |
| `glsl.NOISE`, `glsl.OUTPUT`, `glsl.EYE` | noise functions, the last line of a fragment shader, and the eye being drawn |
| `mobile` | true in the browser of the headset itself |
| `random()` | random number from 0 to 1, the same sequence on every start |

**What you can return** (all of it is optional)

| | |
|---|---|
| `dome` | the sky mesh; it follows the visitor and is what glass and metal reflect |
| `sun`, `sunColor` | direction and colour of the light on solid things |
| `height(x, z)` | height of the ground in metres, used for walking, landing and falling |
| `mood(button, now)` | called with 0 to 3 for the four mood buttons in the panel |
| `update(dt, eye)` | called once per frame |

For full control, export `baueOrt(renderer, scene)` instead, as `nebelsee.js`, `tiefsee.js` and `loch.js` do.

## Tips

- **Both eyes:** use `glsl.EYE` instead of `cameraPosition` in shaders. Otherwise reflections and ray-marched surfaces look flat in the headset, even though they look right on the screen.
- **Speed:** the headset needs a new image for each eye 72 times a second. Shaders that cover the whole view, such as sky and ground, cost the most. Test in the headset early.
- **Comfort:** keep the horizon still and avoid more than three flashes per second.
- **Style:** the included environments use particles, light and fog up close and show solid shapes only in the distance. You don't have to follow that.

Known limits: the mood buttons in the panel keep the names from the Nebelsee, and changing the environment reloads the page, so you leave VR for a moment.
