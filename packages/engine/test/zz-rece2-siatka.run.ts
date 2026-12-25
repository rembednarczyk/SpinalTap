// @ts-nocheck scratch probe
import { appendFileSync } from "node:fs";
import { it } from "vitest";
import { Quaternion, Vector3 } from "../src/babylon";
import { STAND, fingerStage } from "./finger-measure";
const P = [["h",1,0,0,.007],["h",.85,0,.04,-.008],["h",.6,.05,.03,.01],["h",.5,0,0,.03],["f",.95,0,0,.03],["f",.6,0,0,.034],["f",.25,0,0,.036],["f",0,0,0,.022]];
it("siatka", async () => {
  const stage = fingerStage(() => 999); let id = 0; const g = new Vector3();
  const say = (...a) => appendFileSync(process.env.LOG, a.join(" ") + "\n");
  for (const c of (process.env.CASTS ?? "seki,mei,hina,hana,ume,tetsu,kaito,kurosawa").split(",")) {
    stage.views.spawn(++id, c === "seki" ? { kind: "heroine" } : { kind: "npc", preset: "civilian", cast: c, umbrella: false }, STAND); await stage.ready();
    const r = stage.views.rigOf(id).armsOut.room;
    const need = (phi, e, tuck, gap) => {
      for (let l = -8; l < 40; l += 0.5) {
        const u = Quaternion.RotationAxis(new Vector3(0,0,1), l * Math.PI/180).multiply(Quaternion.RotationAxis(new Vector3(1,0,0), -phi*Math.PI/180));
        const f = u.multiply(Quaternion.RotationAxis(new Vector3(0,0,1), -tuck*Math.PI/180)).multiply(Quaternion.RotationAxis(new Vector3(1,0,0), -e*Math.PI/180));
        const at = (v, q) => new Vector3(...v).applyRotationQuaternion(q);
        let min = 9;
        for (const [of, t, th, pa, thick] of P) {
          const p = at([0,-r.upper,0], u); p.addInPlace(at([0, -(of === "h" ? r.fore + r.hand * t : r.fore * t), 0], f)); p.addInPlace(at([-pa,0,th], f));
          min = Math.min(min, r.distance(r.shoulder + p.x, -p.y, p.z, g) - thick);
        }
        if (min >= gap) return l;
      }
      return 99;
    };
    say(c, "bark", r.shoulder.toFixed(3));
    for (const tuck of [0, 4, 8]) for (const e of [10, 20, 30, 40]) say("  tuck", tuck, "e", e, "phi -10..15:", [-10,-5,0,5,10,15].map((p) => need(p, e, tuck, 0.0)).join(" "));
  }
}, 600000);
