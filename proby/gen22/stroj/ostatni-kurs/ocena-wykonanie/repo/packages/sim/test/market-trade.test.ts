import { describe, expect, it } from "vitest";
import { hm } from "@seki/core";
import { ACTIVITY_REACH, AT_STALL, MARKET_CHUNK, MARKET_LEG_SECONDS, SIM_HZ, marketStop } from "../src";
import type { Simulation } from "../src";
import { armedSim, teleportPlayer } from "./helpers";

/**
 * ADR-0128 stage 3: Plac Litewski's trade. Till noon the porter and the shopper carry (stage 2); from
 * noon to the close the porter sells at his stall before bench 2 and the shopper, by turns, looks the
 * goods over its counter before him (`AT_STALL`, stage 4: a metre till the stall stood there), facing him, and
 * carries her shopping from there to bench 3.
 */

const DAY = 86400;
const clockAt = (hour: number, minute = 0) => ({ seconds: 2 * DAY + hm(hour, minute) * 60 });

describe("the market's trade is a pure function of the clock (ADR-0128 stage 3)", () => {
  it("the seller stands at his stall all afternoon; the shopper browses before him and carries away", () => {
    const morning = marketStop(MARKET_CHUNK, 0, clockAt(10));
    for (let m = 0; m < 6 * 60; m += 10) {
      const seller = marketStop(MARKET_CHUNK, 0, clockAt(12, m));
      expect(seller?.activity, `12:00 + ${m} min`).toBe("sell");
      expect(seller?.carry).toBeUndefined();
    }
    const seller = marketStop(MARKET_CHUNK, 0, clockAt(12))!;
    const stops = Array.from({ length: 9 }, (_, i) => marketStop(MARKET_CHUNK, 1, { seconds: clockAt(12, 20).seconds + i * MARKET_LEG_SECONDS })!);
    const browse = stops.find((s) => s.activity === "browse")!;
    const laden = stops.find((s) => s.carry === "carry_bag")!;
    expect(browse.carry).toBeUndefined();
    // Over the stall's counter before the seller, facing him.
    expect(Math.hypot(browse.spot.at.x - seller.spot.at.x, browse.spot.at.z - seller.spot.at.z)).toBeCloseTo(AT_STALL, 5);
    expect(Math.abs(Math.cos(browse.spot.yaw - seller.spot.yaw) + 1)).toBeLessThan(1e-9);
    expect(Math.sin(seller.spot.yaw) * (browse.spot.at.x - seller.spot.at.x) + Math.cos(seller.spot.yaw) * (browse.spot.at.z - seller.spot.at.z)).toBeCloseTo(AT_STALL, 5);
    // From the stall to where the morning's shopper took hers (bench 3), one leg each by turns.
    const morningLaden = Array.from({ length: 4 }, (_, i) => marketStop(MARKET_CHUNK, 1, { seconds: clockAt(8, 30).seconds + i * MARKET_LEG_SECONDS })).find((s) => s?.carry);
    expect(laden.spot.at).toBe(morningLaden!.spot.at);
    expect(stops.every((s, i) => (i % 2 === stops.indexOf(browse) % 2 ? s.activity === "browse" : s.carry === "carry_bag"))).toBe(true);
    // The morning as stage 2 left it; no trade before noon nor after the close.
    expect(morning?.activity).toBe("idle");
    expect(marketStop(MARKET_CHUNK, 0, clockAt(11, 59))?.activity).toBe("idle");
    expect(marketStop(MARKET_CHUNK, 0, clockAt(18))).toBeNull();
  });
});

const skipTo = (sim: Simulation, minute: number) => {
  const now = Math.floor((sim.clock.seconds % DAY) / 60);
  const minutes = (minute - now + 1440) % 1440;
  if (minutes > 0) sim.enqueue({ type: "wait", minutes });
  sim.step();
};

describe("Plac Litewski's seller and shopper (ADR-0128 stage 3)", () => {
  it("in the game: the seller sells at his stall, the shopper browses before him, then walks off with the bag", () => {
    const sim = armedSim({ seed: 9 });
    teleportPlayer(sim, { x: 90, y: 0, z: -30 });
    skipTo(sim, hm(12, 30));
    const square = () => [...sim.world].filter((e) => e.passerby && e.chunk === MARKET_CHUNK);
    let selling = 0;
    let browsing = 0;
    let carried = false;
    let apart = Infinity;
    for (let s = 0; s < (2 * MARKET_LEG_SECONDS * SIM_HZ) / 60; s++) {
      sim.step();
      const people = square();
      const seller = people.find((e) => e.activity === "sell");
      const shopper = people.find((e) => e.activity === "browse");
      if (seller) selling++;
      if (shopper) browsing++;
      if (people.some((e) => e.activity === "carry_bag" && Math.hypot(e.velocity?.x ?? 0, e.velocity?.z ?? 0) > 0.3)) carried = true;
      if (seller && shopper) apart = Math.min(apart, Math.hypot(seller.position.x - shopper.position.x, seller.position.z - shopper.position.z));
      for (const e of people.filter((p) => p.activity === "sell" || p.activity === "browse")) {
        expect(Math.hypot(e.position.x - e.passerby!.goal.x, e.position.z - e.passerby!.goal.z)).toBeLessThanOrEqual(ACTIVITY_REACH);
      }
    }
    const steps = (2 * MARKET_LEG_SECONDS * SIM_HZ) / 60;
    // The seller sells the whole time but a few seconds of walking to the stall at most; the shopper browses some of it.
    expect(selling).toBeGreaterThan(0.9 * steps);
    expect(browsing).toBeGreaterThan(0.2 * steps);
    expect(carried).toBe(true);
    expect(apart).toBeLessThan(AT_STALL + 2 * ACTIVITY_REACH);
  });
});
