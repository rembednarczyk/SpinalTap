// node kosztab.mjs <high|low>: koszt zapasu cienia własnego (G-2401) w jednej stronie, na przemian z nim i bez; Mori z 1,3 m; dopisuje do kosztab.jsonl
import { appendFileSync } from "node:fs";
const R = "/home/user/SpinalTap/.claude/worktrees/postacie-swiatlo/tools/zdjecia/src", P = "/tmp/claude-0/s/999399459739/scratchpad/pm/postacie-swiatlo";
const { openGame } = await import(R + "/game.ts"), { swapTexts } = await import(R + "/podmiana.ts"), q = process.argv[2];
const g = await openGame(`${P}/dist-po`, `weather=clear&crowd=off&traffic=off&quality=${q}&look=full`, 13, [1280, 720]);
await g.page.evaluate(async () => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); s.teleport(326, -88.5, Math.PI / 2); s.step(1); s.view({ x: 326.9, y: 1, z: -87.6 }, { x: 326, y: 0.9, z: -88.5 });
  const od = s.frames(); while (!(s.frames() > od + 3 && s.citySettled() && s.modelsLoading() === 0)) await kl(); });
const z = /ownBias\s*=\s*ownBiasAt\([^;]*\);/;
const src = await g.page.evaluate(() => [...new Set(Object.values(window.__kamera.getScene().getEngine()._compiledEffects).map((e) => e._rawFragmentSourceCode))].filter((t) => t?.includes("ownBiasAt(dot")));
const bez = src.map((t) => t.replace(z, "")); console.log("teksty", src.length, src.every((t, i) => t !== bez[i]));
const mierz = () => g.page.evaluate(async () => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())), se = []; let a = s.frames(); while (s.frames() < a + 3) await kl();
  for (let k = 0; k < 12; k++) { a = s.frames(); const t = performance.now(); while (s.frames() < a + 1) await kl(); se.push(performance.now() - t); } se.sort((a, b) => a - b); return +se[3].toFixed(1); });
const end = Date.now() + 600000; let jest = true;
for (let i = 0; i < 12 && Date.now() < end; i++) { const chce = i % 4 === 0 || i % 4 === 3;
  if (chce !== jest) { const r = await swapTexts(g.page, src.map((t, k) => ({ name: "t" + k, from: chce ? bez[k] : t, to: chce ? t : bez[k] }))); if (i < 3) console.log("programy", r.programs, r.errors.join()); jest = chce; }
  const ms = await mierz(); console.log(i, chce ? "po" : "bez", ms); appendFileSync(`${P}/kosztab.jsonl`, JSON.stringify({ q, i, jak: chce ? "po" : "bez", ms }) + "\n"); }
await g.stop(); process.exit(0);
