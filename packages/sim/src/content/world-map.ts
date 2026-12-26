import { OFF_TILE_PROP_COUNTS } from "./off-tile-counts.generated";
import { BRAMA_SOLIDS, GATE_DUMPSTER } from "./brama-detail";
import { CAR_WASH_SOLIDS } from "./district-car-wash";
import { KOI_BACK_PROPS } from "./koi-back";
import { RYNEK_FURNITURE } from "./rynek-detail";
import { GRODZKA_SOLIDS } from "./grodzka-detail";
import { DEPTAK_SOLIDS } from "./deptak-detail";
import { PLAC_ZAMKOWY_SIGNS } from "./plac-zamkowy-detail";
import { FARA_BENCHES } from "./po-farze-detail";
import { LUBARTOWSKA_FURNITURE } from "./lubartowska-detail";
import { PLAC_LITEWSKI_FURNITURE } from "./plac-litewski-detail";
import { type GroundPoint, type TerrainGrid, type StreetPropItem, tileOfBounds, tileSlot } from "@seki/core";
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
import { ROOM_DETAILS, ROOM_DETAIL_PARTS } from "./room-detail-scenery";
import { MAP_BOUNDS, type SceneryParts, chunkOwnScenery, distanceToRect, joinedScenery, mapChunkOf, sitedScenery } from "./scenery-sites";
import { type RoomCut, type SceneryItem, chunkBuildings, chunkScenery } from "./lublin/city";
import { BUILDING_CUTS, CLINIC_SITE, KOI_SITE, MAP_CHUNKS, chunkPassages } from "./lublin/sites";
import { spotAnchor } from "./lublin/places";
import { CAPSULE_DOOR, CAPSULE_PROPS, CAPSULE_SITE } from "./capsule-room";
import { ALCHEMIA_CENTRE, ALCHEMIA_CUTS, ALCHEMIA_PROPS, ALCHEMIA_VAULTS, ALCHEMIA_HALL_PROPS, ALCHEMIA_ROOF_PROPS, C7_PROPS, FRONT_GREEN_PROPS, FRONT_ROOM_MODELS, FRONT_PLAZA_PROPS, P1_CARS, P2_CARS, T1_FURNITURE, type P1Car, p1CarView, p2CarView } from "./alchemia";
import { alchemiaNav } from "./alchemia/nav";
import { METRO_DOOR_LINK } from "./alchemia/metro-door";
import type { CoverPoint } from "./cover-point";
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
import { parkedCarsOf, parkedPlace, parkedProp, parkedView } from "./parked-cars";
import { lazy, lazyArray, lazyHeld } from "./lazy";

export { WORLD_STREET_PROPS } from "./street-props";
export { STREET_PROPS_ON_WALLS } from "./lamps-on-walls";
export { WORLD_BARRIERS } from "./world-barriers";
export { ROOM_DETAIL_SCENERY } from "./room-detail-scenery";
export { distanceToRect, type SceneryParts } from "./scenery-sites";

/** The districts of Lublin 2077 (ADR-0042); the ids are the game's from before the move. */
export const DISTRICTS = {
  "shinsekai-7": { name: "Krakowskie Przedmieście" },
  kanal: { name: "Stare Miasto" },
  targ: { name: "Podzamcze" },
  doki: { name: "Nabrzeże Bystrzycy" },
  // The raw pilot of ADR-0114 E5: a sketch card (`docs/lokacje/dzielnica-czechowka.md`), no content of its own yet.
  czechowka: { name: "Dolina Czechówki" },
  // Raw after the pilot (ADR-0114): a sketch card (`docs/lokacje/dzielnica-podwale.md`), no content of its own yet.
  podwale: { name: "Podwale" },
  // Raw after Podwale (ADR-0114): a sketch card (`docs/lokacje/dzielnica-niecala.md`), no content of its own yet.
  niecala: { name: "Niecała" },
  // Raw (ADR-0114, after Podwale): a sketch card (`docs/lokacje/dzielnica-chopina.md`), no content of its own yet.
  chopina: { name: "Chopina" },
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
   * The cover points of a world of its own (ADR-0089 stage 7a, ADR-0144: the arena's), beside the
   * city's. The city's chunks carry none; theirs are `COVER_POINTS`.
   */
  readonly cover?: readonly CoverPoint[];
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
  /**
   * How many props the chunk has, known without reading them (ADR-0115 B3c6d1b): baked by `pnpm map:bake` for the
   * chunks off the tiles (W-3, Trasa Podziemna), so the stream catalog takes their ids at once and reads the props,
   * W-3's on the quay's terrain, only when the chunk is first asked for. Without it the catalog reads them at once.
   */
  readonly propCount?: number;
}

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

type MapChunk = (typeof MAP_CHUNKS)[number];
const centre = (p: StaticProp): GroundPoint => p.center;
const spot = (i: StreetPropItem): GroundPoint => i;
/**
 * The scenes of the locations' cards (ADR-0102) whose solids join a chunk's street, each with its card's site (the
 * rooms' detail's, `ROOM_DETAILS`): a rectangle that holds the point of every solid (tested), so a chunk makes a scene's
 * list only when its bounds meet the site (ADR-0115 B3c6d1c), as `mapGameProps` takes the game's scenes: the car wash's
 * solids stand on Krakowskie's terrain, and a chunk of the quay reads none of it. Pattern: Spatial Partition with a
 * broad phase over the scenes' boxes (Nystrom, "Game Programming Patterns").
 */
export const STREET_SCENES = {
  "koi-back": () => KOI_BACK_OWN.map(centre),
  "car-wash": () => CAR_WASH_SOLIDS.map(centre),
  rynek: () => RYNEK_FURNITURE.map(spot),
  grodzka: () => GRODZKA_SOLIDS.map(centre),
  deptak: () => DEPTAK_SOLIDS.map(centre),
  "po-farze": () => FARA_BENCHES.map(spot),
  lubartowska: () => LUBARTOWSKA_FURNITURE.map(spot),
  "plac-zamkowy": () => PLAC_ZAMKOWY_SIGNS.map(centre),
  "plac-litewski": () => PLAC_LITEWSKI_FURNITURE.map(spot),
} as const satisfies Record<string, () => readonly GroundPoint[]>;
/** The cards whose sites hold a scene: its own, Neon Koi's back the bar's and the yard's (its doors open on the bar). */
const SCENE_CARDS: Partial<Record<keyof typeof STREET_SCENES, readonly string[]>> = { "koi-back": ["koi", "koi-back"] };
/** A scene's site: its cards' together. */
export const streetSceneSite = (name: keyof typeof STREET_SCENES): Rect => {
  const sites = (SCENE_CARDS[name] ?? [name]).map((card) => ROOM_DETAILS.find((r) => r.name === card)!.site);
  return { minX: Math.min(...sites.map((r) => r.minX)), maxX: Math.max(...sites.map((r) => r.maxX)), minZ: Math.min(...sites.map((r) => r.minZ)), maxZ: Math.max(...sites.map((r) => r.maxZ)) };
};
/** What of a scene's list stands in chunk `c` (the chunk of each one's point): none made for a chunk off the scene's site. */
const sceneIn = <T>(name: keyof typeof STREET_SCENES, list: readonly T[], at: (t: T) => GroundPoint, id: string): T[] => {
  const bounds = MAP_BOUNDS.get(id);
  return bounds && rectsMeet(streetSceneSite(name), bounds)
    ? list.filter((t) => {
        const p = at(t);
        return mapChunkOf(p.x, p.z) === id;
      })
    : [];
};

/**
 * Neon Koi's back room and its yard (`docs/lokacje/koi-podworko.md`, ADR-0102 point 5): in the district's props for
 * whoever reads its shapes (the crowd, the street's pieces), but streamed with the rooms cut into the map's buildings,
 * whose ids come from `ROOM_ID_BASE` and not the allocator (`stream-catalog.ts`). Among the content's props they moved
 * every later id, W-3's people's too, and with them fights far off (as the car wash's solids did, #956).
 */
const KOI_BACK_OWN: readonly StaticProp[] = lazyArray(() => [...KOI_BACK_ROOM_PROPS, ...KOI_BACK_PROPS]);
const KOI_BACK_SET = lazy((): ReadonlySet<StaticProp> => new Set(KOI_BACK_OWN));

/** The game's own solids in a chunk of the map, after its data (`ChunkDef.rooms`); Neon Koi's back last, so the ids before it stay (made for a chunk its site meets alone, `sceneIn`). */
const roomsOf = (id: string): readonly StaticProp[] => [
  ...(id === CAPSULE_CHUNK ? CAPSULE_PROPS : []),
  ...(id === ALCHEMIA_CHUNK ? ALCHEMIA_PROPS : []),
  ...sceneIn("koi-back", KOI_BACK_OWN, centre, id),
  ...(id === BRAMA_CHUNK ? BRAMA_SOLIDS : []),
];

/**
 * A map chunk's buildings as solids, made on first use (ADR-0114 E1b), with the passages through them: the hand-made
 * and the chunk's own from the map, as the import files a passage with its building (ADR-0115 B3c2b).
 */
const MAP_BUILDINGS: ReadonlyMap<string, () => readonly StaticProp[]> = new Map(MAP_CHUNKS.map((c) => [c.id, lazyHeld(c.id, () => chunkBuildings(c, ROOM_CUTS, chunkPassages(c), BUILDING_CUTS))]));
const mapBuildings = (id: string): readonly StaticProp[] => MAP_BUILDINGS.get(id)?.() ?? [];

/**
 * A scene's props by the map's chunk under each, grouped in one pass the first time a chunk its site meets asks (ADR-0115
 * B3c2b); W-3's stream in its own chunk (ADR-0082) and Neon Koi's back with the rooms, so neither is grouped. Only a
 * scene whose site meets Neon Koi's back's asks which of its props are the back's (B3c6d1e step 5): a prop's centre lies
 * in its scene's site and the back's in the back's (both tested), so no other scene holds one, and the Old Town's scene
 * no longer makes the back's props on Krakowskie's terrain. Kept when a tile leaves (ADR-0115 B3c8b): the game's own
 * props, grouped by the chunks' bounds from the index, nothing of a tile's content but their heights, lazy points that
 * keep their numbers alone (`lazy.ts`), as `MAP_GAME_PROPS` below.
 */
const grouped: string[] = [];
const NO_PROPS: ReadonlySet<StaticProp> = new Set();
const SCENE_PROPS = GAME_SCENES.map((s) =>
  lazy(() => {
    const out = new Map<string, StaticProp[]>();
    if (s.ownChunk) return out;
    grouped.push(s.name);
    const back = rectsMeet(s.site, streetSceneSite("koi-back")) ? KOI_BACK_SET() : NO_PROPS;
    for (const p of s.props) {
      if (back.has(p)) continue;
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

/**
 * The game's own props of a map chunk, in `GAME_PROPS`' order (no chunk's content): the scenes whose site meets its
 * bounds, as a prop's chunk holds its centre and the centre lies in its scene's site (tested). Kept when a tile leaves,
 * as `SCENE_PROPS` (ADR-0115 B3c8b).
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
const streetOf = (c: MapChunk): StaticProp[] => [
  ...furnitureProps(STREET_PROPS_ON_WALLS[c.id] ?? []),
  ...basinRimProps(c),
  ...parkedCarsOf(c.id).map((p) => parkedProp(p, undefined, true)),
  // The cars in the bays of Alchemia's P-1 (ADR-0074 stage 4), after the street's, so their ids stay.
  ...(c.id === ALCHEMIA_CHUNK ? P1_CARS.map(p1CarProp) : []),
  // The map's walls, fences and hedges (ADR-0077) last, so the ids before them stay.
  ...barrierProps(WORLD_BARRIERS[c.id] ?? []),
  // The car wash scene's solids (ADR-0102 point 5) after them, so every street id before them stays.
  ...sceneIn("car-wash", CAR_WASH_SOLIDS, centre,c.id),
  // T1's café garden and bin (its scene, ADR-0102), last, so the ids before them stay.
  ...(c.id === ALCHEMIA_CHUNK ? furnitureProps(T1_FURNITURE) : []),
  // The Rynek's drinks machine and Grodzka's lantern (its scene, ADR-0102), last, so the ids before them stay.
  ...furnitureProps(sceneIn("rynek", RYNEK_FURNITURE, spot,c.id)),
  // Grodzka's traders' table, the Lantern of Memory and the bus stop's sign (its scene, ADR-0102), last, so the ids before them stay.
  ...sceneIn("grodzka", GRODZKA_SOLIDS, centre,c.id),
  // The deptak's counter on Neon Koi, Nobu's bench and the lantern over Koi's door (its scene, ADR-0102), last, so the ids before them stay.
  ...sceneIn("deptak", DEPTAK_SOLIDS, centre,c.id),
  // Plac po Farze's benches by the telescope (its scene, ADR-0102), last, so the ids before them stay.
  ...furnitureProps(sceneIn("po-farze", FARA_BENCHES, spot,c.id)),
  // Lubartowska's 24-hour kiosk by the Hebi group (its scene, ADR-0102), last, so the ids before it stay.
  ...furnitureProps(sceneIn("lubartowska", LUBARTOWSKA_FURNITURE, spot,c.id)),
  // The map's roofs on posts (G-063), last, so the ids before them stay.
  ...chunkCanopies(c),
  // Plac Zamkowy's neon on the metro pavilion (its card, §13), last, so the ids before it stay.
  ...sceneIn("plac-zamkowy", PLAC_ZAMKOWY_SIGNS, centre,c.id),
  // Plac Litewski's market stall and its crates (ADR-0128 stage 4), last, so the ids before them stay.
  ...furnitureProps(sceneIn("plac-litewski", PLAC_LITEWSKI_FURNITURE, spot,c.id)),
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
    // What it made of its tile's content goes once the content is no longer held (ADR-0115 B3c8b), made afresh once back.
    const props = lazyHeld(c.id, () => [...mapBuildings(c.id), ...gamePropsOf(c.id)]);
    const street = lazyHeld(c.id, () => streetOf(c));
    const terrain = lazyHeld(c.id, () => SHAPED_TERRAIN.get(c.id));
    const decks = lazyHeld(c.id, () => {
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
  { id: W3_CHUNK, district: "doki", bounds: W3_BOUNDS, props: W3_PROPS, actors: [], cuts: W3_CUTS, vaults: W3_VAULTS, propCount: OFF_TILE_PROP_COUNTS[W3_CHUNK]! },
  { id: TRASA_PODZIEMNA_CHUNK, district: "kanal", bounds: TRASA_PODZIEMNA_BOUNDS, props: TRASA_PODZIEMNA_PROPS, actors: [], propCount: OFF_TILE_PROP_COUNTS[TRASA_PODZIEMNA_CHUNK]! },
];

/** A part of the list made per chunk: a chunk's views on its first read, the chunks in the table's order. */
const perChunk = (make: (c: (typeof MAP_CHUNKS)[number]) => readonly SceneryItem[]): SceneryParts => {
  const byId = new Map(MAP_CHUNKS.map((c) => [c.id, lazyHeld(c.id, () => make(c))] as const));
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
 * W-3's paving, its hall's walls and its fences (ADR-0082) by chunk: made the first time a chunk of W-3's bounds asks
 * (ADR-0115 B3c3b), as each piece's point lies in them (tested), so the start's chunks read none of the quay's terrain.
 */
export const W3_SCENERY_PARTS: SceneryParts = sitedScenery(W3_BOUNDS, () => W3_SCENERY.map((s): SceneryItem => ({ chunk: mapChunkOf(s.in.x, s.in.z), view: s.view, at: s.at })));

/**
 * The parts of what the renderer draws of the city for good (ADR-0045), in the list's order: each chunk's
 * terrain, surfaces, markings and buildings, the game's buildings, the furniture, the cars, the barriers and
 * the game's scenes. A part per chunk computes only the chunks asked for (Lazy Load, PoEAA). The game's own
 * scenes are short lists made whole for a chunk of their place (W-3's bounds, Alchemia's chunk, a room's site, ADR-0115
 * B3c3b); the footbridge whole at the first ask, the parked cars per chunk with their map tile's (ADR-0115 B3c4).
 */
export const sceneryParts = (): SceneryParts => {
  const parts: readonly SceneryParts[] = [
    // Each chunk's roofs on posts (G-063) after its buildings, drawn as buildings lifted to their soffits.
    perChunk((c) => [...chunkScenery(c, mapBuildings(c.id)), ...canopyScenery(c)]),
    // The game's own buildings drawn with the city: the covered footbridge over Grodzka (ADR-0048).
    listed(() => KANAL_SCENERY.map((s): SceneryItem => ({ chunk: mapChunkOf(s.at.x, s.at.z), view: s.view, at: s.at }))),
    // The furniture (ADR-0050), so the views above keep their scenery ids.
    perChunk((c) => [{ chunk: c.id, view: { kind: "street-props", items: STREET_PROPS_ON_WALLS[c.id] ?? [] }, at: AT_ORIGIN }]),
    // The parked cars (ADR-0050), each drawn where it stands: a chunk's, laid with its map tile's (ADR-0115 B3c4).
    perChunk((c) => parkedCarsOf(c.id).map((p): SceneryItem => ({ chunk: p.chunk, view: parkedView(p), at: { x: p.x, y: p.y, z: p.z }, yaw: p.yaw, parked: parkedPlace(p) }))),
    // And those in the bays of Alchemia's P-1 under its car park (ADR-0074 stage 4).
    chunkOwnScenery(ALCHEMIA_CHUNK, () => P1_CARS.map((p): SceneryItem => ({ chunk: ALCHEMIA_CHUNK, view: p1CarView(p), at: { x: p.x, y: p.y, z: p.z }, yaw: p.yaw }))),
    // The map's walls, fences and hedges (ADR-0077), drawn with the furniture, last so the ids above stay.
    perChunk((c) => {
      const items = WORLD_BARRIERS[c.id];
      return items ? [{ chunk: c.id, view: { kind: "street-props", items }, at: AT_ORIGIN }] : [];
    }),
    // W-3's paving, its hall's walls and its fences (ADR-0082), after the city's, so its ids stay.
    W3_SCENERY_PARTS,
    // The cars on P-2's pallets (19.11, once boxes of its mesh), last so every id above stays.
    chunkOwnScenery(ALCHEMIA_CHUNK, () => P2_CARS.map((p): SceneryItem => ({ chunk: ALCHEMIA_CHUNK, view: p2CarView(p), at: { x: p.x, y: p.y, z: p.z }, yaw: p.yaw }))),
    chunkOwnScenery(ALCHEMIA_CHUNK, () => [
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
    // The rooms' detail built by Blender after their cards (ADR-0098), last so every id above stays; each room's made for
    // a chunk its site meets (ADR-0115 B3c3b).
    ROOM_DETAIL_PARTS,
  ];
  return joinedScenery(parts);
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
