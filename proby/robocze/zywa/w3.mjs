import pw from '/opt/node-tools/node_modules/playwright/index.js';
const b=await pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}); const p=await b.newPage({viewport:{width:960,height:540},locale:'pl-PL'});
const D='/tmp/claude-0/s/999399459739/scratchpad/zywa/'; const err=[]; p.on('pageerror',e=>err.push(String(e).slice(0,200)));
await p.goto('https://seki-senshi.onrender.com/?quality=low&crowd=off',{timeout:60000});
const btn=async(re,t=60000)=>{const l=p.getByRole('button',{name:re}).first(); await l.waitFor({state:'visible',timeout:t}); await l.click({timeout:15000,force:true});};
try{ await btn(/nowa gra|new game|start/i); await p.waitForTimeout(3000); await p.screenshot({path:D+'w3a.png'}); await btn(/W-3/i); await p.waitForTimeout(45000);}catch(e){err.push(String(e).slice(0,300))}
await p.screenshot({path:D+'w3b.png'}); console.log(JSON.stringify(err)); console.log((await p.evaluate(()=>document.body.innerText)).slice(0,500)); await b.close();
