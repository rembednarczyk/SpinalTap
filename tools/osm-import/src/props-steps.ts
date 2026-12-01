import type { StreetPropKind } from "../../../packages/core/src/world/city-geo.ts";
import type { Pt } from "./geometry.ts";
import type { Site } from "./props-site.ts";

/**
 * Pieces whose body keeps off a flight of steps by its reach (m): a shrub's dense middle, a solid
 * since #1227, up to 0.72 m round (G-1055: rows of them along a flight in Stare Miasto narrowed it
 * to about 2 m). Pattern: the clearance of a piece's footprint (as `props-entrances.ts`), here from
 * a surface instead of a door.
 */
export const OFF_STEPS: Readonly<Partial<Record<StreetPropKind, number>>> = { shrubs: 0.72 };

/** Is a flight of steps within `r` of `q`: its point or eight round it? */
export const stepsWithin = (site: Site, q: Pt, r: number): boolean =>
  site.onSteps(q) || Array.from({ length: 8 }, (_, k) => ({ x: q.x + r * Math.cos((k * Math.PI) / 4), z: q.z + r * Math.sin((k * Math.PI) / 4) })).some((p) => site.onSteps(p));

/**
 * Where a piece that keeps off the steps may stand when it steps aside: on the paving or the green
 * beside the flight (a shrub of a bed along it), clear of the steps by its reach; not on a road, in
 * water, on rails or in a building.
 */
export const offStepsFits = (site: Site, q: Pt, reach: number): boolean => {
  const s = site.surfaceAt(q);
  return (s === "walk" || s === "green") && !stepsWithin(site, q, reach);
};

/** The free-standing lamps, which never stand on a flight of steps (G-203): one stepped aside onto one goes, as one with no room. */
const LAMP_ON_STEPS: ReadonlySet<StreetPropKind> = new Set(["lamp-road", "lamp-modern-pole", "lamp-pastoral", "lamp-candelabra", "lamp-park"]);

/**
 * The steps' rule for a piece of `prop` placed from a point on `surface`: the ground it may stand on,
 * whether a spot is bad for it (it goes rather than stand there) and whether its own point is (it looks
 * round for another, as one clashing would). A lamp keeps to its own surface and never stands on a flight;
 * a piece that keeps off the steps may step aside onto the paving or the green beside them, never within
 * its reach of a flight; any other keeps to its own surface.
 */
export const stepsRule = (site: Site, prop: StreetPropKind, surface: ReturnType<Site["surfaceAt"]>, from: Pt) => {
  const reach = OFF_STEPS[prop];
  const own = (q: Pt) => site.surfaceAt(q) === surface;
  if (reach !== undefined) {
    // Only one on the flight may leave its surface (verifier of #1252): a shrub on a lawn bumping another stays on the lawn.
    const leaves = stepsWithin(site, from, reach);
    return { ground: (q: Pt) => (leaves ? offStepsFits(site, q, reach) : own(q) && !stepsWithin(site, q, reach)), bad: (q: Pt) => stepsWithin(site, q, reach), move: (_: Pt) => leaves };
  }
  if (LAMP_ON_STEPS.has(prop)) return { ground: own, bad: (q: Pt) => site.onSteps(q), move: (_: Pt) => false };
  return { ground: own, bad: (_: Pt) => false, move: (_: Pt) => false };
};
