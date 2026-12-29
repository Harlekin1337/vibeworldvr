// A picture of the room he is just leaving. It stands behind its door in the white room, and small in the history. One extra picture, taken while the white is still coming; nothing waits for it.
// It is drawn the way the headset draws (same colours, same programs), so that no shader has to be built for it.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt } from './luft.js';
// square, because a door is tall and the history is wide: each takes its part. The server keeps nothing above 45 kB, so a picture with much in it is packed a little tighter
export const BILDWINKEL = 76;
const B = 640,
  GROSS = 44000;
export function baueSchnappschuss(szene, maler) {
  const k = new THREE.PerspectiveCamera(BILDWINKEL, 1, 0.1, 1500),
    blatt = () => {
      const c = document.createElement('canvas');
      c.width = c.height = B;
      return c;
    };
  let z = null,
    bytes = null,
    roh = null,
    tafel = null,
    laeuft = false;
  const baue = () => {
    z = new THREE.WebGLRenderTarget(B, B, { depthBuffer: true });
    z.texture.colorSpace = THREE.SRGBColorSpace;
    z.texture.internalFormat = 'RGBA8';
    z.isXRRenderTarget = true;
    bytes = new Uint8Array(B * B * 4);
    roh = blatt();
    tafel = blatt();
  };
  const packe = (q) => new Promise((f) => tafel.toBlob(f, 'image/jpeg', q)),
    alsText = (b) =>
      new Promise((f, nein) => {
        const l = new FileReader();
        l.onload = () => f(l.result);
        l.onerror = nein;
        l.readAsDataURL(b);
      });
  // ort: where the eyes were, gier: where he looked, weg: things that belong to him and not to the room. Gives back a JPEG as text, or null when there is nothing to see
  return {
    async nimm(ort, gier, weg = []) {
      if (laeuft) return null;
      laeuft = true;
      const war = weg.filter((o) => o.visible),
        ziel = maler.getRenderTarget(),
        xr = maler.xr.enabled,
        pix = geteilt.pix.value,
        auto = maler.autoClear;
      try {
        if (!z) baue();
        for (const o of war) o.visible = false;
        k.position.copy(ort);
        k.rotation.set(0.02, gier, 0, 'YXZ');
        k.updateMatrixWorld(true);
        geteilt.pix.value = B / 2 / Math.tan((BILDWINKEL * Math.PI) / 360);
        maler.xr.enabled = false;
        maler.autoClear = true;
        maler.setRenderTarget(z);
        maler.clear();
        maler.render(szene, k);
      } catch (e) {
        console.error('Bild', e);
        laeuft = false;
        return null;
      } finally {
        maler.setRenderTarget(ziel);
        maler.xr.enabled = xr;
        maler.autoClear = auto;
        geteilt.pix.value = pix;
        for (const o of war) o.visible = true;
      }
      try {
        await maler.readRenderTargetPixelsAsync(z, 0, 0, B, B, bytes);
        let summe = 0,
          n = 0;
        for (let i = 0; i < bytes.length; i += 4 * 37) {
          summe += bytes[i] + bytes[i + 1] + bytes[i + 2];
          n += 3;
        }
        if (summe / n < 0.15) return null;
        for (let i = 3; i < bytes.length; i += 4) bytes[i] = 255;
        roh.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(bytes.buffer), B, B), 0, 0);
        const g = tafel.getContext('2d');
        g.setTransform(1, 0, 0, -1, 0, B);
        /* the card counts its lines from below */ g.drawImage(roh, 0, 0);
        g.setTransform(1, 0, 0, 1, 0, 0);
        for (const q of [0.86, 0.76, 0.64, 0.5, 0.36, 0.22]) {
          const b = await packe(q);
          if (b && b.size <= GROSS) return await alsText(b);
        }
        return null;
      } catch (e) {
        console.error('Bild', e);
        return null;
      } finally {
        laeuft = false;
      }
    },
    raus() {
      z?.dispose();
    },
  };
}
