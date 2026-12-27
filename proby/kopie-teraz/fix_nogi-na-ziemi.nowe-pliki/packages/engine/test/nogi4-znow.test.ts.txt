// @ts-nocheck
import { appendFileSync } from "node:fs";
import { it } from "vitest";
import { Vector3 } from "../src/babylon";
import { shapeStick } from "../src/input/keymap";
import { figure, joints, shoes } from "./nogi4-rig";
const OUT = process.env.V_OUT!, DT = 1 / 60;
const sh = (x) => shapeStick(0, Math.max(0, x), 0.12).y;
const seq = (n, fn) => Array.from({ length: n }, (_, k) => fn((k + 1) / n));
const up = (n, top) => seq(n, (u) => sh(u) * top), dn = (n, top) => seq(n, (u) => sh(1 - u) * top), full = (top, n = 26) => Array(n).fill(top);
const C = {};
for (const [t, top] of [["s", 5.95], ["b", 3.5]]) for (const a of [4]) for (const gap of [3, 5, 7, 9, 12, 16, 25]) for (const b of [3, 4, 8]) C[`${t} ${a}+${gap}+${b}`] = [top, [...dn(a, top), ...Array(gap).fill(0), ...up(b, top), ...full(top, 10)]];
const WHO = process.env.V_WHO.split(",").map((x) => [x.slice(0, -1), +x.at(-1)]);
it("znow", () => {
  for (const held of process.env.V_HELD!.split(",")) for (const [c, [top, v]] of Object.entries(C)) for (const [w, i] of WHO) for (let ph = 0; ph < 42; ph += 2) {
    const f = figure(w, i, held, 0.2);
    const go = (s) => { f.rig.root.position.z += s * DT; f.frame(s); };
    for (let k = 0; k < 45 + ph; k++) go(top);
    const loc = (p) => { const h = f.rig.root.getWorldMatrix().clone().invert(); return p.map((q) => Vector3.TransformCoordinates(q, h)); };
    let ww = joints(f.rig), wl = loc(ww), ws = shoes(f.rig), head = 0, leg = 0, way = 0, late = 0, lateAt = 0; const slid = [0, 0], S = [];
    v.forEach((s, k) => {
      go(s);
      const n = joints(f.rig), l = loc(n), q = shoes(f.rig), d = l.map((p, j) => Vector3.Distance(p, wl[j]) * 100);
      const go2 = k >= v.lastIndexOf(0) + 1; const lg = Math.max(...d.slice(1, 5), d[11], d[12]); if (go2) { late = Math.max(late, lg); if (late === lg) lateAt = k - v.lastIndexOf(0); } head = Math.max(head, d[0]); leg = Math.max(leg, ...d.slice(1, 5), d[11], d[12]); way += d[11] + d[12];
      for (const e of [0, 1]) if (Math.max(ws[e], q[e]) < 0.003) slid[e] += Vector3.Distance(n[11 + e], ww[11 + e]) * 100;
      if (process.env.V_SHOW === `${held}|${c}|${w}${i}|${ph}`) S.push([k, s.toFixed(2), ...[11, 12].map((j) => `z${(l[j].z * 100).toFixed(0)} y${(l[j].y * 100).toFixed(0)}`), slid.map((x) => x.toFixed(0)).join(" "), d[0].toFixed(1)].join("  "));
      ww = n; wl = l; ws = q;
    });
    if (S.length) appendFileSync(OUT + ".show", S.join("\n") + "\n");
    appendFileSync(OUT, ["start", held, c, w + i, ph, head.toFixed(1), leg.toFixed(1), lateAt, late.toFixed(1), Math.max(...slid).toFixed(1), 0, way.toFixed(0), 0].join("|") + "\n");
    f.rig.root.dispose();
  }
}, 600000);
