import { createHash } from "node:crypto"; import { mkdirSync, writeFileSync } from "node:fs";
const S = "/tmp/claude-0/s/999399459739/scratchpad", O = `${S}/v-arena2-out/rozne`; mkdirSync(O, { recursive: true });
const { openArena } = await import(`${S}/v-arena2/tools/zdjecia/src/game.ts`);
const h = (s) => createHash("sha1").update(s).digest("hex").slice(0, 7);
const a = await openArena(`${S}/v-arena2-out/dist-po`, "", "stop", [480, 480]);
const seen = new Map();
try {
  for (let i = 0; i < 14; i++) {
    const name = "stop";
    const out = await a.page.evaluate(async (name) => { const fr = await __arena.open(name, { hour: 13 }); return fr.map((_, i) => ["bok", "przod"].map((v) => __arena.shoot(i, v))).flat(); }, name);
    const hs = out.map(h);
    out.forEach((p, k) => { const s = seen.get(k) ?? seen.set(k, new Set()).get(k); if (!s.has(hs[k])) { s.add(hs[k]); writeFileSync(`${O}/${String(k).padStart(2, "0")}-${s.size}-${hs[k]}.png`, Buffer.from(p.split(",")[1], "base64")); } });
    console.log(i, hs.map((x, k) => [...seen.get(k)].indexOf(x) + 1).join(" "));
  }
} finally { await a.stop(); }
