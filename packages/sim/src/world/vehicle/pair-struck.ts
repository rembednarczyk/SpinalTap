import type { EntityId } from "@seki/core";
import type { SimContext } from "../context";
import type { PairHit } from "./car-pair";

/*
 * Her car's crash into another car with physics heard once (ADR-0130 §5, ADR-0116 stage 6e): the other car is struck
 * as a vehicle of the traffic is (`struckVehicle`), its `VehicleHit` with `struck` and its share of the energy before
 * hers in the step, and its own hit of that crash none. Whichever of the two the step moves first: the ids' order is
 * no matter (Tessen's units' ids are lower than her cars'). Two cars she does not drive keep a hit each (G-1827).
 */

/** Her car (`mine`) hit another car with physics in the step past `tap` m/s: the other's hit, struck. Before her own hit. */
export const struckPair = (ctx: SimContext, pairs: ReadonlyMap<EntityId, PairHit>, mine: EntityId, tap: number): void => {
  const hit = pairs.get(mine);
  if (!hit || hit.speed <= tap) return;
  const other = ctx.world.with("car").entities.find((e) => e.id === hit.other);
  if (!other) return;
  ctx.bus.emit("VehicleHit", { vehicleId: hit.other, other: mine, energy: hit.theirs, at: { ...other.position }, struck: true });
};

/** The car `id`'s hardest crash in the step is with her car (`mine`), and hers with it: heard as hers (`struckPair`), not its own. */
export const heardAsHers = (pairs: ReadonlyMap<EntityId, PairHit>, id: EntityId, mine: EntityId | null): boolean =>
  mine !== null && id !== mine && pairs.get(id)?.other === mine && pairs.get(mine)?.other === id;
