import { registerHooks } from "node:module";
registerHooks({ resolve(s, c, n) { try { return n(s, c); } catch (e) { for (const x of [".ts", "/index.ts", ".js"]) { try { return n(s + x, c); } catch {} } throw e; } } });
