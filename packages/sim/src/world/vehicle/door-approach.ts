import { type Vec3, bodySpec, driverSeat } from "@seki/core";
import { BODY_RADIUS } from "../../content/walker-size";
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
 * Unlike the games' navigation she walks straight to the door when her body passes clear of the
 * car, else round its nearer end by the box's corners only (she takes a car within 2.4 m of it);
 * what stands round the car shuts a way, not bends it (`wayIn`, `beside-car.ts`). The door goes up and sounds once she is there.
 */

/** Where the clip of getting in stands her at its start (`CAR_ACT.enter.from`), from the clip table: 1.24 m out of the driver's hips to the car's left, 0.15 m back. */
const DOOR_OUT = 1.24;
const DOOR_BACK = 0.155;
/** Where the clip of getting out leaves her standing: 1.23 m out of the driver's hips to the car's left. */
export const EXIT_OUT = 1.23;
/** How far round the car's box she keeps at its corners (m), how fast she walks (m/s, a brisk walk) and turns (rad/s). */
const CLEAR = 0.45;
const WALK = 2.6;
const TURN = 9;

type P2 = { x: number; z: number };

/** A point on the ground in the car's frame (x to its right, z ahead of its middle) in the world. */
const inWorld = (car: CarState, x: number, z: number): P2 => {
  const p = toWorld(car.q, v3(x, 0, z));
  return { x: car.pos.x + p.x, z: car.pos.z + p.z };
};

/** The door's spot in the car's frame; `right`, the other seat's door's (mirrored: a patrol car's crew, ADR-0116 stage 5b2). */
const doorLocal = (car: CarState, right = false): P2 => {
  const s = driverSeat(bodySpec(car.model));
  return { x: (s.x - DOOR_OUT) * (right ? -1 : 1), z: s.z - DOOR_BACK };
};

/** Where the clip of getting in starts at the door, in the world on the ground (`right`, the other seat's door). */
export const doorSpot = (car: CarState, right = false): P2 => {
  const d = doorLocal(car, right);
  return inWorld(car, d.x, d.z);
};

/** Where the clip of getting out leaves her (in the car's frame, from its middle, on the ground), for the step out by the door; `right`, by the other seat's. */
export const exitSpot = (car: CarState, right = false): { x: number; y: number; z: number } => {
  const s = driverSeat(bodySpec(car.model));
  return toWorld(car.q, v3((s.x - EXIT_OUT) * (right ? -1 : 1), 0, s.z));
};

/** How far a point is from the car's box of half-sizes (hx, hz) in its frame (0 inside). */
const offBox = (p: P2, hx: number, hz: number): number => Math.hypot(Math.max(0, Math.abs(p.x) - hx), Math.max(0, Math.abs(p.z) - hz));

/**
 * The least of `g` along the segment a -> b: how far a point is from a convex footprint is convex along
 * a straight way, so a ternary search finds it, deterministic.
 */
export const leastAlong = (g: (p: P2) => number, a: P2, b: P2): number => {
  const at = (k: number): number => g({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 40; i++) {
    const [m1, m2] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3];
    if (at(m1) < at(m2)) hi = m2;
    else lo = m1;
  }
  return Math.min(at(0), at(1), at((lo + hi) / 2));
};

/**
 * Does the way a -> b go through the footprint `g`: `leastAlong` down to 0, but told as soon as a point of the
 * way is in it, or none can be: a distance falls by no more than the way there is long. Asked every step at the
 * wheel of a car standing hemmed in (`exitPrompt`, G-2049).
 */
export const goesThrough = (g: (p: P2) => number, a: P2, b: P2): boolean => {
  const at = (k: number): number => g({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });
  const length = Math.hypot(b.x - a.x, b.z - a.z);
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 40; i++) {
    const [m1, m2] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3];
    const [g1, g2] = [at(m1), at(m2)];
    if (g1 === 0 || g2 === 0) return true;
    // Every point left is within two thirds of what is left of the way from either.
    if (Math.max(g1, g2) > ((hi - lo) * length * 2) / 3) return false;
    if (g1 < g2) hi = m2;
    else lo = m1;
  }
  return Math.min(at(0), at(1), at((lo + hi) / 2)) === 0;
};

/**
 * Does the way a -> b come nearer to `g` than `near` (m): `leastAlong` against it, told as `goesThrough` is as soon as a point of
 * the way does, or none can. Asked of every piece of a walk round a queue of cars (G-2344).
 */
export const comesWithin = (g: (p: P2) => number, a: P2, b: P2, near: number): boolean => {
  const at = (k: number): number => g({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });
  const length = Math.hypot(b.x - a.x, b.z - a.z);
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 40; i++) {
    const [m1, m2] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3];
    const [g1, g2] = [at(m1), at(m2)];
    if (Math.min(g1, g2) < near) return true;
    // Every point left is within two thirds of what is left of the way from either; those dropped are no nearer than one asked.
    if (Math.max(g1, g2) - near >= ((hi - lo) * length * 2) / 3) return false;
    if (g1 < g2) hi = m2;
    else lo = m1;
  }
  return Math.min(at(0), at(1), at((lo + hi) / 2)) < near;
};

const length = (pts: readonly P2[]): number => pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - pts[i]!.x, p.z - pts[i]!.z), 0);

/**
 * The way to the door (`right`, the other seat's) from `from`: straight there when her body passes clear
 * of the car's box (a line-of-sight check, as a navigation path is smoothed), else round the nearer end by
 * the box's corners (kept `CLEAR` off it): the left corner, or the right one and the left one when she is
 * at the car's right. She keeps at least her body's radius off the box, or as near as she stands now. The
 * shortest of them every straight piece of which `free` lets by: what stands round the car shuts it
 * (G-1086). Null when there is none.
 */
export const approachPath = (car: CarState, from: Vec3, right: boolean, free: (a: P2, b: P2) => boolean): P2[] | null =>
  waysRound(car, from, doorLocal(car, right)).find((way) => way.every((p, i) => free(i === 0 ? from : way[i - 1]!, p))) ?? null;

/** A point in the world in the car's frame (x to its right, z ahead of its middle). */
const inFrame = (car: CarState, p: P2): P2 => {
  const yaw = attitude(car.q).yaw;
  const [dx, dz] = [p.x - car.pos.x, p.z - car.pos.z];
  return { x: dx * Math.cos(yaw) - dz * Math.sin(yaw), z: dx * Math.sin(yaw) + dz * Math.cos(yaw) };
};

/**
 * The ways from `from` to `to` (in the car's frame) round the car's box, as `approachPath`, the shortest first:
 * straight when clear, else by the corners of one end, one of them or both (to the other side). In the world, `from` left out.
 */
const waysRound = (car: CarState, from: P2, to: P2): P2[][] => {
  const half = bodySpec(car.model).half;
  const me = inFrame(car, from);
  const keep = Math.min(BODY_RADIUS, offBox(me, half.x, half.z)) - 1e-6;
  const clear = (pts: readonly P2[]): boolean => pts.slice(1).every((p, i) => leastAlong((q) => offBox(q, half.x, half.z), pts[i]!, p) >= keep);
  const [w, l] = [half.x + CLEAR, half.z + CLEAR];
  const ways: P2[][] = [[me, to]];
  for (const end of [l, -l]) for (const sx of [-1, 1]) ways.push([me, { x: sx * w, z: end }, to], [me, { x: -sx * w, z: end }, { x: sx * w, z: end }, to]);
  const byLength = ways.filter(clear).sort((a, b) => length(a) - length(b));
  return byLength.map((way) => way.slice(1).map((p) => inWorld(car, p.x, p.z)));
};

/** The way she faces at the door: the car's side (the clip's facing at its start); at the other seat's door, the other way. */
export const doorFacing = (car: CarState, right = false): number => attitude(car.q).yaw + (right ? -Math.PI / 2 : Math.PI / 2);

/** The heading's difference to `to`, the short way round (rad). */
const off = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/**
 * Walks her on along `path` by `dt`: her place, her velocity for the walk's clip and her heading,
 * turned at `TURN` (no snap of the view at a corner); her height goes evenly to the car's `floor`
 * by the door. The points she passed are dropped; the door's stays while she turns there to face
 * the car, and goes once she does. True once she is there facing it (the path empty). `right`: at
 * the other seat's door (a patrol car's crew, ADR-0116 stage 5b2).
 */
export const stepApproach = (player: Entity, path: P2[], car: CarState, dt: number, floor: number, right = false): boolean => {
  const before = { ...player.position };
  const togo = length([before, ...path]);
  let left = WALK * dt;
  while (path.length > 0 && left > 0) {
    const to = path[0]!;
    const dx = to.x - player.position.x;
    const dz = to.z - player.position.z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-9) break;
    const k = d <= left ? 1 : left / d;
    player.position = { x: player.position.x + dx * k, y: player.position.y, z: player.position.z + dz * k };
    // Short of the point the step is spent (no float remainder to loop on).
    left = k === 1 ? left - d : 0;
    if (k === 1 && path.length > 1) path.shift();
  }
  const moved = { x: player.position.x - before.x, z: player.position.z - before.z };
  const walked = Math.hypot(moved.x, moved.z);
  const y = togo > 1e-9 ? before.y + (floor - before.y) * Math.min(1, walked / togo) : floor;
  player.position = { ...player.position, y };
  const last = path[0];
  const atDoor = path.length === 1 && last !== undefined && Math.hypot(last.x - player.position.x, last.z - player.position.z) < 1e-9;
  const heading = atDoor || walked < 1e-6 ? doorFacing(car, right) : Math.atan2(moved.x, moved.z);
  const d = off(player.yaw, heading);
  player.yaw = Math.abs(d) <= TURN * dt ? heading : player.yaw + Math.sign(d) * TURN * dt;
  player.velocity = { x: moved.x / dt, y: (y - before.y) / dt, z: moved.z / dt };
  if (atDoor && Math.abs(off(player.yaw, doorFacing(car, right))) < 1e-9) path.length = 0;
  return path.length === 0;
};
