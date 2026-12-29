import { readFileSync } from "node:fs";
const rd = (f) => new Map(f.split(",").flatMap((g) => readFileSync(g, "utf8").trim().split("\n").map(JSON.parse)).map((r) => [r.id, r]));
const [a, b] = [rd(process.argv[2]), rd(process.argv[3])]; let n = 0; const bad = { early: [], late: [], gap: [], foot: [] }; let [sa, sb] = [0, 0];
for (const [id, y] of b) { const x = a.get(id); if (!x) continue; n++; sa += x.slid; sb += y.slid;
  if (y.early > x.early + 5) bad.early.push([y.early - x.early, id, x.early, y.early]);
  if (y.late > x.late + 5) bad.late.push([y.late - x.late, id, x.late, y.late, y.tl, y.n]);
  if (y.gap < x.gap - 5 && y.gap < 100) bad.gap.push([x.gap - y.gap, id, x.gap, y.gap, y.tg]);
  if (y.foot > x.foot + 1 && y.foot > 6) bad.foot.push([y.foot - x.foot, id, x.foot, y.foot]); }
console.log(`wspólnych ${n}, przesuw stóp nisko średnio ${(sa / n).toFixed(0)} -> ${(sb / n).toFixed(0)} mm`);
for (const [k, l] of Object.entries(bad)) { console.log(k, l.length); l.sort((p, q) => q[0] - p[0]).slice(0, Number(process.argv[4] ?? 8)).forEach((r) => console.log("  ", r.slice(1).join(" "))); }
