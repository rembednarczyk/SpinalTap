import { type DriveInput, SURFACE_LIFT, TESSEN_HOVER, hoverRest, terrainHeightAt } from "@seki/core";
import { describe, expect, it } from "vitest";
import { P1, P1_RAMP, p1DriveFloor } from "../src/content/alchemia/parking";
import { waterSurfaceAt } from "../src/content/lublin/roads";
import { rawHeight } from "../src/content/lublin/sites";
import { W3_BASIN, W3_BASIN_WATER, W3_WATER_Y } from "../src/content/tessen-w3/site";
import { pointAt, trafficLanes } from "../src/content/traffic";
import { WORLD_CHUNKS, WORLD_METRO } from "../src/content/world-map";
import type { SimContext } from "../src/world/context";
import { driveHeightAt, roadHeightAt } from "../src/world/drive-surface";
import { GroundField } from "../src/world/ground";
import { restOf } from "../src/world/vehicle/body";
import { attitude } from "../src/world/vehicle/frame";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";
import type { CarGround } from "../src/world/vehicle/car-ground";
import { worldGround } from "../src/world/vehicle/world-car";
// The net made from the whole city here (ADR-0115 B3c5c2): the game reads `TRAFFIC_ROUTES` from the map tiles.
const TRAFFIC_LANES = trafficLanes();

/*
 * Tessen's patrol car on Lublin's ground (ADR-0116 stage 1): the carriageway's heights the car and the
 * street's traffic drive on (`driveHeightAt`, the paving's lift, the set pieces' floors), the
 * Bystrzyca under it, and what its step asks of that ground against the car's. The ADR's gate: a step
 * of the repulsors costs no more than a step of the wheels in the real city. The questions of the
 * ground are the step's cost there (some 100-170 µs a car's step, 50-70 µs the patrol car's, 4.12),
 * so the test counts them: deterministic, where a time would be the machine's.
 */

const DT = 1 / 60;
/** The city's ground as the streaming makes it: the chunks, their dug ground (the ramp to P-1) and the metro's shafts and vaults. */
const ENTRANCES = WORLD_METRO.flatMap((s) => s.entrances.filter((e) => WORLD_CHUNKS.some((c) => c.id === e.chunk)));
const FIELD = new GroundField(
  WORLD_CHUNKS,
  [...ENTRANCES.map((e) => e.cut), ...WORLD_CHUNKS.flatMap((c) => c.cuts ?? [])],
  [...ENTRANCES.flatMap((e) => e.platform?.vaults ?? []), ...WORLD_CHUNKS.flatMap((c) => c.vaults ?? [])],
);
/** The world's car ground (`worldGround`): the map's carriageway and its water. */
const GROUND = worldGround({ streamer: { ground: FIELD } } as unknown as SimContext);
const POD = hoverRest(TESSEN_HOVER) - TESSEN_HOVER.repulsors.hover;
/** The city's longest lane (Krakowskie Przedmieście, some 535 m). */
const LANE = [...TRAFFIC_LANES].sort((a, b) => b.length - a.length)[0]!;

/** The ground, counting its questions. */
const counted = (): { ground: CarGround; asked: () => number } => {
  let n = 0;
  return {
    ground: {
      heightAt: (x, z, from) => {
        n++;
        return GROUND.heightAt(x, z, from);
      },
      waterAt: (x, z, from) => {
        n++;
        return GROUND.waterAt!(x, z, from);
      },
    },
    asked: () => n,
  };
};

/** The stick toward (x, z): a positive steer turns left, the heading falls. */
const toward = (c: CarState, x: number, z: number): number => {
  let d = Math.atan2(x - c.pos.x, z - c.pos.z) - attitude(c.q).yaw;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  return Math.max(-1, Math.min(1, -2 * d));
};

/** `model` down the lane at some 45 km/h for `steps`: its state, the ground's questions, the most it strayed from its hover (m) and its hardest stop. */
const downTheLane = (model: "sedan" | "tessen-hover", steps: number) => {
  const p0 = pointAt(LANE.points, 0);
  const p1 = pointAt(LANE.points, 10);
  const car = newCar(model, p0.x, driveHeightAt(FIELD, p0.x, p0.z), p0.z, Math.atan2(p1.x - p0.x, p1.z - p0.z));
  const { ground, asked } = counted();
  let s = 0;
  let stray = 0;
  let hard = 0;
  for (let i = 0; i < steps; i++) {
    const v = Math.hypot(car.vel.x, car.vel.z);
    const to = pointAt(LANE.points, s + 12);
    const input: DriveInput = { throttle: v < 12 ? 0.6 : 0, brake: v > 14 ? 0.3 : 0, steer: toward(car, to.x, to.z), handbrake: false };
    driveCar(car, input, ground, DT);
    s += v * DT;
    if (!car.hover || i < 60) continue;
    stray = Math.max(stray, Math.abs(car.pos.y - POD - driveHeightAt(FIELD, car.pos.x, car.pos.z) - TESSEN_HOVER.repulsors.hover));
    hard = Math.max(hard, car.hover.hard);
  }
  return { car, asked: asked() / steps, along: s, stray, hard };
};

describe("the patrol car on Lublin's ground (ADR-0116 stage 1)", () => {
  it("asks the city's ground less a step than the car does, down Krakowskie Przedmieście at its hover", () => {
    const hover = downTheLane("tessen-hover", 600);
    const car = downTheLane("sedan", 600);
    // Four rays of five heights a substep and the water once a step, against the car's rays and normals.
    expect(hover.asked).toBeCloseTo(81, 6);
    expect(car.asked).toBeGreaterThan(140);
    expect(hover.asked).toBeLessThanOrEqual(car.asked);
    expect(hover.along).toBeGreaterThan(90);
    expect(hover.stray).toBeLessThan(0.15);
    expect(hover.hard).toBe(0);
  });

  it("is the same twice, bit for bit, on the city's ground", () => {
    expect(JSON.stringify(downTheLane("tessen-hover", 300).car)).toBe(JSON.stringify(downTheLane("tessen-hover", 300).car));
  });

  it("hovers over the Bystrzyca's surface as drawn (the river laid on the terrain), knowing it is over water, and over the bridge's deck on it", () => {
    // In the river by W-3 (ADR-0082): the floor is the terrain, the water's surface, with the paving's
    // lift of water (3 cm), at W-3's water within 10 cm, not a bed under it.
    const [x, z] = [2460, 436];
    const grid = FIELD.gridAt(x, z)!;
    const floor = driveHeightAt(FIELD, x, z);
    expect(floor).toBeCloseTo(terrainHeightAt(grid, x, z) + 0.03, 6);
    expect(Math.abs(floor - W3_WATER_Y)).toBeLessThan(0.1);
    expect(GROUND.waterAt!(x, z, floor + 1)).toBe(true);
    const car = newCar("tessen-hover", x, floor, z, 0);
    for (let i = 0; i < 120; i++) driveCar(car, { throttle: 0, brake: 0, steer: 0, handbrake: true }, GROUND, DT);
    expect(car.hover!.water).toBe(true);
    expect(Math.abs(car.pos.y - POD - floor - TESSEN_HOVER.repulsors.hover)).toBeLessThan(0.03);
    // On the bridge over it (its deck some 4 m over the water) it is on the deck, not over water.
    const deck = driveHeightAt(FIELD, 2454, 424);
    expect(deck).toBeGreaterThan(floor + 3);
    expect(GROUND.waterAt!(2454, 424, deck + 1)).toBe(false);
  });

  it("drives on a set piece's water block where it is over the ground, knowing it is over water: not on the floor dug under it (G-1141)", () => {
    // Every water block of the world's set pieces (W-3's basin over its floor dug to -31.6 m), on a 1 m grid.
    const blocks = WORLD_CHUNKS.flatMap((c) => c.props).filter((p) => p.view.kind === "water");
    expect(blocks.length).toBeGreaterThan(0);
    let wet = 0;
    for (const p of blocks) {
      const size = p.view.kind === "water" ? p.view.size : { x: 0, z: 0 };
      for (let x = p.center.x - size.x / 2; x <= p.center.x + size.x / 2; x += 1) {
        for (let z = p.center.z - size.z / 2; z <= p.center.z + size.z / 2; z += 1) {
          const ground = roadHeightAt(FIELD, x, z);
          const floor = driveHeightAt(FIELD, x, z);
          // Where the bank stands over the water, the bank; where the ground is under it, its surface.
          expect(floor, `${x},${z}`).toBeCloseTo(Math.max(ground, p.center.y), 6);
          if (ground >= p.center.y) continue;
          expect(GROUND.waterAt!(x, z, floor + 1), `${x},${z}`).toBe(true);
          wet++;
        }
      }
    }
    expect(wet).toBeGreaterThan(1500);
    // The patrol car in the basin's middle hovers over its surface, its pods never under it.
    const car = newCar("tessen-hover", 2550, W3_WATER_Y, 466, 0);
    for (let i = 0; i < 120; i++) driveCar(car, { throttle: 0, brake: 0, steer: 0, handbrake: true }, GROUND, DT);
    expect(car.hover!.water).toBe(true);
    expect(Math.abs(car.pos.y - POD - W3_WATER_Y - TESSEN_HOVER.repulsors.hover)).toBeLessThan(0.03);
  });

  it("lays W-3's basin water over all the ground its dig lowers under the surface, and meets the river level at the mouth (G-1157)", () => {
    const surface = W3_BASIN_WATER.y;
    const terrain = (x: number, z: number): number => terrainHeightAt(FIELD.gridAt(x, z)!, x, z);
    const inBasinWater = (x: number, z: number): boolean =>
      x >= W3_BASIN_WATER.minX && x <= W3_BASIN_WATER.maxX && z >= W3_BASIN_WATER.minZ && z <= W3_BASIN_WATER.maxZ;
    // Round the basin out to 4 m past its edges (inside the map, z < 480): no ground the dig lowered under the surface is left dry.
    let dug = 0;
    for (let x = W3_BASIN.minX - 4; x <= W3_BASIN.maxX + 4; x += 0.5) {
      for (let z = W3_BASIN.minZ; z < 480; z += 0.5) {
        const t = terrain(x, z);
        if (t >= surface - 0.05 || t >= rawHeight(x, z) - 0.05) continue;
        dug++;
        expect(driveHeightAt(FIELD, x, z), `${x},${z}`).toBeCloseTo(surface, 6);
      }
    }
    expect(dug).toBeGreaterThan(9000);
    // The mouth: the water drawn (the river laid on the terrain, the basin's surface over it) and the floor driven on
    // never under the basin's surface, so neither steps down off its edge.
    for (let x = 2506; x <= 2508.5; x += 0.25) {
      for (let z = 468; z < 480; z += 0.25) {
        const river = waterSurfaceAt(x, z) ? terrain(x, z) + SURFACE_LIFT.water : -Infinity;
        const drawn = Math.max(river, inBasinWater(x, z) ? surface : -Infinity);
        expect(drawn, `drawn ${x},${z}`).toBeGreaterThanOrEqual(surface - 0.05);
        expect(driveHeightAt(FIELD, x, z), `driven ${x},${z}`).toBeGreaterThanOrEqual(surface - 0.05);
      }
    }
  });

  // One test per start and throttle (13.12): the nine runs in one test took 12.6-20 s in CI against its 20 s limit.
  it.each([466, 468, 470].flatMap((z0) => [0.6, 0.8, 1].map((throttle) => [z0, throttle] as const)))(
    "on wheels, driven out of W-3's basin from z %d on throttle %d into its north bank (1.7 m over 1.5 m), stops at it or climbs it, never under the map (G-1158)",
    (z0, throttle) => {
      const rest = restOf("sedan");
      const car = newCar("sedan", 2550, W3_WATER_Y, z0, 0);
      let sunk = -Infinity;
      for (let i = 0; i < 300; i++) {
        driveCar(car, { throttle, brake: 0, steer: 0, handbrake: false }, GROUND, DT);
        sunk = Math.max(sunk, driveHeightAt(FIELD, car.pos.x, car.pos.z, car.pos.y) - (car.pos.y - rest));
      }
      // The floor under its centre within a kerb's step of the ground: at the bank's foot or up it.
      expect(sunk).toBeLessThan(0.3);
      expect(car.pos.z).toBeGreaterThan(476);
    },
  );

  it("drives down the ramp to Alchemia's P-1 onto its floor, never under the ramp's surface (G-1016's floors)", () => {
    const car = newCar("tessen-hover", 416, driveHeightAt(FIELD, 416, -14), -14, 0);
    let sink = -Infinity;
    for (let i = 0; i < 60 * 12; i++) {
      const v = car.vel.z;
      const stop = car.pos.z >= P1_RAMP.foot - 2;
      driveCar(car, { throttle: stop || v > 6 ? 0 : 0.5, brake: stop && v > 0.5 ? 1 : 0, steer: toward(car, 416, car.pos.z + 10), handbrake: stop && v <= 0.5 }, GROUND, DT);
      const under = p1DriveFloor(car.pos.x, car.pos.z);
      if (under !== null) sink = Math.max(sink, under - (car.pos.y - POD));
    }
    // Its pods never under the ramp's surface; it stands at its hover over P-1's floor.
    expect(sink).toBeLessThan(0);
    expect(car.pos.z).toBeGreaterThan(P1_RAMP.foot - 2);
    expect(Math.abs(car.pos.y - POD - P1.floor - TESSEN_HOVER.repulsors.hover)).toBeLessThan(0.05);
  });
});
