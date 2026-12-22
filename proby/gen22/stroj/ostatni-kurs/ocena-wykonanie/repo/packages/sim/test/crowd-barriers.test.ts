import { afterEach, describe, expect, it, vi } from "vitest";
import { firstCrossing } from "../src/content/crowd-barriers";
import { CROWD_CHUNKS, crowdLanes, crowdLanesOf, crowdSpotsOf } from "../src/content/crowd";
import { seatSpotsOf } from "../src/content/crowd-seats";
import { activitySpotsOf } from "../src/content/activity-spots";
import { CROWD_LANE_OVERHANG, RESIDENT_SPOT_SHIFT } from "../src/content/crowd-reach.generated";
import { ACTOR_SPOT_SHIFT } from "../src/content/actor-reach.generated";
import { KERB_CELL, kerbStripReach } from "../src/content/crowd-kerb-parks";
import { PIECE_REACH } from "../src/content/street-props";
import { BUILDING_OVERHANG, MAP_CHUNKS } from "../src/content/lublin/map-chunks";
import { groundReads } from "../src/content/world-barriers";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import type * as Crowd from "../src/content/crowd";
import type * as CrowdSeats from "../src/content/crowd-seats";
import type * as ActivitySpots from "../src/content/activity-spots";
import type * as StreetProps from "../src/content/street-props";

/**
 * `firstCrossing` cuts a moved loop's little loops one by one (G-613): of several crossings it
 * gives the first in the order of going round, the moved segment with the lowest index and,
 * for it, the lowest crossed segment, not the last one it finds.
 */

type Pt = readonly [number, number];

/**
 * Within one 4 m cell (so the grid hands the segments back in the order they went in): segment
 * 0 runs east along z = 2 and the loop zigzags across it four times, segments 2, 3, 4 and 5.
 */
const ZIGZAG: readonly Pt[] = [
  [0.5, 2],
  [3.5, 2],
  [3.5, 3.5],
  [3, 1],
  [2.5, 3.5],
  [2, 1],
  [1.5, 3.5],
  [1, 3.5],
];

describe("firstCrossing", () => {
  it("gives the first of several crossings of a moved segment, in the loop's order", () => {
    // Only the first point moved: segments 0 and 7 are tried, 0 first.
    const flags = ZIGZAG.map((_, i) => i === 0);
    expect(firstCrossing(ZIGZAG, flags)).toEqual({ i: 0, j: 2, at: [3.2, 2] });
  });

  it("goes round from the first moved segment: an earlier one wins over a later one", () => {
    // Points 0 and 4 moved: segments 0, 3, 4 and 7 are tried; 0 comes first, with its first crossing.
    const flags = ZIGZAG.map((_, i) => i === 0 || i === 4);
    expect(firstCrossing(ZIGZAG, flags)).toEqual({ i: 0, j: 2, at: [3.2, 2] });
    // Point 4 alone: segments 3 and 4 both cross segment 0; 3 is tried first.
    const later = ZIGZAG.map((_, i) => i === 4);
    expect(firstCrossing(ZIGZAG, later)).toEqual({ i: 0, j: 3, at: [2.8, 2] });
  });

  it("finds none on an untouched or a simple loop", () => {
    expect(firstCrossing(ZIGZAG, ZIGZAG.map(() => false))).toBeNull();
    const square: Pt[] = [[0, 0], [3, 0], [3, 3], [0, 3]];
    expect(firstCrossing(square, square.map(() => true))).toBeNull();
  });
});

/*
 * The crowd of a chunk alone (ADR-0115 B3c6d1e step 5, the curator's Z13): its residents' spots, the furniture's seats,
 * the passers-by's spots, its lanes and its share, in a module graph of their own with every other chunk and row of the
 * furniture noting what is read of it once the game's places are made (they read the whole cast, as for the parked cars'
 * Z11c), are the city's and read only the chunks the map's data and the crowd's rules give (`crowdReads`).
 */
const CITY = lublinTables();
type Bounds = (typeof MAP_CHUNKS)[number]["bounds"];
const axisGap = (a: Bounds, b: Bounds): number => Math.max(0, a.minX - b.maxX, b.minX - a.maxX, a.minZ - b.maxZ, b.minZ - a.maxZ);
const boundsOf = (id: string): Bounds => MAP_CHUNKS.find((c) => c.id === id)!.bounds;
/** How far a lane's or a spot's point lies off its chunk (m): the data's, baked. */
const OFF = Math.max(CROWD_LANE_OVERHANG, RESIDENT_SPOT_SHIFT);
/**
 * The chunks a chunk's crowd reads: those within its lookups of the map round its points (the kerbs' strips the lanes keep
 * off, a cell of their lookup and the chunks listing a strip within the data's `kerbStripReach` of it, ADR-0115 B3c6d1e
 * step 6, not the game's constant, so a wider constant fails here; the furniture's 3 x 3 cells of 16 m round a point, each piece tested round it, `PIECE_REACH`; the
 * walls of the buildings over a cell, `BUILDING_OVERHANG`), and the ground under its points and the named characters by
 * its seats (`ACTOR_SPOT_SHIFT`), each chunk's terrain with what it reads (`groundReads`).
 */
const KERB_READS = KERB_CELL + kerbStripReach(MAP_CHUNKS);
const crowdReads = (id: string): Set<string> => {
  const lookup = OFF + Math.max(KERB_READS, 2 * 16 + PIECE_REACH, BUILDING_OVERHANG);
  const near = MAP_CHUNKS.filter((c) => axisGap(c.bounds, boundsOf(id)) <= lookup).map((c) => c.id);
  return new Set([...near, ...groundReads(CITY.chunks, id, OFF + ACTOR_SPOT_SHIFT)]);
};
const json = (v: unknown): string => JSON.stringify(v);
const WITH_CROWD = MAP_CHUNKS.filter((c) => CROWD_CHUNKS[c.id] !== undefined).map((c) => c.id);

describe("a chunk's crowd alone (ADR-0115 B3c6d1e step 5, Z13)", () => {
  afterEach(() => {
    setLublinTables(CITY);
    vi.resetModules();
  });

  it.each(WITH_CROWD.map((id) => [id] as const))("gives chunk %s alone the city's crowd, reading only the chunks its points and rules give", async (id) => {
    const read = new Set<string>();
    let armed = false;
    const note = (c: string): void => void (armed && c !== id && read.add(c));
    const chunks = CITY.chunks.map((c) => (c.id === id ? c : new Proxy(c, { get: (t, k, r) => (typeof k === "string" && !["id", "district", "bounds"].includes(k) && note(c.id), Reflect.get(t, k, r) as unknown) })));
    const props = new Proxy(CITY.props, { get: (t, k, r) => (typeof k === "string" && MAP_CHUNKS.some((c) => c.id === k) && note(k), Reflect.get(t, k, r) as unknown) });
    setLublinTables({ ...CITY, chunks, props });
    vi.resetModules();
    const sp = (await import("../src/content/street-props")) as typeof StreetProps;
    sp.clearOfGame(0, 0, 1);
    for (const a of sp.GAME_ACTORS) void a.spawn.position.x;
    const crowd = (await import("../src/content/crowd")) as typeof Crowd;
    const seats = (await import("../src/content/crowd-seats")) as typeof CrowdSeats;
    const activity = (await import("../src/content/activity-spots")) as typeof ActivitySpots;
    armed = true;
    const alone = [crowd.crowdSpotsOf(id), seats.seatSpotsOf(id), activity.activitySpotsOf(id), crowd.crowdLanesOf(id), crowd.CROWD_CHUNKS[id]];
    expect(alone.map(json)).toEqual([crowdSpotsOf(id), seatSpotsOf(id), activitySpotsOf(id), crowdLanesOf(id), CROWD_CHUNKS[id]].map(json));
    const range = crowdReads(id);
    expect([...read].filter((c) => !range.has(c)).map((c) => `${c} ${axisGap(boundsOf(c), boundsOf(id)).toFixed(1)} m`)).toEqual([]);
  });

  it("lays a lane across a chunk's edge once, in its own chunk's list alone (the deptak, the Old Town)", () => {
    const outside = (b: Bounds, p: readonly [number, number]): boolean => p[0] < b.minX || p[0] > b.maxX || p[1] < b.minZ || p[1] > b.maxZ;
    const ids = MAP_CHUNKS.flatMap((c) => crowdLanesOf(c.id).map((l) => l.id));
    expect(ids.length).toBe(new Set(ids).size);
    expect([...ids].sort()).toEqual(crowdLanes().map((l) => l.id).sort());
    // The deptak's both ways across Krakowskie's middle edge, and the Old Town's across its own (x = 610).
    const across = MAP_CHUNKS.flatMap((c) => crowdLanesOf(c.id).filter((l) => l.points.some((p) => outside(c.bounds, p))).map((l) => `${l.id} in ${c.id}`));
    expect(across).toEqual(expect.arrayContaining(["krakowskie-1-0-0 in krakowskie-1-0", "krakowskie-2-0-0 in krakowskie-2-0", "stare-miasto-0-1-0 in stare-miasto-0-1"]));
    for (const lane of ["krakowskie-1-0-0", "krakowskie-2-0-0", "stare-miasto-0-1-0"]) expect(MAP_CHUNKS.filter((c) => crowdLanesOf(c.id).some((l) => l.id === lane)).length, lane).toBe(1);
  });
});
