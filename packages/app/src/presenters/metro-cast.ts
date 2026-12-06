import {
  METRO_BENCH_PLACES,
  METRO_SEATED_ACTIVITIES,
  METRO_STANDING_PLACES,
  type MetroArchetype,
  type MetroCarPlace,
  type MetroRider,
  type MetroRiderActivity,
  type MetroSceneRole,
  seedHash,
} from "@seki/core";

/**
 * Who rides in the car (ADR-0117 §6): the roles of the scene first, each in a place of its kind (a bench
 * for the seated, the door and the aisle for the standing), then the extras of the hour in the places
 * left. The night car is all but empty, the morning one full; the rest of the day in between. Pure and
 * seeded by the ride, so a ride loaded in the car seats the same people.
 */

/** The time of the car's crowd: the night (22:00-5:59), the morning rush (6:00-9:59) or the rest of the day. */
export type MetroCrowd = "night" | "morning" | "day";

export const metroCrowd = (hour: number): MetroCrowd => (hour >= 22 || hour < 6 ? "night" : hour < 10 ? "morning" : "day");

/** Who rides along at each time: the night shift and the gangs at night, the offices in the morning. */
const EXTRAS: Readonly<Record<MetroCrowd, readonly MetroArchetype[]>> = {
  night: ["night_worker", "ganger", "student", "busker"],
  morning: ["commuter", "corpo", "student", "docker", "mother"],
  day: ["commuter", "granny", "student", "docker", "busker", "preacher"],
};

const SALT_ROLE = 0x726f6c65;
const SALT_EXTRA = 0x65787472;

/** How many extras ride with the scene's people: none or one at night, two in the morning rush, one or two by day. */
export const metroExtras = (hour: number, seed: number): number => {
  const crowd = metroCrowd(hour);
  const coin = seedHash(seed, SALT_EXTRA) & 1;
  return crowd === "night" ? coin : crowd === "morning" ? 2 : 1 + coin;
};

const seated = (activity: MetroRiderActivity): boolean => METRO_SEATED_ACTIVITIES.includes(activity);

/** The extra's way of riding in its place: asleep on a night bench, the busker playing, the others sitting, standing or on the phone. */
const extraActivity = (archetype: MetroArchetype, bench: boolean, crowd: MetroCrowd, h: number): MetroRiderActivity => {
  if (bench) return crowd === "night" && (h & 2) !== 0 ? "sleep" : "sit";
  if (archetype === "busker") return "perform_music";
  return (h & 4) !== 0 ? "phone" : "idle";
};

/** The riders of a ride: the scene's `roles`, then the extras of the `hour`, by the ride's `seed`. */
export const metroCast = (roles: readonly MetroSceneRole[], hour: number, seed: number): MetroRider[] => {
  const bench = [...METRO_BENCH_PLACES];
  const standing = [...METRO_STANDING_PLACES];
  const out: MetroRider[] = [];
  roles.forEach((role, i) => {
    const wantsBench = seated(role.activity);
    const own = wantsBench ? bench : standing;
    // A full bench sends the next one to stand, a full aisle to sit: a scene never has more people than the car.
    const place: MetroCarPlace | undefined = own.shift() ?? (wantsBench ? standing : bench).shift();
    if (place === undefined) return;
    const onBench = METRO_BENCH_PLACES.includes(place);
    const activity = onBench === wantsBench ? role.activity : onBench ? "sit" : "idle";
    out.push({ archetype: role.archetype, activity, place, look: seedHash(seed, SALT_ROLE + i) });
  });
  const crowd = metroCrowd(hour);
  const pool = EXTRAS[crowd].filter((a) => !roles.some((r) => r.archetype === a));
  for (let i = 0, n = metroExtras(hour, seed); i < n && pool.length > 0; i++) {
    const h = seedHash(seed, SALT_EXTRA + 1 + i);
    const free = [...bench, ...standing];
    if (free.length === 0) break;
    const archetype = pool.splice(h % pool.length, 1)[0]!;
    const place = free[(h >>> 8) % free.length]!;
    const onBench = METRO_BENCH_PLACES.includes(place);
    (onBench ? bench : standing).splice((onBench ? bench : standing).indexOf(place), 1);
    out.push({ archetype, activity: extraActivity(archetype, onBench, crowd, h >>> 16), place, look: seedHash(seed, SALT_EXTRA + 0x100 + i) });
  }
  return out;
};
