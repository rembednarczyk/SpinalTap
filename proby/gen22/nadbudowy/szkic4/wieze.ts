import { writeFileSync } from "node:fs";
const Q = "/home/user/SpinalTap/.claude/worktrees/pelna-moc/", R = Q + "packages/engine/src/renderer/mapcity/";
await import(Q + "tools/osm-import/src/tiles-install.ts");
const s = await import(R + "skyline.ts");
const p = s.planSkyline(s.MEGA_SITES, [], s.MEGA_LAYOUT);
const f = (a: number[], n: number) => a.map((v) => +v.toFixed(n));
const g = (m: any) => ({ p: f(m.positions, 1), n: f(m.normals, 2), c: f(m.colors, 3), uv: f(m.uvs, 1), uv2: f(m.uvs2, 3), i: m.indices });
writeFileSync("wieze.json", JSON.stringify({ t: g(p.towers), l: g(p.lights) }));
console.log(p.towers.vertexCount, p.lights.vertexCount);
