import type { Vec3 } from "@seki/core";

/*
 * Tessen's scout drones (ADR-0116 stage 7b): pure rules, no world. Pattern: the police helicopter of
 * GTA V and the scout drone of Watch Dogs 2 at the top of the wanted level, over the player, telling
 * the units on the ground where he is, unarmed, and brought down by a shot or a hack.
 */

/** The heat level they come at, and how many of them hang over her then. */
export const DRONE_LEVEL = 3;
export const DRONE_COUNT = 2;
/** Where they come from and go to: this far from her (m), past the low patrols' draw distance (`PATROL_LOD`, 220 m at most). */
export const DRONE_AWAY = 250;
/** Their speed (m/s): a car of the street's pace they keep up with, a sports car on a straight gets away. */
export const DRONE_SPEED = 25;
/** Over her: this high over her feet and this far to her side, one on each side (m). */
export const DRONE_HOVER = 10;
export const DRONE_SIDE = 5;
/** On the way: this high over her feet (m, over the roofs of the old town and the docks), down to the hover within `DRONE_NEAR` m of her. */
export const DRONE_CRUISE = 35;
export const DRONE_NEAR = 30;
/** It sees her this far (m), nothing solid between. */
export const DRONE_SIGHT = 50;
/** A line of her shot this close to its middle (m) hits it; this many hits bring it down. */
export const DRONE_RADIUS = 0.7;
export const DRONE_HITS = 3;
/** Seconds it falls before it is gone, and a downed one's replacement comes after this many while the top level holds. */
export const DRONE_FALL = 1.5;
export const DRONE_REPLACE = 60;
const GRAVITY = 9.81;

/**
 * Where drone `rank` is `t` s after it set off (her feet `her`): on its side of her along x (rank 0 at −x), coming
 * in at `DRONE_SPEED` from `DRONE_AWAY` m at the cruise height, down to the hover over the last `DRONE_NEAR` m, then
 * `DRONE_SIDE` m off her. Kept relative to her, so the saved hunt (its flag's step) and her place give it again after a
 * load (no position in the save); she does not outrun it, she hides from it or brings it down.
 */
export const droneAt = (rank: number, her: Vec3, t: number): Vec3 => {
  const d = Math.max(DRONE_SIDE, DRONE_AWAY - DRONE_SPEED * Math.max(0, t));
  const k = Math.min(1, (d - DRONE_SIDE) / (DRONE_NEAR - DRONE_SIDE));
  return { x: her.x + (rank === 0 ? -d : d), y: her.y + DRONE_HOVER + (DRONE_CRUISE - DRONE_HOVER) * k, z: her.z };
};

/**
 * The domain's flags of the drones (saved with the domain, no schema of their own): drone `rank` out since step
 * `since` with `hits` of hers in it, and a downed one's rank that may come again from step `back`.
 */
export const SCOUT_FLAG = "scout-drone:";
export const SCOUT_BACK_FLAG = "scout-drone-back:";
export const scoutFlag = (rank: number, since: number, hits: number): string => `${SCOUT_FLAG}${rank}@${since}/${hits}`;
export const scoutBackFlag = (rank: number, back: number): string => `${SCOUT_BACK_FLAG}${rank}@${back}`;

/** The drones out by the flags. */
export const scoutsOut = (flags: readonly string[]): { readonly flag: string; readonly rank: number; readonly since: number; readonly hits: number }[] =>
  flags.flatMap((flag) => {
    const m = flag.startsWith(SCOUT_FLAG) ? /^(\d+)@(\d+)\/(\d+)$/.exec(flag.slice(SCOUT_FLAG.length)) : null;
    return m ? [{ flag, rank: Number(m[1]), since: Number(m[2]), hits: Number(m[3]) }] : [];
  });

/** The step from which a downed drone's rank may come again, by the flags (0: now). */
export const scoutBack = (flags: readonly string[], rank: number): { readonly flag: string | null; readonly back: number } => {
  const flag = flags.find((f) => f.startsWith(`${SCOUT_BACK_FLAG}${rank}@`)) ?? null;
  return { flag, back: flag ? Number(flag.slice(`${SCOUT_BACK_FLAG}${rank}@`.length)) : 0 };
};

/** Where a leaving drone goes: `DRONE_AWAY` m from her, straight away from her, at the cruise height. */
export const droneExit = (at: Vec3, her: Vec3): Vec3 => {
  const [dx, dz] = [at.x - her.x, at.z - her.z];
  const d = Math.hypot(dx, dz);
  const [ux, uz] = d < 1e-6 ? [1, 0] : [dx / d, dz / d];
  return { x: her.x + ux * DRONE_AWAY, y: her.y + DRONE_CRUISE, z: her.z + uz * DRONE_AWAY };
};

/** One step of `dt` s from `at` toward `goal` at `DRONE_SPEED` at most. */
export const flyToward = (at: Vec3, goal: Vec3, dt: number): Vec3 => {
  const [dx, dy, dz] = [goal.x - at.x, goal.y - at.y, goal.z - at.z];
  const d = Math.hypot(dx, dy, dz);
  const step = DRONE_SPEED * dt;
  if (d <= step) return { ...goal };
  const k = step / d;
  return { x: at.x + dx * k, y: at.y + dy * k, z: at.z + dz * k };
};

/** One step of its fall: down by gravity from `falling` s to `falling + dt` s. */
export const fallStep = (at: Vec3, falling: number, dt: number): Vec3 => ({ ...at, y: at.y - GRAVITY * (falling + dt / 2) * dt });

/** Does the line from `from` to `to` pass within `DRONE_RADIUS` of the drone's middle `at`? */
export const shotThroughDrone = (at: Vec3, from: Vec3, to: Vec3): boolean => {
  const [dx, dy, dz] = [to.x - from.x, to.y - from.y, to.z - from.z];
  const len2 = dx * dx + dy * dy + dz * dz;
  if (len2 < 1e-12) return false;
  const t = Math.min(1, Math.max(0, ((at.x - from.x) * dx + (at.y - from.y) * dy + (at.z - from.z) * dz) / len2));
  return Math.hypot(from.x + dx * t - at.x, from.y + dy * t - at.y, from.z + dz * t - at.z) <= DRONE_RADIUS;
};
