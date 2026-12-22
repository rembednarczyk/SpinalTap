import { readFileSync, readdirSync } from "node:fs"; import { resolve, dirname } from "node:path";
const E = "/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/spodnie-2/po/silnik/repo/packages/engine/src", M = "/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/talia-3/po/helm/src/renderer";
const mine = new Map(readdirSync(M).map((f) => [E + "/renderer/" + f, M + "/" + f]));
export default { root: "/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/spodnie-2/po/silnik/repo", cacheDir: "/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/talia-3/po/helm/cache", plugins: [{ name: "n", enforce: "pre",
 resolveId(id, from) { if (from && id.startsWith(".")) { const p = resolve(dirname(from), id) + ".ts"; if (mine.has(p)) return p; } },
 load(id) { const f = mine.get(id.split("?")[0]); if (f) return readFileSync(f, "utf8"); } }],
 test: { setupFiles: ["tools/osm-import/src/tiles-install.ts"], maxWorkers: 2 } };
