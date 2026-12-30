import { createRequire } from "node:module";
const r = createRequire(process.argv[2] + "/package.json");
const vr = createRequire(r.resolve("vite"));
let t; for (const n of ["esbuild","rolldown"]) { try { t = [n, vr(n)]; break; } catch (e) { console.log(n, e.code); } }
const O = process.argv[3], W = "/home/user/SpinalTap/.claude/worktrees/podesty";
const alias = { "@seki/core": W + "/packages/core/src/index.ts" };
if (t[0] === "esbuild") await t[1].build({ entryPoints: [O + "/topo-prof.ts"], bundle: true, platform: "node", format: "esm", alias, outfile: O + "/topo-prof.mjs", logLevel: "error" });
else { const b = await t[1].rolldown({ input: O + "/topo-prof.ts", platform: "node", transform: { define: { "import.meta.url": JSON.stringify("file://" + W + "/tools/osm-import/src/tiles-install.ts"), "import.meta.dirname": JSON.stringify(W + "/tools/osm-import/src") } }, resolve: { alias } }); globalThis.x=0; await b.write({ file: O + "/topo-prof.mjs", format: "esm", inlineDynamicImports: true }); }
console.log("built", t[0]);
