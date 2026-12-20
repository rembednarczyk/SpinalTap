import type { EntityId, Vec3 } from "@seki/core";
import type { SimContext } from "../context";
import { offend } from "../street";

/*
 * Her car rams a patrol car of Tessen's (ADR-0116 stage 8c2): an assault on the police (`policeAssault`, heat 2), which
 * the rammed car's crew reports seeing her or not (`Offence.crew`). The contact is the body's against the street's
 * vehicles (`collideTraffic`): the patrols on their beats are of the traffic. The units on calls are cars with physics,
 * which meet her car as bodies since stage 6e (`car-pair.ts`): a crash, no ramming of them yet (only the traffic's are).
 */

/** The closing speed past which her car's hit on a patrol car is ramming it (m/s, some 15 km/h): a bump while parking is none. */
export const RAM_SPEED = 4;

/**
 * Her car (at `at`, with velocity `vel`) hit `other`: an assault on the police if `other` is a patrol car, she drove into
 * it faster than `RAM_SPEED` and they closed faster than it too, along the line between them (G-1786: a patrol driving
 * into her standing car is none, a nudge into the back of one driving away is none).
 */
export const rammedPolice = (ctx: SimContext, other: EntityId | null, at: Vec3, vel: Vec3): void => {
  if (other === null) return;
  const patrol = ctx.world.with("vehicle").entities.find((v) => v.id === other);
  if (!patrol?.vehicle.patrol) return;
  const [dx, dz] = [patrol.position.x - at.x, patrol.position.z - at.z];
  const d = Math.hypot(dx, dz);
  const [px, pz] = [Math.sin(patrol.yaw) * patrol.vehicle.v, Math.cos(patrol.yaw) * patrol.vehicle.v];
  const rammed = ctx.session.street.rammedCars;
  if (d < 1e-6 || rammed.has(patrol.vehicle)) return;
  const own = (vel.x * dx + vel.z * dz) / d;
  if (own <= RAM_SPEED || own - (px * dx + pz * dz) / d <= RAM_SPEED) return;
  // One report a car (as a shot through it, `shotCars`): pushed on, it is the same ramming. Back from its timetable
  // with the same id it is another car (G-1809).
  rammed.add(patrol.vehicle);
  offend(ctx, "policeAssault", at, undefined, undefined, { atWheel: true, crew: other });
};
