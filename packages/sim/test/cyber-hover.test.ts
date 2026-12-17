import { CYBER_HOVER, type DriveInput, EMPTY_INPUT, type InputFrame, hm, hoverIdleRest, hoverRest } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, Simulation, ground } from "../src";
import { TRAFFIC_ROUTES, TRAFFIC_ROWS } from "../src/content/traffic";
import { TAKE_CAR_PROMPT } from "../src/systems/vehicle-system";
import { lanePose, vehiclePlan } from "../src/world/traffic";
import { attitude, toWorld, v3 } from "../src/world/vehicle/frame";
import { HELD } from "../src/world/vehicle/car-act";
import type { CarGround } from "../src/world/vehicle/car-ground";
import { type CarState, forwardSpeed, newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";
import { armedSim, teleportPlayer } from "./helpers";

/**
 * The civilian hovercar (ADR-0116 stage 7a): Karol Miklas's Cyberpunk Hovercar, a three-wheeler on rings, now and then
 * a car of the street's traffic. Its physics the patrol car's on three repulsors: it hovers level over its rings (the
 * lever rule's weights, the nose's ring 0.27 of it), drives, parks on a slope and is taken from the traffic as any car.
 */
const DT = 1 / 60;
const R = CYBER_HOVER.repulsors;
const flat: CarGround = { heightAt: () => 0 };
const slope: CarGround = { heightAt: (_x, z) => 0.15 * z };
const pedal = (over: Partial<DriveInput>): DriveInput => ({ throttle: 0, brake: 0, steer: 0, handbrake: false, ...over });
const run = (car: CarState, input: DriveInput | null, seconds: number, g: CarGround = flat): void => {
  for (let t = 0; t < seconds; t += DT) driveCar(car, input, g, DT);
};
/** Each ring's underside over the ground under it (m). */
const gaps = (car: CarState, g: CarGround = flat): number[] =>
  R.pods.map((p) => {
    const at = toWorld(car.q, v3(p.x, p.y, p.z));
    return car.pos.y + at.y - g.heightAt(car.pos.x + at.x, car.pos.z + at.z);
  });

describe("the civilian hovercar's physics (ADR-0116 stage 7a)", () => {
  it("hovers level over its three rings at its hover, lower with nobody at the stick, and stays put", () => {
    const car = newCar("cyber-hover", 0, 0, 0, 0);
    expect(car.wheels).toEqual([]);
    expect(car.hover?.repulsors).toHaveLength(3);
    run(car, pedal({}), 4);
    for (const g of gaps(car)) expect(g).toBeCloseTo(R.hover, 2);
    const { pitch, roll } = attitude(car.q);
    expect(Math.abs(pitch)).toBeLessThan(0.002);
    expect(Math.abs(roll)).toBeLessThan(0.002);
    expect(Math.hypot(car.pos.x, car.pos.z)).toBeLessThan(0.02);
    const empty = newCar("cyber-hover", 0, 0, 0, 0);
    empty.pos = { ...empty.pos, y: hoverIdleRest(CYBER_HOVER) };
    run(empty, null, 3);
    for (const g of gaps(empty)) expect(g).toBeCloseTo(R.idle, 2);
    expect(hoverRest(CYBER_HOVER) - hoverIdleRest(CYBER_HOVER)).toBeCloseTo(R.hover - R.idle, 6);
  });

  it("drives as the patrol car does, a little slower: 0-100 km/h in 4-7 s, its top 170-220 km/h", () => {
    const car = newCar("cyber-hover", 0, 0, 0, 0);
    run(car, pedal({}), 1);
    let t = 0;
    for (; t < 15 && forwardSpeed(car) * 3.6 < 100; t += DT) driveCar(car, pedal({ throttle: 1 }), flat, DT);
    expect(t).toBeGreaterThan(4);
    expect(t).toBeLessThan(7);
    run(car, pedal({ throttle: 1 }), 60);
    expect(forwardSpeed(car) * 3.6).toBeGreaterThan(170);
    expect(forwardSpeed(car) * 3.6).toBeLessThan(220);
    for (const g of gaps(car)) expect(g).toBeGreaterThan(R.floor);
  });

  it("parks on a slope of 15% under the hold and lets nothing slide", () => {
    const car = newCar("cyber-hover", 0, 0, 0, 0);
    car.pos = { ...car.pos, y: hoverRest(CYBER_HOVER) };
    run(car, HELD, 1, slope);
    const at = { ...car.pos };
    run(car, HELD, 4, slope);
    expect(Math.hypot(car.pos.x - at.x, car.pos.z - at.z)).toBeLessThan(0.05);
  });
});

describe("the civilian hovercar in the traffic (ADR-0116 stage 7a)", () => {
  it("is a rare share of the lanes' sedans and hatchbacks, never of the vans, deliveries, taxis or trolleybuses", () => {
    const counts = new Map<string, number>();
    for (let route = 0; route < TRAFFIC_ROWS.length; route++) {
      if (TRAFFIC_ROWS[route]!.use === "trolley") continue;
      for (let i = 0; i < 12; i++) {
        const m = vehiclePlan(7, route, i).model;
        counts.set(m, (counts.get(m) ?? 0) + 1);
      }
    }
    const all = [...counts.values()].reduce((s, n) => s + n, 0);
    const hovers = counts.get("cyber-hover") ?? 0;
    // Of every car some 55% sedans and hatchbacks, one in 30 of them: some 1.8%.
    expect(hovers / all).toBeGreaterThan(0.008);
    expect(hovers / all).toBeLessThan(0.035);
    expect(counts.get("datsun") ?? 0).toBeGreaterThan(hovers);
  });

  it("is taken from the traffic as any car: she stands in its way, takes it, and it drives on its rings", () => {
    const sim = armedSim({ seed: 3, crowd: "off", traffic: "high" });
    const now = Math.floor((sim.clock.seconds % 86400) / 60);
    sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
    sim.step();
    teleportPlayer(sim, ground(820, 352), 0);
    type Car = Entity & { vehicle: NonNullable<Entity["vehicle"]> };
    let car: Car | undefined;
    for (let i = 0; i < 200 && !car; i++) {
      sim.step();
      car = [...sim.world].filter((e): e is Car => e.vehicle !== undefined && e.vehicle.v > 4 && e.view?.kind === "vehicle" && e.view.model !== "trolleybus").sort((a, b) => a.id - b.id)[0];
    }
    // The car in her way wears the hovercar's body (one in some 55 of the avenue's: the draw stands in for the seed).
    car!.view = { kind: "vehicle", model: "cyber-hover", tint: 0 };
    const pose = lanePose(TRAFFIC_ROUTES[car!.vehicle.route]!, car!.vehicle.s + car!.vehicle.half.l + 6);
    teleportPlayer(sim, { x: pose.x, y: car!.position.y, z: pose.z }, car!.yaw + Math.PI);
    for (let i = 0; i < 300 && sim.session.focusPrompt !== TAKE_CAR_PROMPT; i++) sim.step();
    expect(sim.session.focusPrompt).toBe(TAKE_CAR_PROMPT);
    const press = (over: Partial<InputFrame>): InputFrame => ({ ...EMPTY_INPUT, ...over });
    sim.step(press({ interact: true }));
    for (let i = 0; i < 400 && sim.session.carAct; i++) sim.step();
    const mine = [...sim.world].find((e) => e.id === sim.session.driving)!;
    expect(mine.view).toMatchObject({ kind: "vehicle", model: "cyber-hover" });
    expect(mine.car!.hover?.repulsors).toHaveLength(3);
    const from = { ...mine.position };
    for (let i = 0; i < 120; i++) sim.step(press({ moveZ: 1 }));
    expect(Math.hypot(mine.position.x - from.x, mine.position.z - from.z)).toBeGreaterThan(5);
    expect(mine.car!.wheels).toEqual([]);
  });
});
