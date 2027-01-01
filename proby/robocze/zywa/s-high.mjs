import pw from '/opt/node-tools/node_modules/playwright/index.js';
const b=await pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}); const p=await b.newPage({viewport:{width:960,height:540}});
const err=[]; p.on('console',m=>{if(/error|shader/i.test(m.type()+m.text())&&m.type()==='error')err.push(m.text().slice(0,200))}); p.on('pageerror',e=>err.push(String(e).slice(0,200))); p.on('response',r=>{if(r.status()>=400)err.push(r.status()+' '+r.url())});
await p.goto('https://seki-senshi.onrender.com/?quality=high&weather=rain&crowd=off&look=full,elewacje',{timeout:60000}); await p.waitForTimeout(45000);
await p.screenshot({path:'/tmp/claude-0/s/999399459739/scratchpad/zywa/menu-high.png'}); console.log('błędy',JSON.stringify(err), (await p.title())); await b.close();
