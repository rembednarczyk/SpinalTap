import { describe, expect, it } from "vitest";
import type { MapTileIndex } from "../../../packages/core/src/ports/map-tile-port.ts";
import { type PointRun, type TilesRun, layerBytes, noteOutside } from "../src/tiles-probe.ts";
import { tilesReport } from "../src/tiles-report.ts";

/**
 * `pnpm tiles:measure` (decision of 12.12): the bytes of a set of tiles from the index, the reads of a chunk whose tile
 * is not in (and none once it came), and the short report, with and without a ref.
 */

const layers = (n: number) => ({ chunks: { sha256: "", bytes: n }, props: { sha256: "", bytes: 10 }, map: { sha256: "", bytes: 100 }, traffic: { sha256: "", bytes: 7 } });
const bounds = { minX: 0, maxX: 1, minZ: 0, maxZ: 1 };
const INDEX = {
  format: 1,
  tileSize: 1000,
  tiles: [
    { id: "0_0", chunks: [{ id: "a", district: "d", bounds, order: 0 }], layers: layers(1000) },
    { id: "1_0", chunks: [{ id: "b", district: "d", bounds, order: 1 }], layers: layers(2000) },
  ],
} as unknown as MapTileIndex;

describe("tiles:measure", () => {
  it("sums the layers' bytes of the tiles from the index", () => {
    expect(layerBytes(INDEX, ["0_0", "1_0"], ["chunks", "props"])).toBe(3020);
    expect(layerBytes(INDEX, ["1_0"], ["traffic"])).toBe(7);
    expect(() => layerBytes(INDEX, ["9_9"], ["map"])).toThrow(/9_9/);
  });

  it("notes each read of a chunk whose tile is not in past its id, district and bounds, and none once it came", () => {
    const held = new Set(["0_0"]);
    const chunk = (id: string) => ({ id, district: "d", bounds, street: [id] });
    const registry = {
      index: INDEX,
      has: (id: string) => held.has(id),
      tilesIn: () => [...held],
      tables: { chunks: [chunk("a"), chunk("b")], props: { a: [], b: [] } },
    } as unknown as Parameters<typeof noteOutside>[0];
    let set: { chunks: readonly { id: string; street?: unknown }[]; props: Record<string, unknown> } | null = null;
    const reads = noteOutside(registry, (t) => (set = t as unknown as typeof set));
    const [a, b] = set!.chunks;
    void [a!.street, b!.id, b!.street, set!.props.a, set!.props.b];
    expect(reads).toEqual(["b.street", "props.b"]);
    expect(Object.keys(b!)).toEqual(["id", "district", "bounds", "street"]);
    expect(reads.slice(2)).toEqual(["b keys", "b own street"]);
    held.add("1_0");
    void [b!.street, set!.props.b, Object.keys(b!), "street" in b!];
    expect(reads).toHaveLength(4);
  });

  const point = (name: string, o: { content: number; ghosts?: number; ticks?: number; fetched?: string[]; mode?: PointRun["mode"]; error?: string }): PointRun => {
    const ids = Array.from({ length: o.content }, (_, i) => `${i}_0`);
    return {
      name,
      x: 0,
      z: 0,
      mode: o.mode ?? "kafle",
      start: name === "START" ? "nowa gra" : "wczytanie",
      boot: { content: ids, traffic: ids, contentBytes: o.content * 200_000, trafficBytes: 26_000, ms: 50 },
      session: { ms: 1200, stepsMs: 400, ticks: o.ticks ?? 60, error: o.error ?? null },
      ghosts: { count: o.ghosts ?? 0, first: o.ghosts ? ["props.nabrzeze-0-0"] : [] },
      fetched: { content: o.fetched ?? [], traffic: [] },
      after: { content: [...ids, ...(o.fetched ?? [])], traffic: ids },
    };
  };
  const run = (points: PointRun[]): TilesRun => ({ meta: { steps: 60, tiles: 16, mapBytes: 1_607_264 }, points });

  it("reports one row a point and no notes when nothing read a tile off memory", () => {
    const text = tilesReport(run([point("START", { content: 12 }), point("QUAY", { content: 4 })]), "HEAD abc", undefined, 40);
    const lines = text.split("\n");
    expect(lines[0]).toBe("tiles:measure: HEAD abc; 2 punktów, 60 kroków; 16 kafli, warstwa map 1607 kB zawsze cała; 40 s");
    expect(lines[1]).toMatch(/^punkt\s+treść\s+ruch\s+treść kB\s+ruch kB\s+otwarcie ms\s+sesja ms\s+kroki ms\s+duchy\s+dociągnięte\s+po krokach$/);
    expect(lines[2]).toMatch(/^START\s+12\s+12\s+2400\s+26\s+50\s+1200\s+400\s+0\s+0\s+12\/12$/);
    expect(lines[3]).toMatch(/^QUAY\*\s+4\s+4\s+800\s/);
    expect(lines.at(-1)).toBe("uwagi: brak (0 odczytów spoza pamięci, gra nie stała)");
  });

  it("puts ref→HEAD where they differ, and notes a failed session, the ghosts, a held game and the tiles fetched", () => {
    const head = run([point("START", { content: 12 }), point("QUAY", { content: 4, ghosts: 2, ticks: 50, fetched: ["0_0"] })]);
    const ref = { name: "main", run: run([point("START", { content: 16, mode: "miasto" }), point("QUAY", { content: 16, mode: "miasto" })]) };
    const lines = tilesReport(head, "HEAD", ref).split("\n");
    expect(lines[0]).toBe("tiles:measure: main → HEAD; 2 punktów, 60 kroków; 16 kafli, warstwa map 1607 kB zawsze cała; całe miasto przy rozruchu (bez MapTileStream): main");
    expect(lines[2]).toMatch(/^START\s+16→12\s+16→12\s+3200→2400\s+26\s+50\s/);
    expect(lines.slice(-3)).toEqual([
      "- HEAD QUAY: 2 odczytów kafli spoza pamięci, np. props.nabrzeze-0-0",
      "- HEAD QUAY: gra stała 10 z 60 kroków (kafle w drodze)",
      "- HEAD QUAY: dociągnięte po rozruchu [0_0]",
    ]);
    // A session that failed on a ghost: its error, and no held game on top.
    const failed = run([point("START", { content: 12, ghosts: 1, ticks: 0, error: "chunk nabrzeze-0-0: its tile is not loaded" })]);
    expect(tilesReport(failed, "HEAD").split("\n").slice(-2)).toEqual(["- HEAD START: sesja padła: chunk nabrzeze-0-0: its tile is not loaded", "- HEAD START: 1 odczytów kafli spoza pamięci, np. props.nabrzeze-0-0"]);
    expect(() => tilesReport(head, "HEAD", { name: "main", run: run([point("START", { content: 16 })]) })).toThrow(/QUAY is not in main's run/);
  });
});
