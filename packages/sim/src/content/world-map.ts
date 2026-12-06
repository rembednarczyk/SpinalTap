import { CAR_WASH_DETAIL } from "./car-wash-detail";
import { BRAMA_DETAIL, BRAMA_SOLIDS, GATE_DUMPSTER } from "./brama-detail";
import { CAR_WASH_SOLIDS } from "./district-car-wash";
import { CLINIC_DETAIL } from "./clinic-detail";
import { KOI_DETAIL } from "./koi-detail";
import { KOI_BACK_DETAIL, KOI_BACK_PROPS } from "./koi-back";
import { TRASA_DETAIL } from "./trasa-detail";
import { CAPSULE_DETAIL } from "./capsule-detail";
import { TESSEN_OFFICE_DETAIL } from "./tessen-w3/office-detail";
import { W3_BASEMENT_DETAIL } from "./tessen-w3/basement-detail";
import { W3_HALL_DETAIL } from "./tessen-w3/hall-detail";
import { W3_OUTSIDE_DETAIL } from "./tessen-w3/outside-dress";
import { METRO_DETAIL } from "./metro-detail";
import { SHELTER_DETAIL } from "./alchemia/shelter-detail";
import { PAVILION_ROOF_DETAIL } from "./alchemia/pavilion-roof-dress";
import { P2_DETAIL } from "./alchemia/p2-detail";
import { P1_DRESSING, P2_TUNNEL_DRESSING, SHELTER_DRESSING, TESSEN_OFFICE_DRESSING, W3_HALL_DRESSING } from "./room-dressing-rooms";
import { PLAC_LITEWSKI_DETAIL } from "./plac-litewski-detail";
import { RYNEK_DETAIL, RYNEK_FURNITURE } from "./rynek-detail";
import { GRODZKA_DETAIL, GRODZKA_SOLIDS } from "./grodzka-detail";
import { DEPTAK_DETAIL, DEPTAK_SOLIDS } from "./deptak-detail";
import { PLAC_ZAMKOWY_DETAIL, PLAC_ZAMKOWY_SIGNS } from "./plac-zamkowy-detail";
import { DWORZEC_DETAIL } from "./dworzec-detail";
import { FARA_BENCHES, PO_FARZE_DETAIL } from "./po-farze-detail";
import { LUBARTOWSKA_DETAIL, LUBARTOWSKA_FURNITURE } from "./lubartowska-detail";
import { KATEDRALNY_DETAIL } from "./katedralny-detail";
import { DWORZEC_METRO_DETAIL, HEBI_BULB_DETAIL, TARG_MARKET_DETAIL } from "./district-targ";
import { SHOP_DRESSING } from "./room-dressing-shops";
import { P1_DETAIL } from "./alchemia/p1-detail";
import { FOODHALL_DETAIL } from "./alchemia/foodhall-detail";
import { type TerrainGrid, type StreetPropItem, tileOfBounds, tileSlot } from "@seki/core";
import { type ActorDef, type NavGraph, type Rect, type StaticProp, lazyNav, mergeNav } from "./builders";
import { S7_STASHES } from "./district-m0";
import { KANAL_ALLEY_STASH, KANAL_SCENERY } from "./district-kanal";
import { type RoofStash, TARG_OVERPASS_STASH, TARG_ROOF_STASH } from "./alchemia/market";
import { DEVICES, type DeviceDef } from "./devices";
import { TRASA_PODZIEMNA_BOUNDS, TRASA_PODZIEMNA_CHUNK, TRASA_PODZIEMNA_PROPS, TRASA_PODZIEMNA_STASH } from "./kanal-underground";
import { METRO_STATIONS, type MetroStationDef } from "./metro";
import { METRO_NAV } from "./metro-nav";
import { CLINIC_DOOR, KOI_BACK_CUT, KOI_BACK_ROOM_PROPS, KOI_DOOR, S7_NAV } from "./interiors";
import { W3_BOUNDS, W3_CHUNK, W3_CUTS, W3_NAV, W3_PROPS, W3_SCENERY, W3_VAULTS } from "./tessen-w3";
import { type RoomCut, type SceneryItem, chunkBuildings, chunkScenery } from "./lublin/city";
import { BUILDING_CUTS, CLINIC_SITE, KOI_SITE, MAP_CHUNKS, chunkPassages } from "./lublin/sites";
import { spotAnchor } from "./lublin/places";
import { CAPSULE_DOOR, CAPSULE_PROPS, CAPSULE_SITE } from "./capsule-room";
import { ALCHEMIA_CENTRE, ALCHEMIA_CUTS, ALCHEMIA_PROPS, ALCHEMIA_VAULTS, ALCHEMIA_HALL_PROPS, ALCHEMIA_ROOF_PROPS, C7_PROPS, FRONT_GREEN_PROPS, FRONT_ROOM_MODELS, FRONT_PLAZA_PROPS, P1_CARS, P2_CARS, T1_DETAIL, T1_FURNITURE, T2_DETAIL, type P1Car, p1CarView, p2CarView } from "./alchemia";
import { alchemiaNav } from "./alchemia/nav";
import { METRO_DOOR_LINK } from "./alchemia/metro-door";
import type { GroundCut } from "../world/ground";
import type { GroundVault } from "../world/vault";
import { SHAPED_TERRAIN } from "./lublin/terrain";
import { GROUND_DECKS } from "./lublin/decks";
import type { GroundDeck } from "../world/deck";
import { furnitureProps } from "./lublin/furniture";
import { basinRimProps } from "./lublin/basins";
import { barrierProps } from "./lublin/barriers";
import { canopyScenery, chunkCanopies } from "./lublin/canopies";
import { WORLD_BARRIERS } from "./world-barriers";
import { STREET_PROPS_ON_WALLS } from "./lamps-on-walls";
import { GAME_ACTORS } from "./street-props";
import { GAME_SCENES, rectsMeet } from "./game-scenes";
import { parkedCars, parkedProp, parkedView } from "./parked-cars";
import { lazy, lazyArray } from "./lazy";

export { WORLD_STREET_PROPS } from "./street-props";
export { STREET_PROPS_ON_WALLS } from "./lamps-on-walls";
export { WORLD_BARRIERS } from "./world-barriers";

/** The districts of Lublin 2077 (ADR-0042); the ids are the game's from before the move. */
export const DISTRICTS = {
  "shinsekai-7": { name: "Krakowskie Przedmieście" },
  kanal: { name: "Stare Miasto" },
  targ: { name: "Podzamcze" },
  doki: { name: "Nabrzeże Bystrzycy" },
} as const;

export type DistrictId = keyof typeof DISTRICTS;

/**
 * The unit of world streaming: a rectangle of the map with everything placed in it.
 * `bounds` encloses the chunk's walkable area and props; streaming measures distance to it.
 */
export interface ChunkDef {
  readonly id: string;
  readonly district: DistrictId;
  readonly bounds: Rect;
  /**
   * The slot (`tileSlot`) of the map tile the chunk is filed in (ADR-0115 point 3): its entities take
   * that tile's ids (`TileEntityIds`). None for a chunk off the tiles (a test floor, W-3, Trasa
   * Podziemna), whose entities keep the schemes from before them.
   */
  readonly tile?: number;
  readonly props: readonly StaticProp[];
  readonly actors: readonly ActorDef[];
  /**
   * The chunk's terrain (ADR-0043): characters stand on it, rays stop on it. Neighbouring chunks
   * must give the same heights where their bounds meet. Without it the ground is y = 0.
   */
  readonly terrain?: TerrainGrid;
  /** Bridge decks over the terrain (ADR-0053) and the flights of steps hung off them (G-255): the ground there. */
  readonly decks?: readonly GroundDeck[];
  /**
   * Solids of the street (ADR-0050): the furniture a body stumbles on, drawn by the scenery.
   * Their ids come from the chunk's tile, or off the tiles from `STREET_ID_BASE`, not the allocator.
   */
  readonly street?: readonly StaticProp[];
  /**
   * Solids the game adds to the map after its own data (ADR-0063): the rooms cut into its buildings
   * (the capsule room: walls, ceiling, floor and furniture) and the buildings of 2077 on its empty
   * plots (Alchemia), drawn by the engine. Their ids come from the chunk's tile, or off the tiles
   * from `ROOM_ID_BASE`, not the allocator.
   */
  readonly rooms?: readonly StaticProp[];
  /**
   * The level graph of a world of its own (ADR-0021), given to the simulation instead of the city
   * (a test floor with stairs and decks): its chunks' graphs together. The city's chunks carry
   * none; theirs is `WORLD_NAV`.
   */
  readonly nav?: NavGraph;
  /**
   * Ground dug out to a floor of its own in the chunk (`GroundCut`, ADR-0074: the food hall of
   * Alchemia under its terrace): the ground of the simulation there, a hole in the drawn terrain.
   */
  readonly cuts?: readonly GroundCut[];
  /**
   * Rooms in the ground under the chunk's terrain (`GroundVault`, ADR-0074 stage 4: Alchemia's P-1
   * under its car park): the ground of the simulation for feet deep in them, the terrain whole over them.
   */
  readonly vaults?: readonly GroundVault[];
}

/** Horizontal distance from a point to a rectangle; 0 inside. */
export const distanceToRect = (x: number, z: number, r: Rect): number =>
  Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ));

/** The map chunk a piece of content belongs to: the first holding its point, or the nearest. */
const mapChunkOf = (x: number, z: number): string => {
  let best = MAP_CHUNKS[0]?.id ?? "";
  let bestD = Infinity;
  for (const c of MAP_CHUNKS) {
    const d = distanceToRect(x, z, c.bounds);
    if (d === 0) return c.id;
    if (d < bestD) {
      bestD = d;
      best = c.id;
    }
  }
  return best;
};

/**
 * The chunk a character of the content stands in, its key's (ADR-0115 B3b3): the chunk of the point its place was
 * asked for (`spotAnchor`), before the walls moved it, so the key needs no building of the map. On the map of 5.12
 * no character's chunk changes by it (a test pins it), so the keys and ids of the saves stay.
 */
export const actorChunkOf = (a: ActorDef): string => {
  const at = spotAnchor(a.spawn.position);
  return mapChunkOf(at.x, at.z);
};

/**
 * The rooms cut into the map's tenements, with their doors: the clinic and Neon Koi on
 * Krakowskie Przedmieście (ADR-0045), the capsule room on Jezuicka (ADR-0063).
 */
const ROOM_CUTS: readonly RoomCut[] = [
  { site: CLINIC_SITE, doors: [{ x: CLINIC_DOOR.at.x, width: CLINIC_DOOR.width, height: CLINIC_DOOR.height }] },
  // Neon Koi with its back room through the ground floor to the yard (`docs/lokacje/koi-podworko.md`).
  { site: KOI_SITE, doors: [{ x: KOI_DOOR.at.x, width: KOI_DOOR.width, height: KOI_DOOR.height }], back: KOI_BACK_CUT },
  { site: CAPSULE_SITE, doors: [{ x: CAPSULE_DOOR.at.x, width: CAPSULE_DOOR.width, height: CAPSULE_DOOR.height }] },
];

/** The chunk of the map holding the capsule room's door: its solids stream in with it. */
export const CAPSULE_CHUNK = mapChunkOf(CAPSULE_DOOR.at.x, CAPSULE_DOOR.at.z);
/** The chunk of the map holding Alchemia (ADR-0074): its solids stream in with it. */
export const ALCHEMIA_CHUNK = mapChunkOf(ALCHEMIA_CENTRE.x, ALCHEMIA_CENTRE.z);

/** A car in a bay of P-1 as a solid of the street, on P-1's floor (a parked car's, without the terrain under it). */
const p1CarProp = (c: P1Car): StaticProp => parkedProp({ ...c, chunk: ALCHEMIA_CHUNK }, c.y);

/** The chunk of the map holding Brama Krakowska's dumpster (its scene, ADR-0102). */
const BRAMA_CHUNK = mapChunkOf(GATE_DUMPSTER.x, GATE_DUMPSTER.z);

/**
 * Neon Koi's back room and its yard (`docs/lokacje/koi-podworko.md`, ADR-0102 point 5): in the district's props for
 * whoever reads its shapes (the crowd, the street's pieces), but streamed with the rooms cut into the map's buildings,
 * whose ids come from `ROOM_ID_BASE` and not the allocator (`stream-catalog.ts`). Among the content's props they moved
 * every later id, W-3's people's too, and with them fights far off (as the car wash's solids did, #956).
 */
const KOI_BACK_OWN = lazy((): readonly StaticProp[] => [...KOI_BACK_ROOM_PROPS, ...KOI_BACK_PROPS]);
const KOI_BACK_SET = lazy((): ReadonlySet<StaticProp> => new Set(KOI_BACK_OWN()));

/** The game's own solids in a chunk of the map, after its data (`ChunkDef.rooms`); Neon Koi's back last, so the ids before it stay. */
const roomsOf = (id: string): readonly StaticProp[] => [
  ...(id === CAPSULE_CHUNK ? CAPSULE_PROPS : []),
  ...(id === ALCHEMIA_CHUNK ? ALCHEMIA_PROPS : []),
  ...KOI_BACK_OWN().filter((p) => mapChunkOf(p.center.x, p.center.z) === id),
  ...(id === BRAMA_CHUNK ? BRAMA_SOLIDS : []),
];

/**
 * A map chunk's buildings as solids, made on first use (ADR-0114 E1b), with the passages through them: the hand-made
 * and the chunk's own from the map, as the import files a passage with its building (ADR-0115 B3c2b).
 */
const MAP_BUILDINGS: ReadonlyMap<string, () => readonly StaticProp[]> = new Map(MAP_CHUNKS.map((c) => [c.id, lazy(() => chunkBuildings(c, ROOM_CUTS, chunkPassages(c), BUILDING_CUTS))]));
const mapBuildings = (id: string): readonly StaticProp[] => MAP_BUILDINGS.get(id)?.() ?? [];

/**
 * A scene's props by the map's chunk under each, grouped in one pass the first time a chunk its site meets asks (ADR-0115
 * B3c2b); W-3's stream in its own chunk (ADR-0082) and Neon Koi's back with the rooms, so neither is grouped.
 */
const grouped: string[] = [];
const SCENE_PROPS = GAME_SCENES.map((s) =>
  lazy(() => {
    const out = new Map<string, StaticProp[]>();
    if (s.ownChunk) return out;
    grouped.push(s.name);
    for (const p of s.props) {
      if (KOI_BACK_SET().has(p)) continue;
      const id = mapChunkOf(p.center.x, p.center.z);
      const own = out.get(id);
      if (own) own.push(p);
      else out.set(id, [p]);
    }
    return out;
  }),
);
/** The scenes whose props have been grouped by chunk so far (for the tests: what a chunk's props make). */
export const gameScenesGroupedSoFar = (): readonly string[] => [...grouped];
const MAP_BOUNDS: ReadonlyMap<string, Rect> = new Map(MAP_CHUNKS.map((c) => [c.id, c.bounds]));

/**
 * The game's own props of a map chunk, in `GAME_PROPS`' order (no chunk's content): the scenes whose site meets its
 * bounds, as a prop's chunk holds its centre and the centre lies in its scene's site (tested).
 */
const MAP_GAME_PROPS = new Map<string, readonly StaticProp[]>();
const mapGameProps = (id: string): readonly StaticProp[] => {
  const known = MAP_GAME_PROPS.get(id);
  if (known) return known;
  const bounds = MAP_BOUNDS.get(id);
  const own = bounds ? GAME_SCENES.flatMap((s, i) => (rectsMeet(s.site, bounds) ? (SCENE_PROPS[i]!().get(id) ?? []) : [])) : [];
  MAP_GAME_PROPS.set(id, own);
  return own;
};

/**
 * A chunk's props of the game's own (ADR-0115 B2): its `props` without the map's buildings, made
 * without them and without anything else of the chunk's content. The map's game layer (the city
 * map's decks, links and water) needs no more: a building of the map is drawn by its outline.
 */
export const gamePropsOf = (id: string): readonly StaticProp[] => (id === W3_CHUNK ? W3_PROPS : id === TRASA_PODZIEMNA_CHUNK ? TRASA_PODZIEMNA_PROPS : mapGameProps(id));

/** The solids of a map chunk's street, in the order their ids are reserved in (`STREET_ID_BASE`). */
const streetOf = (c: (typeof MAP_CHUNKS)[number]): StaticProp[] => [
  ...furnitureProps(STREET_PROPS_ON_WALLS[c.id] ?? []),
  ...basinRimProps(c),
  ...parkedCars().filter((p) => p.chunk === c.id).map(parkedProp),
  // The cars in the bays of Alchemia's P-1 (ADR-0074 stage 4), after the street's, so their ids stay.
  ...(c.id === ALCHEMIA_CHUNK ? P1_CARS.map(p1CarProp) : []),
  // The map's walls, fences and hedges (ADR-0077) last, so the ids before them stay.
  ...barrierProps(WORLD_BARRIERS[c.id] ?? []),
  // The car wash scene's solids (ADR-0102 point 5) after them, so every street id before them stays.
  ...CAR_WASH_SOLIDS.filter((p) => mapChunkOf(p.center.x, p.center.z) === c.id),
  // T1's café garden and bin (its scene, ADR-0102), last, so the ids before them stay.
  ...(c.id === ALCHEMIA_CHUNK ? furnitureProps(T1_FURNITURE) : []),
  // The Rynek's drinks machine and Grodzka's lantern (its scene, ADR-0102), last, so the ids before them stay.
  ...furnitureProps(RYNEK_FURNITURE.filter((p) => mapChunkOf(p.x, p.z) === c.id)),
  // Grodzka's traders' table, the Lantern of Memory and the bus stop's sign (its scene, ADR-0102), last, so the ids before them stay.
  ...GRODZKA_SOLIDS.filter((p) => mapChunkOf(p.center.x, p.center.z) === c.id),
  // The deptak's counter on Neon Koi, Nobu's bench and the lantern over Koi's door (its scene, ADR-0102), last, so the ids before them stay.
  ...DEPTAK_SOLIDS.filter((p) => mapChunkOf(p.center.x, p.center.z) === c.id),
  // Plac po Farze's benches by the telescope (its scene, ADR-0102), last, so the ids before them stay.
  ...furnitureProps(FARA_BENCHES.filter((p) => mapChunkOf(p.x, p.z) === c.id)),
  // Lubartowska's 24-hour kiosk by the Hebi group (its scene, ADR-0102), last, so the ids before it stay.
  ...furnitureProps(LUBARTOWSKA_FURNITURE.filter((p) => mapChunkOf(p.x, p.z) === c.id)),
  // The map's roofs on posts (G-063), last, so the ids before them stay.
  ...chunkCanopies(c),
  // Plac Zamkowy's neon on the metro pavilion (its card, §13), last, so the ids before it stay.
  ...PLAC_ZAMKOWY_SIGNS.filter((p) => mapChunkOf(p.center.x, p.center.z) === c.id),
];

/**
 * Every chunk of the city (ADR-0045): Lublin's chunks from the map, each with the map's
 * buildings as solids and the game's props and characters that stand in it, on the shaped
 * terrain. The order is the creation order (and, within a map tile, the order its chunks' entity ids run in).
 */
export const WORLD_CHUNKS: readonly ChunkDef[] = [
  ...MAP_CHUNKS.map((c): ChunkDef => {
    // A ghost (PoEAA Lazy Load, ADR-0114 E1b): id, bounds and characters at once, the solids on first read; the
    // terrain, decks and rooms too (ADR-0115 B3b3b2c), each undefined where the chunk has none. The ground of the
    // simulation copies them once (`GroundField`), so its lookups read no getter.
    const props = lazy(() => [...mapBuildings(c.id), ...gamePropsOf(c.id)]);
    const street = lazy(() => streetOf(c));
    const terrain = lazy(() => SHAPED_TERRAIN.get(c.id));
    const decks = lazy(() => {
      const own = GROUND_DECKS.get(c.id) ?? [];
      return own.length > 0 ? own : undefined;
    });
    const rooms = lazy(() => {
      const own = roomsOf(c.id);
      return own.length > 0 ? own : undefined;
    });
    const tile = tileOfBounds(c.bounds);
    return {
      id: c.id,
      district: c.district,
      bounds: c.bounds,
      // Filed in the tile under its centre, as the index holds it (ADR-0115 commit 7): its entities take that tile's ids.
      tile: tileSlot(tile.col, tile.row),
      get props() {
        return props();
      },
      actors: GAME_ACTORS.filter((a) => actorChunkOf(a) === c.id),
      get terrain() {
        return terrain();
      },
      get decks() {
        return decks();
      },
      get street() {
        return street();
      },
      get rooms() {
        return rooms();
      },
      ...(c.id === ALCHEMIA_CHUNK ? { cuts: ALCHEMIA_CUTS, vaults: ALCHEMIA_VAULTS } : {}),
    };
  }),
  // Trasa Podziemna (ADR-0048): a chunk of its own over the cellars, last in the table, so it
  // streams in only near the Trybunał and the ground and the district there stay the Rynek's.
  // W-3 (ADR-0082): its hall's boxes, tower, pipeline, quay and fences' solids in one chunk over the
  // Nabrzeże's, after them, so they stream in together from anywhere along the site.
  // Its basement and culvert lie in the ground under the hall and the terrace (stage 2): dug shafts and rooms in the ground.
  { id: W3_CHUNK, district: "doki", bounds: W3_BOUNDS, props: W3_PROPS, actors: [], cuts: W3_CUTS, vaults: W3_VAULTS },
  { id: TRASA_PODZIEMNA_CHUNK, district: "kanal", bounds: TRASA_PODZIEMNA_BOUNDS, props: TRASA_PODZIEMNA_PROPS, actors: [] },
];

/** A room's detail (ADR-0098) as a view of the scenery, in the chunk of its first piece. */
const roomDetail = (items: readonly StreetPropItem[]): SceneryItem => ({ chunk: mapChunkOf(items[0]!.x, items[0]!.z), view: { kind: "street-props", items }, at: { x: 0, y: 0, z: 0 } });

/**
 * The rooms' detail built by Blender after their cards (ADR-0098), one view a room in the order the rooms
 * came: the scenery's last views, so every id before them stays (a new room goes last). The scenes of the
 * locations' cards (ADR-0102) go the same way: Plac Litewski's wreck and its night.
 */
export const ROOM_DETAIL_SCENERY: readonly SceneryItem[] = lazyArray(() => [roomDetail(KOI_DETAIL), roomDetail(CLINIC_DETAIL), roomDetail(TESSEN_OFFICE_DETAIL), roomDetail(TRASA_DETAIL), roomDetail(CAPSULE_DETAIL), roomDetail(W3_BASEMENT_DETAIL), roomDetail(W3_HALL_DETAIL), ...METRO_DETAIL.map(roomDetail), roomDetail(SHELTER_DETAIL), roomDetail(P2_DETAIL), roomDetail(P1_DETAIL), roomDetail(FOODHALL_DETAIL), roomDetail(P2_TUNNEL_DRESSING), roomDetail(TESSEN_OFFICE_DRESSING), roomDetail(SHOP_DRESSING), roomDetail(SHELTER_DRESSING), roomDetail(P1_DRESSING), roomDetail(W3_HALL_DRESSING), roomDetail(CAR_WASH_DETAIL), roomDetail(KOI_BACK_DETAIL), roomDetail(PLAC_LITEWSKI_DETAIL), roomDetail(PAVILION_ROOF_DETAIL), roomDetail(BRAMA_DETAIL), roomDetail(T1_DETAIL), roomDetail(T2_DETAIL), roomDetail(RYNEK_DETAIL), roomDetail(GRODZKA_DETAIL), roomDetail(DEPTAK_DETAIL), roomDetail(W3_OUTSIDE_DETAIL), roomDetail(PLAC_ZAMKOWY_DETAIL), roomDetail(DWORZEC_DETAIL), roomDetail(PO_FARZE_DETAIL), roomDetail(LUBARTOWSKA_DETAIL), ...(KATEDRALNY_DETAIL.length > 0 ? [roomDetail(KATEDRALNY_DETAIL)] : []), ...(TARG_MARKET_DETAIL.length > 0 ? [roomDetail(TARG_MARKET_DETAIL)] : []), ...(HEBI_BULB_DETAIL.length > 0 ? [roomDetail(HEBI_BULB_DETAIL)] : []), ...(DWORZEC_METRO_DETAIL.length > 0 ? [roomDetail(DWORZEC_METRO_DETAIL)] : [])]);

/** The views of the scenery's list (ADR-0115 A2): a chunk's in the list's order, or the whole list. */
export interface SceneryParts {
  /** A chunk's views in the whole list's order: what the catalog streams in with the chunk. */
  of(chunk: string): readonly SceneryItem[];
  /** Every view in the list's order: the whole city. */
  all(): readonly SceneryItem[];
}

/** A part of the list made per chunk: a chunk's views on its first read, the chunks in the table's order. */
const perChunk = (make: (c: (typeof MAP_CHUNKS)[number]) => readonly SceneryItem[]): SceneryParts => {
  const byId = new Map(MAP_CHUNKS.map((c) => [c.id, lazy(() => make(c))] as const));
  return { of: (chunk) => byId.get(chunk)?.() ?? [], all: () => MAP_CHUNKS.flatMap((c) => byId.get(c.id)!()) };
};

/** A stray view is told on the console (no port for it: the scenery is presentation), as the tiles' overflow is. */
const report = (message: string): void => (globalThis as { console?: { error(m: string): void } }).console?.error(message);

/**
 * A part of the list made whole (the game's own scenes, the parked cars), handed out by the chunk each view names.
 * A view naming a chunk that is not one of `chunks` never comes in: once the catalog read the whole list and threw
 * on it (ADR-0115 commit 4), per chunk no chunk asks for it. It is told once a part, at the first hand-out, on the
 * console; the game goes on as it would without it (ADR-0115 C1, #1377).
 */
export const listedScenery = (make: () => readonly SceneryItem[], chunks: () => readonly { readonly id: string }[] = () => MAP_CHUNKS): SceneryParts => {
  const all = lazy(make);
  const byChunk = lazy(() => {
    const out = new Map<string, SceneryItem[]>();
    for (const s of all()) {
      const views = out.get(s.chunk);
      if (views) views.push(s);
      else out.set(s.chunk, [s]);
    }
    const known = new Set(chunks().map((c) => c.id));
    const stray = [...out].filter(([c]) => !known.has(c));
    if (stray.length > 0) report(`scenery: ${stray.map(([c, v]) => `${v.length} view(s) name chunk ${c}`).join(", ")}, which the map's chunks lack; they never come in (ADR-0115)`);
    return out;
  });
  return { of: (chunk) => byChunk().get(chunk) ?? [], all };
};
const listed = (make: () => readonly SceneryItem[]): SceneryParts => listedScenery(make);

const AT_ORIGIN = { x: 0, y: 0, z: 0 } as const;

/** A street-props view of the game's own in Alchemia's chunk. */
const alchemiaProps = (items: readonly StreetPropItem[]): SceneryItem => ({ chunk: ALCHEMIA_CHUNK, view: { kind: "street-props", items }, at: AT_ORIGIN });

/**
 * The parts of what the renderer draws of the city for good (ADR-0045), in the list's order: each chunk's
 * terrain, surfaces, markings and buildings, the game's buildings, the furniture, the cars, the barriers and
 * the game's scenes. A part per chunk computes only the chunks asked for (Lazy Load, PoEAA). The game's own
 * scenes are short lists made whole; the parked cars too, until they are laid per tile (ADR-0115 point 8).
 */
export const sceneryParts = (): SceneryParts => {
  const parts: readonly SceneryParts[] = [
    // Each chunk's roofs on posts (G-063) after its buildings, drawn as buildings lifted to their soffits.
    perChunk((c) => [...chunkScenery(c, mapBuildings(c.id)), ...canopyScenery(c)]),
    // The game's own buildings drawn with the city: the covered footbridge over Grodzka (ADR-0048).
    listed(() => KANAL_SCENERY.map((s): SceneryItem => ({ chunk: mapChunkOf(s.at.x, s.at.z), view: s.view, at: s.at }))),
    // The furniture (ADR-0050), so the views above keep their scenery ids.
    perChunk((c) => [{ chunk: c.id, view: { kind: "street-props", items: STREET_PROPS_ON_WALLS[c.id] ?? [] }, at: AT_ORIGIN }]),
    // The parked cars (ADR-0050), each drawn where it stands.
    listed(() => parkedCars().map((p, i): SceneryItem => ({ chunk: p.chunk, view: parkedView(p), at: { x: p.x, y: p.y, z: p.z }, yaw: p.yaw, parked: i }))),
    // And those in the bays of Alchemia's P-1 under its car park (ADR-0074 stage 4).
    listed(() => P1_CARS.map((p): SceneryItem => ({ chunk: ALCHEMIA_CHUNK, view: p1CarView(p), at: { x: p.x, y: p.y, z: p.z }, yaw: p.yaw }))),
    // The map's walls, fences and hedges (ADR-0077), drawn with the furniture, last so the ids above stay.
    perChunk((c) => {
      const items = WORLD_BARRIERS[c.id];
      return items ? [{ chunk: c.id, view: { kind: "street-props", items }, at: AT_ORIGIN }] : [];
    }),
    // W-3's paving, its hall's walls and its fences (ADR-0082), after the city's, so its ids stay.
    listed(() => W3_SCENERY.map((s): SceneryItem => ({ chunk: mapChunkOf(s.in.x, s.in.z), view: s.view, at: s.at }))),
    // The cars on P-2's pallets (19.11, once boxes of its mesh), last so every id above stays.
    listed(() => P2_CARS.map((p): SceneryItem => ({ chunk: ALCHEMIA_CHUNK, view: p2CarView(p), at: { x: p.x, y: p.y, z: p.z }, yaw: p.yaw }))),
    listed(() => [
      // Alchemia's roof green (C2, 19.11): the game's trees, planters and shrubs, last so every id above stays.
      alchemiaProps(FRONT_GREEN_PROPS),
      // The gallery's shops (ADR-0093 O2): the game's machines, cabinets and shrubs in them and their sellers, last;
      // with the food hall's machines and bins and P0's benches and planters by its fountain (O3).
      alchemiaProps(ALCHEMIA_HALL_PROPS),
      // The green roof's trees, shrubs, benches, park lamps and planters (ADR-0093 O4), last so every id above stays.
      alchemiaProps(ALCHEMIA_ROOF_PROPS),
      // The square before the front (C5, 19.11): the game's drinks machines, bins, bench, planters, tree and the kiosks' sellers, last.
      alchemiaProps(FRONT_PLAZA_PROPS),
      // The deptak's stalls' sellers and crates and the people on the front's terraces (C7, 20.11).
      alchemiaProps(C7_PROPS),
      // The game's machines, benches and planters in the front's arcades, its units' models and sellers, the café's and the bar's people (ADR-0093 O5), last.
      alchemiaProps(FRONT_ROOM_MODELS),
    ]),
    // The rooms' detail built by Blender after their cards (ADR-0098), last so every id above stays.
    listed(() => ROOM_DETAIL_SCENERY),
  ];
  return { of: (chunk) => parts.flatMap((p) => p.of(chunk)), all: () => parts.flatMap((p) => p.all()) };
};

/** The game's scenery: the catalog reads it per chunk and `WORLD_SCENERY` whole, the very same views in both. */
const WORLD_SCENERY_PARTS = sceneryParts();

/** A map chunk's views of the scenery in the order of `WORLD_SCENERY`, the very views it holds (ADR-0115 A2). */
export const worldSceneryOf = (chunk: string): readonly SceneryItem[] => WORLD_SCENERY_PARTS.of(chunk);

/**
 * What the renderer draws of the city for good (ADR-0045): the shaped terrain, the surfaces and
 * the buildings of every chunk, whether the chunk is streamed in or not. The buildings' props
 * carry `scenery`, so their entities are solids without a view. Made on first use (ADR-0114 E1b).
 * The whole city: the game streams it per chunk (`worldSceneryOf`, ADR-0115 A2), and only who
 * frames the whole city reads it all (the patrols' and drones' worlds, the furniture's fixed
 * blocks, the rooms' sounds, the tools).
 */
export const WORLD_SCENERY: readonly SceneryItem[] = lazyArray(() => WORLD_SCENERY_PARTS.all());

/** Cameras and hackable devices (ADR-0029); each one names its chunk above. */
export const WORLD_DEVICES: readonly DeviceDef[] = DEVICES;

/** Metro platforms (ADR-0034); each one names its chunk above. */
export const WORLD_METRO: readonly MetroStationDef[] = METRO_STATIONS;

/**
 * Level graph of the whole city (ADR-0021): W-3's tower, roof and pipe walk (ADR-0082),
 * the interiors of Krakowskie Przedmieście (ADR-0038), the metro's stairs (ADR-0071) and
 * Alchemia's food hall under its terrace (ADR-0074). The streets themselves are one level
 * on the terrain. Made on the first call (ADR-0115 B3b3b2c): the metro's nodes stand on the
 * terrain. A plain graph, for the streamer and the level search, which walk it each step.
 */
export const worldNav = lazy((): NavGraph => mergeNav(W3_NAV, S7_NAV, METRO_NAV, alchemiaNav(), METRO_DOOR_LINK));

/** The city's level graph (`worldNav`) for the readers that look once: its nodes and edges made on their first read. */
export const WORLD_NAV: NavGraph = lazyNav(worldNav);

/** Stashes placed once when the player first comes near: on roofs (ADR-0021), in alleys and dead ends (ADR-0026). */
export const WORLD_STASHES: readonly RoofStash[] = [TARG_ROOF_STASH, ...S7_STASHES, KANAL_ALLEY_STASH, TARG_OVERPASS_STASH, TRASA_PODZIEMNA_STASH];

/** First chunk (in table order) whose bounds contain the point. */
export const chunkAt = (x: number, z: number, chunks: readonly ChunkDef[] = WORLD_CHUNKS): ChunkDef | null =>
  chunks.find((c) => distanceToRect(x, z, c.bounds) === 0) ?? null;
