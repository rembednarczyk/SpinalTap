import { type EntityId, VEHICLE_SIZE, bodySpec, hasFlag, stowedSpotFlag, stowedTrunkFlag } from "@seki/core";
import type { Aabb } from "./collision";
import type { Entity, HideKind } from "./components";
import type { SimContext } from "./context";
import { raiseFlag } from "./domain-ops";
import { inCreationOrder } from "./ordering";
import { offend } from "./street";
import { attitude } from "./vehicle/frame";
import { isPoliceCar } from "./vehicle/police-car";
import { type CarState, forwardSpeed } from "./vehicle/state";

/**
 * Where a carried body can be stowed for good (ADR-0119 §6, E4): a hiding place of the content
 * (a container, a dumpster, a locker, a freezer) by its side, the trunk of a parked car of the map
 * or of one of her own cars from behind it. One body each, for good: a spot or a parked car is
 * taken by a flag (`stowed:...`), her car by its `trunk` (saved with it).
 */

/** How close to a hiding place's side the player has to stand to put a body in, metres. */
export const HIDE_REACH = 1;
/** How close to the middle of a car's back she has to stand to put a body in its trunk, metres. */
export const TRUNK_REACH = 1.2;
/** Most height between her feet and a car's: no trunk through a floor. */
const TRUNK_REACH_Y = 1.5;
/** Most height between the feet: no hiding place through a floor (as for picking a body up). */
const SPOT_REACH_Y = 0.8;
/** Fastest a car of hers may roll and still take a body in its trunk (m/s): it stands. */
const TRUNK_STILL = 0.5;

export interface Stowage {
  /** The hiding place's entity, or the car's. */
  readonly id: EntityId;
  readonly kind: HideKind;
  /** Ground distance from her to it (its side, the middle of a car's back). */
  readonly distance: number;
  /** Marks it taken for good. */
  readonly take: (ctx: SimContext) => void;
}

type Spot = Entity & { hide: HideKind; solid: Aabb };
type Car = Entity & { car: CarState };

/** Ground distance from (x, z) to the box's footprint; 0 inside it. */
const toFootprint = (box: Aabb, x: number, z: number): number =>
  Math.hypot(Math.max(box.min.x - x, 0, x - box.max.x), Math.max(box.min.z - z, 0, z - box.max.z));

/** The floor's centre of a hiding place: where a body put in it lies, what names it in its flag. */
export const spotCentre = (s: { readonly solid: Aabb }): { x: number; y: number; z: number } => ({
  x: (s.solid.min.x + s.solid.max.x) / 2,
  y: s.solid.min.y,
  z: (s.solid.min.z + s.solid.max.z) / 2,
});

/** Ground distance from (x, z) to the middle of the back of a car at `at` facing `yaw`, `length` long. */
const toBack = (at: Entity["position"], yaw: number, length: number, x: number, z: number): number =>
  Math.hypot(x - (at.x - Math.sin(yaw) * (length / 2)), z - (at.z - Math.cos(yaw) * (length / 2)));

const spots = (ctx: SimContext, player: Entity, flags: readonly string[]): Stowage[] => {
  const out: Stowage[] = [];
  for (const e of inCreationOrder(ctx.world.with("hide", "solid")) as Spot[]) {
    if (player.position.y < e.solid.min.y - SPOT_REACH_Y || player.position.y > e.solid.max.y) continue;
    const distance = toFootprint(e.solid, player.position.x, player.position.z);
    if (distance > HIDE_REACH) continue;
    const flag = stowedSpotFlag(spotCentre(e));
    if (!hasFlag(flags, flag)) out.push({ id: e.id, kind: e.hide, distance, take: (c) => raiseFlag(c, flag) });
  }
  return out;
};

const parkedTrunks = (ctx: SimContext, player: Entity, flags: readonly string[]): Stowage[] => {
  const out: Stowage[] = [];
  for (const e of inCreationOrder(ctx.world.with("parkedCar"))) {
    const p = e.parkedCar;
    if (Math.abs(player.position.y - e.position.y) > TRUNK_REACH_Y) continue;
    const distance = toBack(e.position, p.yaw, VEHICLE_SIZE[p.model].length, player.position.x, player.position.z);
    if (distance > TRUNK_REACH) continue;
    const flag = stowedTrunkFlag(p.place);
    // Forcing a stranger's trunk is a break-in (ADR-0116 stage 8d2), where the car stands.
    const at = { ...e.position };
    if (!hasFlag(flags, flag))
      out.push({
        id: e.id,
        kind: "trunk",
        distance,
        take: (c) => {
          raiseFlag(c, flag);
          offend(c, "carBreakIn", at);
        },
      });
  }
  return out;
};

const ownTrunks = (ctx: SimContext, player: Entity): Stowage[] => {
  const out: Stowage[] = [];
  for (const e of inCreationOrder(ctx.world.with("car")) as Car[]) {
    const c = e.car;
    if (c.trunk || e.id === ctx.session.driving || isPoliceCar(e) || Math.abs(forwardSpeed(c)) > TRUNK_STILL) continue;
    if (Math.abs(player.position.y - c.pos.y) > TRUNK_REACH_Y) continue;
    const distance = toBack(c.pos, attitude(c.q).yaw, bodySpec(c.model).half.z * 2, player.position.x, player.position.z);
    if (distance <= TRUNK_REACH) {
      out.push({
        id: e.id,
        kind: "trunk",
        distance,
        take: () => {
          c.trunk = true;
        },
      });
    }
  }
  return out;
};

/** The nearest free place in reach to stow a body in, on her level; ties go to the older one (hiding places first). */
export const stowageNear = (ctx: SimContext, player: Entity): Stowage | null => {
  const flags = ctx.state.domain.flags;
  let best: Stowage | null = null;
  for (const s of [...spots(ctx, player, flags), ...parkedTrunks(ctx, player, flags), ...ownTrunks(ctx, player)]) if (!best || s.distance < best.distance) best = s;
  return best;
};
