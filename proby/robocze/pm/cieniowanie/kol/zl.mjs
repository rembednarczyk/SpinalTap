// node zl.mjs <scena[,scena]> <shading: dzis|nowe> <katalog> [kadry] [par dodatkowe]: zlecenie do zywa.mjs (port 8793)
import { readFileSync } from "node:fs"; import { request } from "node:http";
const S = "/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie", D = JSON.parse(readFileSync(S + "/" + (process.env.SC ?? "sceny6.json"), "utf8"));
const [sc, jak, out, kadry = "", extra = ""] = process.argv.slice(2);
export const post = (o) => new Promise((ok) => { const r = request({ port: 8793, host: "127.0.0.1", method: "POST" }, (m) => { let b = ""; m.on("data", (d) => { b += d; process.stdout.write(d); }); m.on("end", () => ok(b)); }); r.setTimeout(0); r.end(typeof o === "string" ? o : JSON.stringify(o)); });
if (sc === "stop") { await post("stop"); process.exit(0); }
if (sc === "eval") { await post({ eval: readFileSync(jak, "utf8") }); process.exit(0); }
const BEZ = process.env.BEZ; for (const n of sc.split(",")) { const z = D.sceny[n]; const par = [z.par, extra, jak === "nowe" ? "shading=sheet" : ""].filter(Boolean).join("&");
  const r = await post({ dist: process.env.DIST ?? S + "/dist-po", par, godzina: z.godzina, shader: jak === "nowe" && !process.env.DIST, rozmiar: z.rozmiar, scena: BEZ ? undefined : z.scena, kadry: Object.entries(z.kadry).filter(([k]) => !kadry || kadry.split(",").includes(k)).map(([k, v]) => ({ ...v, plik: `${out}/${n}-${k}.png` })) });
  if (/BŁĄD/.test(r)) process.exit(1); }
