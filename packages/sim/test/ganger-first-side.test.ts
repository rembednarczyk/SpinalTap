import { describe, expect, it } from "vitest";
import { WORLD_CHUNKS } from "../src/content/world-map";
import { firstSide } from "../src/systems/ai/ganger-walk";

/*
 * The side of an enemy's first sidestep round an obstacle (G-1063): fixed by who it is in the
 * content, not by its id. One entity more in the catalog moves every id after it; by the id's
 * parity every side turned and W-3's corridor S was another fight.
 */

/** The city's enemies, and the posts and waves of the first jobs (`<contract>-g<n>`, `<contract>-w<n>`). */
const KEYS = [
  ...WORLD_CHUNKS.flatMap((c) => c.actors)
    .filter((a) => a.kind === "ganger")
    .map((a) => a.spawn.key),
  ...Array.from({ length: 12 }, (_, c) => [...Array.from({ length: 8 }, (_, i) => `c${c + 1}-g${i}`), ...Array.from({ length: 6 }, (_, i) => `c${c + 1}-w${i}`)]).flat(),
];

describe("an enemy's first sidestep (G-1063)", () => {
  it("a keyed enemy turns the same way whatever its id", () => {
    expect(KEYS.length).toBeGreaterThan(100);
    const turned = KEYS.filter((key) => firstSide({ id: 4100, key }) !== firstSide({ id: 4101, key }));
    expect(turned).toEqual([]);
  });

  it("a reinforcement turns by which of the heat's it is, whatever its id (G-208)", () => {
    for (const n of [1, 2, 3, 4]) {
      const security = { n, since: 600 };
      expect(firstSide({ id: 9000, key: "", security })).toBe(firstSide({ id: 9001, key: "", security }));
      expect(firstSide({ id: 9000, key: "", security })).toBe(-firstSide({ id: 9000, key: "", security: { n: n + 1, since: 600 } }));
    }
  });

  it("neighbours of one group part to both sides, as consecutive ids did (ADR-0025)", () => {
    const groups = new Map<string, string[]>();
    for (const key of KEYS) {
      const m = /^(.*?)(\d+)$/.exec(key);
      if (m?.[1]) groups.set(m[1], [...(groups.get(m[1]) ?? []), key]);
    }
    const sorted = [...groups.values()].filter((g) => g.length > 1);
    expect(sorted.length).toBeGreaterThan(30);
    const sameWay = sorted.filter((g) => new Set(g.map((key) => firstSide({ id: 1, key }))).size === 1);
    expect(sameWay).toEqual([]);
  });

  it("a key without a number goes by its hash, about half each way", () => {
    const bare = Array.from({ length: 200 }, (_, i) => `micro:mugging:${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}`);
    const right = bare.filter((key) => firstSide({ id: 1, key }) === 1).length / bare.length;
    expect(right).toBeGreaterThan(0.4);
    expect(right).toBeLessThan(0.6);
  });

  it("about half of them go round one way", () => {
    const right = KEYS.filter((key) => firstSide({ id: 1, key }) === 1).length / KEYS.length;
    expect(right).toBeGreaterThan(0.4);
    expect(right).toBeLessThan(0.6);
  });
});
