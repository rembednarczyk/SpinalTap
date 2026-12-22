// node buduj.mjs lata|latad: silnik ze spodnie-2/po (tylko odczyt) z podmienionymi plikami z helm/src
import { build } from "/home/user/SpinalTap/node_modules/vite/dist/node/index.js";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
const C = "/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/spodnie-2/po/silnik", K = "/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/talia-3/po/helm";
const d = process.argv[2] === "latad", R = d ? "/home/user/SpinalTap/packages" : C + "/repo/packages", E = d ? C + "/engine-d/src" : R + "/engine/src";
const mine = new Map(readdirSync(K + "/src/renderer").map((f) => [`${E}/renderer/${f}`, `${K}/src/renderer/${f}`]));
const nakladka = { name: "nakladka", enforce: "pre",
  resolveId(id, from) { if (from && id.startsWith(".")) { const p = resolve(dirname(from), id) + ".ts"; if (mine.has(p)) return p; } },
  load(id) { const f = mine.get(id); if (f) return readFileSync(f, "utf8"); } };
await build({ configFile: false, root: d ? C + "/podglad-d" : C + "/strona", base: "./", publicDir: false, cacheDir: K + "/cache", logLevel: "warn", plugins: [nakladka], define: d ? { __APP_VERSION__: '"proba"' } : {},
  resolve: { alias: d ? [{ find: /^@seki\/engine$/, replacement: E + "/index.ts" }, { find: "@seki/sim/lublin", replacement: R + "/sim/src/content/lublin/index.ts" }, { find: "@seki/sim/map-tiles", replacement: R + "/sim/src/content/lublin/tiles.ts" }, { find: /^@seki\/(core|sim)$/, replacement: R + "/$1/src/index.ts" }]
    : [{ find: "@seki/sim/lublin", replacement: R + "/sim/src/content/lublin/index.ts" }, { find: "@seki/sim/map-tiles", replacement: R + "/sim/src/content/lublin/tiles.ts" }, { find: /^@seki\/(\w+)$/, replacement: R + "/$1/src/index.ts" }, { find: /^@babylonjs\/core/, replacement: C + "/repo/tools/character-preview/node_modules/@babylonjs/core" }] },
  build: { target: "es2022", outDir: K + (d ? "/dist-d" : "/dist"), emptyOutDir: true, minify: false, chunkSizeWarningLimit: 90000 } });
console.log("ok", process.argv[2]);
