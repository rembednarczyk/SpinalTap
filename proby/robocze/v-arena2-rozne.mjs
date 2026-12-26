// Same page, same address: does `stop` give the same pictures however it was reached, and what do the figures' eyes do?
import { createHash } from "node:crypto";
const L = "/tmp/claude-0/s/999399459739/scratchpad/v-arena2/tools/zdjecia/src/game.ts";
const { openArena } = await import(L);
const h = (s) => createHash("sha1").update(s).digest("hex").slice(0, 7);
const a = await openArena("/tmp/claude-0/s/999399459739/scratchpad/v-arena2-out/dist-po", "", "stop", [480, 480]);
try {
  const run = async (label, name, pre) => {
    const r = await a.page.evaluate(async ({ name, pre }) => {
      if (pre) await new Promise((q) => setTimeout(q, pre));
      let n = 0; 
      const fr = await __arena.open(name, { hour: 13 });
      const R = Math.random; let calls = 0; Math.random = () => (calls++, R());
      const next = R; 
      const out = [];
      for (let i = 0; i < fr.length; i++) out.push(__arena.shoot(i, "przod"));
      return { out, calls };
    }, { name, pre });
    console.log(label.padEnd(22), "losowan w biegu", r.calls, r.out.map(h).join(" "));
  };
  for (let i = 0; i < 4; i++) await run(`stop ${i}`, "stop", i * 137);
  await run("chod", "chod"); await run("stop po chod", "stop");
  await run("cios", "cios"); await run("stop po cios", "stop");
  await run("chod 2", "chod"); await run("cios 2", "cios"); await run("stop po cios 2", "stop");
} finally { await a.stop(); }
