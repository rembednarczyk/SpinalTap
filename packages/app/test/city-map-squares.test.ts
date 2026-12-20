import { describe, expect, it } from "vitest";
import { MAP_CHUNKS } from "@seki/sim";
import { buildCityMap } from "../src/city-map";

/**
 * The squares' names on the city map (G-084, T-048): OSM draws a square as an area, so no
 * street's label names it; the import hangs its name on a point inside it.
 */

const map = buildCityMap();
const labels = map.labels!;

/** The six squares the roads' audit found nameless (T-048), roughly where the map has them. */
const SQUARES = [
  { name: "Plac Władysława Łokietka", x: 449, z: -104 },
  { name: "Plac Ofiar Getta", x: 429, z: 85 },
  { name: "Plac Rybny", x: 570, z: 85 },
  { name: "Dziedziniec Zamkowy", x: 910, z: 223 },
  { name: "Zaułek Jerzego Giedroycia", x: 723, z: -147 },
  { name: "Skwer im. Tadeusza Witkowskiego", x: 118, z: -79 },
  // The named lawns and parks (the user's decision of 29.11, T-388).
  { name: "Plac Mieczysława Alberta Krąpca", x: 158, z: 62 },
  { name: "Skwer adw. Stanisława Kalinowskiego", x: 360, z: -180 },
  { name: "Skwer Ignacego Kędzierskiego", x: -69, z: -191 },
  { name: "Skwer Jurka Bitschana", x: 788, z: 271 },
  { name: "Skwer Pod Akacją", x: 699, z: 68 },
  { name: "Skwer Tarasa Szewczenki", x: 1053, z: 511 },
  // A park named on its part on the map (the curator's review of T-388): its middle off the map before Podwale, on it since
  // (ADR-0114, 17.12), the label moved from (995; 199) south of the castle hill.
  { name: "Błonia pod Zamkiem", x: 916, z: 112 },
  // Whole on the map since Chopina (ADR-0114, 18.12): its name in the middle of the park across x -200, not of its east piece.
  { name: "Plac Lecha Kaczyńskiego", x: -235, z: -190 },
  { name: "Skwer Dzieci z Pahiatua", x: -175, z: -157 },
] as const;

describe("the squares' names on the city map (G-084)", () => {
  it("names each square the audit found nameless, and the named lawns and parks, once, inside it", () => {
    for (const s of SQUARES) {
      const own = labels.filter((l) => l.text === s.name);
      expect(own, s.name).toHaveLength(1);
      expect(Math.hypot(own[0]!.x - s.x, own[0]!.z - s.z), `${s.name} at ${own[0]!.x.toFixed(0)},${own[0]!.z.toFixed(0)}`).toBeLessThan(40);
    }
  });

  it("does not name a square again where a street of its name is labelled by it", () => {
    const streets = labels.filter((l) => l.kind === "street");
    const squares = labels.filter((l) => l.kind === "landmark" && SQUARES.some((s) => s.name === l.text));
    for (const q of squares) expect(streets.some((l) => l.text === q.text && Math.hypot(l.x - q.x, l.z - q.z) < 150), q.text).toBe(false);
  });

  it("hangs every square's name off the buildings standing in it (the Rynek's Trybunał, its hole)", () => {
    const inside = (x: number, z: number, pts: readonly number[]): boolean => {
      let hit = false;
      for (let i = 0, j = pts.length / 2 - 1; i < pts.length / 2; j = i++) {
        const [xi, zi, xj, zj] = [pts[2 * i]!, pts[2 * i + 1]!, pts[2 * j]!, pts[2 * j + 1]!];
        if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
      }
      return hit;
    };
    const buildings = MAP_CHUNKS.flatMap((c) => c.buildings);
    for (const s of MAP_CHUNKS.flatMap((c) => c.squares ?? []))
      for (const b of buildings) expect(inside(s.x - b.x, s.z - b.z, b.outline), `${s.name} in ${b.id}`).toBe(false);
  });

  it("names the Rynek once, by the street's label its alt_name gives", () => {
    expect(labels.filter((l) => l.text === "Rynek w Lublinie")).toHaveLength(0);
    expect(labels.filter((l) => l.text === "Rynek").length).toBeGreaterThan(0);
  });
});
