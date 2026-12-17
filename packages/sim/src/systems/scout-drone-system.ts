import type { Vec3 } from "@seki/core";
import type { Entity } from "../world/components";
import type { SimContext, System } from "../world/context";
import { chestOf, clearSight } from "../world/hitscan";
import { inCreationOrder } from "../world/ordering";
import {
  DRONE_COUNT,
  DRONE_FALL,
  DRONE_HITS,
  DRONE_LEVEL,
  DRONE_REPLACE,
  DRONE_SIGHT,
  droneExit,
  droneGoal,
  droneStart,
  fallStep,
  flyToward,
  shotThroughDrone,
} from "../world/scout-drones";

/*
 * Tessen's scout drones over her at the top of the hunt (ADR-0116 stage 7b). While Tessen hunts her at
 * level 3, two drones fly in from afar and hang over her, one on each side; one that sees her keeps
 * Tessen in contact (`droneSees`, read by the crime system's `hunterContact`), so the cars on the hunt
 * go where she is. They do not shoot. Her shots bring one down after `DRONE_HITS` hits (`shootDrones`,
 * from the combat system), and so does a short circuit of the scanner (it is a device). A downed one
 * falls, is gone, and another comes after `DRONE_REPLACE` s while the level holds; when it drops they
 * fly away. Not saved: after a load at level 3 they come in again. No randomness.
 */

type Drone = Entity & { scoutDrone: NonNullable<Entity["scoutDrone"]> };

const flying = (d: Drone): boolean => d.scoutDrone.falling === 0 && !d.scoutDrone.leaving;

const dronesOf = (ctx: SimContext): Drone[] => inCreationOrder(ctx.world.with("scoutDrone")) as Drone[];

/** Does a drone of Tessen's see her (in `DRONE_SIGHT` m, nothing solid between it and her chest)? */
export const droneSees = (ctx: SimContext, player: Entity): boolean => {
  const chest = chestOf(player);
  return dronesOf(ctx).some((d) => flying(d) && Math.hypot(chest.x - d.position.x, chest.y - d.position.y, chest.z - d.position.z) <= DRONE_SIGHT && clearSight(ctx.world, d.position, chest));
};

/** Her shot from `from` with its lines ending at `ends`: a flying drone that a line passes through takes a hit. */
export const shootDrones = (ctx: SimContext, from: Vec3, ends: readonly Vec3[]): void => {
  for (const d of dronesOf(ctx)) if (flying(d) && ends.some((to) => shotThroughDrone(d.position, from, to))) d.scoutDrone.hits += 1;
};

/**
 * A drone of rank `rank` where it comes in from. No key: the save takes keyed entities only, and they are not saved;
 * the scanner names an unkeyed upload's target by its id for the session, and a hack of one gives no XP (none to remember it by).
 */
const droneEntity = (ctx: SimContext, rank: number, her: Vec3): Entity => {
  const at = droneStart(rank, her);
  return {
    id: ctx.streamer.takeId(),
    position: at,
    prevPosition: at,
    yaw: 0,
    prevYaw: 0,
    pitch: 0,
    velocity: { x: 0, y: 0, z: 0 },
    view: { kind: "drone" },
    faction: "tessen",
    device: { kind: "drone", network: "tessen-drones", faction: "tessen", spot: 0, cooldown: 0, noise: 0, broken: 0 },
    scoutDrone: { rank, hits: 0, falling: 0, leaving: false },
  };
};

/** One step of a drone: its fall, its way off, or its way to her; true while it stays in the world. */
const stepDrone = (d: Drone, her: Vec3, dt: number): boolean => {
  const s = d.scoutDrone;
  // Shot down or shorted by her scanner: it falls and is gone.
  if (s.falling === 0 && !s.leaving && (s.hits >= DRONE_HITS || (d.device?.broken ?? 0) > 0)) s.falling = dt / 2;
  const from = d.position;
  if (s.falling > 0) {
    d.position = fallStep(from, s.falling, dt);
    s.falling += dt;
  } else {
    const goal = s.leaving ? droneExit(from, her) : droneGoal(s.rank, her, from);
    d.position = flyToward(from, goal, dt);
    if (s.leaving && d.position.x === goal.x && d.position.y === goal.y && d.position.z === goal.z) return false;
    const [dx, dz] = [her.x - d.position.x, her.z - d.position.z];
    if (Math.hypot(dx, dz) > 0.5) d.yaw = Math.atan2(dx, dz);
  }
  d.velocity = { x: (d.position.x - from.x) / dt, y: (d.position.y - from.y) / dt, z: (d.position.z - from.z) / dt };
  return s.falling < DRONE_FALL;
};

export const createScoutDroneSystem = (): System => {
  /** The step from which each rank may come again after its drone was downed. */
  const ready = new Map<number, number>();
  return {
    name: "scout-drones",
    run(ctx) {
      const player = ctx.session.gameOver ? null : (ctx.world.with("player").first ?? null);
      const heat = ctx.state.domain.heat;
      const top = player !== null && heat.faction === "tessen" && heat.level >= DRONE_LEVEL;
      const drones = dronesOf(ctx);
      if (!player) {
        for (const d of drones) ctx.world.remove(d);
        return;
      }
      for (const d of drones) {
        // Off when the top of the hunt is over, back to her when it comes again.
        if (d.scoutDrone.falling === 0) d.scoutDrone.leaving = !top;
        if (stepDrone(d, player.position, ctx.dt)) continue;
        if (!d.scoutDrone.leaving) ready.set(d.scoutDrone.rank, ctx.tick + Math.round(DRONE_REPLACE / ctx.dt));
        ctx.world.remove(d);
      }
      if (!top) {
        ready.clear();
        return;
      }
      for (let rank = 0; rank < DRONE_COUNT; rank++) {
        if (drones.some((d) => d.scoutDrone.rank === rank && ctx.world.has(d)) || (ready.get(rank) ?? 0) > ctx.tick) continue;
        ctx.world.add(droneEntity(ctx, rank, player.position));
      }
    },
  };
};
