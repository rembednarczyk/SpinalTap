import { describe, expect, it } from "vitest";
import { GRAFFITI_TABLE, graffitiHeight } from "../../../packages/core/src/world/decals.ts";
import { ROW, coveredBy, paintLayers, WORD_COVER } from "../src/graffiti-layers.ts";
import { type DecalSpot, kindOf, newHand, wordOf } from "../src/graffiti-paint.ts";
import { BY_THE_WAY, paintCity } from "../src/graffiti-plan.ts";
import { wayAway } from "../src/graffiti-way.ts";
import { unit } from "../src/props-place.ts";
import { type Put, stretch } from "./graffiti-street.ts";

/** What goes where (ADR-0143 P3i), on a made-up quarter by the way of the main jobs (it runs along z = 288 from x = 868 to 928). */

const nameOf = (p: Put): string => GRAFFITI_TABLE[p.design]!.name;
/** Rows of walls 60 m apart from the way on, walls of all lengths and heights in each. */
const quarter = (out: Put[], patch: (x: number, z: number) => Partial<DecalSpot> = () => ({})): DecalSpot[] =>
  Array.from({ length: 8 }, (_, row) => {
    let x = 760;
    return Array.from({ length: 9 }, (_q, k) => {
      const key = `q${row}.${k}`;
      const [length, high] = [5 + unit(`${key}:l`) * 22, 2.6 + unit(`${key}:h`) ** 2 * 11];
      const s = stretch(out, key, x, 270 - row * 60, length, high, { light: 0.05 + unit(`${key}:c`) * 0.6, ...patch(x, 270 - row * 60) });
      x += length + 2 + unit(`${key}:g`) * 12;
      return s;
    });
  }).flat();

const city = (patch?: Parameters<typeof quarter>[1], hebi = [{ x: 900, z: 200 }]): Put[] => {
  const out: Put[] = [];
  paintCity(quarter(out, patch), hebi);
  return out;
};

describe("the plan of the city's graffiti", () => {
  const plan = city();

  it("puts the user's three names by the way, big and as tags, fresh and in their own colours", () => {
    for (const name of ["remur", "nana", "akira", "tag-remur", "tag-nana", "tag-akira"]) {
      const first = plan.find((p) => nameOf(p) === name && p.age === 0 && wayAway(p) <= BY_THE_WAY);
      expect(first, name).toBeDefined();
      if (!name.startsWith("tag")) expect(first!.hue, name).toBe(0);
    }
  });

  it("never paints one design twice within 60 m nor one word within 15 m, and few walls alone", () => {
    for (const [i, a] of plan.entries()) for (const b of plan.slice(i + 1)) {
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      if (a.design === b.design) expect(d, nameOf(a)).toBeGreaterThanOrEqual(60);
      if (wordOf(a.design) === wordOf(b.design)) expect(d, `${nameOf(a)}, ${nameOf(b)}`).toBeGreaterThanOrEqual(15);
    }
    const walls = new Set(plan.map((p) => p.key));
    expect(walls.size).toBeLessThan(72);
    expect(plan.length / walls.size).toBeGreaterThan(1.8);
  });

  it("is the same for the same map, piece by piece", () => {
    expect(city()).toEqual(plan);
    const sum = plan.reduce((h, p) => (Math.imul(h, 31) + Math.round(p.u * 100) + p.design * 1009 + Math.round(p.bottom * 100) * 7 + p.age! * 3 + p.hue! * 5 + p.layer! * 11 + Math.round(p.width * 10) * 13) | 0, 7);
    expect([plan.length, sum]).toEqual([149, -1577908469]);
  });

  it("paints a name where at most a twentieth of it is behind poles and trees, a mural a tenth", () => {
    const first = (hidden: number): string[] => city(() => ({ hidden: () => hidden })).map(nameOf).slice(0, 7);
    expect(plan.map(nameOf).slice(0, 7)).toEqual(["karp", "zuraw", "zuraw", "karp", "akira", "remur", "nana"]);
    // The carp by the way stands clear of every pole, so it is not among these.
    expect(first(0.05).slice(3, 6)).toEqual(["akira", "remur", "nana"]);
    expect(first(0.051).slice(3, 6)).not.toEqual(["akira", "remur", "nana"]);
    expect([first(0.1), first(0.101)].map((names) => names.filter((n) => n === "zuraw").length)).toEqual([2, 0]);
  });

  it("moves the carp by the way off a lamp before it", () => {
    const carp = (post: number): Put => {
      const out: Put[] = [];
      paintCity([stretch(out, "wall", 880, 270, 24, 4.2, { hidden: (r, away, turn) => (away === 10 && Math.abs(r.u + turn * 0.1 - post) < r.width / 2 ? 0.05 : 0) })], []);
      return out.find((p) => nameOf(p) === "karp")!;
    };
    expect(Math.abs(carp(12).u - 12)).toBeGreaterThan(carp(12).width / 2);
    expect(Math.abs(carp(-50).u - 12)).toBeLessThan(1);
  });
});

describe("the carp by the way", () => {
  it("goes over two stretches of one wall end to end, not over two walls", () => {
    const crosses = (second: string): boolean => {
      const out: Put[] = [];
      const half = (key: string, u0: number, u1: number): DecalSpot => stretch(out, "wall", 880, 270, 12.4, 5, { key, u0, u1 });
      paintCity([half("wall:0:street:0", 0, 6.1), half(second, 6.3, 12.4)], []);
      const carp = out.find((p) => nameOf(p) === "karp")!;
      return carp.u - carp.width / 2 < 6.1 && carp.u + carp.width / 2 > 6.3;
    };
    expect([crosses("wall:0:street:1"), crosses("wall:1:street:1")]).toEqual([true, false]);
  });
});

describe("a wall painted year after year", () => {
  it("is rather one within 9 m of a lamp", () => {
    /** Which of two walls near each other, far from the way, is painted when the lamp is so far from the second. */
    const chosen = (lamp: number, keys: readonly [string, string]): string => {
      const out: Put[] = [];
      paintLayers(newHand([]), keys.map((key, i) => stretch(out, key, 3000 + i * 20, 3000, 12, 3.6, i ? { lamp: () => lamp } : {})), () => undefined);
      return out[0]!.key;
    };
    const keys = (["l0", "l1", "l2", "l3"] as const).flatMap((a) => (["r0", "r1", "r2", "r3"] as const).map((b) => [a, b] as const)).find((k) => chosen(20, k) === k[0])!;
    expect([chosen(8.9, keys), chosen(9.1, keys)]).toEqual([keys[1], keys[0]]);
  });

  const paint = (length: number, high: number, names = 40): Put[][] =>
    Array.from({ length: names }, (_, k) => {
      const out: Put[] = [];
      paintLayers(newHand([]), [stretch(out, `m${k}`, 870 + k * 0.1, 270, length, high)], () => undefined);
      return out;
    });
  const wide = (p: Put) => ({ ...p, u: p.u, width: p.width, top: p.bottom + graffitiHeight(p.design, p.width) });

  it("leaves a word under a poster or another word readable: under 15 % of its width taken, no first letter whole", () => {
    let words = 0;
    for (const wall of paint(13, 3.6)) for (const q of wall.filter((p) => p.layer === 0 && kindOf(p.design) === "throwup")) {
      const over = wall.filter((p) => p.layer! > 0 && ["poster", "throwup"].includes(kindOf(p.design)));
      const taken = coveredBy(wide(q), over.map(wide));
      expect(taken, `${q.key} ${nameOf(q)}`).toBeLessThanOrEqual(WORD_COVER + 0.01);
      if (taken > 0) words++;
    }
    expect(words).toBeGreaterThan(5);
  });

  it("stands the old ones uneven: neighbours 0.4 m off each other's height, close, and a gap after two", () => {
    let gaps = 0;
    for (const wall of paint(30, 6)) {
      const old = wall.filter((p) => p.layer === 0 && ["piece", "wild", "throwup", "buff"].includes(kindOf(p.design))).map(wide);
      for (const [i, p] of old.slice(1).entries()) {
        const q = old[i]!;
        expect(Math.abs((p.bottom + p.top) / 2 - (q.bottom + q.top) / 2), `${p.key} ${i}`).toBeGreaterThanOrEqual(ROW.high - 0.11);
        const gap = p.u - p.width / 2 - q.u - q.width / 2;
        if (i % 2 === 0) expect(gap).toBeLessThan(ROW.close[0] + ROW.close[1] + 0.1);
        else if (gap > 1.1) {
          gaps++;
          expect(gap).toBeGreaterThan(ROW.wide[0]);
          expect(gap).toBeLessThan(ROW.wide[0] + ROW.wide[1] + 0.1);
        }
      }
    }
    expect(gaps).toBeGreaterThan(10);
  });
});
