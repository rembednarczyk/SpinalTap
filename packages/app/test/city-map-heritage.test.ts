import { describe, expect, it } from "vitest";
import { buildCityMap } from "../src/city-map";

/**
 * The listed houses' names on the city map (G-1013): a building with the register's `heritage` and a
 * house's use (residential) keeps its OSM name since T-390, and the map names it, closer in than the
 * landmarks (`heritage`, its own rank among the labels).
 */

const labels = buildCityMap().labels!;

/** The two the curator's review of T-390 found, where the import puts them. */
const HOUSES = [
  { name: "Klasztor zakonu Kapucynów", x: 52.6, z: -84.6 },
  { name: "Archiwum Państwowe w Lublinie", x: 625.5, z: -151.8 },
] as const;

describe("the listed houses' names on the city map (G-1013)", () => {
  it("names each listed house once, over it", () => {
    for (const h of HOUSES) {
      const own = labels.filter((l) => l.text === h.name);
      expect(own, h.name).toHaveLength(1);
      expect(own[0]!.kind, h.name).toBe("heritage");
      expect(Math.hypot(own[0]!.x - h.x, own[0]!.z - h.z), h.name).toBeLessThan(1);
    }
  });

  it("leaves the landmarks their own rank: no building is named both ways", () => {
    const landmark = new Set(labels.filter((l) => l.kind === "landmark").map((l) => `${l.text} ${l.x} ${l.z}`));
    expect(labels.filter((l) => l.kind === "heritage" && landmark.has(`${l.text} ${l.x} ${l.z}`))).toEqual([]);
  });
});
