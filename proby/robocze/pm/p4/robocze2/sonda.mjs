import { start } from './wstaw.mjs'; import { writeFileSync } from 'node:fs';
const g=await start(22,320,180);
try{const r=await g.page.evaluate(async()=>{const s=window.__seki;s.teleport(324,-80,0);s.step(1);for(let i=0;i<400&&!s.citySettled();i++)await new Promise(r=>requestAnimationFrame(r));
 const sc=globalThis.__cam.getScene(),o=[];const lo=[318,3.5,-76],hi=[331,14.5,-72];
 for(const m of sc.meshes){if(!m.isEnabled()||/^(p4|map-far|props-far|props-halo|sky|wet|moon)/.test(m.name))continue;const p=m.getVerticesData?.('position'),ix=m.getIndices?.();if(!p||!ix)continue;m.computeWorldMatrix(true);const W=m.getWorldMatrix().m;const q=(i)=>{const x=p[i*3],y=p[i*3+1],z=p[i*3+2];return[x*W[0]+y*W[4]+z*W[8]+W[12],x*W[1]+y*W[5]+z*W[9]+W[13],x*W[2]+y*W[6]+z*W[10]+W[14]]};
  for(let t=0;t<ix.length;t+=3){const a=[q(ix[t]),q(ix[t+1]),q(ix[t+2])];if([0,1,2].some(k=>Math.min(a[0][k],a[1][k],a[2][k])>hi[k]||Math.max(a[0][k],a[1][k],a[2][k])<lo[k]))continue;o.push([m.name,...a.flat().map(c=>+c.toFixed(3))]);}}
 const wz=sc.meshes.find(m=>m.name.startsWith('map-near')&&m.material?.name==='toon-facade').material;
 return {o,sh:wz.options,vs:wz._shaderPath?.vertexSource??wz.shaderPath?.vertexSource,fs:(wz._shaderPath??wz.shaderPath)?.fragmentSource,keys:Object.keys(wz)};});
 writeFileSync('g/sonda.json',JSON.stringify(r.o));writeFileSync('g/vs.txt',r.vs??'');writeFileSync('g/fs.txt',r.fs??'');writeFileSync('g/opt.json',JSON.stringify({o:r.sh,k:r.keys},(k,v)=>typeof v==='function'?'fn':v,1).slice(0,9000));console.log(r.o.length);
}finally{await g.stop();}
