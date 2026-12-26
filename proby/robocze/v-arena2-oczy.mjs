// Who draws the page's chance between a situation's start and her face: the sequence of SeededRandom draws per open.
const S = "/tmp/claude-0/s/999399459739/scratchpad";
const { openArena } = await import(`${S}/v-arena2/tools/zdjecia/src/game.ts`);
const a = await openArena(`${S}/v-arena2-out/dist-po`, "", "stop", [480, 480]);
try {
  for (let i = 0; i < 12; i++) console.log(i, JSON.stringify(await a.page.evaluate(async () => {
    // The page assigns Math.random at each start: every assignment is wrapped to log who draws from it.
    const log = []; const t0 = performance.now();
    const wrap = (f) => () => { const v = f(); const st = (new Error().stack ?? "").split("\n").slice(2, 5).map((l) => (/at (\S+)/.exec(l) ?? [])[1]).join("<"); log.push([st, +v.toFixed(3), Math.round(performance.now() - t0)]); return v; };
    let cur = Math.random; Object.defineProperty(Math, "random", { configurable: true, get: () => cur, set: (f) => { cur = wrap(f); } });
    const fr = await __arena.open("stop", { hour: 13 }); const opened = log.length;
    fr.forEach((_, k) => __arena.shoot(k, "przod"));
    Object.defineProperty(Math, "random", { configurable: true, writable: true, value: cur });
    return { opened, n: log.length, first: log.slice(0, 5), last: log.slice(-3) };
  })));
} finally { await a.stop(); }
