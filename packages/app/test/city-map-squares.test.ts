import { describe, expect, it } from "vitest";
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
] as const;

describe("the squares' names on the city map (G-084)", () => {
  it("names each square the audit found nameless once, inside it", () => {
    for (const s of SQUARES) {
      const own = labels.filter((l) => l.text === s.name);
      expect(own, s.name).toHaveLength(1);
      expect(Math.hypot(own[0]!.x - s.x, own[0]!.z - s.z), s.name).toBeLessThan(40);
    }
  });

  it("does not name a square again where a street of its name is labelled by it", () => {
    const streets = labels.filter((l) => l.kind === "street");
    const squares = labels.filter((l) => l.kind === "landmark" && SQUARES.some((s) => s.name === l.text));
    for (const q of squares) expect(streets.some((l) => l.text === q.text && Math.hypot(l.x - q.x, l.z - q.z) < 150), q.text).toBe(false);
  });
});
