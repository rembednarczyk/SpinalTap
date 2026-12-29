import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
import { writeFileSync } from 'node:fs';
const W=process.argv[2];
const { page, stop } = await gra('/tmp/claude-0/s/999399459739/scratchpad/ruch/dist-po','ruch=pelny',{godzina:13,w:960,h:640});
try{
 let n=0;
 const step=(k,i)=>page.evaluate(async({k,i})=>{const s=window.__seki;for(let a=0;a<k;a+=2){s.step(2,i);const f=s.frames();while(!(s.frames()>f))await new Promise(r=>requestAnimationFrame(r));}},{k,i});
 const foto=async(nm)=>{const p=await page.evaluate(async()=>{const s=window.__seki;const st=s.state();const o=s.frames();while(!(s.frames()>o+1&&s.modelsLoading()===0&&s.citySettled()))await new Promise(r=>requestAnimationFrame(r));return s.capture()});writeFileSync(`${W}/g${++n}-${nm}.png`,Buffer.from(p.slice(p.indexOf(',')+1),'base64'));console.log(nm,(performance.now()/1000).toFixed(0))};
 console.log(JSON.stringify(await page.evaluate(()=>window.__seki.state().player??Object.keys(window.__seki.state()))).slice(0,600));
 await page.evaluate(async()=>{const s=window.__seki;s.teleport(321.5,-73.3,2.9);s.step(1);const o=s.frames();while(!(s.frames()>o+1&&s.modelsLoading()===0&&s.citySettled()))await new Promise(r=>requestAnimationFrame(r));});
 await step(60,{moveZ:1}); await foto('bieg');
 await step(6,{}); await foto('stop01');
 await step(8,{}); await foto('stop02');
 await step(40,{moveZ:1,sprint:true}); await foto('sprint');
 await step(6,{}); await foto('sprintstop01');
 await step(30,{}); await foto('postoj');
} finally { await stop(); }
