import { ROOM_DETAIL_SHAPES, type StreetPropItem, roomDetailShape } from "@seki/core";
import { againstWall } from "./lublin/places";
import { groundY, restingPlane, surfaceY } from "./lublin/terrain";
import { lazyArray, lazyFields } from "./lazy";
import { laidOnPaving } from "./laid-detail";

/*
 * The Rynek of the Old Town after its card (`docs/lokacje/rynek.md`, ADR-0102 point 5): what the market square needs
 * besides the landmark's recipe and the district's neons, as street pieces drawn with the furniture (vertices, not draw
 * calls). Pattern: environmental storytelling (Smith and Worch, GDC 2010), the one-page level of Librande (GDC 2010).
 *
 * - Tetsu's folding table of gadgets out on the square, some 9 m off DENKI's front and turned as it is, drawn where its
 *   solid stands (`KANAL_PROPS`, the block no more drawn: `scenery`), humming from its power strip on a car battery
 *   (§17); the boxes and cables under DENKI's window.
 * - SAKE's door with its sake barrels, cups and empties; KARAOKE's with the chalk board of tonight's songs, the flyers
 *   and the butts of those who came out between songs (§14's clusters, at the fronts the district's neons hang on).
 * - The drinks machine of `enc_kanal_vending` (ink: „Automat z napojami przy DENKI”) where the encounter stands, and a
 *   lantern on the house at the mouth of Grodzka, the way out of the square lit (§13): the game's furniture, their
 *   solids with the street's (`RYNEK_FURNITURE`).
 */

/**
 * The fronts the district's neons hang on: SAKE, KARAOKE, DENKI (`KANAL_PROPS`, `facadeNeon`), each the point by its
 * wall where its neon hangs. `againstWall` takes any point to the nearest wall, however far (G-1528, G-1537), so a point
 * asked for here is where the thing stands: off the wall by less than 0.3 m.
 */
export const RYNEK_FRONTS = { sake: { x: 558.4, z: -85.1 }, karaoke: { x: 554, z: -33.8 }, denki: { x: 567.36, z: -24.96 } } as const;
/**
 * Tetsu's table: the middle of its solid (`KANAL_PROPS`) out on the square, some 9 m off DENKI's front, and the facing of
 * that front. The scene reads the map's walls and terrain, so it is made on its first read (ADR-0115 B3b3b2c).
 */
export const TETSU_TABLE: { readonly x: number; readonly z: number; readonly yaw: number } = lazyFields(["x", "z", "yaw"], () => ({ x: 572.3, z: -32, yaw: againstWall(RYNEK_FRONTS.denki.x, RYNEK_FRONTS.denki.z).yaw }));
/** The drinks machine of the vending encounter (`ENCOUNTERS`, `kanal_vending`, 2 m off its (590, -10)). */
export const RYNEK_VENDING = againstWall(591.52, -11.36, 0.42);
/** The lantern on the house at the mouth of Grodzka out of the square. */
export const GRODZKA_LANTERN = againstWall(579.86, -24.77, 0.05);

const model = (key: string, x: number, z: number, yaw: number): StreetPropItem => ({ prop: "room-detail", x, y: groundY(x, z), z, yaw, variant: roomDetailShape(key) });
/**
 * Tetsu's table over its solid, which nothing stands on: its trestles on the paving drawn over the ground along its slope
 * (`laid` of its shape), where on the ground they stood 6-10 cm in it, off the solid's box (G-1509).
 */
const table = (): StreetPropItem => {
  const item = model("rd-ry-table", TETSU_TABLE.x, TETSU_TABLE.z, TETSU_TABLE.yaw);
  return { ...item, y: restingPlane(item.x, item.z, item.yaw, ROOM_DETAIL_SHAPES[item.variant]!.laid!).y };
};
/** A model at a front's foot, facing out of it: only drawn, on the drawn paving, which stands over the ground where the street lifts it (G-1492). */
const atFront = (key: string, p: { readonly x: number; readonly z: number }): StreetPropItem => {
  const w = againstWall(p.x, p.z, 0.05);
  return { ...model(key, w.at.x, w.at.z, w.yaw), y: surfaceY(w.at.x, w.at.z) };
};

/** The machine and the lantern, the game's furniture with their solids. */
export const RYNEK_FURNITURE: readonly StreetPropItem[] = lazyArray(() => [
  { prop: "vending-machine", x: RYNEK_VENDING.at.x, y: RYNEK_VENDING.at.y, z: RYNEK_VENDING.at.z, yaw: RYNEK_VENDING.yaw, variant: 0 },
  { prop: "lamp-wall-lantern", x: GRODZKA_LANTERN.at.x, y: GRODZKA_LANTERN.at.y, z: GRODZKA_LANTERN.at.z, yaw: GRODZKA_LANTERN.yaw, variant: 1 },
]);

/** The square's models (`tools/blender/rooms/rynek.py`) and its furniture, in the order of the card. */
export const RYNEK_DETAIL: readonly StreetPropItem[] = lazyArray(() => laidOnPaving([
  table(),
  atFront("rd-ry-denki", RYNEK_FRONTS.denki),
  atFront("rd-ry-sake", RYNEK_FRONTS.sake),
  atFront("rd-ry-karaoke", RYNEK_FRONTS.karaoke),
  ...RYNEK_FURNITURE,
]));
