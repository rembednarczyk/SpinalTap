export { parkedPlace } from "./parked-cars";

/**
 * The flag of a parked car she broke into (ADR-0097): the car is hers from then on, so its place
 * stays empty, in the street's solids and in the scenery, also after a load (the flags are saved).
 * The flag names the car by its place on the map, a decimetre's grid (G-978): its index in
 * `PARKED_CARS` moves whenever the city's cars change (a car park more, a car fewer, the cars laid
 * per map tile, ADR-0115 B3c4), and a save's flag would empty another car's bay. The game knows a
 * car by that place too (`parkedPlace`), so nothing reads the whole city's list to tell which car
 * a flag names. The index flags of the saves of 21.11-26.11 are named by place on loading
 * (schema v58, `@seki/persistence` `parked-taken-places.ts`); the game reads places only.
 */
export const PARKED_TAKEN_PREFIX = "parked-taken:";

/** The flag of the parked car at `place` (`parkedPlace`). */
export const parkedTakenFlag = (place: string): string => `${PARKED_TAKEN_PREFIX}${place}`;

/** The places (`parkedPlace`) of the parked cars taken under these flags. */
export const takenParked = (flags: readonly string[]): ReadonlySet<string> => {
  const out = new Set<string>();
  for (const f of flags) if (f.startsWith(PARKED_TAKEN_PREFIX)) out.add(f.slice(PARKED_TAKEN_PREFIX.length));
  return out;
};
