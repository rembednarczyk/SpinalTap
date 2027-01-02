import { createServer } from "vite"; import { chromium } from "@playwright/test";
const s = await createServer({ root: process.cwd(), configFile: false, cacheDir: "/tmp/claude-0/s/999399459739/scratchpad/v-ps3-cache", logLevel: "error", optimizeDeps: { noDiscovery: true, include: [] }, server: { port: 8947, hmr: false, watch: null } }); await s.listen();
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }); const p = await b.newPage();
p.on("console", (m) => { if (/error|warn/.test(m.type()) && !/404|ReadPixels/.test(m.text())) console.log("KONSOLA", m.text().slice(0, 300)); }); p.on("requestfailed",()=>{}); p.on("response", (r) => { if (r.status() === 404) console.log("404", r.url()); }); p.on("pageerror", (e) => console.log("BLAD", String(e).slice(0, 400)));
await p.goto("http://localhost:8947/v-sonda.html"); await p.waitForFunction(() => window.extra, null, { timeout: 200000 });
for (const f of ["edge","extra"]) for (const r of await p.evaluate((f) => window[f](), f)) console.log(r);
await b.close(); await s.close(); process.exit(0);
