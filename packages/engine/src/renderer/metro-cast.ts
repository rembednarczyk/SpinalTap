import { type CastKey, METRO_BENCH_PLACES, type MetroArchetype, type MetroCarPlace, type MetroRider } from "@seki/core";
import type { Vec } from "./mesh-sink";
import { BENCH_FRONT, type Rider } from "./metro-plan";
import type { CharacterDescriptor } from "./model-cast";

/**
 * The riders of a ride's cast (ADR-0117 §6) as the car stages them: each place of the car where a rider
 * stands or sits, and each archetype as one of the game's character models (ADR-0076). The app picks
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

type Preset = "civilian" | "fixer" | "ripperdoc";

/**
 * The models of an archetype: the background ganger draws from the gangs' pool by its look; the others
 * wear the looks of the city's second plan and places (ADR-0076 decision 6, never a lead of the story),
 * since the pools hold no mother, child or old woman of their own. `preset` is the look without models.
 */
export const RIDER_LOOKS: Readonly<Record<Exclude<MetroArchetype, "ganger">, { readonly preset: Preset; readonly cast: readonly CastKey[] }>> = {
  mother: { preset: "civilian", cast: ["koi-regular-2", "mei", "akane"] },
  child: { preset: "civilian", cast: ["hina", "nao"] },
  docker: { preset: "fixer", cast: ["tomo", "gull-guard"] },
  corpo: { preset: "fixer", cast: ["salaryman", "hideo"] },
  granny: { preset: "civilian", cast: ["setsuko", "kiku"] },
  student: { preset: "civilian", cast: ["riko", "akane", "mei"] },
  busker: { preset: "fixer", cast: ["koi-regular-1", "takumi"] },
  preacher: { preset: "ripperdoc", cast: ["nobu", "sabu"] },
  night_worker: { preset: "civilian", cast: ["akane", "koi-regular-2", "riko"] },
  commuter: { preset: "fixer", cast: ["tetsu", "shiro", "koji"] },
};

/** The look of a rider; `worn` holds the looks already in the car, so no two riders are twins. */
export const riderView = (r: MetroRider, worn: Set<CastKey>): CharacterDescriptor => {
  if (r.archetype === "ganger") return { kind: "enemy", preset: "ganger", look: r.look };
  const { preset, cast } = RIDER_LOOKS[r.archetype];
  const start = (r.look >>> 0) % cast.length;
  const key = [...cast.slice(start), ...cast.slice(0, start)].find((k) => !worn.has(k));
  // Every look of the archetype already rides: a background one of the street's pool by the seed.
  if (key === undefined) return { kind: "npc", preset, umbrella: false, look: r.look };
  worn.add(key);
  return { kind: "npc", preset, umbrella: false, cast: key };
};

/** The cast of a ride as riders of the car, each in its place. */
export const castRiders = (cast: readonly MetroRider[]): Rider[] => {
  const worn = new Set<CastKey>();
  return cast.map((r) => {
    const { at, yaw } = METRO_PLACES[r.place];
    return { view: riderView(r, worn), at, yaw, activity: r.activity, bench: METRO_BENCH_PLACES.includes(r.place) };
  });
};
