import { type EntityId, POLICE_SHOT_RADIUS, VEHICLE_SIZE, type Vec3, policeShot } from "@seki/core";
import type { Entity, VehicleState } from "../world/components";
import type { SimContext } from "../world/context";
import { rayAabb } from "../world/collision";
import { poseOn } from "../world/police-driver";
import { crewInside } from "../world/police-seats";
import type { PoliceUnit } from "../world/police-unit";
import { report, setHeat } from "./crime-system";
import { patrolsOf } from "./police-patrol-system";
import { pullUp } from "./police-call-system";

/*
 * A shot of hers at a patrol car of Tessen's or near one starts Tessen's hunt (ADR-0116 §5 point 5, stage 6;
 * the user's decision of 13.12). Pattern: a hearing radius round the car, as a guard's of a shot (ADR-0029
 * `alertRadius`), and a ray against the car's box, as a shot against a hitbox. Differences: the crew hears
 * it whatever Tessen thinks of her and with no witness, so it is no report of a crime but heat at once
 * (`policeShot`); a silenced gun is heard only within its own `alertRadius` (10 m), short of the 30 m; a
 * shot passes through the car as through every car of the game, and counts if its line crosses the car's
 * box before what stopped it. The cars: the patrols on their beats (the traffic's), the units on calls with
 * their body and without it (LOD, the hearing radius only: a car with no body is not drawn, there is nothing
 * to hit). Not the empty car in the car park by W-3 (§6): nobody in it, no unit. A hit on a car with its
 * crew in it is an assault besides, reported by the crew (once a car: `street.shotCars`), while Tessen hunts. A car
 * off the street and back with the same id (its call done, back on its beat from its timetable) is another car (G-1809).
 */

/** A patrol car of Tessen's where a shot meets it: its feet, its heading, whether its crew sits in it, and whether it has a body to hit. */
export interface PoliceCarPose {
  readonly id: EntityId;
  readonly at: Vec3;
  readonly yaw: number;
  readonly crewed: boolean;
  readonly body: boolean;
}

const tessen = VEHICLE_SIZE["tessen-hover"];

/** The patrol cars of Tessen's on the street now: the patrols, then the units on calls, in id order of each. */
export const policeCarsOf = (ctx: SimContext): PoliceCarPose[] => {
  const cars: PoliceCarPose[] = patrolsOf(ctx.world).map((v) => ({ id: v.id, at: v.position, yaw: v.yaw, crewed: true, body: true }));
  const bodies = new Map(ctx.world.with("car", "police").entities.map((e) => [e.id, e] as const));
  for (const u of [...ctx.session.police.units].sort((a, b) => a.id - b.id)) {
    const e: Entity | undefined = bodies.get(u.id);
    // Somebody of its crew in it, at whatever stage: in `engage` too, with her in a car (G-1893); none with them dead (G-1391).
    const crewed = crewInside(u).length > 0;
    if (e) cars.push({ id: u.id, at: e.position, yaw: e.yaw, crewed, body: true });
    else {
      const p = poseOn(u.path, u.along);
      cars.push({ id: u.id, at: { x: p.x, y: 0, z: p.z }, yaw: Math.atan2(p.tx, p.tz), crewed, body: false });
    }
  }
  return cars;
};

/** Does the line from `from` to `to` cross the car's box (its footprint, from its feet to its roof)? */
export const shotThrough = (c: PoliceCarPose, from: Vec3, to: Vec3): boolean => {
  const [dx, dy, dz] = [to.x - from.x, to.y - from.y, to.z - from.z];
  const length = Math.hypot(dx, dy, dz);
  if (!c.body || length < 1e-9) return false;
  // Into the car's frame: `x` across it (to its right), `z` along it (forward = (sin yaw, cos yaw)).
  const [s, k] = [Math.sin(c.yaw), Math.cos(c.yaw)];
  const local = (x: number, z: number) => ({ x: x * k - z * s, z: x * s + z * k });
  const o = local(from.x - c.at.x, from.z - c.at.z);
  const d = local(dx / length, dz / length);
  const box = { min: { x: -tessen.width / 2, y: 0, z: -tessen.length / 2 }, max: { x: tessen.width / 2, y: tessen.height, z: tessen.length / 2 } };
  return rayAabb({ x: o.x, y: from.y - c.at.y, z: o.z }, { x: d.x, y: dy / length, z: d.z }, box, length) !== null;
};

/** The patrol car `id` as it is on the street now (G-1809): its state on its beat, its unit on a call; null off the street. */
const onStreet = (ctx: SimContext, id: EntityId): VehicleState | PoliceUnit | null =>
  patrolsOf(ctx.world).find((v) => v.id === id)?.vehicle ?? ctx.session.police.units.find((u) => u.id === id) ?? null;

const isUnit = (c: VehicleState | PoliceUnit): c is PoliceUnit => "call" in c;

/**
 * Forgets the patrol cars she shot that left the street (G-1809), each step before her trigger (`combatSystem`): one back
 * with the same id, from its timetable or a call, is another car. A patrol on its beat that took a call where it drove
 * (`pullUp`, `joinHunt`, a check) is the same car, its unit's now: no patrol of the id on its beat, its unit on the street.
 * So is one taken off its beat out of her sight to come in on a call elsewhere (`leaveBeat`): it drove there, and a second
 * shot into it is no second assault (G-1815, the decision of 20.12).
 */
export const keepShotCars = (ctx: SimContext): void => {
  const shot = ctx.session.street.shotCars;
  for (const [id, was] of shot) {
    const now = onStreet(ctx, id);
    if (now === was) continue;
    if (now !== null && isUnit(now) && !isUnit(was)) shot.set(id, now);
    else shot.delete(id);
  }
};

/** Which car heard the shot fired at `from` and heard `heard` m round (null for none), and which crewed car its lines crossed. */
export const shotAtPolice = (cars: readonly PoliceCarPose[], from: Vec3, ends: readonly Vec3[], heard: number): { heard: PoliceCarPose | null; hit: PoliceCarPose | null } => {
  const hits = cars.filter((c) => ends.some((to) => shotThrough(c, from, to)));
  const near = cars.find((c) => Math.hypot(c.at.x - from.x, c.at.z - from.z) <= heard) ?? null;
  return { heard: hits[0] ?? near, hit: hits.find((c) => c.crewed) ?? null };
};

/**
 * Her shot from `from` (its pellets' lines ending at `ends`) with a gun heard `alertRadius` m round: heat
 * with Tessen if a patrol car heard it or was hit (`policeShot`), and an assault reported by the crew of
 * a car hit with them in it. Before the step's crimes find their witnesses, so a camera's report of the
 * gunfire finds Tessen already hunting her. A shot that is a drive-by (`driveBy`, ADR-0116 stage 8c) brings
 * no assault besides: the crewed car it hit is returned, its crew the drive-by's witness (8c2, G-1409: one
 * shot, one report).
 */
export const policeHearShot = (ctx: SimContext, shooter: Entity, from: Vec3, ends: readonly Vec3[], alertRadius: number, driveBy = false): EntityId | null => {
  const cars = policeCarsOf(ctx);
  if (cars.length === 0) return null;
  const { heard, hit } = shotAtPolice(cars, from, ends, Math.min(POLICE_SHOT_RADIUS, alertRadius));
  if (!heard) return null;
  // The car hit as it was shot, on its beat or a call: pulled up after it, it is the same car (`keepShotCars`).
  const car = hit && onStreet(ctx, hit.id);
  setHeat(ctx, policeShot(ctx.state.domain.heat, shooter.position));
  // A patrol on its beat that heard it pulls up and its crew starts the action: no man on foot comes from nowhere (the user's decision of 13.12).
  const patrol = ctx.state.domain.heat.faction === "tessen" ? patrolsOf(ctx.world).find((v) => v.id === heard.id) : undefined;
  if (patrol) pullUp(ctx, patrol, shooter.position);
  // The crew's report goes to Tessen's hunt only: another security's (one hunt at a time, ADR-0029) it would raise.
  if (driveBy) return hit?.id ?? null;
  const shot = ctx.session.street.shotCars;
  if (!hit || !car || shot.has(hit.id) || ctx.state.domain.heat.faction !== "tessen") return null;
  shot.set(hit.id, car);
  report(ctx, "assault", "patrol", hit.id, shooter.id, shooter.position);
  return null;
};
