// node kadry.mjs <przedrostek> <tel|maly|pc> <nowy|stary> <kadr,kadr,…> [parametry]: HUD w prawdziwej grze, zrzut całej strony.
import { serve, setHour, LAUNCH_ARGS, START_MS } from "/home/user/SpinalTap/.claude/worktrees/narzedzie/tools/zdjecia/src/game.ts";
import pw from "/opt/node-tools/node_modules/playwright/index.js";
const [, , pre, ekran, hud, lista, ...reszta] = process.argv; const opcje = Object.fromEntries(reszta.map((r) => r.split("=")));
const OUT = "/tmp/claude-0/s/999399459739/scratchpad/pm/hud-gra/";
const [w, h] = { tel: [900, 405], maly: [667, 375], pc: [1600, 900] }[ekran]; const dotyk = ekran !== "pc";
const site = await serve(OUT + "dist-po"); const b = await pw.chromium.launch({ args: LAUNCH_ARGS });
const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dotyk ? 2 : 1, hasTouch: dotyk, isMobile: dotyk, locale: "pl-PL" }); const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("BŁĄD STRONY", String(e).slice(0, 300)));
await page.goto(`${site.url}?seed=3&wake=off&weather=rain&look=full,elewacje&quality=high${hud === "nowy" ? "&hud=nowy" : ""}${dotyk ? "&touch" : ""}`);
await page.evaluate(async () => { const end = performance.now() + 60000; for (const re of [/^(New Game|Nowa gra)$/i, /^(Start|Zacznij|Rozpocznij)$/i]) for (;;) { const x = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((q) => re.test(q.textContent?.trim() ?? "") && !q.disabled); if (x) { x.click(); break; } if (performance.now() > end) throw new Error("brak przycisku " + re); await new Promise((r) => setTimeout(r, 50)); } });
await page.waitForFunction(() => window.__seki?.state().screen === "playing", null, { timeout: START_MS });
await page.evaluate((o) => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.session.intents.changeSettings({ locale: "pl", hints: false, ...(o.skala ? { hudScale: Number(o.skala) } : {}), ...(o.paleta ? { colorblind: o.paleta } : {}) }); if (o.fpp !== "1") s.step(1, { toggleCamera: true }); }, opcje);
await setHour(page, Number(opcje.godzina ?? 21.5));
const spokoj = async () => page.evaluate(async () => { const s = window.__seki; await s.tilesAt(340, -92); s.teleport(338, -91.5, 1.57, -0.02); s.session.intents.setWaypoint(430, -150); s.step(30, { moveZ: 1 }); s.step(1);
  const sim = s.session.sim, p = sim.player(); const kto = [...sim.world].filter((e) => e.interactable && e.position).map((e) => ({ id: e.id, d: Math.hypot(e.position.x - p.position.x, e.position.z - p.position.z), pr: e.interactable.prompt })).sort((a, b) => a.d - b.d)[0];
  const f = [...sim.world].filter((e) => e.position && e.id !== p.id && !e.vehicle).map((e) => ({ id: e.id, k: Object.keys(e).slice(0, 9).join(), d: Math.hypot(e.position.x - p.position.x, e.position.z - p.position.z), x: e.position.x - p.position.x, z: e.position.z - p.position.z })).filter((e) => e.x > 3 && e.z > 0.5 && e.z < e.x * 0.7 && e.d < 30).sort((a, b) => a.d - b.d)[0];
  s.emit("InteractionFocusChanged", { targetId: f?.id ?? null, prompt: "prompt.chat" }); return { kto, f }; });
const walka = async (hp, stany) => page.evaluate(async ([hp, stany]) => { const s = window.__seki; await s.tilesAt(563, -37); const d = s.session.sim.domain;
  s.emit("InteractionFocusChanged", { targetId: null, prompt: null });
  s.teleport(563, -37, 1.5, 0); s.step(2); const sim = s.session.sim, p = sim.player(), yaw = p.yaw, f = [Math.sin(yaw), Math.cos(yaw)], r = [f[1], -f[0]];
  d.character.cyberware = { ...d.character.cyberware, skeleton: "kitsune_tendons", nervous: "kairos_overclock" }; d.inventory = { ...d.inventory, stacks: { ...d.inventory.stacks, medkit: 1 }, items: [...d.inventory.items.filter((x) => !x.uid.startsWith('h')), ...[['h1','tessen_ar5'],['h2','unity9'],['h3','shirasaya']].map(([uid, def]) => ({ uid, def, rarity: 'common', level: 1, mods: {}, ...(uid === 'h3' ? {} : { loaded: uid === 'h1' ? 30 : hp === 1 ? 12 : 8 }) }))] }; d.ammo = { ...d.ammo, '9mm': 48 }; d.equipment = { ...d.equipment, primary: 'h1', secondary: 'h2', melee: 'h3', active: 'secondary' }; if (p.combatant) p.combatant.holstered = false; 
  const g = [...sim.world].filter((e) => e.ai && e.health).slice(0, 4), at = [[9, 1.6], [15, 7], [13, -5], [-9, -4]];
  const put = () => g.forEach((e, i) => { const [a, b] = at[i]; e.position = { x: p.position.x + f[0] * a + r[0] * b, y: p.position.y, z: p.position.z + f[1] * a + r[1] * b }; e.prevPosition = e.position; e.yaw = e.prevYaw = yaw + Math.PI; if (e.velocity) e.velocity = { x: 0, y: 0, z: 0 }; });
  for (let i = 0; i < 8; i++) { put(); s.step(1, { fire: i === 3 }); } put(); p.health = { ...p.health, current: p.health.max * hp };
  g.forEach((e, i) => { const st = stany[i] ?? "unaware"; if (st !== "unaware") e.ai.alerted = st === "alerted"; s.emit("AwarenessChanged", { observerId: e.id, state: st, level: st === "suspicious" ? 0.35 : st === "searching" ? 0.7 : 1, lastKnown: null }); });
  s.session.intents.changeSettings({}); return { n: g.length, hol: p.combatant?.holstered, bron: d.equipment.active }; }, [hp, stany]);
const zrob = { spokoj, rozp: () => walka(1, ["suspicious", "searching"]), wykryta: () => walka(1, ["alerted", "suspicious"]), walka: () => walka(0.62, ["alerted", "alerted", "alerted", "alerted"]), akord: () => walka(0.62, ["alerted", "alerted", "alerted", "alerted"]), ranna: () => walka(0.25, ["alerted", "alerted"]) };
for (const k of lista.split(",")) { console.log(k, JSON.stringify(await zrob[k]()));
  await page.evaluate(async (czekaj) => { const s = window.__seki, n = s.frames(), t = performance.now(); while (!(s.frames() > n + 2 && s.citySettled() && s.modelsLoading() === 0 && performance.now() - t > czekaj) && performance.now() - t < 60000) await new Promise((r) => requestAnimationFrame(r)); }, ["walka", "akord", "ranna"].includes(k) ? 1600 : 0);
  if (k === "wykryta") await walka(1, ["suspicious"]);
  await page.evaluate((stoi) => { const w = window; w.__pn ??= performance.now.bind(performance); w.__st ??= w.setTimeout.bind(w); if (stoi) { const t = w.__pn(); performance.now = () => t; w.setTimeout = (f, ms, ...a) => (ms >= 1000 ? 0 : w.__st(f, ms, ...a)); } }, ["wykryta", "akord"].includes(k));
  if (k === "wykryta") await walka(1, ["alerted", "suspicious", "searching"]);
  if (k === "akord" && dotyk && hud === "nowy") await page.evaluate(() => { const e = document.querySelector('[data-testid="line-weapon-button"]'); const o = { bubbles: true, pointerId: 1 }; e?.dispatchEvent(new PointerEvent("pointerdown", o)); e?.dispatchEvent(new PointerEvent("pointerup", o)); });
  if (k === "akord" && !dotyk) { await page.evaluate(() => { const s = window.__seki, d = s.session.sim.domain; d.equipment = { ...d.equipment, active: "primary" }; s.session.syncHud(); }); await page.evaluate(() => new Promise((r) => window.__st(r, 50))); await page.evaluate(() => { const s = window.__seki, d = s.session.sim.domain; d.equipment = { ...d.equipment, active: "secondary" }; s.session.syncHud(); }); }
  await page.evaluate(() => new Promise((r) => window.__st(r, 300)));
  await page.screenshot({ path: `${OUT}${pre}-${k}.png` }); await page.evaluate(() => { const w = window; performance.now = w.__pn; w.setTimeout = w.__st; }); }
await b.close(); site.stop(); process.exit(0);
