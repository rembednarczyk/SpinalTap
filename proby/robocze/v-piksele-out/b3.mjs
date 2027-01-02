const { chromium, serve, LAUNCH_ARGS } = await import("/tmp/claude-0/s/999399459739/scratchpad/v-piksele/tools/zdjecia/src/game.ts");
const site = await serve("/tmp/claude-0/s/999399459739/scratchpad/v-piksele-out/dist");
const b = await chromium.launch({ args: LAUNCH_ARGS }); const t0 = Date.now();
try {
  const p = await (await b.newContext({ viewport: { width: 640, height: 300 }, deviceScaleFactor: 2 })).newPage();
  p.on("pageerror", (e) => console.log("BŁĄD", e.message));
  await p.goto(`${site.url}?koszt=moc&piksele=0.85&quality=medium`);
  let last = "", pages = 0;
  while (Date.now() - t0 < 400000 && pages < 3) {
    await new Promise((r) => setTimeout(r, 5000));
    const s = await p.evaluate(() => { const c = document.querySelector("canvas"); return { url: location.search, canvas: c && c.width + "x" + c.height, panel: document.querySelector('[data-testid="city-cost"]')?.textContent?.slice(0, 160), pamiec: Object.entries(sessionStorage).map(([k, v]) => k + ":" + [...new Set([...v.matchAll(/"image":"([^"]+)"/g)].map((m) => m[1]))] + " okien " + (v.match(/"variant"/g) ?? []).length).join(" ") }; }).catch((e) => ({ url: "przeładowanie" }));
    const k = JSON.stringify(s); if (k !== last) console.log(((Date.now() - t0) / 1000).toFixed(0) + "s", k); if (s.url !== JSON.parse(last || "{}").url) pages++; last = k;
  }
} finally { await b.close(); site.stop(); }
