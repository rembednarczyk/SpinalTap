import type { Entity } from "../world/components";
import type { SimContext } from "../world/context";
import { fits, solidGaps } from "../world/vehicle/beside-car";
import { BODY, type Vehicle } from "./traffic-yield";

/**
 * Pushes a body out of a vehicle's footprint (no knock-down yet: the vehicle has stopped before it,
 * ADR-0050): the player's, and a passer-by's who stepped out within its stopping distance (G-953).
 * Not one a floor above or below (the car park over P-1): as the movement's push between bodies.
 */
export const pushOut = (who: Entity, v: Vehicle): void => {
  if (Math.abs(who.position.y - v.position.y) >= (who.body?.height ?? 0)) return;
  const st = v.vehicle;
  const tx = Math.sin(v.yaw);
  const tz = Math.cos(v.yaw);
  const dx = who.position.x - v.position.x;
  const dz = who.position.z - v.position.z;
  const fwd = dx * tx + dz * tz;
  const lat = dx * tz - dz * tx;
  const r = who.body?.radius ?? BODY;
  const inFwd = st.half.l + r - Math.abs(fwd);
  const inLat = st.half.w + r - Math.abs(lat);
  if (inFwd <= 0 || inLat <= 0) return;
  const p = who.position;
  who.position =
    inLat < inFwd
      ? { x: p.x + tz * Math.sign(lat || 1) * inLat, y: p.y, z: p.z - tx * Math.sign(lat || 1) * inLat }
      : { x: p.x + tx * Math.sign(fwd || 1) * inFwd, y: p.y, z: p.z + tz * Math.sign(fwd || 1) * inFwd };
};

/**
 * The player's push (`pushOut`), never into a wall (ADR-0136 stage 1): with one behind her she stays where she
 * stood as the step began. Not at the wheel (ADR-0097): her body is in her car, whose own collision keeps them apart.
 */
export const pushPlayerOut = (ctx: SimContext, player: Entity, v: Vehicle): void => {
  if (ctx.session.driving !== null) return;
  const from = player.position;
  pushOut(player, v);
  const to = player.position;
  if (to === from) return;
  const { walls, parked } = solidGaps(ctx, to, BODY, to.y);
  if (!fits([...walls, ...parked], to, from)) player.position = { x: player.prevPosition.x, y: from.y, z: player.prevPosition.z };
};
