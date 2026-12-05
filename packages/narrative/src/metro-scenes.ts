import { type MetroSceneRule, type MetroStationId, killedFlag, M0_TARGET_TAG } from "@seki/core";

/** The speaker's call of a stop (`ink/*\/metro.ink`): a ride calls only its own stops (ADR-0117 §4). */
export const metroStopKnot = (station: MetroStationId): string => `metro_stop_${station}`;

/**
 * The scenes of the metro car and when they may play (ADR-0117): the rules the generator matches
 * against the ride's facts, the most specific winning. `minRide` is the shortest ride the scene
 * fits with the longest call of a destination, in both languages (`metro-scenes.test.ts` reads it).
 */
export const METRO_SCENES: readonly MetroSceneRule[] = [
  // Krakowskie Przedmieście's bar, on the way to Plac Litewski.
  { knot: "metro_ride_1", minRide: 7, when: { to: ["shinsekai"] } },
  // The gap of the Old Town's platform, a monument like the rest of it.
  { knot: "metro_ride_2", minRide: 7, when: { to: ["kanal"] } },
  // A docker asleep on his feet: rides to or from the Tessen riverside.
  { knot: "metro_ride_3", minRide: 9, when: { via: ["doki"] } },
  // The pass of the Tessen zone, on the way into it.
  { knot: "metro_ride_4", minRide: 9, when: { to: ["doki"] } },
  // The faction ads: anywhere, any time.
  { knot: "metro_ride_5", minRide: 9, when: {} },
  { knot: "metro_ride_6", minRide: 9, when: {} },
  // The forecast of rain while it rains.
  { knot: "metro_ride_7", minRide: 9, when: { weather: ["drizzle", "rain", "storm"] } },
  // The cat on the tracks: anywhere, the one scene of the shortest rides with no stop of its own.
  { knot: "metro_ride_8", minRide: 7, when: {} },
  // The rumour of the girl from the wreck, once she has taken out the Hebi courier (M0).
  { knot: "metro_ride_9", minRide: 9, when: { flags: [killedFlag(M0_TARGET_TAG)] } },
  // The last train runs late at night.
  { knot: "metro_ride_10", minRide: 9, when: { hours: [23, 4] } },
];
