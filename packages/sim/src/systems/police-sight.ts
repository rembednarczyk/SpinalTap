import { PATROL_SIGHT, angleTo, sightOf } from "@seki/core";
import type { Entity } from "../world/components";
import type { SimContext } from "../world/context";
import { chestOf, clearSight } from "../world/hitscan";
import { weatherSightShare } from "./ai/weather-sight";

/*
 * What the crew of a patrol car of Tessen's sees from inside it (ADR-0116 §5 point 2, stage 4): a guard's cone
 * in front of the car, all round within its `near`, a clear line from the crew's eyes, a crouching player from
 * half the range, the car crew's 40 m. The patrols' on their beats (`police-patrol-system`) and, since stage 6b,
 * the units' on calls: a unit on the hunt with its crew in it is one of Tessen's eyes, as its patrol was.
 */

/** The crew's eyes over the road (m): an officer's seated in the coupé on its 0.6 m hover. */
const EYE = 1.6;

/** How far she is (m) if the crew of the car at `car`, heading `car.yaw`, has her in sight now, else null. */
export const crewSight = (ctx: SimContext, car: Pick<Entity, "position" | "yaw">, player: Entity): number | null => {
  const vision = sightOf("tessen_guard");
  const crouched = (player.posture?.amount ?? 0) > 0.5;
  const range = PATROL_SIGHT * weatherSightShare(ctx) * (crouched ? vision.crouchSight : 1);
  const d = Math.hypot(player.position.x - car.position.x, player.position.z - car.position.z);
  if (d > range) return null;
  const facing = Math.abs(angleTo({ x: car.position.x, z: car.position.z, yaw: car.yaw }, player.position.x, player.position.z)) <= vision.cone;
  if (!facing && (crouched || d > vision.near)) return null;
  return clearSight(ctx.world, { x: car.position.x, y: car.position.y + EYE, z: car.position.z }, chestOf(player)) ? d : null;
};

/**
 * Does the crew of a unit on a call see her (stage 6b)? Of the units with their car's body (no body, nobody
 * near enough to see her) and their crew in it (out of it, they are guards with their own eyes). Tessen
 * hunting her, its crews see her at once, as a patrol's do; the crime system asks only then.
 */
export const unitSees = (ctx: SimContext, player: Entity): boolean => {
  const units = ctx.session.police.units;
  if (units.length === 0) return false;
  const inside = new Set(units.filter((u) => u.crew.length === 0 && u.acts.length === 0).map((u) => u.id));
  return ctx.world.with("car", "police").entities.some((e) => inside.has(e.id) && crewSight(ctx, e, player) !== null);
};
