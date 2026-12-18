/**
 * The heights of the city's trees (G-422, T-195; audit of ADR-0077 14.11, gap 4), metres from the
 * ground to the crown's top, by one rule for every tree rather than a table of some: OSM `height`
 * where the node has one (the oaks of Plac Litewski, pomniki przyrody); else, for the furniture's
 * trees (`furnitureTreeVariant`), the height of GUGiK's 3D tree within `MATCH_REACH` of it (decision of
 * 18.12: GUGiK sizes the trees the game stands, it adds and takes none) where the surface model
 * bears it out (`GUGIK_BY_NMPT`, G-1487); else the highest NMPT less
 * NMT within `CROWN_REACH` of the tree (`data/gugik/nmpt`, `pnpm gugik:nmpt`), leaving out the cells
 * within `OFF_ROOF` of a building's outline (eaves and facades, not crowns), clamped to
 * `TREE_RANGE`; else none, and the tree keeps the random size of its seed. A reading over
 * `NOT_A_CROWN` is a roof or a tower the outlines miss: none. Where the surface model shows no crown
 * (under 3 m: a young tree or one planted since) the tree takes the smallest size of `TREE_SCALE`.
 * The drawn crown's reach grows with the height: the model is scaled as a whole (`TREE_CROWN`),
 * and narrowed where the walls leave it no room (`treeVariant`, G-814), or a bridge's deck hanging
 * over the tree's foot lower than its top (G-070: the lime under Zamkowa's viaduct grew through it).
 */
import {
  TREE_CROWN,
  TREE_SPREADS,
  measuredTreeVariant,
  narrowTreeVariant,
  plainTreeVariant,
  treeHeight,
  treeScale,
  treeSpecies,
  treeSpread,
  withTreeSpecies,
} from "../../../packages/core/src/world/trees.ts";
import { type Chm, highestAround, loadChms } from "../../gugik/src/nmpt.ts";
import type { GugikTrees } from "../../gugik/src/trees.ts";
import type { Lanterns } from "./tree-lanterns.ts";
import { treeSpeciesOf } from "./tree-species.ts";

export type { GugikTrees };
import type { FurniturePoint } from "./furniture.ts";
import type { Pt } from "./geometry.ts";
import type { Tags } from "./osm.ts";
import type { Site } from "./props-site.ts";

/** How far from a tree's node its crown is looked for in the surface model (m): a street tree's crown. */
export const CROWN_REACH = 3;
/** Cells of the surface model this near a building's outline are its roof or wall (m). */
export const OFF_ROOF = 2;
/** The heights a measured tree is clamped to (m). */
export const TREE_RANGE = { min: 3, max: 30 } as const;
/** A reading over this is no tree's crown (m). */
export const NOT_A_CROWN = 35;

/**
 * GUGiK's tree sizes the game's only where the surface model reads a crown within `CROWN_REACH` of at
 * least this share of its height (G-1487): a GUGiK tree far over the crown the model sees there (18.1 m
 * over 9.4 m on Stare Miasto, grass on the orthophoto) is a tree of another year's scan, felled or cut
 * back, or a trunk placed off its crown, and the model's reading is the nearer truth.
 */
export const GUGIK_BY_NMPT = 0.6;

/** Where a tree's height comes from. */
export type TreeHeightFrom = "osm" | "gugik" | "nmpt";

export interface TreeHeight {
  readonly height: number;
  readonly from: TreeHeightFrom;
}

/** OSM `height` of a tree in metres (`20`, `20 m`, `20,5`); null without one or with one no tree has. */
export const osmTreeHeight = (tags: Tags | undefined): number | null => {
  const m = /^\s*(\d+(?:[.,]\d+)?)\s*(?:m)?\s*$/.exec(tags?.height ?? "");
  if (!m) return null;
  const h = Number(m[1]!.replace(",", "."));
  return h > 0 && h <= NOT_A_CROWN ? h : null;
};

/** Directions a cell is tried off the roofs in, at the buffer and at half of it. */
const ROOF_TRIES: readonly Pt[] = Array.from({ length: 8 }, (_, i) => ({ x: Math.cos((i * Math.PI) / 4), z: Math.sin((i * Math.PI) / 4) }));

/** Whether p lies in a building's outline or within `reach` of it, on the eight ways at `reach` and half of it. */
export const byRoof = (site: Site, p: Pt, reach: number): boolean =>
  site.buildingNear(p, reach) && (site.inBuilding(p) || ROOF_TRIES.some((d) => [reach, reach / 2].some((r) => site.inBuilding({ x: p.x + d.x * r, z: p.z + d.z * r }))));

let city: Chm[] | null = null;
/** The committed extracts of every district, read once. */
const cityChms = (): Chm[] => (city ??= loadChms());

const inRange = (h: number): number => Math.round(Math.min(TREE_RANGE.max, Math.max(TREE_RANGE.min, h)) * 10) / 10;

/**
 * Whether the surface model within `CROWN_REACH` of p reads at least `GUGIK_BY_NMPT` of a GUGiK tree
 * `height` tall, or has no data there. Roofs are not left out: this only refuses a tree the model
 * clearly lacks, and a trunk by a wall keeps its crown cells over the eaves (5 trees of Krakowskie).
 */
const borneOut = (chms: readonly Chm[], p: Pt, height: number): boolean => {
  const seen = highestAround(chms, p, CROWN_REACH, () => false);
  return seen === null || seen >= GUGIK_BY_NMPT * height;
};

/**
 * The height of the tree at p with OSM `tags`, and where it comes from; null: no source has one.
 * With `trees`, GUGiK's tree nearest p within `MATCH_REACH` sizes it where OSM does not and the
 * surface model bears it out (`GUGIK_BY_NMPT`).
 */
export const measureTree = (site: Site, p: Pt, tags: Tags | undefined, chms: readonly Chm[] = cityChms(), offRoof = OFF_ROOF, trees?: GugikTrees): TreeHeight | null => {
  const osm = osmTreeHeight(tags);
  if (osm !== null) return { height: osm, from: "osm" };
  const twin = trees?.nearest(p);
  if (twin && borneOut(chms, p, twin.height)) return { height: inRange(twin.height), from: "gugik" };
  const top = highestAround(chms, p, CROWN_REACH, (q) => byRoof(site, q, offRoof));
  if (top === null || top > NOT_A_CROWN) return null;
  return { height: inRange(top), from: "nmpt" };
};

/** `tags` with the OSM `height` of the extract's trees (`furniture.json`, its detail) where they have none. */
export const withTreeHeights = (tags: ReadonlyMap<string, Tags>, points: readonly FurniturePoint[]): ReadonlyMap<string, Tags> => {
  const out = new Map(tags);
  for (const f of points) if (f.tag === "natural=tree" && f.detail && out.get(f.id)?.height === undefined) out.set(f.id, { ...out.get(f.id), height: f.detail });
  return out;
};

/** Directions the crown's reach is tried in, at its full reach and at half of it. */
const AROUND = 16;

/** How deep a bridge's deck hangs under its walk (m): the sim's `DECK_DEPTH` (its own module reads `@seki/core`, which the import's node does not resolve; a test keeps the two equal). */
export const DECK_UNDERSIDE = 0.9;

/** Whether a bridge's deck over q hangs with its underside between the tree's foot and its top there (G-070). */
const deckInCrown = (site: Site, q: Pt, foot: number, top: number): boolean => {
  const d = site.deckHeightAt(q);
  return d !== null && d - DECK_UNDERSIDE > foot && d - DECK_UNDERSIDE < top;
};

/** Whether a crown reaching `r` from the trunk at p, `height` tall, stays off every building's outline and every bridge's deck over it. */
const clearOfWalls = (site: Site, p: Pt, r: number, height: number): boolean => {
  const walls = site.buildingNear(p, r);
  const decks = site.deckNear(p, r);
  if (!walls && !decks) return true;
  const foot = site.heightAt(p);
  for (let i = 0; i < AROUND; i++) {
    const a = (2 * Math.PI * i) / AROUND;
    for (const d of [r, r / 2]) {
      const q = { x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d };
      if ((walls && site.inBuilding(q)) || (decks && deckInCrown(site, q, foot, foot + height))) return false;
    }
  }
  return true;
};

/** How far the drawn crown of `variant` reaches from its trunk, narrowed or not (m). */
const drawnReach = (variant: number): number => TREE_CROWN[treeSpecies(variant)]! * treeScale(variant) * treeSpread(variant);

/** Whether the drawn crown of `variant` at p stays off every building's outline and every bridge's deck over it. */
export const crownClear = (site: Site, p: Pt, variant: number): boolean => clearOfWalls(site, p, drawnReach(variant), treeHeight(variant));

/**
 * A tree's variant from its seed: of `species` where OSM names it (`tree-species.ts`, G-423), else
 * the seed's, grown to its measured `height` where it has one (`measureTree`). A crown that would
 * reach into a wall (the renderer's crown would hang through the facade) keeps the height and
 * narrows to the widest of `TREE_SPREADS` clear of it (G-814: a tree by a facade grows up, not
 * out, and the seed's size was no closer to the real one); one whose trunk stands so near the wall
 * that even the narrowest crown reaches it takes the narrowest.
 */
export const treeVariant = (site: Site, p: Pt, seed: number, species: number | undefined, height: number | null): number => {
  const plain = species === undefined ? plainTreeVariant(seed) : withTreeSpecies(plainTreeVariant(seed), species);
  if (height === null) return plain;
  const v = measuredTreeVariant(seed, height, treeSpecies(plain));
  if (crownClear(site, p, v)) return v;
  const narrow = TREE_SPREADS.map((w) => narrowTreeVariant(v, w)!);
  return narrow.find((n) => crownClear(site, p, n)) ?? narrow[narrow.length - 1]!;
};

/** What sizes the trees of the last placement (`props-crowns.ts`): GUGiK's trees, and the lamps' lanterns their crowns keep off. */
export interface TreeSizing {
  readonly trees: GugikTrees;
  readonly lanterns: Lanterns;
}

/**
 * The variant of a tree of the furniture (`props-gen`) from its seed and OSM `tags`: its species
 * (`tree-species.ts`), its height measured over the city's extracts (`measureTree`), with GUGiK's
 * trees in the last placement only (`props-crowns.ts`: the crowns' rule reads the trees as the
 * surface model sizes them, so GUGiK neither adds a tree nor takes one). A GUGiK height that would
 * hang the drawn crown over a lamp's lantern is not taken (G-267): the lamps stood by the crowns the
 * surface model sized, and a crown a metre taller or wider buried three lights of Krakowskie and
 * Podzamcze in its leaves; the tree keeps the surface model's size, but only where that size takes
 * the lantern out of the crown in the scan's measure (T-405): a tree it leaves the light buried in,
 * or one whose light the scan does not find, keeps GUGiK's height.
 */
export const furnitureTreeVariant = (site: Site, p: Pt, seed: number, tags: Tags | undefined, sizing?: TreeSizing): number => {
  const species = treeSpeciesOf(tags);
  const measured = measureTree(site, p, tags, cityChms(), OFF_ROOF, sizing?.trees);
  const v = treeVariant(site, p, seed, species, measured?.height ?? null);
  const foot = site.heightAt(p);
  if (measured?.from !== "gugik" || !sizing?.lanterns.inCrown(p, foot, v)) return v;
  const surface = treeVariant(site, p, seed, species, measureTree(site, p, tags)?.height ?? null);
  return sizing.lanterns.inCrown(p, foot, surface) ? v : surface;
};
