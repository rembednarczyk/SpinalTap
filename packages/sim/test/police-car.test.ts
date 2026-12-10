import { EMPTY_INPUT, type InputFrame, POLICE_CAR_TAKEN_COST, type Vec3, pointInPairRingEvenOdd } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, gangerEntity } from "../src";
import { MAP_CHUNKS } from "../src/content/lublin/map-chunks";
import { PARKED_CARS } from "../src/content/parked-cars";
import { trafficLanes } from "../src/content/traffic";
import { driveHeightAt } from "../src/world/drive-surface";
import { solidIndexOf } from "../src/world/solid-index";
import { pushCircleOut } from "../src/world/solids";
import { driveModeOf } from "../src/world/vehicle/drive-mode";
import { POLICE_CAR_ID, POLICE_CAR_PLACE, POLICE_CAR_TAKEN_FLAG, TAKE_POLICE_PROMPT, policeCarOf } from "../src/world/vehicle/police-car";
import { teleportPlayer } from "./helpers";
// The net made from the whole city here (ADR-0115 B3c5c2): the game reads `TRAFFIC_ROUTES` from the map tiles.
const TRAFFIC_LANES = trafficLanes();

/*
 * Tessen's patrol car standing empty on McDonald's car park off Turystyczna (ADR-0116 stage 3), in
 * Lublin: in a bay of the map's car park w1561106061, its whole footprint in the park's outline, clear
 * of the traffic's lanes, the parked cars and every solid, at its idle hover over the ground and
 * asleep; none of her cars till she takes it; gone with its chunk. Taken, it costs her 5 with Tessen; a
 * guard of Tessen who sees it puts Tessen on her at heat 2 at once (`seenBySecurity`), nobody seeing it
 * none. She walks to its door on the ground, not 0.37 m under it where its model's origin sinks with
 * its idle hover.
 */

const press = (over: Partial<InputFrame>): InputFrame => ({ ...EMPTY_INPUT, ...over });
const { x, z, yaw } = POLICE_CAR_PLACE;
/** Beside its driver's door (its left), on the car park. */
const DOOR = { x: x - Math.cos(yaw) * 2.2, z: z + Math.sin(yaw) * 2.2 };
/** McDonald's car park (Turystyczna 1A) as the map has it. */
const PARK = MAP_CHUNKS.flatMap((c) => c.carParks ?? []).find((p) => p.id === "w1561106061")!;
/** The patrol car's footprint's corners at its place (its box's half: 1.12 m across, 2.3 m along). */
const CORNERS = [-1, 1].flatMap((sx) =>
  [-1, 1].map((sz): [number, number] => {
    const [ax, az] = [sx * 1.12, sz * 2.3];
    return [x + ax * Math.cos(yaw) + az * Math.sin(yaw), z - ax * Math.sin(yaw) + az * Math.cos(yaw)];
  }),
);
/** A point of Turystyczna's westbound lane 42 m west-north-west of the bay, the session test's way out to the street. */
const TURYSTYCZNA = { x: 2640, z: 349.2 };

const beside = (): Simulation => {
  const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  teleportPlayer(sim, { x: DOOR.x, y: driveHeightAt(sim.streamer.ground, DOOR.x, DOOR.z) + 0.05, z: DOOR.z }, yaw - Math.PI / 2);
  for (let i = 0; i < 120 && sim.session.focusPrompt !== TAKE_POLICE_PROMPT; i++) sim.step();
  return sim;
};

/** The least distance (m) from (px, pz) to a lane's line of the street's traffic. */
const toLanes = (px: number, pz: number): { d: number; street: string } => {
  let best = { d: Infinity, street: "" };
  for (const lane of TRAFFIC_LANES) {
    for (let i = 1; i < lane.points.length; i++) {
      const [[ax, az], [bx, bz]] = [lane.points[i - 1]!, lane.points[i]!];
      const [dx, dz] = [bx - ax, bz - az];
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
      const d = Math.hypot(ax + dx * t - px, az + dz * t - pz);
      if (d < best.d) best = { d, street: lane.street };
    }
  }
  return best;
};

/** A guard of Tessen 6 m off her, facing her. */
const guard = (sim: Simulation, id: number): void => {
  const p = sim.player()!.position;
  const at: Vec3 = { x: p.x - Math.cos(yaw) * 6, y: p.y, z: p.z + Math.sin(yaw) * 6 };
  sim.world.add(gangerEntity(id, { key: `tessen-${id}`, position: at, yaw: Math.atan2(p.x - at.x, p.z - at.z) }, null, 80, sim.player()!.chunk ?? "", undefined, "tessen_guard"));
};

describe("Tessen's patrol car on McDonald's car park (ADR-0116 stage 3)", () => {
  it("stands in a bay of the map's car park clear of the lanes, the parked cars and the solids, at its idle hover, asleep; none of her cars", () => {
    const ring = Array.from({ length: PARK.outline.length / 2 }, (_, i): [number, number] => [PARK.outline[2 * i]!, PARK.outline[2 * i + 1]!]);
    expect(PARK.kind).toBe("surface");
    for (const [cx, cz] of CORNERS) expect(pointInPairRingEvenOdd(cx, cz, ring)).toBe(true);
    // Off the street: no traffic's lane within 30 m; its way out reaches Turystyczna's westbound lane.
    expect(toLanes(x, z).d).toBeGreaterThan(30);
    expect(toLanes(TURYSTYCZNA.x, TURYSTYCZNA.z)).toMatchObject({ street: "Turystyczna" });
    expect(toLanes(TURYSTYCZNA.x, TURYSTYCZNA.z).d).toBeLessThan(0.5);
    expect(PARKED_CARS.filter((c) => Math.hypot(c.x - x, c.z - z) < 6)).toEqual([]);
    const sim = beside();
    // Nothing solid within half a metre of its footprint (McDonald's wall is 2.3 m before its nose).
    // Circles of 0.5 m over its footprint, every 0.28 m across and 0.46 m along it: no collider pushes one.
    const [xs, zs] = [CORNERS.map((c) => c[0]), CORNERS.map((c) => c[1])];
    const colliders = solidIndexOf(sim.world).collidersNear(Math.min(...xs) - 1, Math.min(...zs) - 1, Math.max(...xs) + 1, Math.max(...zs) + 1);
    expect(colliders.length).toBeGreaterThan(0);
    const pushed: string[] = [];
    for (let a = -4; a <= 4; a++) {
      for (let b = -5; b <= 5; b++) {
        const [ax, az] = [a * 0.28, b * 0.46];
        const [px, pz] = [x + ax * Math.cos(yaw) + az * Math.sin(yaw), z - ax * Math.sin(yaw) + az * Math.cos(yaw)];
        for (const c of colliders) {
          const out = pushCircleOut(c, px, pz, 0.5);
          if (Math.hypot(out.x - px, out.z - pz) > 1e-6) pushed.push(`${a},${b}`);
        }
      }
    }
    expect(pushed).toEqual([]);
    // Level ground under it: within 0.15 m at its corners.
    const heights = CORNERS.map(([cx, cz]) => driveHeightAt(sim.streamer.ground, cx, cz));
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(0.15);
    expect(sim.session.focusPrompt).toBe(TAKE_POLICE_PROMPT);
    const police = policeCarOf(sim.world)!;
    for (let i = 0; i < 300 && !police.car.asleep; i++) sim.step();
    expect(police.car.asleep).toBe(true);
    const road = driveHeightAt(sim.streamer.ground, x, z);
    expect(Math.abs(driveModeOf(police.car).groundUnder(police.car) - road)).toBeLessThan(0.03);
    expect(sim.snapshot(null, "t", "").cars ?? []).toHaveLength(0);
    // Far from it its chunk goes, and the car with it.
    teleportPlayer(sim, { x: 319.6, y: 0, z: -64.86 });
    for (let i = 0; i < 30; i++) sim.step();
    expect(policeCarOf(sim.world)).toBeNull();
    expect(sim.streamer.streamedOut.has(POLICE_CAR_ID)).toBe(true);
  });

  it("taken unseen: -5 with Tessen, no heat; she walks to its door on the ground", () => {
    const sim = beside();
    const tessen = sim.domain.reputation.tessen;
    sim.step(press({ interact: true }));
    expect(sim.domain.reputation.tessen).toBe(tessen + POLICE_CAR_TAKEN_COST);
    expect(POLICE_CAR_TAKEN_COST).toBe(-5);
    expect(sim.domain.flags).toContain(POLICE_CAR_TAKEN_FLAG);
    expect(sim.session.carAct?.kind).toBe("enter");
    const road = driveHeightAt(sim.streamer.ground, DOOR.x, DOOR.z);
    let lowest = Infinity;
    for (let i = 0; i < 600 && sim.session.carAct; i++) {
      sim.step();
      if (sim.player()!.seated === undefined) lowest = Math.min(lowest, sim.player()!.position.y);
    }
    expect(sim.session.carAct).toBeNull();
    expect(road - lowest).toBeLessThan(0.1);
    expect(sim.domain.heat.level).toBe(0);
    // Hers now, at the wheel: in the save, its locator running.
    const cars = sim.snapshot(null, "t", "").cars!;
    expect(cars.map((c) => [c.model, c.driving])).toEqual([["tessen-hover", true]]);
    expect(cars[0]!.locator).toBeGreaterThan(0);
  });

  it("taken before a guard of Tessen: heat 2 at once, Tessen's", () => {
    const sim = beside();
    guard(sim, 4_100);
    sim.step();
    expect(sim.domain.heat.level).toBe(0);
    sim.step(press({ interact: true }));
    expect(sim.domain.heat.level).toBe(2);
    expect(sim.domain.heat.faction).toBe("tessen");
    expect(sim.domain.heat.searching).toBe(false);
  });
});
