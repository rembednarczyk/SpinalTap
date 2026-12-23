import type { Vec3 } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, SEARCH_SECONDS, SIM_HZ, type Simulation } from "../src";
import { fireShot } from "../src/systems/combat-system";
import { freshDowned } from "../src/world/bodies";
import type { SimContext } from "../src/world/context";
import { dealDamage } from "../src/world/deal-damage";
import { chestOf } from "../src/world/hitscan";
import { isEngaged } from "../src/world/street";
import { besideHer, gangerAt, plac } from "./corpse-scenes";
import { run } from "./helpers";
import { atTheWheel, crimes, press, record, roll, untilStrike } from "./strike-helpers";

/*
 * Hit by someone else than Seki, a ganger looks around where it stands (the user's decision of
 * 22.12, G-1968): it is not after her and is not told where she is. Her own hits provoke it as before.
 */

const TOUGH = 5000;

/** A ganger ahead of the car with its back to it, run into at 35 km/h by her or by a car she is not at the wheel of; she is out of its sight then. */
const runInto = (hers: boolean, change: (g: Entity) => void = () => {}): { sim: Simulation; g: Entity; at: Vec3 } => {
  const { sim, car, ahead } = atTheWheel(5);
  const g = gangerAt(sim, 4100, ahead(9), TOUGH);
  g.yaw = g.prevYaw = car.yaw;
  change(g);
  sim.session.driving = hers ? car.id : null;
  roll(car, 35 / 3.6);
  const hits = record(sim, "VehicleRanOver");
  untilStrike(sim, car, hits);
  expect(g.struck!.run!.fatal).toBe(false);
  return { sim, g, at: hits[0]!.at };
};

describe("another's hit does not set a ganger on her (G-1968)", () => {
  it("struck by a car she does not drive, with her out of its sight, it looks around where it was hit and goes back to its post", () => {
    const { sim, g, at } = runInto(false);
    expect(g.ai).toMatchObject({ alerted: false, lastKnown: at, search: SEARCH_SECONDS });
    expect(isEngaged(g)).toBe(false);
    // Behind a wall for good: out of the range of any sight.
    const her = sim.player()!;
    her.position = { ...her.position, x: her.position.x + 300 };
    let looked = 0;
    for (let i = 0; i < 30 * SIM_HZ && g.ai!.lastKnown; i++) {
      sim.step(press({}));
      expect(g.ai!.alerted).toBe(false);
      if (g.ai!.lastKnown) expect(g.ai!.lastKnown).toEqual(at);
      if (!g.struck && (g.ai!.search ?? 0) > 0) looked++;
    }
    expect(g.struck).toBeUndefined();
    expect(g.ai!.lastKnown).toBeNull();
    // Seconds on its feet, not those it lay.
    expect(looked / SIM_HZ).toBeCloseTo(6, 0);
  });

  it("struck by the car she drives, it is after her", () => {
    const { g } = runInto(true);
    expect(g.ai!.alerted).toBe(true);
    expect(isEngaged(g)).toBe(true);
  });

  it("one already fighting her fights on", () => {
    const fighting = runInto(false, (g) => {
      g.ai!.alerted = true;
      g.ai!.lastKnown = { x: 1, y: 2, z: 3 };
    });
    expect(fighting.g.ai!.alerted).toBe(true);
    expect(fighting.g.ai!.lastKnown).not.toEqual(fighting.at);
  });

  it("a gang mate's bullet: he looks around where he stands; hers provokes him, one knocked out hears of neither", () => {
    const shot = (by: "her" | "mate", out = false) => {
      const sim = plac();
      sim.step();
      const mate = gangerAt(sim, 4101, besideHer(sim, -4, 12), TOUGH);
      const g = gangerAt(sim, 4102, besideHer(sim, 0, 12), TOUGH);
      if (out) {
        sim.world.addComponent(g, "unconscious", true);
        sim.world.addComponent(g, "downed", freshDowned(sim.player()!.position, false));
      }
      const to = chestOf(g);
      // From between them, past the mate, along the street.
      const from = { x: (chestOf(mate).x + to.x) / 2, y: to.y, z: (chestOf(mate).z + to.z) / 2 };
      const d = Math.hypot(to.x - from.x, to.z - from.z);
      const ctx = (sim as unknown as { context(frame: unknown): SimContext }).context(press({}));
      const dealt = record(sim, "DamageDealt");
      // Her bullet from the same place: only whose it is differs.
      const whose: Entity = by === "mate" ? mate : ({ ...mate, id: sim.player()!.id, player: sim.player()!.player, ai: undefined } as unknown as Entity);
      fireShot(ctx, { shooter: whose, origin: from, dir: { x: (to.x - from.x) / d, y: 0, z: (to.z - from.z) / d }, spread: 0, critChance: 0, critMultiplier: 1, damageBonus: 0 }, ctx.rng);
      expect(dealt.map((h) => [h.sourceId, h.targetId])).toEqual([[whose.id, g.id]]);
      return { alerted: g.ai!.alerted, lead: g.ai!.lastKnown ?? null, at: { ...g.position }, search: g.ai!.search ?? 0 };
    };
    const mates = shot("mate");
    expect(mates).toEqual({ alerted: false, lead: mates.at, at: mates.at, search: SEARCH_SECONDS });
    expect(shot("her").alerted).toBe(true);
    expect(shot("mate", true)).toMatchObject({ alerted: false, lead: null, search: 0 });
    expect(shot("her", true).alerted).toBe(false);
  });
});

describe("her hit after another's (G-1968)", () => {
  it("is an assault again: he was not fighting her", () => {
    const { sim, g } = runInto(false);
    run(sim, 1);
    const seen = crimes(sim);
    const ctx = (sim as unknown as { context(frame: unknown): SimContext }).context(press({}));
    dealDamage(ctx, g, { amount: 1, critical: false, by: sim.player()!.id, cause: "shot", style: "pistol", zone: "torso", at: g.position, noteAssault: true, alert: "fight" });
    expect(seen.map((c) => [c.crime, c.victim])).toEqual([["assault", g.id]]);
    expect(g.ai!.alerted).toBe(true);
  });
});
