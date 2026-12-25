// @ts-nocheck
import { appendFileSync } from "node:fs";
import { it } from "vitest";
import { Vector3 } from "../src/babylon";
import { STAND, fingerStage } from "./finger-measure";
import { Surface } from "../../../tools/character-preview/src/measure/surface";
it("skala", async () => {
  const stage = fingerStage(() => 999); let id = 0;
  const say = (...a) => appendFileSync(process.env.LOG, a.join(" ") + "\n");
  for (const c of (process.env.CASTS ?? "seki,mei,hina,hana,ume,tetsu,kaito,kurosawa").split(",")) {
    stage.views.spawn(++id, c === "seki" ? { kind: "heroine" } : { kind: "npc", preset: "civilian", cast: c, umbrella: false }, STAND); await stage.ready();
    if (process.env.GRUB) { say(c, ...(globalThis.__grub ?? [])); globalThis.__grub = undefined; continue; } const rig = stage.views.rigOf(id); const r = rig.armsOut.room; const m = stage.views.models.of(rig).model.root;
    say(c, "root", rig.root.scaling.asArray().map((v) => v.toFixed(3)), "model", m.scaling.asArray().map((v) => v.toFixed(3)), "| plik bark", r.shoulder.toFixed(3), "g", r.upper.toFixed(3), "p", r.fore.toFixed(3), "d", r.hand.toFixed(3), "| reach", rig.reach.shoulderL.asArray().map((v) => v.toFixed(3)), rig.reach.shoulderR.asArray().map((v) => v.toFixed(3)), rig.reach.upper.toFixed(3), rig.reach.fore.toFixed(3), rig.reach.palm.asArray().map((v) => v.toFixed(3)), "biodro", rig.hips.toFixed(3));
    if (globalThis.__grub) { say(c, ...globalThis.__grub); globalThis.__grub = undefined; }
    if (!process.env.N) { const h = globalThis.__half; for (let q = 0; q < 46; q += 1) say(String((q - 4) * 2).padStart(4), Array.from({ length: 33 }, (_, i) => String(Math.round(h[q * 33 + i] * 100)).padStart(2)).join(' ')); }
    const g = new Vector3();
    for (const y of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7]) say("  y", y, "bok(z0):", [0, 0.05, 0.1, 0.15, 0.2, 0.25].map((x) => (r.distance(x, y, 0, g) * 1000).toFixed(0)).join(" "), "przod(x0):", [0, 0.05, 0.1, 0.15, 0.2, 0.25].map((z) => (r.distance(0.02, y, z, g) * 1000).toFixed(0)).join(" "), "przod(x.1):", [0, 0.05, 0.1, 0.15, 0.2, 0.25].map((z) => (r.distance(0.1, y, z, g) * 1000).toFixed(0)).join(" "));
  }
}, 600000);
