// vite-node through vitest's own vite: prints sha and writes the shader text
import { createServer } from "/home/user/SpinalTap/.claude/worktrees/cien/node_modules/vite/dist/node/index.js";
import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const [root, out] = process.argv.slice(2);
const s = await createServer({ root, configFile: false, server: { middlewareMode: true, watch: null }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
const m = await s.ssrLoadModule("/packages/engine/src/npr/toon-shader.ts");
const d = await s.ssrLoadModule("/packages/engine/src/npr/cloth-dent.ts");
const all = { vertex: m.TOON_VERTEX, fragment: m.TOON_FRAGMENT, dented: d.dentedFragment(m.TOON_FRAGMENT) };
for (const [k, v] of Object.entries(all)) { writeFileSync(`${out}-${k}.glsl`, v); console.log(k, v.length, createHash("sha256").update(v).digest("hex")); }
await s.close();
