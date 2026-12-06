import { PATROL_FOLLOW_REST, PATROL_FOLLOW_SECONDS, PATROL_SIGHT, angleTo, patrolReaction, sightOf, wantedSighting } from "@seki/core";
import type { World } from "miniplex";
import type { Entity, PatrolWatch, VehicleState } from "../world/components";
import type { SimContext, System } from "../world/context";
import { coveredFrom } from "../world/disguise";
import { chestOf, clearSight } from "../world/hitscan";
import { detectionPaceOf } from "../world/progression-ops";
import { worldTimeScale } from "./ability-system";
import { setHeat } from "./crime-system";
import { weatherSightShare } from "./ai/weather-sight";

/*
 * What the crews of Tessen's patrol cars see of the player (ADR-0116 §5 point 2, stage 4). Pattern: a
 * guard's sight (ADR-0069, the guard of ADR-0089): a cone of a Tessen guard's in front of the car, all
 * round within its `near`, a clear line, a crouching player from half the range, and a suspicion that
 * fills the closer she is and drains out of sight. Differences: the range is a car crew's 40 m, not a
 * guard's 18 m; seeing her does no more than the rules of `core/crime` say (`patrolReaction`): Tessen
 * hostile, heat 1 with no crime (`wantedSighting`); wary, the car slows and keeps behind her for some
 * 10 s, then drives on and is back on its timetable (out of sight at once, `RESYNC` of the traffic); the
 * rest, nothing. While Tessen hunts her it sees her at once and is one of Tessen's eyes (the crime
 * system's contact). Nothing of it is saved: after a load every patrol comes back fresh on its timetable.
 */

type Patrol = Entity & { vehicle: VehicleState & { patrol: PatrolWatch } };

/** The crew's eyes over the road (m): an officer's seated in the coupé on its 0.6 m hover. */
const EYE = 1.6;
/** How fast the suspicion drains out of sight (1/s), and how much of its pace is left at the far end of sight: a guard's. */
const DRAIN = 0.5;
const FAR_SHARE = 0.45;
/** Keeping behind her: the gap it holds (m), how hard it closes on it (1/s), its top speed and its crawl with her not ahead (m/s). */
const FOLLOW_GAP = 12;
const FOLLOW_GAIN = 0.6;
const FOLLOW_TOP = 6;
const FOLLOW_CRAWL = 2;
/** She is ahead of it on its way within this much to either side (m). */
const FOLLOW_ACROSS = 10;

/** The patrol cars on the street, in id order. */
export const patrolsOf = (world: World<Entity>): Patrol[] => (world.with("vehicle").entities.filter((v) => v.vehicle.patrol) as Patrol[]).sort((a, b) => a.id - b.id);

/** How far she is (m) if the crew of `v` has her in sight now, else null. */
const inSight = (ctx: SimContext, v: Patrol, player: Entity): number | null => {
  const vision = sightOf("tessen_guard");
  const crouched = (player.posture?.amount ?? 0) > 0.5;
  const range = PATROL_SIGHT * weatherSightShare(ctx) * (crouched ? vision.crouchSight : 1);
  const d = Math.hypot(player.position.x - v.position.x, player.position.z - v.position.z);
  if (d > range) return null;
  const facing = Math.abs(angleTo({ x: v.position.x, z: v.position.z, yaw: v.yaw }, player.position.x, player.position.z)) <= vision.cone;
  if (!facing && (crouched || d > vision.near)) return null;
  return clearSight(ctx.world, { x: v.position.x, y: v.position.y + EYE, z: v.position.z }, chestOf(player)) ? d : null;
};

/** How fast it may drive keeping behind her: closing on `FOLLOW_GAP` behind her ahead of it, at a crawl with her elsewhere. */
const followSpeed = (v: Patrol, player: Entity): number => {
  const [tx, tz] = [Math.sin(v.yaw), Math.cos(v.yaw)];
  const [dx, dz] = [player.position.x - v.position.x, player.position.z - v.position.z];
  const ahead = dx * tx + dz * tz;
  if (ahead <= 0 || Math.abs(dx * tz - dz * tx) > FOLLOW_ACROSS) return FOLLOW_CRAWL;
  return Math.max(0, Math.min(FOLLOW_TOP, FOLLOW_GAIN * (ahead - FOLLOW_GAP)));
};

/** One step of one crew's watch: what it sees, and whether it keeps behind her. */
const watch = (ctx: SimContext, v: Patrol, player: Entity | null, looks: boolean, follows: boolean, hunted: boolean, dt: number): void => {
  const w = v.vehicle.patrol;
  const d = player && looks ? inSight(ctx, v, player) : null;
  if (d === null) w.seen = Math.max(0, w.seen - DRAIN * dt);
  else if (hunted) w.seen = 1;
  else {
    const far = 1 - (1 - FAR_SHARE) * Math.min(1, d / PATROL_SIGHT);
    w.seen = Math.min(1, w.seen + sightOf("tessen_guard").suspicionRate * detectionPaceOf(ctx) * far * dt);
  }
  w.sees = d !== null && w.seen >= 1;
  w.rest = Math.max(0, w.rest - dt);
  if (w.sees && follows && w.follow <= 0 && w.rest <= 0) w.follow = PATROL_FOLLOW_SECONDS;
  else if (w.follow > 0) {
    w.follow = Math.max(0, w.follow - dt);
    if (w.follow <= 0) w.rest = PATROL_FOLLOW_REST;
  }
  w.cap = w.follow > 0 && player ? followSpeed(v, player) : Infinity;
};

/**
 * The patrols' watch, after the traffic has driven them this step and before the crime system takes
 * the heat's contact (ADR-0116 stage 4). No randomness.
 */
export const patrolWatchSystem: System = {
  name: "patrol-watch",
  run(ctx) {
    const patrols = patrolsOf(ctx.world);
    if (patrols.length === 0) return;
    const player = ctx.session.gameOver ? null : (ctx.world.with("player").first ?? null);
    const tessen = ctx.state.domain.reputation.tessen;
    const heat = ctx.state.domain.heat;
    const reaction = patrolReaction(tessen);
    const hunted = heat.level > 0 && heat.faction === "tessen";
    // Nobody to look out for (Tessen lets her be and does not hunt her), or her disguise holds against Tessen (ADR-0033): no ray cast.
    const looks = (reaction !== "none" || hunted) && !coveredFrom(ctx, "tessen");
    const dt = ctx.dt * worldTimeScale(ctx);
    for (const v of patrols) watch(ctx, v, player, looks, reaction === "follow", hunted, dt);
    if (player && patrols.some((v) => v.vehicle.patrol.sees)) setHeat(ctx, wantedSighting(heat, tessen, player.position));
  },
};
