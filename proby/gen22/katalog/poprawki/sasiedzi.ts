// Ile różnych gór i głów potrzeba, żeby nikt nie spotkał sobowtóra w R metrach.
// Mieszkańcy z prawdziwych funkcji gry; chodzący próbkowani w wielu chwilach zegara, bo spotykają się po drodze.
// node --import ../pomiar/rozwiaz.mjs sasiedzi.ts <liczba ziaren>
import "/home/user/SpinalTap/tools/osm-import/src/tiles-install.ts";
import { CROWD_CAP, CROWD_CHUNKS, MAP_CHUNKS, crowdCount, residentOf, residentEntity } from "/home/user/SpinalTap/packages/sim/src/index.ts";
import * as L from "/home/user/SpinalTap/packages/sim/src/content/lublin/index.ts";
import * as S from "/home/user/SpinalTap/packages/sim/src/index.ts";
const SEEDS = Number(process.argv[2] ?? 50), T = 240, hours = [...Array(24).keys()];
const at = (h: number) => ({ seconds: h * 3600 }) as any;
const times = Array.from({ length: T }, (_, i) => ({ seconds: 72000 + i * 60 * 7.3 }) as any); // co 7,3 s czasu gracza, ok. 29 minut
// nieruchome figury, zbierane tak samo jak w figury_stojace.ts
const seen = new Set<string>(), fig: { x: number; y: number; z: number }[] = [];
const walk = (o: any, d = 0): void => { if (!o || typeof o !== "object" || d > 7) return; if ((o.prop === "figure" || o.kind === "figure") && typeof o.x === "number") { const k = `${o.x},${o.z}`; if (!seen.has(k)) { seen.add(k); fig.push(o); } return; } for (const v of Array.isArray(o) ? o : Object.values(o)) walk(v, d + 1); };
for (const c of MAP_CHUNKS as any[]) { walk(c); for (const [k, v] of Object.entries(L as any)) if (typeof v === "function" && /chunk/i.test(k)) try { walk((v as any)(c.id)); } catch { /* nie ta funkcja */ } }
for (const v of Object.values(L as any)) walk(v);
for (const [k, v] of Object.entries(S as any)) if (/PROP|FURNITURE|SCENERY|PIECES/i.test(k)) walk(v);
// kolorowanie: najpierw osoba z największą liczbą zajętych barw u sąsiadów (DSATUR); wynik wystarcza na pewno
const color = (adj: Set<number>[]): number => { const n = adj.length, c = new Int32Array(n).fill(-1), sat = adj.map(() => new Set<number>()); let max = 0; for (let s = 0; s < n; s++) { let b = -1; for (let i = 0; i < n; i++) if (c[i] === -1 && (b < 0 || sat[i]!.size > sat[b]!.size || (sat[i]!.size === sat[b]!.size && adj[i]!.size > adj[b]!.size))) b = i; let k = 0; while (sat[b]!.has(k)) k++; c[b] = k; max = Math.max(max, k + 1); for (const j of adj[b]!) sat[j]!.add(k); } return max; };
// grupa, w której każdy spotyka każdego: mniej barw na pewno nie wystarczy
const clique = (adj: Set<number>[]): number => { let best = 0; for (let i = 0; i < adj.length; i++) { const q = [i]; for (const j of [...adj[i]!].sort((a, b) => adj[b]!.size - adj[a]!.size)) if (q.every((x) => adj[x]!.has(j))) q.push(j); best = Math.max(best, q.length); } return best; };
const q = (a: number[], p: number) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))]!;
for (const lvl of ["high", "low"] as const) for (const withFig of lvl === "high" ? [false, true] : [false]) for (const R of [25, 12]) {
  const need: number[] = [], low: number[] = [], deg: number[] = [], pairs: number[] = []; let n = 0;
  for (let seed = 1; seed <= SEEDS; seed++) {
    const tr: Float32Array[] = [];
    for (const c of MAP_CHUNKS) { if (!CROWD_CHUNKS[c.id]) continue; const m = Math.max(...hours.map((h) => crowdCount(c.id, CROWD_CAP[lvl], at(h)))); for (let i = 0; i < m; i++) { const p = residentOf(seed, c.id, i); if (!p) continue; const a = new Float32Array(2 * T); if (p.role.kind === "stander") for (let t = 0; t < T; t++) { a[2 * t] = p.role.spot.at.x; a[2 * t + 1] = p.role.spot.at.z; } else for (let t = 0; t < T; t++) { const e = residentEntity(0 as any, seed, p, times[t]); a[2 * t] = e.position.x; a[2 * t + 1] = e.position.z; } tr.push(a); } }
    if (withFig) for (const f of fig) { const a = new Float32Array(2 * T); for (let t = 0; t < T; t++) { a[2 * t] = f.x; a[2 * t + 1] = f.z; } tr.push(a); }
    n = tr.length; const adj = tr.map(() => new Set<number>()); let e = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = tr[i]!, b = tr[j]!; for (let t = 0; t < T; t++) { const dx = a[2 * t]! - b[2 * t]!, dz = a[2 * t + 1]! - b[2 * t + 1]!; if (dx * dx + dz * dz < R * R) { adj[i]!.add(j); adj[j]!.add(i); e++; break; } } }
    need.push(color(adj)); low.push(clique(adj)); deg.push(Math.max(...adj.map((s) => s.size))); pairs.push(e);
  }
  console.log(lvl, withFig ? `z figurami (${fig.length})` : "sami mieszkańcy", `R=${R} m, osób ${n}, ziaren ${SEEDS}:`, "wariantów wystarcza (mediana, p95, max)", q(need, 0.5), q(need, 0.95), Math.max(...need), "| potrzeba co najmniej (mediana, max)", q(low, 0.5), Math.max(...low), "| najwięcej spotykanych przez jedną osobę", Math.max(...deg), "| par na mapie, mediana", q(pairs, 0.5));
}
