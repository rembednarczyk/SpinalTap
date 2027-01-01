// node zywa.mjs <port>: otwarta gra z obsadą, zlecenia HTTP (JSON). Adres gry i dist w zleceniu; ta sama para = ta sama strona.
import { createServer } from "node:http"; import { mkdirSync, writeFileSync } from "node:fs"; import { dirname } from "node:path";
const R = "/home/user/SpinalTap/.claude/worktrees/cien-kolor";
const { openGame, setHour } = await import(R + "/tools/zdjecia/src/game.ts"); const { swapTexts, setAsleep } = await import(R + "/tools/zdjecia/src/podmiana.ts"); const { openTextReader, readSources } = await import(R + "/tools/zdjecia/src/teksty.ts");
let g = null, key = "", hour = null, readers = {}, texts = null;
const { createServer: vite } = await import(R + "/node_modules/vite/dist/node/index.js");
const czytaj = async (root = R) => { const reader = readers[root] ??= await vite({ root, configFile: false, logLevel: "error", appType: "custom", server: { middlewareMode: true, hmr: false, watch: null, ws: false }, optimizeDeps: { noDiscovery: true } });
  reader.moduleGraph.invalidateAll(); await reader.ssrLoadModule("/tools/osm-import/src/tiles-install.ts");
  const T = await reader.ssrLoadModule("/packages/engine/src/npr/toon-shader.ts"), D = await reader.ssrLoadModule("/packages/engine/src/npr/cloth-dent.ts"), A = await reader.ssrLoadModule("/packages/engine/src/npr/line-art.ts");
  return new Map([["TOON_VERTEX", T.TOON_VERTEX], ["TOON_FRAGMENT", D.dentedFragment(T.TOON_FRAGMENT)], ["LINE_ART_FRAGMENT", A.LINE_ART_FRAGMENT]]); };
const scena = (page, z) => page.evaluate(async (z) => {
  let w; const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
  const { seki } = z; const last = window.__stand, far = !last || Math.hypot(last.x - seki.x, last.z - seki.z) > 60;
  if (far) await s.tilesAt(seki.x, seki.z);
  s.teleport(seki.x, seki.z, seki.yaw, 0, seki.y); s.step(1);
  if (far) { s.jump({}); while (s.state().screen !== "playing") await kl(); s.teleport(seki.x, seki.z, seki.yaw, 0, seki.y); s.step(1); }
  s.step(z.kroki ?? 12); s.teleport(seki.x, seki.z, seki.yaw, 0, seki.y); s.step(1);
  window.__stand = { x: seki.x, z: seki.z }; w = s.session.sim.world;
  const spij = (o, g = 0) => { if (!o || typeof o !== "object" || g > 4) return null; if (o.streamedOut instanceof Set) return o.streamedOut; for (const k of ["streamer", "state", "spawner", "actors"]) { const r = o[k] && spij(o[k], g + 1); if (r) return r; } return null; };
  const spi = spij(s.session.sim) ?? spij(s.session.sim.streamer), precz = (e) => { spi?.add(e.id); w.remove(e); };
  for (const e of [...w].filter((e) => e.id >= 4400000 && e.id < 5000000)) precz(e);
  if (z.pusto) for (const e of [...w].filter((e) => e.view && !e.player && ["npc", "crowd", "enemy"].includes(e.view.kind) && Math.hypot(e.position.x - seki.x, e.position.z - seki.z) < z.pusto)) precz(e);
  let i = 0;
  for (const o of z.obsada ?? []) { const y = o.y ?? s.session.sim.streamer?.ground?.heightAt?.(o.x, o.z) ?? 0, p = { x: o.x, y, z: o.z };
    w.add({ id: (window.__id = (window.__id ?? 4400000) + 1), position: p, prevPosition: { ...p }, yaw: o.yaw, prevYaw: o.yaw, pitch: 0, body: { radius: 0.38, height: 1.8 }, view: o.view, faction: "civilians", velocity: { x: 0, y: 0, z: 0 } }); i++; }
  s.session.render?.(1);
  const eng = window.__kamera.getScene().getEngine(); eng.getDeltaTime = function () { return globalThis.__dt ?? this._deltaTime; }; globalThis.__dt = undefined;
  return { n: i, spi: !!spi, y: s.state().player };
}, z);
const kadr = (page, k) => page.evaluate(async (k) => {
  const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
  window.__kadr = k.fov ? { fov: k.fov * Math.PI / 180, przes: k.przes ?? 0 } : null; s.view(k.oko, k.cel);
  const end = performance.now() + 200000, od = s.frames();
  while (!(s.frames() > od + (k.klatki ?? 2) && s.citySettled() && s.modelsLoading() === 0)) { if (performance.now() > end) throw new Error("limit, modele " + s.modelsLoading()); await kl(); }
  return s.capture();
}, k);
/** Kamera względem głowy k.kto = [x, z]: k.d metrów przed nią, k.az i k.el w radianach, k.w dół od środka twarzy; zwraca siatkę głowy w pikselach. */
const glowa = (page, k) => page.evaluate(async (k) => {
  const s = window.__seki, sc = window.__kamera.getScene(), kl = () => new Promise((r) => requestAnimationFrame(() => r()));
  const od0 = s.frames(), end0 = performance.now() + 200000;
  if (globalThis.__dt !== 0) { s.view({ x: k.kto[0], y: 1, z: k.kto[1] - 2 }, { x: k.kto[0], y: 0.8, z: k.kto[1] }); while (!(s.frames() > od0 + 3 && s.citySettled() && s.modelsLoading() === 0)) { if (performance.now() > end0) throw new Error("limit0"); await kl(); } globalThis.__dt = 0; await kl(); await kl(); }
  const T = (m, x, y, z) => { const a = m.m ?? m._m; return [x * a[0] + y * a[4] + z * a[8] + a[12], x * a[1] + y * a[5] + z * a[9] + a[13], x * a[2] + y * a[6] + z * a[10] + a[14]]; };
  const of = (pred) => { const out = []; for (const m of sc.meshes) { const t = m.metadata?.toonSource; if (!t?.source || !m.isEnabled() || !m.material || !m.isVisible) continue; const q = m.getAbsolutePosition(), r0 = (() => { let n = m; while (n.parent) n = n.parent; return n.getAbsolutePosition(); })(); void q; if (Math.hypot(r0.x - k.kto[0], r0.z - k.kto[1]) > 0.3 && Math.hypot(q.x - k.kto[0], q.z - k.kto[1]) > 0.3) continue; if (pred(t, m)) out.push(m); } return out; };
  const pts = (m) => { const p = m.getPositionData(true, true), w = m.getWorldMatrix(), I = m.getIndices(), o = []; for (const i of new Set(Array.from(I))) o.push(T(w, p[3 * i], p[3 * i + 1], p[3 * i + 2])); return o; };
  const mid = (l) => l.reduce((a, p) => [a[0] + p[0] / l.length, a[1] + p[1] / l.length, a[2] + p[2] / l.length], [0, 0, 0]);
  const all = of(() => true), skel = all.find((m) => m.skeleton)?.skeleton; if (!skel) throw new Error("brak postaci " + all.length);
  const bone = (n) => { const b = skel.bones.find((b) => n.test(b.name)); return b?.getTransformNode?.() ?? b; };
  const H = bone(/C_Head$/i); if (k.prosto) { let i = 0; globalThis.__dt = 90; while ((H.getWorldMatrix().m ?? H.getWorldMatrix()._m)[5] < 0.95 * Math.hypot(...Array.from((H.getWorldMatrix().m ?? H.getWorldMatrix()._m).slice(4, 7))) && i++ < 40) { s.step(15); s.session.render?.(1); await kl(); } console.log('prosto', i); globalThis.__i = i; globalThis.__dt = 0; await kl(); await kl(); }
  const a = H.getWorldMatrix().m ?? H.getWorldMatrix()._m;
  const c0 = [a[12], a[13], a[14]], nm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  // Twarz: oczy względem głowy dają przód, oś y kości górę.
  const eyes = all.filter((m) => m.metadata.toonSource.source.layer === 1 || /eyewhite/i.test(m.name)), mouth = all.filter((m) => m.metadata.toonSource.source.part === null && m.metadata.toonSource.source.layer === 0 && m.metadata.toonSource.source.tone === "eye");
  const up = nm([a[4], a[5], a[6]]); let fw = nm([a[8], a[9], a[10]]);
  const near = k.przod ?? null; const face = all.filter((m) => m.metadata.toonSource.source.part === "skin").sort((x, y) => x.getTotalVertices() - y.getTotalVertices());
  const ref = eyes.length ? mid(eyes.flatMap(pts)) : near ?? mid(pts(face[0]).filter((p) => Math.hypot(p[0] - c0[0], p[1] - c0[1], p[2] - c0[2]) < 0.3)); if (fw[0] * (ref[0] - c0[0]) + fw[1] * (ref[1] - c0[1]) + fw[2] * (ref[2] - c0[2]) < 0) fw = fw.map((x) => -x);
  const rt = [up[1] * fw[2] - up[2] * fw[1], up[2] * fw[0] - up[0] * fw[2], up[0] * fw[1] - up[1] * fw[0]];
  const c = c0.map((x, i) => x + up[i] * (0.07 - (k.w ?? 0)) + fw[i] * 0.06), az = k.az ?? 0, el = k.el ?? 0;
  const way = [0, 1, 2].map((i) => (fw[i] * Math.cos(az) + rt[i] * Math.sin(az)) * Math.cos(el) + up[i] * Math.sin(el)), eye = c.map((x, i) => x + way[i] * k.d);
  window.__kadr = { fov: (k.fov ?? 30) * Math.PI / 180, przes: 0 }; s.view({ x: eye[0], y: eye[1], z: eye[2] }, { x: c[0], y: c[1], z: c[2] });
  const end = performance.now() + 200000, od = s.frames();
  while (!(s.frames() > od + 2 && s.citySettled() && s.modelsLoading() === 0)) { if (performance.now() > end) throw new Error("limit"); await kl(); }
  const png = await s.capture(), VP = sc.getTransformMatrix(), vm = VP.m ?? VP._m, W = sc.getEngine().getRenderWidth(), Hh = sc.getEngine().getRenderHeight();
  const px = (p) => { const x = p[0] * vm[0] + p[1] * vm[4] + p[2] * vm[8] + vm[12], y = p[0] * vm[1] + p[1] * vm[5] + p[2] * vm[9] + vm[13], w = p[0] * vm[3] + p[1] * vm[7] + p[2] * vm[11] + vm[15]; return [(x / w * 0.5 + 0.5) * W, (0.5 - y / w * 0.5) * Hh, w]; };
  const siatki = all.map((m) => { const p = m.getPositionData(true, true), w = m.getWorldMatrix(), I = Array.from(m.getIndices()), q = m.metadata.toonSource, at = []; for (let i = 0; i < p.length; i += 3) at.push(...px(T(w, p[i], p[i + 1], p[i + 2])).map((x) => Math.round(x * 1000) / 1000)); return { nazwa: m.name, preset: q.preset, part: q.source.part, tone: q.source.tone, layer: q.source.layer, outline: q.source.outline, width: m.renderOutline ? m.outlineWidth : 0, at, I }; });
  return { png, meta: { W, H: Hh, d: k.d, mpx: Hh / 2 / Math.tan((k.fov ?? 30) * Math.PI / 360) / k.d, up, fw, siatki } };
}, k);
const zlec = async (o, say) => {
  const t = Date.now(), sek = () => ((Date.now() - t) / 1000).toFixed(0) + " s";
  if (o.eval && g) { await setAsleep(g.page, false); say(JSON.stringify(await g.page.evaluate(o.eval))); return setAsleep(g.page, true); }
  const k = JSON.stringify([o.dist, o.par, o.rozmiar ?? [1280, 720]]);
  if (k !== key && o.scena) { if (g) await g.stop(); g = null; key = ""; texts = o.shader ? await czytaj(R.replace("cien-kolor", "cien2")) : null; g = await openGame(o.dist, o.par, o.godzina, o.rozmiar ?? [1280, 720], say); key = k; hour = o.godzina; say("start " + sek()); }
  else await setAsleep(g.page, false);
  if (o.shader && texts) { const nowe = await czytaj(), pary = [...nowe].filter(([n, v]) => texts.has(n) && texts.get(n) !== v).map(([name, to]) => ({ name, from: texts.get(name), to })); if (pary.length) { const r = await swapTexts(g.page, pary); say(`podmiana ${r.programs} programów ${r.errors.join("\n")} ${sek()}`); if (r.errors.length) return; texts = nowe; } }
  if (hour !== o.godzina) { await setHour(g.page, o.godzina); hour = o.godzina; await g.page.evaluate(() => { window.__stand = null; }); }
  if (o.scena) say(JSON.stringify(await scena(g.page, o.scena)));
  for (const x of o.kadry ?? []) { let png; if (x.kto) { const r = await glowa(g.page, x); png = r.png; mkdirSync(dirname(x.plik), { recursive: true }); writeFileSync(x.plik.replace(".png", ".json"), JSON.stringify(r.meta)); } else png = await kadr(g.page, x); mkdirSync(dirname(x.plik), { recursive: true }); writeFileSync(x.plik, Buffer.from(png.slice(png.indexOf(",") + 1), "base64")); say(x.plik.split("/").slice(-2).join("/") + " " + sek()); }
  await setAsleep(g.page, true);
};
let kol = Promise.resolve();
createServer((q, r) => { let b = ""; q.on("data", (d) => (b += d)); q.on("end", () => { if (b === "stop") { r.end("stop\n"); return void kol.finally(async () => { await g?.stop(); process.exit(0); }); } kol = kol.then(async () => { try { await zlec(JSON.parse(b), (l) => r.write(l + "\n")); r.end("OK\n"); } catch (e) { r.end("BŁĄD " + e.message + "\n"); } }); }); }).listen(+process.argv[2], "127.0.0.1");
setTimeout(async () => { await g?.stop(); process.exit(0); }, 100 * 60000);
