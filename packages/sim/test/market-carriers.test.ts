import { describe, expect, it } from "vitest";
import { World } from "miniplex";
import { hm } from "@seki/core";
import { ACTIVITY_REACH, CARRY_DROP_TIME, CARRY_SPEED_FACTOR, MARKET_CHUNK, MARKET_LEG_SECONDS, SIM_HZ, activityOf, marketStop, passerbyStop } from "../src";
import type { Entity, Simulation } from "../src";
import type { SimContext } from "../src/world/context";
import { walkRoutine } from "../src/systems/ai/passerby-walk";
import { armedSim, teleportPlayer } from "./helpers";

/**
 * ADR-0128 stage 2: Plac Litewski's market by day. A passer-by on a leg with a load walks it laden at
 * `CARRY_SPEED_FACTOR` of its pace, reaches the spot when the pace says (±1 step), holds the load there
 * `CARRY_DROP_TIME` more and stands idle after; the square's porter and shopper do it in the game.
 */

const DAY = 86400;
const clockAt = (hour: number, minute = 0) => ({ seconds: 2 * DAY + hm(hour, minute) * 60 });
const DT = 1 / SIM_HZ;

/** A passer-by of index 0 (pace 1.25 m/s) at the origin, sent 20 m east with a crate. */
const carrier = (): Entity & { velocity: { x: number; y: number; z: number }; passerby: NonNullable<Entity["passerby"]> } =>
  ({
    id: 1,
    position: { x: 0, y: 0, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
    yaw: 0,
    passerby: { chunk: MARKET_CHUNK, index: 0, goal: { x: 20, y: 0, z: 0 }, yaw: 0, activity: "idle", waypoint: null, repath: 0, carry: { activity: "carry_box", drop: CARRY_DROP_TIME } },
  }) as never;

describe("carrying on a leg of the routine (ADR-0128)", () => {
  it("walks laden at its pace, reaches the spot in time ±1 step and is idle CARRY_DROP_TIME after", () => {
    const ctx = { world: new World<Entity>() } as unknown as SimContext;
    const self = carrier();
    const clock = clockAt(10);
    const speed = 1.25 * CARRY_SPEED_FACTOR;
    let arrived = -1;
    let idle = -1;
    for (let step = 1; step <= 40 * SIM_HZ && idle < 0; step++) {
      walkRoutine(ctx, self, DT);
      self.position = { x: self.position.x + self.velocity.x * DT, y: 0, z: self.position.z + self.velocity.z * DT };
      const doing = activityOf(self, clock);
      if (arrived < 0) {
        expect(Math.hypot(self.velocity.x, self.velocity.z)).toBeLessThanOrEqual(speed + 1e-9);
        expect(doing).toBe("carry_box");
        if (Math.hypot(20 - self.position.x, self.position.z) <= ACTIVITY_REACH) arrived = step;
      } else if (doing !== "carry_box") {
        expect(doing).toBe("idle");
        idle = step;
      }
    }
    expect(Math.abs(arrived - ((20 - ACTIVITY_REACH) / speed) * SIM_HZ)).toBeLessThanOrEqual(1);
    expect(Math.abs(idle - arrived - CARRY_DROP_TIME * SIM_HZ)).toBeLessThanOrEqual(1);
    expect(self.passerby.carry).toBeUndefined();
  });

  it("the market is a pure function of the clock: by day a crate there and back empty, a bag; nothing at night or off the square", () => {
    // Six legs of the morning's carrying (from noon the market trades, stage 3).
    const legs = Array.from({ length: 6 }, (_, i) => marketStop(MARKET_CHUNK, 0, { seconds: clockAt(8).seconds + i * MARKET_LEG_SECONDS }));
    expect(legs.map((l) => l?.carry ?? null)).toEqual(expect.arrayContaining(["carry_box", null]));
    expect(new Set(legs.map((l) => l!.spot.at)).size).toBe(2);
    expect([...Array(12)].some((_, i) => marketStop(MARKET_CHUNK, 1, { seconds: clockAt(9).seconds + i * MARKET_LEG_SECONDS })?.carry === "carry_bag")).toBe(true);
    expect(marketStop(MARKET_CHUNK, 0, clockAt(23))).toBeNull();
    expect(marketStop(MARKET_CHUNK, 2, clockAt(10))).toBeNull();
    expect(marketStop("krakowskie-2-0", 0, clockAt(10))).toBeNull();
    expect(passerbyStop(5, MARKET_CHUNK, 0, 2, clockAt(10))).toEqual(marketStop(MARKET_CHUNK, 0, clockAt(10)));
  });
});

const skipTo = (sim: Simulation, minute: number) => {
  const now = Math.floor((sim.clock.seconds % DAY) / 60);
  const minutes = (minute - now + 1440) % 1440;
  if (minutes > 0) sim.enqueue({ type: "wait", minutes });
  sim.step();
};

describe("Plac Litewski's porter and shopper (ADR-0128 stage 2)", () => {
  it("carry by day, walking laden, put the load down at the bench and stand idle", () => {
    const sim = armedSim({ seed: 9 });
    teleportPlayer(sim, { x: 90, y: 0, z: -30 });
    skipTo(sim, hm(10, 0));
    const square = () => [...sim.world].filter((e) => e.passerby && e.chunk === MARKET_CHUNK);
    const seen = new Set<string>();
    let walkedLaden = false;
    let downIdle = false;
    // Two legs of each: everyone has walked one there laden.
    for (let s = 0; s < (2 * MARKET_LEG_SECONDS * SIM_HZ) / 60; s++) {
      sim.step();
      const people = square();
      expect(people.filter((e) => e.activity === "carry_bag" || e.activity === "carry_box").length).toBeLessThanOrEqual(6);
      for (const e of people) {
        if (e.activity) seen.add(e.activity);
        const moving = Math.hypot(e.velocity?.x ?? 0, e.velocity?.z ?? 0) > 0.3;
        if (moving && e.activity === "carry_box") walkedLaden = true;
        const p = e.passerby!;
        const at = Math.hypot(e.position.x - p.goal.x, e.position.z - p.goal.z) <= ACTIVITY_REACH;
        if (at && !p.carry && e.activity === "idle") downIdle = true;
      }
    }
    expect(square().length).toBe(2);
    expect(seen).toContain("carry_box");
    expect(seen).toContain("carry_bag");
    expect(walkedLaden).toBe(true);
    expect(downIdle).toBe(true);
  });
});
