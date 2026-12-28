// A small picture of the room he is just leaving, for the history in the white room. One extra picture of 320 x 200, taken while the white is still coming; nothing waits for it.
// It is drawn the way the headset draws (same colours, same programs), so that no shader has to be built for it.
import { THREE } from '../vendor/iwsdk.js';
import { geteilt } from './luft.js';
const B = 320,
  H = 200;
export function baueSchnappschuss(szene, maler) {
  const k = new THREE.PerspectiveCamera(66, B / H, 0.1, 1500),
    z = new THREE.WebGLRenderTarget(B, H, { depthBuffer: true });
  z.texture.colorSpace = THREE.SRGBColorSpace;
  z.texture.internalFormat = 'RGBA8';
  z.isXRRenderTarget = true;
  const bytes = new Uint8Array(B * H * 4),
    tafel = document.createElement('canvas');
  tafel.width = B;
  tafel.height = H;
  let laeuft = false;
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
        for (const o of war) o.visible = false;
        k.position.copy(ort);
        k.rotation.set(0.02, gier, 0, 'YXZ');
        k.updateMatrixWorld(true);
        geteilt.pix.value = (H / 2) * 1.6;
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
        await maler.readRenderTargetPixelsAsync(z, 0, 0, B, H, bytes);
        const g = tafel.getContext('2d'),
          d = g.createImageData(B, H);
        let summe = 0;
        for (let y = 0; y < H; y++)
          for (let x = 0; x < B; x++) {
            const a = ((H - 1 - y) * B + x) * 4,
              b = (y * B + x) * 4;
            for (let i = 0; i < 3; i++) summe += d.data[b + i] = Math.min(255, bytes[a + i] * 1.15);
            d.data[b + 3] = 255;
          }
        if (summe / (B * H * 3) < 0.15) return null;
        g.putImageData(d, 0, 0);
        return tafel.toDataURL('image/jpeg', 0.72);
      } catch (e) {
        console.error('Bild', e);
        return null;
      } finally {
        laeuft = false;
      }
    },
    raus() {
      z.dispose();
    },
  };
}
