import type { Pt } from "../content/lublin/roads";
import { onRoad } from "../content/lublin/roads";
import { inBuilding } from "../content/lublin/places";
import { type LanePath, lanePath } from "./police-lanes";
import { poseOn } from "./police-driver";

/*
 * A patrol car on a call stops by the kerb (ADR-0116 §4, `arrive`): the last stretch of its way moved to
 * the right as far as the carriageway keeps the car's right side on it, so the traffic behind it has
 * room to go by where the street is wide enough, and stands in its lane where it is not.
 */

/** The stretch it moves over in and how far it is moved at most (m), tried every `STEP`. */
const STRETCH = 14;
const RAMP = 8;
const MOST = 2.4;
const STEP = 0.2;
/** Where along the last metres of the way the car's right side is read to stay on the carriageway (m back from the end). */
const PROBES = [0, 2.5, 5];

const onCarriageway = (x: number, z: number): boolean => onRoad(x, z) && !inBuilding(x, z);

/** The way with its last `STRETCH` moved right by as much as the car's right side (`half` m right of its middle) stays on the carriageway. */
export const pullOver = (path: LanePath, half: number): LanePath => {
  if (path.length < STRETCH + 1) return path;
  let aside = 0;
  for (let a = STEP; a <= MOST + 1e-9; a += STEP) {
    const fits = PROBES.every((back) => {
      const p = poseOn(path, path.length - back);
      return onCarriageway(p.x + p.tz * (a + half), p.z - p.tx * (a + half));
    });
    if (!fits) break;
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
    const by = aside * Math.min(1, (s - from) / RAMP);
    points.push([p.x + p.tz * by, p.z - p.tx * by]);
    speeds.push(speed);
  }
  return lanePath(points, speeds, path.cost);
};
