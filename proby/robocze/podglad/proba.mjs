import { writeFileSync } from "node:fs";
const { openGame, shoot, cameraNamed } = await import("/home/user/SpinalTap/.claude/worktrees/podglad/tools/zdjecia/src/game.ts");
const O = process.env.OUT, t0 = Date.now(), t = () => ((Date.now() - t0) / 1000).toFixed(1);
const g = await openGame(process.env.DIST_PO, "weather=clear&look=full,elewacje&crowd=off&traffic=off&models=off", 22, [1280, 720]);
g.page.on("console", (m) => /error|BJS/i.test(m.text()) && console.log("[strona]", m.text().slice(0, 400)));
console.log("start", t());
const zdj = async (n) => { const a = Date.now(); writeFileSync(`${O}/${n}.png`, await shoot(g.page, cameraNamed("mega"))); console.log(n, (Date.now() - a) / 1000); };
await zdj("a1"); await zdj("a2");
console.log(JSON.stringify(await g.page.evaluate(() => {
  const s = globalThis.__kamera.getScene(), e = s.getEngine(), m = {};
  for (const x of s.materials) { const p = x._shaderPath?.fragmentSource; if (p) { const k = p.length + ":" + p.slice(-60).replace(/\s+/g, " "); m[k] = (m[k] ?? 0) + 1; } }
  return { materialy: s.materials.length, efekty: Object.keys(e._compiledEffects).length, m, post: Object.values(e._compiledEffects).filter((f) => typeof f.name === "string" || f.name?.fragment).map((f) => JSON.stringify(f.name)).slice(0, 40) };
}), null, 1));
const zamien = async (co, na) => {
  const a = Date.now();
  const r = await g.page.evaluate(async ({ co, na }) => {
    const e = globalThis.__kamera.getScene().getEngine(), hot = (globalThis.__hot = (globalThis.__hot ?? 0) + 1);
    const p = [], bledy = [];
    for (const f of Object.values(e._compiledEffects)) {
      const src = f.name?.fragmentSource; if (!src || !src.includes(co)) continue;
      const name = { ...f.name, fragmentSource: src.replace(co, na) };
      p.push(new Promise((ok) => {
        f.name = name; f._isReady = false; f._key += "|hot" + hot;
        f.onError = (_x, err) => { bledy.push(String(err).slice(0, 300)); ok(); };
        f.onCompiled = () => ok();
        f._processShaderCodeAsync();
      }));
    }
    await Promise.race([Promise.all(p), new Promise((r) => setTimeout(r, 60000))]);
    for (const s of e.scenes) { s.resetCachedMaterial(); s.markAllMaterialsAsDirty(127); }
    return { programow: p.length, bledy };
  }, { co, na });
  console.log("podmiana", (Date.now() - a) / 1000, JSON.stringify(r));
};
const src = await g.page.evaluate(() => { const s = globalThis.__kamera.getScene(); const c = {}; for (const x of s.materials) { const p = x._shaderPath?.fragmentSource; if (p) c[p] = (c[p] ?? 0) + 1; } return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; });
writeFileSync(`${O}/toon.glsl`, src);
const wyj = ["color = mix(color, fogColor, clamp(fog, 0.0, 1.0));"];
if (src.split(wyj[0]).length !== 2) throw new Error("miejsce nie jest jedno: " + src.split(wyj[0]).length);
const nowe = wyj[0] + "\n  color = mix(color, vec3(0.0, 1.0, 0.0), 0.35);";
await zamien(wyj[0], nowe); await zdj("b1");
await zamien(nowe, wyj[0]); await zdj("c1"); await zdj("c2");
const { execSync } = await import("node:child_process");
const cpu = () => execSync("top -b -d 5 -n 2 | awk '/^top/{n++} n==2 && /chrome/ {s+=$9} END{print s}'").toString().trim();
console.log("cpu w ruchu", cpu());
await g.page.evaluate(() => { const r = globalThis.requestAnimationFrame.bind(globalThis); globalThis.__czeka = []; globalThis.requestAnimationFrame = (f) => (globalThis.__spi ? (globalThis.__czeka.push(f), 0) : r(f)); globalThis.__spi = true; globalThis.__obudz = () => { globalThis.__spi = false; globalThis.__czeka.splice(0).forEach((f) => r(f)); }; });
await new Promise((r) => setTimeout(r, 8000)); console.log("cpu uśpiona", cpu());
await g.page.evaluate(() => globalThis.__obudz()); await zdj("d1");
await g.stop(); console.log("koniec", t());
