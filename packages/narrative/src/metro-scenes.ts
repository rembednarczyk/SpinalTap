import { type MetroArchetype, type MetroRiderActivity, type MetroSceneRole, type MetroSceneRule, type MetroStationId, downFlag, killedFlag, M0_TARGET_KEY, M0_TARGET_TAG } from "@seki/core";

/** The speaker's call of a stop (`ink/*\/metro.ink`): a ride calls only its own stops (ADR-0117 §4). */
export const metroStopKnot = (station: MetroStationId): string => `metro_stop_${station}`;

/** A role of a scene: the speaker code of its lines, or none for a silent one the narration points at. */
const role = (speaker: string | null, archetype: MetroArchetype, activity: MetroRiderActivity): MetroSceneRole =>
  speaker === null ? { archetype, activity } : { speaker, archetype, activity };

const COURIER = killedFlag(M0_TARGET_TAG);
/** The courier knocked out, not killed (`down:courier`, decision of 13.12): he woke up and is gone. */
const COURIER_DOWN = downFlag(M0_TARGET_KEY);
const NIGHT: readonly [number, number] = [22, 5];
const MORNING: readonly [number, number] = [6, 10];
const LIKED = ["friendly", "trusted"] as const;
const DISLIKED = ["hostile", "wary"] as const;

/**
 * The scenes of the metro car and when they may play (ADR-0117): the rules the generator matches
 * against the ride's facts, the most specific winning. `minRide` is the shortest ride the scene
 * fits with the longest call of a destination, in both languages (`metro-scenes.test.ts` reads it).
 * `cast` names who in the car says the lines (§6): a man on the train (`PASAZER`) is never a woman's
 * archetype, nor a woman (`PASAZERKA`) a man's; the loudspeaker and the ads are no one.
 */
export const METRO_SCENES: readonly MetroSceneRule[] = [
  // Krakowskie Przedmieście's bar, on the way to Plac Litewski.
  { knot: "metro_ride_1", minRide: 7, when: { to: ["shinsekai"] }, cast: [role("PASAZER", "commuter", "sit")] },
  // The gap of the Old Town's platform, a monument like the rest of it.
  { knot: "metro_ride_2", minRide: 7, when: { to: ["kanal"] }, cast: [role("PASAZERKA", "granny", "sit")] },
  // A docker asleep on his feet: rides to or from the Tessen riverside.
  {
    knot: "metro_ride_3",
    minRide: 9,
    when: { via: ["doki"] },
    cast: [role("DZIECKO", "child", "sit"), role("PASAZERKA", "mother", "sit"), role(null, "docker", "idle")],
  },
  // The pass of the Tessen zone, on the way into it.
  { knot: "metro_ride_4", minRide: 9, when: { to: ["doki"] }, cast: [role("PASAZER", "docker", "idle")] },
  // The faction ads: anywhere, any time.
  { knot: "metro_ride_5", minRide: 9, when: {}, cast: [role("PASAZER", "commuter", "phone")] },
  { knot: "metro_ride_6", minRide: 9, when: {}, cast: [role("PASAZERKA", "student", "sit")] },
  // The forecast of rain while it rains.
  { knot: "metro_ride_7", minRide: 9, when: { weather: ["drizzle", "rain", "storm"] }, cast: [role("PASAZER", "preacher", "sit")] },
  // The cat on the tracks: anywhere, the one scene of the shortest rides with no stop of its own.
  { knot: "metro_ride_8", minRide: 7, when: {} },
  // The rumour of the girl from the wreck, once she has taken out the Hebi courier (M0).
  { knot: "metro_ride_9", minRide: 9, when: { flags: [COURIER] }, cast: [role("PASAZERKA", "student", "sit"), role("PASAZER", "commuter", "idle")] },
  // The last train runs late at night.
  { knot: "metro_ride_10", minRide: 9, when: { hours: [23, 4] } },
  // The short ones (PR #1411): every ride, the shortest too, has more scenes than the memory keeps out
  // at any hour and sky (`app/test/metro-scenes.test.ts`). The doors that open with a kick.
  { knot: "metro_ride_11", minRide: 7, when: {}, cast: [role("PASAZER", "ganger", "idle")] },
  // A granny with a hen under an ad for chrome eyes.
  { knot: "metro_ride_12", minRide: 7, when: {}, cast: [role(null, "granny", "sleep")] },
  // Kagami's loan against a kidney.
  { knot: "metro_ride_13", minRide: 7, when: {}, cast: [role("PASAZERKA", "student", "phone")] },
  // A Hebi snake on a neck, and a child who points.
  { knot: "metro_ride_14", minRide: 7, when: {}, cast: [role("DZIECKO", "child", "sit"), role("PASAZERKA", "mother", "sit"), role(null, "ganger", "idle")] },
  // The market under the castle, on the way to it.
  { knot: "metro_ride_15", minRide: 7, when: { to: ["targ"] }, cast: [role("PASAZERKA", "mother", "sit")] },
  // The river's three-eyed fish, on the way to the Tessen riverside.
  { knot: "metro_ride_16", minRide: 7, when: { to: ["doki"] }, cast: [role("PASAZER", "docker", "idle")] },

  // Stage 2 (ADR-0117 §7). The faction ads and the street's answer to them, anywhere, any time.
  { knot: "metro_ride_17", minRide: 7, when: {}, cast: [role("DOKER", "docker", "idle")] },
  { knot: "metro_ride_18", minRide: 7, when: {} },
  // The hour: the night shift asleep, the gangs' night car, the morning crush and the office on the phone.
  { knot: "metro_ride_19", minRide: 9, when: { hours: NIGHT }, cast: [role(null, "night_worker", "sleep"), role("PASAZER", "commuter", "sit")] },
  { knot: "metro_ride_20", minRide: 7, when: { hours: [0, 5] }, cast: [role("GANGER", "ganger", "idle")] },
  { knot: "metro_ride_21", minRide: 7, when: { hours: MORNING }, cast: [role("PASAZERKA", "student", "idle")] },
  { knot: "metro_ride_22", minRide: 9, when: { hours: MORNING }, cast: [role("KORPO", "corpo", "phone"), role("STARUSZKA", "granny", "sit")] },
  // The sky: a downpour through the roof, the smog's filters.
  { knot: "metro_ride_23", minRide: 7, when: { weather: ["rain", "storm"] } },
  { knot: "metro_ride_24", minRide: 9, when: { weather: ["smog"] }, cast: [role("STARUSZKA", "granny", "sit"), role("STUDENT", "student", "phone")] },
  // Her deeds: the Hebi courier, the ends of the acts, the street's, Hebi's and Kagami's standing, the heat.
  { knot: "metro_ride_25", minRide: 7, when: { flags: [COURIER] }, cast: [role("GANGER", "ganger", "idle")] },
  { knot: "metro_ride_26", minRide: 9, when: { act: [2] }, cast: [role("PASAZER", "commuter", "sit"), role("PASAZERKA", "student", "sit")] },
  { knot: "metro_ride_27", minRide: 9, when: { act: [3] }, cast: [role("STARUSZKA", "granny", "sit"), role("PASAZER", "commuter", "sit")] },
  { knot: "metro_ride_28", minRide: 7, when: { rep: { civilians: LIKED } }, cast: [role("STARUSZKA", "granny", "sit")] },
  { knot: "metro_ride_29", minRide: 7, when: { rep: { civilians: DISLIKED } }, cast: [role(null, "mother", "sit"), role(null, "child", "sit")] },
  { knot: "metro_ride_30", minRide: 7, when: { rep: { hebi: LIKED } }, cast: [role("GANGER", "ganger", "idle")] },
  { knot: "metro_ride_31", minRide: 7, when: { heat: { min: 1 } }, cast: [role("PASAZER", "commuter", "idle")] },
  { knot: "metro_ride_32", minRide: 7, when: { rep: { kagami: LIKED } }, cast: [role("KORPO", "corpo", "idle")] },
  // The route: the Tessen riverside, the market under the castle, the Old Town by the Kraków Gate, the fountain of Plac Litewski.
  { knot: "metro_ride_33", minRide: 7, when: { to: ["doki"] }, cast: [role("DOKER", "docker", "idle")] },
  {
    knot: "metro_ride_34",
    minRide: 9,
    when: { via: ["doki"] },
    cast: [role("DOKER", "docker", "idle"), role("DZIECKO", "child", "sit"), role(null, "mother", "sit")],
  },
  { knot: "metro_ride_35", minRide: 7, when: { to: ["targ"] }, cast: [role("STARUSZKA", "granny", "sit")] },
  { knot: "metro_ride_36", minRide: 9, when: { via: ["targ"] }, cast: [role(null, "busker", "perform_music"), role("PASAZERKA", "student", "sit")] },
  { knot: "metro_ride_37", minRide: 7, when: { to: ["kanal"] }, cast: [role("KAZNODZIEJA", "preacher", "talk")] },
  { knot: "metro_ride_38", minRide: 7, when: { to: ["shinsekai"] }, cast: [role("PASAZERKA", "student", "phone")] },
  // The Hebi courier knocked out, not killed (G-1297): 9 and 25 ask for his death, these for him found out cold.
  { knot: "metro_ride_39", minRide: 9, when: { flags: [COURIER_DOWN], without: [COURIER] }, cast: [role("PASAZERKA", "student", "sit"), role("PASAZER", "commuter", "idle")] },
  { knot: "metro_ride_40", minRide: 7, when: { flags: [COURIER_DOWN], without: [COURIER] }, cast: [role("GANGER", "ganger", "idle")] },
];
