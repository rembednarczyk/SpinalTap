import "/home/user/SpinalTap/tools/osm-import/src/tiles-install.ts";
import { CROWD_CAP, CROWD_CHUNKS, MAP_CHUNKS, crowdCount, residentOf, residentEntity, hidesFromRain, standerActivity } from "/home/user/SpinalTap/packages/sim/src/index.ts";
const seed = Number(process.argv[2] ?? 42);
const dist = { high: 90, medium: 70, low: 40 } as const;
const hour = Number(process.argv[3] ?? 20);
const clock = { seconds: hour * 3600 } as any;
for (const q of ["high", "medium", "low"] as const) {
  const cap = CROWD_CAP[q]; const all: any[] = []; let chunks = 0;
  for (const c of MAP_CHUNKS) {
    if (!CROWD_CHUNKS[c.id]) continue;
    chunks++;
    const n = crowdCount(c.id, cap, clock);
    for (let i = 0; i < n; i++) { const p = residentOf(seed, c.id, i); if (!p) continue; const e = residentEntity(0 as any, seed, p, clock); all.push({ x: e.position.x, z: e.position.z, c: c.id, look: p.look, umb: p.umbrella, rain: hidesFromRain(p, 0.45), role: p.role.kind, act: p.role.kind === "stander" ? standerActivity(seed, p, clock) : "walk" }); }
  }
  // Każdy mieszkaniec jako punkt widzenia: ilu w zasięgu rysowania, ilu w stożku 80 stopni (najgorszy kierunek), ilu w pierścieniach.
  let best: any = null; const totals: number[] = [];
  for (const o of all) {
    const near = all.filter((a) => Math.hypot(a.x - o.x, a.z - o.z) <= dist[q]);
    totals.push(near.length);
    let cone = 0, rings: number[] = [];
    for (let k = 0; k < 36; k++) { const t = (k * Math.PI) / 18; const inCone = near.filter((a) => a !== o && Math.abs(Math.atan2(Math.sin(Math.atan2(a.x - o.x, a.z - o.z) - t), Math.cos(Math.atan2(a.x - o.x, a.z - o.z) - t))) <= (40 * Math.PI) / 180); if (inCone.length > cone) { cone = inCone.length; } }
    rings = [[0, 8], [8, 20], [20, 45], [45, 90]].map(([a, b]) => near.filter((p) => { const d = Math.hypot(p.x - o.x, p.z - o.z); return p !== o && d >= a! && d < b!; }).length);
    if (!best || near.length > best.near) best = { near: near.length, cone, rings, at: [Math.round(o.x), Math.round(o.z), o.c] };
  }
  totals.sort((a, b) => a - b);
  const maxRing = [8, 20].map((r) => Math.max(...all.map((o) => all.filter((a) => a !== o && Math.hypot(a.x - o.x, a.z - o.z) < r).length)));
  // To samo z siatki punktów co 3 m wokół mieszkańców (gracz stoi między ludźmi, nie w człowieku); chodzący i stojący naraz, chwila zegara jedna.
  const pts = new Set<string>(); for (const o of all) for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) pts.add(`${Math.round(o.x / 3) + i},${Math.round(o.z / 3) + j}`);
  const g = { r: 0, c: 0, r8: 0, r20: 0, r45: 0, c8: 0, c20: 0, at: "" };
  for (const k of pts) { const [px, pz] = k.split(",").map((v) => Number(v) * 3) as [number, number];
    const d = all.map((a) => ({ d: Math.hypot(a.x - px, a.z - pz), t: Math.atan2(a.x - px, a.z - pz) })).filter((a) => a.d <= dist[q]);
    if (d.length > g.r) { g.r = d.length; g.at = k; }
    g.r8 = Math.max(g.r8, d.filter((a) => a.d < 8).length); g.r20 = Math.max(g.r20, d.filter((a) => a.d < 20).length); g.r45 = Math.max(g.r45, d.filter((a) => a.d < 45).length);
    for (let m = 0; m < 24; m++) { const t = (m * Math.PI) / 12; const c = d.filter((a) => Math.abs(Math.atan2(Math.sin(a.t - t), Math.cos(a.t - t))) <= (40 * Math.PI) / 180); g.c = Math.max(g.c, c.length); g.c8 = Math.max(g.c8, c.filter((a) => a.d < 8).length); g.c20 = Math.max(g.c20, c.filter((a) => a.d < 20).length); } }
  console.log(q, "siatka", pts.size, "punktów:", JSON.stringify(g));
  const acts: Record<string, number> = {}; for (const a of all) acts[a.act] = (acts[a.act] ?? 0) + 1;
  console.log(q, "limit", cap, "kafli z tłumem", chunks, "mieszkańców na mapie", all.length, "najwięcej w zasięgu", JSON.stringify(best), "mediana", totals[totals.length >> 1], "p95", totals[Math.floor(totals.length * 0.95)], "najwięcej do 8 m i 20 m", maxRing, "parasole", all.filter((a) => a.umb).length, "zostaje w deszczu 0,45", all.filter((a) => !a.rain).length, JSON.stringify(acts));
}
