import { gra, kadr } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
const c=(x,y,z,yaw,d,sr,bok=0)=>({oko:{x:x+Math.sin(yaw)*d+Math.cos(yaw)*bok,y:y+1.65,z:z+Math.cos(yaw)*d-Math.sin(yaw)*bok},cel:{x,y:y+sr,z},fov:60});
const K=[['A-remur-stary',13,c(705.89,-20.38,334.8,-3.0,10,2)],['B-akira-brama',13,c(300.5,-1.77,21,-2.75,10,2)],['C-mur-targu-tyl',13,c(585.06,-16.46,533.97,-2.91,11,3)],['D-trasa-koi',13,c(348.2,-1.6,-34.5,1.87,13,1.8)],['D-trasa-koi',22,c(348.2,-1.6,-34.5,1.87,13,1.8)],['E-mgla-swieci',22,c(518.97,-18.08,249.85,-1.18,8,1.6)]];
const g=await gra('/tmp/claude-0/s/999399459739/scratchpad/pm/graffiti/dist-po','weather=clear&quality=high&look=full,elewacje&crowd=off&traffic=off',{godzina:13});let h=13;
try{for(const [n,t,k] of K){if(t!==h){await g.page.evaluate((t)=>{const s=window.__seki;s.jump({clock:{seconds:t*3600}});s.step(1);},t);h=t;}
 const t0=Date.now();try{await kadr(g.page,k,`moje/${n}-${t}.png`);console.log(n,t,(Date.now()-t0)/1000);}catch(e){console.log(n,'BLAD',e.message)}}}finally{await g.stop();}
