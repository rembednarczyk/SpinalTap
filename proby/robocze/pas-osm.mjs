import { readFileSync } from "node:fs";
const R="/home/user/SpinalTap/.claude/worktrees/pas/";
const { geoToWorld } = await import(R+"tools/osm-import/src/project.ts");
const t=readFileSync(R+"data/osm/points/furniture.json","utf8");
const rows=[...t.matchAll(/^\[(\d+),([\d.]+),([\d.]+),(.*)\],?$/gm)].map(m=>({id:m[1],...geoToWorld(+m[2],+m[3]),r:m[4]}));
console.log(rows.length);
for(const [x,z] of [[2667.4,107.6],[85.7,307.3],[522.3,390.9],[583,645.8],[1090.8,489.2],[334.2,-194.6],[333.5,-197.5],[63.5,313.5],[859.5,602.5]]) console.log(x,z,rows.filter(r=>Math.hypot(r.x-x,r.z-z)<3).map(r=>`n${r.id} ${Math.hypot(r.x-x,r.z-z).toFixed(2)} ${r.r.slice(0,60)}`).join(" ; "));
