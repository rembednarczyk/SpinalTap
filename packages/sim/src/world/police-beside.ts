import { bodySpec } from "@seki/core";
import { BRAKE, BRAKE_LAG, LOOK_ON, type Obstacle, PASS_SPEED, SIDE_ROOM, STOP_GAP, TURNS_IN, gapAhead, meets, offWay, poseOn, standing } from "./police-driver";
import type { LanePath } from "./police-lanes";
import { clearOfThem } from "./police-parked";
import { offIts } from "./police-round";
import { type clearOfMap, overIsClear } from "./police-solids";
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
/** Further than this off its line (m) it reads what the map has there too: nearer to it `overForSolids` has it clear of that. */
const OFF_LINE = 0.3;
/** Where one driving is read (s): now and a moment on. */
const SOON = [0, 0.5, 1] as const;

/** The gap from its nose to the first vehicle, or thing the map has there (`clear`), its car would touch from its place now on its way back to its line `aside` of the way (m); 0 with one beside its body, Infinity with none. */
const besideGap = (car: CarState, path: LanePath, along: number, aside: number, obstacles: readonly Obstacle[], clear?: typeof clearOfMap): number => {
  const half = bodySpec(car.model).half;
  const v = Math.max(0, forwardSpeed(car));
  // Its nose's place off its line: turned out yet it is further off than its middle.
  const { side, turned } = offIts(car, path, along);
  const [middle, nose] = [side - aside, side + turned * half.z - aside];
  // On a call by its middle, turned back to its line and further off than its nose, and by how far it drives on outward yet (`TURNS_IN`): out of
  // Kapucyńska's corner, its nose turned back, it ran 0.2 m further off, into a parked car (2.6 kJ).
  const at = clear && Math.abs(middle) > Math.abs(nose) ? middle : nose;
  const here = poseOn(path, along);
  const out = clear ? (car.vel.x * here.tz - car.vel.z * here.tx) * TURNS_IN : 0;
  const off = at + (at * out > 0 ? out : 0);
  const reach = half.z + LOOK_ON + (v * v) / (2 * BRAKE);
  let gap = Infinity;
  /** Its car's middle line `d` m on, on its way back to its line. */
  const back = (d: number): { x: number; z: number } => offWay(path, along + d, aside + off * (1 - (d - half.z) / BACK_ON));
  if (clear && Math.abs(off) > OFF_LINE)
    for (let d = half.z; d <= Math.min(reach, half.z + BACK_ON) && gap === Infinity; d += 0.5) {
      const p = back(d);
      if (!clear(p.x, p.z, half.x)) gap = d - half.z;
    }
  for (const o of obstacles) {
    const room = half.x + (o.beside ?? TOUCH);
    if (o.yaw === undefined || Math.abs(o.x - car.pos.x) > reach + o.l + 4 || Math.abs(o.z - car.pos.z) > reach + o.l + 4) continue;
    // Beside its body already it would touch it on its way back to its line: by it as slowly.
    for (let d = -half.z; d < half.z; d += 0.5) if (meets(o, offWay(path, along + d, side + turned * d), 0, room)) gap = 0;
    // From its nose on.
    for (let d = half.z; d <= Math.min(reach, half.z + BACK_ON) && d - half.z < gap; d += 0.5) {
      const p = back(d);
      if (SOON.some((t) => meets(o, p, t, room))) gap = d - half.z;
    }
  }
  return gap;
};

/** The most it may drive now (m/s) for the vehicles in the way of its car on its way back to its line `aside` of the way; Infinity with none. */
export const besideSpeed = (car: CarState, path: LanePath, along: number, aside: number, obstacles: readonly Obstacle[], clear?: typeof clearOfMap): number => {
  const gap = besideGap(car, path, along, aside, obstacles, clear);
  return gap === Infinity ? Infinity : Math.max(PASS_SPEED, Math.sqrt(2 * BRAKE * Math.max(0, gap - STOP_GAP)));
};

/**
 * Past one that waits by its way it goes slowly with this much beside it (m), the first where it may, and with the last as little to the map's solids: slowly
 * it keeps to its line within a few centimetres (`carriedOff`). A van waiting at Słowikowskiego's end leaves 0.145 m between it and the lamp there.
 */
const BY_ROOMS = [0.25, 0.17, 0.12] as const;
/** It keeps over in its lane for it by as much as this at most, by steps of this (m), as for a parked car. */
const BY_OVER = 0.3;
const BY_STEP = 0.05;

/** Those of the traffic driving there, each over all it drives in the next `time` s: moving over for one it moved into the way of the next one coming (G-2232). */
const drivenOver = (near: readonly Obstacle[], time: number): Obstacle[] =>
  near.flatMap((o) => (o.yaw === undefined || standing(o) ? [] : [{ ...o, x: o.x + (o.vx * time) / 2, z: o.z + (o.vz * time) / 2, vx: 0, vz: 0, l: o.l + (Math.hypot(o.vx, o.vz) * time) / 2 }]));

/** How a unit goes by those that wait by its way: how far aside of it (m), the most it may drive (m/s), and the obstacles it is held by yet: without those. */
export interface GoingBy {
  readonly over: number;
  readonly most: number;
  readonly near: readonly Obstacle[];
}

/**
 * How `car`, kept `over` m aside of its way, goes by the vehicles of the traffic waiting beside it nearer than `SIDE_ROOM` (G-2203): slowly, where it leaves
 * them `BY_ROOMS`, the `parked` ones and the map's solids theirs. Where Słowikowskiego turns back into Szkolna one waited for it to
 * drive off, 0.36 m beside its way, and it for that one: both stood for good. Nearer yet, or in its way, it stops short of it, as ever.
 */
export const goBy = (car: CarState, path: LanePath, along: number, over: number, near: readonly Obstacle[], parked: readonly Obstacle[]): GoingBy => {
  const waits = (o: Obstacle): boolean => !o.pass && standing(o) && !clearOfThem(car, path, along, [o], over);
  const them = near.filter(waits);
  if (them.length === 0) return { over, most: Infinity, near };
  const { x, z } = bodySpec(car.model).half;
  const v = Math.max(0, forwardSpeed(car));
  // The map's solids up to where the last of them is beside it: past it, it is over for those as ever.
  let to = z + LOOK_ON + (v * v) / (2 * BRAKE);
  while (to > 0 && !them.some((o) => meets(o, offWay(path, along + to, over), 0, x + SIDE_ROOM))) to -= 0.5;
  const steps = Math.round(BY_OVER / BY_STEP);
  const overs = [over, ...Array.from({ length: 2 * steps + 1 }, (_, k) => (k - steps) * BY_STEP).sort((a, b) => Math.abs(a - over) - Math.abs(b - over))];
  const driving = drivenOver(near, (to + z) / PASS_SPEED).filter((o) => clearOfThem(car, path, along, [{ ...o, beside: 0 }], over));
  for (const beside of BY_ROOMS) {
    const by = them.map((o) => ({ ...o, beside }));
    const others = [...parked, ...driving.map((o) => ({ ...o, beside }))];
    // On the place it keeps already, by the rest as ever.
    const at = overs.find((o) => clearOfThem(car, path, along, by, o) && (o === over || (clearOfThem(car, path, along, others, o) && overIsClear(path, along, to, o, Math.min(beside, TOUCH)))));
    if (at === undefined) continue;
    const gap = gapAhead(car, path, along, them, at, BRAKE_LAG);
    const most = gap === Infinity ? PASS_SPEED : Math.max(PASS_SPEED, Math.sqrt(2 * BRAKE * Math.max(0, gap - STOP_GAP)));
    return { over: at, most, near: near.filter((o) => !them.includes(o)) };
  }
  return { over, most: Infinity, near };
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
