import { it, vi } from "vitest";
vi.mock("../src/systems/traffic-narrows", async (o) => (process.env.MAIN ? { ...(await o<object>()), roomBeforeNarrow: () => null } : await o<object>()));
import { appendFileSync, writeFileSync } from "node:fs";
import { hm } from "@seki/core";
import { Simulation, ground } from "../src";
import { TRAFFIC_ROWS } from "../src/content/traffic";
import { teleportPlayer } from "./helpers";
/* Jak `driving`, z tym, kto na kogo najechał, i z liczbą przejazdów. ENV: P = "x,z", ZIARNA, CZAS (s), R (m), WYNIK, SEKI = "x,z" */
const corners = (v: any) => { const [fx, fz] = [Math.sin(v.yaw), Math.cos(v.yaw)]; const { l, w } = v.vehicle.half;
  return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [v.position.x + fx * l * a! + fz * w * b!, v.position.z + fz * l * a! - fx * w * b!] as const); };
const overlap = (a: any, b: any) => { if (Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z) > 12) return false; const [A, B] = [corners(a), corners(b)];
  for (const P of [A, B]) for (let i = 0; i < 4; i++) { const [x1, z1] = P[i]!; const [x2, z2] = P[(i + 1) % 4]!; const [nx, nz] = [z2 - z1, x1 - x2];
    const pa = A.map(([x, z]) => x * nx + z * nz), pb = B.map(([x, z]) => x * nx + z * nz); if (Math.max(...pa) < Math.min(...pb) + 0.05 || Math.max(...pb) < Math.min(...pa) + 0.05) return false; } return true; };
const R = Number(process.env.RAD ?? 60), T = Number(process.env.CZAS ?? 60);
it("pomiar", () => { writeFileSync(process.env.WYNIK!, ""); const sum = { kol: 0, prz: 0, dlugo: 0, st: 0 };
 for (const P of process.env.P!.split(";")) { const [x, z] = P.split(",").map(Number) as [number, number]; const [hx, hz] = (process.env.SEKI ?? `${x},${z - 25}`).split(",").map(Number) as [number, number]; if (process.env.P!.includes(";")) appendFileSync(process.env.WYNIK!, `@ ${P}\n`);
 for (const seed of process.env.ZIARNA!.split(",").map(Number)) { const sim = Simulation.create({ seed, crowd: "high" }); const now = Math.floor((sim.clock.seconds % 86400) / 60);
  sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 }); sim.step(); teleportPlayer(sim, ground(hx, hz), 0);
  let pairs = new Set<string>(); let n = 0, stood = 0, passes = 0; const each = new Map<any, number>(), run = new Map<any, number>(); let longest = 0, lw = ""; const lines: string[] = []; const inside = new Set<any>();
  const d = (v: any) => `L${(v.vehicle.half.l*2).toFixed(1)} #${v.id % 100000} r${v.vehicle.route} s${v.vehicle.s.toFixed(1)}/${TRAFFIC_ROWS[v.vehicle.route]!.length.toFixed(0)} v${v.vehicle.v.toFixed(1)} (${v.position.x.toFixed(1)};${v.position.z.toFixed(1)})`;
  for (let t = 0; t < T * 60; t++) { sim.step(); const vs = [...sim.world].filter((q: any) => q.vehicle) as any[]; const cur = new Set<string>();
    for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) { const [a, b] = [vs[i], vs[j]]; if (!overlap(a, b)) continue; const k = a.id + "-" + b.id; cur.add(k); if (pairs.has(k)) continue; n++; lines.push(`   t${(t / 60).toFixed(1)} ${d(a)}  X  ${d(b)}`); }
    pairs = cur;
    for (const v of vs) { const near = Math.hypot(v.position.x - x, v.position.z - z) < R;
      if (near) inside.add(v.id); else if (inside.delete(v.id)) passes++;
      const still = near && Math.abs(v.vehicle.v) < 0.1; const k = still ? (run.get(v.id) ?? 0) + 1 : 0; run.set(v.id, k); if (still) { stood++; each.set(v.id, (each.get(v.id) ?? 0) + 1); }
      if (k > longest) { longest = k; lw = `t${(t / 60).toFixed(0)} ${d(v)}`; } } }
  const sumMax = Math.max(0, ...each.values()) / 60;
  sum.kol += n; sum.prz += passes; sum.st += stood / 60; if (sumMax > 40) sum.dlugo++;
  appendFileSync(process.env.WYNIK!, [`${seed} kol ${n} przejazdy ${passes} stoi ${(stood / 60).toFixed(0)} najd_razem ${sumMax.toFixed(0)} najd_ciagiem ${(longest / 60).toFixed(0)} ${lw}`, ...lines].join("\n") + "\n"); }}
 appendFileSync(process.env.WYNIK!, `SUMA kol ${sum.kol} przejazdy ${sum.prz} stoi ${sum.st.toFixed(0)} ziaren>40s ${sum.dlugo}\n`); }, 3_000_000);
