import type { ActivityId, Vec3 } from "@seki/core";
import { KOI_CROWD_SPOTS } from "./interiors";
import { againstWall } from "./lublin/places";
import { MAP_CHUNKS } from "./lublin/sites";
import { w3 } from "./tessen-w3/site";
import { ground } from "./lublin/terrain";
import { SEAT_SPOTS, seatSpotsOf } from "./crowd-seats";
import { type CrowdSpot, type SpotSource, spotsIn } from "./crowd-spot";
import { RESIDENT_SPOT_SHIFT } from "./crowd-reach.generated";
import { FOODHALL_CROWD, PARKING_CROWD } from "./alchemia/crowd";
import { GALLERY_CROWD } from "./alchemia/shops";
import { ROOF_CROWD } from "./alchemia/roof-garden";
import { PLAZA_CROWD } from "./alchemia/front-plaza-cafe";
import { DEPTAK_CROWD } from "./alchemia/deptak-stalls";
import { DEPTAK_NIGHT_CROWD } from "./alchemia/deptak-night";
import { FRONT_CROWD } from "./alchemia/front-crowd";
import { lazy, lazyArray } from "./lazy";
import { TileMemo, ownChunk } from "./lublin/tile-memo";

/**
 * Where the crowd's residents stand (ADR-0041, ADR-0050), apart from its lanes (`crowd.ts`, which re-exports the list):
 * at the shop fronts, the counters, the market, the quay and the street furniture.
 */

/** The chunks of Lublin that hold the market (in Alchemia, ADR-0063) and the docks (ADR-0045). */
export const MARKET_CHUNK = "krakowskie-2-1";
export const DOCKS_CHUNK = "nabrzeze-1-1";

const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;
const NORTH = 0;
const SOUTH = Math.PI;

const spot = (chunk: string, at: Vec3, yaw: number, does: readonly [ActivityId, ...ActivityId[]], indoor = false): CrowdSpot =>
  indoor ? { chunk, at, yaw, does, indoor: true } : { chunk, at, yaw, does };

/** The chunk of Lublin holding a point (the first one, as streaming counts). */
const chunkOf = (x: number, z: number): string =>
  MAP_CHUNKS.find((c) => x >= c.bounds.minX && x <= c.bounds.maxX && z >= c.bounds.minZ && z <= c.bounds.maxZ)?.id ?? "";

/** A stander against the facade nearest to (x, z), facing away from it, in the chunk it ends up in; made on first use, by (x, z) (`SpotSource`). */
const wallSpot = (x: number, z: number, does: readonly [ActivityId, ...ActivityId[]]): SpotSource<CrowdSpot> => ({
  anchor: { x, z },
  make: lazy(() => {
    const w = againstWall(x, z, 0.45);
    return [spot(chunkOf(w.at.x, w.at.z), w.at, w.yaw, does)];
  }),
});

/** Spots given to `chunk`, made on first use (`SpotSource`). */
const given = (chunk: string, make: () => readonly CrowdSpot[]): SpotSource<CrowdSpot> => ({ chunk, make: lazy(make) });

const inDocks = (x: number, z: number): Vec3 => w3(x, 0, z);

/** The furniture's seats, by chunk (`crowd-seats.ts`): their place in the list. */
const SEATS = "seats";

/**
 * Where residents stand, by the sources they are made from, in the list's order (ADR-0115 B3c6d1c): making the list of
 * sources reads nothing of the map. See `CROWD_SPOTS`.
 */
export const CROWD_SPOT_SOURCES = lazy((): readonly (SpotSource<CrowdSpot> | typeof SEATS)[] => [
  wallSpot(300.6, -70.91, ["smoke", "phone"]),
  wallSpot(332.74, -72.33, ["phone", "lean"]),
  wallSpot(291, -95, ["talk"]),
  wallSpot(326.5, -93, ["lean", "smoke"]),
  wallSpot(344, -97, ["smoke", "phone"]),
  wallSpot(160.43, -58.26, ["talk", "phone"]),
  given("krakowskie-2-0", () => KOI_CROWD_SPOTS.map((s, i) => spot("krakowskie-2-0", s.at, s.yaw, i === 1 ? ["talk", "drink"] : i === 3 ? ["lean", "phone"] : ["drink"], true))),
  wallSpot(534.8, -60.97, ["lean", "smoke"]),
  wallSpot(570.69, -50.68, ["smoke", "phone"]),
  wallSpot(602.47, -99.27, ["phone", "lean"]),
  wallSpot(518.91, -58.47, ["smoke"]),
  wallSpot(592.44, -34.87, ["talk", "phone"]),
  // Alchemia's square (ADR-0063): two talking by Hana's cart, a smoker by the Arkady's landing, a few on the open square.
  given(MARKET_CHUNK, () => [
    spot(MARKET_CHUNK, ground(441, 71.5), WEST, ["talk"]),
    spot(MARKET_CHUNK, ground(442.2, 71.5), EAST, ["talk"]),
    spot(MARKET_CHUNK, ground(440.4, 84.4), WEST, ["smoke", "lean"]),
    spot(MARKET_CHUNK, ground(444, 64), NORTH, ["phone"]),
    spot(MARKET_CHUNK, ground(435.5, 75.5), SOUTH, ["phone", "lean"]),
    spot(MARKET_CHUNK, ground(445, 74.5), SOUTH, ["phone", "lean"]),
    spot(MARKET_CHUNK, ground(439.5, 76.8), NORTH, ["talk"]),
    spot(MARKET_CHUNK, ground(439.5, 78), SOUTH, ["talk"]),
    spot(MARKET_CHUNK, ground(433, 107), WEST, ["smoke"]),
    spot(MARKET_CHUNK, ground(436, 106), SOUTH, ["phone"]),
  ]),
  // In the food hall under the terrace (ADR-0074): at the counters and the shared tables.
  // And in its car park's P-1 under T0 (stage 4): the attendant, a technician, a guard.
  // And in the gallery's shops and at its atrium's balustrade (ADR-0093 O2).
  // And on its green roof's benches and at the atrium's balustrade there (O4).
  given(MARKET_CHUNK, () => [...FOODHALL_CROWD, ...PARKING_CROWD, ...GALLERY_CROWD, ...ROOF_CROWD]),
  given(DOCKS_CHUNK, () => [
    spot(DOCKS_CHUNK, inDocks(2530, 444.6), WEST, ["smoke", "lean"]),
    spot(DOCKS_CHUNK, inDocks(2585, 444.5), NORTH, ["phone"]),
    spot(DOCKS_CHUNK, inDocks(2580, 410), NORTH, ["lean", "smoke"]),
  ]),
  given("nabrzeze-0-1", () => [spot("nabrzeze-0-1", inDocks(2484, 436), SOUTH, ["talk", "phone"])]),
  // At the street furniture (ADR-0050): benches, café gardens, kiosks, bus shelters.
  SEATS,
  // On the square before Alchemia's front (C5): at its kiosks, at its tables, on the fountain's rim, last.
  // And at the deptak's kiosks and stalls on Lubartowska (C7).
  // And in the front's arcades, units, café and bar (ADR-0093 O5).
  // And at the yatai at the deptak's south end (22.11), last.
  given(MARKET_CHUNK, () => [...PLAZA_CROWD, ...DEPTAK_CROWD, ...FRONT_CROWD, ...DEPTAK_NIGHT_CROWD]),
]);

/**
 * Where residents stand: at the shop fronts of the deptak and the Rynek (out of the walkers'
 * way), at the Neon Koi counter, in the market and on the quay. Clear of the passers-by's spots
 * and the named characters. On first use (ADR-0115 B3b3b): the stands by the walls and the
 * furniture's seats read the map's buildings, terrain and furniture.
 */
export const CROWD_SPOTS: readonly CrowdSpot[] = lazyArray(() => CROWD_SPOT_SOURCES().flatMap((s) => (s === SEATS ? SEAT_SPOTS : s.make())));

const BOUNDS = new Map(MAP_CHUNKS.map((c) => [c.id, c.bounds]));
/** Made of the chunk, whose `CONTENT_REACH` row holds what its spots read round it: gone with its content (ADR-0115 B3c8b). */
const BY_CHUNK = new TileMemo<string, readonly CrowdSpot[]>();

/**
 * The spots of a chunk, as `CROWD_SPOTS` filtered to it, in its order (ADR-0115 B3c6d1c): the sources given to it, those
 * anchored within `RESIDENT_SPOT_SHIFT` of its bounds and its own seats, so they read the map round the chunk and no
 * other. Kept once made whole: a read that fails (a tile not in) keeps nothing and is made again next time.
 */
export const crowdSpotsOf = (chunk: string): readonly CrowdSpot[] => {
  let out = BY_CHUNK.get(chunk);
  if (!out) {
    const bounds = BOUNDS.get(chunk);
    out = CROWD_SPOT_SOURCES().flatMap((s) => (s === SEATS ? seatSpotsOf(chunk) : spotsIn([s], chunk, bounds, RESIDENT_SPOT_SHIFT)));
    BY_CHUNK.set(chunk, out, ownChunk(chunk));
  }
  return out;
};
