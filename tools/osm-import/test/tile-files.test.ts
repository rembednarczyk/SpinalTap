import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { MAP_TILE_FORMAT, MAP_TILE_SIZE, type MapTileIndex } from "../../../packages/core/src/ports/map-tile-port.ts";
import { mapChunkOf } from "../../../packages/sim/src/content/lublin/map-layer.ts";
import type { LublinPropTable } from "../../../packages/sim/src/content/lublin/types.ts";
import {
  NO_ROUTES,
  NO_TRAFFIC,
  dropOtherTiles,
  emitChunkLayer,
  emitMapLayer,
  emitPropsLayer,
  emitRouteTable,
  emitTrafficLayer,
  indexText,
  layerFile,
  readCity,
  readLayer,
  routesFile,
  tileOfChunk,
  tilesOf,
} from "../src/tile-files.ts";

/**
 * The map's tiles on disk (ADR-0114 E1a): what `pnpm osm:build` and `pnpm osm:props` write and
 * the tests' setup reads back, here in a directory of their own with a few of the city's chunks.
 */
const CITY = readCity();
const dirs: string[] = [];
afterAll(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

/** The city's chunks of its first three tiles, in the generators' format (`writeTileFile` would keep them for the run's own reads). */
const written = () => {
  const dir = mkdtempSync(join(tmpdir(), "seki-tiles-"));
  dirs.push(dir);
  const firstTiles = new Set(tilesOf(CITY.chunks).slice(0, 3).map((t) => t.id));
  const chunks = CITY.chunks.filter((c) => firstTiles.has(tileOfChunk(c.bounds)));
  const props: LublinPropTable = Object.fromEntries(chunks.filter((c) => CITY.props[c.id]).map((c) => [c.id, CITY.props[c.id]!]));
  const tiles = tilesOf(chunks);
  for (const t of tiles) {
    writeFileSync(layerFile(t.id, "chunks", dir), emitChunkLayer(t.id, t.chunks));
    writeFileSync(layerFile(t.id, "props", dir), emitPropsLayer(t.id, Object.fromEntries(t.chunks.filter((c) => props[c.id]).map((c) => [c.id, props[c.id]!]))));
    writeFileSync(layerFile(t.id, "map", dir), emitMapLayer(t.id, t.chunks));
    writeFileSync(layerFile(t.id, "traffic", dir), emitTrafficLayer(t.id, NO_TRAFFIC));
  }
  writeFileSync(routesFile(dir), emitRouteTable(NO_ROUTES));
  writeFileSync(join(dir, "index.json"), indexText(tiles.map((t) => t.entry), dir));
  return { dir, chunks, props, tiles };
};

describe("the map's tiles on disk (ADR-0114 E1a)", () => {
  it("reads back the chunks in the city's order and their furniture, from tiles of the line format", () => {
    const { dir, chunks, props, tiles } = written();
    expect(tiles.length).toBe(3);
    const back = readCity(dir);
    expect(JSON.stringify(back.chunks)).toBe(JSON.stringify(chunks));
    expect(JSON.stringify(back.props)).toBe(JSON.stringify(props));
    const index = JSON.parse(readFileSync(join(dir, "index.json"), "utf8")) as MapTileIndex;
    expect(index).toMatchObject({ format: MAP_TILE_FORMAT, tileSize: MAP_TILE_SIZE });
    expect(index.tiles.flatMap((t) => t.chunks.map((c) => c.order)).sort((a, b) => a - b)).toEqual(chunks.map((_, i) => i));
    // A building one line, a piece of furniture one line: git merges the tiles as text.
    const t = tiles[0]!;
    const text = readFileSync(layerFile(t.id, "chunks", dir), "utf8");
    const building = t.chunks.find((c) => c.buildings.length > 0)!.buildings[0]!;
    expect(text.split("\n").map((l) => l.replace(/,$/, ""))).toContain(JSON.stringify(building));
    const propLines = readFileSync(layerFile(t.id, "props", dir), "utf8").split("\n");
    const [chunk, kinds] = Object.entries(readLayer(t.id, "props", dir).props as LublinPropTable)[0]!;
    const [kind, row] = Object.entries(kinds)[0]!;
    expect(propLines).toContain(`${JSON.stringify(chunk)}:{`);
    expect(propLines).toContain(`${JSON.stringify(kind)}:[`);
    expect(propLines.some((l) => l.replace(/,$/, "") === row!.slice(0, 5).map((n) => JSON.stringify(n)).join(","))).toBe(true);
  });

  it("keeps the city's order whatever the order of the tiles in the index", () => {
    const { dir, chunks } = written();
    const file = join(dir, "index.json");
    const index = JSON.parse(readFileSync(file, "utf8")) as MapTileIndex;
    writeFileSync(file, JSON.stringify({ ...index, tiles: [...index.tiles].reverse() }));
    expect(readCity(dir).chunks.map((c) => c.id)).toEqual(chunks.map((c) => c.id));
  });

  it("reads the city of some tiles alone, in the city's order, with their furniture and map layer only (ADR-0114 E4)", () => {
    const { dir, chunks, props, tiles } = written();
    const only = new Set([tiles[2]!.id, tiles[0]!.id]);
    const kept = chunks.filter((c) => only.has(tileOfChunk(c.bounds)));
    expect(kept.length).toBeLessThan(chunks.length);
    const back = readCity(dir, true, only);
    expect(back.chunks.map((c) => c.id)).toEqual(kept.map((c) => c.id));
    expect(Object.keys(back.props)).toEqual(kept.filter((c) => props[c.id]).map((c) => c.id));
    expect(JSON.stringify(back.map)).toBe(JSON.stringify(kept.map(mapChunkOf)));
  });

  it("drops the files of a layer whose tile is gone and leaves the other layer", () => {
    const { dir, tiles } = written();
    const [kept, ...rest] = tiles.map((t) => t.id);
    dropOtherTiles("chunks", new Set([kept!]), dir);
    expect(readdirSync(dir).filter((f) => f.endsWith(".chunks.json"))).toEqual([`${kept}.chunks.json`]);
    for (const id of rest) expect(existsSync(layerFile(id, "props", dir))).toBe(true);
  });

  it("refuses a tile of another format", () => {
    const { dir, tiles } = written();
    const id = tiles[0]!.id;
    writeFileSync(layerFile(id, "props", dir), JSON.stringify({ format: MAP_TILE_FORMAT + 1, props: {} }));
    expect(() => readLayer(id, "props", dir)).toThrow(`map/${id}.props.json: map tile format ${MAP_TILE_FORMAT + 1}`);
  });

  it("holds in every committed tile's map layer its chunks cut for the city map, and reads it back in the city's order (ADR-0115 B3)", () => {
    for (const t of tilesOf(CITY.chunks)) expect(readFileSync(layerFile(t.id, "map"), "utf8"), t.id).toBe(emitMapLayer(t.id, t.chunks));
    expect(JSON.stringify(CITY.map)).toBe(JSON.stringify(CITY.chunks.map(mapChunkOf)));
    const { dir, chunks } = written();
    expect(JSON.stringify(readCity(dir).map)).toBe(JSON.stringify(chunks.map(mapChunkOf)));
    rmSync(layerFile(tilesOf(chunks)[0]!.id, "map", dir));
    expect(readCity(dir).map).toBeUndefined();
  });
});
