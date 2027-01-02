// node rysunki.mjs <dist> <parametry dod.> <plik.json> [szer wys]: wywolania na Rynku jak w models.spec
import { writeFileSync } from "node:fs";
const { openGame } = await import("/home/user/SpinalTap/.claude/worktrees/cien-c4/tools/zdjecia/src/game.ts");
const [dist, par, plik, w = "806", h = "271"] = process.argv.slice(2);
const g = await openGame(dist, `quality=high&crowd=off&weather=rain&audio=off${par ? "&" + par : ""}`, 20, [+w, +h]);
await g.page.evaluate(async () => {
  const s = window.__seki; await s.tilesAt(531, -53); s.teleport(531, -53, Math.PI / 2); s.step(1); s.step(30);
});
await g.page.waitForFunction(() => window.__seki.modelsLoading() === 0 && window.__seki.citySettled(), null, { timeout: 200000 });
const r = await g.page.evaluate(async () => {
  const s = window.__seki, next = async (n = 1) => { for (const o = s.frames() + n; s.frames() < o; ) await new Promise((r) => requestAnimationFrame(() => r())); };
  await next(3);
  const sc = window.__kamera.getScene(), L = sc.getOutlineRenderer(), own = L.render, log = new Map(), gl = WebGL2RenderingContext.prototype;
  const cam = sc.activeCamera, counts = {}; let bound = null, buf = new WeakMap(), inL = false, drawn = 0;
  const wrap = (n, f) => { const o = gl[n]; gl[n] = function (...a) { f.call(this, a); return o.apply(this, a); }; };
  wrap("bindFramebuffer", function ([t, f]) { if (t !== this.READ_FRAMEBUFFER) bound = f; });
  wrap("drawBuffers", function ([l]) { if (bound) buf.set(bound, [...l].filter((b) => b !== this.NONE).length); });
  for (const n of ["drawElements", "drawElementsInstanced", "drawArrays", "drawArraysInstanced"]) wrap(n, function () { const v = this.getParameter(this.VIEWPORT), k = `${bound ? buf.get(bound) ?? 1 : 0} ${v[2]}x${v[3]}${inL ? " kontur" : ""}`; counts[k] = (counts[k] ?? 0) + 1; if (inL) drawn++; });
  await next(1);
  L.render = function (sm, ...a) { const m = sm.getRenderingMesh(); let t = m; while (t.parent) t = t.parent; const k = m.uniqueId, was = drawn; inL = true; own.call(this, sm, ...a); inL = false;
    const e = log.get(k) ?? { name: m.name, root: t.name, w: m.outlineWidth, d: +cam.globalPosition.subtract(t.getAbsolutePosition()).length().toFixed(2), tri: sm.indexCount / 3, n: 0 }; e.n += drawn - was; log.set(k, e); };
  for (const k in counts) delete counts[k]; log.clear();
  await next(1);
  const c = { ...counts }, l = [...log.values()]; L.render = own;
  await next(2);
  return { people: s.dressed(), perf: s.perf(), counts: c, lines: l, lens: cam.getProjectionMatrix().m[5], hgt: sc.getEngine().getRenderHeight() };
});
writeFileSync(plik, JSON.stringify(r, null, 1));
console.log(plik, r.people, r.perf.drawCalls, JSON.stringify(r.counts), "lens", r.lens, r.hgt);
const by = {}; for (const l of r.lines) { const k = l.root + " " + l.d; (by[k] ??= { siatek: 0, rys: 0 }); by[k].siatek++; by[k].rys += l.n; } console.log(JSON.stringify(by, null, 0));
await g.stop();
