// Czytanie źródeł TS gry bez budowania: dopisuje rozszerzenia w importach (tylko odczyt repo).
import { registerHooks } from "node:module"; import { existsSync } from "node:fs"; import { fileURLToPath, pathToFileURL } from "node:url";
registerHooks({ resolve(s, ctx, next) {
  if (s.startsWith(".") && ctx.parentURL?.startsWith("file:")) { const p = fileURLToPath(new URL(s, ctx.parentURL)); for (const q of [p + ".ts", p + ".tsx", p + "/index.ts"]) if (!/\.(ts|mjs|js|json)$/.test(p) && existsSync(q)) return { url: pathToFileURL(q).href, shortCircuit: true }; }
  return next(s, ctx); } });
