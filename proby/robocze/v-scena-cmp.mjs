import {readFileSync} from "node:fs";
const S=process.argv[2]; const h=JSON.parse(readFileSync(S+"/v-scena-head.json")), b=JSON.parse(readFileSync(S+"/v-scena-base.json"));
for(const k of Object.keys(h)){const H=h[k],B=b[k];
 if(k.startsWith("normal/")){console.log(k, JSON.stringify(H)===JSON.stringify(B)?"SAME":"DIFF", JSON.stringify(H.ev), H.enc,H.tt,H.act);continue;}
 if(k.startsWith("talk/")){ if(H==="absent"){console.log(k,H);continue;} const {dom:x,...hh}=H,{dom:y,...bb}=B;console.log(k,x===y?"dom same":"DOM DIFF",JSON.stringify(hh), JSON.stringify(hh)===JSON.stringify(bb)?"":"\n    BASE "+JSON.stringify(bb));continue;}
 if(k.includes("crime/")||k==="kill"){console.log(k,JSON.stringify(H),"\n    BASE",JSON.stringify(B));continue;}
 const s=o=>`open=${o.open} cut=${o.cut} enc=${o.after.enc} +${o.after.ed} inv=${o.after.inv} fl=${o.after.newFlags} next=${o.next} st=${o.started} end=${o.ended.map(e=>e.encounterId+":"+e.outcome)} talk=${o.talkers} tt=${o.tt} load=${o.loaded}`;
 console.log(k,s(H),"\n    BASE",s(B), JSON.stringify([H.after.rep,H.after.mem])===JSON.stringify([B.after.rep,B.after.mem])?"":"REP/MEM DIFF");}
