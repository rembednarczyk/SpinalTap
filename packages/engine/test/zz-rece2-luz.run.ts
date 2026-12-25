// @ts-nocheck scratch probe
import { appendFileSync } from "node:fs";
import { it } from "vitest";
import { STAND, fingerStage } from "./finger-measure";
it("luz", async () => {
  const stage = fingerStage(() => 999); let id = 0;
  for (const c of "seki,mei,hina,hana,ume,tetsu,kurosawa".split(",")) {
    stage.views.spawn(++id, c === "seki" ? { kind: "heroine" } : { kind: "npc", preset: "civilian", cast: c, umbrella: false }, STAND); await stage.ready();
    const rig = stage.views.rigOf(id);
    appendFileSync(process.env.LOG, `${rig.reach.upper.toFixed(3)} ${rig.reach.fore.toFixed(3)} ${rig.root.scaling.y.toFixed(2)} ${c} ${rig.armsOut.room.arm.loose.toFixed(2)} ${globalThis.__luz}\n`);
    if (c === "seki") { const { GARMENT_CATALOG } = await import("@seki/core"); stage.views.setAppearance(id, { weapons: { primary: null, secondary: null, melee: null, active: "secondary" }, garments: { torso: GARMENT_CATALOG.hebi_jacket.look }, implants: [] }); await stage.views.kit.loadouts.dress.settled(); appendFileSync(process.env.LOG, `kurtka ${rig.armsOut.room.arm.loose.toFixed(2)} ${globalThis.__luz}\n`); }
  }
}, 600000);
