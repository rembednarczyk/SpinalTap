import { VEHICLE_SIZE } from "@seki/core";
import type { TrafficRoute } from "../content/traffic-lane";
import type { SimContext } from "../world/context";
import { solidIndexOf } from "../world/solid-index";
import { closestXZ, collidersOf } from "../world/solids";
import { lanePose } from "../world/traffic";
import type { Vehicle } from "./traffic-bodies";

/*
 * What stands on a pedestrian street beside a delivery van's line (G-2285): its line runs between the planters, the benches and
 * the bollards (G-2224), but going round the player it left that line and read the carriageway alone, which has no furniture.
 */

/** Room the van keeps to what stands there, going round (m): rule of the game, less than on its line (`VAN_ROOM`). */
const ROOM = 0.1;
/** Its body is read this often along the way round and across it, stepping aside (m): reckoning. */
const [ALONG, ACROSS] = [0.5, 0.25];
/** What tops out lower than this goes under the van (m), as beside its line (`van-room.ts`). */
const UNDER = 0.15;

/** Is the van's body, `aside` to the right of its lane at arc length `s`, clear of everything standing there? */
const clearAt = (ctx: SimContext, self: Vehicle, lane: TrafficRoute, s: number, aside: number): boolean => {
  const { l, w } = self.vehicle.half;
  const p = lanePose(lane, Math.min(lane.length, s), aside);
  const y = self.position.y;
  const reach = Math.hypot(l, w) + ROOM;
  // The body as discs along its middle, and its four corners past them.
  const parts: (readonly [number, number, number])[] = [[l, w, 0], [l, -w, 0], [-l, w, 0], [-l, -w, 0]];
  for (let f = -l + w; f < l - w + ALONG; f += ALONG) parts.push([Math.min(f, l - w), 0, w]);
  const near = { x: 0, z: 0 };
  for (const e of solidIndexOf(ctx.world).near(p.x - reach, p.z - reach, p.x + reach, p.z + reach))
    for (const c of collidersOf([e])) {
      if (c.box.max.y <= y + UNDER || c.box.min.y >= y + VEHICLE_SIZE.delivery.height) continue;
      for (const [f, r, d] of parts) {
        const [x, z] = [p.x + p.tx * f + p.tz * r, p.z + p.tz * f - p.tx * r];
        closestXZ(c, x, z, near);
        if (Math.hypot(near.x - x, near.z - z) < d + ROOM) return false;
      }
    }
  return true;
};

/** Is the way round clear: stepping `to` m to the right of its lane where it is, on along it `end` m, then onto its line again, a metre aside every `back` m? */
export const wayRoundClear = (ctx: SimContext, self: Vehicle, lane: TrafficRoute, to: number, end: number, back: number): boolean => {
  const { s, aside } = self.vehicle;
  const steps = Math.ceil(Math.abs(to - aside) / ACROSS);
  for (let k = 1; k <= steps; k++) if (!clearAt(ctx, self, lane, s, aside + ((to - aside) * k) / steps)) return false;
  for (let f = ALONG; ; f += ALONG) {
    const left = Math.max(0, Math.abs(to) - Math.max(0, f - end) / back);
    if (!clearAt(ctx, self, lane, s + f, Math.sign(to) * left)) return false;
    if (left === 0 || s + f >= lane.length) return true;
  }
};
