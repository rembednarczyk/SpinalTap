import { writeFileSync } from "node:fs";
const src = (await import("node:fs")).readFileSync(new URL("./c4r3-scan.mjs", import.meta.url), "utf8");
const { openGame } = await import("/tmp/claude-0/s/999399459739/scratchpad/v0142c4/tools/zdjecia/src/game.ts");
const scena = eval(src.slice(src.indexOf("(page, z) =>"), src.indexOf("const kadr")).trim().replace(/;$/, ""));
const kadr = eval(src.slice(src.indexOf("(page, k) =>"), src.indexOf("const out=")).trim().replace(/;$/, ""));
const out = "/tmp/claude-0/s/999399459739/scratchpad/v0142c4-img", Y = -Math.PI / 2;
const V = { gang: { kind: "enemy", preset: "ganger", look: 3 }, corpo: { kind: "enemy", preset: "corpo", look: 5 }, kaito: { kind: "npc", preset: "fixer", cast: "kaito" } };
const g = await openGame(process.env.DIST_PO, "weather=clear&crowd=off&traffic=off&quality=high", 13, [1280, 720]), p = g.page;
p.on("pageerror", (e) => console.log("BŁĄD", e.message));
console.log(JSON.stringify(await scena(p, { seki: { x: 340, z: -83, yaw: Math.PI / 2 }, pusto: 25, obsada: [{ x: 345, z: -82.3, yaw: Y, view: V.gang }, { x: 345, z: -83.6, yaw: Y, view: V.kaito }] })));
const linie = () => p.evaluate(() => { const c = window.__kamera, sc = c.getScene(), r = sc.getOutlineRenderer(); if (!r.__l) { const w = r.render; r.__l = { n: 0, w: new Set() }; r.render = function (s, ...a) { const m = s.getRenderingMesh(); r.__l.n++; return w.call(this, s, ...a); }; } const e = sc.getEngine(); return { lacznie: r.__l.n, wys: e.getRenderHeight(), draw: window.__seki.drawCalls?.() ?? null }; });
await linie();
for (const [n, d, fov] of [["2m", 2, 50], ["5m", 5, 50], ["8m", 8, 50], ["15m", 15, 50], ["25m", 25, 50], ["15m-celownik", 15, 15]]) {
  const b = await kadr(p, { oko: { x: 345 - d, y: 1.5, z: -83 }, cel: { x: 345, y: 1.0, z: -83 }, fov, klatki: 3 });
  writeFileSync(`${out}/o-${n}.png`, Buffer.from(b.slice(b.indexOf(",") + 1), "base64")); console.log(n, JSON.stringify(await linie()));
}
// połowa rozdzielczości w trakcie gry i powrót
for (const [n, share] of [["pol", 0.5], ["pelna", 1]]) {
  await p.evaluate((s) => window.__seki.session.intents.setRenderResolution(s), share);
  const b = await kadr(p, { oko: { x: 340, y: 1.5, z: -83 }, cel: { x: 345, y: 1.0, z: -83 }, fov: 50, klatki: 3 });
  writeFileSync(`${out}/r-${n}.png`, Buffer.from(b.slice(b.indexOf(",") + 1), "base64")); console.log(n, JSON.stringify(await linie()));
}
await p.evaluate(() => (window.__kadr = null));
await p.keyboard.press("KeyI"); await p.waitForSelector('[data-testid="character-screen"]', { timeout: 60000 });
const end = Date.now() + 120000; let st;
while (Date.now() < end) { st = await p.evaluate(() => window.__seki.preview()); if (st?.dressed && st.renders > 4) break; await p.evaluate(() => { window.__seki.session.render?.(1); return new Promise((r) => requestAnimationFrame(() => r())); }); }
await new Promise((r) => setTimeout(r, 3000));
writeFileSync(`${out}/lalka.png`, await p.screenshot({ timeout: 120000 })); console.log("lalka", JSON.stringify(st).slice(0, 200));
await p.keyboard.press("KeyI"); 
const b = await kadr(p, { oko: { x: 340, y: 1.5, z: -83 }, cel: { x: 345, y: 1.0, z: -83 }, fov: 50, klatki: 3 });
writeFileSync(`${out}/po-lalce.png`, Buffer.from(b.slice(b.indexOf(",") + 1), "base64")); console.log("po lalce", JSON.stringify(await linie()));
await g.stop(); console.log("KONIEC");
