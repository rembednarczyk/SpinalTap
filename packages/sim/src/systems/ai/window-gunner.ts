import { type Vec3, type WeaponId, npcWeapon } from "@seki/core";
import type { Entity } from "../../world/components";
import type { SimContext, System } from "../../world/context";
import { lowerFlag } from "../../world/domain-ops";
import { chestOf, clearShot } from "../../world/hitscan";
import { FIRED_FLAG, joinedUnits, keptOnHunt, tessenOn } from "../../world/police-chase";
import type { PoliceUnit } from "../../world/police-unit";
import { deriveRandom } from "../../rng/derive-random";
import { NPC_CRIT, fireShot, npcSpreadOf } from "../combat-system";
import { crewSight } from "../police-sight";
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
 */

/** The passenger's gun: the NPCs' pistol, one-handed out of the window (ADR-0097 §3). */
export const WINDOW_WEAPON: WeaponId = "unity9";
/** One shot a car this often (s): a guard on foot with the gun fires each 1.1 s, a passenger in a car on the move less. */
export const WINDOW_INTERVAL = 1.5;
/** Its aim cone is this much wider than a guard's on foot: it fires from a car on the move. */
export const WINDOW_SPREAD = 1.5;
/** The passenger's window, from the car's feet: out to its right side and up to a seated shoulder (m; the crew's eyes at 1.6 m). */
const WINDOW = { out: 1.0, up: 1.3 } as const;
/** The level of Tessen's hunt its cars fire from (§5: level 2). */
const FIRING_LEVEL = 2;

type CarBody = Entity & { police: PoliceUnit };

/** Where the passenger's shot leaves the car: its right window (the car's forward is (sin yaw, cos yaw)). */
export const windowOf = (car: Pick<Entity, "position" | "yaw">): Vec3 => ({
  x: car.position.x + Math.cos(car.yaw) * WINDOW.out,
  y: car.position.y + WINDOW.up,
  z: car.position.z - Math.sin(car.yaw) * WINDOW.out,
});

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

/** The hunt's cars whose passenger may fire at her now: a body, the whole crew in, one of the hunt's, and she in its crew's sight and the window's line. */
const gunners = (ctx: SimContext, player: Entity): CarBody[] => {
  const d = ctx.session.police;
  const heat = ctx.state.domain.heat;
  const joined = joinedUnits(ctx.state.domain.flags);
  const units = new Map(d.units.filter((u) => u.stage !== "return" && u.crew.length === 0 && u.acts.length === 0 && keptOnHunt(d, u, heat, joined)).map((u) => [u.id, u] as const));
  const range = npcWeapon(WINDOW_WEAPON).range;
  return (ctx.world.with("car", "police").entities as CarBody[])
    .filter((e) => units.has(e.id))
    .sort((a, b) => a.id - b.id)
    .filter((e) => {
      const seen = crewSight(ctx, e, player);
      return seen !== null && seen <= range && clearShot(ctx.world, windowOf(e), chestOf(player));
    });
};

/** One shot of the passenger of `car` at her chest, its randomness the car's and the step's own. */
const fireFromWindow = (ctx: SimContext, car: Entity, player: Entity): void => {
  const from = windowOf(car);
  const gunner = windowGunner(car, from);
  const to = chestOf(player);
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
