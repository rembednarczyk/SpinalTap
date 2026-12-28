import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
const root = "/home/user/SpinalTap/.claude/worktrees/pauza";
const { selectRelated } = await import(root + "/tools/test-related/src/select.ts");
const files = execFileSync("git", ["ls-files", "packages/*/src/*.ts", "packages/*/src/*.tsx"], { cwd: root, encoding: "utf8" }).split("\n").filter((f) => /\.tsx?$/.test(f) && !/generated|\.d\.ts/.test(f));
const pick = files.filter((f, i) => f.startsWith("packages/sim/src/systems/") || f.startsWith("packages/sim/src/world/") && i % 5 === 0 || i % Number(process.argv[3]) === 0);
const out = {}; const t0 = Date.now();
for (const f of pick) { const s = selectRelated(root, [f]); out[f] = { chosen: s.chosen, tests: s.tests.length }; if (Date.now() - t0 > 560000) break; }
writeFileSync(process.argv[2], JSON.stringify(out));
console.log(Object.keys(out).length, "of", pick.length, (Date.now() - t0) / 1000);
