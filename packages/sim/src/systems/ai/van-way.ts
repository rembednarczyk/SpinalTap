import type { EntityId, Vec3 } from "@seki/core";
import { TRAFFIC_ROWS } from "../../content/traffic";
import type { VehicleState } from "../../world/components";
import type { SimContext } from "../../world/context";
import { BODY, SIDE_MARGIN } from "../traffic-bodies";
import { type Walker, holdLanePlace } from "./crowd-walk";

/*
 * A resident out of a delivery van's way on a pedestrian street (G-2283). Its place on its route runs on with the clock,
 * across the van as well: it pressed against the van's side, the van stood for it, and the two stood for good.
 */

/** A body this near a van's side or nose touches it (m): rule of the game, short of the room walkers pass a van by (`CLEAR`). */
const TOUCH = 0.1;
/** Past the room a van drives by a body at (`BODY` and `SIDE_MARGIN`, `lookAhead`), so it goes on (m). */
const SPARE = 0.05;
/** How much of its step a walker takes back along the van, stepping aside: along a wall behind it, past the van's rear. */
const BACK = 0.6;
/** Run or pushed further than this from the van's side or nose, it has nothing to wait for there (m). */
const LEFT = 2;

type Van = { readonly id: EntityId; readonly position: Vec3; readonly yaw: number; readonly vehicle: VehicleState };

const memo = new WeakMap<object, { tick: number; list: Van[] }>();
/** The delivery vans on their streets, once per step for all walkers; not a wreck, which never drives on. */
const vansOf = (ctx: SimContext): readonly Van[] => {
  const known = memo.get(ctx.world);
  if (known && known.tick === ctx.tick) return known.list;
  const list: Van[] = [];
  for (const e of ctx.world.with("vehicle")) if (TRAFFIC_ROWS[e.vehicle.route]?.use === "deliveries" && e.vehicle.damage < 1) list.push(e);
  memo.set(ctx.world, { tick: ctx.tick, list });
  return list;
};

/** Where a walker is off a van's middle: along its way, and across it, to its right (m). */
const placeBy = (v: Van, p: Vec3): { fwd: number; lat: number; tx: number; tz: number } => {
  const [tx, tz] = [Math.sin(v.yaw), Math.cos(v.yaw)];
  const [dx, dz] = [p.x - v.position.x, p.z - v.position.z];
  return { fwd: dx * tx + dz * tz, lat: dx * tz - dz * tx, tx, tz };
};

const touches = (v: Van, self: Walker): boolean => {
  const { fwd, lat } = placeBy(v, self.position);
  const r = (self.body?.radius ?? BODY) + TOUCH;
  return Math.abs(fwd) < v.vehicle.half.l + r && Math.abs(lat) < v.vehicle.half.w + r && Math.abs(self.position.y - v.position.y) < (self.body?.height ?? 0);
};

/**
 * Makes way for a van the walker touches: aside, on the side of the van it is on, until the van has room to drive by, then
 * waiting there until the van is past; then back to its route from where it stands. False where no van is in question.
 */
export const makeWayForVan = (ctx: SimContext, self: Walker): boolean => {
  const w = self.passerby.lane;
  const vans = vansOf(ctx);
  const van = w.van === undefined ? vans.find((v) => touches(v, self)) : vans.find((v) => v.id === w.van);
  const at = van && placeBy(van, self.position);
  const { l, w: half } = van?.vehicle.half ?? { l: 0, w: 0 };
  if (!van || !at || at.fwd < -l - BODY || at.fwd > l + LEFT || Math.abs(at.lat) > half + LEFT) {
    if (w.van !== undefined) {
      delete w.van;
      holdLanePlace(self);
    }
    return false;
  }
  w.van = van.id;
  const side = at.lat < 0 ? -1 : 1;
  if (Math.abs(at.lat) >= half + BODY + SIDE_MARGIN + SPARE) {
    self.velocity = { x: 0, y: 0, z: 0 };
    self.yaw = Math.atan2(-at.tz * side, at.tx * side);
    return true;
  }
  const v = w.speed / Math.hypot(1, BACK);
  self.velocity = { x: (at.tz * side - at.tx * BACK) * v, y: 0, z: (-at.tx * side - at.tz * BACK) * v };
  self.yaw = Math.atan2(self.velocity.x, self.velocity.z);
  return true;
};
