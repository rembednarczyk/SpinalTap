/**
 * The street furniture of Lublin 2077 (ADR-0047) from `docs/world/lublin-props.todo.json`, the OSM
 * furniture it lacks (`data/osm/points/furniture.json`, `props-osm.ts`) and the generated chunks, as `pnpm osm:props` (`props.ts`) writes it to the map tiles' `props`
 * layer (ADR-0114 E1a).
 *
 * The rules read the simulation's and the renderer's modules through Vite's module runner, and the
 * simulation imports the table this builds. The runner never gets the committed table (G-745): the
 * modules read before the furniture see none, the crowd the furniture of this run, so the output
 * depends on the inputs alone, not on the file it overwrites.
 */
import { join } from "node:path";
import { type Plugin, runnerImport } from "vite";
import { hasLublinTables, setLublinTables } from "../../../packages/sim/src/content/lublin/tile-slot.ts";
import { hasTrafficSource, setTrafficSource } from "../../../packages/sim/src/content/lublin/traffic-slot.ts";
import { readCity } from "./tile-files.ts";
import type { StreetPropItem } from "../../../packages/core/src/world/city-geo.ts";
import { REPO } from "./paths.ts";
import { loadDistricts, loadLitWays, loadPropsPlan, loadKerbRule, loadStreetWays } from "./props-osm.ts";
import { type StopSigns, mapStops, withStopSigns } from "./props-stop-signs.ts";
import { loadBdotBusStops } from "../../gugik/src/extracts.ts";
import { type CrownStats } from "./crown-trees.ts";
import { loadCrownData, placeWithCrowns } from "./props-crowns.ts";
import { emitProps, propRows } from "./props-emit.ts";
import type { LublinPropTable } from "../../../packages/sim/src/content/lublin/types.ts";
import { type PropsStats, placeProps } from "./props-gen.ts";
import { loadBuildingTags, loadNodeTags } from "./props-art.ts";
import type * as DecalWalls from "./decal-walls.ts";
import type * as VenueBoards from "./venue-boards.ts";
import { churchHouses, loadChurchLand } from "./church-land.ts";
import { type DecalsOut, addDecals } from "./props-decals.ts";
import { Site } from "./props-site.ts";
import { SITES_OUT, emitSites, loadSiteOutlines, planSites } from "./construction-table.ts";
import type { SitePlan } from "./construction-site.ts";
import type * as GameDoors from "./game-doors.ts";
import { loadCarriageways, loadUndergroundWays } from "./props-roads.ts";
import { addDoors, loadEntrances } from "./props-doors.ts";
import { buildingAddresses } from "./props-addresses.ts";
import type * as CrowdClear from "./crowd-clear.ts";
import { type FiguresOut, addFigures } from "./props-figures.ts";
import type * as TrafficBake from "./traffic-bake.ts";
import type { TrafficNet } from "./traffic-layer.ts";
import type { VanTable } from "../../../packages/sim/src/content/lublin/van-slot.ts";

/**
 * The city's chunks from the tiles, in before the module runner loads any module of the city
 * (ADR-0114 E1a; the slot is the process's, the runner's modules read it too). No furniture: the
 * runner gets this run's in `PROPS_OUT`'s place, never the committed one (G-745). A test's process has the whole city in already.
 */
const CITY = readCity(undefined, false);
if (!hasLublinTables()) setLublinTables(CITY);
/**
 * The traffic's net made by each module runner from the city and the furniture of this run (ADR-0115 B3c5c2), as the
 * whole city made it before the tiles held it: this run bakes the tiles' `traffic` layers, so it cannot read them (the
 * crowd keeps off the lanes of this run's net). A test's process has the tiles' net in already, the same while
 * `pnpm tables:check` holds.
 */
if (!hasTrafficSource()) setTrafficSource({ own: true });

/** The simulation's module of the table the generator writes (the tiles' `props` layer): the runner gets this run's table in its place. */
export const PROPS_OUT = join(REPO, "packages/sim/src/content/lublin/prop-table.ts");

/** A module runner plugin that answers the simulation's import of the furniture's table with `source`, and of the building sites' with `sites`. */
const tableAs = (source: string, sites: string): Plugin => ({
  name: "seki-props-table",
  load: (id) => (id.split("?")[0] === PROPS_OUT ? source : id.split("?")[0] === SITES_OUT ? sites : null),
});

/**
 * `file` through the module runner, the simulation's table being `table` and the building sites'
 * `sites` (ADR-0087: this run's, not the committed one); `extra` plugins after (tests).
 */
const runWith = async <T>(file: string, table: ReadonlyMap<string, readonly StreetPropItem[]>, sites: string, extra: readonly Plugin[]): Promise<T> =>
  (await runnerImport<T>(join(REPO, file), { root: REPO, configFile: false, logLevel: "warn", plugins: [tableAs(emitProps(table), sites), ...extra] })).module;

export interface BuiltProps {
  /** The table as a module (what the runner gets for `prop-table.ts`): the same text whatever the tiles hold before (G-745). */
  readonly text: string;
  /** The table per chunk, kinds in name order: the tiles' `props` layer. */
  readonly table: LublinPropTable;
  /** The text of `construction.generated.ts` (ADR-0087), and its sites. */
  readonly sitesText: string;
  readonly sites: readonly SitePlan[];
  readonly byChunk: ReadonlyMap<string, StreetPropItem[]>;
  readonly stats: PropsStats;
  readonly decals: DecalsOut;
  readonly doors: ReturnType<typeof addDoors>;
  readonly figures: FiguresOut;
  readonly entrances: number;
  readonly doorWalls: { readonly walls: number; readonly boards: number };
  /** The control numbers of the crowns' trees (`crown-trees.ts`). */
  readonly crowns: CrownStats & { readonly placed: number };
  /** The stop signs the plan lacked, added by the kerb (`withStopSigns`). */
  readonly stopSigns: Omit<StopSigns, "plan">;
}

/**
 * Each piece whose height is the map's terrain under it (to the table's centimetre) takes the game's ground there
 * instead (G-967): the furniture is placed on the chunks' NMT, the game walks on it shaped by the pads and ramps. A
 * piece on a deck, a ledge or a roof keeps its own height.
 */
export const onShapedGround = (table: Map<string, StreetPropItem[]>, site: Site, groundY: (p: { x: number; z: number }) => number): number => {
  const r2 = (v: number) => Math.round(v * 100) / 100 + 0;
  let moved = 0;
  for (const [id, items] of table)
    table.set(
      id,
      items.map((i) => {
        if (Math.abs(i.y - r2(site.heightAt(i))) > 0.006) return i;
        const y = r2(groundY(i));
        if (y === i.y) return i;
        moved++;
        return { ...i, y };
      }),
    );
  return moved;
};

/** The whole table, in one pass: furniture, doors, decals, then the still crowd. */
export const buildProps = async (extra: readonly Plugin[] = []): Promise<BuiltProps> => {
  // The current extract's furniture the plan lacks, after the plan's groups (ADR-0077 point 4, G-099).
  const chunks = CITY.chunks;
  // A sign by the kerb for each stop the plan has none for (BDOT10k stage 2): its posts are the chunks'.
  const { plan, ...stopSigns } = withStopSigns(loadPropsPlan(), chunks, mapStops(loadDistricts(), loadBdotBusStops(), chunks));
  // The building sites first (ADR-0087): the simulation every pass reads has their fences and digs.
  // They read the buildings' tags (G-894: a listed building's front) and the venues' boards (G-893:
  // no scaffold over one), which the renderer hangs by the buildings alone: framed here with no site.
  const buildingTags = loadBuildingTags();
  const siteBoards = (await runWith<typeof VenueBoards>("tools/osm-import/src/venue-boards.ts", new Map(), emitSites([]), extra)).lublinVenueBoards();
  // The plan's furniture at its points: the building sites' pieces keep off the map's lamps and benches (24.11).
  const furniture = plan.items.flatMap((i) => [...(i.position ? [i.position] : []), ...(i.points ?? []).map(([x, z]) => ({ x, z }))]);
  const ways = loadStreetWays().filter((w) => w.tags.area !== "yes").map((w) => w.pts);
  const sites = planSites(loadSiteOutlines(), chunks, { tags: buildingTags, boards: siteBoards, furniture, ways });
  const sitesText = emitSites(sites);
  // The venues' boards from the renderer's plan, whose modules Node does not load by itself, with the
  // decals' walls (ADR-0058 stage 6) from the same module runner: the city is framed once for both.
  // Nothing of the furniture is placed yet, so the simulation they read has none.
  const decalWalls = await runWith<typeof DecalWalls>("tools/osm-import/src/decal-walls.ts", new Map(), sitesText, extra);
  // The game's doors (ADR-0038) the same way: the market's furniture keeps clear of them (ADR-0058 stage 3).
  const doors = await runWith<typeof GameDoors>("tools/osm-import/src/game-doors.ts", new Map(), sitesText, extra);
  // The rows of bollards along the kerbs of the centre (G-820) once the plan stands, broken by the taxi ranks and the bays the orthophoto shows.
  const kerbRule = loadKerbRule();
  // Read once for every pass of the plan.
  // The map's entrances: the doors (below) take them, and the furniture keeps their fronts clear (ADR-0094 stage 1).
  const entrances = loadEntrances();
  const [tags, boards, market] = [loadNodeTags(), decalWalls.lublinVenueBoards(), { roads: loadCarriageways(), doors: doors.gameDoors(), entrances: [...entrances.map((e) => e.p), ...doors.passageMouths()], addresses: buildingAddresses(chunks, buildingTags) }];
  // The sites' pieces stand first: the furniture steps aside from their fences and cabins (24.11).
  const sitePieces = sites.flatMap((s) => s.pieces);
  const place = (p: typeof plan) => placeProps(p, chunks, tags, boards, market, kerbRule, sitePieces);
  // The `lit` rule's second pass (G-798): once the lamps stand, its plain lamps on a way with styled ones take their look, and
  // the lit ways still dark get lamps of their own; the furniture is placed again. Then the trees of the crowns no tree
  // stands under (G-797), after every other piece, and the furniture once more.
  const { byChunk, stats, crowns } = placeWithCrowns(plan, place, loadLitWays(), loadStreetWays(), new Site(chunks), loadCrownData());
  const table = byChunk as Map<string, StreetPropItem[]>;
  // The pieces stood on the map's terrain (`Site.heightAt`, the NMT of the chunks) onto the game's (G-967): the pads
  // and ramps the simulation shapes it with (`terrain.ts`) left lamps hanging and shrubs sunk where they reshape it.
  onShapedGround(table, new Site(chunks), (p) => decalWalls.groundY(p.x, p.z));
  // The doors on the facades (ADR-0058 stage 9), after the furniture, whose solids keep their fronts clear.
  const doorWalls = decalWalls.lublinDoorWalls();
  const doorsOut = addDoors(table, new Site(chunks), doorWalls, entrances, { surfaceY: (p) => decalWalls.surfaceY(p.x, p.z), gameDoors: doors.gameDoors(), underground: loadUndergroundWays() });
  // The decals (ADR-0058 stage 6) after the furniture and the doors: the stickers go on its poles, the
  // grates keep off its manholes, the wall decals off the doors.
  const decals = addDecals(table, new Site(chunks), decalWalls.lublinDecalWalls(), {
    groundY: (p) => decalWalls.groundY(p.x, p.z),
    surfaceY: (p) => decalWalls.surfaceY(p.x, p.z),
    buildingTags,
    poleLamp: decalWalls.poleLampAt,
    blockOf: decalWalls.furnitureBlock,
    passages: decalWalls.PASSAGES,
    hebi: decalWalls.hebiPlaces(),
    church: churchHouses(chunks, loadChurchLand()),
  });
  // The still crowd (ADR-0058 stage 8) last: it keeps clear of every piece, and of the simulation's moving
  // crowd, which seats itself on this run's furniture (the crowd does not read the figures).
  const crowd = await runWith<typeof CrowdClear>("tools/osm-import/src/crowd-clear.ts", table, sitesText, extra);
  const figures = addFigures(table, new Site(chunks), {
    groundY: (p) => decalWalls.groundY(p.x, p.z),
    surfaceY: (p) => decalWalls.surfaceY(p.x, p.z),
    crowd: crowd.crowdClear(),
    gameDoors: doors.gameDoors(),
    blockOf: decalWalls.furnitureBlock,
  });
  return {
    text: emitProps(byChunk),
    table: Object.fromEntries([...byChunk].map(([id, items]) => [id, Object.fromEntries(propRows(items))])),
    sitesText,
    sites,
    byChunk,
    stats,
    crowns,
    decals,
    doors: doorsOut,
    figures,
    entrances: entrances.length,
    doorWalls: { walls: doorWalls.length, boards: doorWalls.reduce((n, w) => n + w.boards.length, 0) },
    stopSigns,
  };
};

/**
 * The street's traffic net over the furniture of this run (ADR-0115 B3c5b): the game's own code through the module
 * runner, as the furniture's rules read it (G-745: never the committed table). The net reads the bus stops among the
 * furniture, so it is baked after it. With it the delivery vans' lines it was made of (G-2224): laid in this run, for no
 * table of them is in this process (`van-slot.ts`).
 */
export const trafficOver = async (built: Pick<BuiltProps, "byChunk" | "sitesText">, extra: readonly Plugin[] = []): Promise<{ readonly net: TrafficNet; readonly vans: VanTable }> => {
  const bake = await runWith<typeof TrafficBake>("tools/osm-import/src/traffic-bake.ts", built.byChunk, built.sitesText, extra);
  return { net: bake.trafficNet(), vans: bake.vans() };
};
