/** Street names for the minimap and texts, and named points of interest for placing content later. */
import { type Line } from "./features.ts";
import { type Pt, type Rect, clipLineToRect, inRect, lineLength, r1, simplifyLine } from "./geometry.ts";
import { isCarFree } from "./corrections-car-free.ts";
import { STEPS_BEND, pathWidth, roadWidth, underground } from "./ground.ts";
import { oneway } from "./markings.ts";
import { type FlightOut, type FootWayOut, type StepRunOut, type PoiKind, type PoiOut, type ServiceWayOut, type StreetOut } from "./model.ts";
import { type OsmData, type Tags } from "./osm.ts";
import { geoToWorld } from "./project.ts";
import { type StreetHalves } from "./street-half.ts";

const STREET_KINDS = new Set([
  "primary",
  "secondary",
  "tertiary",
  "unclassified",
  "residential",
  "living_street",
  "pedestrian",
  "service",
  "footway",
  "steps",
  "path",
]);

/**
 * Misspelt street names in OSM, corrected here because a street's pieces join into one road by
 * name: way 739432828 is "Aleje Tysiąclecia", a 36 m gap in Aleja Tysiąclecia's lane (G-020).
 */
const NAME_FIXES: Readonly<Record<string, string>> = {
  "Aleje Tysiąclecia": "Aleja Tysiąclecia",
};

/**
 * Shorter pieces are noise, unless the chunk's edge cut them off a longer way: dropped there,
 * they leave a hole in the street at the seam (G-021). Under half a metre the roads join over
 * the gap anyway (`JOIN` in the sim's `roads.ts`).
 */
const MIN_PIECE = 5;
const MIN_SEAM_PIECE = 0.5;

const onEdge = (p: Pt, r: Rect): boolean => Math.min(Math.abs(p.x - r.minX), Math.abs(p.x - r.maxX), Math.abs(p.z - r.minZ), Math.abs(p.z - r.maxZ)) < 1e-6;
const keepPiece = (piece: readonly Pt[], rect: Rect): boolean => {
  const len = lineLength(piece);
  return len >= MIN_PIECE || (len >= MIN_SEAM_PIECE && (onEdge(piece[0]!, rect) || onEdge(piece[piece.length - 1]!, rect)));
};

/**
 * A gate under a building barred to motor vehicles (Ku Farze, G-002). Only passages: most pedestrian
 * streets carry `motor_vehicle=no` too, yet the game's vans serve them in the morning (ADR-0050).
 */
const closedToVehicles = (t: Tags): boolean =>
  (t.tunnel === "building_passage" || t.tunnel === "yes" || t.covered === "yes") && [t.motor_vehicle, t.motorcar, t.vehicle].some((v) => v === "no");

/** Who may drive a way, by OSM's access tags from the most specific a car is ruled by. */
const motorAccess = (t: Tags): string | undefined => t.motorcar ?? t.motor_vehicle ?? t.vehicle ?? t.access;

/**
 * A living street the map closes to cars but deliveries (Kozia: `motor_vehicle=no`, `access=delivery`): the game's vans
 * serve it as a pedestrian street, the cars and the patrols keep off it (G-1752). One open to them is a street of theirs.
 */
const deliveriesOnly = (t: Tags): boolean => t.highway === "living_street" && ["no", "delivery", "private"].includes(motorAccess(t) ?? "");

/**
 * The named streets' pieces in the chunk, simplified, with their carriageway's reach each side when
 * `halves` gives it (ADR-0080). The `exact` ways keep their line to `EXACT` m: a way moved onto its
 * carriageway's middle (ADR-0104 pkt 4) keeps the ramps off its ends, or its lanes read a narrower side.
 */
/** How far a moved way's simplified line may stray from it (m). */
const EXACT = 0.1;

export const chunkStreets = (lines: readonly Line[], rect: Rect, halves?: StreetHalves, exact: ReadonlySet<string> = new Set()): StreetOut[] => {
  const out: StreetOut[] = [];
  for (const l of lines) {
    const name = l.tags.name && (NAME_FIXES[l.tags.name] ?? l.tags.name);
    const kind = l.tags.highway;
    if (!name || !kind || !STREET_KINDS.has(kind)) continue;
    // A one-way street is drawn the way it is driven (`oneway=-1` turned round).
    const one = oneway(l.tags);
    const closed = closedToVehicles(l.tags);
    // A one-way street's lanes from the map; untagged, one (OSM's convention for `oneway=yes`, ADR-0105).
    const lanes = one ? Number.parseInt(l.tags.lanes ?? "", 10) : Number.NaN;
    const line = l.tags.oneway === "-1" ? [...l.line].reverse() : l.line;
    for (const piece of clipLineToRect(line, rect)) {
      if (!keepPiece(piece, rect)) continue;
      const simple = simplifyLine(piece, exact.has(l.id) ? EXACT : 1).map((p) => ({ x: r1(p.x), z: r1(p.z) }));
      const half = halves?.(l.id, simple);
      out.push({
        name,
        kind,
        line: simple.flatMap((p) => [p.x, p.z]),
        ...(half ? { half } : {}),
        ...(one ? { oneway: true as const } : {}),
        ...(lanes >= 2 ? { lanes } : {}),
        ...(closed ? { noVehicles: true as const } : {}),
        ...(isCarFree(l.id) || deliveriesOnly(l.tags) ? { carFree: true as const } : {}),
      });
    }
  }
  return out;
};

/**
 * The axes of the unnamed service roads (driveways, yards' lanes; not a car park's aisles) with
 * their carriageway's width, which `chunkStreets` leaves out: no lane runs on them, yet no car
 * parks across their mouths (G-140). Every piece is kept, a driveway's short stub to the kerb too.
 */
export const chunkServiceWays = (lines: readonly Line[], rect: Rect): ServiceWayOut[] => {
  const out: ServiceWayOut[] = [];
  for (const l of lines) {
    const t = l.tags;
    if (t.highway !== "service" || t.name || t.service === "parking_aisle" || t.area === "yes" || Number(t.layer ?? 0) < 0) continue;
    const width = r1(roadWidth(t));
    for (const piece of clipLineToRect(l.line, rect)) {
      if (lineLength(piece) < 0.1) continue;
      out.push({ line: simplifyLine(piece, 0.5).flatMap((p) => [r1(p.x), r1(p.z)]), width });
    }
  }
  return out;
};

/** A footway or a path walked on the ground on its own: not a sidewalk along a kerb, a crossing, an area, a bridge or a tunnel. */
const ownFootWay = (t: Tags): boolean =>
  (t.highway === "footway" || t.highway === "path") &&
  t.footway !== "sidewalk" &&
  t.path !== "sidewalk" &&
  t.footway !== "crossing" &&
  t.path !== "crossing" &&
  t.area !== "yes" &&
  t.tunnel === undefined &&
  t.covered === undefined &&
  (t.bridge === undefined || t.bridge === "no") &&
  Number(t.layer ?? 0) === 0;

/**
 * The axes of the footways and paths mapped on their own, named or not, with their width: the
 * game's ground draws them over the asphalt where they meet a street, and no car parks on them (G-143).
 */
export const chunkFootWays = (lines: readonly Line[], rect: Rect): FootWayOut[] => {
  const out: FootWayOut[] = [];
  for (const l of lines) {
    if (!ownFootWay(l.tags)) continue;
    const width = r1(pathWidth(l.tags));
    for (const piece of clipLineToRect(l.line, rect)) {
      if (lineLength(piece) < 0.1) continue;
      out.push({ line: simplifyLine(piece, 0.5).flatMap((p) => [r1(p.x), r1(p.z)]), width });
    }
  }
  return out;
};

/**
 * The flights of steps reaching into the chunk whose way the map tags with `incline=up` or
 * `down` (G-236), turned to run from foot to top. The game's terrain is the smoothed NMT, which
 * under a building or a bridge is interpolated: the direction the map gives is kept for the
 * terrain to follow.
 */
export const chunkFlights = (lines: readonly Line[], rect: Rect): FlightOut[] => {
  const out: FlightOut[] = [];
  for (const l of lines) {
    const incline = l.tags.incline;
    if (l.tags.highway !== "steps" || (incline !== "up" && incline !== "down") || clipLineToRect(l.line, rect).length === 0) continue;
    const line = incline === "up" ? l.line : [...l.line].reverse();
    const steps = Number(l.tags.step_count);
    out.push({ id: l.id, line: line.flatMap((p) => [r1(p.x), r1(p.z)]), ...(Number.isInteger(steps) && steps > 0 ? { steps } : {}) });
  }
  return out;
};

/**
 * The straight runs of the steps ways with a `step_count` reaching into the chunk (G-840), cut as
 * the ground cuts the way into bands (`STEPS_BEND`), each with its share of the way's steps by
 * its length, the shares adding up to the count: the renderer lays a run's band by that many.
 */
export const chunkStepRuns = (lines: readonly Line[], rect: Rect): StepRunOut[] => {
  const out: StepRunOut[] = [];
  for (const l of lines) {
    const count = Number(l.tags.step_count);
    if (l.tags.highway !== "steps" || underground(l.tags) || !Number.isInteger(count) || count <= 0) continue;
    const runs = simplifyLine(l.line, STEPS_BEND);
    const lengths = runs.slice(1).map((b, i) => Math.hypot(b.x - runs[i]!.x, b.z - runs[i]!.z));
    const total = lengths.reduce((a, b) => a + b, 0);
    if (total <= 0) continue;
    // Largest remainders: the shares add up to the count.
    const exact = lengths.map((len) => (count * len) / total);
    const shares = exact.map(Math.floor);
    const order = exact.map((e, i) => ({ i, rest: e - Math.floor(e) })).sort((a, b) => b.rest - a.rest || a.i - b.i);
    const missing = count - shares.reduce((a, b) => a + b, 0);
    for (let k = 0; k < missing; k++) shares[order[k]!.i]! += 1;
    runs.slice(1).forEach((b, i) => {
      const a = runs[i]!;
      if (shares[i]! > 0 && clipLineToRect([a, b], rect).length > 0) out.push({ id: `${l.id}/${i}`, run: [r1(a.x), r1(a.z), r1(b.x), r1(b.z)], steps: shares[i]! });
    });
  }
  return out;
};

const FOOD = new Set(["cafe", "restaurant", "fast_food", "ice_cream", "food_court"]);
const BAR = new Set(["bar", "pub", "biergarten", "nightclub"]);
const CULTURE = new Set(["theatre", "cinema", "arts_centre", "library", "community_centre"]);
const SERVICE = new Set(["pharmacy", "bank", "post_office", "clinic", "doctors", "dentist", "police", "townhall", "courthouse", "hospital"]);

/**
 * Sights that mark a work on a wall or in the street, not the house (G-065, T-027): a mural, a
 * plaque, a stumbling stone. They stay points of the map, but never name the building round them.
 */
export const WORK_ON_A_WALL: ReadonlySet<string> = new Set(["tourism=artwork", "historic=memorial", "memorial=stolperstein"]);

/** What a named point is for the game, or null when it is street furniture or noise. */
export const poiKind = (t: Tags): { kind: PoiKind; tag: string } | null => {
  const a = t.amenity ?? "";
  if (t.shop) return { kind: "shop", tag: `shop=${t.shop}` };
  if (FOOD.has(a)) return { kind: "food", tag: `amenity=${a}` };
  if (BAR.has(a)) return { kind: "bar", tag: `amenity=${a}` };
  if (t.highway === "bus_stop" || t.public_transport === "platform" || t.public_transport === "stop_position") return { kind: "stop", tag: "public_transport=platform" };
  if (["hotel", "hostel", "guest_house", "apartment"].includes(t.tourism ?? "")) return { kind: "hotel", tag: `tourism=${t.tourism}` };
  if (a === "place_of_worship") return { kind: "church", tag: "amenity=place_of_worship" };
  if (CULTURE.has(a)) return { kind: "culture", tag: `amenity=${a}` };
  if (SERVICE.has(a)) return { kind: "service", tag: `amenity=${a}` };
  if (t.tourism === "museum" || t.tourism === "attraction" || t.tourism === "artwork" || t.tourism === "viewpoint" || t.historic) {
    // A stumbling stone by its own tag: the map's signs keep off it (ADR-0074 §6, `remembrance.ts` of sim).
    if (t.memorial === "stolperstein") return { kind: "sight", tag: "memorial=stolperstein" };
    return { kind: "sight", tag: t.tourism ? `tourism=${t.tourism}` : `historic=${t.historic}` };
  }
  if (t.office) return { kind: "office", tag: `office=${t.office}` };
  if (t.craft) return { kind: "shop", tag: `craft=${t.craft}` };
  return null;
};

/**
 * A street address `street number` from OSM tags, or undefined without one; lower case, with
 * `9/11` and `9-11` alike (OSM spells one number both ways).
 */
export const addressOf = (t: Tags): string | undefined =>
  t["addr:street"] && t["addr:housenumber"] ? `${t["addr:street"]} ${t["addr:housenumber"].replace(/\s+/g, "").replace("/", "-")}`.toLowerCase() : undefined;

/** A point of interest of the whole data set: where it lies and its street address, if it has one. */
export type WorldPoi = PoiOut & { readonly at: Pt; readonly addr?: string };

/** Named points of interest of the whole data set, stops merged by name within 40 m. */
export const allPois = (data: OsmData): WorldPoi[] => {
  const out: WorldPoi[] = [];
  const nodes = [...data.nodes.values()].filter((n) => n.tags?.name).sort((a, b) => a.id - b.id);
  for (const n of nodes) {
    const k = poiKind(n.tags!);
    if (!k) continue;
    const at = geoToWorld(n.lat, n.lon);
    if (k.kind === "stop" && out.some((p) => p.kind === "stop" && p.name === n.tags!.name && Math.hypot(p.at.x - at.x, p.at.z - at.z) < 40)) continue;
    const addr = addressOf(n.tags!);
    out.push({ x: r1(at.x), z: r1(at.z), kind: k.kind, tag: k.tag, name: n.tags!.name!, at, ...(addr ? { addr } : {}) });
  }
  return out;
};

export const chunkPois = (pois: readonly WorldPoi[], rect: Rect): PoiOut[] =>
  pois.filter((p) => inRect(p.at, rect)).map(({ x, z, kind, tag, name }) => ({ x, z, kind, tag, name }));
