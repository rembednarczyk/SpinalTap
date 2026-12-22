// Strona podglądu z kodem gałęzi feat/adr0132-e0-obsada (poprawka G-493), tylko odczyt worktree.
import { build } from "/home/user/SpinalTap/node_modules/vite/dist/node/index.js";
import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL(".", import.meta.url)); const pk = "/home/user/SpinalTap/.claude/worktrees/agent-ab7a4eed641b89338/packages";
await build({ configFile: false, root: here, base: "./", cacheDir: here + "../cache", logLevel: "warn",
  resolve: { alias: [{ find: "@seki/sim/lublin", replacement: pk + "/sim/src/content/lublin/index.ts" }, { find: "@seki/sim/map-tiles", replacement: pk + "/sim/src/content/lublin/tiles.ts" }, { find: /^@seki\/(\w+)$/, replacement: pk + "/$1/src/index.ts" }] },
  build: { target: "es2022", outDir: here + "../dist", emptyOutDir: false, minify: false, chunkSizeWarningLimit: 20000 } });
