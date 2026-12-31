// node ref.mjs <dist> <plik.png>: kadr ?reference z długim limitem (maszyna jest obciążona)
import { createRequire } from "node:module"; import { execSync } from "node:child_process"; import { writeFileSync, mkdirSync } from "node:fs"; import { dirname } from "node:path";
import { serwer } from "../pm/lib.mjs";
const { chromium } = createRequire(join0())("playwright"); function join0() { return execSync("npm root -g").toString().trim() + "/x.js"; }
const [dist, out] = process.argv.slice(2), s = await serwer(dist);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto(s.url + "?reference");
  await p.waitForFunction(() => window.__seki?.still, null, { timeout: 500000 });
  const png = await p.evaluate(() => window.__seki.capture());
  mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, Buffer.from(png.slice(png.indexOf(",") + 1), "base64")); console.log("ok", out);
} finally { await b.close(); s.stop(); }
