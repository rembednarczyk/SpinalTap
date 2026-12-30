import { describe, expect, it } from "vitest";
import { LUBLIN_CHUNKS, STATE_EASE, WALL_STATE, isLandmark, keptWalls, verticalOf, wallStateAt } from "../src/content/lublin";

/** How worn the walls of the districts are (ADR-0143 P3a-3, the user on 28.12: fewer marks in the middle of the city, more in the quarters less looked after). */

const all = LUBLIN_CHUNKS.flatMap((c) => c.buildings.map((b) => ({ district: c.district, b })));
type District = (typeof LUBLIN_CHUNKS)[number]["district"];
/** The middle of a chunk of a district with none of another one by it. */
const deepIn = (district: District): { x: number; z: number } | undefined =>
  LUBLIN_CHUNKS.filter((c) => c.district === district).map(({ bounds: b }) => ({ x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2 }))
    .find((p) => LUBLIN_CHUNKS.every(({ district: d, bounds: b }) => d === district || Math.hypot(Math.max(b.minX - p.x, 0, p.x - b.maxX), Math.max(b.minZ - p.z, 0, p.z - b.maxZ)) > STATE_EASE));

describe("the state of the walls by the district", () => {
  it("is half the vision's in the middle of the city, the vision's below the Old Town and more in the quarters less looked after", () => {
    expect(WALL_STATE).toEqual({ "shinsekai-7": 0.5, niecala: 0.5, chopina: 0.5, kanal: 0.5, podwale: 1, targ: 1.3, czechowka: 1.5, doki: 1.75 });
    for (const district of Object.keys(WALL_STATE) as District[]) {
      const p = deepIn(district);
      expect(p, district).toBeDefined();
      expect(wallStateAt(p!.x, p!.z), district).toBe(WALL_STATE[district]);
    }
    expect(wallStateAt(99999, 99999)).toBe(0);
  });

  it("goes over from one district to the next in 60 m round their border", () => {
    // Krakowskie and Podzamcze or the Old Town: a border along z between two chunks whose states differ.
    const border = LUBLIN_CHUNKS.flatMap((a) => LUBLIN_CHUNKS.filter((b) => WALL_STATE[a.district] !== WALL_STATE[b.district] && a.bounds.maxX === b.bounds.minX && Math.min(a.bounds.maxZ, b.bounds.maxZ) - Math.max(a.bounds.minZ, b.bounds.minZ) > 80).map((b) => ({ a, b })))
      .map(({ a, b }) => ({ a: WALL_STATE[a.district], b: WALL_STATE[b.district], x: a.bounds.maxX, z: (Math.max(a.bounds.minZ, b.bounds.minZ) + Math.min(a.bounds.maxZ, b.bounds.maxZ)) / 2 }))
      .find(({ a, b, x, z }) => wallStateAt(x - 31, z) === a && wallStateAt(x + 31, z) === b);
    expect(border).toBeDefined();
    const { a, b, x, z } = border!;
    expect(wallStateAt(x, z)).toBeCloseTo((a + b) / 2, 6);
    // 15 m in, the next one's half a share to a whole one.
    expect(wallStateAt(x - 15, z)).toBeCloseTo((a + b / 2) / 1.5, 6);
    expect(wallStateAt(x + 15, z)).toBeCloseTo((b + a / 2) / 1.5, 6);
    expect(wallStateAt(x - 29, z)).not.toBe(a);
  });

  it("goes by the nearest chunk of each district, whatever others of it are by", () => {
    /** How far (m) a place is from each chunk within reach, by its district. */
    const near = (x: number, z: number) => {
      const off = new Map<District, number[]>();
      for (const { district, bounds: b } of LUBLIN_CHUNKS) {
        const d = Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));
        if (d < STATE_EASE) off.set(district, [...(off.get(district) ?? []), d]);
      }
      return off;
    };
    // 10 m in from the corners of the chunks: in one, with others of its district 10 m off and another district's by them.
    const places = LUBLIN_CHUNKS.flatMap(({ district, bounds: b }) => [b.minX + 10, b.maxX - 10].flatMap((x) => [b.minZ + 10, b.maxZ - 10].map((z) => ({ district, x, z, off: near(x, z) }))))
      .filter(({ district, off }) => off.size === 2 && off.get(district)!.length > 1 && [...off.keys()].every((d) => d === district || WALL_STATE[d] !== WALL_STATE[district]));
    expect(places.length).toBeGreaterThan(20);
    for (const { district, x, z, off } of places) {
      const [other, away] = [...off].find(([d]) => d !== district)!;
      const share = 1 - Math.min(...away) / STATE_EASE;
      expect(wallStateAt(x, z), `${x},${z}`).toBeCloseTo((WALL_STATE[district] + share * WALL_STATE[other]) / (1 + share), 6);
    }
  });
});

describe("the walls that are kept", () => {
  it("are of every landmark, church, public and listed house of the city, and no other", () => {
    const kept = all.filter(({ b }) => keptWalls(b)).map(({ b }) => b.id);
    const due = all.filter(({ b }) => isLandmark(b) || b.heritage || b.listed).map(({ b }) => b.id);
    expect(kept).toEqual(due);
    expect(kept.length).toBeGreaterThan(150);
    expect(kept.length).toBeLessThan(all.length / 2);
    const plain = { id: "w1", use: "residential" } as const;
    expect([keptWalls(plain), keptWalls({ ...plain, heritage: true }), keptWalls({ ...plain, listed: true }), keptWalls({ ...plain, use: "church" }), keptWalls({ ...plain, name: "Pałac Parysów" })]).toEqual([false, true, true, true, true]);
  });

  it("are of the houses of the register the map does not mark, by the walls alone: their upper storeys stay (G-2253)", () => {
    const listed = LUBLIN_CHUNKS.flatMap((c) => c.buildings.filter((b) => b.listed).map((b) => ({ b, district: c.district })));
    expect(listed.length).toBeGreaterThan(100);
    // The Lubomelskis' tenement (Rynek 8) and Archidiakońska 3 on the Old Town's side, Lubartowska 27 in Podzamcze.
    expect(listed.map(({ b }) => b.id)).toEqual(expect.arrayContaining(["r18246399", "w66293636", "w66324561"]));
    for (const { b, district } of listed) {
      expect(keptWalls(b), b.id).toBe(true);
      expect(verticalOf(b, district), b.id).toEqual(verticalOf({ ...b, listed: undefined } as unknown as typeof b, district));
    }
  });
});
