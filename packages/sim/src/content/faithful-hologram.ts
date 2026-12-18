import { ACT_THREE_ENDING_FLAG, ACT_TWO_ENDING_FLAG, FAITHFUL, KAGAMI_JOB_FLAG, type Vec3, endingFlag, hm } from "@seki/core";
import type { ScheduleDef } from "../world/components";
import type { ActorDef } from "./builders";
import { ground } from "./lublin/terrain";

/*
 * "Wierni hologramu", the first side job (ADR-0108, `docs/plany/zadania-poboczne.md` §2): on Plac po Farze the old
 * sexton Setsuko and the kid Nao keep the hologram of St Michael's (`fara-holo.ts`) running over the fara's foundations.
 * Everyone stands on the levelled square inside them (`fara-pad.ts`, y -3.6, the foundations' walls 0.5 m high round
 * them): the nave's middle aisle between its two rows of piers (z 39.5..45.3), the chancel east of the arch, the west
 * bay under the tower. Kurosawa of Kagami waits on Zamkowa below Brama Grodzka, out of sight of both the foundations and
 * Hideo's SAKE, so no one comes or goes before the player's eyes when a talk raises an ending's flag (the stage 1 rule
 * of ADR-0108: Hideo takes the permit and the projector only after dark, at SAKE or in his doorway on Bramowa, 160 m
 * and more away from the fara). Pattern: data as Type Object (Nystrom), as the other districts' people.
 */

/** Where the projector stands: the hologram's middle (`FARA_HOLO`), in the nave's middle aisle. */
export const FARA_PROJECTOR = ground(676.0, 42.3);

/** Facing east (+x), west, north (+z) and south: yaw is atan2(dx, dz). */
const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;

const facing = (from: Vec3, to: { readonly x: number; readonly z: number }): number => Math.atan2(to.x - from.x, to.z - from.z);

/** Every place of the job's people, on the floor (`ground`: the pad's level inside the foundations). */
export const FAITHFUL_SPOTS = {
  /** Setsuko at night: in the chancel, before the apse, sweeping and keeping the vigil. */
  setsukoNight: ground(684.5, 42.4),
  /** By day she sits at the foot of the tower's south-west pier in the west bay. */
  setsukoDay: ground(662.6, 40.2),
  /** The west bay's middle, where her way turns east along the axis. */
  setsukoWay: ground(666.0, 42.4),
  /** Nao at night: by the projector, a deck in hand, south of the axis. */
  naoNight: ground(674.2, 41.4),
  /** By day Nao sits by the tower's north-east pier. */
  naoDay: ground(664.6, 44.6),
  /** With the projector gone: on the terrace by the bronze model of the fara, looking out at the Castle. */
  naoAfter: ground(686.5, 28.8),
  /** Kurosawa on the Zamkowa viaduct some 20 m past Brama Grodzka, on its paving clear of the stairs' landing (curator 29.11), the Castle before him. */
  kurosawa: ground(738.0, 165.0),
} as const;

/** The vigil with candles (the ending "kept"): by day they sit in the west bay, at night they stand before the chancel. */
const VIGIL: readonly { readonly day: Vec3; readonly night: Vec3 }[] = [
  { day: ground(667.0, 44.4), night: ground(672.6, 44.4) },
  { day: ground(669.6, 43.6), night: ground(674.8, 43.8) },
  { day: ground(667.0, 40.4), night: ground(677.2, 40.4) },
  { day: ground(669.6, 40.0), night: ground(676.8, 44.0) },
];

/**
 * The vigil's candles (the ending "kept"): grave lanterns (znicze) on the floor before the chancel arch, in two banks
 * either side of the axis so Setsuko's way east along it (z 42.4) stays clear, behind the vigil's people (x 677.2 at
 * most) and inside the aisle's walls by the arch (z 39.5..44.6, the north bank shorter). Two rows each, a candle every
 * 0.3 m, the back row offset half a step.
 */
export const VIGIL_CANDLES: readonly Vec3[] = [
  [39.8, 41.4],
  [43.4, 44.3],
].flatMap(([from, to]) =>
  [677.9, 678.25].flatMap((x, row) => {
    const out: Vec3[] = [];
    for (let z = from! + row * 0.15; z <= to! + 1e-9; z += 0.3) out.push(ground(x, Math.round(z * 100) / 100));
    return out;
  }),
);

/** The keys of the vigil's people. */
export const VIGIL_KEYS: readonly string[] = VIGIL.map((_, i) => `faithful-${i + 1}`);

const WALK = 1.2;

/** Setsuko: sits in the west bay by day; from eight in the evening sweeps the chancel and holds the vigil there. */
const setsukoPlan = (): ScheduleDef => {
  const s = FAITHFUL_SPOTS;
  return {
    speed: WALK * 0.7,
    stops: [
      { label: "spoczynek", at: hm(6), path: [s.setsukoWay, s.setsukoDay], yaw: EAST, activity: "sit" },
      { label: "fundamenty", at: hm(20), path: [s.setsukoWay, s.setsukoNight], yaw: WEST, activity: { cycle: ["sweep", "idle"], minutes: 20 } },
    ],
  };
};

/** Nao on the terrace, the projector gone (sold or given to Tessen): one place all day, a dead deck in hand. */
const NAO_AFTER: ScheduleDef = {
  speed: WALK,
  stops: [{ label: "taras", at: 0, path: [FAITHFUL_SPOTS.naoAfter], yaw: EAST, activity: { cycle: ["sit", "phone"], minutes: 30 } }],
};

/** Nao: sleeps the day off in the west bay; from six in the evening to four in the morning by the projector. */
const naoPlan = (): ScheduleDef => {
  const s = FAITHFUL_SPOTS;
  return {
    speed: WALK,
    stops: [
      { label: "spanie", at: hm(4), path: [s.naoDay], yaw: EAST, activity: "sit" },
      { label: "projektor", at: hm(18), path: [s.naoNight], yaw: facing(s.naoNight, FARA_PROJECTOR), activity: "phone" },
    ],
    // Out of sight only (ADR-0108 stage 1): she leaves the foundations once no one sees her go.
    variants: [
      { when: { all: [FAITHFUL.sold] }, plan: NAO_AFTER },
      { when: { all: [FAITHFUL.surrendered] }, plan: NAO_AFTER },
    ],
  };
};

/** One of the vigil: rests in the west bay by day, stands before the chancel from nine in the evening to three. */
const vigilPlan = (v: (typeof VIGIL)[number]): ScheduleDef => ({
  speed: WALK * 0.8,
  stops: [
    { label: "spoczynek", at: hm(3), path: [v.day], yaw: v.day.z > 42.4 ? Math.PI : 0, activity: "sit" },
    { label: "czuwanie", at: hm(21), path: [v.night], yaw: EAST, activity: { cycle: ["idle", "talk"], minutes: 15 } },
  ],
});

/** The job's daily plans by key, for `SCHEDULES`. */
export const FAITHFUL_SCHEDULES: Readonly<Record<string, ScheduleDef>> = {
  setsuko: setsukoPlan(),
  nao: naoPlan(),
  ...Object.fromEntries(VIGIL.map((v, i) => [VIGIL_KEYS[i]!, vigilPlan(v)])),
};

const endings = [FAITHFUL.kept, FAITHFUL.sold, FAITHFUL.surrendered];

/**
 * Kurosawa waits on Zamkowa from Hideo's order to the job's end, only while he stands nowhere else (cast-view test):
 * not in act II's passage under Alchemia (from Kaito's job to the act's end) nor on the Castle's courtyard (after the
 * "kagami" ending, until act III's end). Three places of one key, each pair of conditions (and each with his other
 * bodies') disjoint by its flags alone: one needs a flag the other rules out.
 */
const KUROSAWA_WHEN = [
  { all: [FAITHFUL.warrant], none: [...endings, KAGAMI_JOB_FLAG, ACT_TWO_ENDING_FLAG, endingFlag("kagami"), ACT_THREE_ENDING_FLAG] },
  { all: [FAITHFUL.warrant, ACT_TWO_ENDING_FLAG], none: [...endings, endingFlag("kagami"), ACT_THREE_ENDING_FLAG] },
  { all: [FAITHFUL.warrant, ACT_TWO_ENDING_FLAG, ACT_THREE_ENDING_FLAG], none: endings },
] as const;

const kurosawa = (when: (typeof KUROSAWA_WHEN)[number]): ActorDef => ({
  kind: "npc",
  spawn: { key: "kurosawa-zamkowa", position: FAITHFUL_SPOTS.kurosawa, yaw: facing(FAITHFUL_SPOTS.kurosawa, { x: 912, z: 228 }) },
  corpse: "keep",
  preset: "fixer",
  faction: "kagami",
  when: { all: [...when.all], none: [...when.none] },
  interactable: { kind: "dialogue", dialogueId: "faithful_kurosawa", prompt: "prompt.talk.kurosawa", radius: 2.4 },
});

/** The job's people, spawned at their places at the new game's hour (21:00, night). */
export const FAITHFUL_ACTORS: readonly ActorDef[] = [
  {
    kind: "npc",
    spawn: { key: "setsuko", position: FAITHFUL_SPOTS.setsukoNight, yaw: WEST },
    corpse: "keep",
    preset: "civilian",
    faction: "civilians",
    bystander: true,
    // Given to Tessen with the projector: gone from the square (Hideo takes it 160 m and more away, out of her sight).
    when: { none: [FAITHFUL.surrendered] },
    interactable: { kind: "dialogue", dialogueId: "setsuko", prompt: "prompt.talk.setsuko", radius: 2.4 },
  },
  {
    kind: "npc",
    spawn: { key: "nao", position: FAITHFUL_SPOTS.naoNight, yaw: facing(FAITHFUL_SPOTS.naoNight, FARA_PROJECTOR) },
    corpse: "keep",
    preset: "civilian",
    faction: "civilians",
    bystander: true,
    interactable: { kind: "dialogue", dialogueId: "nao", prompt: "prompt.talk.nao", radius: 2.4 },
  },
  ...KUROSAWA_WHEN.map(kurosawa),
  // The vigil comes with the ending "kept" (Hideo signs at SAKE or on Bramowa, far from here).
  ...VIGIL.map(
    (v, i): ActorDef => ({
      kind: "npc",
      spawn: { key: VIGIL_KEYS[i]!, position: v.night, yaw: EAST },
      preset: "civilian",
      faction: "civilians",
      bystander: true,
      when: { all: [FAITHFUL.kept] },
      interactable: { kind: "dialogue", dialogueId: "faithful_vigil", prompt: "prompt.chat", radius: 2 },
    }),
  ),
];
