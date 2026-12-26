import { writeFileSync } from "node:fs";
const L = "/home/user/SpinalTap/.claude/worktrees/arena2/tools/zdjecia/src/game.ts";
const { openGame, openArena } = await import(L);
const D = "/home/user/SpinalTap/.claude/worktrees/arena2/reports/podglad/dist", S = "/tmp/claude-0/s/999399459739/scratchpad/arena2";
const P = "weather=clear&city=off&crowd=off&traffic=off", SIZE = [480, 480];
const STEPS = [81, 87, 96, 138];
const which = process.argv[2];
if (which === "arena") {
  const a = await openArena(D, P, "stop", SIZE);
  const out = await a.page.evaluate(async () => { await __arena.open("stop", { hour: 13 }); return [0, 1, 2, 4].map((i) => [__arena.shoot(i, "bok"), __arena.shoot(i, "przod")]); });
  writeFileSync(`${S}/zg-arena.json`, JSON.stringify(out));
  await a.stop();
} else {
  const g = await openGame(D, P, 13, SIZE);
  try {
    const out = await g.page.evaluate(async ({ STEPS }) => {
      const s = __seki, r = [];
      const p = () => s.state().player;
      const start = { ...p() };
      const runs = (x, z, yaw, n, y) => { s.teleport(x, z, yaw); s.step(1); const a = { ...p() }; s.step(n, { moveZ: 1 }); const b = { ...p() }; s.step(5); return Math.abs(Math.hypot(b.x - a.x, b.z - a.z) - (3.5 * n) / 60) < 0.12 && Math.abs(b.y - a.y) < 0.03; };
      const dbg = [];
      let spot = null;
      for (let ring = 0; ring < 12 && !spot; ring++) for (let k = 0; k < 8 && !spot; k++) {
        const t = (k * Math.PI) / 4, x = start.x + Math.sin(t) * ring * 4, z = start.z + Math.cos(t) * ring * 4;
        for (let q = 0; q < 4 && !spot; q++) {
          const yaw = (q * Math.PI) / 2, ex = x + Math.sin(yaw) * 4.8, ez = z + Math.cos(yaw) * 4.8;
          if (runs(x, z, yaw, 180) && runs(ex, ez, yaw + Math.PI / 2, 95) && runs(ex + 1.5 * Math.sin(yaw), ez + 1.5 * Math.cos(yaw), yaw + Math.PI / 2, 95)) spot = { x, z, yaw };
        }
      }
      if (!spot) return { start, spot, state: s.state() };
      const frame = async (view) => { if (view) s.view(...view); const f = s.frames(); const end = performance.now() + 60000; while (!(s.frames() > f && s.modelsLoading() === 0)) { if (performance.now() > end) throw new Error("klatka"); await new Promise((q) => requestAnimationFrame(q)); } };
      window.__kadr = { fov: 2 * Math.atan((Math.tan(Math.PI / 8) * 9) / 16), przes: 0 };
      s.teleport(spot.x, spot.z, spot.yaw); s.step(1);
      for (let i = 0; i < 2; i++) await frame();
      const { yaw } = spot;
      const eye = (v, q) => { const a = v === "bok" ? yaw + Math.PI / 2 : yaw; return [{ x: q.x + Math.sin(a) * 5, y: q.y + 0.95, z: q.z + Math.cos(a) * 5 }, { x: q.x, y: q.y + 0.95, z: q.z }]; };
      let done = 0;
      for (const to of STEPS) {
        // The game draws where she was before its last step, so one more brings her to the arena's moment.
        let before = p();
        while (done < to + 1) { before = { ...p() }; s.step(1, done < 84 ? { moveZ: 1 } : {}); done++; await frame(eye("bok", before)); }
        const shots = [];
        for (const v of ["bok", "przod"]) { await frame(eye(v, before)); await frame(eye(v, before)); shots.push(await s.capture()); }
        r.push({ before, shots });
      }
      return { start, spot, r };
    }, { STEPS });
    if (!out.r) console.log(JSON.stringify(out)); else { console.log(JSON.stringify(out.spot), out.r.map((x) => JSON.stringify(x.before)).join(" ")); writeFileSync(`${S}/zg-gra.json`, JSON.stringify(out.r.map((x) => x.shots))); }
  } finally { await g.stop(); }
}
