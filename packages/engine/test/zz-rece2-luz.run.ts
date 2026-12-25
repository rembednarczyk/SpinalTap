// @ts-nocheck scratch probe
import { appendFileSync } from "node:fs";
import { it } from "vitest";
import { STAND, fingerStage } from "./finger-measure";
it("luz", async () => {
  const stage = fingerStage(() => 999); let id = 0;
  for (const c of "seki,mei,hina,hana,ume,tetsu,kurosawa".split(",")) {
    stage.views.spawn(++id, c === "seki" ? { kind: "heroine" } : { kind: "npc", preset: "civilian", cast: c, umbrella: false }, STAND); await stage.ready();
    const rig = stage.views.rigOf(id);
    const under = (n) => n === rig.root || (!!n?.parent && under(n.parent));
    const ns = stage.scene.transformNodes.filter((n) => under(n) && /J_Sec/.test(n.name) && !/hair/i.test(n.name));
    appendFileSync(process.env.LOG, `${c} ${ns.map((n) => n.name.replace(/.*J_Sec_/, "") + "<" + n.parent.name.replace(/.*J_(Bip|Sec)_/, "")).join(" ")}\n`);
  }
}, 600000);
