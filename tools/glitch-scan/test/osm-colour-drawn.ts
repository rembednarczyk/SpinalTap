import type { FacadeFrame } from "../../../packages/engine/src/renderer/mapcity/facade-frame";
import { isLandmarkFrame } from "../../../packages/engine/src/renderer/mapcity/landmarks";
import { SWATCH } from "../../../packages/engine/src/renderer/mapcity/landmarks/kit";
import type { Crown, Tier } from "../../../packages/engine/src/renderer/mapcity/landmarks/recipes";
import type { OsmData } from "../../osm-import/src/osm.ts";
import { type TowerEntry, cityEntries, ownTags } from "./landmark-towers";
import { type Family, deltaE, familyDistance, parseColour, parseMaterial } from "./osm-colours";
import { PLASTERS, copperGreenTags } from "./wall-materials";

/**
 * The map's colours drawn (G-1675): a building or a lifted part whose own tags give its walls' or
 * its roof's colour (`building:colour`, `roof:colour`) or material (`building:material`,
 * `roof:material`), and the renderer draws them otherwise. The colours drawn are the ones the
 * game reads: a facade's plaster and roof colour (`facadeStyle`, the importer's `colour` and
 * `material` for the walls, nothing of the map for the roof), a landmark's tier and its upper zone
 * (`landmarkFrame`, `Tier.upper`) and its crown by kind (the recipe's tiles, sheet metal, stone,
 * the helmets' and spires' copper patina, `landmark-plan.ts`).
 * It takes in the checks before it: brick in a plaster (G-244, `brick-plastered`) and green
 * copper in a plaster (G-272, `green-wall-plastered`), a material's walls in a plaster swatch.
 */

/**
 * The most a colour drawn may lie from the map's (CIEDE2000), from the distance's distribution
 * over the city (28 buildings and parts, 19.12): the colours drawn in their name's shade lie within
 * 23 of it (`lightgrey` in the cathedral's pale plaster 5, `beige` in a church's plaster 16, the
 * copper `green` of a helmet's patina 21, `yellow` in Nowy Ratusz's sand 23); past them, from
 * 25.6, the colours lost (`red` in the dark clay of the kit's tiles 25.6, `grey` and `#808080` in
 * clay 27 and 29, `silver` in patina 30, `green` in sheet metal 35 and in clay 53, `beige` on a
 * dark metal 69). 25 lies in the gap, CIEDE2000's usual bound for a colour named otherwise.
 */
export const LIMIT = 25;

/**
 * The most a colour drawn may lie from its material's nearest shade (`FAMILIES`): the shades span
 * the family, so its colours lie within a few units of one (the kit's brick 0, the facades' brick
 * 3.3, sheet metal 4, copper 4.3, the castle's stone crown under its silver sheet 8.2). Dark grey
 * sheet metal lies 17.4 from the darkest brown tile, which the hue-blind greys keep under `LIMIT`:
 * 12 lies between.
 */
export const FAMILY_LIMIT = 12;

/** What the renderer draws of a building: its walls' colours (the tier's, its upper zone's) and its roof's. */
export interface Drawn {
  readonly walls: readonly string[];
  readonly roof: readonly string[];
}

/** A landmark crown's colours (`landmark-plan.ts`, `crown`): tiles, stone, the recipe's roofing, copper patina. */
const crownColours = (c: Crown, t: Tier): string[] => {
  switch (c.kind) {
    case "flat":
    case "skirt":
      return [SWATCH.tile];
    case "crenel":
      return [SWATCH.stone];
    case "roof":
      return [t.roofing === "metal" ? SWATCH.roofMetal : t.roofing === "patina" ? SWATCH.patina : SWATCH.tile];
    case "spire":
    case "helm":
      return [SWATCH.patina];
  }
};

/** The colours the renderer draws a building's walls and roof in: a landmark's from its recipe, else its facade's. */
export const drawnColours = (f: FacadeFrame): Drawn => {
  if (!isLandmarkFrame(f)) return { walls: [f.style.plaster.toLowerCase()], roof: [f.style.roofColor.toLowerCase()] };
  const { tier, crown } = f.landmark.part;
  return { walls: [f.style.plaster.toLowerCase(), ...(tier.split && tier.upper ? [SWATCH[tier.upper]] : [])], roof: crownColours(crown, tier) };
};

type Tags = Readonly<Record<string, string | undefined>>;

/** The nearest of the colours drawn to the map's and its distance. */
const nearest = (hex: string, drawn: readonly string[]): { hex: string; d: number } =>
  drawn.map((h) => ({ hex: h, d: deltaE(hex, h) })).reduce((a, b) => (b.d < a.d ? b : a));

/** What is off on one surface: the map's colour beyond the limit, its material's family beyond it, a material in a plaster. */
const surfaceFaults = (tags: Tags, colourKey: string, materialKey: string, drawn: readonly string[], plastered: boolean): string[] => {
  const out: string[] = [];
  const colour = parseColour(tags[colourKey]);
  if (colour) {
    const n = nearest(colour, drawn);
    if (n.d > LIMIT) out.push(`${colourKey}=${tags[colourKey]} drawn ${n.hex} (ΔE ${n.d.toFixed(0)})`);
  }
  const material = parseMaterial(tags[materialKey]);
  if (material && material !== "plaster") {
    const d = Math.min(...drawn.map((h) => familyDistance(h, material as Family)));
    if (plastered) out.push(`${materialKey}=${tags[materialKey]} in plaster ${drawn[0]}`);
    else if (d > FAMILY_LIMIT) out.push(`${materialKey}=${tags[materialKey]} drawn ${drawn.join("/")} (ΔE ${d.toFixed(0)} off ${material})`);
  }
  return out;
};

/**
 * Each building whose drawn walls or roof are off the map's colour or material: one finding a
 * surface. Walls of a bare material (brick, stone) or of copper (green walls and roof with no
 * material, G-272) in a plaster of the palettes are off whatever their hue.
 */
export const colourFaults = (entries: readonly TowerEntry[], tagsOf: (id: string) => Tags): { readonly at: string; readonly what: string }[] =>
  entries.flatMap((e) => {
    const tags = tagsOf(e.id);
    const drawn = drawnColours(e.frame);
    const bare = parseMaterial(tags["building:material"]);
    const plaster = PLASTERS.has(drawn.walls[0]!);
    const copper = copperGreenTags(tags) && plaster;
    const walls = surfaceFaults(tags, "building:colour", "building:material", drawn.walls, plaster && bare !== null && bare !== "plaster");
    if (copper) walls.push(`green walls and roof (copper) in plaster ${drawn.walls[0]}`);
    const roof = surfaceFaults(tags, "roof:colour", "roof:material", drawn.roof, false);
    const at = `${e.x.toFixed(0)},${e.z.toFixed(0)}`;
    const name = `${e.id} ${e.frame.b.name ?? ""}`.trim();
    return ([["walls", walls], ["roof", roof]] as const).filter(([, f]) => f.length > 0).map(([s, f]) => ({ at, what: `${name}: ${s} ${f.join(", ")}` }));
  });

const COLOUR_KEYS = ["building:colour", "roof:colour"] as const;
const MATERIAL_KEYS = ["building:material", "roof:material"] as const;

/** Each building with a colour or material tag the scan cannot read (`roof:colour=ciemny`): neither a CSS name nor a hex, nor a known material. */
export const unreadableTags = (entries: readonly TowerEntry[], tagsOf: (id: string) => Tags): { readonly at: string; readonly what: string }[] =>
  entries.flatMap((e) => {
    const tags = tagsOf(e.id);
    const bad = [...COLOUR_KEYS.filter((k) => tags[k] !== undefined && !parseColour(tags[k])), ...MATERIAL_KEYS.filter((k) => tags[k] !== undefined && !parseMaterial(tags[k]))];
    return bad.length ? [{ at: `${e.x.toFixed(0)},${e.z.toFixed(0)}`, what: `${`${e.id} ${e.frame.b.name ?? ""}`.trim()}: ${bad.map((k) => `${k}=${tags[k]}`).join(", ")}` }] : [];
  });

const TAG_KEYS = [...COLOUR_KEYS, ...MATERIAL_KEYS];

/** The city's buildings and lifted parts whose own map element has a colour or a material tag, framed as the map city frames them. */
export const cityColoured = (osm: OsmData): TowerEntry[] => cityEntries((id) => TAG_KEYS.some((k) => ownTags(osm, id)[k] !== undefined), osm);
