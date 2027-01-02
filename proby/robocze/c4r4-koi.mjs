import { writeFileSync } from "node:fs";
const { openGame } = await import("/home/user/SpinalTap/.claude/worktrees/cien-c4/tools/zdjecia/src/game.ts");
const [dist, out] = process.argv.slice(2);
const g = await openGame(dist, "seed=3&models=off&look=full,elewacje&weather=clear", 21, [640, 360]);
const shots = await g.page.evaluate(async () => {
  const s = window.__seki, frame = () => new Promise((r) => requestAnimationFrame(() => r()));
  s.simClock(true); s.teleport(331.5, -72, 0); s.jump({ clock: { seconds: 22 * 3600 } }); s.step(1);
  s.view({ x: 330, y: 0.9, z: -74 }, { x: 312, y: 17.8, z: -97 });
  const out = [], t0 = performance.now(); let f = s.frames();
  while (out.length < 12) { await frame(); if (s.frames() === f) continue; f = s.frames(); out.push({ ok: s.citySettled(), sonda: s.probeRenders(), t: Math.round(performance.now() - t0), png: s.capture() }); }
  return out;
});
shots.forEach(({ png, ...r }, i) => { console.log(i + 1, JSON.stringify(r)); writeFileSync(`${out}/k${String(i + 1).padStart(2, "0")}.png`, Buffer.from(png.slice(png.indexOf(",") + 1), "base64")); });
await g.stop();
