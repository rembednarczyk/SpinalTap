import { type GroundPoint, SpatialHash, type StreetPropItem, VEHICLE_SIZE, doorLayout } from "@seki/core";
import { ACTIVITY_SPOTS, activitySpotsOf, residentChunksNear } from "./activity-spots";
import { CAPSULE_DOOR } from "./capsule-room";
import { CROWD_SPOTS, crowdLanesOf, crowdSpotsOf } from "./crowd";
import { CROWD_LANE_OVERHANG } from "./crowd-reach.generated";
import { furnitureClearance, furnitureClearanceWithout } from "./furniture-index";
import { FURNITURE_ROOM, lampHost } from "./lamp-hosts";
import { S7_DOORS } from "./interiors";
import { bridgeDeckAt, flightDeckAt } from "./lublin/decks";
import { surfacesAt } from "./lublin/roads";
import { MAP_REACH } from "./lublin/map-chunks";
import { chunksNearPoint, perChunk } from "./lublin/chunk-reach";
import { LISTED_OVERHANG, chunkFlightRamps } from "./lublin/terrain-items";
import type { LublinChunkData } from "./lublin/types";
import { type ParkedCar, parkedCarsInLot } from "./parked-cars";
import { LOT_QUERY_REACH, type ParkingLot, lotsNear } from "./parked-lots";
import { GAME_STREET, type StreetSource, clearOfGame, streetChunksNear, streetPiecesIn } from "./street-props";
import { inBuilding } from "./lublin/places";
import { BODY_RADIUS, WALKER_SIDE } from "./walker-size";
import { SegmentGrid } from "./segment-grid";
import { perTilePieces, trafficNet } from "./traffic-source";
import { lazy } from "./lazy";
import { TileMemo, chunksOfIds } from "./lublin/tile-memo";

/**
 * Where the game needs the way clear of the map's barriers (ADR-0077 point 4): the import has cut
 * them at the buildings, carriageways, steps, the map's ways and gates already, and moved those
 * along a carriageway or a flight to its edge; here they give way to the game's doors and the
 * doors on the facades, the crowd's routes and places, the cars' lanes, the flights crossing
 * them, the decks of the bridges, the parked cars, the furniture (solid or not: a café's garden)
 * and the set pieces, blocks and characters.
 */

type Pt = GroundPoint;

/**
 * A barrier crossing a crowd's route keeps this far from its line (its walkers' side, 0.28 m, and
 * a body, 0.3 m); one running along a route keeps `CROWD_LINE` from it: a walker's side and
 * its body's radius, so that nobody walks into the solid (G-606: a route by a wall leaves
 * the wall; G-626: the walkers have no collision with solids, so the barrier gives way).
 * A barrier keeps `CAR_ROOM` from a car lane's line (half a delivery van and a margin), and `VAN_MORE` than that
 * from the line the delivery vans drive down a pedestrian street: the van and the quarter of a metre it keeps to everything (G-2224), metres.
 */
const CROWD_ROOM = 0.65;
/** A little over, for the cut is tested every quarter metre and the piece rounded to the centimetre (m). */
const LINE_MARGIN = 0.04;
const CROWD_LINE = WALKER_SIDE + BODY_RADIUS + LINE_MARGIN;
const CAR_ROOM = 1.2;
export const VAN_MORE = Math.max(VEHICLE_SIZE.van.width, VEHICLE_SIZE.delivery.width) / 2 + 0.25 + LINE_MARGIN - CAR_ROOM;
/** In front of a door the way stays clear this far out, and this much wider than the door either side (m). */
const DOOR_OUT = 2.2;
const DOOR_SIDE = 0.6;
/**
 * A barrier crossing a flight of steps the map gives an incline (G-236, G-255) keeps this far from
 * its line: at its landings and its turns, where the game's flights are walked up to 1.2 m off
 * their lines. One running along it stays on its edge (G-607): the import moved it there.
 */
const FLIGHT_ROOM = 1.9;
/** A barrier keeps this far from a parked car's body (m). */
export const CAR_PARK_ROOM = 0.35;

export const pointsOf = (flat: readonly number[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) out.push({ x: flat[i] as number, z: flat[i + 1] as number });
  return out;
};

/**
 * A chunk's crowd lanes as a grid of segments, made the first time a barrier near it is tested (ADR-0115 B3c6d1): the
 * lanes of the chunks within `CROWD_LANE_OVERHANG` (how far a lane's point lies off its chunk's bounds, baked from the
 * lanes by `pnpm map:bake`) and the reach of a point are all that can come within that reach of it, so a barrier reads
 * the lanes of the chunks round it and no other, and finds what the city's lanes as one grid gave.
 */
const crowdGridOf = perChunk((c: LublinChunkData): SegmentGrid => {
  const crowd = new SegmentGrid();
  for (const l of crowdLanesOf(c.id)) {
    l.points.forEach((p, k) => {
      const q = l.points[(k + 1) % l.points.length] as readonly [number, number];
      crowd.add({ x: p[0], z: p[1] }, { x: q[0], z: q[1] });
    });
  }
  return crowd;
});
/** The chunks of the point's 16 m cell, more than its reach wants (`chunksNearPoint`), each tested below before its lanes are laid. */
const crowdChunks = chunksNearPoint(MAP_REACH, CROWD_LANE_OVERHANG + 1e-6, 8);
/**
 * Is (x, z) closer than `r` to a crowd lane's segment; with `across`, to one crossing that direction (`SegmentGrid.near`)?
 * Only a chunk whose bounds come within `r` plus the overhang of the point along each axis can hold such a segment (a
 * segment lies within the overhang of its chunk's bounds as its ends do), so only those chunks' lanes are laid: a
 * barrier at a chunk's edge reads the lanes of the chunk next door, not of every chunk in the cell's list (1 µm past
 * the baked overhang for the last bits of the boxes).
 */
export const nearCrowdLane = (x: number, z: number, r: number, across?: GroundPoint): boolean => {
  const reach = r + CROWD_LANE_OVERHANG + 1e-6;
  return crowdChunks(x, z, r).some((c) => {
    const b = c.bounds;
    return b.minX - x <= reach && x - b.maxX <= reach && b.minZ - z <= reach && z - b.maxZ <= reach && crowdGridOf(c).near(x, z, r, across);
  });
};

/** A map tile's segments of the car lanes, the deliveries' apart, made the first time a barrier near it is tested (ADR-0115 B3c5c2). */
const carGrid = perTilePieces((t) => {
  const lanes = { cars: new SegmentGrid(), vans: new SegmentGrid() };
  const { rows } = trafficNet();
  for (const { route, points } of t.pieces) {
    const grid = rows[route]?.use === "deliveries" ? lanes.vans : lanes.cars;
    points.slice(1).forEach((p, k) => {
      const a = points[k] as readonly [number, number];
      grid.add({ x: a[0], z: a[1] }, { x: p[0], z: p[1] });
    });
  }
  return lanes;
});

/** Is (x, z) closer than `r` to a car lane's line, or than `r` and `more` to the vans', in the tiles near it? */
export const nearCarLane = (x: number, z: number, r: number, more = 0): boolean =>
  trafficNet()
    .tilesNear(x, z, r + more)
    .some((t) => carGrid(t).cars.near(x, z, r) || carGrid(t).vans.near(x, z, r + more));

/**
 * A chunk's flights as a grid of segments (ADR-0115 B3c2b): the ramps of those it lists first and the lines of all it
 * lists, made the first time a barrier near it is tested. Both lie within `LISTED_OVERHANG` of its bounds (a test pins
 * it), so a barrier's flights are those of the chunks within that and its reach, and it reads no other chunk's.
 */
const flightsOf = perChunk((c: LublinChunkData): SegmentGrid => {
  const grid = new SegmentGrid();
  for (const r of chunkFlightRamps(c)) grid.add(r.a, r.b);
  for (const f of c.flights ?? []) {
    const line = pointsOf(f.line);
    line.slice(1).forEach((p, k) => grid.add(line[k] as Pt, p));
  }
  return grid;
});
/** The chunks whose flights may come within a barrier's reach of a point: up to `SegmentGrid`'s cell (8 m) by its 16 m cell. */
const flightChunks = chunksNearPoint(MAP_REACH, LISTED_OVERHANG, 8);

/** Is (x, z) closer than `r` to a flight of the map (`SegmentGrid.near`); with `across`, to one crossing that direction? */
export const nearFlight = (x: number, z: number, r: number, across?: GroundPoint): boolean => flightChunks(x, z, r).some((c) => flightsOf(c).near(x, z, r, across));

/** The way in front of a door: its centre, the unit direction out of it, its half width. */
export interface DoorWay {
  readonly x: number;
  readonly z: number;
  readonly ox: number;
  readonly oz: number;
  readonly half: number;
}

/** The game's doors (the clinic, Neon Koi, the capsule room) open both ways. */
const GAME_DOOR_WAYS: readonly DoorWay[] = [
  ...S7_DOORS.flatMap((d) => {
    const [ox, oz] = d.along === "x" ? [0, 1] : [1, 0];
    return [1, -1].map((s) => ({ x: d.at.x, z: d.at.z, ox: ox * s, oz: oz * s, half: d.width / 2 }));
  }),
  ...[1, -1].map((s) => ({ x: CAPSULE_DOOR.at.x, z: CAPSULE_DOOR.at.z, ox: 0, oz: s, half: CAPSULE_DOOR.width / 2 })),
];

/** How far round a door its way is looked at (m): past `DOOR_OUT` and its width. */
const DOOR_REACH = 4;

/**
 * The facades' doors (out, +z of the piece) within `DOOR_REACH` of a 16 m cell, from the chunks
 * that box meets (ADR-0115): a door stands in its chunk's rectangle.
 */
export const facadeDoorsOf = (street: StreetSource, cx: number, cz: number): DoorWay[] => {
  // The pieces of the box alone (ADR-0115 B3c6d1e step 3): no other piece of its chunks is made for a barrier's door.
  const box = { minX: cx * 16 - DOOR_REACH, maxX: (cx + 1) * 16 + DOOR_REACH, minZ: cz * 16 - DOOR_REACH, maxZ: (cz + 1) * 16 + DOOR_REACH };
  return street
    .chunksNear({ minX: cx * 16, maxX: (cx + 1) * 16, minZ: cz * 16, maxZ: (cz + 1) * 16 }, DOOR_REACH)
    .flatMap((id) =>
      street
        .piecesIn(id, box)
        .filter((i) => i.prop === "door")
        .map((i) => ({ x: i.x, z: i.z, ox: Math.sin(i.yaw), oz: Math.cos(i.yaw), half: doorLayout(i.variant).width / 2 })),
    );
};

/** The game's facades' doors of a cell, on the first test in it; gone once a chunk whose doors it took is no longer held (ADR-0115 B3c8b). */
const doorCells = new TileMemo<number, readonly DoorWay[]>();
const doorsAt = (cx: number, cz: number): readonly DoorWay[] => {
  // A number, not a string: a barrier's every sample asks (cells within ±32 km).
  const k = (cx + 2048) * 4096 + (cz + 2048);
  const known = doorCells.get(k);
  if (known) return known;
  const doors = facadeDoorsOf(GAME_STREET, cx, cz);
  doorCells.set(k, doors, chunksOfIds(GAME_STREET.chunksNear({ minX: cx * 16, maxX: (cx + 1) * 16, minZ: cz * 16, maxZ: (cz + 1) * 16 }, DOOR_REACH)));
  return doors;
};

/** The facades' doors of the 16 m cell of (x, z), with those within `DOOR_REACH` of it (for the tests). */
export const facadeDoorsAt = (x: number, z: number): readonly DoorWay[] => doorsAt(Math.floor(x / 16), Math.floor(z / 16));

/** Is (x, z) in the way in front of a door near it: the game's, or a facade's within `DOOR_REACH` of its cell? */
const inDoorWay = (x: number, z: number, half: number): boolean => {
  const by = (d: DoorWay) => Math.abs(x - d.x) < DOOR_REACH && Math.abs(z - d.z) < DOOR_REACH && beforeDoor(x, z, d, half);
  return GAME_DOOR_WAYS.some(by) || doorsAt(Math.floor(x / 16), Math.floor(z / 16)).some(by);
};

/** Is (x, z) in the way in front of a door: out to `DOOR_OUT`, `DOOR_SIDE` wider than it either side? */
export const beforeDoor = (x: number, z: number, d: DoorWay, half = 0): boolean => {
  const dx = x - d.x;
  const dz = z - d.z;
  const out = dx * d.ox + dz * d.oz;
  const side = dx * d.oz - dz * d.ox;
  return out > -0.3 - half && out < DOOR_OUT + half && Math.abs(side) < d.half + DOOR_SIDE + half;
};

/** A barrier keeps this far from a bridge's or a flight's deck (m): the deck's own edges are its parapets, the ground under it is not where the map's wall stands. */
const DECK_ROOM = 1.5;
const AROUND: readonly (readonly [number, number])[] = [
  [0, 0],
  [DECK_ROOM, 0],
  [-DECK_ROOM, 0],
  [0, DECK_ROOM],
  [0, -DECK_ROOM],
];

/** Is (x, z) on a deck of a bridge or a flight, or within `DECK_ROOM` of one? */
const byDeck = (x: number, z: number): boolean => AROUND.some(([dx, dz]) => bridgeDeckAt(x + dx, z + dz) !== null || flightDeckAt(x + dx, z + dz) !== null);

/** Steps or a zebra drawn under a barrier's line or either face of it (the import cut its line off them already). */
const onStepsOrZebra = (x: number, z: number, half: number): boolean =>
  AROUND.some(([dx, dz]) => surfacesAt(x + (dx / DECK_ROOM) * (half + 0.1), z + (dz / DECK_ROOM) * (half + 0.1)).some((s) => s === "steps" || s === "crossing"));

/** How far off a parked car's centre `byParkedCar` looks at it (m): past its body and room. The lots near a point are found as far. */
const CAR_REACH = LOT_QUERY_REACH;

/**
 * A lot's parked cars by their centres in 16 m cells (`SpatialHash`), on the first barrier tested near it: a test visits the
 * few near it, in the lots near the point (`lotsNear`, ADR-0115 B3c4), so a barrier lays no tile's cars but its neighbours'.
 */
const PARKED_GRIDS = new TileMemo<ParkingLot, SpatialHash<ParkedCar>>();
const parkedGrid = (lot: ParkingLot): SpatialHash<ParkedCar> => {
  let grid = PARKED_GRIDS.get(lot);
  if (!grid) {
    grid = new SpatialHash<ParkedCar>(16);
    for (const c of parkedCarsInLot(lot)) grid.insertPoint(c, c.x, c.z);
    // Made of the lot's chunks, as its cars are (`LOT_CARS`, ADR-0115 B3c8b).
    PARKED_GRIDS.set(lot, grid, lot.chunks);
  }
  return grid;
};

/** Is (x, z) by the parked car's body (`CAR_PARK_ROOM` and `half` round it)? */
export const byCar = (c: ParkedCar, x: number, z: number, half: number): boolean => {
  const size = VEHICLE_SIZE[c.model];
  const dx = x - c.x;
  const dz = z - c.z;
  if (Math.abs(dx) > CAR_REACH || Math.abs(dz) > CAR_REACH) return false;
  const along = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw);
  const across = dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw);
  return Math.abs(along) < size.length / 2 + CAR_PARK_ROOM + half && Math.abs(across) < size.width / 2 + CAR_PARK_ROOM + half;
};

/** Is (x, z) by a parked car's body (`CAR_PARK_ROOM` round it)? */
export const byParkedCar = (x: number, z: number, half = 0): boolean =>
  lotsNear(x, z).some((lot) => parkedGrid(lot).some(x - CAR_REACH, z - CAR_REACH, x + CAR_REACH, z + CAR_REACH, (c) => byCar(c, x, z, half)));

/**
 * The pieces of furniture without a solid that a barrier still must not cut through (G-612): a
 * café's garden (its deck 4.2 x 3 m), a planter, a clump of shrubs; half extents in its frame.
 */
const FOOTPRINT: Readonly<Partial<Record<StreetPropItem["prop"], { readonly hx: number; readonly hz: number }>>> = {
  "cafe-garden": { hx: 2.1, hz: 1.5 },
  planter: { hx: 0.6, hz: 0.6 },
  shrubs: { hx: 0.8, hz: 0.8 },
};

/** Those pieces of a 16 m cell, from the chunks it meets, on first use (ADR-0115): a piece stands in its chunk's rectangle. */
const footprintCells = new TileMemo<string, readonly StreetPropItem[]>();
const footprintsAt = (cx: number, cz: number): readonly StreetPropItem[] => {
  const k = `${cx}:${cz}`;
  const known = footprintCells.get(k);
  if (known) return known;
  const cell = { minX: cx * 16, maxX: (cx + 1) * 16, minZ: cz * 16, maxZ: (cz + 1) * 16 };
  // The pieces of the cell alone (ADR-0115 B3c6d1e step 3), by the cell of their point.
  const ids = streetChunksNear(cell);
  const out = ids.flatMap((id) => streetPiecesIn(id, cell).filter((i) => FOOTPRINT[i.prop] && Math.floor(i.x / 16) === cx && Math.floor(i.z / 16) === cz));
  // Gone once one of the chunks it read is no longer held (ADR-0115 B3c8b).
  footprintCells.set(k, out, chunksOfIds(ids));
  return out;
};

/** Is (x, z) within `room` of the footprint of a café's garden, a planter or shrubs? */
export const inFootprint = (x: number, z: number, room: number): boolean => {
  const [cx, cz] = [Math.floor(x / 16), Math.floor(z / 16)];
  for (let i = cx - 1; i <= cx + 1; i++) {
    for (let k = cz - 1; k <= cz + 1; k++) {
      for (const p of footprintsAt(i, k)) {
        const f = FOOTPRINT[p.prop]!;
        const [dx, dz] = [x - p.x, z - p.z];
        const along = Math.abs(dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw));
        const across = Math.abs(dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw));
        if (along < f.hz + room && across < f.hx + room) return true;
      }
    }
  }
  return false;
};

/** A resident's place keeps a body and the room before its face clear (G-612): the seats, the wall spots, the activities. */
const SPOT_ROOM = 0.8;
/** Every resident's place in the city: the whole list `bySpot` answers as (for the tests). */
export const residentSpots = lazy((): readonly GroundPoint[] => [...CROWD_SPOTS.map((s) => s.at), ...ACTIVITY_SPOTS.map((s) => s.at)]);
/** How far off a place `bySpot` looks at it (m), along either axis. */
const SPOT_REACH = 2;
/** Is (x, z) by a resident's place (within `SPOT_ROOM` and `half` of it)? */
export const byResidentSpot = (s: GroundPoint, x: number, z: number, half: number): boolean =>
  Math.abs(s.x - x) < SPOT_REACH && Math.abs(s.z - z) < SPOT_REACH && Math.hypot(s.x - x, s.z - z) < SPOT_ROOM + half;
/**
 * A chunk's places by their points in 16 m cells (`SpatialHash`), made the first time a barrier near it is tested
 * (ADR-0115 B3c6d1c): its crowd's spots and its passers-by's, of it alone. A test visits the few within `SPOT_REACH`.
 */
const spotGrid = perChunk((c: LublinChunkData) => {
  const grid = new SpatialHash<GroundPoint>(16);
  for (const s of [...crowdSpotsOf(c.id), ...activitySpotsOf(c.id)]) grid.insertPoint(s.at, s.at.x, s.at.z);
  return grid;
});
/** Is (x, z) by a resident's place? Of the chunks whose places may lie within `SPOT_REACH` of it alone (`residentChunksNear`). */
export const bySpot = (x: number, z: number, half: number): boolean =>
  residentChunksNear(x, z, SPOT_REACH).some((c) => spotGrid(c).some(x - SPOT_REACH, z - SPOT_REACH, x + SPOT_REACH, z + SPOT_REACH, (s) => byResidentSpot(s, x, z, half)));

/** Is a piece of furniture within `FURNITURE_ROOM` of a barrier's faces; for a low wall (`host`) one of the lamps standing on it aside (G-1122)? */
const byFurniture = (x: number, z: number, half: number, host: boolean): boolean =>
  furnitureClearance(x, z) < FURNITURE_ROOM + half && (!host || furnitureClearanceWithout(x, z, (i) => lampHost(i) !== null) < FURNITURE_ROOM + half);

/**
 * Does the game need a barrier `half` metres thick either side of its line (x, z), running along
 * `dir`, out of the way: its line in a building, its faces in a door's way, by a lane, a crossing
 * flight, steps, a deck, furniture or a resident's place? A wall at a terrace's edge
 * (`stepEdge`, `breaklines.ts`, T-351) stands along the flight it flanks: steps and flights do not cut it.
 * A low wall (`host`, `lamp-hosts.ts`) runs on under the lamps standing on its crown (G-1122).
 */
export const barrierBlocked = (x: number, z: number, half = 0, dir?: GroundPoint, stepEdge = false, host = false): boolean =>
  inBuilding(x, z) ||
  !clearOfGame(x, z, 0.3 + half) ||
  inDoorWay(x, z, half) ||
  nearCrowdLane(x, z, CROWD_ROOM + half, dir) ||
  nearCrowdLane(x, z, CROWD_LINE + half) ||
  nearCarLane(x, z, CAR_ROOM + half, VAN_MORE) ||
  (!stepEdge && nearFlight(x, z, FLIGHT_ROOM + half, dir)) ||
  byDeck(x, z) ||
  (!stepEdge && onStepsOrZebra(x, z, half)) ||
  byFurniture(x, z, half, host) ||
  inFootprint(x, z, half + 0.05) ||
  bySpot(x, z, half) ||
  byParkedCar(x, z, half);
