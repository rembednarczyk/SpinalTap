// Wywołania rysowania na Rynku (scena `rynek-modele`) ze skanerem otwartym, z celem i po zamknięciu.
const { openGame } = await import("/home/user/SpinalTap/.claude/worktrees/cien-c4/tools/zdjecia/src/game.ts");
const [dist, name, extra = ""] = process.argv.slice(2);
const g = await openGame(dist, `quality=high&crowd=off&weather=rain&audio=off${extra}`, 20, [806, 271]);
const r = await g.page.evaluate(async () => {
  const s = window.__seki, at = { x: 531, z: -53, yaw: Math.PI / 2 }, out = {};
  await s.tilesAt(at.x, at.z); s.teleport(at.x, at.z, at.yaw); s.step(30);
  const probe = async () => {
    const until = async (f) => { while (!f()) await new Promise((r) => requestAnimationFrame(() => r())); };
    let n = s.frames(); await until(() => s.frames() > n && s.citySettled() && s.modelsLoading() === 0);
    n = s.frames(); await until(() => s.frames() >= n + 3);
    return s.perf().drawCalls;
  };
  s.step(20, { scan: true }); out.skaner = await probe();
  const w = [...s.session.sim.world], her = s.session.sim.player();
  const near = w.filter((e) => e.view?.kind === "npc" && e.id !== her.id).sort((a, b) => Math.hypot(a.position.x - at.x, a.position.z - at.z) - Math.hypot(b.position.x - at.x, b.position.z - at.z))[0];
  const bus = s.session.bus ?? s.session.sim.bus; bus.emit("ScanFocusChanged", { targetId: near.id, kind: "person" }); bus.flush?.(); out.cel = await probe();
  bus.emit("ScanFocusChanged", { targetId: null }); bus.flush?.(); out.bezCelu = await probe();
  s.step(1, { scan: false }); out.zamkniety = await probe();
  out.ludzie = s.dressed();
  return out;
});
console.log(name, JSON.stringify(r));
await g.stop();
