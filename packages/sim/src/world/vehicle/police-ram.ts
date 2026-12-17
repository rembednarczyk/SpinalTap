import type { EntityId, Vec3 } from "@seki/core";
import type { SimContext } from "../context";
import { offend } from "../street";

/*
 * Her car rams a patrol car of Tessen's (ADR-0116 stage 8c2): an assault on the police (`policeAssault`, heat 2), which
 * the rammed car's crew reports seeing her or not (`Offence.crew`). The contact is the body's against the street's
 * vehicles (`collideTraffic`): the patrols on their beats are of the traffic. The units on calls are cars with physics,
 * and cars with physics do not meet one another yet (ADR-0116 §3: one driven at a time), so they cannot be rammed.
 */

/** The closing speed past which her car's hit on a patrol car is ramming it (m/s, some 15 km/h): a bump while parking is none. */
export const RAM_SPEED = 4;

/** Her car hit `other` closing at `speed` (m/s) at `at`: an assault on the police if `other` is a patrol car and the hit hard enough. */
export const rammedPolice = (ctx: SimContext, other: EntityId | null, speed: number, at: Vec3): void => {
  if (other === null || speed <= RAM_SPEED) return;
  const patrol = ctx.world.with("vehicle").entities.find((v) => v.id === other);
  if (!patrol?.vehicle.patrol) return;
  offend(ctx, "policeAssault", at, undefined, undefined, { atWheel: true, crew: other });
};
