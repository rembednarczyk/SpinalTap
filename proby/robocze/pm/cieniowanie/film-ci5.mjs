// node film-ci.mjs <scena> <dzis|nowe> [co ktora klatka]: klatki JPG do OUT/<scena>-<jak>-NNN.jpg, 12 na sekunde, staly krok
import { readFileSync, readdirSync, writeFileSync } from "node:fs"; import { join } from "node:path";
const { openGame } = await import(process.env.ZDJECIA_LIB);
const [nazwa, jak, co = "1", od_ = "0", do_ = "999"] = process.argv.slice(2), D = process.env.DIST_PO, DT = "getDeltaTime(){return this._deltaTime}";
for (const f of readdirSync(join(D, "assets"))) if (f.endsWith(".js")) { const p = join(D, "assets", f), t = readFileSync(p, "utf8"); if (t.includes(DT)) writeFileSync(p, t.replace(DT, "getDeltaTime(){return globalThis.__dt??this._deltaTime}")); }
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
  let r = 7; Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647;
  let i = 0;
  for (const o of z.obsada ?? []) { const y = o.y ?? s.session.sim.streamer?.ground?.heightAt?.(o.x, o.z) ?? 0, p = { x: o.x, y, z: o.z };
    w.add({ id: (window.__id = (window.__id ?? 4400000) + 1), position: p, prevPosition: { ...p }, yaw: o.yaw, prevYaw: o.yaw, pitch: 0, body: { radius: 0.38, height: 1.8 }, view: o.view, faction: "civilians", velocity: { x: 0, y: 0, z: 0 } }); i++; }
  s.session.render?.(1);
  return { n: i, spi: !!spi, y: s.state().player };
}, z);

const V = {"mori": {"kind": "npc", "preset": "ripperdoc", "cast": "mori"}, "kaito": {"kind": "npc", "preset": "fixer", "cast": "kaito"}, "ume": {"kind": "npc", "preset": "civilian", "cast": "ume", "umbrella": false}, "przech": {"kind": "npc", "preset": "civilian", "look": 7, "umbrella": false}, "ganger": {"kind": "enemy", "preset": "ganger", "look": 3}, "policjant": {"kind": "enemy", "preset": "corpo", "look": 5}, "kurosawa": {"kind": "npc", "preset": "civilian", "cast": "kurosawa"}};
const E = Math.PI / 2, L = "crowd=off&traffic=off&quality=high&look=full,elewacje,postacie";
const rad = (cx, cz, n, sp, dx, dz) => Array.from({ length: n }, (_, i) => [cx + dx * (i - (n - 1) / 2) * sp, cz + dz * (i - (n - 1) / 2) * sp]);
/** Każda scena: miejsce, obsada, liczba klatek i co robi klatka i (t w sekundach). */
const F = {
  obrot: { par: "weather=clear", h: 13, n: 96, scena: { seki: { x: 352, z: -82.5, yaw: -E }, pusto: 14, obsada: [] }, wejscie: { moveZ: 0.45 },
    kam: (t, p) => { const a = -E + 0.5 + t * 0.785; return [{ x: p.x + Math.sin(a) * 2.3, y: p.y + 1.45, z: p.z + Math.cos(a) * 2.3 }, { x: p.x, y: p.y + 1.05, z: p.z }]; } },
  cien: { par: "weather=clear", h: 13, n: 84, scena: { seki: { x: 344.5, z: -84, yaw: -E }, pusto: 14, obsada: [] }, wejscie: { moveZ: 0.55 },
    kam: (t, p) => [{ x: p.x - 2.1, y: p.y + 1.3, z: p.z + 1.7 }, { x: p.x, y: p.y + 1.0, z: p.z }] },
  ume: { par: "weather=clear", h: 13, n: 48, scena: { seki: { x: 326, z: -89.9, yaw: E }, pusto: 14, obsada: [{ x: 327.6, z: -88.2, yaw: E, view: V.ume }] },
    kam: (t, p) => { const a = E + 0.3 + t * 1.57; return [{ x: 327.6 + Math.sin(a) * 1.15, y: p.y + 1.75, z: -88.2 + Math.cos(a) * 1.15 }, { x: 327.6, y: p.y + 1.2, z: -88.2 }]; } },
  rozmowa: { par: "weather=clear", h: 13, n: 72, scena: { seki: { x: 322.3, z: -66.2, yaw: 0.5, y: -0.5 }, pusto: 14, obsada: [{ x: 322.9, z: -65.0, y: -0.5, yaw: 0.5 + Math.PI, view: V.mori }] },
    kam: (t) => t < 3 ? [{ x: 322.45 - t * 0.03, y: 1.02, z: -64.85 }, { x: 322.3, y: 0.93, z: -66.2 }] : [{ x: 321.75 + t * 0.03, y: 1.12, z: -65.95 }, { x: 322.9, y: 1.02, z: -65.0 }] },
  noc: { par: "weather=rain", h: 22, n: 96, scena: { seki: { x: 316.5, z: -77.2, yaw: E }, pusto: 14, obsada: [] }, wejscie: { moveZ: 0.5 },
    kam: (t, p) => { const a = E + 0.95 - t * 0.11; return [{ x: p.x + Math.sin(a) * 1.6, y: p.y + 1.45, z: p.z + Math.cos(a) * 1.6 }, { x: p.x, y: p.y + 1.25, z: p.z }]; } },
  tlum: { par: "weather=rain", h: 20, n: 72, scena: { seki: { x: 326, z: -86.5, yaw: 0 }, pusto: 14, obsada: [] },
    idacy: [[324, -81.2, 1, 0], [330.5, -82.0, -1, 1], [322, -80.4, 1, 2], [332.5, -80.9, -1, 3], [327, -79.6, 1, 4], [335, -82.6, -1, 5]], stoi: [[325.2, -79.2, V.przech], [328.6, -79.0, V.ganger], [330, -79.3, V.policjant]],
    kam: (t) => [{ x: 326.2 + t * 0.35, y: 0.9, z: -84.2 }, { x: 327.2 + t * 0.25, y: 0.55, z: -80.6 }] },
  strzal: { par: "weather=rain", h: 22, n: 60, scena: { seki: { x: 319, z: -79, yaw: E }, pusto: 14, obsada: [{ x: 326.5, z: -78.7, yaw: -E, view: V.ganger }] }, strzaly: [14, 20, 38, 42, 46],
    kam: (t, p) => t < 2.7 ? [{ x: 321.2, y: 1.0, z: -80.5 }, { x: 319.1, y: 0.6, z: -79 }] : [{ x: 324.6, y: 0.95, z: -80.2 }, { x: 326.4, y: 0.6, z: -78.7 }] },
};
const f = F[nazwa], t0 = Date.now(), g = await openGame(D, `${f.par}&${L}${jak === "nowe" ? "&shading=sheet" : ""}`, f.h, [640, 360]), page = g.page;
console.log("scena", JSON.stringify(await scena(page, f.scena)));
await page.evaluate(async ({ f, V }) => {
  const s = window.__seki, w = s.session.sim.world, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
  const gnd = (x, z) => s.session.sim.streamer?.ground?.heightAt?.(x, z) ?? -0.7, dod = (x, z, yaw, view, v) => { const p = { x, y: gnd(x, z), z }, e = { id: ++window.__id, position: p, prevPosition: { ...p }, yaw, prevYaw: yaw, pitch: 0, body: { radius: 0.38, height: 1.8 }, view, faction: "civilians", velocity: { x: v, y: 0, z: 0 } }; w.add(e); return e; };
  window.__id ??= 4400000; window.__ida = (f.idacy ?? []).map(([x, z, k, i]) => ({ e: dod(x, z, k * Math.PI / 2, i % 2 ? { kind: "crowd", look: 11 * i + 3, umbrella: i % 4 === 1 } : { kind: "npc", preset: "civilian", look: i * 5 + 1, umbrella: i === 4 }, k * 1.15), x, z, v: k * 1.15 }));
  for (const [x, z, v] of f.stoi ?? []) dod(x, z, Math.PI, v, 0);
  // Port renderera z RenderSync, do broni i błysku wystrzału.
  window.__port = s.session.flow.deps.session.render; if (typeof window.__port?.playEffect !== "function") throw new Error("brak portu renderera");
  const kto = [s.session.sim.player(), ...[...w].filter((e) => e.view?.kind === "enemy" && e.id > 4400000)]; window.__kto = kto;
  if (f.strzaly) { const bron = { id: "unity9", grade: 1 }; window.__uzbroj = () => { for (const e of kto) { __port.setAppearance(e.id, { weapons: { primary: "pistol", secondary: null, melee: null, active: "primary" }, garments: {}, implants: [] }); __port.playEffect({ kind: "weapon", entityId: e.id, drawn: true, slot: "primary", instant: true }); } }; }
  s.view(...(({ oko, cel }) => [oko, cel])(f.k0)); globalThis.__dt = 0;
  const end = performance.now() + 240000, od = s.frames(); while (!(s.frames() > od + 4 && s.citySettled() && s.modelsLoading() === 0)) { if (performance.now() > end) break; await kl(); }
  window.__uzbroj?.(); globalThis.__dt = 1000 / 12;
}, { f: { ...JSON.parse(JSON.stringify(f)), k0: (([oko, cel]) => ({ oko, cel }))(f.kam(0, { ...f.scena.seki, y: f.scena.seki.y ?? -0.7 })) }, V });
console.log("gotowa", !!(await page.evaluate(() => !!window.__port)), ((Date.now() - t0) / 1000).toFixed(0), "s");
// Cała pętla w jednym wywołaniu strony: jedna klatka renderera na jedno ujęcie, zegar rusza tylko na nią, więc ruch jest ten sam w obu wersjach.
await page.exposeFunction("__zapis", (i, b, p) => { writeFileSync(`${process.env.OUT}/${nazwa}-${jak}-${String(i).padStart(3, "0")}.jpg`, Buffer.from(b, "base64")); if (i % 6 === 0) console.log(i, p, ((Date.now() - t0) / 1000).toFixed(0), "s"); });
await page.evaluate(async ({ f, co, od_, do_, kam }) => {
  const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())), k_ = eval(kam), plotno = window.__kamera.getScene().getEngine().getRenderingCanvas(), zapisy = [];
  let czas = 0; globalThis.__dt = 0; await kl();
  for (let i = 0; i < Math.min(f.n, do_); i++) {
    s.step(5, f.wejscie ?? undefined); const t = i / 12, p = s.state().player, strzal = f.strzaly?.includes(i) ? (i < 32 ? 1 : 2) : 0;
    for (const c of window.__ida) { const x = c.x + c.v * t; c.e.position = { x, y: c.e.position.y, z: c.z }; c.e.prevPosition = { ...c.e.position }; c.e.velocity = { x: c.v, y: 0, z: 0 }; }
    czas += 1000 / 12; if (i < od_ || i % co) continue;
    if (window.__uzbroj) { const [a, b] = window.__kto; for (const e of [a, b]) window.__port.updateTransform(e.id, { position: e.position, yaw: e.yaw, pitch: 0, speed: 0, aim: 1, aimZoom: 1 });
      if (strzal) { const [k, c] = strzal === 1 ? [a, b] : [b, a]; window.__port.playEffect({ kind: "muzzle-flash", shooterId: k.id, from: { x: k.position.x, y: k.position.y + 1.4, z: k.position.z }, to: { x: c.position.x, y: c.position.y + 1.2, z: c.position.z } }); } }
    const [oko, cel] = k_(t, p); s.view(oko, cel); globalThis.__dt = strzal ? 16 : czas; czas = strzal ? czas - 16 : 0;
    const od = s.frames(); while (s.frames() < od + 1) await kl(); globalThis.__dt = 0;
    zapisy.push(window.__zapis(i, plotno.toDataURL("image/jpeg", 0.93).split(",")[1], JSON.stringify(p)));
  }
  await Promise.all(zapisy);
}, { f: JSON.parse(JSON.stringify(f)), co: +co, od_: +od_, do_: +do_, kam: "const E = Math.PI / 2; (" + f.kam.toString() + ")" });
console.log("bledy shadera", JSON.stringify(await page.evaluate(() => { const e = window.__kamera.getScene().getEngine(); return Object.values(e._compiledEffects).filter((x) => x.getCompilationError?.() || !x.isReady()).map((x) => [String(x.name?.fragment ?? x.name).slice(0, 40), x.isReady(), String(x.getCompilationError()).slice(0, 500), String(x.defines).slice(0, 400)]).slice(0, 6); })));
await g.stop();
