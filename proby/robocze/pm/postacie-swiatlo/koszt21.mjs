// node kosztab.mjs <high|low>: koszt zapasu cienia własnego (G-2401) w jednej stronie, na przemian z nim i bez; Mori z 1,3 m; dopisuje do koszt21.jsonl
import { appendFileSync, readFileSync, readdirSync } from "node:fs";
/** Czas procesora (ms) procesów tej przeglądarki: nie zależy od tego, ile czeka na rdzeń. */
const cpu = () => { const r = new Map(); for (const p of readdirSync("/proc").filter((x) => /^\d+$/.test(x))) try { const t = readFileSync(`/proc/${p}/stat`, "utf8").replace(/^.*\) /, "").split(" "); r.set(+p, [+t[1], +t[11] + +t[12]]); } catch {} let sum = 0; for (const [p, [, t]] of r) { let q = p; while (q > 1 && q !== process.pid) q = r.get(q)?.[0] ?? 0; if (q === process.pid && p !== process.pid) sum += t; } return sum * 10; };
const R = "/home/user/SpinalTap/.claude/worktrees/postacie-swiatlo/tools/zdjecia/src", P = "/tmp/claude-0/s/999399459739/scratchpad/pm/postacie-swiatlo";
const { openGame } = await import(R + "/game.ts"), { swapTexts } = await import(R + "/podmiana.ts"), q = process.argv[2];
const g = await openGame(`${P}/dist-po`, `weather=clear&crowd=off&traffic=off&quality=${q}&look=full`, 13, [1280, 720]);
await g.page.evaluate(async () => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); s.teleport(326, -88.5, Math.PI / 2); s.step(1); s.view({ x: 326.9, y: 1, z: -87.6 }, { x: 326, y: 0.9, z: -88.5 });
  const od = s.frames(); while (!(s.frames() > od + 3 && s.citySettled() && s.modelsLoading() === 0)) await kl(); });
const z = /ownBias\s*=\s*ownBiasAt\([^;]*\);/;
const src = await g.page.evaluate(() => [...new Set(Object.values(window.__kamera.getScene().getEngine()._compiledEffects).map((e) => e._rawFragmentSourceCode))].filter((t) => t?.includes("ownBiasAt(dot")));
// Dwadzieścia liczeń więcej, każde zależne od poprzedniego: koszt jednego to dwudziesta część różnicy.
const bez = src.map((t) => t.replace(z, (m) => m + " for (int kk = 0; kk < 20; kk++) { ownBias = mix(ownBias, ownBiasAt(dot(n, sun) + ownBias * 0.001), 0.01); }")); console.log("teksty", src.length, src.every((t, i) => t !== bez[i]));
const mierz = () => g.page.evaluate(async () => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())), se = []; let a = s.frames(); while (s.frames() < a + 3) await kl();
  for (let k = 0; k < 12; k++) { a = s.frames(); const t = performance.now(); while (s.frames() < a + 1) await kl(); se.push(performance.now() - t); } se.sort((a, b) => a - b); return +se[3].toFixed(1); });
const end = Date.now() + 600000; let jest = true;
for (let i = 0; i < 14 && Date.now() < end; i++) { const chce = i % 4 === 0 || i % 4 === 3;
  if (chce !== jest) { const r = await swapTexts(g.page, src.map((t, k) => ({ name: "t" + k, from: chce ? bez[k] : t, to: chce ? t : bez[k] }))); if (i < 3) console.log("programy", r.programs, r.errors.join()); jest = chce; }
  const kl = () => g.page.evaluate(() => window.__seki.frames()); await g.page.evaluate(async () => { const a = window.__seki.frames(); while (window.__seki.frames() < a + 3) await new Promise((r) => requestAnimationFrame(r)); }); const c0 = cpu(), f0 = await kl(); const ms = await mierz(); const cp = +((cpu() - c0) / (await kl() - f0)).toFixed(1); console.log(i, chce ? "po" : "x21", ms, cp); appendFileSync(`${P}/koszt21.jsonl`, JSON.stringify({ q, i, jak: chce ? "po" : "x21", ms, cp }) + "\n"); }
await g.stop(); process.exit(0);
