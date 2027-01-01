import { EMPTY_INPUT } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, Simulation, gangerEntity } from "../src";
import { ground } from "../src/content/lublin/terrain";
import { pushOut, pushPlayerOut } from "../src/systems/traffic-push";
import type { Vehicle } from "../src/systems/traffic-yield";
import { teleportPlayer } from "./helpers";
import { ctxOf, tenOClock } from "./police-crew-scene";

/*
 * She stands where a car has stopped by her, her side nearer it than a body is wide (G-2343): the walk round the cars took
 * her place for one in the car, and whoever fights hand to hand stood at its corner 2.5-3.8 m off for good. The cars push
 * her and him out of them, as the street's do on their drive: without that he walked through them.
 */
const O = { x: 70, z: -50 };
const HALF = { w: 0.95, l: 2.25 };
type P = readonly [number, number];
const FROM: readonly P[] = [[0, -7], [6, 1], [-6, -4], [3, 7]];

interface Scene {
  /** How wide the gap is she stands in the middle of (m), and of how many cars, in two columns; with one, a wall on its other side. */
  readonly wide: number;
  readonly cars: number;
  /** How far the two by her stand askew of the gap (rad). */
  readonly askew?: number;
  readonly seconds?: number;
}

/** One with a baton comes at her from `from`, 7-8 m off: the step of his first blow (-1: none), how often he turned back, and how far off her he ends (m). */
const comeAt = ({ wide, cars, askew = 0, seconds = 6 }: Scene, from: P) => {
  const sim = Simulation.fromSnapshot({ ...tenOClock(), seed: 1 }, undefined, "off", "off");
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  teleportPlayer(sim, ground(O.x, O.z, 0.05), 0);
  for (let i = 0; i < 30; i++) sim.step(EMPTY_INPUT);
  const row = Array.from({ length: cars }, (_, k): Vehicle => {
    const side = k % 2 ? -1 : 1;
    const g = ground(O.x + side * (HALF.w + wide / 2), O.z + [0, 1, -1][k >> 1]! * 5.5);
    return sim.world.add({ id: 9_800_002 + k, position: { ...g }, prevPosition: { ...g }, yaw: k < 2 ? side * askew : 0, vehicle: { v: 0, half: HALF } } as never) as unknown as Vehicle;
  });
  if (cars === 1) {
    const { y } = ground(O.x, O.z);
    const x = O.x - wide / 2;
    sim.world.add({ id: 9_800_001, position: { x: x - 0.25, y: y + 1, z: O.z }, solid: { min: { x: x - 0.5, y: y - 1, z: O.z - 3 }, max: { x, y: y + 3, z: O.z + 3 } } } as never);
  }
  const her = sim.player() as Entity;
  const foe = gangerEntity(9_600_001, { key: "brawl", position: ground(O.x + from[0], O.z + from[1], 0.05), yaw: 0 } as never, null, 10_000, her.chunk ?? "", undefined, "hebi_brawler");
  foe.ai!.alerted = true;
  sim.world.add(foe);
  const full = her.health!.current;
  const left = () => Math.hypot(foe.position.x - her.position.x, foe.position.z - her.position.z);
  let [turns, was]: [number, P | null] = [0, null];
  for (let i = 0; i < seconds * 60; i++) {
    const { x, z } = foe.position;
    sim.step(EMPTY_INPUT);
    for (const v of row) {
      pushPlayerOut(ctxOf(sim), her, v);
      pushOut(foe, v);
    }
    if (her.health!.current < full) return { blow: i, turns, left: left() };
    const d: P = [foe.position.x - x, foe.position.z - z];
    if (Math.hypot(...d) < 0.01) continue;
    if (was && d[0] * was[0] + d[1] * was[1] < -0.5 * Math.hypot(...d) * Math.hypot(...was)) turns++;
    was = d;
  }
  return { blow: -1, turns, left: left() };
};

describe("she in a gap by a car, narrower than a body", () => {
  it.each([[1], [2], [4], [6]])("is come up to and struck there from any side: 0.7 m and more, cars by it: %i", (cars) => {
    for (const wide of [0.7, 0.82]) for (const from of FROM) {
      const { blow, turns } = comeAt({ wide, cars }, from);
      expect(blow, `${wide} m, from ${from}`).toBeGreaterThan(0);
      expect(turns, `${wide} m, from ${from}`).toBeLessThan(3);
    }
  });

  it.each([[2], [4], [6]])("too narrow for him to get in, is waited for at its mouth, not walked at through the cars: by %i cars", (cars) => {
    for (const wide of [0.5, 0.6, 0.69]) for (const from of FROM) {
      const { left, turns } = comeAt({ wide, cars, seconds: 4 }, from);
      expect(left, `${wide} m, from ${from}`).toBeLessThan(2.9);
      expect(turns, `${wide} m, from ${from}`).toBeLessThan(2);
    }
  });

  it.each([[2], [4], [6]])("is struck once the cars have pushed her along it to him: askew by %i", (cars) => {
    for (const wide of [0.5, 0.6]) for (const from of FROM) {
      const { blow, turns } = comeAt({ wide, cars, askew: 0.03 }, from);
      expect(blow, `${wide} m, from ${from}`).toBeGreaterThan(0);
      expect(turns, `${wide} m, from ${from}`).toBeLessThan(2);
    }
  });
});
