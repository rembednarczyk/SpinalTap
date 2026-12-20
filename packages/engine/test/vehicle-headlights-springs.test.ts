// @ts-expect-error The engine is typed for the browser; the test reads the kit off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { type Transform, VEHICLE_SIZE, type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { restOf } from "../../sim/src/world/vehicle/body";
import type { CarGround } from "../../sim/src/world/vehicle/car-ground";
import { attitude } from "../../sim/src/world/vehicle/frame";
import { type CarState, forwardSpeed, newCar } from "../../sim/src/world/vehicle/state";
import { driveCar } from "../../sim/src/world/vehicle/step";
import { carTilt, carWheels } from "../../sim/src/world/vehicle/world-car";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { Fleet } from "../src/renderer/vehicle-fleet";
import { type Axles, POOL_WIDTH, VERTS_PER_CAR, headlightBuffers, headlightLight, writeHeadlights } from "../src/renderer/vehicle-headlight-plan";
import { defaultHeadlamps } from "../src/renderer/vehicle-lamps";

/**
 * Her car's headlights on its springs (ADR-0134 stage 1, decision of 19.12, the verifier's probe of round 6): the pool
 * on the plane of its wheels, the beams with its body. On a flat road the pool lies on it however the body dips and
 * rolls (braking, speeding up, a bend at the limit of its grip), the beams dive with the body and never go under it,
 * nor hang over it. Each model of the fleet on its own axles (the verifier of round 7: on the sedan's, the delivery
 * van's pool 0.095 m over the road and its beams 0.063 under it).
 */

const flat: CarGround = { heightAt: () => 0 };
const DT = 1 / 60;
/** The fleet's models on springs (`vehicleSpec`'s, her cars and the ones she takes). */
const SPRUNG: readonly VehicleModel[] = ["sedan", "hatchback", "taxi", "van", "delivery", "datsun"];
type Pedals = { throttle?: number; brake?: number; steer?: number };
const pedal = (p: Pedals) => ({ throttle: 0, brake: 0, steer: 0, handbrake: false, ...p });

/** The car as the simulation hands it to the renderer (`world-car.ts`): on its springs, its wheels' travel. */
const transformOf = (car: CarState): Transform => ({
  position: { x: car.pos.x, y: car.pos.y - restOf(car.model), z: car.pos.z },
  yaw: attitude(car.q).yaw,
  pitch: 0,
  speed: 0,
  tilt: carTilt(car),
  wheels: carWheels(car),
});

/** Its light now, on `axles`: the pool's height over the road over its whole quad, the beams' lowest vertex and the top of the beams' end, the point light's height. */
const lightOf = (car: CarState, axles?: Axles) => {
  const out = headlightBuffers(1);
  const lit = { transform: transformOf(car), lamps: defaultHeadlamps(car.model), width: VEHICLE_SIZE[car.model].width, level: 1, ...(axles ? { axles } : {}) };
  writeHeadlights([lit], { x: 0, y: 2, z: -50 }, out);
  const y = (v: number) => out.positions[v * 3 + 1]!;
  const pool = VERTS_PER_CAR - 12;
  const c = [0, 1, 2, 3].map((i) => y(pool + i));
  let [low, high] = [Infinity, -Infinity];
  for (let iu = 0; iu <= 10; iu++)
    for (let iw = 0; iw <= 10; iw++) {
      const [u, w] = [iu / 10, iw / 10];
      const h = (1 - u) * (1 - w) * c[0]! + u * (1 - w) * c[1]! + u * w * c[2]! + (1 - u) * w * c[3]!;
      [low, high] = [Math.min(low, h), Math.max(high, h)];
    }
  let beam = Infinity;
  for (let v = 0; v < pool; v++) beam = Math.min(beam, y(v));
  // The top of the first beam's end ring (12 sides a ring, 6 rings: its fourth side the top).
  return { low, high, beam, top: y(5 * 12 + 3), light: headlightLight(lit).position.y };
};

/**
 * A car (a sedan) settled on the flat road, then driven `steps` (pedals, seconds) with its light on `axles` (without
 * them, as the renderer, the sedan's): the extremes of its light and its tilt; `hang` the highest of the beams' lowest
 * vertex over a frame.
 */
const drive = (steps: [Pedals, number][], model: VehicleModel = "sedan", axles?: Axles) => {
  const car = newCar(model, 0, 0, 0, 0);
  for (let t = 0; t < 2; t += DT) driveCar(car, { ...pedal({ brake: 1 }), handbrake: true }, flat, DT);
  const rest = lightOf(car, axles);
  const m = { low: Infinity, high: -Infinity, beam: Infinity, hang: -Infinity, dive: 0, light: [Infinity, -Infinity], pitch: 0, roll: 0, speed: 0 };
  for (const [p, s] of steps)
    for (let t = 0; t < s; t += DT) {
      driveCar(car, pedal(p), flat, DT);
      const l = lightOf(car, axles);
      const tilt = carTilt(car);
      [m.low, m.high, m.beam, m.hang] = [Math.min(m.low, l.low), Math.max(m.high, l.high), Math.min(m.beam, l.beam), Math.max(m.hang, l.beam)];
      m.dive = Math.max(m.dive, rest.top - l.top);
      m.light = [Math.min(m.light[0]!, l.light), Math.max(m.light[1]!, l.light)];
      [m.pitch, m.roll, m.speed] = [Math.max(m.pitch, tilt.pitch), Math.max(m.roll, Math.abs(tilt.roll)), Math.max(m.speed, forwardSpeed(car))];
    }
  return m;
};

/**
 * On a flat road in every frame: the pool never under the road, never more than 0.05 m over it (it is laid 0.04 over
 * its wheels' plane); the beams' underside on the wheels' plane (0.02 over it), on the road within a centimetre at
 * their far end and never hanging more than 0.03 m over it (the verifier of round 7: 0.025 at most on every model;
 * a floor kept at the body's, `max(0, …)`, hangs it 0.4 m speeding up).
 */
const onTheRoad = (m: ReturnType<typeof drive>, name: string) => {
  expect(m.low, name).toBeGreaterThanOrEqual(0);
  expect(m.high, name).toBeLessThanOrEqual(0.05);
  expect(m.beam, name).toBeGreaterThanOrEqual(-0.01);
  expect(m.hang, name).toBeLessThanOrEqual(0.03);
};

const kitBytes = (readFileSync as (url: URL) => Uint8Array)(new URL("../../app/public/city/city-kit.glb", import.meta.url));

describe("her car's headlights on its springs (decision of 19.12)", () => {
  it("keeps the pool on a flat road braking from 100 km/h, speeding up and in a bend at the limit; the beams dive with the body", () => {
    const runs: [string, [Pedals, number][], (m: ReturnType<typeof drive>) => void][] = [
      // The verifier's probe: the nose down 0.036, the pool 0.26 m under the road and the beams 0.71 m.
      ["braking hard from 100 km/h", [[{ throttle: 1 }, 4.5], [{ brake: 1 }, 3]], (m) => [expect(m.speed).toBeGreaterThan(26), expect(m.pitch).toBeGreaterThan(0.03), expect(m.dive).toBeGreaterThan(0.3)]],
      ["braking at 0.3 from 100 km/h", [[{ throttle: 1 }, 4.5], [{ brake: 0.3 }, 3]], (m) => expect(m.pitch).toBeGreaterThan(0.01)],
      // The pool 0.23 m over the road.
      ["speeding up", [[{ throttle: 1 }, 3]], (m) => expect(m.speed).toBeGreaterThan(15)],
      // Rolled 0.039: the pool 0.19 m over the road.
      ["a bend at the limit", [[{ throttle: 0.7 }, 4], [{ throttle: 0.4, steer: 1 }, 6]], (m) => expect(m.roll).toBeGreaterThan(0.03)],
    ];
    for (const [name, steps, check] of runs) {
      const m = drive(steps);
      check(m);
      onTheRoad(m, name);
      expect(m.light[0], name).toBeGreaterThan(1);
      expect(m.light[1], name).toBeLessThan(1.2);
    }
  });

  it("gives each car of the fleet on springs its own axles (a street car none) and keeps each model's light on the road on them", () => {
    const scene = new Scene(new NullEngine());
    const city = new CityKit(scene, new ToonMaterials(scene), null, parseCityKit(kitBytes.buffer.slice(kitBytes.byteOffset, kitBytes.byteOffset + kitBytes.byteLength) as ArrayBuffer), { labels: false });
    const fleet = new Fleet({ scene, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "high", closeUps: null }, "vehicles", "driving");
    const wheels = [0, 0, 0, 0].map((lift) => ({ rolled: 0, steer: 0, lift }));
    const at = (i: number): Transform => ({ position: { x: i * 4, y: 0, z: 6 }, yaw: 0, pitch: 0, speed: 0 });
    SPRUNG.forEach((model, i) => fleet.spawn(i + 1, { kind: "vehicle", model, tint: 0 }, { ...at(i), tilt: { pitch: 0, roll: 0 }, wheels }));
    fleet.spawn(99, { kind: "vehicle", model: "van", tint: 0 }, at(-2));
    fleet.update(city, { x: 0, z: 0 });
    const lamps = new Map([...fleet.lamps()].map((l) => [l.id, l]));
    expect(lamps.size).toBe(SPRUNG.length + 1);
    // The street's traffic as before (no springs, ADR-0097 §3): on its body's floor.
    expect(lamps.get(99)!.axles).toBeUndefined();
    SPRUNG.forEach((model, i) => {
      const axles = lamps.get(i + 1)!.axles;
      // Braking hard from top speed, and braking in a bend at the limit: the deepest dive and roll of each, on the axles
      // the fleet gives it (on the sedan's the van's and the hatchback's pool 0.06 over the road, their beams under it).
      onTheRoad(drive([[{ throttle: 1 }, 4.5], [{ brake: 1 }, 4]], model, axles), `${model} braking`);
      onTheRoad(drive([[{ throttle: 0.7 }, 4], [{ throttle: 0.4, steer: 1 }, 5], [{ brake: 1, steer: 1 }, 2]], model, axles), `${model} bend`);
      expect(axles, model).toEqual(vehicleSpec(model));
    });
  });

  it("rolls a street car's pool and beams with its body over to its right, and keeps the point light over a ramp", () => {
    const out = headlightBuffers(1);
    const transform = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0, tilt: { pitch: 0, roll: 0.05 } };
    const sedan = [{ x: -0.6, y: 0.65, z: 2 }, { x: 0.6, y: 0.65, z: 2 }];
    writeHeadlights([{ transform, lamps: sedan, width: 1.82, level: 1 }], { x: 0, y: 2, z: -50 }, out);
    const y = (v: number) => out.positions[v * 3 + 1]!;
    const pool = VERTS_PER_CAR - 12;
    // Over to its right (roll positive): the pool's right edge (its second corner) lower than its left by its width's sine.
    expect(y(pool + 1) - y(pool)).toBeCloseTo(-POOL_WIDTH * Math.sin(0.05), 3);
    // The right lamp's glass ring lower than the left's.
    const ring = (from: number) => Array.from({ length: 12 }, (_, i) => y(from + i)).reduce((a, b) => a + b, 0) / 12;
    expect(ring(72) - ring(0)).toBeCloseTo(-1.2 * Math.sin(0.05), 3);
    // Nose up a 15% ramp: the point light 1.1 m over the ramp ahead, not in it (before: at the car's height plus 1.1).
    const up = Math.atan(0.15);
    const light = headlightLight({ transform: { ...transform, tilt: { pitch: -up, roll: 0 } }, lamps: sedan, width: 1.82, level: 1 }).position;
    expect(light.y - light.z * 0.15).toBeCloseTo(1.1 / Math.cos(up), 2);
  });
});
