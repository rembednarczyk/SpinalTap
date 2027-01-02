// node koszt.mjs <high|low> <powtórka>: czas klatki przed i po, jedna para na wywołanie (na przemian), Mori z 1,3 m w cien-D look=full; dopisuje do koszt.jsonl
import { appendFileSync } from "node:fs";
const P = "/tmp/claude-0/s/999399459739/scratchpad/pm/postacie-swiatlo", { openGame } = await import("/home/user/SpinalTap/.claude/worktrees/postacie-swiatlo/tools/zdjecia/src/game.ts");
const [q, nr] = process.argv.slice(2);
for (const jak of +nr % 2 ? ["przed", "po"] : ["po", "przed"]) {
  const g = await openGame(`${P}/dist-${jak}`, `weather=clear&crowd=off&traffic=off&quality=${q}&look=full`, 13, [1280, 720]);
  const r = await g.page.evaluate(async () => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); s.teleport(326, -88.5, Math.PI / 2); s.step(1); s.view({ x: 326.9, y: 1, z: -87.6 }, { x: 326, y: 0.9, z: -88.5 });
    const od = s.frames(); while (!(s.frames() > od + 3 && s.citySettled() && s.modelsLoading() === 0)) await kl(); const se = [];
    for (let k = 0; k < 15; k++) { const a = s.frames(), t = performance.now(); while (s.frames() < a + 2) await kl(); se.push((performance.now() - t) / (s.frames() - a)); } se.sort((a, b) => a - b); return { ms: +se[7].toFixed(1), min: +se[0].toFixed(1), wyw: window.__kamera.getScene().getEngine()._drawCalls.lastSecAverage }; });
  appendFileSync(`${P}/koszt.jsonl`, JSON.stringify({ q, nr, jak, ...r }) + "\n"); await g.stop();
}
process.exit(0);
