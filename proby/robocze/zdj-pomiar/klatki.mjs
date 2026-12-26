const { openGame, cameraNamed, standOf } = await import(process.env.ZDJECIA_LIB);
const g = await openGame(process.env.DIST_PO, "weather=rain&look=full,elewacje", 22, [1280, 720]);
console.log("start", g.seconds);
for (const k of ["zdobienia", "zdobienia", "prog", "mega", "mega"]) {
  const c = cameraNamed(k);
  const r = await g.page.evaluate(async ({ c, stand }) => {
    const s = window.__seki, o = [], t0 = performance.now(), t = () => Math.round((performance.now() - t0) / 100) / 10;
    s.teleport(stand.x, stand.z, 0); s.step(1); o.push("krok " + t());
    window.__kadr = { fov: (c.fov * Math.PI) / 180, przes: c.shift }; s.view(c.eye, c.at);
    const from = s.frames();
    for (let i = 0; i < 40; i++) {
      const ok = s.citySettled(), m = s.modelsLoading();
      o.push(`${t()}s f${s.frames() - from}${ok ? "" : " miasto"}${m ? " modele" + m : ""}`);
      if (s.frames() > from + 1 && ok && m === 0) break;
      await new Promise((r) => requestAnimationFrame(r));
    }
    s.capture(); o.push("zapis " + t());
    return o.join(" | ");
  }, { c, stand: standOf(c) });
  console.log(k, r);
}
await g.stop();
