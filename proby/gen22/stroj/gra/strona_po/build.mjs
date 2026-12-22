// Wariant strony z jedną próbną zmianą w kopii kodu: lewa kabura 3,5 cm dalej od biodra (loadout.ts). Repo bez zmian.
import { build } from "/home/user/SpinalTap/node_modules/vite/dist/node/index.js";
import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL(".", import.meta.url));
const pk = "/home/user/SpinalTap/packages";
const A = 'node("holsterL", -hip.x, hip.y + 0.05, -0.02)';
const kabura = { name: "kabura", enforce: "pre", transform(code, id) { if (!id.endsWith("renderer/loadout.ts")) return null; if (!code.includes(A)) throw new Error("brak wzorca"); console.log("zmieniono", id); return code.replace(A, `node("holsterL", -hip.x - ${process.env.DX ?? "0.035"}, hip.y + 0.05 + ${process.env.DY ?? "0"}, -0.02 + ${process.env.DZ ?? "0"})`); } };
await build({ configFile: false, root: here, base: "./", cacheDir: here + "../cache", logLevel: "warn", plugins: [kabura],
  resolve: { alias: [{ find: "@seki/sim/lublin", replacement: pk + "/sim/src/content/lublin/index.ts" }, { find: "@seki/sim/map-tiles", replacement: pk + "/sim/src/content/lublin/tiles.ts" }, { find: /^@seki\/(\w+)$/, replacement: pk + "/$1/src/index.ts" }] },
  build: { target: "es2022", outDir: here + "../dist_po", emptyOutDir: false, minify: false, chunkSizeWarningLimit: 20000 } });
