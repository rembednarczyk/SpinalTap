import { describe, expect, it } from "vitest";
import { LUBLIN_CHUNKS } from "../../../packages/sim/src/content/lublin";

/**
 * The Castle's gate (G-078, T-040): its passage through the gate wing w48500136 was a footpath's
 * default 2.4 × 3.4 m; the portal measures about 3.8 × 5.8 m.
 */
describe("the Castle's gate (G-078)", () => {
  it("is a carriage gate 3.8 m wide and 5.8 m high", () => {
    const gate = LUBLIN_CHUNKS.flatMap((c) => c.passages ?? []).filter((p) => p.building === "w48500136");
    expect(gate).toHaveLength(1);
    expect(gate[0]!.width).toBe(3.8);
    expect(gate[0]!.height).toBe(5.8);
  });
});
