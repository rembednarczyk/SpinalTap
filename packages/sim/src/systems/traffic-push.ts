import type { Entity } from "../world/components";
import type { SimContext } from "../world/context";
import { type P2, fitsAlong, solidGaps, wedged } from "../world/vehicle/beside-car";
import { BODY, type Vehicle } from "./traffic-yield";

/** How far a body of radius `r` at `p` is in a vehicle's footprint, lengthways and across (m, 0 or below out of it), and where it is in its frame. */
const depthIn = (v: Vehicle, p: P2, r: number): { fwd: number; lat: number; inFwd: number; inLat: number; tx: number; tz: number } => {
  const [tx, tz] = [Math.sin(v.yaw), Math.cos(v.yaw)];
  const [dx, dz] = [p.x - v.position.x, p.z - v.position.z];
  const [fwd, lat] = [dx * tx + dz * tz, dx * tz - dz * tx];
  return { fwd, lat, inFwd: v.vehicle.half.l + r - Math.abs(fwd), inLat: v.vehicle.half.w + r - Math.abs(lat), tx, tz };
};

/**
 * Pushes a body out of a vehicle's footprint (no knock-down yet: the vehicle has stopped before it,
 * ADR-0050): the player's, and a passer-by's who stepped out within its stopping distance (G-953).
 * Not one a floor above or below (the car park over P-1): as the movement's push between bodies.
 */
export const pushOut = (who: Entity, v: Vehicle): void => {
  if (Math.abs(who.position.y - v.position.y) >= (who.body?.height ?? 0)) return;
  const { fwd, lat, inFwd, inLat, tx, tz } = depthIn(v, who.position, who.body?.radius ?? BODY);
  if (inFwd <= 0 || inLat <= 0) return;
  const p = who.position;
  who.position =
    inLat < inFwd
      ? { x: p.x + tz * Math.sign(lat || 1) * inLat, y: p.y, z: p.z - tx * Math.sign(lat || 1) * inLat }
      : { x: p.x + tx * Math.sign(fwd || 1) * inFwd, y: p.y, z: p.z + tz * Math.sign(fwd || 1) * inFwd };
};

/**
 * The player's push (`pushOut`), never into a wall (ADR-0136 stage 1): with one behind her she is pushed up to
 * it and walks on between them (`wedged`), however thin it is (G-2172). Not at the wheel (ADR-0097): her body is in her car, whose own collision keeps them apart.
 */
export const pushPlayerOut = (ctx: SimContext, player: Entity, v: Vehicle): void => {
  if (ctx.session.driving !== null) return;
  const from = player.position;
  pushOut(player, v);
  const to = player.position;
  if (to === from) return;
  const depth = Math.hypot(to.x - from.x, to.z - from.z);
  const { walls, parked } = solidGaps(ctx, to, BODY + depth, to.y);
  const gaps = [...walls, ...parked];
  if (fitsAlong(gaps, from, to)) return;
  const at = (p: P2) => depthIn(v, p, player.body?.radius ?? BODY);
  const deep = (p: P2): number => Math.min(at(p).inFwd, at(p).inLat);
  const slides = at(from).inFwd <= at(from).inLat;
  const p = wedged(gaps, from, player.prevPosition, { out: { x: (to.x - from.x) / depth, z: (to.z - from.z) / depth }, depth, slides }, deep);
  player.position = { x: p.x, y: from.y, z: p.z };
};
