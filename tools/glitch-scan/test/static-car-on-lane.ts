import { VEHICLE_SIZE, type VehicleModel } from "../../../packages/core/src";
import { POLICE_CAR_PLACE } from "../../../packages/sim/src/world/vehicle/police-car";
import { ADDED_AREAS, correctedLine } from "../../osm-import/src/corrections.ts";
import { withoutReplaced } from "../../osm-import/src/corrections-alchemia.ts";
import { isCarFree } from "../../osm-import/src/corrections-car-free.ts";
import { type Area, type Line, extractFeatures } from "../../osm-import/src/features.ts";
import { type Pt, pointInRing } from "../../osm-import/src/geometry.ts";
import { groundCarPark } from "../../osm-import/src/kerbside.ts";
import { oneway } from "../../osm-import/src/markings.ts";
import { type OsmData, type Tags } from "../../osm-import/src/osm.ts";
import { roadWidth } from "../../osm-import/src/street-section.ts";
import { type BdotWay, bdotWays } from "../../osm-import/src/streets/bdot-ways.ts";
import { type SidewalkIndex, sidewalkIndex } from "../../osm-import/src/sidewalk-index.ts";
import { graphDistricts } from "../../osm-import/src/streets/graph-bands.ts";

/**
 * `static-car-on-lane` (G-1143, the curator's k1440): a car with physics that the game's content stands
 * somewhere for good (Tessen's empty patrol car, ADR-0116 §6) whose footprint reaches onto a lane of a
 * road for cars of OSM, a nameless one too: the traffic does not drive round cars with physics, so it
 * blocks the lane for good (#1440's first place, the middle of the one lane of the link w40052407).
 * The lane is the way's axis ± `lanes` × 3.25 m / 2, or BDOT10k's carriageway (its width about its
 * measured offset, `bdotWays`) where it measures the way, or the importer's width by type
 * (`roadWidth`) where neither says. A car with its whole footprint in a car park of the map, a car
 * park's aisle and the kerb strip of a street with parking mapped (`parking:*`: there the band is the
 * travel lanes only) are not lanes.
 *
 * The pattern: a test of an oriented box (OBB) against the buffer of a polyline. The buffer is taken
 * as GIS draws it with flat caps and round joins (JTS `BufferOp`, `CAP_FLAT`, `JOIN_ROUND`): one
 * rectangle a segment, a disc at each inner vertex. A rectangle against the car's box is the
 * separating axis theorem for two OBBs (Gottschalk, Lin, Manocha, "OBBTree", 1996; Ericson, "Real-Time
 * Collision Detection", §4.4); a disc against it is the point's distance to the box. The car's box is
 * shrunk by `TOUCH` first, so a car whose side only touches the lane's edge stays out. Unlike a raster
 * of the game's ground, it reads the map's data only, so a road the game lays no lane on (T-047) counts.
 */

type Finding = { readonly at: string; readonly what: string };

/** A car with physics the content stands in the world for good. */
export interface StaticCar {
  readonly id: string;
  readonly model: VehicleModel;
  readonly x: number;
  readonly z: number;
  /** Its heading, its nose towards (sin yaw, cos yaw) as the game's cars. */
  readonly yaw: number;
}

/**
 * The cars with physics that the game's content stands for good. A new one (a car of a quest, a
 * wreck with physics) goes on this list, or the scan does not see it.
 */
export const CONTENT_CARS: readonly StaticCar[] = [{ id: "police-car", model: "tessen-hover", ...POLICE_CAR_PLACE }];

/** A lane's width (m), as the importer's `lanes × 3.25`. */
export const LANE = 3.25;
/** How far into the lane (m) a car's side must reach to count: a mirror or a wheel arch over its edge does not. */
export const TOUCH = 0.1;
/** The widest half of a carriageway the scan looks for round a car (m): Al. Solidarności's two lanes and more. */
const REACH = 20;

const CAR_HIGHWAYS: ReadonlySet<string> = new Set([
  "motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link", "secondary", "secondary_link",
  "tertiary", "tertiary_link", "unclassified", "residential", "living_street", "service", "road", "busway",
]);
/** `parking:<side>` values that put no car on the street: none, or in a car park of its own. */
const NO_STREET_PARKING: ReadonlySet<string> = new Set(["no", "none", "separate", "no_parking", "no_stopping", "fire_lane"]);

const isOpen = (v: string | undefined): boolean => v === undefined || v === "no";

/** Cars may use the way: the most specific of `motorcar`, `motor_vehicle`, `vehicle`, `access` is not `no`. */
const carsAllowed = (t: Tags): boolean => (t.motorcar ?? t.motor_vehicle ?? t.vehicle ?? t.access) !== "no";

/** A road for cars under the sky, a nameless one too; not a car park's aisle, not an area. */
export const isCarWay = (t: Tags): boolean =>
  CAR_HIGHWAYS.has(t.highway ?? "") && t.service !== "parking_aisle" && t.area !== "yes" && isOpen(t.tunnel) && isOpen(t.covered) && carsAllowed(t);

/** The map puts parked cars on the street on some side (`parking:left|right|both`, the older `parking:lane:*` too). */
export const hasStreetParking = (t: Tags): boolean =>
  ["left", "right", "both"].some((s) => [t[`parking:${s}`], t[`parking:lane:${s}`]].some((v) => v !== undefined && !NO_STREET_PARKING.has(v)));

/** The band of a way's lanes: `half` m each side of its axis moved `offset` m to the left, and where its width comes from. */
export interface LaneBand {
  readonly half: number;
  readonly offset: number;
  readonly from: "travel" | "bdot" | "lanes" | "width";
}

/** The band a car must keep off on a way, BDOT10k's measure of it, if any, given. */
export const laneBand = (t: Tags, bdot?: BdotWay): LaneBand => {
  const lanes = Number(t.lanes) > 0 ? Number(t.lanes) : null;
  const offset = bdot?.offset ?? 0;
  if (hasStreetParking(t)) {
    const travel = ((lanes ?? (oneway(t) ? 1 : 2)) * LANE) / 2;
    return { half: bdot ? Math.min(travel, bdot.width / 2) : travel, offset, from: "travel" };
  }
  if (bdot) return { half: bdot.width / 2, offset, from: "bdot" };
  if (lanes !== null) return { half: (lanes * LANE) / 2, offset: 0, from: "lanes" };
  return { half: roadWidth(t) / 2, offset: 0, from: "width" };
};

/** An oriented box: its middle, its unit long axis `u`, its half length along it and half width across. */
export interface Box {
  readonly c: Pt;
  readonly u: Pt;
  readonly hl: number;
  readonly hw: number;
}

const carBox = (car: StaticCar, shrink: number): Box => {
  const size = VEHICLE_SIZE[car.model];
  return { c: { x: car.x, z: car.z }, u: { x: Math.sin(car.yaw), z: Math.cos(car.yaw) }, hl: size.length / 2 - shrink, hw: size.width / 2 - shrink };
};

const corners = (b: Box): Pt[] =>
  [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([s, t]) => ({ x: b.c.x + b.u.x * b.hl * s! + b.u.z * b.hw * t!, z: b.c.z + b.u.z * b.hl * s! - b.u.x * b.hw * t! }));

/** The box's reach along a unit axis. */
const radius = (b: Box, a: Pt): number => b.hl * Math.abs(b.u.x * a.x + b.u.z * a.z) + b.hw * Math.abs(b.u.z * a.x - b.u.x * a.z);

/** Two oriented boxes overlap: no axis of either separates them (SAT). */
export const boxesOverlap = (p: Box, q: Box): boolean => {
  const d = { x: q.c.x - p.c.x, z: q.c.z - p.c.z };
  return [p.u, { x: p.u.z, z: -p.u.x }, q.u, { x: q.u.z, z: -q.u.x }].every((a) => Math.abs(d.x * a.x + d.z * a.z) <= radius(p, a) + radius(q, a));
};

/** A disc reaches into the box: its middle within `r` of the box. */
const discInBox = (b: Box, p: Pt, r: number): boolean => {
  const [dx, dz] = [p.x - b.c.x, p.z - b.c.z];
  const along = dx * b.u.x + dz * b.u.z;
  const across = dx * b.u.z - dz * b.u.x;
  return Math.hypot(along - Math.max(-b.hl, Math.min(b.hl, along)), across - Math.max(-b.hw, Math.min(b.hw, across))) <= r;
};

/**
 * Does the box reach into the band about the line: a rectangle each segment, flat at the line's two
 * ends, and a disc at each inner vertex (round joins)? `offset` moves the band to the left of the
 * line's direction (on the normal (-dz, dx), as `offsetLine`), each segment by its own normal.
 */
export const boxInBand = (box: Box, line: readonly Pt[], band: Pick<LaneBand, "half" | "offset">): boolean => {
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len < 1e-6) continue;
    const u = { x: (b.x - a.x) / len, z: (b.z - a.z) / len };
    const [ox, oz] = [-u.z * band.offset, u.x * band.offset];
    const c = { x: (a.x + b.x) / 2 + ox, z: (a.z + b.z) / 2 + oz };
    if (boxesOverlap(box, { c, u, hl: len / 2, hw: band.half })) return true;
    if (i > 0 && discInBox(box, { x: a.x + ox, z: a.z + oz }, band.half)) return true;
    if (i + 2 < line.length && discInBox(box, { x: b.x + ox, z: b.z + oz }, band.half)) return true;
  }
  return false;
};

/** A segment of the line comes within `reach` of the box's bounds (by the segments' bounds, a cheap first cut). */
const nearBox = (l: Line, box: Box, reach: number): boolean => {
  const r = Math.hypot(box.hl, box.hw) + reach;
  return l.line.slice(1).some((b, i) => {
    const a = l.line[i]!;
    return Math.max(a.x, b.x) >= box.c.x - r && Math.min(a.x, b.x) <= box.c.x + r && Math.max(a.z, b.z) >= box.c.z - r && Math.min(a.z, b.z) <= box.c.z + r;
  });
};

/** What the check reads of the map. */
export interface LaneWorld {
  /** The map's lines, tags as the import corrects them. */
  readonly lines: readonly Line[];
  /** The map's areas: the car parks among them. */
  readonly areas: readonly Area[];
  /** BDOT10k's measure of the given ways, by id (`bdotWays`). */
  readonly bdot: (ways: readonly Line[]) => ReadonlyMap<string, BdotWay>;
  /** Ways the game closes to cars (`isCarFree`): a deptak, not a lane. */
  readonly carFree: (id: string) => boolean;
}

/** The content's cars on a lane of a road for cars, each with the ways it stands on, as findings. */
export const staticCarsOnLane = (cars: readonly StaticCar[], world: LaneWorld): Finding[] => {
  const parks = world.areas.filter((a) => groundCarPark(a.tags));
  return cars.flatMap((car) => {
    const whole = carBox(car, 0);
    if (parks.some((p) => corners(whole).every((q) => pointInRing(q, p.ring)))) return [];
    const box = carBox(car, TOUCH);
    const near = world.lines.filter((l) => isCarWay(l.tags) && !world.carFree(l.id) && nearBox(l, box, REACH));
    const bdot = world.bdot(near);
    const on = near.flatMap((l) => {
      const band = laneBand(l.tags, bdot.get(l.id));
      return boxInBand(box, l.line, band) ? [`${l.id} (highway=${l.tags.highway}, ±${band.half.toFixed(2)} m by ${band.from})`] : [];
    });
    return on.length === 0 ? [] : [{ at: `${car.x.toFixed(1)},${car.z.toFixed(1)}`, what: `${car.id} on ${on.sort().join(", ")}` }];
  });
};

/**
 * The map as the import reads it (`generateMap`): the ways a set piece replaces left out, the tags
 * corrected, the curator's added areas with the map's, BDOT10k's measure by the map's own tags.
 */
export const cityLaneWorld = (osm: OsmData): LaneWorld => {
  const features = withoutReplaced(extractFeatures(osm));
  const mapped = new Map(features.lines.map((l) => [l.id, l.tags]));
  const lines = features.lines.map((l) => correctedLine(l));
  // The kerbs end short of the map's sidewalks as the import's (G-1350): all of them, not the ways by a car alone.
  let sidewalks: SidewalkIndex | undefined;
  return {
    lines,
    areas: [...features.areas, ...ADDED_AREAS.map((a) => ({ id: a.id, osmId: 0, tags: a.tags, ring: a.ring, holes: 0 }))],
    bdot: (ways) => bdotWays(ways, graphDistricts(), mapped, (sidewalks ??= sidewalkIndex(lines))),
    carFree: isCarFree,
  };
};
