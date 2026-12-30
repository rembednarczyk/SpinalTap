/** Buildings of a chunk: outline, convex parts, foot on the terrain, massing from tags. */
import { type BuildingUse, terrainHeightAt, type TerrainGrid } from "../../../packages/core/src/world/city-geo.ts";
import { type Lifted, partTier, stackParts } from "./building-parts.ts";
import { landmarkName, lookOf, massing, buildingUse } from "./building-tags.ts";
import { isTowerTags } from "./building-towers.ts";
import { wallOf } from "./building-wall.ts";
import { convexParts, isConvex } from "./convex.ts";
import { type HeightSource } from "./dtm.ts";
import { type Area } from "./features.ts";
import { type Pt, ccw, centroid, openRing, pointInRing, r1, removeCollinear, ringBounds, selfIntersects, signedArea, simplifyRing } from "./geometry.ts";
import { addressOf } from "./labels.ts";
import { type BuildingOut } from "./model.ts";
import { REGISTER } from "./register.ts";

export const SIMPLIFY_TOLERANCE = 0.3;
const MIN_AREA = 6;

/** Outline relative to its rounded centroid, rounded to 0.1 m, simplified, counter-clockwise; null if degenerate. */
export const prepareOutline = (ring: readonly Pt[], tolerance = SIMPLIFY_TOLERANCE): { center: Pt; outline: Pt[] } | null => {
  const base = ccw(openRing(ring));
  if (base.length < 3) return null;
  const c = centroid(base);
  const center = { x: r1(c.x), z: r1(c.z) };
  const attempt = (pts: readonly Pt[]): Pt[] | null => {
    const rel = removeCollinear(openRing(pts.map((p) => ({ x: r1(p.x - center.x), z: r1(p.z - center.z) }))), 0.02);
    if (rel.length < 3 || selfIntersects(rel) || signedArea(rel) < MIN_AREA) return null;
    return rel;
  };
  const outline = attempt(simplifyRing(base, tolerance)) ?? attempt(base);
  return outline ? { center, outline } : null;
};

const flat = (pts: readonly Pt[]): number[] => pts.flatMap((p) => [p.x, p.z]);

/** Lowest and highest terrain (m a.s.l.) under an outline: 1 m samples inside it and its corners. */
export const groundUnder = (src: HeightSource, center: Pt, outline: readonly Pt[]): { min: number; max: number } => {
  const world = outline.map((p) => ({ x: p.x + center.x, z: p.z + center.z }));
  const b = ringBounds(world);
  let min = Infinity;
  let max = -Infinity;
  const take = (p: Pt) => {
    const h = src(p);
    if (!Number.isFinite(h)) return;
    min = Math.min(min, h);
    max = Math.max(max, h);
  };
  world.forEach(take);
  for (let x = Math.ceil(b.minX); x <= b.maxX; x++) for (let z = Math.ceil(b.minZ); z <= b.maxZ; z++) if (pointInRing({ x, z }, world)) take({ x, z });
  return { min, max };
};

export interface BuildingContext {
  readonly src: HeightSource;
  readonly grid: TerrainGrid;
  readonly altitude: number;
  readonly range: readonly [number, number];
  /** Shops, cafés and the like: a building with one inside has a shop floor. */
  readonly shopPoints: readonly Pt[];
  /**
   * Named hotels, sights and theatres mapped as points: an unnamed building around one takes its
   * name, unless both have street addresses and they differ (a point a few metres off its own
   * building, G-051).
   */
  readonly namedPoints: readonly { readonly at: Pt; readonly name: string; readonly addr?: string }[];
  /**
   * Theatres, libraries, courts and town halls mapped as points (G-097): a plain building
   * (`building=yes`, `public`, …) taken for flats around one at its address is that public building.
   */
  readonly civicPoints?: readonly { readonly at: Pt; readonly name: string; readonly amenity: string; readonly addr?: string }[];
  /** Small buildings standing on their own (`smallAlone`, G-127): one storey when the map gives no height. */
  readonly alone?: ReadonlySet<string>;
  /** Buildings with a tower of the map in their tags, in their outline or by their walls (`buildingsWithTowers`, G-212). */
  readonly towered?: ReadonlySet<string>;
}

/** A building and the parts of it lifted onto it (`building:part`, G-049). */
export type BuildingResult = { readonly ok: BuildingOut; readonly lifted: readonly BuildingOut[] } | { readonly skipped: string };

/** An outline as the game's footprint: centred, simplified and split into convex parts for the prisms. */
export const footprint = (ring: readonly Pt[]): { center: Pt; outline: Pt[]; parts: Pt[][] } | string => {
  const prepared = prepareOutline(ring);
  if (!prepared) return "degenerate outline";
  const parts = convexParts(prepared.outline);
  if (!parts || parts.some((p) => !isConvex(p))) return "no convex decomposition";
  const area = signedArea(prepared.outline);
  const partsArea = parts.reduce((s, p) => s + signedArea(p), 0);
  if (Math.abs(partsArea - area) > 1e-6 * Math.max(1, area)) return "parts do not cover the outline";
  return { ...prepared, parts };
};

/** A part lifted onto its building: the building's foot and plinth, its own footprint, walls from `soffit` to its eaves. */
const liftedPart = (l: Lifted, of: BuildingOut): BuildingOut[] => {
  const f = footprint(l.tier.area.ring);
  if (typeof f === "string") return [];
  const t = l.tier;
  const out: BuildingOut = {
    id: t.area.id,
    x: f.center.x,
    z: f.center.z,
    y: of.y,
    outline: flat(f.outline),
    parts: f.parts.map(flat),
    height: r1(t.eaves + of.plinth),
    soffit: r1(l.soffit + of.plinth),
    plinth: of.plinth,
    levels: t.levels,
    use: of.use,
    ...(t.roof > 0 ? { roof: r1(t.roof) } : {}),
    ...(t.shape ? { roofShape: t.shape } : {}),
    ...(t.across ? { roofAcross: true as const } : {}),
    look: lookOf(t.area.id),
    ...wallOf(t.area.tags),
    source: t.source,
  };
  return [out];
};

/** A point's address fits a building's: either has none, or both are the same street and number. */
const sameAddress = (addr: string | undefined, tags: Area["tags"]): boolean => {
  const own = addressOf(tags);
  return addr === undefined || own === undefined || addr === own;
};

/** What marks a house that is no landmark by its use as a listed one: the map's tag, or where it has none the register of monuments (G-2253). */
const listing = (a: Area, use: BuildingUse): Pick<BuildingOut, "heritage" | "listed"> => {
  if (use === "historic" || use === "church" || use === "civic") return {};
  if (a.tags.historic !== undefined || a.tags.heritage !== undefined) return { heritage: true };
  return REGISTER.has(a.id) ? { listed: true } : {};
};

const PLAIN = new Set(["yes", "public", "government", "civic"]);

/** A public point in a plain outline its own tags make a house, at its address (G-097). */
const civicPointIn = (a: Area, world: readonly Pt[], ctx: BuildingContext) =>
  buildingUse(a.tags) === "residential" && PLAIN.has(a.tags.building ?? "yes") ? ctx.civicPoints?.find((p) => pointInRing(p.at, world) && sameAddress(p.addr, a.tags)) : undefined;

/**
 * A building of the map. `cut` is its outline cut at the map's edge (G-556): the footprint, foot
 * and walls stand on it, while its height, roof, use, shops and name are the whole building's.
 */
export const makeBuilding = (a: Area, ctx: BuildingContext, ownParts: readonly Area[] = [], cut?: readonly Pt[]): BuildingResult => {
  const f = footprint(cut ?? a.ring);
  if (typeof f === "string") return { skipped: f };
  const { center, outline, parts } = f;
  const drawn = outline.map((p) => ({ x: p.x + center.x, z: p.z + center.z }));
  const world = cut ? ccw(openRing(a.ring)) : drawn;
  const area = cut ? signedArea(world) : signedArea(outline);
  const ground = groundUnder(ctx.src, center, outline);
  const gridMin = Math.min(...drawn.map((p) => terrainHeightAt(ctx.grid, p.x, p.z)), terrainHeightAt(ctx.grid, center.x, center.z));
  // Rounded down, so the foot never floats above the terrain grid.
  const y = Math.floor(Math.min(ground.min - ctx.altitude, gridMin) * 10 + 1e-9) / 10 + 0;
  const plinth = r1(Math.max(ground.max - ctx.altitude - y, 0));
  const look = lookOf(a.id);
  const civic = civicPointIn(a, world, ctx);
  // The point's amenity stands for the building's own, so its use, default storeys and name follow.
  const tags = civic ? { ...a.tags, amenity: civic.amenity } : a.tags;
  const use = buildingUse(tags);
  const shops = use !== "commercial" && ctx.shopPoints.some((p) => pointInRing(p, world));
  const tower = isTowerTags(a.tags);
  // A tower the map gives no roof (St Nicholas's belfry, G-232) has a tented one, within its height;
  // one with parts standing on it (the Trinity Tower's helmet) is crowned by them.
  const roofless = a.tags["roof:shape"] === undefined && a.tags["roof:height"] === undefined && a.tags["roof:levels"] === undefined;
  const own = massing(tower && roofless && ownParts.length === 0 ? { ...tags, "roof:shape": "pyramidal" } : tags, { area, shops: shops || use === "commercial", range: ctx.range, look, alone: ctx.alone?.has(a.id) ?? false });
  const { base: m, lifted } = stackParts(world, own, ownParts.flatMap((p) => partTier(p, use) ?? []));
  const name = landmarkName(tags, use) ?? (a.tags.name ? undefined : (ctx.namedPoints.find((p) => pointInRing(p.at, world) && sameAddress(p.addr, a.tags))?.name ?? civic?.name));
  const ok: BuildingOut = {
    id: a.id,
    x: center.x,
    z: center.z,
    y,
    outline: flat(outline),
    parts: parts.map(flat),
    height: r1(m.walls + plinth),
    plinth,
    levels: m.levels,
    use,
    ...(m.roof > 0 ? { roof: r1(m.roof) } : {}),
    ...(m.shape ? { roofShape: m.shape } : {}),
    ...(m.across ? { roofAcross: true as const } : {}),
    ...(name ? { name } : {}),
    look,
    ...listing(a, use),
    ...(shops ? { shopfront: true as const } : {}),
    ...(use === "church" && ctx.towered?.has(a.id) ? { mappedTower: true as const } : {}),
    ...(tower ? { tower: true as const } : {}),
    ...wallOf(a.tags),
    source: m.source,
  };
  return { ok, lifted: lifted.flatMap((l) => liftedPart(l, ok)) };
};
