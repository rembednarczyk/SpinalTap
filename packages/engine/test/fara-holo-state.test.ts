import { describe, expect, it } from "vitest";
import { FARA_HOLO } from "@seki/sim";
import { MeshSink } from "../src/renderer/mesh-sink";
import { FaraHoloState, faraHoloSpot, planFaraHolo } from "../src/renderer/mapcity/fara-holo-signs";

describe("the fara's hologram on and off (ADR-0108, Wierni hologramu)", () => {
  it("moves its version only on a change, and its spot is where the hologram's panes are planned", () => {
    const state = new FaraHoloState();
    expect(state.lit).toBe(true);
    state.set(true);
    expect(state.version).toBe(0);
    state.set(false);
    state.set(false);
    expect([state.lit, state.version]).toEqual([false, 1]);
    const spot = faraHoloSpot();
    expect(FARA_HOLO.x >= spot.minX && FARA_HOLO.x <= spot.maxX && FARA_HOLO.z >= spot.minZ && FARA_HOLO.z <= spot.maxZ).toBe(true);
    // The cell holding that spot plans the panes.
    const cell = { minX: Math.floor(FARA_HOLO.x / 64) * 64, maxX: Math.floor(FARA_HOLO.x / 64) * 64 + 64, minZ: Math.floor(FARA_HOLO.z / 64) * 64, maxZ: Math.floor(FARA_HOLO.z / 64) * 64 + 64 };
    expect(planFaraHolo(new MeshSink(), cell)).toBeGreaterThan(0);
  });
});
