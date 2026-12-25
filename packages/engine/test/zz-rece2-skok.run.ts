// @ts-nocheck
import { appendFileSync } from "node:fs";
import { it } from "vitest";
import { setWeaponDrawn } from "../src/renderer/characters";
import { armScene } from "./arm-scene";
it("x", async () => {
  const s = armScene();
  for (const c of ["seki", "mei"]) for (const forget of [0, 1]) {
    const d = await s.dressed(c); if (c === "seki") setWeaponDrawn(d.rig, false, true); if (forget) s.stage.acts.forget(d.id);
    s.go(d, { activity: "phone" });
    const o = []; for (let i = 0; i < 75; i++) { const w = s.watch(d, i < 5 ? { activity: "phone" } : { speed: 1.4 }, 1, 9); o.push(w.jump.map((v) => Math.round(v * 1000)).join("/") + `(${[d.rig.armL,d.rig.armR].map((a)=>a.rotation.x.toFixed(2)+","+a.rotation.z.toFixed(2))})`); }
    appendFileSync(process.env.LOG, `${c} ${forget} ${o.join(" ")}\n`); s.leave(d);
  }
}, 100000);
