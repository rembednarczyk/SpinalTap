import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import { bankBetween } from "../src/systems/ai/straight-walk";
import type { GroundField } from "../src/world/ground";
import { teleportPlayer } from "./helpers";

/*
 * A walker on a flight hung off a bridge does not take the deck beside it for a way straight on (G-2309): the deck's
 * edge over the treads is a wall, sheer between two samples of the way. On the steps from Zamkowa's viaduct (OSM
 * w56965515) a passer-by after a goal on the viaduct walked straight at it and stood under the edge for good.
 */

type P = { readonly x: number; readonly z: number };

/** Seconds a passer-by takes from `from` to within 1.2 m of `to`, or null when it does not get there in `seconds`. */
const walk = (from: P, to: P, seconds = 25): number | null => {
  const sim = Simulation.create({ seed: 1, crowd: "off", traffic: "off" });
  teleportPlayer(sim, { x: 739.5, y: 0, z: 156.9 });
  for (let i = 0; i < 5; i++) sim.step();
  const y = (p: P) => sim.streamer.ground.heightAt(p.x, p.z);
  const at = { x: from.x, y: y(from), z: from.z };
  const goal = { x: to.x, y: y(to), z: to.z };
  const e = sim.world.add({
    id: 4600,
    key: "resident-x",
    position: at,
    prevPosition: { ...at },
    yaw: 0,
    prevYaw: 0,
    pitch: 0,
    body: { radius: 0.38, height: 1.8 },
    view: { kind: "npc", preset: "civilian" },
    faction: "civilians",
    velocity: { x: 0, y: 0, z: 0 },
    health: { current: 60, max: 60 },
    civilian: { home: goal },
    passerby: { chunk: sim.player()?.chunk ?? "", index: 99, goal, yaw: 0, activity: "talk", waypoint: null, repath: 0 },
  });
  for (let k = 0; k < seconds * 60; k++) {
    sim.step();
    if (Math.hypot(e.position.x - goal.x, e.position.z - goal.z) < 1.2) return k / 60;
  }
  return null;
};

describe("the edge of a bridge's deck over a flight beside it (G-2309)", () => {
  it("does not stop a passer-by on the way up the steps to Zamkowa's viaduct", () => {
    expect(walk({ x: 726.0, z: 163.8 }, { x: 736.1, z: 159.8 }), "from beside the foot").not.toBeNull();
    expect(walk({ x: 725.0, z: 165.1 }, { x: 737.0, z: 158.4 }), "from the path by the foot").not.toBeNull();
  });

  /** Ground level at 0 up to x = 2.2, `rise` past it; a flight on the samples `flight` tells. Half a metre a sample. */
  const crosses = (rise: number, flight: (x: number, z: number) => boolean): boolean => {
    const ground = { nearFlight: () => true, heightAt: (x: number, z: number) => (x + z > 4.4 ? rise : 0), onFlight: flight, steepAt: () => false, gentle: { at: () => false } } as unknown as GroundField;
    return bankBetween(ground, { x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 4 }, Infinity);
  };

  it("is a wall from more than a step, off a flight as onto one, and no bank where neither side is a flight", () => {
    const below = (x: number, z: number) => x + z < 4.4 && x > 1.8 && z > 1.8;
    const above = (x: number, z: number) => x + z > 4.4;
    expect([crosses(0.46, below), crosses(0.44, below)]).toEqual([true, false]);
    expect([crosses(0.46, above), crosses(0.44, above)]).toEqual([true, false]);
    expect(crosses(2, () => false)).toBe(false);
    // A flight further back on the way, its top on level ground before the rise, is not the one beside the deck.
    expect(crosses(2, (x) => x < 1.5)).toBe(false);
  });
});
