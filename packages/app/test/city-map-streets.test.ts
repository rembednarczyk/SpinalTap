import { describe, expect, it } from "vitest";
import { MAP_CHUNKS } from "@seki/sim";
import { buildCityMap } from "../src/city-map";

/**
 * Curved streets' names on the city map (G-1011, T-387): a street drawn as an arc of short
 * segments, none 24 m long, had no label; a run of gently turning segments is one run now.
 */

const labels = buildCityMap().labels!;
const streets = labels.filter((l) => l.kind === "street");

describe("the streets' names on the city map (G-1011)", () => {
  it("names the arcs of Plac Wolności and Plac Po Farze", () => {
    for (const name of ["Plac Wolności", "Plac Po Farze"]) expect(streets.some((l) => l.text === name), name).toBe(true);
  });

  it("names every named street 60 m long or more", () => {
    const length = (line: readonly number[]): number => {
      let sum = 0;
      for (let i = 2; i + 1 < line.length; i += 2) sum += Math.hypot(line[i]! - line[i - 2]!, line[i + 1]! - line[i - 1]!);
      return sum;
    };
    const totals = new Map<string, number>();
    for (const s of MAP_CHUNKS.flatMap((c) => c.streets)) if (s.name) totals.set(s.name, (totals.get(s.name) ?? 0) + length(s.line));
    const missing = [...totals].filter(([name, m]) => m >= 60 && !labels.some((l) => l.text === name)).map(([name]) => name);
    expect(missing).toEqual([]);
  });
});
