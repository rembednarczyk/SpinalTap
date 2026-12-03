import { type Vec3, driverSeat, vehicleSpec } from "@seki/core";
import type { Entity } from "../components";
import { attitude, toWorld, v3 } from "./frame";
import type { CarState } from "./state";

/*
 * Her walk up to the driver's door before the clip of getting in (user's notes of 3.12: she froze
 * at the door through a carjack, and jumped to it from wherever she took the car). As the vehicle
 * entry of the open world games, an entry point by the door the figure goes to before the getting-in
 * animation plays (GTA's "enter vehicle" task: go to the door, then the clip; the smart object's
 * slot of The Sims): she walks round the car's box to the spot where the clip starts, then stands
 * there facing the car while the driver is still pulled out or the window smashed, then the clip.
 * Unlike the games' navigation she walks a path of the box's corners only (she takes a car within
 * 2.4 m of it), and the city's solids do not stop her on the way.
 */

/** Where the clip of getting in stands her at its start (`CAR_ACT.enter.from`), from the clip table: 1.24 m out of the driver's hips to the car's left, 0.15 m back. */
const DOOR_OUT = 1.24;
const DOOR_BACK = 0.155;
/** Where the clip of getting out leaves her standing: 1.23 m out of the driver's hips to the car's left. */
export const EXIT_OUT = 1.23;
/** How far round the car's box she keeps (m) and how fast she walks (m/s, a brisk walk). */
const CLEAR = 0.45;
const WALK = 2.6;

/** A point on the ground in the car's frame (x to its right, z ahead of its middle) in the world. */
const inWorld = (car: CarState, x: number, z: number): { x: number; z: number } => {
  const p = toWorld(car.q, v3(x, 0, z));
  return { x: car.pos.x + p.x, z: car.pos.z + p.z };
};

/** The door's spot in the car's frame. */
const doorLocal = (car: CarState): { x: number; z: number } => {
  const s = driverSeat(vehicleSpec(car.model));
  return { x: s.x - DOOR_OUT, z: s.z - DOOR_BACK };
};

/** Where the clip of getting out leaves her (in the car's frame, from its middle, on the ground), for the step out by the door. */
export const exitSpot = (car: CarState): { x: number; y: number; z: number } => {
  const s = driverSeat(vehicleSpec(car.model));
  return toWorld(car.q, v3(s.x - EXIT_OUT, 0, s.z));
};

/** The way to the door from `from`: the corners of the car's box (kept `CLEAR` off it) she passes, then the door. */
export const approachPath = (car: CarState, from: Vec3): { x: number; z: number }[] => {
  const half = vehicleSpec(car.model).half;
  const yaw = attitude(car.q).yaw;
  const dx = from.x - car.pos.x;
  const dz = from.z - car.pos.z;
  // Her place in the car's frame: x to its right, z ahead.
  const lx = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  const lz = dx * Math.sin(yaw) + dz * Math.cos(yaw);
  const [w, l] = [half.x + CLEAR, half.z + CLEAR];
  const corners: { x: number; z: number }[] = [];
  if (lx > -w) {
    // Ahead or behind the car, or at its right: round its nearer end to the left side.
    const front = lz >= 0;
    if (lx > w - CLEAR) corners.push({ x: w, z: front ? l : -l });
    corners.push({ x: -w, z: front ? l : -l });
  }
  const door = doorLocal(car);
  return [...corners, door].map((p) => inWorld(car, p.x, p.z));
};

/** The way she faces at the door: the car's side (the clip's facing at its start). */
export const doorFacing = (car: CarState): number => attitude(car.q).yaw + Math.PI / 2;

/**
 * Walks her on along `path` by `dt` (the points she reached are dropped): her place, her velocity
 * for the walk's clip and her heading; at the door she stands facing the car. True once she is there.
 */
export const stepApproach = (player: Entity, path: { x: number; z: number }[], car: CarState, dt: number): boolean => {
  let left = WALK * dt;
  let moved = { x: 0, z: 0 };
  while (path.length > 0 && left > 0) {
    const to = path[0]!;
    const dx = to.x - player.position.x;
    const dz = to.z - player.position.z;
    const d = Math.hypot(dx, dz);
    const k = d <= left ? 1 : left / d;
    player.position = { x: player.position.x + dx * k, y: player.position.y, z: player.position.z + dz * k };
    moved = { x: moved.x + dx * k, z: moved.z + dz * k };
    left -= d * k;
    if (k === 1) path.shift();
  }
  const there = path.length === 0;
  const speed = Math.hypot(moved.x, moved.z);
  if (speed > 1e-6) player.yaw = Math.atan2(moved.x, moved.z);
  if (there) player.yaw = doorFacing(car);
  player.velocity = there ? { x: 0, y: 0, z: 0 } : { x: moved.x / dt, y: 0, z: moved.z / dt };
  return there;
};
