import type { Vec3, ViewDescriptor } from "@seki/core";
import { type ActorDef, type StaticProp, crate, v } from "./builders";
import type { RoofStash } from "./alchemia/market";
import { KANAL_PATROL_ACTORS } from "./kanal-patrols";
import { GATE_STASH, HIDEO_DOORWAY, stashCartonY } from "./brama-detail";
import type { PrismDef } from "../world/prism";
import { turnLocal } from "./lublin/furniture";
import { againstWall, spotNear } from "./lublin/places";
import { TRASA_PODZIEMNA } from "./lublin/sites";
import { ground, groundY } from "./lublin/terrain";
import { lazyArray, lazyHeight, lazyPlace } from "./lazy";
import { RYNEK_FRONTS, TETSU_TABLE } from "./rynek-detail";

/**
 * Stare Miasto (district `kanal`, ADR-0045): Hebi's ground from Brama Krakowska over the Rynek
 * round the Trybunał down Grodzka to Brama Grodzka. The people of the old Ulica Kanałowa keep
 * their trades here: Hideo drinks at SAKE on the Rynek and walks down Grodzka to the Tessen bus
 * at the market, Mei sings at KARAOKE on the Rynek, Tetsu keeps DENKI on its corner. Hebi deal
 * under the covered footbridge over Grodzka. The buildings are the map's; these are the game's
 * additions, in world coordinates.
 */

/**
 * A neon sign on the facade nearest to (x, z), facing out of it. The plate runs along the axis
 * nearest the wall, as the neon view has no turn (G-160): on the Rynek's slanting walls only a
 * narrow plate, upright for a long label, keeps both its ends on the wall. Its middle stands
 * 0.16 m out, so that the wall hides little of the letters drawn there. Its height read on first use (ADR-0115
 * B3c6d1e step 6): its place and facing by the walls alone, so grouping the Old Town's props by chunk reads no terrain.
 */
const facadeNeon = (x: number, z: number, y: number, width: number, height: number, color: string, label: string): StaticProp => {
  const w = againstWall(x, z, 0.16);
  const alongX = Math.abs(Math.sin(w.yaw)) < Math.SQRT1_2;
  const facing = alongX ? (Math.cos(w.yaw) > 0 ? "z+" : "z-") : Math.sin(w.yaw) > 0 ? "x+" : "x-";
  return {
    center: lazyPlace({ x, z }, () => ({ x: w.at.x, z: w.at.z }), () => w.at.y + y),
    view: { kind: "neon", size: alongX ? v(width, height, 0.15) : v(0.15, height, width), color, label, facing },
    solid: false,
  };
};

/** A crate's middle `up` over the ground at (x, z), its height read on first use. */
const onGround = (x: number, z: number, up: number): Vec3 => lazyHeight(x, z, () => groundY(x, z) + up);

/** A street lamp at (x, z), its arm towards `facing`. */
const streetLamp = (x: number, z: number, color: string, facing: "x+" | "x-" | "z+" | "z-"): StaticProp => ({
  center: ground(x, z),
  view: { kind: "lamp", color, facing },
  solid: false,
});

/** Height of the covered footbridge's floor over Grodzka (drawn only: it joins two houses). */
export const FOOTBRIDGE_TOP = 4.6;
/**
 * The covered footbridge over Grodzka (ADR-0048): a one-storey house on a soffit between the
 * hotel at Grodzka 20 and the "Pod Akacją" house across the street, drawn by the map city with
 * the Old Town's plaster, windows, cornice and a tiled hipped roof. Its ends stand 0.4 m into
 * the houses; across Grodzka it is 3.2 m deep. Out of reach, so only scenery.
 */
const FOOTBRIDGE = (() => {
  const hotel = { x: 652.36, z: 79.52 };
  const akacja = { x: 666.37, z: 72.24 };
  const len = Math.hypot(akacja.x - hotel.x, akacja.z - hotel.z);
  const n = { x: (akacja.x - hotel.x) / len, z: (akacja.z - hotel.z) / len };
  const u = { x: -n.z, z: n.x };
  const c = { x: (hotel.x + akacja.x) / 2, z: (hotel.z + akacja.z) / 2 };
  const half = len / 2 + 0.4;
  const depth = 1.6;
  const corner = (a: number, b: number) => ({ x: n.x * half * a + u.x * depth * b, z: n.z * half * a + u.z * depth * b });
  return { center: c, outline: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)] };
})();

/** The footbridge as a building of the map city (ADR-0048), drawn for good like the city. */
export const KANAL_SCENERY: readonly { readonly view: ViewDescriptor; readonly at: Vec3 }[] = [
  {
    at: ground(FOOTBRIDGE.center.x, FOOTBRIDGE.center.z),
    view: { kind: "building", outline: FOOTBRIDGE.outline, height: FOOTBRIDGE_TOP + 3.4, levels: 2, use: "residential", roof: 1.4, look: 0x6b1ad6e, soffit: FOOTBRIDGE_TOP },
  },
];

/**
 * Where the people of Stare Miasto stand (ADR-0026). Hideo, a clerk of the Tessen office,
 * walks down Grodzka to the Tessen bus at the market and back to SAKE on the Rynek; Mei sings
 * at KARAOKE by night; Tetsu keeps DENKI on the corner of the Rynek and Grodzka.
 */
export const KANAL_SPOTS = {
  hideoSake: spotNear(559.6, -83.5),
  // His doorway on Bramowa (`docs/lokacje/brama-krakowska.md`): a mat and a blanket at the wall's foot.
  hideoHome: spotNear(HIDEO_DOORWAY.x + HIDEO_DOORWAY.nx * 0.45, HIDEO_DOORWAY.z + HIDEO_DOORWAY.nz * 0.45),
  meiKaraoke: spotNear(556, -38.5),
  meiHome: spotNear(533, -50),
  tetsu: spotNear(571.5, -31),
} as const;

/**
 * Hideo's way from the Rynek down Grodzka, under the footbridge and through Brama Grodzka, to
 * the bus stop on Zamkowa below the gate (along the streets' middle lines). A minute of play is
 * an hour of the day (ADR-0017), so a walk of 300 m takes him four hours (ADR-0045).
 */
export const GRODZKA_WALK: readonly Vec3[] = [
  [561, -40],
  [573, -28],
  [577, -23],
  [610, 14],
  [637, 47],
  [708, 134],
  [722, 147],
].map(([x, z]) => ground(x as number, z as number));

/** Tetsu's table's solid (1.4 x 0.7 m, 0.9 m high) turned by the model's yaw: a box along the world's axes left its legs out. */
const tetsuTable = (): PrismDef => {
  const turn = (x: number, z: number) => turnLocal(TETSU_TABLE.yaw, x, z);
  return { points: [turn(-0.7, -0.35), turn(0.7, -0.35), turn(0.7, 0.35), turn(-0.7, 0.35)], bottom: -0.45, top: 0.45 };
};

/**
 * The district's neons, lamps and crates, on first use (ADR-0115 B3b3b): the neons hang on the walls, the crates stand on
 * the ground, each height read on first use (B3c6d1e step 6).
 */
export const KANAL_PROPS: readonly StaticProp[] = lazyArray(() => [
  // SAKE on the Rynek's south-west row, on the Wieniawski house (Rynek 17, w66286362, by WIEJSKI RAJ),
  // 3 m clear of its memorial plaques and over 20 m off the
  // stumbling stones of the Nisenbaums by PUB PERON, where no neon hangs (ADR-0074 §6, G-943).
  facadeNeon(RYNEK_FRONTS.sake.x, RYNEK_FRONTS.sake.z, 2.8, 0.55, 2.8, "#ffb000", "SAKE"),
  facadeNeon(RYNEK_FRONTS.karaoke.x, RYNEK_FRONTS.karaoke.z, 6.4, 0.55, 4.2, "#ff2e88", "KARAOKE"),
  facadeNeon(RYNEK_FRONTS.denki.x, RYNEK_FRONTS.denki.z, 5.7, 0.55, 3.2, "#00e5ff", "DENKI"),
  // Over the Trybunał's door into Trasa Podziemna (ADR-0048), clear of the slanting facade.
  { center: v(566.8, TRASA_PODZIEMNA.door + 4.35, -57), view: { kind: "neon", size: v(0.15, 0.5, 1.8), color: "#ffcf8a", label: "TRASA PODZIEMNA", facing: "x-" }, solid: false },
  streetLamp(552, -48, "#9ad7ff", "x+"),
  streetLamp(598, -28, "#ffcf8a", "x-"),
  streetLamp(652, 70, "#ffcf8a", "x+"),
  // Tetsu's table of gadgets out on the square off DENKI's front, and crates under the footbridge where Hebi meet
  // (Kaito's site `kanal_bridge`).
  // Drawn by its model (`rd-ry-table`, `rynek-detail.ts`), its solid turned with it (G-1516); the camera looks past it
  // as past Grodzka's table (G-1529).
  { ...crate(0, 0, 1.4, 0.9, 0.7), center: onGround(KANAL_SPOTS.tetsu.x + 0.8, KANAL_SPOTS.tetsu.z - 1, 0.45), prisms: [tetsuTable()], scenery: true, seeThrough: true },
  // By the Hebi post on Grodzka: a body fits in (ADR-0065).
  { ...crate(0, 0, 1.2, 0.9, 1.0), center: onGround(655.5, 76.5, 0.45), hide: "container" },
  { ...crate(0, 0, 0.9, 0.8, 0.9), center: onGround(663, 71.5, 0.4) },
]);

/** A character's spawn at `position`, facing away from `wall`: the wall read on first use of the yaw (ADR-0115 B3b3b). */
const facingWall = (key: string, position: Vec3, wall: { readonly yaw: number }): ActorDef["spawn"] => ({
  key,
  position,
  get yaw() {
    return wall.yaw;
  },
});

export const KANAL_ACTORS: readonly ActorDef[] = [
  {
    kind: "npc",
    spawn: facingWall("hideo", KANAL_SPOTS.hideoSake, againstWall(RYNEK_FRONTS.sake.x, RYNEK_FRONTS.sake.z)),
    corpse: "keep",
    preset: "civilian",
    faction: "civilians",
    bystander: true,
    interactable: { kind: "dialogue", dialogueId: "hideo", prompt: "prompt.talk.hideo", radius: 2.4 },
  },
  {
    kind: "npc",
    spawn: facingWall("tetsu", KANAL_SPOTS.tetsu, againstWall(RYNEK_FRONTS.denki.x, RYNEK_FRONTS.denki.z)),
    corpse: "keep",
    preset: "civilian",
    faction: "civilians",
    bystander: true,
    interactable: { kind: "dialogue", dialogueId: "tetsu", prompt: "prompt.talk.tetsu", radius: 2.4 },
  },
  {
    kind: "npc",
    spawn: facingWall("mei", KANAL_SPOTS.meiKaraoke, againstWall(RYNEK_FRONTS.karaoke.x, RYNEK_FRONTS.karaoke.z)),
    corpse: "keep",
    preset: "civilian",
    faction: "civilians",
    bystander: true,
    interactable: { kind: "dialogue", dialogueId: "mei", prompt: "prompt.talk.mei", radius: 2.4 },
  },
  ...KANAL_PATROL_ACTORS,
];

/** Kaito's job under the footbridge (ADR-0026): Hebi trading chips on Grodzka in its shadow. */
export const KANAL_CONTRACT_SITE_SPAWNS: Readonly<Record<"kanal_bridge", readonly Vec3[]>> = {
  kanal_bridge: [spotNear(659.5, 74.5), spotNear(656.5, 71.5), spotNear(662, 77.5), spotNear(657.5, 76)],
};

/** A bag left behind the dumpster under Brama Krakowska, on the deptak's side (ADR-0026), in the wedge behind it on the carton (its card). */
export const KANAL_ALLEY_STASH: RoofStash = {
  key: "stash:kanal-alley",
  at: lazyHeight(GATE_STASH.x, GATE_STASH.z, stashCartonY),
  lines: [
    { kind: "eddies", qty: 60 },
    { kind: "stack", item: "bandage", qty: 1 },
    { kind: "stack", item: "yakitori", qty: 2 },
    { kind: "stack", item: "scrap", qty: 2 },
  ],
};
