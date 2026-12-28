// A few loose words of light in the room, right where they help, and only the first times. No plate, no frame.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt, AUSGABE } from './luft.js';
export function baueHinweis(szene) {
  let gesehen = {};
  try {
    gesehen = JSON.parse(localStorage.getItem('hinweise') ?? '{}');
  } catch {}
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const g = c.getContext('2d'),
    bild = new THREE.CanvasTexture(c);
  bild.anisotropy = 8;
  const tafel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.48, 0.06),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      uniforms: { t: { value: bild }, da: { value: 0 }, zeit: geteilt.zeit },
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float da,zeit; void main(){ float a=texture2D(t,u).a, dunst=exp(-dot((u-.5)*vec2(3.2,3.4),(u-.5)*vec2(3.2,3.4))); gl_FragColor=vec4(mix(vec3(.004,.006,.014),vec3(1.,.88,.70)*1.05,a),max(a,dunst*.55)*da); ${AUSGABE} }`,
    }),
  );
  tafel.renderOrder = 22;
  tafel.visible = false;
  tafel.raycast = () => {};
  tafel.frustumCulled = false;
  szene.add(tafel);
  let folge = null,
    zeit = 0,
    steht = '',
    gross = 1;
  return {
    tafel,
    get steht() {
      return zeit > 0 ? steht : '';
    },
    // name = what it is about (counted, at most `mal` times ever), ort = a function that writes the place, so the words come along
    zeige(name, text, ort, { mal = 4, sek = 4.5, gross: g_ = 1 } = {}) {
      if ((gesehen[name] ?? 0) >= mal) return false;
      gesehen[name] = (gesehen[name] ?? 0) + 1;
      try {
        localStorage.setItem('hinweise', JSON.stringify(gesehen));
      } catch {}
      if (text !== steht) {
        steht = text;
        g.clearRect(0, 0, 1024, 128);
        g.font = '500 56px "Segoe UI", system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = '#fff';
        if (g.measureText(text).width <= 990) g.fillText(text, 512, 66);
        else {
          const m = text.length / 2,
            w = [...text.matchAll(/ /g)].map((x) => x.index).sort((a, b) => Math.abs(a - m) - Math.abs(b - m))[0] ?? text.length;
          g.font = '500 48px "Segoe UI", system-ui, sans-serif';
          g.fillText(text.slice(0, w), 512, 34, 990);
          g.fillText(text.slice(w + 1), 512, 94, 990);
        }
        bild.needsUpdate = true;
      }
      folge = ort;
      zeit = sek;
      gross = g_;
      return true;
    },
    weg() {
      zeit = Math.min(zeit, 0.3);
    },
    bild(dt, gast) {
      const u = tafel.material.uniforms.da;
      zeit -= dt;
      u.value += ((zeit > 0 ? 1 : 0) - u.value) * (1 - Math.exp(-dt * (zeit > 0 ? 6 : 4)));
      tafel.visible = u.value > 0.01;
      if (!tafel.visible || !folge) return;
      if (folge(tafel.position) === false) zeit = Math.min(zeit, 0);
      tafel.scale.setScalar(Math.max(0.75, tafel.position.distanceTo(gast) / 0.9) * gross);
      tafel.lookAt(gast);
    },
  };
}
