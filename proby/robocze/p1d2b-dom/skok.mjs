// Klatki od skoku o 240 m do zapisania siatki światła wokół oka: do 32, 64 i 112 m i całego okna.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
const { openGame, shoot, cameraNamed } = await import(process.env.ZDJECIA_LIB);
const quality = process.argv[2] ?? "high", rows = [];
for (const [name, dist] of [["przed", process.env.DIST_PRZED], ["po", process.env.DIST_PO]]) {
  const g = await openGame(dist, `weather=rain&look=full&crowd=off&traffic=off&quality=${quality}`, 22, [240, 136]);
  try {
    await shoot(g.page, cameraNamed("mega"));
    const r = await g.page.evaluate(async ({ quality }) => {
      const s = window.__seki, P = WebGL2RenderingContext.prototype, step = quality === "low" ? 2 : 1, high = 40 / step;
      const wait = async (ok, ms) => { const end = performance.now() + ms; while (!ok()) { if (performance.now() > end) return false; await new Promise((r) => requestAnimationFrame(r)); } return true; };
      s.simClock(false); s.setPaused(false);
      const at = (x) => { s.teleport(x, -90, 1.57); s.view({ x, y: 1.7, z: -92 }, { x: x + 80, y: 6, z: -94.5 }); };
      at(100); const far = await wait(() => s.citySettled() && s.modelsLoading() === 0, 300000);
      const f0 = s.frames(); await wait(() => s.frames() > f0 + 5, 60000);
      const blocks = [], kept = P.texSubImage3D; let from = 0;
      P.texSubImage3D = function (...a) { if (a[6] === high) blocks.push({ f: s.frames() - from, x: a[2] * step, z: a[4] * step }); return kept.apply(this, a); };
      from = s.frames(); const t0 = performance.now(); at(340);
      const done = await wait(() => s.frames() > from + 2 && s.citySettled(), 480000);
      const frames = s.frames() - from; P.texSubImage3D = kept;
      const eye = { x: 340, z: -92 }, off = (v, b) => { let best = 1e9; for (const w of [-256, 0, 256, 512]) best = Math.min(best, Math.max(b + w - v, v - (b + w + 16), 0)); return best; };
      const last = (m) => blocks.reduce((f, b) => (Math.max(off(eye.x, b.x), off(eye.z, b.z)) < m ? Math.max(f, b.f) : f), 0);
      return { far, done, blocks: blocks.length, to16: last(16), to32: last(32), to64: last(64), to112: last(112), all: last(1e8), frames, s: Math.round((performance.now() - t0) / 1000) };
    }, { quality });
    rows.push({ quality, name, ...r }); console.log(JSON.stringify(rows.at(-1))); writeFileSync(join(process.env.OUT, `skok-${quality}.json`), JSON.stringify(rows, null, 1));
  } finally { await g.stop(); }
}
