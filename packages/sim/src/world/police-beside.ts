import { bodySpec } from "@seki/core";
import { BRAKE, LOOK_ON, type Obstacle, PASS_SPEED, STOP_GAP, meets, offWay, poseOn } from "./police-driver";
import type { LanePath } from "./police-lanes";
import { offIts } from "./police-round";
import { type CarState, forwardSpeed } from "./vehicle/state";

/*
 * What stands beside a unit's way and in its car's all the same (G-1803): out of a bend its car runs up to a metre off its
 * way, and `gapAhead` reads the way, not the car. It drove on along a way that was clear into the corner of a car pulled over
 * for it, or of one waiting in the lane beside (6-18 kJ). There it slows down to the speed it steers back onto its line at
 * (`PASS_SPEED`), never to a stop: standing it does not steer.
 */

/** Its nose is back on its line this far on (m), its place off it running out evenly. */
const BACK_ON = 10;
/** Nearer than this beside its body (m) it would touch: less than `SIDE_ROOM`, which it keeps from what its way passes. */
const TOUCH = 0.15;
/** Where one driving is read (s): now and a moment on. */
const SOON = [0, 0.5, 1] as const;

/** The most it may drive now (m/s) for the vehicles in the way of its car on its way back to its line `aside` of the way; Infinity with none. */
export const besideSpeed = (car: CarState, path: LanePath, along: number, aside: number, obstacles: readonly Obstacle[]): number => {
  const half = bodySpec(car.model).half;
  const v = Math.max(0, forwardSpeed(car));
  // Its nose's place off its line: turned out yet it is further off than its middle.
  const { side, turned } = offIts(car, path, along);
  const off = side + turned * half.z - aside;
  const reach = half.z + LOOK_ON + (v * v) / (2 * BRAKE);
  let gap = Infinity;
  for (const o of obstacles) {
    const room = half.x + (o.beside ?? TOUCH);
    if (o.yaw === undefined || Math.abs(o.x - car.pos.x) > reach + o.l + 4 || Math.abs(o.z - car.pos.z) > reach + o.l + 4) continue;
    // Beside its body already it would touch it on its way back to its line: by it as slowly.
    for (let d = -half.z; d < half.z; d += 0.5) if (meets(o, offWay(path, along + d, side + turned * d), 0, room)) gap = 0;
    // From its nose on.
    for (let d = half.z; d <= Math.min(reach, half.z + BACK_ON) && d - half.z < gap; d += 0.5) {
      const p = offWay(path, along + d, aside + off * (1 - (d - half.z) / BACK_ON));
      if (SOON.some((t) => meets(o, p, t, room))) gap = d - half.z;
    }
  }
  return gap === Infinity ? Infinity : Math.max(PASS_SPEED, Math.sqrt(2 * BRAKE * Math.max(0, gap - STOP_GAP)));
};

/** A vehicle this far off the way (m) is in the lane beside it: nearer it is on its own, farther two lanes off. */
const LANE_BESIDE = { from: 1.5, to: 5 } as const;

/** Is one of the vehicles in the lane beside the way, within `ahead` m on along it? There it takes no corner wide into that lane (G-1803). */
export const takenBeside = (path: LanePath, along: number, ahead: number, obstacles: readonly Obstacle[]): boolean =>
  obstacles.some((o) => {
    if (o.yaw === undefined) return false;
    for (let d = 0; d <= ahead; d += 2) {
      const p = poseOn(path, along + d);
      const [dx, dz] = [o.x - p.x, o.z - p.z];
      const off = Math.abs(dx * p.tz - dz * p.tx);
      if (Math.abs(dx * p.tx + dz * p.tz) <= 1 && off > LANE_BESIDE.from && off < LANE_BESIDE.to) return true;
    }
    return false;
  });
