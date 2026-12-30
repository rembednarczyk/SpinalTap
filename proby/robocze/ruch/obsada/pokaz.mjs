import { readFileSync } from "node:fs";
const o = JSON.parse(readFileSync(process.argv[2], "utf8"));
const n1 = (v) => Math.round(v * 10) / 10;
for (const [k, rows] of Object.entries(o)) {
  const mx = (g) => rows.reduce((a, r) => (g(r) > g(a) ? r : a));
  const mn = (g) => Math.min(...rows.map(g));
  const [a, b] = [mx((r) => r.hand[0]), mx((r) => r.fore[0])];
  const mean = (g) => n1(rows.reduce((s, r) => s + g(r), 0) / rows.length);
  console.log(`${k}: dłoń ${a.hand.join(" ")} @${a.t}; przedr ${b.fore.join(" ")} @${b.t}; dłoń/ziemia ${mn((r) => Math.min(...r.handY))}; but ${mn((r) => Math.min(...r.footY))}; głowa ${mean((r) => r.head)}; pochyl ${mean((r) => r.bend)}; skok ${mx((r) => r.jump).jump} @${mx((r) => r.jump).t}`);
}
