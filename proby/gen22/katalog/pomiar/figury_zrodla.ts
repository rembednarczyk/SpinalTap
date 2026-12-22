import "/home/user/SpinalTap/tools/osm-import/src/tiles-install.ts";
import * as L from "/home/user/SpinalTap/packages/sim/src/content/lublin/index.ts";
import * as S from "/home/user/SpinalTap/packages/sim/src/index.ts";
const find = (o: any, seen = new Set<any>(), d = 0, out: any[] = []): any[] => { if (!o || typeof o !== "object" || d > 7 || seen.has(o)) return out; seen.add(o); if (o.prop === "figure" && typeof o.x === "number") { out.push(o); return out; } for (const v of Array.isArray(o) ? o : Object.values(o)) find(v, seen, d + 1, out); return out; };
for (const [n, M] of [["lublin", L], ["sim", S]] as const) for (const [k, v] of Object.entries(M as any)) { const f = find(v); if (f.length) console.log(n, k, f.length, "x od", Math.min(...f.map((o) => o.x)).toFixed(0), "do", Math.max(...f.map((o) => o.x)).toFixed(0)); }
