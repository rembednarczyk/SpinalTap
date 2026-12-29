import { readFileSync } from 'node:fs';
import { KADRY, gra, kadr } from '/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3w/lib.mjs';
const K=JSON.parse(readFileSync('/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3w/kadry.json')), C=JSON.parse(readFileSync('/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3w/kandydaci.json'));
const sh=(k,dz,dx)=>({...k,oko:{...k.oko,z:k.oko.z+dz,x:k.oko.x+dx},cel:{...k.cel,z:k.cel.z+dz,x:k.cel.x+dx}});
const g=await gra('/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3w/dist-po','weather=clear&look=full,elewacje&crowd=off&traffic=off',{godzina:13,w:1280,h:720});
try{
 for(const [n,k] of [['trybunal',C.w66264159_13d],['wieniawscy',C.w66286362_2d],['doki2b',K.doki2b],['ruchA',sh(K.doki1d,0.05,0)],['ruchB',sh(K.doki1d,0.10,0)]]){await kadr(g.page,k,'/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-w/'+n+'-13.png');console.log(n);}
 await g.page.evaluate(()=>{const s=window.__seki;s.jump({clock:{seconds:22*3600}});s.step(1);});
 await kadr(g.page,KADRY.prog,'/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-w/prog-22.png');console.log('prog');
}finally{await g.stop();}
