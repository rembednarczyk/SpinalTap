import { type VehicleModel, bodySpec } from "@seki/core";
import type { Entity, Simulation } from "../src";
import { PLAYER_CAR_ID_BASE } from "../src/world/vehicle/saved-cars";
import { makePrism } from "../src/world/prism";
import type { CarState } from "../src/world/vehicle/state";
import { carAt, teleportPlayer } from "./helpers";
import { atTheWheel } from "./strike-helpers";

/*
 * Her on foot by cars with physics on the empty Aleja Tysiąclecia (G-1088, G-1972, G-1085): places in the frame
 * of the first car, `lat` to its right and `fwd` ahead of its middle.
 */

export type Car = Entity & { car: CarState };
/** Her body's radius (m). */
export const R = 0.38;

export interface CarScene {
  readonly sim: Simulation;
  readonly car: Car;
  /** The first car's half width and half length (m). */
  readonly half: { readonly x: number; readonly z: number };
  /** A place in the first car's frame as it stood at the start, on the road. */
  at(lat: number, fwd: number): { x: number; y: number; z: number };
  /** Where a point is in a car's frame. */
  local(p: { x: number; z: number }, of?: Car): { lat: number; fwd: number };
  /** Another car with physics, standing in the first one's frame, turned from it by `turn`. */
  add(lat: number, fwd: number, turn?: number, model?: VehicleModel): Car;
  /** A solid in the first car's frame, its top `height` over the road and its underside `from`. */
  wall(lat: [number, number], fwd: [number, number], over?: Partial<Entity>, height?: number, from?: number): Entity;
  /** Her on foot there, facing the car's heading turned by `turn`. */
  stand(lat: number, fwd: number, turn?: number): void;
}

/** One car standing, she on foot 6 m to its left. */
export const besideCar = (seed = 3, model: VehicleModel = "sedan"): CarScene => {
  const { sim, car } = atTheWheel(seed, model);
  sim.session.driving = null;
  delete sim.player()!.seated;
  delete sim.player()!.carPose;
  const yaw = car.yaw;
  const mid = { ...car.position };
  const [tx, tz] = [Math.sin(yaw), Math.cos(yaw)];
  const at = (lat: number, fwd: number) => ({ x: mid.x + tx * fwd + tz * lat, y: mid.y, z: mid.z + tz * fwd - tx * lat });
  let cars = 0;
  let walls = 0;
  const scene: CarScene = {
    sim,
    car,
    half: bodySpec(model).half,
    at,
    local: (p, of = car) => {
      const [sx, sz] = [Math.sin(of.yaw), Math.cos(of.yaw)];
      const [dx, dz] = [p.x - of.position.x, p.z - of.position.z];
      return { lat: dx * sz - dz * sx, fwd: dx * sx + dz * sz };
    },
    add: (lat, fwd, turn = 0, other = "sedan") => {
      const p = at(lat, fwd);
      const c = carAt(sim, other, p.x, p.z, yaw + turn, p.y + 0.2);
      return sim.world.add({ id: PLAYER_CAR_ID_BASE + ++cars, position: { ...p }, prevPosition: { ...p }, yaw: yaw + turn, prevYaw: yaw + turn, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: other, tint: 0 }, car: c }) as Car;
    },
    wall: (lat, fwd, over = {}, height = 3, from = -0.5) => {
      const points = [at(lat[0], fwd[0]), at(lat[1], fwd[0]), at(lat[1], fwd[1]), at(lat[0], fwd[1])].map((p) => ({ x: p.x, z: p.z }));
      const prism = makePrism(points, mid.y + from, mid.y + height);
      return sim.world.add({ id: 4_990_600 + walls++, position: at((lat[0] + lat[1]) / 2, (fwd[0] + fwd[1]) / 2), prevPosition: { ...mid }, yaw: 0, prevYaw: 0, pitch: 0, view: { kind: "block", size: { x: 1, y: height, z: 1 }, material: "metal" }, solid: prism.box, prisms: [prism], ...over });
    },
    stand: (lat, fwd, turn = 0) => teleportPlayer(sim, at(lat, fwd), yaw + turn),
  };
  scene.stand(-6, 0);
  sim.step();
  return scene;
};
