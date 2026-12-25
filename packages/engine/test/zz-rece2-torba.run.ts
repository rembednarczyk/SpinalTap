// @ts-nocheck
import { appendFileSync } from "node:fs";
import { it } from "vitest";
import { Vector3 } from "../src/babylon";
import { armScene } from "./arm-scene";
it("x", async () => {
  const s = armScene();
  for (const c of ["kaito", "hina"]) { const d = await s.dressed(c); const o = { activity: "carry_bag", speed: 1.3 }; s.go(d, o);
    for (let i = 0; i < 40; i++) { s.go(d, o, 1); const node = s.stage.scene.transformNodes.find((n) => /-bag$/.test(n.name) && !n.isDisposed()); const inv = node.computeWorldMatrix(true).clone().invert(); const P = (n) => { for (let q = [], m = n; m; m = m.parent) q.push(m), m.parent || q.reverse().forEach((z) => z.computeWorldMatrix(true)); return Vector3.TransformCoordinates(n.getAbsolutePosition(), inv).asArray().map((v) => Math.round(v * 1000)).join(","); }; appendFileSync(process.env.LOG, `${c} ${i} out ${(-0+d.rig.armR.rotation.z).toFixed(2)} P ${d.legs[1].map(P).join(" | ")}\n`); } s.leave(d); }
}, 100000);
