/**
 * What the generator writes per chunk; mirrors `packages/sim/src/content/lublin/types.ts`
 * (the importer does not import sim, the sim test checks the generated files against its types).
 * Point lists are flat `[x0, z0, x1, z1, …]` in metres rounded to 0.1.
 */
import { type BarrierOut } from "./barriers.ts";
import { type MarkingOut } from "./markings.ts";
import { type PassageOut } from "./passages.ts";
import { type VenueOut } from "./venues.ts";
import { type WallMaterial } from "./building-wall.ts";
import type { RoofShape } from "../../../packages/core/src/ports/types.ts";
import { type BuildingUse, type GroundSurface, type TerrainGrid } from "../../../packages/core/src/world/city-geo.ts";

export interface BuildingOut {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  /** World y of the building's foot: the lowest NMT point under the outline. */
  readonly y: number;
  /** Counter-clockwise outline relative to (x, z). */
  readonly outline: readonly number[];
  /** Convex counter-clockwise parts of the outline, relative to (x, z); their areas sum to the outline's. */
  readonly parts: readonly (readonly number[])[];
  /** From `y` to the eaves, plinth included. */
  readonly height: number;
  /** A part lifted onto its building (`building:part`, G-049): its walls start this far over `y`. */
  readonly soffit?: number;
  /** Ground difference under the outline: the bottom `plinth` metres are a plinth on a slope. */
  readonly plinth: number;
  readonly levels: number;
  readonly use: BuildingUse;
  readonly roof?: number;
  /** The roof's shape from `roof:shape` (ADR-0064); absent, the renderer picks one. */
  readonly roofShape?: RoofShape;
  /** `roof:orientation=across`: the ridge across the outline's long side. */
  readonly roofAcross?: true;
  readonly name?: string;
  readonly look: number;
  /** A listed house that is no landmark (`historic`/`heritage` on a house, G-066): no superstructure outside the Old Town. */
  readonly heritage?: true;
  /** A house of the register of monuments the map does not tag so (`REGISTER`, G-2253): its walls are kept, and nothing else. */
  readonly listed?: true;
  /** Shops on the ground floor (a 4 m storey). */
  readonly shopfront?: true;
  /** A church with a tower of the map in its outline or by its walls (G-212): the renderer adds none of its own. */
  readonly mappedTower?: true;
  /** A tower of the map standing as a building of its own (`man_made=tower`, `tower:type`, G-232): a tower's facade, not a tenement's. */
  readonly tower?: true;
  /** `building:material` of its own element (G-244): the walls' material where the map has it. */
  readonly material?: WallMaterial;
  /** `building:colour` of its own element as `#rrggbb` (G-244). */
  readonly colour?: string;
  /** Where the height came from: the `height` tag, `building:levels`, the defaults, GUGiK LoD1 (`lod1-heights.ts`), or the walls and roof from GUGiK LoD2 (`lod2-roofs.ts`). */
  readonly source: "height" | "levels" | "default" | "lod1" | "lod2";
  /** Venues in or at it (ADR-0064 stage 4), relative to (x, z), with their 2077 names. */
  readonly venues?: readonly VenueOut[];
}

/**
 * A roof on posts (`building=roof`, G-063): a bus platform's shelter, the market's stall roofs, a
 * well's roof. Drawn as a slab lifted to `soffit` over `y` (a building's outline and look) on
 * steel posts, and walked under: the ground, the furniture and the crowd under it stay.
 */
export interface CanopyOut {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  /** World y of its foot: the lowest NMT point under the outline. */
  readonly y: number;
  /** Counter-clockwise outline relative to (x, z). */
  readonly outline: readonly number[];
  /** Convex counter-clockwise parts of the outline, relative to (x, z). */
  readonly parts: readonly (readonly number[])[];
  /** The underside of the roof over `y`: the clearance over the highest ground under it. */
  readonly soffit: number;
  /** The roof's top over `y`. */
  readonly height: number;
  /** Ground difference under the outline. */
  readonly plinth: number;
  readonly look: number;
  readonly name?: string;
  /** The posts' centres relative to (x, z), each `CANOPY.post` square, from the ground to the soffit. */
  readonly posts: readonly number[];
}

export interface GroundOut {
  readonly surface: GroundSurface;
  /** World points, counter-clockwise, clipped to the chunk. */
  readonly outline: readonly number[];
  /** Laid on a bridge, not on the terrain. */
  readonly bridge?: true;
  /** A zebra's piece the chunk's edge cut from its band: the whole band's ring `[x0, z0, …]`, for its stripes to line up across the chunks (G-958). */
  readonly zebra?: readonly number[];
  /** The bridge's deck axis, `[x0, z0, x1, z1]`: the bridge way's ends, its abutments. */
  readonly deck?: readonly number[];
  /** Laid in a pedestrian street's frontage (`bare-fronts.ts`, G-853): no paving's edge the furniture reads. */
  readonly front?: true;
}

/** A square's or a footway's piece as laid over the others, before the partition cut it (`ChunkOut.walkAreas`). */
export interface WalkAreaOut {
  readonly surface: "square" | "footway";
  readonly outline: readonly number[];
}

export interface StreetOut {
  readonly name: string;
  readonly kind: string;
  readonly line: readonly number[];
  /**
   * How far its carriageway reaches left and right of `line` at each of its points, `[l0, r0, l1, r1…]`
   * (m, to 0.05; 0 off its asphalt): the import's width after fitting and widening, which the
   * traffic's lanes read instead of measuring the asphalt (ADR-0080 decision 4).
   */
  readonly half?: readonly number[];
  /** Driven one way only, the way the line runs. */
  readonly oneway?: true;
  /** A one-way street's lanes as the map tags them (`lanes`), when over one; none tagged is one (OSM's convention, ADR-0105). */
  readonly lanes?: number;
  /** A passage under a building closed to motor vehicles: no lane, not even for deliveries (G-002). */
  readonly noVehicles?: true;
  /** A street the game closes to cars (a deptak of 2077, `CAR_FREE_WAYS`): deliveries only. */
  readonly carFree?: true;
}

/** An unnamed service road's axis (world polyline, clipped to the chunk) and its carriageway's width (m). */
export interface ServiceWayOut {
  readonly line: readonly number[];
  readonly width: number;
}

/**
 * A flight of steps the map tags with `incline=up` or `down` (G-236): its way's whole polyline
 * (world, not clipped to the chunk) from its foot to its top, and its `step_count` when mapped.
 */
export interface FlightOut {
  readonly id: string;
  readonly line: readonly number[];
  readonly steps?: number;
}

/** A straight run of a steps way (G-840, G-2278): its ends and its share of the way's steps, where the map counts them. */
export interface StepRunOut {
  readonly id: string;
  readonly run: readonly number[];
  readonly steps?: number;
}

/**
 * A stretch of a way walked on foot the terrain makes too steep to walk (G-755): its map id with
 * the stretch's number, `<way>/<k>`, and its world polyline from its foot to its top.
 */
export interface SteepWayOut {
  readonly id: string;
  readonly line: readonly number[];
}

/** A footway's or a path's axis mapped on its own (world polyline, clipped to the chunk) and its width (m). */
export interface FootWayOut {
  readonly line: readonly number[];
  readonly width: number;
}

/** A street's axis of two lanes or more a way (world polyline, clipped to the chunk). */
export interface MultiLaneWayOut {
  readonly line: readonly number[];
}

/** A car park mapped as an area: its map id, `parking` kind (`street_side`, `lane`, `surface`…) and world outline. */
export interface CarParkOut {
  readonly id: string;
  readonly kind: string;
  /** Its bays' `orientation` when mapped: `parallel`, `perpendicular` or `diagonal` (G-177). */
  readonly orientation?: string;
  readonly outline: readonly number[];
  /** A surface car park's aisles (`service=parking_aisle`) in it, world polylines: the bays line up along them (T-352). */
  readonly aisles?: readonly (readonly number[])[];
}

export type PoiKind = "shop" | "food" | "bar" | "stop" | "hotel" | "sight" | "culture" | "church" | "service" | "office";

export interface PoiOut {
  readonly x: number;
  readonly z: number;
  readonly kind: PoiKind;
  /** The OSM tag it came from, like `shop=bakery`. */
  readonly tag: string;
  readonly name: string;
}

export interface ChunkOut {
  readonly id: string;
  readonly district: "shinsekai-7" | "kanal" | "targ" | "doki" | "czechowka" | "podwale" | "niecala" | "chopina";
  readonly bounds: { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number };
  readonly terrain: TerrainGrid;
  readonly buildings: readonly BuildingOut[];
  readonly ground: readonly GroundOut[];
  readonly streets: readonly StreetOut[];
  /** Road markings (ADR-0052). */
  readonly markings: readonly MarkingOut[];
  readonly pois: readonly PoiOut[];
  /** Passages through the chunk's buildings (ADR-0048), when it has any. */
  readonly passages?: readonly PassageOut[];
  /** Unnamed service roads (G-140), when it has any. */
  readonly serviceWays?: readonly ServiceWayOut[];
  /** Footways and paths mapped on their own (G-143), when it has any. */
  readonly footWays?: readonly FootWayOut[];
  /** Flights of steps with a mapped `incline` reaching into it (G-236), when it has any. */
  readonly flights?: readonly FlightOut[];
  /** The runs of the steps ways with a `step_count` reaching into it (G-840), when it has any. */
  readonly stepRuns?: readonly StepRunOut[];
  /** Stretches of the ways walked on foot too steep on the terrain reaching into it (G-755), when it has any. */
  readonly steepWays?: readonly SteepWayOut[];
  /** Car parks reaching into it, when it has any. */
  readonly carParks?: readonly CarParkOut[];
  /** Bus stops' posts by it, flat x, z (G-156), when it has any. */
  readonly busStops?: readonly number[];
  /** Streets of two lanes or more a way (G-155), when it has any. */
  readonly multiLaneWays?: readonly MultiLaneWayOut[];
  /** Walls, fences, hedges and their gates (ADR-0077), clipped to it, when it has any. */
  readonly barriers?: readonly BarrierOut[];
  /** Roofs on posts (G-063), when it has any. */
  readonly canopies?: readonly CanopyOut[];
  /**
   * The squares and the footways' bands as laid before the ground became a partition (ADR-0078
   * step 3), the big ones the crowd's loops are drawn round (`walkAreas`), when it has any.
   */
  readonly walkAreas?: readonly WalkAreaOut[];
  /** The named squares whose names stand in it (G-084), when it has any. */
  readonly squares?: readonly SquareOut[];
}

/** A named square (G-084): its name and the point inside it the map hangs the name on. */
export interface SquareOut {
  readonly name: string;
  readonly x: number;
  readonly z: number;
  /** Its `alt_name`, when it has one: a street's label of that name names it too. */
  readonly alt?: string;
}
