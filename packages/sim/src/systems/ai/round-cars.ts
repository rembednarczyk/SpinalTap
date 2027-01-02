import type { Vec3 } from "@seki/core";
import { BODY_RADIUS } from "../../content/walker-size";
import type { SimContext } from "../../world/context";
import { type Gap, type P2, STANDS, carGap, fits, fitsPiece, offBy, offThem, pushGap, solidGaps, standingCars } from "../../world/vehicle/beside-car";
import { aboveGround } from "../../world/ground";
import { BODY } from "../../world/factory";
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
/** How far off a car's box its corners are passed (m): over a body's radius, as her way to a door (`CLEAR`). */
const OFF = 0.45;
/**
 * At a corner within this of it (m): on to the next. Less than `OFF` is over a body's radius, so from there the next piece is
 * as free as from the corner itself (more, and he turned back at it for good), and over half a step of whoever runs at 60 Hz.
 */
const AT_CORNER = 0.06;
/**
 * A body against what is on the other side of a gap gets in this near a car (m): the car pushes it off to its radius, across
 * where it stands farther in than that, and back out of the gap where the 0.065 m one who runs comes on in a step is less.
 */
const SQUEEZE = 0.315;
/**
 * A step past where the push of a car's end stops him (m, a body's radius off it): there, not at the end, a gap between two that
 * stand askew must be as wide as `SQUEEZE` has it, or they push him back out and he runs at the bumper for good (G-2365).
 */
const COMES_IN = 0.315;
/** A wall, which pushes nobody aside but stops him, he goes by this far off it (m): a hair over a body's radius. */
const OFF_WALL = BODY_RADIUS + 0.003;
/** On the way into a gap he is pushed about by less than this (m): so near its line he goes on, not back to the mouth. */
const AISLE = 0.12;
/** In there he heads for the line this far on (m): at a slant for its end he came at the mouth too far off its middle to get in. */
const LEAD = 0.2;
/** Of the places to stand by her, those farther off her than the nearest by less than this (m) are as good: he takes the one on his side. */
const AS_NEAR = 0.3;
/** The steering counts its way in cells, which comes out shorter than the crow's flight by less than this (m). */
const IN_CELLS = 1;

const apart = (a: P2, b: P2): number => Math.hypot(a.x - b.x, a.z - b.z);

interface Standing {
  readonly gap: Gap;
  /** How far off its sides a point by its ends is, as the push has it (`traffic-push.ts`): its box lengthened by `OFF`. */
  readonly sides: Gap;
  /** How far off it a point is, as the push has it. */
  readonly push: Gap;
  readonly corners: readonly P2[];
  /** From `p` by it the place straight `off` it, and the two at the `ends` of the side (or bumper) it is by, as far off that as `p`; `out` off the car. */
  readonly by: (p: P2) => { readonly off: P2; readonly out: P2; readonly ends: readonly { readonly at: P2; readonly on: P2 }[] };
}

const standing = (at: P2, yaw: number, hx: number, hz: number): Standing => {
  const [tx, tz] = [Math.sin(yaw), Math.cos(yaw)];
  const place = (a: number, b: number): P2 => ({ x: at.x + tz * a + tx * b, z: at.z - tx * a + tz * b });
  const [w, l] = [hx + OFF, hz + OFF];
  const by: Standing["by"] = (p) => {
    const [dx, dz] = [p.x - at.x, p.z - at.z];
    const [a, b] = [dx * tz - dz * tx, dx * tx + dz * tz];
    const [side, tip] = [Math.sign(a), Math.sign(b)];
    const [right, ahead] = [(k: number): P2 => ({ x: tz * k, z: -tx * k }), (k: number): P2 => ({ x: tx * k, z: tz * k })];
    return Math.abs(a) > hx
      ? { off: place(side * w, b), out: right(side), ends: [1, -1].map((k) => ({ at: place(a, k * hz), on: ahead(k) })) }
      : { off: place(a, tip * l), out: ahead(tip), ends: [1, -1].map((k) => ({ at: place(k * hx, b), on: right(k) })) };
  };
  return { gap: carGap(at, yaw, hx, hz), sides: carGap(at, yaw, hx, l), push: pushGap(at, yaw, hx, hz), corners: [place(-w, l), place(w, l), place(w, -l), place(-w, -l)], by };
};

/** One standing, as wide as its body: none who stands where the walk is headed. */
const person = (at: P2, r: number): Standing => ({ ...standing(at, 0, r, r), gap: (p) => Math.max(0, Math.hypot(p.x - at.x, p.z - at.z) - r), push: () => Infinity });

/**
 * The cars standing on his floor within `CARS_NEAR` of `from`, and on from each of them those within `QUEUE` of it: the way round
 * one depends on the next, which shuts the gap between them, and seen only from 8 m off it turned him back and forth at that
 * line for good. Then the people there, off `to`: she and the passers-by, as the stuck check's repath goes round all others.
 */
const standingNear = (ctx: SimContext, from: Vec3, to: P2): Standing[] => {
  const cars = standingCars(ctx, from.y);
  const level = (y: number): boolean => Math.abs(y - from.y) < BODY.height;
  const seen = cars.filter((c) => apart(c, from) < CARS_NEAR);
  for (const c of seen) for (const d of cars) if (apart(c, d) < QUEUE && !seen.includes(d)) seen.push(d);
  // A person alone in the way is slid past; beside a car there is no way but round.
  if (seen.length === 0) return [];
  const out = seen.map((c) => standing(c, c.yaw, c.hx, c.hz));
  for (const b of ctx.world.with("body")) {
    if ((!b.player && !b.passerby) || apart(b.position, from) >= CARS_NEAR || apart(b.position, to) < b.body.radius + BODY_RADIUS) continue;
    if (level(b.position.y) && Math.hypot(b.velocity?.x ?? 0, b.velocity?.z ?? 0) < STANDS) out.push(person(b.position, b.body.radius));
  }
  return out;
};

/**
 * `fitsAlong`, the gaps too far off the piece to matter told by its middle: a distance falls by no more than the way there is long.
 * The piece to his `goal` comes as near to each as that stands, or as `near` (G-2343).
 */
const fitsPast = (gaps: readonly Gap[], a: P2, b: P2, goal: P2, near = BODY_RADIUS): boolean => {
  const [mid, reach] = [{ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, apart(a, b) / 2 + BODY_RADIUS];
  const last = b.x === goal.x && b.z === goal.z;
  return gaps.every((g) => offBy(g, mid, reach) || fitsPiece(g, a, b, last ? Math.min(near, g(b) || BODY_RADIUS) : BODY_RADIUS));
};

/** One at `p` by the piece a -> b, nearer than `AISLE`: the place on it `LEAD` on from there; else null. */
const alongPiece = (p: P2, a: P2, b: P2): P2 | null => {
  const [long, dx, dz] = [apart(a, b), b.x - a.x, b.z - a.z];
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (long * long)));
  const on = (k: number): P2 => ({ x: a.x + dx * k, z: a.z + dz * k });
  return apart(p, on(t)) < AISLE ? on(Math.min(1, t + LEAD / long)) : null;
};

/**
 * The gap between a car and something else that `goal` stands in, too narrow for a body (G-2343): its `mouths`, past the car's
 * ends, there in the middle between two cars or close by a wall, and the `ways` in, from those of them by which a body gets
 * along to it. None told from where he stands: in by one place and not by the next, he turned at the mouth for as long as she
 * stood there. Null for a goal in none, with room off the car.
 */
const squeezeAt = (cars: readonly Standing[], solids: readonly Gap[], goal: P2): { readonly mouths: readonly P2[]; readonly ways: readonly P2[] } | null => {
  const beside = cars.filter((c) => c.gap(goal) < OFF);
  // By the nearest: by two cars the mouths are as near her, and he went to and fro between them.
  const car = beside.find((c) => beside.every((d) => c.gap(goal) <= d.gap(goal)));
  const gaps = cars.map((c) => c.gap);
  const all = [...gaps, ...solids];
  const by = car?.by(goal);
  if (!car || !by || fits(all, by.off)) return null;
  const near = all.map((g) => (g === car.gap ? SQUEEZE : BODY_RADIUS));
  const room = (p: P2, by = all): boolean => offThem(by, near, p) !== null;
  const sides = [...cars.map((c) => (beside.includes(c) ? c.sides : c.gap)), ...solids];
  const [mouths, ways]: [P2[], P2[]] = [[], []];
  for (const { at, on } of by.ends) {
    const here = car.gap(at);
    const k = Math.min(OFF, ...all.flatMap((g, i) => (g === car.gap ? [] : [i < cars.length ? (here + g(at)) / 2 : here + g(at) - OFF_WALL]))) - here;
    const p = { x: at.x + by.out.x * k + on.x * OFF, z: at.z + by.out.z * k + on.z * OFF };
    if (!fits(all, p)) continue;
    mouths.push(p);
    const mouth = { x: at.x + on.x * COMES_IN, z: at.z + on.z * COMES_IN };
    if (room(goal) && room(at) && room(mouth, sides) && fitsPast(gaps, p, goal, goal, SQUEEZE) && fitsPast(solids, p, goal, goal)) ways.push(p);
  }
  return { mouths, ways };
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

/** The first piece of the way to that of the corners `reached` nearest `last`, of those as near the one with the shortest way to it; `from` itself at it. */
const nearestTo = (last: P2, corners: readonly P2[], reached: readonly Piece[], from: P2): P2 | null => {
  const off = (r: Piece): number => apart(corners[r.at]!, last);
  const nearest = Math.min(...reached.map(off));
  const near = reached.filter((r) => off(r) < nearest + AS_NEAR);
  const at = near.find((r) => near.every((q) => r.cost <= q.cost));
  return at ? (at.first ?? from) : null;
};

/**
 * The first piece of the shortest way from `from` over the `corners` to `last`, the last of them, or with `onward` to where that
 * leads on from any of them; or to the first of the corners `stand`, where none leads to `last`, and `from` itself at it. With no
 * way, where to `wait`: the nearest to `last` he gets to of the `calm` corners (G-2365). A*
 * with each piece looked at (`open`) only when the way by it is the next shortest (G-2344): by a queue of six cars most of the
 * 300 between their corners never are, and a look goes along the ground.
 */
const firstPiece = (from: P2, corners: readonly P2[], last: P2, open: (a: P2, b: P2) => boolean, onward: ((p: P2) => Onward | null) | null, stand: readonly P2[], calm: readonly P2[]): { readonly way: P2 | null; readonly wait: P2 | null } => {
  const reached: Piece[] = [];
  const left: Piece[] = [];
  const done = corners.map(() => false);
  const add = (at: number, via: P2, cost: number, first: P2 | null): void => void left.push({ at, from: via, cost, first, least: cost + Math.max(0, apart(corners[at]!, last) - (onward ? IN_CELLS : 0)) });
  // At a corner already, the way's first piece is the one on from it.
  for (const [i, p] of corners.entries()) add(i, from, apart(from, p), apart(from, p) < AT_CORNER ? null : p);
  let [way, length]: [P2 | null, number] = [null, Infinity];
  for (;;) {
    let best = -1;
    for (let i = 0; i < left.length; i++) if (best < 0 || left[i]!.least < left[best]!.least) best = i;
    const piece = left[best];
    if (!piece || piece.least >= length) return { way, wait: way ? null : nearestTo(last, corners, reached, from) };
    left[best] = left[left.length - 1]!;
    left.pop();
    const p = corners[piece.at]!;
    if (done[piece.at] || (piece.first && !open(piece.from, p))) continue;
    done[piece.at] = true;
    if (calm.includes(p)) reached.push(piece);
    if (!onward && p === last) return { way: piece.first ?? last, wait: null };
    if (stand.includes(p)) return { way: piece.first ?? from, wait: null };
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
 * round them. One nearer a car than a body is wide he walks up to, and into a gap the cars left her from its mouth, along its
 * middle (`squeezeAt`, G-2343). With `to` in a car, or in a gap he gets in by neither mouth or not to the one he could, to the
 * place nearest it he gets to and can stand at, and there he stays. Null where the cars and the walls leave no way.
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
  const inCar = gaps.some((g) => g(last) === 0);
  if ((to !== last || !gaps.some((g) => g(last) < OFF)) && fitsPast(gaps, from, to, last)) return to;
  // The walls and the parked cars there, as wide as a body: the steering's straight walk is a line, and led him by a corner with a wall 0.3 m off it.
  const { walls, parked } = solidGaps(ctx, from, CARS_NEAR + QUEUE, from.y);
  const all = [...gaps, ...walls, ...parked];
  const gap = inCar ? null : squeezeAt(cars, [...walls, ...parked], last);
  const ways = gap?.ways ?? [];
  const shut = inCar || (gap !== null && ways.length === 0);
  const straight = (a: P2, b: P2): boolean => straightWalk(ctx.world, onFloor(ctx, from, a), onFloor(ctx, from, b));
  const open = (a: P2, b: P2): boolean => (b.x === last.x && b.z === last.z && (gap || inCar) ? ways.includes(a) : fitsPast(all, a, b, last)) && straight(a, b);
  for (const w of ways) {
    const on = alongPiece(from, w, last);
    if (on) return on;
  }
  if (to === last && open(from, last)) return to;
  const corners = [...cars.flatMap((c) => c.corners).filter((p) => fits(all, p)), ...(gap?.mouths ?? [])];
  // To wait at, those the cars do not push him off.
  const calm = corners.filter((p) => cars.every((c) => c.push(p) >= BODY_RADIUS));
  const nearest = Math.min(...calm.map((p) => apart(p, last)));
  const stand = shut ? calm.filter((p) => apart(p, last) < nearest + AS_NEAR) : [];
  const onward = shut ? null : goal && ((p: P2): Onward | null => stepOn(ctx, onFloor(ctx, from, p), goal));
  // With a car on the steering's step from every corner too, the way to the step from here at least.
  const { way, wait } = firstPiece(from, goal || shut ? corners : [...corners, last], last, open, onward, stand, calm);
  return way ?? (goal && roundCars(ctx, from, to)) ?? (gap || inCar ? wait : null);
};
