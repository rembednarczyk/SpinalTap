import type { EntityId, Vec3 } from "@seki/core";
import { TRAFFIC_ROWS } from "../../content/traffic";
import type { VanPass } from "../../world/activity-types";
import type { VehicleState } from "../../world/components";
import type { SimContext } from "../../world/context";
import { crowdLane, laneTarget } from "../../world/crowd";
import { laneGeom, lanePoint } from "../../world/crowd-lanes";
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
/** So long (s) at one place, within so much of it (m), a walker on its way by a van is wedged between it and a wall (G-2307). */
const [WEDGED, HERE] = [1.5, 0.3];
/** A van the player has held this long stands for good (s): it had its time to go round (`PASS_AFTER`), and people go by it (G-2306). */
const STANDS = 4;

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
 * Which way along the van a walker gets on along its own route: 1 past its nose, -1 past its tail. To a metre on from its
 * place by the clock, or from where it goes back to: many a route turns there, or comes back down the same street.
 */
const wayAlong = (ctx: SimContext, self: Walker, tx: number, tz: number): 1 | -1 => {
  const w = self.passerby.lane;
  const lane = crowdLane(w.lane);
  if (!lane) return -1;
  const on = w.rejoin === null ? laneTarget(lane, w, ctx.state.domain.clock) : lanePoint(laneGeom(lane), w.rejoin);
  const dir = w.rejoin === null ? 1 : w.dir;
  return (on.x + on.tx * dir - self.position.x) * tx + (on.z + on.tz * dir - self.position.z) * tz < 0 ? -1 : 1;
};

/**
 * Counts how long the walker has not got on. Once wedged it goes the other way along the van, and wedged so too it tries
 * from the start again to the other side of it, in reach only before the van's nose (`makeWayForVan`).
 */
const watchWedge = (by: VanPass, p: Vec3, dt: number): void => {
  if (Math.hypot(p.x - by.x, p.z - by.z) > HERE) [by.x, by.z, by.held] = [p.x, p.z, 0];
  else by.held += dt;
  if (by.held <= WEDGED) return;
  if (by.turned) by.side = by.side === 1 ? -1 : 1;
  [by.held, by.turned] = [0, !by.turned];
};

/**
 * Makes way for a van the walker touches: aside, on the side of the van it is on, until the van has room to drive by, then
 * waiting there until the van is past; then back to its route from where it stands. By a van that stands for the player it
 * does not wait but walks on along it. Wedged between the van and a wall it goes on before the van's nose, and from there
 * across it. False where no van is in question.
 */
export const makeWayForVan = (ctx: SimContext, self: Walker, dt: number): boolean => {
  const w = self.passerby.lane;
  const vans = vansOf(ctx);
  const van = w.van === undefined ? vans.find((v) => touches(v, self)) : vans.find((v) => v.id === w.van);
  const at = van && placeBy(van, self.position);
  const { l, w: half } = van?.vehicle.half ?? { l: 0, w: 0 };
  if (!van || !at || at.fwd < -l - BODY || at.fwd > l + LEFT || Math.abs(at.lat) > half + LEFT) {
    if (w.van !== undefined) {
      delete w.van;
      delete w.by;
      holdLanePlace(self);
    }
    return false;
  }
  w.van = van.id;
  const by = (w.by ??= { x: self.position.x, z: self.position.z, held: 0, side: at.lat < 0 ? -1 : 1, turned: false, on: wayAlong(ctx, self, at.tx, at.tz) });
  // Beside the van it is on the side it is on: the other is in reach only before its nose.
  if (at.fwd <= l) by.side = at.lat < 0 ? -1 : 1;
  const { side } = by;
  const off = at.lat * side;
  const roomy = off >= half + BODY + SIDE_MARGIN + SPARE;
  const stands = van.vehicle.blocked > STANDS && van.vehicle.v === 0;
  if (roomy && !stands) {
    self.velocity = { x: 0, y: 0, z: 0 };
    self.yaw = Math.atan2(-at.tz * side, at.tx * side);
    return true;
  }
  watchWedge(by, self.position, dt);
  // Beside a van that stands, along it, and no nearer its side; before it, or a van that drives on, aside.
  const past = stands && off >= half + (self.body?.radius ?? BODY);
  const [out, on] = past ? [roomy ? 0 : BACK, by.on] : [1, -BACK];
  const [aside, along] = [out * by.side, by.turned ? -on : on];
  const v = w.speed / Math.hypot(aside, along);
  self.velocity = { x: (at.tz * aside + at.tx * along) * v, y: 0, z: (-at.tx * aside + at.tz * along) * v };
  self.yaw = Math.atan2(self.velocity.x, self.velocity.z);
  return true;
};
