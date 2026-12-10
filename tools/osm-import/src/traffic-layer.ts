/**
 * The street's traffic net baked into the map tiles (ADR-0115 B3c5b): the import makes the whole city's net by the
 * game's own code (`traffic-bake.ts`) and writes it in two parts.
 * - The tiles' `traffic` layer: each route cut into pieces at its own points, a piece in the tile of the chunks it runs
 *   over, known by the route's id and its measures from and to along the route (linear referencing, ISO 19148), with
 *   its points, its stops and the turns and arcs it touches; and the patrol cars' graph of the lanes (`laneGraph`), a
 *   node in the tile of the piece it lies on, an edge in its first node's.
 * - The table of routes (`traffic-routes.json`), held whole from the start as the index (World Partition's "always
 *   loaded" data): each route's id, use, street, length, speed, vehicles, `then`, `ring`, district and box, in the
 *   city's order, so a route's index, its vehicles' ids and the patrols' beats are the city's.
 *
 * Pattern: the lanes baked in the editor and only read in the game, as ZoneGraph's in Unreal Engine 5 (MassTraffic);
 * unlike it the whole net is baked at once, so a route runs over the tiles' edges with no joining when they load.
 * Native node: type imports of the simulation only (and `road-chains.ts`, pure), as `tile-files.ts`.
 */
import { createHash } from "node:crypto";
import { MAP_TILE_FORMAT, MAP_TILE_SIZE, type MapTileEntry, mapTileAt, mapTileId } from "../../../packages/core/src/ports/map-tile-port.ts";
import type { Pt } from "../../../packages/sim/src/content/lublin/road-chains.ts";
import type { RouteUse, TrafficRoute } from "../../../packages/sim/src/content/traffic-lane.ts";

type Range = readonly [number, number];

/** A node of the patrol cars' graph: a point of a route, by its index and arc length, and where it lies (cm). */
export interface NetNode {
  readonly route: number;
  readonly s: number;
  readonly x: number;
  readonly z: number;
}

/** An edge of the graph: to a node, its seconds and metres, and a link's arc (null along a route). */
export interface NetEdge {
  readonly to: number;
  readonly cost: number;
  readonly length: number;
  readonly arc: readonly Pt[] | null;
}

/** The whole city's net as the game makes it (`traffic-bake.ts`). */
export interface TrafficNet {
  readonly routes: readonly TrafficRoute[];
  readonly lanes: readonly TrafficRoute[];
  /** Each route's district (`routeDistrict`: its first street's), null with none. */
  readonly districts: readonly (string | null)[];
  readonly graph: { readonly nodes: readonly NetNode[]; readonly out: readonly (readonly NetEdge[])[] };
}

/** A route in the table of routes: all of it but its geometry, which the tiles hold. */
export interface RouteRow {
  readonly id: string;
  readonly use: RouteUse;
  readonly street: string;
  readonly length: number;
  readonly speed: number;
  readonly vehicles: number;
  readonly district: string | null;
  /** Its points' box, `[minX, minZ, maxX, maxZ]`, out to the centimetre. */
  readonly box: readonly [number, number, number, number];
  /** The tiles of its pieces, in their order along it. */
  readonly tiles: readonly string[];
  readonly ring?: true;
  readonly then?: { readonly route: number; readonly s: number };
  readonly ownWay?: readonly Range[];
  readonly models?: TrafficRoute["models"];
}

/** A piece of a route in a tile: from its point `at` to the next piece's first, `from` and `to` metres along the route. */
export interface RoutePiece {
  readonly route: string;
  readonly from: number;
  readonly to: number;
  readonly at: number;
  readonly points: readonly Pt[];
  readonly stops: readonly number[];
  readonly turns?: readonly Range[];
  readonly arcs?: readonly Range[];
}

/** A tile's `traffic` layer: its pieces of routes, the graph's nodes on them (`[id, route, s, x, z]`) and the edges out of those (`[from, to, cost, length, arc]`). */
export interface TrafficTile {
  readonly pieces: readonly RoutePiece[];
  readonly nodes: readonly (readonly [number, number, number, number, number])[];
  readonly edges: readonly (readonly [number, number, number, number, readonly Pt[] | null])[];
}

/** The table of routes, with the net's fingerprints (`netFingerprint`). */
export interface RouteTable {
  readonly fingerprint: { readonly routes: string; readonly lanes: string };
  readonly routes: readonly RouteRow[];
}

type Chunk = MapTileEntry["chunks"][number];
type Tile = Pick<MapTileEntry, "id" | "chunks">;

/**
 * The tile a point lies in: the tile of the first chunk in the city's order whose bounds hold it, so a point on two
 * chunks' edge or in two chunks' overlap has one tile whatever order the tiles come in; off every chunk (a set piece's
 * ramp), the nearest chunk's, the earlier on a tie. The chunks are looked up by the 256 m squares they reach into.
 */
export const tileOwner = (tiles: readonly Tile[]): ((x: number, z: number) => string) => {
  const all = tiles.flatMap((t) => t.chunks.map((c) => ({ c, tile: t.id }))).sort((a, b) => a.c.order - b.c.order);
  const squares = new Map<string, typeof all>();
  for (const e of all) {
    const [a, b] = [mapTileAt(e.c.bounds.minX, e.c.bounds.minZ), mapTileAt(e.c.bounds.maxX, e.c.bounds.maxZ)];
    for (let col = a.col; col <= b.col; col++)
      for (let row = a.row; row <= b.row; row++) {
        const k = mapTileId(col, row);
        squares.set(k, [...(squares.get(k) ?? []), e]);
      }
  }
  const holds = (c: Chunk, x: number, z: number) => x >= c.bounds.minX && x <= c.bounds.maxX && z >= c.bounds.minZ && z <= c.bounds.maxZ;
  const reach = (c: Chunk, x: number, z: number) => Math.hypot(Math.max(c.bounds.minX - x, 0, x - c.bounds.maxX), Math.max(c.bounds.minZ - z, 0, z - c.bounds.maxZ));
  return (x, z) => {
    const { col, row } = mapTileAt(x, z);
    const held = (squares.get(mapTileId(col, row)) ?? []).find((e) => holds(e.c, x, z));
    if (held) return held.tile;
    let best = all[0]!;
    for (const e of all) if (reach(e.c, x, z) < reach(best.c, x, z)) best = e;
    return best.tile;
  };
};

/** Each point's arc length along the polyline, summed as `polylineLength` sums them. */
const cumulative = (pts: readonly Pt[]): number[] => {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  return cum;
};

/** The ranges meeting `[from, to]` (closed: one touching a cut is in both pieces). */
const meeting = (ranges: readonly Range[] | undefined, from: number, to: number): Range[] | undefined => {
  if (!ranges) return undefined;
  return ranges.filter(([a, b]) => a <= to && b >= from);
};

/**
 * A route cut where it passes from one tile's chunks to another's, at its own points (no point made up, so the pieces'
 * measures are the route's own arc lengths and the pieces join back into it exactly): each segment goes to the tile of
 * its middle, and a run of segments in one tile is a piece. A stop goes to the piece it lies in (the last piece holds
 * its end), a turn or an arc to every piece it meets.
 */
export const piecesOf = (r: TrafficRoute, owner: (x: number, z: number) => string): { tile: string; piece: RoutePiece }[] => {
  const pts = r.points;
  const cum = cumulative(pts);
  const tiles: string[] = [];
  for (let i = 1; i < pts.length; i++) tiles.push(owner((pts[i - 1]![0] + pts[i]![0]) / 2, (pts[i - 1]![1] + pts[i]![1]) / 2));
  if (tiles.length === 0) tiles.push(owner(pts[0]![0], pts[0]![1]));
  const runs: { tile: string; i: number; j: number }[] = [];
  tiles.forEach((tile, k) => {
    const last = runs[runs.length - 1];
    if (last && last.tile === tile) last.j = k + 1;
    else runs.push({ tile, i: k, j: Math.min(k + 1, pts.length - 1) });
  });
  return runs.map(({ tile, i, j }, n) => {
    const [from, to] = [cum[i]!, cum[j]!];
    const last = n === runs.length - 1;
    const turns = meeting(r.turns, from, to);
    const arcs = meeting(r.arcs, from, to);
    const piece: RoutePiece = {
      route: r.id,
      from,
      to,
      at: i,
      points: pts.slice(i, j + 1),
      stops: r.stops.filter((s) => (n === 0 || s >= from) && (last || s < to)),
      ...(turns ? { turns } : {}),
      ...(arcs ? { arcs } : {}),
    };
    return { tile, piece };
  });
};

const cm = (v: number): number => Math.round(v * 100) / 100 + 0;
const boxOf = (pts: readonly Pt[]): RouteRow["box"] => {
  const xs = pts.map((p) => p[0]);
  const zs = pts.map((p) => p[1]);
  return [Math.floor(Math.min(...xs) * 100) / 100, Math.floor(Math.min(...zs) * 100) / 100, Math.ceil(Math.max(...xs) * 100) / 100, Math.ceil(Math.max(...zs) * 100) / 100];
};

/**
 * The fingerprint of routes' geometry to the centimetre (the curator's review of #1513): ids, use, street, length,
 * speed, vehicles, `ring`, `then`, stops and points. Two nets of one fingerprint drive their vehicles on the same lines.
 */
export const routesFingerprint = (routes: readonly TrafficRoute[]): string =>
  createHash("sha256")
    .update(JSON.stringify(routes.map((r) => [r.id, r.use, r.street, cm(r.length), r.speed, r.vehicles, r.ring ?? false, r.then ?? null, r.stops, r.points.map(([x, z]) => [cm(x), cm(z)])])))
    .digest("hex");

/** The net's fingerprints: its routes' and the lanes' they are joined from. */
export const netFingerprint = (net: Pick<TrafficNet, "routes" | "lanes">): RouteTable["fingerprint"] => ({ routes: routesFingerprint(net.routes), lanes: routesFingerprint(net.lanes) });

/**
 * The net cut into the tiles (every tile of `tiles` has a layer, an empty one with no route over it) and its table of
 * routes, in the city's order.
 */
export const bakeTraffic = (net: TrafficNet, tiles: readonly Tile[]): { table: RouteTable; layers: Map<string, TrafficTile> } => {
  const owner = tileOwner(tiles);
  const layers = new Map<string, { pieces: RoutePiece[]; nodes: TrafficTile["nodes"][number][]; edges: TrafficTile["edges"][number][] }>(tiles.map((t) => [t.id, { pieces: [], nodes: [], edges: [] }]));
  const cut = net.routes.map((r) => piecesOf(r, owner));
  cut.forEach((pieces) => pieces.forEach(({ tile, piece }) => layers.get(tile)!.pieces.push(piece)));
  // A node lies in the piece its arc length falls in (the later one at a cut, the last one at the route's end).
  const nodeTile = net.graph.nodes.map((n) => {
    const pieces = cut[n.route]!;
    let k = 0;
    while (k + 1 < pieces.length && pieces[k + 1]!.piece.from <= n.s) k++;
    return pieces[k]!.tile;
  });
  net.graph.nodes.forEach((n, id) => layers.get(nodeTile[id]!)!.nodes.push([id, n.route, n.s, cm(n.x), cm(n.z)]));
  net.graph.out.forEach((es, from) => es.forEach((e) => layers.get(nodeTile[from]!)!.edges.push([from, e.to, e.cost, e.length, e.arc])));
  const routes = net.routes.map((r, i): RouteRow => {
    const tilesOf = cut[i]!.map((p) => p.tile).filter((t, k, a) => a.indexOf(t) === k);
    return {
      id: r.id,
      use: r.use,
      street: r.street,
      length: r.length,
      speed: r.speed,
      vehicles: r.vehicles,
      district: net.districts[i] ?? null,
      box: boxOf(r.points),
      tiles: tilesOf,
      ...(r.ring ? { ring: r.ring } : {}),
      ...(r.then ? { then: r.then } : {}),
      ...(r.ownWay ? { ownWay: r.ownWay } : {}),
      ...(r.models ? { models: r.models } : {}),
    };
  });
  return { table: { fingerprint: netFingerprint(net), routes }, layers };
};

/**
 * The routes and the graph back from the table and the tiles' layers (any order of the tiles): each route's pieces in
 * their order along it, their points laid at their indices, a turn or an arc met by two pieces once. What the test of
 * equality and the generator's own check compare with the net made from the whole city.
 */
export const netFromTiles = (table: RouteTable, tiles: readonly TrafficTile[]): { routes: TrafficRoute[]; districts: (string | null)[]; graph: TrafficNet["graph"] } => {
  const byRoute = new Map<string, RoutePiece[]>();
  for (const t of tiles) for (const p of t.pieces) byRoute.set(p.route, [...(byRoute.get(p.route) ?? []), p]);
  const once = (lists: readonly (readonly Range[] | undefined)[]): Range[] | undefined => {
    if (lists.every((l) => l === undefined)) return undefined;
    const out: Range[] = [];
    for (const l of lists) for (const r of l ?? []) if (!out.some((o) => o[0] === r[0] && o[1] === r[1])) out.push(r);
    return out;
  };
  const routes = table.routes.map((row): TrafficRoute => {
    const pieces = [...(byRoute.get(row.id) ?? [])].sort((a, b) => a.from - b.from);
    const points: Pt[] = [];
    for (const p of pieces) p.points.forEach((pt, k) => (points[p.at + k] = pt));
    const turns = once(pieces.map((p) => p.turns));
    const arcs = once(pieces.map((p) => p.arcs));
    return {
      id: row.id,
      street: row.street,
      use: row.use,
      points,
      length: row.length,
      speed: row.speed,
      vehicles: row.vehicles,
      stops: pieces.flatMap((p) => p.stops),
      ...(turns ? { turns } : {}),
      ...(arcs ? { arcs } : {}),
      ...(row.ownWay ? { ownWay: row.ownWay } : {}),
      ...(row.ring ? { ring: row.ring } : {}),
      ...(row.then ? { then: row.then } : {}),
      ...(row.models ? { models: row.models } : {}),
    };
  });
  const nodes: NetNode[] = [];
  const out: NetEdge[][] = [];
  for (const t of tiles) {
    for (const [id, route, s, x, z] of t.nodes) nodes[id] = { route, s, x, z };
    for (const [from, to, cost, length, arc] of t.edges) (out[from] ??= []).push({ to, cost, length, arc });
  }
  for (let i = 0; i < nodes.length; i++) out[i] ??= [];
  return { routes, districts: table.routes.map((r) => r.district), graph: { nodes, out } };
};

const lines = (items: readonly string[]): string => (items.length === 0 ? "[]" : `[\n${items.join(",\n")}\n]`);

/** The tiles' `traffic` layer as text: a piece, a node, an edge a line (`tile-files.ts`' line format, which git merges as text). */
export const trafficLayerJson = (t: TrafficTile): string =>
  `"pieces":${lines(t.pieces.map((p) => JSON.stringify(p)))},\n"nodes":${lines(t.nodes.map((n) => JSON.stringify(n)))},\n"edges":${lines(t.edges.map((e) => JSON.stringify(e)))}}\n`;

/** The table of routes as text (`traffic-routes.json`): a route a line, after the format and the fingerprints. */
export const routeTableText = (table: RouteTable, attribution: string): string =>
  `{"format":${MAP_TILE_FORMAT},"tileSize":${MAP_TILE_SIZE},\n"attribution":${JSON.stringify(attribution)},\n"fingerprint":${JSON.stringify(table.fingerprint)},\n"routes":${lines(table.routes.map((r) => JSON.stringify(r)))}}\n`;

/** JSON with every object's keys sorted and no undefined field: equal for equal values whatever order their fields were made in. */
export const canonical = (v: unknown): string =>
  JSON.stringify(v, (_, x: unknown) =>
    x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x as Record<string, unknown>).filter(([, y]) => y !== undefined).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : x,
  );

/**
 * What of the net the tiles hold back differs from the net made from the whole city (null when nothing): the routes
 * to the bit, their fingerprint, the districts and the graph. The generator's own check before it writes
 * (`pnpm osm:props`, so `pnpm tables:check`), and the test of equality's.
 */
export const bakedDiffers = (net: TrafficNet, table: RouteTable, tiles: readonly TrafficTile[]): string | null => {
  const back = netFromTiles(table, tiles);
  const fingerprint = netFingerprint(net);
  if (table.fingerprint.routes !== fingerprint.routes || table.fingerprint.lanes !== fingerprint.lanes) return "the table's fingerprints are not the net's";
  if (routesFingerprint(back.routes) !== fingerprint.routes) return "the routes joined back from the tiles have another fingerprint";
  if (back.routes.length !== net.routes.length) return `${back.routes.length} routes joined back from the tiles, ${net.routes.length} in the net`;
  const route = back.routes.findIndex((r, i) => canonical(r) !== canonical(net.routes[i]));
  if (route >= 0) return `route ${route} (${net.routes[route]!.id}) differs joined back from the tiles`;
  if (canonical(back.districts) !== canonical(net.districts)) return "the routes' districts differ";
  if (canonical(back.graph.nodes.map((n) => [n.route, n.s])) !== canonical(net.graph.nodes.map((n) => [n.route, n.s]))) return "the patrol cars' graph's nodes differ joined back from the tiles";
  if (canonical(back.graph.out) !== canonical(net.graph.out)) return "the patrol cars' graph's edges differ joined back from the tiles";
  return null;
};
