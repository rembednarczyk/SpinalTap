import type { Vec3 } from "@seki/core";
import type { Entity } from "../world/components";
import type { SimContext, System } from "../world/context";
import { lowerFlag, raiseFlag } from "../world/domain-ops";
import { chestOf, clearSight } from "../world/hitscan";
import { inCreationOrder } from "../world/ordering";
import {
  DRONE_COUNT,
  DRONE_FALL,
  DRONE_HITS,
  DRONE_LEVEL,
  DRONE_REPLACE,
  DRONE_SIGHT,
  droneAt,
  droneExit,
  fallStep,
  flyToward,
  scoutBack,
  scoutBackFlag,
  scoutFlag,
  scoutsOut,
  shotThroughDrone,
} from "../world/scout-drones";

/*
 * Tessen's scout drones over her at the top of the hunt (ADR-0116 stage 7b). While Tessen hunts her at
 * level 3, two drones fly in from afar and hang over her, one on each side; one that sees her keeps
 * Tessen in contact (`droneSees`, read by the crime system's `hunterContact`), so the cars on the hunt
 * go where she is. They do not shoot. Her shots bring one down after `DRONE_HITS` hits (`shootDrones`,
 * from the combat system), and so does a short circuit of the scanner (it is a device). A downed one
 * falls, is gone, and another comes after `DRONE_REPLACE` s while the level holds; when it drops they
 * fly away. No randomness.
 *
 * Saved through the domain's flags (`scoutFlag`, `scoutBackFlag`), not as entities: a flying drone's place is a
 * function of her place and the step it set off (`droneAt`), so a loaded game puts it where the saved one had it and
 * runs on as it would have. A falling or leaving one sees nothing and is no flag any more; a load drops it.
 */

type Drone = Entity & { scoutDrone: NonNullable<Entity["scoutDrone"]> };

const flying = (d: Drone): boolean => d.scoutDrone.falling === 0 && !d.scoutDrone.leaving;

const dronesOf = (ctx: SimContext): Drone[] => inCreationOrder(ctx.world.with("scoutDrone")) as Drone[];

/** Does a drone of Tessen's see her (in `DRONE_SIGHT` m, nothing solid between it and her chest)? */
export const droneSees = (ctx: SimContext, player: Entity): boolean => {
  const chest = chestOf(player);
  return dronesOf(ctx).some((d) => flying(d) && Math.hypot(chest.x - d.position.x, chest.y - d.position.y, chest.z - d.position.z) <= DRONE_SIGHT && clearSight(ctx.world, d.position, chest));
};

/** Her shot from `from` with its lines ending at `ends`: a flying drone that a line passes through takes a hit, in its flag too. */
export const shootDrones = (ctx: SimContext, from: Vec3, ends: readonly Vec3[]): void => {
  for (const d of dronesOf(ctx)) {
    if (!flying(d) || !ends.some((to) => shotThroughDrone(d.position, from, to))) continue;
    const out = scoutsOut(ctx.state.domain.flags).find((s) => s.rank === d.scoutDrone.rank);
    d.scoutDrone.hits += 1;
    if (!out) continue;
    lowerFlag(ctx, out.flag);
    raiseFlag(ctx, scoutFlag(out.rank, out.since, d.scoutDrone.hits));
  }
};

/**
 * A drone of rank `rank` at `at`, with `hits` in it. No key: the save takes keyed entities only, and the drones are
 * saved as flags; the scanner names an unkeyed upload's target by its id for the session, and a hack of one gives no
 * XP (none to remember it by).
 */
const droneEntity = (takeId: () => number, rank: number, at: Vec3, hits: number): Drone => ({
  id: takeId(),
  position: at,
  prevPosition: at,
  yaw: rank === 0 ? Math.PI / 2 : -Math.PI / 2,
  prevYaw: rank === 0 ? Math.PI / 2 : -Math.PI / 2,
  pitch: 0,
  velocity: { x: 0, y: 0, z: 0 },
  view: { kind: "drone" },
  faction: "tessen",
  device: { kind: "drone", network: "tessen-drones", faction: "tessen", spot: 0, cooldown: 0, noise: 0, broken: 0 },
  scoutDrone: { rank, hits, falling: 0, leaving: false },
});

/** A falling or leaving drone's step; true while it stays in the world. */
const stepGone = (d: Drone, her: Vec3, dt: number): boolean => {
  const s = d.scoutDrone;
  const from = d.position;
  if (s.falling > 0) {
    d.position = fallStep(from, s.falling, dt);
    s.falling += dt;
  } else {
    const goal = droneExit(from, her);
    d.position = flyToward(from, goal, dt);
    if (d.position.x === goal.x && d.position.y === goal.y && d.position.z === goal.z) return false;
  }
  d.velocity = { x: (d.position.x - from.x) / dt, y: (d.position.y - from.y) / dt, z: (d.position.z - from.z) / dt };
  return s.falling < DRONE_FALL;
};

/** The flying drones by the flags: each at its place over her, made again after a load; downed ones start to fall. */
const flyOut = (ctx: SimContext, drones: readonly Drone[], her: Vec3): void => {
  for (const out of scoutsOut(ctx.state.domain.flags)) {
    let d = drones.find((x) => flying(x) && x.scoutDrone.rank === out.rank);
    const at = droneAt(out.rank, her, (ctx.tick - out.since) * ctx.dt);
    if (!d) d = ctx.world.add(droneEntity(() => ctx.streamer.takeId(), out.rank, at, out.hits)) as Drone;
    // Shot down or shorted by her scanner: it falls and is gone, and its rank comes again after a while.
    if (out.hits >= DRONE_HITS || (d.device?.broken ?? 0) > 0) {
      d.scoutDrone.falling = ctx.dt / 2;
      lowerFlag(ctx, out.flag);
      raiseFlag(ctx, scoutBackFlag(out.rank, ctx.tick + Math.round(DRONE_REPLACE / ctx.dt)));
      continue;
    }
    const from = d.position;
    d.position = at;
    d.velocity = { x: (at.x - from.x) / ctx.dt, y: (at.y - from.y) / ctx.dt, z: (at.z - from.z) / ctx.dt };
  }
};

/**
 * A loaded game's flying drones (ADR-0116 stage 7c), by the flags, where the saved step left them (`tick` is the
 * saved one: its last step ran at `tick - 1`). The scanner runs before this system, so without them the first step
 * after a load would not see a drone, and an upload into one would be cut off.
 */
export const restoreScoutDrones = (world: SimContext["world"], takeId: () => number, flags: readonly string[], her: Vec3 | null, tick: number, dt: number): void => {
  if (!her) return;
  for (const out of scoutsOut(flags)) world.add(droneEntity(takeId, out.rank, droneAt(out.rank, her, (tick - 1 - out.since) * dt), out.hits));
};

export const createScoutDroneSystem = (): System => ({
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
    const flags = ctx.state.domain.flags;
    if (!top) {
      // The top of the hunt is over: they fly off, and a downed one's wait ends.
      for (const out of scoutsOut(flags)) lowerFlag(ctx, out.flag);
      for (let rank = 0; rank < DRONE_COUNT; rank++) {
        const back = scoutBack(flags, rank).flag;
        if (back) lowerFlag(ctx, back);
      }
      for (const d of drones) if (flying(d)) d.scoutDrone.leaving = true;
    } else {
      for (let rank = 0; rank < DRONE_COUNT; rank++) {
        const back = scoutBack(flags, rank);
        if (scoutsOut(flags).some((s) => s.rank === rank) || back.back > ctx.tick) continue;
        if (back.flag) lowerFlag(ctx, back.flag);
        raiseFlag(ctx, scoutFlag(rank, ctx.tick, 0));
      }
      flyOut(ctx, drones, player.position);
    }
    for (const d of drones) if (!flying(d) && ctx.world.has(d) && !stepGone(d, player.position, ctx.dt)) ctx.world.remove(d);
  },
});
