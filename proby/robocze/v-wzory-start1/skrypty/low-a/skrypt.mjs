// Start gry przed i po (G-2282): sekundy do gry i długie zadania głównego wątku (JS), na zmianę, 6 par.
import { writeFileSync } from "node:fs";
const { openGame } = await import(process.env.ZDJECIA_LIB);
const quality = process.argv[2] ?? "high";
const rows = [];
for (let i = 0; i < 6; i++)
  for (const side of i % 2 ? ["po", "przed"] : ["przed", "po"]) {
    const g = await openGame(process.env[side === "po" ? "DIST_PO" : "DIST_PRZED"], `weather=clear&crowd=off&traffic=off&models=off&look=full,elewacje&quality=${quality}`, 13, [480, 270]);
    const m = await g.page.evaluate(() => new Promise((ok) => {
      const seen = [], os = [];
      const o = new PerformanceObserver((l) => (l.getEntries().forEach((e) => os.push([Math.round(e.startTime), Math.round(e.duration)])), seen.push(...l.getEntries().map((e) => e.duration))));
      o.observe({ type: "longtask", buffered: true });
      setTimeout(() => ok({ os, n: seen.length, suma: seen.reduce((a, b) => a + b, 0), top: seen.sort((a, b) => b - a).slice(0, 6).map(Math.round), pliki: performance.getEntriesByType("resource").filter((r) => /wall-(paint|wear)/.test(r.name)).map((r) => [r.name.split("/").pop(), Math.round(r.startTime), Math.round(r.duration)]) }), 500);
    }));
    rows.push({ side, sekundy: g.seconds, ...m });
    console.log(quality, side, g.seconds, "s, zadania", Math.round(m.suma), "ms,", JSON.stringify(m.top), JSON.stringify(m.pliki));
    await g.stop();
    writeFileSync(`${process.env.OUT}/start-${quality}-${process.argv[3]}.json`, JSON.stringify(rows, null, 1));
  }
