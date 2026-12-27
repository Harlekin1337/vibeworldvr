// bake.mjs size out faces : draws the nebula in tiles and writes raw float faces (needs: npm i playwright)
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , N_, out, F_ = '0,1,2,3,4,5'] = process.argv,
  N = +N_;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
p.on('console', (m) => console.log(m.text().slice(0, 500)));
const src = fs.readFileSync(new URL('himmel.frag', import.meta.url), 'utf8');
await p.evaluate(
  ([src, N]) => {
    const K = 128,
      c = document.createElement('canvas');
    c.width = c.height = K;
    const g = c.getContext('webgl2');
    g.getExtension('EXT_color_buffer_float');
    const s = (t, q) => {
      const o = g.createShader(t);
      g.shaderSource(o, q);
      g.compileShader(o);
      if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.log(g.getShaderInfoLog(o));
      return o;
    };
    const pr = g.createProgram();
    g.attachShader(
      pr,
      s(g.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }'),
    );
    g.attachShader(pr, s(g.FRAGMENT_SHADER, src));
    g.linkProgram(pr);
    g.useProgram(pr);
    const t = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, t);
    g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, K, K);
    g.bindFramebuffer(g.FRAMEBUFFER, g.createFramebuffer());
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0);
    g.viewport(0, 0, K, K);
    const u = (n) => g.getUniformLocation(pr, n);
    window.kachel = (f, x, y) => {
      g.uniform2f(u('gr'), N, N);
      g.uniform2f(u('ecke'), x, y);
      g.uniform1i(u('seite'), f);
      g.drawArrays(g.TRIANGLES, 0, 3);
      const a = new Float32Array(K * K * 4);
      g.readPixels(0, 0, K, K, g.RGBA, g.FLOAT, a);
      let s = '';
      const b = new Uint8Array(a.buffer);
      for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
      return btoa(s);
    };
  },
  [src, N],
);
for (const f of F_.split(',').map(Number)) {
  const a = new Float32Array(N * N * 4),
    t = Date.now();
  for (let y = 0; y < N; y += 128)
    if (f === 2 || y < N * 0.56)
      for (let x = 0; x < N; x += 128) {
        const k = new Float32Array(
          new Uint8Array(Buffer.from(await p.evaluate(([f, x, y]) => kachel(f, x, y), [f, x, y]), 'base64')).buffer,
        );
        for (let j = 0; j < 128 && y + j < N; j++)
          a.set(k.subarray(j * 128 * 4, j * 128 * 4 + Math.min(128, N - x) * 4), ((y + j) * N + x) * 4);
      }
  fs.writeFileSync(`${out}-${f}.f32`, Buffer.from(a.buffer));
  console.log('seite', f, Date.now() - t, 'ms');
}
await b.close();
