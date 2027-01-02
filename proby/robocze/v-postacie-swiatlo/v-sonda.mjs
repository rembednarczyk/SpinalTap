import { createServer } from "vite"; import { chromium } from "@playwright/test";
const s = await createServer({ root: process.cwd(), configFile: false, logLevel: "error", optimizeDeps: { noDiscovery: true, include: [] }, server: { port: 8931, hmr: false, watch: null } }); await s.listen();
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }); const p = await b.newPage();
p.on("console", (m) => { if (/error|warn/.test(m.type()) && !/404|ReadPixels/.test(m.text())) console.log("KONSOLA", m.text().slice(0, 300)); }); p.on("requestfailed",()=>{}); p.on("response", (r) => { if (r.status() === 404) console.log("404", r.url()); }); p.on("pageerror", (e) => console.log("BLAD", String(e).slice(0, 400)));
await p.goto("http://localhost:8931/v-sonda.html"); await p.waitForFunction(() => window.go, null, { timeout: 200000 });
for (const r of await p.evaluate(() => window.go())) console.log(r.marks ? "full " : "zwykly", r.what.padEnd(8), "postać suma", r.przed.figure, "->", r.po.figure, "maks", r.przed.maxFigure, "->", r.po.maxFigure, "| miasto suma", r.przed.city, "->", r.po.city, "maks", r.przed.maxCity, "->", r.po.maxCity);
await b.close(); await s.close(); process.exit(0);
