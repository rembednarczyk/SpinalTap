import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
const [dist, port] = process.argv.slice(2);
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" };
createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, "http://x").pathname), f = join(dist, p === "/" ? "index.html" : p); if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[extname(f)] ?? "application/octet-stream" }); r.end(readFileSync(f)); }).listen(+port);
