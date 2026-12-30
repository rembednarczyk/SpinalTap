import { readFileSync, readdirSync } from "node:fs";
const d = "prof/"; let best = null;
for (const f of readdirSync(d)) { const p = JSON.parse(readFileSync(d + f)); if (p.nodes.some((n) => n.callFrame.functionName === "fullFeet")) best = p; }
const self = new Map(), by = new Map(best.nodes.map((n) => [n.id, n]));
best.samples.forEach((s, i) => { const n = by.get(s), k = `${n.callFrame.functionName} ${n.callFrame.url.split("/").pop()}:${n.callFrame.lineNumber}`; self.set(k, (self.get(k) ?? 0) + best.timeDeltas[i]); });
const tot = [...self.values()].reduce((a, b) => a + b);
console.log([...self].sort((a, b) => b[1] - a[1]).slice(0, 22).map(([k, v]) => `${(v / tot * 100).toFixed(1)}% ${k}`).join("\n"));
