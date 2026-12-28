import { readFileSync } from "node:fs";
const d = "/tmp/claude-0/s/999399459739/scratchpad/pauza/"; const a = JSON.parse(readFileSync(d + "sel-before.json")), b = JSON.parse(readFileSync(d + "sel-after.json"));
const w = ["packages/sim/src/systems/vehicle-system.ts", "packages/sim/src/systems/combat-system.ts", "packages/sim/src/systems/police-system.ts", "packages/sim/src/systems/ai/crowd-walk.ts", "packages/sim/src/systems/index.ts", ...Object.keys(a).filter((f) => !f.includes("/sim/")).slice(0, 60).filter((_, i) => i % 20 === 0)];
for (const f of w) if (a[f]) console.log(f, a[f].chosen.length, b[f].chosen.length, "lost", a[f].chosen.filter((t) => !b[f].chosen.includes(t)).length);
console.log(Object.values(a).filter((x) => x.tests > 40).length, "over the limit");
