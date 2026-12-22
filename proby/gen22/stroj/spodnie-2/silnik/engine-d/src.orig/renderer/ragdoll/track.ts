import type { StrikeTrackPoint, StruckPose, Vec3 } from "@seki/core";

/*
 * Reading the simulation's plan of a throw (`Transform.struck`, ADR-0118): the track's centre at a
 * time, when the body lands, and the road under it. The simulation's own reading
 * (`strike-run.ts`) is the same linear interpolation; the engine does not import the simulation.
 */

/** The lying body's hips over the road on the track (m; the simulation's `LYING`). */
export const LYING = 0.15;

/** The track's centre at `t` seconds from the contact (linear between its points, held at its ends). */
export const trackAt = (track: readonly StrikeTrackPoint[], t: number): Vec3 => {
  const first = track[0];
  if (!first) return { x: 0, y: 0, z: 0 };
  if (t <= first.t) return first.at;
  const last = track[track.length - 1]!;
  if (t >= last.t) return last.at;
  let lo = 0;
  let hi = track.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (track[mid]!.t <= t) lo = mid;
    else hi = mid;
  }
  const a = track[lo]!;
  const b = track[hi]!;
  const k = (t - a.t) / (b.t - a.t || 1);
  return { x: a.at.x + (b.at.x - a.at.x) * k, y: a.at.y + (b.at.y - a.at.y) * k, z: a.at.z + (b.at.z - a.at.z) * k };
};

/** When the body first meets the road (its landing), or the rest when the plan has none. */
export const landingOf = (s: StruckPose): number => s.hits.find((h) => h.part === "ground")?.t ?? s.rest.t;

/** The road the track lies on at `t`: under the centre once landed, the landing's before. */
export const roadAt = (s: StruckPose, t: number): number => {
  const land = s.hits.find((h) => h.part === "ground");
  if (t >= (land?.t ?? s.rest.t)) return trackAt(s.track, t).y - LYING;
  return land ? land.at.y : s.rest.at.y - LYING;
};

/** The car's parts: their blows give the body the car's push whole; the road's, a wall's and a wheel's are mostly the contact's own. */
const CAR = new Set(["bumper", "bonnet", "windscreen", "roof", "wing"]);
export const blowShare = (part: string): number => (CAR.has(part) ? 1 : 0.25);
