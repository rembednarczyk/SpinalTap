import { VEHICLE_SIZE } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { Entity, Simulation } from "../src";
import { comeOn, stepBody } from "../src/systems/police-unit-body";
import type { SimContext } from "../src/world/context";
import { PARKED_INPUT, type PoliceUnit } from "../src/world/police-unit";
import { crewSeats } from "../src/world/police-seats";
import { offWay, poseOn } from "../src/world/police-driver";
import { parkedProp } from "../src/content/parked-cars";
import { driveHeightAt } from "../src/world/drive-surface";
import { propEntity } from "../src/world/factory";
import { called, carOf, ctxOf, hunted, unitOf } from "./police-crew-scene";
import { HALF_L, HALF_W, SEDAN, morningOnGrafa, vehicleOn, way } from "./police-way-scene";

/*
 * A unit's car comes on the board only where the traffic leaves it room (G-1803): called in on a lane it came on in one of the traffic's
 * cars, or just behind one at its siren's pace, and hit it in its first step (Aleja Tysiąclecia, Biernackiego: 2-42 kJ).
 */

const S0 = 190;
const AT = 20;
const PATH = way(S0);
const PARKED = VEHICLE_SIZE.sedan;
/** Bumper to bumper `gap` m from its place to the sedan's middle: ahead of it, or behind with `behind`. */
const ahead = (gap: number): number => AT + HALF_L + SEDAN.l + gap;

const comesOn = (put: (sim: Simulation) => void, speed: number, on = (ctx: SimContext, u: PoliceUnit): void => comeOn(ctx, u, speed), along = AT): number | null => {
  const sim = morningOnGrafa();
  sim.step();
  put(sim);
  const u: PoliceUnit = { unit: 0, id: 3978000, call: { at: { x: 0, y: 0, z: 0 }, kind: "secure", seconds: 60 }, stage: "respond", path: PATH, along, left: 0, stuck: 0, ghost: 0, unseen: 0, aside: 0, blocked: 0, input: PARKED_INPUT, crew: [], seats: crewSeats(), acts: [] };
  on(ctxOf(sim), u);
  const e = sim.world.with("car").entities.find((c) => c.id === u.id);
  if (!e) return null;
  const p = poseOn(PATH, along);
  return e.car.vel.x * p.tx + e.car.vel.z * p.tz;
};
const driving = (e: Entity, v: number): void => void (e.vehicle!.v = v);

describe("a unit's car comes on the board clear of the traffic (G-1803)", () => {
  it("at its speed with nothing near, not in one standing there", () => {
    expect(comesOn(() => {}, 10)).toBeCloseTo(10, 6);
    expect(comesOn((sim) => void vehicleOn(sim, S0, { at: AT + 2 }), 14)).toBeNull();
    expect(comesOn((sim) => void vehicleOn(sim, S0, { at: ahead(-0.2) }), 14)).toBeNull();
  });

  it("nor with one 0.3 m beside its tail; 0.6 m beside it, it does", () => {
    const beside = (room: number): number | null => comesOn((sim) => void vehicleOn(sim, S0, { at: AT - 3, lat: HALF_W + SEDAN.w + room }), 0);
    expect(beside(0.3)).toBeNull();
    expect(beside(0.6)).toBe(0);
  });

  it("near her out of her sight it comes on so too, one with no body yet", () => {
    const steps = (put: (sim: Simulation) => void): boolean => comesOn(put, 14, (ctx, u) => {
      const here = poseOn(PATH, AT);
      const player = { position: { x: here.x - here.tx * 200, y: 0, z: here.z - here.tz * 200 }, yaw: Math.atan2(-here.tx, -here.tz) } as Entity;
      stepBody(ctx, player, u, here, 14, 1 / 60);
    }) !== null;
    expect(steps(() => {})).toBe(true);
    expect(steps((sim) => void vehicleOn(sim, S0, { at: AT + 2 }))).toBe(false);
  });

  it("not short of one parked by the street a little into its way, till past it; beside a row by the kerb it does (G-2150)", () => {
    /** One whose side is `edge` m right of its way, its middle `on` m along from its place; at `v` m/s. */
    const by = (edge: number, on: number, v = 0): number | null =>
      comesOn((sim) => {
        const p = offWay(PATH, AT + on, edge + PARKED.width / 2);
        const at = { x: p.x, y: driveHeightAt(ctxOf(sim).streamer.ground, p.x, p.z), z: p.z };
        sim.world.add(propEntity(990_000, parkedProp({ chunk: "test", ...at, yaw: Math.atan2(p.tx, p.tz), model: "sedan", tint: 0 }, at.y, true), "test"));
      }, v);
    expect([by(1.08, 8), by(1.08, -3), by(0.5, 8)]).toEqual([null, null, null]);
    expect([by(1.4, 8), by(1.08, -8), by(1.08, 14)]).toEqual([0, 0, 0]);
    expect(by(1.08, 14, 10)).toBeNull();
  });

  it("behind one at the speed it can stop at, `STOP_GAP` short of it", () => {
    const at = (gap: number): number | null => comesOn((sim) => void vehicleOn(sim, S0, { at: ahead(gap) }), 14);
    expect(at(1.5)).toBeCloseTo(0, 6);
    expect(at(10.5)!).toBeGreaterThan(7);
    expect(at(10.5)!).toBeLessThan(8.6);
  });

  it("not with one close behind, nor one coming up that would be on it within a second", () => {
    const behind = (gap: number, v: number): number | null => comesOn((sim) => driving(vehicleOn(sim, S0, { at: AT - HALF_L - SEDAN.l - gap }), v), 0);
    expect(behind(1.2, 0)).toBeNull();
    expect(behind(1.9, 0)).toBe(0);
    expect(behind(10, 10)).toBeNull();
    expect(behind(13, 10)).toBe(0);
    // Off within half a second, but by it now.
    expect(behind(0.8, -20)).toBeNull();
  });

  it("nor with one coming up from the side at its middle, clear of its tail, that would be within its room in a second", () => {
    // Heading left across the way at 8 m/s, its nose `room` m short of the way's middle line a second on.
    const side = (room: number): number | null => comesOn((sim) => driving(vehicleOn(sim, S0, { at: AT - 0.2, lat: SEDAN.l + room + 8, yaw: -Math.PI / 2 }), 8), 0);
    expect(side(HALF_W + 0.3)).toBeNull();
    expect(side(HALF_W + 0.5)).toBe(0);
  });

  it("short of Grafa's corner no faster than it brakes down to what it takes it at; slower than that as it comes", () => {
    // The corner is some 39 m on, taken at under 2 m/s: at its siren's pace just short of it it ran 16 m wide of it.
    const at = (along: number, speed: number): number => comesOn(() => {}, speed, undefined, along)!;
    expect(at(30, 16.6)).toBeGreaterThan(4);
    expect(at(30, 16.6)).toBeLessThan(5);
    expect(at(30, 4)).toBeCloseTo(4, 6);
    expect(at(10, 16.6)).toBeGreaterThan(13);
    expect(at(10, 16.6)).toBeLessThan(14.5);
  });

  it("on Tessen's hunt it comes on as ever: at its pace, whatever stands there", () => {
    const hunts = (sim: Simulation): void => {
      hunted(sim, { x: 0, y: 0, z: 0 });
      vehicleOn(sim, S0, { at: AT + 2 });
    };
    expect(comesOn(hunts, 14)).toBeCloseTo(14, 6);
  });

  it("a patrol not on the street yet when it is called comes on so from the call on", () => {
    const first = (standing?: Entity): Entity | undefined => {
      const sim = called(3);
      // As in a loaded game: the patrol's place is its timetable's, its car not on the street.
      for (const e of [...sim.world.with("vehicle")]) sim.world.remove(e);
      if (standing) Object.assign(vehicleOn(sim, S0, { at: AT }), { position: { ...standing.position }, prevPosition: { ...standing.position }, yaw: standing.yaw });
      sim.step();
      expect(unitOf(sim)?.stage).toBe("respond");
      return carOf(sim);
    };
    const car = first()!;
    expect(car).toBeDefined();
    expect(first(car)).toBeUndefined();
  });
});
