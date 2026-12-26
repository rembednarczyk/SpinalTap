import { execSync } from "node:child_process";
const { openGame, shoot, cameraNamed, chromium } = await import(process.env.ZDJECIA_LIB);
const v = process.argv[2];
const launch = chromium.launch.bind(chromium);
chromium.launch = (o) => launch({ ...o, ...(v.includes("pelna") ? { channel: "chromium" } : {}), args: [...o.args, ...(v.includes("watki") ? ["--enable-gpu-rasterization", "--ignore-gpu-blocklist"] : [])] });
console.log(v, execSync("lscpu | grep -E 'Model name|^CPU.s.'; lscpu | grep -o 'avx[^ ]*' | sort -u | tr '\\n' ' '; nproc").toString().replace(/\s+/g, " "));
const size = v.includes("male") ? [640, 360] : [1280, 720];
const g = await openGame(process.env.DIST_PO, "weather=rain&look=full,elewacje", 22, size);
console.log("start", g.seconds);
for (const k of ["mega", "mega", "mega", "zdobienia", "zdobienia"]) { const t = Date.now(); await shoot(g.page, cameraNamed(k)); console.log(k, (Date.now() - t) / 1000); }
console.log(execSync("ps -eo pcpu,args --sort=-pcpu | grep -i chrom | grep -v grep | head -4 | awk '{print $1, $2, $3}'").toString());
await g.stop();
