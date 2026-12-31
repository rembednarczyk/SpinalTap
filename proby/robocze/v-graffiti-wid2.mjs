import { readFileSync, writeFileSync, mkdirSync, appendFileSync } from 'node:fs';
import { gra } from './v-graffiti-lib2.mjs';
const [od, ile] = process.argv.slice(2).map(Number); const S = '/tmp/claude-0/s/999399459739/scratchpad';
const P = JSON.parse(readFileSync(`${S}/v-graffiti-proba2.json`)).slice(od, od + ile); mkdirSync(`${S}/v-graffiti-wid2`, { recursive: true });
const g = await gra(`${S}/pm/graffiti/dist-po`, 'weather=clear&crowd=off&traffic=off&models=off', { w: 480, h: 270, godzina: 13 });
let i = od;
for (const r of P) {
  const t = Date.now(), fov = 60, d = Math.max(2.2, r.w * 0.72, r.h * 1.25), oko = { x: r.x + r.nx * d, y: r.y, z: r.z + r.nz * d }, cel = { x: r.x, y: r.y, z: r.z };
  const png = await g.page.evaluate(async ({ oko, cel, fov, q }) => {
    const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); s.teleport(q.x, q.z, 0); s.step(1); globalThis.__kadr = { fov: fov * Math.PI / 180, przes: 0 }; s.view(oko, cel);
    const t0 = performance.now(); const od = s.frames(); while (!(performance.now() - t0 > 6000 && s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await kl();
    const u = await s.capture(); const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const D = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 0; k < D.length; k += 4) if (D[k] > 130 && D[k + 2] > 130 && D[k + 1] < 0.6 * Math.min(D[k], D[k + 2])) n++;
    return [u, n, c.width, c.height];
  }, { oko, cel, fov, q: { x: r.x + r.nx * (d + 6), z: r.z + r.nz * (d + 6) } });
  const [u, n, W, H] = png, vh = 2 * (d - 0.02) * Math.tan(fov * Math.PI / 360), exp = (r.w / (vh * W / H)) * (r.h / vh) * W * H;
  writeFileSync(`${S}/v-graffiti-wid2/${String(i).padStart(2, '0')}-${r.name}.png`, Buffer.from(u.split(',')[1], 'base64'));
  appendFileSync(`${S}/v-graffiti-wid2.txt`, `${i} ${r.name} ${r.x} ${r.z} w=${r.w} h=${r.h.toFixed(2)} widac=${(n / exp).toFixed(2)} ${((Date.now() - t) / 1000).toFixed(0)}s\n`); i++;
}
await g.stop();
