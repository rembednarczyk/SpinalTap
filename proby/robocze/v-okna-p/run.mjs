import http from 'node:http';import fs from 'node:fs';import{spawn}from'node:child_process';
import{createRequire}from'node:module';const{chromium}=createRequire(process.env.WT+'/package.json')('@playwright/test');
const dir=process.env.D;const logs=[];let hiddenDone;const hid=new Promise(r=>hiddenDone=r);
const srv=http.createServer((q,s)=>{const u=new URL(q.url,'http://x');if(u.pathname==='/log'){let b='';q.on('data',d=>b+=d);q.on('end',()=>{console.log('LOG',b);if(b.includes('"koniec"'))hiddenDone();s.end()});return}
 const f={'/old.js':'old.js','/new.js':'new.js'}[u.pathname]??'page.html';s.setHeader('content-type',f.endsWith('js')?'text/javascript':'text/html');s.end(fs.readFileSync(dir+'/'+f))}).listen(5987);
const B='http://localhost:5987/';
const sc={
 przed:()=>{const p=timed(new Store().put('quick','a'));busy(12000);return p},
 przedMikro:async()=>{const p=timed(new Store().put('quick','a'));await sleep(0);busy(12000);return p},
 poUpgrade:()=>{hook=r=>r.addEventListener('upgradeneeded',()=>busy(12000));return timed(new Store().put('quick','a'))},
 poUpgradeZad:()=>{hook=r=>r.addEventListener('upgradeneeded',()=>{const m=new MessageChannel();m.port1.onmessage=()=>busy(12000);m.port2.postMessage(0)});return timed(new Store().put('quick','a'))},
 oba:()=>{hook=r=>r.addEventListener('upgradeneeded',()=>busy(12000));const p=timed(new Store().put('quick','a'));busy(12000);return p},
 istnieje:async()=>{await new Store().put('quick','z');const p=timed(new Store().get('quick'));busy(12000);return p},
 seria:()=>{const p=timed(new Store().put('quick','a'));let n=0;const m=new MessageChannel();m.port1.onmessage=()=>{busy(1300);if(++n<14)m.port2.postMessage(0)};m.port2.postMessage(0);return p},
};
const b=await chromium.launch({channel:'chromium'});console.log(b.version());
const one=async(name,v)=>{const c=await b.newContext();const p=await c.newPage();await p.goto(B+'?v='+v+'&s='+name);const r=await p.evaluate(sc[name]);console.log(name,v,JSON.stringify(r));await c.close()};
const jobs=Object.keys(sc).flatMap(n=>['old','new'].map(v=>[n,v]));
const wedge=async(v)=>{const c=await b.newContext();const h=await c.newPage();await h.goto(B+'?h');
 await h.evaluate(async()=>{const d=await new Promise(r=>{const q=o0.call(indexedDB,'seki-senshi',1);q.onupgradeneeded=()=>q.result.createObjectStore('saves');q.onsuccess=()=>r(q.result)});window.d=d;window.del=new Promise(r=>{const q=indexedDB.deleteDatabase('seki-senshi');q.onsuccess=()=>r('deleted');q.onblocked=()=>{window.bl=1}});while(!window.bl)await sleep(20)});
 const p=await c.newPage();await p.goto(B+'?v='+v);
 const r=await p.evaluate(async()=>{window.s=new Store();return timed(s.put('auto','older'))});
 const again=p.evaluate(()=>timed(s.put('auto','newer')));await new Promise(r=>setTimeout(r,1500));
 await h.evaluate(()=>{c0.call(d);return del});
 const r2=await again;await new Promise(r=>setTimeout(r,500));
 const r3=await p.evaluate(async()=>({closes,got:await s.get('auto')}));
 const del=await h.evaluate(()=>Promise.race([new Promise(r=>{const q=indexedDB.deleteDatabase('seki-senshi');q.onsuccess=()=>r('usunieta')}),sleep(3000).then(()=>'WISI')]));
 console.log('zaklinowana',v,JSON.stringify({r,r2,r3,del}));
 await c.close()};
const w=Promise.all([wedge('old'),wedge('new')]);
await Promise.all([0,1,2].map(async()=>{for(let j;(j=jobs.shift());)await one(...j).catch(e=>console.log('BLAD',j,e.message))}));await w;await b.close();
// hidden tab: raw CDP, no focus emulation
const ch=spawn(chromium.executablePath().replace('chromium_headless_shell','chromium'),['--headless=new','--no-sandbox','--remote-debugging-port=9377','--user-data-dir='+dir+'/prof','--no-first-run','--enable-features=IntensiveWakeUpThrottling:grace_period_seconds/10','about:blank'],{stdio:'ignore'});
let ver;for(let i=0;i<50&&!ver;i++){await new Promise(r=>setTimeout(r,300));ver=await fetch('http://127.0.0.1:9377/json/version').then(r=>r.json()).catch(()=>0)}
const ws=new WebSocket(ver.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const wait={};ws.onmessage=e=>{const m=JSON.parse(e.data);wait[m.id]?.(m.result??m.error)};
const send=(method,params={},sessionId)=>new Promise(r=>{wait[++id]=r;ws.send(JSON.stringify({id,method,params,sessionId}))});
const t=await send('Target.createTarget',{url:B+'?ukryta'});const a=await send('Target.attachToTarget',{targetId:t.targetId,flatten:true});
await new Promise(r=>setTimeout(r,800));
const ev=(e)=>send('Runtime.evaluate',{expression:e,awaitPromise:false},a.sessionId);
await ev(`(async()=>{const d=await new Promise(r=>{const q=o0.call(indexedDB,'seki-senshi',1);q.onupgradeneeded=()=>q.result.createObjectStore('saves');q.onsuccess=()=>r(q.result)});window.d=d;
 for(;document.visibilityState!=='hidden';)await sleep(100);const h0=performance.now();await sleep(20000);
 indexedDB.deleteDatabase('seki-senshi');await sleep(0);
 say({stan:document.visibilityState,ukrytaMs:Math.round(performance.now()-h0)});
 const S=(X)=>timed(new X.IndexedDbSaveStore().put('auto','x'));
 const o=S(OLD).then(r=>say({ukryta:'old',...r}));const n=S(NEW).then(r=>say({ukryta:'new',...r}));await Promise.all([o,n]);
 say({s:'koniec',stan:document.visibilityState});})()`);
const t2=await send('Target.createTarget',{url:'about:blank'});console.log('t2',JSON.stringify(t2),new Date().toISOString());await send('Target.activateTarget',{targetId:t2.targetId});
await Promise.race([hid,new Promise(r=>setTimeout(r,400000))]);console.log('po ukrytej',new Date().toISOString());
ch.kill();srv.close();process.exit(0);
