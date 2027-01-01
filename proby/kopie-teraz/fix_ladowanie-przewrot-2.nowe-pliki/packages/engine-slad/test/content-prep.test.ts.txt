import { describe, expect, it, vi } from "vitest";

/**
 * ADR-0114 E1b, ADR-0057: the Fara hologram's panes, computed on first use, are computed behind
 * the loading screen (`RendererLoading.prepare`, its city stage), so the frame in which the
 * hologram lights draws them without computing them (about 37 ms). In a module graph of its own,
 * so no other test computed them before; the renderer's scene is a fake that is always ready.
 */

const flush = async (n = 5) => {
  for (let i = 0; i < n; i++) await Promise.resolve();
};

const fakeDeps = () => ({
  stage: {
    scene: {
      meshes: [],
      getEngine: () => ({ getCaps: () => ({ instancedArrays: true }) }),
      whenReadyAsync: async () => {},
      isReady: () => true,
      render: () => {},
    },
    pacer: { canDraw: true, canWarmUp: true, drawn: () => {} },
  },
  materials: { setShadowMatrix: () => {} },
  shadow: { update: () => null },
  characters: { modelLoading: { start: async () => [], clothes: () => () => false, meshes: () => [], rest: () => {} } },
  cityKit: async () => {},
  cityWaiting: () => 0,
  gbuffer: null,
});

describe("content prepared behind the loading screen", () => {
  it("computes the Fara hologram's panes during the start, before the first frame of play", async () => {
    vi.resetModules();
    const sim = await import("@seki/sim");
    const { RendererLoading } = await import("../src/renderer/renderer-loading");
    expect(sim.lazyFilled(sim.FARA_HOLO_FACETS)).toBe(false);
    expect(sim.lazyFilled(sim.FARA_HOLO_INNER)).toBe(false);
    const loading = new RendererLoading(fakeDeps() as unknown as ConstructorParameters<typeof RendererLoading>[0]);
    let over = false;
    void loading.prepare({ x: 0, y: 0, z: 0 }, () => {}).then(() => (over = true));
    for (let frames = 0; !over && frames < 100; frames++) {
      await flush();
      loading.tick();
    }
    expect(over).toBe(true);
    // The start is over: the frames of play find them computed.
    expect(sim.lazyFilled(sim.FARA_HOLO_FACETS)).toBe(true);
    expect(sim.lazyFilled(sim.FARA_HOLO_INNER)).toBe(true);
  }, 60_000);
});
