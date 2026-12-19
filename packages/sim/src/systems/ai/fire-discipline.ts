import type { EntityId, Vec3 } from "@seki/core";
import type { World } from "miniplex";
import { rayAabb } from "../../world/collision";
import type { Entity } from "../../world/components";
import { bodyAabb } from "../../world/hitscan";

/*
 * Fire discipline (G-1531, decision of the user 18.12: "Tessen nie strzela przez swoich i unika cywili; gangi walą po
 * wszystkim"). The trained and the wild of the open-world games' police and gangs: Tessen's gunners, on foot, on a
 * perch and in a patrol car's window, look down the line before they fire and hold it while one of their own or
 * somebody who fights nobody stands on it; a gang's fire whatever is in the way. Who fights nobody: no gun nor
 * blade (`combatant`) and not her (the street's residents, its passers-by, the bar's people).
 */

/** How far off the line a figure still stands on it (m): the shots' cone and her and its moving within a step. */
const LANE = 0.3;

/** One Tessen's gunner would not fire through: a guard of theirs, or one who fights nobody; standing, not down. */
const spared = (e: Entity): boolean => {
  if (e.player || e.downed || (e.health && e.health.current <= 0)) return false;
  return e.faction === "tessen" || !e.combatant;
};

/**
 * Does `shooter` hold the shot from `from` at `target` (its chest at `to`)? Only Tessen does, and only with somebody
 * `spared` on the segment, within `LANE` of it; the shooter and the target themselves do not count.
 */
export const holdsFire = (world: World<Entity>, shooter: Pick<Entity, "id" | "faction">, target: EntityId, from: Vec3, to: Vec3): boolean => {
  if (shooter.faction !== "tessen") return false;
  const len = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
  if (len < 1e-6) return false;
  const dir = { x: (to.x - from.x) / len, y: (to.y - from.y) / len, z: (to.z - from.z) / len };
  for (const e of world.with("body")) {
    if (e.id === shooter.id || e.id === target || !spared(e)) continue;
    const box = bodyAabb(e);
    if (!box) continue;
    const wide = { min: { x: box.min.x - LANE, y: box.min.y, z: box.min.z - LANE }, max: { x: box.max.x + LANE, y: box.max.y, z: box.max.z + LANE } };
    if (rayAabb(from, dir, wide, len) !== null) return true;
  }
  return false;
};
