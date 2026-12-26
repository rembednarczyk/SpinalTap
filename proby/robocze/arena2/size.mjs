import { readFileSync, readdirSync } from "node:fs"; import { gzipSync } from "node:zlib"; import { join } from "node:path";
const d = process.argv[2]; const A = join(d, "assets"); const files = readdirSync(A).filter((f) => f.endsWith(".js"));
const stat = (f) => [...readFileSync(join(A, f), "utf8").matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)].map((m) => m[1]);
const close = (r) => { const s = new Set(); const go = (f) => { if (!s.has(f)) { s.add(f); stat(f).forEach(go); } }; go(r); return s; };
const boot = /src="\.\/assets\/([^"]+\.js)"/.exec(readFileSync(join(d, "index.html"), "utf8"))[1];
const sz = (s) => { let r = 0, g = 0; for (const f of s) { const b = readFileSync(join(A, f)); r += b.length; g += gzipSync(b).length; } return `${s.size ?? s.length} plikow, ${r} B, gzip ${g} B`; };
console.log("index", boot, sz(close(boot))); 
for (const p of ["main-", "arena-main-", "preview-main-"]) { const f = files.filter((x) => x.startsWith(p)); for (const x of f) { const s = close(x); close(boot).forEach((b) => s.add(b)); console.log(x, sz(s), [...s].join(" ")); } }
console.log("wszystkie js", sz(files));
