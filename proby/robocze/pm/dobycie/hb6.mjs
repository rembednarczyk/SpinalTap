// hb.mjs <worktree>: pakuje draw-reach.ts do node (babylon zewnętrzny)
import { createRequire } from "node:module"; import { join } from "node:path"; import { writeFileSync } from "node:fs";
const a = process.argv[2], D = "/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie";
const req = createRequire(join(a, "tools/character-preview/package.json"));
const { build } = await import(req.resolve("vite").replace(/index\.cjs$/, "dist/node/index.js"));
await build({ configFile: false, root: D + "/h6", logLevel: "error", publicDir: false, plugins: [{ name: "dop", enforce: "pre", transform(c, id) { if (id.endsWith("/draw-reach.ts")) return c + "\nexport const placeNow = (r: any) => drawnPlaces.get(r);\nexport const __W: any = WAYS, __V: any = VIA, __mt: any = mountTurn;\n"; } }], resolve: { alias: [{ find: /^@seki\/core$/, replacement: `${a}/packages/core/src/index.ts` }, { find: "@dr", replacement: `${a}/packages/engine/src/renderer/draw-reach.ts` }, { find: /^@babylonjs\/core/, replacement: `${a}/packages/engine/node_modules/@babylonjs/core` }] },
  ssr: { noExternal: true }, build: { ssr: D + "/h6/main.ts", outDir: D + "/h6/out", emptyOutDir: true, minify: false, target: "node22", rollupOptions: { treeshake: { moduleSideEffects: (id) => !id.includes("/packages/engine/src/") && !id.includes("/packages/sim/") && !id.includes("/packages/core/") } } } });
