import { LUBLIN_CHUNKS, type LublinChunkData } from "@seki/sim/lublin";
import { describe, expect, it } from "vitest";
import { SKYLINE_LANDMARKS, mapBuilding } from "../src/renderer/mapcity/skyline-landmarks";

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
