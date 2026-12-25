import { CRASH_SPEC, type CarWheelPose, type EntityId, type Vec3, type VehicleModel, bodySpec, crashShares, vehicleSpec } from "@seki/core";
import type { Entity, VehicleState } from "../components";
import type { SimContext } from "../context";
import { driveHeightAt, driveHighestIn, lowestDriveHeightAt, overWater, ownFloorAt } from "../drive-surface";
import type { GroundField } from "../ground";
import { solidIndexOf } from "../solid-index";
import { type Collider, closestXZ, colliderTop, outlineOverlaps, pushCircleOut } from "../solids";
import { type V3, add, attitude, dot, fromYaw, length, scale, sub, toWorld, v3 } from "./frame";
import { worldPaceFor } from "./car-pace";
import { DRIVE_OVER, restOf, roofOf } from "./body";
import { driveModeOf } from "./drive-mode";
import { setDown } from "./righting";
import type { CarState } from "./state";
import { isLying } from "./run-over";
import { type Contact, RUN_OVER, strikeBody } from "./strike";
import { phaseOf } from "./strike-run";
import type { Struck } from "./thrown-types";
import { steerAngles } from "./tyre";
import type { CarGround, WallEdge } from "./car-ground";

/**
 * The car in Lublin (ADR-0097 §2.7, §3): the ground it drives on (the world's, lifted where the
 * renderer draws the paving, and the set pieces' carriageways, as the street's traffic drives,
 * `drive-surface.ts`), and its body against the city's solids and the street's vehicles.
 */
export const worldGround = (ctx: SimContext): CarGround => ({
  ...driveGround(ctx.streamer.ground),
  solidIn: (o, floor, height) => solidIn(ctx, o, floor, height),
  wallBy: (x, z, floor, height, reach) => wallBy(ctx, x, z, floor, height, reach),
});

/** The floor vehicles drive on over the map's ground `g` (`worldGround` of a game's). */
export const driveGround = (g: GroundField): CarGround => ({
  heightAt: (x, z, from) => driveHeightAt(g, x, z, from),
  highestIn: (x0, z0, x1, z1, from, need) => driveHighestIn(g, x0, z0, x1, z1, from, need),
  waterAt: (x, z, from) => overWater(g, x, z, from),
});

/** A car's floor this far under the lowest floor where it is has fallen under the map (m). */
const UNDER = 3;

/**
 * The net under the map (G-1016): a car whose floor is `UNDER` under every floor where it is (its
 * wheels see no ground under them, and it would fall without end) is put back, still, where it last
 * stood on all four wheels; one that never stood there, onto the floor over it. Returns true then.
 */
export const catchFallen = (ctx: SimContext, car: CarState): boolean => {
  const g = ctx.streamer.ground;
  const rest = restOf(car.model);
  if (car.pos.y - rest > lowestDriveHeightAt(g, car.pos.x, car.pos.z) - UNDER) {
    // On all four wheels, or all four repulsors over the ground within their reach.
    if (driveModeOf(car).stands(car)) car.stood = { pos: { ...car.pos }, q: { ...car.q } };
    return false;
  }
  const back = car.stood ?? { pos: v3(car.pos.x, driveHeightAt(g, car.pos.x, car.pos.z) + rest, car.pos.z), q: fromYaw(attitude(car.q).yaw) };
  car.pos = { ...back.pos };
  car.q = { ...back.q };
  car.vel = v3(0, 0, 0);
  car.ang = v3(0, 0, 0);
  car.hold = null;
  for (const w of car.wheels) w.omega = 0;
  return true;
};

/** How far a point on the ground is from the car's box (its footprint, 0 inside): she reaches a door within a few metres of it. */
export const sideGap = (car: CarState, at: { readonly x: number; readonly z: number }): number => {
  const half = bodySpec(car.model).half;
  const yaw = attitude(car.q).yaw;
  const dx = at.x - car.pos.x;
  const dz = at.z - car.pos.z;
  const [tx, tz] = [Math.sin(yaw), Math.cos(yaw)];
  const fwd = Math.abs(dx * tx + dz * tz) - half.z;
  const lat = Math.abs(dx * tz - dz * tx) - half.x;
  return Math.hypot(Math.max(fwd, 0), Math.max(lat, 0));
};

/** Circles along the body (its half width each) standing in for its box against the solids. */
export const bodyCircles = (car: CarState): { at: V3; r: number }[] => {
  const s = bodySpec(car.model);
  const r = s.half.x;
  const n = Math.max(2, Math.ceil((s.half.z * 2) / (r * 1.6)));
  return Array.from({ length: n }, (_, k) => {
    const z = -s.half.z + r + ((s.half.z * 2 - 2 * r) * k) / (n - 1);
    return { at: toWorld(car.q, v3(0, 0, z)), r };
  });
};

/** Share of the speed into a wall it keeps bouncing back. */
const BOUNCE = 0.15;

const near = { x: 0, z: 0 };
/**
 * Is the collider the body of a set piece's carriageway where the circle at (x, z) meets it, its top
 * no higher than the floor driven there? The ramp down to Alchemia's P-1 is sloped wedges, each one's
 * box as high as its upper end (G-1016): a car on it is over them, not against them.
 */
const carriageway = (col: Collider, x: number, z: number): boolean => {
  const p = closestXZ(col, x, z, near);
  const own = ownFloorAt(p.x, p.z);
  return own !== null && colliderTop(col, p.x, p.z) <= own + 0.01;
};

/** Headroom over a body's roof (m) within which a solid's underside still meets it. */
const HEADROOM = 0.3;

/** Is the collider a wall to a body on the floor at `floor`, its roof at `roof`, near (x, z): its height spans the body's, and it is no carriageway driven on? */
const wallTo = (col: Collider, floor: number, roof: number, x: number, z: number): boolean =>
  col.box.max.y >= floor + DRIVE_OVER && col.box.min.y <= roof && !carriageway(col, x, z);

/**
 * A wall to a body `height` tall on the floor at `floor` (`wallTo`, as `collideSolids` takes them) in the
 * convex `outline` (G-1202): where a car turned upright may be set down, and its way there.
 */
const solidIn = (ctx: SimContext, outline: readonly { x: number; z: number }[], floor: number, height: number): boolean => {
  const xs = outline.map((p) => p.x);
  const zs = outline.map((p) => p.z);
  const [x, z] = [xs.reduce((a, b) => a + b, 0) / xs.length, zs.reduce((a, b) => a + b, 0) / zs.length];
  const cols = solidIndexOf(ctx.world).collidersNear(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
  return cols.some((col) => wallTo(col, floor, floor + height + HEADROOM, x, z) && outlineOverlaps(col, outline));
};

/** The corners of the collider's footprint, in order round it. */
const cornersOf = (col: Collider): readonly { x: number; z: number }[] => {
  const b = col.box;
  return col.prism?.points ?? [
    { x: b.min.x, z: b.min.z },
    { x: b.max.x, z: b.min.z },
    { x: b.max.x, z: b.max.z },
    { x: b.min.x, z: b.max.z },
  ];
};

/**
 * The edge nearest (x, z) within `reach` of a wall to a body `height` tall on the floor at `floor`
 * (`wallTo`, as `solidIn` takes them; G-1212): the heading a car turned upright by it is laid along.
 */
const wallBy = (ctx: SimContext, x: number, z: number, floor: number, height: number, reach: number): WallEdge | null => {
  let best: WallEdge | null = null;
  let nearest = reach;
  for (const col of solidIndexOf(ctx.world).collidersNear(x - reach, z - reach, x + reach, z + reach)) {
    if (!wallTo(col, floor, floor + height + HEADROOM, x, z)) continue;
    const pts = cornersOf(col);
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length]!;
      const [ex, ez] = [b.x - a.x, b.z - a.z];
      const len = Math.hypot(ex, ez);
      if (len < 1e-6) return;
      const along = { x: ex / len, z: ez / len };
      const t = Math.max(0, Math.min(len, (x - a.x) * along.x + (z - a.z) * along.z));
      const d = Math.hypot(x - a.x - along.x * t, z - a.z - along.z * t);
      if (d >= nearest) return;
      const side = (x - a.x) * along.z - (z - a.z) * along.x;
      const s = side < 0 ? -1 : 1;
      [nearest, best] = [d, { along, out: { x: along.z * s, z: -along.x * s }, gap: Math.abs(side) }];
    });
  }
  return best;
};

/**
 * The car moved `d` aside by a wall's or a vehicle's push. Held where its turn set it down (`setDown`,
 * G-1210), its parking anchor goes along: left in the wall, it drew the car back in at every step (set
 * down through a murek, 0.9 m in and out each step for good). A braked car's anchor stays, as before.
 */
export const pushAside = (car: CarState, d: V3): void => {
  car.pos = v3(car.pos.x + d.x, car.pos.y, car.pos.z + d.z);
  if (car.hold && setDown(car)) car.hold = v3(car.hold.x + d.x, car.hold.y, car.hold.z + d.z);
};

/**
 * The body against the solids (ADR-0097 §2.7): each circle pushed out of the colliders near it
 * whose height spans the body's; the car moved by the largest push, and its velocity into the
 * wall taken out (a little bounce kept). Returns the speed lost into the walls (m/s).
 */
export const collideSolids = (ctx: SimContext, car: CarState): number => {
  // On repulsors the field under the body counts as the body down to the road (ADR-0116 §3 pkt 10).
  const floor = driveModeOf(car).groundUnder(car);
  const roof = floor + roofOf(car.model) + HEADROOM;
  const index = solidIndexOf(ctx.world);
  let push = v3(0, 0, 0);
  for (const c of bodyCircles(car)) {
    const x = car.pos.x + c.at.x;
    const z = car.pos.z + c.at.z;
    for (const col of index.collidersNear(x - c.r, z - c.r, x + c.r, z + c.r)) {
      if (!wallTo(col, floor, roof, x, z)) continue;
      const out = pushCircleOut(col, x + push.x, z + push.z, c.r);
      const d = v3(out.x - x - push.x, 0, out.z - z - push.z);
      if (length(d) > 1e-6) push = v3(push.x + d.x, 0, push.z + d.z);
    }
  }
  const p = length(push);
  car.scrape = 0;
  if (p < 1e-6) return 0;
  pushAside(car, push);
  const n = scale(push, 1 / p);
  const into = dot(car.vel, n);
  // Along the wall: the body's slide on it, heard as a scrape (22.11).
  car.scrape = length(sub(car.vel, scale(n, dot(car.vel, n))));
  if (into >= 0) return 0;
  car.vel = sub(car.vel, scale(n, into * (1 + BOUNCE)));
  return -into;
};

/** A vehicle's body in a crash (ADR-0130 §2): its own, a sedan's if it shows none. */
const bodyOf = (v: Entity): VehicleModel => (v.view?.kind === "vehicle" ? v.view.model : "sedan");

/**
 * The hardest hit of the car on the street's vehicles in a step: the closing speed (m/s), whom, the car's share (J), and
 * the vehicle's own share and state (ADR-0130 §3: it takes its damage in the step's crash, its driving the next step).
 */
export interface TrafficHit {
  readonly speed: number;
  readonly other: EntityId | null;
  readonly energy: number;
  readonly theirs: number;
  /** The car's own speed into the vehicle along the contact (m/s): the closing speed less the vehicle's (ADR-0130 §6, a vehicle driving into her is no deed of hers). */
  readonly own: number;
  readonly vehicle: { readonly st: VehicleState; readonly model: VehicleModel; readonly at: Vec3 } | null;
}

/**
 * The body against the street's vehicles (kinematic: they stop before anyone in their way, ADR-0050):
 * each of the body's circles kept out of their footprint grown by its radius, the car moved by the
 * deepest push; the speed into them is relative to theirs (their `v` along their heading, in the car's time:
 * hers meets the slowed traffic at the speed it is seen at, ADR-0136 stage 4b). The hit is
 * shared by the two bodies' masses in a crash (ADR-0130 §1, stage 2): the car takes its share of the
 * energy and its change of speed, v · mB / (mA + mB) with a wall's bounce; the vehicle keeps its speed
 * (kinematic) and takes its share as damage (stage 3, `struckVehicle`). `counts`: what the closing speed counts at in the
 * hit (`crashPace`).
 */
export const collideTraffic = (ctx: SimContext, car: CarState, self: EntityId, counts = 1): TrafficHit => {
  let hit: TrafficHit = { speed: 0, other: null, energy: 0, theirs: 0, own: 0, vehicle: null };
  const circles = bodyCircles(car);
  const pace = worldPaceFor(ctx, self);
  for (const v of ctx.world.with("vehicle")) {
    if (v.id === self || Math.abs(car.pos.y - v.position.y) > 3) continue;
    const st = v.vehicle;
    const tx = Math.sin(v.yaw);
    const tz = Math.cos(v.yaw);
    let best: { n: V3; depth: number } | null = null;
    for (const c of circles) {
      const dx = car.pos.x + c.at.x - v.position.x;
      const dz = car.pos.z + c.at.z - v.position.z;
      const fwd = dx * tx + dz * tz;
      const lat = dx * tz - dz * tx;
      const inFwd = st.half.l + c.r - Math.abs(fwd);
      const inLat = st.half.w + c.r - Math.abs(lat);
      if (inFwd <= 0 || inLat <= 0) continue;
      const depth = Math.min(inLat, inFwd);
      const n = inLat < inFwd ? v3(tz * Math.sign(lat || 1), 0, -tx * Math.sign(lat || 1)) : v3(tx * Math.sign(fwd || 1), 0, tz * Math.sign(fwd || 1));
      if (!best || depth > best.depth) best = { n, depth };
    }
    if (!best) continue;
    pushAside(car, scale(best.n, best.depth));
    // The vehicle's speed along the push: below zero, away from her.
    const theirs = st.v * pace * dot(v3(tx, 0, tz), best.n);
    const into = dot(car.vel, best.n) - theirs;
    if (into < 0) {
      // Her car's change of speed by the masses (the user's decision of 18.12), with a wall's bounce: an equal car
      // head on leaves her about still, as it did against the vehicle standing (an infinite mass bounces as a wall).
      const share = crashShares(CRASH_SPEC[car.model].mass, CRASH_SPEC[bodyOf(v)].mass, -into);
      car.vel = add(car.vel, scale(best.n, share.dvA * (1 + BOUNCE)));
      // The bodies part (G-1656): a vehicle standing or driving away from her takes no change of speed (kinematic,
      // ADR-0050), so she leaves it at a wall's bounce off it at least, not following it into its back on her
      // wheels' spin; one coming at her pushes her on as before (its share waits for stage 3).
      const part = theirs - BOUNCE * into - dot(car.vel, best.n);
      if (theirs <= 0 && part > 0) car.vel = add(car.vel, scale(best.n, part));
      const speed = -into * counts;
      const energy = counts * counts;
      if (speed > hit.speed) hit = { speed, other: v.id, energy: share.a * energy, theirs: share.b * energy, own: speed - theirs * counts, vehicle: { st, model: bodyOf(v), at: v.position } };
    }
  }
  return hit;
};

/**
 * The entity's transform from the car: on the ground under it (the renderer's models stand there), its heading and tilt, its
 * velocity the one it is seen at (`seen`: `realVelocity` where the world may be slowed, else the car's own).
 */
export const placeEntity = (e: Entity, car: CarState, seen: V3 = car.vel): void => {
  const a = attitude(car.q);
  e.position = { x: car.pos.x, y: car.pos.y - restOf(car.model), z: car.pos.z };
  e.yaw = a.yaw;
  e.pitch = a.pitch;
  e.velocity = { x: seen.x, y: seen.y, z: seen.z };
};

/** The car's tilt for the renderer (pitch nose down, roll over to the right, ADR-0097 §2a). */
export const carTilt = (car: CarState): { pitch: number; roll: number } => {
  const a = attitude(car.q);
  return { pitch: a.pitch, roll: a.roll };
};

/**
 * Its wheels as drawn (ADR-0097 §3): how far each has rolled, the front's steer, and how far each spring
 * has pushed its wheel up from its static sag (the travel from where the standing car rests on it).
 */
export const carWheels = (car: CarState): CarWheelPose[] => {
  const spec = vehicleSpec(car.model);
  const steer = steerAngles(car, spec);
  const sag = (spec.mass * 9.81) / 4 / spec.suspension.spring[0];
  return car.wheels.map((w, i) => ({ rolled: w.rolled, steer: steer[i] ?? 0, lift: w.compression - sag }));
};

/** A car's struck getting up from its throw (ADR-0118): on its feet for the car's body again. */
const rising = (s: Struck): boolean => s.run !== undefined && phaseOf(s.run) === "getup";

/** Out of the car's body: the push's way across its side, or along its front or rear. `pace`: the walkers' seconds in one of the car's; `counts` as in `collideBodies`. */
const contactOf = (car: CarState, b: Entity, f: V3, half: { x: number; z: number }, pace: number, counts: number): (Contact & { depth: number }) | null => {
  const r = b.body!.radius;
  const dx = b.position.x - car.pos.x;
  const dz = b.position.z - car.pos.z;
  const fwd = dx * f.x + dz * f.z;
  const lat = dx * f.z - dz * f.x;
  const inFwd = half.z + r - Math.abs(fwd);
  const inLat = half.x + r - Math.abs(lat);
  if (inFwd <= 0 || inLat <= 0 || Math.abs(b.position.y - (car.pos.y - 0.5)) > 2) return null;
  const side = { x: f.z * Math.sign(lat || 1), z: -f.x * Math.sign(lat || 1) };
  const along = { x: f.x * Math.sign(fwd || 1), z: f.z * Math.sign(fwd || 1) };
  const push = inLat < inFwd ? side : along;
  // The closing speed: the car's into them along the push, less their own away from it.
  const bv = b.velocity ?? { x: 0, y: 0, z: 0 };
  const speed = ((car.vel.x - bv.x * pace) * push.x + (car.vel.z - bv.z * pace) * push.z) * counts;
  return { side: inLat < inFwd ? "side" : fwd >= 0 ? "front" : "rear", across: lat / half.x, push, out: side, speed, depth: Math.min(inLat, inFwd) };
};

/**
 * People on foot against the car (ADR-0097 §2.7, ADR-0118): nobody stands in its body, each pushed
 * out of its footprint the shorter way. Someone it closes on faster than `RUN_OVER` is struck
 * (`strike.ts`): thrown on a planned track, hurt or killed by the risk's roll, an assault of hers
 * when she drives; a background passer-by too, a full character from then on. Someone in the air
 * or lying on the road is left to the wheels (`run-over.ts`), never the body's blow every step;
 * someone getting up from a throw is struck anew (its throw is planned again from where it rises).
 * `counts`: what the closing speed counts at (`crashPace`), a car her crash threw in the slowed world at the speed seen.
 */
export const collideBodies = (ctx: SimContext, car: CarState, self: EntityId, counts = 1): void => {
  const half = bodySpec(car.model).half;
  const f = toWorld(car.q, v3(0, 0, 1));
  const pace = worldPaceFor(ctx, self);
  for (const b of ctx.world.with("body")) {
    if (b.player || (b.struck && !rising(b.struck)) || isLying(b)) continue;
    const c = contactOf(car, b, f, half, pace, counts);
    if (!c) continue;
    b.position = { x: b.position.x + c.push.x * c.depth, y: b.position.y, z: b.position.z + c.push.z * c.depth };
    if (c.speed > RUN_OVER) strikeBody(ctx, car, self, b, c, counts);
  }
};
