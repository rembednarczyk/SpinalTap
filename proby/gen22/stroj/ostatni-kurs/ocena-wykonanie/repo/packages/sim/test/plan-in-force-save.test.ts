import { describe, expect, it } from "vitest";
import { type SaveSnapshot, type Vec3, hm } from "@seki/core";
import { SCHEDULES, type ScheduleDef, type ScheduleVariant, Simulation, beforeKeeper, shopOpen, stateHash } from "../src";
import { byKey, run, teleportPlayer } from "./helpers";

/**
 * A daily plan waiting to change out of the player's sight goes through a save (ADR-0108 stage 1,
 * v54): loaded beside the player, the character stays where she stood with the talk she had, and
 * the loaded game goes on as the saved one would. Oyaji gets a variant for the test (12 m east of
 * his counter, another talk), the content's own plan untouched after it.
 */

const roundTrip = (s: SaveSnapshot): SaveSnapshot => JSON.parse(JSON.stringify(s)) as SaveSnapshot;
const hash = (sim: Simulation) => stateHash(sim.snapshot(null, "t", ""));
const distance = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.z - b.z);

const withVariant = (body: (stall: Vec3, moved: Vec3) => void) => {
  const def = SCHEDULES.oyaji as ScheduleDef & { variants?: readonly ScheduleVariant[] };
  const stall = def.stops[0].path.at(-1)!;
  const moved = { x: stall.x + 12, y: stall.y, z: stall.z };
  const after = { kind: "dialogue", dialogueId: "v_after", prompt: "prompt.talk", radius: 2 } as const;
  (def as { variants?: readonly ScheduleVariant[] }).variants = [{ when: { all: ["v_moved"] }, plan: { speed: def.speed, stops: [{ label: "moved", at: 0, path: [moved], yaw: 0, interaction: after }] } }];
  try {
    body(stall, moved);
  } finally {
    delete (def as { variants?: readonly ScheduleVariant[] }).variants;
  }
};

/** Noon by Oyaji's counter, the variant's flag up beside him. */
const bySide = (): Simulation => {
  const sim = Simulation.create({ seed: 1 });
  teleportPlayer(sim, beforeKeeper("oyaji", 3));
  sim.step();
  sim.enqueue({ type: "wait", minutes: (hm(12) - Math.floor((sim.clock.seconds % 86400) / 60) + 1440) % 1440 });
  run(sim, 6);
  sim.enqueue({ type: "set-flag", flag: "v_moved" });
  run(sim, 5);
  return sim;
};

describe("a plan waiting to change, through a save (ADR-0108 stage 1)", () => {
  it("keeps waiting in the loaded game: the character stays, and both games go on alike", () => {
    withVariant((stall, moved) => {
      const sim = bySide();
      const saved = roundTrip(sim.snapshot(null, "mid", ""));
      expect(saved.entities.find((e) => e.key === "oyaji")?.plan).toBe(-1);
      const loaded = Simulation.fromSnapshot(saved);
      expect(hash(loaded)).toBe(hash(sim));
      run(sim, 300);
      run(loaded, 300);
      for (const s of [sim, loaded]) {
        const oyaji = byKey(s, "oyaji")!;
        expect(distance(oyaji.position, stall)).toBeLessThan(0.1);
        expect(oyaji.interactable?.dialogueId).toBe("oyaji");
      }
      expect(hash(loaded)).toBe(hash(sim));
      // The shop goes by the plan he keeps while in the world, the flags' plan only without him.
      expect(shopOpen(loaded.domain, "oyaji", loaded.world)).toBe(true);
      expect(shopOpen(loaded.domain, "oyaji")).toBe(false);
      // Away out of sight, both put him at the new place at once.
      for (const s of [sim, loaded]) {
        teleportPlayer(s, { x: stall.x, y: stall.y, z: stall.z - 90 });
        run(s, 1);
        expect(distance(byKey(s, "oyaji")!.position, moved)).toBeLessThan(1e-6);
      }
      expect(hash(loaded)).toBe(hash(sim));
    });
  });
});
