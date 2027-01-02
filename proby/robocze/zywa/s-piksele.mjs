import pw from '/opt/node-tools/node_modules/playwright/index.js';
const b=await pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}); const p=await b.newPage({viewport:{width:960,height:540}});
const err=[]; p.on('pageerror',e=>err.push(String(e).slice(0,200))); p.on('response',r=>{if(r.status()>=400)err.push(r.status()+' '+r.url())});
await p.goto('https://seki-senshi.onrender.com/?quality=high&crowd=off&look=full&koszt=moc&piksele=0.85',{timeout:60000}); await p.waitForTimeout(60000);
await p.screenshot({path:'/tmp/claude-0/s/999399459739/scratchpad/zywa/piksele.png'}); console.log('błędy',JSON.stringify(err), (await p.title())); await b.close();
