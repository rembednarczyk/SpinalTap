import { VEHICLE_SIZE } from "@seki/core";
import { localChainsNear } from "../content/lublin/chain-pieces";
import { inBuilding } from "../content/lublin/places";
import { onRoad } from "../content/lublin/roads";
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

/** Is `at` so of each metre of a way from `from` to `to` (m)? By way and metre of it, read once: a unit behind a wreck asks each step. */
const allAlong = (at: (path: LanePath, s: number) => boolean): ((path: LanePath, from: number, to: number) => boolean) => {
  const ways = new WeakMap<LanePath, Map<number, boolean>>();
  return (path, from, to) => {
    let read = ways.get(path);
    if (!read) ways.set(path, (read = new Map()));
    for (let s = Math.max(0, Math.floor(from)); s <= Math.min(path.length, to); s++) {
      let so = read.get(s);
      if (so === undefined) read.set(s, (so = at(path, s)));
      if (!so) return false;
    }
    return true;
  };
};

/** Is the lane to the left of the way driven the way's way only, all along it from `from` to `to` (m)? */
export const oneWayBeside = allAlong((path, s) => {
  const p = offWay(path, s, -ROUND_MAX);
  return allOneWay(p.x, p.z, p.tx, p.tz);
});

/** A corner it takes wide it runs this far off its line at most (m). */
const WIDE = 1.75;
/**
 * Is the carriageway wide enough beside the way, all along it from `from` to `to` (m), for a unit's car `WIDE` off its line to either
 * side: Grafa's and Turystyczna's reaches 3.5 m and more to each side of it, that of the one lane of Hipoteczna or Peowiaków 2.25 m at most to its right?
 */
export const roomBeside = allAlong((path, s) =>
  [-1, 1].every((side) => {
    const p = offWay(path, s, side * (VEHICLE_SIZE["tessen-hover"].width / 2 + WIDE));
    return onRoad(p.x, p.z) && !inBuilding(p.x, p.z);
  }),
);

/** It keeps to its line for what comes this far on along its way (m): the way it brakes for a corner from its siren's pace. */
export const KEEPS_ON = 20;

/**
 * Does a unit on a call keep to its line at `along` (G-2137)? Where they come the other way beside its lane now or soon: on a
 * street all its own way it takes a corner wide, into the lane beside. Not where there is none, the street one lane wide: out of
 * a corner there it ran into the pole by it (G-2167).
 */
export const keepsLine = (path: LanePath, along: number): boolean => !oneWayBeside(path, along, along + KEEPS_ON) || !roomBeside(path, along, along + KEEPS_ON);
