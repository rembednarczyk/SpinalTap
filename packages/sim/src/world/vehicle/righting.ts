import type { BodySpec, VehicleSpec } from "@seki/core";
import { restHeight } from "./body";
import { FORWARD, type Quat, UP, type V3, dot, fromYaw, length, qmul, scale, slerp, toWorld, v3 } from "./frame";
import type { CarState } from "./state";
import { type CarGround, groundNormal } from "./suspension";

/*
 * An overturned car back onto its wheels (G-1158 round 2, the user's decision of 6.12: "it lies, then
 * stands on its wheels"). The pattern: the open-world game's flip recovery ("unflip": a car on its
 * side or roof, all but still for a while, turns itself back onto its wheels). Unlike the games that
 * teleport it upright or ask for a key, it turns where it lies, smoothly (a quaternion's spherical
 * interpolation eased in and out, its centre lifted just so far that no corner of its box goes under
 * the ground's plane), and every car the same, hers and the ones nobody drives: nothing jumps in the
 * picture. The solids push it off a wall after each step (`collideSolids`); `catchFallen` stays the
 * net under the map, not the way back.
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

/** Counts the seconds a car on wheels lies overturned and all but still; at `RIGHTING.wait` its turn begins. */
export const watchOverturn = (car: CarState, spec: VehicleSpec, g: CarGround, dt: number): void => {
  if (car.hover || !overturned(car) || length(car.vel) > STILL.v || length(car.ang) > STILL.w) {
    if (car.overturned !== undefined) delete car.overturned;
    return;
  }
  car.overturned = (car.overturned ?? 0) + dt;
  if (car.overturned < RIGHTING.wait) return;
  delete car.overturned;
  const ground = g.heightAt(car.pos.x, car.pos.z, car.pos.y);
  const slope = groundNormal(g, car.pos.x, car.pos.z, ground);
  const n = slope.y >= LEVEL ? slope : UP;
  const to = qmul(tiltOnto(n), fromYaw(headingOf(car.q)));
  const sunk = Math.max(0, clearAt(spec, car.q, ground, n) - car.pos.y);
  car.righting = { from: car.q, to, y0: car.pos.y, sunk, ground, n, t: 0 };
};

/**
 * A step of its turn, if one is under way (returns true then): its rotation eased from where it lay to
 * upright on the ground's plane, its centre from where it was to its rest over the ground, never lower
 * than its box needs (less what of its box lay sunk at the start, let out as it turns), still. The
 * driver's controls wait for its end. A knock in the meantime (another car's, `collideTraffic` after
 * the step: it moves again) ends the turn where it is: the body takes the blow and lies until still.
 */
export const stepRighting = (car: CarState, spec: VehicleSpec, dt: number): boolean => {
  const r = car.righting;
  if (!r) return false;
  if (length(car.vel) > STILL.v || length(car.ang) > STILL.w) {
    delete car.righting;
    return false;
  }
  r.t = Math.min(RIGHTING.turn, r.t + dt);
  const u = r.t / RIGHTING.turn;
  const s = u * u * (3 - 2 * u);
  car.q = slerp(r.from, r.to, s);
  const rest = r.ground + restHeight(spec) / r.n.y;
  const y = Math.max(r.y0 + (rest - r.y0) * s, clearAt(spec, car.q, r.ground, r.n) - r.sunk * (1 - s));
  car.pos = v3(car.pos.x, y, car.pos.z);
  car.vel = v3(0, 0, 0);
  car.ang = v3(0, 0, 0);
  car.hold = null;
  for (const w of car.wheels) w.omega = 0;
  if (r.t >= RIGHTING.turn) {
    delete car.righting;
    car.still = 0;
  }
  return true;
};
