// node k8z.mjs <scena> <kadr+kadr> <katalog> [bez]; kadr: kto-XDD, X = p b c t g u v
import { readFileSync } from "node:fs"; import { request } from "node:http";
const S = "/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie", D = { ...JSON.parse(readFileSync(S + "/sceny5.json", "utf8")).sceny, rzadA: JSON.parse(readFileSync(S + "/sceny6.json", "utf8")).sceny.rzadA };
export const post = (o) => new Promise((ok) => { const r = request({ port: 8792, host: "127.0.0.1", method: "POST" }, (m) => { let b = ""; m.on("data", (d) => { b += d; process.stdout.write(d); }); m.on("end", () => ok(b)); }); r.setTimeout(0); r.end(typeof o === "string" ? o : JSON.stringify(o)); });
const [sc, kadry, out, bez] = process.argv.slice(2);
if (sc === "stop") { await post("stop"); process.exit(0); }
if (sc === "eval") { await post({ eval: readFileSync(kadry, "utf8") }); process.exit(0); }
const z = D[sc], kto = Object.fromEntries((z.scena.obsada ?? []).map((o) => [o.view.cast ?? o.view.kind + (o.view.look ?? ""), [o.x, o.z]])); kto.seki = [z.scena.seki.x, z.scena.seki.z];
const AZ = { p: 0, b: 1.57, c: -1.57, t: 3.14, g: 2.6, u: 2.3, v: -2.3 };
const k = kadry.split("+").map((n) => { if (z.kadry[n] && !/^(ume|kaito)-/.test(n)) return { ...z.kadry[n], plik: `${out}/${sc}-${n}.png` }; const [w, r] = n.split("-"), d = +r.slice(1) / 10; return { kto: kto[w], d, az: AZ[r[0]], el: r[0] === "g" ? 1 : 0, sam: 1, fov: d > 5 ? 12 : +(process.env.FOV ?? 30), plik: `${out}/${sc}-${n}.png` }; });
const r = await post({ dist: process.env.DIST ?? S + "/dist-po", par: z.par + "&shading=sheet", godzina: z.godzina, shader: !process.env.DIST, rozmiar: [1280, 720], scena: bez ? undefined : z.scena, kadry: k });
if (/BŁĄD/.test(r)) process.exit(1);
