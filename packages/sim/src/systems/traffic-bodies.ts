import { TRAFFIC_ROUTES, routesLeftCheck } from "../content/traffic";
import type { Entity, VehicleState } from "../world/components";
import { pointOn } from "../content/traffic-lane";
import { mayMeet } from "./traffic-body-stretches";
import { onEntry } from "./traffic-round-entries";

/**
 * Two vehicles whose lanes run apart but whose bodies would meet (G-744). Oncoming traffic, and
 * crossing traffic whose ways never come close, keeps to its lane; but a body turns at once with
 * its lane at a bend and its ends swing out by up to its length, and two lanes of a narrow street
 * leave less room than two vans take. Their margin was a few centimetres: a lane moved by one, or
 * a vehicle there a second earlier, and they drove into each other. So both read where their bodies
 * go along their lanes, not their lanes alone.
 */

export type Vehicle = Entity & { vehicle: VehicleState };

/**
 * A body's radius and the margin a vehicle keeps beside it (m): rule of the game, beside one it drives round (art. 23 ust. 1 pkt 2 PoRD, no number).
 * Here, not in `traffic-yield.ts`: the walkers read them too (`ai/van-way.ts`).
 */
export const BODY = 0.38;
export const SIDE_MARGIN = 0.35;
/** Room the bodies leave each other (m): rule of the game, the bodies' own touch (art. 19 ust. 2 pkt 3 PoRD keeps the gap). */
const BODY_GAP = 0.1;
/** Steps along a route a body is read at (m): reckoning. */
const STEP = 1;
/** A body is read this far past a bend too (m): reckoning. */
const PAST_BEND = 0.01;

/**
 * A body `at` metres ahead along its route: the centre of the box it sweeps on its way from halfway
 * back to the body before to halfway on to the next, the way it faces, and how much longer than the
 * body that box reaches each way (m).
 */
type Body = { readonly at: number; readonly x: number; readonly z: number; readonly fx: number; readonly fz: number; readonly more: number };
type Half = VehicleState["half"];

/** How far a body reaches along the unit axis (ux, uz) from its centre. */
const radius = (b: Body, h: Half, ux: number, uz: number): number =>
  (h.l + b.more + BODY_GAP / 2) * Math.abs(b.fx * ux + b.fz * uz) + (h.w + BODY_GAP / 2) * Math.abs(b.fz * ux - b.fx * uz);

/** Is (ux, uz) an axis that separates the two bodies? */
const separates = (p: Body, hp: Half, q: Body, hq: Half, ux: number, uz: number): boolean =>
  Math.abs((q.x - p.x) * ux + (q.z - p.z) * uz) >= radius(p, hp, ux, uz) + radius(q, hq, ux, uz);

/** Do two bodies overlap: no axis of either separates them? */
const overlap = (p: Body, hp: Half, q: Body, hq: Half): boolean =>
  !separates(p, hp, q, hq, p.fz, -p.fx) && !separates(p, hp, q, hq, p.fx, p.fz) && !separates(p, hp, q, hq, q.fz, -q.fx) && !separates(p, hp, q, hq, q.fx, q.fz);

/** Arc lengths of a route's bends (its inner points), worked out once per route, again once it left and came back (ADR-0115 B3c8b3b). */
const bendsOf = new Map<number, readonly number[]>();
const bendsCheck = routesLeftCheck((kept) => {
  for (const route of bendsOf.keys()) if (!kept(route)) bendsOf.delete(route);
});
export const bends = (route: number): readonly number[] => {
  bendsCheck();
  let out = bendsOf.get(route);
  if (out) return out;
  const pts = TRAFFIC_ROUTES[route]!.points;
  const acc: number[] = [];
  let s = 0;
  for (let i = 1; i + 1 < pts.length; i++) acc.push((s += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1])));
  bendsOf.set(route, (out = acc));
  return out;
};

/** The first of the sorted arc lengths `at` past `s`. */
const firstPast = (at: readonly number[], s: number): number => {
  let [lo, hi] = [0, at.length];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (at[mid]! <= s) lo = mid + 1;
    else hi = mid;
  }
  return lo;
};

/** A vehicle's bodies ahead, the box round their centres, and what they were read for. */
interface Sweep {
  readonly route: number;
  readonly s: number;
  readonly aside: number;
  readonly to: number;
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly bodies: readonly Body[];
  readonly box: { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number };
  /** The `era` it was read in. */
  readonly era: number;
}

/**
 * Each vehicle's sweeps, one for each reach it was read to where it stands, read again only once it has moved or turned:
 * every vehicle near it reads it in a step, to its stopping reach, to `CROSS_LOOK` or to none. Of the sweeps read again
 * with one kept for the last reach alone, three of five were the same place to another reach (G-1771: the siren at Grafa).
 */
const sweeps = new WeakMap<Vehicle, Sweep[]>();
/**
 * Grows once routes went back to ghosts (ADR-0115 B3c8d, v1682): a sweep of an earlier era is read again, since its
 * route may have come back with other pieces. A weak map lists no vehicle, so every sweep goes, not those of the routes
 * that left alone; a route back as it was gives the same bodies.
 */
let era = 0;
const sweepsCheck = routesLeftCheck(() => void era++);

/** Was the sweep read where the vehicle stands now, in this era? */
const readHere = (k: Sweep, v: Vehicle): boolean =>
  k.era === era && k.route === v.vehicle.route && k.s === v.vehicle.s && k.aside === v.vehicle.aside && k.x === v.position.x && k.z === v.position.z && k.yaw === v.yaw;

/**
 * A vehicle's bodies along its route, `at` metres ahead of it: where it is, at every `STEP` of its
 * route up to `to` metres ahead, and just before and past each bend, where its body has turned and
 * swings out most. The steps lie where they lie on the route, not where it is: read from where it
 * happens to be, a narrow place where two bodies meet (one just past a bend) fell between the steps
 * every other frame, the place they met jumped by metres, and which of the two gave way changed
 * from frame to frame (G-768). Each body is as long as the way it covers to the bodies beside it,
 * so no place between two of them is missed either.
 */
const bodiesAhead = (v: Vehicle, to: number): Sweep => {
  const st = v.vehicle;
  sweepsCheck();
  const read = sweeps.get(v);
  const known = read?.find((k) => k.to === to);
  if (known && readHere(known, v)) return known;
  const lane = TRAFFIC_ROUTES[st.route]!;
  const end = Math.min(st.s + to, lane.length);
  const ats: number[] = [];
  for (let k = Math.floor(st.s / STEP) + 1; k * STEP <= end; k++) ats.push(k * STEP - st.s);
  const at = bends(st.route);
  for (let i = firstPast(at, st.s - PAST_BEND); i < at.length && at[i]! + PAST_BEND <= end; i++) {
    if (at[i]! - PAST_BEND > st.s) ats.push(at[i]! - PAST_BEND - st.s);
    ats.push(at[i]! + PAST_BEND - st.s);
  }
  ats.sort((p, q) => p - q);
  const out: Body[] = [];
  const add = (ahead: number, x: number, z: number, fx: number, fz: number, back: number, on: number) =>
    out.push({ at: ahead, x: x + (fx * (on - back)) / 2, z: z + (fz * (on - back)) / 2, fx, fz, more: (back + on) / 2 });
  add(0, v.position.x, v.position.z, Math.sin(v.yaw), Math.cos(v.yaw), 0, (ats[0] ?? 0) / 2);
  ats.forEach((a, i) => {
    // `lanePose` without the yaw no body reads: an arc tangent saved on every body (G-1651).
    const p = pointOn(lane.points, st.s + a);
    add(a, p.x + p.tz * st.aside, p.z - p.tx * st.aside, p.tx, p.tz, (a - (ats[i - 1] ?? 0)) / 2, ((ats[i + 1] ?? a) - a) / 2);
  });
  const box = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const b of out) {
    box.minX = Math.min(box.minX, b.x);
    box.maxX = Math.max(box.maxX, b.x);
    box.minZ = Math.min(box.minZ, b.z);
    box.maxZ = Math.max(box.maxZ, b.z);
  }
  const sweep = { route: st.route, s: st.s, aside: st.aside, to, x: v.position.x, z: v.position.z, yaw: v.yaw, bodies: out, box, era };
  sweeps.set(v, [...(read ?? []).filter((k) => readHere(k, v)), sweep]);
  return sweep;
};

/**
 * At least a body's share of how far apart two centres `bodiesMeet` still reads (its half diagonal a
 * `STEP` longer, half the gap): its length and width added, never under the diagonal. For a broad phase.
 */
export const bodySpan = (h: Half): number => h.l + STEP / 2 + h.w + BODY_GAP / 2;

/** A body's half diagonal a `STEP` longer, worked out once per size (a vehicle keeps its `half`): memoised, the same number. */
const diagonals = new WeakMap<Half, number>();
const diagonal = (h: Half): number => {
  let d = diagonals.get(h);
  if (d === undefined) diagonals.set(h, (d = Math.hypot(h.l + STEP / 2, h.w)));
  return d;
};

/**
 * Where the bodies of `a` driving up to `reachA` ahead and `b` up to `reachB` would meet: the
 * nearest of those places along each (m), or null if they do not.
 */
export const bodiesMeet = (a: Vehicle, reachA: number, b: Vehicle, reachB: number): { readonly a: number; readonly b: number } | null => {
  const [ha, hb] = [a.vehicle.half, b.vehicle.half];
  // Two bodies whose centres lie farther apart than both their half diagonals, each a `STEP` longer, do not touch.
  const apart = diagonal(ha) + diagonal(hb) + BODY_GAP;
  // One axis farther apart says so without the root: the distance is never under it.
  const [dx, dz, far] = [a.position.x - b.position.x, a.position.z - b.position.z, reachA + reachB + apart];
  if (Math.abs(dx) > far || Math.abs(dz) > far || Math.hypot(dx, dz) > far) return null;
  // Off the stretches where the two routes' bodies meet at all (stepped aside, a vehicle leaves its lane's).
  const [sa, sb] = [a.vehicle, b.vehicle];
  if (sa.aside === 0 && sb.aside === 0 && !mayMeet(sa.route, sa.s, sa.s + reachA, sb.route, sb.s, sb.s + reachB)) return null;
  const A = bodiesAhead(a, reachA);
  const B = bodiesAhead(b, reachB);
  if (A.box.maxX + apart < B.box.minX || B.box.maxX + apart < A.box.minX || A.box.maxZ + apart < B.box.minZ || B.box.maxZ + apart < A.box.minZ) return null;
  let [atA, atB] = [Infinity, Infinity];
  // Both sweeps run on along their ways (`at` grows): past where the bodies met, the rest of `B` changes nothing (G-1651).
  // A body of `A` off `B`'s box by more than `apart`, a metre to spare, overlaps none of `B`'s: its loop is skipped (G-1771).
  const [x0, x1, z0, z1] = [B.box.minX - apart - 1, B.box.maxX + apart + 1, B.box.minZ - apart - 1, B.box.maxZ + apart + 1];
  for (const p of A.bodies) {
    if (p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1) continue;
    for (const q of B.bodies) {
      if (p.at >= atA && q.at >= atB) break;
      if (Math.abs(p.x - q.x) > apart || Math.abs(p.z - q.z) > apart || !overlap(p, ha, q, hb)) continue;
      atA = Math.min(atA, p.at);
      atB = Math.min(atB, q.at);
    }
  }
  return atA === Infinity ? null : { a: atA, b: atB };
};

/**
 * Where the body of `v` driving up to `reach` ahead would first meet a car standing at (x, z) heading `yaw` (m along its way), or
 * null: it does not, or it is that near it already and drives on out of there (G-2151).
 */
export const bodyMeetsCar = (v: Vehicle, reach: number, car: { readonly x: number; readonly z: number; readonly yaw: number; readonly half: Half }): number | null => {
  const box: Body = { at: 0, x: car.x, z: car.z, fx: Math.sin(car.yaw), fz: Math.cos(car.yaw), more: 0 };
  const met = bodiesAhead(v, reach).bodies.find((b) => overlap(b, v.vehicle.half, box, car.half));
  return met && met.at > 0 ? met.at : null;
};

/** Hardest a vehicle brakes (m/s²): as `drive` lets it (rule of the game, art. 19 ust. 2 pkt 2 PoRD gives no number). */
export const HARD_BRAKE = 9;
/**
 * Within this of each other from where their bodies meet (m), the lower id goes first: a tie, held while both close in.
 * Rule of the game (ADR-0133 point 4.7: the code leaves a tie open, the game must be deterministic).
 */
const HOLD = 2;

/** Too close to where it meets another, at its speed, to stop short of it however hard it brakes. */
export const cannotStop = (v: Vehicle, at: number): boolean => at - STEP < (v.vehicle.v * v.vehicle.v) / (2 * HARD_BRAKE);

/**
 * Held on the end of a lane that runs on into none (in her sight, `drive` in the traffic system), or about to be: it
 * does not move off, so one waiting for it to clear a place waits for good.
 */
const heldOnEnd = (v: Vehicle): boolean => {
  const lane = TRAFFIC_ROUTES[v.vehicle.route]!;
  return !lane.ring && !lane.then && v.vehicle.s >= lane.length - STEP;
};

/**
 * Is `v`, `at` metres on, on the turn its lane ends in, out of a side street into the lane of another (`TrafficRoute.then`,
 * G-2288)? It then gives way to whoever drives along that street (art. 25 ust. 1 PoRD: turning, one gives way).
 */
export const turnsOut = (v: Vehicle, at: number): boolean => {
  const lane = TRAFFIC_ROUTES[v.vehicle.route]!;
  const arc = lane.then && lane.turns?.at(-1);
  return arc !== undefined && arc[1] > lane.length - STEP && v.vehicle.s + at > arc[0] - v.vehicle.half.l;
};

/**
 * Of two vehicles whose bodies meet `a` and `b` metres ahead of them, does `a` go first? One that
 * can no longer stop goes on; else the nearer one, by more than `HOLD`; else the lower id. The one
 * giving way slows down and only falls further behind, so the choice holds as both close in.
 */
export const goesFirst = (a: Vehicle, atA: number, b: Vehicle, atB: number): boolean => {
  const [on, onB] = [onEntry(a.vehicle.route, a.vehicle.s), onEntry(b.vehicle.route, b.vehicle.s)];
  const [out, outB] = [turnsOut(a, atA) && !on, turnsOut(b, atB) && !onB];
  // One standing short of the street it turns out into has stopped, however near: read as too late to stop, it kept the
  // street's standing for it, and itself for the street (G-2288).
  if (out !== outB && (out ? a.vehicle.v === 0 && atA > 0 : b.vehicle.v === 0 && atB > 0)) return outB;
  const [late, lateB] = [cannotStop(a, atA), cannotStop(b, atB)];
  if (late !== lateB) return late;
  // Of two too close to stop, not one held on its lane's end: it never clears the place (Mełgiewska × Andersa, G-1458).
  const [held, heldB] = [heldOnEnd(a), heldOnEnd(b)];
  if (held !== heldB) return heldB;
  // One whose body is already where they meet, in the other's way (on a bend, the other's arc sweeps its lane), goes on and clears it (G-1458).
  if ((atA <= 0) !== (atB <= 0)) return atA <= 0;
  // One already on its way in over a roundabout's lanes clears them, before one that still stops short of it (G-2327).
  if (on !== onB) return on;
  // One turning out of its lane's end gives way to one driving along the street it turns into (G-2288).
  if (out !== outB) return outB;
  if (Math.abs(atA - atB) > HOLD) return atA < atB;
  return a.id < b.id;
};
