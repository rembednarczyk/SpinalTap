import { PLASTER_SWATCHES } from "../../../packages/engine/src/renderer/mapcity/facade-style";
import { SWATCH } from "../../../packages/engine/src/renderer/mapcity/landmarks/kit";
import type { OsmData } from "../../osm-import/src/osm.ts";
import { type TowerEntry, cityEntries, ownTags } from "./landmark-towers";

/**
 * Brick buildings of the map drawn in plaster (G-244): the Gothic keep, the Gothic bastion and the
 * Trinity Chapel are `building:material=brick` in OSM, bare brick in Lublin, and a wall colour
 * from a plaster palette (the facades' by use, the landmark kit's) passes them off as rendered
 * walls. Brama Krakowska's brick comes from its landmark recipe (ADR-0062).
 */

/** The plasters a wall may be drawn in: the facades' palettes by use and the landmark kit's white and beige. */
const PLASTERS: ReadonlySet<string> = new Set([...PLASTER_SWATCHES, SWATCH.plaster, SWATCH.plasterTrim, SWATCH.niche, SWATCH.beige, SWATCH.beigeNiche].map((c) => c.toLowerCase()));

/** Each building whose wall colour is a plaster's; `what` names the wall the map gives. */
export const plasteredWalls = (entries: readonly TowerEntry[], what = "brick"): { readonly at: string; readonly what: string }[] =>
  entries.flatMap((e) => {
    const wall = e.frame.style.plaster.toLowerCase();
    return PLASTERS.has(wall) ? [{ at: `${e.x.toFixed(0)},${e.z.toFixed(0)}`, what: `${e.id} ${e.frame.b.name ?? ""}: ${what} in plaster ${wall}` }] : [];
  });

/** The city's buildings and lifted parts whose own map element is `building:material=brick`, framed as the map city frames them. */
export const cityBricks = (osm: OsmData): TowerEntry[] => cityEntries((id) => ownTags(osm, id)["building:material"] === "brick", osm);

/** CSS names of greens the map's colour tags use; any other green comes as `#rgb` or `#rrggbb`. */
const GREEN_NAMES: ReadonlySet<string> = new Set(["green", "darkgreen", "lightgreen", "seagreen", "olive", "olivedrab", "forestgreen", "mediumseagreen"]);

/** A colour tag the eye reads as green: a green's name, or a hex whose green channel leads both others. */
export const greenTag = (v: string | undefined): boolean => {
  const s = v?.trim().toLowerCase().replace(/[\s_-]/g, "") ?? "";
  if (GREEN_NAMES.has(s)) return true;
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(s);
  if (!m) return false;
  const hex = m[1]!.length === 3 ? [...m[1]!].map((c) => c + c).join("") : m[1]!;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
  return g > r + 24 && g > b;
};

/**
 * Green tops of towers in plaster (G-272): a building or a part green in OSM, walls and roof
 * (`building:colour` and `roof:colour`) with no `building:material`, is sheet copper gone green,
 * the helm of Wieża Trynitarska and the top of the town hall's tower, not a mint plaster.
 */
export const cityCopperGreens = (osm: OsmData): TowerEntry[] => cityEntries((id) => copperGreenTags(ownTags(osm, id)), osm);

/** The tags of sheet copper gone green: walls and roof green, no material named. */
export const copperGreenTags = (t: Readonly<Record<string, string | undefined>>): boolean =>
  !t["building:material"] && greenTag(t["building:colour"]) && greenTag(t["roof:colour"]);
