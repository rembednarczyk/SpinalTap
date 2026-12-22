import { vehicleSpec } from "@seki/core";
import { World } from "miniplex";
import { describe, expect, it } from "vitest";
import { deriveRandom } from "../src/rng/derive-random";
import type { Entity } from "../src/world/components";
import type { SimContext } from "../src/world/context";
import { strikeWorld } from "../src/world/vehicle/strike";
import { frontOf } from "../src/world/vehicle/strike-front";
import { planStrike } from "../src/world/vehicle/strike-track";

/*
 * A body flown up under a slab stops with its crown at the slab's underside (G-1205), and the slab is no wall to
 * it there (G-1218): the crown put at the underside, `under - 0.3`, rounds back to a hair over it for some heights,
 * and the slab, read from the crown up, was a wall that pushed the body out sideways to its edge.
 */

const still = { position: { x: 0, y: 0, z: 0 }, prevPosition: { x: 0, y: 0, z: 0 }, yaw: 0, prevYaw: 0, pitch: 0 };
/** Off the map: no paving, no set piece's floor. */
const X = 100_000;
/** The slab's half width across the throw's line: a push out of it is across the line, to its nearest side. */
const HALF = 3;

describe("a slab's underside the body flies up into is no wall (G-1218)", () => {
  it("for every underside on a grid of 0.01 m in [0, 10] the body stops under it and is not pushed aside", () => {
    let roofs = 0;
    const aside: string[] = [];
    for (let i = 0; i <= 1000; i++) {
      const u = i / 100;
      const floor = u - 1.6;
      const world = new World<Entity>();
      world.add({ ...still, id: 1, solid: { min: { x: X - 20, y: u, z: -HALF }, max: { x: X + 20, y: u + 0.3, z: HALF } } });
      const ground = { gridAt: () => null, heightAt: () => floor };
      const sw = strikeWorld({ world, streamer: { ground } } as unknown as SimContext);
      const rng = deriveRandom(1, "g1218");
      const speed = 40 / 3.6;
      const plan = planStrike({ kind: "somersault", speed, at: { x: X, y: floor, z: 0 }, push: { x: 1, z: 0 }, carVel: { x: speed, z: 0 }, out: { x: 0, z: -1 }, front: frontOf("sedan"), carMass: vehicleSpec("sedan").mass, draw: () => rng.next() }, sw);
      if (plan.hits.some((h) => h.part === "wall" && h.dir.y < 0)) roofs++;
      const off = Math.max(...plan.track.map((p) => Math.abs(p.at.z)));
      if (off > 1e-6) aside.push(`${u.toFixed(2)}: ${off.toFixed(2)} m`);
    }
    expect(roofs).toBe(1001);
    expect(aside, aside.join("; ")).toEqual([]);
  });
});
