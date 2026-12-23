import type { Entity } from "../world/components";
import { BODY, type Vehicle } from "./traffic-yield";

/**
 * Pushes a body out of a vehicle's footprint (no knock-down yet: the vehicle has stopped before it,
 * ADR-0050): the player's, and a passer-by's who stepped out within its stopping distance (G-953).
 * Not one a floor above or below (the car park over P-1): as the movement's push between bodies.
 */
export const pushOut = (who: Entity, v: Vehicle, driving = false): void => {
  // At the wheel (ADR-0097) her body is in her car: the car's own collision keeps them apart.
  if (who.player && driving) return;
  if (!who.player && Math.abs(who.position.y - v.position.y) >= (who.body?.height ?? 0)) return;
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
