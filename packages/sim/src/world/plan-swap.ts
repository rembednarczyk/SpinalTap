import type { GameClock, Vec3 } from "@seki/core";
import type { Entity, ScheduleDef, Scheduled } from "./components";
import { placeOnSchedule, scheduledPose } from "./schedule";

/**
 * Farther than this from the player (metres, on the ground plane) a character is out of her
 * sight: past the renderer's draw distance of characters (60 m, ADR-0040) with room for the
 * camera behind her. The simulation has no camera, so this stands in for "on screen".
 */
export const OUT_OF_SIGHT = 75;

/** Every point is farther than `OUT_OF_SIGHT` from the player; with no player in the world (the metro), all are. */
export const outOfSight = (player: Vec3 | undefined, ...points: readonly Vec3[]): boolean =>
  player === undefined || points.every((p) => Math.hypot(p.x - player.x, p.z - player.z) > OUT_OF_SIGHT);

/**
 * The plan a scheduled character follows this step (ADR-0108, stage 1): the one the flags pick
 * (`wanted`) takes over only out of the player's sight, both where the character stands and where
 * the new plan wants her, and she is put there at once instead of walking an unchecked way from
 * the old place. Until then she keeps the plan she had (its place and its conversation). A first
 * plan (just spawned, already placed by it) and an unchanged one are taken as they are; an alerted
 * or knocked-out character keeps hers until she is herself again.
 */
export const planInForce = (e: Entity & { schedule: NonNullable<Entity["schedule"]> }, wanted: ScheduleDef, clock: GameClock, player: Vec3 | undefined): ScheduleDef => {
  const held = e.schedule.plan;
  if (held === undefined || held === wanted) return wanted;
  if (e.ai?.alerted || e.unconscious) return held;
  if (!outOfSight(player, e.position, scheduledPose(wanted, clock).position)) return held;
  placeOnSchedule(e, wanted, clock);
  return wanted;
};

/** The plan in force for a save (v54): -1 its own, else its variant's index; none without variants or before one is chosen. */
export const planIndexOf = (s: Scheduled | undefined): number | undefined => {
  if (!s?.plan || !s.def.variants?.length) return undefined;
  if (s.plan === s.def) return -1;
  const i = s.def.variants.findIndex((v) => v.plan === s.plan);
  return i >= 0 ? i : undefined;
};

/** Puts a saved plan in force back (v54), so one waiting to change out of sight keeps waiting; an index the content lost leaves the plan as it is. */
export const restorePlan = (s: Scheduled | undefined, index: number | undefined): void => {
  if (!s || index === undefined) return;
  const plan = index === -1 ? s.def : s.def.variants?.[index]?.plan;
  if (plan) s.plan = plan;
};
