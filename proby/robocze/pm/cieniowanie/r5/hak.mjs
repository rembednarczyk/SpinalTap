import { registerHooks } from "node:module"; import { existsSync } from "node:fs"; import { fileURLToPath } from "node:url";
const jsx = (s) => s.startsWith("@babylonjs/") && !s.endsWith(".js") ? s + ".js" : s;
registerHooks({ resolve(s, c, n) { if (s.startsWith(".") && s !== "." && c.parentURL && !/\.(m?js|ts|json)$/.test(s)) { const u = new URL(s + ".ts", c.parentURL); if (existsSync(fileURLToPath(u))) return n(u.href, c); const i = new URL(s + "/index.ts", c.parentURL); if (existsSync(fileURLToPath(i))) return n(i.href, c); } return n(jsx(s), c); } });
