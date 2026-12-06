import { types } from "node:util";
import { describe, expect, it, vi } from "vitest";

/**
 * The rain asks the metro's roofs per drop and frame (`BabylonRenderer.roofOver`), so they read plain arrays: a read
 * through `METRO_ENTRANCES` or `METRO_PLATFORMS` goes through their Proxy's trap, about ten times the cost per frame in
 * rain (v1436, ADR-0115 B3b3b2b). Here the Proxies throw on any read, so a roof check that goes back to them fails.
 */
vi.mock("@seki/sim", async (original) => {
  const sim = await original<typeof import("@seki/sim")>();
  const banned = (name: string): readonly never[] =>
    new Proxy([], {
      get: () => {
        throw new Error(`${name} read in the rain's roof check`);
      },
    });
  return { ...sim, METRO_ENTRANCES: banned("METRO_ENTRANCES"), METRO_PLATFORMS: banned("METRO_PLATFORMS") };
});

const { metroEntrances, metroPlatforms } = await import("@seki/sim");
const { pavilionRoofOver } = await import("../src/renderer/metro/pavilion-roof");
const { platformRoofOver } = await import("../src/renderer/metro/platform-view");

describe("the metro roofs over the rain", () => {
  it("read plain arrays, not the content's Proxies", () => {
    expect(types.isProxy(metroEntrances())).toBe(false);
    expect(types.isProxy(metroPlatforms())).toBe(false);
    expect(metroEntrances()).toBe(metroEntrances());
    expect(metroPlatforms().length).toBeGreaterThan(0);
  });

  it("answer under a pavilion's roof and over a platform's vault without touching them", () => {
    const e = metroEntrances()[0]!;
    const r = e.roof;
    expect(pavilionRoofOver((r.minX + r.maxX) / 2, e.street + 1, (r.minZ + r.maxZ) / 2)).toBe(true);
    expect(pavilionRoofOver(r.maxX + 50, e.street + 1, r.maxZ + 50)).toBe(false);
    const p = metroPlatforms()[0]!;
    const v = p.platform.vaults[0]!.bounds;
    expect(platformRoofOver((v.minX + v.maxX) / 2, p.platform.floor + 2, (v.minZ + v.maxZ) / 2)).toBe(true);
    expect(platformRoofOver((v.minX + v.maxX) / 2, p.street + 1, (v.minZ + v.maxZ) / 2)).toBe(false);
  });
});
