import { serwer } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s=await serwer('/tmp/claude-0/s/999399459739/scratchpad/pm/kreska-lod/dist-po'),b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog']});
const p=await b.newPage({viewport:{width:481,height:271}});const e=[];p.on('pageerror',x=>e.push(x.message));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall/.test(m.text()))e.push(m.text().slice(0,200));});
await p.goto(s.url+'?seed=3&look=full&koszt=moc');
const t0=Date.now();let last='';while(Date.now()-t0<270000){await p.waitForTimeout(6000);const t=await p.evaluate(()=>document.body.innerText.replace(/\s+/g,' ').slice(0,900));if(t!==last){console.log(((Date.now()-t0)/1000|0)+' s',t.slice(0,500));last=t;}}
console.log('bledy',JSON.stringify([...new Set(e)].slice(0,8)));await b.close();s.stop();
