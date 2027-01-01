import { type GroundSurface, SpatialHash, VEHICLE_SIZE, type VehicleModel } from "@seki/core";
import { inBuilding, wallWithin } from "./lublin/places";
import { type Pt, surfacesAt } from "./lublin/roads";
import { breaklineDistance } from "./lublin/breaklines";
import { surfaceY } from "./lublin/terrain";
import { LINE_ROOM } from "./lane-room";
import { footprint } from "./parked-geometry";
import { chunkOf, clearOfStops, clearOfZebras, offMultiLaneKerbs, offOtherRoads } from "./parked-street-rules";
import { type KerbStrip, clearOfFurniture, clearOfKeptWays } from "./parked-room";
import { clearOfGame } from "./street-props";
import { projectOn } from "./traffic-net";
import { perTilePieces, trafficNet } from "./traffic-source";

/**
 * What a parked car is and where one may stand (ADR-0050): the draws by place, the bays' steps and shares, and `fits`,
 * the test every way of laying cars asks (`parked-cars.ts`, `parked-kerb.ts`). Each check reads the content near the
 * car alone (ADR-0115 B3c4, B3c6c): the walls within the car's reach (`wallWithin`), the lanes of the traffic's tiles
 * near it (`byLane`), the rules of the road from the chunks near it (`parked-street-rules.ts`).
 */

export interface ParkedCar {
  readonly chunk: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Facing (its front), radians from +z towards +x. */
  readonly yaw: number;
  readonly model: VehicleModel;
  readonly tint: number;
}

export const hash = (x: number, z: number, salt: number): number => {
  let h = Math.imul(Math.round(x * 10) + salt * 7919, 73856093) ^ Math.imul(Math.round(z * 10), 19349663);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
  return (h ^ (h >>> 15)) >>> 0;
};

export const PARKED_MODELS: readonly VehicleModel[] = ["sedan", "sedan", "hatchback", "hatchback", "taxi", "van", "delivery"];

/** Bays this far apart along a kerb (m). */
export const KERB_BAY = 6.2;
/** Bays this close to a street's ends (its junctions) stay empty. */
export const JUNCTION_CLEAR = 12;
/** A parked car's side keeps this far from the axis of a lane cars drive (their half width and a gap, m). */
export const LANE_CLEAR = 1.4;
/** Sideways shifts tried for a kerb bay, the kerb line's own first (m, negative towards the axis). */
export const KERB_NUDGE = [0, -0.4, -0.8, -1.2, 0.4] as const;
/**
 * Shifts along the kerb tried for a bay none of whose nudges fits (on a slope, a bend, by a
 * driveway's mouth): to a flatter, straighter, free spot nearby (m). A mouth with its room is
 * some 5 m wide, so a bay at its middle has to move past ±2.5 m (G-140).
 */
export const KERB_SLIDE = [0, -1.5, 1.5, -2.5, 2.5, -3.5, 3.5] as const;
/** Share of the bays taken. */
export const KERB_TAKEN = 0.62;
export const SQUARE_TAKEN = 0.8;

/** Points under a car's body at (x, z), facing yaw: its corners, the middles of its sides and its centre. */
export const underBody = (x: number, z: number, yaw: number, model: VehicleModel): { x: number; z: number }[] => {
  const { width, length } = VEHICLE_SIZE[model];
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  return [-0.5, 0, 0.5].flatMap((a) => [-0.5, 0, 0.5].map((b) => ({ x: x + fz * width * a + fx * length * b, z: z - fx * width * a + fz * length * b })));
};

/**
 * Most the paving drawn under a car's body may fall from its high side to its low one (m). A
 * parked car is drawn level (turned only by its yaw) and rests on its high side, so on a steeper
 * bay its low side would lift off the paving by more than a kerb (G-130).
 */
const LEVEL_DROP = 0.15;
const level = (x: number, z: number, yaw: number, model: VehicleModel): boolean => {
  const ys = underBody(x, z, yaw, model).map((p) => surfaceY(p.x, p.z));
  return Math.max(...ys) - Math.min(...ys) <= LEVEL_DROP;
};

/**
 * Room a parked car keeps from a terrace's retaining wall (`breaklines.ts`, m): the wall's half
 * thickness (0.2 m), the room a barrier keeps from a parked car (`barrier-room.ts`, 0.35 m) and a
 * margin. Nearer, the wall gives way to the car (`barrierBlocked`) and the terrace's edge stands
 * open over the step (G-971).
 */
const BREAK_ROOM = 0.6;
export const clearOfBreaklines = (x: number, z: number, yaw: number, model: VehicleModel): boolean => underBody(x, z, yaw, model).every((p) => breaklineDistance(p.x, p.z) > BREAK_ROOM);

/** Surfaces a car may stand on: the carriageway and the cobbled squares (never a zebra, see `clearOfZebras`). */
const PARKABLE: ReadonlySet<GroundSurface> = new Set<GroundSurface>(["road", "cobble", "square"]);
const parkable = (x: number, z: number): boolean => surfacesAt(x, z).some((s) => PARKABLE.has(s));

/**
 * A map tile's segments of the lanes cars drive (not the deliveries') by their boxes in 16 m cells (`SpatialHash`),
 * made the first time a car near the tile is laid (ADR-0115 B3c5c2): a lane nearer than `reach` to a car has a segment
 * whose box meets the square `reach` round it, in a tile near the car (`tilesNear`), so `fits` measures only those
 * segments, as it measured the whole lanes before (a lane's distance is its nearest segment's, `projectOn`).
 */
const laneGrid = perTilePieces((t) => {
  // The use from the table's rows (ADR-0115 B3c6d1): the route of a piece may not be whole, its row always is.
  const routes = trafficNet().rows;
  const grid = new SpatialHash<readonly Pt[]>(16);
  for (const p of t.pieces) {
    if (routes[p.route]!.use === "deliveries") continue;
    p.points.slice(1).forEach((b, k) => {
      const a = p.points[k] as Pt;
      grid.insert([a, b], Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]));
    });
  }
  return grid;
});

/** Does a segment of a lane cars drive (not the deliveries'), of those whose box comes within `reach` of (x, z), meet `met`? */
const someLane = (x: number, z: number, reach: number, met: (s: readonly Pt[]) => boolean): boolean =>
  trafficNet()
    .tilesNear(x, z, reach)
    .some((t) => laneGrid(t).some(x - reach, z - reach, x + reach, z + reach, met));

/** Is (x, z) nearer than `reach` to a lane cars drive (not the deliveries')? */
export const byLane = (x: number, z: number, reach: number): boolean => someLane(x, z, reach, (s) => projectOn(s, x, z).d < reach);

/**
 * Do a parked car's corners leave `LINE_ROOM` to the lanes? `fits` keeps its middle off them, enough for one along a kerb; in a
 * bay across a square one stood with a corner 1.07 m off a lane's line, and a patrol car there drove into it (G-2163). Asked
 * from the middle of each end, once the body is known to stand in its lot.
 */
export const cornersOffLanes = (x: number, z: number, yaw: number, model: VehicleModel): boolean => {
  const { width } = VEHICLE_SIZE[model];
  const body = underBody(x, z, yaw, model);
  // Left, middle and right of the tail and of the nose (`underBody`: three along the car, at each of three across it).
  return [0, 2].every((end) => {
    const [left, middle, right] = [body[end]!, body[3 + end]!, body[6 + end]!];
    return !someLane(middle.x, middle.z, LINE_ROOM + width / 2, (s) => [left, right].some((p) => projectOn(s, p.x, p.z).d < LINE_ROOM));
  });
};

/**
 * Is a car's footprint at (x, z), facing yaw, wholly on a carriageway or a square and free of
 * walls, furniture, the game's places, service roads, footways, bus stops, multi-lane kerbs and other streets' axes (and carriageways, by the kerb of
 * the chain `own`, by id)? A street's kerb line is set from its median width, so where the carriageway narrows
 * (a bend, a pinch by a pavement) the bay falls on the grass or the pavement unless each corner
 * is checked. A bay on a slope too steep for a level car (`LEVEL_DROP`) stays empty. A car in a
 * kerb car park's `strip` keeps from furniture past its kerb the room `parked-room` gives (G-189).
 */
export const fits = (x: number, z: number, yaw: number, model: VehicleModel, own?: string, strip?: KerbStrip): boolean => {
  if (!parkable(x, z) || !footprint(x, z, yaw, model, 0).every(([px, pz]) => parkable(px, pz)) || !clearOfZebras(x, z, yaw, model)) return false;
  if (!clearOfBreaklines(x, z, yaw, model) || !clearOfKeptWays(x, z, yaw, model) || !clearOfStops(x, z, model) || !offMultiLaneKerbs(x, z, yaw)) return false;
  if (!clearOfFurniture(x, z, yaw, model, strip)) return false;
  const { width, length } = VEHICLE_SIZE[model];
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  for (const t of [-0.5, 0, 0.5]) {
    const px = x + fx * length * t;
    const pz = z + fz * length * t;
    if (inBuilding(px, pz) || wallWithin(px, pz, width / 2 + 0.4)) return false;
  }
  // Off every lane cars drive (a junction, a bend of a crossing street).
  if (byLane(x, z, LANE_CLEAR + width / 2)) return false;
  if (own && !offOtherRoads(x, z, width / 2, own)) return false;
  // The level last: its ground is the dearest to read, and most places fall to the tests above (G-2324).
  return clearOfGame(x, z, length / 2, length / 2) && chunkOf(x, z) !== "" && level(x, z, yaw, model);
};

export const modelAt = (x: number, z: number): VehicleModel => PARKED_MODELS[hash(x, z, 3) % PARKED_MODELS.length]!;

/**
 * Are both ends of a car across the kerb at (x, z), facing yaw, clear of the lanes cars drive?
 * `fits` keeps only a car's middle that far off them, which is enough along the kerb.
 */
export const endsOffLanes = (x: number, z: number, yaw: number, model: VehicleModel): boolean => {
  const { width, length } = VEHICLE_SIZE[model];
  return [-0.5, 0.5].every((t) => {
    const [px, pz] = [x + Math.sin(yaw) * length * t, z + Math.cos(yaw) * length * t];
    return !byLane(px, pz, LANE_CLEAR + width / 2);
  });
};
