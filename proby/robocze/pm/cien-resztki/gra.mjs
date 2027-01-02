// node gra.mjs <dist> <katalog wyników> <scena> <high|low> <kto-bok-odległość[.fov]+…> [parametry]: obsada w pełnej grze, kąt kamery gry, 720 linii.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openGame } from "/home/user/SpinalTap/.claude/worktrees/cien-resztki/tools/zdjecia/src/game.ts";
const src = readFileSync(new URL("../cieniowanie/zbl5-ci.mjs", import.meta.url), "utf8");
const cut = (a, b) => { const i = src.indexOf(a) + a.length; return src.slice(i, src.indexOf(b, i)).trim().replace(/;$/, ""); };
const scena = eval(cut("const scena = ", "const glowa")), glowa = eval(cut("const glowa = ", "const kadr")), kadr = eval(cut("const kadr = ", "const BOK"));
const C = (cast, preset = "civilian") => ({ kind: "npc", preset, cast, umbrella: false }), L = (look, body) => ({ kind: "npc", preset: "civilian", look, umbrella: false, ...(body && { body }) });
const RZAD = { A: { kaito: C("kaito", "fixer"), ume: C("ume"), mei: C("mei"), hana: C("hana"), mori: C("mori", "ripperdoc"), genzo: C("genzo") },
  B: { t1: L(1, "woman"), t2: L(2, "woman"), t3: L(3, "woman"), t4: L(4, "woman"), t5: L(5, "woman"), t6: L(6, "woman") } };
const GDZIE = { slonce: { x: 349, z: -83, yaw: -Math.PI / 2, h: 13, par: "weather=clear" }, cien: { x: 326, z: -88.5, yaw: Math.PI / 2, h: 13, par: "weather=clear" }, noc: { x: 322, z: -76, yaw: 0, h: 22, par: "weather=rain&look=full,elewacje" } };
const [dist, out, nazwa, q, lista, par = ""] = process.argv.slice(2); const [gdzie, rzad] = nazwa.split("-"), G = GDZIE[gdzie], kto = {}, obsada = [];
Object.entries(RZAD[rzad]).forEach(([n, view], i) => { const o = (i - 2.5) * 0.9, x = G.yaw ? G.x : G.x + o, z = G.yaw ? G.z + o : G.z; kto[n] = [x, z]; obsada.push({ x, z, yaw: G.yaw, view }); });
const back = G.yaw ? { x: G.x - Math.sign(G.yaw) * 3, z: G.z + 4 } : { x: G.x + 4, z: G.z - 3 };
const AZ = { p: 0, l: 0.75, r: -0.75, b: 1.57, c: -1.57, t: 3.14, u: 2.3, v: -2.3 }; const t0 = Date.now();
mkdirSync(out, { recursive: true });
const g = await openGame(dist, `${G.par}&crowd=off&traffic=off&quality=${q}${par && "&" + par}`, G.h, [720, 720]);
console.log(JSON.stringify(await scena(g.page, { seki: { ...back, yaw: G.yaw }, obsada, pusto: 16 })), g.seconds);
for (const k of lista.split("+")) {
  const [n, b, d, f] = k.split("-"); let r;
  if (n === "rzad") { const m = +b / 10, s = Math.sin(G.yaw), c = Math.cos(G.yaw); r = { png: await kadr(g.page, { oko: { x: G.x + s * m, y: 1.3, z: G.z + c * m }, cel: { x: G.x, y: 0.95, z: G.z }, fov: +d || 48 }) }; }
  else r = await glowa(g.page, { kto: kto[n], d: +d / 10, az: AZ[b[0]], el: b[1] === "g" ? 0.35 : 0, fov: +(f ?? 48), sam: 1, ...(b === "p" && !process.env.BEZ_PROSTO ? { prosto: 1 } : {}) });
  writeFileSync(`${out}/${q}-${nazwa}-${k}.png`, Buffer.from(r.png.slice(r.png.indexOf(",") + 1), "base64")); console.log(k, ((Date.now() - t0) / 1000).toFixed(0), "s");
}
await g.stop();
