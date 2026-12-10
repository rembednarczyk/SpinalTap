import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { MapTileEntry } from "../../../packages/core/src/ports/map-tile-port.ts";
import { chainRefs, polylineLength } from "../../../packages/sim/src/content/lublin/road-chains.ts";
import { chainIdsOf, pointAt, projectOn } from "../../../packages/sim/src/content/traffic";
import { patrolBeats } from "../../../packages/sim/src/world/police-patrol";
import { REPO } from "../src/paths.ts";
import { emitRouteTable, emitTrafficLayer, layerFile, readCity, readIndex, readTraffic, routesFile } from "../src/tile-files.ts";
import { trafficNet } from "../src/traffic-bake.ts";
import { type TrafficNet, bakeTraffic, bakedDiffers, netFingerprint, netFromTiles, piecesOf, tileOwner } from "../src/traffic-layer.ts";

/*
 * The street's traffic net baked into the map tiles (ADR-0115 B3c5b) and the conditions of the curator's review of
 * #1513: the net the tiles hold is the one the game makes from the whole city (to the bit, and its fingerprint to the
 * centimetre); each route's pieces cover it end to end; the patrol cars' graph's nodes lie on their lanes; the chains'
 * references are read from the content, never made again from the tiles in.
 */

const NET = trafficNet();
const INDEX = readIndex();
// The bake of the net made here, which the committed tiles hold byte for byte (the first test): the rest reads it.
const BAKED = (() => {
  const { table, layers } = bakeTraffic(NET, INDEX.tiles);
  return { table, tiles: INDEX.tiles.map((t) => ({ id: t.id, ...layers.get(t.id)! })) };
})();
const TILES = BAKED.tiles;
const BACK = netFromTiles(BAKED.table, TILES);
const reach = (b: MapTileEntry["chunks"][number]["bounds"], x: number, z: number) => Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));

describe("the traffic net baked into the map tiles (ADR-0115 B3c5b)", () => {
  it("holds the net the game makes from the whole city, to the bit, and its fingerprint", () => {
    expect(bakedDiffers(NET, BAKED.table, TILES)).toBeNull();
    // The committed tiles are this bake (what `pnpm tables:check` compares), and they read back as the net too.
    for (const t of TILES) expect(readFileSync(layerFile(t.id, "traffic"), "utf8") === emitTrafficLayer(t.id, t), t.id).toBe(true);
    expect(readFileSync(routesFile(), "utf8") === emitRouteTable(BAKED.table)).toBe(true);
    const disk = readTraffic();
    expect(bakedDiffers(NET, disk.table, disk.tiles)).toBeNull();
    expect(BAKED.table.fingerprint).toEqual(netFingerprint(NET));
    expect(BAKED.table.routes.length).toBe(NET.routes.length);
    expect(NET.routes.length).toBeGreaterThan(100);
    // Every tile of the index has a layer (an empty one with no route over it), and only those.
    const files = readdirSync(join(REPO, "packages/app/public/map")).filter((f) => f.endsWith(".traffic.json"));
    expect(files.sort()).toEqual(INDEX.tiles.map((t) => `${t.id}.traffic.json`).sort());
  });

  it("tells a stale bake from the net: another rule of the routes, of the lanes, of the districts, of the loops or of the graph", () => {
    const routes = [...NET.routes];
    routes[5] = { ...routes[5]!, vehicles: routes[5]!.vehicles + 1 };
    const lanes = NET.lanes.map((l, i) => (i === 3 ? { ...l, points: l.points.map(([x, z]) => [x + 0.02, z] as const) } : l));
    const districts = NET.districts.map((d, i) => (i === 0 ? "elsewhere" : d));
    const out = NET.graph.out.map((es, i) => (i === 7 ? es.map((e) => ({ ...e, cost: e.cost * 1.01 })) : es));
    const stale: TrafficNet[] = [
      { ...NET, routes },
      { ...NET, lanes },
      { ...NET, districts },
      { ...NET, loops: NET.loops.map((l, i) => (i === 0 ? !l : l)) },
      { ...NET, graph: { ...NET.graph, out } },
    ];
    for (const net of stale) expect(bakedDiffers(net, BAKED.table, TILES)).not.toBeNull();
    // A table whose links are not the graph's (B3c5c4, W3): the ring of the layer would bring in other routes.
    const linked = BAKED.table.routes.findIndex((r) => (r.links?.length ?? 0) > 1);
    const relinked = { ...BAKED.table, routes: BAKED.table.routes.map((r, i) => (i === linked ? { ...r, links: r.links!.slice(1) } : r)) };
    expect(bakedDiffers(NET, relinked, TILES)).toBe("the routes' links are not the patrol cars' graph's");
    // The bake of a stale net is not the committed one either: `pnpm tables:check` compares the files byte for byte.
    const again = bakeTraffic({ ...NET, routes }, INDEX.tiles);
    expect(JSON.stringify(again.table.routes)).not.toBe(JSON.stringify(BAKED.table.routes));
  });

  it("covers each route's [0, length] with its pieces, no gap nor overlap past 1 cm, each piece over its own tile's chunks", () => {
    const pieces = new Map<string, { tile: string; from: number; to: number; at: number; points: readonly (readonly [number, number])[] }[]>();
    for (const t of TILES) for (const p of t.pieces) pieces.set(p.route, [...(pieces.get(p.route) ?? []), { tile: t.id, ...p }]);
    const owner = tileOwner(INDEX.tiles);
    let cut = 0;
    let off = 0;
    for (const [i, row] of BAKED.table.routes.entries()) {
      const own = [...(pieces.get(row.id) ?? [])].sort((a, b) => a.from - b.from);
      expect(own.length, row.id).toBeGreaterThan(0);
      expect(own[0]!.from, row.id).toBe(0);
      expect(Math.abs(own[own.length - 1]!.to - row.length), row.id).toBeLessThanOrEqual(0.01);
      own.forEach((p, k) => {
        if (k > 0) expect(Math.abs(p.from - own[k - 1]!.to), `${row.id} piece ${k}`).toBeLessThanOrEqual(0.01);
        expect(Math.abs(p.to - p.from - polylineLength(p.points)), `${row.id} piece ${k}`).toBeLessThanOrEqual(0.01);
        // Its points are the route's own, from the one at its start to the one at its end.
        expect(p.points, `${row.id} piece ${k}`).toEqual(NET.routes[i]!.points.slice(p.at, p.at + p.points.length));
        // Each of its segments has its middle over its tile's chunks (the first chunk in the city's order there); its points lie by them.
        for (let j = 1; j < p.points.length; j++) {
          const [a, b] = [p.points[j - 1]!, p.points[j]!];
          expect(owner((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), `${row.id} piece ${k}`).toBe(p.tile);
        }
        const tile = INDEX.tiles.find((t) => t.id === p.tile)!;
        for (const [x, z] of p.points) off = Math.max(off, Math.min(...tile.chunks.map((c) => reach(c.bounds, x, z))));
      });
      expect(row.tiles, row.id).toEqual(own.map((p) => p.tile).filter((t, k, a) => a.indexOf(t) === k));
      if (own.length > 1) cut++;
    }
    // Some routes run over the tiles' edges (51 of 109 on 0.95 km², as baked; B3c5 counted 67 crossing the 256 m grid's lines), and the pieces of every route
    // keep within the corridor of the tiles' content a route reads (±16 m, the measure of B3c5).
    expect(cut).toBeGreaterThan(30);
    expect(off).toBeLessThanOrEqual(16);
  });

  it("settles a point on two tiles' chunks by the city's order of the chunks, whatever the tiles' order", () => {
    const bounds = (minX: number, maxX: number) => ({ minX, maxX, minZ: 0, maxZ: 100 });
    const tiles = [
      { id: "1_0", chunks: [{ id: "b", bounds: bounds(250, 400), order: 1 }] },
      { id: "0_0", chunks: [{ id: "a", bounds: bounds(0, 260), order: 0 }] },
    ];
    for (const order of [tiles, [...tiles].reverse()]) {
      const owner = tileOwner(order);
      expect(owner(255, 50)).toBe("0_0");
      expect(owner(260, 50)).toBe("0_0");
      expect(owner(261, 50)).toBe("1_0");
      // Off every chunk: the nearest chunk's tile, the earlier one on a tie.
      expect(owner(255, 150)).toBe("0_0");
      expect(owner(500, 50)).toBe("1_0");
    }
  });

  it("cuts a route at its own points, a stop at a cut in the later piece, a turn touching a cut in both", () => {
    const bounds = (minX: number, maxX: number) => ({ minX, maxX, minZ: 0, maxZ: 100 });
    const tiles = [
      { id: "0_0", chunks: [{ id: "a", bounds: bounds(0, 250), order: 0 }] },
      { id: "1_0", chunks: [{ id: "b", bounds: bounds(250, 400), order: 1 }] },
    ];
    const owner = tileOwner(tiles);
    const points = [0, 100, 200, 300, 400].map((x) => [x, 50] as const);
    const route = { id: "r", street: "s", use: "cars" as const, points, length: 400, speed: 8, vehicles: 2, stops: [40, 300, 390], turns: [[290, 300]] as const, arcs: [[100, 120]] as const };
    expect(piecesOf(route, owner)).toEqual([
      { tile: "0_0", piece: { route: "r", from: 0, to: 300, at: 0, points: points.slice(0, 4), stops: [40], turns: [[290, 300]], arcs: [[100, 120]] } },
      { tile: "1_0", piece: { route: "r", from: 300, to: 400, at: 3, points: points.slice(3), stops: [300, 390], turns: [[290, 300]], arcs: [] } },
    ]);
    // A node of the graph at the cut lies in the later piece, at the route's end in the last; its edges go with it.
    const nodes = [0, 300, 400].map((s) => ({ route: 0, s, x: s, z: 50 }));
    const out = [[{ to: 1, cost: 37.5, length: 300, arc: null }], [{ to: 2, cost: 12.5, length: 100, arc: null }], []];
    const { layers } = bakeTraffic({ routes: [route], lanes: [route], districts: [null], loops: [false], graph: { nodes, out } }, tiles);
    expect(layers.get("0_0")!.nodes.map((n) => n[0])).toEqual([0]);
    expect(layers.get("1_0")!.nodes.map((n) => n[0])).toEqual([1, 2]);
    expect(layers.get("1_0")!.edges).toEqual([[1, 2, 12.5, 100, null]]);
  });

  it("puts each node of the patrol cars' graph on its lane, in the tile of the piece it lies on, its edges out with it", () => {
    const tileOf = new Map<number, string>();
    for (const t of TILES) for (const [id] of t.nodes) tileOf.set(id, t.id);
    expect(tileOf.size).toBe(NET.graph.nodes.length);
    expect(tileOf.size).toBeGreaterThan(500);
    for (const t of TILES) {
      for (const [id, route, s, x, z] of t.nodes) {
        const r = BACK.routes[route]!;
        expect(projectOn(r.points, x, z).d, `node ${id}`).toBeLessThanOrEqual(0.01);
        const p = pointAt(r.points, s);
        expect(Math.hypot(p.x - x, p.z - z), `node ${id}`).toBeLessThanOrEqual(0.01);
        const piece = TILES.flatMap((u) => u.pieces.filter((q) => q.route === r.id && q.from <= s).map((q) => ({ q, tile: u.id }))).sort((a, b) => b.q.from - a.q.from)[0]!;
        expect(piece.tile, `node ${id}`).toBe(t.id);
      }
      for (const [from] of t.edges) expect(tileOf.get(from), `edge from ${from}`).toBe(t.id);
    }
  });

  it("gives each route its first street's district, the one a patrol's beat keeps", () => {
    const beats = patrolBeats();
    expect(beats.length).toBeGreaterThan(5);
    for (const b of beats) expect(BAKED.table.routes[b.route]!.district, BAKED.table.routes[b.route]!.id).toBe(b.district);
  });
});

describe("the chains' references are read from the content, never made again from the tiles in (the curator's review of #1513)", () => {
  const CITY = readCity(undefined, false);
  const inContent = new Map(CITY.chunks.flatMap((c) => c.streets.flatMap((st, i) => (st.chain ? [[`${c.id}/${i}`, st.chain] as const] : []))));

  it("would get other ids, measures, ways and kerbs from part of the city or another order of its chunks", () => {
    const differ = (chunks: typeof CITY.chunks): number => {
      let n = 0;
      for (const [c, of] of chainRefs(chunks)) for (const [i, ref] of of) if (JSON.stringify(ref) !== JSON.stringify(inContent.get(`${c.id}/${i}`))) n++;
      return n;
    };
    expect(differ(CITY.chunks)).toBe(0);
    expect(differ([...CITY.chunks].reverse())).toBeGreaterThan(50);
    // The chunks of the first tile alone: what a game with that tile in would make of them.
    const first = new Set(INDEX.tiles[0]!.chunks.map((c) => c.id));
    expect(differ(CITY.chunks.filter((c) => first.has(c.id)))).toBeGreaterThan(0);
  });

  it("names in the baked routes only chains the content names", () => {
    const ids = new Set([...inContent.values()].map((r) => r.id));
    for (const row of BAKED.table.routes) for (const id of chainIdsOf(row.id)) expect(ids.has(id), `${row.id}: ${id}`).toBe(true);
  });

  it("has no module of the game make the references again (`chainRefs` is the import's)", () => {
    const src = (dir: string): string[] =>
      readdirSync(join(REPO, dir), { recursive: true, encoding: "utf8" })
        .filter((f) => /\.tsx?$/.test(f))
        .map((f) => `${dir}/${f}`);
    const packages = readdirSync(join(REPO, "packages")).flatMap((p) => src(`packages/${p}/src`));
    const calls = packages.filter((f) => f !== "packages/sim/src/content/lublin/road-chains.ts" && /\bchainRefs\s*\(/.test(readFileSync(join(REPO, f), "utf8")));
    expect(calls).toEqual([]);
  });
});
