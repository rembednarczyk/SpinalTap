// node dumpp.mjs <dist-strona> <out>: strażnik Hebi w ruchu ze strony testowej, zrzut siatek po jednym pliku na pozę
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
let src=readFileSync(new URL('shoot.mjs',import.meta.url),'utf8');
const [dist,out]=process.argv.slice(2); mkdirSync(out,{recursive:true});
const S=JSON.parse(readFileSync(new URL('shots.json',import.meta.url))); const base=S.f2; const P={bieg:{speed:4.5},chod:{speed:1.5},kuca:{crouch:1},cel:{extra:{aim:1}},reka:{drawn:false}};
const sh={}; for(const [k,o] of Object.entries(P)) sh[k]={...base,steps:47,figs:[{...base.figs[0],silent:false,drawn:true,...o}]};
writeFileSync(out+'/shots.json',JSON.stringify(sh));
src=src.replace('console.log(n, Date.now() - t',`writeFileSync(join(out,n+'.json'),await pg.evaluate(()=>{const sc=kab.stage.scene,A=(x)=>x?Array.from(x):null,o=[];for(const m of sc.meshes){if(!m.skeleton||!m.isEnabled()||!m.getTotalVertices())continue;o.push({name:m.name,vis:m.isVisible,mat:m.material?.name,w:A(m.getWorldMatrix().m),T:A(m.skeleton.getTransformMatrices(m)),bones:m.skeleton.bones.map(b=>b.name),at:A(m.getVerticesData('position')),bi:A(m.getVerticesData('matricesIndices')),bw:A(m.getVerticesData('matricesWeights')),ix:A(m.getIndices()),sub:[]});}return JSON.stringify({vp:A(sc.getTransformMatrix().m),cam:A(sc.activeCamera.globalPosition.asArray()),meshes:o});}));console.log(n, Date.now() - t`);
writeFileSync(new URL('shoot-d.mjs',import.meta.url),src);
