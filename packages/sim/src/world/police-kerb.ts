import type { Pt } from "../content/lublin/roads";
import { onRoad } from "../content/lublin/roads";
import { inBuilding } from "../content/lublin/places";
import { type LanePath, lanePath } from "./police-lanes";
import { type Obstacle, SIDE_ROOM, meets, offWay, poseOn } from "./police-driver";

/*
 * A patrol car on a call stops by the kerb (ADR-0116 §4, `arrive`): the last stretch of its way moved to
 * the right as far as the carriageway keeps the car's right side on it, so the traffic behind it has
 * room to go by where the street is wide enough, and stands in its lane where it is not. Nor into a car parked there
 * (G-2150): it stops beside it, as far over as that one leaves it room.
 */

/** The stretch it moves over in and how far it is moved at most (m), tried every `STEP`. */
const STRETCH = 14;
const RAMP = 8;
const MOST = 2.4;
const STEP = 0.2;
/** Where along the last metres of the way the car's right side is read to stay on the carriageway (m back from the end). */
const PROBES = [0, 2.5, 5];
/** Its nose is read this far past its middle (m), a disc of its half width there: `tessen-hover`'s half length 2.3 m less its half width. */
const NOSE = 1.2;
/** No car farther than this from the way's end (m) is beside its last stretch or before its nose. */
export const PULL_REACH = 20;

const onCarriageway = (x: number, z: number): boolean => onRoad(x, z) && !inBuilding(x, z);

/** How far right of the way it is at `s` along it, moved over by `aside` at its end. */
const moved = (path: LanePath, s: number, aside: number): number => aside * Math.min(1, Math.max(0, s - (path.length - STRETCH)) / RAMP);

/** Does the car (`half` its half width) moving over by `aside` keep `SIDE_ROOM` from all of `parked`, up to its nose at the way's end? */
const clearOfParked = (path: LanePath, aside: number, half: number, parked: readonly Obstacle[]): boolean => {
  for (let d = NOSE; d >= -STRETCH; d -= 0.5) {
    const s = path.length + d;
    const on = offWay(path, s, moved(path, s, aside));
    const past = Math.max(0, d);
    const p = { x: on.x + on.tx * past, z: on.z + on.tz * past };
    if (parked.some((o) => meets(o, p, 0, half + SIDE_ROOM))) return false;
  }
  return true;
};

/**
 * The way with its last `STRETCH` moved right by as much as the car's right side (`half` m right of its middle) stays on the
 * carriageway, clear of the cars `parked` there.
 */
export const pullOver = (path: LanePath, half: number, parked: readonly Obstacle[] = []): LanePath => {
  if (path.length < STRETCH + 1) return path;
  let aside = 0;
  for (let a = STEP; a <= MOST + 1e-9; a += STEP) {
    const fits = PROBES.every((back) => {
      const p = poseOn(path, path.length - back);
      return onCarriageway(p.x + p.tz * (a + half), p.z - p.tx * (a + half));
    });
    if (!fits || !clearOfParked(path, a, half, parked)) break;
    aside = a;
  }
  if (aside === 0) return path;
  const from = path.length - STRETCH;
  const points: Pt[] = [];
  const speeds: number[] = [];
  path.points.forEach((p, k) => {
    if (path.cum[k]! >= from) return;
    points.push(p);
    speeds.push(path.speeds[k]!);
  });
  const speed = path.speeds[path.speeds.length - 1] ?? 0;
  for (let s = from; s <= path.length + 1e-9; s += 1) {
    const p = poseOn(path, s);
    const by = moved(path, s, aside);
    points.push([p.x + p.tz * by, p.z - p.tx * by]);
    speeds.push(speed);
  }
  return lanePath(points, speeds, path.cost);
};
