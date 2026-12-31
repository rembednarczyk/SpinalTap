import { CLUTTER_SHAPES, LAMP_SEEDS, ROOM_DETAIL_SHAPES, STANDING_LAMPS, type StreetPropKind, TREE_KIND, TREE_SPECIES, lampMount, treeScale, treeSpecies, treeSpread } from "@seki/core";
import type { RenderQuality } from "../../npr/quality";

/**
 * What a street prop's `variant` means (ADR-0047) and how far each kind is drawn. The low bits
 * pick one of a kind's shapes (the same table as the importer's `SHAPES` for the shapes it
 * pins down); the next ones scale trees and shrubs.
 */
export const PROP_SHAPES: Readonly<Partial<Record<StreetPropKind, number>>> = {
  monument: 6,
  artwork: 6,
  flagpole: 2,
  tree: TREE_SPECIES * 2,
  bench: 2,
  "lamp-wall-lantern": 2,
  "waste-bin": 2,
  "market-stall": 3,
  "cafe-garden": 3,
  "advertising-column": 2,
  // ADR-0094 stage 3: on its post, or on the corner building's wall at the street's start.
  "street-plate": 2,
  "vending-machine": 3,
  // ADR-0058 stage 2: what a rack's two slots hold (`RACK_SHAPES`), a container's colour.
  "bike-rack": 4,
  container: 2,
  // ADR-0058 stage 3: the market's stock (cartons, barrels, crates, goods under a canvas).
  "market-goods": 4,
  // ADR-0058 stage 9: a door's model (`DOOR_MODELS`); its size is in the bits above.
  door: 8,
  // ADR-0096: the odds and ends, one model of `extra-props.glb` per shape (`CLUTTER_SHAPES`).
  clutter: CLUTTER_SHAPES.length,
  // ADR-0098: the rooms' detail, one model of `room-detail-props.glb` per shape (`ROOM_DETAIL_SHAPES`).
  "room-detail": ROOM_DETAIL_SHAPES.length,
};

/** Monument and artwork shapes. */
export const MONUMENT_SHAPE = { obelisk: 0, figure: 1, koziolek: 2, abstract: 3, stele: 4, shrine: 5 } as const;

/** Tree species: the core's `TREE_KIND`, whose layout of the variant (`treeSpecies`) picks them. */
export const TREE_SHAPE = TREE_KIND;

/**
 * A piece's model: a tree's species, a standing lamp's wall it stands on (its variant over the seed:
 * the crown in decimetres, the wall's kind and material, 0 on the ground; G-1122, `lampMount`,
 * `lampPier`), else one of its kind's `PROP_SHAPES`.
 */
export const shapeOf = (kind: StreetPropKind, variant: number): number =>
  kind === "tree" ? treeSpecies(variant) : STANDING_LAMPS.has(kind) ? Math.floor(variant / LAMP_SEEDS) : variant % (PROP_SHAPES[kind] ?? 1);

/** How high over the ground a piece of this shape stands on a wall's crown (m): a standing lamp's, 0 for the rest. */
export const shapeMount = (kind: StreetPropKind, shape: number): number => (STANDING_LAMPS.has(kind) ? lampMount(shape * LAMP_SEEDS) : 0);

/**
 * Street trees in two styles, mixed (the user's decision of 20.11): the leafy tree of comic realism
 * (style 0) and the game's original tree of smooth crowns (style 1), its look kept in the mix. A
 * tree's model is `species + TREE_SPECIES * style`. The style comes from the tree's place in the
 * world (a hash of it to the decimetre), as the variant's 16 bits are all taken by species, size
 * and spread; the save and the simulation do not see it.
 */
export const TREE_STYLES = 2;
/** The share of trees in the original style. */
export const CLASSIC_TREE_SHARE = 0.35;
export const treeStyleAt = (x: number, z: number): number => {
  const h = Math.sin(Math.round(x * 10) * 12.9898 + Math.round(z * 10) * 78.233) * 43758.5453;
  return h - Math.floor(h) < CLASSIC_TREE_SHARE ? 1 : 0;
};
/**
 * The trees before the clinic and Neon Koi that stand in leaves in the full look (ADR-0143, the user's decision of 31.12) whatever their
 * place's hash says (world m): the smooth crowns there were the largest plain shapes of the picture. A style of its own, for
 * the phones draw it in leaves too (`prop-models.ts`); elsewhere it is the leafy tree.
 */
export const LEAFY_STYLE = 2;
const LEAFY_AT = [[316, -79.9], [300.3, -76.3], [288, -73.5]] as const;
export const leafyAt = (x: number, z: number): boolean => LEAFY_AT.some(([a, b]) => Math.abs(x - a) < 0.1 && Math.abs(z - b) < 0.1);

/**
 * The styles of our generator's trees (`tree-grown.ts`, the user's order of 31.12): from here on, one a tree of the species. In the full
 * look they stand wherever a leafy tree does; the original smooth ones keep their third. Which one, the place's hash says.
 */
export const GROWN_STYLE = 3;
export const grownStyleAt = (x: number, z: number): number => {
  const h = Math.sin(Math.round(x * 10) * 39.3468 + Math.round(z * 10) * 11.1351) * 24634.6345;
  return GROWN_STYLE + Math.floor((h - Math.floor(h)) * 3);
};
/** Which of its species' grown trees a model is, or null for the other styles; the clinic's (`LEAFY_STYLE`) are the first. */
export const grownOf = (shape: number): number | null => (treeStyleOf(shape) === LEAFY_STYLE ? 0 : treeStyleOf(shape) >= GROWN_STYLE ? treeStyleOf(shape) - GROWN_STYLE : null);

/**
 * The generator's shrubs (`plants-grown.ts`): in the full look a shrub's model is one of these, picked by its place, instead of 0, the
 * three smooth blobs; a barrier's is 1 there, for its hedges in leaves.
 */
export const GROWN_SHRUBS = 3;
export const grownShrubAt = (x: number, z: number): number => 1 + grownStyleAt(x, z) - GROWN_STYLE;

/** A tree model's species and style. */
export const treeSpeciesOf = (shape: number): number => shape % TREE_SPECIES;
export const treeStyleOf = (shape: number): number => Math.floor(shape / TREE_SPECIES);

/** Size of a piece: trees by `treeScale` (G-422), shrubs 0.7 to 1.2, the rest 1. */
export const scaleOf = (kind: StreetPropKind, variant: number): number => {
  if (kind === "tree") return treeScale(variant);
  if (kind === "shrubs") return 0.7 + 0.5 * (((variant >> 4) % 16) / 15);
  return 1;
};

/** Width of a piece as a share of its size: a tree's crown narrowed by walls (`treeSpread`, G-814), else 1. */
export const spreadOf = (kind: StreetPropKind, variant: number): number => (kind === "tree" ? treeSpread(variant) : 1);

/**
 * How far a kind is drawn: `small` things only close by, `medium` ones to the detail distance,
 * `tall` ones (lamps, trees, monuments) also as a simplified far mesh.
 */
export type PropBand = "small" | "medium" | "tall";

const TALL: ReadonlySet<StreetPropKind> = new Set([
  "lamp-pastoral",
  "lamp-wall-lantern",
  "lamp-candelabra",
  "lamp-modern-pole",
  "lamp-road",
  "lamp-park",
  "tree",
  "monument",
  "flagpole",
  "trolley-pole",
]);

const SMALL: ReadonlySet<StreetPropKind> = new Set([
  "clutter",
  "room-detail",
  "bollard",
  "waste-bin",
  "manhole",
  "street-plate",
  "a-frame-sign",
  "cctv",
  "bike-rack",
  "planter",
  "hanging-basket",
  "granite-block",
  "ticket-machine",
  "fountain-jets",
  "street-cabinet",
  "shrubs",
  "floodlight",
  "hydrant",
]);

export const bandOf = (kind: StreetPropKind): PropBand => (TALL.has(kind) ? "tall" : SMALL.has(kind) ? "small" : "medium");

/** Distances (m, camera to cell) per quality: small things, the detailed rest, the far trees and lamps. */
export interface PropLod {
  readonly small: number;
  readonly medium: number;
  readonly far: number;
}

export const PROP_LOD: Readonly<Record<RenderQuality, PropLod>> = {
  high: { small: 80, medium: 170, far: 650 },
  medium: { small: 60, medium: 130, far: 480 },
  low: { small: 40, medium: 80, far: 320 },
};

/** What a cell shows: everything, the detailed rest without small things, the far mesh, nothing. */
export type CellBand = "small" | "medium" | "far" | "off";

const ORDER: readonly CellBand[] = ["small", "medium", "far", "off"];

/** Band of a cell at distance d, holding the current one for `hysteresis` metres past its edge. */
export const cellBand = (d: number, lod: PropLod, current: CellBand, hysteresis = 10): CellBand => {
  const edges = [lod.small, lod.medium, lod.far];
  const pick = (extra: (i: number) => number): CellBand => {
    for (let i = 0; i < edges.length; i++) if (d < edges[i]! + extra(i)) return ORDER[i]!;
    return "off";
  };
  const k = ORDER.indexOf(current);
  return pick((i) => (i >= k ? hysteresis : 0));
};

/** Whether a kind's detailed model shows in a cell of this band. */
export const showsNear = (kind: StreetPropKind, band: CellBand): boolean => {
  if (band === "small") return true;
  if (band === "medium") return bandOf(kind) !== "small";
  return false;
};

/** Side of the blocks (m) that hold the far meshes and halos of four map cells. */
export const PROP_BLOCK = 256;

/** What a block shows: its cells in detail, its far mesh, nothing. */
export type BlockBand = "near" | "far" | "off";

/** Band of a block at distance d, with the same hysteresis as the cells. */
export const blockBand = (d: number, lod: PropLod, current: BlockBand, hysteresis = 10): BlockBand => {
  if (d < lod.medium + (current === "near" ? hysteresis : 0)) return "near";
  if (d < lod.far + (current !== "off" ? hysteresis : 0)) return "far";
  return "off";
};

/**
 * What a cell draws in detail: nothing unless its block is near (the block's far mesh stands in
 * for it), and then at least its tall and medium pieces, so no cell of a near block goes empty.
 */
export const detailBand = (cell: CellBand, block: BlockBand): CellBand => (block !== "near" ? "off" : cell === "small" ? "small" : "medium");
