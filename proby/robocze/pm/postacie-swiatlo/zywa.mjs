// node zywa.mjs <port>: otwarta gra z obsadą, zlecenia HTTP (JSON). Adres gry i dist w zleceniu; ta sama para = ta sama strona.
import { createServer } from "node:http"; import { mkdirSync, writeFileSync } from "node:fs"; import { dirname } from "node:path";
const R = "/home/user/SpinalTap/.claude/worktrees/postacie-swiatlo";
const { openGame, setHour } = await import(R + "/tools/zdjecia/src/game.ts"); const { swapTexts, setAsleep } = await import(R + "/tools/zdjecia/src/podmiana.ts"); const { openTextReader, readSources } = await import(R + "/tools/zdjecia/src/teksty.ts");
let g = null, key = "", hour = null, reader = null, texts = null;
const { createServer: vite } = await import(R + "/node_modules/vite/dist/node/index.js");
const czytaj = async () => { reader ??= await vite({ root: R, configFile: false, logLevel: "error", appType: "custom", server: { middlewareMode: true, hmr: false, watch: null, ws: false }, optimizeDeps: { noDiscovery: true } });
  reader.moduleGraph.invalidateAll(); await reader.ssrLoadModule("/tools/osm-import/src/tiles-install.ts");
  const T = await reader.ssrLoadModule("/packages/engine/src/npr/toon-shader.ts"), D = await reader.ssrLoadModule("/packages/engine/src/npr/cloth-dent.ts");
  return new Map([["TOON_VERTEX", T.TOON_VERTEX], ["TOON_FRAGMENT", D.dentedFragment(T.TOON_FRAGMENT)]]); };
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
  return { n: i, spi: !!spi, y: s.state().player };
}, z);
const kadr = (page, k) => page.evaluate(async (k) => {
  const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
  window.__kadr = k.fov ? { fov: k.fov * Math.PI / 180, przes: k.przes ?? 0 } : null; s.view(k.oko, k.cel);
  const end = performance.now() + 200000, od = s.frames();
  while (!(s.frames() > od + (k.klatki ?? 2) && s.citySettled() && s.modelsLoading() === 0)) { if (performance.now() > end) throw new Error("limit, modele " + s.modelsLoading()); await kl(); }
  return s.capture();
}, k);
const zlec = async (o, say) => {
  const t = Date.now(), sek = () => ((Date.now() - t) / 1000).toFixed(0) + " s";
  if (o.eval && g) { await setAsleep(g.page, false); say(JSON.stringify(await g.page.evaluate(o.eval))); return setAsleep(g.page, true); }
  const k = JSON.stringify([o.dist, o.par, o.rozmiar ?? [1280, 720]]);
  if (k !== key) { if (g) await g.stop(); g = null; key = ""; texts = o.shader ? await czytaj() : null; g = await openGame(o.dist, o.par, o.godzina, o.rozmiar ?? [1280, 720], say); key = k; hour = o.godzina; say("start " + sek()); }
  else await setAsleep(g.page, false);
  if (o.shader && texts) { const nowe = await czytaj(), pary = [...nowe].filter(([n, v]) => texts.has(n) && texts.get(n) !== v).map(([name, to]) => ({ name, from: texts.get(name), to })); if (pary.length) { const r = await swapTexts(g.page, pary); say(`podmiana ${r.programs} programów ${r.errors.join("\n")} ${sek()}`); if (r.errors.length) return; texts = nowe; } }
  if (hour !== o.godzina) { await setHour(g.page, o.godzina); hour = o.godzina; await g.page.evaluate(() => { window.__stand = null; }); }
  if (o.scena) say(JSON.stringify(await scena(g.page, o.scena)));
  for (const x of o.kadry ?? []) { const png = await kadr(g.page, x); mkdirSync(dirname(x.plik), { recursive: true }); writeFileSync(x.plik, Buffer.from(png.slice(png.indexOf(",") + 1), "base64")); say(x.plik.split("/").slice(-2).join("/") + " " + sek()); }
  await setAsleep(g.page, true);
};
let kol = Promise.resolve();
createServer((q, r) => { let b = ""; q.on("data", (d) => (b += d)); q.on("end", () => { if (b === "stop") { r.end("stop\n"); return void kol.finally(async () => { await g?.stop(); process.exit(0); }); } kol = kol.then(async () => { try { await zlec(JSON.parse(b), (l) => r.write(l + "\n")); r.end("OK\n"); } catch (e) { r.end("BŁĄD " + e.message + "\n"); } }); }); }).listen(+process.argv[2], "127.0.0.1");
setTimeout(async () => { await g?.stop(); process.exit(0); }, 100 * 60000);
