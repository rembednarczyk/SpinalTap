import { type Vec3, bodySpec } from "@seki/core";
import { BODY_RADIUS } from "../../content/walker-size";
import type { Entity } from "../../world/components";
import type { SimContext } from "../../world/context";
import { type Gap, type P2, carGap, fits, fitsPiece, floorOf, offBy, solidGaps } from "../../world/vehicle/beside-car";
import { aboveGround } from "../../world/ground";
import { BODY } from "../../world/factory";
import type { CarState } from "../../world/vehicle/state";
import { STEP_HEIGHT } from "../step";
import { detourStep, straightWalk, walkLength } from "./steering";

/*
 * The walk round the cars that stand on the way (G-2323). The steering's rasters hold the static solids (ADR-0025), and a
 * car of the street's or one with physics is none: a guard whose straight way, or way round a wall, ran through one pressed
 * against its bumper for as long as it stood there, the stuck check leaning him now to one side and now to the other.
 * Round them the way goes by the corners of their boxes (a visibility graph, as `door-approach.ts` takes her round one
 * car to its door), the shortest every straight piece of which a body fits along, past the walls too. A pure function of
 * the world, so nothing is saved. One that drives is no obstacle: it is gone by the time he is there, or it waits for him.
 */

/** Cars this near are walked round (m): farther ones may be gone before he gets there. */
const CARS_NEAR = 8;
/** Cars whose middles are nearer than this stand in one queue (m): bumper to bumper, no body gets between them. */
const QUEUE = 7;
/** A car slower than this stands (m/s). */
const STANDS = 0.3;
/** How far off a car's box its corners are passed (m): over a body's radius, as her way to a door (`CLEAR`). */
const OFF = 0.45;
/**
 * At a corner within this of it (m): on to the next. Less than `OFF` is over a body's radius, so from there the next piece is
 * as free as from the corner itself (more, and he turned back at it for good), and over half a step of whoever runs at 60 Hz.
 */
const AT_CORNER = 0.06;
/** The steering counts its way in cells, which comes out shorter than the crow's flight by less than this (m). */
const IN_CELLS = 1;

const apart = (a: P2, b: P2): number => Math.hypot(a.x - b.x, a.z - b.z);

interface Standing {
  readonly gap: Gap;
  readonly corners: readonly P2[];
}

const standing = (at: P2, yaw: number, hx: number, hz: number): Standing => {
  const [tx, tz] = [Math.sin(yaw), Math.cos(yaw)];
  const corner = (a: number, b: number): P2 => ({ x: at.x + tz * a * (hx + OFF) + tx * b * (hz + OFF), z: at.z - tx * a * (hx + OFF) + tz * b * (hz + OFF) });
  return { gap: carGap(at, yaw, hx, hz), corners: [corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1)] };
};

/** One standing, as wide as its body: none who stands where the walk is headed. */
const person = (at: P2, r: number): Standing => ({ ...standing(at, 0, r, r), gap: (p) => Math.max(0, Math.hypot(p.x - at.x, p.z - at.z) - r) });

/**
 * The cars standing on his floor within `CARS_NEAR` of `from`, and on from each of them those within `QUEUE` of it: the way round
 * one depends on the next, which shuts the gap between them, and seen only from 8 m off it turned him back and forth at that
 * line for good. Then the people there, off `to`: she and the passers-by, as the stuck check's repath goes round all others.
 */
const standingNear = (ctx: SimContext, from: Vec3, to: P2): Standing[] => {
  const cars: (P2 & { readonly s: () => Standing })[] = [];
  const level = (y: number): boolean => Math.abs(y - from.y) < BODY.height;
  for (const v of ctx.world.with("vehicle")) if (Math.abs(v.vehicle.v) < STANDS && level(v.position.y)) cars.push({ x: v.position.x, z: v.position.z, s: () => standing(v.position, v.yaw, v.vehicle.half.w, v.vehicle.half.l) });
  for (const e of ctx.world.with("car") as Iterable<Entity & { car: CarState }>) {
    const { x, z } = bodySpec(e.car.model).half;
    if (Math.hypot(e.car.vel.x, e.car.vel.z) < STANDS && level(floorOf(e))) cars.push({ x: e.position.x, z: e.position.z, s: () => standing(e.position, e.yaw, x, z) });
  }
  const seen = cars.filter((c) => apart(c, from) < CARS_NEAR);
  for (const c of seen) for (const d of cars) if (apart(c, d) < QUEUE && !seen.includes(d)) seen.push(d);
  // A person alone in the way is slid past; beside a car there is no way but round.
  if (seen.length === 0) return [];
  const out = seen.map((c) => c.s());
  for (const b of ctx.world.with("body")) {
    if ((!b.player && !b.passerby) || apart(b.position, from) >= CARS_NEAR || apart(b.position, to) < b.body.radius + BODY_RADIUS) continue;
    if (level(b.position.y) && Math.hypot(b.velocity?.x ?? 0, b.velocity?.z ?? 0) < STANDS) out.push(person(b.position, b.body.radius));
  }
  return out;
};

/**
 * `fitsAlong`, the gaps too far off the piece to matter told by its middle: a distance falls by no more than the way there is long.
 * The piece to his `goal` comes as near to each as that stands (G-2343).
 */
const fitsPast = (gaps: readonly Gap[], a: P2, b: P2, goal: P2): boolean => {
  const [mid, reach] = [{ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, apart(a, b) / 2 + BODY_RADIUS];
  const last = b.x === goal.x && b.z === goal.z;
  return gaps.every((g) => offBy(g, mid, reach) || fitsPiece(g, a, b, (last && g(b)) || BODY_RADIUS));
};

/** Where the walk leads on from a place, and how far it is from there on (m). */
type Onward = { readonly to: P2; readonly rest: number };

/**
 * `p` at the height one at `from` has there, walking on the ground: at his own, a corner up or down the slope was in the ground or
 * over it. The steering's step from one over it led to another floor's height, no way on from there, and he went to and
 * fro by the cars for good (G-2344).
 */
const onFloor = (ctx: SimContext, from: Vec3, p: P2): Vec3 => {
  const at = { x: p.x, y: from.y, z: p.z };
  return Math.abs(aboveGround(ctx.world, from)) < STEP_HEIGHT ? { ...at, y: from.y - aboveGround(ctx.world, at) } : at;
};

/** From `p` the steering's own step of its way round the walls to `goal`, null where it has none. */
const stepOn = (ctx: SimContext, p: Vec3, goal: Vec3): Onward | null => {
  const to = straightWalk(ctx.world, p, goal) ? goal : detourStep(ctx.world, p, goal);
  return to && { to, rest: walkLength(ctx.world, onFloor(ctx, p, to), goal) };
};

/** A piece of the way not looked at yet: to corner `at`, the way there `cost` m long with it, by `first` (null while still by him); `least`: as long as the whole way is at the least. */
type Piece = { readonly at: number; readonly from: P2; readonly cost: number; readonly first: P2 | null; readonly least: number };

/**
 * The first piece of the shortest way from `from` over the `corners` to `last`, the last of them, or with `onward` to where that
 * leads on from any of them; null with none. A* with each piece looked at (`open`) only when the way by it is the next
 * shortest (G-2344): by a queue of six cars most of the 300 between their corners never are, and a look goes along the ground.
 */
const firstPiece = (from: P2, corners: readonly P2[], last: P2, open: (a: P2, b: P2) => boolean, onward: ((p: P2) => Onward | null) | null): P2 | null => {
  const left: Piece[] = [];
  const done = corners.map(() => false);
  const add = (at: number, by: P2, cost: number, first: P2 | null): void => void left.push({ at, from: by, cost, first, least: cost + Math.max(0, apart(corners[at]!, last) - (onward ? IN_CELLS : 0)) });
  // At a corner already, the way's first piece is the one on from it.
  for (const [i, p] of corners.entries()) add(i, from, apart(from, p), apart(from, p) < AT_CORNER ? null : p);
  let [way, length]: [P2 | null, number] = [null, Infinity];
  for (;;) {
    let best = -1;
    for (let i = 0; i < left.length; i++) if (best < 0 || left[i]!.least < left[best]!.least) best = i;
    const piece = left[best];
    if (!piece || piece.least >= length) return way;
    left[best] = left[left.length - 1]!;
    left.pop();
    const p = corners[piece.at]!;
    if (done[piece.at] || (piece.first && !open(piece.from, p))) continue;
    done[piece.at] = true;
    if (!onward && p === last) return piece.first ?? last;
    const on = onward?.(p);
    // No way by it is shorter than straight to where it leads on from.
    if (on && apart(from, on.to) + on.rest < length && open(p, on.to)) {
      // Past the corner already he goes on to where it leads, not back to it.
      const past = open(from, on.to);
      const l = (past ? apart(from, on.to) : piece.cost + apart(p, on.to)) + on.rest;
      if (l < length) [way, length] = [past ? on.to : (piece.first ?? on.to), l];
    }
    for (const [i, q] of corners.entries()) if (!done[i]) add(i, p, piece.cost + apart(p, q), piece.first ?? q);
  }
};

/**
 * Where one at `from` heads on his way to `to`: `to` itself with no car standing in the way, else the first corner of the way
 * round them. With `to` in a car, to the corner nearest it, and there he stands; one only too near it for a body he
 * walks up to, as she stands in a gap the car left her (G-2343). Null where the cars and the walls leave no way.
 *
 * A step of the steering's way round the walls to a `goal` farther on is another from every place: taken from where he is for
 * all of the way, it had him turn back at one corner for the other, and there for the first, for good (G-2318). So each
 * corner's way on is the step from that corner, and the way is the shortest to the `goal`, wherever he stands.
 */
export const roundCars = (ctx: SimContext, from: Vec3, to: P2, goal: Vec3 | null = null): P2 | null => {
  const cars = standingNear(ctx, from, goal ?? to);
  if (cars.length === 0) return to;
  const gaps = cars.map((c) => c.gap);
  const last = goal ?? to;
  if (fitsPast(gaps, from, to, last)) return to;
  // The walls and the parked cars there, as wide as a body: the steering's straight walk is a line, and led him by a corner with a wall 0.3 m off it.
  const { walls, parked } = solidGaps(ctx, from, CARS_NEAR + QUEUE, from.y);
  const all = [...gaps, ...walls, ...parked];
  const corners = cars.flatMap((c) => c.corners).filter((p) => fits(all, p));
  let end: P2 | null = goal ? null : to;
  if (gaps.some((g) => g(last) === 0)) {
    end = null;
    for (const p of corners) if (!end || apart(p, last) < apart(end, last)) end = p;
    if (!end) return null;
    if (apart(from, end) < AT_CORNER) return from;
  }
  const open = (a: P2, b: P2): boolean => fitsPast(all, a, b, last) && straightWalk(ctx.world, onFloor(ctx, from, a), onFloor(ctx, from, b));
  const onward = end ? null : (p: P2): Onward | null => stepOn(ctx, onFloor(ctx, from, p), goal!);
  // With a car on the steering's step from every corner too, the way to the step from here at least.
  return firstPiece(from, end ? [...corners, end] : corners, end ?? last, open, onward) ?? (goal && roundCars(ctx, from, to));
};
