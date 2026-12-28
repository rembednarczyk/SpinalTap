import { createServer } from "node:http"; import { readFileSync } from "node:fs"; import { extname, join } from "node:path";
const { chromium } = await import("/home/user/SpinalTap/.claude/worktrees/okna2/node_modules/@playwright/test/index.mjs");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const browser = await chromium.launch(); const nap=(ms)=>new Promise(r=>setTimeout(r,ms));
const G={screen:"playing",menusBlocked:true};
for (const d of ["przed","po"]) { const dist=join(import.meta.dirname,"dist-"+d);
  const srv = createServer((q, r) => { try { const p = q.url === "/" ? "index.html" : q.url; r.setHeader("content-type", types[extname(p)] ?? "application/octet-stream"); r.end(readFileSync(join(dist, p))); } catch { r.statusCode = 404; r.end(); } }).listen(0); await new Promise((r) => srv.on("listening", r));
  const page = await browser.newPage(); page.on("pageerror",e=>console.log("BLAD",e.message.slice(0,150))); await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForFunction(() => window.H);
  const desc=()=>page.evaluate(()=>{const a=document.activeElement;if(!a||a===document.body)return "body";const b=a.getBoundingClientRect();const card=a.closest("li,article,.card")?.textContent.slice(0,22)??"";return `${(a.getAttribute("aria-label")||a.textContent||a.tagName).slice(0,24)} {${card}} [${[b.left,b.top,b.right,b.bottom].map(Math.round)}]`;});
  const mount=async(st,loc,touch=false)=>{await page.evaluate(([s,l,t])=>H.mount(s,l,t),[st,loc,touch]);await nap(150);await page.evaluate(()=>document.fonts.ready);};
  for (const [w,h,loc] of [[1920,1080,"en"],[1024,768,"en"],[854,480,"en"]]) { await page.setViewportSize({width:w,height:h});
    await mount({...G,shopOpen:true,shopId:"clinic",eddies:100000,trade:true,bag:true},loc);
    const btn=await page.evaluate(()=>{const f=[...document.querySelectorAll(".shop button:not([disabled]), .shop input")];return f.map((e,i)=>[i,(e.getAttribute("aria-label")||e.textContent).slice(0,20)].join(":"));});
    console.log(d,w,h,loc,btn.join(" | "));
    const from=w===854?11:8;
    await page.evaluate((i)=>document.querySelectorAll(".shop button:not([disabled]), .shop input")[i].focus(),from);
    const s=[await desc()]; for(const k of ["ArrowDown","ArrowUp","ArrowDown","ArrowDown"]){await page.keyboard.press(k);await nap(60);s.push(k+" -> "+await desc());} console.log("   "+s.join("\n   "));
    if(w===1920){await page.evaluate((i)=>document.querySelectorAll(".shop button:not([disabled]), .shop input")[i].focus(),from);await page.keyboard.press("ArrowDown");await nap(100);await page.screenshot({path:`klinika-${d}.png`});}
  }
  await page.setViewportSize({width:854,height:480}); await mount({...G,shopOpen:true,shopId:"yatai",eddies:100000,trade:true,bag:true},"en",true);
  await page.keyboard.press("ArrowDown"); await nap(60); console.log(d,"yatai 854 en start",await desc()); await page.keyboard.press("ArrowDown"); await nap(60); console.log("   ArrowDown ->",await desc());
  { await page.setViewportSize({width:667,height:375}); await mount({screen:"title"},"en"); await page.evaluate(()=>[...document.querySelectorAll(".menu .menu__item")].at(-1).click()); await nap(100); const t=await page.evaluate(()=>{const B=[...document.querySelectorAll(".screen a[href]")];const T=[];for(const b of B.filter((_,i)=>i%9===0)){b.focus();const t=performance.now();b.dispatchEvent(new KeyboardEvent("keydown",{code:"ArrowDown",key:"ArrowDown",bubbles:true,cancelable:true}));T.push(performance.now()-t);}return [B.length,Math.max(...T),T.reduce((a,b)=>a+b)/T.length];}); console.log(d,"autorzy ms: n, max, śr.",t); }
  // inventory grid with real keys
  for (const [w,h] of [[1024,768],[1920,1080]]) { await page.setViewportSize({width:w,height:h}); await mount({screen:"playing",characterTab:"inventory",bag:true},"en");
    const n=await page.evaluate(()=>document.querySelectorAll("[data-testid=item-grid] button").length); const out=[];
    for(let i=0;i<n;i++) for(const k of ["ArrowLeft","ArrowRight","ArrowDown","ArrowUp"]){ await page.evaluate((i)=>document.querySelectorAll("[data-testid=item-grid] button")[i].focus(),i); await nap(30); await page.keyboard.press(k); await nap(30); out.push(`${i}${k.slice(5)}:${(await desc()).split(" {")[0]}`);} console.log(d,w,"siatka",out.join(" | ")); }
  await page.close(); srv.close(); }
await browser.close();
