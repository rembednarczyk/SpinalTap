import { gra, kadr } from './lib.mjs'; import { K } from './kam.mjs'; import { writeFileSync } from 'node:fs';
const g=await gra('/tmp/claude-0/s/999399459739/scratchpad/pm/p1d2c/dist-po','weather=rain&look=full,elewacje,postacie&crowd=off&traffic=off',{w:960,h:540,godzina:22});
try{
 for(const [n,k] of Object.entries(K)){const t=Date.now();await kadr(g.page,k,`s1/${n}.png`);console.log(n,Date.now()-t);}
 const o=await g.page.evaluate(()=>{const s=globalThis.__cam.getScene(),r=[];for(const m of s.meshes){if(!m.isEnabled()||!m.getTotalVertices())continue;r.push([m.name,m.material?.name,m.material?.getClassName(),m.getTotalVertices(),(m.getVerticesDataKinds?.()??[]).join(','),m.renderingGroupId,m.layerMask,m.isVisible,m.position.asArray?.().map(x=>+x.toFixed(1)).join(' ')].join(' | '))}
  return {r,mats:s.materials.map(m=>m.name+' '+m.getClassName()),pp:globalThis.__cam._postProcesses?.map(p=>p?.name),rtt:s.customRenderTargets.map(t=>t.name+' '+(t.renderList?.length??'all'))}});
 writeFileSync('scena.txt',JSON.stringify(o,null,1));
}finally{await g.stop();}
