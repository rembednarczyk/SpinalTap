import { METRO_BENCH_PLACES, type MetroArchetype, type MetroCarPlace, type MetroRider } from "@seki/core";
import type { Vec } from "./mesh-sink";
import { BENCH_FRONT, type Rider } from "./metro-plan";
import type { CharacterDescriptor } from "./model-cast";
import { backgroundVariantOf, isAgedVariant } from "./model-variant";

/**
 * The riders of a ride's cast (ADR-0117 §6) as the car stages them: each place of the car where a rider
 * stands or sits, and each archetype as an anonymous look of the game's models (ADR-0076 §3). The app picks
 * who rides and where; this only puts them there. Local frame of the car (`metro-plan.ts`).
 */

/** Feet of a seated rider, 12 cm before the cushion's edge: the knees past it, a 1.8 m man's hips still off the back rest. */
const SEATED_FEET = BENCH_FRONT - 0.12;

/** Where each place of the car is and which way its rider faces: the bench opposite the player's seat, the far door, the aisle. */
export const METRO_PLACES: Readonly<Record<MetroCarPlace, { readonly at: Vec; readonly yaw: number }>> = {
  // On the bench opposite, facing across the car: the middle of the view first, then further along, nearer, at the end.
  // The place is where the seated pose plants the feet: just before the cushion, so the knees clear its edge
  // and the hips sit back on it (at the root they would put the shins through the bench).
  bench: { at: { x: SEATED_FEET, y: 0, z: 1.3 }, yaw: -Math.PI / 2 },
  bench_far: { at: { x: SEATED_FEET, y: 0, z: 2.9 }, yaw: -Math.PI / 2 },
  bench_near: { at: { x: SEATED_FEET, y: 0, z: -0.45 }, yaw: -Math.PI / 2 },
  bench_end: { at: { x: SEATED_FEET, y: 0, z: 6.9 }, yaw: -Math.PI / 2 },
  // By the far door, turned to the aisle; in the aisle, turned down the car towards the player.
  door: { at: { x: 0.85, y: 0, z: 4.6 }, yaw: -Math.PI / 2 },
  aisle: { at: { x: 0.3, y: 0, z: 2.1 }, yaw: Math.PI * 0.9 },
  aisle_far: { at: { x: 0.3, y: 0, z: 5.9 }, yaw: Math.PI },
};

/** Age of an archetype's look: an old one, a young one, or either as the seed falls. */
type Age = "old" | "young" | "any";

/**
 * The look of an archetype: an anonymous one of the passers-by's pool (ADR-0076 §3), a woman's or a
 * man's file, or the children's pool, by the role, and old or young by the seed's variant. Never a
 * character of the story (ADR-0076 decision 6): the second plan's looks are each one person's, who
 * stands elsewhere in the city with lines of their own. The ganger draws from the gangs' pool.
 */
export const RIDER_BODIES: Readonly<Record<Exclude<MetroArchetype, "ganger">, { readonly body: "woman" | "man" | "child"; readonly age: Age }>> = {
  mother: { body: "woman", age: "young" },
  child: { body: "child", age: "young" },
  docker: { body: "man", age: "any" },
  corpo: { body: "man", age: "young" },
  granny: { body: "woman", age: "old" },
  student: { body: "woman", age: "young" },
  busker: { body: "man", age: "any" },
  preacher: { body: "man", age: "any" },
  night_worker: { body: "woman", age: "young" },
  commuter: { body: "man", age: "any" },
};

/** Seeds tried for a look of the asked age: about one variant in five is old, so 64 tries all but never miss. */
const AGE_TRIES = 64;

/** The seed of a look of `age` near `look`: the first of a fixed run of seeds whose variant fits, else `look` itself. */
export const lookOfAge = (look: number, age: Age): number => {
  if (age === "any") return look >>> 0;
  for (let k = 0; k < AGE_TRIES; k++) {
    const seed = (look + Math.imul(k, 0x9e3779b9)) >>> 0;
    if (isAgedVariant(backgroundVariantOf(seed)) === (age === "old")) return seed;
  }
  return look >>> 0;
};

/** The look of a rider: an anonymous passer-by of its build and age, or a ganger of the gangs' pool. */
export const riderView = (r: MetroRider): CharacterDescriptor => {
  if (r.archetype === "ganger") return { kind: "enemy", preset: "ganger", look: r.look };
  const { body, age } = RIDER_BODIES[r.archetype];
  return { kind: "npc", preset: "civilian", umbrella: false, look: lookOfAge(r.look, age), body };
};

/** The cast of a ride as riders of the car, each in its place. */
export const castRiders = (cast: readonly MetroRider[]): Rider[] =>
  cast.map((r) => {
    const { at, yaw } = METRO_PLACES[r.place];
    return { view: riderView(r), at, yaw, activity: r.activity, bench: METRO_BENCH_PLACES.includes(r.place) };
  });
