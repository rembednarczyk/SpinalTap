// @ts-expect-error The engine is typed for the browser; the test reads the kit off disk.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ATRIUM, MALL_LEVELS, SKYLIGHT, skylightPieces } from "@seki/sim";
import { alchemiaGeometry } from "../src/renderer/alchemia/alchemia-geometry";
import { hallRoofOver } from "../src/renderer/alchemia/alchemia-view";
import { parseCityKit } from "../src/renderer/city-kit-data";

/**
 * The glass roof over Alchemia's atrium (decision of the user of 30.11): a lantern skylight on the
 * roof's slab inside the atrium's balustrade, drawn as the gallery's glass (a frame), the rain
 * stopped under it. Before, the atrium was open to the sky and it rained down to the fountain on P0.
 */
describe("the glass roof over Alchemia's atrium (30.11)", () => {
  const mid = { x: (ATRIUM.x0 + ATRIUM.x1) / 2, z: (ATRIUM.z0 + ATRIUM.z1) / 2 };

  it("stops the rain in the atrium down to the fountain, not over the glass or on the roof garden round it", () => {
    for (const y of [MALL_LEVELS.p0 + 1, MALL_LEVELS.p2 + 1, MALL_LEVELS.roof + 1]) expect(hallRoofOver(mid.x, y, mid.z), `y ${y}`).toBe(true);
    expect(hallRoofOver(mid.x, SKYLIGHT.y1 + 0.5, mid.z)).toBe(false);
    // The garden's ring path round the atrium stays under the sky.
    expect(hallRoofOver(mid.x, MALL_LEVELS.roof + 1, ATRIUM.z0 - 1.5)).toBe(false);
  });

  it("stands inside the atrium's opening on the roof's slab, over the walkers' heads, and stops nobody", () => {
    const pieces = skylightPieces();
    expect(pieces.filter((p) => p.kind === "pane")).toHaveLength(4);
    for (const p of pieces) {
      expect(p.solid).toBe(false);
      expect(p.box.x0).toBeGreaterThanOrEqual(ATRIUM.x0 - 0.06);
      expect(p.box.x1).toBeLessThanOrEqual(ATRIUM.x1 + 0.06);
      expect(p.box.z0).toBeGreaterThanOrEqual(ATRIUM.z0 - 0.06);
      expect(p.box.z1).toBeLessThanOrEqual(ATRIUM.z1 + 0.06);
      expect(p.box.y0).toBeGreaterThanOrEqual(MALL_LEVELS.roof);
      expect(p.box.y1).toBeLessThanOrEqual(SKYLIGHT.y1 + 1e-9);
    }
    // Bars across every 1.4 m or so: the glass reads as glass from the gallery below.
    expect(pieces.filter((p) => p.kind === "frame").length).toBeGreaterThan(10);
  });

  it("is drawn with the gallery outside: frame over the atrium, at the skylight's height", () => {
    const bytes = (readFileSync as (url: URL) => Uint8Array)(new URL("../../app/public/city/city-kit.glb", import.meta.url));
    const data = parseCityKit(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
    const { outside } = alchemiaGeometry(data, skylightPieces());
    // Nothing of the gallery stood over the open atrium: what is there now is the skylight.
    const before = alchemiaGeometry(data, []).outside;
    expect(outside.indices.length).toBeGreaterThan(0);
    let over = 0;
    for (let i = 0; i < outside.positions.length; i += 3) {
      const [x, y, z] = [outside.positions[i]!, outside.positions[i + 1]!, outside.positions[i + 2]!];
      // The bars' boxes end on the opening's edges: their corners lie on it, none outside.
      if (x >= ATRIUM.x0 - 0.1 && x <= ATRIUM.x1 + 0.1 && z >= ATRIUM.z0 - 0.1 && z <= ATRIUM.z1 + 0.1 && Math.abs(y - SKYLIGHT.y1) < 0.2) over++;
    }
    expect(over).toBeGreaterThan(40);
    let was = 0;
    for (let i = 0; i < before.positions.length; i += 3) if (Math.abs(before.positions[i + 1]! - SKYLIGHT.y1) < 0.2 && before.positions[i]! >= ATRIUM.x0 - 0.1 && before.positions[i]! <= ATRIUM.x1 + 0.1) was++;
    expect(was).toBe(0);
  });
});
