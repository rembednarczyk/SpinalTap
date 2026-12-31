// node r4_twarz.mjs <dist> <katalog> <godzina> <kadry,...>: kadry z kadry.json z wysokością dopasowaną do postaci
const S='/tmp/claude-0/s/999399459739/scratchpad/pm/';const { gra, kadr } = await import(S+'lib.mjs');import { readFileSync } from 'node:fs';
const [dist,out,h,ks,par='look=full']=process.argv.slice(2),K=JSON.parse(readFileSync('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/oc9/kadry.json','utf8')),g=await gra(dist,par,{godzina:+h});
try{for(const k of ks.split(',')) {await kadr(g.page,K[k],`${out}/${k}-${h}.png`);console.log(k)}}finally{await g.stop()}
