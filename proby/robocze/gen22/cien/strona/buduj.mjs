import { build } from "/home/user/SpinalTap/node_modules/vite/dist/node/index.js";
import { createRequire } from "node:module";
const R = "/home/user/SpinalTap/packages", C = "/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/cien";
const react = (await import(createRequire(R + "/app/package.json").resolve("@vitejs/plugin-react"))).default;
const t = Date.now();
await build({ configFile: false, root: R + "/app", base: "./", publicDir: false, cacheDir: C + "/cache", logLevel: "warn", plugins: [react()], define: { __APP_VERSION__: '"proba"' },
  resolve: { alias: [{ find: /^@seki\/engine$/, replacement: C + "/engine/src/index.ts" }, { find: "@seki/sim/lublin", replacement: R + "/sim/src/content/lublin/index.ts" }, { find: "@seki/sim/map-tiles", replacement: R + "/sim/src/content/lublin/tiles.ts" }, { find: /^@seki\/(core|sim)$/, replacement: R + "/$1/src/index.ts" }] },
  build: { target: "es2022", outDir: C + "/dist", emptyOutDir: true, minify: false, chunkSizeWarningLimit: 90000 } });
console.log("budowa", (Date.now() - t) / 1000);
