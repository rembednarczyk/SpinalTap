// G-2215: the real spec as in CI, with a log of the machine (steal, free memory, busy) every 2 s. ARG1: --grep, ARG2: base64+gzip spec (or ""), ARG3: repeat
import { spawn, execSync } from "node:child_process";
import { cpSync, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { cpus } from "node:os";
const root = process.env.ZDJECIA_LIB.replace(/^file:\/\//, "").replace(/\/tools\/zdjecia\/.*$/, "");
const [grep, spec, repeat = "1"] = process.argv.slice(2);
console.log("cpu", cpus().length, cpus()[0].model, root);
rmSync(`${root}/packages/app/dist`, { recursive: true, force: true });
cpSync(process.env.DIST_PO, `${root}/packages/app/dist`, { recursive: true });
if (spec) writeFileSync(`${root}/e2e/npr-perf.spec.ts`, gunzipSync(Buffer.from(spec, "base64")));
const stat = () => readFileSync("/proc/stat", "utf8").split("\n")[0].trim().split(/\s+/).slice(1).map(Number);
let last = stat(); const t0 = Date.now(); const machine = [];
const timer = setInterval(() => {
  const now = stat(), d = now.map((v, i) => v - last[i]), all = d.reduce((a, b) => a + b, 0) || 1; last = now;
  const m = Object.fromEntries(readFileSync("/proc/meminfo", "utf8").split("\n").map((l) => [l.split(":")[0], parseInt(l.split(":")[1])]));
  const mhz = readFileSync("/proc/cpuinfo", "utf8").match(/cpu MHz\s*: ([\d.]+)/g)?.map((x) => Math.round(Number(x.split(":")[1])));
  machine.push({ t: Math.round((Date.now() - t0) / 1000), at: Date.now(), idle: Math.round(100 * d[3] / all), io: Math.round(100 * d[4] / all), steal: Math.round(100 * d[7] / all), freeMB: Math.round(m.MemAvailable / 1024), swapMB: Math.round((m.SwapTotal - m.SwapFree) / 1024), mhz });
}, 2000);
mkdirSync(process.env.OUT, { recursive: true });
await new Promise((ok) => {
  const p = spawn("pnpm", ["exec", "playwright", "test", "e2e/npr-perf.spec.ts", "--grep", grep, "--repeat-each", repeat, "--output", "/tmp/pw-out"], { cwd: root, env: { ...process.env, CI: "1", E2E_GROUP: "" }, stdio: ["ignore", "pipe", "pipe"] });
  const say = (d) => { for (const l of String(d).split("\n")) if (l.trim()) console.log(Math.round((Date.now() - t0) / 1000), l.slice(0, 300)); };
  p.stdout.on("data", say); p.stderr.on("data", say); p.on("close", ok);
});
clearInterval(timer);
writeFileSync(`${process.env.OUT}/maszyna.json`, JSON.stringify(machine));
console.log("t idle io steal freeMB swapMB mhz");
for (const m of machine.filter((_, i) => i % 5 === 0)) console.log(m.t, m.idle, m.io, m.steal, m.freeMB, m.swapMB, (m.mhz ?? []).join("/"));
process.exit(0);
