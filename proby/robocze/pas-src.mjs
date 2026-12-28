import { readFileSync, readdirSync } from "node:fs";
const R="/home/user/SpinalTap/.claude/worktrees/pas/";
const { geoToWorld } = await import(R+"tools/osm-import/src/project.ts");
const pts=[[2667.4,107.6],[85.7,307.3],[522.3,390.9],[583,645.8],[1090.8,489.2],[334.2,-194.6],[333.5,-197.5],[63.5,313.5],[859.5,602.5],[2381.46,422.2],[739,233.2],[387.3,-96.1],[369.4,-94.5],[280.8,-79],[685.3,-18.6],[482.5,-82.6],[648.6,36.5],[645.3,38.1],[679.9,12],[677.9,11.6],[646.9,36.8],[125.5,-55.6],[123.4,-54.5],[127.8,-56],[111.6,-54.9],[330,-85],[305.2,111.7],[673,-128.7],[583.9,-138.9],[624.1,29.2]];
const nodes=new Map();
for(const d of ["osm","osm/points","osm/sources"]) for(const f of readdirSync(R+"data/"+d)) if(f.endsWith(".json")){ let j; try{j=JSON.parse(readFileSync(R+"data/"+d+"/"+f,"utf8"))}catch{continue}; for(const e of j.elements??[]) if(e.type==="node"&&e.lat&&e.tags) nodes.set(e.id,{...geoToWorld(e.lat,e.lon),tags:e.tags,f}); }
const plan=JSON.parse(readFileSync(R+"docs/world/lublin-props.todo.json","utf8")).items;
const near=(a,x,z)=>Math.hypot(a.x-x,a.z-z);
const segd=(p,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1];const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz)};
for(const [x,z] of pts){
  const o=[...nodes].filter(([,n])=>near(n,x,z)<2).map(([id,n])=>`n${id} ${near(n,x,z).toFixed(2)}m ${JSON.stringify(n.tags).slice(0,110)}`);
  const p=[];
  for(const i of plan){ const flat=a=>{const q=[];for(let k=0;k+1<a.length;k+=2)q.push([a[k],a[k+1]]);return q};
    const P=[...(i.position?flat(i.position):[]),...(i.points?flat(i.points):[])];
    const m=P.map((q,k)=>[Math.hypot(q[0]-x,q[1]-z),k]).sort((a,b)=>a[0]-b[0])[0];
    if(m&&m[0]<2)p.push(`POINT ${i.id}#${m[1]} ${i.kind} ${m[0].toFixed(2)}m osm=${JSON.stringify(Array.isArray(i.osm)?i.osm[m[1]]:i.osm)?.slice(0,40)} ${(i.note??"").slice(0,120)}`);
    for(const l of [i.line,...(i.lines??[])].filter(Boolean)){const q=flat(l);let d=Infinity;for(let k=1;k<q.length;k++)d=Math.min(d,segd([x,z],q[k-1],q[k]));if(d<4)p.push(`LINE ${i.id} ${i.kind} ${d.toFixed(2)}m`)}}
  console.log(`(${x}, ${z})`,"\n   ",[...o,...p.slice(0,6)].join("\n    "));
}
