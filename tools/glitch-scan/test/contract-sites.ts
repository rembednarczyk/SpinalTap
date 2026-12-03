import { type SightProfile, type Vec3, angleTo } from "../../../packages/core/src";
import { CROUCH_EYE_HEIGHT, EYE_HEIGHT, NPC_EYE_HEIGHT } from "../../../packages/sim/src/world/hitscan";

/**
 * The contract sites' fights measured (ADR-0110, G-1014), pure: the world comes in as a test of
 * sight between two points and a walk grid, the findings come out (`contract-world.ts` gives the
 * simulation's). Patterns: the AI Director of Left 4 Dead (Valve, M. Booth, 2009) puts enemies only
 * where the player cannot see them and not too close (rule 1); the immersive sims' level design
 * (Deus Ex, Dishonored) gives every fight a quiet way and a loud one (rule 4). The quiet way is a
 * search over the walkable cells left once the guards' cones of sight are taken out of them, as the
 * stealth analysis of grid levels (Tremblay et al., "An Algorithmic Approach to Analyzing Combat
 * and Stealth Games", 2014), with the guards standing still at their spawn's facing.
 */

type Finding = { readonly at: string; readonly what: string };

/** A clear line of sight between two points (the simulation's `clearSight`). */
export type Sees = (from: Vec3, to: Vec3) => boolean;

/** Rule 1: a crew farther than this across the plan from the job's giver (m), or a storey apart. */
export const GIVER_REACH = 25;
/** A storey: the game's floors are 3 m apart and more (the shelter under T2, the gallery's 4.2); a terrace 2.8 m down is the same open slope. */
export const STOREY = 3;
/** Rule 4: the front is 15 m and more from the crew, and no farther than a fight's range. */
export const FRONT_NEAR = 15;
export const FRONT_FAR = 30;
/** The quiet way starts this far from the crew, or on a stair to another floor. */
export const ENTRY_REACH = 25;

/** The player's eyes, standing and crouched, and a guard's (`eyeOf`, ADR-0097 "Oczy Seki"). */
export const EYE = EYE_HEIGHT;
export const CROUCH_EYE = CROUCH_EYE_HEIGHT;
export const GUARD_EYE = NPC_EYE_HEIGHT;
export const CHEST = 1.25;
/** Crouched: the chest at 0.7 of the body's height (`chestOf`). */
export const CROUCH_CHEST = CHEST * 0.7;

const up = (p: Vec3, dy: number): Vec3 => ({ x: p.x, y: p.y + dy, z: p.z });
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const at = (p: { x: number; z: number }) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`;

/** A character of a job's crew where it turns up: the site's posts, and the variation's guards, twin, lookout and ambush. */
export interface CrewPoint {
  readonly site: string;
  readonly role: string;
  readonly at: Vec3;
}

/** A job's giver: where they stand and where the player stands talking to them. */
export interface Giver {
  readonly id: string;
  readonly at: Vec3;
  /** The player's feet at the giver (`talkSpots`). */
  readonly spots: readonly Vec3[];
}

/** Does the player see `c` from any spot by the giver: from her eyes to its chest or head? */
export const seenFromGiver = (c: CrewPoint, g: Giver, sees: Sees): boolean => g.spots.some((s) => sees(up(s, EYE), up(c.at, CHEST)) || sees(up(s, EYE), up(c.at, GUARD_EYE)));

/**
 * Rule 1 (ADR-0110 §1): a crew's character the player sees from where she takes the job
 * (`seen`, `seenFromGiver`), or one within `GIVER_REACH` of the giver across the plan and less
 * than a storey above or below.
 */
export const spawnsInSight = (crew: readonly CrewPoint[], giverOf: (site: string) => Giver | undefined, seen: (c: CrewPoint, g: Giver) => boolean): Finding[] =>
  crew.flatMap((c) => {
    const g = giverOf(c.site);
    if (!g) return [];
    const d = flat(c.at, g.at);
    const dy = c.at.y - g.at.y;
    const near = d <= GIVER_REACH && Math.abs(dy) < STOREY;
    const inSight = seen(c, g);
    if (!inSight && !near) return [];
    return [{ at: at(c.at), what: `${c.site} ${c.role}: ${d.toFixed(1)} m from ${g.id} across, ${dy.toFixed(1)} m up${inSight ? ", seen from the giver" : ""}` }];
  });

/** A guard of a site's crew: where it stands, which way it looks and its sight (`ENEMY_TYPES[type].vision`). */
export interface Watcher {
  readonly at: Vec3;
  readonly yaw: number;
  readonly vision: SightProfile;
}

/** Does `w` see the player at `feet`, crouched or standing (`enemySees` of an unalerted guard, its range unscaled by stance)? */
export const watcherSees = (w: Watcher, feet: Vec3, crouched: boolean, sees: Sees): boolean => {
  const d = flat(w.at, feet);
  const v = w.vision;
  const close = !crouched && d <= v.near;
  if (!close && (d > v.sight * (crouched ? v.crouchSight : 1) || Math.abs(angleTo({ x: w.at.x, z: w.at.z, yaw: w.yaw }, feet.x, feet.z)) > v.cone)) return false;
  return sees(up(w.at, GUARD_EYE), up(feet, crouched ? CROUCH_CHEST : CHEST));
};

/** The walkable cells round a site, one floor: a cell's feet, and the cells a body steps into a cell from. */
export interface WalkGrid {
  readonly size: number;
  /** The feet on cell `c`, or null where nobody stands (closed, or not reached from the site). */
  readonly feet: (c: number) => Vec3 | null;
  /** The cells a body walks into `c` from, in one step. */
  readonly from: (c: number) => readonly number[];
  /** Cells where a stair or a ramp of the level graph leaves the floor. */
  readonly stairs: ReadonlySet<number>;
}

/** What a site's fight is measured on: its crew's guards, the centre of its crew, and the cells of its goal. */
export interface SiteFight {
  readonly site: string;
  readonly centre: Vec3;
  readonly watchers: readonly Watcher[];
  /** Cells where the job is done from: the crate or the data within reach, or the crew within a shot (6 m of its centre). */
  readonly goal: readonly number[];
}

export interface Approach {
  /** Goal cells no guard sees crouched. */
  readonly goalUnseen: number;
  /** A way from an entry (25 m off, or a stair) to an unseen goal cell over cells no guard sees crouched. */
  readonly quiet: boolean;
  /** A front cell: 15-30 m from the crew, walkable to the goal, the crew in sight standing and nobody's sight crouched. */
  readonly front: Vec3 | null;
}

/**
 * Rule 4 (ADR-0110 §4) on a site: the quiet way, searched back from the goal over the cells no
 * guard sees a crouching player in (breadth first, `WalkGrid.from`), and the front, sampled every
 * `stride` cells over the cells walked to the goal: the crew in sight from the eyes standing, and
 * cover crouching (no guard's eye sees her crouched head, as half cover in a shooter).
 */
export const approach = (fight: SiteFight, grid: WalkGrid, sees: Sees, stride = 2): Approach => {
  const seen = new Map<number, boolean>();
  const seenAt = (c: number, feet: Vec3) => {
    let s = seen.get(c);
    if (s === undefined) seen.set(c, (s = fight.watchers.some((w) => watcherSees(w, feet, true, sees))));
    return s;
  };
  const open = (c: number) => grid.feet(c) !== null && !seenAt(c, grid.feet(c)!);
  const start = fight.goal.filter(open);
  const reached = new Set(start);
  const queue = [...start];
  let quiet = false;
  for (let i = 0; i < queue.length && !quiet; i++) {
    const c = queue[i]!;
    const feet = grid.feet(c)!;
    if (grid.stairs.has(c) || flat(feet, fight.centre) >= ENTRY_REACH) quiet = true;
    for (const n of grid.from(c)) {
      if (reached.has(n) || !open(n)) continue;
      reached.add(n);
      queue.push(n);
    }
  }
  return { goalUnseen: start.length, quiet, front: frontOf(fight, grid, sees, stride) };
};

/** The first front cell (`approach`) in the grid's order, every `stride`-th cell, or null. */
const frontOf = (fight: SiteFight, grid: WalkGrid, sees: Sees, stride: number): Vec3 | null => {
  for (let c = 0; c < grid.size; c += stride) {
    const feet = grid.feet(c);
    if (!feet) continue;
    const d = flat(feet, fight.centre);
    if (d < FRONT_NEAR || d > FRONT_FAR) continue;
    const eye = up(feet, EYE);
    if (!fight.watchers.some((w) => sees(eye, up(w.at, CHEST)))) continue;
    const low = up(feet, CROUCH_EYE);
    if (fight.watchers.every((w) => !sees(up(w.at, GUARD_EYE), low))) return feet;
  }
  return null;
};

/**
 * The findings of rule 4: a site without a quiet way, and one without a front. Keyed by the site
 * (`at` its id, no place: `? <site>` in the base), so a fix that moves a guard keeps the key of a
 * site still at fault; the crew's centre is in `what`.
 */
export const approachFindings = (fight: SiteFight, a: Approach): { quiet: Finding[]; loud: Finding[] } => {
  const where = `the crew's centre ${at(fight.centre)}`;
  return {
    quiet: a.quiet ? [] : [{ at: fight.site, what: `${fight.site}: no way in unseen crouched (${a.goalUnseen} of ${fight.goal.length} goal cells out of the cones), ${where}` }],
    loud: a.front ? [] : [{ at: fight.site, what: `${fight.site}: no front with cover and the crew in sight ${FRONT_NEAR}-${FRONT_FAR} m off, ${where}` }],
  };
};
