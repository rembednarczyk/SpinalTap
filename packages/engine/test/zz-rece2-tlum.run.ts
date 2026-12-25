// @ts-nocheck
import { appendFileSync } from "node:fs";
import { it } from "vitest";
import { crowdLook } from "../src/renderer/crowd-look";
import { PART, buildPuppet } from "../src/renderer/crowd-puppet";
import { freshPuppet, partMatrices, poseParts, puppetPose, setPuppetActivity, stepPuppet } from "../src/renderer/crowd-pose";
it("x", () => {
  for (const act of ["idle","phone","drink","sweep","talk","smoke","carry_bag","carry_box","watch","sell","browse","terminal","eat","cook","guard","lean","sit","sleep"]) {
    const worst = [Infinity, Infinity]; const wr=[0,0];
    for (let n = 0; n < 40; n++) {
      const t = buildPuppet(crowdLook(n * 7919), false); const parts = partMatrices();
      const verts = (part) => { const m = parts[part]; const at = (v, r) => m[r]*t.positions[v*3]+m[r+1]*t.positions[v*3+1]+m[r+2]*t.positions[v*3+2]+m[r+3]; return [...t.parts].flatMap((p, v) => p === part ? [[at(v,0),at(v,4),at(v,8)]] : []); };
      const s = freshPuppet(); setPuppetActivity(s, act);
      for (let i = 0; i < 260; i++) { stepPuppet(s, 0, 0, 1/30); if (i < 30 || i % 6) continue; poseParts(parts, t.dims, puppetPose(s, 0, t.dims, false), 0,0,0,0);
        const body = [...verts(PART.pelvis), ...verts(PART.torso)]; const lo=[0,1,2].map(k=>Math.min(...body.map(b=>b[k]))), hi=[0,1,2].map(k=>Math.max(...body.map(b=>b[k])));
        for (const [part, k] of [[PART.foreL,0],[PART.foreR,1]]) for (const v of verts(part)) { const d = Math.max(...[0,1,2].map(q=>Math.max(lo[q]-v[q], v[q]-hi[q]))); if (d < worst[k]) worst[k]=d; } } }
    appendFileSync(process.env.LOG, `${act} L ${(worst[0]*1000).toFixed(0)} P ${(worst[1]*1000).toFixed(0)}\n`);
  }
}, 100000);
