import { type Vec3, type WeaponId, bodySpec, npcWeapon } from "@seki/core";
import type { Entity } from "../../world/components";
import type { SimContext, System } from "../../world/context";
import { lowerFlag } from "../../world/domain-ops";
import { chestOf, clearShot } from "../../world/hitscan";
import { FIRED_FLAG, joinedUnits, keptOnHunt, tessenOn } from "../../world/police-chase";
import { CREW_SIZE, crewInside } from "../../world/police-seats";
import type { PoliceUnit } from "../../world/police-unit";
import { deriveRandom } from "../../rng/derive-random";
import { rayAabb } from "../../world/collision";
import { restOf } from "../../world/vehicle/body";
import { NPC_CRIT, fireShot, npcSpreadOf } from "../combat-system";
import { crewSight } from "../police-sight";
import { holdsFire } from "./fire-discipline";
import { dropWindowToken, takeWindowToken, windowTokens } from "./ganger-tokens";

/*
 * Shots from the window of Tessen's patrol car (ADR-0116 §5 level 2, stage 6c2). Pattern: the police of GTA, whose
 * cars from the second star fire at a driver who runs, the passenger out of the window while the driver drives, and
 * the drive-by of ADR-0097 (one-handed guns only, out of the window). The passenger is no entity: for each shot a
 * gunner with no body stands in the window (`windowGunner`), the patrol car's id and a one-handed gun of the NPCs',
 * and `fireShot` takes it as any other. It fires only with an attack token (ADR-0089) of the pool on foot gunners
 * share, held as a flag of the domain (`takeWindowToken`), and only once she fired (`FIRED_FLAG`), she at the wheel,
 * Tessen at level 2 or more. Differences: one shot each `WINDOW_INTERVAL` at the car's own phase of the clock, its
 * randomness a stream of its own (`deriveRandom`), so a save loads into the same shots with nothing more saved.
 * It leans out of the window on her side, a hand out of its body (G-1530), and holds its fire while its own body, one of
 * Tessen's or a civilian stands on the line (G-1531, `holdsFire`).
 */

/** The passenger's gun: the NPCs' pistol, one-handed out of the window (ADR-0097 §3). */
export const WINDOW_WEAPON: WeaponId = "unity9";
/** One shot a car this often (s): a guard on foot with the gun fires each 1.1 s, a passenger in a car on the move less. */
export const WINDOW_INTERVAL = 1.5;
/** Its aim cone is this much wider than a guard's on foot: it fires from a car on the move. */
export const WINDOW_SPREAD = 1.5;
/** The patrol cars' body (ADR-0116): every unit of the hunt drives one. */
const MODEL = "tessen-hover";
/**
 * The window the shot leaves by, from the car's middle and feet: a gun hand out past its side (half width 1.12 m), as
 * the drive-by's (ADR-0097), up to a seated shoulder (m; the crew's eyes at 1.6 m, its box 0.6-1.88 m over the ground).
 */
const WINDOW = { out: bodySpec(MODEL).half.x + 0.3, up: 1.3 } as const;
/** The level of Tessen's hunt its cars fire from (§5: level 2). */
const FIRING_LEVEL = 2;

type CarBody = Entity & { police: PoliceUnit };

/**
 * Where the passenger's shot at `toward` leaves the car: the window on its side, the right one when it is straight ahead
 * (the car's forward is (sin yaw, cos yaw), its right (cos yaw, -sin yaw)). Before G-1530 always the right one: her
 * on its left, the shot went through its own body.
 */
export const windowOf = (car: Pick<Entity, "position" | "yaw">, toward: Vec3): Vec3 => {
  const [rx, rz] = [Math.cos(car.yaw), -Math.sin(car.yaw)];
  const side = (toward.x - car.position.x) * rx + (toward.z - car.position.z) * rz < 0 ? -1 : 1;
  return { x: car.position.x + rx * WINDOW.out * side, y: car.position.y + WINDOW.up, z: car.position.z + rz * WINDOW.out * side };
};

/** Does the line from `from` to `to` cross the car's own body (its box on the repulsors, untilted)? Her straight before or behind it, within its width. */
export const throughOwnBody = (car: Pick<Entity, "position" | "yaw">, from: Vec3, to: Vec3): boolean => {
  const half = bodySpec(MODEL).half;
  const [c, s] = [Math.cos(car.yaw), Math.sin(car.yaw)];
  const local = (p: Vec3): Vec3 => {
    const [dx, dz] = [p.x - car.position.x, p.z - car.position.z];
    return { x: dx * c - dz * s, y: p.y - car.position.y - restOf(MODEL), z: dx * s + dz * c };
  };
  const [a, b] = [local(from), local(to)];
  const len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1;
  const dir = { x: (b.x - a.x) / len, y: (b.y - a.y) / len, z: (b.z - a.z) / len };
  return rayAabb(a, dir, { min: { x: -half.x, y: -half.y, z: -half.z }, max: half }, len) !== null;
};

/** A gunner with no body in the window: the car's id, the gun loaded, still, nothing fired yet. */
const windowGunner = (car: Entity, at: Vec3): Entity => {
  const stats = npcWeapon(WINDOW_WEAPON);
  return {
    id: car.id,
    position: at,
    prevPosition: at,
    yaw: car.yaw,
    prevYaw: car.yaw,
    pitch: 0,
    faction: "tessen",
    combatant: { weapon: WINDOW_WEAPON, stats, slot: "secondary", loaded: stats.magazine, reloading: 0, cooldown: 0, holstered: false, drawing: 0, bloom: 0 },
  };
};

/**
 * The hunt's cars whose passenger may fire at her now: a body, both seats' men in (one alone drives, G-1868), one of the hunt's, and she in its crew's
 * sight (40 m, the gun's reach as the NPCs fire it) and the window's line, past its own body and nobody Tessen spares on it.
 */
const gunners = (ctx: SimContext, player: Entity): CarBody[] => {
  const d = ctx.session.police;
  const heat = ctx.state.domain.heat;
  const joined = joinedUnits(ctx.state.domain.flags);
  const units = new Map(d.units.filter((u) => u.stage !== "return" && crewInside(u).length === CREW_SIZE && keptOnHunt(d, u, heat, joined)).map((u) => [u.id, u] as const));
  return (ctx.world.with("car", "police").entities as CarBody[])
    .filter((e) => units.has(e.id))
    .sort((a, b) => a.id - b.id)
    .filter((e) => crewSight(ctx, e, player) !== null && openLine(ctx, e, player));
};

/** The window's line to her chest: no solid on it, nor its own body, nor one Tessen would not fire through. */
export const openLine = (ctx: SimContext, car: Pick<Entity, "id" | "position" | "yaw">, player: Entity): boolean => {
  const chest = chestOf(player);
  const from = windowOf(car, chest);
  return clearShot(ctx.world, from, chest) && !throughOwnBody(car, from, chest) && !holdsFire(ctx.world, { id: car.id, faction: "tessen" }, player.id, from, chest);
};

/** One shot of the passenger of `car` at her chest, its randomness the car's and the step's own. */
const fireFromWindow = (ctx: SimContext, car: Entity, player: Entity): void => {
  const to = chestOf(player);
  const from = windowOf(car, to);
  const gunner = windowGunner(car, from);
  const len = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) || 1;
  const dir = { x: (to.x - from.x) / len, y: (to.y - from.y) / len, z: (to.z - from.z) / len };
  fireShot(ctx, { shooter: gunner, origin: from, dir, spread: npcSpreadOf(ctx, gunner) * WINDOW_SPREAD, ...NPC_CRIT }, deriveRandom(ctx.seed, `window:${car.id}:${ctx.tick}`));
};

/**
 * After the player's trigger and before the dead leave: Tessen's hunt over, she fired no more (`FIRED_FLAG` down); the cars
 * that may fire keep or take their tokens and fire on their phase; the rest give theirs back. Nothing out: nothing read.
 */
export const policeWindowSystem: System = {
  name: "police-window",
  run(ctx) {
    const heat = ctx.state.domain.heat;
    const flags = ctx.state.domain.flags;
    if (!tessenOn(heat) && flags.includes(FIRED_FLAG)) lowerFlag(ctx, FIRED_FLAG);
    const held = windowTokens(ctx.state.domain.flags);
    if (ctx.session.police.units.length === 0 && held.length === 0) return;
    const player = ctx.session.gameOver ? null : (ctx.world.with("player").first ?? null);
    const firing = player !== null && ctx.session.driving !== null && tessenOn(heat) && heat.level >= FIRING_LEVEL && ctx.state.domain.flags.includes(FIRED_FLAG);
    const cars = firing ? gunners(ctx, player) : [];
    const ids = new Set(cars.map((c) => c.id));
    for (const w of held) if (!ids.has(w.id)) dropWindowToken(ctx, w.id);
    const phase = Math.max(1, Math.round(WINDOW_INTERVAL / ctx.dt));
    for (const car of cars) {
      if (!takeWindowToken(ctx, car.id, car.position, player!.position)) continue;
      if ((ctx.tick + car.id) % phase === 0) fireFromWindow(ctx, car, player!);
    }
  },
};
