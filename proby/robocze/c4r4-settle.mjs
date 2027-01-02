// Po skoku: kiedy citySettled() pierwszy raz mówi „gotowe” i ile razy sonda rysuje się potem.
const { openGame } = await import("/home/user/SpinalTap/.claude/worktrees/cien-c4/tools/zdjecia/src/game.ts");
const [dist, extra = "", runs = "2"] = process.argv.slice(2);
const g = await openGame(dist, `models=off${extra}`, 21, [1280, 720]);
const P = [["krakowskie", 270, -81, Math.PI / 2, 72], ["rynek", 520, -63, Math.atan2(41, 23), 72], ["podzamcze", 795, 339, -Math.PI / 2, 36]];
for (let r = 0; r < Number(runs); r++) for (const [n, x, z, yaw, kroki] of P) {
  const o = await g.page.evaluate(async ([x, z, yaw, kroki]) => {
    const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
    await s.tilesAt(x, z); s.teleport(x, z, yaw, 0); s.step(kroki, { moveZ: 1 });
    const from = s.frames(), t0 = performance.now(), log = [];window.__why=[]; let last = "", first = null;
    while (first === null || s.frames() < first.f + 8) {
      await kl();
      const [f, ok, p] = [s.frames(), s.citySettled(), s.probeRenders()], k = `${ok}${p}`;
      if (k !== last) log.push(`[${window.__why.splice(0).join(" + ")}] kl.${f - from} ${ok ? "gotowe" : "czeka"} sonda ${p} ${Math.round(performance.now() - t0)}ms`);
      last = k;
      if (f > from && ok && first === null) first = { f, p };
      if (performance.now() - t0 > 90000) break;
    }
    return { pozniej: first ? s.probeRenders() - first.p : "brak", log };
  }, [x, z, yaw, kroki]);
  console.log(n, "sonda po „gotowe”:", o.pozniej, "|", o.log.join("; "));
}
await g.stop();
