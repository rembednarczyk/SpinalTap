import { type StrikeKind, type StrikeTrackPoint, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { deriveRandom } from "../src/rng/derive-random";
import type { SimContext } from "../src/world/context";
import { sinkHeightAt } from "../src/world/drive-surface";
import { solidIndexOf } from "../src/world/solid-index";
import { colliderTop, overCollider } from "../src/world/solids";
import { strikeWorld } from "../src/world/vehicle/strike";
import { frontOf } from "../src/world/vehicle/strike-front";
import { LYING, type StrikePlan, type StrikeWorld, planStrike } from "../src/world/vehicle/strike-track";
import { teleportPlayer } from "./helpers";

/*
 * A body thrown down into the ground does not land on the ground's crown over it (G-1213). Down the stairs from
 * Alchemia's square to the corridor at P-1's level (a vault under the square, ADR-0071 stage 4) it flies on through
 * the door at the stairs' foot onto the corridor's floor, not up onto the square 4.5 m over it; into a pit with
 * sheer sides and no solid down them it meets the far side as a wall, not landing on its crown. Under the street the
 * vault's floor is the earth under its rooms: over a doorway's sill too thin for a foot the body lies on the sill, not in it.
 */

const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

/** How far the centre rises after the flight's top over half a metre a metre of its way (a metre at least): a jump. */
const jump = (plan: StrikePlan): number => {
  const after = plan.track.filter((p) => p.t >= plan.launchT);
  let top = 0;
  for (let i = 0; i < after.length && after[i]!.t <= plan.landT; i++) if (after[i]!.at.y > after[top]!.at.y) top = i;
  const down: readonly StrikeTrackPoint[] = after.slice(top);
  let worst = 0;
  for (let i = 0; i < down.length; i++) {
    let way = 0;
    for (let j = i + 1; j < down.length; j++) {
      way += Math.hypot(down[j]!.at.x - down[j - 1]!.at.x, down[j]!.at.z - down[j - 1]!.at.z);
      worst = Math.max(worst, down[j]!.at.y - down[i]!.at.y - 0.5 * Math.max(1, way));
    }
  }
  return worst;
};

const throwFrom = (world: StrikeWorld, at: { x: number; y: number; z: number }, dx: number, dz: number, kind: StrikeKind, kmh: number, seed: number): StrikePlan => {
  const speed = kmh / 3.6;
  const rng = deriveRandom(seed, "g1197s");
  return planStrike({ kind, speed, at, push: { x: dx, z: dz }, carVel: { x: dx * speed, z: dz * speed }, out: { x: dz, z: -dx }, front: frontOf("sedan"), carMass: vehicleSpec("sedan").mass, draw: () => rng.next() }, world);
};
const say = (plans: StrikePlan[]): string => plans.map((p) => `${p.rest.at.x.toFixed(2)},${p.rest.at.y.toFixed(2)},${p.rest.at.z.toFixed(2)} jump ${jump(p).toFixed(2)}`).join("; ");

describe("a body thrown down the stairs to the corridor at Alchemia's P-1 level (G-1213)", () => {
  const sim = Simulation.create({ seed: 1, crowd: "off", traffic: "off" });
  teleportPlayer(sim, ground(414, 10));
  sim.step();
  const world = strikeWorld({ streamer: sim.streamer, world: sim.world } as unknown as SimContext);
  const index = solidIndexOf(sim.world);
  const inside = (p: { x: number; y: number; z: number }): number =>
    index.collidersNear(p.x, p.z, p.x, p.z).filter((c) => overCollider(c, p.x, p.z, -0.05) && c.box.min.y < p.y + 0.3 && colliderTop(c, p.x, p.z) > p.y - LYING + 0.1).length;
  /** From the square at (424, 10) north-east, into the stairwell's door: the stairs run north down to the corridor's door at z 22.6. */
  const plans = (kind: StrikeKind, kmh: number): StrikePlan[] =>
    [4, 5, 6].map((seed) => throwFrom(world, { x: 424, y: sinkHeightAt(sim.streamer.ground, 424, 10, Infinity), z: 10 }, Math.SQRT1_2, Math.SQRT1_2, kind, kmh, seed));

  it("lands down at the corridor's level, not on the square over it, without a jump (median of seeds 4..6)", () => {
    for (const [kind, kmh] of [
      ["wrap", 40],
      ["wrap", 50],
      ["somersault", 60],
    ] as const) {
      const ps = plans(kind, kmh);
      const why = `${kind} ${kmh} km/h: ${say(ps)}`;
      expect(median(ps.map(jump)), why).toBeLessThanOrEqual(1e-6);
      // The square over the corridor is at -1.6, the stairs' foot at -6.2, the corridor's floor at -6.4.
      expect(median(ps.map((p) => p.rest.at.y - LYING)), why).toBeLessThan(-5);
      expect(median(ps.map((p) => inside(p.rest.at))), why).toBe(0);
    }
  });

  it("flies on through the door at the stairs' foot and lies on the corridor's floor (median of seeds 4..6)", () => {
    const ps = plans("forward", 50);
    const why = `forward 50 km/h: ${say(ps)}`;
    expect(median(ps.map((p) => p.rest.at.z)), why).toBeGreaterThan(22.6);
    expect(median(ps.map((p) => p.rest.at.y - LYING)), why).toBeCloseTo(-6.4, 1);
  });

  it("at the mouth of P-1's covered ramp lies on the ramp under the square, and flies on down it unstopped (median of seeds)", () => {
    const north = (z: number, kind: StrikeKind, kmh: number, seeds: number[]): StrikePlan[] =>
      seeds.map((seed) => throwFrom(world, { x: 414, y: sinkHeightAt(sim.streamer.ground, 414, z, Infinity), z }, 0, 1, kind, kmh, seed));
    // Up into the cover's edge from its mouth (z 11.3): the square over it is at -1.5, the ramp under it at -4.3.
    for (const kind of ["roof", "somersault"] as const) {
      const ps = north(10, kind, 70, [113, 114, 115]);
      expect(median(ps.map((p) => p.rest.at.y - LYING)), `${kind} 70 km/h: ${say(ps)}`).toBeLessThan(-3.5);
    }
    // From up the ramp at 100 km/h, in under the cover with its crown a hair under the cover's underside: down to P-1's floor.
    const ps = north(-5, "forward", 100, [115, 116, 117]);
    expect(median(ps.map((p) => p.rest.at.z)), `forward 100 km/h: ${say(ps)}`).toBeGreaterThan(20);
  });
});

describe("a body carried by the car into P-1's walls at Alchemia (G-1220, G-1217)", () => {
  const sim = Simulation.create({ seed: 1, crowd: "off", traffic: "off" });
  teleportPlayer(sim, ground(414, 10));
  sim.step();
  const world = strikeWorld({ streamer: sim.streamer, world: sim.world } as unknown as SimContext);
  const index = solidIndexOf(sim.world);
  const inside = (p: { x: number; y: number; z: number }): number =>
    index.collidersNear(p.x, p.z, p.x, p.z).filter((c) => overCollider(c, p.x, p.z, -0.05) && c.box.min.y < p.y + 0.3 && colliderTop(c, p.x, p.z) > p.y - LYING + 0.1).length;
  const from = (x: number, z: number, dx: number, dz: number, kind: StrikeKind, kmh: number): StrikePlan[] =>
    [1, 2, 3].map((seed) => throwFrom(world, { x, y: sinkHeightAt(sim.streamer.ground, x, z, Infinity), z }, dx, dz, kind, kmh, seed));

  it("east past a pillar 5 cm off the east wall stays on P-1's floor this side of it (median of seeds 1..3)", () => {
    // The wall's west face is at x 435.6, the pillar before it at 435.05..435.55; past it the ground at -3.6.
    for (const [kind, kmh] of [
      ["wrap", 30],
      ["roof", 40],
    ] as const) {
      const ps = from(434, 40, 1, 0, kind, kmh);
      const why = `${kind} ${kmh} km/h: ${say(ps)}`;
      expect(median(ps.map((p) => p.rest.at.x)), why).toBeLessThan(435.6);
      expect(median(ps.map((p) => p.rest.at.y - LYING)), why).toBeLessThan(-6);
      expect(median(ps.map((p) => inside(p.rest.at))), why).toBe(0);
    }
  });

  it("south-west into the corner of the west wall, a cross wall and a pillar rests clear of them (median of seeds 1..3)", () => {
    // The west wall's east face is at x 400.4, the cross wall at z 44.0..44.4, the pillar at x 400.45..400.95 from z 44.5.
    for (const [kind, kmh] of [
      ["somersault", 50],
      ["roof", 40],
    ] as const) {
      const ps = from(401.5, 45, -Math.SQRT1_2, -Math.SQRT1_2, kind, kmh);
      const why = `${kind} ${kmh} km/h: ${say(ps)}`;
      expect(median(ps.map((p) => p.rest.at.x)), why).toBeGreaterThan(400.4);
      expect(median(ps.map((p) => inside(p.rest.at))), why).toBe(0);
    }
  });
});

describe("a body thrown down the stairs of Shinsekai A's metro pavilion (G-1213)", () => {
  const sim = Simulation.create({ seed: 1, crowd: "off", traffic: "off" });
  teleportPlayer(sim, ground(74, 16.9));
  sim.step();
  const world = strikeWorld({ streamer: sim.streamer, world: sim.world } as unknown as SimContext);

  it("slides over the doorway's sill onto the stairs, not into the earth under the platform (median of seeds 201..203)", () => {
    // West into the pavilion, down its stairs to the landing at -3.19 and through the doorway (a sill 0.25 m wide) to the flight down.
    const [dx, dz] = [Math.cos((9 * Math.PI) / 8), Math.sin((9 * Math.PI) / 8)];
    for (const kind of ["forward", "wrap"] as const) {
      const ps = [201, 202, 203].map((seed) => throwFrom(world, { x: 81.8, y: sinkHeightAt(sim.streamer.ground, 81.8, 19.1, Infinity), z: 19.1 }, dx, dz, kind, 40, seed));
      // The platform at the flight's foot is at -8.49, the vault's floor under the stairs and the track bed at -10.09.
      expect(median(ps.map((p) => p.rest.at.y - LYING)), `${kind} 40 km/h: ${say(ps)}`).toBeGreaterThan(-8.5);
    }
  });
});

describe("a body thrown into a pit with sheer sides and no solid (G-1213)", () => {
  /** The ground at 0, a pit 4 m deep from x 1 to 8 across the way. */
  const pit: StrikeWorld = { floor: (x) => (x > 1 && x < 8 ? -4 : 0), wall: () => null };

  it("meets its far side as a wall below its crown and lies at its bottom, without a jump (median of seeds 1..3)", () => {
    for (const kind of ["forward", "wrap"] as const) {
      const ps = [1, 2, 3].map((seed) => throwFrom(pit, { x: 0, y: 0, z: 0 }, 1, 0, kind, 40, seed));
      const why = `${kind} 40 km/h: ${say(ps)}`;
      expect(median(ps.map(jump)), why).toBeLessThanOrEqual(1e-6);
      expect(median(ps.map((p) => p.rest.at.y)), why).toBeCloseTo(-4 + LYING, 3);
      expect(median(ps.map((p) => p.wall)), why).toBeGreaterThan(0);
    }
  });
});
