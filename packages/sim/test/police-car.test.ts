import { EMPTY_INPUT, type InputFrame, POLICE_CAR_TAKEN_COST, type Vec3 } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, gangerEntity } from "../src";
import { TRAFFIC_LANES } from "../src/content/traffic";
import { driveHeightAt } from "../src/world/drive-surface";
import { driveModeOf } from "../src/world/vehicle/drive-mode";
import { POLICE_CAR_ID, POLICE_CAR_PLACE, POLICE_CAR_TAKEN_FLAG, TAKE_POLICE_PROMPT, policeCarOf } from "../src/world/vehicle/police-car";
import { teleportPlayer } from "./helpers";

/*
 * Tessen's patrol car standing empty on Turystyczna (ADR-0116 stage 3), in Lublin: at the kerb of the
 * carriageway clear of the traffic's lanes, at its idle hover over the road and asleep; none of her
 * cars till she takes it; gone with its chunk. Taken, it costs her 5 with Tessen; a guard of Tessen
 * who sees it puts Tessen on her at heat 2 at once (`seenBySecurity`), nobody seeing it none. She walks
 * to its door on the road, not 0.37 m under it where its model's origin sinks with its idle hover.
 */

const press = (over: Partial<InputFrame>): InputFrame => ({ ...EMPTY_INPUT, ...over });
const { x, z, yaw } = POLICE_CAR_PLACE;
/** Beside its driver's door (its left), on the carriageway. */
const DOOR = { x: x - Math.cos(yaw) * 2.2, z: z + Math.sin(yaw) * 2.2 };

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

describe("Tessen's patrol car on Turystyczna (ADR-0116 stage 3)", () => {
  it("stands on the carriageway clear of the traffic's lanes, at its idle hover over the road, asleep; none of her cars", () => {
    const lane = toLanes(x, z);
    expect(lane.street).toBe("Turystyczna");
    // Its half width (1.12 m), a passing car's (some 0.9 m) and a margin; still on the carriageway, not the pavement.
    expect(lane.d).toBeGreaterThan(2.5);
    expect(lane.d).toBeLessThan(4.5);
    const sim = beside();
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

  it("taken unseen: -5 with Tessen, no heat; she walks to its door on the road", () => {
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
