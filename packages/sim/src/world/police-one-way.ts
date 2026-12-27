import { localChainsNear } from "../content/lublin/chain-pieces";
import { offWay } from "./police-driver";
import type { LanePath } from "./police-lanes";

/*
 * Where nobody drives the other way beside a unit's lane, by the map (G-1802, G-2135): only there may it go round what stands
 * on its way (`police-round.ts`). Going round a wreck on a two-way street it met a patrol nose to nose, both waiting for good
 * (Prusa): that nobody comes just now does not tell that nobody comes while it is out there. Read from the streets (`oneway`,
 * a divided road's carriageways one each), not from the traffic's routes: a lane has none where the traffic does not drive it.
 */

/** A street crosses the way, and tells nothing of who comes along it, where it runs more than this off it (cosine, 45°). */
const ALONG = 0.7;
/** A line of the streets this near the lane beside its own tells who drives there (m): two lanes of 3.5 m, half the widest carriageway with both ways on it. */
const BESIDE = 7;
/** Going round a car on its way, as far aside as this at most (m): into the next lane, a lane being 2.75–3.5 m wide (the traffic's round a wreck, `traffic-wrecks.ts`). */
export const ROUND_MAX = 3.5;

/** Do the streets by (x, z) that run along (`tx`, `tz`) all go that way only? With none there, no. */
const allOneWay = (x: number, z: number, tx: number, tz: number): boolean => {
  let some = false;
  for (const street of localChainsNear({ minX: x, maxX: x, minZ: z, maxZ: z }, BESIDE)) {
    const on = street.nearest(x, z);
    const runs = on.d < BESIDE ? street.at(on.s) : undefined;
    if (!runs) continue;
    const along = runs.tx * tx + runs.tz * tz;
    if (Math.abs(along) < ALONG) continue;
    if (!street.oneway || along < 0) return false;
    some = true;
  }
  return some;
};

/** By way and metre of it, read once: a unit behind a wreck asks each step. */
const READ = new WeakMap<LanePath, Map<number, boolean>>();

/** Is the lane to the left of the way driven the way's way only, all along it from `from` to `to` (m)? */
export const oneWayBeside = (path: LanePath, from: number, to: number): boolean => {
  let read = READ.get(path);
  if (!read) READ.set(path, (read = new Map()));
  for (let s = Math.max(0, Math.floor(from)); s <= Math.min(path.length, to); s++) {
    let free = read.get(s);
    if (free === undefined) {
      const p = offWay(path, s, -ROUND_MAX);
      read.set(s, (free = allOneWay(p.x, p.z, p.tx, p.tz)));
    }
    if (!free) return false;
  }
  return true;
};

/** It keeps to its line for what comes this far on along its way (m): the way it brakes for a corner from its siren's pace. */
export const KEEPS_ON = 20;

/**
 * Does a unit on a call keep to its line at `along` (G-2137)? Where they come the other way beside its lane now or soon: on a
 * street all its own way it takes a corner wide, into the lane beside.
 */
export const keepsLine = (path: LanePath, along: number): boolean => !oneWayBeside(path, along, along + KEEPS_ON);
