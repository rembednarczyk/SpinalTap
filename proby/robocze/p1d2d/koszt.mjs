import { writeFileSync } from "node:fs";
import { join } from "node:path";
const { openGame, shoot, cameraNamed } = await import(process.env.ZDJECIA_LIB);
const quality = process.argv[2] ?? "high";
const rows = [];
const save = () => writeFileSync(join(process.env.OUT, `koszt-${quality}.json`), JSON.stringify(rows, null, 1));
for (const [name, dist] of [["przed", process.env.DIST_PRZED], ["po", process.env.DIST_PO], ["przed", process.env.DIST_PRZED], ["po", process.env.DIST_PO]]) {
  const g = await openGame(dist, `weather=rain&look=full&crowd=off&traffic=off&quality=${quality}`, 22, [640, 360]);
  try {
    for (const k of ["zdobienia", "mega"]) {
      const png = await shoot(g.page, cameraNamed(k));
      writeFileSync(join(process.env.OUT, `${quality}-${name}-${k}.png`), png);
      const t = await g.page.evaluate(async () => {
        const s = window.__seki, P = WebGL2RenderingContext.prototype;
        const k = async (n) => { const from = s.frames(); while (s.frames() < from + n) await new Promise((r) => requestAnimationFrame(r)); };
        let draws = 0, tri = 0, binds = 0, subs = 0; const kept = {};
        for (const m of ["drawElements", "drawElementsInstanced", "drawArrays", "drawArraysInstanced"]) { kept[m] = P[m]; P[m] = function (...a) { draws++; const c = m.startsWith("drawElements") ? a[1] : a[2]; tri += (c / 3) * (m.endsWith("Instanced") ? a[a.length - 1] : 1); return kept[m].apply(this, a); }; }
        kept.bindFramebuffer = P.bindFramebuffer; P.bindFramebuffer = function (...a) { binds++; return kept.bindFramebuffer.apply(this, a); };
        kept.texSubImage3D = P.texSubImage3D; P.texSubImage3D = function (...a) { subs++; return kept.texSubImage3D.apply(this, a); };
        await k(1); draws = 0; tri = 0; binds = 0; subs = 0; const f0 = s.frames(); await k(3); const n = s.frames() - f0;
        const counted = { draws: draws / n, tri: Math.round(tri / n), binds: binds / n, subs: subs / n };
        for (const m in kept) P[m] = kept[m];
        const ts = [];
        for (let i = 0; i < 15; i++) { const a = performance.now(), f = s.frames(); await k(1); ts.push((performance.now() - a) / (s.frames() - f)); }
        ts.sort((x, y) => x - y);
        return { ...counted, min: Math.round(ts[0]), med: Math.round(ts[7]), max: Math.round(ts[14]) };
      });
      rows.push({ quality, name, k, ...t }); console.log(JSON.stringify(rows.at(-1))); save();
    }
  } finally { await g.stop(); }
}
