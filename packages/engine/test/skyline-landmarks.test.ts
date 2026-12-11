// @ts-expect-error The engine is typed for the browser; the bake writes and reads its table on disk.
import { readFileSync, writeFileSync } from "node:fs";
import { LUBLIN_CHUNKS, type LublinChunkData } from "@seki/sim/lublin";
import { describe, expect, it } from "vitest";
import { SKYLINE_LANDMARKS, mapBuilding, skylineLandmarksOf } from "../src/renderer/mapcity/skyline-landmarks";
import { skylineTable } from "./fixtures/skyline-table";

const TABLE = new URL("../src/renderer/mapcity/skyline-landmarks.generated.ts", import.meta.url);
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const WRITE = env.CITY_MAP_BAKE === "write";

describe("the skyline's landmarks baked (ADR-0115 B3c6a, the curator's W7)", () => {
  it("is the table the castle's buildings on the map give", () => {
    const text = skylineTable(skylineLandmarksOf());
    if (WRITE) writeFileSync(TABLE, text);
    expect(readFileSync(TABLE, "utf8") as string, "the map's castle and the table differ: `pnpm map:bake` writes the table again").toBe(text);
    if (WRITE) return;
    expect(SKYLINE_LANDMARKS).toEqual(skylineLandmarksOf());
    expect(SKYLINE_LANDMARKS.map((l) => l.name)).toEqual(["Zamek", "Kaplica"]);
  });
});

describe("the skyline's landmarks from the chunks under them (ADR-0115 C2)", () => {
  it("finds the castle's buildings in the chunks under their points as in every chunk of the map, reading no other", () => {
    const ids = ["w48500136", "w450180469", "w66258167"];
    const read = new Set<string>();
    const counted: LublinChunkData[] = LUBLIN_CHUNKS.map((c) => new Proxy(c, { get: (t, k, r) => (k === "buildings" && read.add(t.id), Reflect.get(t, k, r) as unknown) }));
    const points = [
      { x: 892, z: 203.5 },
      { x: 893.1, z: 214.6 },
      { x: 941.2, z: 215.5 },
    ];
    ids.forEach((id, i) => {
      const at = points[i]!;
      expect(mapBuilding(id, at, counted)).toBe(LUBLIN_CHUNKS.flatMap((c) => c.buildings).find((b) => b.id === id));
    });
    expect(read.size).toBeGreaterThan(0);
    expect(read.size).toBeLessThan(LUBLIN_CHUNKS.length / 4);
    expect(() => mapBuilding("w48500136", { x: 2690, z: 100 })).toThrow(/no building/);
    expect(SKYLINE_LANDMARKS.length).toBeGreaterThan(0);
  });
});
