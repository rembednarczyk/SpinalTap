// @ts-expect-error The engine is typed for the browser; the test reads the roof modules' imports off disk.
import { readFileSync } from "node:fs";
import type * as Sim from "@seki/sim";
import { METRO_ENTRANCES, metroEntrances, metroPlatforms } from "@seki/sim";
import { afterAll, describe, expect, it, vi } from "vitest";
import { pavilionsIn } from "../src/renderer/metro/pavilion-bake";
import type * as PavilionRoof from "../src/renderer/metro/pavilion-roof";
import type * as PlatformRoof from "../src/renderer/metro/platform-roof";

/**
 * The rain asks the metro's roofs per drop and frame (`BabylonRenderer.roofOver`), so they read plain arrays: a read
 * through `METRO_ENTRANCES` or `METRO_PLATFORMS` goes through their Proxy's trap, about ten times the cost per frame in
 * rain (v1436, ADR-0115 B3b3b2b). Here the Proxies throw on any read, so a roof check that goes back to them fails.
 *
 * G-1165: a worker without isolation (the `shared` project) keeps its modules from file to file, and a module loaded
 * against the throwing Proxies keeps them: `barrier-models.test.ts` after this file read them through `pavilionsIn`. So
 * the mock is `vi.doMock`, not the hoisted `vi.mock`, and reaches only private copies of the two roof modules (an id
 * no other file loads, Test Double scoped to its test, Meszaros), and the roof modules load nothing but `@seki/sim`.
 */
const ROOFS = ["pavilion-roof", "platform-roof"] as const;
const roofUrl = (name: (typeof ROOFS)[number]): URL => new URL(`../src/renderer/metro/${name}.ts`, import.meta.url);

vi.doMock("@seki/sim", async (original) => {
  const sim = await original<typeof Sim>();
  const banned = (name: string): readonly never[] =>
    new Proxy([], {
      get: () => {
        throw new Error(`${name} read in the rain's roof check`);
      },
    });
  return { ...sim, METRO_ENTRANCES: banned("METRO_ENTRANCES"), METRO_PLATFORMS: banned("METRO_PLATFORMS") };
});
afterAll(() => {
  vi.doUnmock("@seki/sim");
});

const privateCopy = async (name: (typeof ROOFS)[number]): Promise<unknown> => import(/* @vite-ignore */ `${roofUrl(name).pathname}?plain-roofs`);
const { pavilionRoofOver } = (await privateCopy("pavilion-roof")) as typeof PavilionRoof;
const { platformRoofOver } = (await privateCopy("platform-roof")) as typeof PlatformRoof;

describe("the metro roofs over the rain", () => {
  it("read arrays computed once, past the throwing Proxies", () => {
    expect(metroEntrances()).toBe(metroEntrances());
    expect(metroPlatforms()).toBe(metroPlatforms());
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

  it("leave the renderer's shared modules on the real Proxies (G-1165)", () => {
    // A module of the renderer other files load as well, imported by this file before the mock: it reads the real
    // `METRO_ENTRANCES`, so a mock hoisted over the whole file (`vi.mock`) throws here, as it did in the next file.
    const e = METRO_ENTRANCES[0]!;
    expect(pavilionsIn({ minX: e.spot.x - 1, maxX: e.spot.x + 1, minZ: e.spot.z - 1, maxZ: e.spot.z + 1 })).toContain(e);
    // The roof modules load nothing but `@seki/sim` (and types): a module they took in would be loaded against the mock.
    for (const name of ROOFS) {
      const imports = [...(readFileSync as (url: URL, encoding: "utf8") => string)(roofUrl(name), "utf8").matchAll(/^import (?!type )[^;]*? from "([^"]+)";/gm)].map((m) => m[1]);
      expect(imports, name).toEqual(["@seki/sim"]);
    }
  });
});
