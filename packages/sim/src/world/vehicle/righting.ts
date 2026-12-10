import type { BodySpec, VehicleSpec } from "@seki/core";
import { DRIVE_OVER, restHeight } from "./body";
import { bodyUnder } from "./body-ground";
import { FORWARD, type Quat, UP, type V3, dot, fromYaw, length, qmul, scale, slerp, toWorld, v3 } from "./frame";
import type { CarState, Righting } from "./state";
import { type CarGround, groundNormal } from "./suspension";

/*
 * An overturned car back onto its wheels (G-1158 round 2, the user's decision of 6.12: "it lies, then
 * stands on its wheels"). The pattern: the open-world game's flip recovery ("unflip": a car on its
 * side or roof, all but still for a while, turns itself back onto its wheels). Unlike the games that
 * teleport it upright or ask for a key, it turns where it lies, smoothly (a quaternion's spherical
 * interpolation eased in and out, its centre lifted just so far that no corner of its box goes under
 * the ground's plane), and every car the same, hers and the ones nobody drives: nothing jumps in the
 * picture. The solids push it off a wall after each step (`collideSolids`); `catchFallen` stays the
 * net under the map, not the way back. Where it turns upright (round 4) is the racing game's safe
 * spot: the ground sampled under its whole outline, the nearest spot where its box fits on one level,
 * reached by a level shift within the turn, not a respawn at the track's last checkpoint, and sought
 * with its constraints relaxed in turn (round 6, constraint relaxation: a spawn finder's margin let
 * down, then its radius widened, until a spot fits); past two turns that leave it lying again it gives
 * up and lies, as the games' net against a flip loop, unless someone drives it.
 */

/** Its up farther from the vertical than this (cos 60°): it lies on its side or its roof. */
const TILT = 0.5;
/**
 * Its up farther from the vertical than this (cos 37°, the steepest ground it turns upright onto,
 * `LEVEL`) with a wheel off the ground: it leans on two wheels and the edge of its body, not on its
 * wheels (G-1158 round 3). On a kerb with a wheel in the air it stands nearly level, past this.
 */
const LEAN = 0.8;
/** Seconds it lies overturned and all but still before it turns, and the seconds the turn takes. */
export const RIGHTING = { wait: 3, turn: 1 } as const;
/** All but still: slower than this (m/s) and turning slower than this (rad/s). */
const STILL = { v: 0.5, w: 0.5 } as const;
/** Ground steeper than this (cos) under it: it turns upright to the vertical, not onto the slope. */
const LEVEL = LEAN;
/** Its turn's level shift to where its box fits on one level, tried in steps of `step` m in eight ways. */
const SPOT = { step: 0.5, ways: 8 } as const;
/**
 * The search for that spot, its constraints relaxed in turn until one fits (`spotFor`): first within
 * `reach` m with a `margin` round its outline (round 5: set down with its side a hand's breadth from a
 * ledge's edge, it slid off it again), the margin let down to none, then farther (round 6: a van's
 * outline with the margin fitted on no level within 2.5 m of a ledge askew to it; turned where it lay,
 * its box half in the step's face, it lay again and turned again without end).
 */
const SEARCH = [
  { reach: 2.5, margin: 0.3 },
  { reach: 2.5, margin: 0.15 },
  { reach: 2.5, margin: 0 },
  { reach: 5, margin: 0.3 },
  { reach: 5, margin: 0 },
] as const;
/** Turns back it takes without standing on its wheels in between before it gives up (`gaveUp`). */
const TRIES = 2;

/** The turn's share done `t` seconds in, eased in and out (smoothstep). */
const eased = (t: number): number => {
  const u = t / RIGHTING.turn;
  return u * u * (3 - 2 * u);
};

/** It lies on its side or its roof, or leans on its body with a wheel off the ground: it does not stand on its wheels. */
export const overturned = (car: CarState): boolean => {
  const up = toWorld(car.q, UP).y;
  return up < TILT || (up < LEAN && car.wheels.some((w) => w.contact === null));
};

/** Its heading: where its front points, or on its nose or its tail where its roof does. */
const headingOf = (q: Quat): number => {
  const f = toWorld(q, FORWARD);
  if (Math.hypot(f.x, f.z) > 0.3) return Math.atan2(f.x, f.z);
  const u = toWorld(q, UP);
  const h = f.y < 0 ? u : scale(u, -1);
  return Math.atan2(h.x, h.z);
};

/** The rotation that turns the world's up onto `n`, about a level axis. */
const tiltOnto = (n: V3): Quat => {
  const axis = v3(n.z, 0, -n.x);
  const l = length(axis);
  if (l < 1e-9) return { w: 1, x: 0, y: 0, z: 0 };
  const half = Math.acos(Math.min(1, n.y)) / 2;
  const k = Math.sin(half) / l;
  return { w: Math.cos(half), x: axis.x * k, y: 0, z: axis.z * k };
};

/** The height its centre needs at rotation `q` for every corner of its box to be on or over the ground's plane (`ground` under it, normal `n`). */
const clearAt = (spec: BodySpec, q: Quat, ground: number, n: V3): number => {
  const { x, y, z } = spec.half;
  let low = Infinity;
  for (const cy of [-spec.comHeight, 2 * y - spec.comHeight]) {
    for (const cx of [-x, x]) for (const cz of [-z, z]) low = Math.min(low, dot(toWorld(q, v3(cx, cy, cz)), n));
  }
  return ground - low / n.y;
};

/** The ground's plane at (x, z) (its height and normal, upright past `LEVEL`), the ground under (x, z) read from height `from`. */
const planeAt = (g: CarGround, x: number, z: number, from: number): { ground: number; n: V3 } => {
  const ground = g.heightAt(x, z, from);
  const slope = groundNormal(g, x, z, ground);
  return { ground, n: slope.y >= LEVEL ? slope : UP };
};

/**
 * The ground's plane at (x, z) if the ground under its whole outline upright at heading `yaw` and
 * `margin` round it (its corners, the middles of its sides and its centre) keeps within the step a car
 * drives over of it: its box fits there on one level. Null over a ledge, a box half on each level.
 */
const fitAt = (g: CarGround, spec: BodySpec, yaw: number, at: V3, from: number, margin: number): { ground: number; n: V3 } | null => {
  const { x, z } = at;
  const plane = planeAt(g, x, z, from);
  const { ground, n } = plane;
  for (const i of [-1, 0, 1]) {
    for (const k of [-1, 0, 1]) {
      const d = toWorld(fromYaw(yaw), v3(i * (spec.half.x + margin), 0, k * (spec.half.z + margin)));
      if (Math.abs(g.heightAt(x + d.x, z + d.z, from) - (ground - (n.x * d.x + n.z * d.z) / n.y)) > DRIVE_OVER) return null;
    }
  }
  return plane;
};

/** Its turn from where it lies at heading `yaw` onto the plane `at` (its height `ground`, normal `n`, its level shift there). */
const turnOnto = (car: CarState, spec: BodySpec, yaw: number, at: { ground: number; n: V3; shift: V3 }): Righting => {
  const { ground, n, shift } = at;
  const sunk = Math.max(0, clearAt(spec, car.q, planeUnder(ground, n, shift, 1), n) - car.pos.y);
  return { from: car.q, to: qmul(tiltOnto(n), fromYaw(yaw)), y0: car.pos.y, sunk, ground, n, shift, t: 0 };
};

/**
 * Its centre's height `s` of the way through its turn `r` (eased), at rotation `q`: from where it was to
 * its rest over the ground, never lower than its box needs (less what of its box lay sunk at the start,
 * let out as it turns).
 */
const centreAt = (spec: VehicleSpec, r: Righting, q: Quat, s: number): number => {
  const rest = r.ground + restHeight(spec) / r.n.y;
  return Math.max(r.y0 + (rest - r.y0) * s, clearAt(spec, q, planeUnder(r.ground, r.n, r.shift, 1 - s), r.n) - r.sunk * (1 - s));
};

/**
 * Of its turn (G-1198): how many of its poses are read for a sweep through the ground (`sweeps`), how
 * much deeper than at its start a point of its body may go into the ground in one (m: the floor's
 * points sink as much on their springs), and how many turns one search reads at most (a ledge all
 * round: past them it takes the nearest spot that fits, as before).
 */
const SWEEP = { poses: 16, give: 0.1, reads: 48 } as const;

/**
 * Its turn `r` sweeps its body through the ground (G-1198): a pose of it (`SWEEP.poses` along it) with a
 * point of its floor or its roof deeper in the ground than `lay` (the deepest at its start, let out as
 * it turns) and `SWEEP.give`. The turn is kinematic, its contacts off (`stepRighting`), so its path is
 * tested before it is taken: a moving body against the static world sampled along its motion (Ericson,
 * "Real-Time Collision Detection", 5.5, dynamic intersection tests; a step's solid is wider than the
 * way between two poses, so none is passed through unseen). Unlike continuous collision detection,
 * which cuts the motion at its first contact, the spot is rejected and the search moves on: hung nose
 * down on a step's edge, turned onto either level, its box swept through the step's face.
 */
const sweeps = (car: CarState, spec: VehicleSpec, g: CarGround, r: Righting, lay: number): boolean => {
  for (let k = 1; k <= SWEEP.poses; k++) {
    const s = k / SWEEP.poses;
    const q = slerp(r.from, r.to, s);
    const pos = v3(car.pos.x + r.shift.x * s, centreAt(spec, r, q, s), car.pos.z + r.shift.z * s);
    if (bodyUnder(car.model, spec, { pos, q }, g) > lay * (1 - s) + SWEEP.give) return true;
  }
  return false;
};

/**
 * Where it turns upright (G-1158 round 4): the nearest spot to its centre, level within the search's
 * reach, where its box fits on one level with the search's margin (`fitAt`) and its turn there is one
 * `take` takes, a change of level, up or down, counting as far as the level way: it stays on the level
 * under its centre where it can (round 5: turned down onto the lower level, its box swept through the
 * step's face). The search relaxed in turn (`SEARCH`) until a spot fits; with none, null. Its turn there.
 */
const spotFor = (car: CarState, spec: BodySpec, g: CarGround, yaw: number, take: (turn: Righting) => boolean): Righting | null => {
  const from = car.pos.y;
  const here = g.heightAt(car.pos.x, car.pos.z, from);
  for (const { reach, margin } of SEARCH) {
    let best: Righting | null = null;
    let cost = Infinity;
    for (let r = 0; r <= reach + 1e-9 && r < cost; r += SPOT.step) {
      for (let k = 0; k < (r === 0 ? 1 : SPOT.ways); k++) {
        const a = (2 * Math.PI * k) / SPOT.ways;
        const shift = v3(r * Math.sin(a), 0, r * Math.cos(a));
        const fit = fitAt(g, spec, yaw, v3(car.pos.x + shift.x, 0, car.pos.z + shift.z), from, margin);
        const c = fit ? r + Math.abs(fit.ground - here) : Infinity;
        if (!fit || c >= cost) continue;
        const turn = turnOnto(car, spec, yaw, { ...fit, shift });
        if (take(turn)) [best, cost] = [turn, c];
      }
    }
    if (best) return best;
  }
  return null;
};

/**
 * Its turn back onto its wheels: to the nearest spot that fits whose turn does not sweep its body
 * through the ground (G-1198), read for `SWEEP.reads` turns at most; with none, the nearest that fits
 * (as before); with none, where it lies, on the ground under its centre.
 */
const turnFor = (car: CarState, spec: VehicleSpec, g: CarGround, yaw: number): Righting => {
  const lay = Math.max(0, bodyUnder(car.model, spec, car, g));
  let reads = 0;
  const clear = (turn: Righting): boolean => reads++ < SWEEP.reads && !sweeps(car, spec, g, turn, lay);
  return spotFor(car, spec, g, yaw, clear) ?? spotFor(car, spec, g, yaw, () => true) ?? turnOnto(car, spec, yaw, { ...planeAt(g, car.pos.x, car.pos.z, car.pos.y), shift: v3(0, 0, 0) });
};

/** It turned back onto its wheels `TRIES` times without standing on them since: it lies on, and may sleep, until something moves it (`wake`). */
export const gaveUp = (car: CarState): boolean => !car.righting && (car.rightings?.n ?? 0) >= TRIES;

/**
 * Counts the seconds a car on wheels lies overturned and all but still; at `RIGHTING.wait` its turn
 * begins, unless it gave up (`gaveUp`) with nobody at its wheel: one someone drives always turns back
 * (round 5, the decision of 6.12: her car stands on its wheels again, she never lies in it for good).
 * And how long it has stood since its last turn: past `RIGHTING.wait` on its wheels the turn held,
 * its tries start anew.
 */
export const watchOverturn = (car: CarState, spec: VehicleSpec, g: CarGround, dt: number, driven: boolean): void => {
  if (car.hover) return;
  const lying = overturned(car);
  const tries = car.rightings;
  if (tries) tries.stood = lying ? 0 : tries.stood + dt;
  if (tries && tries.stood >= RIGHTING.wait) delete car.rightings;
  if (!lying || (gaveUp(car) && !driven) || length(car.vel) > STILL.v || length(car.ang) > STILL.w) {
    if (car.overturned !== undefined) delete car.overturned;
    return;
  }
  car.overturned = (car.overturned ?? 0) + dt;
  if (car.overturned < RIGHTING.wait) return;
  delete car.overturned;
  car.rightings = { n: (car.rightings?.n ?? 0) + 1, stood: 0 };
  car.righting = turnFor(car, spec, g, headingOf(car.q));
};

/** The height of the plane through `ground` (normal `n`) under its centre with `k` of its level shift still to go. */
const planeUnder = (ground: number, n: V3, shift: V3, k: number): number => ground + ((n.x * shift.x + n.z * shift.z) * k) / n.y;

/**
 * A step of its turn, if one is under way (returns true then): its rotation eased from where it lay to
 * upright on the ground's plane where its box fits, its centre shifted level there by the same share
 * and from where it was to its rest over the ground, never lower than its box needs (less what of its
 * box lay sunk at the start, let out as it turns), still. The driver's controls wait for its end. A
 * knock in the meantime (it moves again after the step that stilled it) ends the turn where it is: the
 * body takes the blow and lies until still. Nothing in the game knocks it yet (`collideTraffic` and
 * `collideSolids` only push a still car aside); a car's blow on a car would.
 */
export const stepRighting = (car: CarState, spec: VehicleSpec, dt: number): boolean => {
  const r = car.righting;
  if (!r) return false;
  if (length(car.vel) > STILL.v || length(car.ang) > STILL.w) {
    delete car.righting;
    return false;
  }
  const s0 = eased(r.t);
  r.t = Math.min(RIGHTING.turn, r.t + dt);
  const s = eased(r.t);
  car.q = slerp(r.from, r.to, s);
  const y = centreAt(spec, r, car.q, s);
  // Shifted by the step's share of its level shift, not set: the solids' push off a wall stays.
  car.pos = v3(car.pos.x + r.shift.x * (s - s0), y, car.pos.z + r.shift.z * (s - s0));
  car.vel = v3(0, 0, 0);
  car.ang = v3(0, 0, 0);
  car.hold = null;
  // Its tyres set down with no slip of before (round 6: a slip angle carried from the fall pushed it,
  // still and with no throttle, ever faster off the ledge it was set down by).
  for (const w of car.wheels) [w.omega, w.alpha] = [0, 0];
  if (r.t >= RIGHTING.turn) {
    delete car.righting;
    car.still = 0;
  }
  return true;
};
