import { createServer } from "node:http"; import { readFileSync } from "node:fs"; import { extname, join } from "node:path";
const { chromium } = await import("/tmp/claude-0/s/999399459739/scratchpad/v-okna2c-wt/node_modules/@playwright/test/index.mjs");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }; const nap=(ms)=>new Promise(r=>setTimeout(r,ms));
const msgs=["Kaito","Mori","Hana"].map((c,i)=>({from:c.toLowerCase(),contact:c,unread:1,messages:[{id:"m"+i,contact:c,kind:"sms",priority:"normal",time:"14:0"+i,lines:[{text:"abc"}]}]}));
const W={ wait:[{},".screen--wait",{wait:null}], koniec:[{endScreen:{acts:[],choices:[],level:5,contracts:1,memories:0}},".screen--end",{endScreen:null}], pauza:[{screen:"paused"},".screen--pause",{screen:"playing"}], pauzaUst:[{screen:"paused"},".screen--pause",{screen:"playing"},4], pauzaZapis:[{screen:"paused",slots:true},".screen--pause",{screen:"playing"},2], pauzaAutorzy:[{screen:"paused"},".screen--pause",{screen:"playing"},-2], smierc:[{screen:"dead"},".screen--dead",{screen:"playing"}], sklep:[{shopOpen:true,shopId:"oyaji",eddies:1000,trade:true},".shop",{shopOpen:false}], yatai:[{shopOpen:true,shopId:"yatai",eddies:1000,trade:true},".shop",{shopOpen:false}], lup:[{loot:true},".loot",{loot:null}], breach:[{breach:{terminalKey:"c",daemons:["icepick"]}},".breach",{breach:null}], telefon:[{phoneOpen:true,phone:{threads:msgs,unread:3}},".phone",{phoneOpen:false}], kiosk:[{kiosk:true},".metro--map",{metroMap:null}] };
const browser = await chromium.launch();
for (const d of process.argv.slice(2)) { const dist=join(import.meta.dirname,"dist-"+d);
  const srv = createServer((q, r) => { try { const p = q.url === "/" ? "index.html" : q.url; r.setHeader("content-type", types[extname(p)] ?? "application/octet-stream"); r.end(readFileSync(join(dist, p))); } catch { r.statusCode = 404; r.end(); } }).listen(0); await new Promise((r) => srv.on("listening", r));
  const page = await browser.newPage(); page.on("pageerror",e=>console.log("BLAD",e.message.slice(0,150))); await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForFunction(() => window.H);
  for (const [w,h,loc] of [[800,450,"pl"],[1366,768,"en"]]) { await page.setViewportSize({width:w,height:h});
   for (const [name,[state,sel,close,item]] of Object.entries(W)) {
    const r=await page.evaluate(async([name,state,sel,close,item,loc,touch])=>{ const nap=(m)=>new Promise(r=>setTimeout(r,m));
      const st={...state}; if(name==="wait"){const NOW=50700;st.wait={clockSeconds:NOW,forecast:{spells:[{weather:"clear",from:NOW,to:NOW+86400}],cover:[],hours:Array.from({length:24},()=>({weather:"clear",until:NOW+86400,open:true,sight:100,hearing:100}))}};}
      if(st.kiosk){delete st.kiosk; st.map={bounds:{x:1200,z:150,w:3000,d:800},blocks:[],streets:[],metro:H.METRO_LAYER}; st.metroMap=H.kioskVm("shinsekai");}
      H.mount({screen:"playing",clock:"14:05",objective:"x",questTitle:"y"},loc,touch); await nap(80); const clock=document.querySelector("[data-testid=clock]"); clock.focus();
      const slots=["autosave","quick","slot1"].map((slot)=>({slot,savedAtLabel:"x",objective:"y",difficulty:"normal"})); if(st.slots===true)st.slots=slots; if(st.trade===true)st.trade=H.BAG; if(st.loot===true)st.loot=H.LOOT;
      patch({menusBlocked:true,...st}); await nap(80); if(item!==undefined&&item!==null){[...document.querySelectorAll(".menu > .menu__item, .menu > * > .menu__item")].at(item).click(); await nap(80);}
      const f=[...document.querySelectorAll(sel+" button:not([disabled]), "+sel+" input:not([type=hidden]):not([disabled]), "+sel+" select, "+sel+" a[href]")].filter(e=>e.checkVisibility()); return {n:f.length}; },[name,state,sel,close,item,loc,w<1000]);
    const res=[]; for(const key of ["Tab","Shift+Tab"]){const seen=[];const N=Math.min(r.n+3,60);for(let i=0;i<N;i++){await page.keyboard.press(key);seen.push(await page.evaluate((sel)=>{const a=document.activeElement;if(!a||a===document.body)return "b";const R=document.querySelector(sel);if(!R.contains(a))return "X";return String([...R.querySelectorAll("*")].indexOf(a));},sel));}res.push(`${key}: roznych ${new Set(seen.filter(s=>/\d/.test(s))).size}/${r.n} HUD ${seen.filter(s=>s==="X").length} body ${seen.filter(s=>s==="b").length}`);}
    const after=await page.evaluate(async(close)=>{patch({menusBlocked:false,...close});await new Promise(r=>setTimeout(r,80));const a=document.activeElement;return a.dataset.testid||a.className||a.tagName;},close);
    console.log(d,w,loc,name,res.join(" ; "),"| po zamknieciu:",after);
   } }
  await page.close(); srv.close(); }
await browser.close();
