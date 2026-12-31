import { rolldown } from "/home/user/SpinalTap/.claude/worktrees/cien/node_modules/.pnpm/rolldown@1.2.15/node_modules/rolldown/dist/index.mjs";
import { readdirSync, writeFileSync } from "node:fs"; import { createHash } from "node:crypto"; import { execFileSync } from "node:child_process";
const S="/tmp/claude-0/s/999399459739/scratchpad"; const sha=s=>createHash("sha256").update(s).digest("hex").slice(0,16);
const res={};
for (const v of ["base","head"]) { const r=`${S}/v-2237-${v}`, npr=`${r}/packages/engine/src/npr`;
  const run=async(first,tag)=>{ const id=`${r}/packages/engine/entry.ts`;
    writeFileSync(id, `${first?`import * as F from ${JSON.stringify(first)}; globalThis.__F=F;`:""}
import * as T from "${npr}/toon-shader"; import {dentedFragment} from "${npr}/cloth-dent"; import * as N from "${npr}/toon-point-lights";
console.log(JSON.stringify({keys:Object.keys(T).sort(),max:T.MAX_POINT_LIGHTS,v:T.TOON_VERTEX,f:T.TOON_FRAGMENT,d:dentedFragment(T.TOON_FRAGMENT)}));`);
    const warn=[]; const b=await rolldown({input:id,platform:"node",checks:{circularDependency:true},onLog:(l,m)=>warn.push(m.code+":"+m.message.replaceAll(r,"")),
      resolve:{alias:{"@seki/core":`${r}/packages/core/src/index.ts`}},external:[/^@babylonjs/]});
    const out=`${r}/packages/engine/out-${tag}.mjs`; await b.write({file:out,format:"esm",codeSplitting:false}); await b.close();
    return {warn, ...JSON.parse(execFileSync("node",[out],{maxBuffer:1e8}))}; };
  const a=await run(null,"x"); res[v]=a;
  console.log(v,a.keys.join(),a.max,"v",a.v.length,sha(a.v),"f",a.f.length,sha(a.f),"d",a.d.length,sha(a.d),"undefined w tekscie:",/undefined|NaN|\[object/.test(a.v+a.f+a.d)); console.log(" ostrzezenia:",a.warn.filter(w=>/toon-shader|CIRC/.test(w)));
  let n=0,skip=[]; for (const f of readdirSync(npr).filter(f=>f.endsWith(".ts"))) { try { const q=await run(`${npr}/${f.slice(0,-3)}`,"y"); if(q.f!==a.f||q.v!==a.v||q.d!==a.d) console.log("ROZNY przy pierwszym",f); n++; } catch(e){ skip.push(f+": "+String(e.message).split("\n").slice(0,8).join(" ").slice(0,200)); } }
  console.log(" wejscia zgodne/uruchomione:",n,"pominiete:",skip.length,skip.slice(0,3)); }
const {base:b,head:h}=res; console.log("ROWNE v,f,d,klucze:",b.v===h.v,b.f===h.f,b.d===h.d,b.keys.join()===h.keys.join());
