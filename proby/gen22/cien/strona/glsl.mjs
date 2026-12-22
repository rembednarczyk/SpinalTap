// Sklada shader z kopii silnika do pliku JSON (podmiana w dzialajacej stronie bez ponownego startu gry).
import { rolldown } from "/home/user/SpinalTap/node_modules/.pnpm/rolldown@1.2.15/node_modules/rolldown/dist/index.mjs";
import { writeFileSync } from "node:fs";
const C = "/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/cien/";
const b = await rolldown({ input: C + "engine/src/npr/toon-shader.ts", resolve: { alias: { "@seki/core": "/home/user/SpinalTap/packages/core/src/index.ts" } }, logLevel: "silent" });
const { output } = await b.generate({ format: "esm" }); writeFileSync(C + "glsl.mjs.out.mjs", output[0].code);
const m = await import(C + "glsl.mjs.out.mjs"); writeFileSync(C + "glsl.json", JSON.stringify({ vertexSource: m.TOON_VERTEX, fragmentSource: m.TOON_FRAGMENT }));
