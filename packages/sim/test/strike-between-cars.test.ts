import { EMPTY_INPUT } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, Simulation, gangerEntity } from "../src";
import { ground } from "../src/content/lublin/terrain";
import { teleportPlayer } from "./helpers";
import { tenOClock } from "./police-crew-scene";

/*
 * She stands where a car has stopped by her, her side nearer it than a body is wide (G-2343): the walk round the cars took
 * her place for one in the car, and whoever fights hand to hand stood at its corner 2.5-3.8 m off for good.
 */
const O = { x: 70, z: -50 };
const HALF = { w: 0.95, l: 2.25 };

/** The step of the first blow of one with a baton coming at her from 7 m off, she in the middle of a gap `wide` m, or -1 in 5 s. */
const firstBlow = (wide: number, other: "car" | "wall", from: readonly [number, number] = [0, -7]): number => {
  const sim = Simulation.fromSnapshot({ ...tenOClock(), seed: 1 }, undefined, "off", "off");
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  teleportPlayer(sim, ground(O.x, O.z, 0.05), 0);
  for (let i = 0; i < 30; i++) sim.step(EMPTY_INPUT);
  const car = (side: number): void => {
    const g = ground(O.x + side * (HALF.w + wide / 2), O.z);
    sim.world.add({ id: 9_800_002 + side, position: { ...g }, prevPosition: { ...g }, yaw: 0, vehicle: { v: 0, half: HALF } } as never);
  };
  car(1);
  if (other === "car") car(-1);
  else {
    const { y } = ground(O.x, O.z);
    const x = O.x - wide / 2;
    sim.world.add({ id: 9_800_001, position: { x: x - 0.25, y: y + 1, z: O.z }, solid: { min: { x: x - 0.5, y: y - 1, z: O.z - 3 }, max: { x, y: y + 3, z: O.z + 3 } } } as never);
  }
  const her = sim.player() as Entity;
  const fists = gangerEntity(9_600_001, { key: "brawl", position: ground(O.x + from[0], O.z + from[1], 0.05), yaw: 0 } as never, null, 10_000, her.chunk ?? "", undefined, "hebi_brawler");
  fists.ai!.alerted = true;
  sim.world.add(fists);
  const full = her.health!.current;
  for (let i = 0; i < 5 * 60; i++) {
    sim.step(EMPTY_INPUT);
    if (her.health!.current < full) return i;
  }
  return -1;
};

describe("she in a gap by a car, narrower than a body", () => {
  it.each([["car"], ["wall"]] as const)("is come up to and struck there from any side: 0.7 m between it and a %s", (other) => {
    for (const from of [[0, -7], [6, 1], [-6, -4]] as const) expect(firstBlow(0.7, other, from), `from ${from}`).toBeGreaterThan(0);
  });
});
