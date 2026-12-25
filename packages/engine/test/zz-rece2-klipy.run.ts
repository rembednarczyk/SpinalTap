// @ts-nocheck scratch probe
import { appendFileSync } from "node:fs";
import { it } from "vitest";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { sampleBody } from "../src/renderer/clips/body-sample";
it("klipy", () => {
  for (const n of (process.env.K ?? "idle,idleShift,idleM,idleM3,idleM4,idleM5,idleHurt,idleHurt2,idleHurt3,talkHappy,talkNod,carryBagIdle,carryBagWalk,carryBoxIdle,carryBoxWalk").split(",")) {
    const c = BODY_CLIPS[n]; const o = [0, 1].map(() => ({ y: [9, -9], z: [9, -9], x: [9, -9], b: [999, -999] }));
    for (let i = 0; i < 40; i++) { const a = sampleBody(c, c.cycle * i / 40, true).arms; for (const k of [0, 1]) { const s = k * 9; const L = [1, 1, .8]; const w = [0, 1, 2].map((q) => a[s + q] + a[s + 3 + q] + .8 * a[s + 6 + q]); const b = Math.acos(a[s] * a[s + 3] + a[s + 1] * a[s + 4] + a[s + 2] * a[s + 5]) * 57.3; const put = (r, v) => { r[0] = Math.min(r[0], v); r[1] = Math.max(r[1], v); }; const l = Math.hypot(...w); put(o[k].y, -w[1] / l); put(o[k].z, w[2] * .219); put(o[k].x, w[0] * .219 * (k ? 1 : -1)); put(o[k].b, b); } }
    appendFileSync(process.env.LOG, n.padEnd(14) + c.cycle.toFixed(1) + " " + o.map((q, k) => "LP"[k] + " wisi " + q.y.map((v) => v.toFixed(2)).join("..") + " z " + q.z.map((v) => v.toFixed(2)).join("..") + " x " + q.x.map((v) => v.toFixed(2)).join("..") + " lokiec " + q.b.map((v) => v.toFixed(0)).join("..")).join(" | ") + "\n");
  }
});
