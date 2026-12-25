// @ts-nocheck scratch probe
import { appendFileSync } from "node:fs";
import { it } from "vitest";
import { STAND, fingerStage } from "./finger-measure";
it("luz", async () => {
  const stage = fingerStage(() => 999); let id = 0;
  for (const c of "seki,mei,hina,hana,ume,tetsu,kaito,kurosawa,ganger".split(",")) {
    stage.views.spawn(++id, c === "seki" ? { kind: "heroine" } : c === "ganger" ? { kind: "enemy" } : { kind: "npc", preset: "civilian", cast: c, umbrella: false }, STAND); await stage.ready();
    const r = stage.views.rigOf(id).armsOut.room;
    appendFileSync(process.env.LOG, `${c} luz ${r.arm.loose.toFixed(2)} flare ${r.flare.toFixed(2)} grubosci ${r.foreSpots.map((s) => s.thick.toFixed(3))} srednia ${globalThis.__luz?.toFixed(4)}\n`);
  }
}, 600000);
