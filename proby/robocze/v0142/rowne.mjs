// tekst shadera bez SHEET po preprocesorze: baza 1cbcecf65 kontra HEAD
import { writeFileSync } from "node:fs"; import { execFileSync } from "node:child_process";
const [a, b] = process.argv.slice(2);
const NAZ = ["DUSK","PAINTED_INK","FIGURE_NEON","FIGURE_NEON_CROWD","WET_MIRROR","DRESS_FLAGS","VERTEXCOLOR","INSTANCES","ALPHATEST","ALPHABLEND","DETAIL","ENV"];
const M = async (r) => { const s = await import(`${r}/packages/engine/src/npr/toon-shader.ts`), d = await import(`${r}/packages/engine/src/npr/cloth-dent.ts`); return { F: s.TOON_FRAGMENT, V: s.TOON_VERTEX, D: d.dentedFragment(s.TOON_FRAGMENT) }; };
const pre = (t, defs) => { writeFileSync("/tmp/claude-0/s/999399459739/scratchpad/v0142/cien-x.c", t.replace(/#extension.*|#include<.*>|#version.*/g, (m) => "@" + m.slice(1))); return execFileSync("cpp", ["-P", "-undef", "-nostdinc", ...defs.map((d) => "-D" + d), "/tmp/claude-0/s/999399459739/scratchpad/v0142/cien-x.c"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).replace(/\s+/g, " "); };
const R = new Map(); const A = await M(a), B = await M(b); let zle = 0, n = 0;
for (let i = 0; i < 400; i++) { const defs = i === 0 ? [] : i === 1 ? NAZ : NAZ.filter((_, k) => (i * 2654435761 >>> (k + 5)) & 1);
  for (const k of ["F", "V", "D"]) { const x = pre(A[k], defs), y = pre(B[k], defs); n++; const T = (s) => s.match(/[A-Za-z_][\w.]*|[\d.]+|\S/g).join("\n"); if (x !== y) { zle++; writeFileSync("/tmp/claude-0/s/999399459739/scratchpad/v0142/cien-a", T(x)); writeFileSync("/tmp/claude-0/s/999399459739/scratchpad/v0142/cien-b", T(y)); let d = ""; try { execFileSync("diff", ["/tmp/claude-0/s/999399459739/scratchpad/v0142/cien-a", "/tmp/claude-0/s/999399459739/scratchpad/v0142/cien-b"]); } catch (e) { d = String(e.stdout); } for (const h of d.split(/^\d.*$/m)) { const q = h.replace(/\n/g, " ").trim(); if (q) R.set(q, (R.get(q) ?? 0) + 1); } } } }
for (const [q, k] of R) console.log(k, q); console.log("porownan", n, "roznych", zle);
