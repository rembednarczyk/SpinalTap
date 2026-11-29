import { describe, expect, it } from "vitest";
import { FARA_HOLO, FARA_HOLO_FOOT } from "@seki/sim";
import { MeshSink } from "../src/renderer/mesh-sink";
import { FaraHoloState, faraHoloSpot, planFaraHolo } from "../src/renderer/mapcity/fara-holo-signs";
import { planKagamiAd } from "../src/renderer/mapcity/fara-kagami-ad";

describe("the fara's hologram on and off (ADR-0108, Wierni hologramu)", () => {
  it("moves its version only on a change, and its spot is where the hologram's panes are planned", () => {
    const state = new FaraHoloState();
    expect(state.lit).toBe(true);
    state.set(true);
    expect(state.version).toBe(0);
    state.set(false);
    state.set(false);
    expect([state.lit, state.kagami, state.version]).toEqual([false, false, 1]);
    state.set(false, true);
    expect([state.lit, state.kagami, state.version]).toEqual([false, true, 2]);
    const spot = faraHoloSpot();
    expect(FARA_HOLO.x >= spot.minX && FARA_HOLO.x <= spot.maxX && FARA_HOLO.z >= spot.minZ && FARA_HOLO.z <= spot.maxZ).toBe(true);
    // The cell holding that spot plans the panes.
    const cell = { minX: Math.floor(FARA_HOLO.x / 64) * 64, maxX: Math.floor(FARA_HOLO.x / 64) * 64 + 64, minZ: Math.floor(FARA_HOLO.z / 64) * 64, maxZ: Math.floor(FARA_HOLO.z / 64) * 64 + 64 };
    expect(planFaraHolo(new MeshSink(), cell)).toBeGreaterThan(0);
    expect(planKagamiAd(new MeshSink(), cell)).toBeGreaterThan(0);
    expect(planKagamiAd(new MeshSink(), { minX: cell.maxX, maxX: cell.maxX + 64, minZ: cell.minZ, maxZ: cell.maxZ })).toBe(0);
  });

  it("stands Kagami's ad over the projector, both ways, with the brand readable from the north and from the south", () => {
    const sink = new MeshSink();
    const cell = { minX: FARA_HOLO.x - 1, maxX: FARA_HOLO.x + 1, minZ: FARA_HOLO.z - 1, maxZ: FARA_HOLO.z + 1 };
    planKagamiAd(sink, cell);
    const normals = sink.normals;
    const zs = new Set<number>();
    for (let i = 2; i < normals.length; i += 3) zs.add(Math.sign(normals[i]!));
    expect([...zs].sort()).toEqual([-1, 1]);
    // Over the foundations' top, under the church's eaves (nothing on the ground nor in the sky).
    const ys = sink.positions.filter((_, i) => i % 3 === 1);
    expect(Math.min(...ys)).toBeGreaterThan(FARA_HOLO_FOOT);
    expect(Math.max(...ys)).toBeLessThan(FARA_HOLO_FOOT + 10);
  });
});
