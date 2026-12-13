import { type Vec3, bodySpec } from "@seki/core";
import type { Entity } from "./components";
import type { SimContext } from "./context";
import type { PoliceDispatch, PoliceUnit } from "./police-unit";
import { reinforcementEntity, securityKey } from "./reinforcements";
import { enemyScalingIn } from "./enemy-scaling";

/*
 * The crew of a patrol car of Tessen's on a call (ADR-0116 §4, stage 5b): two `tessen_guard`, the
 * coupé's two seats. They get out at `dismount` by their doors (the driver's on the left, the
 * other's on the right) and walk to the call's place on foot, round the walls by the navigation field
 * (the pedestrian streets and the Old Town too: the car stops on the carriageway nearest, `pullOver`),
 * where they stand by it while the unit secures it (`engage`). They are the security's backup of
 * ADR-0029, sent in as the heat's reinforcements are (`security:<n>@<since>`, G-202): saved with them,
 * counted in `HEAT_REINFORCEMENTS`, and fighting by the guards' AI (ADR-0089) when it comes to that.
 * At `remount` each walks back to the door on its side of the car and gets in there; one knocked out, dead or not back in
 * `CREW_WAIT` stays behind, the heat's (it goes home when nobody sees it, `crime-system`).
 */

/** How far from the car's side a crew member stands at its door (m). */
const AT_DOOR = 0.5;
/** It is at its door, and gets in, within this much of it (m): a guard stands at its post within 0.3 m (`HoldPosition`). */
const IN_REACH = 0.6;
/** Where the two stand at the call's place: this far to each side of it, across the way from the car (m). */
const BESIDE = 0.8;
/** How long past its two seconds a unit waits for its crew to get back in (s). */
export const CREW_WAIT = 30;

type Flat = { readonly x: number; readonly z: number };
const flat = (a: Flat, b: Flat): number => Math.hypot(a.x - b.x, a.z - b.z);
type Parked = Flat & { readonly yaw: number };

/** The keys of the crews out of their cars: the heat's own do not send them home. */
export const crewKeys = (d: PoliceDispatch): Set<string> => new Set(d.units.flatMap((u) => u.crew));

/** Is `g` of a patrol car's crew out on a call? It keeps an eye on her then, unless the security hunts her (`ganger-perception`). */
export const onCallCrew = (d: PoliceDispatch, g: Pick<Entity, "security">): boolean => {
  if (!g.security || d.units.length === 0) return false;
  const key = securityKey(g.security);
  return d.units.some((u) => u.crew.includes(key));
};

/** Crew member `i`'s door of a car parked at `car` (0 the driver's, on the left). */
const doorOf = (car: Parked, i: number): Flat => {
  const d = (bodySpec("tessen-hover").half.x + AT_DOOR) * (i === 0 ? 1 : -1);
  return { x: car.x - Math.cos(car.yaw) * d, z: car.z + Math.sin(car.yaw) * d };
};

/** Where crew member `i` stands at the call's place: beside it, the two across the line from the car to it. */
const postOf = (car: Flat, at: Vec3, i: number): Vec3 => {
  const [dx, dz] = [at.x - car.x, at.z - car.z];
  const l = Math.hypot(dx, dz) || 1;
  const side = (i === 0 ? 1 : -1) * BESIDE;
  return { x: at.x - (dz / l) * side, y: at.y, z: at.z + (dx / l) * side };
};

/** The crew of `u` in the world, in its order (null for one gone). */
const members = (ctx: SimContext, u: PoliceUnit): (Entity | null)[] => {
  const all = ctx.world.with("security").entities;
  return u.crew.map((k) => all.find((e) => securityKey(e.security) === k) ?? null);
};

/** On its feet, its mind on: knocked out, dead or gone it is no crew of a car any more. */
const standing = (e: Entity | null): e is Entity => !!e && !!e.ai && !e.downed && (e.health?.current ?? 0) > 0;

/** The two get out of the car parked at `car` (its body, at `y` its floor) by their doors and walk to the call's place. */
export const crewOut = (ctx: SimContext, u: PoliceUnit, car: Parked, y: number): void => {
  const watch = ctx.session.watch;
  for (let i = 0; i < 2; i++) {
    const door = doorOf(car, i);
    watch.sent += 1;
    const g = reinforcementEntity(ctx.streamer.takeId(), watch.sent, ctx.tick, "tessen_guard", { x: door.x, y, z: door.z }, enemyScalingIn(ctx));
    if (g.ai) g.ai = { ...g.ai, home: postOf(car, u.call.at, i) };
    g.yaw = car.yaw + (i === 0 ? -Math.PI / 2 : Math.PI / 2);
    ctx.world.add(g);
    u.crew.push(securityKey(g.security!));
  }
};

/**
 * Back to the car parked at `car`: each on its feet heads for the door nearer it (the one on its side
 * of the car: the walk goes round walls, not round a car, and from the kerb the driver gets in over
 * the other seat).
 */
export const crewBack = (ctx: SimContext, u: PoliceUnit, car: Parked): void => {
  for (const e of members(ctx, u)) {
    if (!standing(e) || !e.ai) continue;
    const [a, b] = [doorOf(car, 0), doorOf(car, 1)];
    const door = flat(e.position, a) <= flat(e.position, b) ? a : b;
    e.ai = { ...e.ai, home: { ...door, y: e.ai.home.y } };
  }
};

/**
 * One step of getting back in: who is at its door (its post since `crewBack`) gets in, out of the
 * world; who is down or gone is no crew any more. True with all of them in, or left behind once
 * `waited` (`CREW_WAIT` is up).
 */
export const crewIn = (ctx: SimContext, u: PoliceUnit, waited: boolean): boolean => {
  const crew = members(ctx, u);
  const keep: string[] = [];
  crew.forEach((e, i) => {
    if (!standing(e) || !e.ai) return;
    const door = e.ai.home;
    if (flat(e.position, door) <= IN_REACH) ctx.world.remove(e);
    else if (!waited) keep.push(u.crew[i]!);
  });
  u.crew = keep;
  return keep.length === 0;
};
