import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { REPO } from "../../osm-import/src/paths.ts";
import { readIndex } from "../../osm-import/src/tile-files.ts";
import { chunksOfTiles, districtsOf } from "../../osm-import/src/tile-scope.ts";
import { writeKind } from "../src/scan-base.ts";
import type { FoundKey } from "../src/scan-keys.ts";
import type { TileIndex } from "../src/scan-tiles.ts";
import { type ScanInputs, partOf, scanCodeFiles, scanDataFiles, scanInputs, tileFingerprints } from "../src/tile-inputs.ts";
import { holdKept, keepTiles, splitChanged } from "../src/tile-memory.ts";

/**
 * The inputs of the scan of one tile and the findings kept per tile (ADR-0114 E4 part 2,
 * `tile-inputs.ts`, `tile-memory.ts`). That a scan of tiles reads only its districts' raw data is
 * held here by the list of the scan's modules that name it; that its keys equal the whole scan's
 * was measured on the city (ADR-0114 „Wykonanie E4”).
 */

/** Krakowskie on two tiles side by side, Nabrzeże on one far off; no curated core. */
const INDEX: TileIndex = {
  tiles: [
    { id: "0_0", chunks: [{ id: "krakowskie-0-0" }] },
    { id: "1_0", chunks: [{ id: "krakowskie-1-0" }] },
    { id: "9_9", chunks: [{ id: "nabrzeze-0-0" }] },
  ],
};
const INPUTS: ScanInputs = {
  whole: "w",
  tiles: new Map([
    ["0_0", "a"],
    ["1_0", "b"],
    ["9_9", "c"],
  ]),
  districts: new Map([
    ["krakowskie", "k"],
    ["nabrzeze", "n"],
  ]),
};
const prints = (inputs: Partial<ScanInputs>) => tileFingerprints(INDEX, {}, { ...INPUTS, ...inputs }, []);
const changed = (inputs: Partial<ScanInputs>) => {
  const [a, b] = [prints({}), prints(inputs)];
  return [...a.keys()].filter((t) => a.get(t) !== b.get(t));
};

describe("the inputs of a tile's scan (tile-inputs.ts)", () => {
  it("parts the data into a tile's, a district's and every tile's", () => {
    const tiles = new Set(["0_0", "-1_2"]);
    expect(partOf("packages/app/public/map/-1_2.chunks.json", tiles)).toEqual({ tile: "-1_2" });
    expect(partOf("packages/app/public/map/0_0.map.json", tiles)).toEqual({ tile: "0_0" });
    // The traffic's net is read whole; a tile not in the index is no tile's.
    expect(partOf("packages/app/public/map/0_0.traffic.json", tiles)).toBe("whole");
    expect(partOf("packages/app/public/map/7_7.props.json", tiles)).toBe("whole");
    expect(partOf("data/osm/nabrzeze.json", tiles)).toEqual({ district: "nabrzeze" });
    expect(partOf("data/terrain/stare-miasto.bin", tiles)).toEqual({ district: "stare-miasto" });
    // Not a district of DISTRICTS, or not its raw data read by `readDistricts`: every tile's.
    expect(partOf("data/osm/sources.json", tiles)).toBe("whole");
    expect(partOf("data/osm/points/trees.json", tiles)).toBe("whole");
    expect(partOf("data/orto/nabrzeze.cover.png", tiles)).toBe("whole");
  });

  it("changes the fingerprints of the tiles that load a changed tile or district, and of every tile for the rest", () => {
    expect(changed({ tiles: new Map([...INPUTS.tiles, ["1_0", "b2"]]) })).toEqual(["0_0", "1_0"]);
    expect(changed({ districts: new Map([...INPUTS.districts, ["nabrzeze", "n2"]]) })).toEqual(["9_9"]);
    expect(changed({ districts: new Map([...INPUTS.districts, ["krakowskie", "k2"]]) })).toEqual(["0_0", "1_0"]);
    expect(changed({ whole: "w2" })).toEqual(["0_0", "1_0", "9_9"]);
    // The curated core is loaded by every tile's scan: its change is every tile's.
    const core = (inputs: ScanInputs) => tileFingerprints(INDEX, {}, inputs, ["nabrzeze"]);
    const [a, b] = [core(INPUTS), core({ ...INPUTS, tiles: new Map([...INPUTS.tiles, ["9_9", "c2"]]) })];
    expect([...a.keys()].filter((t) => a.get(t) !== b.get(t))).toEqual(["0_0", "1_0", "9_9"]);
  });

  it("parts every file of the city's data, and digests each tile of the index and each district", () => {
    const index = readIndex();
    const ids = new Set(index.tiles.map((t) => t.id));
    const parts = scanDataFiles().map((f) => partOf(f, ids));
    expect(parts.filter((p) => p !== "whole" && "tile" in p).length).toBeGreaterThanOrEqual(2 * index.tiles.length);
    const inputs = scanInputs(index);
    expect([...inputs.tiles.keys()].sort()).toEqual([...ids].sort());
    expect([...inputs.districts.keys()].sort()).toEqual(districtsOf(chunksOfTiles([...ids], index)).map((d) => d.slug).sort());
  });

  // The modules of the scan that name a district's raw data: each reads `readDistricts()` (or a
  // district its caller names), or only digests the files. A new one fails here: route it through
  // `readDistricts`, or the fingerprint of a tile misses a change of the district it reads.
  it("knows every module of the scan that reads a district's raw data", () => {
    const named = scanCodeFiles().filter((f) => /"data\/(osm|terrain)"/.test(readFileSync(join(REPO, f), "utf8")));
    expect(named).toEqual([
      "tools/glitch-scan/src/tile-inputs.ts", // digests
      "tools/glitch-scan/test/scan-cache.ts", // digests
      "tools/glitch-scan/test/scan-makers.ts", // readSourceOsm: readDistricts
      "tools/gugik/src/nmpt.ts", // loadDistrictDtm: the caller's district
      "tools/osm-import/src/load.ts", // loadInputs: readDistricts
      "tools/osm-import/src/props-art.ts", // readDistricts
      "tools/osm-import/src/props-osm.ts", // readDistricts
      "tools/osm-import/src/table-inputs.ts", // digests
      "tools/osm-import/test/city.ts", // digests
    ]);
  });
});

describe("the findings kept per tile (tile-memory.ts)", () => {
  const dir = mkdtempSync(join(tmpdir(), "seki-scan-tiles-"));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));
  const key = (chunk: string, n = 1): [string, FoundKey] => [`${chunk} 1,2`, { n, samples: n, what: `${chunk} at 1,2` }];

  it("scans the tiles whose fingerprint kept nothing and holds the kept keys of the rest to the base", () => {
    const fingerprints = prints({});
    const found = new Map([["kind-a", new Map([key("krakowskie-0-0"), key("nabrzeze-0-0", 2)])]]);
    keepTiles(dir, ["0_0", "9_9"], fingerprints, found, INDEX);
    expect(splitChanged(dir, fingerprints).changed).toEqual(["1_0"]);
    const moved = prints({ whole: "w2" });
    expect(splitChanged(dir, moved).changed).toEqual(["0_0", "1_0", "9_9"]);

    const { kept } = splitChanged(dir, fingerprints);
    const base = join(dir, "base");
    writeKind(base, "kind-a", new Map([["krakowskie-0-0 1,2", 1], ["krakowskie-1-0 1,2", 4]]));
    const held = holdKept(kept, base, INDEX);
    expect([...held.keys.get("kind-a")!.keys()]).toEqual(["krakowskie-0-0 1,2", "nabrzeze-0-0 1,2"]);
    // The key of 9_9 is new; the base's key of 1_0, a tile not kept, is not held as gone.
    const [d] = held.diffs;
    expect(d!.added.map((a) => a.key)).toEqual(["nabrzeze-0-0 1,2"]);
    expect(d!.removed).toEqual([]);
  });
});
