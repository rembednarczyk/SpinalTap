import "/home/user/SpinalTap/tools/osm-import/src/tiles-install.ts";
import * as L from "/home/user/SpinalTap/packages/sim/src/content/lublin/index.ts";
import * as S from "/home/user/SpinalTap/packages/sim/src/index.ts";
const seen = new Set<string>(); const out: any[] = [];
const walk = (o: any, d = 0): void => { if (!o || typeof o !== "object" || d > 7) return; if ((o.prop === "figure" || o.kind === "figure") && typeof o.x === "number") { const k = `${o.x},${o.z}`; if (!seen.has(k)) { seen.add(k); out.push(o); } return; } for (const v of Array.isArray(o) ? o : Object.values(o)) walk(v, d + 1); };
for (const c of S.MAP_CHUNKS as any[]) { walk(c); for (const [k, v] of Object.entries(L as any)) if (typeof v === "function" && /chunk/i.test(k)) try { walk((v as any)(c.id)); } catch { /* nie ta funkcja */ } }
for (const v of Object.values(L as any)) walk(v);
for (const [k, v] of Object.entries(S as any)) if (/PROP|FURNITURE|SCENERY|PIECES/i.test(k)) walk(v);
console.log("figur nieruchomych", out.length);
const fl = (v: number) => v & 7; const pose = ["sit", "perch", "stand", "hips", "smoke"]; const cnt: any = {}; for (const o of out) cnt[pose[fl(o.variant)] ?? "?"] = (cnt[pose[fl(o.variant)] ?? "?"] ?? 0) + 1; console.log(JSON.stringify(cnt));
const cone = (px: number, pz: number, l: any[]) => { let b = 0; for (let m = 0; m < 24; m++) { const t = (m * Math.PI) / 12; b = Math.max(b, l.filter((a) => { const q = Math.atan2(a.x - px, a.z - pz) - t; return Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) <= (40 * Math.PI) / 180; }).length); } return b; };
for (const [name, same] of [["wszystkie piętra", false], ["to samo piętro (±2,5 m)", true]] as const) for (const r of [8, 20, 45, 90]) { let m = 0, c = 0, at = ""; for (const o of out) { const l = out.filter((p) => Math.hypot(p.x - o.x, p.z - o.z) < r && (!same || Math.abs(p.y - o.y) < 2.5)); if (l.length > m) { m = l.length; at = `${o.x},${o.y},${o.z}`; } c = Math.max(c, cone(o.x, o.z, l.filter((p) => p !== o))); } console.log(name, r, "m: najwięcej", m, "w stożku 80°", c, at); }
