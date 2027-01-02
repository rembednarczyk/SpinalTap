// zleca serię do własnego serwera zywa: node v-ps3-par.mjs <plik zleceń json>
import { readFileSync } from "node:fs";
for (const o of JSON.parse(readFileSync(process.argv[2], "utf8"))) { const r = await fetch("http://127.0.0.1:8951/", { method: "POST", body: JSON.stringify(o) }); console.log(o.dist.split("/").pop(), o.q, o.nazwa, await r.text()); }
await fetch("http://127.0.0.1:8951/", { method: "POST", body: "stop" }).catch(() => {});
