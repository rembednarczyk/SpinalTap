import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import { stagger } from "../src/world/stagger";
import { ctxOf } from "./car-pace-scene";

/** Knocked off balance she loses the reload under way (moved out to `world/stagger.ts`, ADR-0136 stage 3). */
describe("a stagger", () => {
  it("cuts a reload short; one of no length leaves it be", () => {
    for (const [duration, left] of [[0.4, 0], [0, 1.2]] as const) {
      const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
      const player = sim.player()!;
      player.combatant!.reloading = 1.2;
      stagger(ctxOf(sim), player, duration, "hit");
      expect(player.combatant!.reloading, `${duration} s`).toBe(left);
      expect(player.melee!.stagger, `${duration} s`).toBe(duration);
    }
  });
});
