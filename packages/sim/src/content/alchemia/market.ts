import {
  ACT_TWO_ENDING_FLAG,
  type ContractSiteId,
  type GroundPoint,
  KAGAMI_AMBUSH_FLAG,
  KAGAMI_CLEANER_KEYS,
  KAGAMI_JOB_FLAG,
  type LootLine,
  REN_TRAIL_FLAG,
  type Vec3,
  endingFlag,
} from "@seki/core";
import { type ActorDef, type StaticProp, crate, lamp } from "../builders";
import { ground, groundY } from "../lublin/terrain";
import { lazyArray } from "../lazy";
import { ALCHEMIA_LIFT } from "./lift";
import { ARKADY_FRAME, arkadyPoint, arkadySpanMid } from "./arkady";
import { SOUTH, facing } from "./plan";
import { onPavilionRoof } from "./pavilion";
import { KEEPER_SPOTS, KEEPER_YAW, type KeeperKey } from "./units";
import { MALL_LEVELS } from "./mall-plan";
import { HEBI_STASH_ZONE, SHELTER, inShelter } from "./shelter-room";

/**
 * The market in Alchemia by the investor's plan (ADR-0074 §3, stage 1; once ADR-0063 stage 6):
 * the stallholders keep their units in the food hall, each behind his or her own counter (`units.ts`;
 * on the gallery's P3 since ADR-0093 O3); Hana sells from her cart on the square in front of it (T1); Ren sleeps on the roof of the
 * triangular pavilion on the corner (stage 3), the Hebi bag by him; Kurosawa of Kagami
 * waits in the T0 passage under the gallery's front, by the lift's doors (B1). The Hebi keep their stash in the air-raid shelter under
 * T2 (stage 5d2; before it on T2 before the Arkady's south arches), their lookout by its hatch.
 *
 * World metres, every point on the ground, on a floor of the gallery or on the pavilion's roof.
 */

/** The keepers' units (`units.ts`): once the numbers of the five stalls. */
export const STALL_OF = { sachiko: "sachiko", kenta: "kenta", fumiko: "fumiko", goro: "goro", oyaji: "oyaji" } as const;

/** Where each keeper stands, behind the counter of his or her unit. */
export const STALL_KEEPERS: Readonly<Record<KeeperKey, Vec3>> = KEEPER_SPOTS;

/** Hana sells parts from a handcart on T1 in front of the hall, facing its way in. */
export const HANA_SPOT: Vec3 = ground(428, 66);
const HANA_YAW = SOUTH;

/** Oyaji can be hurt: Hebi come for him in Hana's protection jobs. */
export const OYAJI_MAX_HP = 120;

/** A point before the Arkady's west face (`arkady.ts`): `along` metres from its south corner, `out` metres off it, on the ground. */
export const byArkady = (along: number, out: number, up = 0): Vec3 => {
  const p = arkadyPoint(along, -out);
  return ground(p.x, p.z, up);
};

/** Which way a thing on the Arkady's west face faces: out of it, to the square. */
export const ARKADY_OUT_YAW = Math.atan2(-ARKADY_FRAME.across.x, -ARKADY_FRAME.across.z);

/** The Hebi stash and a point on the shelter's floor (`shelter-room.ts`, numbers alone). */
export { HEBI_STASH_ZONE, inShelter };

/** A box standing on the shelter's floor. */
const onShelterFloor = (p: StaticProp): StaticProp => ({ ...p, center: { ...p.center, y: p.center.y + SHELTER.floor } });

/** A box standing on the ground at (x, z), sunk a little into the slope's high side. */
const onGround = (p: StaticProp, sink = 0.08): StaticProp => ({ ...p, center: { ...p.center, y: p.center.y + groundY(p.center.x, p.center.z) - sink } });

/**
 * The stash in the shelter's north-west corner (stage 5d2), away from both ways in: the passage
 * from the gate comes into its south-west corner, the hatch's flight into its east wall. Its cover
 * stands between it and the room, the crate that takes a body by the hand-cranked fan.
 */
const RETRIEVE_CRATE = inShelter(422.0, 95.6);

/** A lamp standing on the ground at `p`. */
const lampAt = (p: Vec3, color: string): StaticProp => ({ ...lamp(p.x, p.z, color), center: p });

const COVER = inShelter(424.6, 92.4);
const BODY_CRATE = inShelter(433.6, 88.0);
/** The lookout's post on T2 north-east of the shelter's hatch (stage 5d2). */
const HATCH_POST = ground(443.4, 98.6);

/** Hana's cart, the Hebi stash's crates and lights: the market's own things outside the hall; on the ground, so on first use (ADR-0115 B3b3b2a). */
export const ALCHEMIA_MARKET_PROPS: readonly StaticProp[] = lazyArray(() => [
  // Hana's handcart, just east of where she stands, drawn by its model (`rd-t1-cart`, `t1-dress.ts`).
  { ...onGround(crate(HANA_SPOT.x + 1.3, HANA_SPOT.z, 0.9, 1.0, 1.8)), scenery: true },
  lampAt(ground(HANA_SPOT.x + 1.3, HANA_SPOT.z + 1.6), "#9ad7ff"),
  // The Hebi stash in the shelter: cover in front of it, and the big crate in the room takes a body (ADR-0065).
  onShelterFloor(crate(COVER.x, COVER.z, 1.0, 1.1, 2.4)),
  { ...onShelterFloor(crate(BODY_CRATE.x, BODY_CRATE.z, 1.6, 1.4, 1.4)), hide: "container" },
  // The lamp over the lookout's post by the hatch on T2.
  lampAt(ground(HATCH_POST.x - 0.4, HATCH_POST.z + 1.0), "#ffcf8a"),
]);

/** A stash placed once, when the player first comes near (ADR-0021). */
export interface RoofStash {
  readonly key: string;
  readonly at: Vec3;
  readonly lines: readonly LootLine[];
}

/**
 * Ren Odagiri sleeps on the roof of the triangular pavilion on the corner (stage 3; on the hall's
 * green roof in stage 1), behind its attic and its neon, up the service ladder from T0,
 * looking east over Lubartowska to the Old Town (act II, ADR-0023). He turns up once someone told
 * Seki where he is and is gone after the "kagami" ending. Nobody follows him up the ladder (ADR-0021).
 */
export const REN_SPOT: Vec3 = onPavilionRoof(430, -3.4);
/** He looks to the Trybunał on the Rynek (582.4; -61.2). */
const REN_YAW = facing(REN_SPOT, { x: 582.4, z: -61.2 });

/** Hebi's bag by Ren (ADR-0021): the key of the old roof stash, so a taken one stays taken. */
export const TARG_ROOF_STASH: RoofStash = {
  key: "stash:targ-roof",
  at: onPavilionRoof(431.3, -2.7),
  lines: [
    { kind: "eddies", qty: 180 },
    { kind: "ammo", ammo: "556", qty: 30 },
    { kind: "stack", item: "medkit", qty: 1 },
    { kind: "item", item: "holo_sight", rarity: "uncommon", qty: 1 },
  ],
};

/** The bag left by the Arkady the night of the blockade (ADR-0026; once in the car on the viaduct, then behind the ruin). */
export const TARG_OVERPASS_STASH: RoofStash = {
  key: "stash:targ-overpass",
  at: byArkady(arkadySpanMid(8), 1.2, 0.2),
  lines: [
    { kind: "eddies", qty: 120 },
    { kind: "ammo", ammo: "9mm", qty: 18 },
    { kind: "stack", item: "bandage", qty: 2 },
    { kind: "stack", item: "datachip", qty: 1 },
  ],
};

/** Kurosawa of Kagami waits in the T0 passage under the front (B1), by the lift's doors on T0. */
const LIFT_DOOR: GroundPoint = ALCHEMIA_LIFT.doors[2]!;
export const KUROSAWA_SPOT: Vec3 = ground(LIFT_DOOR.x + 4.5, LIFT_DOOR.z - 2);
/** The door of the P-1 stair house on T0 (x 424.3-427.7), opening to the south (`docs/lokacje/alchemia-parking-kiosk.md`). */
const CAGE_DOOR: GroundPoint = { x: 426, z: 12.4 };
/**
 * Where the cleaners come in when the deal is off (`docs/lokacje/alchemia-parking-kiosk.md`, „Dług sceny”): two out of
 * the lift's doors on T0, one out of the P-1 stair house's, each a step into the passage, not standing round Kurosawa.
 */
export const CLEANER_SPOTS: readonly Vec3[] = [ground(LIFT_DOOR.x - 0.5, LIFT_DOOR.z - 0.8), ground(LIFT_DOOR.x + 0.8, LIFT_DOOR.z - 1.2), ground(CAGE_DOOR.x, CAGE_DOOR.z - 0.9)];

/** Tag of the cleaners (their deaths raise `killed:kagami_cleaner`). */
export const KAGAMI_CLEANER_TAG = "kagami_cleaner";

const REN: ActorDef = {
  kind: "npc",
  spawn: { key: "ren", position: REN_SPOT, yaw: REN_YAW },
  corpse: "keep",
  preset: "civilian",
  faction: "hebi",
  when: { all: [REN_TRAIL_FLAG], none: [endingFlag("kagami")] },
  interactable: { kind: "dialogue", dialogueId: "ren_odagiri", prompt: "prompt.talk.ren", radius: 2.4 },
};

const KUROSAWA: ActorDef = {
  kind: "npc",
  spawn: { key: "kurosawa", position: KUROSAWA_SPOT, yaw: facing(KUROSAWA_SPOT, LIFT_DOOR) },
  corpse: "keep",
  preset: "fixer",
  faction: "kagami",
  when: { all: [KAGAMI_JOB_FLAG], none: [KAGAMI_AMBUSH_FLAG, ACT_TWO_ENDING_FLAG] },
  interactable: { kind: "dialogue", dialogueId: "kurosawa", prompt: "prompt.talk.kurosawa", radius: 2.4 },
};

const CLEANERS: readonly ActorDef[] = KAGAMI_CLEANER_KEYS.map((key, i): ActorDef => {
  const at = CLEANER_SPOTS[i] ?? KUROSAWA_SPOT;
  return { kind: "ganger", spawn: { key, position: at, yaw: facing(at, KUROSAWA_SPOT), tag: KAGAMI_CLEANER_TAG }, enemy: "kagami_cleaner", when: { all: [KAGAMI_AMBUSH_FLAG] } };
});

/** A keeper behind the counter, facing out of the unit; talked to (or traded with) across it. */
const keeper = (key: KeeperKey, interactable: NonNullable<Extract<ActorDef, { kind: "npc" }>["interactable"]>, maxHp?: number): ActorDef => ({
  kind: "npc",
  spawn: { key, position: STALL_KEEPERS[key], yaw: KEEPER_YAW[key] },
  // Every keeper has a name (ADR-0119 E5).
  corpse: "keep",
  preset: "civilian",
  faction: "civilians",
  bystander: true,
  // Behind a counter under the gallery's roof: no umbrella (ADR-0041).
  indoor: true,
  ...(maxHp === undefined ? {} : { maxHp }),
  interactable,
});

/** The Hebi lookout by the shelter's hatch on T2 (stage 5d2, ADR-0074 §3): watches it and the stairs from T1 by day, walks P-2 at night. */
export const HEBI_LOOKOUT_POST: Vec3 = HATCH_POST;
/** He looks south-west, over the hatch to the stairs from T1. */
export const HEBI_LOOKOUT_YAW = Math.atan2(431 - HEBI_LOOKOUT_POST.x, 90 - HEBI_LOOKOUT_POST.z);

export const ALCHEMIA_MARKET_ACTORS: readonly ActorDef[] = [
  // By day the shop; from 22:00 the schedule swaps in `oyaji_closed`.
  keeper("oyaji", { kind: "shop", shopId: "oyaji", dialogueId: "oyaji", prompt: "prompt.shop.oyaji", radius: 3 }, OYAJI_MAX_HP),
  { kind: "npc", spawn: { key: "hana", position: HANA_SPOT, yaw: HANA_YAW }, corpse: "keep", preset: "civilian", faction: "civilians", interactable: { kind: "dialogue", dialogueId: "hana", prompt: "prompt.talk.hana", radius: 2.4 } },
  REN,
  // Reach 3 m like the other keepers (2.4 left the customer's spot before her kiosk, 2.42 m off, just out of it).
  keeper("sachiko", { kind: "dialogue", dialogueId: "sachiko", prompt: "prompt.shop.sachiko", radius: 3 }),
  { kind: "ganger", spawn: { key: "hebi-lookout", position: HEBI_LOOKOUT_POST, yaw: HEBI_LOOKOUT_YAW, tag: null } },
  KUROSAWA,
  ...CLEANERS,
  keeper("kenta", { kind: "dialogue", dialogueId: "kenta", prompt: "prompt.shop.kenta", radius: 3 }),
  // From 16:00 to 4:00 the bar (ADR-0026); the rest of the day the schedule swaps in `fumiko_closed`.
  keeper("fumiko", { kind: "shop", shopId: "yatai", dialogueId: "fumiko", prompt: "prompt.shop.fumiko", radius: 3 }),
  keeper("goro", { kind: "dialogue", dialogueId: "goro", prompt: "prompt.shop.goro", radius: 3 }),
];

type MarketSite = "hana_stall" | "hebi_stash" | "raid_north" | "raid_east";

/** A point on the floor of P-1, the car park's deck under the square (ADR-0074 stage 4). */
const onP1 = (x: number, z: number): Vec3 => ({ x, y: MALL_LEVELS.p0, z });

/**
 * Spawn points of the market jobs, four per site. A delivery spawns nobody; its points are round
 * Hana's cart, kept for symmetry. The raids come for Oyaji in the food hall's south-east corner on
 * P3 (ADR-0093 O3) once she is by him (`SitePlan.onWay`, ADR-0110 §2), out of her sight there and
 * of Hana's, and some 17 s of their walk from him and her: from the car park by Świętoduska, on
 * P-1 by its deck's aisle, through its door into the hall; and from Lubartowska, its pavement south
 * of the walk to the gallery's east door on T0. Both on into the hall and up its escalators. Before,
 * they turned up by the cores' doors on P2, 5 s from him (G-1014).
 */
export const TARG_CONTRACT_SITE_SPAWNS: Readonly<Record<MarketSite, readonly Vec3[]>> = {
  hana_stall: [ground(426.5, 66), ground(426.5, 67.5), ground(426.5, 64.5), ground(425, 66)],
  // In the shelter's room (stage 5d2): south of the stash's cover by the west bench's end, by the hatch's flight, by the east
  // bench, and by the crate that takes a body (ADR-0110 §4: the first stood 1.7 m further north, the fourth by the stash,
  // 4.2 m from the crate on the way along the north wall, G-1014).
  hebi_stash: [inShelter(423.6, 89.0), inShelter(431.6, 94.2), inShelter(429.2, 86.2), inShelter(428.0, 88.0)],
  // On P-1 by the deck's aisle, 50 m from Hana under the square: in from the car park's ramp.
  raid_north: [onP1(402, 22.8), onP1(404, 21.5), onP1(400, 21.5), onP1(402, 20)],
  // On Lubartowska's pavement south of the gallery's south-east corner, 54-64 m from Hana, within the market's band (x up to 441):
  // 12 m further south than first laid, so a wave started as she steps off the escalator onto P3 is still 15 s off her landing there (#1186's review);
  // 0.9 m west of the kerb's row of chained posts, which runs from (439.6; 2.3) to (441.2; 13) and is a solid since G-1034, clear of the trolley pole at (439.2; 5.9).
  raid_east: [ground(439.8, 10), ground(440.1, 12), ground(439.0, 7), ground(438.9, 4)],
};

/**
 * Which way each market crew looks when it turns up (audit W11): the raids at Oyaji (up over the hall),
 * the cart crew at Hana. The stash's lookout and ambush look west, to the passage from the gate; its
 * guards each look their own way (`TARG_CONTRACT_SITE_LOOKS`).
 */
export const TARG_CONTRACT_SITE_FACING: Readonly<Record<MarketSite, Vec3>> = {
  hana_stall: HANA_SPOT,
  hebi_stash: inShelter(410, 90),
  raid_north: STALL_KEEPERS.oyaji,
  raid_east: STALL_KEEPERS.oyaji,
};

/**
 * The point each guard of a market crew looks at, by its spawn point (ADR-0110 §4, G-1014). The stash
 * guards look into the room, away from the stash's corner, the north wall and the passage's mouth:
 * the one south of the cover across it to its south-east corner, the one by the east bench at the
 * east wall by the hatch's opening (she comes down it crouched), the one by the hatch's flight and
 * the fourth at the crate that takes a body. The way down the
 * hatch along the north wall and the way up the west wall from the gate are out of their cones
 * crouched, the crate out of them standing. Before, all four looked west over the stash's corner:
 * the crate 4.2 m in front of one of them (the alarm after 1.5 s by it).
 */
export const TARG_CONTRACT_SITE_LOOKS: Readonly<Partial<Record<MarketSite, readonly Vec3[]>>> = {
  hebi_stash: [inShelter(433.0, 85.4), inShelter(433.6, 88.0), inShelter(435.0, 92.0), inShelter(433.6, 86.6)],
};

/** Where the crate of a retrieval job lies (centre of the box). */
export const CONTRACT_ITEM_SPOTS: Readonly<Partial<Record<ContractSiteId, Vec3>>> = {
  hebi_stash: { ...RETRIEVE_CRATE, y: RETRIEVE_CRATE.y + 0.3 },
};
