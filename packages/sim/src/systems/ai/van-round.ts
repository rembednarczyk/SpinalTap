import type { Vec3 } from "@seki/core";
import type { VehicleState } from "../../world/components";

/*
 * The way round a delivery van that stands for the player, for a resident whose route leads by it or across its front
 * (G-2306). The van and the player before it are one block: between the two there is no room for a third.
 */

/** A place off a van's middle: along its way, and across it, to its right (m). */
export interface ByVan {
  readonly fwd: number;
  readonly lat: number;
}
type Van = { readonly position: Vec3; readonly yaw: number; readonly vehicle: VehicleState };

/** What one goes round, off the van's middle: how far it reaches on, to the right, back and to the left (m). */
export type Block = readonly [front: number, right: number, rear: number, left: number];
/** Round the block by its right side from its front, or by its left. */
export type Way = 1 | -1;

export const placeBy = (v: Pick<Van, "position" | "yaw">, p: { readonly x: number; readonly z: number }): ByVan & { tx: number; tz: number } => {
  const [tx, tz] = [Math.sin(v.yaw), Math.cos(v.yaw)];
  const [dx, dz] = [p.x - v.position.x, p.z - v.position.z];
  return { fwd: dx * tx + dz * tz, lat: dx * tz - dz * tx, tx, tz };
};

/** The van, and with it the player where she is within `near` of its nose, `body` her size (m). */
export const blockOf = (v: Van, her: Vec3 | undefined, near: number, body: number): Block => {
  const { l, w } = v.vehicle.half;
  const { fwd, lat } = her ? placeBy(v, her) : { fwd: 0, lat: 0 };
  if (fwd < l || fwd > l + near || Math.abs(lat) > w + near) return [l, w, l, w];
  return [fwd + body, Math.max(w, lat + body), l, Math.max(w, body - lat)];
};

/** How far off each side of the block a place is, in the block's order; inside it none is above nought. */
const off = (b: Block, p: ByVan): number[] => [p.fwd - b[0], p.lat - b[1], -p.fwd - b[2], -p.lat - b[3]];
/** How far off the block a place is, by the side it is furthest off. */
export const offBlock = (b: Block, p: ByVan): number => Math.max(...off(b, p));
const sideOf = (b: Block, p: ByVan): number => {
  const d = off(b, p);
  return d.indexOf(Math.max(...d));
};

/** Is the straight way between two places `room` off the block all along (the slab test, Ericson, ch. 5)? */
export const clearWay = (b: Block, p: ByVan, q: ByVan, room: number): boolean => {
  const [from, to] = [off(b, p), off(b, q)];
  let [a, z] = [0, 1];
  // The part of the way within `room` of each side in turn: none is within it of all four.
  for (const [i, d] of from.entries()) {
    const e = to[i]!;
    if (d >= room && e >= room) return true;
    if (d >= room) a = Math.max(a, (d - room) / (d - e));
    else if (e >= room) z = Math.min(z, (room - d) / (e - d));
  }
  return a >= z;
};

/** The shorter way round the block from `p` to `q`, past its corners `room` off it. */
export const shorterWay = (b: Block, p: ByVan, q: ByVan, room: number): Way => {
  const corner = (i: number): ByVan => ({ fwd: i % 4 === 0 || i % 4 === 3 ? b[0] + room : -b[2] - room, lat: i % 4 < 2 ? b[1] + room : -b[3] - room });
  const [from, to] = [sideOf(b, p), sideOf(b, q)];
  // Corner `i` lies between side `i` and the next.
  const length = (way: Way): number => {
    let [at, sum] = [p, 0];
    for (let i = from; i !== to; i = (i + way + 4) % 4) {
      const c = corner(way === 1 ? i : i + 3);
      sum += Math.hypot(c.fwd - at.fwd, c.lat - at.lat);
      at = c;
    }
    return sum + Math.hypot(q.fwd - at.fwd, q.lat - at.lat);
  };
  return length(1) <= length(-1) ? 1 : -1;
};

/** Which way to step round the block from `p`: along the side it is on, and off it by `out` of that. */
export const stepRound = (b: Block, p: ByVan, way: Way, out: number): ByVan => {
  const side = sideOf(b, p);
  // Off the front and the right side, and along them as they come round: on, right, back, left.
  const [on, right] = [[1, 0], [0, 1], [-1, 0], [0, -1]][side] as [number, number];
  return { fwd: on * out - right * way, lat: right * out + on * way };
};
