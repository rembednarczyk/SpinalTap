import { type EntityId, type Vec3, bodySpec } from "@seki/core";
import type { Entity } from "../components";
import type { SimContext } from "../context";
import { BODY } from "../factory";
import { crewInside } from "../police-seats";
import { realVelocity } from "./car-pace";
import { type P2, carGaps, fits, fitsAlong, floorOf, solidGaps, wedged } from "./beside-car";
import { type Quat, attitude } from "./frame";
import type { CarState } from "./state";
import { placeEntity } from "./world-car";

/*
 * Her on foot against the cars with physics (G-1088, ADR-0136 §2): a car is a wall to her and she one
 * to it. Unlike the pedestrians' push (`collideBodies`) nothing carries, crushes or throws her: her
 * side of the car is where she stood as the step began, a car driving into her stops at her, one
 * sliding into her side moves her aside while there is room, else stops too, and she walks out along it.
 */

/** From this speed (m/s) a car with its driver in goes through her as before, till it knocks her down (ADR-0136 §1.5, stage 6). */
const THROUGH_SPEED = 5;
type Car = Entity & { car: CarState };

/** Where a car stood before it drove this step. */
export interface Stance {
  readonly pos: CarState["pos"];
  readonly q: Quat;
}

/** An edge of a car's footprint she is out by: along its length (`along`) or across it, ahead or to its right (1), or behind or to its left (-1). */
interface Edge {
  readonly along: boolean;
  readonly sign: number;
}

/** A point in the frame of a car standing so: `fwd` ahead of its middle, `lat` to its right. */
const inFrame = (at: Stance, p: P2): { fwd: number; lat: number; tx: number; tz: number } => {
  const yaw = attitude(at.q).yaw;
  const [tx, tz] = [Math.sin(yaw), Math.cos(yaw)];
  const [dx, dz] = [p.x - at.pos.x, p.z - at.pos.z];
  return { fwd: dx * tx + dz * tz, lat: dx * tz - dz * tx, tx, tz };
};

/** How deep her body at `p` is past the edge `e` of the car standing at `at` (m, below zero outside), and the way out over it. */
const depthAt = (at: Stance, half: { x: number; z: number }, p: P2, e: Edge): { depth: number; out: P2 } => {
  const f = inFrame(at, p);
  return e.along
    ? { depth: half.z + BODY.radius - e.sign * f.fwd, out: { x: f.tx * e.sign, z: f.tz * e.sign } }
    : { depth: half.x + BODY.radius - e.sign * f.lat, out: { x: f.tz * e.sign, z: -f.tx * e.sign } };
};

const EDGES: readonly Edge[] = [
  { along: false, sign: -1 },
  { along: false, sign: 1 },
  { along: true, sign: 1 },
  { along: true, sign: -1 },
];

/** How deep her body at `p` is in the car's footprint (m, 0 or below out of it). */
const deepIn = (at: Stance, half: { x: number; z: number }, p: P2): number => Math.min(...EDGES.map((e) => depthAt(at, half, p, e).depth));

/** Her body at `p` is in the car's footprint. */
const inside = (at: Stance, half: { x: number; z: number }, p: P2): boolean => deepIn(at, half, p) > 1e-6;

/** The edge she stood by as the step began, her middle out of the car (past a corner, the one she was farther out by); null when she was in it. */
const sideOf = (before: Stance, half: { x: number; z: number }, start: P2): Edge | null => {
  const [edge, depth] = EDGES.map((e) => [e, depthAt(before, half, start, e).depth] as const).sort((a, b) => a[1] - b[1])[0]!;
  return depth < BODY.radius ? edge : null;
};

/** The car stops at her: its move of this step toward her undone, and its speed that way; no crash, no damage. */
const holdBack = (car: CarState, before: Stance, out: P2): void => {
  const moved = (car.pos.x - before.pos.x) * out.x + (car.pos.z - before.pos.z) * out.z;
  if (moved > 0) car.pos = { x: car.pos.x - out.x * moved, y: car.pos.y, z: car.pos.z - out.z * moved };
  const into = car.vel.x * out.x + car.vel.z * out.z;
  if (into > 0) car.vel = { x: car.vel.x - out.x * into, y: car.vel.y, z: car.vel.z - out.z * into };
};

/** The car back where the step began, still: with no room for her beside it, it does not drive on into her. */
const holdStill = (car: CarState, before: Stance): void => {
  car.pos = { x: before.pos.x, y: car.pos.y, z: before.pos.z };
  car.q = before.q;
  car.vel = { x: 0, y: car.vel.y, z: 0 };
  car.ang = { x: 0, y: 0, z: 0 };
};

/** Driven through her as before: a patrol car with its driver in, at speed. One nobody drives stops at her at any speed. */
const goesThrough = (e: Car): boolean => e.police !== undefined && crewInside(e.police).length > 0 && Math.hypot(e.car.vel.x, e.car.vel.z) >= THROUGH_SPEED;

const meets = (e: Car, player: Entity): boolean =>
  Math.abs(floorOf(e) - player.position.y) < BODY.height && inside(e.car, bodySpec(e.car.model).half, player.position) && !goesThrough(e);

/** Out of one car she is in, never past anything on the way however thin (`fitsAlong`, G-2181). */
const partFrom = (ctx: SimContext, player: Entity, e: Car, before: Stance, start: Vec3): void => {
  const half = bodySpec(e.car.model).half;
  const y = player.position.y;
  const { walls, parked } = solidGaps(ctx, player.position, 2 * half.z + 3 * BODY.radius, y);
  const gaps = [...walls, ...parked, ...carGaps(ctx, y, e.id)];
  const over = (edge: Edge): P2 => {
    const { depth, out } = depthAt(e.car, half, player.position, edge);
    return { x: player.position.x + out.x * depth, z: player.position.z + out.z * depth };
  };
  const stand = (p: P2): void => {
    player.position = { x: p.x, y, z: p.z };
  };
  const edge = sideOf(before, half, start);
  if (!edge) {
    // Set down in it (a load, a car put on her, one that drove into her at speed): out over the nearest edge with room.
    const near = [...EDGES].sort((a, b) => depthAt(e.car, half, player.position, a).depth - depthAt(e.car, half, player.position, b).depth);
    const free = near.map(over).find((p) => fits(gaps, p) && fitsAlong(gaps, player.position, p));
    if (free) stand(free);
    holdBack(e.car, before, depthAt(e.car, half, player.position, near[0]!).out);
    return;
  }
  // Against its front or rear the car gives way, against its side she does.
  if (edge.along) holdBack(e.car, before, depthAt(e.car, half, player.position, edge).out);
  if (!inside(e.car, half, player.position)) return;
  const aside = over(edge);
  if (fitsAlong(gaps, player.position, aside)) return stand(aside);
  if (inside(e.car, half, start)) holdStill(e.car, before);
  stand(wedged(gaps, player.position, start, depthAt(e.car, half, player.position, edge), (p) => deepIn(e.car, half, p)));
};

/**
 * She and the cars with physics apart, after they drove (`before`, where each stood): never while she is
 * at a wheel, on her way to it, or on a ladder or a ledge, whose own systems place her.
 */
export const partPlayer = (ctx: SimContext, player: Entity, cars: readonly Car[], before: ReadonlyMap<EntityId, Stance>): void => {
  if (ctx.session.driving !== null || player.climb || player.mantle) return;
  // Twice over them: put back where she stood by one, another may have driven there.
  for (const e of [...cars, ...cars]) {
    const stood = before.get(e.id);
    if (!stood || !meets(e, player)) continue;
    partFrom(ctx, player, e, stood, player.prevPosition);
    placeEntity(e, e.car, realVelocity(ctx, e));
  }
};
