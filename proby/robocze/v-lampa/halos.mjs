// node halos.mjs <dist> <kat>
import { gra } from './lib.mjs'; import { writeFileSync, mkdirSync } from 'node:fs';
const [dist, kat] = process.argv.slice(2); mkdirSync(kat, { recursive: true });
const { page, stop } = await gra(dist, 'weather=clear&crowd=off&traffic=off', { w: 960, h: 540, godzina: 22 });
const sett = `(async()=>{const s=window.__seki,kl=()=>new Promise(r=>requestAnimationFrame(()=>r()));const od=s.frames();while(!(s.frames()>od+2&&s.citySettled()&&s.modelsLoading()===0))await kl();})()`;
await page.evaluate(sett);
const spr = () => page.evaluate(() => {
  const S = globalThis.__sheets, hb = globalThis.__hb.splice(0); const m = globalThis.__halo.haloMesh; const uv2 = m?.getVerticesData('uv2') ?? []; 
  const r = { budowy: hb.map(([t, v, b]) => [+t.toFixed(1), v, b]), trojkaty: m ? m.getTotalIndices() / 3 : 0 };
  if (!S) return r;
  let stare = 0, max = 0; const gdzie = [];
  for (const [k, sh] of S.held) { const [x, z, size, foot] = k.split(',').map(Number); const f = new S.constructor(S.ground).of(x, z, size, foot); const d = f.cells !== sh.cells ? 9 : Math.max(...f.heights.map((h, i) => Math.abs(h - sh.heights[i]))); if (d > 0.01) { stare++; max = Math.max(max, d); if (gdzie.length < 6) gdzie.push(k); } }
  // Plamy narysowane bez całego gruntu (nie w pamięci): policz arkusze z siatki, których środka nie ma w held.
  const p = m.getVerticesData('position'), c = m.getVerticesData('uv'); const mid = new Map(); for (let i = 0; i < uv2.length / 2; i++) if (uv2[i * 2 + 1] > 0.5) mid.set(`${p[i * 3].toFixed(2)},${p[i * 3 + 2].toFixed(2)}`, [p[i * 3], p[i * 3 + 2], uv2[i * 2]]);
  const h = new Set([...S.held.keys()].map((k) => k.split(',').slice(0, 2).map((v) => Math.fround(+v).toFixed(2)).join()));
  const bez = [...mid].filter(([k]) => !h.has(k)).map(([, v]) => v); const teraz = bez.filter(([x, z, s]) => { for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) if (S.ground(x + i * s / 8, z + j * s / 8, 0) === null) return false; return true; });
  const pl = window.__seki.state().player; const bl = bez.map(([x, z]) => Math.hypot(x - pl.x, z - pl.z)).sort((a, b) => a - b);
  return { ...r, plam: mid.size, held: S.held.size, stare, max, gdzie, bezGruntu: bez.length, gruntJuzJest: teraz.length, najblizszaBezGruntu: bl[0], teraz: teraz.slice(0, 5) };
});
console.log('START', JSON.stringify(await spr()));
const M = { wodop: [473, 264, 462, 226, 1.7, 0], w434: [448, -10, 434, -15.4, 2.2, 0], s99: [110, 512, 99, 502.6, 2.2, 0], plac18: [-8, 66, -18.3, 57.5, 2.5, 0], plac4: [6, 14, -4.3, 5.9, 2.5, 0], most: [2436, 335, 2447, 315, 3, 0] };
for (const [n, k] of Object.entries(M)) {
  const png = await page.evaluate(async ([x, z, cx, cz, wys, cw]) => {
    const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
    s.teleport(cx, cz, 0); s.step(1); const cy = s.state().player.y; s.teleport(x, z, 0); s.step(1); const y = s.state().player.y;
    const d = Math.hypot(cx - x, cz - z); s.teleport(x - (cx - x) / d * 3, z - (cz - z) / d * 3, 0); s.step(1);
    s.view({ x, y: y + wys, z }, { x: cx, y: cy + cw, z: cz });
    const od = s.frames(); while (!(s.frames() > od + 2 && s.citySettled() && s.modelsLoading() === 0)) await kl();
    return s.capture();
  }, k);
  writeFileSync(`${kat}/${n}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64')); console.log(n, JSON.stringify(await spr()));
}
await stop();
